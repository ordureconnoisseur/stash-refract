import { Texture } from 'pixi.js'
import { rgba, type RGB, type Tier } from '../../grid/src/tiers'
import type { FrontConfig } from './settings'
import { sceneTitle, timestamp, type SceneSubject } from './subject'
import {
  CODE_ALPHA,
  CODE_MARGIN,
  CODE_TRACK,
  CODE_WEIGHT,
  avatarRowRight,
  codeAt,
  codeLine,
  codePillSlot,
} from '../../grid-scenes/src/scenecode'

/* The Refract scene card's furniture, baked into ONE card-sized texture per
   scene: the chin gradient and its title, the count pills, and the rating
   badge.

   Every number was MEASURED off the live home page at 1440x1000 with
   Refract's 14px root, not read out of the CSS, per P9. The card is 320 wide
   there because `components/FrontPage/styles.scss` pins
   `.recommendation-row .card.zoom-1 { width: 320px }`, and 191.95 tall, which
   is 3/5 of the width to within a twentieth of a pixel.

   What is NOT in this bake, and why:

   - The cover picture, the performer avatars and the studio logo are
     SPRITES, not baked in. Each is an image that arrives whenever the
     network says so, and a plate that waited for three of them would draw
     nothing for as long as the slowest one took. Sprites also share: one
     performer in six scenes is one 26px texture, and the same studio across
     a row is one logo.
   - The tier rim and ribbon are the row's shared frame textures (frame.ts),
     because they are a function of the tier and the card size only.

   THE CLASSIC SCENE CARD IS NOT DRAWN. `refract-minimal-cards` is Refract's
   own scene card style, the tidy chin; its absence is Stash's Classic card,
   which adds a date line, the description and the resolution badge and grows
   the chin to fit them. A row falls back to Stash's own carousel there rather
   than drawing a card three elements short. */

/* The plate bakes at a fixed 2x, not at the device ratio, so a sub-frame
   of the baked texture is a constant multiple of the card's own geometry.
   The scrubber's chin split reads both. */
export const PLATE_SCALE = 2
const R2 = PLATE_SCALE
export const CARD_BORDER = 1

/* rem, read once, exactly as the grid's plate does: every size below is
   authored in rem, so a user who changes the browser's base font gets the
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

/* The card's aspect. Measured: 320.00 by 191.953 on every card in the row,
   which is 3/5 to 0.05px. Stash lets the cover's own aspect drive the height
   and slick then levels the slides; on a canvas we own the layout, so the
   ratio is the layout and the cover is cropped to it, which is what
   `object-fit: cover` does on the DOM card anyway. */
export const SCENE_ASPECT = 3 / 5

export function sceneCardHeight(cardW: number): number {
  return cardW * SCENE_ASPECT
}

/* chin: `.card-section`, bottom-anchored over the picture */
const CHIN_PAD_TOP = 0.4 /* rem */
const CHIN_PAD_X = 0.7
const CHIN_PAD_BOTTOM = 0.5
const TITLE_SIZE = 0.92 /* rem, --fs-md */
const TITLE_LINE = 1.25 /* of the size */
const TITLE_TRACK = 0.012 /* em */

/* band: `.stash-performer-circles`, sitting directly on top of the chin */
const BAND_PAD_TOP = 0.4 /* rem */
const BAND_PAD_X = 0.6
const BAND_PAD_BOTTOM = 0.1
const AVATAR = 26
const AVATAR_PITCH = 17
const AVATAR_MAX = 5

/* counts: bottom-aligned inside the band, right-aligned in it */
const COUNTS_GAP = 0.5 /* rem */
const PILL_SIZE = 0.72 /* rem, --fs-xs */
const PILL_H = 16.7
const PILL_PAD_X = 5.544
const PILL_ICON_GAP = 3.5
/* The two marks are not the same size. `08_misc_mid.css` gives the tag icon
   `width: 0.85em` and the o-count's svg `width: 0.95em`, both against the
   pill's own --fs-xs, which is 8.56px and 9.58px at Refract's 14px root.
   One constant for both drew the o-count 1px small and the pill with it. */
const PILL_ICON_TAG_EM = 0.85
const PILL_ICON_O_EM = 0.95
function pillIcon(kind: 'tag' | 'drop'): number {
  return rem(PILL_SIZE) * (kind === 'tag' ? PILL_ICON_TAG_EM : PILL_ICON_O_EM)
}

const STUDIO_INSET = 0.7 /* rem */
const STUDIO_MAX_W = 0.4 /* of the card's inner width */

const BADGE_INSET = 0.45 /* rem */
const BADGE_STAR = 3.1 /* rem */
const BADGE_PILL = 2.7 /* rem */

export function chinHeight(): number {
  return rem(CHIN_PAD_TOP) + rem(TITLE_SIZE) * TITLE_LINE + rem(CHIN_PAD_BOTTOM)
}

export function bandHeight(): number {
  return rem(BAND_PAD_TOP) + AVATAR + rem(BAND_PAD_BOTTOM)
}

/** Where the avatar circles sit, in card coordinates. Shared with the hit
    layer, so a link is exactly over the face it belongs to. */
export function avatarRects(
  cardW: number,
  cardH: number,
  count: number,
): { x: number; y: number; size: number }[] {
  const n = Math.min(count, AVATAR_MAX)
  const bandTop = cardH - CARD_BORDER - chinHeight() - bandHeight()
  const y = bandTop + rem(BAND_PAD_TOP)
  const x0 = CARD_BORDER + rem(BAND_PAD_X)
  const out: { x: number; y: number; size: number }[] = []
  for (let i = 0; i < n; i++) out.push({ x: x0 + i * AVATAR_PITCH, y, size: AVATAR })
  void cardW
  return out
}

/** The studio logo's box, given the picture's aspect. */
export function studioRect(
  cardW: number,
  ratio: number,
): { x: number; y: number; w: number; h: number } {
  const innerW = cardW - CARD_BORDER * 2
  const w = innerW * STUDIO_MAX_W
  const h = w / (ratio > 0 ? ratio : 2.5)
  return { x: cardW - CARD_BORDER - rem(STUDIO_INSET) - w, y: CARD_BORDER + rem(STUDIO_INSET), w, h }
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

/* Canvas has no line box, so a CSS-authored y has to become a baseline.
   `fontBoundingBox*` gives the same ascent and descent the line box is built
   from. Section 3.5 rule 5's point exactly: the same y with
   `textBaseline: top` sits a pixel and a half high. */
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
  return text.slice(0, lo) + '…'
}

interface CountPill {
  value: string
  icon: 'tag' | 'drop' | null
  accent: boolean
  /** the text's tracking in em, when it is not the counts' 0.01 */
  track?: number
}

function countsFor(s: SceneSubject, cfg: FrontConfig): CountPill[] {
  const out: CountPill[] = []
  const o = s.o_counter ?? 0
  if (!cfg.hideSceneOCount && o > 0) out.push({ value: String(o), icon: 'drop', accent: true })
  const tags = s.tags?.length ?? 0
  if (!cfg.hideSceneTagCount && tags > 0) {
    out.push({ value: String(tags), icon: 'tag', accent: true })
  }
  if (!cfg.hideSceneDuration) {
    const d = timestamp(s.files?.[0]?.duration)
    if (d) out.push({ value: d, icon: null, accent: false })
  }
  return out
}

export function bakeScenePlate(
  s: SceneSubject,
  tier: Tier | null,
  cfg: FrontConfig,
  accent: RGB,
  accentBright: RGB,
  w: number,
  h: number,
): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  const innerW = w - CARD_BORDER * 2
  const chinH = chinHeight()
  const chinTop = h - CARD_BORDER - chinH
  const bandH = bandHeight()
  const bandTop = chinTop - bandH

  /* The chin's own gradient: transparent to rgba(0,0,0,0.3) at 60% to
     rgba(0,0,0,0.55). It is what makes the title legible over any cover, and
     it is the reason the cover sprite carries no gradient of its own. */
  ctx.save()
  ctx.beginPath()
  ctx.rect(CARD_BORDER, chinTop, innerW, chinH)
  ctx.clip()
  const g = ctx.createLinearGradient(0, chinTop, 0, chinTop + chinH)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(0.6, 'rgba(0,0,0,0.3)')
  g.addColorStop(1, 'rgba(0,0,0,0.55)')
  ctx.fillStyle = g
  ctx.fillRect(CARD_BORDER, chinTop, innerW, chinH)
  ctx.restore()

  if (!cfg.hideSceneTitle) {
    const size = rem(TITLE_SIZE)
    const lineH = size * TITLE_LINE
    const x = CARD_BORDER + rem(CHIN_PAD_X)
    const maxW = innerW - rem(CHIN_PAD_X) * 2
    ctx.save()
    ctx.font = '700 ' + size + 'px "Albert Sans", system-ui, sans-serif'
    track(ctx, size * TITLE_TRACK)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    const base = baselineFor(ctx, chinTop + rem(CHIN_PAD_TOP), lineH)
    /* THE SCENE CODE (grid-scenes/src/scenecode.ts). Before the title it is
       a run of its own, a step dimmer and never shortened, and the title
       takes what is left; instead of the title it IS the title. */
    const before = codeAt(s.code, cfg.sceneCode, 'before')
    const instead = codeAt(s.code, cfg.sceneCode, 'instead')
    let tx = x
    let room = maxW
    if (before) {
      ctx.save()
      ctx.font = CODE_WEIGHT + ' ' + size + 'px "Albert Sans", system-ui, sans-serif'
      track(ctx, size * CODE_TRACK)
      const gap = ctx.measureText('\u00a0').width + CODE_MARGIN
      const line = codeLine(x, maxW, ctx.measureText(before).width, gap)
      ctx.beginPath()
      ctx.rect(line.codeX, chinTop, line.codeW, lineH + rem(CHIN_PAD_TOP) * 2)
      ctx.clip()
      ctx.fillStyle = 'rgba(255,255,255,' + CODE_ALPHA + ')'
      ctx.fillText(before, line.codeX, base)
      ctx.restore()
      tx = line.titleX
      room = line.titleRoom
    }
    const text = room > 0 ? ellipsise(ctx, instead || sceneTitle(s), room) : ''
    /* `background-clip: text` with a 110deg gradient: white for the first
       third, then into the accent. On a tiered card the tier owns the colour
       (section 4 rule 4). */
    const end: RGB = tier && cfg.tiers ? tier.bright : accentBright
    const grad = ctx.createLinearGradient(x, base - size, x + maxW, base)
    grad.addColorStop(0, 'rgba(255,255,255,0.92)')
    grad.addColorStop(0.35, 'rgba(255,255,255,0.92)')
    grad.addColorStop(1, rgba(end, 1))
    /* No text shadow. Measured on the DOM card: `.card-section-title` has
       `text-shadow: none`, because the chin's own gradient is what makes the
       title legible over any cover. A shadow here reads as a heavier title
       beside the real one. */
    ctx.fillStyle = grad
    ctx.fillText(text, tx, base)
    ctx.restore()
  }

  const pills = countsFor(s, cfg)
  if (pills.length) {
    drawCounts(ctx, pills, tier && cfg.tiers ? tier.color : accent, w, bandTop, bandH)
  }
  const codePill = codePillBox(ctx, s, cfg, pills, w, bandTop, bandH)
  if (codePill) {
    ctx.save()
    codeFont(ctx)
    drawCountPill(
      ctx,
      { value: codePill.text, icon: null, accent: false, track: CODE_TRACK },
      accent,
      codePill.x,
      codePill.y,
      codePill.w,
      codePill.h,
      rem(PILL_SIZE),
    )
    ctx.restore()
  }

  if (!cfg.hideSceneRating && s.rating100 != null) {
    drawBadge(ctx, s.rating100, tier && cfg.tiers ? tier : null, cfg, accent, accentBright)
  }

  return Texture.from(cv)
}

/* WHERE THE COUNT PILLS SIT, computed once and read by two callers: the
   baker that paints them and the hit layer that puts a real target over one.
   6.1's rule about one reader per question: the tag pill's popover has to
   open from the pixels the pill was drawn at, and a second copy of this
   arithmetic beside the first is how the two come apart on the next change to
   a pad.

   The font has to be SET before the widths are measured, so the caller hands
   in a context it has already prepared; `measurer` below is the one the hit
   layer uses, which paints nothing. */
function countBoxes(
  ctx: CanvasRenderingContext2D,
  pills: CountPill[],
  w: number,
  bandTop: number,
  bandH: number,
): { x: number; y: number; w: number; h: number }[] {
  const widths = pills.map((p) => {
    const tw = ctx.measureText(p.value).width
    const iw = p.icon ? pillIcon(p.icon) + PILL_ICON_GAP : 0
    return tw + iw + PILL_PAD_X * 2 + 2
  })
  const gap = rem(COUNTS_GAP)
  const total = widths.reduce((a, b) => a + b, 0) + gap * (pills.length - 1)
  const right = w - CARD_BORDER - rem(BAND_PAD_X)
  let x = right - total
  const y = bandTop + bandH - rem(BAND_PAD_BOTTOM) - PILL_H
  const out: { x: number; y: number; w: number; h: number }[] = []
  for (let i = 0; i < pills.length; i++) {
    out.push({ x, y, w: widths[i], h: PILL_H })
    x += widths[i] + gap
  }
  return out
}

/* THE SCENE CODE'S PILL, in the "Beside the counts" place: the duration
   pill's twin at the left end of the counts, `--gap-md` clear of the circles,
   at most 110px wide, and the one thing in the band that shortens. The
   arithmetic is the scene grid's (scenecode.ts). */
const CODE_PILL_GAP = 0.5 /* rem: the counts' margin-left beside a code pill */

function codeFont(ctx: CanvasRenderingContext2D): void {
  const size = rem(PILL_SIZE)
  ctx.font = CODE_WEIGHT + ' ' + size + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, size * CODE_TRACK)
}

function codePillBox(
  ctx: CanvasRenderingContext2D,
  s: SceneSubject,
  cfg: FrontConfig,
  pills: CountPill[],
  w: number,
  bandTop: number,
  bandH: number,
): { x: number; y: number; w: number; h: number; text: string } | null {
  const code = codeAt(s.code, cfg.sceneCode, 'pill')
  if (!code) return null
  ctx.save()
  countFont(ctx)
  const boxes = pills.length ? countBoxes(ctx, pills, w, bandTop, bandH) : []
  codeFont(ctx)
  const pad = PILL_PAD_X * 2 + 2
  const natural = ctx.measureText(code).width + pad
  /* The least a pill may show: the code's first letter and the ellipsis,
     or the whole code when it is that short. Less is a pill that says
     nothing, so no pill. */
  const minW = Math.min(natural, ctx.measureText(code.charAt(0) + '…').width + pad)
  const faces = cfg.hideScenePerformers ? 0 : (s.performers?.length ?? 0)
  const x0 = CARD_BORDER + rem(BAND_PAD_X)
  const leftLimit = avatarRowRight(x0, faces, AVATAR_PITCH, AVATAR, AVATAR_MAX, 0) + rem(CODE_PILL_GAP)
  const right = w - CARD_BORDER - rem(BAND_PAD_X)
  const slot = codePillSlot(boxes.length ? boxes[0].x : right, boxes.length > 0, rem(COUNTS_GAP), leftLimit, natural, minW)
  const text = slot ? (slot.w >= natural ? code : ellipsise(ctx, code, slot.w - pad)) : ''
  ctx.restore()
  if (!slot) return null
  return { x: slot.x, y: bandTop + bandH - rem(BAND_PAD_BOTTOM) - PILL_H, w: slot.w, h: PILL_H, text }
}

function countFont(ctx: CanvasRenderingContext2D): number {
  const size = rem(PILL_SIZE)
  ctx.font = '600 ' + size + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, size * 0.01)
  return size
}

/* One 1x1 context for the hit layer's measuring. A canvas is needed because
   the pill's width is its TEXT's width and only a text engine knows that;
   nothing is ever drawn into this one. */
let measureCtx: CanvasRenderingContext2D | null = null
function measurer(): CanvasRenderingContext2D | null {
  if (measureCtx) return measureCtx
  try {
    const c = document.createElement('canvas')
    c.width = 1
    c.height = 1
    measureCtx = c.getContext('2d')
  } catch {
    measureCtx = null
  }
  return measureCtx
}

/** What a count pill stands for, so the hit layer knows which one to put a
    tag popover behind. */
export type CountKind = 'o' | 'tag' | 'duration' | 'code'

export interface CountRect {
  kind: CountKind
  x: number
  y: number
  w: number
  h: number
}

/** Where each count pill was drawn, in the card's own coordinates. Empty when
    the card draws none, and empty rather than a guess when this engine has no
    2d context to measure text with. */
export function countRects(s: SceneSubject, cfg: FrontConfig, w: number, h: number): CountRect[] {
  const pills = countsFor(s, cfg)
  const ctx = measurer()
  if (!ctx) return []
  const bandH = bandHeight()
  const bandTop = h - CARD_BORDER - chinHeight() - bandH
  /* the code pill, first when it is drawn, as the bake draws it */
  const code = codePillBox(ctx, s, cfg, pills, w, bandTop, bandH)
  const out: CountRect[] = code ? [{ kind: 'code', x: code.x, y: code.y, w: code.w, h: code.h }] : []
  if (!pills.length) return out
  countFont(ctx)
  const boxes = countBoxes(ctx, pills, w, bandTop, bandH)
  return out.concat(
    boxes.map((b, i) => ({
      kind: pills[i].icon === 'tag' ? 'tag' : pills[i].icon === 'drop' ? 'o' : 'duration',
      ...b,
    })),
  )
}

/* The count pills, bottom-aligned in the band and right-aligned in the card,
   in the DOM's own order: the accent-tinted counts first, the duration last
   at the right edge. Measured at 1440: the tag pill's left edge 223.67 and
   the duration pill's 269.41, 7px apart, both ending at 310.61 which is
   0.6rem in from the card's inner right edge. */
function drawCounts(
  ctx: CanvasRenderingContext2D,
  pills: CountPill[],
  accent: RGB,
  w: number,
  bandTop: number,
  bandH: number,
): void {
  const size = countFont(ctx)
  const boxes = countBoxes(ctx, pills, w, bandTop, bandH)
  for (let i = 0; i < pills.length; i++) {
    drawCountPill(ctx, pills[i], accent, boxes[i].x, boxes[i].y, boxes[i].w, boxes[i].h, size)
  }
}

function drawCountPill(
  ctx: CanvasRenderingContext2D,
  pill: CountPill,
  accent: RGB,
  x: number,
  y: number,
  pw: number,
  ph: number,
  size: number,
): void {
  const r = ph / 2
  const path = (): void => {
    ctx.beginPath()
    ctx.roundRect(x, y, pw, ph, r)
  }

  ctx.save()
  if (pill.accent) {
    /* `.stash-tag-count` / `.stash-o-count`: accent tint, accent rim, an 8px
       accent bloom, no blur. */
    ctx.shadowColor = rgba(accent, 0.2)
    ctx.shadowBlur = 8
    ctx.fillStyle = rgba(accent, 0.12)
    path()
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.strokeStyle = rgba(accent, 0.28)
  } else {
    /* `.stash-duration-pill`: the artwork scrim (3.2's `--scrim-rgb`), a pale
       hairline, a ground shadow and an inset highlight. */
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowBlur = 8
    ctx.shadowOffsetY = 2
    ctx.fillStyle = 'rgba(20,20,24,0.4)'
    path()
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'
  }
  ctx.lineWidth = 1
  path()
  ctx.stroke()
  if (!pill.accent) {
    ctx.save()
    path()
    ctx.clip()
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    ctx.lineWidth = 2
    path()
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()

  const isz = pill.icon ? pillIcon(pill.icon) : 0
  const iw = pill.icon ? isz + PILL_ICON_GAP : 0
  const tx = x + (pw - iw - ctx.measureText(pill.value).width) / 2 + iw
  const cy = y + ph / 2

  if (pill.icon) {
    drawCountIcon(
      ctx,
      pill.icon,
      x + (pw - iw - ctx.measureText(pill.value).width) / 2 + isz / 2,
      cy,
      isz,
    )
  }

  ctx.save()
  ctx.font = '600 ' + size + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, size * (pill.track ?? 0.01))
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = pill.accent ? '#ffffff' : 'rgba(255,255,255,0.92)'
  if (!pill.accent) {
    ctx.shadowColor = 'rgba(0,0,0,0.6)'
    ctx.shadowBlur = 2
    ctx.shadowOffsetY = 1
  }
  /* +0.5 is the cap-height nudge 6.7 measures on every correctly-set chip in
     this theme; a middle baseline centres the line box, which reserves
     descender space these strings do not use. */
  ctx.fillText(pill.value, tx, cy + 0.5)
  ctx.restore()
}

/* THE MARKS ARE THE THEME'S OWN PATHS, not approximations of them, and they
   are white.

   Both were wrong twice over. They were drawn in the accent at 0.95, where
   `08_misc_mid.css` paints every scene-card pill's icon and number `#fff
   !important` (its own comment says why: on the Classic card the tag count is
   an <a> and inherited the theme's anchor colour while the o-count stayed
   purple, which split one row of chrome into two colours by accident).
   Sampled beside the theme: its tag mark 255,255,255, this one 161,83,237.

   And they were the wrong SHAPES: a luggage-tag pentagon with a punched
   eyelet, and a teardrop, where refract.js draws a FontAwesome tag with its
   own hole and Stash's stylised rotated O. Both paths below are lifted
   verbatim from `TAG_ICON_SVG` and `O_ICON_SVG` in refract.js, so the mark
   is the same object rather than a drawing of one. Canvas `fill` and SVG
   both default to the nonzero rule, so the tag's eyelet subpath punches its
   hole here exactly as it does there.

   Paths, not glyphs, for the reason 6.12 gives: on Windows several such
   glyphs substitute a colour emoji and a colour emoji ignores fillStyle. */
const TAG_PATH = new Path2D(
  'M32.5 96l0 149.5c0 17 6.7 33.3 18.7 45.3l192 192c25 25 65.5 25 90.5 0L483.2 ' +
    '333.3c25-25 25-65.5 0-90.5l-192-192C279.2 38.7 263 32 246 32L96.5 32c-35.3 ' +
    '0-64 28.7-64 64zm112 16a32 32 0 1 1 0 64 32 32 0 1 1 0-64z',
)
const TAG_VIEWBOX = 512
const O_PATH = new Path2D(
  'M22.855.758L7.875 7.024l12.537 9.733c2.633 2.224 6.377 2.937 9.77 1.518c4.826' +
    '-2.018 7.096-7.576 5.072-12.413C33.232 1.024 27.68-1.261 22.855.758zm-9.962 ' +
    '17.924L2.05 10.284L.137 23.529a7.993 7.993 0 0 0 2.958 7.803a8.001 8.001 0 0 ' +
    '0 9.798-12.65zm15.339 7.015l-8.156-4.69l-.033 9.223c-.088 2 .904 3.98 2.75 ' +
    '5.041a5.462 5.462 0 0 0 7.479-2.051c1.499-2.644.589-6.013-2.04-7.523z',
)
const O_VIEWBOX = 36

function drawCountIcon(
  ctx: CanvasRenderingContext2D,
  kind: 'tag' | 'drop',
  cx: number,
  cy: number,
  size: number,
): void {
  const path = kind === 'tag' ? TAG_PATH : O_PATH
  const view = kind === 'tag' ? TAG_VIEWBOX : O_VIEWBOX
  const k = size / view
  ctx.save()
  ctx.fillStyle = '#ffffff'
  ctx.translate(cx - size / 2, cy - size / 2)
  ctx.scale(k, k)
  ctx.fill(path)
  ctx.restore()
}

/* ── the rating badge ─────────────────────────────────────────────────── */

/* The star silhouette `03_cards.css` masks the badge with, on a 24x24 box. */
const STAR_PATH = new Path2D(
  'M9.15316 5.40838C10.4198 3.13613 11.0531 2 12 2C12.9469 2 13.5802 3.13612 14.8468 ' +
    '5.40837L15.1745 5.99623C15.5345 6.64193 15.7144 6.96479 15.9951 7.17781C16.2757 ' +
    '7.39083 16.6251 7.4699 17.3241 7.62805L17.9605 7.77203C20.4201 8.32856 21.65 8.60682 ' +
    '21.9426 9.54773C22.2352 10.4886 21.3968 11.4691 19.7199 13.4299L19.2861 13.9372C18.8096 ' +
    '14.4944 18.5713 14.773 18.4641 15.1177C18.357 15.4624 18.393 15.8341 18.465 ' +
    '16.5776L18.5306 17.2544C18.7841 19.8706 18.9109 21.1787 18.1449 21.7602C17.3788 22.3417 ' +
    '16.2273 21.8115 13.9243 20.7512L13.3285 20.4768C12.6741 20.1755 12.3469 20.0248 12 ' +
    '20.0248C11.6531 20.0248 11.3259 20.1755 10.6715 20.4768L10.0757 20.7512C7.77268 21.8115 ' +
    '6.62118 22.3417 5.85515 21.7602C5.08912 21.1787 5.21588 19.8706 5.4694 17.2544L5.53498 ' +
    '16.5776C5.60703 15.8341 5.64305 15.4624 5.53586 15.1177C5.42868 14.773 5.19043 14.4944 ' +
    '4.71392 13.9372L4.2801 13.4299C2.60325 11.4691 1.76482 10.4886 2.05742 9.54773C2.35002 ' +
    '8.60682 3.57986 8.32856 6.03954 7.77203L6.67589 7.62805C7.37485 7.4699 7.72433 7.39083 ' +
    '8.00494 7.17781C8.28555 6.96479 8.46553 6.64194 8.82547 5.99623L9.15316 5.40838Z',
)

function formatRating(rating100: number, stars: boolean): string {
  if (stars) return String(Math.round((rating100 / 20) * 100) / 100)
  return (rating100 / 10).toFixed(1)
}

function drawBadge(
  ctx: CanvasRenderingContext2D,
  rating100: number,
  tier: Tier | null,
  cfg: FrontConfig,
  accent: RGB,
  accentBright: RGB,
): void {
  const colour: RGB = tier ? tier.color : accent
  const bright: RGB = tier ? tier.bright : accentBright
  const inset = rem(BADGE_INSET)
  const value = formatRating(rating100, cfg.ratingStars)

  if (cfg.ratingStars) {
    /* The star badge: a translucent 135deg fill inside the silhouette, a
       white-hot ring on its edge with the neon bloom chain, and the value in
       the waist, nudged down by the 0.41rem the CSS pads it with. */
    const S = rem(BADGE_STAR)
    const k = S / 24
    ctx.save()
    ctx.translate(inset, inset)
    ctx.scale(k, k)
    const fill = ctx.createLinearGradient(0, 0, 24, 24)
    fill.addColorStop(0, rgba(colour, 0.4))
    fill.addColorStop(1, rgba(colour, 0.15))
    ctx.fillStyle = fill
    ctx.fill(STAR_PATH)
    for (const [blur, alpha, col] of [
      [22 / k, 0.3, colour],
      [10 / k, 0.55, colour],
      [4 / k, 0.85, colour],
      [2 / k, 1, bright],
    ] as [number, number, RGB][]) {
      ctx.save()
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'
      ctx.lineWidth = 1
      ctx.shadowColor = rgba(col, alpha)
      ctx.shadowBlur = blur
      ctx.stroke(STAR_PATH)
      ctx.restore()
    }
    ctx.restore()

    const size = rem(0.8) /* --fs-sm */
    ctx.save()
    ctx.font = '800 ' + size + 'px "Albert Sans", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = rgba(bright, 0.9)
    ctx.shadowBlur = 6
    ctx.fillStyle = '#ffffff'
    const cx = inset + S / 2
    const cy = inset + S / 2 + rem(0.41) / 2
    ctx.fillText(value, cx, cy)
    ctx.fillText(value, cx, cy)
    ctx.restore()
    return
  }

  /* Decimal mode: the squircle pill. `border-radius: clamp(0.85rem, 28%,
     1.2rem)` on a 2.7rem box resolves to the 0.85rem floor. */
  const S = rem(BADGE_PILL)
  const radius = rem(0.85)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(inset, inset, S, S, radius)
  ctx.fillStyle = 'rgba(20,20,24,0.78)'
  ctx.fill()
  ctx.strokeStyle = rgba(colour, 0.35)
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.strokeStyle = rgba(colour, 0.18)
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()

  ctx.save()
  ctx.font = '800 ' + rem(1) + 'px "Albert Sans", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = rgba(colour, 0.8)
  ctx.shadowBlur = 8
  ctx.fillStyle = rgba(bright, 1)
  ctx.fillText(value, inset + S / 2, inset + S / 2 + 0.5)
  ctx.restore()
}
