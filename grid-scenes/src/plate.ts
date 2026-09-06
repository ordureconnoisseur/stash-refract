import { Texture } from 'pixi.js'
import type { CardConfig } from './settings'
import { rgba, type RGB, type Tier } from './tiers'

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
function rem(n: number): number {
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
const BANNER_FONT = 1 /* rem */
const BANNER_TRACK = -0.01 /* em */
const BANNER_PAD_T = 5.74

const PROGRESS_H = 4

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

function ellipsise(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text
  let lo = 0
  let hi = text.length
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (ctx.measureText(text.slice(0, mid) + '…').width <= maxW) lo = mid
    else hi = mid - 1
  }
  return lo <= 0 ? '…' : text.slice(0, lo) + '…'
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

const STUDIO_INSET = 0.7 /* rem */
const STUDIO_MAX_FRACTION = 0.4
const STUDIO_BOX_H = 50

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
        ? innerX + rem(STUDIO_INSET)
        : innerX + innerW - rem(STUDIO_INSET) - studioW,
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

function drawCountPill(
  ctx: CanvasRenderingContext2D,
  pill: CountPill,
  x: number,
  y: number,
  w: number,
  accent: RGB,
): void {
  const h = COUNT_PILL_H
  const r = h / 2
  ctx.save()
  ctx.shadowColor = rgba(accent, 0.2)
  ctx.shadowBlur = 8
  ctx.fillStyle = rgba(accent, 0.12)
  rr(ctx, x, y, w, h, r)
  ctx.fill()
  ctx.shadowBlur = 0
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
): void {
  const h = DUR_PILL_H
  const r = h / 2
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.35)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 2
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
  track(ctx, rem(PILL_FONT) * DUR_TRACK)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 2
  ctx.shadowOffsetY = 1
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

/* ── the plate ──────────────────────────────────────────────────────── */

export function bakePlate(
  p: PlateSubject,
  tier: Tier | null,
  cfg: CardConfig,
  accent: RGB,
  accentBright: RGB,
  muted: string,
  cardW: number,
  cardH: number,
): Texture {
  const color: RGB = tier && cfg.tiers ? tier.color : accent
  const bright: RGB = tier && cfg.tiers ? tier.bright : accentBright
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

    ctx.font = '700 ' + titleSize + 'px "Albert Sans", system-ui, sans-serif'
    track(ctx, titleSize * TITLE_TRACK)
    const title = ellipsise(ctx, stripExt(sceneTitle(p)), room)
    /* The DOM clips a 110deg gradient into the glyphs: white for the first
       third, then a run to the accent's bright. */
    const tg = ctx.createLinearGradient(x, base - lineH, x + room, base)
    tg.addColorStop(0, 'rgba(255,255,255,0.92)')
    tg.addColorStop(0.35, 'rgba(255,255,255,0.92)')
    tg.addColorStop(1, rgba(accentBright, 1))
    ctx.fillStyle = tg
    ctx.fillText(title, x, base)
  }

  /* the counts cluster, right-aligned, in the order the DOM lays it out:
     o-count, tag count, duration. */
  const pills = countPills(p, cfg)
  if (pills.length) {
    const widths = pills.map((pl) => pillWidth(ctx, pl))
    const total = widths.reduce((s, w) => s + w, 0) + COUNT_GAP * (pills.length - 1)
    let x = g.countsRight - total
    for (let i = 0; i < pills.length; i++) {
      const pl = pills[i]
      if (pl.kind === 'duration') {
        drawDurationPill(ctx, pl.text, x, g.countsBottom - DUR_PILL_H, widths[i])
      } else {
        /* `align-items: center` inside a cluster whose height is the tallest
           pill, so the shorter ones sit half a pixel up from its floor. */
        const y = g.countsBottom - DUR_PILL_H + (DUR_PILL_H - COUNT_PILL_H) / 2
        drawCountPill(ctx, pl, x, y, widths[i], accent)
      }
      x += widths[i] + COUNT_GAP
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

  /* The banner is drawn OUTSIDE the clip because its glow reaches past the
     card's rounded corner exactly as the DOM's drop-shadows do. */
  const r100 = p.rating100 ?? 0
  if (!cfg.hideRating && r100 > 0) {
    drawStarBanner(ctx, formatRating(r100, cfg.ratingStars), g.bannerX, g.bannerY, color, bright)
  }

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
   `width: 100%` of a box capped at 40% of the card, `height: 50px`, and
   `object-fit: contain`, so the picture is letterboxed inside that box at its
   own aspect and the whole thing is painted at 0.75 alpha. Measured: a
   210x50 logo lands 108.47 wide and 25.83 tall on a 273px card, which is the
   contain fit and not the natural size. */
export function bakeStudio(img: HTMLImageElement, boxW: number, boxH: number): Texture {
  const [cv, ctx] = makeCanvas(boxW, boxH)
  const iw = img.naturalWidth || 1
  const ih = img.naturalHeight || 1
  const s = Math.min(boxW / iw, boxH / ih)
  const w = iw * s
  const h = ih * s
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,1)'
  ctx.shadowBlur = 3
  /* Anchored to the TOP of the box, not centred in it. Measured on a 210x50
     logo over a 273px card: the DOM draws the picture's ink from y=11 to y=36
     inside a box whose top edge is 10.8, so the fitted picture sits flush with
     the box top. Centring it in the 50px box put the logo 12px low, which the
     numbers found and a screenshot did not. */
  ctx.drawImage(img, (boxW - w) / 2, 0, w, h)
  ctx.restore()
  return Texture.from(cv)
}

/* The studio's NAME, for a studio with no logo in logo mode, drawn where the
   logo would be. Stash's own StudioOverlay does the same substitution. */
export function bakeStudioText(name: string, boxW: number, boxH: number): Texture {
  const [cv, ctx] = makeCanvas(boxW, boxH)
  ctx.font = '900 ' + rem(1) + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, rem(1) * -0.03)
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0,0,0,1)'
  ctx.shadowBlur = 3
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.fillText(ellipsise(ctx, name, boxW), boxW, rem(1) * 0.75)
  return Texture.from(cv)
}
