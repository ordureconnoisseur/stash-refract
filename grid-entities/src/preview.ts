import { Container, Sprite, Texture } from 'pixi.js'
import { meanLuminance } from './plate'
import type { CardHandle, GridRenderer } from './renderer'
import { keepCanvas } from '../../grid/src/liteMemory'
import { picsMotionOk } from '../../grid/src/pics'

/* The animated image preview.

   Stash's `ImageCard` renders a `<video loop autoPlay playsInline>` in place
   of the still for every image whose `paths.preview` is not empty, and it
   does so from MOUNT, not from hover: measured on a fixtured page at 1440,
   four such cards each carried a `<video>` with `autoplay true`, `loop true`
   and no hover anywhere near them. So a stock grid of 250 previewable images
   decodes one clip per card, continuously, whether or not anyone is pointing
   at one.

   THE PATTERN IS THE SCENE GRID'S, COPIED RATHER THAN IMPORTED.
   `grid-scenes/src/preview.ts` solved this once and its findings are load
   bearing; the two bundles build separately and neither may reach into the
   other's source, so the mechanism is reproduced here with the three
   divergences below written down. What is kept verbatim in substance:

   - ONE video element for the whole grid, created on the first hover and
     reused. A grid at rest decodes nothing.
   - THE FRAME GOES THROUGH A 2D CANVAS, not a Pixi video texture. Measured
     on this machine on the scene grid: with the video genuinely playing and
     the sprite genuinely sized, reading a Pixi video texture back gave
     `lum 0, alpha 49` while `drawImage(video)` into a 2D canvas at the same
     instant read 110.9 to 122.1. Pixi's `VideoSource` also attaches its own
     `play`/`pause`/`seeked`/`canplay` listeners and recurses to
     `RangeError: Maximum call stack size exceeded` when a second hover
     assigns a new `src`. No VideoSource, no recursion, and the canvas path
     is the one the covers already use in this bundle.
   - THE COVER IS NEVER REPLACED BY AN EMPTY FRAME. A frame is measured
     before it is uploaded and a frame darker than a floor derived from the
     card's own cover is not drawn at all, so what stays on screen is the
     picture the card already had. That is what 6.22 asks of a resolving
     state, and it is needed: of the four clips this lane measured, two open
     on a black frame (mean luminance 0.0 and 1.0 at t = 0) and are lit by
     0.2 to 0.4 seconds. Stash's own card shows that black frame; this does
     not.
   - THE SPRITE IS CARD-SPECIFIC AND THE TEXTURE IS NOT. One video element,
     one 2D canvas and one texture serve the whole grid, because they are
     card-sized rather than card-specific and rebuilding them per hover would
     throw away the decoder and the GPU upload path. The sprite is made on
     each hover's first frame and destroyed when the pointer leaves. Asking
     "have I got a texture" where you mean "is a sprite attached to the card
     under the pointer" is what made this a once-per-page-load feature on the
     scene grid; both questions are asked separately here and `state()`
     reports both.
   - A GENERATION COUNTER gates everything. A frame, a rejection or a
     `loadeddata` belonging to a hover the pointer has already left is
     ignored, and `loadedGen` separates THIS hover's decoded frames from the
     previous card's, which the one shared element still holds between
     assigning a new `src` and that resource being selected.

   THE THREE DIVERGENCES, each measured rather than inherited.

   1. NO LEAD-IN SEEK. The scene grid starts a hover 0.8 seconds in, because
      Stash builds a scene preview by concatenating twelve short segments and
      the first of them is the scene's opening, which is very often a fade
      from black. An image's clip preview is not built that way: it is the
      image's own animation, and Stash's own card plays it from zero and
      loops it. Seeking would throw away the first quarter of the thing the
      user came to see. The floor below is what guarantees the cover is not
      replaced by black, and it does that job without discarding content.

   2. NO HOVER DELAY. The scene grid waits 200ms because
      `components/Scenes/styles.scss` puts a `transition-delay: 0.2s` on
      `.scene-card:hover .scene-card-preview-video` and that is Stash's own
      number. There is no such rule for an image card: measured on the live
      card, `.image-card-preview-image` carries `transition: transform 0.4s`
      and no delay, and the element is playing before a pointer ever arrives.
      So the closest the canvas can get to "already playing" is to start at
      the hover, and it does.

   3. THE ELEMENT LOOPS ITSELF. With no offset to restart from there is
      nothing for a hand-rolled `ended` handler to do that `loop` does not do
      better, and `loop` is what Stash's own element carries. */

/* A frame this dark carries no picture at all. Measured on the four clips
   this lane used: the black openings read 0.0 and 1.0, and the darkest lit
   frame among them read 27.5, so the absolute floor only has to separate
   black from ink and the cover-relative one does the real work. */
const EMPTY_FLOOR = 3
const EMPTY_FRACTION = 0.25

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
  private rvfc = 0
  private pending: {
    index: number
    src: string
    handle: CardHandle
    w: number
    h: number
    fitH: number
  } | null = null
  private playing = false
  private drew = false
  private failed = false
  private lastError: string | null = null
  /* bumped on every enter(), so a rejection or a frame belonging to an
     abandoned hover is ignored */
  private gen = 0
  /* The mean luminance of the last frame measured, and how many frames were
     refused for being empty. Both are read by the harness. */
  private frameLum = -1
  private held = 0
  /* The generation whose OWN clip the element has finished loading. The
     element is reused, so between assigning a new `src` and that resource
     being selected it still holds the previous hover's decoded frame;
     drawing then would paint the last card's clip onto this one. -1 until
     this hover's `loadeddata` has fired. */
  private loadedGen = -1

  constructor(r: GridRenderer) {
    this.r = r
  }

  enter(index: number, src: string | null, handle: CardHandle, w: number, h: number, fitH: number): void {
    if (this.failed || !src) return
    /* nothing moves where the page hides pictures or keeps them blurred
       under the pointer (grid/src/pics.ts) */
    if (!picsMotionOk(true)) return
    this.clear()
    this.pending = { index, src, handle, w, h, fitH }
    this.index = index
    this.begin()
  }

  private begin(): void {
    const p = this.pending
    if (!p) return
    if (!this.video) {
      const v = document.createElement('video')
      v.muted = true
      /* Stash's own element carries `loop`, and with no lead-in offset to
         restart from there is nothing a hand-rolled restart would add. */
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
      /* Never in the document. The element exists only as a decode source,
         so it costs no layout, no style and no paint. */
      this.video = v
    }
    const v = this.video
    const gen = ++this.gen
    /* THE SRC IS ASSIGNED BEFORE play(), AND BEFORE ANYTHING IS DRAWN. One
       element serves every card, so "which clip is loaded" is state this
       layer owns and has to sequence: point the element at THIS card's
       clip, wait for that resource, then draw. */
    if (v.getAttribute('src') !== p.src) {
      this.loadedGen = -1
      /* Setting `src` starts the resource selection algorithm on its own. An
         explicit `load()` here queues a SECOND one, and that second load
         aborts the play() below: "The play() request was interrupted by a
         new load request", every time, on a video that was in fact
         playing. */
      v.setAttribute('src', p.src)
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

  /* How dark a frame has to be before it counts as no picture at all. A
     quarter of the card's own cover, never less than the absolute floor, and
     the absolute floor alone while no cover has landed. */
  private emptyFloor(coverLum: number): number {
    if (!(coverLum >= 0)) return EMPTY_FLOOR
    return Math.max(EMPTY_FLOOR, coverLum * EMPTY_FRACTION)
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

  /* Draws the current frame into the header-sized canvas, fitted exactly as
     the card's own still is, and marks the texture for re-upload. The sprite
     is only attached once a frame has actually landed, so the cover is never
     replaced by an empty rectangle. */
  private draw(): void {
    const p = this.pending
    const v = this.video
    if (!p || !v || !this.playing) return
    if (this.loadedGen !== this.gen) return
    const iw = v.videoWidth
    const ih = v.videoHeight
    if (!iw || !ih) return
    /* IS THIS FRAME A PICTURE? Measured off the video element itself, before
       the header-sized draw, so an empty frame costs 144 pixel reads and
       nothing else. Under the floor the frame is not drawn, not uploaded and
       not attached, so what stays on screen is the card's own still.
       `meanLuminance` returns -1 when it cannot read the frame at all, and
       an unknown frame is allowed through: refusing what cannot be measured
       would disable the preview on an engine that merely reports
       differently. */
    const lum = meanLuminance(v)
    this.frameLum = lum
    /* THE FLOOR GUARDS THE COVER, AND ONLY THE COVER, so it applies until
       this hover's first real frame has landed and not after it. Once a
       frame is attached there is no cover on screen left to protect, and
       refusing the dark ones from there on does not save a picture: it
       FREEZES one. Measured on the four clips this lane used, with the
       scene grid's always-on form of this test, the darkest clip refused
       113 frames in 1.4 seconds of hover and stood still while Stash's own
       element played every one of them. So a dark passage is the clip's
       content and is drawn; a black opening is not a picture and is not.
       `drew` is reset per hover, so every hover gets the guard again.

       This is the one place this layer parts company with
       `grid-scenes/src/preview.ts`, which holds every dark frame for the
       life of the hover. That grid seeks past its lead-in and so meets far
       fewer of them; this one plays from zero. Written down rather than
       quietly diverged. */
    if (!this.drew && lum >= 0 && lum < this.emptyFloor(p.handle.coverLum)) {
      this.held++
      return
    }
    const bw = p.w
    const bh = p.h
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
    ctx.roundRect(0, 0, bw, bh, this.r.theme.radiusSm)
    ctx.clip()
    /* THE SAME FIT THE CARD'S OWN STILL TAKES, which on an image card is a
       cover into a box TALLER than the one it is seen through (spec.ts's
       F10: Stash gives `.image-card-preview` an explicit 240px at zoom 1 and
       `.image-card-link` clips it to 4:3). The DOM's `<video>` is the same
       element as the DOM's `<img>` and takes the same `object-fit: cover` in
       the same box, so drawing it any other way would make the picture jump
       the moment the clip started. */
    const s = Math.max(bw / iw, p.fitH / ih)
    try {
      ctx.drawImage(v, (bw - iw * s) / 2, (p.fitH - ih * s) / 2, iw * s, ih * s)
    } catch {
      ctx.restore()
      return
    }
    ctx.restore()

    if (!this.texture) {
      this.texture = keepCanvas(Texture.from(this.canvas))
    } else {
      this.texture.source.update()
    }
    this.r.markDirty()
    /* THE TEXTURE OUTLIVES THE HOVER; THE LAYER DOES NOT. `clear()` destroys
       the layer when the pointer leaves but keeps the texture and its
       backing canvas, which are the expensive halves and are card-sized
       rather than card-specific. */
    if (!this.layer) {
      const layer = new Container()
      const sp = new Sprite(this.texture)
      layer.addChild(sp)
      /* AFTER the texture, always: a sprite's size is a scale against the
         texture it holds at that moment. */
      sp.setSize(bw, bh)
      p.handle.insertPreview(layer)
      /* A card unmounted between the hover and the first frame refuses the
         layer and destroys it; holding the reference would leave this layer
         believing it had one attached for the rest of the session. */
      this.layer = layer.destroyed ? null : layer
    }
    this.drew = true
  }

  /* Called once per frame by the controller. With
     `requestVideoFrameCallback` present this only covers the case where the
     callback has not fired yet; without it, it is the whole mechanism. */
  /** A card hovered for its preview: the frame loop stays awake while one is
      loading or playing (grid/src/liteSleep.ts). */
  get active(): boolean {
    return this.pending !== null
  }

  tick(): void {
    if (!this.playing || !this.pending) return
    if (this.rvfc && this.drew) return
    this.draw()
  }

  private dropTexture(): void {
    this.dropLayer()
    if (this.texture) {
      this.texture.destroy(true)
      this.texture = null
    }
    this.drew = false
  }

  /* The card owns where the layer sits and how it is clipped, so it is told
     the layer has gone before the layer is destroyed. A handle left holding
     a destroyed container would place it on the next hover. */
  private dropLayer(): void {
    if (!this.layer) return
    this.pending?.handle.removePreview()
    this.layer.destroy({ children: true })
    this.layer = null
  }

  /** What pictures may show changed: a preview that may not play stops. */
  picsChanged(): void {
    if (this.pending && !picsMotionOk(true)) this.clear()
  }

  clear(): void {
    this.gen++
    this.cancelFrameCallback()
    this.index = -1
    this.dropLayer()
    this.pending = null
    this.playing = false
    this.drew = false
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
    /** whether a real frame has been drawn for this hover */
    drawn: boolean
    /** whether THIS hover's own clip has loaded, not a previous one's */
    loaded: boolean
    /** whether a sprite is attached to the card under the pointer */
    attached: boolean
    /** mean luminance of the last frame measured, 0 to 255, or -1 */
    frameLum: number
    /** the still's own mean luminance for the card under the pointer */
    coverLum: number
    /** how many frames have been refused as empty since the layer was made */
    held: number
    /** how many <video> elements this layer has in the document. Always 0:
        the element is a decode source and is never appended. */
    inDocument: number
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
      frameLum: this.frameLum,
      coverLum: this.pending ? this.pending.handle.coverLum : -1,
      held: this.held,
      inDocument: v && v.isConnected ? 1 : 0,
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
