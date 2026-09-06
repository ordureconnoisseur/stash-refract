import { Container, Graphics, Sprite, Texture } from 'pixi.js'
import { RADIUS } from './plate'
import type { CardHandle, CardSubject, GridRenderer } from './renderer'

/* The hover preview.

   Stash's own scene card renders a <video> for EVERY card, parks it at
   `top: -9999px`, and plays it as soon as an IntersectionObserver says the
   card is on screen. Hover only slides it into view, after a 200ms
   transition-delay. So a stock grid of 250 scenes decodes one preview stream
   per visible card, continuously, whether or not anyone is pointing at one.

   This layer does the thing the user can actually see and nothing else: ONE
   video element for the whole grid, created on the first hover and reused,
   started after the same 200ms Stash waits, drawn as a video texture over the
   hovered card's cover. A grid at rest decodes nothing.

   The 200ms is Stash's number (components/Scenes/styles.scss,
   `transition-delay: 0.2s` on `.scene-card:hover .scene-card-preview-video`),
   not one invented here. */

const HOVER_DELAY = 200

export class PreviewLayer {
  /** which card index the preview belongs to, or -1 */
  index = -1

  private r: GridRenderer
  private layer: Container | null = null
  private sprite: Sprite | null = null
  private video: HTMLVideoElement | null = null
  private texture: Texture | null = null
  private timer = 0
  private pending: {
    index: number
    scene: CardSubject
    handle: CardHandle
    x: number
    y: number
    w: number
    h: number
  } | null = null
  private playing = false
  private failed = false

  constructor(r: GridRenderer) {
    this.r = r
  }

  enter(
    index: number,
    scene: CardSubject,
    handle: CardHandle,
    x: number,
    y: number,
    w: number,
    h: number,
  ): void {
    if (this.failed) return
    const src = scene.paths?.preview
    if (!src) return
    this.clear()
    this.pending = { index, scene, handle, x, y, w, h }
    this.index = index
    this.timer = window.setTimeout(() => this.begin(), HOVER_DELAY)
  }

  private begin(): void {
    const p = this.pending
    if (!p) return
    const src = p.scene.paths?.preview
    if (!src) return
    if (!this.video) {
      const v = document.createElement('video')
      v.muted = true
      v.loop = true
      v.playsInline = true
      v.preload = 'none'
      v.disableRemotePlayback = true
      /* Never in the document. The element exists only as a decode source for
         the texture, so it costs no layout, no style and no paint. */
      this.video = v
    }
    const v = this.video
    if (v.getAttribute('src') !== src) {
      v.setAttribute('src', src)
      v.load()
    }
    v.currentTime = 0
    const started = v.play()
    if (started && typeof started.catch === 'function') {
      started.catch(() => {
        /* An autoplay refusal is a user-agent policy, not a bug. One report,
           then the layer stops asking for the rest of the session. */
        this.failed = true
        this.clear()
      })
    }
    if (!this.texture) this.texture = Texture.from(v)

    const layer = new Container()
    const mask = new Graphics().roundRect(1, 1, p.w - 2, p.h - 2, RADIUS).fill(0xffffff)
    layer.addChild(mask)
    layer.mask = mask
    const sp = new Sprite(this.texture)
    layer.addChild(sp)
    this.sprite = sp
    this.layer = layer
    /* Sits directly above the card's cover, under the plate, which is where
       Stash's own video sits: under the chin, the pills and the banner. */
    p.handle.insertPreview(layer)
    this.playing = true
    this.fit(p.w, p.h)
  }

  private fit(w: number, h: number): void {
    const sp = this.sprite
    const v = this.video
    if (!sp || !v) return
    const iw = v.videoWidth || 16
    const ih = v.videoHeight || 9
    const bw = w - 2
    const bh = h - 2
    const portrait = ih > iw
    const s = portrait ? Math.min(bw / iw, bh / ih) : Math.max(bw / iw, bh / ih)
    sp.setSize(iw * s, ih * s)
    sp.position.set(1 + (bw - iw * s) / 2, 1 + (bh - ih * s) / 2)
  }

  /* Called once per frame by the controller: the video's own dimensions are
     not known until metadata lands, so the fit is re-applied while it is
     still zero. */
  tick(): void {
    if (!this.playing || !this.pending) return
    const v = this.video
    if (v && v.videoWidth && this.sprite && this.sprite.width < 2) {
      this.fit(this.pending.w, this.pending.h)
    }
  }

  clear(): void {
    window.clearTimeout(this.timer)
    this.timer = 0
    this.index = -1
    this.pending = null
    this.playing = false
    if (this.layer) {
      this.layer.mask = null
      this.layer.destroy({ children: true })
      this.layer = null
      this.sprite = null
    }
    if (this.video) {
      try {
        this.video.pause()
      } catch {
        /* pausing a video that never started is not an error */
      }
    }
  }

  state(): { active: boolean; index: number; src: string | null; failed: boolean } {
    return {
      active: this.playing,
      index: this.index,
      src: this.video ? this.video.getAttribute('src') : null,
      failed: this.failed,
    }
  }

  destroy(): void {
    this.clear()
    if (this.texture) {
      this.texture.destroy(true)
      this.texture = null
    }
    if (this.video) {
      this.video.removeAttribute('src')
      try {
        this.video.load()
      } catch {
        /* ignore */
      }
      this.video = null
    }
    void this.r
  }
}
