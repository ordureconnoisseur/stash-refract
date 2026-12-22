import { Container, Graphics, Sprite, Texture } from 'pixi.js'
import { RADIUS } from './frame'
import { CARD_BORDER, chinHeight, rem } from './scene-plate'
import type { RGB } from '../../grid/src/tiers'
import type { SceneSubject } from './subject'
import { keepCanvas } from '../../grid/src/liteMemory'
import { picsMotionOk } from '../../grid/src/pics'

/* The scene card's hover preview and its scrubber, drawn on the row's canvas.

   THE PATTERN IS THE SCENE GRID'S, COPIED RATHER THAN IMPORTED, because
   `grid-scenes/` is another lane's bundle and this one may not reach across.
   Everything it learned is carried with it: one media element for the whole
   page, frames through a 2D canvas to a canvas texture, the black lead-in
   seek, the luminance floor, hover gating and the manual restart. The reasons
   are recorded in `docs/briefs/scenegrid-fixes-3/BUILD_LOG.md` N1 and in
   `grid-scenes/src/preview.ts`; the short version:

   - Stash's own card mounts a <video> PER CARD at `top: -9999px` and an
     IntersectionObserver plays it as soon as the card is on screen. A home
     page of 75 scene cards therefore decodes 75 streams whether or not
     anyone is pointing at one. This draws the thing the user can see and
     nothing else: ONE video element for the whole page, created on the first
     hover and reused, started after the same 200ms Stash waits.
   - The frame goes through a 2D canvas and NOT a Pixi video texture. Measured
     on this machine's ANGLE/D3D11 stack, a genuinely playing video read back
     through Pixi's extract as `lum 0` while `drawImage(video)` into a 2D
     canvas at the same instant read 110 to 122. Pixi's `VideoSource` also
     attaches listeners that recurse to a stack overflow when a second `src`
     is assigned to the same element.
   - A frame darker than a floor derived from the card's OWN COVER is not
     drawn at all, so the cover is never replaced by an empty rectangle: a
     Stash preview's first segment is the opening of the scene, which is very
     often a fade from black, and a black frame is a real decodable frame.

   WHAT IS NEW HERE, AND WHY.

   ONE LAYER FOR THE WHOLE PAGE, NOT ONE PER ROW. The front page draws up to
   eight rows, each with its own WebGL context, and a pointer is on one card
   of one row. So the video element, the frame canvas and the texture are
   module state and the layer is a singleton; only the SPRITE is per card,
   created on the hover's first frame and destroyed when the pointer leaves.
   Confusing those two is what once made the scene grid's preview a
   once-per-page-load feature.

   THE SCRUBBER IS DRAWN INTO THE SAME CANVAS. Stash's `PreviewScrubber` puts
   a VTT sprite frame over the whole preview while the pointer is on the
   bottom 20px of the card, with a timestamp at the right and a marker bar
   along the bottom edge. The frame and the timestamp are one more thing to
   paint into the card-sized canvas this file already owns, so the scrubber
   costs no second texture and no second element; only the marker is its own
   object, because it has to sit ABOVE the plate the way `.hover-scrubber`'s
   `z-index: 7` sits above the chin.

   MEASURED OFF THE THEME'S OWN DOM CARD at 1440, card 320 by 191.95:

     .hover-scrubber          card-relative (1, 170.95), 318 by 20
     .hover-scrubber-indicator  318 by 4, `bottom` -20px at rest, 0 hovered,
                                `transition: bottom 0.2s ease-in-out`
     .hover-scrubber-indicator-marker  5px tall, bottom-aligned in the
                                indicator, `background-color: rgb(accent)`,
                                width `(activeIndex + 1) / totalSprites`
     .scrubber-timestamp      Albert Sans 400 14px, `rgb(accent)` at opacity
                                0.75, `text-shadow: 0 0 3px #000`,
                                right 9.8px, bottom 23.5px, line box 21px
     .card-section            fades to opacity 0 over 0.18s while the
                                scrubber is hovered
     the sprite frame         160 by 90 tile scaled by Stash's `scaleToFit`
                                (max for a landscape tile), drawn from the
                                left because the flex item is shrunk to the
                                318px box rather than centred in it

   The index the pointer names is Stash's own arithmetic, reproduced rather
   than invented: `i = round(offsetX / width * (totalSprites - 1))`, clamped,
   and the marker's width is `(i + 1) / totalSprites`. Measured against the
   theme's card at eight pointer positions, the two agree at every one. */

const HOVER_DELAY = 200

/* Seconds of preview skipped before the first frame is drawn, capped at a
   quarter of the file so a short preview is never seeked past its own
   middle. 0.8 is measured; see the scene grid's build log. */
const LEAD_IN = 0.8
const LEAD_IN_MAX_FRACTION = 0.25

/* A frame this dark carries no picture at all. */
const EMPTY_FLOOR = 3
const EMPTY_FRACTION = 0.25

/* The scrubber's geometry, in card pixels. */
const SCRUB_H = 20
const MARK_H = 5
const IND_H = 4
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
   sprite grid. `PreviewScrubber` renders the strip with this number from the
   first render and only replaces it once the VTT has landed, so the strip is
   live before the sheet is. */
const DEFAULT_SPRITES = 81

/* CSS `ease-in-out` is cubic-bezier(0.42, 0, 0.58, 1). Newton on the x
   polynomial is more than this needs; the symmetric smoothstep below is
   within 0.01 of it across the whole unit interval, which is a fifth of a
   pixel over a 20px travel. */
function easeInOut(t: number): number {
  const c = t < 0 ? 0 : t > 1 ? 1 : t
  return c * c * (3 - 2 * c)
}

/* Stash's `TextUtils.secondsToTimestamp`, which shows 0:00 rather than
   nothing at the head of the strip. `subject.ts` has the card's own version,
   which answers null for zero because a zero-length file has no duration to
   show; a scrubber at index 0 does. */
export function scrubTimestamp(seconds: number): string {
  const total = Math.trunc(Math.max(0, seconds))
  const s = total % 60
  const m = Math.floor(total / 60) % 60
  const h = Math.floor(total / 3600)
  const two = (n: number): string => (n < 10 ? '0' + n : String(n))
  if (h > 0) return h + ':' + two(m) + ':' + two(s)
  return m + ':' + two(s)
}

/* The mean luminance of a frame, Rec. 709, off a 16 by 9 scratch canvas: 144
   pixel reads, whatever the source. -1 means the frame could not be read at
   all, and an unknown frame is allowed through everywhere this is used,
   because refusing what cannot be measured would disable the preview on an
   engine that merely reports differently. */
const LUM_W = 16
const LUM_H = 9
let lumCanvas: HTMLCanvasElement | null = null
let lumCtx: CanvasRenderingContext2D | null = null
export function meanLuminance(src: CanvasImageSource): number {
  try {
    if (!lumCanvas) {
      lumCanvas = document.createElement('canvas')
      lumCanvas.width = LUM_W
      lumCanvas.height = LUM_H
      lumCtx = lumCanvas.getContext('2d', { willReadFrequently: true })
    }
    const ctx = lumCtx
    if (!ctx) return -1
    ctx.clearRect(0, 0, LUM_W, LUM_H)
    ctx.drawImage(src, 0, 0, LUM_W, LUM_H)
    const d = ctx.getImageData(0, 0, LUM_W, LUM_H).data
    let sum = 0
    for (let i = 0; i < d.length; i += 4) {
      sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
    }
    return sum / (d.length / 4)
  } catch {
    return -1
  }
}

/* What a card has to offer this layer. `SceneCardHandle` implements it; the
   layer never reaches into the card for anything else. */
export interface PreviewCard {
  /** the card's own cover luminance, 0 to 255, or -1 while none has landed */
  readonly coverLum: number
  /* Put the frame layer where Stash's own element sits, which is not one
     depth but two. The <video> is the FIRST child of `.scene-card-preview`,
     under the studio overlay, the avatars, the pills and the banner. The
     scrubber's sprite frame is the LAST child of the same box, so it covers
     every one of them; only the chin escapes it, because the chin is outside
     `.video-section` altogether, which is why the theme has a rule to fade
     the chin and no rule for anything else. Measured side by side: on the
     DOM card mid-scrub the studio logo, the avatars, the count pills and the
     rating badge are all gone and only the tile and its timestamp show. */
  placePreview(layer: Container, overPlate: boolean): void
  /** put the scrubber's marker above the plate, where `z-index: 7` puts it */
  insertScrubBar(layer: Container): void
  /** the chin's own opacity, which the theme fades while scrubbing */
  setChinAlpha(a: number): void
  isDead(): boolean
  /** the frame texture's canvas was redrawn in place; lite has to draw it */
  redraw(): void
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

/* PREVIEW FILES THAT ARE NOT THERE. Stash reports `paths.preview` for every
   scene whether or not the file was ever generated, so a library with an
   unfinished generation sweep serves a 404 on it. Measured on this one: a
   scene in the second home row had no preview, `play()` rejected with
   `NotSupportedError: Failed to load because no supported source was found`,
   and the hover preview was DEAD FOR THE REST OF THE SESSION on every card
   of every row, because the layer treated that rejection as permanent. Only
   `NotAllowedError` is permanent: it is the user agent refusing to play
   media at all. A source that will not load is one card's problem, so the
   source is remembered and the next hover on that card skips the video and
   keeps its cover, exactly as the theme's own card does with the same file.
   (The scene grid's copy of this pattern has the same fault; see the build
   log's note for the overseer.) */
const BAD_SRC = new Set<string>()
const BAD_MAX = 200

/* One entry per scene whose strip has been touched. Small, and capped, so a
   long session of hovering does not hold every sprite sheet on the page. */
const SHEETS = new Map<string, SheetEntry>()
const SHEET_MAX = 24

/* Stash's `getSpriteInfo`: every cue whose text is `<file>#xywh=x,y,w,h`.
   videojs-vtt.js is not on the plugin API and this is the whole of what the
   card needs from it, so the two lines of a cue that matter are read
   directly. A cue is a timing line `hh:mm:ss.mmm --> hh:mm:ss.mmm` followed
   by its payload; a payload with no `#xywh` is skipped, exactly as Stash's
   `oncue` skips it. */
function parseVtt(text: string, base: string): SpriteTile[] {
  const out: SpriteTile[] = []
  let start = -1
  /* Split on the newline alone: `trim()` below takes the carriage return off
     a CRLF file, so the pattern needs no second character. */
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
         frame, which is the same answer a missing sheet gives */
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
  for (const p of parts) {
    const n = parseFloat(p)
    if (!Number.isFinite(n)) return -1
    s = s * 60 + n
  }
  return s
}

function sheetFor(scene: SceneSubject): SheetEntry | null {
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

interface Pending {
  card: PreviewCard
  scene: SceneSubject
  w: number
  h: number
  accent: RGB
}

export class PreviewLayer {
  private layer: Container | null = null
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
  private pending: Pending | null = null
  private playing = false
  private drew = false
  private failed = false
  private suspended = false
  private lastError: string | null = null
  private gen = 0
  private offset = 0
  private frameLum = -1
  private held = 0
  private loadedGen = -1
  /* When `tick()` last did work: see the guard in it. */
  private ticked = 0
  /* What the last pointer move on the strip actually saw. The index is
     Stash's own arithmetic over these three, so a disagreement with the DOM
     card is answerable rather than guessable. */
  private lastX = -1
  private lastY = -1
  private lastN = -1
  /** whether the attached layer is at the scrub frame's depth */
  private layerOver = false
  /* the scrubber */
  private scrubIndex: number | null = null
  private scrubDrawn: number | null = null
  private riseFrom = 0
  private riseTo = 0
  private riseAt = 0
  private rise = 0
  private chinFrom = 1
  private chinTo = 1
  private chinAt = 0
  private chin = 1

  /* ── hover ─────────────────────────────────────────────────────────── */

  enter(card: PreviewCard, scene: SceneSubject, w: number, h: number, accent: RGB): void {
    if (this.failed || this.suspended) return
    this.clear()
    /* Nothing moves on a card whose pictures the page hides or keeps
       blurred under the pointer (grid/src/pics.ts): neither the preview nor
       the strip. */
    if (!picsMotionOk(true)) return
    this.pending = { card, scene, w, h, accent }
    const src = scene.paths?.preview
    if (!src || BAD_SRC.has(src)) {
      /* No preview file, or one that has already refused to load: nothing
         plays and the cover stays, which is what the theme's own card does
         with the same file. The scrubber is a separate path and still works,
         because the sprite sheet is a separate file. */
      return
    }
    this.timer = window.setTimeout(() => this.begin(), HOVER_DELAY)
  }

  leave(card: PreviewCard): void {
    if (this.pending && this.pending.card !== card) return
    this.clear()
  }

  /* A card being unmounted takes the preview with it. Takes any card, not
     just a scene one, because the row destroys both kinds through the same
     line and a performer card is simply never the one holding the layer. */
  cardGone(card: object): void {
    if (this.pending && (this.pending.card as object) === card) this.clear()
  }

  /* A drag is not a hover. The row calls this the moment its own gesture
     passes the click threshold, so a flick across ten cards starts nothing,
     and again on release. */
  suspend(): void {
    this.suspended = true
    this.clear()
  }

  resume(): void {
    this.suspended = false
  }

  /** What pictures may show changed: a preview or strip that may not play
      now stops. */
  picsChanged(): void {
    if (this.pending && !picsMotionOk(true)) this.clear()
  }

  private begin(): void {
    const p = this.pending
    if (!p) return
    const src = p.scene.paths?.preview
    if (!src) return
    if (!this.video) {
      const v = document.createElement('video')
      v.muted = true
      /* NOT `loop`: a long hover would take the element back to t = 0 and
         play the black lead-in again every nine seconds. The restart is done
         by hand, at the same offset the hover started from. */
      v.loop = false
      v.playsInline = true
      v.preload = 'none'
      v.disableRemotePlayback = true
      v.addEventListener('loadeddata', () => {
        this.loadedGen = this.gen
        this.seekPastLeadIn()
      })
      /* The element's own verdict on the file. A 404 reaches us this way as
         well as through the play() rejection, and whichever arrives first
         is the one that records it. */
      v.addEventListener('error', () => {
        const bad = v.getAttribute('src')
        if (bad) this.markBad(bad)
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
      /* Never in the document: the element exists only as a decode source,
         so it costs no layout, no style and no paint, and the page's video
         count stays zero. */
      this.video = v
    }
    const v = this.video
    const gen = ++this.gen
    if (v.getAttribute('src') !== src) {
      this.loadedGen = -1
      /* Setting `src` starts the resource selection algorithm on its own; an
         explicit `load()` here queues a second one and aborts the play(). */
      v.setAttribute('src', src)
    } else {
      this.loadedGen = v.readyState >= 2 ? gen : -1
      if (this.loadedGen === gen) this.seekPastLeadIn()
    }
    this.playing = true
    const started = v.play()
    if (started && typeof started.catch === 'function') {
      started.catch((e: unknown) => {
        if (gen !== this.gen) return
        const name = e instanceof Error ? e.name : String(e)
        this.lastError = e instanceof Error ? e.name + ': ' + e.message : String(e)
        /* ONLY A REFUSAL BY THE USER AGENT IS PERMANENT. An AbortError is
           ordinary (this layer's own pause), and a NotSupportedError is one
           file's problem, not the feature's. */
        if (name === 'NotAllowedError') {
          this.failed = true
          this.clear()
          return
        }
        if (name === 'NotSupportedError') this.markBad(src)
      })
    }
    this.schedule(gen)
  }

  /* This source will not play. Stop the video and leave everything else
     standing: the card keeps its cover, the scrubber keeps working, and the
     next card hovered gets a preview as usual. */
  private markBad(src: string): void {
    BAD_SRC.add(src)
    if (BAD_SRC.size > BAD_MAX) {
      const oldest = BAD_SRC.values().next().value
      if (oldest !== undefined) BAD_SRC.delete(oldest)
    }
    this.stopVideo()
  }

  private stopVideo(): void {
    this.cancelFrameCallback()
    window.clearTimeout(this.timer)
    this.timer = 0
    this.playing = false
    this.drew = false
    this.loadedGen = -1
    if (this.layer && !this.layer.destroyed) this.layer.destroy({ children: true })
    this.layer = null
    if (this.video) {
      try {
        this.video.pause()
      } catch {
        /* pausing a video that never started is not an error */
      }
    }
  }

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

  private emptyFloor(coverLum: number): number {
    if (!(coverLum >= 0)) return EMPTY_FLOOR
    return Math.max(EMPTY_FLOOR, coverLum * EMPTY_FRACTION)
  }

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

  /* ── the scrubber ──────────────────────────────────────────────────── */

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
    /* `spriteInfo === null` in Stash means the fetch came back not-ok, and
       the whole scrubber returns null. Here that is a finished load with no
       tiles. */
    return !e || e.loading || !!e.tiles
  }

  /* The pointer has moved inside the card. `x` and `y` are card-relative.
     Stash's `HoverScrubber` reads `offsetX` against the strip's own box,
     which starts inside the card's 1px rim. */
  move(card: PreviewCard, x: number, y: number): void {
    const p = this.pending
    if (!p || p.card !== card || this.suspended) return
    const inStrip =
      this.hasStrip() && y >= p.h - CARD_BORDER - SCRUB_H && y <= p.h - CARD_BORDER
    if (!inStrip) {
      this.setScrub(null)
      return
    }
    const width = p.w - CARD_BORDER * 2
    const n = this.tileCount()
    const i = Math.round(((x - CARD_BORDER) / width) * (n - 1))
    this.lastX = x
    this.lastY = y
    this.lastN = n
    this.setScrub(i < 0 ? 0 : i >= n ? n - 1 : i)
    /* Stash loads the vtt on the first hover of the strip and not before. */
    if (this.pending) sheetFor(this.pending.scene)
  }

  private setScrub(i: number | null): void {
    if (this.scrubIndex === i) return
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
      /* Back to the video, which means the frame the canvas holds is the
         scrub tile and has to be replaced. */
      this.scrubDrawn = null
      this.drew = false
    }
  }

  /** Where a click on the strip would go, or null if the pointer is not on it. */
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

  /* ── drawing ───────────────────────────────────────────────────────── */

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

  /* Draws the current video frame into the card-sized canvas, cover-fitted
     and rounded exactly as the cover bake does it. Nothing is attached until
     a real, lit frame has landed, so the cover is never replaced by an empty
     rectangle. */
  private draw(): void {
    const p = this.pending
    const v = this.video
    if (!p || !v || !this.playing) return
    if (this.scrubIndex !== null) return
    if (this.loadedGen !== this.gen) return
    const iw = v.videoWidth
    const ih = v.videoHeight
    if (!iw || !ih) return
    /* IS THIS FRAME A PICTURE? Measured off the element itself, before the
       card-sized draw, so an empty frame costs 144 pixel reads and nothing
       else. */
    const lum = meanLuminance(v)
    this.frameLum = lum
    if (lum >= 0 && lum < this.emptyFloor(p.card.coverLum)) {
      this.held++
      return
    }
    const bw = p.w
    const bh = p.h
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
     with the timestamp at the right. Same canvas, same texture, same sprite,
     so a scrub costs no second upload path. */
  private drawScrub(): void {
    const p = this.pending
    if (!p || this.scrubIndex === null) return
    const e = SHEETS.get(p.scene.id)
    if (!e || !e.tiles || !e.sheet) return
    const i = Math.min(this.scrubIndex, e.tiles.length - 1)
    if (this.scrubDrawn === i) return
    const tile = e.tiles[i]
    const bw = p.w
    const bh = p.h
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
       evenly; a portrait one fits and is centred. Both reproduced. */
    const s =
      tile.w > tile.h
        ? Math.max(bw / tile.w, bh / tile.h)
        : Math.min(bw / tile.w, bh / tile.h)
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
    this.drawTimestamp(ctx, tile.start, bw, bh, p.accent)
    this.upload(bw, bh)
    this.scrubDrawn = i
    this.drew = true
  }

  private drawTimestamp(
    ctx: CanvasRenderingContext2D,
    start: number,
    bw: number,
    bh: number,
    accent: RGB,
  ): void {
    const text = scrubTimestamp(start)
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
    ctx.fillStyle = 'rgb(' + accent[0] + ',' + accent[1] + ',' + accent[2] + ')'
    /* The 21px line box ends TS_BOTTOM above the picture's bottom edge; the
       baseline sits at the box's own ascent, the way `baselineFor` puts it in
       the plate. */
    const boxBottom = bh - CARD_BORDER - TS_BOTTOM
    const m = ctx.measureText('Hxg')
    const asc = m.fontBoundingBoxAscent
    const desc = m.fontBoundingBoxDescent
    const base =
      Number.isFinite(asc) && Number.isFinite(desc) && asc + desc > 0
        ? boxBottom - (TS_LINE - (asc + desc)) / 2 - desc
        : boxBottom - TS_LINE * 0.25
    ctx.fillText(text, bw - CARD_BORDER - rem(TS_RIGHT), base)
    ctx.restore()
  }

  /* One texture and one sprite for the whole page: card-sized rather than
     card-specific, so they outlive a hover. The SPRITE inside the card is
     not, and answering "have I got a texture" where the question is "is a
     sprite attached to the card under the pointer" is what turned this into a
     once-per-page-load feature in the grid. */
  private upload(bw: number, bh: number): void {
    if (!this.canvas) return
    if (!this.texture) {
      this.texture = keepCanvas(Texture.from(this.canvas))
    } else {
      this.texture.source.update()
    }
    const p = this.pending
    if (!p) return
    p.card.redraw()
    if (!this.layer || this.layer.destroyed) {
      const layer = new Container()
      const sp = new Sprite(this.texture)
      /* AFTER the texture, always: a sprite's size is a scale against the
         texture it holds at that moment. */
      sp.setSize(bw, bh)
      layer.addChild(sp)
      p.card.placePreview(layer, this.scrubIndex !== null)
      this.layer = layer.destroyed ? null : layer
      this.layerOver = this.scrubIndex !== null
    } else if (this.layerOver !== (this.scrubIndex !== null)) {
      /* The mode changed under a layer that is already attached: same sprite,
         same texture, a different depth. */
      this.layerOver = this.scrubIndex !== null
      p.card.placePreview(this.layer, this.layerOver)
    }
  }

  /* ── the frame tick ────────────────────────────────────────────────── */

  /* Called once per frame by every drawn row. Cheap and self-guarding: a page
     with nothing hovered returns on the first line, so the cost at rest is
     one comparison per row per frame. */
  /** A card hovered for its preview: every row's frame loop stays awake while
      one is loading, playing or easing (grid/src/liteSleep.ts). */
  get active(): boolean {
    return this.pending !== null
  }

  tick(): void {
    if (!this.pending) return
    /* ONCE PER FRAME, NOT ONCE PER ROW. Every drawn row calls this from its
       own rAF, so an eight-row page would run the fallback draw eight times
       for one frame of video. Measured on the three-row page before this
       guard: a 1.7 second hover on a card whose lead-in is dark refused 250
       frames where the decoder had produced about 50, because three rows
       each asked. Half a 60Hz frame is the smallest interval that separates
       "the next row, this frame" from "the next frame". */
    const now = performance.now()
    if (now - this.ticked < 8) return
    this.ticked = now
    if (this.scrubIndex !== null) this.drawScrub()
    else if (this.playing && !(this.rvfc && this.drew)) this.draw()
    this.animate()
  }

  /* The marker's rise and the chin's fade, both on their own clocks because
     the theme gives them different durations (0.2s and 0.18s). */
  private animate(): void {
    const p = this.pending
    if (!p) return
    const now = performance.now()
    const r = this.riseFrom + (this.riseTo - this.riseFrom) * easeInOut((now - this.riseAt) / RISE_MS)
    const c = this.chinFrom + (this.chinTo - this.chinFrom) * easeInOut((now - this.chinAt) / CHIN_MS)
    const moved = Math.abs(r - this.rise) > 0.001 || this.scrubDrawnWidth() !== this.markWidth
    this.rise = r
    if (Math.abs(c - this.chin) > 0.001) {
      this.chin = c
      if (!p.card.isDead()) p.card.setChinAlpha(c)
    }
    if (r <= 0.0005 && this.scrubIndex === null) {
      this.dropBar()
      return
    }
    if (moved || !this.bar) this.paintBar()
  }

  private markWidth = -1
  private scrubDrawnWidth(): number {
    const n = this.tileCount()
    const i = this.scrubIndex
    if (i === null) return this.markWidth
    return (i + 1) / n
  }

  /* The marker bar. A Graphics rather than a baked texture because its width
     changes with every pointer move, and one rounded-free rectangle per move
     is a cheaper thing than a bake. It is CLIPPED to the strip by hand: the
     DOM's `.hover-scrubber` has `overflow: hidden`, so while the indicator is
     below the card nothing of the marker shows. */
  private paintBar(): void {
    const p = this.pending
    if (!p || p.card.isDead()) return
    const frac = this.scrubDrawnWidth()
    if (frac < 0) return
    this.markWidth = frac
    if (!this.bar || this.bar.destroyed) {
      const c = new Container()
      const g = new Graphics()
      c.addChild(g)
      /* THE ROUNDED CORNER CLIPS THE MARKER, and it is visible: the theme's
         `.video-section` carries `border-radius: var(--radius)` with
         `overflow: hidden`, so on the DOM card the bar's left end starts at
         column 6 of the card and not at column 1. Measured at six pointer
         positions, the right end agreed to the pixel and the left end was
         five columns out until this mask went in. One Graphics, built once
         per hover, over the same box the theme rounds. */
      const clip = new Graphics()
      clip.roundRect(CARD_BORDER, CARD_BORDER, p.w - CARD_BORDER * 2, p.h - CARD_BORDER * 2, RADIUS)
      clip.fill({ color: 0xffffff })
      c.addChild(clip)
      c.mask = clip
      p.card.insertScrubBar(c)
      this.bar = c.destroyed ? null : c
      this.mark = g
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
    const a = p.accent
    g.rect(CARD_BORDER, top, Math.max(0, inner * frac), visible)
    g.fill({ color: (a[0] << 16) | (a[1] << 8) | a[2], alpha: 1 })
    void IND_H
  }

  private dropBar(): void {
    if (this.bar && !this.bar.destroyed) this.bar.destroy({ children: true })
    this.bar = null
    this.mark = null
    this.markWidth = -1
  }

  private dropTexture(): void {
    if (this.layer && !this.layer.destroyed) {
      this.layer.destroy({ children: true })
    }
    this.layer = null
    if (this.texture) {
      this.texture.destroy(true)
      this.texture = null
    }
    this.drew = false
    this.scrubDrawn = null
  }

  clear(): void {
    this.gen++
    this.cancelFrameCallback()
    window.clearTimeout(this.timer)
    this.timer = 0
    const p = this.pending
    this.pending = null
    this.playing = false
    this.drew = false
    this.scrubIndex = null
    this.scrubDrawn = null
    this.rise = 0
    this.riseFrom = 0
    this.riseTo = 0
    this.chin = 1
    this.chinFrom = 1
    this.chinTo = 1
    this.dropBar()
    if (p && !p.card.isDead()) p.card.setChinAlpha(1)
    if (this.layer && !this.layer.destroyed) this.layer.destroy({ children: true })
    this.layer = null
    if (this.video) {
      try {
        this.video.pause()
      } catch {
        /* pausing a video that never started is not an error */
      }
    }
  }

  state(): Record<string, unknown> {
    const v = this.video
    const p = this.pending
    const e = p ? SHEETS.get(p.scene.id) : undefined
    return {
      active: this.playing,
      scene: p ? p.scene.id : null,
      src: v ? v.getAttribute('src') : null,
      failed: this.failed,
      suspended: this.suspended,
      error: this.lastError,
      ready: v ? v.readyState : -1,
      paused: v ? v.paused : true,
      vw: v ? v.videoWidth : 0,
      time: v ? +v.currentTime.toFixed(2) : -1,
      /** whether a real frame has been drawn for this hover */
      drawn: this.drew,
      /** whether THIS hover's own preview has loaded, not a previous one's */
      loaded: this.loadedGen === this.gen,
      /** whether a sprite is attached to the card under the pointer */
      attached: !!this.layer && !this.layer.destroyed,
      offset: this.offset,
      frameLum: this.frameLum,
      coverLum: p ? p.card.coverLum : -1,
      held: this.held,
      badSources: BAD_SRC.size,
      /* the scrubber */
      scrubIndex: this.scrubIndex,
      scrubDrawn: this.scrubDrawn,
      tiles: e && e.tiles ? e.tiles.length : 0,
      sheet: !!(e && e.sheet),
      markFrac: this.markWidth,
      lastX: this.lastX,
      lastY: this.lastY,
      lastN: this.lastN,
      rise: +this.rise.toFixed(3),
      chin: +this.chin.toFixed(3),
      barOn: !!this.bar && !this.bar.destroyed,
      layerOver: this.layerOver,
      start: this.scrubStart(),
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

/* ONE FOR THE PAGE. Eight rows can be drawing at once and the pointer is on
   one card of one of them, so the video element, the frame canvas and the
   texture belong to the page rather than to a row. */
export const preview = new PreviewLayer()

/* The chin the scrubber fades, in card coordinates: the plate's own
   `.card-section`, bottom-anchored over the picture. Shared with the card
   handle, which splits its plate texture there. */
export function chinTopFor(cardH: number): number {
  return cardH - CARD_BORDER - chinHeight()
}
