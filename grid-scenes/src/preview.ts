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
  private lastError: string | null = null
  /* bumped on every begin(), so a rejection for an abandoned hover is ignored */
  private gen = 0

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
    /* Setting `src` starts the resource selection algorithm on its own. An
       explicit `load()` here queues a SECOND one, and that second load aborts
       the play() this line is about to make: "The play() request was
       interrupted by a new load request", every time, on a video that was in
       fact playing. */
    if (v.getAttribute('src') !== src) v.setAttribute('src', src)
    const gen = ++this.gen
    const started = v.play()
    if (started && typeof started.catch === 'function') {
      started.catch((e: unknown) => {
        /* A rejection for a hover the pointer has already left is this
           layer's own pause() and means nothing. */
        if (gen !== this.gen) return
        const name = e instanceof Error ? e.name : String(e)
        this.lastError = e instanceof Error ? e.name + ': ' + e.message : String(e)
        /* Only a refusal by the user agent is permanent; an AbortError is
           ordinary and must not disable the feature for the session. */
        if (name === 'NotAllowedError' || name === 'NotSupportedError') {
          this.failed = true
          this.clear()
        }
      })
    }
    /* THE TEXTURE WAITS FOR METADATA. Pixi's video source treats a source
       with no dimensions as not yet valid, and its readiness handler and its
       play handler then call each other: `_onPlayStart` -> `_mediaReady` ->
       `_onPlayStart`, until "Maximum call stack size exceeded". The element
       carries `preload="none"`, so at the moment play() is called it has no
       dimensions at all. Nothing in the grid looked wrong when this happened;
       the error was only in the console. */
    if (v.readyState >= 1) this.attach(gen)
    else {
      const onMeta = (): void => {
        v.removeEventListener('loadedmetadata', onMeta)
        this.attach(gen)
      }
      v.addEventListener('loadedmetadata', onMeta)
    }
  }

  /* Builds the sprite once the video can say how big it is. Guarded by the
     generation, so a hover the pointer has already left never attaches. */
  private attach(gen: number): void {
    const p = this.pending
    const v = this.video
    if (!p || !v || gen !== this.gen) return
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
    this.gen++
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

  state(): {
    active: boolean
    index: number
    src: string | null
    failed: boolean
    error: string | null
    ready: number
    paused: boolean
    vw: number
  } {
    const v = this.video
    return {
      active: this.playing,
      index: this.index,
      src: v ? v.getAttribute('src') : null,
      failed: this.failed,
      error: this.lastError,
      ready: v ? v.readyState : -1,
      paused: v ? v.paused : true,
      vw: v ? v.videoWidth : 0,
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
