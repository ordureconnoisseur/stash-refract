import { Container, Graphics, Sprite, Texture } from 'pixi.js'
import { previewVolumeFraction, soundOnPreview } from './pluginApi'
import { CARD_BORDER, RADIUS, meanLuminance, rem } from './plate'
import type { CardHandle, CardSubject, GridRenderer } from './renderer'
import { keepCanvas } from '../../grid/src/liteMemory'
import { picsMotionOk } from '../../grid/src/pics'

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

/* ── THE HOVER SCRUBBER ───────────────────────────────────────────────────

   Stash's `PreviewScrubber` puts a VTT sprite frame over the whole preview
   while the pointer is on the bottom 20px of the card, with a timestamp at the
   right and a marker bar along the bottom edge, and a click there opens the
   scene at that moment. On a Refract card the theme gives all of it sixty
   lines of its own treatment (`08_misc_mid.css`: the 20px hit area at 2246,
   the accent marker, and the minimal-mode block at 4155 that lays the strip
   over the watched-progress bar and fades the chin so the scrub does not
   compete with the title). None of it existed on the canvas card, which is
   round-5's N1: a capability, not a look, on the route this switch defaults on
   for.

   THE PATTERN IS `pages-front/src/preview.ts`'s, COPIED RATHER THAN IMPORTED.
   That bundle is another lane's and the two may not reach across, which is the
   same ruling that sent this bundle's preview the other way. Everything it
   measured is carried with it, and `docs/briefs/front-inventory/BUILD_LOG.md`
   is where the numbers are; the short version:

     .hover-scrubber            the card's bottom 20px, inside the 1px rim
     .hover-scrubber-indicator  4px tall, `bottom` -20px at rest and 0 hovered,
                                `transition: bottom 0.2s ease-in-out`
     .hover-scrubber-indicator-marker  5px tall, bottom-aligned in the
                                indicator, `rgb(var(--accent-rgb))` in minimal
                                mode, width `(activeIndex + 1) / totalSprites`
     .scrubber-timestamp        Albert Sans 400 1rem, the accent at opacity
                                0.75, `text-shadow: 0 0 3px #000`, right
                                0.7rem, bottom `calc(20px + 0.25rem)`
     .card-section              fades to opacity 0 over 0.18s while the strip
                                is hovered
     the sprite frame           one 160 by 90 VTT tile scaled by Stash's
                                `scaleToFit`, drawn over the whole picture

   The index is Stash's own arithmetic and not an invention:
   `i = round(offsetX / width * (totalSprites - 1))`, clamped, with the
   marker's width `(i + 1) / totalSprites`.

   WHAT THE SPRITE FRAME COVERS, AND WHAT ESCAPES IT. The frame is the last
   child of `.scene-card-preview`, so on the DOM card it goes over the studio
   overlay, the performer avatars and the count pills. Two things escape it:
   the chin, because `.card-section` is outside `.video-section` altogether
   (which is the whole reason the theme has a rule fading the chin and no rule
   for anything else), and the watched-progress bar, which is a sibling of the
   chin at z-index 6 rather than a child of it, so it neither fades nor is
   covered. The card's own rim escapes too, being a border on an ancestor. So
   the layer is re-parented for a scrub, to a depth above the plate's pills and
   below the chin, and the plate is split at the chin's own top edge (and again
   at the progress bar's, when there is one) into sub-frames of ONE baked
   source: no second bake, no second upload. `renderer.ts` has that half.

   The rating banner and the tier ribbon need no such care: this card already
   takes both to alpha 0 for the whole of a hover (`syncFurniture`), and a
   scrub only happens inside one. */

/* The scrubber's geometry, in card pixels. */
const SCRUB_H = 20
const MARK_H = 5
/* `bottom: -100%` of a 20px box, so the marker travels 20px. */
const IND_TRAVEL = 20
const RISE_MS = 200
/* `.card-section { transition: opacity 0.18s }` in the theme. */
const CHIN_MS = 180
const TS_SIZE = 1 /* rem */
const TS_LINE = 21
const TS_RIGHT = 0.7 /* rem */
const TS_BOTTOM = SCRUB_H + 0.25 * 14 /* `calc(20px + 0.25rem)` */
const TS_ALPHA = 0.75
const TS_TRACK = 0.005 /* em */

/* Stash's own default when a scene's VTT has not been read yet: a 9 by 9
   sprite grid. `PreviewScrubber` renders the strip with this number from its
   first render and only replaces it once the VTT has landed, so the strip is
   live before the sheet is, and the index a first move names is computed
   against it. That transient is in the theme's own numbers and is reproduced
   rather than smoothed away. */
const DEFAULT_SPRITES = 81

/* CSS `ease-in-out` is cubic-bezier(0.42, 0, 0.58, 1). The symmetric
   smoothstep is within 0.01 of it across the whole unit interval, which is a
   fifth of a pixel over a 20px travel. */
function easeInOut(t: number): number {
  const c = t < 0 ? 0 : t > 1 ? 1 : t
  return c * c * (3 - 2 * c)
}

/* Stash's `TextUtils.secondsToTimestamp`, which shows 0:00 rather than nothing
   at the head of the strip. `plate.ts`'s own `timestamp` answers null for
   zero, because a zero-length file has no duration to show; a scrubber at
   index 0 does. */
export function scrubTimestamp(seconds: number): string {
  const total = Math.trunc(Math.max(0, seconds))
  const sec = total % 60
  const min = Math.floor(total / 60) % 60
  const hr = Math.floor(total / 3600)
  const two = (n: number): string => (n < 10 ? '0' + n : String(n))
  if (hr > 0) return hr + ':' + two(min) + ':' + two(sec)
  return min + ':' + two(sec)
}

interface SpriteTile {
  url: string
  start: number
  x: number
  y: number
  w: number
  h: number
}

interface SheetEntry {
  /** null while the vtt has not been read, and after a vtt that had none */
  tiles: SpriteTile[] | null
  sheet: HTMLImageElement | null
  loading: boolean
}

/* One entry per scene whose strip has been touched. Small, and capped, so a
   long session of hovering does not hold every sprite sheet of a 250-card
   page. */
const SHEETS = new Map<string, SheetEntry>()
const SHEET_MAX = 24

/* Stash's `getSpriteInfo`: every cue whose payload is `<file>#xywh=x,y,w,h`.
   videojs-vtt.js is not on the plugin API and this is the whole of what a card
   needs from it, so the two lines of a cue that matter are read directly. A
   payload with no `#xywh` is skipped, exactly as Stash's `oncue` skips it. */
function parseVtt(text: string, base: string): SpriteTile[] {
  const out: SpriteTile[] = []
  let start = -1
  /* Split on the newline alone: `trim()` below takes the carriage return off a
     CRLF file, so the pattern needs no second character. */
  for (const raw of text.split(/\n/)) {
    const line = raw.trim()
    const arrow = line.indexOf('-->')
    if (arrow > 0) {
      start = parseClock(line.slice(0, arrow).trim())
      continue
    }
    if (start < 0) continue
    const m = /^([^#]*)#xywh=(\d+),(\d+),(\d+),(\d+)$/i.exec(line)
    if (!m) continue
    let url = base
    try {
      url = new URL(m[1], base).href
    } catch {
      /* a cue whose file cannot be resolved keeps the vtt's own url: wrong,
         but it cannot throw, and the image load then fails, which draws no
         frame, which is the answer a missing sheet already gives */
    }
    out.push({
      url,
      start,
      x: Number(m[2]),
      y: Number(m[3]),
      w: Number(m[4]),
      h: Number(m[5]),
    })
    start = -1
  }
  return out
}

function parseClock(v: string): number {
  const parts = v.split(':')
  if (!parts.length) return -1
  let s = 0
  for (const part of parts) {
    const n = parseFloat(part)
    if (!Number.isFinite(n)) return -1
    s = s * 60 + n
  }
  return s
}

/* The sheet for one scene, fetched on the first hover of its strip and not
   before, which is when Stash fetches it (`hasLoaded` flips on the first
   `activeIndex`). */
function sheetFor(scene: CardSubject): SheetEntry | null {
  const vtt = scene.paths?.vtt
  if (!vtt) return null
  const hit = SHEETS.get(scene.id)
  if (hit) return hit
  const entry: SheetEntry = { tiles: null, sheet: null, loading: true }
  SHEETS.set(scene.id, entry)
  if (SHEETS.size > SHEET_MAX) {
    const oldest = SHEETS.keys().next().value
    if (oldest !== undefined && oldest !== scene.id) SHEETS.delete(oldest)
  }
  void fetch(vtt)
    .then((r) => (r.ok ? r.text() : null))
    .then((text) => {
      entry.loading = false
      if (text == null) return
      const tiles = parseVtt(text, vtt)
      if (!tiles.length) return
      entry.tiles = tiles
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        entry.sheet = img
      }
      img.src = tiles[0].url
    })
    .catch(() => {
      entry.loading = false
    })
  return entry
}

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
  /* The marker bar, which is the one piece of the scrubber that is NOT in the
     shared frame texture: it has to sit above the chin the way
     `.hover-scrubber`'s z-index 7 sits above the chin's 4, and its width
     changes with every pointer move. */
  private bar: Container | null = null
  private mark: Graphics | null = null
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
  /** whether the attached layer is at the scrub frame's depth */
  private layerOver = false
  /* ── the scrubber ── */
  private scrubIndex: number | null = null
  private scrubDrawn: number | null = null
  /* The marker's rise and the chin's fade, on their own clocks because the
     theme gives them different durations (0.2s and 0.18s). */
  private riseFrom = 0
  private riseTo = 0
  private riseAt = 0
  private rise = 0
  private chinFrom = 1
  private chinTo = 1
  private chinAt = 0
  private chin = 1
  private markWidth = -1
  /* The hovered card's rendered size over its layout size: 1.04 while the
     card is scaled, 1 otherwise. Stash's scrubber reads a RENDERED box in two
     places and treats the answer as layout pixels, so this factor is part of
     both its index and its tile scale. Read from the hit rect on every move,
     as Stash reads its own. */
  private renderScale = 1
  /* What the last move on the strip actually saw. The index is Stash's own
     arithmetic over these three, so a disagreement with the DOM card is
     answerable rather than guessable. */
  private lastX = -1
  private lastY = -1
  private lastN = -1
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
    this.clear()
    /* Nothing moves on a card whose pictures the page hides or keeps
       blurred under the pointer (SFW Switch's "never unblur", Image
       Blackout; grid/src/pics.ts): neither the preview nor the strip. */
    if (!picsMotionOk(true)) return
    /* THE CARD IS PENDING WHETHER OR NOT ITS VIDEO CAN PLAY, because the
       scrubber is a different file and a separate path: Stash's own card shows
       a strip for a scene whose preview is missing, since `PreviewScrubber`
       asks only for the vtt. This used to return before `pending` was set, so
       a missing preview would have cost the strip too. */
    this.pending = { index, scene, handle, x, y, w, h }
    this.index = index
    const src = scene.paths?.preview
    if (!src || BAD_SRC.has(src)) {
      /* No preview file, or one that has already refused to load. Nothing
         plays and the cover stays, which is the honest answer and is what
         the theme's own card shows for the same scene. Every other card on
         the page still previews. */
      if (src) {
        this.refused = src
        this.refusals++
      }
      return
    }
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
  /* ── the scrubber ─────────────────────────────────────────────────────── */

  /** How many sprites the strip believes the scene has, right now. */
  private tileCount(): number {
    const p = this.pending
    if (!p) return DEFAULT_SPRITES
    const e = SHEETS.get(p.scene.id)
    return e && e.tiles ? e.tiles.length : DEFAULT_SPRITES
  }

  /** Whether this scene has a strip at all: Stash draws none without a vtt. */
  private hasStrip(): boolean {
    const p = this.pending
    if (!p || !p.scene.paths?.vtt) return false
    const e = SHEETS.get(p.scene.id)
    /* `spriteInfo === null` in Stash means the fetch came back not-ok and the
       whole scrubber returns null. Here that is a finished load with no
       tiles. */
    return !e || e.loading || !!e.tiles
  }

  /* The pointer has moved inside the card. `x` and `y` are the card's own
     coordinates, which is what `offsetX` on the hit rect gives: the hit covers
     the whole card, and Stash's `HoverScrubber` reads `offsetX` against the
     strip's own box, which starts inside the card's 1px rim. `renderedW` is the
     hit's own `getBoundingClientRect().width`, for the reason below.

     THE DIVISOR IS THE RENDERED WIDTH, NOT THE LAYOUT WIDTH, and that is
     Stash's line rather than a choice: `getActiveIndex` takes `offsetX`, which
     is in the element's OWN untransformed coordinates, and divides it by
     `e.currentTarget.getBoundingClientRect().width`, which is the box after
     every transform on it. On a card that scales 1.04 under the pointer the two
     are not the same number, so the index is compressed by the hover scale and
     the last four per cent of a scene cannot be reached by scrubbing. Measured
     on the DOM card at 1440: the pointer at 94 per cent of the strip names tile
     71 of 81 and the marker reads 87.65 per cent, not 94. Dividing by the
     layout width here instead would have been the tidier arithmetic and a
     different answer from the card beside it, which is the one thing this
     cannot be. */
  move(handle: CardHandle, x: number, y: number, renderedW: number): void {
    const p = this.pending
    if (!p || p.handle !== handle) return
    const inStrip =
      this.hasStrip() && y >= p.h - CARD_BORDER - SCRUB_H && y <= p.h - CARD_BORDER
    if (!inStrip) {
      this.setScrub(null)
      return
    }
    const layout = p.w - CARD_BORDER * 2
    /* The strip is the card's inner box, so its rendered width is the card's in
       the same proportion. A rect of zero (a card mid-unmount) falls back to the
       layout width rather than dividing by nothing. */
    const k = renderedW > 0 ? renderedW / p.w : 1
    if (Math.abs(k - this.renderScale) > 0.0005) {
      /* The tile's scale is a function of this factor, so a drawn tile is stale
         when it changes: a card that stops scaling mid-scrub would otherwise
         keep the picture it was drawn at. */
      this.renderScale = k
      this.scrubDrawn = null
    }
    const width = layout * this.renderScale
    const n = this.tileCount()
    const i = Math.round(((x - CARD_BORDER) / width) * (n - 1))
    this.lastX = x
    this.lastY = y
    this.lastN = n
    this.setScrub(i < 0 ? 0 : i >= n ? n - 1 : i)
    /* Stash loads the vtt on the first hover of the strip and not before. */
    sheetFor(p.scene)
  }

  /* The pointer has left the strip's own element without leaving the card: it
     is on a performer circle, a count pill, the checkbox or a control another
     plugin appended. Stash's `.hover-scrubber-area` answers its own
     `onMouseLeave` the same way. */
  offStrip(handle: CardHandle): void {
    const p = this.pending
    if (!p || p.handle !== handle) return
    this.setScrub(null)
  }

  private setScrub(i: number | null): void {
    const p = this.pending
    if (!p || this.scrubIndex === i) return
    const was = this.scrubIndex
    this.scrubIndex = i
    const now = performance.now()
    if ((was === null) !== (i === null)) {
      this.riseFrom = this.rise
      this.riseTo = i === null ? 0 : 1
      this.riseAt = now
      this.chinFrom = this.chin
      this.chinTo = i === null ? 1 : 0
      this.chinAt = now
    }
    if (i === null) {
      /* Back to the video, which means the frame the shared canvas holds is a
         scrub tile and has to be replaced. */
      this.scrubDrawn = null
      this.drew = false
    }
    /* The chin and the progress bar move the moment the scrub starts, not when
       a tile is drawn: a scene whose preview file is missing has a strip and no
       video, so a depth change that waited for a frame would never come. */
    if (!p.handle.isDead()) p.handle.setScrubDepth(i !== null)
    this.r.markDirty()
  }

  /** Where a click on the strip would go, in seconds, or null if the pointer
      is not on it or the sheet has not landed. */
  scrubStart(): number | null {
    const p = this.pending
    if (!p || this.scrubIndex === null) return null
    const e = SHEETS.get(p.scene.id)
    if (!e || !e.tiles || !e.tiles.length) return null
    const i = Math.min(this.scrubIndex, e.tiles.length - 1)
    return e.tiles[i].start
  }

  /** Whether the pointer is on the strip, which is what changes the cursor. */
  onStrip(): boolean {
    return this.scrubIndex !== null
  }

  /* ── drawing ──────────────────────────────────────────────────────────── */

  /* ONE canvas, ONE texture and ONE sprite for the whole grid, shared by the
     video frame and the scrub tile: they are card-sized rather than
     card-specific, so a scrub costs no second upload path. */
  private frameCanvas(bw: number, bh: number): CanvasRenderingContext2D | null {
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
    if (!ctx) return null
    ctx.setTransform(res, 0, 0, res, 0, 0)
    return ctx
  }

  private draw(): void {
    const p = this.pending
    const v = this.video
    if (!p || !v || !this.playing) return
    /* A scrub owns the shared canvas while it is running. */
    if (this.scrubIndex !== null) return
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
    const ctx = this.frameCanvas(bw, bh)
    if (!ctx) return
    ctx.save()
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
    this.upload(bw, bh)
    this.drew = true
  }

  /* The scrubber's own frame: one sprite-sheet tile over the whole picture,
     with the timestamp at the right. */
  private drawScrub(): void {
    const p = this.pending
    if (!p || this.scrubIndex === null) return
    const e = SHEETS.get(p.scene.id)
    if (!e || !e.tiles || !e.sheet) return
    const i = Math.min(this.scrubIndex, e.tiles.length - 1)
    if (this.scrubDrawn === i) return
    const tile = e.tiles[i]
    const bw = p.w - 2
    const bh = p.h - 2
    const ctx = this.frameCanvas(bw, bh)
    if (!ctx) return
    ctx.save()
    ctx.clearRect(0, 0, bw, bh)
    ctx.beginPath()
    ctx.roundRect(0, 0, bw, bh, RADIUS)
    ctx.clip()
    /* Stash's `scaleToFit`: max for a landscape tile, min for a portrait one.
       The DOM then shrinks the flex item to the card's own width rather than
       centring it, so a landscape tile is cropped from the RIGHT and not
       evenly, and its HEIGHT is left to overflow and is centred, so a landscape
       tile also loses a band top and bottom. All three reproduced.

       AND THE FIT IS AGAINST THE RENDERED BOX, which is the second place Stash
       reads one and treats the answer as layout pixels: `scaleToFit` takes
       `imageParent.getBoundingClientRect()`, so on a card scaled 1.04 under the
       pointer the tile is drawn four per cent larger than the box it is drawn
       into. Measured on the DOM card at 1440: the parent's layout box is
       271.19 by 157.53 and the style this puts on the tile is 291.258 by
       163.833, which is 160 by 90 times 1.8204, and 1.8204 is
       max(282.03/160, 163.83/90) off the RENDERED box. Fitting to the layout
       box instead gives 1.7503, four per cent small, and the whole picture is
       then a different crop from the card beside it: that alone was 13.2 mean
       channel levels over the picture. */
    const k = this.renderScale
    const s =
      tile.w > tile.h
        ? Math.max((bw * k) / tile.w, (bh * k) / tile.h)
        : Math.min((bw * k) / tile.w, (bh * k) / tile.h)
    const dw = tile.w * s
    const dh = tile.h * s
    const dx = dw > bw ? 0 : (bw - dw) / 2
    const dy = (bh - dh) / 2
    try {
      ctx.drawImage(e.sheet, tile.x, tile.y, tile.w, tile.h, dx, dy, dw, dh)
    } catch {
      ctx.restore()
      return
    }
    ctx.restore()
    this.drawTimestamp(ctx, tile.start, bw, bh)
    this.upload(bw, bh)
    this.scrubDrawn = i
    this.drew = true
  }

  private drawTimestamp(
    ctx: CanvasRenderingContext2D,
    start: number,
    bw: number,
    bh: number,
  ): void {
    const a = this.r.accent
    const size = rem(TS_SIZE)
    ctx.save()
    ctx.globalAlpha = TS_ALPHA
    ctx.font = '400 ' + size + 'px "Albert Sans", system-ui, sans-serif'
    try {
      ctx.letterSpacing = size * TS_TRACK + 'px'
    } catch {
      /* older engines: tracking is cosmetic */
    }
    ctx.textAlign = 'right'
    ctx.textBaseline = 'alphabetic'
    ctx.shadowColor = 'rgba(0,0,0,1)'
    ctx.shadowBlur = 3
    ctx.fillStyle = 'rgb(' + a[0] + ',' + a[1] + ',' + a[2] + ')'
    /* The 21px line box ends TS_BOTTOM above the picture's bottom edge; the
       baseline sits at the box's own ascent, the way `baselineFor` puts it in
       the plate. The canvas is the card's INNER box, so the 1px rim is already
       paid for by the sprite's own offset. */
    const boxBottom = bh - TS_BOTTOM
    const m = ctx.measureText('Hxg')
    const asc = m.fontBoundingBoxAscent
    const desc = m.fontBoundingBoxDescent
    const base =
      Number.isFinite(asc) && Number.isFinite(desc) && asc + desc > 0
        ? boxBottom - (TS_LINE - (asc + desc)) / 2 - desc
        : boxBottom - TS_LINE * 0.25
    ctx.fillText(scrubTimestamp(start), bw - rem(TS_RIGHT), base)
    ctx.restore()
  }

  /* THE TEXTURE OUTLIVES THE HOVER; THE LAYER DOES NOT. `clear()` destroys the
     layer when the pointer leaves but keeps the texture and its backing
     canvas, which are the expensive halves and are card-sized rather than
     card-specific. So "have I got a texture" is not the same question as "is a
     sprite attached to the card under the pointer", and answering the second
     with the first is what made the preview a once-per-page-load feature: from
     the second hover on, frames were decoded, drawn into the canvas and
     uploaded to a texture that no card was showing. */
  private upload(bw: number, bh: number): void {
    const p = this.pending
    if (!p || !this.canvas) return
    if (!this.texture) {
      this.texture = keepCanvas(Texture.from(this.canvas))
    } else {
      this.texture.source.update()
    }
    const over = this.scrubIndex !== null
    if (!this.layer || this.layer.destroyed) {
      const layer = new Container()
      const sp = new Sprite(this.texture)
      sp.position.set(1, 1)
      /* AFTER the texture, always: a sprite's size is a scale against the
         texture it holds at that moment. */
      sp.setSize(bw, bh)
      layer.addChild(sp)
      p.handle.placePreview(layer, over)
      /* A card unmounted between the hover and the first frame refuses the
         layer and destroys it; holding the reference would leave this layer
         believing it had one attached for the rest of the session. */
      this.layer = layer.destroyed ? null : layer
      this.layerOver = over
    } else if (this.layerOver !== over) {
      /* The mode changed under a layer that is already attached: same sprite,
         same texture, a different depth. */
      this.layerOver = over
      p.handle.placePreview(this.layer, over)
    }
    /* Lite mode renders only when something changed, and a new frame is
       exactly that. */
    this.r.markDirty()
  }

  /* Called once per frame by the controller. With
     `requestVideoFrameCallback` present the video branch only covers the case
     where the callback has not fired yet; without it, it is the whole
     mechanism. The scrubber has no callback of its own and runs here. */
  /** A card hovered for its preview: the frame loop stays awake while one is
      loading, playing or easing (grid/src/liteSleep.ts). */
  get active(): boolean {
    return this.pending !== null
  }

  tick(): void {
    if (!this.pending) return
    if (this.scrubIndex !== null) this.drawScrub()
    else if (this.playing && !(this.rvfc && this.drew)) this.draw()
    this.animate()
  }

  /* The marker's rise and the chin's fade. Both are finished when the clocks
     run out, and the bar is dropped once it is fully down and the pointer has
     gone, so a grid at rest carries no scrubber objects at all. */
  private animate(): void {
    const p = this.pending
    if (!p) return
    if (this.rise === this.riseTo && this.chin === this.chinTo && !this.bar) return
    const now = performance.now()
    const r =
      this.riseFrom + (this.riseTo - this.riseFrom) * easeInOut((now - this.riseAt) / RISE_MS)
    const c =
      this.chinFrom + (this.chinTo - this.chinFrom) * easeInOut((now - this.chinAt) / CHIN_MS)
    const moved = Math.abs(r - this.rise) > 0.001 || this.wantMarkWidth() !== this.markWidth
    this.rise = r
    if (Math.abs(c - this.chin) > 0.001) {
      this.chin = c
      if (!p.handle.isDead()) p.handle.setChinAlpha(c)
      this.r.markDirty()
    }
    if (r <= 0.0005 && this.scrubIndex === null) {
      this.rise = 0
      this.dropBar()
      return
    }
    if (moved || !this.bar) {
      this.paintBar()
      this.r.markDirty()
    }
  }

  private wantMarkWidth(): number {
    const i = this.scrubIndex
    if (i === null) return this.markWidth
    return (i + 1) / this.tileCount()
  }

  /* The marker bar. A Graphics rather than a baked texture because its width
     changes with every pointer move, and one rectangle per move is cheaper
     than a bake. It is CLIPPED to the card's rounded inner box by hand,
     because `.hover-scrubber` is `overflow: hidden` inside a `.video-section`
     the theme rounds: on the DOM card the bar's left end starts a few columns
     in from the card's own edge, not at column 1. */
  private paintBar(): void {
    const p = this.pending
    if (!p || p.handle.isDead()) return
    const frac = this.wantMarkWidth()
    if (frac < 0) return
    this.markWidth = frac
    if (!this.bar || this.bar.destroyed) {
      const c = new Container()
      const g = new Graphics()
      c.addChild(g)
      const clip = new Graphics()
      clip.roundRect(CARD_BORDER, CARD_BORDER, p.w - CARD_BORDER * 2, p.h - CARD_BORDER * 2, RADIUS)
      clip.fill({ color: 0xffffff })
      c.addChild(clip)
      c.mask = clip
      p.handle.insertScrubBar(c)
      this.bar = c.destroyed ? null : c
      this.mark = g
      if (!this.bar) return
    }
    const g = this.mark
    if (!g || g.destroyed) return
    const inner = p.w - CARD_BORDER * 2
    const bottom = p.h - CARD_BORDER
    /* `bottom: -100%` to `bottom: 0` on a 20px box, with the marker
       bottom-aligned in the 4px indicator and one pixel taller than it. */
    const indBottom = bottom + IND_TRAVEL * (1 - this.rise)
    const top = indBottom - MARK_H
    const visible = Math.min(indBottom, bottom) - top
    g.clear()
    if (visible <= 0) return
    const a = this.r.accent
    g.rect(CARD_BORDER, top, Math.max(0, inner * frac), visible)
    g.fill({ color: (a[0] << 16) | (a[1] << 8) | a[2], alpha: 1 })
  }

  private dropBar(): void {
    if (this.bar && !this.bar.destroyed) this.bar.destroy({ children: true })
    this.bar = null
    this.mark = null
    this.markWidth = -1
    this.r.markDirty()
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
    this.scrubDrawn = null
  }

  /** What pictures may show changed: a preview or strip that may not play
      now stops. */
  picsChanged(): void {
    if (this.pending && !picsMotionOk(true)) this.clear()
  }

  clear(): void {
    this.gen++
    this.cancelFrameCallback()
    window.clearTimeout(this.timer)
    this.timer = 0
    this.index = -1
    const p = this.pending
    this.pending = null
    this.playing = false
    this.drew = false
    /* The scrubber goes with the hover, and the chin it faded is handed back
       at full opacity: a card the pointer has left keeps no state of a scrub,
       and one that is being unmounted would otherwise leave its chin
       transparent for the next scene to take that slot. */
    this.scrubIndex = null
    this.scrubDrawn = null
    this.rise = 0
    this.riseFrom = 0
    this.riseTo = 0
    this.chin = 1
    this.chinFrom = 1
    this.chinTo = 1
    this.dropBar()
    if (p && !p.handle.isDead()) {
      p.handle.setScrubDepth(false)
      p.handle.setChinAlpha(1)
    }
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
    /** whether the attached layer is at the scrub frame's depth */
    layerOver: boolean
    /* THE SCRUBBER. A canvas has nothing to inspect, so every one of these is
       a question a probe would otherwise have to answer from pixels: which
       tile the pointer names, how many the strip believes there are, whether
       the sheet has landed, how wide the marker is, where the rise and the
       chin fade have got to, and what a click would open. */
    scrubIndex: number | null
    scrubDrawn: number | null
    tiles: number
    sheet: boolean
    markFrac: number
    rise: number
    chin: number
    barOn: boolean
    start: number | null
    lastX: number
    lastY: number
    lastN: number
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
      layerOver: this.layerOver,
      scrubIndex: this.scrubIndex,
      scrubDrawn: this.scrubDrawn,
      tiles: (() => {
        const p = this.pending
        const e = p ? SHEETS.get(p.scene.id) : undefined
        return e && e.tiles ? e.tiles.length : 0
      })(),
      sheet: (() => {
        const p = this.pending
        const e = p ? SHEETS.get(p.scene.id) : undefined
        return !!(e && e.sheet)
      })(),
      markFrac: this.markWidth,
      rise: +this.rise.toFixed(3),
      chin: +this.chin.toFixed(3),
      barOn: !!this.bar && !this.bar.destroyed,
      start: this.scrubStart(),
      lastX: this.lastX,
      lastY: this.lastY,
      lastN: this.lastN,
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
