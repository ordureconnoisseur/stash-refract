import { Application, Container, Graphics, Rectangle, Sprite, Texture, type Renderer } from 'pixi.js'
import {
  AVATAR,
  AVATAR_PAD,
  BANNER_PAD,
  CARD_BORDER,
  BANNER_SIZE,
  CHECK_SIZE,
  CHECK_TEX_OFFSET,
  CHECK_X,
  CHECK_Y,
  HOVER_SCALE,
  MAX_AVATARS,
  PROGRESS_H,
  RADIUS,
  avatarSlotX,
  bakeAvatar,
  bakeBanner,
  bakeCheckbox,
  bakeOPill,
  bakePlate,
  formatRating,
  hasProgressBar,
  bakeStudio,
  studioSpan,
  type StudioSpan,
  bakeTwinkleHearts,
  bakeStudioText,
  isFavouriteSubject,
  meanLuminance,
  oPillMetrics,
  plateGeometry,
  readRem,
  rem,
  O_PILL_PAD,
  type PlateSubject,
} from './plate'
import { configSignature, type CardConfig } from './settings'
/* READ-ONLY, from the performer grid's bundle. The tilt and the glare are
   one shared module by ruling: `grid/src/tilt.ts` knows nothing about what
   a card holds, so the scene grid imports it rather than copying it, and a
   correction to the theme's geometry lands in every canvas grid at once. */
import { sizedPicture } from '../../grid/src/svgSize'
import { createCardTilt, type CardTilt } from '../../grid/src/tilt'
import { paintSashBody, sashLabelFill } from '../../grid/src/sash'
import { ALL_TIERS, readAccent, readAccentBright, rgba, tierOf, type RGB, type Tier } from './tiers'
import { BakeBudget } from '../../grid/src/budget'
import { driveTicker, holdTicker } from '../../grid/src/restCap'
import { holdSystemTicker } from '../../grid/src/liteSleep'
import { afterSettle, CanvasRelease, canvasReleased, liteCacheMax, pictureRes, textureLuminance } from '../../grid/src/liteMemory'
import { picsPlain, showPic, syncPic } from '../../grid/src/pics'
import { contextsFree, holdContext, putAside, releaseContext, stashStoreMade, takeBack, type Held } from '../../grid/src/webgl'

/* One WebGL canvas for every expensive visual.

   Everything static is baked ONCE per tier (the breathing halo, the tinted
   base, the sheen band, the sparkle field, the ribbon) with the 2D canvas,
   whose `shadowBlur` gives the same soft halos as the theme's box-shadow
   recipe, then reused as batched sprites. Per-frame work is alpha, one
   texture-frame offset and two floats: zero filters, zero DOM writes. 7.2's
   finding was that style recalculation, not paint, was the cost; a card that
   is a sprite has no style to recalculate. */

/* The measured reach of the widest halo in the ladder is the Perfect tier's
   `0 0 180px` outer layer. A smaller pad would cut it off square. */
export const GLOW_PAD = 150
/* The glow is nothing but blur, so it does not need the device pixel ratio;
   baking it at 1x is a four-fold saving on the largest texture in the set. */
const GLOW_R2 = 1
const R2 = 2
const TAU = Math.PI * 2

/* Pipeline budgets, the anti-jank knobs. Fetches in flight are capped and the
   expensive per-card work is spread across frames rather than bursting when a
   fast scroll's backlog of image loads resolves at once. Work for cards that
   already scrolled away is skipped entirely. The bake counts are the least a
   frame does; it carries on while it has time (grid/src/budget.ts). */
const FETCH_MAX = 8
const IMAGE_BAKES_PER_FRAME = 2
const PLATE_BAKES_PER_FRAME = 3

/* A cover's brightness before anyone has asked for it (ImageEntry.lum). */
const LUM_UNMEASURED = -2

const RING_PHASES = 12

/* `.stash-performer-link:hover { transform: scale(1.18) translateY(-2px) }`
   (08_misc_mid.css:3864). CSS applies the functions right to left about the
   element's own centre, so the circle grows 1.18 about its centre and that
   centre rises by 1.18 * 2px. */
const AVATAR_POP = 1.18
const AVATAR_POP_Y = 2

/* The faces the card is drawn in. Both are already loaded by the theme, so
   this resolves immediately in the normal case; the timeout is for the case
   where the theme is not installed at all and the promise would never
   settle. */
async function loadFaces(): Promise<void> {
  try {
    if (!document.fonts) return
    await Promise.race([
      Promise.all([
        document.fonts.load('700 13px "Albert Sans"'),
        document.fonts.load('600 10px "Albert Sans"'),
        document.fonts.load('900 14px "Albert Sans"'),
      ]),
      new Promise((r) => setTimeout(r, 1500)),
    ])
  } catch {
    /* a missing face is a fallback face, not a failure */
  }
}

export interface SceneFile {
  path?: string
  duration?: number | null
  width?: number | null
  height?: number | null
}

export interface CardSubject extends PlateSubject {
  files?: SceneFile[] | null
  /* `vtt` is the sprite-sheet cue file the hover scrubber reads. It is in
     Stash's own `SlimSceneDataFragment`, so it arrives with the prop and
     nothing is fetched for it; a scene that has none has no strip, which is
     what `PreviewScrubber` does with the same answer. */
  paths?: { screenshot?: string | null; preview?: string | null; vtt?: string | null } | null
}

/* Everything a card draws, links or plays from its scene, as one string: two
   subjects with the same signature make the same card. Stash's list hands the
   grid a new object for a scene whenever anything in that scene's cache entry
   changes, fields no card shows included (its details, its play history), so
   the grid compares these and not the objects. Every field here is one the
   grid reads; nothing outside CardSubject is. */
export function cardSignature(p: CardSubject): string {
  return JSON.stringify([
    p.id, p.title, p.code, p.date, p.rating100, p.o_counter, p.resume_time,
    p.files, p.tags, p.performers, p.studio, p.paths,
  ])
}

/* The same for the plate alone: everything bakePlate draws from the scene. */
function plateSignature(p: PlateSubject): string {
  return JSON.stringify([
    p.id, p.title, p.code, p.date, p.rating100, p.o_counter, p.resume_time,
    p.files, p.tags, p.performers, p.studio,
  ])
}

interface ImageEntry {
  tex: Texture
  refs: number
  /* Mean luminance of the baked picture, 0 to 255, or -1 for the kinds that
     do not measure one. Only covers do, and only because the hover preview
     has to know how bright the picture it is about to replace was: an empty
     opening frame is refused against a floor derived from this. See
     `meanLuminance` and the floor in `preview.ts`.
     MEASURED WHEN FIRST ASKED, NOT AT THE BAKE (LUM_UNMEASURED until then).
     The measure reads the baked canvas back from the GPU, and at the bake
     that was one read-back for every cover drawn, while the only reader is
     the hover preview, on one card at a time. A dialog that re-baked the
     grid spent 453 ms of main thread with the read-back and 215 without it
     (2026-12-14). */
  lum: number
  /* A studio logo's own box inside the largest one (plate.ts studioSpan),
     which is where its link goes. Absent for the other kinds. */
  span?: StudioSpan
}

type ImageKind = 'cover' | 'avatar' | 'studio'

interface ImageWant {
  kind: ImageKind
  portrait: boolean
  handles: Set<CardHandle>
}

/* ONE RENDERER, KEPT BETWEEN VISITS, as the performer grid does (see
   `parked` in grid/src/renderer.ts for the why and the numbers). Taken when
   the grid is made rather than when it starts, because the hover preview is
   handed the renderer in the grid's constructor. */
let parked: GridRenderer | null = null

/** The kept renderer if it can still be used, else a new one. */
export function takeRenderer(): GridRenderer {
  everTaken = true
  const r = parked
  parked = null
  if (r && r.usable()) {
    takeBack(r.held)
    return r
  }
  r?.destroy()
  return new GridRenderer()
}

/* MADE AHEAD OF THE FIRST VISIT.

   Keeping the renderer between visits made going back to a list quick, but
   the FIRST visit of a session still made one: a WebGL context, Pixi's
   systems, the fonts, every static texture baked and the batch shader
   compiled, all while the page waited. Measured on 1.29.1 against Stash
   with Refract off (refract-notes/speed-2026-12/v1291): the first /scenes
   drew at 440-640 ms against stock's 100-160, and a repeat visit, which
   takes the kept renderer, at 50-100.

   So once the first page has settled, the renderer is made at idle and
   parked, exactly as a grid leaving would park it, and the first grid takes
   it like any kept one. Only while no grid has taken a renderer yet: after
   that, parking already keeps one. A grid that starts while this one is
   still being made makes its own, and this one is then dropped. The card
   size is the one the last visit laid out (kept in localStorage), so the
   statics usually need no rebake; a different size or look rebakes them on
   adopt, as for any kept renderer. */
let everTaken = false
const CARD_KEY = 'refract.sgCard'

/** The card size a grid just laid out, for the next session's renderer. */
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
  /* Stash's middle zoom step on a desktop. */
  return [320, 293]
}

export function premakeRenderer(cfg: CardConfig): void {
  /* Not when it would crowd the page's own canvases out (grid/src/webgl.ts):
     on a phone whose home rows hold most of what the browser allows, the
     first visit makes its renderer when it comes, as it did before this. */
  if (everTaken || parked || contextsFree() < 2) return
  const [w, h] = rememberedCardSize()
  const r = new GridRenderer()
  r.init(document.createElement('div'), w, h, 1, 1, cfg).then(
    () => {
      if (everTaken || parked || !r.usable()) {
        r.destroy()
        return
      }
      r.premade = true
      r.warm()
      r.park()
      /* for the measuring harness and the tests: it is ready to be taken */
      try {
        const w = window as unknown as { __refractPremade?: Record<string, boolean> }
        ;(w.__refractPremade ??= {}).scenes = true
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

  private glowTex = new Map<string, Texture>()
  private baseTex = new Map<string, Texture>()
  private ribbonTex = new Map<string, Texture>()
  /* One texture per rating value per colour, not per card: a 250-scene page
     of star ratings needs a handful. */
  private bannerTex = new Map<string, Texture>()
  private sheenSrc = new Map<string, Texture>()
  private ringPhases = new Map<string, Texture[]>()
  private sparkleTex!: Texture
  /* multiView's picking mode is on (`body.mv-picking-mode`). Its add button
     sits in the card's top-right corner at 6px, 28px square, which is where
     the tier ribbon and a right-side rating banner are drawn. Set by the
     controller's config tick; read by every card's `syncFurniture`. */
  picking = false
  private plainBase!: Texture
  private plainFrame!: Texture
  private tierFrame = new Map<string, Texture>()
  private selectFrame!: Texture
  private hoverFrame!: Texture
  private checkOn!: Texture
  private checkOff!: Texture
  private twinkleTex: Texture[] = []
  /* The O pill's two faces, keyed on the count and which face. One texture
     per distinct count rather than one per card. */
  private oPillTexCache = new Map<string, Texture>()
  /* Whether a selection is running. 6.19: while one is, every card's
     checkbox is drawn, not only the hovered card's. */

  private images = new Map<string, ImageEntry>()
  private plates = new Map<string, ImageEntry>()
  private cacheMax = 150

  private want = new Map<string, ImageWant>()
  private fetchQ: string[] = []
  private inflight = 0
  private bakeQ: { src: string; img: HTMLImageElement }[] = []
  private budget = new BakeBudget()
  private plateQ: CardHandle[] = []

  /* The 3D tilt under the pointer and the glare that sweeps with it, the
     shared module the performer grid built. One instance for the whole grid,
     because only one card is ever hovered, and it needs the renderer and the
     canvas element, so it is made with the application. */
  tilt: CardTilt | null = null

  cfg!: CardConfig
  accent: RGB = [249, 115, 22]
  accentBright: RGB = [255, 255, 255]
  muted = 'rgba(255,255,255,0.62)'
  cardW = 0
  cardH = 0
  private destroyed = false
  initialized = false
  /* What the baked textures were baked for besides their size: the card
     settings, the theme colours and the root font size (Larger text). */
  private look = ''
  private tiltFor = ''
  /* Lite lets each baked canvas go once the GPU has it (liteMemory.ts); after
     a lost context comes back the textures are empty and everything is baked
     again (takeRestored). */
  private canvasRelease: CanvasRelease | null = null
  private restoredPending = false
  /** this renderer's place in the count of contexts Refract holds (grid/src/webgl.ts) */
  held: Held | null = null
  /* Lite mode renders on demand instead of every frame (section 5: lite is
     the theme on a machine that cannot composite, and a permanently running
     render loop is the one thing such a machine cannot afford). The counter
     is frames-still-to-draw rather than a boolean, because a change made
     during a render has to survive into the next one. */
  private dirty = 0
  private bleedY = 0
  private scrollY = 0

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
    this.readTokens()
    /* Counted, and room made for it, before the await: two renderers
       starting together must both be counted (grid/src/webgl.ts). */
    this.held = holdContext()
    /* Not while Stash is still making its database (grid/src/webgl.ts). */
    await stashStoreMade()
    if (this.destroyed) return
    await this.app.init({
      /* Drawn from the controller's own frame, never Pixi's: grid/src/restCap.ts. */
      autoStart: false,
      width: Math.max(1, viewW),
      height: Math.max(1, viewH),
      backgroundAlpha: 0,
      /* OFF, deliberately, and the performer grid paid for this finding: every
         texture is pre-baked with the 2D canvas at 2x, so MSAA buys nothing,
         and it costs something real. A full-card sprite is two triangles and
         MSAA renders their shared edge, which put a faint dotted diagonal
         corner to corner across every card in the grid. Visible in a
         screenshot next to the DOM card, invisible in the source. */
      antialias: false,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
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
    this.app.canvas.className = 'refract-scenegrid-canvas'
    canvasParent.appendChild(this.app.canvas)
    this.app.stage.addChild(this.world)
    /* A plate baked before the face is resident bakes with the fallback and
       stays that way, because it is a texture and not text: nothing re-lays it
       out when the font arrives. One await, before the first bake. */
    await loadFaces()
    if (this.destroyed) {
      this.app.destroy(true, { children: true, texture: true })
      return
    }
    this.bakeAll()
    this.makeTilt(cardW, cardH, cfg)
    this.look = this.lookOf(cfg)
    this.initialized = true
    /* The drawn card's four corners and its glare, so a run can put them
       beside the theme's own `matrix3d` and `.stash-tilt-glare` at the same
       pointer position. Nothing in the grid reads it, and the theme's shipped
       copy of this bundle does not define it, which is what tells a run which
       build drew its numbers. */
    try {
      const w = window as unknown as Record<string, unknown>
      w.__refractSceneGridTilt = (): unknown => ({
        stats: this.tilt?.stats() ?? null,
        card: this.tilt?.readout() ?? null,
      })
    } catch {
      /* a page that will not take a global is not a reason to fail */
    }
  }

  private lookOf(cfg: CardConfig): string {
    readRem()
    let muted = ''
    try {
      muted = getComputedStyle(document.body).getPropertyValue('--text-muted').trim()
    } catch {
      /* none */
    }
    return [configSignature(cfg), readAccent().join(','), readAccentBright().join(','), muted, rem(1)].join('|')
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

  usable(): boolean {
    return !this.destroyed && this.initialized && !this.contextLost() && !this.restoredPending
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
      /* a renderer that cannot draw is dropped by usable() later */
    }
  }

  /* The grid is going: keep this renderer for the next one. Its pictures and
     statics stay; what belonged to this grid's cards does not. */
  park(keep: Set<string> | null = null): void {
    if (this.destroyed) return
    if (!this.usable()) {
      this.destroy()
      return
    }
    if (parked && parked !== this) parked.destroy()
    try {
      this.app.ticker?.stop()
    } catch {
      /* no ticker, nothing to stop */
    }
    this.app.canvas.remove()
    /* Off the page its drawing buffer is never shown, and it is the size of
       the view at the screen's pixels (about 110 MB at 2x for a grid): in
       lite it shrinks to one pixel while kept, and adopt sizes it again.
       Once the next page has drawn (grid/src/liteMemory.ts, afterSettle). */
    if (this.cfg.lite) this.trimLater(keep)
    this.want.clear()
    this.fetchQ = []
    this.bakeQ = []
    this.plateQ = []
    parked = this
    putAside(this.held, () => this.destroy())
  }

  /* A kept renderer starting a new grid: back into the page, sized, and
     rebaked first if the card size or the look changed while it waited. */
  adopt(canvasParent: HTMLElement, cardW: number, cardH: number, viewW: number, viewH: number, cfg: CardConfig): void {
    this.cancelTrim()
    this.coversDrawn = 0
    /* The look is read before the canvas goes in and is sized: those two are
       writes, and a style read after them makes the browser work the page's
       style out on the spot. Nothing the look reads depends on them. */
    const look = this.lookOf(cfg)
    const rebake = cardW !== this.cardW || cardH !== this.cardH || look !== this.look
    /* and so are the colours a rebake bakes with, for the same reason */
    if (rebake) this.readTokens()
    canvasParent.appendChild(this.app.canvas)
    this.app.renderer.resize(Math.max(1, viewW), Math.max(1, viewH))
    if (rebake) {
      this.setCardSize(cardW, cardH, cfg, false)
      this.look = look
    } else {
      this.cfg = cfg
      this.applyTickerMode()
      if (cfg.lite) this.setBudget()
    }
    if ((cfg.lite ? 'l' : '-') + (cfg.reducedMotion ? 'm' : '-') !== this.tiltFor) this.makeTilt(cardW, cardH, cfg)
    this.markDirty()
  }

  private readTokens(): void {
    this.accent = readAccent()
    this.accentBright = readAccentBright()
    try {
      const m = getComputedStyle(document.body).getPropertyValue('--text-muted').trim()
      if (m) this.muted = m
    } catch {
      /* keep the default */
    }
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
      pictures: this.images.size,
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

  /* How many tier halo textures exist. Zero in lite mode, zero with the
     flourish set to Minimal, six otherwise: the one number that says which of
     those three the grid is actually in. */
  glowCount(): number {
    return this.glowTex.size
  }

  /** How many card covers have reached a sprite. */
  coversDrawn = 0

  resizeView(w: number, h: number): void {
    if (this.destroyed) return
    this.app.renderer.resize(Math.max(1, w), Math.max(1, h))
    if (this.cfg.lite) this.setBudget()
  }

  /* Texture memory scales with the square of the card, so the cache shrinks
     as the cards grow. Lite keeps what is mounted and two rows more
     (grid/src/liteMemory.ts), and lets the rest go now rather than at the
     next bake. */
  private setBudget(): void {
    const f = this.cardW / 273
    const max = Math.max(48, Math.min(150, Math.round(150 / (f * f))))
    this.cacheMax = this.cfg.lite
      ? Math.min(max, liteCacheMax(this.app.screen.width, this.app.screen.height, this.cardW, this.cardH))
      : max
    this.evict(this.images)
    this.evict(this.plates)
  }

  setCardSize(cardW: number, cardH: number, cfg: CardConfig, readTokens = true): void {
    this.cardW = cardW
    this.cardH = cardH
    this.cfg = cfg
    if (readTokens) this.readTokens()
    this.dropCaches()
    this.dropStatics()
    this.bakeAll()
    this.tilt?.resize(cardW, cardH)
  }

  /* The canvas surface is grown sideways so a halo that reaches past the
     row's edge is not clipped square, and the wrapper is pulled left by the
     same amount. The world is pushed back by it, so a sprite placed at the
     layout's own x lands where the layout says. Without this every card sits
     one bleed to the left of its own hit rect, which no numeric check of the
     hit rects can see. */
  setBleed(x: number, y: number): void {
    this.world.x = x
    this.bleedY = y
    this.world.y = y - this.scrollY
    this.markDirty()
  }

  setScroll(y: number): void {
    this.scrollY = y
    this.world.y = this.bleedY - y
    this.markDirty()
  }

  /* Something on the canvas changed and it has to be drawn again. Free
     outside lite, where Pixi's own ticker draws every frame anyway. */
  markDirty(): void {
    this.dirty = 2
  }

  /** A draw owed, pictures on their way or bakes waiting: the frame loop
      stays awake (grid/src/liteSleep.ts). */
  pending(): boolean {
    return (
      !this.destroyed &&
      (this.dirty > 0 || this.inflight > 0 || this.fetchQ.length > 0 || this.bakeQ.length > 0 || this.plateQ.length > 0)
    )
  }

  /* Outside lite the stage is drawn every frame, which is what the tier
     animations need: `pump` drives the application ticker as its last step,
     after the controller has moved the canvas for this frame (never on the
     ticker's own loop, which ran first and drew the old offset:
     grid/src/restCap.ts). In lite there is nothing animating (glow, sheen,
     sparkles, ring and float are all off), so `pump` draws only when
     something has actually changed. Measured before this: 14.71 mean channel
     change per second between two frames of a still lite page, against the
     DOM grid's 0.00. */
  private applyTickerMode(): void {
    if (this.destroyed) return
    try {
      holdTicker(this.app.ticker)
      holdSystemTicker(this.app, this.cfg.lite)
      if (this.cfg.lite) this.markDirty()
    } catch {
      /* an application that never finished init has no ticker */
    }
  }

  createCard(p: CardSubject, x: number, y: number, selected: boolean): CardHandle {
    return new CardHandle(this, p, x, y, this.cardW, this.cardH, selected)
  }

  /* ── budgeted pipeline ────────────────────────────────────────────── */

  requestImage(src: string, kind: ImageKind, portrait: boolean, handle: CardHandle): void {
    const key = kind + '|' + src + (portrait ? '|p' : '')
    const hit = this.images.get(key)
    if (hit) {
      hit.refs++
      this.images.delete(key)
      this.images.set(key, hit) /* LRU touch */
      handle.receiveImage(key, hit.tex, hit.span)
      return
    }
    let w = this.want.get(key)
    if (!w) {
      w = { kind, portrait, handles: new Set() }
      this.want.set(key, w)
      this.fetchQ.push(key)
    }
    w.handles.add(handle)
  }

  cancelImage(key: string, handle: CardHandle): void {
    this.want.get(key)?.handles.delete(handle)
  }

  /* The cover's brightness for the hover preview, measured the first time
     it is asked for and kept on the entry for every card sharing it. -1 when
     the cover is gone or cannot be read. */
  coverLum(key: string): number {
    const e = this.images.get(key)
    if (!e) return -1
    if (e.lum === LUM_UNMEASURED) {
      const res = e.tex.source?.resource as CanvasImageSource | undefined
      if (canvasReleased(e.tex)) e.lum = textureLuminance(this.app.renderer as Renderer, e.tex)
      else e.lum = res ? meanLuminance(res) : -1
    }
    return e.lum
  }

  releaseImage(key: string): void {
    const e = this.images.get(key)
    if (e) e.refs--
  }

  /** One more hold on a picture already in the cache, or null when it is not
      there. The holder gives it back with releaseImage. */
  retainImage(key: string): Texture | null {
    const e = this.images.get(key)
    if (!e) return null
    e.refs++
    return e.tex
  }

  requestPlate(handle: CardHandle): void {
    const key = handle.plateKey()
    const hit = this.plates.get(key)
    if (hit) {
      hit.refs++
      this.plates.delete(key)
      this.plates.set(key, hit)
      handle.receivePlate(hit.tex)
      return
    }
    this.plateQ.push(handle)
  }

  releasePlate(key: string): void {
    const e = this.plates.get(key)
    if (e) e.refs--
  }

  /* A kept renderer holds only what was in view, in lite: the cover, studio
     logo, avatars and plate of each card on screen when the grid left (the
     performer grid's renderer.ts, keepOnly, says why). */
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
    for (const map of [this.images, this.plates]) {
      for (const [k, e] of map) {
        if (e.refs > 0 || keep.has(k)) continue
        e.tex.destroy(true)
        map.delete(k)
      }
    }
  }

  /* Called once per frame by the controller's ticker, so the budget is per
     frame rather than per scroll event. */
  pump(): void {
    if (this.destroyed) return
    /* The tilt is the one thing here that draws rather than queues, and it
       draws exactly one card. Its own first line returns when no card is
       hovered, so a resting grid pays a function call for it and nothing
       more. It is never reached in lite, where it refuses to be enabled. */
    this.tilt?.frame(performance.now())
    if (this.cfg.lite && this.dirty > 0) {
      this.dirty--
      try {
        this.app.render()
      } catch {
        /* a destroyed renderer has nothing to draw */
      }
    }

    while (this.inflight < FETCH_MAX && this.fetchQ.length) {
      const key = this.fetchQ.shift()!
      const w = this.want.get(key)
      if (!w || w.handles.size === 0) {
        this.want.delete(key)
        continue
      }
      this.inflight++
      /* A plain Image, not Pixi's loader. Stash's image URLs carry no
         extension, so `Assets.load` needs `loadParser: 'loadTextures'` named
         by hand; loading the image ourselves sidesteps that, decodes off the
         main thread, and lets the whole cover-fit happen on a 2D canvas where
         the rounding is a clip rather than a tessellated Pixi mask. */
      const img = new Image()
      img.decoding = 'async'
      const done = (pic: HTMLImageElement | null): void => {
        this.inflight--
        if (pic) this.bakeQ.push({ src: key, img: pic })
        else this.want.delete(key)
      }
      const url = key.slice(key.indexOf('|') + 1).replace(/\|p$/, '')
      /* An SVG with only a viewBox (the play icon of a scene without a
         file, a default silhouette) is handed on as a sized copy, or
         Firefox draws it squeezed: svgSize.ts. */
      img.onload = () => sizedPicture(img, url, done)
      img.onerror = () => done(null)
      img.src = url
    }

    const deadline = this.budget.start()
    let n = 0
    while (this.bakeQ.length && (n < IMAGE_BAKES_PER_FRAME || performance.now() < deadline)) {
      const { src, img } = this.bakeQ.shift()!
      const w = this.want.get(src)
      this.want.delete(src)
      if (!w || w.handles.size === 0) continue
      n++
      let lum = -1
      let span: StudioSpan | undefined
      let tex: Texture
      if (w.kind === 'cover') {
        tex = this.bakeCover(img, w.portrait)
        lum = LUM_UNMEASURED
      } else if (w.kind === 'avatar') {
        tex = bakeAvatar(img, this.accent)
      } else {
        const side = this.cfg.studioSide
        tex = bakeStudio(img, this.studioBoxW(), this.studioBoxH(), side)
        span = studioSpan(img.naturalWidth, img.naturalHeight, this.studioBoxW(), this.studioBoxH(), side)
      }
      this.images.set(src, { tex, refs: w.handles.size, lum, span })
      for (const h of w.handles) h.receiveImage(src, tex, span)
      this.evict(this.images)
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
        handle.receivePlate(existing.tex)
        continue
      }
      const tex = handle.bakeOwnPlate()
      this.plates.set(key, { tex, refs: 1, lum: -1 })
      handle.receivePlate(tex)
      this.evict(this.plates)
    }
    /* Last, after this frame's moves, floats and bakes: outside lite this is
       the frame's draw (grid/src/restCap.ts). */
    if (!this.cfg.lite) {
      const moved = this.dirty > 0
      this.dirty = 0
      try {
        driveTicker(this.app.ticker, moved)
      } catch {
        /* a destroyed renderer has nothing to draw */
      }
    }
  }

  private evict(map: Map<string, ImageEntry>): void {
    if (map.size <= this.cacheMax) return
    for (const [k, e] of map) {
      if (map.size <= this.cacheMax) break
      if (e.refs <= 0) {
        e.tex.destroy(true)
        map.delete(k)
      }
    }
  }

  /* ── internals shared with CardHandle ─────────────────────────────── */

  studioBoxW(): number {
    return plateGeometry(this.cardW, this.cardH, this.cfg).studioW
  }
  studioBoxH(): number {
    return plateGeometry(this.cardW, this.cardH, this.cfg).studioH
  }

  texFor(kind: 'glow' | 'base' | 'ribbon' | 'frame', tier: Tier): Texture | undefined {
    if (kind === 'glow') return this.glowTex.get(tier.name)
    if (kind === 'base') return this.baseTex.get(tier.name)
    if (kind === 'frame') return this.tierFrame.get(tier.name)
    return this.ribbonTex.get(tier.name)
  }

  sheenFor(tier: Tier): Texture | undefined {
    return this.sheenSrc.get(tier.name)
  }

  /* The rating banner, baked on first use and shared by every card with the
     same value in the same tier colour. Null when the card carries no rating
     or the customiser has the rating off. */
  bannerFor(rating100: number, tier: Tier | null): Texture | null {
    if (this.cfg.hideRating || rating100 <= 0) return null
    const t = this.cfg.tiers ? tier : null
    const color: RGB = t ? t.color : this.accent
    const bright: RGB = t ? t.bright : this.accentBright
    const value = formatRating(rating100, this.cfg.ratingStars)
    const key = value + '|' + (t ? t.name : '-')
    let tex = this.bannerTex.get(key)
    if (!tex) {
      tex = bakeBanner(value, color, bright)
      this.bannerTex.set(key, tex)
    }
    return tex
  }

  sparkles(): Texture {
    return this.sparkleTex
  }

  /* The O pill's resting and hovered faces, baked on first use. Two per
     distinct count, so a page whose scenes read 1 to 9 pays for eighteen
     small textures and no more. */
  oPillTex(text: string, hovered: boolean): Texture {
    const key = text + (hovered ? '|h' : '|-')
    let tex = this.oPillTexCache.get(key)
    if (!tex) {
      tex = bakeOPill(text, this.accent, hovered)
      this.oPillTexCache.set(key, tex)
    }
    return tex
  }

  /* Twelve rotations of the conic ring, baked on first use. Legendary and
     Perfect are the only tiers that carry one, so a library with none never
     pays for them. Rotating one sprite would be wrong: the CSS rotates the
     GRADIENT inside a fixed rounded-rectangle ring, not the ring. */
  ringFor(tier: Tier): Texture[] | undefined {
    if (!tier.ring) return undefined
    let a = this.ringPhases.get(tier.name)
    if (!a) {
      a = []
      for (let i = 0; i < RING_PHASES; i++) {
        a.push(bakeRing(tier, this.cardW, this.cardH, (i / RING_PHASES) * TAU))
      }
      this.ringPhases.set(tier.name, a)
    }
    return a
  }

  plainTex(kind: 'base' | 'frame' | 'select' | 'hover' | 'checkOn' | 'checkOff'): Texture {
    if (kind === 'base') return this.plainBase
    if (kind === 'select') return this.selectFrame
    if (kind === 'hover') return this.hoverFrame
    if (kind === 'checkOn') return this.checkOn
    if (kind === 'checkOff') return this.checkOff
    return this.plainFrame
  }

  /* Cover-fit (contain for a portrait scene, which is what the theme does),
     rounded, into ONE inner-box-sized render texture; the caller frees the
     full-resolution source right after. */
  private bakeCover(img: HTMLImageElement, portrait: boolean): Texture {
    const w = this.cardW - 2
    const h = this.cardH - 2
    const res = pictureRes()
    const cv = document.createElement('canvas')
    cv.width = Math.max(1, Math.round(w * res))
    cv.height = Math.max(1, Math.round(h * res))
    const ctx = cv.getContext('2d')!
    ctx.scale(res, res)
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, RADIUS)
    ctx.clip()
    const iw = img.naturalWidth || 1
    const ih = img.naturalHeight || 1
    const s = portrait ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih)
    ctx.drawImage(img, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s)
    this.coversDrawn++
    return Texture.from(cv)
  }

  /* ── static bakes ─────────────────────────────────────────────────── */

  private bakeAll(): void {
    const w = this.cardW
    const h = this.cardH
    this.plainBase = bakePlainBase(w, h, this.cfg.reducedTransparency)
    this.plainFrame = bakePlainFrame(w, h)
    this.selectFrame = bakeSelectFrame(w, h, this.accent, this.accentBright)
    this.hoverFrame = bakeHoverFrame(w, h, this.accentBright)
    this.checkOn = bakeCheckbox(true, this.accent, this.accentBright)
    this.checkOff = bakeCheckbox(false, this.accent, this.accentBright)
    this.sparkleTex = bakeSparkles(w - 2, h - 2)
    this.twinkleTex = bakeTwinkleHearts()
    if (this.cfg.tiers) {
      /* NO TIER HALO UNDER REDUCED MOTION, and no tier keyline either, because
         neither exists on the theme's own card there: both live inside the
         breathe keyframes, `03_cards.css:1606` stops the animation, and the
         rule below it hands the card back `--glass-border`, the rim every other
         card has. The canvas was keeping the halo at full strength and the
         keyline with it, which is round-5's N3; `grid-fixes-4` closed the same
         divergence on the performer grid and this is its other half. Lite drops
         the halo for its own reason (section 5) and keeps the keyline, which is
         what `15_lite.css` does. */
      const still = this.cfg.reducedMotion
      for (const t of ALL_TIERS) {
        if (!this.cfg.lite && !still) this.glowTex.set(t.name, bakeGlow(t, w, h))
        this.baseTex.set(t.name, bakeBase(t, w, h))
        this.tierFrame.set(t.name, bakeTierFrame(t, w, h, still))
        if (!this.cfg.hideTier) this.ribbonTex.set(t.name, bakeRibbon(t, w, h, this.cfg))
        if (t.sheenSec && !this.cfg.lite) this.sheenSrc.set(t.name, bakeSheen(t, w - 2, h - 2))
      }
    }
    this.setBudget()
    this.applyTickerMode()
    this.markDirty()
  }

  twinkles(): Texture[] {
    return this.twinkleTex
  }

  private dropStatics(): void {
    for (const m of [
      this.glowTex,
      this.baseTex,
      this.ribbonTex,
      this.bannerTex,
      this.sheenSrc,
      this.tierFrame,
      this.oPillTexCache,
    ]) {
      for (const t of m.values()) t.destroy(true)
      m.clear()
    }
    for (const a of this.ringPhases.values()) for (const t of a) t.destroy(true)
    this.ringPhases.clear()
    for (const t of this.twinkleTex) t.destroy(true)
    this.twinkleTex = []
    this.plainBase?.destroy(true)
    this.plainFrame?.destroy(true)
    this.selectFrame?.destroy(true)
    this.hoverFrame?.destroy(true)
    this.checkOn?.destroy(true)
    this.checkOff?.destroy(true)
    this.sparkleTex?.destroy(true)
  }

  private dropCaches(): void {
    for (const e of this.images.values()) e.tex.destroy(true)
    this.images.clear()
    for (const e of this.plates.values()) e.tex.destroy(true)
    this.plates.clear()
    this.want.clear()
    this.fetchQ = []
    this.bakeQ = []
    this.plateQ = []
  }

  /* Every scene that left the page gives its GPU memory back. Called when the
     `scenes` prop changes: anything still referenced by a live card keeps its
     refcount and survives. */
  releaseUnreferenced(): void {
    for (const [k, e] of this.images) {
      if (e.refs <= 0) {
        e.tex.destroy(true)
        this.images.delete(k)
      }
    }
    for (const [k, e] of this.plates) {
      if (e.refs <= 0) {
        e.tex.destroy(true)
        this.plates.delete(k)
      }
    }
  }

  bakePlateFor(p: CardSubject): Texture {
    return bakePlate(
      p,
      this.cfg,
      this.accent,
      this.accentBright,
      this.muted,
      this.cardW,
      this.cardH,
    )
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    if (parked === this) parked = null
    releaseContext(this.held)
    this.held = null
    this.cancelTrim()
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
   Owns the sprite stack for one card and ALL of its animation. The DOM never
   animates: the hit rects stay put and the canvas does the moving. */
export class CardHandle {
  container = new Container()
  readonly tier: Tier | null
  private r: GridRenderer
  private p: CardSubject
  private glow: Sprite | null = null
  private cover: Sprite
  private plate: Sprite
  /* The plate, split. `plate` is everything above the chin (the count pills and
     the overflow chip), `chinPlate` is the chin itself (its scrim and its
     title), and `footPlate` is the watched-progress bar when the scene has one.
     All three are sub-frames of ONE baked source, so the split costs no second
     bake and no second upload; a source too small to cut keeps the single
     sprite the card always had.

     WHY THE CHIN IS ITS OWN SPRITE. The hover scrubber fades exactly
     `.card-section` and nothing else beside it, and the sprite frame it draws
     covers everything else in the picture. Both need the chin to be separable,
     and the progress bar needs to be separable from the chin in turn: it is a
     sibling of `.card-section` at z-index 6, so it neither fades with the chin
     nor is covered by the frame. */
  private chinPlate = new Sprite()
  private footPlate = new Sprite()
  private topTex: Texture | null = null
  private chinTex: Texture | null = null
  private footTex: Texture | null = null
  /** whether the chin is currently raised above the scrub frame's depth */
  private chinRaised = false
  private studio: Sprite | null = null
  /* Where the studio's logo (or name) was drawn, in the card's own
     coordinates, once it is known: a logo's box depends on its picture, which
     arrives over the network. The grid lays the studio's link over it and
     listens here for the answer. */
  studioRect: { x: number; y: number; w: number; h: number } | null = null
  onStudioRect: ((r: { x: number; y: number; w: number; h: number }) => void) | null = null
  /* The avatars live in a group of their own so that the hovered one can be
     brought to the front of the row without disturbing anything else on the
     card: `.stash-performer-link:hover` takes z-index 20 over its overlapping
     neighbours, and a `setChildIndex` on the card's own container would move
     the circle above the overlay and the checkbox too. */
  private faceGroup: Container | null = null
  private avatars: Sprite[] = []
  private faceRest: { x: number; y: number; size: number }[] = []
  private faceHovered = -1
  private overlay: Sprite
  private hoverRim: Sprite | null = null
  private selection: Sprite | null = null
  private sheen: Sprite | null = null
  private sparkle: Sprite | null = null
  private ring: Sprite | null = null
  private ringTex: Texture[] | null = null
  /* The two pieces of card furniture that yield to a hover, each its own
     sprite so that yielding is one alpha write. */
  private banner: Sprite | null = null
  private ribbon: Sprite | null = null
  private check: Sprite
  /* The O pill, its own sprite because it is the one piece of card furniture
     with a hover state of its own. See oPillMetrics in plate.ts. */
  private oPill: Sprite | null = null
  private oPillText = ''
  private oHovered = false
  private hearts: Container | null = null
  private heartParts: { sp: Sprite; size: number; peak: number; dur: number; delay: number }[] = []
  private acquired = new Set<string>()
  private plateAcquired = false
  private dead = false
  private hovered = false
  private selected: boolean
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
  ) {
    this.r = r
    this.p = p
    this.w = w
    this.h = h
    this.selected = selected
    this.tier = r.cfg.tiers ? tierOf(p.rating100) : null
    /* a stable per-card phase, so breathing is not synchronised across the
       grid the way a shared clock would make it */
    this.phase = (((Number(p.id) || 0) % 97) / 97) * TAU
    this.cx = x + w / 2
    this.cy = y + h / 2
    this.container.pivot.set(w / 2, h / 2)
    this.container.position.set(this.cx, this.cy)

    /* Lite mode kills glow halos outright (section 5). */
    if (this.tier && !r.cfg.lite) {
      const tex = r.texFor('glow', this.tier)
      if (tex) {
        const glow = new Sprite(tex)
        glow.position.set(-GLOW_PAD, -GLOW_PAD)
        glow.setSize(w + GLOW_PAD * 2, h + GLOW_PAD * 2)
        this.container.addChild(glow)
        this.glow = glow
      }
    }

    const base = new Sprite(
      this.tier ? (r.texFor('base', this.tier) ?? r.plainTex('base')) : r.plainTex('base'),
    )
    base.setSize(w, h)
    this.container.addChild(base)

    this.cover = new Sprite()
    this.cover.position.set(1, 1)
    this.cover.visible = false
    this.container.addChild(this.cover)

    /* Sheen and sparkles both live inside the card's rounded box, so they
       share one mask rather than paying for two. */
    if (this.tier && !r.cfg.lite && (this.tier.sheenSec || this.tier.sparkle)) {
      const layer = new Container()
      const mask = new Graphics().roundRect(1, 1, w - 2, h - 2, RADIUS).fill(0xffffff)
      layer.addChild(mask)
      layer.mask = mask
      if (this.tier.sheenSec) {
        const src = r.sheenFor(this.tier)
        if (src) {
          const tex = new Texture({
            source: src.source,
            frame: new Rectangle(0, 0, (w - 2) * R2, (h - 2) * R2),
          })
          const sp = new Sprite(tex)
          sp.position.set(1, 1)
          sp.setSize(w - 2, h - 2)
          sp.alpha = 0
          layer.addChild(sp)
          this.sheen = sp
        }
      }
      if (this.tier.sparkle) {
        const sp = new Sprite(r.sparkles())
        sp.anchor.set(0.5)
        sp.position.set(w / 2, h / 2)
        sp.setSize(w - 2, h - 2)
        layer.addChild(sp)
        this.sparkle = sp
      }
      this.container.addChild(layer)
    }

    /* The favourite vignette, above the cover and below the chin's plate,
       which is where refract.js's own layer sits: `z-index: 8` over the
       thumbnail, under the card's own text. */
    if (isFavouriteSubject(p) && !r.cfg.hideHearts) this.buildHearts()

    this.plate = new Sprite()
    this.plate.visible = false
    this.container.addChild(this.plate)
    /* The chin and the foot sit directly above the plate's own half AT REST,
       which is exactly where the single plate sprite used to be, so a card
       nobody is scrubbing draws the same pixels in the same order it always
       did. A scrub raises them; `placePreview` is the only thing that does. */
    this.chinPlate.visible = false
    this.container.addChild(this.chinPlate)
    this.footPlate.visible = false
    this.container.addChild(this.footPlate)

    /* The O pill, above the plate and below the studio logo, which is where
       the plate itself drew it. Its texture carries its own glow, so the
       sprite is the pill's box grown by O_PILL_PAD on every side. */
    const om = oPillMetrics(p, r.cfg, plateGeometry(w, h, r.cfg))
    if (om) {
      const sp = new Sprite(r.oPillTex(om.text, false))
      sp.position.set(om.x - O_PILL_PAD, om.y - O_PILL_PAD)
      sp.setSize(om.w + O_PILL_PAD * 2, om.h + O_PILL_PAD * 2)
      this.container.addChild(sp)
      this.oPill = sp
      this.oPillText = om.text
    }

    /* The studio logo sits above the chin scrim, as it does in the DOM. In
       text mode the studio's NAME goes in front of the title instead, which
       the plate draws, so there is no sprite at all. */
    if (!r.cfg.hideStudio && !r.cfg.studioText && p.studio) {
      const g = plateGeometry(w, h, r.cfg)
      const sp = new Sprite()
      sp.position.set(g.studioX, g.studioY)
      sp.alpha = 0.75
      sp.visible = false
      this.container.addChild(sp)
      this.studio = sp
      if (p.studio.image_path && !isDefaultImage(p.studio.image_path)) {
        r.requestImage(p.studio.image_path, 'studio', false, this)
      } else {
        /* Stash's own StudioOverlay falls back to the name when the studio
           has no picture or carries the default one. */
        const named = bakeStudioText(p.studio.name, g.studioW, g.studioH, r.cfg.studioSide)
        sp.texture = named.tex
        sp.setSize(g.studioW, g.studioH)
        sp.visible = true
        this.setStudioSpan(named.span, named.lineH)
      }
    }

    /* Performer circles, each its own sprite because each is a picture that
       arrives on its own schedule. They overlap by 9px, first one flush. */
    if (!r.cfg.hidePerformers && p.performers?.length) {
      const g = plateGeometry(w, h, r.cfg)
      const shown = p.performers.slice(0, MAX_AVATARS)
      const group = new Container()
      this.container.addChild(group)
      this.faceGroup = group
      for (let i = 0; i < shown.length; i++) {
        const sp = new Sprite()
        const x = avatarSlotX(g, i) - AVATAR_PAD
        const y = g.avatarY - AVATAR_PAD
        sp.position.set(x, y)
        sp.visible = false
        group.addChild(sp)
        this.avatars.push(sp)
        /* The resting box, kept so the hover pop is a pure function of it and
           so leaving restores the measured value rather than a recomputed one. */
        this.faceRest.push({ x, y, size: AVATAR + AVATAR_PAD * 2 })
        if (shown[i].image_path) r.requestImage(shown[i].image_path!, 'avatar', false, this)
      }
    }

    const overlay = new Sprite(
      this.tier ? (r.texFor('frame', this.tier) ?? r.plainTex('frame')) : r.plainTex('frame'),
    )
    overlay.setSize(w, h)
    this.container.addChild(overlay)
    this.overlay = overlay

    if (this.tier?.ring && !r.cfg.lite) {
      this.ringTex = r.ringFor(this.tier) ?? null
      if (this.ringTex) {
        const sp = new Sprite(this.ringTex[0])
        sp.position.set(-2.5, -2.5)
        sp.setSize(w + 5, h + 5)
        this.container.addChild(sp)
        this.ring = sp
      }
    }

    if (this.tier && !r.cfg.hideTier) {
      const tex = r.texFor('ribbon', this.tier)
      if (tex) {
        const sp = new Sprite(tex)
        sp.setSize(w, h)
        this.container.addChild(sp)
        this.ribbon = sp
      }
    }

    /* The rating banner, above the ribbon and below the checkbox, which is
       the DOM's own order (banner z-index 6, tier label 7, card-check 10).
       It is a sprite rather than part of the plate so that a hover can fade
       it: the checkbox is drawn at 15, 17.8 and the star's white body is
       drawn through the same 22px box. */
    const bannerTex = r.bannerFor(p.rating100 ?? 0, this.tier)
    if (bannerTex) {
      const g = plateGeometry(w, h, r.cfg)
      const sp = new Sprite(bannerTex)
      sp.position.set(g.bannerX - BANNER_PAD, g.bannerY - BANNER_PAD)
      sp.setSize(BANNER_SIZE + BANNER_PAD * 2, BANNER_SIZE + BANNER_PAD * 2)
      this.container.addChild(sp)
      this.banner = sp
    }

    /* 6.19's checkbox, topmost, invisible until the card is hovered or it is
       checked. Its hit target is a real button in the card's host, at these
       same coordinates.

       A RUNNING SELECTION DOES NOT REVEAL IT. This layer used to show every
       mounted card's checkbox the moment the selection was non-empty, which
       is arguably the better affordance and is not what the DOM card does:
       Stash's own control stays at `opacity: 0` unless the card is hovered or
       checked, `03_cards.css` does not change that, and 6.19's first sentence
       says the same. Two selection modes in one library, chosen by a switch,
       is the thing that could not stand; the ruling is to follow the rule and
       the DOM. */
    const check = new Sprite(selected ? r.plainTex('checkOn') : r.plainTex('checkOff'))
    check.position.set(CHECK_X - CHECK_TEX_OFFSET, CHECK_Y - CHECK_TEX_OFFSET)
    check.setSize(CHECK_SIZE + CHECK_TEX_OFFSET * 2, CHECK_SIZE + CHECK_TEX_OFFSET * 2)
    check.visible = selected
    this.container.addChild(check)
    this.check = check

    this.syncSelection()
    /* A card mounted into a running selection starts with its furniture
       already yielded, the way the DOM's `:checked` rule does. */
    this.syncFurniture()

    const cover = p.paths?.screenshot
    if (cover) r.requestImage(cover, 'cover', isPortrait(p), this)
    r.requestPlate(this)

    r.world.addChild(this.container)
    r.markDirty()
  }

  /* The favourite vignette, porting refractBuildHearts(): 28 hearts crowding
     the card's edges around a central void, bigger and brighter at the rim,
     each pulsing on its own staggered cycle. The scene's favourite state is a
     tag the Advanced Rating plugin owns and refract.js reads, and it is
     already in the `scenes` prop, so nothing is fetched.

     Sprites only, so a frame is alpha and transform writes. Lite and reduced
     motion keep the ring and stop it moving, at the peak opacity the DOM
     writes inline, which is exactly what 03_cards.css does for both. */
  private buildHearts(): void {
    const r = this.r
    const tex = r.twinkles()
    if (!tex.length) return
    const layer = new Container()
    const mask = new Graphics().roundRect(1, 1, this.w - 2, this.h - 2, RADIUS).fill(0xffffff)
    layer.addChild(mask)
    layer.mask = mask
    const COUNT = 28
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
      /* The DOM's glyph list is four filled hearts to one outline, so the
         outline variant (every odd texture) comes up one time in five. */
      const hue = (Math.random() * 3) | 0
      const outline = Math.random() < 0.2
      const sp = new Sprite(tex[hue * 2 + (outline ? 1 : 0)])
      sp.anchor.set(0.5)
      sp.position.set(x * this.w, y * this.h)
      sp.rotation = ((Math.random() * 46 - 23) * Math.PI) / 180
      const size = 9 + depth * 16
      const peak = 0.4 + depth * 0.55
      sp.setSize(size, size)
      sp.alpha = peak
      layer.addChild(sp)
      this.heartParts.push({
        sp,
        size,
        peak,
        dur: 2.4 + Math.random() * 2.8,
        delay: Math.random() * 3.5,
      })
      placed++
    }
    this.container.addChild(layer)
    this.hearts = layer
  }

  pid(): string {
    return this.p.id
  }

  /* How bright this card's cover is, 0 to 255, or -1 while no cover has
     landed. The hover preview reads it to decide whether the frame it holds
     is a picture or an empty lead-in. */
  get coverLum(): number {
    return this.coverKey ? this.r.coverLum(this.coverKey) : -1
  }
  private coverKey: string | null = null

  /* The plate is a function of the scene AND of everything that changes how
     it is drawn, so the key carries both or a settings change would serve a
     stale texture out of the cache. Everything that varies with the CONFIG
     drops the whole cache instead, on the signature. */
  /** The pictures and plate this card holds in the caches (`park`'s `keep`). */
  cacheKeys(): string[] {
    return [...this.acquired, this.plateKey()]
  }

  plateKey(): string {
    /* EVERYTHING THE PLATE DRAWS is in the key, the O count among it. With
       the count left out, a click on the O pill unmounted the card, remounted
       it with the new count, and was handed back the plate baked with the old
       one: the label said 10 and the drawn pill said 9, through a full
       virtualisation round trip. A readout that reports the wrong number is
       worse than one that is not drawn (6.5).

       The rest of the scene joined it when new data for a scene stopped
       emptying the whole cache (grid.ts, setScenes): that emptying had been
       the only thing between an edited title, or a new resume point, and the
       plate baked before it.

       The TIER is no longer in the key, because the only tier-coloured thing
       on the plate was the rating banner and the banner is its own sprite
       now. */
    if (this.plateKeyMemo === null) this.plateKeyMemo = this.p.id + '|' + plateSignature(this.p)
    return this.plateKeyMemo
  }
  private plateKeyMemo: string | null = null

  /* THE COVER AN EARLIER CARD FOR THIS SCENE SHOWED, held until this card's
     own lands. A scene whose data changed while it was on the page is
     remounted (grid.ts, refreshCard), and any edit to a scene gives its cover
     a new address (Stash puts the scene's update time on it), so the new card
     would otherwise draw no picture at all until the new one had been fetched
     and baked: the blink this is here to stop. */
  private heldCover: string | null = null
  holdCover(from: CardHandle): void {
    if (this.dead || this.coverKey || this.heldCover || !from.coverKey) return
    const tex = this.r.retainImage(from.coverKey)
    if (!tex) return
    this.heldCover = from.coverKey
    showPic(this.cover, tex, this.hovered, this.r.app.renderer)
    this.cover.setSize(this.w - 2, this.h - 2)
    this.cover.visible = true
    this.r.markDirty()
  }
  private dropHeldCover(): void {
    if (this.heldCover === null) return
    this.r.releaseImage(this.heldCover)
    this.heldCover = null
  }

  isDead(): boolean {
    return this.dead
  }

  /** Which performer circle is drawn popped, or -1. For the harness. */
  get faceHoverIndex(): number {
    return this.faceHovered
  }

  /** The drawn box of one performer circle's PICTURE, in card coordinates, so
      a run can put the canvas's pop beside the DOM's without reading pixels.
      The baked avatar carries AVATAR_PAD of ring and halo on every side, so the
      circle itself is that box inset by the pad at the drawn scale. */
  faceBox(i: number): [number, number, number, number] | null {
    const sp = this.avatars[i]
    const rest = this.faceRest[i]
    if (!sp || !rest) return null
    const scale = sp.width / rest.size
    const pad = AVATAR_PAD * scale
    return [
      +(sp.x + pad).toFixed(2),
      +(sp.y + pad).toFixed(2),
      +(sp.width - pad * 2).toFixed(2),
      +(sp.height - pad * 2).toFixed(2),
    ]
  }

  bakeOwnPlate(): Texture {
    this.plateAcquired = true
    return this.r.bakePlateFor(this.p)
  }

  /* A sprite's "size" in Pixi is a SCALE against the texture it holds, so
     sizing one that still carries Texture.EMPTY and then giving it a real
     picture multiplies the two: the avatars and the studio logo were sized
     before their textures landed and drew at nothing, or at hundreds of
     pixels. Every sprite here is sized AFTER its texture arrives. */
  receiveImage(key: string, tex: Texture, span?: StudioSpan): void {
    if (this.dead) {
      this.r.releaseImage(key)
      return
    }
    this.acquired.add(key)
    this.r.markDirty()
    if (key.startsWith('cover|')) {
      showPic(this.cover, tex, this.hovered, this.r.app.renderer)
      this.cover.setSize(this.w - 2, this.h - 2)
      this.cover.visible = true
      this.coverKey = key
      this.dropHeldCover()
      return
    }
    if (key.startsWith('studio|')) {
      if (this.studio) {
        showPic(this.studio, tex, this.hovered, this.r.app.renderer)
        this.studio.setSize(this.r.studioBoxW(), this.r.studioBoxH())
        this.studio.visible = true
        if (span) this.setStudioSpan(span, this.r.studioBoxH())
      }
      return
    }
    /* an avatar: fill the first slot still waiting for this performer's
       picture, in the order they were requested */
    const shown = (this.p.performers ?? []).slice(0, MAX_AVATARS)
    for (let i = 0; i < this.avatars.length; i++) {
      if (this.avatars[i].visible) continue
      if ('avatar|' + shown[i]?.image_path === key) {
        showPic(this.avatars[i], tex, this.hovered, this.r.app.renderer)
        /* A picture that lands while this circle is the hovered one is sized to
           its POPPED box, not its resting one: sizing to rest here would undo
           the pop under the pointer and leave the drawn circle smaller than its
           own target until the pointer moved. */
        const base = this.faceRest[i]?.size ?? AVATAR + AVATAR_PAD * 2
        const size = this.faceHovered === i ? base * AVATAR_POP : base
        this.avatars[i].setSize(size, size)
        this.avatars[i].visible = true
        return
      }
    }
  }

  receivePlate(tex: Texture): void {
    if (this.dead) {
      this.r.releasePlate(this.plateKey())
      return
    }
    this.plateAcquired = true
    this.applyPlate(tex)
    this.r.markDirty()
  }

  /* Splits the baked plate at the chin's own top edge, and again at the
     progress bar's when the scene draws one. Both cuts are sub-frames of the
     SAME source, so nothing is baked twice and nothing is uploaded twice; a
     source too small to cut keeps the single sprite the card always had.

     The bake is at R2 (2x), so a card coordinate is twice a source pixel. */
  private applyPlate(tex: Texture): void {
    /* A plate can land while a scrub is already running, because the bake queue
       is spread across frames and a pointer does not wait. The depth is
       re-stated after the split rather than assumed, or that card would scrub
       with its chin underneath the frame for the rest of the hover. */
    const raised = this.chinRaised
    this.chinRaised = false
    const src = tex.source
    const sw = src.width
    const sh = src.height
    const g = plateGeometry(this.w, this.h, this.r.cfg)
    this.dropPlateFrames()
    /* THE PIECES SIT ON THE SINGLE SPRITE'S OWN LINEAR MAP, which is the whole
       of why this is arithmetic rather than three `position.set(chinTop)`
       calls. One sprite mapped source row r to card y r * h / sh; a piece cut
       at source row `r` therefore belongs at exactly that y and must be
       exactly that tall, or it is resampled against the pixels it came from.
       Measured at 390 with the first cut placed at the geometry's own `chinTop`
       instead: the chin sub-frame was 29.5 source-derived pixels drawn into
       29.58, a 0.08px stretch, and two otherwise identical frames of the card
       at REST differed by 0.44 mean channel levels where two frames of the
       same build differ by 0.03. Nothing was visibly wrong and the claim
       "nothing at rest changed" was false. */
    const row = (y: number): number => Math.round((y * sh) / this.h)
    const yOf = (r: number): number => (r * this.h) / sh
    const cut = row(g.chinTop)
    /* The watched-progress bar is the bottom PROGRESS_H of the inner box. It
       is only cut out when the scene actually draws one: without a bar those
       rows are chin scrim like the rest of the chin and belong to the half
       that fades. */
    const footCut = hasProgressBar(this.p) ? row(this.h - CARD_BORDER - PROGRESS_H) : sh
    if (!(sw > 0 && sh > 0) || cut <= 0 || cut >= sh) {
      this.plate.texture = tex
      this.plate.position.set(0, 0)
      this.plate.setSize(this.w, this.h)
      this.plate.visible = true
      this.chinPlate.visible = false
      this.footPlate.visible = false
      return
    }
    const chinEnd = footCut > cut && footCut < sh ? footCut : sh
    this.topTex = new Texture({ source: src, frame: new Rectangle(0, 0, sw, cut) })
    this.chinTex = new Texture({ source: src, frame: new Rectangle(0, cut, sw, chinEnd - cut) })
    this.plate.texture = this.topTex
    this.plate.position.set(0, 0)
    this.plate.setSize(this.w, yOf(cut))
    this.plate.visible = true
    this.chinPlate.texture = this.chinTex
    this.chinPlate.position.set(0, yOf(cut))
    this.chinPlate.setSize(this.w, yOf(chinEnd) - yOf(cut))
    this.chinPlate.alpha = 1
    this.chinPlate.visible = true
    if (chinEnd < sh) {
      this.footTex = new Texture({
        source: src,
        frame: new Rectangle(0, chinEnd, sw, sh - chinEnd),
      })
      this.footPlate.texture = this.footTex
      this.footPlate.position.set(0, yOf(chinEnd))
      this.footPlate.setSize(this.w, this.h - yOf(chinEnd))
      this.footPlate.alpha = 1
      this.footPlate.visible = true
    } else {
      this.footPlate.visible = false
    }
    if (raised) this.setScrubDepth(true)
  }

  /* The sub-frames are ours; the SOURCE belongs to the cached plate texture
     that every card with this key shares, so it is never destroyed here. */
  private dropPlateFrames(): void {
    for (const t of [this.topTex, this.chinTex, this.footTex]) {
      if (t) t.destroy(false)
    }
    this.topTex = null
    this.chinTex = null
    this.footTex = null
  }

  /* ── what the hover preview and its scrubber need ───────────────────── */

  /* Two depths, one layer. `overPlate` false puts it where Stash's own <video>
     is, directly above the cover and under the plate, the pills, the studio
     logo and the avatars; true puts it where the scrubber's sprite frame is,
     above all of those and below the chin, the progress bar and the checkbox
     alone. The layer is re-parented rather than rebuilt, so a scrub costs no
     texture and no sprite. */
  placePreview(layer: Container, overPlate: boolean): void {
    if (this.dead) {
      layer.destroy({ children: true })
      return
    }
    /* Remove BEFORE reading an index: `addChildAt` removes the child itself and
       every index above it then shifts by one. */
    if (layer.parent === this.container) this.container.removeChild(layer)
    const at = overPlate
      ? this.container.getChildIndex(this.chinPlate)
      : this.container.getChildIndex(this.cover) + 1
    this.container.addChildAt(layer, at)
  }

  /* The marker bar goes ABOVE the chin, where `.hover-scrubber`'s z-index 7
     sits over the chin's 4 and the progress bar's 6. It is the one piece of the
     scrubber that is not in the frame texture. */
  insertScrubBar(layer: Container): void {
    if (this.dead) {
      layer.destroy({ children: true })
      return
    }
    if (layer.parent === this.container) this.container.removeChild(layer)
    const anchor = this.footPlate.visible ? this.footPlate : this.chinPlate
    this.container.addChildAt(layer, this.container.getChildIndex(anchor) + 1)
  }

  /* The chin and the progress bar are raised above the scrub frame's depth for
     the length of a scrub and put back after it, rather than living up there,
     so a card at rest draws its tier's inner bleed over the chin exactly as it
     did before this existed. Moving two sprites is two `addChildAt` calls and
     no texture work.

     This is driven by the SCRUB, not by the preview layer, because a scene
     with no preview file still has a strip: a depth change that rode on the
     frame layer's own re-parenting would leave the chin raised on exactly the
     cards whose video never starts. */
  setScrubDepth(on: boolean): void {
    if (this.dead || this.chinRaised === on || !this.chinPlate.visible) return
    this.chinRaised = on
    const c = this.container
    /* Removed BEFORE any index is read: `addChildAt` removes the child itself,
       and every index above it then shifts by one, so an index read first puts
       the sprite one place too high. */
    if (this.chinPlate.parent === c) c.removeChild(this.chinPlate)
    if (this.footPlate.parent === c) c.removeChild(this.footPlate)
    if (on) {
      /* Under the checkbox, which the DOM keeps at z-index 10 above the
         scrubber's 7. */
      c.addChildAt(this.chinPlate, c.getChildIndex(this.check))
      if (this.footPlate.visible) {
        c.addChildAt(this.footPlate, c.getChildIndex(this.check))
      }
    } else {
      c.addChildAt(this.chinPlate, c.getChildIndex(this.plate) + 1)
      if (this.footPlate.visible) {
        c.addChildAt(this.footPlate, c.getChildIndex(this.chinPlate) + 1)
      }
    }
    this.r.markDirty()
  }

  /* The chin's own opacity, which the theme fades to 0 over 0.18s while the
     strip is being scrubbed (`08_misc_mid.css`: `.scene-card:has(.hover-
     scrubber:hover) .card-section { opacity: 0 }`). The progress bar is NOT
     faded: it is a sibling of the chin, not a child of it. */
  setChinAlpha(a: number): void {
    if (this.dead || !this.chinPlate.visible) return
    this.chinPlate.alpha = a
  }

  /* The studio link's rect, from the span the logo or the name was drawn
     at: the sprite is the largest box and the span is the DOM's own box
     inside it. */
  private setStudioSpan(span: StudioSpan, h: number): void {
    if (!this.studio) return
    const rect = { x: this.studio.x + span.x, y: this.studio.y, w: span.w, h }
    this.studioRect = rect
    this.onStudioRect?.(rect)
  }

  /* THE AVATAR'S HOVER POP. `.stash-performer-link:hover` is
     `transform: scale(1.18) translateY(-2px)` with `z-index: 20`, and the
     canvas drew none of it: round-5's N4. CSS applies the functions
     right to left about the element's own centre, so the circle grows 1.18
     about its centre and that centre rises by 1.18 * 2 = 2.36px. The hit
     anchor carries the same declaration inline, so the picture and the target
     move together; `hosts.ts` neutralises the stylesheet's copy of it, which
     is why this is written rather than inherited. */
  setFaceHover(i: number, on: boolean): void {
    if (this.dead) return
    if (!on && this.faceHovered !== i) return
    this.faceHovered = on ? i : -1
    const group = this.faceGroup
    const sp = this.avatars[i]
    const rest = this.faceRest[i]
    if (!group || !sp || !rest) return
    if (on) {
      const size = rest.size * AVATAR_POP
      sp.position.set(
        rest.x - (size - rest.size) / 2,
        rest.y - (size - rest.size) / 2 - AVATAR_POP_Y * AVATAR_POP,
      )
      if (sp.visible) sp.setSize(size, size)
      /* z-index 20 over the circles it overlaps. */
      group.setChildIndex(sp, group.children.length - 1)
    } else {
      sp.position.set(rest.x, rest.y)
      if (sp.visible) sp.setSize(rest.size, rest.size)
      /* Back to the order the row paints in: a later circle over the one it
         overlaps, which is the order they were added in. */
      const slot = this.avatars.indexOf(sp)
      if (slot >= 0 && slot < group.children.length) group.setChildIndex(sp, slot)
    }
    this.r.markDirty()
  }

  setSelected(on: boolean): void {
    if (this.dead || this.selected === on) return
    this.selected = on
    this.syncSelection()
    this.syncFurniture()
    this.refreshCheck()
    this.r.markDirty()
  }

  /* The rating banner and the tier ribbon yield to the checkbox, as they do
     on the DOM card: Stash's own `.grid-card:hover .rating-banner` and the
     theme's `.scene-card:has(.card-check:checked) > .rating-banner` and
     `.scene-card:hover .refract-pc-tier-label` all take them to opacity 0.
     Without this the checkbox the grid draws at 15, 17.8 lands on the star's
     white body and cannot be read on any rated card, which is the whole of
     6.19 undone on exactly the pages where a user selects in bulk.

     The canvas SNAPS where the DOM transitions. Every other thing this card
     does on hover already snaps here - the two-pixel lift, the warmed rim,
     the checkbox appearing - so an eased fade would be the odd one out, and
     an alpha eased per frame is one more thing for lite mode to have to
     stop. */
  /* PICKING MODE TAKES THE TOP-RIGHT CORNER. multiView appends its add
     button to every `.scene-card` host at `top: 6px; right: 6px`, 28px
     square, and while picking is on it is the control a user came for: on a
     touch screen it is shown on every card at rest, and on desktop a queued
     card keeps it at rest. Measured before this, on a rated card at 390 with
     touch, the button sat on the diagonal ribbon's label. So the corner's
     furniture yields to it for as long as picking lasts, by the same rule it
     yields to the checkbox: the ribbon when it is on the right (the default),
     the banner only when the customiser moved it right. The DOM card does
     the same in `13_plugins.css`. */
  syncFurniture(): void {
    const yield_ = this.hovered || this.selected
    const corner = this.r.picking
    const cfg = this.r.cfg
    if (this.banner) this.banner.alpha = yield_ || (corner && cfg.ratingSide === 'right') ? 0 : 1
    if (this.ribbon) this.ribbon.alpha = yield_ || (corner && cfg.tierSide !== 'left') ? 0 : 1
  }

  /* 6.19: the checkbox is invisible until the card is hovered or checked, and
     checked fills accent. On the canvas that is a rim plus a mark, because
     the control itself is the DOM hit rect. */
  /* Re-read the checkbox's two questions: is this card checked, and is the
     pointer on it. Called on both. */
  refreshCheck(): void {
    if (this.dead) return
    this.check.texture = this.selected
      ? this.r.plainTex('checkOn')
      : this.r.plainTex('checkOff')
    this.check.setSize(CHECK_SIZE + CHECK_TEX_OFFSET * 2, CHECK_SIZE + CHECK_TEX_OFFSET * 2)
    this.check.visible = this.selected || this.hovered
    this.r.markDirty()
  }

  private syncSelection(): void {
    if (this.selected && !this.selection) {
      const sp = new Sprite(this.r.plainTex('select'))
      sp.setSize(this.w, this.h)
      this.container.addChild(sp)
      this.selection = sp
    } else if (!this.selected && this.selection) {
      this.selection.destroy()
      this.selection = null
    }
  }

  /* 6.1: hover does three things and only three, and all three are here now:
     the card lifts, its rim warms, and it tilts under the pointer with a
     glare sweeping across it. */
  /* The card's pictures, shown again the way the page allows (pics.ts):
     for the hover, which unblurs them under SFW Switch, and when SFW or
     Image Blackout is turned on or off. A studio named in text is not a
     picture and is left alone. */
  syncPics(): void {
    if (this.dead) return
    const rr = this.r.app.renderer
    if (this.coverKey || this.heldCover) syncPic(this.cover, this.hovered, rr)
    if (this.studio && this.acquiredStudio()) syncPic(this.studio, this.hovered, rr)
    for (const a of this.avatars) if (a.visible) syncPic(a, this.hovered, rr)
    this.r.markDirty()
  }
  private acquiredStudio(): boolean {
    for (const k of this.acquired) if (k.startsWith('studio|')) return true
    return false
  }

  setHover(on: boolean): void {
    if (this.dead || this.hovered === on) return
    this.hovered = on
    if (!picsPlain()) this.syncPics()
    if (on && !this.hoverRim) {
      const sp = new Sprite(this.r.plainTex('hover'))
      sp.setSize(this.w, this.h)
      this.container.addChildAt(sp, this.container.getChildIndex(this.overlay))
      this.hoverRim = sp
    } else if (!on && this.hoverRim) {
      this.hoverRim.destroy()
      this.hoverRim = null
    }
    /* The DOM card SCALES on hover and does not move: see HOVER_SCALE in
       plate.ts for the rule and the measurement. This used to be a two-pixel
       lift, which no rule in the theme asks for. A floating tier keeps its
       float, the way a running keyframe animation keeps its transform against
       a plain `:hover` declaration.

       The hovered card is also brought to the front of the world, because a
       card scaled 1.04 overlaps its neighbours and the DOM raises the hovered
       card to `z-index: 100` over them. */
    /* To the front BEFORE the claim, so the index the tilt saves and restores
       is the one this card is meant to keep. */
    /* NOT WHILE THE TILT STILL HOLDS IT. A card whose hover ended less than
       the tilt's 400ms reset ago is still parented to the tilt's own stage,
       with its pivot moved to (-GLOW_PAD, -GLOW_PAD) and its position zeroed,
       because the mesh is what draws it until the reset settles. Taking it
       back into the world here kept that pivot and position, so the card was
       drawn 150px right of and below its world origin for good, and the
       tilt's later `detach` restored nothing because `claim` had just
       cancelled the leave. A mouse does that only by leaving the card and
       coming back inside 400ms (not measured); a tap does it every time,
       because a tap ends one hover and starts the next: measured at 390 with
       touch, one tap on a card's checkbox or on multiView's add button left
       card 0 drawn at +143, +149 from its slot (GLOW_PAD 150), hovered, for
       as long as the page stayed. The tilt's own re-entry path in `claim`
       already brings the card back to the front of what it draws. */
    if (on && !this.r.tilt?.holds(this.container)) this.r.world.addChild(this.container)
    /* THE TILT. `initCardTilts` binds `cardTiltBind` to `.scene-card`, which
       is what Stash puts on this card, so the theme's own card leans into the
       pointer and sweeps a glare across itself and the drawn one did neither.
       The module owns this card's scale while it holds it, which is why the
       transform goes through one function that asks. It refuses the claim in
       lite mode and under reduced motion, exactly where the theme binds no
       tilt at all. */
    if (on) this.r.tilt?.claim(this.container)
    else this.r.tilt?.release(this.container)
    this.applyTransform()
    this.syncFurniture()
    this.refreshCheck()
    this.r.markDirty()
  }

  /* THE LIFT, and the float, and the tilt, through one place.

     Two things write this container's transform: the hover scale, which is a
     state change, and a floating tier's bob, which `tick` writes every frame.
     A scale set in `setHover` alone would be overwritten by the next frame of
     a float, which is why the two go through one function.

     WHILE THE TILT HOLDS THIS CARD IT OWNS THE SCALE. Its projection is the
     whole CSS transform, `scale3d(1.04)` included, and the perspective divide
     happens after that scale rather than before, so applying 1.04 here as
     well would be neither doubled nor right. The resting centre and the bob
     go through `setBase` instead, and nothing else. */
  private applyTransform(dy = 0, floatScale = 1): void {
    const tilt = this.r.tilt
    if (tilt && tilt.holds(this.container)) {
      tilt.setBase(this.container, this.cx, this.cy + dy, floatScale)
      return
    }
    /* A floating tier does not take the hover scale, in the picture or on the
       targets, exactly as in CSS: a running keyframe animation's transform
       beats a plain `:hover` declaration.

       AND NEITHER DOES LITE. `15_lite.css` gives `.scene-card:hover` a
       `transform: none !important` that outranks this host's own hover class,
       so in lite the TARGETS already do not scale and only the picture did:
       measured on the build before this line, the hovered host's box was the
       resting 17, 147.11, 273.19 by 159.55 while the drawn card was 1.04
       larger, which is the drawn card overhanging its own click area. The
       tilt refuses lite for the same reason; this is the rest of that rule. */
    const lift = this.hovered && !this.tier?.float && !this.r.cfg.lite
    const s = floatScale * (lift ? HOVER_SCALE : 1)
    this.container.position.set(this.cx, this.cy + dy)
    this.container.scale.set(s)
  }

  /* What this card is actually drawing, for the harness. A canvas has
     nothing to inspect, so "is the checkbox drawn" was a pixel question over
     a cover that a running preview keeps changing; these answer it directly.
     10.1: an unmeasurable claim is an unproven one. */
  get isHovered(): boolean {
    return this.hovered
  }
  /** Not hovered and no longer held by the tilt's reset: remounting it now
      changes nothing the eye is following. */
  get settled(): boolean {
    return !this.hovered && !this.r.tilt?.holds(this.container)
  }
  /** Whether a picture is on the cover, its own or one held for it. */
  get coverShown(): boolean {
    return this.cover.visible
  }
  /** Whether this card's tier animates a float, which overrides the hover
      scale in the picture and so must override it on the targets too. */
  get floats(): boolean {
    return !!this.tier?.float
  }
  get isCheckDrawn(): boolean {
    return this.check.visible
  }
  get isOPillHovered(): boolean {
    return this.oHovered
  }

  /* The O pill's own hover, which the DOM gives it in 08_misc_mid.css: the
     fill goes 0.12 to 0.22 and the glow 8px/0.2 to 14px/0.38. 6.5 asks an
     interactive control to say it is one, and the canvas pill said nothing at
     all: measured over the pill, the DOM's accent rose 7.0 units on hover and
     the canvas's rose 0.0. It is a texture swap, not a rebake, because the
     two faces are cached per count. */
  setOHover(on: boolean): void {
    if (this.dead || !this.oPill || this.oHovered === on) return
    this.oHovered = on
    this.oPill.texture = this.r.oPillTex(this.oPillText, on)
    this.r.markDirty()
  }

  /** Per-frame: breathing, sheen, sparkles, ring rotation, float. */
  tick(tSec: number): void {
    const reduced = this.r.cfg.reducedMotion || this.r.cfg.lite
    if (this.hearts && !reduced) {
      /* refractHeartTwinkle: opacity 0.45*peak to peak, scale 0.82 to 1.12,
         ease-in-out, per-heart duration and stagger. */
      for (const pt of this.heartParts) {
        const ph = ((tSec + pt.delay) % pt.dur) / pt.dur
        const wave = 0.5 - 0.5 * Math.cos(TAU * ph)
        pt.sp.alpha = pt.peak * (0.45 + 0.55 * wave)
        const s = pt.size * (0.82 + 0.3 * wave)
        pt.sp.setSize(s, s)
      }
    }
    const tier = this.tier
    if (!tier) return
    if (this.glow) {
      /* refractCardBreathe runs its alphas from 0.7 to 1.0 and back. The
         texture is baked at the 50% peak, so the pulse is one alpha write.

         There is no still branch here any more: the halo is not baked at all
         under reduced motion or in lite, so a sprite existing means the
         animation is allowed. Freezing it at 0.85 instead is what the canvas
         used to do, and it was matching the theme's own reduced-motion block
         from before polish-3 fixed it. */
      const breathe = 0.85 + 0.15 * Math.sin((TAU * tSec) / tier.breatheSec + this.phase)
      this.glow.alpha = this.hovered ? Math.max(breathe, 0.98) : breathe
    }
    if (this.sheen && tier.sheenSec && !reduced) {
      /* refractCardSheen: position -150% -> -30% (35%) -> 130% (65%) -> 150%,
         opacity 0 -> 0.9 -> 0.9 -> 0. The band texture is three cards wide, so
         a position of -150% is frame.x = 0 and 150% is frame.x = 2 cards. */
      const ph = ((tSec / tier.sheenSec) + this.phase / TAU) % 1
      let pos: number
      let a: number
      if (ph < 0.35) {
        const k = ease(ph / 0.35)
        pos = -1.5 + k * 1.2
        a = k * 0.9
      } else if (ph < 0.65) {
        const k = ease((ph - 0.35) / 0.3)
        pos = -0.3 + k * 1.6
        a = 0.9
      } else {
        const k = ease((ph - 0.65) / 0.35)
        pos = 1.3 + k * 0.2
        a = 0.9 * (1 - k)
      }
      const span = (this.w - 2) * R2
      const fx = Math.max(0, Math.min(span * 2, (pos + 1.5) * (span * 2) / 3))
      const t = this.sheen.texture
      if (t.frame.x !== fx) {
        t.frame.x = fx
        t.updateUvs()
      }
      this.sheen.alpha = a
    }
    if (this.sparkle) {
      /* refractCardSparkle: opacity 0.6 to 1, scale 0.95 to 1.07. */
      const k = reduced ? 0.5 : 0.5 - 0.5 * Math.cos((TAU * tSec) / 6 + this.phase)
      this.sparkle.alpha = 0.6 + 0.4 * k
      const s = 0.95 + 0.12 * k
      this.sparkle.setSize((this.w - 2) * s, (this.h - 2) * s)
    }
    if (this.ring && this.ringTex && !reduced) {
      const i = Math.floor(((tSec / 6) % 1) * RING_PHASES) % RING_PHASES
      const t = this.ringTex[i]
      if (this.ring.texture !== t) this.ring.texture = t
    }
    if (!tier.float || reduced) return
    /* refractCardFloatLegendary: -4 to -8px, scale 1.025 to 1.04.
       refractCardFloatPerfect:   -6 to -12px, scale 1.04 to 1.06. */
    const k = 0.5 + 0.5 * Math.sin((TAU * tSec) / (tier.float === 'perfect' ? 9 : 7) + this.phase)
    const dy = tier.float === 'perfect' ? -6 - 6 * k : -4 - 4 * k
    const s = tier.float === 'perfect' ? 1.04 + 0.02 * k : 1.025 + 0.015 * k
    this.applyTransform(dy, s)
  }

  destroy(): void {
    this.dead = true
    this.onStudioRect = null
    /* A card can scroll out of the grid while the pointer is still on it, or
       while its reset is still running. The tilt holds the container, so it
       has to let go before the container is destroyed under it. */
    this.r.tilt?.forget(this.container)
    this.r.markDirty()
    for (const key of this.acquired) this.r.releaseImage(key)
    this.dropHeldCover()
    /* anything still queued no longer has a taker */
    for (const key of pendingKeys(this.p)) {
      if (!this.acquired.has(key)) this.r.cancelImage(key, this)
    }
    if (this.plateAcquired) this.r.releasePlate(this.plateKey())
    /* The sub-frames are ours and have to go; the source belongs to the cached
       plate texture released above. */
    this.dropPlateFrames()
    this.container.destroy({ children: true })
  }
}

function ease(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, t)))
}

function isPortrait(p: CardSubject): boolean {
  const f = p.files && p.files.length ? p.files[0] : null
  const w = f?.width ?? 0
  const h = f?.height ?? 0
  return h > w
}

/* Stash serves a flat placeholder for an entity with no picture, marked in
   the URL. Drawing it would put a white silhouette where a logo goes. */
function isDefaultImage(url: string): boolean {
  return url.indexOf('default=true') >= 0
}

function pendingKeys(p: CardSubject): string[] {
  const out: string[] = []
  if (p.paths?.screenshot) out.push('cover|' + p.paths.screenshot + (isPortrait(p) ? '|p' : ''))
  if (p.studio?.image_path) out.push('studio|' + p.studio.image_path)
  for (const q of (p.performers ?? []).slice(0, MAX_AVATARS)) {
    if (q.image_path) out.push('avatar|' + q.image_path)
  }
  return out
}

/* ── 2D-canvas bakes ──────────────────────────────────────────────────
   `shadowBlur` reproduces the theme's box-shadow halos far better than
   concentric strokes do. Everything here runs once per card size. */

function makeCanvas(w: number, h: number, scale = R2): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * scale))
  c.height = Math.max(1, Math.round(h * scale))
  const ctx = c.getContext('2d')!
  ctx.scale(scale, scale)
  return [c, ctx]
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/* refractCardBreathe at its 50% keyframe, straight out of 03_cards.css:
     0 0 0 1px    rgba(255,255,255,1)
     0 0 0 2.5px  rgba(bright,1)
     0 0 12px     rgba(bright,1)
     0 0 26px     rgba(color,.9)
     0 0 60px     rgba(color,.55)
     0 0 130px    rgba(color,.32)
   Legendary swaps to its own keyframe (dual colour, 16/40/90px) and Perfect
   to a white core under a rainbow atmosphere (14/36/80/180px). */
function bakeGlow(tier: Tier, w: number, h: number): Texture {
  const P = GLOW_PAD
  const [cv, ctx] = makeCanvas(w + P * 2, h + P * 2, GLOW_R2)

  /* ONE box-shadow layer: the border box grown by `spread`, blurred by
     `blur`, in `color` at `alpha`.

     CSS casts the shadow of the whole card SILHOUETTE and clips it to
     outside the border box. The first cut of this bake stroked a 3px ring
     instead, and a thin ring casts a far weaker shadow than a filled shape
     does: measured against the DOM on a page of Perfect cards, the canvas
     halo was 1.57x dimmer at 32px out rising to 2.22x at 11px, with a chroma
     of 2.9 against the DOM's 9.3. Filling the shape and punching the card
     out afterwards is what CSS actually paints.

     The layers are painted OUTERMOST FIRST and composited normally, which is
     also what CSS does: a box-shadow list is painted back to front, each
     layer over the one behind it. Adding them with `lighter` over-counts
     wherever two layers overlap, and overlapping is the whole shape of a
     halo. */
  const layer = (color: string, blur: number, spread: number, alpha: number): void => {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.shadowColor = color
    ctx.shadowBlur = blur
    ctx.fillStyle = color
    rr(ctx, P - spread, P - spread, w + spread * 2, h + spread * 2, RADIUS + spread)
    ctx.fill()
    ctx.restore()
  }

  if (tier.rainbow) {
    /* refractCardBreathePerfect at 50%. */
    layer(rgba(tier.rainbow[2], 1), 180, 0, 0.5)
    layer(rgba(tier.rainbow[1], 1), 80, 0, 0.68)
    layer(rgba(tier.rainbow[0], 1), 36, 0, 1)
    layer('rgba(255,255,255,1)', 14, 0, 1)
    layer(rgba(tier.bright, 1), 0, 2.5, 1)
    layer('rgba(255,255,255,1)', 0, 1, 1)
  } else if (tier.color2 && tier.color3) {
    /* refractCardBreatheLegendary at 50%. */
    layer(rgba(tier.color3, 1), 180, 0, 0.35)
    layer(rgba(tier.color3, 1), 90, 0, 0.6)
    layer(rgba(tier.color2, 1), 40, 0, 0.85)
    layer(rgba(tier.color, 1), 16, 0, 1)
    layer(rgba(tier.color, 1), 0, 2.5, 1)
    layer('rgba(255,255,255,1)', 0, 1, 1)
  } else {
    /* refractCardBreathe at 50%. */
    layer(rgba(tier.color, 1), 130, 0, 0.32)
    layer(rgba(tier.color, 1), 60, 0, 0.55)
    layer(rgba(tier.color, 1), 26, 0, 0.9)
    layer(rgba(tier.bright, 1), 12, 0, 1)
    layer(rgba(tier.bright, 1), 0, 2.5, 1)
    layer('rgba(255,255,255,1)', 0, 1, 1)
  }

  /* An outer box-shadow is never painted under the border box. */
  ctx.globalCompositeOperation = 'destination-out'
  rr(ctx, P, P, w, h, RADIUS)
  ctx.fillStyle = '#000'
  ctx.fill()
  return Texture.from(cv)
}

/* Measured: a tiered card's own background is rgba(20,22,28,.92) under a
   vertical tier tint at .12 / .05 / .12. It shows while the cover loads and
   wherever the picture does not reach. */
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

/* REDUCED TRANSPARENCY IS A DEFINED CONDITION HERE NOW (P5). 01_tokens.css
   answers `prefers-reduced-transparency: reduce` by swapping `--glass-bg` from
   `rgba(255,255,255,0.06)` to `rgba(28,28,30,0.95)` and dropping
   `backdrop-filter` from `.card`, which a scene card is. The canvas has no
   backdrop to filter, so only the first half has anything to draw, and this is
   it: the plate stops being a 6 per cent white wash over the page ground and
   becomes a near-opaque plate, which is what the DOM card becomes. The same
   line, for the same reason, is in `grid/src/renderer.ts`. */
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

/* The `inset 0 0 18px 2px rgba(bright, .55)` half of refractCardBreathe: a
   lit-from-within bleed, not a rim. A spread inset is a stroke of twice the
   spread carrying the blur, drawn inside a clip so only the interior half
   survives. */
function bakeTierFrame(tier: Tier, w: number, h: number, still = false): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  ctx.save()
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.clip()
  /* UNDER REDUCED MOTION A TIER CARD IS AN UNRATED CARD'S EDGE.

     The inner bleed and the white keyline below both live inside the breathe
     keyframes, so `animation: none` takes both away, and `03_cards.css` then
     hands the card back the rim every other card has: `--glass-border`,
     rgba(255,255,255,0.12). The sash stays: a `.rating-banner`
     is not an animation and the theme's block only takes its animation away. */
  if (still) {
    rr(ctx, 0.5, 0.5, w - 1, h - 1, RADIUS)
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.restore()
    return Texture.from(cv)
  }
  ctx.strokeStyle = rgba(tier.bright, 0.45)
  ctx.lineWidth = 4
  ctx.shadowColor = rgba(tier.bright, 0.45)
  ctx.shadowBlur = 18
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.stroke()
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.strokeStyle = rgba(tier.bright, 0.5)
  ctx.lineWidth = 2
  rr(ctx, 1, 1, w - 2, h - 2, RADIUS)
  ctx.stroke()
  ctx.restore()
  return Texture.from(cv)
}

/* 6.19 selection state: the accent rim around the whole card. The CHECKBOX
   itself is a separate sprite (`bakeCheckbox`) drawn where the DOM's control
   sits, so it can be shown on hover in the unchecked state as the DOM's is,
   and so a real button can sit over it. */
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

/* 6.1's hover: warm the rim. Two pixels of lift are a transform, not a
   texture, and the third thing hover does (tilt) is not drawn. */
function bakeHoverFrame(w: number, h: number, bright: RGB): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  ctx.save()
  ctx.strokeStyle = rgba(bright, 0.55)
  ctx.lineWidth = 1.5
  ctx.shadowColor = rgba(bright, 0.45)
  ctx.shadowBlur = 12
  rr(ctx, 0.75, 0.75, w - 1.5, h - 1.5, RADIUS)
  ctx.stroke()
  ctx.restore()
  return Texture.from(cv)
}

/* The sheen band, three cards wide, so one moving texture frame reproduces
   `background-size: 300% 100%` with a sliding `background-position` and no
   per-frame drawing at all. */
function bakeSheen(tier: Tier, w: number, h: number): Texture {
  const W = w * 3
  const [cv, ctx] = makeCanvas(W, h)
  /* 110deg in CSS is measured from the Y axis clockwise, so over a band this
     wide the run is essentially horizontal with a slight lean; reproduce the
     lean by offsetting the gradient's end point by the card's height. */
  const g = ctx.createLinearGradient(0, h, W, 0)
  g.addColorStop(0.35, 'rgba(0,0,0,0)')
  g.addColorStop(0.5, rgba(tier.bright, 0.28))
  g.addColorStop(0.65, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, h)
  return Texture.from(cv)
}

/* refractCardSparkle's five dots, at the percentages 03_cards.css names. They
   are white in every tier, so this is one texture per card size. */
function bakeSparkles(w: number, h: number): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  const dots: [number, number, number, number][] = [
    [0.15, 0.12, 2, 0.95],
    [0.85, 0.2, 1.5, 0.9],
    [0.78, 0.75, 1.5, 0.85],
    [0.2, 0.88, 2, 0.95],
    [0.5, 0.5, 1, 0.8],
  ]
  for (const [fx, fy, r, a] of dots) {
    const x = fx * w
    const y = fy * h
    /* `radial-gradient(circle Npx at X Y, rgba(255,255,255,a), transparent
       60%)`: the ending shape's radius is N, and the colour is gone at 0.6 of
       it. Sizing the gradient at N/0.6 instead drew a dot twice the width,
       which showed up as a stray highlight beside the duration pill. */
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(255,255,255,' + a + ')')
    g.addColorStop(0.6, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
  }
  return Texture.from(cv)
}

/* The diagonal tier ribbon. Measured geometry from 16_playing_card.css and
   confirmed on the live scene card: a 154px bar (11rem) with 0.3rem padding
   at `top: 1.4rem; right: -3rem`, rotated 45 degrees about its own centre and
   clipped by the card's rounded rect into a cut-corner sash. The label is
   painted on ::after with a gradient text clip, so the whole thing bakes into
   one texture per tier. */
function bakeRibbon(tier: Tier, w: number, h: number, cfg: CardConfig): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  rr(ctx, 1, 1, w - 2, h - 2, RADIUS)
  ctx.clip()

  const REM = 14
  const barW = 11 * REM
  const labelSize = 0.72 * REM
  const barH = 0.3 * REM * 2 + labelSize + 2
  const left = cfg.tierSide === 'left'
  const centreX = left ? 1 - 3 * REM + barW / 2 : w - 1 + 3 * REM - barW / 2
  const cy = 1 + 1.4 * REM + barH / 2
  ctx.save()
  ctx.translate(centreX, cy)
  ctx.rotate((left ? -1 : 1) * (Math.PI / 4))

  /* The tier's whole palette, from the painter the performer grid and the
     home rows share: this bake once drew every sash in its first colour
     alone, so Perfect came out white here and a rainbow everywhere else. */
  paintSashBody(ctx, tier, barW, barH)

  ctx.font = '900 ' + labelSize + 'px "Albert Sans", system-ui, sans-serif'
  try {
    ctx.letterSpacing = labelSize * 0.18 + 'px'
  } catch {
    /* cosmetic */
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  /* A scene card's Perfect letters are the shared bright-white face: the
     CSS's rainbow letters belong to the performer card alone. */
  const tg = sashLabelFill(ctx, tier, barW, barH, false)
  ctx.shadowColor = 'rgba(0,0,0,0.95)'
  ctx.shadowBlur = 2
  ctx.shadowOffsetY = 1
  ctx.fillStyle = tg
  ctx.fillText(tier.label, 0, 0.5)
  ctx.restore()

  return Texture.from(cv)
}

/* Legendary and Perfect carry a rotating conic border on ::after: `inset:
   -2.5px` with a 2.5px padding, so a ring of that thickness around the card.
   One texture per rotation phase, because rotating the sprite would rotate
   the RING and the CSS rotates only the gradient inside it. */
function bakeRing(tier: Tier, w: number, h: number, rotation: number): Texture {
  const W = w + 5
  const H = h + 5
  const [cv, ctx] = makeCanvas(W, H, 1)
  const stops = tier.rainbow
    ? [tier.rainbow[0], tier.rainbow[1], tier.rainbow[2]]
    : [tier.color, tier.color2 ?? tier.color, tier.color3 ?? tier.color2 ?? tier.color]
  const cx = W / 2
  const cy = H / 2
  const R = Math.max(W, H)
  /* A conic gradient, drawn as wedges, because `createConicGradient` is not
     available in every engine this may run in. Six sweeps of the three-colour
     sequence, matching the CSS's repeated stop list. */
  const SEG = 72
  for (let i = 0; i < SEG; i++) {
    const a0 = rotation + (i / SEG) * TAU
    const a1 = rotation + ((i + 1.02) / SEG) * TAU
    const t = ((i / SEG) * 6) % 3
    const c0 = stops[Math.floor(t) % 3]
    const c1 = stops[(Math.floor(t) + 1) % 3]
    const k = t - Math.floor(t)
    const c: RGB = [
      Math.round(c0[0] + (c1[0] - c0[0]) * k),
      Math.round(c0[1] + (c1[1] - c0[1]) * k),
      Math.round(c0[2] + (c1[2] - c0[2]) * k),
    ]
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, R, a0, a1)
    ctx.closePath()
    ctx.fillStyle = rgba(c, 0.95)
    ctx.fill()
  }
  /* punch the middle out so only the 2.5px band survives */
  ctx.globalCompositeOperation = 'destination-out'
  rr(ctx, 2.5, 2.5, W - 5, H - 5, RADIUS)
  ctx.fillStyle = '#000'
  ctx.fill()
  ctx.globalCompositeOperation = 'destination-in'
  rr(ctx, 0, 0, W, H, RADIUS + 2.5)
  ctx.fillStyle = '#000'
  ctx.fill()
  return Texture.from(cv)
}
