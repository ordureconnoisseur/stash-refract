import { Container, Graphics, Sprite, Texture } from 'pixi.js'
import {
  SCRUB_BAND,
  SCRUB_H,
  SCRUB_MARK,
  SCRUB_MARK_H,
  SCRUB_RISE_MS,
  easeInOutSym,
} from './spec'
import type { CardHandle, GridRenderer } from './renderer'
import { keepCanvas } from '../../grid/src/liteMemory'
import { picsMotionOk } from '../../grid/src/pics'

/* THE GALLERY CARD'S COVER SCRUBBER, drawn on the card's own canvas.

   Stash's `GalleryPreviewScrubber` is a 20px strip along the bottom of the
   cover. A pointer in it names an index, the cover `<img>`'s `src` is swapped
   to `${paths.preview}/${index}`, a translucent band rises into the strip and
   a marker fills across it; a click pushes `/galleries/<id>/images/<index>`.
   `spec.ts`'s `scrubIndexAt` carries the arithmetic and the measured
   geometry.

   THE PATTERN IS THE FRONT PAGE'S AND THE SCENE GRID'S, with the one thing
   that makes it simpler: a gallery frame is a whole JPEG at its own URL, not
   a tile in a VTT sprite sheet, so there is no sheet to parse and no tile to
   crop. What is kept from them, because each was paid for:

   - ONE element for the whole page. `<img>` is created on the first scrub
     and reused, never appended to the document, so it costs no layout, no
     style and no paint and a grid at rest fetches nothing.
   - THE FRAME GOES THROUGH A 2D CANVAS, so it takes the same `object-fit:
     cover` the card's own still takes and the picture cannot jump when the
     scrub starts.
   - A GENERATION COUNTER gates everything. One element serves every card, so
     a frame that lands after the pointer has moved on belongs to a scrub
     that is over and is dropped.
   - THE COVER IS NEVER REPLACED BY NOTHING. The frame sprite is attached
     only once a frame has actually decoded, so what stays on screen until
     then is the cover the card already had. Stash's own card does swap the
     `src` immediately and shows the browser's broken-image state while the
     new frame loads; this does not.

   THE ONE DIVERGENCE, and it is deliberate: no throttle. Stash wraps
   `setActiveIndex` in `useThrottle(..., 50)` because every change is a React
   render of the whole card. Here a change is an index and one image load,
   the load is already gated by a generation counter, and the browser
   coalesces repeats of the same URL, so a 50ms floor would only add latency
   to the thing the user is dragging. The INDEX the strip reports is Stash's
   own arithmetic either way, which is what the comparison turns on. */

interface Live {
  index: number
  handle: CardHandle
  base: string
  count: number
  w: number
  h: number
}

export class ScrubLayer {
  /** which card index the scrubber is on, or -1 */
  index = -1
  /** which frame it is showing, or -1 */
  frame = -1

  private r: GridRenderer
  private live: Live | null = null
  private layer: Container | null = null
  private picture: Sprite | null = null
  private band: Graphics | null = null
  private img: HTMLImageElement | null = null
  private texture: Texture | null = null
  private canvas: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  private canvasW = 0
  private canvasH = 0
  private gen = 0
  /** which frame the texture currently holds, so a re-entry with the same
      index costs no fetch, no draw and no upload */
  private drawn = -1
  private failed = 0
  /** the band's rise: 0 at rest, 1 fully in the strip */
  private riseFrom = 0
  private riseTo = 0
  private riseT0 = 0
  private riseDur = 0
  private drawnRise = -1
  private drawnMark = -1

  constructor(r: GridRenderer) {
    this.r = r
  }

  /* The pointer is on card `index`'s strip, at frame `frame`. Called on
     every real move, so it has to be cheap when nothing has changed. */
  enter(
    index: number,
    frame: number,
    handle: CardHandle,
    base: string,
    count: number,
    w: number,
    h: number,
  ): void {
    /* the strip's frames are pictures too (grid/src/pics.ts) */
    if (!picsMotionOk(true)) {
      if (this.live) this.clear()
      return
    }
    if (this.live && this.live.index !== index) this.clear()
    if (!this.live) {
      this.live = { index, handle, base, count, w, h }
      this.index = index
      this.rise(1)
    }
    if (this.frame === frame) return
    this.frame = frame
    this.load(frame)
    this.drawnMark = -1
  }

  /** The pointer left the strip: the band falls and the cover comes back. */
  leave(index: number): void {
    if (!this.live || this.live.index !== index) return
    this.clear()
  }

  /** What pictures may show changed: a strip that may not show drops. */
  picsChanged(): void {
    if (this.live && !picsMotionOk(true)) this.clear()
  }

  clear(): void {
    this.gen++
    this.index = -1
    this.frame = -1
    this.drawn = -1
    this.drawnRise = -1
    this.drawnMark = -1
    this.riseFrom = 0
    this.riseTo = 0
    this.riseDur = 0
    this.dropLayer()
    this.live = null
  }

  private rise(to: number): void {
    const now = performance.now()
    this.riseFrom = this.riseK(now)
    this.riseTo = to
    this.riseT0 = now
    this.riseDur = SCRUB_RISE_MS
  }

  private riseK(now: number): number {
    if (this.riseDur <= 0) return this.riseTo
    const k = (now - this.riseT0) / this.riseDur
    if (k >= 1) return this.riseTo
    return this.riseFrom + (this.riseTo - this.riseFrom) * easeInOutSym(k)
  }

  private load(frame: number): void {
    const live = this.live
    if (!live) return
    if (!this.img) {
      const el = new Image()
      /* Same origin: Stash builds `paths.preview` from the request's own
         Host header, so a page loaded on 127.0.0.1 gets 127.0.0.1 frames and
         the canvas the frame is drawn into is never tainted. A cross-origin
         frame would make `Texture.from` refuse and the whole feature fail
         for a reason with nothing to do with this code. */
      el.decoding = 'async'
      this.img = el
    }
    const el = this.img
    const gen = ++this.gen
    const src = live.base + '/' + frame
    el.onload = () => {
      if (gen !== this.gen || !this.live) return
      this.draw(frame)
    }
    el.onerror = () => {
      if (gen !== this.gen) return
      /* A frame the server cannot produce leaves the cover standing. It is
         counted rather than thrown, because a gallery whose preview
         directory has not been generated would otherwise log once per
         pointer move. */
      this.failed++
    }
    el.src = src
  }

  private draw(frame: number): void {
    const live = this.live
    const el = this.img
    if (!live || !el || !el.naturalWidth || !el.naturalHeight) return
    const bw = live.w
    const bh = live.h
    const res = Math.min(window.devicePixelRatio || 1, 2)
    const cw = Math.max(1, Math.round(bw * res))
    const ch = Math.max(1, Math.round(bh * res))
    if (!this.canvas || this.canvasW !== cw || this.canvasH !== ch) {
      const c = this.canvas ?? document.createElement('canvas')
      c.width = cw
      c.height = ch
      this.canvas = c
      this.canvasW = cw
      this.canvasH = ch
      this.ctx = c.getContext('2d')
      this.dropTexture()
    }
    const ctx = this.ctx
    if (!ctx) return
    ctx.save()
    ctx.setTransform(res, 0, 0, res, 0, 0)
    ctx.clearRect(0, 0, bw, bh)
    ctx.beginPath()
    ctx.roundRect(0, 0, bw, bh, this.r.theme.radiusSm)
    ctx.clip()
    /* `object-fit: cover` into the cover's own box, which is what
       `.gallery-card-image` takes and what the card's still already took. */
    const iw = el.naturalWidth
    const ih = el.naturalHeight
    const s = Math.max(bw / iw, bh / ih)
    try {
      ctx.drawImage(el, (bw - iw * s) / 2, (bh - ih * s) / 2, iw * s, ih * s)
    } catch {
      ctx.restore()
      return
    }
    ctx.restore()

    if (!this.texture) this.texture = keepCanvas(Texture.from(this.canvas))
    else this.texture.source.update()
    this.r.markDirty()
    this.attach(live)
    if (this.picture) {
      this.picture.texture = this.texture
      this.picture.setSize(bw, bh)
      this.picture.visible = true
    }
    this.drawn = frame
  }

  /* The layer exists as soon as the pointer is on the strip, because the
     band rises whether or not a frame has landed; the picture inside it is
     invisible until one has. */
  private attach(live: Live): void {
    if (this.layer && !this.layer.destroyed) return
    const layer = new Container()
    const pic = new Sprite()
    pic.visible = false
    layer.addChild(pic)
    live.handle.insertPreview(layer)
    if (layer.destroyed) {
      this.layer = null
      this.picture = null
      return
    }
    this.layer = layer
    this.picture = pic
    /* THE BAND IS NOT PART OF THE PICTURE. On the DOM card `.hover-scrubber`
       is a sibling of the `<img>`, so it takes the card's hover scale and
       not the picture's extra one and nothing clips it. In the picture's own
       layer it took both and the mask ate 3.74px of the 5px marker; see
       `renderer.ts`'s `insertScrubBar`. */
    const band = new Graphics()
    live.handle.insertScrubBar(band)
    this.band = band.destroyed ? null : band
  }

  /* Called once per frame by the controller while a scrub is live. Draws the
     band at its current rise and the marker at its current width, and does
     nothing at all when neither has moved. */
  /** A card being scrubbed: the frame loop stays awake (grid/src/liteSleep.ts). */
  get active(): boolean {
    return this.live !== null
  }

  tick(now: number): boolean {
    const live = this.live
    if (!live) return false
    /* A card destroyed under a live scrub refuses the layer and the band, so
       without this `attach` would allocate and destroy a container every
       frame for as long as the pointer stayed put. The controller clears the
       scrub on unmount, so this is the floor rather than the path. */
    if (live.handle.isDead()) {
      this.clear()
      return false
    }
    this.attach(live)
    const band = this.band
    if (!band || band.destroyed) return false
    const k = this.riseK(now)
    const running = this.riseDur > 0 && now - this.riseT0 < this.riseDur
    if (!running) this.riseDur = 0
    const mark = this.frame >= 0 ? (this.frame + 1) / Math.max(1, live.count) : 0
    if (
      Math.abs(k - this.drawnRise) < 0.001 &&
      Math.abs(mark - this.drawnMark) < 0.0001
    ) {
      return running
    }
    this.drawnRise = k
    this.drawnMark = mark
    band.clear()
    if (k > 0) {
      /* `.hover-scrubber` is a 20px window with `overflow: hidden`, and the
         indicator is a 20px box inside it travelling from `bottom: -20px`
         (wholly below the window) to 0 (filling it). At rise k the
         indicator's top edge is `20 * (1 - k)` below the window's top, so
         the part of it the window shows is `20 * k` tall and sits on the
         cover's bottom edge. THE WINDOW'S CLIP IS DRAWN, not masked: a mask
         would be a second Graphics per hovered card for a rectangle whose
         visible part is this arithmetic.

         The marker is bottom-aligned INSIDE the indicator, so it is still
         below the window until the rise is past 0.75 and appears in the last
         quarter of it. That is what the DOM does and it is why the marker
         does not slide. */
      const top = live.h - SCRUB_H * k
      band.rect(0, top, live.w, live.h - top)
      band.fill(SCRUB_BAND)
      const mTop = top + SCRUB_H - SCRUB_MARK_H
      if (mark > 0 && mTop < live.h) {
        band.rect(0, mTop, live.w * mark, live.h - mTop)
        band.fill(SCRUB_MARK)
      }
    }
    return running
  }

  private dropTexture(): void {
    if (this.texture) {
      this.texture.destroy(true)
      this.texture = null
    }
    this.drawn = -1
  }

  private dropLayer(): void {
    if (this.band) {
      this.live?.handle.removeScrubBar()
      this.band.destroy()
      this.band = null
    }
    if (!this.layer) return
    this.live?.handle.removePreview()
    this.layer.destroy({ children: true })
    this.layer = null
    this.picture = null
  }

  state(): {
    active: boolean
    index: number
    frame: number
    drawn: number
    rise: number
    mark: number
    failed: number
    src: string | null
    /** how many <img> elements this layer has in the document. Always 0. */
    inDocument: number
  } {
    const live = this.live
    return {
      active: !!live,
      index: this.index,
      frame: this.frame,
      drawn: this.drawn,
      rise: +this.riseK(performance.now()).toFixed(3),
      mark: live && this.frame >= 0 ? +((this.frame + 1) / live.count).toFixed(4) : 0,
      failed: this.failed,
      src: this.img ? this.img.getAttribute('src') : null,
      inDocument: this.img && this.img.isConnected ? 1 : 0,
    }
  }

  destroy(): void {
    this.clear()
    this.dropTexture()
    this.canvas = null
    this.ctx = null
    this.canvasW = 0
    this.canvasH = 0
    if (this.img) {
      this.img.onload = null
      this.img.onerror = null
      this.img.removeAttribute('src')
      this.img = null
    }
  }
}
