import { Texture } from 'pixi.js'
import type { Theme } from './theme'
import { rem } from './theme'
import {
  CAPTION_LINE,
  FONT_STACK,
  POPS_GAP,
  POPS_H,
  POPS_ICON,
  POPS_SIZE,
  RULE_H,
  SECTION_PAD_BOTTOM,
  SECTION_PAD_TOP,
  SECTION_PAD_X,
  TITLE_LINE,
  TITLE_LINES,
  TITLE_MARGIN,
  TITLE_SIZE,
  TITLE_TRACK,
  contentLeft,
  frameFor,
  type Chip,
  type ChipIcon,
  type Described,
  type Kind,
} from './spec'

/* The card's furniture, baked with the 2D canvas.

   Three textures, split by how often each changes:

   - the FRAME (shadow, glass fill, rim, and the studio card's logo tile) is
     a function of the kind and the card box, so a page has one to three of
     them however many cards it holds;
   - the THUMBNAIL is a function of the picture and the header box;
   - the PLATE is the only per-card texture: title, caption rows, the rule
     and the count chips, on transparency.

   Everything below is measured off the live card rather than read out of the
   CSS, and the vertical model reproduces all five measured card heights to
   within three hundredths of a pixel. The measurer and the baker walk the
   SAME function, `walk`, so a height and the position it implies cannot
   disagree - which is the failure the flex-line stretch would otherwise make
   invisible, since a card one pixel too short simply stops being the tallest
   in its row and nothing looks wrong. */

const R2 = 2

/* `0 4px 24px`: 24 of blur plus 4 of drop plus a little slack. */
const SHADOW_PAD = 34

export function makeCanvas(
  w: number,
  h: number,
  scale = R2,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * scale))
  c.height = Math.max(1, Math.round(h * scale))
  const ctx = c.getContext('2d')!
  ctx.scale(scale, scale)
  return [c, ctx]
}

function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.min(r, Math.min(w, h) / 2))
}

function track(ctx: CanvasRenderingContext2D, px: number): void {
  try {
    ctx.letterSpacing = px + 'px'
  } catch {
    /* older engines: tracking is cosmetic */
  }
}

function font(size: number, weight: number): string {
  return String(weight) + ' ' + size + 'px ' + FONT_STACK
}

/* Canvas has no line box, so a CSS-authored line top has to become a
   baseline. `fontBoundingBox*` gives the same ascent and descent the line box
   is built from; where it is missing, fall back to the usual split. */
function baselineIn(ctx: CanvasRenderingContext2D, top: number, lineH: number): number {
  const m = ctx.measureText('Hxg')
  const asc = m.fontBoundingBoxAscent || 0
  const desc = m.fontBoundingBoxDescent || 0
  if (!asc) return top + lineH * 0.78
  return top + (lineH - (asc + desc)) / 2 + asc
}

/* Word wrap with a hard line cap and an ellipsis on the last line, which is
   what `-webkit-line-clamp` does. A single word longer than the box is
   broken by character, because a file name with no spaces is the normal case
   on an image card and letting it overflow would paint outside the card. */
function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxLines: number,
): string[] {
  if (!text) return []
  const words = text.split(/\s+/).filter((w) => w.length > 0)
  const lines: string[] = []
  let line = ''
  const pushLine = (): void => {
    lines.push(line)
    line = ''
  }
  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const candidate = line ? line + ' ' + word : word
    if (ctx.measureText(candidate).width <= maxW) {
      line = candidate
      continue
    }
    if (line) {
      pushLine()
      if (lines.length >= maxLines) break
    }
    if (ctx.measureText(word).width <= maxW) {
      line = word
      continue
    }
    /* one unbreakable run: break it by character */
    let chunk = ''
    for (const ch of word) {
      if (ctx.measureText(chunk + ch).width > maxW) {
        if (!chunk) chunk = ch
        lines.push(chunk)
        chunk = ''
        if (lines.length >= maxLines) break
      }
      chunk += ch
    }
    if (lines.length >= maxLines) break
    line = chunk
  }
  if (line && lines.length < maxLines) lines.push(line)
  if (lines.length > maxLines) lines.length = maxLines
  /* the clamp's ellipsis, only when something was actually dropped */
  if (lines.length === maxLines) {
    const shown = lines.join(' ')
    if (shown.replace(/\s+/g, ' ').length < text.replace(/\s+/g, ' ').length) {
      let last = lines[maxLines - 1]
      while (last.length > 1 && ctx.measureText(last + '…').width > maxW) {
        last = last.slice(0, -1)
      }
      lines[maxLines - 1] = last + '…'
    }
  }
  return lines
}

/* ── the vertical model ────────────────────────────────────────────────
   One walk, used by the measurer and by the baker. Callers pass a visitor;
   the return value is the card's natural height. */

interface Visitor {
  header?: (top: number) => void
  title?: (top: number, lines: string[]) => void
  detail?: (top: number, lines: string[], size: number, line: number) => void
  rule?: (top: number) => void
  chips?: (top: number) => void
}

export interface CardMetrics {
  height: number
  headerTop: number
  headerLeft: number
}

export function walk(
  ctx: CanvasRenderingContext2D,
  kind: Kind,
  d: Described,
  cardW: number,
  headerH: number,
  v: Visitor,
): CardMetrics {
  const f = frameFor(kind)
  const inner = contentLeft(kind)
  const textW = Math.max(1, cardW - 2 * (inner + SECTION_PAD_X()))

  let y = f.border + f.padTop + f.thumbPadTop
  const headerTop = y
  v.header?.(y)
  y += headerH

  y += SECTION_PAD_TOP()

  ctx.font = font(TITLE_SIZE(), 600)
  track(ctx, TITLE_TRACK)
  const titleLines = wrap(ctx, d.name, textW, TITLE_LINES)
  v.title?.(y, titleLines)
  y += Math.max(1, titleLines.length) * TITLE_LINE()
  y += TITLE_MARGIN()

  for (const row of d.detail) {
    ctx.font = font(row.size, 400)
    track(ctx, TITLE_TRACK)
    const lines = wrap(ctx, row.text, textW, row.maxLines)
    if (lines.length === 0) continue
    v.detail?.(y, lines, row.size, row.line)
    y += lines.length * row.line
    y += row.marginBottom
  }

  y += SECTION_PAD_BOTTOM()

  if (d.chips.length > 0) {
    y += f.hrMarginY
    v.rule?.(y)
    y += RULE_H
    y += f.hrMarginY
    v.chips?.(y)
    y += POPS_H
    y += f.popsMarginBottom
  }

  y += f.padBottom + f.border
  return { height: y, headerTop, headerLeft: inner + f.thumbPadX }
}

/* A context that exists only to measure text. One per bundle: creating a
   canvas per measurement on a page of 250 cards is 250 allocations before
   anything is drawn. */
let measureCtx: CanvasRenderingContext2D | null = null
export function measurer(): CanvasRenderingContext2D {
  if (!measureCtx) {
    const c = document.createElement('canvas')
    c.width = 8
    c.height = 8
    measureCtx = c.getContext('2d')!
  }
  return measureCtx
}

export function measureCard(
  kind: Kind,
  d: Described,
  cardW: number,
  headerH: number,
): CardMetrics {
  return walk(measurer(), kind, d, cardW, headerH, {})
}

/* ── the frame ─────────────────────────────────────────────────────────
   Shadow, glass fill, rim, and for a studio card the tile its logo sits on.
   The canvas is transparent over the real page, so the fill is drawn at its
   own alpha and composites against exactly the ground the DOM card does:
   there is no page colour to sample and 7.18's trap does not apply. */

export const FRAME_PAD = SHADOW_PAD

export function bakeFrame(
  kind: Kind,
  cardW: number,
  cardH: number,
  headerW: number,
  headerH: number,
  headerTop: number,
  headerLeft: number,
  theme: Theme,
): Texture {
  const P = FRAME_PAD
  const [cv, ctx] = makeCanvas(cardW + P * 2, cardH + P * 2)

  ctx.save()
  ctx.shadowColor = theme.shadow.color
  ctx.shadowBlur = theme.shadow.blur
  ctx.shadowOffsetX = theme.shadow.x
  ctx.shadowOffsetY = theme.shadow.y
  ctx.fillStyle = theme.glassBg
  rr(ctx, P, P, cardW, cardH, theme.radius)
  ctx.fill()
  ctx.restore()

  const f = frameFor(kind)
  if (f.border > 0) {
    ctx.save()
    ctx.strokeStyle = theme.glassBorder
    ctx.lineWidth = f.border
    rr(ctx, P + f.border / 2, P + f.border / 2, cardW - f.border, cardH - f.border, theme.radius)
    ctx.stroke()
    ctx.restore()
  }

  /* The studio logo tile. Refract paints it because a studio logo is usually
     a transparent PNG of light artwork, which vanishes on glass. */
  if (kind === 'studio') {
    ctx.save()
    ctx.fillStyle = theme.fill1
    rr(ctx, P + headerLeft, P + headerTop, headerW, headerH, theme.radiusSm)
    ctx.fill()
    ctx.restore()
  }

  return Texture.from(cv)
}

/* ── the thumbnail ─────────────────────────────────────────────────────
   Cover-fit for a picture, contain-fit with the card's own padding for a
   studio logo, clipped to the header box's radius, into ONE header-sized
   texture. The full-resolution source is dropped straight after, so the GPU
   holds a header box per subject rather than a decoded original. */
export function bakeThumb(
  img: HTMLImageElement,
  kind: Kind,
  w: number,
  h: number,
  radius: number,
): Texture {
  const res = Math.min(window.devicePixelRatio || 1, 2)
  const [cv, ctx] = makeCanvas(w, h, res)
  ctx.beginPath()
  ctx.roundRect(0, 0, w, h, Math.min(radius, Math.min(w, h) / 2))
  ctx.clip()
  const iw = img.naturalWidth || 1
  const ih = img.naturalHeight || 1
  if (kind === 'studio') {
    /* `object-fit: contain` inside `padding: 0.85rem`, measured */
    const pad = rem(0.85)
    const bw = Math.max(1, w - pad * 2)
    const bh = Math.max(1, h - pad * 2)
    const s = Math.min(bw / iw, bh / ih)
    ctx.drawImage(img, pad + (bw - iw * s) / 2, pad + (bh - ih * s) / 2, iw * s, ih * s)
  } else {
    const s = Math.max(w / iw, h / ih)
    ctx.drawImage(img, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s)
  }
  return Texture.from(cv)
}

/* ── the plate ─────────────────────────────────────────────────────────
   Everything the card says, on transparency, card-sized. */
export function bakePlate(
  kind: Kind,
  d: Described,
  cardW: number,
  cardH: number,
  headerH: number,
  theme: Theme,
): Texture {
  const f = frameFor(kind)
  const [cv, ctx] = makeCanvas(cardW, cardH)
  const inner = contentLeft(kind)
  const left = inner + SECTION_PAD_X()
  const textW = Math.max(1, cardW - 2 * left)

  walk(ctx, kind, d, cardW, headerH, {
    title: (top, lines) => {
      ctx.save()
      ctx.font = font(TITLE_SIZE(), 600)
      track(ctx, TITLE_TRACK)
      ctx.fillStyle = theme.titleFill
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      lines.forEach((line, i) => {
        ctx.fillText(line, left, baselineIn(ctx, top + i * TITLE_LINE(), TITLE_LINE()))
      })
      ctx.restore()
    },
    detail: (top, lines, size, line) => {
      ctx.save()
      ctx.font = font(size, 400)
      track(ctx, TITLE_TRACK)
      ctx.fillStyle = theme.textDim
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      lines.forEach((text, i) => {
        ctx.fillText(text, left, baselineIn(ctx, top + i * line, line))
      })
      ctx.restore()
    },
    rule: (top) => {
      ctx.save()
      ctx.globalAlpha = theme.ruleOpacity
      ctx.fillStyle = theme.ruleColor
      ctx.fillRect(inner, top, cardW - inner * 2, RULE_H)
      ctx.restore()
    },
    chips: (top) => {
      drawChips(ctx, d.chips, inner, top, cardW - inner * 2, theme)
    },
  })

  /* the free-text description is the only thing that can reach the box's
     edge, and `textW` is what kept it inside it */
  void textW
  void f
  return Texture.from(cv)
}

/* The count row. `justify-content: center` across the card's inner width,
   each chip an icon and a number, 24px tall with a 7px gap, measured.

   The numbers are drawn in the accent, the o-counter in the text colour, as
   the live card does: Refract re-colours the increment-only button on studio
   and group cards and leaves it alone on gallery and image ones. */
function chipWidth(ctx: CanvasRenderingContext2D, chip: Chip): number {
  ctx.font = font(POPS_SIZE(), 500)
  track(ctx, 0)
  const text = chip.value ? ctx.measureText(chip.value).width : 0
  const gap = chip.value ? 4 : 0
  return 1 + POPS_ICON() + gap + text + 1
}

export function chipsWidth(ctx: CanvasRenderingContext2D, chips: Chip[]): number {
  if (chips.length === 0) return 0
  let total = 0
  for (const c of chips) total += chipWidth(ctx, c)
  return total + POPS_GAP() * (chips.length - 1)
}

function drawChips(
  ctx: CanvasRenderingContext2D,
  chips: Chip[],
  left: number,
  top: number,
  boxW: number,
  theme: Theme,
): void {
  if (chips.length === 0) return
  const total = chipsWidth(ctx, chips)
  let x = left + Math.max(0, (boxW - total) / 2)
  const midY = top + POPS_H / 2
  for (const chip of chips) {
    const w = chipWidth(ctx, chip)
    const accent = chip.icon === 'o' ? theme.text : theme.accentBright
    drawIcon(ctx, chip.icon, x + 1 + POPS_ICON() / 2, midY, POPS_ICON(), accent)
    if (chip.value) {
      ctx.save()
      ctx.font = font(POPS_SIZE(), 500)
      track(ctx, 0)
      ctx.fillStyle = accent
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(chip.value, x + 1 + POPS_ICON() + 4, midY + 0.5)
      ctx.restore()
    }
    x += w + POPS_GAP()
  }
}

/* Small vector marks rather than glyphs, for the reason the performer grid
   found the hard way: the platform substitutes a colour emoji for several of
   these and a colour emoji ignores `fillStyle`. Shipping FontAwesome path
   data for ten icons was not worth it in this phase, so the chip widths
   differ from the DOM card's by a few pixels and that is measured and
   reported rather than hidden. */
function drawIcon(
  ctx: CanvasRenderingContext2D,
  kind: ChipIcon,
  cx: number,
  cy: number,
  size: number,
  fill: string,
): void {
  const r = size / 2
  ctx.save()
  ctx.fillStyle = fill
  ctx.strokeStyle = fill
  ctx.lineWidth = Math.max(1, size * 0.12)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  switch (kind) {
    case 'scene': {
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(cx - r * 0.3, cy - r * 0.45)
      ctx.lineTo(cx + r * 0.5, cy)
      ctx.lineTo(cx - r * 0.3, cy + r * 0.45)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'image': {
      ctx.roundRect(cx - r, cy - r * 0.8, r * 2, r * 1.6, r * 0.3)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(cx - r * 0.7, cy + r * 0.5)
      ctx.lineTo(cx - r * 0.1, cy - r * 0.25)
      ctx.lineTo(cx + r * 0.7, cy + r * 0.5)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'gallery': {
      ctx.roundRect(cx - r, cy - r, r * 1.6, r * 1.6, r * 0.25)
      ctx.stroke()
      ctx.beginPath()
      ctx.roundRect(cx - r * 0.6, cy - r * 0.4, r * 1.6, r * 1.4, r * 0.25)
      ctx.stroke()
      break
    }
    case 'group': {
      ctx.roundRect(cx - r, cy - r * 0.8, r * 2, r * 1.6, r * 0.2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(cx - r * 0.35, cy - r * 0.8)
      ctx.lineTo(cx - r * 0.35, cy + r * 0.8)
      ctx.moveTo(cx + r * 0.35, cy - r * 0.8)
      ctx.lineTo(cx + r * 0.35, cy + r * 0.8)
      ctx.stroke()
      break
    }
    case 'performer': {
      ctx.arc(cx, cy - r * 0.35, r * 0.42, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(cx, cy + r * 0.85, r * 0.78, Math.PI * 1.15, Math.PI * 1.85)
      ctx.stroke()
      break
    }
    case 'tag': {
      ctx.moveTo(cx - r, cy - r * 0.8)
      ctx.lineTo(cx + r * 0.2, cy - r * 0.8)
      ctx.lineTo(cx + r, cy)
      ctx.lineTo(cx + r * 0.2, cy + r * 0.8)
      ctx.lineTo(cx - r, cy + r * 0.8)
      ctx.closePath()
      ctx.stroke()
      break
    }
    case 'marker': {
      ctx.moveTo(cx, cy + r)
      ctx.bezierCurveTo(cx - r, cy, cx - r * 0.85, cy - r, cx, cy - r)
      ctx.bezierCurveTo(cx + r * 0.85, cy - r, cx + r, cy, cx, cy + r)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'studio': {
      ctx.roundRect(cx - r, cy - r * 0.65, r * 1.35, r * 1.3, r * 0.22)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(cx + r * 0.45, cy)
      ctx.lineTo(cx + r, cy - r * 0.55)
      ctx.lineTo(cx + r, cy + r * 0.55)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'o': {
      ctx.moveTo(cx, cy - r)
      ctx.bezierCurveTo(cx + r, cy - r * 0.1, cx + r * 0.8, cy + r, cx, cy + r)
      ctx.bezierCurveTo(cx - r * 0.8, cy + r, cx - r, cy - r * 0.1, cx, cy - r)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'organized': {
      ctx.roundRect(cx - r, cy - r * 0.75, r * 2, r * 1.5, r * 0.2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(cx - r, cy - r * 0.15)
      ctx.lineTo(cx + r, cy - r * 0.15)
      ctx.stroke()
      break
    }
  }
  ctx.restore()
}

/* ── the favourite heart ───────────────────────────────────────────────
   Studio and tag cards only; group, gallery and image have no `favorite`
   field in Stash's schema at all, so there is no control to draw.

   The FontAwesome solid heart the favourite button draws. THE HEART GLYPH IS
   NOT USABLE: on Windows it renders as the colour emoji, which ignores
   `fillStyle` entirely. Bezier path, from the same source the performer grid
   used. */
const FA_HEART = new Path2D(
  'M462.3 62.6C407.5 15.9 326 24.3 275.7 76.2L256 96.5l-19.7-20.3C186 24.3 ' +
    '104.5 15.9 49.7 62.6c-62.8 53.6-66.1 149.8-9.9 207.9l193.5 199.8c12.5 ' +
    '12.9 32.8 12.9 45.3 0l193.5-199.8c56.3-58.1 53-154.3-9.8-207.9z',
)

/* Measured off the live cards: a studio card's heart is a 28px square whose
   centre sits 32.49px in from the card's right edge and 26.89px down from
   its top; a tag card's is 19.59px, 54.28px in and 53.69px down. Two
   different idioms because Refract styles them in two different blocks. */
export const HEART: Record<'studio' | 'tag', { size: number; right: number; top: number }> = {
  studio: { size: 28, right: 32.49, top: 26.89 },
  tag: { size: 19.59, right: 54.28, top: 53.69 },
}

export function heartPlacement(
  kind: Kind,
  cardW: number,
): { size: number; cx: number; cy: number } | null {
  if (kind !== 'studio' && kind !== 'tag') return null
  const h = HEART[kind]
  return { size: h.size, cx: cardW - h.right, cy: h.top }
}

export function bakeHeart(on: boolean, size: number, theme: Theme): Texture {
  const S = size + 14
  const [cv, ctx] = makeCanvas(S, S)
  const k = size / 512
  ctx.save()
  ctx.translate(S / 2 - 256 * k, S / 2 - 256 * k)
  ctx.scale(k, k)
  if (on) {
    ctx.shadowColor = 'rgba(244,114,182,0.7)'
    ctx.shadowBlur = 6 / k
    ctx.fillStyle = '#f472b6'
    ctx.fill(FA_HEART)
    ctx.shadowBlur = 4 / k
    ctx.fill(FA_HEART)
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.7)'
    ctx.shadowBlur = 4 / k
    ctx.shadowOffsetY = 1 / k
    ctx.fillStyle = theme.text
    ctx.fill(FA_HEART)
  }
  ctx.restore()
  return Texture.from(cv)
}

/* ── selection ─────────────────────────────────────────────────────────
   6.19: the checkbox is invisible until the card is hovered or checked, and
   checked fills accent. On the canvas that is a rim and a mark rather than a
   control, because the control is the DOM hit rect and a canvas checkbox
   would be a picture of a control. */
export function bakeSelectFrame(
  cardW: number,
  cardH: number,
  theme: Theme,
): Texture {
  const [cv, ctx] = makeCanvas(cardW, cardH)
  const accent =
    'rgba(' + theme.accentRgb[0] + ',' + theme.accentRgb[1] + ',' + theme.accentRgb[2] + ',0.92)'
  ctx.save()
  ctx.strokeStyle = theme.accentBright
  ctx.lineWidth = 2
  ctx.shadowColor = accent
  ctx.shadowBlur = 14
  rr(ctx, 1, 1, cardW - 2, cardH - 2, theme.radius)
  ctx.stroke()
  ctx.stroke()
  ctx.restore()

  /* where Stash's own `.card-check` sits, measured: 8px in, 10.8px down */
  const cx = 8 + 9
  const cy = 10.8 + 9
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, 9.5, 0, Math.PI * 2)
  ctx.fillStyle = accent
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(cx - 4.4, cy)
  ctx.lineTo(cx - 1.3, cy + 3.5)
  ctx.lineTo(cx + 4.8, cy - 3.5)
  ctx.stroke()
  ctx.restore()
  return Texture.from(cv)
}

/* The hover rim. Refract's `.grid-card:hover` warms the border to the accent
   and lifts the card; the lift is a transform on the sprite and this is the
   rim. Not baked in lite mode: 15_lite strips the hover glow outright. */
export function bakeHoverFrame(cardW: number, cardH: number, theme: Theme): Texture {
  const [cv, ctx] = makeCanvas(cardW, cardH)
  const a = theme.accentRgb
  ctx.save()
  ctx.strokeStyle = 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',0.28)'
  ctx.lineWidth = 1
  ctx.shadowColor = 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',0.22)'
  ctx.shadowBlur = 20
  rr(ctx, 0.5, 0.5, cardW - 1, cardH - 1, theme.radius)
  ctx.stroke()
  ctx.stroke()
  ctx.restore()
  return Texture.from(cv)
}

/* Both faces the card is drawn in are already loaded by the theme, so this
   resolves immediately in the normal case; the timeout is for the case where
   the theme is not installed at all and the promise would never settle. A
   plate baked before the face is resident bakes with the fallback and stays
   that way, because it is a texture and not text. */
export async function loadFaces(): Promise<void> {
  try {
    if (!document.fonts) return
    await Promise.race([
      Promise.all([
        document.fonts.load('600 13px "Albert Sans"'),
        document.fonts.load('400 11px "Albert Sans"'),
        document.fonts.load('500 11px "Albert Sans"'),
      ]),
      new Promise((r) => setTimeout(r, 1500)),
    ])
  } catch {
    /* a missing face is a fallback face, not a failure */
  }
}

export const CAPTION_LINE_H = CAPTION_LINE
