import { Application, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js'
import {
  bakeHeart,
  bakePlate,
  bakeTwinkleHearts,
  heartBox,
  readRem as readPlateRem,
  HEART_RIGHT,
  HEART_SIZE,
  HEART_TOP,
  type PlateHit,
} from '../../grid/src/plate'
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
import {
  avatarRects,
  bakeScenePlate,
  PLATE_SCALE,
  readRem as readSceneRem,
  studioRect,
} from './scene-plate'
import type { FrontConfig, RowKind } from './settings'
import type { PerformerSubject, SceneSubject } from './subject'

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

const FETCH_MAX = 8
const BAKES_PER_FRAME = 3
const TAU = Math.PI * 2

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

export class RowRenderer {
  app = new Application()
  world = new Container()

  cfg!: FrontConfig
  kind: RowKind = 'scene'
  accent: RGB = [249, 115, 22]
  accentBright: RGB = [255, 255, 255]
  cardW = 0
  cardH = 0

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

  private destroyed = false
  /* Only a context we actually took is a context we give back. */
  private tookContext = false
  /* And only a row that HELD one frees one when it goes; the budget's
     retry needs to tell those two apart. */
  private everTook = false
  thumbsDrawn = 0

  async init(
    parent: HTMLElement,
    kind: RowKind,
    cardW: number,
    cardH: number,
    viewW: number,
    viewH: number,
    cfg: FrontConfig,
  ): Promise<boolean> {
    this.kind = kind
    this.cardW = cardW
    this.cardH = cardH
    this.cfg = cfg
    readPlateRem()
    readSceneRem()
    this.accent = readAccent()
    this.accentBright = readAccentBright()
    /* THE COUNTER IS TAKEN BEFORE THE AWAIT, NOT AFTER IT. It used to be
       incremented once `app.init` resolved, which is a whole event loop after
       the row decided to draw, so every row on the page read an empty counter
       and nine contexts were created on a cap of eight. The gate no longer
       reads this at all (the budget is assigned in component.ts), so this is
       a backstop rather than the mechanism, but a backstop that counts late
       is not one. */
    if (!contextsAvailable()) return false
    liveContexts++
    this.tookContext = true
    this.everTook = true
    await this.app.init({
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
      this.tookContext = false
      throw e
    })
    if (this.destroyed) {
      liveContexts = Math.max(0, liveContexts - 1)
      this.tookContext = false
      this.app.destroy(true, { children: true, texture: true })
      return false
    }
    this.app.canvas.className = 'refract-front-canvas'
    parent.appendChild(this.app.canvas)
    this.app.stage.addChild(this.world)
    /* A plate baked before the face is resident bakes with the fallback and
       stays that way, because it is a texture and not text. One await, before
       the first bake. */
    await loadFaces()
    if (this.destroyed) {
      liveContexts = Math.max(0, liveContexts - 1)
      this.tookContext = false
      this.app.destroy(true, { children: true, texture: true })
      return false
    }
    this.bakeStatics()
    return true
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
            : bakeTierOverlay(t, w, h, this.accentBright),
        )
      }
    }
    const f = w / 300
    this.cacheMax = Math.max(40, Math.min(150, Math.round(120 / (f * f))))
  }

  /* A new look, or a new card size, means every baked texture is wrong. Drop
     them and bake again WITHOUT touching the application: a settings flip
     should not cost a WebGL context, and a page that recreated one per toggle
     would walk into Chrome's per-page context limit from the other direction.
     The caller rebuilds its cards straight after. */
  rebake(cfg: FrontConfig, cardW: number, cardH: number): void {
    if (this.destroyed) return
    this.cfg = cfg
    this.cardW = cardW
    this.cardH = cardH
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
  }

  resizeView(w: number, h: number): void {
    if (this.destroyed) return
    this.app.renderer.resize(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
  }

  /** Whether this renderer ever held a WebGL context. */
  heldContext(): boolean {
    return this.everTook
  }

  setScrollX(x: number): void {
    this.world.x = -x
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
  hoverFrameTex(tier: Tier | null): Texture {
    const key = tier ? tier.name : '-'
    const hit = this.hoverFrames.get(key)
    if (hit) return hit
    let tex: Texture
    if (tier && this.cfg.tiers) {
      const hideRibbon = this.kind === 'scene' ? this.cfg.hideSceneTier : this.cfg.hideTier
      tex = hideRibbon
        ? bakeTierFrame(tier, this.cardW, this.cardH, this.accentBright, true)
        : bakeTierOverlay(tier, this.cardW, this.cardH, this.accentBright, true)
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
      const done = (ok: boolean): void => {
        this.inflight--
        if (this.destroyed) return
        const value = ok ? img : null
        this.imgCache.set(url, value)
        const list = this.waiters.get(url) ?? []
        this.waiters.delete(url)
        for (const s of list) this.bakeQ.push(() => s(value))
      }
      this.inflight++
      img.onload = () => done(true)
      img.onerror = () => done(false)
      img.src = url
    }
  }

  pump(): void {
    if (this.destroyed) return
    this.pumpFetches()
    let n = 0
    while (this.bakeQ.length && n < BAKES_PER_FRAME) {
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

  /** The card cover: one card-sized render texture, cover-fit and rounded. */
  requestCover(url: string, sink: (t: Texture, lum: number) => void): void {
    const key = url + '|' + Math.round(this.cardW) + 'x' + Math.round(this.cardH)
    const hit = this.covers.get(key)
    if (hit) {
      hit.refs++
      sink(hit.tex, hit.lum)
      return
    }
    this.wantImage(url, (img) => {
      if (this.destroyed || !img) return
      /* The luminance is read off the SOURCE picture rather than the baked
         canvas, which is the same 144 pixels either way and needs no second
         read-back of a texture Pixi has already taken. */
      const lum = meanLuminance(img)
      this.acquire(
        this.covers,
        key,
        () => this.bakeCover(img),
        (t, l) => {
          this.thumbsDrawn++
          sink(t, l)
        },
        lum,
      )
    })
  }

  coverKey(url: string): string {
    return url + '|' + Math.round(this.cardW) + 'x' + Math.round(this.cardH)
  }

  private bakeCover(img: HTMLImageElement): Texture {
    const w = this.cardW
    const h = this.cardH
    const res = Math.min(window.devicePixelRatio || 1, 2)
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
    for (const m of [this.covers, this.avatars, this.logos, this.plates]) {
      for (const e of m.values()) e.tex.destroy(true)
      m.clear()
    }
    for (const t of this.tierFrames.values()) t.destroy(true)
    this.tierFrames.clear()
    for (const t of this.hoverFrames.values()) t.destroy(true)
    this.hoverFrames.clear()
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
  private frame: Sprite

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
        this.cover.texture = t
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
        sp.texture = t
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
          sp.texture = t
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
  /* The favourite state is OURS, never the prop's: Stash's performers come out
     of Apollo's cache frozen, and `p.favorite = next` throws. The grid learned
     this on the first real click. */
  private fav: boolean

  constructor(r: RowRenderer, p: PerformerSubject, x: number, fav: boolean, selected: boolean) {
    super(r, p.id, p.rating100, x)
    this.p = p
    this.fav = fav

    this.cover = new Sprite()
    this.cover.visible = false
    this.container.addChild(this.cover)
    if (p.image_path) {
      this.coverKey = r.coverKey(p.image_path)
      r.requestCover(p.image_path, (t) => {
        if (this.dead) return
        this.cover.texture = t
        this.cover.setSize(this.w, this.h)
        this.cover.visible = true
      })
    }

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
        this.plate.visible = true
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
    this.heart.visible = this.hovered || (this.fav && this.r.cfg.reducedMotion)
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
    if (!this.dead) this.syncHeart()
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
    if (!this.particleLayer) return
    for (const pt of this.particles) {
      const ph = ((tSec + pt.delay) % pt.dur) / pt.dur
      const wave = 0.5 - 0.5 * Math.cos(TAU * ph)
      pt.sp.alpha = pt.peak * (0.45 + 0.55 * wave)
      const s = pt.size * (0.82 + 0.3 * wave)
      pt.sp.setSize(s, s)
    }
  }

  protected releaseTextures(): void {
    if (this.coverKey) this.r.release('cover', this.coverKey)
    this.r.release('plate', this.plateKey)
  }
}
