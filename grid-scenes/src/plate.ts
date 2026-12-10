import { Texture } from 'pixi.js'
import type { CardConfig, Side } from './settings'
import { rgba, type RGB } from './tiers'
import {
  CODE_ALPHA,
  CODE_MARGIN,
  CODE_TRACK,
  CODE_WEIGHT,
  avatarRowRight,
  codeAt,
  codeLine,
  codePillSlot,
} from './scenecode'

/* The scene card's furniture, baked into ONE card-sized texture per scene:
   the chin gradient and its title, the count pills, the duration pill, the
   rating star banner, the resume progress bar and the overflow performer
   chip.

   Every number here was MEASURED off the live Refract scene card rather than
   read out of the CSS, at five viewport widths (card widths 273.188, 259.000,
   282.000, 276.109 and 171.109), so that the sizes which scale with the card
   could be told from the ones that do not.

   They do not. Exactly as on the playing card, EVERY piece of furniture is a
   fixed size: the star banner is 58.09px square on a 273px card and on a
   171px one, the ribbon is 154px wide on both, the avatars are 26px, the
   pills are 15.70 and 16.70 tall, and the title is 12.88px. Only the widths
   that depend on the card change. So there is no scale factor, and what
   varies is where the right-hand edge is.

   The cover image, the performer avatars and the studio logo are NOT here:
   they are pictures that arrive asynchronously and get their own sprites. A
   plate bake is synchronous and cannot await anything. */

const R2 = 2

/* A CANVAS SHADOW DOES NOT FOLLOW THE TRANSFORM.

   Chrome applies the current transform to everything a bake draws EXCEPT
   `shadowBlur`, `shadowOffsetX` and `shadowOffsetY`, which are device pixels.
   Every plate here is baked on a context scaled by R2, so a shadow written as
   the CSS number it was ported from came out at half the radius and half the
   offset in the units the rest of this file is measured in. The entity grid
   lane measured it directly: a 20x20 rect at (10, 10) on a ctx scaled by 2
   with `shadowOffsetX = 40` puts its shadow at device columns 60 to 99, which
   is user 30 to 49, an offset of 40 DEVICE pixels; at scale 1 the same probe
   gives the spec-shaped 50 to 69.

   The two pill shadows below and the duration pill's own text shadow are
   ported straight from the DOM, so they take the factor. The rest of the
   shadows in this file
   are NOT multiplied, deliberately: the banner's neon chain, the tier ribbon,
   the favourite heart, the avatar halo and the studio logo's ink were each
   tuned against the DOM with the halving already in force and measured as
   matching it (review3 F4, F5 and the round-2 checkbox work), so scaling them
   here would move numbers that are already correct on screen. They are a
   ledger row, not this lane's guess: what they need is the same
   port-the-CSS-number-and-multiply treatment with a measurement each. */

/* rem, read once. Refract's root font is 14px and the CSS authors most of
   these in rem, so a user who changes the browser's base font gets the same
   card the DOM would draw. */
let REM = 14
export function readRem(): void {
  try {
    const v = parseFloat(getComputedStyle(document.documentElement).fontSize)
    if (Number.isFinite(v) && v > 4) REM = v
  } catch {
    /* keep the default */
  }
}
export function rem(n: number): number {
  return n * REM
}

export const CARD_BORDER = 1
export const RADIUS = 16

/* The chin. `padding: 5.6px 9.8px 7px` (0.4 / 0.7 / 0.5 rem) around one line
   of a 12.88px title at line-height 16.1, which is the whole of its 28.69px
   measured height. */
const CHIN_PAD_T = 0.4
const CHIN_PAD_X = 0.7
const CHIN_PAD_B = 0.5
const TITLE_SIZE = 0.92
const TITLE_LINE = 1.25 /* of the font size */
const TITLE_TRACK = 0.012 /* em */

/* The performer / counts row, which floats directly above the chin. */
const ROW_PAD_T = 0.4
const ROW_PAD_X = 0.6
const ROW_PAD_B = 0.1
export const AVATAR = 26
export const AVATAR_OVERLAP = 9
const MORE_SIZE = 32
const COUNT_GAP = 7

/* The two pill shapes, measured. The o-count and tag-count are one design and
   the duration pill is another (Stash's own dark glass), which is why their
   heights differ by a pixel. */
const PILL_FONT = 0.72 /* rem */
const PILL_PAD_Y = 1.8144
const PILL_BORDER = 1
const COUNT_PAD_X = 6.048
const COUNT_LINE = 10.08
const COUNT_ICON_GAP = 3.5
const DUR_PAD_X = 5.544
const DUR_LINE = 11.088
const DUR_TRACK = 0.01 /* em */

export const COUNT_PILL_H = COUNT_LINE + PILL_PAD_Y * 2 + PILL_BORDER * 2
export const DUR_PILL_H = DUR_LINE + PILL_PAD_Y * 2 + PILL_BORDER * 2

/* The rating banner: a five-point star at 58.09px square, inset 6.3px from
   the card's padding box. 6.1 says the banner is a star in STARS mode and a
   squircle pill in DECIMAL, auto-detected, no setting. */
export const BANNER_SIZE = 58.09
export const BANNER_INSET = 6.3
/* The banner is baked into its OWN texture rather than into the plate,
   because the DOM fades it out on card hover (Stash's own
   `.grid-card:hover .rating-banner { opacity: 0 }`) and a value baked into
   the plate cannot be faded without rebaking the whole card. The pad is the
   room its glow needs: the outline's widest shadow is 40 blur units at the
   star's own scale, which is 16.5 card pixels, and the number's is 32. */
export const BANNER_PAD = 40
const BANNER_FONT = 1 /* rem */
const BANNER_TRACK = -0.01 /* em */
const BANNER_PAD_T = 5.74

export const PROGRESS_H = 4

/* Whether this scene draws a watched-progress bar at the foot of the plate.
   The hover scrubber needs the answer, because the bar is the one thing in the
   chin band that the theme does NOT fade while the strip is being scrubbed:
   `.progress-bar` is a sibling of `.card-section` at z-index 6, not a child of
   it, so the chin's gradient and its title go and the bar stays. The condition
   is the bake's own, one place, so the picture and the split cannot disagree
   about whether a bar is there. */
export function hasProgressBar(p: PlateSubject): boolean {
  const f = p.files && p.files.length ? p.files[0] : null
  const dur = f?.duration ?? 0
  const resume = p.resume_time ?? 0
  return resume > 0 && dur > resume
}

/* THE HOVERED CARD SCALES 1.04 ABOUT ITS OWN CENTRE, and does not lift.

   `03_cards.css:118` is `body.stash-liquid-glass .grid-card:hover { transform:
   scale3d(1.04, 1.04, 1.04) }` and there is no translate anywhere in the
   chain; Stash's `GridCard` puts `.grid-card` on the scene card, so that rule
   reaches it. Measured on the live DOM card at 1440: the host reads
   17.03, 147.11, 273.19 by 159.53 at rest and 11.03, 143.66, 285.16 by 165.83
   hovered, whose centre has moved 0.30px in y (the JS tilt's perspective) and
   whose box is 1.0438 wider. The canvas drew a two-pixel LIFT instead and
   scaled nothing, and its hit rects did neither, so the drawn card overhung
   its own targets and the pointer could sit on visible card and off the
   union.

   ONE constant, read by the drawing (the Pixi container's scale) and by the
   targets (a class on the card host), so the picture and the click cannot
   come apart. A floating tier is the exception at both ends, exactly as in
   CSS: a running keyframe animation's transform beats a plain `:hover`
   declaration, so a Legendary or Perfect card keeps its float and does not
   take the hover scale. */
export const HOVER_SCALE = 1.04

/* The selection checkbox, measured on the live DOM card at 1440 (card 273.19
   by 159.53): 17.5px square at card-relative 15, 17.8, a circle with a 1px
   rgba(255,255,255,0.35) rim over rgba(0,0,0,0.3), filled accent with a white
   tick when checked (03_cards.css). Like every other piece of this card's
   furniture it is a fixed size and does not scale with the card. */
export const CHECK_X = 15
export const CHECK_Y = 17.8
export const CHECK_SIZE = 17.5

/* The star the rating banner is masked with, straight off the live element's
   `mask-image` data URI: a 24x24 viewBox with rounded points. Read off the
   DOM rather than reinvented, per 7.11. */
const STAR_PATH = new Path2D(
  'M9.15316 5.40838C10.4198 3.13613 11.0531 2 12 2C12.9469 2 13.5802 3.13612 14.8468 5.40837' +
    'L15.1745 5.99623C15.5345 6.64193 15.7144 6.96479 15.9951 7.17781C16.2757 7.39083 16.6251 7.4699 17.3241 7.62805' +
    'L17.9605 7.77203C20.4201 8.32856 21.65 8.60682 21.9426 9.54773C22.2352 10.4886 21.3968 11.4691 19.7199 13.4299' +
    'L19.2861 13.9372C18.8096 14.4944 18.5713 14.773 18.4641 15.1177C18.357 15.4624 18.393 15.8341 18.465 16.5776' +
    'L18.5306 17.2544C18.7841 19.8706 18.9109 21.1787 18.1449 21.7602C17.3788 22.3417 16.2273 21.8115 13.9243 20.7512' +
    'L13.3285 20.4768C12.6741 20.1755 12.3469 20.0248 12 20.0248C11.6531 20.0248 11.3259 20.1755 10.6715 20.4768' +
    'L10.0757 20.7512C7.77268 21.8115 6.62118 22.3417 5.85515 21.7602C5.08912 21.1787 5.21588 19.8706 5.4694 17.2544' +
    'L5.53498 16.5776C5.60703 15.8341 5.64305 15.4624 5.53586 15.1177C5.42868 14.773 5.19043 14.4944 4.71392 13.9372' +
    'L4.2801 13.4299C2.60325 11.4691 1.76482 10.4886 2.05742 9.54773C2.35002 8.60682 3.57986 8.32856 6.03954 7.77203' +
    'L6.67589 7.62805C7.37485 7.4699 7.72433 7.39083 8.00494 7.17781C8.28555 6.96479 8.46553 6.64194 8.82547 5.99623' +
    'L9.15316 5.40838Z',
)

/* Stash's own tag glyph and Refract's O glyph, the same two paths refract.js
   injects into these pills. Vector marks rather than text: the platform
   substitutes a colour emoji for several glyphs and a colour emoji ignores
   fillStyle, which is the mistake the performer grid's heart paid for once. */
const TAG_PATH = new Path2D(
  'M32.5 96l0 149.5c0 17 6.7 33.3 18.7 45.3l192 192c25 25 65.5 25 90.5 0L483.2 333.3' +
    'c25-25 25-65.5 0-90.5l-192-192C279.2 38.7 263 32 246 32L96.5 32c-35.3 0-64 28.7-64 64z' +
    'm112 16a32 32 0 1 1 0 64 32 32 0 1 1 0-64z',
)
const O_PATH = new Path2D(
  'M22.855.758L7.875 7.024l12.537 9.733c2.633 2.224 6.377 2.937 9.77 1.518' +
    'c4.826-2.018 7.096-7.576 5.072-12.413C33.232 1.024 27.68-1.261 22.855.758z' +
    'm-9.962 17.924L2.05 10.284L.137 23.529a7.993 7.993 0 0 0 2.958 7.803a8.001 8.001 0 0 0 9.798-12.65z' +
    'm15.339 7.015l-8.156-4.69l-.033 9.223c-.088 2 .904 3.98 2.75 5.041a5.462 5.462 0 0 0 7.479-2.051' +
    'c1.499-2.644.589-6.013-2.04-7.523z',
)

export interface PlateFile {
  duration?: number | null
  width?: number | null
  height?: number | null
}

export interface PlateSubject {
  id: string
  title?: string | null
  date?: string | null
  rating100?: number | null
  o_counter?: number | null
  resume_time?: number | null
  files?: PlateFile[] | null
  tags?: { id: string; name: string }[] | null
  performers?: { id: string; name: string; image_path?: string | null }[] | null
  studio?: { id: string; name: string; image_path?: string | null } | null
  /** Stash's scene code, in its own `SlimSceneData` */
  code?: string | null
}

/* Stash: src/core/files.ts objectTitle, and TextUtils.fileNameFromPath. */
export function sceneTitle(s: PlateSubject & { files?: { path?: string }[] | null }): string {
  if (s.title) return s.title
  const f = s.files && s.files.length ? s.files[0] : null
  const p = f && typeof (f as { path?: string }).path === 'string' ? (f as { path?: string }).path! : ''
  if (!p) return ''
  return p.replace(/^.*[\\/]/, '')
}

/* refract.js strips a trailing container extension from scene card titles so
   the grid reads as titles rather than filenames. Same list, same regex. */
const FILE_EXT_RE = /\.(mp4|m4v|mkv|mov|avi|webm|wmv|flv|ts|m2ts|mpg|mpeg|3gp|f4v|ogv|asf)$/i
export function stripExt(t: string): string {
  return FILE_EXT_RE.test(t) ? t.replace(FILE_EXT_RE, '') : t
}

/* Stash: TextUtils.secondsToTimestamp. */
export function timestamp(secondsInput: number): string {
  let seconds = Math.trunc(Math.abs(secondsInput))
  const s = seconds % 60
  seconds = (seconds - s) / 60
  const m = seconds % 60
  seconds = (seconds - m) / 60
  const h = seconds
  const ss = String(s).padStart(2, '0')
  if (h === 0) return String(m) + ':' + ss
  return String(h) + ':' + String(m).padStart(2, '0') + ':' + ss
}

/* refract's rating formatting: stars is the 0-5 scale rounded to 2 decimals
   with trailing zeros stripped, decimal is 0-10 to one place. Identical to
   injectSceneRating, deliberately. */
export function formatRating(rating100: number, stars: boolean): string {
  const v10 = rating100 / 10
  if (stars) return String(Math.round((v10 / 2) * 100) / 100)
  return v10.toFixed(1)
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * R2))
  c.height = Math.max(1, Math.round(h * R2))
  const ctx = c.getContext('2d')!
  ctx.scale(R2, R2)
  return [c, ctx]
}

/* MEAN LUMINANCE OF A PICTURE, 0 to 255, on one shared 16 by 9 canvas.

   The hover preview needs two of these: how bright the cover is, and how
   bright the video frame it is about to paint over the cover is. Both
   questions are answered by scaling the picture down to 144 pixels and
   averaging them with the Rec. 709 weights, which is 144 reads rather than
   the 43,000 a full card-sized `getImageData` would cost, and is stable to
   about a tenth of a unit against the full read on the covers measured here.

   A transparent pixel counts as black on purpose: the card's ground under a
   letterboxed portrait cover IS dark, so that is what the screen shows. */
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
    /* A frame that cannot be read is not a frame that can be judged; -1
       means "unknown" everywhere this is used, and the caller lets it pass. */
    return -1
  }
}

function track(ctx: CanvasRenderingContext2D, px: number): void {
  try {
    ctx.letterSpacing = px + 'px'
  } catch {
    /* older engines: tracking is cosmetic */
  }
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/* Canvas has no line box, so a CSS-authored y has to be turned into a
   baseline. `fontBoundingBox*` gives the same ascent and descent the line box
   is built from; where it is missing, fall back to the usual split. */
function baselineFor(ctx: CanvasRenderingContext2D, boxTop: number, lineH: number): number {
  const m = ctx.measureText('Hxg')
  const asc = m.fontBoundingBoxAscent || 0
  const desc = m.fontBoundingBoxDescent || 0
  if (!asc) return boxTop + lineH * 0.78
  return boxTop + (lineH - (asc + desc)) / 2 + asc
}

/* Clip to whole characters. The fallback, for a first word that does not fit
   on its own. */
function clipChars(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  let lo = 0
  let hi = text.length
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (ctx.measureText(text.slice(0, mid) + '…').width <= maxW) lo = mid
    else hi = mid - 1
  }
  return lo <= 0 ? '…' : text.slice(0, lo) + '…'
}

/* The title's truncation, and it is NOT a character clip.

   Measured on the live card: `.card-section-title` is an H5 with
   `-webkit-line-clamp: 1`, `white-space: normal`, `overflow: hidden` and
   `text-overflow: ellipsis`, 251.59px wide, in the same 12.88px face at the
   same 0.15456px tracking this bake uses. So the engine WRAPS the heading at
   word boundaries, keeps the first line, and puts the ellipsis after it. A
   character clip fits more: "Episode #404 - Piss and Puke Highlig..." where
   the DOM reads "Episode #404 - Piss and Puke...", and "Excuse my old rusty
   to..." where the DOM reads "Excuse my old rusty...".

   So: the most whole words that fit, then the ellipsis. And then the
   ellipsis has to be MEASURED, because Chrome's line box is not what Chrome
   paints. `-webkit-line-clamp` lays the first line out at word boundaries,
   and `text-overflow: ellipsis` then trims characters off the END of that
   line to make room for the ellipsis: on "Excuse my old rusty toilet but pls
   admire ..." the line box holds "admire" but the paint reads
   "...pls admi" and an ellipsis. Appending the ellipsis to the whole-word
   line and trusting `overflow: hidden` to tidy up sends the ellipsis outside
   the clip, so a clamped title stops saying it is clamped, which is the one
   thing the ellipsis is for. */
function ellipsise(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text
  const ell = '…'
  /* Split on runs of whitespace, keeping the break positions, which is where
     a line box may end. */
  const breaks: number[] = []
  const re = /\s+/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) breaks.push(m.index)
  let line = ''
  for (const b of breaks) {
    const candidate = text.slice(0, b)
    if (ctx.measureText(candidate).width > maxW) break
    line = candidate
  }
  if (!line) return clipChars(ctx, text, maxW)
  if (ctx.measureText(line + ell).width <= maxW) return line + ell
  /* The whole-word line plus an ellipsis does not fit, so characters come off
     the end of that line until it does. Only off the LINE: the words that
     Chrome wrapped away are gone either way, and re-measuring against the
     whole title would let a later word creep back in. */
  return clipChars(ctx, line, maxW)
}

/* ── the pieces, each returning what the next one needs ─────────────── */

export interface PlateGeometry {
  /** inner (padding-box) rect of the card */
  innerX: number
  innerY: number
  innerW: number
  innerH: number
  chinH: number
  chinTop: number
  rowH: number
  rowTop: number
  /** where the first avatar goes, and how tall the row's content is */
  avatarX: number
  avatarY: number
  /** the counts cluster's right edge and vertical bottom */
  countsRight: number
  countsBottom: number
  bannerX: number
  bannerY: number
  studioX: number
  studioY: number
  studioW: number
  studioH: number
}

/* WHERE THE STUDIO'S BOX SITS. Stash's `.studio-overlay` is `top: 0.7rem;
   right: 0.7rem`, and the theme moves it with the customiser's side classes
   (16_playing_card.css): on the left it is `left: 0.45rem`, or `4.4rem` to
   step past the rating badge when that is shown on the left too; on the right
   it steps in to `4.4rem` whenever the rating badge's side is the right. The
   canvas used 0.7rem on both sides, 3.5px further in than the DOM card on the
   left (forum #223). */
const STUDIO_INSET = 0.7 /* rem: Stash's own top and right */
const STUDIO_INSET_LEFT = 0.45 /* rem */
const STUDIO_BESIDE_RATING = 4.4 /* rem */
const STUDIO_MAX_FRACTION = 0.4
const STUDIO_BOX_H = 50
/* The `<img>`'s own `min-width`, measured on the live card: a logo narrower
   than this at 50px tall gets a 50px box and is centred in it. */
const STUDIO_MIN_W = 50

export function plateGeometry(cardW: number, cardH: number, cfg: CardConfig): PlateGeometry {
  const innerX = CARD_BORDER
  const innerY = CARD_BORDER
  const innerW = cardW - CARD_BORDER * 2
  const innerH = cardH - CARD_BORDER * 2
  const titleLine = rem(TITLE_SIZE) * TITLE_LINE
  const chinH = cfg.hideTitle
    ? rem(CHIN_PAD_T) + rem(CHIN_PAD_B)
    : rem(CHIN_PAD_T) + titleLine + rem(CHIN_PAD_B)
  const chinTop = innerY + innerH - chinH
  const rowContentH = AVATAR
  const rowH = rem(ROW_PAD_T) + rowContentH + rem(ROW_PAD_B)
  const rowTop = chinTop - rowH
  const studioW = innerW * STUDIO_MAX_FRACTION
  return {
    innerX,
    innerY,
    innerW,
    innerH,
    chinH,
    chinTop,
    rowH,
    rowTop,
    avatarX: innerX + rem(ROW_PAD_X),
    avatarY: rowTop + rowH - rem(ROW_PAD_B) - rowContentH,
    countsRight: innerX + innerW - rem(ROW_PAD_X),
    countsBottom: rowTop + rowH - rem(ROW_PAD_B),
    bannerX:
      cfg.ratingSide === 'right'
        ? innerX + innerW - BANNER_INSET - BANNER_SIZE
        : innerX + BANNER_INSET,
    bannerY: innerY + BANNER_INSET,
    studioX:
      cfg.studioSide === 'left'
        ? innerX + rem(!cfg.hideRating && cfg.ratingSide === 'left' ? STUDIO_BESIDE_RATING : STUDIO_INSET_LEFT)
        : innerX + innerW - rem(cfg.ratingSide === 'right' ? STUDIO_BESIDE_RATING : STUDIO_INSET) - studioW,
    studioY: innerY + rem(STUDIO_INSET),
    studioW,
    studioH: STUDIO_BOX_H,
  }
}

/* How many avatars fit before the row would collide with the counts, capped
   at refract.js's own MAX_PERFORMER_CIRCLES. */
export const MAX_AVATARS = 5

export function avatarSlotX(g: PlateGeometry, i: number): number {
  return g.avatarX + i * (AVATAR - AVATAR_OVERLAP)
}

interface CountPill {
  kind: 'o' | 'tag' | 'duration'
  text: string
}

function countPills(p: PlateSubject, cfg: CardConfig): CountPill[] {
  const out: CountPill[] = []
  const o = p.o_counter ?? 0
  if (!cfg.hideOCount && o > 0) out.push({ kind: 'o', text: String(o) })
  const tags = p.tags?.length ?? 0
  if (!cfg.hideTagCount && tags > 0) out.push({ kind: 'tag', text: String(tags) })
  const f = p.files && p.files.length ? p.files[0] : null
  const dur = f?.duration ?? 0
  if (!cfg.hideDuration && dur > 0) out.push({ kind: 'duration', text: timestamp(dur) })
  return out
}

function pillWidth(ctx: CanvasRenderingContext2D, pill: CountPill): number {
  if (pill.kind === 'duration') {
    ctx.font = '600 ' + rem(PILL_FONT) + 'px "Albert Sans", system-ui, sans-serif'
    track(ctx, rem(PILL_FONT) * DUR_TRACK)
    return ctx.measureText(pill.text).width + DUR_PAD_X * 2 + PILL_BORDER * 2
  }
  ctx.font = '600 ' + rem(PILL_FONT) + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, 0)
  const icon = pill.kind === 'o' ? COUNT_LINE * 0.95 : COUNT_LINE * 0.85
  return ctx.measureText(pill.text).width + icon + COUNT_ICON_GAP + COUNT_PAD_X * 2 + PILL_BORDER * 2
}

/* One context, kept for text measurement. `pillWidth` sets the font itself,
   so nothing else about it matters; what matters is that the controller used
   to build a fresh 300x150 canvas per card just to measure two numbers. */
let measureCtxCache: CanvasRenderingContext2D | null = null
function measureCtx(): CanvasRenderingContext2D {
  if (!measureCtxCache) {
    const cv = document.createElement('canvas')
    cv.width = 1
    cv.height = 1
    measureCtxCache = cv.getContext('2d')!
  }
  return measureCtxCache
}

export interface PillRect {
  x: number
  y: number
  w: number
  h: number
  text: string
}

export interface CountPillRect extends PillRect {
  /* `code` is the Scene code item's pill, at the cluster's left end, and its
     `text` is what fits: the code, or the start of it and an ellipsis. */
  kind: 'o' | 'tag' | 'duration' | 'code'
}

/* WHERE EVERY COUNT PILL SITS, computed ONCE and read by all four owners.

   The rule the O pill's own metrics established in scenegrid-fixes-4 is that
   a layout written out twice is how a hit rect and a picture come apart. The
   tag pill now needs a hit rect too - it is the anchor the theme's own tag
   popover opens from - so the cluster's arithmetic moves here whole and the
   bake, the O sprite, the O hit target and the tag hit target all read the
   same numbers.

   Card-local coordinates, the same ones `plateGeometry` speaks: the plate
   draws at them directly and the controller puts a hit rect at them inside a
   host positioned at the card's own place. */
export function countPillRects(
  p: PlateSubject,
  cfg: CardConfig,
  g: PlateGeometry,
): CountPillRect[] {
  const pills = countPills(p, cfg)
  if (!pills.length) return []
  const ctx = measureCtx()
  const widths = pills.map((pl) => pillWidth(ctx, pl))
  const total = widths.reduce((s, w) => s + w, 0) + COUNT_GAP * (pills.length - 1)
  let x = g.countsRight - total
  const out: CountPillRect[] = []
  for (let i = 0; i < pills.length; i++) {
    const pl = pills[i]
    const dur = pl.kind === 'duration'
    out.push({
      kind: pl.kind,
      x,
      /* `align-items: center` in a cluster whose height is the tallest pill,
         so the shorter ones sit half a pixel up from its floor. */
      y: dur
        ? g.countsBottom - DUR_PILL_H
        : g.countsBottom - DUR_PILL_H + (DUR_PILL_H - COUNT_PILL_H) / 2,
      w: widths[i],
      h: dur ? DUR_PILL_H : COUNT_PILL_H,
      text: pl.text,
    })
    x += widths[i] + COUNT_GAP
  }
  const code = codePillRect(p, cfg, g, out.length ? out[0].x : g.countsRight, out.length > 0)
  if (code) out.unshift(code)
  return out
}

/* THE SCENE CODE'S PILL, when the item is in the "Beside the counts" place.

   The DOM puts it first in the counts cluster (`order: -1`) and lets it alone
   shrink (`flex-shrink: 1; min-width: 0` with the circles and the other pills
   held at their size), with a 110px cap and an ellipsis, and the cluster keeps
   a `--gap-md` margin from the circles. So: the other pills keep their places,
   and the code takes what is left between them and the last circle. */
function codePillRect(
  p: PlateSubject,
  cfg: CardConfig,
  g: PlateGeometry,
  clusterLeft: number,
  hasOthers: boolean,
): CountPillRect | null {
  const code = codeAt(p.code, cfg, 'pill')
  if (!code) return null
  const ctx = measureCtx()
  codePillFont(ctx)
  const pad = DUR_PAD_X * 2 + PILL_BORDER * 2
  const natural = ctx.measureText(code).width + pad
  /* The least a pill may show: the code's first letter and the ellipsis,
     or the whole code when it is that short. Less is a pill that says
     nothing, so no pill. */
  const minW = Math.min(natural, ctx.measureText(code.charAt(0) + '…').width + pad)
  const faces = cfg.hidePerformers ? 0 : (p.performers?.length ?? 0)
  const leftLimit =
    avatarRowRight(g.avatarX, faces, AVATAR - AVATAR_OVERLAP, AVATAR, MAX_AVATARS, MORE_SIZE) + rem(CODE_PILL_GAP)
  const slot = codePillSlot(clusterLeft, hasOthers, COUNT_GAP, leftLimit, natural, minW)
  if (!slot) return null
  return {
    kind: 'code',
    x: slot.x,
    y: g.countsBottom - DUR_PILL_H,
    w: slot.w,
    h: DUR_PILL_H,
    text: slot.w >= natural ? code : clipChars(ctx, code, slot.w - pad),
  }
}

/* `margin-left: var(--gap-md)` on the counts beside a code pill */
const CODE_PILL_GAP = 0.5 /* rem */

function codePillFont(ctx: CanvasRenderingContext2D): void {
  ctx.font = CODE_WEIGHT + ' ' + rem(PILL_FONT) + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, rem(PILL_FONT) * CODE_TRACK)
}

/* WHERE THE O-COUNT PILL SITS.

   The pill is drawn as its own sprite rather than baked into the plate,
   because it is the one pill with a hover state of its own and the plate is a
   content-keyed cache shared between cards: it cannot carry a per-pointer
   state without a rebake per pointer move. So three separate places need the
   same rectangle - the bake, which leaves the slot empty; the renderer, which
   puts the sprite there; and the controller, which puts the hit target there
   - and before this the maths was written out twice, in `bakePlate` and in
   the controller, with the second copy building a throwaway canvas to do it. */
export function oPillMetrics(
  p: PlateSubject,
  cfg: CardConfig,
  g: PlateGeometry,
): PillRect | null {
  /* Found by kind: the code pill, when it is shown, is first. */
  for (const r of countPillRects(p, cfg, g)) if (r.kind === 'o') return r
  return null
}

/* The tag pill's rectangle, for the anchor the theme's tag popover opens
   from. Null when the user has the tag count switched off or the scene has no
   tags, which is exactly when the plate draws no tag pill either. */
export function tagPillMetrics(
  p: PlateSubject,
  cfg: CardConfig,
  g: PlateGeometry,
): PillRect | null {
  for (const r of countPillRects(p, cfg, g)) if (r.kind === 'tag') return r
  return null
}

/* Room for the pill's own glow inside its texture. The hovered glow is
   `0 0 14px`, whose measured reach on this engine is about 1.5 times the
   radius, so 24 clears it with room and the sprite still costs one small
   texture per distinct count. */
export const O_PILL_PAD = 24

/* The O pill's two faces. Keyed on the count and the accent by the caller, so
   a page of 250 scenes bakes a handful rather than one each. */
export function bakeOPill(text: string, accent: RGB, hovered: boolean): Texture {
  const pill: CountPill = { kind: 'o', text }
  const w = pillWidth(measureCtx(), pill)
  const [cv, ctx] = makeCanvas(w + O_PILL_PAD * 2, COUNT_PILL_H + O_PILL_PAD * 2)
  drawCountPill(ctx, pill, O_PILL_PAD, O_PILL_PAD, w, accent, hovered)
  return Texture.from(cv)
}

/* A CANVAS SHADOW INHERITS THE SOURCE'S ALPHA. A CSS `box-shadow` DOES NOT.

   The second half of the same trap, and the larger half. Chrome multiplies a
   canvas shadow by the alpha of the shape casting it, so a `0 0 8px
   rgba(accent, 0.2)` cast off a fill of `rgba(accent, 0.12)` is painted at
   twelve per cent of the strength CSS gives it, and a `0 2px 8px
   rgba(0,0,0,0.35)` cast off `rgba(20,20,24,0.4)` at forty. Measured with the
   fill's alpha as the only variable, profiled outward from the shape's edge:
   the DOM's falloff at alpha 1.00 is `103.4 81.6 61.0 44.1 30.2 ...` and is
   IDENTICAL at alpha 0.12, because CSS paints the shadow off the border box
   and not off the ink; the canvas at alpha 0.12 reads
   `12.4 9.6 7.1 4.8 3.4 ...`, an eighth of it, and its interior comes out too
   BRIGHT as well (56.0 against the DOM's 31.0) because the weak shadow is
   painted UNDER the translucent fill rather than behind an opaque one.

   The cure is the performer grid's (grid-fixes-2 finding 11): cast the shadow
   off an OPAQUE shape drawn inside an even-odd clip that excludes the pill
   itself, so the source is clipped away and only its glow survives, then paint
   the translucent fill on top with no shadow at all. That is what CSS does,
   and it measures as that.

   Every canvas shadow cast off a translucent fill in this family has the same
   defect. These two pills are the ones this lane measured. */
function shadowOff(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string,
  blur: number,
  offsetY: number,
): void {
  ctx.save()
  /* everything EXCEPT the pill, so the opaque source is clipped away and only
     the shadow it casts is painted */
  ctx.beginPath()
  ctx.rect(-10000, -10000, 20000, 20000)
  ctx.roundRect(x, y, w, h, r)
  ctx.clip('evenodd')
  ctx.shadowColor = color
  ctx.shadowBlur = blur
  ctx.shadowOffsetY = offsetY
  ctx.fillStyle = '#000000'
  rr(ctx, x, y, w, h, r)
  ctx.fill()
  ctx.restore()
}

function drawCountPill(
  ctx: CanvasRenderingContext2D,
  pill: CountPill,
  x: number,
  y: number,
  w: number,
  accent: RGB,
  hovered = false,
): void {
  const h = COUNT_PILL_H
  const r = h / 2
  ctx.save()
  /* `0 0 8px rgba(accent, 0.2)` at rest and `0 0 14px rgba(accent, 0.38)`
     hovered, read off the live `.stash-o-count` and its `:hover` rule in
     08_misc_mid.css, which also takes the fill from 0.12 to 0.22. Times R2
     because a canvas shadow is in DEVICE pixels (see A CANVAS SHADOW DOES NOT
     FOLLOW THE TRANSFORM above), and cast off an opaque shape because a canvas
     shadow also inherits the source's alpha (see the note above this
     function). */
  shadowOff(
    ctx,
    x,
    y,
    w,
    h,
    r,
    rgba(accent, hovered ? 0.38 : 0.2),
    (hovered ? 14 : 8) * R2,
    0,
  )
  ctx.fillStyle = rgba(accent, hovered ? 0.22 : 0.12)
  rr(ctx, x, y, w, h, r)
  ctx.fill()
  ctx.strokeStyle = rgba(accent, 0.28)
  ctx.lineWidth = PILL_BORDER
  rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r)
  ctx.stroke()
  ctx.restore()

  const iconW = pill.kind === 'o' ? COUNT_LINE * 0.95 : COUNT_LINE * 0.85
  const cx = x + PILL_BORDER + COUNT_PAD_X
  const cy = y + h / 2
  ctx.save()
  ctx.fillStyle = '#ffffff'
  if (pill.kind === 'o') drawPath(ctx, O_PATH, 36, cx, cy - iconW / 2, iconW)
  else drawPath(ctx, TAG_PATH, 512, cx, cy - iconW / 2, iconW)
  ctx.font = '600 ' + rem(PILL_FONT) + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, 0)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(pill.text, cx + iconW + COUNT_ICON_GAP, cy + 0.5)
  ctx.restore()
}

function drawDurationPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  trackEm: number = DUR_TRACK,
): void {
  const h = DUR_PILL_H
  const r = h / 2
  ctx.save()
  /* `0 2px 8px rgba(0,0,0,0.35)`, read off the live `.stash-duration-pill`.
     The offset is in device pixels too, so it takes the same factor, and the
     shadow is cast off an opaque shape because the fill is `0.4` and a canvas
     shadow would otherwise be painted at forty per cent. */
  shadowOff(ctx, x, y, w, h, r, 'rgba(0,0,0,0.35)', 8 * R2, 2 * R2)
  ctx.fillStyle = 'rgba(20,20,24,0.4)'
  rr(ctx, x, y, w, h, r)
  ctx.fill()
  ctx.restore()
  ctx.save()
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'
  ctx.lineWidth = PILL_BORDER
  rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r)
  ctx.stroke()
  /* the inset hairline the DOM pill carries as `inset 0 0 0 1px` */
  rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r)
  ctx.clip()
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'
  ctx.lineWidth = 2
  rr(ctx, x + 1, y + 1, w - 2, h - 2, r)
  ctx.stroke()
  ctx.restore()

  ctx.save()
  ctx.font = '600 ' + rem(PILL_FONT) + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, rem(PILL_FONT) * trackEm)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  /* `text-shadow: rgba(0,0,0,0.6) 0 1px 2px`, read off the live
     `.stash-duration-pill`. THIS IS THE SAME DEVICE-PIXEL TRAP as the two
     box-shadows above and it was missed when they were corrected in round 3:
     it is on the same R2-scaled context, so it drew at half the radius and
     half the offset. Its source is the opaque white text, so it needs no
     opaque pass. Sub-pixel and under white ink on a dark plate, which is why
     nothing looked wrong; corrected here rather than left as a seventh entry
     in the follow-up list. */
  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 2 * R2
  ctx.shadowOffsetY = 1 * R2
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.fillText(text, x + w / 2, y + h / 2 + 0.5)
  ctx.restore()
}

function drawPath(
  ctx: CanvasRenderingContext2D,
  path: Path2D,
  viewBox: number,
  x: number,
  y: number,
  size: number,
): void {
  const k = size / viewBox
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  ctx.fill(path)
  ctx.restore()
}

/* The star rating banner. The DOM builds it from two masked pseudo-elements:
   ::before is the star FILLED with a 135deg tier gradient, ::after is the
   same star STROKED at 1 unit with a conic gradient and a six-layer
   drop-shadow chain, and the number sits on top with its own five-layer text
   shadow. Both masks came off the live element (7.11): reading the class name
   would have said "banner" and drawn a corner ribbon. */
function drawStarBanner(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  color: RGB,
  bright: RGB,
): void {
  const S = BANNER_SIZE
  const k = S / 24

  const starPath = (): void => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(k, k)
  }

  /* the filled star */
  ctx.save()
  starPath()
  const g = ctx.createLinearGradient(0, 0, 24, 24)
  g.addColorStop(0, rgba(color, 0.4))
  g.addColorStop(1, rgba(color, 0.15))
  ctx.fillStyle = g
  ctx.fill(STAR_PATH)
  ctx.restore()
  ctx.restore()

  /* The glowing outline. The DOM strokes it with a CONIC gradient that
     cycles white, bright, colour three times round, so most of the ring reads
     white with tinted arcs; a linear white-to-colour ramp made the lower half
     solidly tier-coloured and was visibly wrong beside the DOM card. Where
     `createConicGradient` is missing the ramp is the fallback, which is a
     duller star rather than a broken one. */
  const outlineStyle = (): CanvasGradient => {
    const cg2 =
      typeof ctx.createConicGradient === 'function'
        ? ctx.createConicGradient(0, 12, 12)
        : ctx.createLinearGradient(0, 0, 24, 24)
    const seq = ['rgba(255,255,255,1)', rgba(bright, 0.9), rgba(color, 0.85), rgba(bright, 0.9)]
    for (let i = 0; i <= 12; i++) cg2.addColorStop(i / 12, seq[i % 4])
    return cg2
  }
  for (const [blur, alpha] of [
    [40, 0.25],
    [22, 0.5],
    [10, 0.85],
    [5, 1],
    [2.5, 0.85],
    [1, 1],
  ] as [number, number][]) {
    ctx.save()
    starPath()
    ctx.lineWidth = 1
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.globalAlpha = alpha
    ctx.shadowColor = blur > 6 ? rgba(color, 1) : blur > 2 ? rgba(bright, 1) : 'rgba(255,255,255,1)'
    ctx.shadowBlur = blur / k
    ctx.strokeStyle = outlineStyle()
    ctx.stroke(STAR_PATH)
    ctx.restore()
    ctx.restore()
  }

  /* the number */
  ctx.save()
  ctx.font = '700 ' + rem(BANNER_FONT) + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, rem(BANNER_FONT) * BANNER_TRACK)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const cx = x + S / 2
  const cy = y + BANNER_PAD_T + (S - BANNER_PAD_T) / 2
  for (const [sc, blur] of [
    [rgba(color, 0.35), 32],
    [rgba(color, 0.55), 20],
    [rgba(color, 0.8), 12],
    [rgba(bright, 0.9), 6],
    ['rgba(255,255,255,0.35)', 1],
  ] as [string, number][]) {
    ctx.shadowColor = sc
    ctx.shadowBlur = blur
    ctx.fillStyle = '#ffffff'
    ctx.fillText(value, cx, cy)
  }
  ctx.restore()
}

/* The banner in a texture of its own, positioned by the caller at
   (bannerX - BANNER_PAD, bannerY - BANNER_PAD). It depends only on the value
   and the two colours, so one texture serves every card that shows the same
   rating in the same tier colour: a library of 250 scenes needs a handful,
   where a per-card bake would need one each. */
export function bakeBanner(value: string, color: RGB, bright: RGB): Texture {
  const S = BANNER_SIZE + BANNER_PAD * 2
  const [cv, ctx] = makeCanvas(S, S)
  drawStarBanner(ctx, value, BANNER_PAD, BANNER_PAD, color, bright)
  return Texture.from(cv)
}

/* ── the plate ──────────────────────────────────────────────────────── */

export function bakePlate(
  p: PlateSubject,
  cfg: CardConfig,
  accent: RGB,
  accentBright: RGB,
  muted: string,
  cardW: number,
  cardH: number,
): Texture {
  const g = plateGeometry(cardW, cardH, cfg)
  const [cv, ctx] = makeCanvas(cardW, cardH)

  /* Everything on the plate lives inside the card's rounded inner box, and
     the chin gradient reaches the bottom corners, so clip once. */
  ctx.save()
  rr(ctx, g.innerX, g.innerY, g.innerW, g.innerH, RADIUS)
  ctx.clip()

  /* the chin's scrim */
  const cg = ctx.createLinearGradient(0, g.chinTop, 0, g.chinTop + g.chinH)
  cg.addColorStop(0, 'rgba(0,0,0,0)')
  cg.addColorStop(0.6, 'rgba(0,0,0,0.3)')
  cg.addColorStop(1, 'rgba(0,0,0,0.55)')
  ctx.fillStyle = cg
  ctx.fillRect(g.innerX, g.chinTop, g.innerW, g.chinH)

  /* the resume progress bar, above the chin scrim so it reads as chrome */
  const f = p.files && p.files.length ? p.files[0] : null
  const dur = f?.duration ?? 0
  const resume = p.resume_time ?? 0
  if (resume > 0 && dur > resume) {
    const py = g.innerY + g.innerH - PROGRESS_H
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.fillRect(g.innerX, py, g.innerW, PROGRESS_H)
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.fillRect(g.innerX, py, (g.innerW * resume) / dur, PROGRESS_H)
  }

  /* the title, with the studio's name in front of it when the customiser is
     in text mode. One heading, two runs: the DOM does exactly this, and the
     heading truncates for both. */
  if (!cfg.hideTitle) {
    const titleSize = rem(TITLE_SIZE)
    const lineH = titleSize * TITLE_LINE
    const boxTop = g.chinTop + rem(CHIN_PAD_T)
    const left = g.innerX + rem(CHIN_PAD_X)
    const maxW = g.innerW - rem(CHIN_PAD_X) * 2
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.font = '700 ' + titleSize + 'px "Albert Sans", system-ui, sans-serif'
    track(ctx, titleSize * TITLE_TRACK)
    const base = baselineFor(ctx, boxTop, lineH)

    let x = left
    let room = maxW
    if (cfg.studioText && p.studio?.name && !cfg.hideStudio) {
      const sSize = titleSize * 0.84
      ctx.font = '700 ' + sSize + 'px "Albert Sans", system-ui, sans-serif'
      track(ctx, sSize * 0.08)
      const name = p.studio.name.toUpperCase() + ' ·'
      const w = ctx.measureText(name).width
      if (w < maxW * 0.6) {
        ctx.fillStyle = muted
        ctx.fillText(name, x, base)
        x += w + sSize * 0.42
        room = maxW - (x - left)
      }
    }

    /* The gradient spans the line from here, code and title alike, the way
       the DOM heading's one background runs under both runs of text. */
    const lineX = x
    const lineRoom = room

    /* THE SCENE CODE. Before the title it is a run of its own, a step dimmer
       and never shortened; the title takes what is left. Instead of the title
       it IS the title, in the title's own style. */
    const before = codeAt(p.code, cfg, 'before')
    const instead = codeAt(p.code, cfg, 'instead')
    if (before) {
      ctx.font = CODE_WEIGHT + ' ' + titleSize + 'px "Albert Sans", system-ui, sans-serif'
      track(ctx, titleSize * CODE_TRACK)
      const gap = ctx.measureText('\u00a0').width + CODE_MARGIN
      const line = codeLine(x, room, ctx.measureText(before).width, gap)
      ctx.save()
      ctx.beginPath()
      ctx.rect(line.codeX, boxTop - 2, line.codeW, lineH + 4)
      ctx.clip()
      ctx.fillStyle = 'rgba(255,255,255,' + CODE_ALPHA + ')'
      ctx.fillText(before, line.codeX, base)
      ctx.restore()
      x = line.titleX
      room = line.titleRoom
    }

    ctx.font = '700 ' + titleSize + 'px "Albert Sans", system-ui, sans-serif'
    track(ctx, titleSize * TITLE_TRACK)
    const title = instead
      ? ellipsise(ctx, instead, room)
      : room > 0
        ? ellipsise(ctx, stripExt(sceneTitle(p)), room)
        : ''
    /* The heading is `overflow: hidden`. The clip is the safety net, not the
       truncation: `ellipsise` fits the ellipsis inside `room` itself, because
       a clip can only take the ellipsis away, never shorten the word in front
       of it. */
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, boxTop - 2, room, lineH + 4)
    ctx.clip()
    /* The DOM clips a 110deg gradient into the glyphs: white for the first
       third, then a run to the accent's bright. */
    const tg = ctx.createLinearGradient(lineX, base - lineH, lineX + lineRoom, base)
    tg.addColorStop(0, 'rgba(255,255,255,0.92)')
    tg.addColorStop(0.35, 'rgba(255,255,255,0.92)')
    tg.addColorStop(1, rgba(accentBright, 1))
    ctx.fillStyle = tg
    ctx.fillText(title, x, base)
    ctx.restore()
  }

  /* the counts cluster, right-aligned, in the order the DOM lays it out:
     o-count, tag count, duration. Every rectangle comes from
     `countPillRects`, which the hit targets read too, so the picture and the
     targets cannot disagree about where a pill is. */
  for (const r of countPillRects(p, cfg, g)) {
    if (r.kind === 'o') {
      /* THE O PILL IS NOT ON THE PLATE. It has a hover state of its own and
         the plate is a content-keyed texture shared between cards, so it
         gets its own sprite and two textures, the way the checkbox does.
         Its slot is still counted here, so the pills after it do not move. */
    } else if (r.kind === 'duration') {
      drawDurationPill(ctx, r.text, r.x, r.y, r.w)
    } else if (r.kind === 'code') {
      /* the DOM chip is the duration pill's twin, at 0.02em */
      drawDurationPill(ctx, r.text, r.x, r.y, r.w, CODE_TRACK)
    } else {
      drawCountPill(ctx, { kind: r.kind, text: r.text }, r.x, r.y, r.w, accent)
    }
  }

  /* the overflow chip, when more performers exist than circles are drawn */
  const perfs = cfg.hidePerformers ? [] : (p.performers ?? [])
  if (perfs.length > MAX_AVATARS) {
    const extra = perfs.length - MAX_AVATARS
    const mx = avatarSlotX(g, MAX_AVATARS)
    const my = g.avatarY + (AVATAR - MORE_SIZE) / 2
    ctx.save()
    ctx.beginPath()
    ctx.arc(mx + MORE_SIZE / 2, my + MORE_SIZE / 2, MORE_SIZE / 2 - 0.75, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.10)'
    ctx.fill()
    ctx.strokeStyle = rgba(accent, 0.45)
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.font = '700 ' + rem(0.62) + 'px "Albert Sans", system-ui, sans-serif'
    track(ctx, rem(0.62) * -0.02)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = rgba(accentBright, 1)
    ctx.fillText('+' + extra, mx + MORE_SIZE / 2, my + MORE_SIZE / 2)
    ctx.restore()
  }

  ctx.restore()

  /* The rating banner is NOT on the plate. It is its own sprite, because the
     card fades it on hover and the plate is a baked picture that cannot be
     faded in part. See `bakeBanner`. */

  return Texture.from(cv)
}

/* ── the performer avatar ───────────────────────────────────────────────
   Circle-clipped, cropped 25% from the top so faces survive, with its ring
   and halo baked in. One texture per performer picture, shared by every card
   that performer appears on. */
export function bakeAvatar(img: HTMLImageElement, accent: RGB): Texture {
  const pad = 6
  const S = AVATAR + pad * 2
  const [cv, ctx] = makeCanvas(S, S)
  const c = S / 2
  const r = AVATAR / 2

  ctx.save()
  ctx.shadowColor = rgba(accent, 0.22)
  ctx.shadowBlur = 10
  ctx.beginPath()
  ctx.arc(c, c, r, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.10)'
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.arc(c, c, r - 0.5, 0, Math.PI * 2)
  ctx.clip()
  const iw = img.naturalWidth || 1
  const ih = img.naturalHeight || 1
  const s = Math.max(AVATAR / iw, AVATAR / ih)
  /* object-position: center 25% */
  ctx.drawImage(img, c - (iw * s) / 2, c - r + (AVATAR - ih * s) * 0.25, iw * s, ih * s)
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.arc(c, c, r - 0.5, 0, Math.PI * 2)
  ctx.strokeStyle = rgba(accent, 0.45)
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()
  return Texture.from(cv)
}

export const AVATAR_PAD = 6

/* ── the studio logo ────────────────────────────────────────────────────
   `studioW` x `studioH` (see plateGeometry) is the LARGEST box the logo can
   have: 40 per cent of the card, 50px tall. The DOM's box is smaller than that
   whenever the logo is: `.studio-overlay` is absolutely positioned, so it
   shrinks to its `<img>`, which is 50px tall at the logo's own aspect, never
   narrower than its 50px `min-width` and never wider than the overlay's
   `max-width: 40%`. That box sits in the corner, and the logo is drawn in it
   with `object-fit: contain` and `object-position: 50% 0%`.

   The canvas drew every logo centred across the full 40 per cent, so a logo
   narrower than that sat out from the corner by half the difference.
   Measured on a 273px card with the studio on the left: a 140x120 logo drew
   29px further in than the DOM card's, a 90x140 one 33px (forum #223). This
   is the box the DOM computes, as a span of the largest box: `x` from the
   largest box's left edge and `w` wide. It is also where the link goes.

   Measured: a 210x50 logo lands 108.47 wide and 25.83 tall on a 273px card,
   which is the contain fit and not the natural size. */
export interface StudioSpan {
  x: number
  w: number
}

export function studioSpan(naturalW: number, naturalH: number, boxW: number, boxH: number, side: Side): StudioSpan {
  const iw = naturalW || 1
  const ih = naturalH || 1
  /* Clamped to the largest box last, so a card too small for the 50px
     minimum keeps the logo inside its own texture rather than past its edge. */
  const w = Math.min(boxW, Math.max(STUDIO_MIN_W, Math.min(boxW, (iw * boxH) / ih)))
  return { x: side === 'left' ? 0 : boxW - w, w }
}

export function bakeStudio(img: HTMLImageElement, boxW: number, boxH: number, side: Side): Texture {
  const [cv, ctx] = makeCanvas(boxW, boxH)
  const iw = img.naturalWidth || 1
  const ih = img.naturalHeight || 1
  const span = studioSpan(iw, ih, boxW, boxH, side)
  const s = Math.min(span.w / iw, boxH / ih)
  const w = iw * s
  const h = ih * s
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,1)'
  ctx.shadowBlur = 3
  /* Anchored to the TOP of the box, not centred in it. Measured on a 210x50
     logo over a 273px card: the DOM draws the picture's ink from y=11 to y=36
     inside a box whose top edge is 10.8, so the fitted picture sits flush with
     the box top. Centring it in the 50px box put the logo 12px low, which the
     numbers found and a screenshot did not. Across, it is centred in its OWN
     box, which only differs from flush when the 50px minimum letterboxes it. */
  ctx.drawImage(img, span.x + (span.w - w) / 2, 0, w, h)
  ctx.restore()
  return Texture.from(cv)
}

/* The studio's NAME, for a studio with no logo in logo mode, drawn where the
   logo would be. Stash's own StudioOverlay does the same substitution. The
   DOM's overlay shrinks to the name as it does to a logo, so the name sits
   against the corner its side names; it was right-aligned on both sides, so
   on the left a short name sat out by the rest of the box. Returns the span
   the name covers, which is where its link goes, one line tall. */
export function bakeStudioText(
  name: string,
  boxW: number,
  boxH: number,
  side: Side,
): { tex: Texture; span: StudioSpan; lineH: number } {
  const [cv, ctx] = makeCanvas(boxW, boxH)
  ctx.font = '900 ' + rem(1) + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, rem(1) * -0.03)
  ctx.textAlign = side === 'left' ? 'left' : 'right'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0,0,0,1)'
  ctx.shadowBlur = 3
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, boxW, boxH)
  ctx.clip()
  const text = ellipsise(ctx, name, boxW)
  const tw = Math.min(boxW, ctx.measureText(text).width)
  ctx.fillText(text, side === 'left' ? 0 : boxW, rem(1) * 0.75)
  ctx.restore()
  return { tex: Texture.from(cv), span: { x: side === 'left' ? 0 : boxW - tw, w: tw }, lineH: rem(1) * 1.5 }
}

/* ── the favourite vignette ──────────────────────────────────────────────
   refract.js gives a scene tagged "Favourite" (the Advanced Rating plugin's
   tag) the class `refract-favourite` and appends `refractBuildHearts()`: a
   ring of 28 hearts crowding the card's edges around a central void, each
   twinkling on its own staggered cycle. It is the only thing that says a
   scene is a favourite, and the tag is already in the `scenes` prop, so
   nothing has to be fetched to draw it.

   THE HEART GLYPH IS NOT USABLE. The DOM layer writes literal "♥" and "♡"
   characters; on Windows those come out as the colour emoji, which ignores
   fillStyle. The path below is FontAwesome's solid heart, the same one the
   performer grid uses for the same reason. */
const FA_HEART = new Path2D(
  'M462.3 62.6C407.5 15.9 326 24.3 275.7 76.2L256 96.5l-19.7-20.3C186 24.3 ' +
    '104.5 15.9 49.7 62.6c-62.8 53.6-66.1 149.8-9.9 207.9l193.5 199.8c12.5 ' +
    '12.9 32.8 12.9 45.3 0l193.5-199.8c56.3-58.1 53-154.3-9.8-207.9z',
)

/* The three pink hues refractBuildHearts picks from. */
export const TWINKLE_PALETTE: RGB[] = [
  [255, 74, 130],
  [255, 102, 150],
  [255, 130, 170],
]

/* Six textures for the whole grid: three hues, filled and outline. The DOM's
   glyph list is four filled to one outline, which the caller reproduces by
   how it picks from these. */
export function bakeTwinkleHearts(): Texture[] {
  const out: Texture[] = []
  for (const color of TWINKLE_PALETTE) {
    for (const outline of [false, true]) {
      const S = 34
      const [cv, ctx] = makeCanvas(S, S)
      const size = 24
      const k = size / 512
      ctx.save()
      ctx.translate(S / 2 - 256 * k, S / 2 - 256 * k)
      ctx.scale(k, k)
      ctx.shadowColor = rgba(color, 0.5)
      ctx.shadowBlur = 7 / k
      if (outline) {
        ctx.strokeStyle = rgba(color, 1)
        ctx.lineWidth = 2.6 / k
        ctx.stroke(FA_HEART)
        ctx.stroke(FA_HEART)
      } else {
        ctx.fillStyle = rgba(color, 1)
        ctx.fill(FA_HEART)
        ctx.fill(FA_HEART)
      }
      ctx.restore()
      out.push(Texture.from(cv))
    }
  }
  return out
}

/* refract.js's own test, character for character: the tag the Advanced
   Rating plugin writes is "Favourite" or "Favorite", sometimes with a star
   suffix, so the match is a prefix and case-insensitive. */
const FAVOURITE_RE = /^favou?rite/i
export function isFavouriteSubject(p: PlateSubject): boolean {
  const tags = p.tags ?? []
  for (const t of tags) if (t && t.name && FAVOURITE_RE.test(t.name)) return true
  return false
}


/* 6.19's card checkbox, drawn at CHECK_X / CHECK_Y. The DOM's is
   `appearance: none` with `--glass-blur-xs` behind it, which is the one
   small-control blur exception; a baked texture has nothing behind it to
   blur, so the rest is reproduced exactly and the blur is the one part that
   is not.

     unchecked  1px rgba(255,255,255,0.35) rim over rgba(0,0,0,0.3)
     checked    accent fill, accent-bright rim, white tick at 58% of the box,
                and the 0 0 10px rgba(accent,0.55) glow */
export function bakeCheckbox(on: boolean, accent: RGB, bright: RGB): Texture {
  const PAD = 6
  const S = CHECK_SIZE + PAD * 2
  const [cv, ctx] = makeCanvas(S, S)
  const cx = S / 2
  const cy = S / 2
  const r = CHECK_SIZE / 2 - 0.5
  ctx.save()
  if (on) {
    ctx.shadowColor = rgba(accent, 0.55)
    ctx.shadowBlur = 10
  }
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = on ? rgba(accent, 1) : 'rgba(0,0,0,0.3)'
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.lineWidth = 1
  ctx.strokeStyle = on ? rgba(bright, 1) : 'rgba(255,255,255,0.35)'
  ctx.stroke()
  ctx.restore()
  if (on) {
    /* The tick is Stash's own 12x12 path `M2 6l3 3 5-5`, painted by
       03_cards.css at 58% of the control. */
    const k = (CHECK_SIZE * 0.58) / 12
    ctx.save()
    ctx.translate(cx - 6 * k, cy - 6 * k)
    ctx.scale(k, k)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(2, 6)
    ctx.lineTo(5, 9)
    ctx.lineTo(10, 4)
    ctx.stroke()
    ctx.restore()
  }
  return Texture.from(cv)
}

/** Where the checkbox texture's top-left corner goes on the card. */
export const CHECK_TEX_OFFSET = 6
