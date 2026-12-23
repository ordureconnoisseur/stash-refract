import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js'
import {
  bakeHeart,
  bakePlate,
  scaleShadows,
  bakeTwinkleHearts,
  heartBox,
  readRem,
  rem,
  HEART_RIGHT,
  HEART_SIZE,
  HEART_TOP,
  type PlateHit,
  type PlateSubject,
} from './plate'
import {
  bakeBack,
  bakeFlipTab,
  backSignature,
  effectiveBackStyle,
  fetchBack,
  libraryHasCategories,
  loadCategoryOrder,
  readBackConfig,
  TAB_BOX_H,
  TAB_BOX_W,
  TAB_W,
  type BackConfig,
  type BackData,
  type BackHit,
} from './back'
import { canvasSafe, cropSource, frontPicture, pictureSig, type CardPicture } from './cardPictures'
import { OnDemand } from './onDemand'
import { configSignature, type CardConfig } from './settings'
import { paintSashBody, sashLabelFill } from './sash'
import { sizedPicture } from './svgSize'
import { prepareFit, type Prepared } from './prepare'
import { createCardTilt, Eased, easeCss, type CardTilt } from './tilt'
import { ALL_TIERS, readAccent, readAccentBright, rgba, tierOf, type RGB, type Tier } from './tiers'
import { BakeBudget } from './budget'
import { afterSettle, CanvasRelease, liteCacheMax, pictureRes } from './liteMemory'
import { showPic, syncPic } from './pics'
import { contextsFree, holdContext, putAside, releaseContext, stashStoreMade, takeBack, type Held } from './webgl'

/* One WebGL canvas for every expensive visual.

   Everything static is baked ONCE per tier (the neon glow stack, the tinted
   base, the ribbon overlay) with the 2D canvas, whose `shadowBlur` gives the
   same soft halos as the theme's box-shadow recipe, then reused as batched
   sprites. Per-frame work is alpha pulses and two floats per floating card:
   zero filters, zero DOM writes, which is the entire performance thesis.
   Section 7.2's finding was that style recalculation, not paint, was the
   cost; a card that is a sprite has no style to recalculate. */

/* Measured off a bronze card mid-breath: the outermost atmospheric layer is
   a 117px blur, so a smaller pad would cut the halo off square. */
export const GLOW_PAD = 120
/* HOW LONG AFTER THE LAST CANVAS MOVE THE PAGE COUNTS AS STILL.

   Measured rather than chosen. `setScroll` is called from the controller's
   frame loop once per wheel event rather than once per frame, so inside one
   continuous gesture the canvas is briefly still between notches: on
   `/performers?sortby=name&perPage=100` at 1440, lite on, a scripted wheel
   of 100px every 50ms, the gaps between consecutive canvas moves ran to
   **171 and 166ms** in two runs (the twelve longest of one run were 171,
   170, 170, 150, 145, 138, 117, 109, 104, 101, 93 and less). A 120ms window
   was tried first and let four of eight claims through mid-scroll. 250
   clears the measured maximum with margin, and the only thing it costs is
   how soon a resting pointer's back is pre-warmed, which `setFlipped`
   backstops anyway. */
const SCROLL_QUIET_MS = 250

/* `box-shadow 0.22s ease` in refract.js's `onLeave` (line 12111) and
   `box-shadow var(--dur-enter) ease` in 03_cards.css line 43: the same
   220 ms either way, so one number. */
const HOVER_FADE_MS = 220
/* `.grid-card:hover { transform: scale3d(1.04, 1.04, 1.04) }`, 03_cards.css. */
export const HOVER_SCALE = 1.04

/* ── THE FLIP ────────────────────────────────────────────────────────────
   `refractDoPerformerFlip` turns the whole card to its edge, swaps faces at
   the invisible midpoint, then finishes the same turn from the mirror edge,
   so both faces come to rest at rotateY(0) and neither is ever mirrored. Two
   phases, `transform 0.24s ease-in` then `transform 0.24s ease-out`, about
   the Y axis, with `perspective(1200px)`.

   Pixi has no 3D rotation, and it does not need one: the whole visible
   effect of `rotateY(t)` under a perspective is that the card foreshortens
   horizontally by cos(t), which is `scale.x`. So the axis, the two
   durations and the two easings are the theme's, and the silhouette is the
   theme's silhouette at every instant; what is not ported is the sliver of
   perspective shear on a 273px card 1200px from the eye, which is under a
   pixel at every angle where the card is wide enough to see. The build log
   has the frame-by-frame widths beside the DOM's.

   THE DURATIONS ARE THE THEME'S TWO setTimeouts, not its transitions: the
   swap happens at 235ms and the card is released at 485ms. Using the
   transition's own 240 would swap the faces four frames after the card had
   already stopped at the edge. */
export const FLIP_PHASE = 0.235
export const FLIP_TAIL = 0.25
/* CSS `ease-in` and `ease-out`, solved rather than approximated: the whole
   claim of this section is that the curve is the theme's. */
function bezier(x1: number, x2: number): (t: number) => number {
  /* y1 = 0 and y2 = 1 in both of the two curves used here, which reduces
     the y polynomial to the plain cubic and leaves only x to invert. */
  const ax = (t: number): number => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t
  const dx = (t: number): number =>
    3 * (1 - 3 * x2 + 3 * x1) * t * t + 2 * (3 * x2 - 6 * x1) * t + 3 * x1
  return (x: number): number => {
    let t = x
    for (let i = 0; i < 6; i++) {
      const d = dx(t)
      if (Math.abs(d) < 1e-6) break
      t -= (ax(t) - x) / d
      if (t < 0) t = 0
      else if (t > 1) t = 1
    }
    const u = 1 - t
    return 3 * u * t * t + t * t * t
  }
}
const EASE_IN = bezier(0.42, 1)
const EASE_OUT = bezier(0, 0.58)
/* The glow is nothing but blur, so it does not need the device pixel ratio;
   baking it at 1x is a four-fold saving on the largest texture in the set. */
const GLOW_R2 = 1
const RADIUS = 16
const R2 = 2

/* Pipeline budgets, the anti-jank knobs. Fetches in flight are capped and
   the expensive per-card work is spread across frames rather than bursting
   when a fast scroll's backlog of image loads resolves at once. Work for
   cards that already scrolled away is skipped entirely. The bake counts are
   the least a frame does; it carries on while it has time (budget.ts). */
const FETCH_MAX = 8
const THUMB_BAKES_PER_FRAME = 2
const PLATE_BAKES_PER_FRAME = 3

const TAU = Math.PI * 2

/* `flood-opacity` on the theme's own placeholder rule, one rule per accent
   swatch in 03_cards.css. */
const DEFAULT_IMAGE_TINT = 0.55

/* Stash's URL for "this performer has no picture", built by
   `GetPerformerImageURL(hasImage)`. The theme's CSS rule keys on exactly
   this substring. */
function isDefaultImage(src: string): boolean {
  return src.indexOf('default=true') >= 0
}

/* The two faces the card is drawn in. Both are already loaded by the theme,
   so this resolves immediately in the normal case; the timeout is for the
   case where the theme is not installed at all and the promise would never
   settle. */
async function loadFaces(): Promise<void> {
  try {
    if (!document.fonts) return
    await Promise.race([
      Promise.all([
        document.fonts.load('400 20px "Concert One"'),
        document.fonts.load('900 14px "Albert Sans"'),
        document.fonts.load('700 9px "Albert Sans"'),
      ]),
      new Promise((r) => setTimeout(r, 1500)),
    ])
  } catch {
    /* a missing face is a fallback face, not a failure */
  }
}

interface ThumbEntry {
  rt: Texture
  refs: number
}

/* WHAT A CARD'S FRONT SHOWS. Usually the performer's own picture, whole and
   cover-fitted; with a stored card crop (`refract_front`), that crop of it,
   or of another picture named for the card only. The cache is keyed by
   `key` (the URL plus the crop), so two crops of one picture are two
   entries and a performer with none shares nothing new. */
export interface ThumbSpec {
  key: string
  url: string
  pic: CardPicture | null
  /** the performer's own picture, for a card-only picture that will not load */
  fallback: string | null
}

interface PlateEntry {
  tex: Texture
  /** where the clickable things on that plate ended up */
  hits: PlateHit[]
  refs: number
}

export interface CardSubject extends PlateSubject {
  favorite?: boolean | null
  image_path?: string | null
  custom_fields?: Record<string, unknown> | null
}

/* Everything the plate draws from the performer, as one string (plate.ts,
   bakePlate, reads these fields and no others). */
function plateSignature(p: PlateSubject): string {
  return JSON.stringify([
    p.id, p.name, p.disambiguation, p.gender, p.country, p.birthdate, p.death_date,
    p.rating100, p.scene_count, p.o_counter, p.height_cm, p.weight, p.measurements,
    p.career_start, p.career_end, p.image_count, p.gallery_count, p.group_count, p.tags,
  ])
}

/* Everything a card draws, links or reads from its performer, as one string:
   two subjects with the same signature make the same card. Stash's list
   hands the grid a new object for a performer whenever anything in that
   performer's cache entry changes, fields no card shows included, so the
   grid compares these and not the objects (grid.ts, setPerformers). */
export function cardSignature(p: CardSubject): string {
  return plateSignature(p) + JSON.stringify([p.favorite, p.image_path, p.custom_fields])
}

/* ONE RENDERER, KEPT BETWEEN VISITS.

   Making a renderer is the dearest thing a visit to the list does: a WebGL
   context, Pixi's shaders compiled into it, every static texture baked, and
   every card picture fetched, decoded and uploaded again. Measured on
   1.27.2 with a real GPU: going back to the performers list took 991 ms to
   draw, and 38 ms with the last renderer kept and handed back (2026-12-14,
   refract-notes/speed-2026-12). So a grid that goes away parks its renderer
   here instead of destroying it, with its pictures still on the GPU, and the
   next grid takes it.

   Only one is kept: a second grid that parks replaces it. A parked renderer
   whose context the browser has since dropped (browsers keep a limited
   number and drop the oldest) is destroyed instead of being handed back,
   and one whose card size or look has changed rebakes before it draws. */
let parked: GridRenderer | null = null

export function takeParked(): GridRenderer | null {
  everTaken = true
  const r = parked
  parked = null
  if (r) takeBack(r.held)
  return r
}

/* MADE AHEAD OF THE FIRST VISIT, as the scene grid does (grid-scenes
   renderer.ts, premakeRenderer, for the why and the numbers): once the first
   page has settled the renderer is made at idle and parked, and the first
   performers list takes it like any kept one. Only until a grid has taken a
   renderer; the card size is the last visit's, kept in localStorage. */
let everTaken = false
const CARD_KEY = 'refract.pgCard'

export function rememberCardSize(w: number, h: number): void {
  try {
    const v = Math.round(w) + 'x' + Math.round(h)
    if (localStorage.getItem(CARD_KEY) !== v) localStorage.setItem(CARD_KEY, v)
  } catch {
    /* no storage: the default size below is used */
  }
}

function rememberedCardSize(): [number, number] {
  try {
    const m = /^(\d+)x(\d+)$/.exec(localStorage.getItem(CARD_KEY) || '')
    if (m) return [+m[1], +m[2]]
  } catch {
    /* fall through */
  }
  return [240, 360]
}

export function premakeRenderer(cfg: CardConfig): void {
  /* Not when it would crowd the page's own canvases out (webgl.ts): on a
     phone whose home rows hold most of what the browser allows, the first
     visit makes its renderer when it comes, as it did before this. */
  if (everTaken || parked || contextsFree() < 2) return
  const [w, h] = rememberedCardSize()
  const r = new GridRenderer()
  r.init(document.createElement('div'), w, h, 1, 1, cfg).then(
    () => {
      if (everTaken || parked) {
        r.destroy()
        return
      }
      r.premade = true
      r.warm()
      r.park()
      /* for the measuring harness and the tests: it is ready to be taken */
      try {
        const w = window as unknown as { __refractPremade?: Record<string, boolean> }
        ;(w.__refractPremade ??= {}).performers = true
      } catch {
        /* a page that will not take a global is not a reason to fail */
      }
    },
    () => r.destroy(),
  )
}

export class GridRenderer {
  app = new Application()
  world = new Container()
  /* Lite draws only when the stage changed: onDemand.ts. */
  private onDemand = new OnDemand(this.app)

  private glowTex = new Map<string, Texture>()
  private baseTex = new Map<string, Texture>()
  private overlayTex = new Map<string, Texture>()
  /* Perfect's hue-cycling ribbon letters, when motion is allowed */
  private labelTex = new Map<string, Texture>()
  private plainBase!: Texture
  private plainFrame!: Texture
  /* The untiered rim, warmed for hover. Baked on the FIRST hover in the
     grid rather than at mount: one card-sized bake the first time a
     pointer touches a card, and a texture swap after it. */
  private plainHoverFrame: Texture | null = null
  /* The tiered card's hover rim, one texture per tier, baked with the
     tier's own hover border and inset ring from 03_cards.css. Baked with
     the other statics rather than lazily: they are six 1px strokes on an
     otherwise empty card-sized canvas, and a bake on first hover would
     land in the middle of the pointer gesture it is answering. */
  private hoverRimTex = new Map<string, Texture>()
  private tierHoverGlowTex = new Map<string, Texture>()
  /* The untiered card's hover halo: the accent glow half of
     `.grid-card:hover`'s box-shadow, which the rim swap alone left out. */
  private plainHoverGlow: Texture | null = null
  /* The tier frame WITHOUT its sash, for a card that is turned over: on the
     DOM the sash is `.refract-pc-tier-label`, a child, and every child but
     the back and the flip tab goes `visibility: hidden` while the card is
     flipped, whereas the card's own rim is the card's and stays. Baked on
     the first flip of a tier rather than with the statics, so a grid nobody
     flips pays nothing for it. */
  private backFrameTex = new Map<string, Texture>()
  /* The flip tab, its two faces. Baked on the first hover that needs one. */
  private tabTex: Texture | null = null
  private tabHoverTex: Texture | null = null
  /* The 3D tilt under the pointer and the glare that sweeps with it, shared
     by the whole grid because only one card is ever hovered. Built with the
     application, because it needs the renderer and the canvas element. */
  tilt: CardTilt | null = null
  private selectFrame!: Texture
  private checkOff!: Texture
  private checkOn!: Texture
  heartOn!: Texture
  heartOff!: Texture
  twinkleTex!: Texture[]

  private thumbs = new Map<string, ThumbEntry>()
  private plates = new Map<string, PlateEntry>()
  private cacheMax = 150

  private wantThumb = new Map<string, Set<CardHandle>>()
  /** what each thumb key draws: its URL and its crop */
  private thumbSpecs = new Map<string, ThumbSpec>()
  private fetchQ: string[] = []
  private inflight = 0
  private bakeQ: { src: string; img?: HTMLImageElement; prep?: Prepared }[] = []
  private budget = new BakeBudget()
  private plateQ: CardHandle[] = []

  cfg!: CardConfig
  accent: RGB = [249, 115, 22]
  accentBright: RGB = [255, 255, 255]
  private cardW = 0
  private cardH = 0
  private destroyed = false
  private initialized = false
  /* What the baked textures were baked for besides their size: the card
     settings, the accent and the root font size (Larger text). */
  private look = ''
  private tiltFor = ''
  /* Lite lets each baked canvas go once the GPU has it (liteMemory.ts); after
     a lost context comes back the textures are empty and everything is baked
     again (takeRestored). */
  private canvasRelease: CanvasRelease | null = null
  private restoredPending = false
  /** this renderer's place in the count of contexts Refract holds (webgl.ts) */
  held: Held | null = null

  private lookOf(cfg: CardConfig): string {
    readRem()
    return [configSignature(cfg), readAccent().join(','), readAccentBright().join(','), rem(1)].join('|')
  }

  async init(
    canvasParent: HTMLElement,
    cardW: number,
    cardH: number,
    viewW: number,
    viewH: number,
    cfg: CardConfig,
  ): Promise<void> {
    this.cardW = cardW
    this.cardH = cardH
    this.cfg = cfg
    readRem()
    this.accent = readAccent()
    this.accentBright = readAccentBright()
    /* Counted, and room made for it, before the await: two renderers
       starting together must both be counted (webgl.ts). */
    this.held = holdContext()
    /* Not while Stash is still making its database (webgl.ts). */
    await stashStoreMade()
    if (this.destroyed) return
    await this.app.init({
      /* Drawn from the controller's own frame, never Pixi's: grid/src/restCap.ts. */
      autoStart: false,
      width: Math.max(1, viewW),
      height: Math.max(1, viewH),
      backgroundAlpha: 0,
      /* OFF, deliberately. Every texture is pre-baked with the 2D canvas at
         2x, so MSAA buys nothing, and it costs something real: a full-card
         sprite is two triangles and MSAA renders their shared edge, which
         put a faint dotted diagonal corner to corner across every card in
         the grid. Visible in a screenshot next to the DOM card, invisible in
         the source. */
      antialias: false,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
      /* The grid may be unmounted while this promise is still in flight. */
      preference: 'webgl',
    })
    if (this.destroyed) {
      this.app.destroy(true, { children: true, texture: true })
      return
    }
    this.canvasRelease = new CanvasRelease(
      this.app,
      () => this.cfg.lite,
      () => {
        this.restoredPending = true
      },
    )
    this.app.canvas.className = 'refract-grid-canvas'
    canvasParent.appendChild(this.app.canvas)
    /* On the window rather than the canvas: a pointer that moves off the
       grid and back on must still count as having moved, and the hit layer
       sits over the canvas anyway. */
    window.addEventListener('pointermove', this.onPointerMove, { passive: true })
    this.app.stage.addChild(this.world)
    /* A plate baked before the face is resident bakes with the fallback and
       stays that way, because it is a texture and not text: nothing re-lays
       it out when the font arrives. One await, before the first bake. */
    await loadFaces()
    if (this.destroyed) {
      this.app.destroy(true, { children: true, texture: true })
      return
    }
    this.bakeAll()
    this.makeTilt(cardW, cardH, cfg)
    this.onDemand.setLite(cfg.lite)
    this.look = this.lookOf(cfg)
    this.initialized = true
    /* The drawn card's four corners and its glare, so a run can compare them
       against the theme's own `matrix3d` and `.stash-tilt-glare` at the same
       pointer position. Nothing in the grid reads it. */
    try {
      const w = window as unknown as Record<string, unknown>
      w.__refractGridTilt = (): unknown => ({
        stats: this.tilt?.stats() ?? null,
        card: this.tilt?.readout() ?? null,
      })
    } catch {
      /* a page that will not take a global is not a reason to fail */
    }
  }

  /* The tilt reads lite and reduced motion when it is made, so a renderer
     handed back across a change to either gets a new one. */
  private makeTilt(cardW: number, cardH: number, cfg: CardConfig): void {
    this.tilt?.destroy()
    this.tilt = createCardTilt({
      renderer: this.app.renderer,
      canvas: this.app.canvas as HTMLCanvasElement,
      world: this.world,
      cardW,
      cardH,
      pad: GLOW_PAD,
      radius: RADIUS,
      lite: cfg.lite,
      reducedMotion: cfg.reducedMotion,
    })
    this.tiltFor = (cfg.lite ? 'l' : '-') + (cfg.reducedMotion ? 'm' : '-')
  }

  private contextLost(): boolean {
    try {
      const gl = (this.app.renderer as unknown as { gl?: WebGLRenderingContext }).gl
      return !gl || gl.isContextLost()
    } catch {
      return true
    }
  }

  /** made at idle by premakeRenderer rather than by a grid */
  premade = false

  /* One draw of one sprite, so the batch shader is compiled and linked now
     rather than on the first visit's first frame. */
  warm(): void {
    try {
      const s = new Sprite(Texture.WHITE)
      this.world.addChild(s)
      this.app.renderer.render(this.app.stage)
      s.destroy()
    } catch {
      /* park() drops a renderer whose context is gone */
    }
  }

  /* The grid is going: keep this renderer for the next one (see `parked`).
     Its pictures and statics stay; what belonged to this grid's cards does
     not. Anything not fit to keep is destroyed here instead. */
  park(keep: Set<string> | null = null): void {
    if (this.destroyed) return
    if (!this.initialized || this.contextLost() || this.restoredPending) {
      this.destroy()
      return
    }
    if (parked && parked !== this) parked.destroy()
    this.removeListeners()
    this.onFlagReady = () => {}
    try {
      this.app.ticker?.stop()
    } catch {
      /* no ticker, nothing to stop */
    }
    this.app.canvas.remove()
    /* Off the page its drawing buffer is never shown, and it is the size of
       the view at the screen's pixels (about 110 MB at 2x for a grid): in
       lite it shrinks to one pixel while kept, and adopt sizes it again.
       Once the next page has drawn (liteMemory.ts, afterSettle). */
    if (this.cfg.lite) this.trimLater(keep)
    this.wantThumb.clear()
    this.fetchQ = []
    for (const b of this.bakeQ) b.prep?.bmp.close()
    this.bakeQ = []
    this.plateQ = []
    parked = this
    putAside(this.held, () => this.destroy())
  }

  /* A parked renderer taken by a new grid. False when it cannot be used, and
     the caller makes a new one. */
  adopt(
    canvasParent: HTMLElement,
    cardW: number,
    cardH: number,
    viewW: number,
    viewH: number,
    cfg: CardConfig,
  ): boolean {
    if (this.destroyed || !this.initialized || this.contextLost() || this.restoredPending) return false
    this.cancelTrim()
    /* the probes' counters are per visit */
    this.thumbsDrawn = 0
    this.preparedBaked = 0
    this.backsBuilt = 0
    /* The look is read before the canvas goes in and is sized: those two are
       writes, and a style read after them makes the browser work the page's
       style out on the spot. Nothing the look reads depends on them. */
    const look = this.lookOf(cfg)
    canvasParent.appendChild(this.app.canvas)
    window.addEventListener('pointermove', this.onPointerMove, { passive: true })
    this.app.renderer.resize(Math.max(1, viewW), Math.max(1, viewH))
    if (cardW !== this.cardW || cardH !== this.cardH || look !== this.look) {
      this.setCardSize(cardW, cardH, cfg)
      this.look = look
    } else {
      this.cfg = cfg
      this.onDemand.setLite(cfg.lite)
      if (cfg.lite) this.setBudget()
    }
    if ((cfg.lite ? 'l' : '-') + (cfg.reducedMotion ? 'm' : '-') !== this.tiltFor) this.makeTilt(cardW, cardH, cfg)
    this.onDemand.markDirty()
    return true
  }

  /** The picture caches' budget and fill, for the measuring harness. */
  memory(): { cacheMax: number; pictures: number; plates: number; released: number; buffer: number[] } {
    let buffer: number[] = []
    try {
      const cv = this.app.canvas as HTMLCanvasElement
      buffer = [cv.width, cv.height]
    } catch {
      /* no application yet */
    }
    return {
      buffer,
      cacheMax: this.cacheMax,
      pictures: this.thumbs.size,
      plates: this.plates.size,
      released: this.canvasRelease?.released ?? 0,
    }
  }

  /* True once after the GPU gave back a lost context with lite's canvases
     already let go: every texture is empty and the grid relays out, which
     bakes the lot again. */
  takeRestored(): boolean {
    if (!this.restoredPending || this.destroyed) return false
    this.restoredPending = false
    this.makeTilt(this.cardW, this.cardH, this.cfg)
    return true
  }

  /* How many tier glow textures exist. Zero in lite mode, zero with the
     flourish set to Minimal, six otherwise: the one number that says which
     of those three the grid is actually in. */
  glowCount(): number {
    return this.glowTex.size
  }

  /* How many card thumbnails have reached a sprite. "The grid is up" and
     "the grid has pictures in it" are different moments and the second is
     the one a reader would call first paint. */
  thumbsDrawn = 0

  /* How many of those pictures came resized off the main thread
     (prepare.ts) rather than through an <img>: a check that the faster path
     is the one actually taken. */
  preparedBaked = 0

  resizeView(w: number, h: number): void {
    if (this.destroyed) return
    this.app.renderer.resize(Math.max(1, w), Math.max(1, h))
    if (this.cfg.lite) this.setBudget()
    this.onDemand.markDirty()
  }

  /* The controller's last call each frame. In lite it draws the stage if
     anything on it changed; outside lite the ticker has drawn already. True
     when it drew. */
  present(): boolean {
    return !this.destroyed && this.onDemand.draw()
  }

  /** Pictures on their way or bakes waiting: the frame loop stays awake
      (liteSleep.ts). */
  pending(): boolean {
    return !this.destroyed && (this.inflight > 0 || this.fetchQ.length > 0 || this.bakeQ.length > 0 || this.plateQ.length > 0)
  }

  /* A new card size means every baked texture is the wrong shape. Drop them
     all and rebake; the caller rebuilds its cards straight after. */
  setCardSize(cardW: number, cardH: number, cfg: CardConfig): void {
    this.cardW = cardW
    this.cardH = cardH
    this.cfg = cfg
    this.accent = readAccent()
    this.accentBright = readAccentBright()
    this.dropCaches()
    this.dropStatics()
    this.readBack()
    this.dropBackStatics()
    this.tabTex?.destroy(true)
    this.tabHoverTex?.destroy(true)
    this.tabTex = null
    this.tabHoverTex = null
    this.bakeAll()
    this.tilt?.resize(cardW, cardH)
    this.onDemand.setLite(cfg.lite)
  }

  /* The canvas surface is grown sideways so a halo reaching past the row's
     edge is not clipped square, and the wrapper is pulled left by the same
     amount. The world has to be pushed back by it, so a sprite placed at the
     layout's own x lands where the layout says. Without this every card sat
     one bleed (24px) to the left of its own hit rect, which no numeric check
     of the hit rects can see because the hit rects were always right. Found
     by the scene grid lane, fixed here 2026-09-06. */
  setBleed(x: number): void {
    this.world.x = x
  }

  setScroll(y: number): void {
    this.world.y = -y
    this.canvasMovedAt = performance.now()
    this.onDemand.markMoved()
  }

  /* TWO CLOCKS, AND THE ANSWER IS WHICH IS LATER.

     The back of a card is built on hover, which is right when a reader moves
     a pointer onto a card and wrong when a card moves under a pointer that
     is not going anywhere. A grid that scrolls under a resting pointer
     claims one card per row: measured on
     `/performers?sortby=name&perPage=100` at 1440, lite on, a scripted
     3000px scroll with the pointer on a card raises 8 claims, and with each
     of them building a back the same gesture read 463 frames, p95 25.1ms
     and a worst gap of 148.7ms, against 576 frames, p95 16.7ms and 52.7ms
     with the back turned off in settings.

     `pointerLed` is true when the last real pointer movement is more recent
     than the last canvas movement, which is exactly "the pointer brought the
     card here" and needs no threshold. `isScrolling` is the other half: how
     long after the canvas last moved the page still counts as moving, for
     the claim that was deferred and is waiting to be honoured.

     The listener is passive and writes one number. `movementX` on the
     boundary event would have answered the first question without it, and
     was rejected because it reads 0 for every claim on this rig, including
     the ones a real `Input.dispatchMouseEvent` caused: a signal that cannot
     be measured cannot be shipped. */
  pointerLed(): boolean {
    return this.pointerMovedAt > this.canvasMovedAt
  }

  isScrolling(): boolean {
    return performance.now() - this.canvasMovedAt < SCROLL_QUIET_MS
  }

  private canvasMovedAt = 0
  private pointerMovedAt = 0
  private onPointerMove = (): void => {
    this.pointerMovedAt = performance.now()
  }

  /* How many card backs have been built. "The scroll no longer builds backs"
     and "a resting pointer still gets one" are the two halves of the
     deferral, and neither can be read off a canvas. */
  backsBuilt = 0

  createCard(
    p: CardSubject,
    x: number,
    y: number,
    selected: boolean,
    favourite: boolean,
    onPlateHits: (hits: PlateHit[]) => void = () => {},
  ): CardHandle {
    return new CardHandle(
      this,
      p,
      x,
      y,
      this.cardW,
      this.cardH,
      selected,
      favourite,
      onPlateHits,
    )
  }

  /* ── budgeted pipeline ────────────────────────────────────────────── */

  thumbSpecFor(p: CardSubject): ThumbSpec | null {
    const own = p.image_path || null
    const f = frontPicture(p.id, p.custom_fields, own)
    if (!f) return null
    return { key: pictureSig(f.url, f.pic), url: f.url, pic: f.pic, fallback: f.url !== own ? own : null }
  }

  requestThumb(spec: ThumbSpec, handle: CardHandle): void {
    const src = spec.key
    if (!this.thumbSpecs.has(src)) this.thumbSpecs.set(src, spec)
    const hit = this.thumbs.get(src)
    if (hit) {
      hit.refs++
      this.thumbs.delete(src)
      this.thumbs.set(src, hit) /* LRU touch */
      handle.receiveThumb(hit.rt)
      return
    }
    let set = this.wantThumb.get(src)
    if (!set) {
      set = new Set()
      this.wantThumb.set(src, set)
      this.fetchQ.push(src)
    }
    set.add(handle)
  }

  cancelThumb(src: string, handle: CardHandle): void {
    this.wantThumb.get(src)?.delete(handle)
  }

  releaseThumb(src: string): void {
    const e = this.thumbs.get(src)
    if (e) e.refs--
  }

  /** One more hold on a picture already in the cache, or null when it is not
      there. The holder gives it back with releaseThumb. */
  retainThumb(src: string): Texture | null {
    const e = this.thumbs.get(src)
    if (!e) return null
    e.refs++
    return e.rt
  }

  requestPlate(handle: CardHandle): void {
    const key = handle.plateKey()
    const hit = this.plates.get(key)
    if (hit) {
      hit.refs++
      this.plates.delete(key)
      this.plates.set(key, hit)
      handle.receivePlate(hit.tex, hit.hits)
      return
    }
    this.plateQ.push(handle)
  }

  releasePlate(key: string): void {
    const e = this.plates.get(key)
    if (e) e.refs--
  }

  /* Called once per frame by the controller's ticker, so the budget is per
     frame rather than per scroll event. */
  pump(): void {
    if (this.destroyed) return
    /* The tilt is the one thing here that draws rather than queues, and it
       draws exactly one card. Its own first line returns when no card is
       hovered, so a resting grid pays a function call for it and nothing
       more. */
    this.tilt?.frame(performance.now())

    while (this.inflight < FETCH_MAX && this.fetchQ.length) {
      const src = this.fetchQ.shift()!
      const set = this.wantThumb.get(src)
      if (!set || set.size === 0) {
        this.wantThumb.delete(src)
        continue
      }
      /* A plain Image, not Pixi's loader. The POC used `Assets.load` and had
         to name `loadParser: 'loadTextures'` by hand, because Stash's image
         URLs carry no extension and every parser declined them. Loading the
         image ourselves sidesteps that, decodes off the main thread, and
         lets the whole cover-fit happen on a 2D canvas where the rounding
         is a clip rather than a tessellated Pixi mask. */
      const spec = this.thumbSpecs.get(src)
      if (!spec) {
        this.wantThumb.delete(src)
        continue
      }
      this.inflight++
      const done = (pic: HTMLImageElement | null): void => {
        this.inflight--
        if (pic) this.bakeQ.push({ src, img: pic })
        else if (spec.fallback && spec.url !== spec.fallback) {
          /* a picture named for the card that will not load: the
             performer's own, as the card is drawn without one */
          spec.url = spec.fallback
          spec.pic = null
          this.fetchQ.push(src)
        } else {
          this.wantThumb.delete(src)
          this.thumbSpecs.delete(src)
        }
      }
      /* An SVG with only a viewBox (Stash's default silhouette) is handed
         on as a sized copy, or Firefox draws it squeezed and a crop reads
         it at the wrong size: svgSize.ts. */
      const url = spec.url
      const viaImg = (): void => {
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => sizedPicture(img, url, done)
        img.onerror = () => done(null)
        canvasSafe(img, url)
        img.src = url
      }
      /* Resized to the card on the browser's image threads (prepare.ts),
         with the <img> as the way back for anything it declines. The
         region is what bakeThumb's cover-fit shows: the stored card crop
         when it still fits the file, else the top-anchored centre. */
      const res = pictureRes()
      const bw = Math.max(1, Math.round(this.cardW * res))
      const bh = Math.max(1, Math.round(this.cardH * res))
      const pic = spec.pic
      const aspect = this.cardW / this.cardH
      void prepareFit(url, bw, bh, (iw, ih) => {
        const crop = cropSource(pic, iw, ih, aspect)
        if (crop) return crop
        const s = Math.max(bw / iw, bh / ih)
        const rw = bw / s
        return [(iw - rw) / 2, 0, rw, bh / s]
      }).then(
        (prep) => {
          if (!prep) {
            viaImg()
            return
          }
          this.inflight--
          if (this.destroyed) {
            prep.bmp.close()
            return
          }
          this.bakeQ.push({ src, prep })
        },
        () => viaImg(),
      )
    }

    const deadline = this.budget.start()
    let n = 0
    while (this.bakeQ.length && (n < THUMB_BAKES_PER_FRAME || performance.now() < deadline)) {
      const { src, img, prep } = this.bakeQ.shift()!
      /* A PICTURE RESIZED FOR THE CARD SIZE BEFORE A RELAYOUT. Up to
         FETCH_MAX of them are on their way when the card size or the
         picture resolution changes (setCardSize, adopt), and a relayout
         empties the queues but cannot call them back. Baked, one was drawn
         from a bitmap made for the other size: stretched up from a smaller
         card, it was the blurry picture and the fresh fetch was thrown away
         as unwanted. Now it is let go here; the cards mounted after the
         relayout asked for the picture again, at their own size. */
      if (prep && !this.fitsBox(prep)) {
        prep.bmp.close()
        continue
      }
      const set = this.wantThumb.get(src)
      this.wantThumb.delete(src)
      if (!set || set.size === 0) {
        /* nobody wants it any more: drop the decode and move on */
        prep?.bmp.close()
        continue
      }
      n++
      const spec = this.thumbSpecs.get(src)
      const rt = prep ? this.bakePrepared(prep) : this.bakeThumb(img!, spec?.pic ?? null, isDefaultImage(spec ? spec.url : src))
      this.thumbs.set(src, { rt, refs: set.size })
      for (const h of set) h.receiveThumb(rt)
      this.evict(this.thumbs, (e) => e.rt.destroy(true))
    }

    let m = 0
    while (this.plateQ.length && (m < PLATE_BAKES_PER_FRAME || performance.now() < deadline)) {
      const handle = this.plateQ.shift()!
      if (handle.isDead()) continue
      m++
      const key = handle.plateKey()
      const existing = this.plates.get(key)
      if (existing) {
        existing.refs++
        handle.receivePlate(existing.tex, existing.hits)
        continue
      }
      const hits: PlateHit[] = []
      const tex = handle.bakeOwnPlate(hits)
      this.plates.set(key, { tex, hits, refs: 1 })
      handle.receivePlate(tex, hits)
      this.evict(this.plates, (e) => e.tex.destroy(true))
    }
  }

  /* A KEPT RENDERER HOLDS ONLY WHAT WAS IN VIEW, IN LITE. Its caches held
     every card mounted (the view and a 500 px band above and below it) and
     two rows more: measured on lite-big at the end of a browse, the kept
     performer grid was 103 textures, 93 MB of the 147 MB of textures on the
     page, on a list nobody was looking at (refract-notes/lite-2026-12). The
     next visit draws the cards it shows first from what is kept, so those
     stay, and the band is baked again as it comes into reach. `keep` holds
     the picture and plate keys of the cards that were in view. */
  private trimCancel: (() => void) | null = null

  /* Lite's trim of a kept renderer, once the next page has drawn: a one-pixel
     drawing buffer and only the cards that were in view (`keep`). */
  private trimLater(keep: Set<string> | null): void {
    this.cancelTrim()
    this.trimCancel = afterSettle(() => {
      this.trimCancel = null
      if (parked !== this || this.destroyed) return
      this.app.renderer.resize(1, 1)
      if (keep) this.keepOnly(keep)
    })
  }

  private cancelTrim(): void {
    this.trimCancel?.()
    this.trimCancel = null
  }

  private keepOnly(keep: Set<string>): void {
    for (const [k, e] of this.thumbs) {
      if (e.refs > 0 || keep.has(k)) continue
      e.rt.destroy(true)
      this.thumbs.delete(k)
    }
    for (const [k, e] of this.plates) {
      if (e.refs > 0 || keep.has(k)) continue
      e.tex.destroy(true)
      this.plates.delete(k)
    }
  }

  private evict<E extends { refs: number }>(map: Map<string, E>, free: (e: E) => void): void {
    if (map.size <= this.cacheMax) return
    for (const [k, e] of map) {
      if (map.size <= this.cacheMax) break
      if (e.refs <= 0) {
        free(e)
        map.delete(k)
      }
    }
  }

  /* ── internals shared with CardHandle ─────────────────────────────── */

  texFor(
    kind: 'glow' | 'hoverGlow' | 'base' | 'overlay' | 'label' | 'hoverRim',
    tier: Tier,
  ): Texture | undefined {
    if (kind === 'glow') return this.glowTex.get(tier.name)
    if (kind === 'hoverGlow') return this.tierHoverGlowTex.get(tier.name)
    if (kind === 'base') return this.baseTex.get(tier.name)
    if (kind === 'label') return this.labelTex.get(tier.name)
    if (kind === 'hoverRim') return this.hoverRimTex.get(tier.name)
    return this.overlayTex.get(tier.name)
  }

  plainTex(kind: 'base' | 'frame' | 'select' | 'check' | 'checkOn'): Texture {
    if (kind === 'base') return this.plainBase
    if (kind === 'select') return this.selectFrame
    if (kind === 'check') return this.checkOff
    if (kind === 'checkOn') return this.checkOn
    return this.plainFrame
  }

  /* `.grid-card:hover { border-color: rgba(var(--accent-rgb), 0.28) }` in
     03_cards.css, measured on the live card as rgba(168,85,247,0.28)
     against rgba(255,255,255,0.12) at rest. The canvas card reacted to the
     pointer with nothing but the favourite heart until 2026-09-06.

     UNTIERED ONLY. A tiered card's overlay sprite IS its tier frame, so
     swapping that texture would take the tier away for as long as the
     pointer was on the card; the tiered rim is its own sprite over the
     overlay (`hoverRim` below), which is what the review asked for. */
  plainHoverTex(): Texture {
    if (!this.plainHoverFrame) {
      this.plainHoverFrame = bakeHoverFrame(this.cardW, this.cardH, this.accent)
    }
    return this.plainHoverFrame
  }

  /* The other half of the same CSS rule. `.grid-card:hover` is a border
     colour AND a box-shadow: `0 0 0 1px rgba(accent,.14)`,
     `0 0 40px 6px rgba(accent,.22)`, `0 0 90px 18px rgba(accent,.09)`.
     Only the border was being answered, so an untiered card gained a rim
     and no atmosphere. Lite mode drops it, the way it drops every other
     halo (section 5). */
  plainHoverGlowTex(): Texture | null {
    if (this.cfg.lite) return null
    if (!this.plainHoverGlow) {
      this.plainHoverGlow = bakeHoverGlow(this.cardW, this.cardH, this.accent)
    }
    return this.plainHoverGlow
  }

  /* Cover-fit and rounded into ONE card-sized render texture; the caller
     frees the full-resolution source right after. GPU cost per performer
     drops from the decoded original to one card.

     NO BOTTOM SCRIM. This baked a 130px wash from transparent to
     rgba(7,9,14,0.72) over the foot of every thumbnail, to help the stat
     strip read. The DOM card has nothing of the kind: measured card-relative
     against it on the same performer, the two pictures were identical to
     y=340 (deltas of -1.3, -0.7 and +0.3 luminance) and then diverged, -39
     at the country line, -65 across the strip, -78 at the card's bottom
     edge and up to -97 on a second card. P1: the image is the subject, and
     a sixth of it was being dimmed to make chrome easier to read. The strip
     carries its own legibility now that it is glass over the picture rather
     than a slab under one. The placeholder tint below is the other lane's
     and stays: it darkens nothing, it recolours a white silhouette that has
     no picture to protect. */
  /* The same card-sized, rounded texture as bakeThumb, from a picture
     already resized to the card (prepare.ts): one 1:1 copy, then the bitmap
     is let go. A prepared picture is never the default silhouette, so the
     tint below does not apply. */
  private bakePrepared(prep: Prepared): Texture {
    const w = this.cardW
    const h = this.cardH
    const res = pictureRes()
    const cv = document.createElement('canvas')
    cv.width = Math.max(1, Math.round(w * res))
    cv.height = Math.max(1, Math.round(h * res))
    const ctx = cv.getContext('2d')!
    ctx.scale(res, res)
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, RADIUS)
    ctx.clip()
    /* ONE TO ONE, IN THE CANVAS'S OWN PIXELS. The bitmap is already the
       card's size in device pixels; drawn to the card's CSS size under the
       resolution's scale it was resampled a second time, by a fraction of a
       pixel (273.2 CSS px is 546.4 device px into a 546 px canvas), and a
       bilinear draw at a fractional offset is a blur. Measured on neutral
       slanted edges (refract-notes/perfpics), the 10-90% edge rise was 0.15
       to 0.5 px wider than 1.29.3's single drawImage in Chrome and Firefox;
       copied 1:1 it is within 0.05 px of it. The offset is rounded to a
       whole pixel, at most half a device pixel from the exact crop, and the
       part over the box's size is split evenly (a stored crop's box is the
       card's unrounded aspect). */
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    const W = cv.width
    const H = cv.height
    const x = Math.min(Math.max(0, Math.round(prep.sx + (prep.sw - W) / 2)), Math.max(0, prep.bmp.width - W))
    const y = Math.min(Math.max(0, Math.round(prep.sy + (prep.sh - H) / 2)), Math.max(0, prep.bmp.height - H))
    ctx.drawImage(prep.bmp, x, y, W, H, 0, 0, W, H)
    prep.bmp.close()
    this.preparedBaked++
    return Texture.from(cv)
  }

  /* Whether a prepared picture was resized for the canvas a bake would make
     now (bakePrepared). */
  private fitsBox(prep: Prepared): boolean {
    const res = pictureRes()
    return prep.boxW === Math.max(1, Math.round(this.cardW * res)) && prep.boxH === Math.max(1, Math.round(this.cardH * res))
  }

  private bakeThumb(img: HTMLImageElement, pic: CardPicture | null, silhouette: boolean): Texture {
    const w = this.cardW
    const h = this.cardH
    const res = pictureRes()
    const cv = document.createElement('canvas')
    cv.width = Math.max(1, Math.round(w * res))
    cv.height = Math.max(1, Math.round(h * res))
    const ctx = cv.getContext('2d')!
    ctx.scale(res, res)
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, RADIUS)
    ctx.clip()
    /* cover-fit, top-anchored. Stash's own rule on the card image is
       `object-fit: cover` with `object-position: top`, which is an offset of
       0, not a nudge. This took 0.3 of the overflow until 2026-09-06, on the
       reasoning that faces sit near the top; side by side against the DOM
       card that visibly loses the top of the frame. */
    const iw = img.naturalWidth || 1
    const ih = img.naturalHeight || 1
    /* A STORED CARD CROP is drawn exactly (the crop rectangle, cover-fitted
       and centred when the card is not 2:3); one cut from a picture of
       another size is stale and the card is drawn as it is without one. */
    const crop = cropSource(pic, img.naturalWidth, img.naturalHeight, w / h)
    if (crop) {
      ctx.drawImage(img, crop[0], crop[1], crop[2], crop[3], 0, 0, w, h)
    } else {
      const s = Math.max(w / iw, h / ih)
      ctx.drawImage(img, (w - iw * s) / 2, 0, iw * s, ih * s)
    }
    /* A PERFORMER WITH NO IMAGE IS NOT A WHITE WALL.

       Stash serves a flat white silhouette for a performer with no picture,
       and `03_cards.css:174` recolours it in place with an feFlood filter:
       the accent at `flood-opacity: 0.55`, composited `in` against the
       source, so the shape keeps its own alpha and takes the accent's hue.
       The rule is gated on `img[src*="default=true"]` and the canvas has no
       `img`, so it never matched: measured over the same 160x200 torso, the
       canvas read 252,252,252 with 16,248 pixels over luminance 110 where
       the DOM card read 69,46,91 with none. 234 of this library's 1,261
       performers have no image, so roughly seven cards of a forty-card page
       were the brightest objects on the screen. P1, and 6.22 rule 1: a
       repeated placeholder has to recede.

       `source-in` is the feComposite: the result takes the fill's colour and
       the product of the two alphas, which is the filter's own arithmetic
       rather than an impression of it. */
    if (silhouette) {
      ctx.save()
      ctx.globalCompositeOperation = 'source-in'
      ctx.fillStyle = rgba(this.accent, DEFAULT_IMAGE_TINT)
      ctx.fillRect(0, 0, w, h)
      ctx.restore()
    }
    return Texture.from(cv)
  }

  /* ── static bakes ─────────────────────────────────────────────────── */

  private bakeAll(): void {
    const w = this.cardW
    const h = this.cardH
    this.plainBase = bakePlainBase(w, h, this.cfg.reducedTransparency)
    this.plainFrame = bakePlainFrame(w, h)
    this.selectFrame = bakeSelectFrame(w, h, this.accent, this.accentBright)
    this.checkOff = bakeCheck(false, this.accent, this.accentBright)
    this.checkOn = bakeCheck(true, this.accent, this.accentBright)
    this.heartOn = bakeHeart(true)
    this.heartOff = bakeHeart(false)
    this.twinkleTex = bakeTwinkleHearts()
    if (this.cfg.tiers) {
      /* No halo under reduced motion: the tier halo is the breathe
         animation, and the theme's fixed block stops it. Lite drops it for
         its own reason (section 5). */
      const still = this.cfg.reducedMotion
      for (const t of ALL_TIERS) {
        if (!this.cfg.lite && !still) this.glowTex.set(t.name, bakeGlow(t, w, h))
        this.baseTex.set(t.name, bakeBase(t, w, h))
        if (this.cfg.hideTier) {
          this.overlayTex.set(t.name, bakeTierFrame(t, w, h, still))
          continue
        }
        /* Perfect's letters move, so with motion allowed they come off the
           overlay and onto their own tinted sprite. Under reduced motion the
           overlay keeps them, static, in the rainbow it already carries: P5
           lets the movement go, not the colour. */
        const cycles = !!t.rainbow && !this.cfg.reducedMotion
        this.overlayTex.set(t.name, bakeOverlay(t, w, h, !cycles, still))
        if (cycles) this.labelTex.set(t.name, bakeRibbonLabel(t))
      }
      for (const t of ALL_TIERS) {
        this.hoverRimTex.set(t.name, bakeTierHoverRim(t, w, h, this.accentBright))
        /* NOT gated on reduced motion the way the breathing halo is. The
           fixed block in 03_cards.css stops the ANIMATION; the per-tier
           `:hover` box-shadow is a plain important declaration and still
           applies, so a tiered card under reduced motion answers the
           pointer with this and nothing else. Lite drops every halo. */
        if (!this.cfg.lite) {
          this.tierHoverGlowTex.set(t.name, bakeTierHoverGlow(t, w, h))
        }
      }
    }
    this.setBudget()
  }

  /* Texture memory scales with the square of the card, so the cache shrinks
     as the cards grow. Lite keeps what is mounted and two rows more
     (liteMemory.ts), and lets the rest go now rather than at the next bake. */
  private setBudget(): void {
    const f = this.cardW / 273
    const max = Math.max(48, Math.min(150, Math.round(150 / (f * f))))
    this.cacheMax = this.cfg.lite
      ? Math.min(max, liteCacheMax(this.app.screen.width, this.app.screen.height, this.cardW, this.cardH))
      : max
    this.evict(this.thumbs, (e) => e.rt.destroy(true))
    this.evict(this.plates, (e) => e.tex.destroy(true))
  }

  private removeListeners(): void {
    window.removeEventListener('pointermove', this.onPointerMove)
  }

  private dropStatics(): void {
    for (const m of [this.glowTex, this.tierHoverGlowTex, this.baseTex, this.overlayTex,
      this.labelTex, this.hoverRimTex]) {
      for (const t of m.values()) t.destroy(true)
      m.clear()
    }
    this.plainBase?.destroy(true)
    this.plainFrame?.destroy(true)
    this.plainHoverFrame?.destroy(true)
    this.plainHoverFrame = null
    this.plainHoverGlow?.destroy(true)
    this.plainHoverGlow = null
    this.selectFrame?.destroy(true)
    this.checkOff?.destroy(true)
    this.checkOn?.destroy(true)
    this.heartOn?.destroy(true)
    this.heartOff?.destroy(true)
    for (const t of this.twinkleTex ?? []) t.destroy(true)
  }

  /* Only the plates. Used when a country flag lands after its card was
     already drawn: the thumbnails are unaffected and re-fetching them would
     be a visible flash for nothing. */
  /* ── the back's own bakes ─────────────────────────────────────────────
     All three are lazy: a grid nobody turns over bakes none of them, which
     is what keeps "frame cost at rest unchanged" true by construction. */

  backFrame(tier: Tier): Texture {
    const hit = this.backFrameTex.get(tier.name)
    if (hit) return hit
    const tex = bakeTierFrame(tier, this.cardW, this.cardH, this.cfg.reducedMotion)
    this.backFrameTex.set(tier.name, tex)
    return tex
  }

  flipTab(hovered: boolean): Texture {
    if (hovered) {
      if (!this.tabHoverTex) this.tabHoverTex = bakeFlipTab(true, this.accent)
      return this.tabHoverTex
    }
    if (!this.tabTex) this.tabTex = bakeFlipTab(false, this.accent)
    return this.tabTex
  }

  /* The back's configuration, and a signature of it, read together so the
     two can never disagree about which preferences the baked faces carry. */
  backCfg: BackConfig = readBackConfig()
  private backSig: string = backSignature(this.backCfg)

  private readBack(): void {
    this.backCfg = readBackConfig()
    this.backSig = backSignature(this.backCfg)
  }

  /** The signature the baked back faces were drawn with, for the harness. */
  backSignature(): string {
    return this.backSig
  }

  private dropBackStatics(): void {
    for (const t of this.backFrameTex.values()) t.destroy(true)
    this.backFrameTex.clear()
    for (const t of this.sashTex.values()) t.destroy(true)
    this.sashTex.clear()
  }

  /* THE BACK'S PREFERENCES ARE READ LIVE, NOT ONCE AT CONSTRUCTION.

     `readBackConfig` used to run exactly twice: in this field's initialiser
     and in `setCardSize`. That is one pass too early for the one switch on it
     that refract.js publishes LATE. The card-element classes
     (`refract-cb-hide-media`, `refract-pc-hide-back` and the rest) go on the
     body in `applyCardElemClasses` at `refractInit`, so a grid constructed
     after boot reads them correctly; `refract-cb-tray-off` is written by
     `applyBackClasses`, whose only boot-time caller is the consolidated
     mutation watcher's debounced `runAll()`. So the grid was constructed,
     read "tray on", baked the gallery face with a tray, and never looked
     again: the reader who had turned the tray off got it anyway, and the face
     was pixel-identical with the switch either way. The repair that proved
     the diagnosis was a zoom change, because that is the one thing that
     called `setCardSize`.

     So the answer is the same one the front already has: a signature,
     compared on the same 250ms poll `refreshConfig` runs on, which is how
     every other body class the customiser can flip reaches the drawing. Two
     grades of change, because they cost differently:

     - `face`: everything the baked face carries. Each card that has actually
       baked a back bakes it again; nothing is dropped from a cache, and the
       fronts, the thumbnails and the targets are untouched. A full relayout
       here would drop every thumbnail and re-fetch it, which at boot is a
       visible blank-and-fill for a preference that changed nothing on the
       front. The tier frame and the sash are deliberately NOT dropped: both
       are baked from the tier, the card size and `reducedMotion` and read no
       back preference at all, and dropping them took out textures that live
       sprites were still holding. Measured: the flipped card went from mean
       luminance 127.84 to 15.53 and the console carried one
       `Cannot read properties of null (reading 'alphaMode')`, which is Pixi
       being handed a destroyed texture.
     - `layout`: `hideBack` takes the flip control and its 44px target off
       every card, and `hideMbTier` adds or removes a sprite in the back's
       stack rather than repainting one. Both change what is built rather than
       what is drawn, so both go through the relayout that already builds it. */
  refreshBackConfig(): 'same' | 'face' | 'layout' {
    const next = readBackConfig()
    const sig = backSignature(next)
    if (sig === this.backSig) return 'same'
    const structural =
      next.hideBack !== this.backCfg.hideBack || next.hideMbTier !== this.backCfg.hideMbTier
    this.backCfg = next
    this.backSig = sig
    return structural ? 'layout' : 'face'
  }

  /* Does this grid draw a back at all. Both anatomies are baked, so the only
     card without one is the card the DOM has no flip tab on either:
     `refract-pc-hide-back` takes the tab off every card and leaves a plain
     picture. */
  drawsBack(): boolean {
    return !this.backCfg.hideBack
  }

  /* Does the face this grid turns to carry the tier sash. The gallery back
     does, because it is the front's own shell; the dossier does not. */
  backSash(): boolean {
    return effectiveBackStyle(this.backCfg) === 'gallery' && !this.backCfg.hideMbTier
  }

  /* THE GALLERY BACK KEEPS THE SASH AND THE DOSSIER DOES NOT, and on this
     surface the frame and the sash are one texture.

     On the DOM card the back's sash is a CLONE of the front's
     `.refract-pc-tier-label`, carried INSIDE `.refract-card-back`, so it
     survives the `visibility: hidden` every other child of a turned card
     takes and it sits OVER the back's own picture. The dossier has no sash
     at all -- its tier is a chip in its title bar. So the gallery back gets
     a sash of its own, above the back sprite; the front's copy stays where
     it is, under it, along with the tier bleed, which is what the DOM does
     too (an inset box-shadow paints under a child).

     It is baked rather than borrowed from the front's overlay for two
     reasons. It has to be over the back and the overlay is under it. And it
     has its own hide gate: `refract-pc-hide-tier` carries
     `:not(.refract-mb-sash)`, so a reader can turn the ribbon off on the
     picture side and keep it on the back, and in that arrangement the
     front's overlay carries no sash to borrow.

     Perfect's letters cycle on their own tinted sprite where the front has
     one, and are drawn INTO this bake where it does not -- which is what
     reduced motion already does with them: P5 lets the movement go, not the
     colour. */
  private sashTex = new Map<string, Texture>()

  sashOnly(tier: Tier): Texture {
    const hit = this.sashTex.get(tier.name)
    if (hit) return hit
    const tex = bakeOverlay(
      tier,
      this.cardW,
      this.cardH,
      !this.labelTex.has(tier.name),
      this.cfg.reducedMotion,
      false,
    )
    this.sashTex.set(tier.name, tex)
    return tex
  }

  dropPlateCache(): void {
    for (const e of this.plates.values()) e.tex.destroy(true)
    this.plates.clear()
    this.plateQ = []
  }

  private dropCaches(): void {
    for (const e of this.thumbs.values()) e.rt.destroy(true)
    this.thumbs.clear()
    for (const e of this.plates.values()) e.tex.destroy(true)
    this.plates.clear()
    this.wantThumb.clear()
    this.thumbSpecs.clear()
    this.fetchQ = []
    for (const b of this.bakeQ) b.prep?.bmp.close()
    this.bakeQ = []
    this.plateQ = []
  }

  /* Every performer that left the page gives its GPU memory back. Called
     when the `performers` prop changes: anything still referenced by a live
     card keeps its refcount and survives. */
  releaseUnreferenced(): void {
    for (const [k, e] of this.thumbs) {
      if (e.refs <= 0) {
        e.rt.destroy(true)
        this.thumbs.delete(k)
      }
    }
    for (const k of this.thumbSpecs.keys()) {
      if (!this.thumbs.has(k) && !this.wantThumb.has(k)) this.thumbSpecs.delete(k)
    }
    for (const [k, e] of this.plates) {
      if (e.refs <= 0) {
        e.tex.destroy(true)
        this.plates.delete(k)
      }
    }
  }

  /* Set by the controller: a flag arriving after a plate was baked means
     that plate is missing its picture, and the only cure is to bake it
     again. Rare (once per country per session) and cheap. */
  onFlagReady: () => void = () => {}

  bakePlateFor(p: CardSubject, tier: Tier | null, hitsOut: PlateHit[]): Texture {
    return bakePlate(
      p,
      this.cfg.tiers ? tier : null,
      this.cfg,
      this.accent,
      this.accentBright,
      this.cardW,
      this.cardH,
      this.onFlagReady,
      hitsOut,
    )
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    if (parked === this) parked = null
    releaseContext(this.held)
    this.held = null
    this.cancelTrim()
    this.removeListeners()
    this.tilt?.destroy()
    this.tilt = null
    this.dropCaches()
    this.dropStatics()
    try {
      this.app.destroy(true, { children: true, texture: true })
    } catch {
      /* an application that never finished init has nothing to destroy */
    }
  }
}

/* ── per-card handle ──────────────────────────────────────────────────
   Owns the sprite stack for one card and ALL of its animation. The DOM
   never animates: the hit rects stay put and the canvas does the moving. */
export class CardHandle {
  container = new Container()
  readonly tier: Tier | null
  private r: GridRenderer
  private p: CardSubject
  private glow: Sprite | null = null
  private thumb: Sprite
  private plate: Sprite
  private heart: Sprite
  private overlay: Sprite
  private selection: Sprite | null = null
  private ribbonLabel: Sprite | null = null
  /* the gallery back's copy of the tier sash, over the face */
  private backSashSprite: Sprite | null = null
  /* Hover: the tiered card's rim, over the tier frame rather than instead
     of it, and the untiered card's accent halo, under the card. */
  private hoverRim: Sprite | null = null
  private hoverGlow: Sprite | null = null
  /* A tiered card's two halos: the breathing one and the one its `:hover`
     rule declares instead of it. One sprite, two textures, because the CSS
     is one box-shadow property with two values. Either may be null (no
     breathing halo under reduced motion, no halo at all in lite). */
  private glowRest: Texture | null = null
  private glowHover: Texture | null = null
  /* THE UNTIERED HALO'S OWN TRANSITION, which is not symmetric and is not
     the one 03_cards.css line 43 declares.

     `cardTiltBind`'s `onEnter` writes an INLINE `transition: transform
     0.22s TILT_EASING` on the card (refract.js line 12086), and a CSS
     transition reads its properties from the after-change style, so the
     rule's `box-shadow var(--dur-enter) ease` is not in force while the
     pointer arrives: the halo and the border STEP on. `onLeave` writes
     `transform 400ms TILT_EASING, box-shadow 0.22s ease` (line 12111), so
     the halo FADES on the way out and the border still steps.

     Measured on the theme's own card at 1440, reading `getComputedStyle`
     every 1 to 3 ms through a real pointer enter and leave: on enter the
     first sample after the move already carries all four hover layers at
     full strength; on leave the layers interpolate, 0.994 of the way at
     4 ms, 0.53 at 20 ms, 0.416 at 62 ms. The canvas stepped both ways,
     which is the half of "hover effects jump at you" that is about time
     rather than shape.

     Where the tilt does NOT bind (reduced motion, lite) the inline
     transition is never written and the rule governs, so the halo eases
     BOTH ways at `--dur-enter`. */
  private hoverFade = new Eased(easeCss, 0)
  private check: Sprite
  private particleLayer: Container | null = null
  private particles: { sp: Sprite; size: number; peak: number; dur: number; delay: number }[] = []
  /* ── the flip ─────────────────────────────────────────────────────── */
  /** the baked back face, and the tab that turns to it */
  private back: Sprite | null = null
  private tab: Sprite | null = null
  private backTex: Texture | null = null
  private backHits: BackHit[] = []
  private backData: BackData | null | 'error' = null
  private backAsked = false
  private flipped = false
  /** cos of the turn angle: 1 face-on, 0 edge-on */
  private flipX = 1
  /** seconds, from the same clock `tick` is given; -1 when not turning */
  private flipStart = -1
  /** the face the turn is heading to */
  private flipTo = false
  /** frames still owed to a reduced-motion snap */
  private snap = 0
  /** the previous tick's clock, so the tab's slide is time-based */
  private lastTick = -1
  private tabShown = false
  private tabHovered = false
  /** 0 at the edge, 1 fully out; the tab's own 0.18s slide */
  private tabT = 0
  private thumbAcquired = false
  /** the cache key of the picture this card's front draws, null for none */
  private thumbKey: string | null = null
  /** a picture being replaced: released once the new one is in, not before */
  private staleThumb: string | null = null
  private plateAcquired = false
  private dead = false
  private hovered = false
  private selected: boolean
  /* The favourite state is OURS, never the prop's. Stash's performers come
     out of Apollo's cache and the cache freezes them: `p.favorite = next`
     threw "Cannot assign to read only property 'favorite'" on the first real
     click, which killed the handler before the mutation was ever sent. The
     heart looked inert and nothing was logged anywhere the user would see. */
  private fav: boolean
  private phase: number
  private cx: number
  private cy: number
  private w: number
  private h: number

  constructor(
    r: GridRenderer,
    p: CardSubject,
    x: number,
    y: number,
    w: number,
    h: number,
    selected: boolean,
    favourite: boolean,
    onPlateHits: (hits: PlateHit[]) => void = () => {},
  ) {
    this.r = r
    this.p = p
    /* Assigned before requestPlate: a plate already in the cache is handed
       back synchronously, so a callback set after the constructor would miss
       every card but the first of its kind. */
    this.onPlateHits = onPlateHits
    this.w = w
    this.h = h
    this.selected = selected
    this.fav = favourite
    this.tier = r.cfg.tiers ? tierOf(p.rating100) : null
    /* a stable per-card phase, so breathing is not synchronised across the
       grid the way a shared clock would make it */
    this.phase = ((Number(p.id) || 0) % 97) / 97 * TAU
    this.cx = x + w / 2
    this.cy = y + h / 2
    this.container.pivot.set(w / 2, h / 2)
    this.container.position.set(this.cx, this.cy)

    /* `.grid-card:hover`'s accent halo, on an untiered card. Added before
       anything else so it sits UNDER the card, where the tier halo sits.

       UNTIERED ONLY, now that the tiers have their own hover halo. A tiered
       card used to be given this one under reduced motion, on the grounds
       that its breathing halo is gone there and it would otherwise answer
       the pointer with nothing; what the theme actually paints on a tiered
       card under reduced motion is that tier's own `:hover` box-shadow,
       which `glowHover` below now carries at every motion setting. */
    if (!this.tier) {
      const hg = r.plainHoverGlowTex()
      if (hg) {
        const sp = new Sprite(hg)
        sp.position.set(-GLOW_PAD, -GLOW_PAD)
        sp.setSize(w + GLOW_PAD * 2, h + GLOW_PAD * 2)
        sp.visible = false
        sp.alpha = 0
        this.container.addChild(sp)
        this.hoverGlow = sp
      }
    }

    /* Lite mode kills glow halos outright (section 5), which is why both
       textures can be missing; reduced motion kills only the breathing one. */
    if (this.tier && !r.cfg.lite) {
      this.glowRest = r.texFor('glow', this.tier) ?? null
      this.glowHover = r.texFor('hoverGlow', this.tier) ?? null
      const tex = this.glowRest ?? this.glowHover
      if (tex) {
        const glow = new Sprite(tex)
        glow.position.set(-GLOW_PAD, -GLOW_PAD)
        glow.setSize(w + GLOW_PAD * 2, h + GLOW_PAD * 2)
        glow.alpha = this.glowRest ? 1 : 0
        this.container.addChild(glow)
        this.glow = glow
      }
    }

    const base = new Sprite(
      this.tier ? (r.texFor('base', this.tier) ?? r.plainTex('base')) : r.plainTex('base'),
    )
    base.setSize(w, h)
    this.container.addChild(base)

    this.thumb = new Sprite()
    this.thumb.visible = false
    this.container.addChild(this.thumb)

    /* 16_playing_card.css z-order: the heart emblem sits under the plate
       text, the twinkles over both, the ribbon on top striking through the
       heart. */
    const heart = new Sprite(favourite ? r.heartOn : r.heartOff)
    heart.anchor.set(0.5)
    heart.position.set(w - HEART_RIGHT, HEART_TOP)
    heart.setSize(heartBox(HEART_SIZE), heartBox(HEART_SIZE))
    this.container.addChild(heart)
    this.heart = heart

    this.plate = new Sprite()
    this.plate.visible = false
    this.container.addChild(this.plate)

    this.ensureParticles(favourite)

    const overlay = new Sprite(
      this.tier ? (r.texFor('overlay', this.tier) ?? r.plainTex('frame')) : r.plainTex('frame'),
    )
    overlay.setSize(w, h)
    this.container.addChild(overlay)
    this.overlay = overlay

    /* The tiered hover rim, directly over the tier frame. Invisible at
       rest; `setHover` is the only thing that shows it. */
    if (this.tier) {
      const rimTex = r.texFor('hoverRim', this.tier)
      if (rimTex) {
        const rim = new Sprite(rimTex)
        rim.setSize(w, h)
        rim.visible = false
        this.container.addChild(rim)
        this.hoverRim = rim
      }
    }

    /* Perfect's ribbon letters, when they cycle: the same rotated bar the
       sash sits on, so the two land on each other exactly. */
    const labelTex = this.tier ? r.texFor('label', this.tier) : undefined
    if (labelTex) {
      const REM = 14
      const barW = 11 * REM
      const barH = 0.3 * REM * 2 + 0.72 * REM + 2
      const sp = new Sprite(labelTex)
      sp.anchor.set(0.5)
      sp.setSize(barW, barH + RIBBON_LABEL_PAD)
      sp.rotation = Math.PI / 4
      sp.position.set(w + 3 * REM - barW / 2, 1.4 * REM + barH / 2)
      this.container.addChild(sp)
      this.ribbonLabel = sp
    }

    /* 6.19's checkbox, which the canvas had no drawing of at all: the only
       ways into a selection were the toolbar's ellipsis menu and Space on a
       focused card. Top-left, invisible until the card is hovered or it is
       checked, exactly where Stash's own `.card-check` sits. */
    const check = new Sprite(r.plainTex('check'))
    check.anchor.set(0.5)
    check.setSize(CHECK_BOX, CHECK_BOX)
    check.position.set(CHECK_LEFT + CHECK_SIZE / 2, CHECK_TOP + CHECK_SIZE / 2)
    check.visible = false
    this.container.addChild(check)
    this.check = check

    this.syncSelection()
    this.syncCheck()
    this.syncHeart()

    const spec = r.thumbSpecFor(p)
    if (spec) {
      this.thumbKey = spec.key
      r.requestThumb(spec, this)
    }
    r.requestPlate(this)

    r.world.addChild(this.container)
  }

  /* Twinkling heart vignette on favourited cards, porting
     refractBuildHearts(): hearts crowd the card edges around a central
     void, bigger and brighter at the rim, each pulsing on its own staggered
     cycle. Sprites only, so a frame is transform and alpha writes.
     prefers-reduced-motion takes the whole vignette off. */
  private ensureParticles(on: boolean): void {
    if (this.r.cfg.reducedMotion) return
    /* The Favourite hearts switch is off: no vignette. A change of the switch
       is in the config signature, so every card is rebuilt and none is left
       holding a layer from before. */
    if (this.r.cfg.hideHearts) return
    if (on && !this.particleLayer) {
      const layer = new Container()
      const mask = new Graphics().roundRect(0, 0, this.w, this.h, RADIUS).fill(0xffffff)
      layer.addChild(mask)
      layer.mask = mask
      const COUNT = 22
      const BAND = 0.3
      let placed = 0
      let guard = 0
      while (placed < COUNT && guard < COUNT * 50) {
        guard++
        const x = Math.random()
        const y = Math.random()
        const edge = Math.min(x, 1 - x, y, 1 - y)
        const t = edge / BAND
        if (t >= 1) continue /* the central void */
        if (Math.random() > Math.pow(1 - t, 1.7)) continue /* vignette falloff */
        const depth = 1 - t

        const sp = new Sprite(this.r.twinkleTex[(Math.random() * this.r.twinkleTex.length) | 0])
        sp.anchor.set(0.5)
        sp.position.set(x * this.w, y * this.h)
        sp.rotation = ((Math.random() * 46 - 23) * Math.PI) / 180
        layer.addChild(sp)
        this.particles.push({
          sp,
          size: 9 + depth * 16,
          peak: 0.4 + depth * 0.55,
          dur: 2.4 + Math.random() * 2.8,
          delay: Math.random() * 3.5,
        })
        placed++
      }
      this.container.addChildAt(layer, this.container.getChildIndex(this.plate) + 1)
      this.particleLayer = layer
    } else if (!on && this.particleLayer) {
      this.particleLayer.destroy({ children: true })
      this.particleLayer = null
      this.particles = []
    }
  }

  /* Hidden at rest in BOTH states, revealed while the card is hovered, and
     never beating. Measured off the live playing card on 2026-09-06 rather
     than read off one stylesheet, because two rules disagree and the later
     one wins:

       Stash        button.favorite-button.not-favorite.hide-not-favorite
                    { opacity: 0 }, and .performer-card:hover .not-favorite
                    { opacity: 1 }
       03_cards.css .favorite-button.favorite { animation: refractHeartbeat }
       16_playing   body.refract-perf-layout-card .performer-card
                    .favorite-button.favorite { opacity: 0 !important;
                    animation: none !important }, with :hover { opacity: 1
                    !important }

     16 loads last, carries !important and is gated on exactly the layout
     this grid draws, so in playing-card mode the twinkle vignette is the
     favourite indicator and the heart is the unfavourite affordance, which
     is what its own comment says it is for. Computed opacity on the live
     card, favourite id 5 and unfavourited id 1691: 0 and 0 at rest, 1 and 1
     with the card hovered, animationName "none" throughout.

     What was wrong before was the unfavourited half: it drew the heart at
     rest, where the DOM draws nothing. */
  private syncHeart(): void {
    this.heart.texture = this.fav ? this.r.heartOn : this.r.heartOff
    /* UNDER REDUCED MOTION THE HEART IS THE FAVOURITE INDICATOR.

       In this layout the twinkling vignette is what says "favourite" and the
       icon is hidden at rest, which is `16_playing_card.css`'s own stated
       intent. Reduced motion takes the vignette away, and with the icon
       hidden too a favourited card then says nothing at all, at rest or
       otherwise. P5 lets an EFFECT disappear; this is information, and 6.22
       rule 2 wants the states to stay distinguishable. So with motion
       reduced the favourite's heart shows at rest, static and with no
       heartbeat, and the unfavourited card is unchanged. */
    /* ...and nothing on the front face is visible while the card is turned
       over: on the DOM every child but the back and the tab goes
       `visibility: hidden`, and the heart is one of them. */
    this.heart.visible =
      !this.r.cfg.hideHearts &&
      !this.flipped && (this.hovered || (this.fav && this.r.cfg.reducedMotion))
  }

  /* 6.19: the checkbox is invisible until the card is hovered or checked,
     and checked fills accent. On the canvas that is a rim rather than a
     control, because the control is the DOM hit rect. */
  /* The checkbox itself. Two faces, one sprite: the empty ring the DOM shows
     on hover and the accent-filled tick it shows when checked. Visibility is
     the DOM's own rule, `.card:hover .card-check, .card-check:checked`. */
  private syncCheck(): void {
    this.check.texture = this.selected
      ? this.r.plainTex('checkOn')
      : this.r.plainTex('check')
    this.check.visible = !this.flipped && (this.hovered || this.selected)
  }

  private syncSelection(): void {
    if (this.selected && !this.selection) {
      const sp = new Sprite(this.r.plainTex('select'))
      sp.setSize(this.w, this.h)
      this.container.addChildAt(sp, this.container.getChildIndex(this.overlay))
      this.selection = sp
    } else if (!this.selected && this.selection) {
      this.selection.destroy()
      this.selection = null
    }
  }

  pid(): string {
    return this.p.id
  }

  /* The plate is a function of the performer AND of everything that changes
     how it is drawn, so the key has to carry both or a settings change would
     serve a stale texture out of the cache. EVERYTHING THE PLATE DRAWS is in
     it since new data for a performer on the page stopped emptying the whole
     cache (grid.ts, setPerformers): that emptying had been the only thing
     between an edited name, a new rating or a new scene count and the plate
     baked before it. */
  plateKey(): string {
    if (this.plateKeyMemo === null) {
      this.plateKeyMemo = this.p.id + '|' + (this.tier ? this.tier.name : '-') + '|' + plateSignature(this.p)
    }
    return this.plateKeyMemo
  }
  private plateKeyMemo: string | null = null

  /* THE PICTURE AN EARLIER CARD FOR THIS PERFORMER SHOWED, held until this
     card's own lands. A performer whose data changed while on the page is
     remounted (grid.ts, refreshCard), and an edit gives the picture a new
     address (Stash puts the performer's update time on it), so the new card
     would otherwise draw no picture until the new one was fetched and baked.
     Held as the stale picture, the one refreshPicture keeps for the same
     reason: receiveThumb lets it go when the new one is in, and destroy. */
  holdThumb(from: CardHandle): void {
    if (this.dead || this.thumbAcquired || this.staleThumb || !this.thumbKey) return
    const key = from.thumbAcquired ? from.thumbKey : from.staleThumb
    if (!key) return
    const tex = this.r.retainThumb(key)
    if (!tex) return
    this.staleThumb = key
    showPic(this.thumb, tex, this.hovered, this.r.app.renderer)
    this.thumb.setSize(this.w, this.h)
    this.thumb.visible = !this.flipped
  }

  /** Not hovered and not held by the tilt's reset: remounting it now changes
      nothing the eye is following. */
  get settled(): boolean {
    return !this.hovered && !this.r.tilt?.holds(this.container)
  }

  /** Whether the front has a picture to draw, its own or one held for it. */
  get pictureShown(): boolean {
    return this.thumbAcquired || this.staleThumb !== null
  }

  /** The picture and plate this card holds in the caches (`park`'s `keep`). */
  cacheKeys(): string[] {
    return this.thumbKey ? [this.thumbKey, this.plateKey()] : [this.plateKey()]
  }

  isDead(): boolean {
    return this.dead
  }

  bakeOwnPlate(hitsOut: PlateHit[]): Texture {
    this.plateAcquired = true
    return this.r.bakePlateFor(this.p, this.tier, hitsOut)
  }

  receiveThumb(rt: Texture): void {
    if (this.dead) {
      this.r.releaseThumb(this.thumbKey ?? '')
      return
    }
    this.thumbAcquired = true
    this.r.thumbsDrawn++
    showPic(this.thumb, rt, this.hovered, this.r.app.renderer)
    this.thumb.setSize(this.w, this.h)
    this.thumb.visible = true
    if (this.staleThumb) {
      this.r.releaseThumb(this.staleThumb)
      this.staleThumb = null
    }
  }

  /* The card-pictures sheet saved this performer's front or back. The front
     swaps to its new picture when that is baked (the old one stays up until
     then, so nothing blinks), and a back that was asked for is baked again. */
  refreshPicture(): void {
    if (this.dead) return
    const next = this.r.thumbSpecFor(this.p)
    const key = next ? next.key : null
    if (key !== this.thumbKey) {
      const old = this.thumbKey
      if (this.thumbAcquired && old) {
        if (this.staleThumb) this.r.releaseThumb(this.staleThumb)
        this.staleThumb = old
      } else if (old) {
        this.r.cancelThumb(old, this)
      }
      this.thumbAcquired = false
      this.thumbKey = key
      if (next) this.r.requestThumb(next, this)
      else if (this.staleThumb) {
        this.thumb.visible = false
        this.r.releaseThumb(this.staleThumb)
        this.staleThumb = null
      }
    }
    this.rebakeBack()
  }

  /* What the page allows a picture to show changed (pics.ts): the front
     shows its picture again, and a back that draws pictures is baked again. */
  syncPics(): void {
    if (this.dead) return
    if (this.pictureShown) syncPic(this.thumb, this.hovered, this.r.app.renderer)
    this.rebakeBack()
  }

  receivePlate(tex: Texture, hits: PlateHit[]): void {
    if (this.dead) {
      this.r.releasePlate(this.plateKey())
      return
    }
    this.plateAcquired = true
    this.plate.texture = tex
    this.plate.setSize(this.w, this.h)
    this.plate.visible = true
    /* The plate is baked a few frames after the card mounts, and its
       clickable parts (the country caption, the pills Stash links) are only
       known once it has been. The controller lays its own anchors over them
       when they arrive. */
    this.onPlateHits(hits)
  }

  /* Set by the controller, in the constructor. Default is a no-op so a
     handle built without one behaves exactly as it did. */
  onPlateHits: (hits: PlateHit[]) => void = () => {}

  setFav(on: boolean): void {
    if (this.dead) return
    this.fav = on
    this.ensureParticles(on)
    this.syncHeart()
  }

  setSelected(on: boolean): void {
    if (this.dead || this.selected === on) return
    this.selected = on
    this.syncSelection()
    this.syncCheck()
  }

  setHeartHover(on: boolean): void {
    if (this.dead) return
    const s = heartBox(on ? HEART_SIZE + 6 : HEART_SIZE)
    this.heart.setSize(s, s)
  }

  setHover(on: boolean): void {
    if (this.hovered === on) return
    this.hovered = on
    if (this.dead) return
    if (this.pictureShown) syncPic(this.thumb, on, this.r.app.renderer)
    this.syncHeart()
    this.syncCheck()
    if (this.tier) {
      /* NOT a texture swap: the tiered card's overlay sprite is the tier
         frame itself, and replacing it would take the tier away while the
         pointer was on the card. */
      if (this.hoverRim) this.hoverRim.visible = on
    } else {
      /* The border colour, which the theme steps in BOTH directions: the
         inline transition the tilt writes never names `border-color`.
         Measured on the live card, the first sample after the pointer
         arrives already reads rgba(168,85,247,0.28) and the first after it
         leaves already reads rgba(255,255,255,0.12). */
      this.overlay.texture = on ? this.r.plainHoverTex() : this.r.plainTex('frame')
    }
    this.syncGlow(performance.now())
    this.setTabShown(on)
    /* THE TILT. `initCardTilts` binds `cardTiltBind` to `.grid-card`, which
       is the class Stash puts on this very card, so the theme's own card
       leans into the pointer and sweeps a glare across itself and the drawn
       one did neither. The module owns the hover scale while it holds the
       card, which is why `applyTransform` hands it the resting centre
       instead of writing one. It refuses the claim in lite mode and under
       reduced motion, exactly where the theme binds no tilt at all. */
    if (on) this.r.tilt?.claim(this.container)
    else this.r.tilt?.release(this.container)
    this.applyTransform()
  }

  /* ONE WRITER FOR EVERY HALO ALPHA ON THIS CARD, called from `setHover`
     and from `tick`. The breath, the hover fade and the tiered card's swap
     between its two box-shadows all land on the same two sprites, and three
     places writing `alpha` is how a fade gets overwritten by a breath on the
     next frame and the fix looks like it did not take.

     `now` is milliseconds, the units `Eased` and `performance.now` use;
     `tick` is handed seconds and converts. */
  private syncGlow(now: number): void {
    const hg = this.hoverGlow
    if (hg) {
      /* On enter the theme steps, EXCEPT where its tilt does not bind and
         the stylesheet's own `box-shadow var(--dur-enter) ease` governs. */
      if (this.pendingHover !== this.hovered) {
        this.pendingHover = this.hovered
        const dur = this.hovered && this.r.tilt?.enabled ? 0 : HOVER_FADE_MS
        this.hoverFade.set(this.hovered ? 1 : 0, now, dur)
      }
      const a = this.hoverFade.at(now)
      hg.alpha = a
      /* A sprite at alpha 0 still costs a draw call; hide it once it is
         genuinely gone rather than every frame it is merely faint. */
      hg.visible = a > 0.002
    }
    const glow = this.glow
    const tier = this.tier
    if (!glow || !tier) return
    if (this.hovered && this.glowHover) {
      /* The hovered tier box-shadow is a static important declaration, so
         it does not breathe: measured identical across forty samples of a
         700 ms hover on a live Bronze card. */
      if (glow.texture !== this.glowHover) glow.texture = this.glowHover
      glow.alpha = 1
      return
    }
    if (!this.glowRest) {
      glow.alpha = 0
      return
    }
    if (glow.texture !== this.glowRest) glow.texture = this.glowRest
    glow.alpha = this.r.cfg.reducedMotion
      ? 0.86
      : 0.72 + 0.28 * Math.sin((TAU * now) / 1000 / tier.breatheSec + this.phase)
  }

  /* What `hoverFade` was last aimed at, so a state change retargets it once
     rather than restarting it on every frame of the fade. */
  private pendingHover = false

  /* THE LIFT. `.grid-card:hover { transform: scale3d(1.04, 1.04, 1.04) }`
     in 03_cards.css, and 6.1's first rule. The front-fixes lane matched the
     theme's CAROUSEL card, which is deliberately flat
     (`.slick-slider .grid-card:hover { transform: none }`), and carried
     that to the grid, where the theme is not flat: the hovered DOM grid
     card grows 273.19 to 285.84.

     It has to go through one function because the two floating tiers write
     `container.scale` every frame in `tick`, so a scale set in `setHover`
     would be overwritten on the next one. NOT gated on reduced motion: the
     CSS is not either, and this is a state change rather than an
     animation.

     WHILE THE TILT HOLDS THIS CARD IT OWNS THE SCALE. Its projection is the
     whole CSS transform, `scale3d(1.04)` included, and the perspective
     divide happens after that scale rather than before, so applying 1.04
     here as well would be neither doubled nor right. The card's resting
     centre and the floating tiers' bob go through instead. */
  /* WHAT THE DRAWN CARD'S TRANSFORM IS, for a DOM element that has to ride
     with it. One writer, so the picture and the read-out on it cannot
     disagree: whatever this function hands the card, it records here, and the
     host layer reads it back on the same frame. Identity at rest, so a grid
     nobody hovers and whose tiers do not float writes nothing at all. */
  drawnDy = 0
  drawnScale = 1

  private applyTransform(dy = 0, floatScale = 1): void {
    const tilt = this.r.tilt
    if (tilt && tilt.holds(this.container)) {
      tilt.setBase(this.container, this.cx, this.cy + dy, floatScale)
      /* The tilt's projection IS the whole transform, `scale3d(1.04)`
         included, so the scale a flat element should take to stay on the card
         is the lift times the bob rather than the projection, which is not a
         scale. The hit layer makes the same approximation (`hoverTargets`) and
         for the same reason: a tilted rectangle is not a rectangle. */
      this.drawnDy = dy
      this.drawnScale = floatScale * (this.r.cfg.lite ? 1 : HOVER_SCALE)
      return
    }
    /* LITE MODE DOES NOT LIFT. `15_lite.css` sets
       `body.refract-lite .grid-card:hover { transform: none !important }` on
       the card, the scene card and the performer card alike, which is the
       whole point of the mode: it strips the compositor work a hover costs.
       The tilt already refuses to bind in lite (`CardTilt.enabled`), so the
       branch above never runs there, and this one carried the 1.04 anyway.
       The hit layer's own copy of this decision is in `hoverTargets`, and
       both read `cfg.lite` so the drawn card and its targets cannot
       disagree. */
    const lift = this.hovered && !this.r.cfg.lite ? HOVER_SCALE : 1
    const s = floatScale * lift
    this.drawnDy = dy
    this.drawnScale = s
    this.container.position.set(this.cx, this.cy + dy)
    /* The turn's foreshortening rides on top of the lift rather than
       replacing it, exactly as the DOM composes `scale3d` with the flip's
       own `rotateY`: one function still owns the transform. */
    this.container.scale.set(s * this.flipX, s)
  }

  /* -- THE BACK OF THE CARD ---------------------------------------------

     One sprite, one baked texture, built the first time the card is turned
     over and never before: a grid nobody flips does not fetch, does not
     decode a picture and does not bake a card-sized canvas. That is the
     whole of "frame cost at rest unchanged".

     Two passes, the theme's own: the first paints the shell with the card's
     own portrait so the face is never blank, the second repaints it when the
     flip query lands. refract.js does exactly this and says why -- a back
     built at the moment the turn starts lands half-painted, in the one
     moment the feature is selling itself. */

  isFlipped(): boolean {
    return this.flipped
  }

  /* Where the back's media stills ended up, so the hit layer can lay real
     links over them. On a flipped DOM card they and the tab are the only
     clickable things left. */
  onBackHits: (hits: BackHit[]) => void = () => {}

  /* Called when the library turns out to have no category ratings and the
     drawn tab therefore goes: the hit layer drops its target too, because a
     44px target over nothing is worse than no target. */
  onTabGone: () => void = () => {}

  /* The back's preferences changed while this card was on screen. Only the
     face is re-baked: the sprite is already in the stack (or is not, and the
     next flip attaches it), the hit rects come back out of the bake, and
     nothing on the front is touched. */
  rebakeBack(): void {
    if (this.dead || !this.backAsked) return
    this.bakeBackFace()
  }

  private bakeBackFace(): void {
    if (this.dead) return
    /* ONE BACK IS UP TO FOUR BAKES, and three of them arrive late.
       `ensureBack` bakes the shell at once, then the flip query lands and
       bakes it again, then the portrait decodes and bakes it a third time,
       and `loadCategoryOrder` can ask for a fourth. Each is a card-sized 2D
       canvas. With the claim itself deferred the scroll still carried those
       late bakes: the same gesture read 15 frames over 32ms against 9 with
       the back turned off entirely. A face nobody is looking at can wait for
       the page to stop; a face that is turned toward the reader cannot. */
    if (!this.flipped && this.r.isScrolling()) {
      this.backDirty = true
      return
    }
    this.backDirty = false
    const face = bakeBack({
      subject: {
        id: this.p.id,
        name: this.p.name,
        gender: this.p.gender,
        disambiguation: this.p.disambiguation,
      },
      tier: this.tier,
      cfg: this.r.cfg,
      back: this.r.backCfg,
      accent: this.r.accent,
      w: this.w,
      h: this.h,
      /* Stash's card image rule is `object-fit: cover; object-position:
         top`, and the theme publishes exactly that computed value onto the
         back as `--refract-face-anchor`, so both faces crop the same
         photograph the same way. */
      portrait: this.p.image_path ?? null,
      data: this.backData,
      anchor: [0.5, 0],
      onPictureReady: () => {
        if (!this.dead) this.bakeBackFace()
      },
    })
    this.backTex?.destroy(true)
    this.backTex = face.texture
    this.backHits = face.hits
    /* THE TEXTURE IS BAKED ON HOVER; THE SPRITE IS ADDED ON THE FLIP.

       Both halves matter and they are not the same half. Baking early is what
       keeps the turn smooth. Adding the sprite early is what changes the
       hovered card: measured against `entity-pages`'s build on the same page
       through the same dev plugin, a hovered card carrying an invisible extra
       sprite read a mean absolute difference of 2.66 luminance levels across
       its own box, away from the tab entirely -- Pixi batches a container's
       children together, and a child that is only `visible = false` still
       splits the batch. The front is supposed to be untouched, so nothing
       joins the container until the card is actually turned over. */
    if (this.back) {
      this.back.texture = face.texture
      this.back.setSize(this.w, this.h)
    } else if (this.flipped) {
      /* the turn got here first: the sprite joins now rather than never */
      this.attachBack()
    }
    this.onBackHits(this.flipped && this.back ? this.backHits : [])
  }

  private attachBack(): void {
    if (this.back || !this.backTex) return
    const sp = new Sprite(this.backTex)
    sp.visible = this.flipped
    sp.setSize(this.w, this.h)
    this.container.addChild(sp)
    this.back = sp
    /* The gallery back's own sash, over the face rather than under it,
       because on the DOM card it is a child of the back. */
    if (this.tier && this.r.backSash()) {
      const sash = new Sprite(this.r.sashOnly(this.tier))
      sash.setSize(this.w, this.h)
      sash.visible = this.flipped
      this.container.addChild(sash)
      this.backSashSprite = sash
      /* and Perfect's letters over that, where they cycle on their own
         sprite: they ride the sash and would otherwise sit under the face */
      if (this.ribbonLabel) this.container.addChild(this.ribbonLabel)
    }
    /* the tab is drawn over the back, which is what its z-index says */
    if (this.tab) this.container.addChild(this.tab)
  }

  private ensureBack(): void {
    if (this.backAsked) return
    this.backAsked = true
    this.r.backsBuilt++
    loadCategoryOrder(() => {
      if (!this.dead) this.bakeBackFace()
    })
    this.bakeBackFace()
    void fetchBack(this.p.id)
      .then((d) => {
        if (this.dead) return
        this.backData = d
        this.bakeBackFace()
      })
      .catch(() => {
        if (this.dead) return
        this.backData = 'error'
        this.bakeBackFace()
      })
  }

  /* WHICH FRONT PARTS GO. Measured on the live flipped card rather than
     reasoned from the stylesheet: every direct child of `.performer-card`
     reads `visibility: hidden` while `.refract-show-back` is set, except the
     back and the flip tab -- the name banner, the thumbnail, the chin, the
     tier sash, the heart vignette, the controls. What stays is the card's
     OWN painting: its background, its rim, its halo, because those belong to
     the card element and not to a child. So the sash comes off the tier
     frame here, which is the one thing the canvas cannot do by hiding a
     sprite: on this surface the frame and the sash are one texture. */
  private syncFaces(): void {
    const front = !this.flipped
    if (this.thumbAcquired || this.staleThumb) this.thumb.visible = front
    if (this.plateAcquired) this.plate.visible = front
    if (this.particleLayer) this.particleLayer.visible = front
    if (this.back) this.back.visible = this.flipped
    this.syncHeart()
    this.syncCheck()
    if (this.tier && !this.hovered) {
      this.overlay.texture = this.flipped
        ? this.r.backFrame(this.tier)
        : (this.r.texFor('overlay', this.tier) ?? this.r.plainTex('frame'))
    }
    if (this.backSashSprite) this.backSashSprite.visible = this.flipped
    /* Perfect's cycling letters ride the sash, so they go and come back with
       it rather than with the front. */
    if (this.ribbonLabel) {
      this.ribbonLabel.visible = front || !!this.backSashSprite
    }
    this.onBackHits(this.flipped && this.back ? this.backHits : [])
  }

  /* The turn. `animate` is false for the state a re-mounted card restores
     after virtualisation, which must not replay the animation. */
  setFlipped(on: boolean, animate: boolean): void {
    if (this.dead || this.flipped === on) return
    if (on) {
      this.ensureBack()
      this.attachBack()
    }
    if (!animate || this.r.cfg.reducedMotion) {
      /* Someone who has asked the OS for less motion gets the face, not the
         turn: the state change still happens, instantly. Two frames, because
         one is the frame that swaps and one is the frame that presents it,
         and a snap nobody can measure is a snap nobody can prove. */
      this.flipped = on
      this.flipX = 1
      this.flipStart = -1
      this.flipTo = on
      this.snap = animate ? 2 : 0
      this.syncFaces()
      this.applyTransform()
      return
    }
    this.flipTo = on
    /* -1 so the next tick stamps the start from the renderer's own clock
       rather than from a second one taken here. */
    this.flipStart = -1
    this.snap = 0
  }

  /* Driven from `tick`, so the turn shares the grid's single rAF. */
  private flipTick(tSec: number): void {
    if (this.snap > 0) {
      this.snap -= 1
      return
    }
    if (this.flipStart < 0 && this.flipTo === this.flipped) return
    if (this.flipStart < 0) {
      this.flipStart = tSec
      /* `card.style.zIndex = 200` for the length of the turn: a card at the
         edge of its neighbour must not pass under it. */
      this.container.zIndex = 200
      this.r.world.sortableChildren = true
      /* THE TURN TAKES THE TRANSFORM BACK FROM THE TILT, which is what the
         theme does too: `refractDoPerformerFlip` writes an inline
         `transform`, and an inline transform overrides the hover rule the
         tilt is expressed through. Without this the tilt still holds the
         container while the card is turning, `applyTransform` hands it a
         base and returns, and the foreshortening never reaches the card.

         `forget`, NOT `release`, AND THE DIFFERENCE IS THE WHOLE TURN.
         `release` starts the tilt's 400ms reset and keeps the card until it
         has run, so `holds()` stays true and `applyTransform` goes on
         handing the tilt a base for longer than the turn itself lasts.
         Measured with `release` at 140, 190 and 240 ms after a real click,
         the card's drawn width was 0.967, 0.967 and 0.967 of its resting
         width: not a turn, a swap. With `forget` the same three delays read
         0.707, 0.336 and 0.281. `forget` drops the claim on
         the spot, which is what an inline transform does on the DOM, and
         the pointer gets it back at the end of the turn. */
      this.r.tilt?.forget(this.container)
    }
    const t = tSec - this.flipStart
    if (t < FLIP_PHASE) {
      this.flipX = Math.cos((EASE_IN(t / FLIP_PHASE) * Math.PI) / 2)
    } else if (t < FLIP_PHASE + FLIP_TAIL) {
      if (this.flipped !== this.flipTo) {
        /* the invisible midpoint: swap faces and carry on in the same
           direction, so the turn reads as one continuous movement and
           neither face is ever mirrored */
        this.flipped = this.flipTo
        this.syncFaces()
      }
      this.flipX = Math.cos(((1 - EASE_OUT((t - FLIP_PHASE) / FLIP_TAIL)) * Math.PI) / 2)
    } else {
      if (this.flipped !== this.flipTo) {
        this.flipped = this.flipTo
        this.syncFaces()
      }
      this.flipX = 1
      this.flipStart = -1
      this.container.zIndex = 0
      /* and hands it back, if the pointer is still there */
      if (this.hovered) this.r.tilt?.claim(this.container)
    }
    this.applyTransform()
  }

  /* -- the tab ----------------------------------------------------------
     27 x 40, tucked into the right edge at mid-height, sliding out of the
     edge on hover over --dur-move. Built on the first hover of the card
     rather than at mount, for the same reason the untiered hover rim is. */
  private ensureTab(): void {
    if (this.tab || !this.r.drawsBack()) return
    /* `libraryHasCategories` answers optimistically, exactly as refract.js's
       does, because a first flip drawing the dossier is the common case. The
       answer used to decide whether there was a back at all; now it decides
       which ANATOMY, so a "no" re-bakes the face as the gallery instead of
       taking the tab away, and the card keeps the control the DOM card has.
       The re-bake reads `effectiveBackStyle` again, which is where the
       settled answer lives. */
    libraryHasCategories(() => {
      if (!this.dead && this.backAsked) this.bakeBackFace()
    })
    const sp = new Sprite(this.r.flipTab(false))
    sp.anchor.set(0.5)
    sp.setSize(TAB_BOX_W, TAB_BOX_H)
    sp.alpha = 0
    sp.visible = false
    /* `right: 0` against the card's padding box and `top: 50%` with a -50%
       translate: the tab's right edge is the card's inner right edge and its
       middle is the card's middle. */
    sp.position.set(this.w - 1 - TAB_W / 2, this.h / 2)
    this.container.addChild(sp)
    this.tab = sp
  }

  /* THE BACK IS BUILT ON HOVER, NOT ON THE CLICK, and refract.js says why in
     as many words: the images load asynchronously, so a back built at the
     moment the turn starts lands half-painted, in the one moment the feature
     is selling itself. Here it is worse than half-painted -- the bake is a
     card-sized 2D canvas and the query lands in the middle of the turn, so
     both stall the same rAF the turn is driven from. Measured with one
     screenshot per delay on a cold card, the turn's silhouette went 0.875,
     0.287, 0.759, 0.675, 0.694 of its resting width at 40, 100, 160, 220 and
     300 ms: not a turn, a series of freezes. The tab takes 180 ms to slide
     out and a human takes longer than that to aim at it, so hovering buys the
     bake and the request a free head start at no cost to anyone who never
     flips. */
  private setTabShown(on: boolean): void {
    if (on) {
      this.ensureTab()
      /* THE TAB IS IMMEDIATE, THE BACK WAITS FOR THE PAGE TO STOP MOVING.
         The tab is one sprite and it is the affordance the reader has to see
         the moment the pointer lands. `ensureBack` bakes a card-sized face
         and fires a query, and a claim raised by the card arriving under a
         resting pointer is not a reader asking for either. `pointerLed`
         above has the numbers. */
      if (this.tab) {
        if (this.r.pointerLed()) this.ensureBack()
        else this.backPending = true
      }
    } else {
      this.backPending = false
    }
    this.tabShown = on
    if (this.tab && on) this.tab.visible = true
  }

  /* A claim the scroll raised, still waiting for the page to be still. False
     on all but at most one card, so the read in `tick` is one property. */
  private backPending = false
  /* A re-bake the scroll postponed: the data or the picture landed while the
     page was moving and the face they belong to is not on screen. */
  private backDirty = false

  setTabHover(on: boolean): void {
    if (this.tabHovered === on) return
    this.tabHovered = on
    if (this.tab) this.tab.texture = this.r.flipTab(on)
  }

  private tabTick(dt: number): void {
    const tab = this.tab
    if (!tab) return
    const target = this.tabShown ? 1 : 0
    if (this.tabT === target) {
      if (!target && tab.visible) tab.visible = false
      return
    }
    const step = dt / 0.18
    this.tabT = target > this.tabT ? Math.min(1, this.tabT + step) : Math.max(0, this.tabT - step)
    const e = EASE_OUT(this.tabT)
    tab.alpha = e
    tab.x = this.w - 1 - TAB_W / 2 + TAB_W * (1 - e)
  }

  /* Per-frame: twinkles, glow breathing, hover boost, bob. No heartbeat:
     16_playing_card.css kills `refractHeartbeat` with `animation: none
     !important` in this layout, measured as animationName "none" on a live
     favourited card. */
  tick(tSec: number): void {
    /* The turn and the tab first: both write the transform or a sprite the
       rest of this function reads, and both are usually no-ops. */
    const dt = this.lastTick < 0 ? 0 : Math.min(0.1, tSec - this.lastTick)
    this.lastTick = tSec
    this.flipTick(tSec)
    this.tabTick(dt)
    /* Lite stops the continuous motion, as `15_lite.css` does for the DOM
       card's shimmer and twinkle (`animation: none`): the clock stands at
       zero, so the ribbon holds one colour and each heart one pose, and the
       writes below repeat the same values, which Pixi ignores, so nothing
       queues a redraw. */
    const clock = this.r.cfg.lite ? 0 : tSec
    if (this.ribbonLabel) this.ribbonLabel.tint = perfectTint(clock + this.phase)
    if (this.particleLayer) {
      /* refractHeartTwinkle: opacity 0.45*peak to peak, scale 0.82 to 1.12,
         ease-in-out (cosine), per-heart duration and stagger. */
      for (const pt of this.particles) {
        const ph = ((clock + pt.delay) % pt.dur) / pt.dur
        const wave = 0.5 - 0.5 * Math.cos(TAU * ph)
        pt.sp.alpha = pt.peak * (0.45 + 0.55 * wave)
        const s = pt.size * (0.82 + 0.3 * wave)
        pt.sp.setSize(s, s)
      }
    }
    /* Before the tier early-return: an untiered card has a halo to fade. */
    this.syncGlow(tSec * 1000)
    /* The deferred back, once the page has been still long enough to say the
       reader stopped on this card rather than scrolled past it, and the
       re-bakes its data and its picture asked for while it was moving. */
    if (!this.r.isScrolling()) {
      if (this.backPending && this.hovered) {
        this.backPending = false
        this.ensureBack()
      } else if (this.backDirty) {
        this.bakeBackFace()
      }
    }
    const tier = this.tier
    if (!tier) return
    /* Lite resets the float too: `translate: none; scale: none` on the DOM
       card, and the scene grid's float is off in lite for the same reason. */
    if (!tier.float || this.r.cfg.reducedMotion || this.r.cfg.lite) return
    /* refractCardFloatLegendary: -4 to -8px, scale 1.025 to 1.04.
       refractCardFloatPerfect:   -6 to -12px, scale 1.04 to 1.06. */
    const k = 0.5 + 0.5 * Math.sin((TAU * tSec) / 7 + this.phase)
    const dy = tier.float === 'perfect' ? -6 - 6 * k : -4 - 4 * k
    const s = tier.float === 'perfect' ? 1.04 + 0.02 * k : 1.025 + 0.015 * k
    this.applyTransform(dy, s)
  }

  destroy(): void {
    this.dead = true
    /* The back is this card's own texture rather than a cache entry, so it
       is freed with the card. The DATA behind it is cached by performer id
       in `back.ts`, which is what makes a re-mount after virtualisation cost
       one bake and no request. */
    this.backTex?.destroy(true)
    this.backTex = null
    /* A card can scroll out of the grid while the pointer is still on it, or
       while its reset is still running. The tilt holds the container, so it
       has to let go before the container is destroyed under it. */
    this.r.tilt?.forget(this.container)
    if (this.thumbAcquired) this.r.releaseThumb(this.thumbKey ?? '')
    else if (this.thumbKey) this.r.cancelThumb(this.thumbKey, this)
    if (this.staleThumb) this.r.releaseThumb(this.staleThumb)
    if (this.plateAcquired) this.r.releasePlate(this.plateKey())
    this.container.destroy({ children: true })
  }
}

/* ── 2D-canvas bakes ──────────────────────────────────────────────────
   `shadowBlur` reproduces the theme's box-shadow halos far better than
   concentric strokes do. Everything here runs once per card size. */

function makeCanvas(
  w: number,
  h: number,
  scale = R2,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * scale))
  c.height = Math.max(1, Math.round(h * scale))
  const ctx = c.getContext('2d')!
  ctx.scale(scale, scale)
  /* A canvas shadow is in DEVICE pixels and does not follow the transform,
     so on a 2x bake every blur and offset written as a CSS pixel came out
     half that. Measured in the live page; see `scaleShadows` in plate.ts. */
  scaleShadows(ctx, scale)
  return [c, ctx]
}

function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/* ── A CSS BOX-SHADOW LIST, DRAWN HONESTLY ────────────────────────────

   Four facts, every one of them measured rather than argued, and the
   working version of all four is `bakeHoverFrame` in
   `grid-entities/src/plate.ts`, which met them first. This is the
   performer grid's copy of that method, which it did not have: its hover
   halo was three STROKED rounded rects, and a stroke of alpha 0.22 twelve
   pixels wide with hard edges is what the author saw and called "a sharp
   outline rather than a radiating glow". Measured on the live card at
   1440, the lift over the resting ground 12px outside a hovered untiered
   card read 15.25 against the theme's 7.47, and the profile stepped down
   by 11 grey levels in two pixels at exactly +6 and again at +18: the
   outer edges of the two strokes, the `spread * 2` line widths.

   1. A layer is the border box INFLATED BY ITS SPREAD, corners included
      (the radius grows by the same spread), then blurred, then cut back to
      OUTSIDE the border box, because an outer box-shadow is never painted
      under its own element. A canvas has no spread, so the proxy rect
      carries it.
   2. `box-shadow: 0 0 Npx` and a canvas `shadowBlur = N` were measured to
      fall off identically on this engine: the fifteen-sample sweep is in
      `plate.ts` beside `DROP`. So the radii here are the CSS's own numbers.
   3. A box-shadow list paints BACK TO FRONT, the last entry furthest back,
      so the layers are drawn in reverse list order and composited
      source-over. `lighter` was summing what the browser stacks.
   4. A canvas draw paints its shape AND its shadow, and the shape would
      cover the spread band the shadow is supposed to own. So the shape is
      drawn one bitmap-width to the RIGHT with its shadow offset back by
      that width: the shape lands on the half that is thrown away and only
      the shadow survives. The scratch bitmap is double width rather than
      the shape being pushed off the left edge because a source ENTIRELY
      off the surface casts nothing (entity grids, measured). */
interface ShadowLayer {
  /** the CSS blur radius */
  blur: number
  /** the CSS spread */
  spread: number
  /** `rgba(...)`, alpha included: the shadow takes its colour's alpha */
  colour: string
  /** the CSS y offset, for the neutral drop layers that have one */
  dy?: number
}

/* `layers` is in CSS SOURCE ORDER, first entry on top, exactly as the
   stylesheet writes it. Draws into a `pad`-padded transparent bitmap whose
   card box sits at (pad, pad, w, h). */
function bakeShadowStack(
  w: number,
  h: number,
  pad: number,
  radius: number,
  layers: ShadowLayer[],
): Texture {
  const W = w + pad * 2
  const H = h + pad * 2
  const [cv, ctx] = makeCanvas(W, H, GLOW_R2)
  const [scratch, sx] = makeCanvas(W * 2, H, GLOW_R2)
  for (let i = layers.length - 1; i >= 0; i--) {
    const L = layers[i]
    sx.save()
    sx.shadowColor = L.colour
    sx.shadowBlur = L.blur
    sx.shadowOffsetX = -W
    sx.shadowOffsetY = L.dy ?? 0
    /* The proxy's own colour never shows; only its shadow is kept. */
    sx.fillStyle = '#000000'
    rr(sx, W + pad - L.spread, pad - L.spread, w + L.spread * 2, h + L.spread * 2, radius + L.spread)
    sx.fill()
    sx.restore()
  }
  sx.save()
  sx.globalCompositeOperation = 'destination-out'
  sx.fillStyle = '#000000'
  rr(sx, pad, pad, w, h, radius)
  sx.fill()
  sx.restore()
  ctx.drawImage(scratch, 0, 0, scratch.width / 2, scratch.height, 0, 0, W, H)
  return Texture.from(cv)
}

/* The tier glow, which is the `refractCardBreathe` keyframe at its peak,
   03_cards.css line 890:
     0 0 0 1px    rgba(255,255,255,1)
     0 0 0 2.5px  rgba(bright,1)
     0 0 12px     rgba(bright,.94)
     0 0 26px     rgba(color,.80)
     0 0 60px     rgba(color,.48)
     0 0 130px    rgba(color,.26)
   The alphas below are the ones measured off a live bronze card at peak
   breath rather than the keyframe's literals, and `tick` scales the whole
   sprite from 0.72 to 1 for the breath itself. Legendary goes triadic
   (pink core, blue mid, purple outer), Perfect is a white core under a
   rainbow atmosphere; both from `refractCardBreatheLegendary` and
   `refractCardBreathePerfect`. The inset layer is on the frame, not here.

   The 130px layer reaches further than GLOW_PAD and is clipped by the
   bitmap; that predates this lane and is recorded in the build log. */
function bakeGlow(tier: Tier, w: number, h: number): Texture {
  let layers: ShadowLayer[]
  if (tier.rainbow) {
    layers = [
      { blur: 0, spread: 1, colour: 'rgba(255,255,255,0.88)' },
      { blur: 0, spread: 2.5, colour: rgba(tier.bright, 0.88) },
      { blur: 12, spread: 0, colour: 'rgba(255,255,255,0.94)' },
      { blur: 26, spread: 0, colour: rgba(tier.rainbow[0], 0.72) },
      { blur: 60, spread: 0, colour: rgba(tier.rainbow[1], 0.46) },
      { blur: 130, spread: 0, colour: rgba(tier.rainbow[2], 0.3) },
    ]
  } else if (tier.color2 && tier.color3) {
    layers = [
      { blur: 0, spread: 1, colour: 'rgba(255,255,255,0.88)' },
      { blur: 0, spread: 2.5, colour: rgba(tier.bright, 0.88) },
      { blur: 12, spread: 0, colour: rgba(tier.color, 0.9) },
      { blur: 26, spread: 0, colour: rgba(tier.color2, 0.5) },
      { blur: 60, spread: 0, colour: rgba(tier.color2, 0.42) },
      { blur: 130, spread: 0, colour: rgba(tier.color3, 0.26) },
    ]
  } else {
    layers = [
      { blur: 0, spread: 1, colour: 'rgba(255,255,255,0.88)' },
      { blur: 0, spread: 2.5, colour: rgba(tier.bright, 0.88) },
      { blur: 12, spread: 0, colour: rgba(tier.bright, 0.94) },
      { blur: 26, spread: 0, colour: rgba(tier.color, 0.8) },
      { blur: 60, spread: 0, colour: rgba(tier.color, 0.48) },
      { blur: 130, spread: 0, colour: rgba(tier.color, 0.26) },
    ]
  }
  return bakeShadowStack(w, h, GLOW_PAD, RADIUS, layers)
}

/* Measured: a tiered card's own background is rgba(20,22,28,.92) with a
   faint vertical tier tint. It shows while the thumb loads and wherever the
   image does not reach. */
function bakeBase(tier: Tier, w: number, h: number): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.fillStyle = 'rgba(20,22,28,0.92)'
  ctx.fill()
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, rgba(tier.color, 0.12))
  g.addColorStop(0.5, rgba(tier.color, 0.05))
  g.addColorStop(1, rgba(tier.color, 0.12))
  ctx.fillStyle = g
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.fill()
  return Texture.from(cv)
}

/* Measured: an untiered card is rgba(255,255,255,.06) behind a
   rgba(255,255,255,.12) rim, over a 0 4px 24px black drop. */
/* The untiered card's own surface: the page ground the card sits on, then
   `--glass-bg` over it.

   REDUCED TRANSPARENCY IS A DEFINED CONDITION HERE NOW (P5). 01_tokens.css
   answers `prefers-reduced-transparency: reduce` by swapping `--glass-bg`
   from `rgba(255,255,255,0.06)` to `rgba(28,28,30,0.95)` and dropping
   `backdrop-filter` from `.card` and `.grid-card`. The canvas has no
   backdrop to filter, so only the first half has anything to draw, and this
   is it: the plate stops being a 6 percent white wash over the page and
   becomes a near-opaque plate, which is what the DOM card becomes. */
function bakePlainBase(w: number, h: number, opaque: boolean): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.fillStyle = 'rgba(18,19,24,0.94)'
  ctx.fill()
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.fillStyle = opaque ? 'rgba(28,28,30,0.95)' : 'rgba(255,255,255,0.06)'
  ctx.fill()
  return Texture.from(cv)
}

function bakePlainFrame(w: number, h: number): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  rr(ctx, 0.5, 0.5, w - 1, h - 1, RADIUS)
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1
  ctx.stroke()
  return Texture.from(cv)
}

/* The same rim at the hovered colour. */
function bakeHoverFrame(w: number, h: number, accent: RGB): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  rr(ctx, 0.5, 0.5, w - 1, h - 1, RADIUS)
  ctx.strokeStyle = rgba(accent, 0.28)
  ctx.lineWidth = 1
  ctx.stroke()
  return Texture.from(cv)
}

/* `.grid-card:hover`'s box-shadow, 03_cards.css line 104, all four layers
   in the stylesheet's own order:

     var(--shadow-2xl)                      0 24px 60px rgba(0,0,0,.55)
     0 0 0 1px    rgba(accent,.14)
     0 0 40px 6px rgba(accent,.22)
     0 0 90px 18px rgba(accent,.09)

   THE NEUTRAL DROP IS IN THE LIST, and it is FIRST, which means the
   browser paints it ON TOP of the three accent layers rather than under
   them. The entity grids measured what leaving it out costs on their own
   card: the accent half alone lifts the gutter beside a hovered card to
   42.02 / 35.66 / 34.91 / 34.44, the two halves together to 30.84 / 26.48
   / 26.17 / 25.78, so an accent-only bake is about eleven grey levels too
   bright. What this cannot do is REPLACE the resting `--shadow-md` the
   card carries, because the canvas card has never drawn one; it is added,
   and the cost of that is in the build log.

   Drawn into the same GLOW_PAD-padded texture the tier halos use, so the
   sprite geometry is identical and nothing new has to be positioned. */
function bakeHoverGlow(w: number, h: number, accent: RGB): Texture {
  return bakeShadowStack(w, h, GLOW_PAD, RADIUS, [
    { blur: 60, spread: 0, colour: 'rgba(0,0,0,0.55)', dy: 24 },
    { blur: 0, spread: 1, colour: rgba(accent, 0.14) },
    { blur: 40, spread: 6, colour: rgba(accent, 0.22) },
    { blur: 90, spread: 18, colour: rgba(accent, 0.09) },
  ])
}

/* THE TIERED CARD'S HOVER HALO, which was an alpha boost on the breathing
   one and is a DIFFERENT box-shadow.

   Each tier's `:hover` rule (03_cards.css line 1041 onward) declares its
   own four- or five-layer stack with `!important`, and an important author
   declaration beats a running animation, so while the pointer is on a
   tiered card the breathe keyframes paint nothing at all. Measured on a
   live Bronze card: the hovered `box-shadow` reads the static
   `0 8px 26px rgba(0,0,0,.5), 0 0 36px rgba(215,148,92,.55),
   0 0 80px rgba(215,148,92,.28), 0 0 0 1px rgba(215,148,92,.35) inset` on
   every one of forty samples through a 700 ms hover, with no white keyline
   and no 2.5px bright ring. The canvas kept both and lifted them to alpha
   0.96, so the luminance one pixel outside a hovered Bronze card read
   193.68 where the theme's read 51.02.

   The inset ring and the border are `bakeTierHoverRim`'s, which already
   draws them; this is the outer half only. */
function bakeTierHoverGlow(tier: Tier, w: number, h: number): Texture {
  let layers: ShadowLayer[]
  if (tier.rainbow) {
    /* Perfect names its rainbow stops as literals in the hover rule, and
       they are this tier's own three. */
    layers = [
      { blur: 46, spread: 0, colour: 'rgba(0,0,0,0.65)', dy: 18 },
      { blur: 60, spread: 0, colour: 'rgba(255,255,255,0.85)' },
      { blur: 110, spread: 0, colour: rgba(tier.rainbow[0], 0.6) },
      { blur: 160, spread: 0, colour: rgba(tier.rainbow[1], 0.5) },
      { blur: 220, spread: 0, colour: rgba(tier.rainbow[2], 0.42) },
    ]
  } else if (tier.color2 && tier.color3) {
    layers = [
      { blur: 40, spread: 0, colour: 'rgba(0,0,0,0.6)', dy: 14 },
      { blur: 50, spread: 0, colour: rgba(tier.color, 0.78) },
      { blur: 100, spread: 0, colour: rgba(tier.color2, 0.5) },
      { blur: 160, spread: 0, colour: rgba(tier.color3, 0.4) },
    ]
  } else if (tier.name === 'diamond') {
    layers = [
      { blur: 36, spread: 0, colour: 'rgba(0,0,0,0.55)', dy: 12 },
      { blur: 56, spread: 0, colour: rgba(tier.color, 0.72) },
      { blur: 120, spread: 0, colour: rgba(tier.color, 0.42) },
    ]
  } else if (tier.name === 'gold') {
    layers = [
      { blur: 32, spread: 0, colour: 'rgba(0,0,0,0.55)', dy: 10 },
      { blur: 48, spread: 0, colour: rgba(tier.color, 0.65) },
      { blur: 100, spread: 0, colour: rgba(tier.color, 0.38) },
    ]
  } else if (tier.name === 'silver') {
    layers = [
      { blur: 28, spread: 0, colour: 'rgba(0,0,0,0.5)', dy: 8 },
      { blur: 40, spread: 0, colour: rgba(tier.color, 0.55) },
      { blur: 90, spread: 0, colour: rgba(tier.color, 0.32) },
    ]
  } else {
    layers = [
      { blur: 26, spread: 0, colour: 'rgba(0,0,0,0.5)', dy: 8 },
      { blur: 36, spread: 0, colour: rgba(tier.color, 0.55) },
      { blur: 80, spread: 0, colour: rgba(tier.color, 0.28) },
    ]
  }
  return bakeShadowStack(w, h, GLOW_PAD, RADIUS, layers)
}

/* THE TIERED CARD'S HOVER, WHICH IT DID NOT HAVE.

   `CardHandle.setHover` swapped `overlay.texture` between the plain frame
   and the plain hover frame, and on a tiered card that sprite IS the tier
   frame, so the swap was skipped entirely: measured with a real pointer on
   a Bronze card, the left rim changed by 0.00 and the top rim by 0.03,
   against the DOM card's 45.27 and 39.55. On a rating-sorted page most
   cards are tiered, so on the page where hover matters most nothing
   responded but the heart in the corner.

   This is a SEPARATE sprite over the overlay rather than a second overlay
   texture, so the tier frame is never the thing being replaced. What it
   draws is the pair of edges 03_cards.css writes per tier on `:hover`: the
   1px border in the tier's bright colour, and the `0 0 0 1px ... inset`
   ring just inside it. Legendary and Perfect keep their transparent border
   (their edge is the rotating conic ::after) and change only the inset
   ring, which is white for both. The outer halo half of the same rule is
   the glow sprite's alpha boost in `tick`, which was already there. */
function bakeTierHoverRim(tier: Tier, w: number, h: number, accentBright: RGB): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  let border: string | null = null
  let inset: string
  if (tier.rainbow) {
    inset = 'rgba(255,255,255,0.5)'
  } else if (tier.color2) {
    inset = 'rgba(255,255,255,0.22)'
  } else if (tier.name === 'diamond') {
    border = rgba(accentBright, 1)
    inset = rgba(tier.color, 0.55)
  } else if (tier.name === 'gold') {
    border = rgba(tier.bright, 1)
    inset = rgba(tier.bright, 0.5)
  } else if (tier.name === 'silver') {
    border = rgba(tier.bright, 0.95)
    inset = rgba(tier.color, 0.4)
  } else {
    border = rgba(tier.bright, 0.85)
    inset = rgba(tier.color, 0.35)
  }
  ctx.lineWidth = 1
  if (border) {
    ctx.strokeStyle = border
    rr(ctx, 0.5, 0.5, w - 1, h - 1, RADIUS)
    ctx.stroke()
  }
  ctx.strokeStyle = inset
  rr(ctx, 1.5, 1.5, w - 3, h - 3, RADIUS)
  ctx.stroke()
  return Texture.from(cv)
}

/* 6.19 selection state: the accent rim on the card. The tick itself used to
   be baked in here, which meant it existed only while the card was already
   selected and there was nothing to aim at to select one in the first place.
   It is now `bakeCheck`, its own sprite, on the DOM checkbox's own geometry. */
function bakeSelectFrame(w: number, h: number, accent: RGB, bright: RGB): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  ctx.save()
  ctx.strokeStyle = rgba(bright, 0.95)
  ctx.lineWidth = 3
  ctx.shadowColor = rgba(accent, 0.9)
  ctx.shadowBlur = 18
  rr(ctx, 1.5, 1.5, w - 3, h - 3, RADIUS)
  ctx.stroke()
  ctx.stroke()
  ctx.restore()
  return Texture.from(cv)
}

/* THE SELECTION AFFORDANCE, which the canvas grid did not have.

   Measured against the DOM grid: 40 `.card-check` elements there, 0 here,
   and the hit layer held exactly two element types. So the only routes into
   a selection were "Select All" in the toolbar's ellipsis menu and Space on
   a keyboard-focused card; there was no way to start one with a mouse. 6.19
   calls the card checkbox the surface's affordance and P6 says losing a
   control is not a redesign.

   Geometry is 03_cards.css's: `top/left: 0.5rem`, `1.25rem` square, a disc,
   `1.5px solid rgba(255,255,255,.35)` over `rgba(0,0,0,.3)`, and checked it
   fills the accent with a white tick and an accent-bright rim. The glow is
   drawn into a padded box so it is not clipped square. */
export const CHECK_SIZE = 17.5 /* 1.25rem */

/* WHERE THE DISC ACTUALLY SITS, WHICH IS NOT THE CARD'S CORNER.

   03_cards.css puts `.card-check` at `top: 0.5rem; left: 0.5rem`, which is 7
   and 7, and this drew it there. But those 7s are measured from
   `.card-controls`, Stash's own zero-size absolutely positioned wrapper, not
   from the card: read off the live card, `.card-controls` sits at the card's
   x + 8.00 and y + 10.80, so the DOM's 17.5px disc is at (15.00, 17.80) and
   its centre at (23.75, 26.55). The canvas drew its centre at (15.75,
   15.75), which is 8.0px left and 10.8px above the DOM's, more than half a
   disc diameter, on the one control whose whole job is to be exactly where
   the user expects it.

   The target is centred on the disc, so moving the disc also moves the
   focus ring off the card's corner: at the old position the ring's 2px
   outline at `outline-offset: 2px` reached 4px OUTSIDE the card's left and
   top edges, cutting the corner of a 16px-radius card. */
export const CHECK_LEFT = 15
export const CHECK_TOP = 17.8
const CHECK_PAD = 7
export const CHECK_BOX = CHECK_SIZE + CHECK_PAD * 2

function bakeCheck(on: boolean, accent: RGB, bright: RGB): Texture {
  const [cv, ctx] = makeCanvas(CHECK_BOX, CHECK_BOX)
  const c = CHECK_BOX / 2
  const r = CHECK_SIZE / 2
  ctx.save()
  if (on) {
    ctx.shadowColor = rgba(accent, 0.55)
    ctx.shadowBlur = 10
  }
  ctx.beginPath()
  ctx.arc(c, c, r - 0.75, 0, TAU)
  ctx.fillStyle = on ? rgba(accent, 1) : 'rgba(0,0,0,0.3)'
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.lineWidth = 1.5
  ctx.strokeStyle = on ? rgba(bright, 1) : 'rgba(255,255,255,0.35)'
  ctx.stroke()
  if (on) {
    /* Stash's own tick path, scaled to 58% of the box the way the CSS's
       `center/58%` background sizing does. */
    const k = (CHECK_SIZE * 0.58) / 12
    ctx.save()
    ctx.translate(c - 6 * k, c - 6 * k)
    ctx.scale(k, k)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(2, 6)
    ctx.lineTo(5, 9)
    ctx.lineTo(10, 4)
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
  return Texture.from(cv)
}

/* The inner rim only, for the case where the tier ribbon is switched off in
   the customiser but the tier itself is still on. */
function bakeTierFrame(tier: Tier, w: number, h: number, still: boolean): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.clip()
  if (still) restingRim(ctx, w, h)
  else innerBleed(ctx, tier, w, h)
  return Texture.from(cv)
}

/* The measured inset on a tiered card is `inset 0 0 15.5px 1.6px
   rgba(bright, .455)`: a lit-from-within bleed, not a rim. A spread inset
   is a stroke of twice the spread carrying the blur, drawn inside a clip so
   only the interior half survives. The POC drew a 1.5px rim with a 10px
   shadow, which is why its cards read cooler than the theme's. */
/* THE BLEED IS PER TIER, at each keyframe pair's midpoint.

   03_cards.css writes one inset per breathe animation and they are not the
   same inset. The base pair is `12px 1px rgba(bright,.32)` to
   `18px 2px rgba(bright,.55)`, which is where the 15.5 / 1.6 / .455 below
   comes from; Legendary's is `18px 2px rgba(color,.42)` to
   `24px 3px rgba(color,.65)` IN THE TIER COLOUR rather than the bright one,
   and Perfect's is `20px 3px rgba(white,.55)` to `28px 4px rgba(white,.8)`.
   Using the base numbers for all six left the two loudest tiers reading
   cooler and flatter than the cards beside them on the DOM grid. */
function bleedSpec(tier: Tier): { color: RGB; alpha: number; blur: number; spread: number } {
  if (tier.rainbow) return { color: [255, 255, 255], alpha: 0.675, blur: 24, spread: 3.5 }
  if (tier.color2) return { color: tier.color, alpha: 0.535, blur: 21, spread: 2.5 }
  return { color: tier.bright, alpha: 0.455, blur: 15.5, spread: 1.6 }
}

/* UNDER REDUCED MOTION A TIER CARD IS AN UNRATED CARD'S EDGE.

   The whole tier halo and the white keyline live inside the breathe
   keyframes, so `animation: none` takes both away, and `03_cards.css` then
   hands the card back the rim every other card has (`--glass-border`,
   rgba(255,255,255,0.12)). The theme's own reduced-motion
   block was broken until polish-3 and this canvas was matching the broken
   one: it froze the halo at alpha 0.86 and kept the tier keyline, so the two
   surfaces disagreed with each other in one direction before and the other
   direction after. This is the fixed theme's answer, drawn. */
function restingRim(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.save()
  rr(ctx, 0.5, 0.5, w - 1, h - 1, RADIUS)
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()
}

function innerBleed(ctx: CanvasRenderingContext2D, tier: Tier, w: number, h: number): void {
  const b = bleedSpec(tier)
  ctx.save()
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.clip()
  ctx.strokeStyle = rgba(b.color, b.alpha)
  ctx.lineWidth = b.spread * 2
  ctx.shadowColor = rgba(b.color, b.alpha)
  ctx.shadowBlur = b.blur
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.stroke()
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.strokeStyle = rgba(tier.bright, 0.5)
  ctx.lineWidth = 2
  rr(ctx, 1, 1, w - 2, h - 2, RADIUS)
  ctx.stroke()
  ctx.restore()
}

/* The inner rim plus the diagonal tier ribbon. Measured geometry from
   16_playing_card.css and confirmed on the page: an 11rem bar, 0.3rem
   padding, `top: 1.4rem; right: -3rem`, rotated 45 degrees about its own
   centre, clipped by the card's rounded rect into the cut-corner sash. The
   label is painted on ::after with gradient text-clip, so the whole thing
   bakes into one texture per tier. */
/* `rim` is false for the gallery back's own copy of the sash, which is a
   SASH AND NOTHING ELSE. The card's rim and its tier bleed are painted by
   the card and covered by the back the moment it is shown, exactly as the
   DOM's inset box-shadow is covered by a child at `z-index: 8`; the sash is
   a clone INSIDE that child and sits over it. One bake either way, because
   the corner cut is the card's own rounded clip and the sash has no meaning
   without it. */
function bakeOverlay(
  tier: Tier,
  w: number,
  h: number,
  drawLabel: boolean,
  still: boolean,
  rim = true,
): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.clip()

  /* The sash stays under the mode: it is a `.rating-banner`, not an
     animation, and the theme's own block only takes its animation away. */
  if (rim) {
    if (still) restingRim(ctx, w, h)
    else innerBleed(ctx, tier, w, h)
  }

  const REM = 14
  const barW = 11 * REM
  const labelSize = 0.72 * REM
  const barH = 0.3 * REM * 2 + labelSize + 2
  /* `right: -3rem` puts the bar's right edge 3rem past the card's, so its
     centre is at w + 3rem - barW/2. Checked against the measured rotated
     bounding box: centre (w - 36.0, 30.8) against (w - 35.0, 29.8) here. */
  const centreX = w + 3 * REM - barW / 2
  const cy = 1.4 * REM + barH / 2
  ctx.save()
  ctx.translate(centreX, cy)
  ctx.rotate(Math.PI / 4)

  /* The tier's whole palette, from the one painter the scene grid and the
     home rows share (sash.ts). */
  paintSashBody(ctx, tier, barW, barH)

  if (!drawLabel) {
    ctx.restore()
    return Texture.from(cv)
  }

  ctx.font = '900 ' + labelSize + 'px "Albert Sans", system-ui, sans-serif'
  try {
    ctx.letterSpacing = labelSize * 0.18 + 'px'
  } catch {
    /* cosmetic */
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  /* The DOM's Perfect letters carry the whole rainbow and cycle it. The
     cycling half is a separate tinted sprite (see bakeRibbonLabel); this is
     the static face, which is also the reduced-motion face. */
  const tg = sashLabelFill(ctx, tier, barW, barH, true)
  ctx.shadowColor = 'rgba(0,0,0,0.9)'
  ctx.shadowBlur = 2
  ctx.shadowOffsetY = 1
  ctx.fillStyle = tg
  ctx.fillText(tier.label, 0, 0.5)
  ctx.restore()

  return Texture.from(cv)
}

/* Perfect's letters, alone, on a texture small enough to be tinted per frame.

   `refractPcPerfectText` runs a 200%-wide rainbow across the letters on a 6s
   linear loop, and a baked texture cannot move. Baking the whole overlay per
   frame is out of the question (it is card-sized), so the label is baked once
   in white with its black drop, drawn as its own rotated sprite over the
   sash, and Pixi's tint walks the hue. White multiplies to whatever the tint
   is; the black drop multiplies to black and stays put.

   Only Perfect needs it, and only when motion is allowed, so nothing else
   pays for it. */
export const RIBBON_LABEL_PAD = 16

export function bakeRibbonLabel(tier: Tier): Texture {
  const REM = 14
  const labelSize = 0.72 * REM
  const w = 11 * REM
  const h = 0.3 * REM * 2 + labelSize + 2 + RIBBON_LABEL_PAD
  const [cv, ctx] = makeCanvas(w, h)
  ctx.font = '900 ' + labelSize + 'px "Albert Sans", system-ui, sans-serif'
  try {
    ctx.letterSpacing = labelSize * 0.18 + 'px'
  } catch {
    /* cosmetic */
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0,0,0,0.9)'
  ctx.shadowBlur = 2
  ctx.shadowOffsetY = 1
  ctx.fillStyle = '#ffffff'
  ctx.fillText(tier.label, w / 2, h / 2 + 0.5)
  return Texture.from(cv)
}

/* The rainbow the tint walks, as 0xRRGGBB, in the order the CSS lists it.
   Interpolated rather than stepped, so the cycle is a sweep and not a
   flicker. */
const PERFECT_CYCLE: RGB[] = [
  [255, 107, 157],
  [253, 230, 138],
  [134, 239, 172],
  [147, 197, 253],
  [196, 181, 253],
]

export function perfectTint(tSec: number): number {
  const n = PERFECT_CYCLE.length
  const pos = ((tSec / 6) % 1) * n
  const i = Math.floor(pos)
  const k = pos - i
  const a = PERFECT_CYCLE[i % n]
  const b = PERFECT_CYCLE[(i + 1) % n]
  const r = Math.round(a[0] + (b[0] - a[0]) * k)
  const g = Math.round(a[1] + (b[1] - a[1]) * k)
  const bl = Math.round(a[2] + (b[2] - a[2]) * k)
  return (r << 16) | (g << 8) | bl
}
