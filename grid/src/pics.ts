import { Rectangle, Texture, type Renderer, type Sprite } from 'pixi.js'
import { canvasReleased } from './liteMemory'

/* WHAT A PICTURE MAY SHOW: SFW SWITCH AND IMAGE BLACKOUT ON THE CANVAS.

   Both plugins work on the page's CSS. SFW Switch turns on a stylesheet that
   blurs Stash's card `img`s 30px (and unblurs a card under the pointer);
   Image Blackout adds a style that hides every `img` and `video`. Neither
   reaches a picture Refract draws on a canvas, so a performer, scene or
   studio grid stayed sharp under SFW and showed every picture under
   Blackout (forum post #259).

   refract.js reads what they do from the page itself: a hidden stand-in
   card `img` the same selectors match, read with getComputedStyle, so any
   plugin that blurs or hides Stash's card pictures this way is followed, not
   only these two. It publishes the result on `window.__refractPics` and
   fires `refract:pics` on the window when it changes. Nothing is published
   while no such plugin is on: `pics()` is then the plain state and a picture
   sprite shows its own texture, the one extra cost being this check.

   The canvas cannot blur one sprite without a filter pass per card, so a
   blurred picture is a second, small texture: the picture drawn once with
   the 2D canvas's own blur, at one pixel per four CSS pixels (a 30px blur
   leaves nothing finer to keep), cut to the picture's own shape (a card
   picture with a see-through shape, a silhouette, blurs into a soft blob
   instead, as under a CSS blur). It is made the first time a card asks for it and let go
   with the picture's texture, never before: a sprite may be showing it,
   and Pixi cannot draw a destroyed texture. Its `orig` is the picture's, so a sprite
   drawn at a size keeps that size when it swaps. A picture whose canvas
   lite mode has let go (liteMemory.ts) is read back from the GPU instead. */

export interface Pics {
  /** CSS px of blur on a card picture; 0 for none */
  blur: number
  /** pictures are hidden outright (Image Blackout) */
  hidden: boolean
  /** a card under the pointer shows its picture sharp (SFW's hover) */
  hoverUnblur: boolean
}

const PLAIN: Pics = { blur: 0, hidden: false, hoverUnblur: true }

export function pics(): Pics {
  const p = (window as unknown as { __refractPics?: Pics }).__refractPics
  return p && typeof p === 'object' ? p : PLAIN
}

/** True when nothing asks for pictures to be blurred or hidden. */
export function picsPlain(): boolean {
  const p = pics()
  return !p.hidden && !(p.blur > 0)
}

/* What a card shows: sharp, blurred, or nothing. A card under the pointer
   shows its picture sharp when SFW's hover is on, as Stash's own does. */
type Look = 'sharp' | 'blur' | 'none'
function lookFor(hovered: boolean): Look {
  const p = pics()
  if (p.hidden) return 'none'
  if (p.blur > 0 && !(hovered && p.hoverUnblur)) return 'blur'
  return 'sharp'
}

/** Whether a moving picture (a hover preview, a scrub) may play on a card:
    not while pictures are hidden, and only sharp ones (the card is under
    the pointer and SFW unblurs it there) while they are blurred. */
export function picsMotionOk(hovered: boolean): boolean {
  return lookFor(hovered) === 'sharp'
}

/** The CSS filter a 2D bake applies to a picture it draws into a larger
    texture (a card back, a frame), scaled from CSS px to that canvas's
    pixels. 'none' when pictures are sharp. Hidden pictures are not drawn at
    all: see `picsHidden`. */
export function picsCanvasFilter(pxPerCss: number): string {
  const p = pics()
  if (p.hidden || !(p.blur > 0)) return 'none'
  return `blur(${Math.max(1, Math.round(p.blur * pxPerCss))}px)`
}

export function picsHidden(): boolean {
  return pics().hidden
}

/* ── change ─────────────────────────────────────────────────────────── */

/** Calls `cb` when what pictures may show changes (SFW or Blackout turned
    on or off, SFW's hover setting changed). Returns the unsubscriber. */
export function onPics(cb: () => void): () => void {
  const fn = (): void => cb()
  window.addEventListener('refract:pics', fn)
  return () => window.removeEventListener('refract:pics', fn)
}

/* ── the blurred copies ─────────────────────────────────────────────── */

/* A picture's blurred copies, by the blur they were made at: SFW's is 30px
   and stays so, but a copy made for one blur is not shown for another. */
const twins = new WeakMap<Texture, Map<number, Texture>>()
const twinSet = new WeakSet<Texture>()
const sharpOf = new WeakMap<Sprite, Texture>()
/** CSS px one pixel of a blurred copy covers */
const STEP = 4

type Drawable = CanvasImageSource & { width: number; height: number }

/* Whether a picture is see-through anywhere but its corners (which a card
   picture rounds): more than 1% of it, away from the corners, is. Read off
   the picture at the copy's size, a few thousand pixels, once per copy. A
   picture that cannot be read counts as plain. */
function ownShape(c: CanvasRenderingContext2D, w: number, h: number): boolean {
  let px: Uint8ClampedArray
  try {
    px = c.getImageData(0, 0, w, h).data
  } catch {
    return false
  }
  const r = Math.max(1, Math.round(Math.min(w, h) * 0.2))
  let clear = 0
  for (let y = 0; y < h; y++) {
    const edgeY = y < r || y >= h - r
    for (let x = 0; x < w; x++) {
      if (edgeY && (x < r || x >= w - r)) continue
      if (px[(y * w + x) * 4 + 3] < 200) clear++
    }
  }
  return clear > w * h * 0.01
}

function twinOf(tex: Texture, cssW: number, renderer?: Renderer | null): Texture | null {
  const blur = pics().blur
  const mine = twins.get(tex)
  const have = mine?.get(blur)
  if (have && !have.destroyed) return have
  if (tex.destroyed) return null
  let src: Drawable | null = null
  let sx = 0
  let sy = 0
  let sw = 0
  let sh = 0
  const res = tex.source.resolution || 1
  const raw = tex.source.resource as unknown
  if (!canvasReleased(tex) && raw && (raw instanceof HTMLCanvasElement || raw instanceof HTMLImageElement || (typeof ImageBitmap !== 'undefined' && raw instanceof ImageBitmap) || (typeof OffscreenCanvas !== 'undefined' && raw instanceof OffscreenCanvas))) {
    src = raw as Drawable
    sx = tex.frame.x * res
    sy = tex.frame.y * res
    sw = tex.frame.width * res
    sh = tex.frame.height * res
  } else if (renderer) {
    try {
      src = renderer.extract.canvas(tex) as unknown as Drawable
      sw = src.width
      sh = src.height
    } catch {
      src = null
    }
  }
  if (!src || !(sw > 0) || !(sh > 0)) return null
  const w = cssW > 0 ? cssW : tex.width
  const tw = Math.max(4, Math.round(w / STEP))
  const th = Math.max(4, Math.round((tw * sh) / sw))
  const cv = document.createElement('canvas')
  cv.width = tw
  cv.height = th
  const ctx = cv.getContext('2d')
  if (!ctx) return null
  const blurPx = (blur * tw) / w
  /* The picture at the copy's size: its shape, put back on the blur below. */
  const mk = document.createElement('canvas')
  mk.width = tw
  mk.height = th
  const mctx = mk.getContext('2d')
  if (!mctx) return null
  mctx.drawImage(src, sx, sy, sw, sh, 0, 0, tw, th)
  /* A picture with a shape of its own (a silhouette on a card) is blurred
     as a CSS blur does it, into a soft blob: put back, its sharp outline at
     a quarter of the size showed as a stepped cut-out. Only a picture some
     blurs wide: a small one (an avatar circle, a studio logo) blurred whole
     spreads to the edge of its box and showed as a faint square, so it
     keeps its shape. */
  const own = Math.min(tw, th) >= blurPx * 4 && ownShape(mctx, tw, th)
  if (typeof ctx.filter === 'string') {
    /* A plain picture is drawn a blur's reach past each edge, so the blur
       near an edge is made of the picture and not of the transparent
       outside; the picture's own shape is put back below. */
    const m = own ? 0 : blurPx * 2
    ctx.filter = `blur(${blurPx.toFixed(2)}px)`
    ctx.drawImage(src, sx, sy, sw, sh, -m, -m, tw + 2 * m, th + 2 * m)
    ctx.filter = 'none'
  } else {
    /* No 2D filter (Safari before 18): shrunk to one pixel per blur radius
       and stretched back, which the GPU's smoothing turns into a blur. */
    const k = Math.max(1, blurPx)
    const small = document.createElement('canvas')
    small.width = Math.max(2, Math.round(tw / k))
    small.height = Math.max(2, Math.round(th / k))
    const sctx = small.getContext('2d')
    if (!sctx) return null
    sctx.imageSmoothingQuality = 'high'
    sctx.drawImage(src, sx, sy, sw, sh, 0, 0, small.width, small.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(small, 0, 0, tw, th)
  }
  if (!own) {
    /* A picture with rounded corners blurs into them, and there the blur's
       alpha thins: the card showed through as a dark smudge at each corner.
       Laid over itself the thin alpha fills in, the colour unchanged (every
       layer is the same colour); then the corners are cut again. */
    for (let i = 0; i < 3; i++) ctx.drawImage(cv, 0, 0)
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(mk, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
  }
  const t = Texture.from(cv)
  /* Drawn at the picture's own size: the sprite's scale was set for it. */
  ;(t as unknown as { orig: Rectangle }).orig = new Rectangle(0, 0, tex.width, tex.height)
  t.updateUvs()
  twinSet.add(t)
  if (mine) {
    mine.set(blur, t)
  } else {
    const fresh = new Map<number, Texture>([[blur, t]])
    twins.set(tex, fresh)
    tex.once('destroy', () => {
      twins.delete(tex)
      for (const c of fresh.values()) if (!c.destroyed) c.destroy(true)
      fresh.clear()
    })
  }
  return t
}

/* ── picture sprites ────────────────────────────────────────────────── */

/** Puts `tex` on a picture sprite the way the page allows: as it is, its
    blurred copy, or not drawn. In place of `sprite.texture = tex`; the
    sprite keeps the size it is drawn at. */
export function showPic(sprite: Sprite, tex: Texture, hovered: boolean, renderer?: Renderer | null): void {
  const look = lookFor(hovered)
  if (look === 'sharp') {
    if (sprite.texture !== tex) sprite.texture = tex
    sharpOf.delete(sprite)
    if (!sprite.renderable) sprite.renderable = true
    return
  }
  sharpOf.set(sprite, tex)
  if (look === 'none') {
    if (sprite.texture !== tex) sprite.texture = tex
    sprite.renderable = false
    return
  }
  /* The width the sprite is drawn at, for the blur's size: a sprite still
     on the empty texture has none yet, and its picture is baked at the
     size it is drawn. */
  const cur = sprite.texture
  const drawn = cur && cur !== Texture.EMPTY && cur.orig.width > 1 ? Math.abs(sprite.width) : 0
  const twin = twinOf(tex, drawn > 8 ? drawn : tex.width, renderer)
  if (twin) {
    sprite.texture = twin
    sprite.renderable = true
  } else {
    /* No copy could be made: nothing rather than the sharp picture. */
    if (sprite.texture !== tex) sprite.texture = tex
    sprite.renderable = false
  }
}

/** The picture a sprite stands for: its own texture, or the one its
    blurred copy was made from. */
export function picOf(sprite: Sprite): Texture {
  const cur = sprite.texture
  const rec = sharpOf.get(sprite)
  if (rec && !rec.destroyed && (cur === rec || twinSet.has(cur))) return rec
  return cur
}

/** Shows a picture sprite again for the hover or a change of state (see
    `showPic`). A sprite that never showed a picture is left alone. */
export function syncPic(sprite: Sprite, hovered: boolean, renderer?: Renderer | null): void {
  const sharp = picOf(sprite)
  if (!sharp || sharp.destroyed || sharp === Texture.EMPTY) {
    if (!sprite.renderable && picsPlain()) sprite.renderable = true
    return
  }
  if (!sharpOf.has(sprite) && picsPlain()) {
    if (!sprite.renderable) sprite.renderable = true
    return
  }
  showPic(sprite, sharp, hovered, renderer)
}
