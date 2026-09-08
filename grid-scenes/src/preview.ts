import { Container, Sprite, Texture } from 'pixi.js'
import { previewVolumeFraction, soundOnPreview } from './pluginApi'
import { RADIUS, meanLuminance } from './plate'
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
   - Nothing is drawn until a real frame has landed. That is necessary and
     it is not sufficient: a Stash preview's first segment often opens on a
     fade from black, and a black frame is a real, decodable frame, so the
     guard passed and the picture went away anyway. See THE LEAD-IN below.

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
   separately now, and `state()` reports both.

   THE LEAD-IN, AND WHY A HOVER STARTS AT 0.8 SECONDS.

   Stash builds a preview by concatenating N short segments taken across the
   scene (12 of 0.75s by default), so the FIRST segment is the opening of the
   scene, which is very often a fade from black. Measured on the first twenty
   scenes of this library, each preview loaded off screen and seeked:

     nine of the twenty open on a fully black frame (mean luminance 0.0 to
     0.5); at 0.2s they read 0 to 30, at 0.4s 0 to 50, at 0.6s 0 to 80; and
     ALL TWENTY are lit by 0.8s, where the darkest reads 70.5 and the median
     123. The files run 9.02 to 9.21 seconds, which is twelve 0.75-second
     segments, so 0.8s is inside the second segment of every one of them.

   Stash's own card never shows this, not because it handles it but because
   it never starts a video at hover: it mounts a <video> per card at
   `top: -9999px` and an IntersectionObserver plays it as soon as the card is
   on screen, so by the time a pointer arrives the element is seconds past the
   lead-in. The whole point of this layer is that a grid at rest decodes
   nothing, and the price of that is that a hover would otherwise start at
   t = 0 where the black lives. So the element is seeked past the first
   segment before anything is drawn, and the loop restarts there rather than
   at 0.

   AND A FLOOR UNDER IT, because a seek is a cure and not a guarantee. The
   segment length is a server setting this code cannot read, a seek can be
   refused, and a scene can simply be dark. So a frame is measured before it
   is uploaded, and a frame darker than a floor derived from the card's OWN
   COVER is not drawn at all: the cover stays, which is the honest answer to
   "the preview has nothing to show yet" and is what 6.22 asks of a resolving
   state. The floor is relative because no absolute number can be right for
   both a bright card and a genuinely dark scene, and it is a quarter because
   the fade-in frames it exists to refuse read 15 to 25 per cent of their own
   cover while the darkest real content in the twenty reads 53 per cent. */

const HOVER_DELAY = 200

/* Seconds of preview skipped before the first frame is drawn, capped at a
   quarter of the file so a short preview is never seeked past its own middle.
   0.8 is measured: see THE LEAD-IN above. */
const LEAD_IN = 0.8
const LEAD_IN_MAX_FRACTION = 0.25

/* A frame this dark carries no picture at all. The black lead-in frames read
   0.0 to 0.5 on this library and the darkest lit frame reads 64, so the
   absolute floor only has to separate black from ink; the cover-relative one
   does the real work. */
const EMPTY_FLOOR = 3
const EMPTY_FRACTION = 0.25

/* PREVIEW FILES THAT ARE NOT THERE. Stash reports `paths.preview` for every
   scene whether or not the file was ever generated, so a library with an
   unfinished generation sweep serves a 404 on it. Measured by the
   front-inventory lane on this one: a scene with no preview made `play()`
   reject with `NotSupportedError: Failed to load because no supported source
   was found`, and the hover preview was then DEAD FOR THE REST OF THE SESSION
   on every card, because this layer treated that rejection as permanent. A
   missing file costs that card, never the feature: the source is remembered
   and the next hover on it skips the video and keeps its cover, which is what
   the theme's own card does with the same file.

   NOTHING IS PERMANENT ANY MORE. `NotAllowedError` used to be, on the
   reasoning that it is the user agent refusing media outright. It is not: it
   is also what the autoplay policy says to an UNMUTED preview, and this layer
   now plays unmuted when Stash's own setting asks for sound. So that
   rejection mutes the hover and starts it again, and the feature survives. */
const BAD_SRC = new Set<string>()
const BAD_MAX = 200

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
  private lastError: string | null = null
  /* What sound this hover asked for and what it got. Stash's own card renders
     `muted={!soundOnPreview}`; a hover the autoplay policy refuses unmuted is
     demoted to muted and started again, for that hover only. */
  private wantSound = false
  private mutedByPolicy = false
  /* The last source refused for having no playable file, and how many hovers
     have been refused since the layer was made. Both are read by the harness:
     "the preview never started" and "the preview started and drew nothing"
     are different faults with different fixes. */
  private refused: string | null = null
  private refusals = 0
  /* bumped on every begin(), so a rejection or a frame belonging to an
     abandoned hover is ignored */
  private gen = 0
  /* Where this hover's playback starts, in seconds: past the preview's
     first segment. 0 until a duration is known. */
  private offset = 0
  /* The mean luminance of the last frame measured, and how many frames were
     refused for being empty. Both are read by the harness. */
  private frameLum = -1
  private held = 0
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
    const src = scene.paths?.preview
    if (!src || BAD_SRC.has(src)) {
      /* No preview file, or one that has already refused to load. Nothing
         plays and the cover stays, which is the honest answer and is what
         the theme's own card shows for the same scene. Every other card on
         the page still previews. */
      this.clear()
      if (src) {
        this.refused = src
        this.refusals++
      }
      return
    }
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
      /* NOT `loop`, which would take a long hover back to t = 0 and play the
         black lead-in again every nine seconds. The restart is done by hand,
         at the same offset the hover started from. */
      v.loop = false
      v.playsInline = true
      v.preload = 'none'
      v.disableRemotePlayback = true
      /* `loadeddata` is the element saying "the resource I was last pointed
         at is now decodable". It is the only signal that separates this
         hover's frames from the previous hover's, and the draw refuses to
         run until it has fired for the current generation. */
      v.addEventListener('loadeddata', () => {
        this.loadedGen = this.gen
        /* The duration is known from here, and not before it, so this is
           where the lead-in skip can be computed. */
        this.seekPastLeadIn()
      })
      v.addEventListener('ended', () => {
        if (!this.playing) return
        try {
          v.currentTime = this.offset
          const again = v.play()
          if (again && typeof again.catch === 'function') again.catch(() => {})
        } catch {
          /* a preview that will not restart just stops, which is a still
             picture of the scene and not a blank card */
        }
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
      if (this.loadedGen === gen) this.seekPastLeadIn()
    }
    /* SOUND FOLLOWS STASH'S OWN SETTING. Its scene card renders
       `muted={!soundOnPreview}` and sets the element's volume to
       `ui.previewVolume / 100`, so this does the same; with the setting off
       the element is muted and the volume is 0, exactly as there. */
    this.wantSound = soundOnPreview()
    this.mutedByPolicy = false
    v.muted = !this.wantSound
    v.volume = this.wantSound ? previewVolumeFraction() : 0
    this.playing = true
    this.attempt(v.play(), gen, src, v)
    this.schedule(gen)
  }

  /* EVERY play() ATTEMPT GOES THROUGH ONE HANDLER, including the muted retry
     below it. The first cut gave the retry a bare `catch(() => {})`, and the
     unmuted attempt's NotAllowedError arrives first on a source that is also
     404: the retry then swallowed the NotSupportedError that says the file is
     not there, so the source was never remembered and every hover on that
     card paid the 200ms and the load again. Measured: `badSources` stayed 0
     across two hovers on two scenes whose preview answers 404.

     NOTHING HERE DISABLES THE FEATURE. An AbortError is ordinary, this
     layer's own pause(). A NotAllowedError on an UNMUTED preview is the
     autoplay policy, and the answer is to mute THIS hover and start it again;
     on an already muted one there is nothing left to try and the cover stays.
     A NotSupportedError is one file that will not load, and it costs that
     card only. */
  private attempt(
    started: Promise<void> | undefined,
    gen: number,
    src: string,
    v: HTMLVideoElement,
  ): void {
    if (!started || typeof started.catch !== 'function') return
    started.catch((e: unknown) => {
      /* A rejection for a hover the pointer has already left is this layer's
         own pause() and means nothing. */
      if (gen !== this.gen) return
      const name = e instanceof Error ? e.name : String(e)
      this.lastError = e instanceof Error ? e.name + ': ' + e.message : String(e)
      if (name === 'NotAllowedError') {
        if (!v.muted) {
          v.muted = true
          v.volume = 0
          this.mutedByPolicy = true
          this.attempt(v.play(), gen, src, v)
        }
        return
      }
      if (name === 'NotSupportedError') this.markBad(src)
    })
  }

  /* This source will not play. Stop the video and leave everything else
     standing: the card keeps its cover, every other card still previews, and
     the next hover on THIS card skips straight to the cover with no wait. */
  private markBad(src: string): void {
    BAD_SRC.add(src)
    if (BAD_SRC.size > BAD_MAX) {
      const oldest = BAD_SRC.values().next().value
      if (oldest !== undefined) BAD_SRC.delete(oldest)
    }
    this.refused = src
    this.refusals++
    this.clear()
  }

  /* Move the element past the preview's first segment, once its duration is
     known. A refused or unsupported seek is not an error: the floor in
     `draw()` is what actually guarantees the cover is never replaced by an
     empty frame, and this only makes the wait short. */
  private seekPastLeadIn(): void {
    const v = this.video
    if (!v) return
    const d = v.duration
    const off = Number.isFinite(d) && d > 0 ? Math.min(LEAD_IN, d * LEAD_IN_MAX_FRACTION) : 0
    this.offset = off
    if (off > 0 && v.currentTime < off) {
      try {
        v.currentTime = off
      } catch {
        /* an element that will not seek keeps its own time */
      }
    }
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
    /* IS THIS FRAME A PICTURE? Measured off the video element itself, before
       the card-sized draw, so an empty frame costs 144 pixel reads and
       nothing else. Under the floor the frame is not drawn, not uploaded and
       not attached, so what stays on screen is the cover. `meanLuminance`
       returns -1 when it cannot read the frame at all, and an unknown frame
       is allowed through: refusing what cannot be measured would disable the
       preview on an engine that merely reports differently. */
    const lum = meanLuminance(v)
    this.frameLum = lum
    if (lum >= 0 && lum < this.emptyFloor(p.handle.coverLum)) {
      this.held++
      return
    }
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
    /** how many sources have refused to load, and the last of them */
    badSources: number
    refusals: number
    refused: string | null
    /** what Stash's soundOnPreview asked for, and what the element got */
    sound: boolean
    muted: boolean
    mutedByPolicy: boolean
    volume: number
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
    /** where this hover started, in seconds past the preview's lead-in */
    offset: number
    /** mean luminance of the last frame measured, 0 to 255, or -1 */
    frameLum: number
    /** the cover's own mean luminance for the card under the pointer */
    coverLum: number
    /** how many frames have been refused as empty since the layer was made */
    held: number
  } {
    const v = this.video
    return {
      active: this.playing,
      index: this.index,
      src: v ? v.getAttribute('src') : null,
      badSources: BAD_SRC.size,
      refusals: this.refusals,
      refused: this.refused,
      sound: this.wantSound,
      muted: v ? v.muted : true,
      mutedByPolicy: this.mutedByPolicy,
      volume: v ? v.volume : 0,
      error: this.lastError,
      ready: v ? v.readyState : -1,
      paused: v ? v.paused : true,
      vw: v ? v.videoWidth : 0,
      drawn: this.drew,
      loaded: this.loadedGen === this.gen,
      attached: !!this.layer && !this.layer.destroyed,
      offset: this.offset,
      frameLum: this.frameLum,
      coverLum: this.pending ? this.pending.handle.coverLum : -1,
      held: this.held,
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
