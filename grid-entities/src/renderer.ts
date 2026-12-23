import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js'
/* THE TILT AND ITS GLARE ARE SHARED, not copied. `grid/src/tilt.ts` is the
   one implementation of the theme's `cardTiltBind` for every canvas grid;
   this bundle imports it read-only and the build's pixi alias makes both
   sides use this folder's pixi. The module owns a hovered card's scale
   while it holds it, which is the one thing a caller has to know. */
import { sizedPicture } from '../../grid/src/svgSize'
import { createCardTilt, type CardTilt } from '../../grid/src/tilt'
import { OnDemand } from '../../grid/src/onDemand'
import {
  FRAME_PAD,
  HOVER_PAD,
  bakeBanner,
  bakeCheck,
  bakeFrame,
  bakeHeart,
  bakeHoverFrame,
  bakeMagnifier,
  bakePlate,
  bakeSelectFrame,
  bakeStudioLogo,
  bakeStudioName,
  bakeThumb,
  bannerSprite,
  checkSprite,
  frameSize,
  heartPlacement,
  hoverSize,
  loadFaces,
  MAG_PAD,
  meanLuminance,
  measureCard,
  studioLogoBox,
  type StudioNamePlate,
} from './plate'
import {
  HOVER_SCALE,
  MAGNIFY_FADE_MS,
  OVERLAY_ALPHA,
  OVERLAY_FADE_MS,
  easeInOut,
  frameFor,
  magnifyPlacement,
  ratingText,
  type Described,
  type Kind,
} from './spec'
import type { RatingOptions } from './spec'
import type { CardConfig } from './settings'
import { ratingOptions } from './pluginApi'
import { readRem, readTheme, rem, themeSignature, type Theme } from './theme'
import { BakeBudget } from '../../grid/src/budget'
import type { Picture } from './plate'
import { isAnimatedImage, mayAnimate, type Moving } from './animated'
import { isDefaultCover, noteCover } from './coverShape'
import { afterSettle, CanvasRelease, liteCacheMax } from '../../grid/src/liteMemory'
import { picsPlain, showPic, syncPic } from '../../grid/src/pics'
import { holdContext, putAside, releaseContext, stashStoreMade, takeBack, type Held } from '../../grid/src/webgl'

/* One WebGL canvas for every card on the page.

   Everything static is baked once with the 2D canvas and reused as batched
   sprites: the frame (shadow, glass, rim) once per card BOX, the plate once
   per subject, the thumbnail once per picture. Per-frame work is a transform
   and an alpha on hover and nothing else. Section 7.2's finding was that
   style recalculation, not paint, was the cost; a card that is a sprite has
   no style to recalculate.

   What is deliberately absent, against the performer grid: no tier glow, no
   breathing, no float, no particles. Section 4's tier system is scoped to
   `.performer-card` and `.scene-card` in every one of its selectors, and
   `applyCardTier`'s only call sites close over exactly those two. These five
   card types are quiet glass in the theme and they are quiet glass here. */

/* Pipeline budgets, the anti-jank knobs: fetches in flight are capped and the
   expensive per-card work is spread across frames rather than bursting when a
   fast scroll's backlog of image loads resolves at once. The bake counts are
   the least a frame does; it carries on while it has time (grid/src/budget.ts). */
const FETCH_MAX = 8
const THUMB_BAKES_PER_FRAME = 3
const PLATE_BAKES_PER_FRAME = 4

interface Entry<T> {
  tex: Texture
  refs: number
  extra?: T
}

export interface CardBox {
  cardW: number
  cardH: number
  headerW: number
  headerH: number
  /** The box the picture is LAID OUT in, which on an image card is taller
      than the box it is seen through (F10). */
  fitH: number
}

/* THE GLARE IS NOT DRAWN ON AN IMAGE CARD, and that is the theme's own
   choice rather than an omission: `cardTiltBind` builds the
   `.stash-tilt-glare` overlay only when the card is not an `image-card`,
   because the sheen painted over Stash's native lightbox-trigger icon and
   hid it. Measured on the live page: `/images` at 1440 carries 40 tilted
   DOM cards and ZERO `.stash-tilt-glare` nodes, while `/galleries` carries
   one per card. So the canvas must tilt an image card and sweep nothing
   across it.

   `createCardTilt` NOW HAS A FLAG FOR THAT. grid-tilt-2 added
   `glare: boolean` to the shared module, so `border` goes back to meaning
   the card's own rim on all five types and the image card simply asks for
   no glare. The workaround it replaces was `border: cardW / 2`, which made
   the glare's square zero wide and its clip empty: it drew nothing, and it
   also said the card had a half-card border, which was true of nothing.
   With the flag the glare layer holds no children at all rather than two
   empty ones, and `stats().glareParts` says which. */
function tiltBorder(kind: Kind): number {
  return frameFor(kind).border
}

/* ONE RENDERER, KEPT BETWEEN VISITS, as the performer grid does (see
   `parked` in grid/src/renderer.ts for the why and the numbers). Its cards
   are drawn for one kind (studio, tag, group, gallery, image), so a kept
   renderer is handed back only to a grid of the same kind: going back to
   the studios list from a studio is the case this is for. One is kept, not
   one per kind, because each is a WebGL context and browsers keep only a
   few before they start dropping the oldest. */
let parked: GridRenderer | null = null

/** The kept renderer if it is this kind and can still be used, else a new one. */
export function takeRenderer(kind: Kind): GridRenderer {
  const r = parked
  parked = null
  if (r && r.kind === kind && r.usable()) {
    takeBack(r.held)
    return r
  }
  r?.destroy()
  return new GridRenderer(kind)
}

/** Everything a card is drawn from, as one string: two cards built from
    described items with the same signature draw the same (the grid's
    redescribe compares them, and the plate's cache key carries it). */
export function describedSignature(d: Described): string {
  return JSON.stringify(d)
}

/* A short, stable stand-in for a long signature in a cache key (FNV-1a). */
function hashOf(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36) + '.' + s.length.toString(36)
}

/* A bitmap holds its decoded pixels until it is closed, and once baked it
   is not wanted. An `<img>` is left to the collector, as it always was. */
function freePicture(img: Picture): void {
  if (!(img instanceof HTMLImageElement)) img.close()
}

/* An SVG tag picture, as an `<img>` loaded from a data URL of its bytes. */
function svgPicture(blob: Blob, src: string): Promise<Picture | null> {
  return new Promise((resolve) => {
    const fr = new FileReader()
    fr.onerror = () => resolve(null)
    fr.onload = () => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => sizedPicture(img, src, resolve)
      img.onerror = () => resolve(null)
      img.src = String(fr.result)
    }
    fr.readAsDataURL(blob)
  })
}

export class GridRenderer {
  app = new Application()
  world = new Container()
  /* Lite draws only when the stage changed: grid/src/onDemand.ts. */
  private onDemand = new OnDemand(this.app)

  kind: Kind
  cfg!: CardConfig
  theme!: Theme
  themeSig = ''

  private frames = new Map<string, Entry<void>>()
  private plates = new Map<string, Entry<void>>()
  /* `extra` on a thumbnail entry is the cover's own mean luminance, which
     the hover preview measures its frames against. */
  private thumbs = new Map<string, Entry<number>>()
  private selects = new Map<string, Texture>()
  private hovers = new Map<string, Texture>()
  private heartOn: Texture | null = null
  private heartOff: Texture | null = null
  private checkOn: Texture | null = null
  private checkOff: Texture | null = null
  /* One bitmap for the whole page: the lightbox glyph is 2.2rem whatever the
     card and whatever the zoom, so there is one size to bake. */
  private magnify: Texture | null = null
  /* WHETHER A SELECTION IS RUNNING, which decides whether an image card has
     a lightbox control at all. `ImageCardGrid` passes `onPreview` only while
     `selectedIds.size < 1`, so Stash's own card loses its `.preview-button`
     the moment a first card is ticked, and so does this one. */
  selecting = false
  private banners = new Map<string, Texture | null>()
  /* The studio overlay's NAME form, lifted out of the plate so it can fade.
     Keyed by the name and the card width, which is everything the bake is a
     function of, so a page of galleries from one studio bakes it once. */
  private names = new Map<string, StudioNamePlate | null>()
  /* Cards whose overlay is mid-fade. Empty at rest, at most one deep in
     practice, and the ramp is torn off the set the frame it settles. */
  private fading = new Set<CardHandle>()

  private wantThumb = new Map<string, Set<CardHandle>>()
  private fetchQ: string[] = []
  private inflight = 0
  /* `url` is the picture's own address, which a group cover's bake reads
     (coverShape.ts) */
  private bakeQ: { src: string; img: Picture; url: string }[] = []
  private budget = new BakeBudget()
  private plateQ: CardHandle[] = []

  private cacheMax = 150
  private destroyed = false
  initialized = false
  /* the root font size the textures were baked at (Larger text) */
  private remAt = 0
  private tiltFor = ''
  /* Lite lets each baked canvas go once the GPU has it (liteMemory.ts); after
     a lost context comes back the textures are empty and everything is baked
     again (takeRestored). */
  private canvasRelease: CanvasRelease | null = null
  private restoredPending = false
  /** this renderer's place in the count of contexts Refract holds (grid/src/webgl.ts) */
  held: Held | null = null

  /* The card's 3D tilt under the pointer and the glare that sweeps with it.
     One for the whole grid, because one card is hovered at a time, and it
     needs the card's drawn size, which only arrives with the first card:
     built there rather than in `init`, and resized when the box changes. */
  tilt: CardTilt | null = null
  private tiltBox = ''

  /** how many card thumbnails have reached a sprite */
  thumbsDrawn = 0

  constructor(kind: Kind) {
    this.kind = kind
  }

  async init(
    canvasParent: HTMLElement,
    viewW: number,
    viewH: number,
    cfg: CardConfig,
  ): Promise<void> {
    this.cfg = cfg
    readRem()
    this.theme = readTheme()
    this.themeSig = themeSignature(this.theme)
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
      /* OFF, deliberately, and for the reason the performer grid found only
         in a screenshot: every texture here is pre-baked with the 2D canvas
         at 2x, so MSAA buys nothing, and it costs something real. A
         full-card sprite is two triangles and MSAA renders their shared
         edge, which drew a faint dotted diagonal corner to corner across
         every card in that grid. Nothing in the source says "draw a line". */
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
      () => !!this.cfg?.lite,
      () => {
        this.restoredPending = true
      },
    )
    this.app.canvas.className = 'refract-eg-canvas'
    canvasParent.appendChild(this.app.canvas)
    this.app.stage.addChild(this.world)
    await loadFaces()
    if (this.destroyed) {
      this.app.destroy(true, { children: true, texture: true })
      return
    }
    this.onDemand.setLite(cfg.lite)
    this.remAt = rem(1)
    this.initialized = true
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
      pictures: this.thumbs.size,
      plates: this.plates.size,
      released: this.canvasRelease?.released ?? 0,
    }
  }

  usable(): boolean {
    return !this.destroyed && this.initialized && !this.contextLost() && !this.restoredPending
  }

  /* True once after the GPU gave back a lost context with lite's canvases
     already let go: every texture is empty, so they all go here and the grid
     relays out, which bakes them again. */
  takeRestored(): boolean {
    if (!this.restoredPending || this.destroyed) return false
    this.restoredPending = false
    this.tilt?.destroy()
    this.tilt = null
    this.tiltBox = ''
    this.dropAll()
    return true
  }

  /* The grid is going: keep this renderer for the next one of its kind. Its
     pictures and statics stay; what belonged to this grid's cards does not. */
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
    if (this.cfg?.lite) this.trimLater(keep)
    this.fading.clear()
    this.wantThumb.clear()
    this.fetchQ = []
    this.bakeQ = []
    this.plateQ = []
    parked = this
    putAside(this.held, () => this.destroy())
  }

  /* A kept renderer starting a new grid: back into the page, sized, and its
     textures dropped first if the theme or the text size changed while it
     waited (the card sizes are per card here, and rebuilt by the grid). */
  adopt(canvasParent: HTMLElement, viewW: number, viewH: number, cfg: CardConfig): void {
    this.cancelTrim()
    this.thumbsDrawn = 0
    /* The size and the theme are read before the canvas goes in and is
       sized: those two are writes, and a style read after them makes the
       browser work the page's style out on the spot. Nothing either read
       depends on them. */
    readRem()
    const themeMoved = this.refreshTheme(cfg)
    canvasParent.appendChild(this.app.canvas)
    this.app.renderer.resize(Math.max(1, viewW), Math.max(1, viewH))
    if (!themeMoved && rem(1) !== this.remAt) {
      this.tilt?.destroy()
      this.tilt = null
      this.tiltBox = ''
      this.dropAll()
    }
    this.remAt = rem(1)
    /* the tilt reads lite and reduced motion when it is made */
    if ((cfg.lite ? 'l' : '-') + (cfg.reducedMotion ? 'm' : '-') !== this.tiltFor) {
      this.tilt?.destroy()
      this.tilt = null
      this.tiltBox = ''
    }
    this.onDemand.markDirty()
  }

  /* The palette can change under us: the accent picker is a body-class flip
     that fires no React render. Returns true
     when something a texture depends on moved. */
  refreshTheme(cfg: CardConfig): boolean {
    const next = readTheme()
    const sig = themeSignature(next)
    this.cfg = cfg
    this.onDemand.setLite(cfg.lite)
    if (sig === this.themeSig) {
      this.theme = next
      return false
    }
    this.theme = next
    this.themeSig = sig
    /* The glare's clip is the card's own rounded rectangle, so the tilt
       carries a radius from the theme it was built under. A mode flip is a
       body class and no React render, so nothing else would rebuild it. */
    this.tilt?.destroy()
    this.tilt = null
    this.tiltBox = ''
    this.dropAll()
    return true
  }

  resizeView(w: number, h: number): void {
    if (this.destroyed) return
    this.app.renderer.resize(Math.max(1, w), Math.max(1, h))
    if (this.cfg?.lite) this.setCacheBudget(this.budgetW, this.budgetH)
    this.onDemand.markDirty()
  }

  /* A texture's backing canvas was redrawn in place (the hover preview, the
     scrubber), which the stage cannot see. Lite draws it on the next frame. */
  markDirty(): void {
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

  /* The canvas wrapper starts CANVAS_BLEED to the LEFT of the root so a
     leftmost card's drop shadow is not clipped square, so the world has to
     be pushed back by the same amount or every sprite lands one bleed to the
     left of the hit rect that is supposed to be over it. The hit rects are
     positioned in the root's own coordinates and looked perfectly correct
     while the pictures beneath them did not, which is the failure mode a
     geometry probe reading the DOM layer cannot see at all. */
  setScroll(y: number, bleed: number): void {
    this.world.x = bleed
    this.world.y = -y + bleed
    this.onDemand.markMoved()
  }

  createCard(
    d: Described,
    box: CardBox,
    x: number,
    y: number,
    selected: boolean,
    favourite: boolean,
  ): CardHandle {
    return new CardHandle(this, d, box, x, y, selected, favourite)
  }

  /* The tilt is a function of the card's drawn size, and on this grid that
     is not one number per page: `cardH` is the ROW's height, and a flex line
     whose tallest card is taller than the next line's stretches every card
     in it, so two cards on one page can differ by tens of pixels. At 390 on
     `/studios` that put a card built for one row's height under a pointer on
     another's and the drawn card came out 8.6px out at the corner, against
     0.03px at 1440 where every row happens to match.

     So the tilt is synchronised at the CLAIM rather than at the mount: the
     card about to be tilted names its own box, and a mount does nothing.
     `resize` is only reached when the pointer crosses to a card of a
     different height, which costs one render texture.

     `pad` is HOVER_PAD, not FRAME_PAD: the hover's two accent shadows reach
     108px past the card, and the tilt projects the PADDED box so the halo
     leans with the card the way a transformed `box-shadow` does.

     A NEW SIZE IS NOW A `resize`, WHICH IT COULD NOT BE BEFORE. The
     module's `resize` used to drop the mesh and the render texture and let
     the next `claim` rebuild them, and `build` ADDED a second glare sprite
     and a second clip mask to the same layer rather than replacing the
     first; Pixi hides a mask by clearing `includeInBuild` on it, and
     assigning the new mask put that flag back on the old one, so the
     discarded clip - a card-sized white rounded rectangle - started drawing
     itself. What that looked like was a SOLID WHITE CARD under the pointer,
     measured on `/studios` at 390 as 88.3 mean absolute difference in grey
     against the same card hovered on its own. This lane's answer was to
     destroy the tilt and build a new one; grid-tilt-2 fixed the module, so
     the answer is now the module's own `resize`, which costs one mesh and
     one render texture instead of those plus a fresh gradient ramp.

     It still matters here far more than on the performer grid, where a
     resize follows a zoom change and nothing is hovered. On these five
     surfaces row heights genuinely differ - `/studios` at 390 has six
     distinct ones over its first twelve rows - so every pointer move from a
     row to a taller one is a resize. */
  syncTilt(box: CardBox): void {
    const key = box.cardW.toFixed(2) + 'x' + box.cardH.toFixed(2)
    if (key === this.tiltBox) return
    this.tiltBox = key
    if (this.tilt) {
      this.tilt.resize(box.cardW, box.cardH)
      return
    }
    this.tiltFor = (this.cfg.lite ? 'l' : '-') + (this.cfg.reducedMotion ? 'm' : '-')
    this.tilt = createCardTilt({
      renderer: this.app.renderer,
      canvas: this.app.canvas as HTMLCanvasElement,
      world: this.world,
      cardW: box.cardW,
      cardH: box.cardH,
      pad: HOVER_PAD,
      radius: this.theme.radius,
      border: tiltBorder(this.kind),
      /* The theme builds no `.stash-tilt-glare` on an image card, so nor
         does this. */
      glare: this.kind !== 'image',
      lite: this.cfg.lite,
      reducedMotion: this.cfg.reducedMotion,
    })
    /* The drawn card's four corners and its glare, so a run can compare them
       against the theme's own `matrix3d` and `.stash-tilt-glare` at the same
       pointer position. Named for this bundle, not for the performer grid's,
       so a page carrying both reads the right one. Nothing in the grid reads
       it. */
    try {
      const w = window as unknown as Record<string, unknown>
      w.__refractEgTilt = (): unknown => ({
        stats: this.tilt?.stats() ?? null,
        card: this.tilt?.readout() ?? null,
      })
    } catch {
      /* a page that will not take a global is not a reason to fail */
    }
  }

  /* ── shared textures ───────────────────────────────────────────────── */

  /* `holed` is the frame of a card whose picture moves: the same frame with
     the picture's box cut out of it, because the picture is an element of
     the page UNDER the canvas (anim.ts) and the glass fill would otherwise
     lie over it. */
  frameTex(box: CardBox, headerTop: number, headerLeft: number, holed = false): Texture {
    const key = box.cardW.toFixed(2) + 'x' + box.cardH.toFixed(2) + (holed ? '|holed' : '')
    const hit = this.frames.get(key)
    if (hit) {
      hit.refs++
      return hit.tex
    }
    const tex = bakeFrame(
      this.kind,
      box.cardW,
      box.cardH,
      box.headerW,
      box.headerH,
      headerTop,
      headerLeft,
      this.theme,
      holed,
    )
    this.frames.set(key, { tex, refs: 1 })
    return tex
  }

  releaseFrame(box: CardBox, holed = false): void {
    const e = this.frames.get(box.cardW.toFixed(2) + 'x' + box.cardH.toFixed(2) + (holed ? '|holed' : ''))
    if (e) e.refs--
  }

  selectTex(box: CardBox): Texture {
    const key = box.cardW.toFixed(2) + 'x' + box.cardH.toFixed(2)
    let t = this.selects.get(key)
    if (!t) {
      t = bakeSelectFrame(box.cardW, box.cardH, this.theme)
      this.selects.set(key, t)
    }
    return t
  }

  hoverTex(box: CardBox): Texture | null {
    /* lite mode strips the hover glow outright (section 5) */
    if (this.cfg.lite) return null
    const key = box.cardW.toFixed(2) + 'x' + box.cardH.toFixed(2)
    let t = this.hovers.get(key)
    if (!t) {
      t = bakeHoverFrame(box.cardW, box.cardH, this.theme)
      this.hovers.set(key, t)
    }
    return t
  }

  /* The studio overlay's name form. Null when the name wraps to nothing,
     which is what the plate's early return used to mean. */
  studioNamePlate(name: string, cardW: number): StudioNamePlate | null {
    const key = name + '|' + cardW.toFixed(2)
    let p = this.names.get(key)
    if (p === undefined) {
      p = bakeStudioName(name, cardW)
      this.names.set(key, p)
    }
    return p
  }

  fade(h: CardHandle, on: boolean): void {
    if (on) this.fading.add(h)
    else this.fading.delete(h)
  }

  heartTex(on: boolean, size: number): Texture {
    if (on) {
      if (!this.heartOn) this.heartOn = bakeHeart(true, size, this.theme)
      return this.heartOn
    }
    if (!this.heartOff) this.heartOff = bakeHeart(false, size, this.theme)
    return this.heartOff
  }

  magnifyTex(size: number): Texture {
    if (!this.magnify) this.magnify = bakeMagnifier(size)
    return this.magnify
  }

  checkTex(on: boolean, size: number): Texture {
    if (on) {
      if (!this.checkOn) this.checkOn = bakeCheck(true, size, this.theme)
      return this.checkOn
    }
    if (!this.checkOff) this.checkOff = bakeCheck(false, size, this.theme)
    return this.checkOff
  }

  /** One texture per distinct rating value, because a page of 250 rated
      images is at most eleven different numbers. */
  bannerTex(text: string, size: number): Texture | null {
    const key = text + '@' + size.toFixed(1)
    if (this.banners.has(key)) return this.banners.get(key) ?? null
    const t = bakeBanner(this.kind, text, size, this.theme)
    this.banners.set(key, t)
    return t
  }

  /** Stash's own conversion, against Stash's own configured system, read
      live rather than cached so the one config fetch at registration cannot
      leave a banner showing a number from the defaults. */
  ratingLabel(rating100: number): string {
    return ratingText(rating100, ratingOptions() as RatingOptions)
  }

  /* ── budgeted pipeline ─────────────────────────────────────────────── */

  /* ONE FETCH QUEUE, TWO BAKES. A studio logo is another picture that
     arrives over the network and ends up as a card-sized texture, so it
     rides the same budget, the same refcounts and the same LRU as the
     thumbnails rather than opening a second uncapped pipeline beside them.
     The key says which bake it wants: a logo key starts with `logo|`. */
  private static isLogoKey(key: string): boolean {
    return key.startsWith('logo|')
  }

  requestThumb(src: string, key: string, handle: CardHandle): void {
    /* A picture already known to move: a video has no still to bake, and an
       animated image still has its first frame baked, which is what the card
       shows until its element has a frame of its own. */
    const moving = GridRenderer.isLogoKey(key) ? undefined : this.moving.get(src)
    if (moving) handle.receiveMoving(moving, src)
    if (moving === 'video') return
    const hit = this.thumbs.get(key)
    if (hit) {
      hit.refs++
      this.thumbs.delete(key)
      this.thumbs.set(key, hit) /* LRU touch */
      handle.receiveTexture(key, hit.tex, hit.extra)
      return
    }
    let set = this.wantThumb.get(key)
    if (!set) {
      set = new Set()
      this.wantThumb.set(key, set)
      this.fetchQ.push(key)
      this.srcOf.set(key, src)
    }
    set.add(handle)
  }

  private srcOf = new Map<string, string>()

  /* Tag pictures that move, by URL, and who is told when one is found
     (animated.ts, anim.ts). Kept with the renderer, so a card that comes
     back into view, or a page that comes back, does not ask again. */
  private moving = new Map<string, Moving>()
  movingSink: ((h: CardHandle) => void) | null = null

  /* The tag grid's picture load: one `fetch` instead of an `Image`, which
     gives the type and the bytes from the same single request. A still is
     decoded and baked as before; a video is not read at all, since the
     element that shows it fetches it itself. */
  private loadTagPicture(key: string, src: string, done: (pic: Picture | null) => void): void {
    fetch(src, { credentials: 'same-origin' })
      .then(async (res): Promise<Picture | null> => {
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const type = (res.headers.get('content-type') || '').toLowerCase()
        let moving: Moving | null = null
        let blob: Blob | null = null
        if (type.startsWith('video/')) {
          res.body?.cancel().catch(() => {})
          moving = 'video'
        } else if (mayAnimate(type)) {
          const bytes = new Uint8Array(await res.arrayBuffer())
          if (isAnimatedImage(bytes)) moving = 'image'
          blob = new Blob([bytes], { type })
        } else if (type.startsWith('image/svg')) {
          /* A bitmap cannot be made from an SVG, and Stash's page allows
             `data:` pictures and not `blob:` ones (svgSize.ts says more):
             an `<img>` of a data URL, and then the same sizing step as any
             other picture, whose own fetch the cache answers. */
          return await svgPicture(await res.blob(), src)
        } else {
          blob = await res.blob()
        }
        if (moving) {
          this.moving.set(src, moving)
          const set = this.wantThumb.get(key)
          if (set) for (const h of set) h.receiveMoving(moving, src)
        }
        /* Decoded off the main thread, like the `Image` it replaces, and
           with no URL to load: the page's own rules refuse `blob:`
           pictures. An animated picture decodes to its first frame. */
        return blob ? await createImageBitmap(blob) : null
      })
      .then(done, () => done(null))
  }

  cancelThumb(key: string, handle: CardHandle): void {
    this.wantThumb.get(key)?.delete(handle)
  }

  releaseThumb(key: string): void {
    const e = this.thumbs.get(key)
    if (e) e.refs--
  }

  /** One more hold on a picture already in the cache, or null when it is not
      there. The holder gives it back with releaseThumb. */
  retainThumb(key: string): Texture | null {
    const e = this.thumbs.get(key)
    if (!e) return null
    e.refs++
    return e.tex
  }

  /* A kept renderer holds only what was in view, in lite: the picture, logo
     and plate of each card on screen when the grid left (the performer
     grid's renderer.ts, keepOnly, says why). */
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
    for (const map of [this.thumbs, this.plates] as Map<string, Entry<unknown>>[]) {
      for (const [k, e] of map) {
        if (e.refs > 0 || keep.has(k)) continue
        e.tex.destroy(true)
        map.delete(k)
      }
    }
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

  /** Called once per frame by the controller, so the budget is per frame
      rather than per scroll event. */
  pump(): void {
    if (this.destroyed) return

    /* The tilt is the one thing here that draws rather than queues, and it
       draws exactly one card into one texture. Its own first line returns
       when no card is hovered, so a resting grid pays a function call for
       the whole feature. The overlay fades ride the same beat and cost
       nothing when the set is empty. */
    const now = performance.now()
    this.tilt?.frame(now)
    if (this.fading.size) {
      for (const h of this.fading) {
        if (!h.tickOverlay(now)) this.fading.delete(h)
      }
    }

    while (this.inflight < FETCH_MAX && this.fetchQ.length) {
      const key = this.fetchQ.shift()!
      const set = this.wantThumb.get(key)
      if (!set || set.size === 0) {
        this.wantThumb.delete(key)
        continue
      }
      const src = this.srcOf.get(key)
      if (!src) {
        this.wantThumb.delete(key)
        continue
      }
      this.inflight++
      /* A plain Image, not Pixi's loader: Stash's image URLs carry no
         extension, so `Assets.load` needs `loadParser: 'loadTextures'` named
         by hand. Loading the image ourselves sidesteps that, decodes off the
         main thread, and lets the whole fit happen on a 2D canvas where the
         rounding is a clip rather than a tessellated mask. */
      const done = (pic: Picture | null): void => {
        this.inflight--
        if (pic) this.bakeQ.push({ src: key, img: pic, url: src })
        else this.wantThumb.delete(key)
      }
      /* A tag picture can move, and only a fetch can say so: animated.ts. */
      if (this.kind === 'tag' && !GridRenderer.isLogoKey(key)) {
        this.loadTagPicture(key, src, done)
        continue
      }
      const img = new Image()
      img.decoding = 'async'
      /* An SVG with only a viewBox (a studio logo or tag picture uploaded
         that way) is handed on as a sized copy, or Firefox draws it
         squeezed: svgSize.ts. */
      img.onload = () => sizedPicture(img, src, done)
      img.onerror = () => done(null)
      img.src = src
    }

    const deadline = this.budget.start()
    let n = 0
    while (this.bakeQ.length && (n < THUMB_BAKES_PER_FRAME || performance.now() < deadline)) {
      const { src: key, img, url } = this.bakeQ.shift()!
      const set = this.wantThumb.get(key)
      this.wantThumb.delete(key)
      if (!set || set.size === 0) {
        freePicture(img)
        continue
      }
      n++
      const first = set.values().next().value as CardHandle
      const box = first.box
      let tex: Texture
      let extra = -1
      if (GridRenderer.isLogoKey(key) && img instanceof HTMLImageElement) {
        const b = studioLogoBox(box.cardW, img.naturalWidth, img.naturalHeight)
        tex = bakeStudioLogo(img, b.w, b.h)
      } else {
        /* A group cover is noted for the next list's shape, and one of
           its own (not Stash's film icon) may be drawn whole in its box. */
        const cover = this.kind === 'group' && !isDefaultCover(url)
        if (cover && img instanceof HTMLImageElement) noteCover(url, img.naturalWidth, img.naturalHeight)
        tex = bakeThumb(img, this.kind, box.headerW, box.headerH, this.theme.radiusSm, box.fitH, cover)
        /* Measured off the SOURCE rather than the baked texture: a Pixi
           texture cannot be read back cheaply, and the source is the same
           picture. It is the floor a preview frame is judged against. */
        extra = meanLuminance(img)
      }
      freePicture(img)
      this.thumbs.set(key, { tex, refs: set.size, extra })
      for (const h of set) h.receiveTexture(key, tex, extra)
      this.evict(this.thumbs)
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
      this.plates.set(key, { tex, refs: 1 })
      handle.receivePlate(tex)
      this.evict(this.plates)
    }
  }

  private evict(map: Map<string, Entry<unknown>>): void {
    if (map.size <= this.cacheMax) return
    for (const [k, e] of map) {
      if (map.size <= this.cacheMax) break
      if (e.refs <= 0) {
        e.tex.destroy(true)
        map.delete(k)
      }
    }
  }

  bakePlateFor(d: Described, box: CardBox): Texture {
    return bakePlate(this.kind, d, box.cardW, box.cardH, box.headerH, this.theme)
  }

  /** Texture memory scales with the square of the card, so the cache shrinks
      as the cards grow. Lite keeps what is mounted and two rows more
      (grid/src/liteMemory.ts), and lets the rest go now rather than at the
      next bake. */
  setCacheBudget(cardW: number, cardH = this.budgetH): void {
    this.budgetW = cardW
    this.budgetH = cardH
    const f = cardW / 273
    const max = Math.max(48, Math.min(150, Math.round(150 / (f * f))))
    this.cacheMax = this.cfg?.lite
      ? Math.min(max, liteCacheMax(this.app.screen.width, this.app.screen.height, cardW, cardH))
      : max
    this.evict(this.thumbs)
    this.evict(this.plates)
  }
  private budgetW = 273
  private budgetH = 410

  glassTextures(): number {
    return this.frames.size + this.selects.size + this.hovers.size
  }
  plateCount(): number {
    return this.plates.size
  }
  thumbCount(): number {
    return this.thumbs.size
  }

  /** Every card box changed, so every box-sized texture is the wrong shape. */
  dropBoxTextures(): void {
    for (const e of this.frames.values()) e.tex.destroy(true)
    this.frames.clear()
    for (const t of this.selects.values()) t.destroy(true)
    this.selects.clear()
    for (const t of this.hovers.values()) t.destroy(true)
    this.hovers.clear()
    for (const p of this.names.values()) p?.tex.destroy(true)
    this.names.clear()
    for (const e of this.plates.values()) e.tex.destroy(true)
    this.plates.clear()
    for (const e of this.thumbs.values()) e.tex.destroy(true)
    this.thumbs.clear()
    this.wantThumb.clear()
    this.srcOf.clear()
    this.fetchQ = []
    this.bakeQ = []
    this.plateQ = []
  }

  private dropAll(): void {
    this.dropBoxTextures()
    this.heartOn?.destroy(true)
    this.heartOff?.destroy(true)
    this.heartOn = null
    this.heartOff = null
    this.checkOn?.destroy(true)
    this.checkOff?.destroy(true)
    this.checkOn = null
    this.checkOff = null
    this.magnify?.destroy(true)
    this.magnify = null
    for (const t of this.banners.values()) t?.destroy(true)
    this.banners.clear()
  }

  /** Everything that left the page gives its GPU memory back now, rather
      than waiting for the cache to overflow. */
  releaseUnreferenced(): void {
    for (const map of [this.thumbs, this.plates]) {
      for (const [k, e] of map) {
        if (e.refs <= 0) {
          e.tex.destroy(true)
          map.delete(k)
        }
      }
    }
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
    this.fading.clear()
    this.dropAll()
    try {
      this.app.destroy(true, { children: true, texture: true })
    } catch {
      /* an application that never finished init has nothing to destroy */
    }
  }
}

/* ── per-card handle ───────────────────────────────────────────────────
   Owns the sprite stack for one card. The DOM never animates: the hit rects
   stay put and the canvas does the moving. */
export class CardHandle {
  container = new Container()
  box: CardBox
  private r: GridRenderer
  private d: Described
  private thumb: Sprite
  private frame: Sprite
  private plate: Sprite
  private heart: Sprite | null = null
  private check: Sprite | null = null
  private selection: Sprite | null = null
  private hover: Sprite | null = null
  private thumbMask: Graphics | null = null
  private preview: Container | null = null
  private previewMask: Graphics | null = null
  /* The band's own object while a scrub is live, held so a card destroyed
     mid-scrub can say it has gone rather than leaving the layer holding a
     destroyed container. */
  private scrubBar: Container | null = null
  private logo: Sprite | null = null
  /* The studio overlay, whichever form this card draws: the name's sprite or
     the logo's. Exactly one is ever set, and the hover fade is the same ramp
     for both, which is the whole reason the name left the plate. */
  private overlay: Sprite | null = null
  /* THE RATING BANNER FADES ON HOVER TOO, and it is the same fade.

     `GridCard/styles.scss` at the released tag v0.31.1:

       .rating-banner { transition: opacity 0.5s }
       &:hover, &:active { .rating-banner, .studio-overlay { opacity: 0 } }

     One rule, two elements, and nothing in `css/` overrides it: measured on
     the live card, a rated studio's banner reports computed `opacity` 1 at
     rest and 0 while hovered. The canvas drew the banner and kept drawing
     it. The banner is already a sprite, so it needs the ramp and nothing
     else.

     The two differ only in where they rest - the overlay at 0.75, the
     banner at 1 - so the clock below is NORMALISED: one 1-to-0 factor for
     the card, multiplied by each sprite's own resting alpha. The overlay's
     numbers are unchanged by that change of units (0.75 * (1 - e) is what
     it computed before), which is what let the existing measurements stand.
     A transition RETARGETS: a pointer that leaves mid-fade starts a fresh
     half second from the alpha it had rather than rewinding. */
  private banner: Sprite | null = null
  /* THE LIGHTBOX CONTROL'S GLYPH, on an image card only. It fades the other
     way from the overlay and the banner (0 to 1 on hover, not 1 to 0) over
     its own shorter transition, so it gets its own clock rather than sharing
     theirs. See spec.ts's `magnifyPlacement` for where it sits and why that
     is not where the DOM draws it. */
  private mag: Sprite | null = null
  private magFrom = 0
  private magTo = 0
  private magT0 = 0
  private magDur = 0
  private fadeFrom = 1
  private fadeTo = 1
  private fadeT0 = 0
  private fadeDur = 0
  private headerRect: { x: number; y: number; w: number; h: number }
  private thumbKey: string | null = null
  private logoKey: string | null = null
  private logoAcquired = false
  private thumbAcquired = false
  /* The picture of the card this one replaced (holdThumb), shown until its
     own lands, and the cache key it is held under. */
  private heldThumb: string | null = null
  /* describedSignature of this card's subject, and the plate key made from
     it, worked out once: the item is not changed under a live card, and the
     key a plate is released under has to be the key it was taken under. */
  private sigMemo: string | null = null
  private plateKeyMemo: string | null = null
  /** How bright this card's own picture is, 0 to 255, or -1 while none has
      landed. The hover preview measures its frames against it. */
  coverLum = -1
  private plateAcquired = false
  private frameAcquired = false
  private dead = false
  private hovered = false
  private selected: boolean
  /* Our own favourite state, never the prop's: Stash's records come out of
     Apollo's cache and the cache FREEZES them. Writing `o.favorite = next`
     throws "Cannot assign to read only property", inside a click handler,
     before the mutation is ever sent - which is inert and silent, and is the
     bug the performer grid found only when a real click was made. */
  private fav: boolean
  private cx: number
  private cy: number

  constructor(
    r: GridRenderer,
    d: Described,
    box: CardBox,
    x: number,
    y: number,
    selected: boolean,
    favourite: boolean,
  ) {
    this.r = r
    this.d = d
    this.box = box
    this.selected = selected
    this.fav = favourite
    this.cx = x + box.cardW / 2
    this.cy = y + box.cardH / 2
    this.container.pivot.set(box.cardW / 2, box.cardH / 2)
    this.container.position.set(this.cx, this.cy)

    const m = measureCard(r.kind, d, box.cardW, box.headerH)
    this.headerRect = { x: m.headerLeft, y: m.headerTop, w: box.headerW, h: box.headerH }

    const frame = new Sprite(r.frameTex(box, m.headerTop, m.headerLeft))
    this.frame = frame
    this.frameAcquired = true
    frame.position.set(-FRAME_PAD, -FRAME_PAD)
    /* R3. The texture's OWN extent, not the nominal box: a bitmap is whole
       device pixels and the box is not, so asking the sprite for the box
       stretched the frame by that remainder and smeared the right rim. */
    const fs = frameSize(box.cardW, box.cardH)
    frame.setSize(fs.w, fs.h)
    this.container.addChild(frame)

    this.thumb = new Sprite()
    this.thumb.visible = false
    this.thumb.position.set(m.headerLeft, m.headerTop)
    this.container.addChild(this.thumb)

    this.plate = new Sprite()
    this.plate.visible = false
    this.container.addChild(this.plate)

    /* The rating banner, per card, on all four types that carry a rating.
       A rated subject used to hand the whole page back to Stash's DOM
       cards; then gallery and group drew nothing and said so in the
       console. Both are drawn now, measured on a fixture that has a rated
       instance of each (see spec.ts). Tags carry no rating at all. */
    if (d.rating !== null) {
      const bs = bannerSprite(r.kind, m.headerLeft, m.headerTop)
      const tex = r.bannerTex(r.ratingLabel(d.rating), bs.size)
      if (tex) {
        const sp = new Sprite(tex)
        sp.position.set(bs.x, bs.y)
        sp.setSize(bs.size + bs.pad * 2, bs.size + bs.pad * 2)
        this.container.addChild(sp)
        this.banner = sp
      }
    }

    const cs = checkSprite(r.kind)
    const checkbox = new Sprite(r.checkTex(selected, cs.size))
    checkbox.position.set(cs.x, cs.y)
    checkbox.setSize(cs.size + cs.pad * 2, cs.size + cs.pad * 2)
    /* 6.19: invisible until the card is hovered or it is checked. */
    checkbox.visible = selected
    this.container.addChild(checkbox)
    this.check = checkbox

    const hp = heartPlacement(r.kind, box.cardW)
    /* No heart at all with the Favourite hearts switch off; setFav and
       setHover already step round a card that has none. */
    if (hp && d.favourite !== null && !r.cfg.hideHearts) {
      const heart = new Sprite(r.heartTex(favourite, hp.size))
      heart.anchor.set(0.5)
      heart.position.set(hp.cx, hp.cy)
      heart.setSize(hp.size + 14, hp.size + 14)
      /* Refract keeps the heart hidden until the card is hovered, and shows
         it always once it is set. */
      heart.visible = favourite
      this.container.addChild(heart)
      this.heart = heart
    }

    /* THE LIGHTBOX CONTROL. Above the picture and above a playing preview,
       which is what the DOM does: `.preview-button` is the LAST child of
       `.image-card-preview` and the `<video>` the first. Below the plate,
       the studio overlay, the rating banner and the checkbox, none of which
       it overlaps anyway - it is centred on the picture and they are at its
       corners or under it. */
    if (r.kind === 'image') {
      const mp = magnifyPlacement(box.headerW, box.fitH)
      const sp = new Sprite(r.magnifyTex(mp.size))
      sp.position.set(m.headerLeft + mp.x - MAG_PAD, m.headerTop + mp.y - MAG_PAD)
      sp.setSize(mp.size + MAG_PAD * 2, mp.size + MAG_PAD * 2)
      sp.alpha = 0
      sp.visible = false
      this.container.addChild(sp)
      this.mag = sp
    }

    this.syncSelection()

    if (d.imageUrl) {
      this.thumbKey =
        d.imageUrl +
        '|' +
        box.headerW.toFixed(1) +
        'x' +
        box.headerH.toFixed(1) +
        '/' +
        box.fitH.toFixed(1)
      r.requestThumb(d.imageUrl, this.thumbKey, this)
    }
    /* THE STUDIO OVERLAY'S LOGO FORM. The name form is text and is baked
       into the plate; a logo is a picture that arrives over the network, so
       it is its own texture keyed by the URL and the card's width - the box
       is a function of both - and its own sprite at the container's group
       alpha. The sprite is created when the texture lands, because a Pixi
       sprite's size is a scale against whatever texture it holds at that
       moment and one sized before its picture arrives draws at nothing. */
    if (d.studioLogo) {
      this.logoKey = 'logo|' + d.studioLogo + '|' + box.cardW.toFixed(1)
      r.requestThumb(d.studioLogo, this.logoKey, this)
    }
    /* THE NAME FORM, no longer part of the plate. It is text and could be
       baked with the rest of the card, and was; what it could not do there
       is fade on hover without taking the title and the count row with it.
       Its own texture, cached across the cards that share a studio, and its
       own sprite directly above the picture, which is where `z-index: 8`
       puts it: over the cover and over a playing preview. */
    if (d.studio) {
      const np = r.studioNamePlate(d.studio, box.cardW)
      if (np) {
        const sp = new Sprite(np.tex)
        sp.position.set(np.x, np.y)
        sp.setSize(np.w, np.h)
        sp.alpha = OVERLAY_ALPHA
        this.container.addChildAt(sp, this.container.getChildIndex(this.thumb) + 1)
        this.overlay = sp
      }
    }
    r.requestPlate(this)
    r.world.addChild(this.container)
  }

  id(): string {
    return this.d.id
  }

  /* The plate is a function of the subject AND of the box it is drawn in, so
     the key carries both or a zoom change would serve a stale texture out of
     the cache. */
  /** The pictures and plate this card holds in the caches (`park`'s `keep`). */
  cacheKeys(): string[] {
    const out = [this.plateKey()]
    if (this.thumbKey) out.push(this.thumbKey)
    if (this.heldThumb) out.push(this.heldThumb)
    if (this.logoKey) out.push(this.logoKey)
    return out
  }

  get signature(): string {
    return (this.sigMemo ??= describedSignature(this.d))
  }

  /* THE KEY CARRIES WHAT THE PLATE IS DRAWN FROM, not only whose it is. The
     id and the box alone served a stale plate to a card remade with new data
     (a new name, a count, a rating) from the cache, once a new list no
     longer emptied the caches first (grid.ts, redescribe). */
  plateKey(): string {
    return (this.plateKeyMemo ??=
      this.d.id + '|' + this.box.cardW.toFixed(2) + 'x' + this.box.cardH.toFixed(2) + '|' + hashOf(this.signature))
  }

  /* A CARD MADE AGAIN FROM NEW DATA (grid.ts, refreshCard) shows the card it
     replaced's picture until its own lands. Stash puts the update time on a
     picture's address, so the heart on a card, which writes the item, gives
     the remade card a picture address that is not in the cache yet: without
     this the card went dark for as long as the fetch took. */
  holdThumb(from: CardHandle): void {
    if (this.dead || this.thumbAcquired || this.heldThumb || !this.thumbKey) return
    const key = from.thumbAcquired ? from.thumbKey : from.heldThumb
    if (!key) return
    const tex = this.r.retainThumb(key)
    if (!tex) return
    this.heldThumb = key
    showPic(this.thumb, tex, this.hovered, this.r.app.renderer)
    this.thumb.visible = !this.holed
    if (from.coverLum >= 0) this.coverLum = from.coverLum
    this.zoomPicture(this.hovered)
  }

  /* The pointer is off the card and the tilt's reset has let it go. */
  get settled(): boolean {
    const tilt = this.r.tilt
    return !this.hovered && !(tilt && tilt.holds(this.container))
  }

  /** A picture is on the card, its own or one held (holdThumb). */
  get pictureShown(): boolean {
    return this.thumbAcquired || this.heldThumb !== null
  }

  isDead(): boolean {
    return this.dead
  }

  bakeOwnPlate(): Texture {
    this.plateAcquired = true
    return this.r.bakePlateFor(this.d, this.box)
  }

  /* One door for both pictures a card asks for, so the renderer's queue does
     not have to know which sprite a key belongs to. */
  receiveTexture(key: string, tex: Texture, extra?: number): void {
    if (key === this.logoKey) this.receiveLogo(tex)
    else this.receiveThumb(tex, extra)
  }

  receiveThumb(tex: Texture, lum?: number): void {
    if (this.dead) {
      if (this.thumbKey) this.r.releaseThumb(this.thumbKey)
      return
    }
    this.thumbAcquired = true
    this.r.thumbsDrawn++
    showPic(this.thumb, tex, this.hovered, this.r.app.renderer)
    this.thumb.visible = !this.holed
    if (this.heldThumb) {
      this.r.releaseThumb(this.heldThumb)
      this.heldThumb = null
    }
    if (typeof lum === 'number') this.coverLum = lum
    this.zoomPicture(this.hovered)
  }

  /* ── a picture that moves (animated.ts, anim.ts) ─────────────────── */

  /** what moves in this card's picture and where it comes from, once known */
  moving: { kind: Moving; src: string } | null = null
  /* true while the element under the canvas is showing: the frame has the
     hole and the still is not drawn over it */
  private holed = false

  receiveMoving(kind: Moving, src: string): void {
    if (this.dead || this.moving) return
    this.moving = { kind, src }
    this.r.movingSink?.(this)
  }

  /* The element has its first frame (on) or has failed (off). */
  showMoving(on: boolean): void {
    if (this.dead || on === this.holed) return
    const h = this.headerRect
    this.frame.texture = this.r.frameTex(this.box, h.y, h.x, on)
    this.r.releaseFrame(this.box, this.holed)
    this.holed = on
    this.thumb.visible = !on && (this.thumbAcquired || this.heldThumb !== null)
  }

  /** The picture's box in the grid's own coordinates, its corner radius,
      and the card's centre, which every hover transform is about. */
  movingBox(): { x: number; y: number; w: number; h: number; radius: number; cx: number; cy: number } {
    const h = this.headerRect
    return {
      x: this.cx - this.box.cardW / 2 + h.x,
      y: this.cy - this.box.cardH / 2 + h.y,
      w: h.w,
      h: h.h,
      radius: this.r.theme.radiusSm,
      cx: this.cx,
      cy: this.cy,
    }
  }

  /** How the card is drawn right now, for the element under it to follow:
      the picture's own hover zoom, the card's hover scale, and while the
      tilt holds the card, the four corners of the drawn card in the grid's
      coordinates (top-left, top-right, bottom-right, bottom-left). */
  movingPose(): { zoom: boolean; scale: number; corners: number[] | null } {
    const tilt = this.r.tilt
    if (tilt && tilt.holds(this.container)) {
      const w = this.r.world
      const ro = tilt.readout({ x: -w.x, y: -w.y })
      if (ro) {
        const c = ro.corners
        return {
          zoom: this.hovered,
          scale: 1,
          corners: [c[0][0], c[0][1], c[1][0], c[1][1], c[2][0], c[2][1], c[3][0], c[3][1]],
        }
      }
    }
    return {
      zoom: this.hovered,
      scale: this.hovered && !this.r.cfg.lite ? HOVER_SCALE : 1,
      corners: null,
    }
  }

  private receiveLogo(tex: Texture): void {
    if (this.dead) {
      if (this.logoKey) this.r.releaseThumb(this.logoKey)
      return
    }
    this.logoAcquired = true
    if (this.logo) {
      showPic(this.logo, tex, this.hovered, this.r.app.renderer)
      return
    }
    /* The baked texture carries the BOX's own aspect (the bake fills a
       canvas of exactly the box's size), and the box is always
       OVERLAY_LOGO_H tall, so re-deriving the box from the texture is exact
       and does not need the source's natural size carried through the
       queue. */
    const b = studioLogoBox(this.box.cardW, tex.width, tex.height)
    const sp = new Sprite()
    showPic(sp, tex, this.hovered, this.r.app.renderer)
    sp.position.set(b.x, b.y)
    /* AFTER the texture, always. */
    sp.setSize(b.w, b.h)
    /* `.studio-overlay`'s own `opacity: 0.75` is a group alpha over the
       whole overlay, and for the logo form the group is one picture. */
    /* Whatever the hover fade has got to, not the resting 0.75: a logo that
       lands while its card is already hovered must arrive faded. */
    sp.alpha = this.fadeK(performance.now()) * OVERLAY_ALPHA
    /* Directly above the card's picture, which is where Stash puts it:
       `z-index: 8` inside the card, over the cover and under nothing this
       grid draws in that corner. */
    this.container.addChildAt(sp, this.container.getChildIndex(this.thumb) + 1)
    this.logo = sp
    this.overlay = sp
    if (this.fadeDur > 0) this.r.fade(this, true)
  }

  /* The hover preview's own layer, above the card's picture and below the
     plate, which is where Stash's own <video> sits: under the chin, the
     pills and the banner. The layer belongs to PreviewLayer, which removes
     it. */
  insertPreview(layer: Container): void {
    if (this.dead) {
      layer.destroy({ children: true })
      return
    }
    this.container.addChildAt(layer, this.container.getChildIndex(this.thumb) + 1)
    this.preview = layer
    /* The preview IS the card's picture while it plays, so it takes the
       picture's own hover zoom and the picture's own clip. Applying it here
       rather than waiting for the next hover event is what keeps a clip that
       lands DURING a hover from drawing at the resting size over a card that
       has already grown. */
    this.placePicture(this.preview, this.hovered)
  }

  /* THE COVER SCRUBBER'S BAND AND MARKER, which are NOT part of the
     picture and may not be put inside the preview layer.

     Measured, after putting them there first: on the DOM card the
     `.hover-scrubber` is a SIBLING of the `<img>` inside
     `.gallery-card-cover`, so it takes the CARD's hover scale and not the
     picture's extra one, and nothing clips it. Inside the preview layer it
     took F9's compound zoom and the picture's own rounded mask, and the
     mask ate 3.74px of a 5px marker: a pixel scan of the drawn strip found
     the marker's red signature on two rows where the DOM's was on five.

     So it is its own Graphics on the card's container, in card
     coordinates, above everything else, which is where `z-index: 7` puts
     the DOM's. The 20px window's `overflow: hidden` is drawn rather than
     masked; see `scrub.ts`. */
  insertScrubBar(g: Container): void {
    if (this.dead) {
      g.destroy({ children: true })
      return
    }
    g.position.set(this.headerRect.x, this.headerRect.y)
    this.container.addChild(g)
    this.scrubBar = g
  }

  /** The band is going away; the caller destroys it. */
  removeScrubBar(): void {
    this.scrubBar = null
  }

  /** Whether a band is attached to this card, for the harness. */
  hasScrubBar(): boolean {
    return !!this.scrubBar && !this.scrubBar.destroyed
  }

  /** The preview layer is going away; the caller destroys it. */
  removePreview(): void {
    this.preview = null
    if (this.previewMask) {
      this.previewMask.destroy()
      this.previewMask = null
    }
  }

  /* One placement for the two things that draw the card's picture: the still
     and, while it plays, the preview. F9's compound zoom and the header
     box's `overflow: hidden` apply to both, and a mask cannot be shared
     between two display objects, so each gets its own. */
  private placePicture(target: Sprite | Container, on: boolean): void {
    const h = this.headerRect
    const s = on ? HOVER_SCALE : 1
    const w = h.w * s
    const ht = h.h * s
    if (target === this.thumb) {
      this.thumb.setSize(w, ht)
    } else {
      target.scale.set(s)
    }
    target.position.set(h.x - (h.w * (s - 1)) / 2, h.y - (h.h * (s - 1)) / 2)
    if (on) {
      const g = new Graphics()
      g.roundRect(h.x, h.y, h.w, h.h, this.r.theme.radiusSm)
      g.fill(0xffffff)
      this.container.addChild(g)
      target.mask = g
      if (target === this.thumb) {
        this.thumbMask?.destroy()
        this.thumbMask = g
      } else {
        this.previewMask?.destroy()
        this.previewMask = g
      }
    } else {
      target.mask = null
      if (target === this.thumb) {
        this.thumbMask?.destroy()
        this.thumbMask = null
      } else {
        this.previewMask?.destroy()
        this.previewMask = null
      }
    }
  }

  receivePlate(tex: Texture): void {
    if (this.dead) {
      this.r.releasePlate(this.plateKey())
      return
    }
    this.plateAcquired = true
    this.plate.texture = tex
    this.plate.setSize(this.box.cardW, this.box.cardH)
    this.plate.visible = true
  }

  setFav(on: boolean): void {
    if (this.dead || !this.heart) return
    this.fav = on
    const hp = heartPlacement(this.r.kind, this.box.cardW)!
    this.heart.texture = this.r.heartTex(on, hp.size)
    this.heart.visible = on || this.hovered
  }

  setSelected(on: boolean): void {
    if (this.dead || this.selected === on) return
    this.selected = on
    this.syncSelection()
    if (this.check) {
      const cs = checkSprite(this.r.kind)
      this.check.texture = this.r.checkTex(on, cs.size)
      this.check.visible = on || this.hovered
    }
  }

  private syncSelection(): void {
    if (this.selected && !this.selection) {
      const sp = new Sprite(this.r.selectTex(this.box))
      sp.setSize(this.box.cardW, this.box.cardH)
      this.container.addChild(sp)
      this.selection = sp
    } else if (!this.selected && this.selection) {
      this.selection.destroy()
      this.selection = null
    }
  }

  /* What the theme actually does to a hovered card, measured rather than
     quoted. `03_cards.css:118` scales it 1.04 about its own centre and warms
     the rim; that is all of the geometry. It does NOT lift it: the DOM
     card's centre stays put through a hover (resting centre 153.60, 285.09;
     hovered 153.56, 285.39, the third of a pixel being the tilt's
     perspective). This drew a 2px lift for three review rounds on the
     strength of 6.1's prose, which describes the card family and not this
     rule, and the card sat 2.4px high against the DOM's.

     Two conditions, both measured on the live page rather than reasoned
     from the sheets:

     - LITE replaces the transform with `transform: none` (`15_lite.css:69`),
       so the card neither scales nor moves. The DOM card measured
       [17.03, 142.14, 273.19, 285.89] hovered under `refract-lite`, which is
       its resting rect exactly.
     - REDUCED MOTION strips neither. No rule anywhere takes the transform
       off `.grid-card:hover`, so a hovered card still scales 1.04 for a user
       who asked for less motion, and the canvas now says the same thing. The
       disagreement is real and it is the theme's to settle; drawing
       something the CSS does not is not this file's way to raise it.

     The PICTURE's own zoom follows the same rule for the same reason: the
     DOM's `.studio-card:hover .studio-card-image` reports `matrix(1.04)`
     under lite and under reduced motion alike, so it is not gated here
     either.

     THE 3D TILT AND ITS GLARE ARE DRAWN NOW, by the shared module every
     canvas grid takes: `initCardTilts` binds `cardTiltBind` to `.grid-card`,
     which is the class Stash puts on all five of these types, so the theme's
     own card leans into the pointer and sweeps a glare across itself. The
     module refuses the claim in lite mode and under reduced motion, exactly
     where the theme binds no tilt at all, and it OWNS THE HOVER SCALE while
     it holds the card, which is why the scale goes through
     `applyTransform` rather than being written here. */
  /* The card's picture and logo, shown again the way the page allows
     (pics.ts): for the hover, which unblurs them under SFW Switch, and when
     SFW or Image Blackout is turned on or off. */
  syncPics(): void {
    if (this.dead) return
    const rr = this.r.app.renderer
    if (this.pictureShown) syncPic(this.thumb, this.hovered, rr)
    if (this.logo && this.logoAcquired) syncPic(this.logo, this.hovered, rr)
    this.r.markDirty()
  }

  setHover(on: boolean): void {
    if (this.dead || this.hovered === on) return
    this.hovered = on
    if (!picsPlain()) this.syncPics()
    if (this.heart) this.heart.visible = this.fav || on
    if (this.check) this.check.visible = this.selected || on
    this.zoomPicture(on)
    this.fadeChrome(on)
    this.fadeMagnifier(on)
    if (on) {
      const tex = this.r.hoverTex(this.box)
      if (tex && !this.hover) {
        const sp = new Sprite(tex)
        /* R4. The hover texture is padded now, because the two accent
           shadows with spread reach 108px past the card and a card-sized
           bitmap threw every pixel of them away. */
        const hs = hoverSize(this.box.cardW, this.box.cardH)
        sp.position.set(-HOVER_PAD, -HOVER_PAD)
        sp.setSize(hs.w, hs.h)
        this.container.addChildAt(sp, this.container.children.length)
        this.hover = sp
      }
      this.r.syncTilt(this.box)
      this.r.tilt?.claim(this.container)
      this.container.zIndex = 1
    } else {
      this.hover?.destroy()
      this.hover = null
      this.r.tilt?.release(this.container)
      this.container.zIndex = 0
    }
    this.applyTransform()
  }

  /* One place writes the container's transform, because two would race: the
     tilt's own projection carries the position, the 1.04 hover scale and the
     perspective divide together, and the divide happens AFTER the scale, so
     a 1.04 applied here as well would be neither doubled nor right. While
     the tilt holds this card it is told where the card rests and nothing
     else; when it does not - lite, reduced motion, or a card it has let go
     of - this writes the scale itself, exactly as it did before.

     `release` does not hand the card back at once: the theme eases a leaving
     card down over 400ms and so does the module, so `holds` stays true
     through the reset and the container's own scale is restored by the
     module when it finally lets go. */
  private applyTransform(): void {
    const tilt = this.r.tilt
    if (tilt && tilt.holds(this.container)) {
      tilt.setBase(this.container, this.cx, this.cy, 1)
      return
    }
    this.container.position.set(this.cx, this.cy)
    this.container.scale.set(this.hovered && !this.r.cfg.lite ? HOVER_SCALE : 1)
  }

  /* THE STUDIO OVERLAY'S HOVER FADE. `.grid-card:hover .studio-overlay`
     is `opacity: 0` under `transition: opacity 0.5s`, and a transition
     retargets: a pointer that leaves halfway through starts a fresh half
     second from the alpha it had rather than rewinding to 0.75. */
  private fadeChrome(on: boolean): void {
    if (!this.overlay && !this.banner) return
    const now = performance.now()
    this.fadeFrom = this.fadeK(now)
    this.fadeTo = on ? 0 : 1
    this.fadeT0 = now
    this.fadeDur = OVERLAY_FADE_MS
    this.r.fade(this, true)
  }

  /* THE LIGHTBOX GLYPH'S OWN RAMP. `opacity: 0` at rest, 1 while the card is
     hovered, `transition: opacity 0.22s`, and nothing at all while a
     selection is running because Stash's own card has no `.preview-button`
     then. Retargets the way the other ramp does: a pointer that leaves
     mid-fade starts a fresh 0.22s from the alpha it had. */
  private fadeMagnifier(on: boolean): void {
    const sp = this.mag
    if (!sp || sp.destroyed) return
    const want = on && !this.r.selecting ? 1 : 0
    const now = performance.now()
    this.magFrom = this.magK(now)
    this.magTo = want
    this.magT0 = now
    this.magDur = MAGNIFY_FADE_MS
    if (want > 0) sp.visible = true
    this.r.fade(this, true)
  }

  /* THE DRAWN GLYPH'S OWN BOX, for the harness. There is nothing to inspect
     in a canvas, and "is the lightbox glyph where the DOM's is" is otherwise
     unanswerable from a probe (10.1). Card-local coordinates, the GLYPH's
     box rather than the padded bitmap's, and the alpha it is drawn at. */
  magBox(): { x: number; y: number; w: number; h: number; alpha: number } | null {
    const sp = this.mag
    if (!sp || sp.destroyed) return null
    return {
      x: +(sp.x + MAG_PAD).toFixed(2),
      y: +(sp.y + MAG_PAD).toFixed(2),
      w: +(sp.width - MAG_PAD * 2).toFixed(2),
      h: +(sp.height - MAG_PAD * 2).toFixed(2),
      alpha: +sp.alpha.toFixed(3),
    }
  }

  /** The selection started or ended while the pointer was where it was, so
      the glyph appears or goes without a pointer event to hang it on. */
  syncMagnifier(): void {
    if (!this.mag) return
    this.fadeMagnifier(this.hovered)
  }

  private magK(now: number): number {
    if (this.magDur <= 0) return this.magTo
    const k = (now - this.magT0) / this.magDur
    if (k >= 1) return this.magTo
    return this.magFrom + (this.magTo - this.magFrom) * easeInOut(k)
  }

  /** How much of its own resting opacity the card's chrome is showing, 1 to
      0. `easeInOut` is the curve a CSS transition with no timing function
      named uses, which is `ease`. */
  private fadeK(now: number): number {
    if (this.fadeDur <= 0) return this.fadeTo
    const k = (now - this.fadeT0) / this.fadeDur
    if (k >= 1) return this.fadeTo
    return this.fadeFrom + (this.fadeTo - this.fadeFrom) * easeInOut(k)
  }

  /** The renderer's per-frame call while this card's chrome is ramping.
      Returns false when it has settled and the card can leave the set. */
  tickOverlay(now: number): boolean {
    if (this.dead) return false
    let more = false
    const mg = this.mag && !this.mag.destroyed ? this.mag : null
    if (mg) {
      const mk = this.magK(now)
      mg.alpha = mk
      mg.visible = mk > 0
      if (this.magDur > 0 && now - this.magT0 < this.magDur) more = true
      else this.magDur = 0
    }
    const ov = this.overlay && !this.overlay.destroyed ? this.overlay : null
    const bn = this.banner && !this.banner.destroyed ? this.banner : null
    if (!ov && !bn) return more
    const k = this.fadeK(now)
    /* Each sprite against its OWN resting opacity: the studio overlay rests
       at `.studio-overlay`'s 0.75, the rating banner at the 1 nothing sets
       it away from. */
    if (ov) ov.alpha = k * OVERLAY_ALPHA
    if (bn) bn.alpha = k
    if (this.fadeDur <= 0 || now - this.fadeT0 >= this.fadeDur) {
      this.fadeDur = 0
      return more
    }
    return true
  }

  /* F9. Refract's DOM card compounds two scales on hover: `scale(1.04)` on
     the card and a second `transform: scale(1.04)` on the picture inside it,
     so a mark on the artwork grows 1.084 while the card grows 1.04. Measured
     on a studio wordmark: rest 191/192, hover DOM 207 against the canvas's
     198. The picture's own zoom is this, and the DOM clips it to the header
     box (`overflow: hidden`), so the sprite takes a mask for as long as it is
     scaled. One card is hovered at a time, so it is one mask. */
  private zoomPicture(on: boolean): void {
    this.placePicture(this.thumb, on)
    if (this.preview && !this.preview.destroyed) this.placePicture(this.preview, on)
  }

  destroy(): void {
    this.dead = true
    /* A card can scroll out of the grid, or be relaid out, while the pointer
       is still on it or while its reset is still running: the tilt holds the
       container and has to let go before it is destroyed underneath. */
    this.r.tilt?.forget(this.container)
    this.r.fade(this, false)
    this.overlay = null
    this.banner = null
    this.mag = null
    if (this.thumbMask) {
      this.thumb.mask = null
      this.thumbMask = null
    }
    if (this.preview) {
      this.preview.mask = null
      this.preview = null
      this.previewMask = null
    }
    this.scrubBar = null
    if (this.thumbKey) {
      if (this.thumbAcquired) this.r.releaseThumb(this.thumbKey)
      else this.r.cancelThumb(this.thumbKey, this)
    }
    /* given back, but still named, for a card that replaces this one
       before its own picture landed (holdThumb) */
    if (this.heldThumb) this.r.releaseThumb(this.heldThumb)
    if (this.logoKey) {
      if (this.logoAcquired) this.r.releaseThumb(this.logoKey)
      else this.r.cancelThumb(this.logoKey, this)
    }
    if (this.plateAcquired) this.r.releasePlate(this.plateKey())
    if (this.frameAcquired) this.r.releaseFrame(this.box, this.holed)
    this.container.destroy({ children: true })
  }
}
