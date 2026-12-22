import type { CardHandle } from './renderer'
import { HOVER_SCALE } from './spec'

/* ── The elements that play a moving tag picture ──────────────────────────

   animated.ts finds the pictures that move. This shows them: one `<video>`
   or `<img>` per card on screen, in a layer of the page UNDER the canvas,
   seen through a hole cut in that card's frame (plate.ts, bakeFrame). The
   browser plays them, so the canvas draws nothing while they do, which is
   what keeps lite's page at rest at rest. Drawing each frame into a texture
   instead would have uploaded a texture per picture per frame and redrawn
   the whole stage with it.

   Under rather than over, because the card's checkbox, heart, glow and
   glare are drawn OVER the picture and have to stay over it. The layer comes
   before the canvas's wrapper in the root, and both are positioned at
   `z-index` 0 or auto, so it paints first. Its coordinates are the grid's
   own (the hit layer's): the canvas's world is shifted by exactly the
   wrapper's offset, so a card and its element meet without either being
   moved per frame by a scroll.

   A hovered card moves, and the element moves with it: the picture's own
   1.04 zoom inside its box, the card's 1.04 scale about its centre when
   there is no tilt, and the tilt itself, which is a perspective projection
   of a plane and so a homography. The tilt says where the drawn card's four
   corners are (grid/src/tilt.ts, `readout`), and the element is given the
   `matrix3d` that takes its own box to the same place inside them, once a
   frame for as long as the tilt holds the card.

   Videos play muted and only while their card is in the window. */

interface Shown {
  handle: CardHandle
  wrap: HTMLDivElement
  media: HTMLVideoElement | HTMLImageElement
  video: boolean
  ready: boolean
  failed: boolean
  playing: boolean
  pose: string
  zoom: boolean
}

export class MovingLayer {
  readonly el: HTMLDivElement
  private shown = new Map<CardHandle, Shown>()
  /* the ones whose card is hovered or held by the tilt: placed every frame */
  private moving = new Set<Shown>()
  private viewTop = 0
  private viewBottom = 0
  private readonly wake: () => void

  constructor(wake: () => void) {
    this.wake = wake
    this.el = document.createElement('div')
    this.el.className = 'refract-eg-moving'
  }

  get count(): number {
    return this.shown.size
  }

  attach(handle: CardHandle): void {
    const m = handle.moving
    if (!m || this.shown.has(handle)) return
    const b = handle.movingBox()
    const wrap = document.createElement('div')
    wrap.className = 'refract-eg-moving-pic'
    wrap.style.width = b.w + 'px'
    wrap.style.height = b.h + 'px'
    wrap.style.borderRadius = Math.min(b.radius, Math.min(b.w, b.h) / 2) + 'px'
    let media: HTMLVideoElement | HTMLImageElement
    if (m.kind === 'video') {
      const v = document.createElement('video')
      /* the property AND the attribute: autoplay rules read the property,
         and the attribute is what a reader of the page sees */
      v.muted = true
      v.defaultMuted = true
      v.loop = true
      v.playsInline = true
      v.preload = 'auto'
      v.setAttribute('muted', '')
      v.setAttribute('playsinline', '')
      v.setAttribute('disableremoteplayback', '')
      media = v
    } else {
      const img = document.createElement('img')
      img.decoding = 'async'
      img.alt = ''
      img.draggable = false
      media = img
    }
    const s: Shown = {
      handle,
      wrap,
      media,
      video: m.kind === 'video',
      ready: false,
      failed: false,
      playing: false,
      pose: '',
      zoom: false,
    }
    const ready = (): void => {
      if (s.ready || s.failed || !this.shown.has(handle)) return
      s.ready = true
      handle.showMoving(true)
      this.wake()
    }
    const failed = (): void => {
      if (s.failed || !this.shown.has(handle)) return
      s.failed = true
      handle.showMoving(false)
      this.drop(s)
      this.wake()
    }
    media.addEventListener(s.video ? 'loadeddata' : 'load', ready)
    media.addEventListener('error', failed)
    wrap.appendChild(media)
    this.shown.set(handle, s)
    this.place(s)
    this.el.appendChild(wrap)
    media.src = m.src
    this.play(s)
  }

  detach(handle: CardHandle): void {
    const s = this.shown.get(handle)
    if (!s) return
    this.shown.delete(handle)
    this.moving.delete(s)
    this.drop(s)
  }

  private drop(s: Shown): void {
    s.wrap.remove()
    if (s.video) {
      const v = s.media as HTMLVideoElement
      v.pause()
      /* the decoder and its buffers go with the source, not the element */
      v.removeAttribute('src')
      v.load()
    } else {
      s.media.removeAttribute('src')
    }
  }

  /* The pointer came onto or off a card. A tilted card is placed every
     frame from here on until the tilt lets it go; an untilted one is placed
     now, since its scale does not ease. */
  hover(handle: CardHandle): void {
    const s = this.shown.get(handle)
    if (!s) return
    this.place(s)
    this.moving.add(s)
  }

  /* Once a frame, after the tilt has drawn. Nothing hovered costs one test. */
  tick(): void {
    if (this.moving.size === 0) return
    for (const s of this.moving) {
      const still = this.place(s)
      if (still) this.moving.delete(s)
    }
  }

  /* The window, in the grid's coordinates: videos play inside it and pause
     outside it. A GIF needs nothing: the browser stops animating a picture
     nobody can see. */
  view(top: number, bottom: number): void {
    this.viewTop = top
    this.viewBottom = bottom
    for (const s of this.shown.values()) this.play(s)
  }

  private play(s: Shown): void {
    if (!s.video || s.failed) return
    const b = s.handle.movingBox()
    const inView = b.y + b.h > this.viewTop && b.y < this.viewBottom
    if (inView === s.playing) return
    s.playing = inView
    const v = s.media as HTMLVideoElement
    if (inView) v.play().catch(() => {})
    else v.pause()
  }

  /* Writes the element's transform for the card's pose; true when the card
     is at rest and needs no more frames. */
  private place(s: Shown): boolean {
    const b = s.handle.movingBox()
    const p = s.handle.movingPose()
    let t: string
    if (p.corners) {
      t = tiltMatrix(p.corners, s.handle.box.cardW, s.handle.box.cardH, b.x - (b.cx - s.handle.box.cardW / 2), b.y - (b.cy - s.handle.box.cardH / 2))
    } else if (p.scale !== 1) {
      const x = b.cx + (b.x - b.cx) * p.scale
      const y = b.cy + (b.y - b.cy) * p.scale
      t = 'translate(' + x + 'px,' + y + 'px) scale(' + p.scale + ')'
    } else {
      t = 'translate(' + b.x + 'px,' + b.y + 'px)'
    }
    if (t !== s.pose) {
      s.pose = t
      s.wrap.style.transform = t
      /* over its neighbours, the way the drawn card is */
      s.wrap.style.zIndex = p.corners || p.scale !== 1 ? '1' : ''
    }
    if (p.zoom !== s.zoom) {
      s.zoom = p.zoom
      s.media.style.transform = p.zoom ? 'scale(' + HOVER_SCALE + ')' : ''
      /* the card is under the pointer: SFW Switch's hover unblur reads it
         (css/13_plugins.css). Not "-hover": Image Blackout hides every
         element whose class says "hover". */
      s.wrap.classList.toggle('is-aimed', p.zoom)
    }
    return !p.corners && !p.zoom
  }

  clear(): void {
    for (const s of this.shown.values()) this.drop(s)
    this.shown.clear()
    this.moving.clear()
  }

  destroy(): void {
    this.clear()
    this.el.remove()
  }
}

/* The CSS `matrix3d` that puts an element of the card's picture box, whose
   top-left is (hx, hy) inside a card of w x h, where the drawn card's four
   corners `c` are. The card's own box maps to those corners by the
   homography of the unit square onto them (Heckbert's square-to-quad),
   after a scale by the card's size; the picture's box is a translate before
   that. Points in, in order: top-left, top-right, bottom-right, bottom-left. */
export function tiltMatrix(c: number[], w: number, h: number, hx: number, hy: number): string {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = c
  const dx1 = x1 - x2
  const dx2 = x3 - x2
  const dx3 = x0 - x1 + x2 - x3
  const dy1 = y1 - y2
  const dy2 = y3 - y2
  const dy3 = y0 - y1 + y2 - y3
  const den = dx1 * dy2 - dx2 * dy1
  const g = den ? (dx3 * dy2 - dx2 * dy3) / den : 0
  const k = den ? (dx1 * dy3 - dx3 * dy1) / den : 0
  const a = x1 - x0 + g * x1
  const b = x3 - x0 + k * x3
  const d = y1 - y0 + g * y1
  const e = y3 - y0 + k * y3
  /* the square's map, after (x, y) -> ((x + hx) / w, (y + hy) / h) */
  const m00 = a / w
  const m01 = b / h
  const m02 = (a * hx) / w + (b * hy) / h + x0
  const m10 = d / w
  const m11 = e / h
  const m12 = (d * hx) / w + (e * hy) / h + y0
  const m20 = g / w
  const m21 = k / h
  const m22 = (g * hx) / w + (k * hy) / h + 1
  return (
    'matrix3d(' +
    [m00, m10, 0, m20, m01, m11, 0, m21, 0, 0, 1, 0, m02, m12, 0, m22].join(',') +
    ')'
  )
}
