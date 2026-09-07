import { Container, Sprite, Texture } from 'pixi.js'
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
   started after the same 200ms Stash waits, drawn over the hovered card's
   cover. A grid at rest decodes nothing.

   The 200ms is Stash's number (components/Scenes/styles.scss,
   `transition-delay: 0.2s` on `.scene-card:hover .scene-card-preview-video`),
   not one invented here.

   WHY THE FRAME GOES THROUGH A 2D CANVAS AND NOT A PIXI VIDEO TEXTURE.
   Measured on this machine, `ANGLE (NVIDIA GeForce RTX 4090, Direct3D11)`,
   with the video genuinely playing (`readyState 4`, `paused false`,
   `videoWidth 640`, `currentTime` advancing) and the sprite genuinely sized
   and positioned (280.09 by 157.55 at -3.44, 1, scale 0.4376, texture 640 by
   360, source valid and ready): reading the sprite back through Pixi's own
   extract gave `lum 0, alpha 49`. The GPU texture was empty of colour while
   `drawImage(video)` into a 2D canvas at the same instant read a mean
   luminance of 110.9 to 122.1. So the frames were there and Pixi's video
   upload was not delivering them, and the whole card went black under the
   pointer.

   Drawing the frame into a 2D canvas and handing Pixi a canvas texture uses
   the same path the covers already use, which is known to work in this
   bundle, and it takes three other things with it:

   - Pixi's `VideoSource` attaches `play`, `pause`, `seeked`, `canplay` and
     `canplaythrough` listeners to the element and keeps them for the life of
     the texture. Assigning a new `src` on the second hover takes
     `videoWidth` back to 0, and its own `_onPlayStart -> _mediaReady ->
     _onPlayStart` pair then recurses until `RangeError: Maximum call stack
     size exceeded`, once per hover. No VideoSource, no recursion.
   - The cover fit is ours, drawn with the same rounded clip the card's cover
     bake uses, so there is no Pixi mask and no sprite-scale arithmetic to get
     wrong.
   - Nothing is drawn until a real frame has landed, so a hover can no longer
     replace the picture with an empty rectangle.

   WHAT IS REUSED BETWEEN HOVERS AND WHAT IS NOT. One video element, one 2D
   canvas and one texture serve the whole grid: they are card-sized, not
   card-specific, and rebuilding them per hover would throw away the decoder
   and the GPU upload path. The SPRITE is card-specific and is not reused: it
   is created and inserted into the hovered card on that hover's first frame
   and destroyed when the pointer leaves. Confusing the two is what turned
   this into a once-per-page-load feature - the draw asked "have I got a
   texture" where it meant "is a sprite attached to the card under the
   pointer", so from the second hover on it decoded frames, drew them and
   uploaded them to a texture no card was showing. Both questions are asked
   separately now, and `state()` reports both. */

const HOVER_DELAY = 200

/* `requestVideoFrameCallback` is not in every lib.dom this may be built
   against, so it is reached through a narrow cast rather than assumed. */
interface FrameCallbacks {
  requestVideoFrameCallback?: (cb: () => void) => number
  cancelVideoFrameCallback?: (handle: number) => void
}
function frameCallbacks(v: HTMLVideoElement): FrameCallbacks {
  return v as unknown as FrameCallbacks
}

export class PreviewLayer {
  /** which card index the preview belongs to, or -1 */
  index = -1

  private r: GridRenderer
  private layer: Container | null = null
  private video: HTMLVideoElement | null = null
  private texture: Texture | null = null
  private canvas: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  private canvasW = 0
  private canvasH = 0
  private timer = 0
  private rvfc = 0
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
  private drew = false
  private failed = false
  private lastError: string | null = null
  /* bumped on every begin(), so a rejection or a frame belonging to an
     abandoned hover is ignored */
  private gen = 0
  /* The generation whose OWN preview the element has finished loading. The
     element is reused, so between assigning a new `src` and that resource
     being selected it still holds the previous hover's decoded frame; drawing
     then would paint the last card's video onto this one. -1 until this
     hover's `loadeddata` has fired. */
  private loadedGen = -1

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
      /* `loadeddata` is the element saying "the resource I was last pointed
         at is now decodable". It is the only signal that separates this
         hover's frames from the previous hover's, and the draw refuses to
         run until it has fired for the current generation. */
      v.addEventListener('loadeddata', () => {
        this.loadedGen = this.gen
      })
      /* Never in the document. The element exists only as a decode source, so
         it costs no layout, no style and no paint. */
      this.video = v
    }
    const v = this.video
    const gen = ++this.gen
    /* THE SRC IS ASSIGNED BEFORE play(), AND BEFORE ANYTHING IS DRAWN. One
       element serves every card, so "which video is loaded" is state this
       layer owns and has to sequence: point the element at THIS card's
       preview, wait for that resource, then draw. */
    if (v.getAttribute('src') !== src) {
      this.loadedGen = -1
      /* Setting `src` starts the resource selection algorithm on its own. An
         explicit `load()` here queues a SECOND one, and that second load
         aborts the play() below: "The play() request was interrupted by a new
         load request", every time, on a video that was in fact playing. */
      v.setAttribute('src', src)
    } else {
      /* The same card hovered twice running loads nothing, so no
         `loadeddata` is coming and the frames already decoded are this
         card's. */
      this.loadedGen = v.readyState >= 2 ? gen : -1
    }
    this.playing = true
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
    this.schedule(gen)
  }

  /* One draw per decoded frame where the browser will tell us (every engine
     this runs on has `requestVideoFrameCallback`), and the per-frame tick as
     the fallback. Either way the work is one drawImage of one card-sized
     region for the ONE card under the pointer. */
  private schedule(gen: number): void {
    const v = this.video
    if (!v || gen !== this.gen) return
    const fc = frameCallbacks(v)
    if (typeof fc.requestVideoFrameCallback === 'function') {
      this.rvfc = fc.requestVideoFrameCallback(() => {
        this.rvfc = 0
        if (gen !== this.gen) return
        this.draw()
        this.schedule(gen)
      })
    }
  }

  private cancelFrameCallback(): void {
    const v = this.video
    const fc = v ? frameCallbacks(v) : null
    if (this.rvfc && fc && typeof fc.cancelVideoFrameCallback === 'function') {
      try {
        fc.cancelVideoFrameCallback(this.rvfc)
      } catch {
        /* an already-fired handle is not an error */
      }
    }
    this.rvfc = 0
  }

  /* Draws the current frame into the card-sized canvas, cover-fitted and
     rounded exactly as the cover bake does it, and marks the texture for
     re-upload. The sprite is only attached once a frame has actually landed,
     so the cover is never replaced by an empty rectangle. */
  private draw(): void {
    const p = this.pending
    const v = this.video
    if (!p || !v || !this.playing) return
    if (this.loadedGen !== this.gen) return
    const iw = v.videoWidth
    const ih = v.videoHeight
    if (!iw || !ih) return
    const bw = p.w - 2
    const bh = p.h - 2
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
      /* A new backing store is a new texture: the old one describes a card
         size that no longer exists. */
      this.dropTexture()
    }
    const ctx = this.ctx
    if (!ctx) return
    ctx.save()
    ctx.setTransform(res, 0, 0, res, 0, 0)
    ctx.clearRect(0, 0, bw, bh)
    ctx.beginPath()
    ctx.roundRect(0, 0, bw, bh, RADIUS)
    ctx.clip()
    /* `contain` for a portrait scene, `cover` otherwise: the same rule the
       card's own cover follows, so the preview does not jump when it starts. */
    const portrait = ih > iw
    const s = portrait ? Math.min(bw / iw, bh / ih) : Math.max(bw / iw, bh / ih)
    try {
      ctx.drawImage(v, (bw - iw * s) / 2, (bh - ih * s) / 2, iw * s, ih * s)
    } catch {
      ctx.restore()
      return
    }
    ctx.restore()

    if (!this.texture) {
      this.texture = Texture.from(this.canvas)
    } else {
      this.texture.source.update()
    }
    /* THE TEXTURE OUTLIVES THE HOVER; THE LAYER DOES NOT. `clear()` destroys
       the layer when the pointer leaves but keeps the texture and its backing
       canvas, which are the expensive halves and are card-sized rather than
       card-specific. So "have I got a texture" is not the same question as
       "is a sprite attached to the card under the pointer", and answering the
       second with the first is what made the preview a once-per-page-load
       feature: from the second hover on, frames were decoded, drawn into the
       canvas and uploaded to a texture that no card was showing. */
    if (!this.layer) {
      const layer = new Container()
      const sp = new Sprite(this.texture)
      sp.position.set(1, 1)
      /* AFTER the texture, always: a sprite's size is a scale against the
         texture it holds at that moment. */
      sp.setSize(bw, bh)
      layer.addChild(sp)
      /* Sits directly above the card's cover and below the plate, which is
         where Stash's own video sits: under the chin, the pills and the
         banner. */
      p.handle.insertPreview(layer)
      /* A card unmounted between the hover and the first frame refuses the
         layer and destroys it; holding the reference would leave this layer
         believing it had one attached for the rest of the session. */
      this.layer = layer.destroyed ? null : layer
    }
    this.drew = true
    /* Lite mode renders only when something changed, and a new frame is
       exactly that. */
    this.r.markDirty()
  }

  /* Called once per frame by the controller. With
     `requestVideoFrameCallback` present this only covers the case where the
     callback has not fired yet; without it, it is the whole mechanism. */
  tick(): void {
    if (!this.playing || !this.pending) return
    if (this.rvfc && this.drew) return
    this.draw()
  }

  private dropTexture(): void {
    if (this.layer) {
      this.layer.destroy({ children: true })
      this.layer = null
    }
    if (this.texture) {
      this.texture.destroy(true)
      this.texture = null
    }
    this.drew = false
  }

  clear(): void {
    this.gen++
    this.cancelFrameCallback()
    window.clearTimeout(this.timer)
    this.timer = 0
    this.index = -1
    this.pending = null
    this.playing = false
    this.drew = false
    if (this.layer) {
      this.layer.destroy({ children: true })
      this.layer = null
    }
    if (this.video) {
      try {
        this.video.pause()
      } catch {
        /* pausing a video that never started is not an error */
      }
    }
    this.r.markDirty()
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
    /** whether a real frame has been drawn for this hover */
    drawn: boolean
    /** whether THIS hover's own preview has loaded, not a previous one's */
    loaded: boolean
    /** whether a sprite is attached to the card under the pointer */
    attached: boolean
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
      drawn: this.drew,
      loaded: this.loadedGen === this.gen,
      attached: !!this.layer && !this.layer.destroyed,
    }
  }

  destroy(): void {
    this.clear()
    this.loadedGen = -1
    this.dropTexture()
    this.canvas = null
    this.ctx = null
    this.canvasW = 0
    this.canvasH = 0
    if (this.video) {
      this.video.removeAttribute('src')
      try {
        this.video.load()
      } catch {
        /* ignore */
      }
      this.video = null
    }
  }
}
