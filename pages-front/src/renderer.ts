import { Application, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js'
import {
  bakeHeart,
  bakePlate,
  bakeTwinkleHearts,
  heartBox,
  readRem as readPlateRem,
  rem as plateRem,
  HEART_RIGHT,
  HEART_SIZE,
  HEART_TOP,
  type PlateHit,
} from '../../grid/src/plate'
import { sizedPicture } from '../../grid/src/svgSize'
import { OnDemand } from '../../grid/src/onDemand'
import { ALL_TIERS, readAccent, readAccentBright, tierOf, type RGB, type Tier } from '../../grid/src/tiers'
import {
  AVATAR_RING_PAD,
  bakeAvatar,
  bakeAvatarRing,
  bakeBase,
  bakeHoverFrame,
  bakeLogo,
  bakePlainFrame,
  bakeSelectFrame,
  bakeShadow,
  bakeTierFrame,
  bakeTierOverlay,
  RADIUS,
  SHADOW_PAD,
} from './frame'
import { meanLuminance, chinTopFor, type PreviewCard } from './preview'
import { canvasSafe, cropSource, frontPicture, pictureSig, type CardPicture } from '../../grid/src/cardPictures'
import {
  avatarRects,
  bakeScenePlate,
  PLATE_SCALE,
  readRem as readSceneRem,
  rem as sceneRem,
  studioRect,
} from './scene-plate'
import {
  bakeBack,
  bakeFlipTab,
  fetchBack,
  libraryHasCategories,
  loadCategoryOrder,
  backSignature,
  readBackConfig,
  TAB_BOX_H,
  TAB_BOX_W,
  TAB_W,
  type BackConfig,
  type BackData,
  type BackHit,
} from '../../grid/src/back'
import { configSignature, type FrontConfig, type RowKind } from './settings'
import type { PerformerSubject, SceneSubject } from './subject'
import { BakeBudget } from '../../grid/src/budget'
import { afterSettle, CanvasRelease, liteRowCacheMax, pictureRes } from '../../grid/src/liteMemory'
import { picsPlain, showPic, syncPic } from '../../grid/src/pics'
import { holdContext, putAside, releaseContext, stashStoreMade, takeBack, type Held } from '../../grid/src/webgl'

/* One WebGL canvas per carousel row.

   ONE CANVAS PER ROW, NOT ONE PER PAGE, and the reason is the theme's own
   CSS. `08_misc_mid.css` puts `content-visibility: auto` on every
   `.recommendation-row`, so an offscreen row collapses to its
   `contain-intrinsic-size` and re-expands as it scrolls in: every row below
   it MOVES, repeatedly, during a scroll. A page-level canvas would have to
   re-read each row's offset to keep its cards on their rows, which is a
   forced layout per frame, which is the exact cost this rebuild exists to
   remove. The grid's build log records the same hazard from the other side
   (a DOM page that grew 5,000px mid-pass because lazy images had no
   intrinsic size).

   A canvas that lives INSIDE its row is carried by that row, whatever the
   row does. Nothing is read per frame, page scroll costs us nothing at all,
   and a row that is skipped by content-visibility is not painted by the
   browser either. The price is one WebGL context per drawn row, which is why
   `MAX_CONTEXTS` exists.

   Everything static is baked once with the 2D canvas, whose `shadowBlur`
   reproduces the theme's box-shadow halos far better than concentric strokes
   do, then reused as batched sprites. Per-frame work is alpha and two floats
   per animated card: zero filters, zero DOM writes. */

/* Chrome will drop the oldest context past roughly sixteen live ones, and a
   dropped context is a blank row with no error. Rows past this cap render
   Stash's own carousel, which is the floor behaviour anyway. */
export const MAX_CONTEXTS = 8

/* `.studio-overlay { opacity: 0.75 }` is Stash's own, and the logo's hover
   state is that going to full. */
const STUDIO_ALPHA = 0.75

/* The least a frame bakes; it carries on while it has time
   (grid/src/budget.ts). */
const FETCH_MAX = 8
const BAKES_PER_FRAME = 3
const TAU = Math.PI * 2

/* ── THE FLIP ─────────────────────────────────────────────────────────────
   COPIED FROM `grid/src/renderer.ts`, WHICH DOES NOT EXPORT THE EASINGS, and
   the copy is said out loud rather than hidden: `FLIP_PHASE` and `FLIP_TAIL`
   are exported there, `bezier`, `EASE_IN` and `EASE_OUT` are not, and that
   file is another lane's. Importing from it would pull the whole
   `GridRenderer` and its Pixi application into this bundle for four
   constants. The honest home for all four is `grid/src/back.ts`, which both
   callers already import; that is one line of `export` in a file this lane
   may not edit, and it is in the build log for the overseer.

   `refractDoPerformerFlip` turns the whole card to its edge, swaps faces at
   the invisible midpoint, then finishes the same turn from the mirror edge,
   so both faces come to rest at `rotateY(0)` and neither is ever mirrored.
   Pixi has no 3D rotation and does not need one: the whole visible effect of
   `rotateY(t)` under a perspective is that the card foreshortens
   horizontally by cos(t), which is `scale.x`.

   THE DURATIONS ARE THE THEME'S TWO setTimeouts, not its transitions: the
   swap happens at 235ms and the card is released at 485ms. */
const FLIP_PHASE = 0.235
const FLIP_TAIL = 0.25
/* CSS `ease-in` and `ease-out`, solved rather than approximated. y1 = 0 and
   y2 = 1 in both curves, which reduces the y polynomial to the plain cubic
   and leaves only x to invert. */
function bezier(x1: number, x2: number): (t: number) => number {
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
/* `--dur-move`, the tab's own slide. */
const TAB_SLIDE = 0.18

/* THE PERFORMER THUMBNAIL CARRIES NO BOTTOM WASH. It baked a 130px gradient
   to rgba(7,9,14,0.72) under the stat strip; the DOM performer card has
   nothing of the kind, and measured card-relative against it the two
   pictures were identical to y=340 and then diverged by up to 97 luminance
   points. The same scrim is gone from the shared grid's `bakeThumb` for the
   same reason. Scene cards never had one: their chin carries its own
   gradient, which the DOM chin has too. */

let liveContexts = 0
export function contextsAvailable(): boolean {
  return liveContexts < MAX_CONTEXTS
}

/* The two faces the cards are drawn in. Both are already loaded by the theme,
   so this resolves immediately in the normal case; the timeout is for the
   case where the theme is not installed at all. */
let facesLoaded: Promise<void> | null = null
function loadFaces(): Promise<void> {
  if (facesLoaded) return facesLoaded
  facesLoaded = (async () => {
    try {
      if (!document.fonts) return
      await Promise.race([
        Promise.all([
          document.fonts.load('400 20px "Concert One"'),
          document.fonts.load('900 14px "Albert Sans"'),
          document.fonts.load('700 13px "Albert Sans"'),
          document.fonts.load('600 10px "Albert Sans"'),
        ]),
        new Promise((r) => setTimeout(r, 1500)),
      ])
    } catch {
      /* a missing face is a fallback face, not a failure */
    }
  })()
  return facesLoaded
}

interface Entry {
  tex: Texture
  refs: number
  /* The mean luminance of the baked picture, 0 to 255, or -1 for the kinds
     that are not judged. The hover preview reads the COVER's, to tell a lit
     frame from the black lead-in a Stash preview opens on; it rides on the
     cache entry so it costs one 144-pixel read per cover and nothing per
     frame. */
  lum: number
}

type ImgSink = (img: HTMLImageElement | null) => void

/* ROWS KEPT BETWEEN VISITS. Leaving the home page used to destroy every
   row's renderer, eight WebGL contexts with their pictures, and coming back
   built them all again; the teardown alone cost the next page about 190 ms
   on 1.28.1 (2026-12-14). A row that goes now parks its renderer here, and
   a row of the same kind on the next visit takes it: same context, same
   pictures, rebaked first only if the card size or the look moved. A kept
   renderer still holds its context, so it stays in `liveContexts`, and a row
   that needs a new context when the cap is full gives up a kept one first
   (`init`). The browser drops its oldest context when there are too many,
   which would be a kept one, and a kept renderer that lost its context is
   destroyed rather than handed back. */
const kept: RowRenderer[] = []
let rendererSerial = 0

/** What a row's textures were baked for besides kind and size. */
function rowLook(cfg: FrontConfig): string {
  readPlateRem()
  readSceneRem()
  return [
    configSignature(cfg),
    backSignature(readBackConfig()),
    readAccent().join(','),
    readAccentBright().join(','),
    plateRem(1),
    sceneRem(1),
  ].join('|')
}

/** A kept row renderer of this kind that can still be used, or null. */
export function takeRow(kind: RowKind): RowRenderer | null {
  for (let i = 0; i < kept.length; ) {
    const r = kept[i]
    if (r.kind !== kind) {
      i++
      continue
    }
    kept.splice(i, 1)
    if (r.usable()) {
      takeBack(r.held)
      return r
    }
    r.destroy()
  }
  return null
}

/** Give up the oldest kept renderer, freeing its context. */
function releaseKeptRow(): boolean {
  const r = kept.shift()
  if (!r) return false
  r.destroy()
  return true
}

export class RowRenderer {
  app = new Application()
  world = new Container()
  /* Lite draws only when the stage changed: grid/src/onDemand.ts. */
  private onDemand = new OnDemand(this.app)

  cfg!: FrontConfig
  kind: RowKind = 'scene'
  accent: RGB = [249, 115, 22]
  accentBright: RGB = [255, 255, 255]
  cardW = 0
  cardH = 0
  /* THE PICTURE DOES NOT STRETCH WITH THE CARD, and that is a measurement
     rather than tidiness. Stash makes a carousel card 98% of its slide, so the
     performer card is 420.406 where its own content is 419, and the DOM card
     spends that 1.406px on card background BELOW its picture: the picture's
     height is still the image's `aspect-ratio: 2 / 3` of the card's content
     width, 278 x 1.5 = 417 at 1440. Baking the portrait at the full card
     height instead moves every pixel of it, and measured against the DOM card
     the front's mean absolute difference went 6.40 to 7.49 across the whole
     card, which is the wrong direction for a fix. So the picture keeps the
     natural height and the sliver below it shows the card's own base, exactly
     as the DOM's does, under a chin that covers it either way. */
  cardNaturalH = 0

  private shadow!: Texture
  private base!: Texture
  private plainFrame!: Texture
  private selectFrame!: Texture
  heartOn!: Texture
  heartOff!: Texture
  twinkleTex: Texture[] = []
  private tierFrames = new Map<string, Texture>()
  /* Baked on the FIRST hover in this row, not at mount. Seven card-sized
     bakes on first paint would land on the one metric this page is behind
     the theme on (route enter to the first picture); one bake the first time
     a pointer touches the row costs nothing anybody can see, and the hover
     itself is then a texture swap with no per-frame work at all. */
  private hoverFrames = new Map<string, Texture>()
  /* ── the back's own bakes ───────────────────────────────────────────────
     All three are lazy, so a row nobody turns over bakes none of them, which
     is what keeps "frame cost at rest unchanged" true by construction rather
     than by measurement. */
  /* The tier frame WITHOUT its sash, for a card that is turned over. On the
     DOM card every child but the back and the tab goes `visibility: hidden`
     while `.refract-show-back` is set, and the sash is a child; the card's
     own rim is the card's and stays. On this surface the frame and the sash
     are one texture, so the swap is the only way to take one off. */
  private backFrameTex = new Map<string, Texture>()
  /* The flip tab, its two faces. Baked on the first hover that needs one. */
  private tabTex: Texture | null = null
  private tabHoverTex: Texture | null = null
  /* The back's configuration, read once per row and re-read whenever the card
     signature changes, the same life the front's `cfg` has. */
  backCfg: BackConfig = readBackConfig()
  /* Baked on the FIRST hover of a sub-link, for the same reason: one 26px
     bake the first time a pointer touches an avatar costs nothing anybody can
     see, and every avatar in the row is the same size, so it is one texture. */
  private avatarRing: Texture | null = null

  private covers = new Map<string, Entry>()
  private avatars = new Map<string, Entry>()
  private logos = new Map<string, Entry>()
  private plates = new Map<string, Entry>()
  private cacheMax = 120

  /* the image pipeline, budgeted so a fast flick does not burst */
  private imgCache = new Map<string, HTMLImageElement | null>()
  private waiters = new Map<string, ImgSink[]>()
  private fetchQ: string[] = []
  private inflight = 0
  private bakeQ: (() => void)[] = []
  private budget = new BakeBudget()

  private destroyed = false
  private initialized = false
  private look = ''
  /* Lite lets each baked canvas go once the GPU has it (liteMemory.ts). A
     row on the page falls back to Stash's carousel when its context goes
     (component.ts); a kept one whose context came back with its canvases
     gone has nothing left to draw and is not used again (usable). */
  private canvasRelease: CanvasRelease | null = null
  private restoredPending = false
  /* Only a context we actually took is a context we give back. */
  private tookContext = false
  /** this renderer's place in the count of contexts Refract holds (grid/src/webgl.ts) */
  held: Held | null = null
  /* And only a row that HELD one frees one when it goes; the budget's
     retry needs to tell those two apart. */
  private everTook = false
  thumbsDrawn = 0
  /** Which renderer this is, and how often it baked every card again, for the measuring harness. */
  readonly serial = ++rendererSerial
  rebakes = 0

  async init(
    parent: HTMLElement,
    kind: RowKind,
    cardW: number,
    cardH: number,
    naturalH: number,
    viewW: number,
    viewH: number,
    cfg: FrontConfig,
  ): Promise<boolean> {
    this.kind = kind
    this.cardW = cardW
    this.cardH = cardH
    this.cardNaturalH = naturalH
    this.cfg = cfg
    /* The look is read HERE, with the other reads, and not after the two
       awaits below. It reads computed style (the root font size, the accent),
       and by the time `loadFaces` resolved the row had appended its canvas and
       written its height, so the same read restyled the page: measured on a
       cold load of the home page, a forced style recalc of 800 to 950
       elements per row, 20 to 30ms each. It is also the look the bake below
       is made from (the accent and the rem are these reads), so `adopt`
       compares a kept renderer against what it actually drew. */
    const look = rowLook(cfg)
    this.accent = readAccent()
    this.accentBright = readAccentBright()
    /* THE COUNTER IS TAKEN BEFORE THE AWAIT, NOT AFTER IT. It used to be
       incremented once `app.init` resolved, which is a whole event loop after
       the row decided to draw, so every row on the page read an empty counter
       and nine contexts were created on a cap of eight. The gate no longer
       reads this at all (the budget is assigned in component.ts), so this is
       a backstop rather than the mechanism, but a backstop that counts late
       is not one. */
    while (!contextsAvailable()) {
      if (!releaseKeptRow()) return false
    }
    liveContexts++
    this.tookContext = true
    /* And in the count all four bundles share, which makes room first by
       letting go of renderers kept off the page (grid/src/webgl.ts). */
    this.held = holdContext()
    this.everTook = true
    /* Not while Stash is still making its database (grid/src/webgl.ts).
       A row stopped in the wait was let go by `destroy`, count and all. */
    await stashStoreMade()
    if (this.destroyed) return false
    await this.app.init({
      /* Drawn from the controller's own frame, never Pixi's: grid/src/restCap.ts. */
      autoStart: false,
      width: Math.max(1, Math.round(viewW)),
      height: Math.max(1, Math.round(viewH)),
      backgroundAlpha: 0,
      /* OFF, deliberately, and the grid's build log says why: every texture
         is pre-baked at 2x with the 2D canvas, so MSAA buys nothing, and it
         renders the shared edge of a sprite quad's two triangles as a faint
         dotted diagonal across every card. */
      antialias: false,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
      preference: 'webgl',
    }).catch((e: unknown) => {
      liveContexts = Math.max(0, liveContexts - 1)
      releaseContext(this.held)
      this.held = null
      this.tookContext = false
      throw e
    })
    if (this.destroyed) {
      liveContexts = Math.max(0, liveContexts - 1)
      releaseContext(this.held)
      this.held = null
      this.tookContext = false
      this.app.destroy(true, { children: true, texture: true })
      return false
    }
    this.canvasRelease = new CanvasRelease(
      this.app,
      () => this.cfg.lite,
      () => {
        this.restoredPending = true
      },
    )
    this.app.canvas.className = 'refract-front-canvas'
    parent.appendChild(this.app.canvas)
    this.app.stage.addChild(this.world)
    /* A plate baked before the face is resident bakes with the fallback and
       stays that way, because it is a texture and not text. One await, before
       the first bake. */
    await loadFaces()
    if (this.destroyed) {
      liveContexts = Math.max(0, liveContexts - 1)
      releaseContext(this.held)
      this.held = null
      this.tookContext = false
      this.app.destroy(true, { children: true, texture: true })
      return false
    }
    this.onDemand.setLite(cfg.lite)
    this.bakeStatics()
    this.look = look
    this.initialized = true
    return true
  }

  private contextLost(): boolean {
    try {
      const gl = (this.app.renderer as unknown as { gl?: WebGLRenderingContext }).gl
      return !gl || gl.isContextLost()
    } catch {
      return true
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
      pictures: this.covers.size + this.avatars.size + this.logos.size,
      plates: this.plates.size,
      released: this.canvasRelease?.released ?? 0,
    }
  }

  usable(): boolean {
    return !this.destroyed && this.initialized && !this.contextLost() && !this.restoredPending
  }

  private trimCancel: (() => void) | null = null

  private cancelTrim(): void {
    this.trimCancel?.()
    this.trimCancel = null
  }

  /* The row is going: keep this renderer for the next row of its kind
     (`kept` above). Its pictures stay; its queues do not. */
  park(): void {
    if (this.destroyed) return
    if (!this.usable()) {
      this.destroy()
      return
    }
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
    if (this.cfg.lite) {
      this.cancelTrim()
      this.trimCancel = afterSettle(() => {
        this.trimCancel = null
        if (this.destroyed || !kept.includes(this)) return
        this.app.renderer.resize(1, 1)
      })
    }
    this.waiters.clear()
    this.fetchQ = []
    this.bakeQ = []
    kept.push(this)
    putAside(this.held, () => this.destroy())
    while (kept.length > MAX_CONTEXTS) kept.shift()?.destroy()
  }

  /* A kept renderer starting a new row of its kind: back into the page,
     sized, and rebaked first if the card size or the look moved. */
  adopt(parent: HTMLElement, cardW: number, cardH: number, naturalH: number, viewW: number, viewH: number, cfg: FrontConfig): void {
    this.cancelTrim()
    this.thumbsDrawn = 0
    /* Read before the canvas goes in: `rowLook` reads computed style, and
       after the append that read restyled the row (row.ts, `start`). */
    const look = rowLook(cfg)
    parent.appendChild(this.app.canvas)
    this.app.renderer.resize(Math.max(1, Math.round(viewW)), Math.max(1, Math.round(viewH)))
    if (cardW !== this.cardW || cardH !== this.cardH || naturalH !== this.cardNaturalH || look !== this.look) {
      this.rebake(cfg, cardW, cardH, naturalH)
    } else {
      this.cfg = cfg
      this.onDemand.setLite(cfg.lite)
      if (cfg.lite) this.setBudget()
    }
    this.onDemand.markDirty()
  }

  private bakeStatics(): void {
    const w = this.cardW
    const h = this.cardH
    this.shadow = bakeShadow(w, h)
    this.base = bakeBase(w, h)
    this.plainFrame = bakePlainFrame(w, h)
    this.selectFrame = bakeSelectFrame(w, h, this.accent, this.accentBright)
    if (this.kind === 'performer') {
      this.heartOn = bakeHeart(true)
      this.heartOff = bakeHeart(false)
      this.twinkleTex = bakeTwinkleHearts()
    }
    if (this.cfg.tiers) {
      const hideRibbon = this.kind === 'scene' ? this.cfg.hideSceneTier : this.cfg.hideTier
      for (const t of ALL_TIERS) {
        this.tierFrames.set(
          t.name,
          hideRibbon
            ? bakeTierFrame(t, w, h, this.accentBright)
            : bakeTierOverlay(t, w, h, this.accentBright, false, this.kind === 'performer'),
        )
      }
    }
    this.setBudget()
  }

  /* Texture memory scales with the square of the card, so the cache shrinks
     as the cards grow. Lite keeps the page of cards in view and one either
     side (grid/src/liteMemory.ts), and lets the rest go now rather than at
     the next bake. */
  private setBudget(): void {
    const f = this.cardW / 300
    const max = Math.max(40, Math.min(150, Math.round(120 / (f * f))))
    this.cacheMax = this.cfg.lite ? Math.min(max, liteRowCacheMax(this.app.screen.width, this.cardW)) : max
    this.evict(this.covers)
    this.evict(this.avatars)
    this.evict(this.plates)
  }

  /* A new look, or a new card size, means every baked texture is wrong. Drop
     them and bake again WITHOUT touching the application: a settings flip
     should not cost a WebGL context, and a page that recreated one per toggle
     would walk into Chrome's per-page context limit from the other direction.
     The caller rebuilds its cards straight after. */
  rebake(cfg: FrontConfig, cardW: number, cardH: number, naturalH: number): void {
    if (this.destroyed) return
    this.rebakes++
    /* first, so the text size it reads is the one everything bakes at */
    this.look = rowLook(cfg)
    this.cfg = cfg
    this.cardW = cardW
    this.cardH = cardH
    this.cardNaturalH = naturalH
    this.accent = readAccent()
    this.accentBright = readAccentBright()
    for (const m of [this.covers, this.avatars, this.logos, this.plates]) {
      for (const e of m.values()) e.tex.destroy(true)
      m.clear()
    }
    this.waiters.clear()
    this.fetchQ = []
    this.bakeQ = []
    for (const t of this.tierFrames.values()) t.destroy(true)
    this.tierFrames.clear()
    for (const t of this.hoverFrames.values()) t.destroy(true)
    this.hoverFrames.clear()
    /* The back is part of the look, so a customiser flip drops its bakes with
       everything else and `readBackConfig` is asked again. */
    this.dropBackBakes()
    this.backCfg = readBackConfig()
    this.avatarRing?.destroy(true)
    this.avatarRing = null
    this.shadow?.destroy(true)
    this.base?.destroy(true)
    this.plainFrame?.destroy(true)
    this.selectFrame?.destroy(true)
    this.heartOn?.destroy(true)
    this.heartOff?.destroy(true)
    for (const t of this.twinkleTex) t.destroy(true)
    this.twinkleTex = []
    this.bakeStatics()
    this.onDemand.setLite(cfg.lite)
  }

  resizeView(w: number, h: number): void {
    if (this.destroyed) return
    this.app.renderer.resize(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
    if (this.cfg.lite) this.setBudget()
    this.onDemand.markDirty()
  }

  /* A texture's backing canvas was redrawn in place (the hover preview),
     which the stage cannot see. Lite draws it on the next frame. */
  markDirty(): void {
    this.onDemand.markDirty()
  }

  /* The row's last call each frame. In lite it draws the stage if anything
     on it changed; outside lite the ticker has drawn already. True when it
     drew. */
  present(): boolean {
    return !this.destroyed && this.onDemand.draw()
  }

  /** Pictures on their way or bakes waiting: the frame loop stays awake
      (liteSleep.ts). */
  pending(): boolean {
    return !this.destroyed && (this.inflight > 0 || this.fetchQ.length > 0 || this.bakeQ.length > 0)
  }

  /** Whether this renderer ever held a WebGL context. */
  heldContext(): boolean {
    return this.everTook
  }

  setScrollX(x: number): void {
    this.world.x = -x
    this.onDemand.markMoved()
  }

  /* The canvas covers the strip's whole box, padding included, because an
     absolutely positioned child is placed against its ancestor's PADDING box.
     So the world starts one breathing space plus one card margin down, and
     every card's y is then the card's own y. */
  setOriginY(y: number): void {
    this.world.y = y
  }

  tierFor(rating100: number | null | undefined): Tier | null {
    if (!this.cfg.tiers) return null
    return tierOf(rating100)
  }

  frameTex(tier: Tier | null): Texture {
    if (tier) {
      const t = this.tierFrames.get(tier.name)
      if (t) return t
    }
    return this.plainFrame
  }

  /** The same rim, warmed, for as long as the pointer is on the card. */
  backFrame(tier: Tier): Texture {
    const hit = this.backFrameTex.get(tier.name)
    if (hit) return hit
    /* `bakeTierFrame` is the rims alone; `bakeTierOverlay` is the rims plus
       the sash, and that is what a resting tiered card on this row wears. */
    const tex = bakeTierFrame(tier, this.cardW, this.cardH, this.accentBright)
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

  /* Does this row draw a back at all. `refract-pc-hide-back` takes the flip
     tab off the DOM card outright, so a canvas card with the switch set draws
     exactly what the DOM card has: no tab. Both back anatomies are baked now,
     so the look is no longer a reason to refuse one. */
  drawsBack(): boolean {
    return this.kind === 'performer' && !this.backCfg.hideBack
  }

  private dropBackBakes(): void {
    for (const t of this.backFrameTex.values()) t.destroy(true)
    this.backFrameTex.clear()
    this.tabTex?.destroy(true)
    this.tabTex = null
    this.tabHoverTex?.destroy(true)
    this.tabHoverTex = null
  }

  hoverFrameTex(tier: Tier | null): Texture {
    const key = tier ? tier.name : '-'
    const hit = this.hoverFrames.get(key)
    if (hit) return hit
    let tex: Texture
    if (tier && this.cfg.tiers) {
      const hideRibbon = this.kind === 'scene' ? this.cfg.hideSceneTier : this.cfg.hideTier
      tex = hideRibbon
        ? bakeTierFrame(tier, this.cardW, this.cardH, this.accentBright, true)
        : bakeTierOverlay(tier, this.cardW, this.cardH, this.accentBright, true, this.kind === 'performer')
    } else {
      tex = bakeHoverFrame(this.cardW, this.cardH, this.accent)
    }
    this.hoverFrames.set(key, tex)
    return tex
  }

  baseTex(): Texture {
    return this.base
  }

  shadowTex(): Texture {
    return this.shadow
  }

  selectTex(): Texture {
    return this.selectFrame
  }

  /** The accent ring a hovered performer avatar wears, baked once per row. */
  avatarRingTex(size: number): Texture {
    if (!this.avatarRing) this.avatarRing = bakeAvatarRing(size, this.accent)
    return this.avatarRing
  }

  /* ── the image pipeline ───────────────────────────────────────────── */

  private wantImage(url: string, sink: ImgSink): void {
    if (this.imgCache.has(url)) {
      sink(this.imgCache.get(url) ?? null)
      return
    }
    const list = this.waiters.get(url)
    if (list) {
      list.push(sink)
      return
    }
    this.waiters.set(url, [sink])
    this.fetchQ.push(url)
  }

  /* A plain Image, not Pixi's loader: Stash's image URLs carry no extension,
     so every Pixi parser declines them and `Assets.load` needs
     `loadParser: 'loadTextures'` named by hand. Loading it ourselves also
     decodes off the main thread and lets the crop happen on a 2D canvas,
     where rounding is a clip rather than a tessellated mask. */
  private pumpFetches(): void {
    while (this.inflight < FETCH_MAX && this.fetchQ.length) {
      const url = this.fetchQ.shift()!
      const img = new Image()
      img.decoding = 'async'
      const done = (value: HTMLImageElement | null): void => {
        this.inflight--
        if (this.destroyed) return
        this.imgCache.set(url, value)
        const list = this.waiters.get(url) ?? []
        this.waiters.delete(url)
        for (const s of list) this.bakeQ.push(() => s(value))
      }
      this.inflight++
      /* An SVG with only a viewBox (Stash's default silhouette) is handed
         on as a sized copy, or Firefox draws it squeezed and a crop reads
         it at the wrong size: svgSize.ts. */
      img.onload = () => sizedPicture(img, url, done)
      img.onerror = () => done(null)
      canvasSafe(img, url)
      img.src = url
    }
  }

  pump(): void {
    if (this.destroyed) return
    this.pumpFetches()
    const deadline = this.budget.start()
    let n = 0
    while (this.bakeQ.length && (n < BAKES_PER_FRAME || performance.now() < deadline)) {
      const job = this.bakeQ.shift()!
      n++
      job()
    }
    this.evict(this.covers)
    this.evict(this.avatars)
    this.evict(this.plates)
  }

  private evict(map: Map<string, Entry>): void {
    if (map.size <= this.cacheMax) return
    for (const [k, e] of map) {
      if (map.size <= this.cacheMax) break
      if (e.refs <= 0) {
        e.tex.destroy(true)
        map.delete(k)
      }
    }
  }

  private acquire(
    map: Map<string, Entry>,
    key: string,
    make: () => Texture | null,
    sink: (t: Texture, lum: number) => void,
    lum = -1,
  ): void {
    const hit = map.get(key)
    if (hit) {
      hit.refs++
      map.delete(key)
      map.set(key, hit) /* LRU touch */
      sink(hit.tex, hit.lum)
      return
    }
    const tex = make()
    if (!tex) return
    map.set(key, { tex, refs: 1, lum })
    sink(tex, lum)
  }

  release(which: 'cover' | 'avatar' | 'logo' | 'plate', key: string): void {
    const map =
      which === 'cover'
        ? this.covers
        : which === 'avatar'
          ? this.avatars
          : which === 'logo'
            ? this.logos
            : this.plates
    const e = map.get(key)
    if (e) e.refs--
  }

  /** The card cover: one picture-sized render texture, cover-fit and rounded.
      `h` is the PICTURE's box, which is the card's on a scene card and the
      card's natural height on a performer card (see `cardNaturalH`): baking at
      the card's height and drawing into the picture's squashes it, which is
      1.57 mean levels across the picture, measured. */
  requestCover(
    url: string,
    sink: (t: Texture, lum: number) => void,
    h = this.cardH,
    pic: CardPicture | null = null,
    failed?: () => void,
  ): void {
    const key = this.coverKey(url, h, pic)
    const hit = this.covers.get(key)
    if (hit) {
      hit.refs++
      /* Counted as the performer grid counts it, when the card gets its
         picture: a kept renderer back on home draws from its cache. */
      this.thumbsDrawn++
      sink(hit.tex, hit.lum)
      return
    }
    this.wantImage(url, (img) => {
      if (this.destroyed) return
      if (!img) {
        failed?.()
        return
      }
      /* The luminance is read off the SOURCE picture rather than the baked
         canvas, which is the same 144 pixels either way and needs no second
         read-back of a texture Pixi has already taken. */
      const lum = meanLuminance(img)
      this.acquire(
        this.covers,
        key,
        () => this.bakeCover(img, h, pic),
        (t, l) => {
          this.thumbsDrawn++
          sink(t, l)
        },
        lum,
      )
    })
  }

  coverKey(url: string, h = this.cardH, pic: CardPicture | null = null): string {
    return pictureSig(url, pic) + '|' + Math.round(this.cardW) + 'x' + Math.round(h)
  }

  private bakeCover(img: HTMLImageElement, h: number, pic: CardPicture | null = null): Texture {
    const w = this.cardW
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
    /* A performer's stored card crop: exactly that rectangle, cover-fitted
       and centred into a box that is not 2:3 (the picture box here is the
       card's natural height). Stale (cut from a picture of another size) or
       absent, the card is drawn as it always was. */
    const crop = cropSource(pic, img.naturalWidth, img.naturalHeight, w / h)
    if (crop) {
      ctx.drawImage(img, crop[0], crop[1], crop[2], crop[3], 0, 0, w, h)
      return Texture.from(cv)
    }
    const s = Math.max(w / iw, h / ih)
    /* `object-position: top` on both card types, so the crop keeps the top of
       the picture. The grid nudges performers to 0.3 of the overflow; measured
       side by side against the DOM home card, that visibly loses the top of
       the frame, so this page follows the CSS. */
    const oy = 0
    ctx.drawImage(img, (w - iw * s) / 2, oy, iw * s, ih * s)
    return Texture.from(cv)
  }

  requestAvatar(url: string, size: number, sink: (t: Texture) => void): void {
    const key = url + '|' + size
    const hit = this.avatars.get(key)
    if (hit) {
      hit.refs++
      sink(hit.tex)
      return
    }
    this.wantImage(url, (img) => {
      if (this.destroyed) return
      this.acquire(this.avatars, key, () => bakeAvatar(img, size), (t) => sink(t))
    })
  }

  avatarKey(url: string, size: number): string {
    return url + '|' + size
  }

  requestLogo(url: string, sink: (t: Texture, ratio: number) => void): void {
    const hit = this.logos.get(url)
    if (hit) {
      hit.refs++
      sink(hit.tex, hit.tex.width / Math.max(1, hit.tex.height))
      return
    }
    this.wantImage(url, (img) => {
      if (this.destroyed || !img || !img.naturalWidth) return
      this.acquire(
        this.logos,
        url,
        () => bakeLogo(img),
        (t: Texture) => sink(t, img.naturalWidth / Math.max(1, img.naturalHeight)),
      )
    })
  }

  requestPlate(key: string, make: () => Texture, sink: (t: Texture) => void): void {
    this.acquire(this.plates, key, make, (t) => sink(t))
  }

  /* WHERE THE SHARED PLATE DREW THE CAPTION AND THE PILLS, kept beside the
     texture it drew them on.

     `bakePlate` reports its geometry through an out parameter and only runs on
     a cache MISS, so a card that re-mounts onto a plate the row already has
     never sees the report. The hits are cached under the plate's own key, so
     a re-mount reads the same answer the first bake gave without baking
     again. Performer cards only: the scene plate's geometry is arithmetic the
     hit layer can repeat from the subject alone (`countRects`), where the
     performer plate's caption row depends on which pills had a value. */
  private plateHitCache = new Map<string, PlateHit[]>()

  setPlateHits(key: string, hits: PlateHit[]): void {
    this.plateHitCache.set(key, hits)
  }

  plateHits(key: string): PlateHit[] {
    return this.plateHitCache.get(key) ?? []
  }

  /* ── cards ────────────────────────────────────────────────────────── */

  createScene(s: SceneSubject, x: number): SceneCardHandle {
    return new SceneCardHandle(this, s, x)
  }

  createPerformer(p: PerformerSubject, x: number, fav: boolean, selected: boolean): PerformerCardHandle {
    return new PerformerCardHandle(this, p, x, fav, selected)
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    const at = kept.indexOf(this)
    if (at >= 0) kept.splice(at, 1)
    this.cancelTrim()
    for (const m of [this.covers, this.avatars, this.logos, this.plates]) {
      for (const e of m.values()) e.tex.destroy(true)
      m.clear()
    }
    for (const t of this.tierFrames.values()) t.destroy(true)
    this.tierFrames.clear()
    for (const t of this.hoverFrames.values()) t.destroy(true)
    this.hoverFrames.clear()
    this.dropBackBakes()
    this.avatarRing?.destroy(true)
    this.avatarRing = null
    this.shadow?.destroy(true)
    this.base?.destroy(true)
    this.plainFrame?.destroy(true)
    this.selectFrame?.destroy(true)
    this.heartOn?.destroy(true)
    this.heartOff?.destroy(true)
    for (const t of this.twinkleTex) t.destroy(true)
    this.twinkleTex = []
    this.waiters.clear()
    this.fetchQ = []
    this.bakeQ = []
    try {
      this.app.destroy(true, { children: true, texture: true })
    } catch {
      /* an application that never finished init has nothing to destroy */
    }
    if (this.tookContext) {
      this.tookContext = false
      liveContexts = Math.max(0, liveContexts - 1)
      releaseContext(this.held)
      this.held = null
    }
  }
}

/* ── one card ──────────────────────────────────────────────────────────
   Owns the sprite stack for one card and all of its animation. The DOM
   never animates: the hit rects stay put and the canvas does the moving. */

abstract class CardHandle {
  container = new Container()
  protected r: RowRenderer
  protected dead = false
  protected hovered = false
  readonly tier: Tier | null
  protected cx: number
  protected cy: number
  protected w: number
  protected h: number
  protected phase: number
  private selection: Sprite | null = null
  /* Protected rather than private because a turned card wears the tier frame
     WITHOUT its sash, and that is a texture swap on this sprite. */
  protected frame: Sprite

  constructor(r: RowRenderer, id: string, rating100: number | null | undefined, x: number) {
    this.r = r
    this.w = r.cardW
    this.h = r.cardH
    this.tier = r.tierFor(rating100)
    this.phase = (((Number(id) || 0) % 97) / 97) * TAU
    this.cx = x + this.w / 2
    this.cy = this.h / 2
    this.container.pivot.set(this.w / 2, this.h / 2)
    this.container.position.set(this.cx, this.cy)

    const shadow = new Sprite(r.shadowTex())
    shadow.position.set(-SHADOW_PAD, -SHADOW_PAD)
    shadow.setSize(this.w + SHADOW_PAD * 2, this.h + SHADOW_PAD * 2)
    this.container.addChild(shadow)

    const base = new Sprite(r.baseTex())
    base.setSize(this.w, this.h)
    this.container.addChild(base)

    /* built by the subclass between base and frame */
    this.frame = new Sprite(r.frameTex(this.tier))
    r.world.addChild(this.container)
  }

  /** Called by the subclass once its own layers are in. */
  protected addFrame(): void {
    this.frame.setSize(this.w, this.h)
    this.container.addChild(this.frame)
  }

  setX(x: number): void {
    this.cx = x + this.w / 2
    this.container.position.x = this.cx
  }

  /* 6.1's rim warm, and only the rim: `03_cards.css` takes the lift and the
     tilt off slick cards outright and leaves the box-shadow alone, measured
     on the hovered DOM card as `transform: none` with the resting shadow.
     A texture swap, so hovering costs one bake the first time and nothing
     after it. */
  setHover(on: boolean): void {
    if (this.hovered === on) return
    this.hovered = on
    if (this.dead) return
    this.frame.texture = on ? this.r.hoverFrameTex(this.tier) : this.r.frameTex(this.tier)
    if (!picsPlain()) this.syncPics()
  }

  /* The card's pictures, shown again the way the page allows
     (grid/src/pics.ts): for the hover, which unblurs them under SFW Switch,
     and when SFW or Image Blackout is turned on or off. */
  syncPics(): void {
    if (this.dead) return
    const rr = this.r.app.renderer
    for (const sp of this.pictureSprites()) syncPic(sp, this.hovered, rr)
    this.r.markDirty()
  }
  /** SFW or Blackout turned on or off: see `syncPics`. */
  picsChanged(): void {
    this.syncPics()
  }
  /** The sprites on this card that show a picture: see `syncPics`. */
  protected abstract pictureSprites(): Sprite[]
  /** Puts a picture on one of them: see grid/src/pics.ts. */
  protected showPicture(sp: Sprite, t: Texture): void {
    showPic(sp, t, this.hovered, this.r.app.renderer)
  }

  /* Above everything this card has drawn and BELOW its rim, which is where
     `.hover-scrubber`'s `z-index: 7` sits: over the chin, under the card's
     own border. The caller owns the layer and removes it. */
  insertOverPlate(layer: Container): void {
    if (this.dead) {
      layer.destroy({ children: true })
      return
    }
    this.container.addChildAt(layer, this.container.getChildIndex(this.frame))
  }

  setSelected(on: boolean): void {
    if (this.dead) return
    if (on && !this.selection) {
      const sp = new Sprite(this.r.selectTex())
      sp.setSize(this.w, this.h)
      this.container.addChildAt(sp, this.container.getChildIndex(this.frame))
      this.selection = sp
    } else if (!on && this.selection) {
      this.selection.destroy()
      this.selection = null
    }
  }

  isDead(): boolean {
    return this.dead
  }

  abstract tick(t: number): void

  destroy(): void {
    this.dead = true
    this.releaseTextures()
    this.container.destroy({ children: true })
  }

  protected abstract releaseTextures(): void
}

export class SceneCardHandle extends CardHandle implements PreviewCard {
  private s: SceneSubject
  private cover: Sprite
  private plate: Sprite
  private faces: Sprite[] = []
  private coverKey: string | null = null
  private plateKey: string
  private avatarKeys: string[] = []
  /* THE SUB-LINKS' OWN HOVER STATES. The studio logo and the performer
     avatars are links inside the card, and until now a pointer on either
     changed nothing at all. Kept per card rather than per row because the
     pointer is on one card's logo, not on the row's. */
  private studio: Sprite | null = null
  private studioRest = 1
  /* THE PLATE IS TWO SPRITES OVER ONE BAKED TEXTURE. `.card-section`, the
     chin, fades to nothing while the scrubber is hovered, and the rating
     badge and the count pills do not; a single sprite could only fade all
     three. Two sub-frame Textures share the plate's own source, so this
     costs one extra sprite and no extra bake at all. */
  private chinPlate = new Sprite()
  private topTex: Texture | null = null
  private chinTex: Texture | null = null
  /* How bright this card's cover is, 0 to 255, or -1 while none has landed.
     The hover preview reads it to tell a picture from an empty lead-in. */
  coverLum = -1
  /* Keyed by the AVATAR'S OWN INDEX, not by its place in `faces`: a performer
     with no picture gets no sprite but still gets a rect and a link, so the
     two arrays are not the same length the moment one is missing. */
  private faceAt = new Map<number, { sp: Sprite; x: number; y: number; size: number }>()
  private faceRing: Sprite | null = null

  constructor(r: RowRenderer, s: SceneSubject, x: number) {
    super(r, s.id, s.rating100, x)
    this.s = s

    this.cover = new Sprite()
    this.cover.visible = false
    this.container.addChild(this.cover)

    const src = s.paths?.screenshot
    if (src) {
      this.coverKey = r.coverKey(src)
      r.requestCover(src, (t, lum) => {
        if (this.dead) return
        this.showPicture(this.cover, t)
        this.cover.setSize(this.w, this.h)
        this.cover.visible = true
        this.coverLum = lum
      })
    }

    /* The studio logo, top right at 0.7rem, capped at 40% of the card's inner
       width, at Stash's own 0.75 opacity. A sprite rather than plate paint,
       because one studio across a row is one texture. */
    if (!r.cfg.hideSceneStudio && s.studio?.image_path) {
      const sp = new Sprite()
      sp.alpha = STUDIO_ALPHA
      sp.visible = false
      this.container.addChild(sp)
      this.studio = sp
      this.studioRest = STUDIO_ALPHA
      r.requestLogo(s.studio.image_path, (t, ratio) => {
        if (this.dead) return
        const rect = studioRect(this.w, ratio)
        this.showPicture(sp, t)
        sp.position.set(rect.x, rect.y)
        sp.setSize(rect.w, rect.h)
        sp.visible = true
      })
    }

    /* Performer avatars: 26px circles overlapping by 9, from the band's left
       edge. Same rects the hit layer uses, so a link is exactly over a face. */
    if (!r.cfg.hideScenePerformers && s.performers?.length) {
      const rects = avatarRects(this.w, this.h, s.performers.length)
      for (let i = 0; i < rects.length; i++) {
        const p = s.performers[i]
        const url = p.image_path
        if (!url) continue
        const sp = new Sprite()
        sp.position.set(rects[i].x, rects[i].y)
        sp.setSize(rects[i].size, rects[i].size)
        sp.visible = false
        this.container.addChild(sp)
        this.faces.push(sp)
        this.faceAt.set(i, { sp, x: rects[i].x, y: rects[i].y, size: rects[i].size })
        this.avatarKeys.push(r.avatarKey(url, rects[i].size))
        r.requestAvatar(url, rects[i].size, (t) => {
          if (this.dead) return
          this.showPicture(sp, t)
          sp.setSize(rects[i].size, rects[i].size)
          sp.visible = true
        })
      }
    }

    this.plate = new Sprite()
    this.plate.visible = false
    this.container.addChild(this.plate)
    this.chinPlate.visible = false
    this.container.addChild(this.chinPlate)
    this.plateKey = s.id + '|' + (this.tier ? this.tier.name : '-')
    r.requestPlate(
      this.plateKey,
      () => bakeScenePlate(s, this.tier, r.cfg, r.accent, r.accentBright, this.w, this.h),
      (t) => {
        if (this.dead) return
        this.applyPlate(t)
      },
    )

    this.addFrame()
  }

  scene(): SceneSubject {
    return this.s
  }

  /* Splits the baked plate at the chin's own top edge. Both halves are
     sub-frames of ONE source, so nothing is baked twice and nothing is
     uploaded twice; a source too small to split keeps the single sprite the
     card always had. */
  private applyPlate(t: Texture): void {
    const src = t.source
    const sw = src.width
    const sh = src.height
    const chinTop = chinTopFor(this.h)
    const cut = Math.round(chinTop * PLATE_SCALE)
    if (!(sw > 0 && sh > 0) || cut <= 0 || cut >= sh) {
      this.plate.texture = t
      this.plate.position.set(0, 0)
      this.plate.setSize(this.w, this.h)
      this.plate.visible = true
      return
    }
    this.dropPlateFrames()
    this.topTex = new Texture({ source: src, frame: new Rectangle(0, 0, sw, cut) })
    this.chinTex = new Texture({ source: src, frame: new Rectangle(0, cut, sw, sh - cut) })
    this.plate.texture = this.topTex
    this.plate.position.set(0, 0)
    this.plate.setSize(this.w, chinTop)
    this.plate.visible = true
    this.chinPlate.texture = this.chinTex
    this.chinPlate.position.set(0, chinTop)
    this.chinPlate.setSize(this.w, this.h - chinTop)
    this.chinPlate.alpha = 1
    this.chinPlate.visible = true
  }

  /* The sub-frames are ours; the SOURCE belongs to the cached plate texture
     that every card with this key shares, so it is never destroyed here. */
  private dropPlateFrames(): void {
    if (this.topTex) {
      this.topTex.destroy(false)
      this.topTex = null
    }
    if (this.chinTex) {
      this.chinTex.destroy(false)
      this.chinTex = null
    }
  }

  /* ── what the hover preview and its scrubber need ─────────────────── */

  /* Two depths, one layer. `overPlate` false puts it where Stash's <video>
     is, directly above the cover and under the studio overlay, the avatars,
     the pills and the banner; true puts it where the scrubber's sprite frame
     is, above all of those and below the chin alone. The layer is re-parented
     rather than rebuilt, so a scrub costs no texture and no sprite. */
  redraw(): void {
    this.r.markDirty()
  }

  placePreview(layer: Container, overPlate: boolean): void {
    if (this.dead) {
      layer.destroy({ children: true })
      return
    }
    /* Remove BEFORE reading an index: `addChildAt` removes the child itself
       and every index above it then shifts by one. */
    if (layer.parent === this.container) this.container.removeChild(layer)
    const at = overPlate
      ? this.container.getChildIndex(this.chinPlate)
      : this.container.getChildIndex(this.cover) + 1
    this.container.addChildAt(layer, at)
  }

  insertScrubBar(layer: Container): void {
    this.insertOverPlate(layer)
  }

  setChinAlpha(a: number): void {
    if (this.dead) return
    this.chinPlate.alpha = a
  }

  /* Stash draws the studio overlay at `opacity: 0.75`, so the logo's hover
     state is the opacity going to full: the logo brightens. It is the whole
     of the theme's vocabulary for this element, because the theme's own logo
     has no hover state of its own and does not need one, being inside the
     card link. */
  setStudioHover(on: boolean): void {
    if (this.dead || !this.studio) return
    this.studio.alpha = on ? 1 : this.studioRest
  }

  /* The avatar warms its ring, which is what
     `.stash-performer-link:hover .stash-performer-avatar` does on the theme's
     own card. One sprite at a time: the pointer is on one avatar. */
  setFaceHover(i: number, on: boolean): void {
    if (this.dead) return
    if (this.faceRing) {
      this.faceRing.destroy()
      this.faceRing = null
    }
    if (!on) return
    const f = this.faceAt.get(i)
    if (!f) return
    const ring = new Sprite(this.r.avatarRingTex(f.size))
    ring.position.set(f.x - AVATAR_RING_PAD, f.y - AVATAR_RING_PAD)
    ring.setSize(f.size + AVATAR_RING_PAD * 2, f.size + AVATAR_RING_PAD * 2)
    this.container.addChild(ring)
    this.faceRing = ring
  }

  /* Scene cards carry no per-frame animation: the theme takes the tilt, the
     lift and the glow off carousel cards outright (`03_cards.css`, the flat
     hover block), so there is nothing here to breathe. */
  tick(): void {
    /* nothing */
  }

  protected pictureSprites(): Sprite[] {
    const out: Sprite[] = []
    if (this.coverKey && this.cover.visible) out.push(this.cover)
    if (this.studio && this.studio.visible) out.push(this.studio)
    for (const f of this.faces) if (f.visible) out.push(f)
    return out
  }

  protected releaseTextures(): void {
    this.dropPlateFrames()
    if (this.coverKey) this.r.release('cover', this.coverKey)
    for (const k of this.avatarKeys) this.r.release('avatar', k)
    if (this.s.studio?.image_path) this.r.release('logo', this.s.studio.image_path)
    this.r.release('plate', this.plateKey)
  }
}

export class PerformerCardHandle extends CardHandle {
  private p: PerformerSubject
  private cover: Sprite
  private plate: Sprite
  private heart: Sprite
  private particleLayer: Container | null = null
  private particles: { sp: Sprite; size: number; peak: number; dur: number; delay: number }[] = []
  private coverKey: string | null = null
  private plateKey: string
  /* WHETHER EACH SPRITE HAS ANYTHING IN IT YET. Both land asynchronously, so a
     face swap that set `visible = true` unconditionally would show an empty
     sprite on a card whose picture or plate had not arrived. The two states are
     "has content" and "is the face showing", and one flag each keeps them
     apart. */
  /* The portrait's own box, which is not the card's on this surface. */
  private get coverH(): number {
    return this.r.cardNaturalH > 0 ? Math.min(this.h, this.r.cardNaturalH) : this.h
  }
  private coverShown = false
  private plateShown = false
  /* The favourite state is OURS, never the prop's: Stash's performers come out
     of Apollo's cache frozen, and `p.favorite = next` throws. The grid learned
     this on the first real click. */
  private fav: boolean

  /* ── the back of the card ───────────────────────────────────────────────
     One sprite over one baked texture, built the first time the card is
     HOVERED and never before: a row nobody turns over does not fetch, does
     not decode a picture and does not bake a card-sized canvas. */
  private back: Sprite | null = null
  private backTex: Texture | null = null
  private backHits: BackHit[] = []
  private backData: BackData | null | 'error' = null
  private backAsked = false
  private flipped = false
  /* The card's horizontal foreshortening, 1 at rest. */
  private flipX = 1
  private flipStart = -1
  private flipTo = false
  /* Frames left to hold after a reduced-motion swap: one that swaps and one
     that presents it, because a snap nobody can measure is a snap nobody can
     prove. */
  private snap = 0
  private tab: Sprite | null = null
  private tabShown = false
  private tabHovered = false
  private tabT = 0
  private lastTick = -1

  constructor(r: RowRenderer, p: PerformerSubject, x: number, fav: boolean, selected: boolean) {
    super(r, p.id, p.rating100, x)
    this.p = p
    this.fav = fav

    this.cover = new Sprite()
    this.cover.visible = false
    this.container.addChild(this.cover)
    this.askCover()

    /* 16_playing_card.css z-order: the heart emblem sits under the plate
       text, the twinkles over both, the ribbon on top. */
    const heart = new Sprite(fav ? r.heartOn : r.heartOff)
    heart.anchor.set(0.5)
    heart.position.set(this.w - HEART_RIGHT, HEART_TOP)
    heart.setSize(heartBox(HEART_SIZE), heartBox(HEART_SIZE))
    this.container.addChild(heart)
    this.heart = heart

    this.plate = new Sprite()
    this.plate.visible = false
    this.container.addChild(this.plate)
    this.plateKey = p.id + '|' + (this.tier ? this.tier.name : '-')
    const key = this.plateKey
    r.requestPlate(
      key,
      () => {
        const hits: PlateHit[] = []
        const tex = bakePlate(
          p,
          this.tier,
          r.cfg,
          r.accent,
          r.accentBright,
          this.w,
          this.h,
          () => {},
          hits,
        )
        r.setPlateHits(key, hits)
        return tex
      },
      (t) => {
        if (this.dead) return
        this.plate.texture = t
        this.plate.setSize(this.w, this.h)
        this.plateShown = true
        this.plate.visible = !this.flipped
        /* The caption's row is only knowable once the plate has said where it
           drew one, so the card host is moved onto it here rather than at
           mount. Until then the host stands on the provisional row, which is
           where the DOM card puts a caption on a performer with nothing in
           the chin. */
        this.onPlate?.(r.plateHits(key))
      },
    )

    this.ensureParticles(fav)
    this.addFrame()
    this.syncHeart()
    if (selected) this.setSelected(true)
  }

  /** Called with the plate's own geometry the moment the plate lands. */
  onPlate: ((hits: PlateHit[]) => void) | null = null

  /** The plate's geometry as it stands now: empty until the plate lands. */
  plateHits(): PlateHit[] {
    return this.r.plateHits(this.plateKey)
  }

  performer(): PerformerSubject {
    return this.p
  }

  /* The twinkling heart vignette on a favourited card, porting
     refractBuildHearts(): hearts crowd the edges around a central void,
     bigger and brighter at the rim, each on its own staggered cycle.
     prefers-reduced-motion takes the whole vignette off. */
  private ensureParticles(on: boolean): void {
    if (this.r.cfg.reducedMotion || !this.r.twinkleTex.length) return
    /* The Favourite hearts switch is off: no vignette. The switch is in the
       row's signature, so the row rebakes and no card keeps an old layer. */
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
        if (t >= 1) continue
        if (Math.random() > Math.pow(1 - t, 1.7)) continue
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

  /* Stash gives the heart `hide-not-favorite`, and 03_cards.css beats a
     favourited one, but 16_playing_card.css loads after both and wins with
     !important in the one layout this renderer draws: the heart is hidden at
     rest on EVERY card, favourite or not, and appears on hover as the
     affordance for changing the favourite. The floating particles are the
     favourite indicator. Measured on the live home rows by the grid-fixes
     lane (computed opacity 0 at rest, 1 hovered, no animation, on both a
     favourited and an unfavourited card), so the grid and this page agree. */
  private syncHeart(): void {
    this.heart.texture = this.fav ? this.r.heartOn : this.r.heartOff
    /* UNDER REDUCED MOTION THE HEART IS THE FAVOURITE INDICATOR.

       The twinkling vignette is what says "favourite" in this layout and the
       icon is hidden at rest, which is 16_playing_card.css's own intent.
       `ensureParticles` drops the vignette under prefers-reduced-motion, and
       with the icon hidden too a favourited card then says nothing at all:
       measured on the fav row, zero heart particles and no heart on any card,
       so a reduced-motion user cannot tell a favourite from anything else.
       P5 lets an EFFECT disappear; this is information, and 6.22 rule 2 wants
       the states to stay distinguishable. So with motion reduced the
       favourite's heart shows at rest, static, and the unfavourited card is
       unchanged. The performer grid has done this since grid-fixes-2 finding
       8 (grid/src/renderer.ts syncHeart); this is the same rule on the same
       card. */
    /* ...and nothing on the front face is visible while the card is turned
       over: on the DOM every child but the back and the tab goes
       `visibility: hidden`, and the heart is a child. */
    this.heart.visible =
      !this.r.cfg.hideHearts &&
      !this.flipped && (this.hovered || (this.fav && this.r.cfg.reducedMotion))
  }

  setFav(on: boolean): void {
    if (this.dead) return
    this.fav = on
    this.ensureParticles(on)
    this.syncHeart()
  }

  setHeartHover(on: boolean): void {
    if (this.dead) return
    const s = heartBox(on ? HEART_SIZE + 6 : HEART_SIZE)
    this.heart.setSize(s, s)
  }

  override setHover(on: boolean): void {
    super.setHover(on)
    if (this.dead) return
    this.syncHeart()
    /* The tab slides out on hover and the back is baked with it: see
       `setTabShown`. A turned card keeps its tab, because the DOM card's is the
       only child that does not go `visibility: hidden`. */
    this.setTabShown(on || this.flipped)
    /* `super.setHover` wrote the hover rim; a turned card's rim is the
       sash-less frame and must win that write. */
    this.syncFrame()
  }

  /* The home carousel takes the tier GLOW off (03_cards.css), so there is no
     halo to breathe here and no float either: the theme's flat-hover block
     removes the lift from every card in a slider. What is left is the
     favourite vignette, which is the theme's one carousel animation.

     AND NO HEARTBEAT. This ran `refractHeartbeat` on a favourited card's
     heart, which `syncHeart`'s own comment above already says cannot happen:
     16_playing_card.css kills that animation with `animation: none
     !important` in exactly the layout this row draws, measured as
     animationName "none" on a live favourited card in both states. The
     grid's renderer dropped it on the same evidence; this file kept the
     code, so a hovered favourite beat here and sat still on the DOM card
     beside it. */
  tick(tSec: number): void {
    /* The turn and the tab first: both write the transform or a sprite, and
       both return on their first line when there is nothing to do, which is
       every frame of a row nobody has hovered. */
    const dt = this.lastTick < 0 ? 0 : Math.min(0.1, tSec - this.lastTick)
    this.lastTick = tSec
    this.flipTick(tSec)
    this.tabTick(dt)
    if (!this.particleLayer) return
    /* Lite stops the twinkle, as `15_lite.css` does on the DOM card: the
       clock stands at zero, so each heart holds one pose and the writes
       repeat values Pixi ignores, which queues no redraw. */
    const clock = this.r.cfg.lite ? 0 : tSec
    for (const pt of this.particles) {
      const ph = ((clock + pt.delay) % pt.dur) / pt.dur
      const wave = 0.5 - 0.5 * Math.cos(TAU * ph)
      pt.sp.alpha = pt.peak * (0.45 + 0.55 * wave)
      const s = pt.size * (0.82 + 0.3 * wave)
      pt.sp.setSize(s, s)
    }
  }

  /* -- the back, the tab and the turn ------------------------------------
     Ported from `grid/src/renderer.ts`, which draws the same back on the same
     card out of the same module. What is NOT ported is the tilt handshake: the
     home carousel takes the lift and the tilt off every card (`03_cards.css`
     strips them from slick cards outright, measured on the hovered DOM card as
     `transform: none`), so nothing else on this surface owns the card's
     transform and the turn can simply write it. */

  isFlipped(): boolean {
    return this.flipped
  }

  /** Where the back's media stills ended up, so the row can lay real links
      over them. On a flipped DOM card they and the tab are the only clickable
      things left. */
  onBackHits: (hits: BackHit[]) => void = () => {}

  private bakeBackFace(): void {
    if (this.dead) return
    const face = bakeBack({
      subject: { id: this.p.id, name: this.p.name, gender: this.p.gender },
      tier: this.tier,
      cfg: this.r.cfg,
      back: this.r.backCfg,
      accent: this.r.accent,
      w: this.w,
      h: this.h,
      /* Stash's card image rule is `object-fit: cover; object-position: top`,
         and the theme publishes exactly that onto the back as
         `--refract-face-anchor`, so both faces crop the same photograph the
         same way. */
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
    /* THE TEXTURE IS BAKED ON HOVER; THE SPRITE IS ADDED ON THE FLIP. Both
       halves matter and they are not the same half. Baking early is what keeps
       the turn smooth. Adding the sprite early would change the hovered card:
       Pixi batches a container's children together and a child that is only
       `visible = false` still splits the batch, which the grid measured as 2.66
       luminance levels across a hovered card, away from the tab entirely. The
       front is supposed to be untouched, so nothing joins the container until
       the card is actually turned over. */
    if (this.back) {
      this.back.texture = face.texture
      this.back.setSize(this.w, this.h)
    } else if (this.flipped) {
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
    /* the tab is drawn over the back, which is what its z-index says */
    if (this.tab) this.container.addChild(this.tab)
  }

  private ensureBack(): void {
    if (this.backAsked) return
    this.backAsked = true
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

  /* WHICH FRONT PARTS GO, measured on the live flipped card rather than
     reasoned from the stylesheet: every direct child of `.performer-card` reads
     `visibility: hidden` while `.refract-show-back` is set, except the back and
     the flip tab. What stays is the card's OWN painting, its background and its
     rim, because those belong to the card element and not to a child -- which
     is why the sash comes off the tier frame here, the one thing the canvas
     cannot do by hiding a sprite. */
  private syncFaces(): void {
    const front = !this.flipped
    if (this.coverShown) this.cover.visible = front
    if (this.plateShown) this.plate.visible = front
    if (this.particleLayer) this.particleLayer.visible = front
    if (this.back) this.back.visible = this.flipped
    this.syncHeart()
    this.syncFrame()
    this.onBackHits(this.flipped && this.back ? this.backHits : [])
  }

  /* The rim a turned card wears is the tier frame without its sash. Hover still
     owns the rim's warmth, so both answers are settled in one place rather than
     in `setHover` and here separately. */
  private syncFrame(): void {
    if (this.dead) return
    if (this.flipped && this.tier && this.r.cfg.tiers) {
      this.frame.texture = this.r.backFrame(this.tier)
      return
    }
    this.frame.texture = this.hovered
      ? this.r.hoverFrameTex(this.tier)
      : this.r.frameTex(this.tier)
  }

  /** The turn. `animate` is false for the state a re-mounted card restores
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
         one is the frame that swaps and one is the frame that presents it. */
      this.flipped = on
      this.flipX = 1
      this.flipStart = -1
      this.flipTo = on
      this.snap = animate ? 2 : 0
      this.syncFaces()
      this.applyFlipTransform()
      return
    }
    this.flipTo = on
    /* -1 so the next tick stamps the start from the row's own clock rather than
       from a second one taken here. */
    this.flipStart = -1
    this.snap = 0
  }

  private applyFlipTransform(): void {
    this.container.scale.set(this.flipX, 1)
  }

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
    }
    const t = tSec - this.flipStart
    if (t < FLIP_PHASE) {
      this.flipX = Math.cos((EASE_IN(t / FLIP_PHASE) * Math.PI) / 2)
    } else if (t < FLIP_PHASE + FLIP_TAIL) {
      if (this.flipped !== this.flipTo) {
        /* the invisible midpoint: swap faces and carry on in the same
           direction, so the turn reads as one continuous movement and neither
           face is ever mirrored */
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
    }
    this.applyFlipTransform()
  }

  /* -- the tab -----------------------------------------------------------
     27 x 40, tucked into the right edge at mid-height, sliding out of the edge
     on hover over `--dur-move`. Built on the first hover of the card rather
     than at mount, for the same reason the back's texture is. */
  private ensureTab(): void {
    if (this.tab || !this.r.drawsBack()) return
    /* `libraryHasCategories` answers optimistically, exactly as refract.js's
       does, because a first flip drawing the dossier is the common case. The
       answer decides which ANATOMY rather than whether there is a back at all,
       so a "no" re-bakes the face as the gallery and the card keeps the control
       the DOM card has. */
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

  /* THE BACK IS BUILT ON HOVER, NOT ON THE CLICK, and refract.js says why in as
     many words: the images load asynchronously, so a back built at the moment
     the turn starts lands half-painted. Here it is worse than half-painted,
     because the bake is a card-sized 2D canvas and the query lands mid-turn,
     and both stall the same rAF the turn is driven from. The tab takes 180ms to
     slide out and a human takes longer than that to aim at it, so hovering buys
     both a free head start at no cost to anyone who never flips. */
  private setTabShown(on: boolean): void {
    if (on) {
      this.ensureTab()
      if (this.tab) this.ensureBack()
    }
    this.tabShown = on
    if (this.tab && on) this.tab.visible = true
  }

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
    const step = dt / TAB_SLIDE
    this.tabT = target > this.tabT ? Math.min(1, this.tabT + step) : Math.max(0, this.tabT - step)
    const e = EASE_OUT(this.tabT)
    tab.alpha = e
    tab.x = this.w - 1 - TAB_W / 2 + TAB_W * (1 - e)
  }

  protected pictureSprites(): Sprite[] {
    return this.coverShown ? [this.cover] : []
  }

  /* The back carries the performer's picture and media stills, baked into
     one texture (grid/src/back.ts draws them blurred or not at all). */
  override picsChanged(): void {
    super.picsChanged()
    if (this.backTex && !this.dead) this.bakeBackFace()
  }

  protected releaseTextures(): void {
    /* The back's texture is this card's own bake rather than a cached one, so
       it is destroyed here rather than released. */
    this.backTex?.destroy(true)
    this.backTex = null
    if (this.coverKey) this.r.release('cover', this.coverKey)
    if (this.staleCover) this.r.release('cover', this.staleCover)
    this.staleCover = null
    this.r.release('plate', this.plateKey)
  }

  /* THE FRONT'S PICTURE: the performer's own, or the card crop stored for
     them (grid/src/cardPictures.ts reads it the way refract.js does for the
     DOM cards). A card-only picture that will not load falls back to the
     performer's own, drawn without a crop. */
  private askCover(): void {
    const own = this.p.image_path || null
    const f = frontPicture(this.p.id, this.p.custom_fields, own)
    if (!f) {
      this.coverKey = null
      return
    }
    const take = (key: string) => (t: Texture) => {
      if (this.dead || this.coverKey !== key) return
      this.showPicture(this.cover, t)
      /* the picture's box, not the card's: see `cardNaturalH` */
      this.cover.setSize(this.w, this.coverH)
      this.coverShown = true
      /* A picture that lands while the card is turned over stays behind
         the back, the same way the DOM card's image does. */
      this.cover.visible = !this.flipped
      if (this.staleCover) {
        this.r.release('cover', this.staleCover)
        this.staleCover = null
      }
    }
    const key = this.r.coverKey(f.url, this.coverH, f.pic)
    this.coverKey = key
    this.r.requestCover(f.url, take(key), this.coverH, f.pic, () => {
      if (this.dead || this.coverKey !== key || !own || f.url === own) return
      const back = this.r.coverKey(own, this.coverH)
      this.coverKey = back
      this.r.requestCover(own, take(back), this.coverH)
    })
  }

  /* The card-pictures sheet saved this performer's front or back: the front
     swaps to the new picture once it is baked (the old one stays up until
     then), and a back already baked is baked again. */
  private staleCover: string | null = null
  refreshPicture(): void {
    if (this.dead) return
    const f = frontPicture(this.p.id, this.p.custom_fields, this.p.image_path || null)
    const next = f ? this.r.coverKey(f.url, this.coverH, f.pic) : null
    if (next !== this.coverKey) {
      if (this.coverKey && this.coverShown) {
        if (this.staleCover) this.r.release('cover', this.staleCover)
        this.staleCover = this.coverKey
      } else if (this.coverKey) {
        this.r.release('cover', this.coverKey)
      }
      this.askCover()
      if (!this.coverKey) {
        this.cover.visible = false
        this.coverShown = false
        if (this.staleCover) this.r.release('cover', this.staleCover)
        this.staleCover = null
      }
    }
    if (this.backTex) this.bakeBackFace()
  }
}
