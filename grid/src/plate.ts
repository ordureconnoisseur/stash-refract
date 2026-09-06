import { Texture } from 'pixi.js'
import { flagImage } from './flags'
import type { CardConfig } from './settings'
import { rgba, type RGB, type Tier } from './tiers'

/* The card's furniture, baked into ONE card-sized texture per performer:
   name banner, gender glyph, country caption and the four stat pills.

   Every number here was MEASURED off the live playing card rather than read
   out of the CSS, at three card widths (273.19, 259.00, 248.66) so that the
   ones that scale could be told from the ones that do not.

   THE POC GOT THIS WRONG. It scaled all of its furniture by `cardW / 220`,
   on the assumption that a bigger card carries bigger type. It does not: at
   all three widths the name is 17.5px, the pill value 13.09px, the pill
   label 7.14px, the country 10.08px, the heart 50.39px square and the name's
   left edge 35.98px from the card edge, to the hundredth. Only the widths
   that depend on the card change. So the scale factor is 1, always, and what
   varies is where the right-hand edge is. */

const R2 = 2

/* rem, read once. Refract's root font is 14px and every size below is
   authored in rem, so a user who changes the browser's base font gets the
   same card the DOM would draw. */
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

const CARD_BORDER = 1
/* 16_playing_card.css: the banner is `right: 25%`, so it owns the left
   three quarters of the card's inner width, leaving the right quarter to the
   tier ribbon. */
const BANNER_FRACTION = 0.75
const BANNER_PAD_X = 0.75 /* rem */
const BANNER_PAD_Y = 0.5
const GENDER_SLOT = 1.35
const BANNER_GAP = 0.4
/* refract.js steps the name down this ladder until it fits the banner. */
const NAME_SIZES = [1.25, 1.1, 0.95, 0.85, 0.75, 0.7]
const NAME_LINE = 1.1
const NAME_TRACK = 0.015 /* em */

/* refract.js steps --pc-badge-scale down this ladder until the strip fits. */
const BADGE_STEPS = [1, 0.85, 0.7, 0.55, 0.45]
const STRIP_INSET_X = 8.69
const STRIP_BOTTOM = 9.39
const PILL_H = 42.6
const PILL_PAD_X = 9.8
const PILL_BORDER = 2
const PILL_GAP = 0.4 /* rem, scaled */
const LABEL_SIZE = 0.6 /* rem, scaled */
const LABEL_TRACK = 0.08 /* em */
const VALUE_SIZE = 1.1 /* rem, scaled */
const LABEL_MID = 12.14 /* from the pill's top edge, scaled */
const VALUE_MID = 26.26
const COUNTRY_SIZE = 0.72 /* rem */
const COUNTRY_TRACK = 0.04 /* em */
const COUNTRY_BOTTOM_GAP = 14.7 /* country baseline above the strip's top */

export interface PlateSubject {
  id: string
  name: string
  gender?: string | null
  country?: string | null
  birthdate?: string | null
  rating100?: number | null
  scene_count?: number | null
  o_counter?: number | null
}

function age(birthdate: string | null | undefined): number | null {
  if (!birthdate) return null
  const b = new Date(birthdate)
  if (isNaN(b.getTime())) return null
  const now = new Date()
  let a = now.getFullYear() - b.getFullYear()
  const m = now.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) a--
  return a >= 0 && a < 130 ? a : null
}

let regionNames: Intl.DisplayNames | null | undefined
export function countryName(code: string | null | undefined): string | null {
  if (!code) return null
  if (regionNames === undefined) {
    try {
      regionNames = new Intl.DisplayNames(['en'], { type: 'region' })
    } catch {
      regionNames = null
    }
  }
  if (!regionNames) return code
  try {
    return regionNames.of(code) ?? code
  } catch {
    return code
  }
}

/* refract's formatting: stars is the 0-5 scale rounded to 2 decimals with
   trailing zeros stripped ("4.75", "4.5", "4"); decimal is 0-10 to one
   place ("9.8"). */
function formatRating(rating100: number, stars: boolean): string {
  if (stars) return String(Math.round((rating100 / 20) * 100) / 100)
  return (rating100 / 10).toFixed(1)
}

type IconKind = 'star' | 'cake' | 'drop' | 'play' | null

interface Pill {
  label: string
  value: string
  icon: IconKind
  /** Stash's own dim treatment for a stat the performer does not have */
  empty: boolean
}

/* What counts as "the performer does not have this", per pill, is refract.js's
   own rule in the DOM card (buildPerformerStats): rating is real only when
   above zero, O count and scene count only when non-zero, age whenever Stash
   printed one. An empty pill draws a "-" and takes the dim `stash-perf-empty`
   treatment. The scene pill wrote "0" here until 2026-09-06, where the DOM
   card beside it said "-", and a zero rating drew "0" for the same reason. */
function pillsFor(p: PlateSubject, cfg: CardConfig): Pill[] {
  const a = age(p.birthdate)
  const o = p.o_counter ?? 0
  const rating = p.rating100 ?? 0
  const scenes = p.scene_count ?? 0
  return [
    {
      label: 'Rating',
      value: rating > 0 ? formatRating(rating, cfg.ratingStars) : '-',
      icon: 'star',
      empty: !(rating > 0),
    },
    { label: 'Age', value: a != null ? String(a) : '-', icon: 'cake', empty: a == null },
    { label: 'O Count', value: o ? String(o) : '-', icon: 'drop', empty: !o },
    {
      label: 'Scenes',
      value: scenes ? String(scenes) : '-',
      icon: 'play',
      empty: !scenes,
    },
  ]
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

/* Canvas has no line box, so a CSS-authored y has to be turned into a
   baseline. `fontBoundingBox*` gives the same ascent and descent the line box
   is built from; where it is missing, fall back to the usual 0.8/0.2 split.
   Optical centring (the harness README) is why this is worth doing properly:
   the same y with `textBaseline: top` sits a pixel and a half high. */
function baselineFor(ctx: CanvasRenderingContext2D, boxTop: number, lineH: number): number {
  const m = ctx.measureText('Hxg')
  const asc = m.fontBoundingBoxAscent || 0
  const desc = m.fontBoundingBoxDescent || 0
  if (!asc) return boxTop + lineH * 0.78
  return boxTop + (lineH - (asc + desc)) / 2 + asc
}

/* `--badge-color-bright` on an UNTIERED card is the literal `255, 255, 255`,
   not a bright accent. 16_playing_card.css declares the pair together
   (`--badge-color: var(--accent-rgb); --badge-color-bright: 255, 255, 255`)
   with its own comment saying why: the white stop is what gives an unrated
   card's name and badges a white-to-accent metallic gradient instead of a
   flat one-colour one. Reading `--accent-bright` for it instead put the
   accent on the pill's rim, where the DOM card's is white: measured on the
   deployed build 2026-09-06, the theme's rim sampled 247,245,250 and this
   plate's 188,126,250. Every consumer of `bright` below is a
   `--badge-color-bright` consumer in the CSS, so this is one fact, not
   three. */
const BADGE_BRIGHT: RGB = [255, 255, 255]

export function bakePlate(
  p: PlateSubject,
  tier: Tier | null,
  cfg: CardConfig,
  accent: RGB,
  _accentBright: RGB,
  w: number,
  h: number,
  onFlagReady: () => void = () => {},
): Texture {
  const color: RGB = tier && cfg.tiers ? tier.color : accent
  const bright: RGB = tier && cfg.tiers ? tier.bright : BADGE_BRIGHT

  const [cv, ctx] = makeCanvas(w, h)

  if (!cfg.hideName) drawName(ctx, p, color, bright, w)

  /* THE STRIP RULE, refract.js's, stated beside `anyStat` in
     buildPerformerStats: a pill with no value is drawn dim with a dash, but a
     strip on which NO pill has a value is not drawn at all. A dash says "this
     performer has no age"; four dashes say nothing and cost the card a 42px
     band to say it. The DOM card has skipped the strip since it was written;
     this port drew four dashes because the plate was calibrated against
     performers who all had something.

     `stripTop` then falls through to the same value the hideStats branch
     leaves, which is where the DOM puts the country when the strip is not in
     the chin. Measured on /performers, a card with a country and no rating,
     age, scenes or o-count: chin 26.86px tall holding the 10.08px caption
     alone, against 58.89px with a strip. Removing the element and hiding it
     land in the same place, because the chin is a flex column and both take
     the strip out of flow. */
  let stripTop = h - STRIP_BOTTOM
  const pills = cfg.hideStats ? [] : pillsFor(p, cfg)
  if (pills.some((q) => !q.empty)) {
    stripTop = drawPills(ctx, pills, color, bright, w, h)
  }

  if (!cfg.hideCountry && p.country) {
    /* The customiser makes this ONE fact in ONE of two forms, never both:
       a card carrying "Czechia" and the Czech flag side by side would be the
       same fact told twice, which is why refract.js made it a mode. */
    const baseline = stripTop - COUNTRY_BOTTOM_GAP + rem(COUNTRY_SIZE)
    if (cfg.countryFlag) {
      const img = flagImage(p.country, onFlagReady)
      if (img && img.naturalWidth) {
        const fh = rem(COUNTRY_SIZE) * 1.15
        const fw = (img.naturalWidth / img.naturalHeight) * fh
        ctx.save()
        ctx.shadowColor = 'rgba(0,0,0,0.75)'
        ctx.shadowBlur = 4
        ctx.shadowOffsetY = 1
        ctx.drawImage(img, STRIP_INSET_X, baseline - fh + 1, fw, fh)
        ctx.restore()
      }
    } else {
      const country = countryName(p.country)
      if (country) {
        ctx.save()
        ctx.font = '600 ' + rem(COUNTRY_SIZE) + 'px "Albert Sans", system-ui, sans-serif'
        track(ctx, rem(COUNTRY_SIZE) * COUNTRY_TRACK)
        ctx.textAlign = 'left'
        ctx.textBaseline = 'alphabetic'
        ctx.shadowColor = 'rgba(0,0,0,0.9)'
        ctx.shadowBlur = 3
        ctx.shadowOffsetY = 1
        ctx.fillStyle = 'rgba(255,255,255,0.95)'
        ctx.fillText(country, STRIP_INSET_X, baseline)
        ctx.restore()
      }
    }
  }

  return Texture.from(cv)
}

/* Name banner. 16_playing_card.css draws no background strip at all: the
   name floats over the image and its legibility comes from a four-layer
   drop-shadow chain (sharp black drop, white-hot inner, bright colour rim,
   colour gas). The POC had this right; only its sizes were wrong. */
function drawName(
  ctx: CanvasRenderingContext2D,
  p: PlateSubject,
  color: RGB,
  bright: RGB,
  w: number,
): void {
  const bannerW = (w - CARD_BORDER * 2) * BANNER_FRACTION
  const glyphX = CARD_BORDER + rem(BANNER_PAD_X)
  const nameX = glyphX + rem(GENDER_SLOT) + rem(BANNER_GAP)
  const maxW = bannerW - (nameX - CARD_BORDER) - rem(BANNER_PAD_X)
  const boxTop = CARD_BORDER + rem(BANNER_PAD_Y)

  const g = p.gender ?? ''
  const glyph =
    g === 'FEMALE' || g === 'TRANSGENDER_FEMALE'
      ? '♀︎'
      : g === 'MALE' || g === 'TRANSGENDER_MALE'
        ? '♂︎'
        : g === 'NON_BINARY' || g === 'INTERSEX'
          ? '⚥︎'
          : null
  const glyphColor: RGB =
    g === 'FEMALE' || g === 'TRANSGENDER_FEMALE'
      ? [244, 114, 182]
      : g === 'MALE' || g === 'TRANSGENDER_MALE'
        ? [96, 165, 250]
        : [192, 132, 252]

  /* The same ladder refract.js walks on the DOM card. */
  let size = rem(NAME_SIZES[0])
  for (let i = 0; i < NAME_SIZES.length; i++) {
    size = rem(NAME_SIZES[i])
    ctx.font = '400 ' + size + 'px "Concert One", "Segoe UI", system-ui, sans-serif'
    track(ctx, size * NAME_TRACK)
    if (ctx.measureText(p.name).width <= maxW) break
  }
  const lineH = size * NAME_LINE
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  const base = baselineFor(ctx, boxTop, lineH)

  if (glyph) {
    ctx.save()
    ctx.font = '700 ' + rem(GENDER_SLOT) * 0.9 + 'px "Segoe UI Symbol", system-ui, sans-serif'
    track(ctx, 0)
    ctx.textBaseline = 'middle'
    /* The gender icon's own chain: black drop, white core, colour gas. */
    const passes: [string, number, number][] = [
      ['rgba(0,0,0,0.95)', 2, 1],
      ['rgba(255,255,255,1)', 2, 0],
      [rgba(glyphColor, 0.95), 8, 0],
    ]
    ctx.fillStyle = rgba(glyphColor, 1)
    for (const [sc, blur, oy] of passes) {
      ctx.shadowColor = sc
      ctx.shadowBlur = blur
      ctx.shadowOffsetY = oy
      ctx.fillText(glyph, glyphX, boxTop + lineH / 2)
    }
    ctx.restore()
  }

  ctx.save()
  ctx.font = '400 ' + size + 'px "Concert One", "Segoe UI", system-ui, sans-serif'
  track(ctx, size * NAME_TRACK)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#ffffff'
  const passes: [string, number, number][] = [
    ['rgba(0,0,0,0.95)', 2, 1],
    ['rgba(255,255,255,1)', 2, 0],
    [rgba(bright, 1), 6, 0],
    [rgba(color, 0.6), 14, 0],
  ]
  for (const [sc, blur, oy] of passes) {
    ctx.shadowColor = sc
    ctx.shadowBlur = blur
    ctx.shadowOffsetY = oy
    ctx.fillText(p.name, nameX, base)
  }
  ctx.restore()
}

/* The stat strip. `justify-content: space-between` across the card's inner
   width, each pill sized to its widest row, the whole strip stepped down the
   badge ladder until it fits. Returns the strip's top edge so the country
   caption can sit above it. */
function drawPills(
  ctx: CanvasRenderingContext2D,
  pills: Pill[],
  color: RGB,
  bright: RGB,
  w: number,
  h: number,
): number {
  const avail = w - STRIP_INSET_X * 2

  const widthAt = (scale: number): number[] =>
    pills.map((p) => {
      ctx.font = '700 ' + rem(LABEL_SIZE) * scale + 'px "Albert Sans", system-ui, sans-serif'
      track(ctx, rem(LABEL_SIZE) * scale * LABEL_TRACK)
      const lw = ctx.measureText(p.label.toUpperCase()).width
      ctx.font = '900 ' + rem(VALUE_SIZE) * scale + 'px "Albert Sans", system-ui, sans-serif'
      track(ctx, 0)
      const iw = p.icon ? rem(VALUE_SIZE) * scale * 0.85 : 0
      const vw = ctx.measureText(p.value).width + iw
      return Math.max(lw, vw) + (PILL_PAD_X + PILL_BORDER) * 2 * scale
    })

  let scale = 1
  let widths = widthAt(scale)
  for (let i = 0; i < BADGE_STEPS.length; i++) {
    scale = BADGE_STEPS[i]
    widths = widthAt(scale)
    const total = widths.reduce((s, x) => s + x, 0) + rem(PILL_GAP) * scale * (pills.length - 1)
    if (total <= avail) break
  }

  const pillH = PILL_H * scale
  const y = h - STRIP_BOTTOM - pillH
  const total = widths.reduce((s, x) => s + x, 0)
  const slack = Math.max(0, avail - total)
  const spread = pills.length > 1 ? slack / (pills.length - 1) : 0

  let x = STRIP_INSET_X
  for (let i = 0; i < pills.length; i++) {
    drawPill(ctx, pills[i], color, bright, x, y, widths[i], pillH, scale)
    x += widths[i] + spread
  }
  /* the strip's own top edge: the 1px rule plus its padding, both measured */
  return y - 5.89
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  pill: Pill,
  color: RGB,
  bright: RGB,
  x: number,
  y: number,
  pw: number,
  ph: number,
  scale: number,
): void {
  const r = ph / 2

  const path = (): void => {
    ctx.beginPath()
    ctx.roundRect(x, y, pw, ph, r)
  }

  /* THE PILL IS GLASS, NOT A CHIP. 16_playing_card.css gives it
     `background: linear-gradient(135deg, rgba(badge,.42), rgba(badge,.22))`
     over `backdrop-filter: var(--glass-blur-xs)`, so the picture reads
     through it and its luminance tracks the artwork behind it. This drew an
     opaque `rgba(10,12,18,0.42)` slab instead: measured beside the DOM card
     on the same performer, the theme's fill sampled 159,126,190 and matched
     the picture next to it, and this one sampled 50,45,62, about thirty
     luminance points BELOW its own surroundings. P1 says a control that is
     more colourful, or here more opaque, than the thumbnail beside it is the
     control that is wrong.

     The 6px backdrop blur is the one part of the recipe a texture drawn OVER
     the cover cannot reproduce, and it is recorded as a gap rather than
     faked: the fill's colour and its luminance relationship to the picture
     are what the eye reads at this size, and both are now the DOM's.

     OUTER SHADOWS ARE CLIPPED OUTSIDE THE PILL, which did not matter while
     the fill was opaque and matters now. A CSS outer box-shadow is never
     painted under its own border box; an unclipped canvas shadow is, and it
     would smear a dark ring back through the glass the fill exists to keep
     clear. The even-odd clip below is that rule. */
  ctx.save()
  ctx.beginPath()
  ctx.rect(x - ph * 2, y - ph * 2, pw + ph * 4, ph * 5)
  ctx.roundRect(x, y, pw, ph, r)
  ctx.clip('evenodd')

  /* ground shadow (0 6px 16px rgba(0,0,0,.6)), then the tube-light chain at
     the measured radii 14 / 32 / 64: the same order the box-shadow list
     paints in. */
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 16
  ctx.shadowOffsetY = 6
  ctx.fillStyle = 'rgba(0,0,0,1)'
  path()
  ctx.fill()
  ctx.restore()

  const halo = (blur: number, alpha: number): void => {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = rgba(color, 1)
    ctx.lineWidth = PILL_BORDER * scale
    ctx.shadowColor = rgba(color, 1)
    ctx.shadowBlur = blur
    path()
    ctx.stroke()
    ctx.restore()
  }
  halo(14, 1)
  halo(32, 0.6)
  halo(64, 0.28)
  ctx.restore()

  /* the glass fill: 135deg is the box diagonal, top left to bottom right */
  ctx.save()
  const fill = ctx.createLinearGradient(x, y, x + pw, y + ph)
  fill.addColorStop(0, rgba(color, 0.42))
  fill.addColorStop(1, rgba(color, 0.22))
  ctx.fillStyle = fill
  path()
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.strokeStyle = rgba(bright, 0.95)
  ctx.lineWidth = PILL_BORDER * scale
  path()
  ctx.stroke()
  ctx.restore()

  /* the two inset whites, clipped so they read as interior luminosity */
  ctx.save()
  path()
  ctx.clip()
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'
  ctx.lineWidth = 2 * scale
  path()
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'
  ctx.lineWidth = 4 * scale
  ctx.shadowColor = 'rgba(255,255,255,0.5)'
  ctx.shadowBlur = 10
  path()
  ctx.stroke()
  ctx.restore()

  const cx = x + pw / 2

  /* label: gradient-clipped in the DOM, so a gradient fill here */
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '700 ' + rem(LABEL_SIZE) * scale + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, rem(LABEL_SIZE) * scale * LABEL_TRACK)
  const lg = ctx.createLinearGradient(x, y, x + pw, y + ph)
  lg.addColorStop(0, rgba(bright, 1))
  lg.addColorStop(0.5, 'rgba(255,255,255,0.95)')
  lg.addColorStop(1, rgba(bright, 1))
  ctx.shadowColor = 'rgba(0,0,0,0.85)'
  ctx.shadowBlur = 2
  ctx.shadowOffsetY = 1
  ctx.fillStyle = lg
  ctx.fillText(pill.label.toUpperCase(), cx, y + LABEL_MID * scale)
  ctx.restore()

  /* value: the metallic gradient the DOM clips into the number, plus one
     coloured glow pass */
  ctx.save()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.font = '900 ' + rem(VALUE_SIZE) * scale + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, 0)
  const vSize = rem(VALUE_SIZE) * scale
  const iconW = pill.icon ? vSize * 0.85 : 0
  const vw = ctx.measureText(pill.value).width + iconW
  const vx = cx - vw / 2
  const vy = y + VALUE_MID * scale
  const vg = ctx.createLinearGradient(x, y + ph * 0.3, x + pw, y + ph)
  vg.addColorStop(0, 'rgba(255,255,255,1)')
  vg.addColorStop(0.45, rgba(bright, 1))
  vg.addColorStop(1, rgba(color, 1))
  const dim = pill.empty ? 0.55 : 1
  ctx.globalAlpha = dim
  if (pill.icon) {
    drawIcon(ctx, pill.icon, vx + iconW * 0.42, vy, vSize * 0.62, vg)
  }
  ctx.shadowColor = 'rgba(0,0,0,0.85)'
  ctx.shadowBlur = 2
  ctx.shadowOffsetY = 1
  ctx.fillStyle = vg
  ctx.fillText(pill.value, vx + iconW, vy)
  ctx.shadowColor = rgba(color, 0.8)
  ctx.shadowBlur = 5
  ctx.shadowOffsetY = 0
  ctx.fillText(pill.value, vx + iconW, vy)
  ctx.restore()
}

/* Small vector marks rather than glyphs. A glyph would be the heart mistake
   again: the platform substitutes a colour emoji for several of these and a
   colour emoji ignores fillStyle. */
function drawIcon(
  ctx: CanvasRenderingContext2D,
  kind: Exclude<IconKind, null>,
  cx: number,
  cy: number,
  size: number,
  fill: CanvasGradient,
): void {
  ctx.save()
  ctx.fillStyle = fill
  ctx.beginPath()
  const r = size / 2
  if (kind === 'star') {
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.42
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const px = cx + Math.cos(a) * rad
      const py = cy + Math.sin(a) * rad
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
  } else if (kind === 'play') {
    ctx.moveTo(cx - r * 0.7, cy - r)
    ctx.lineTo(cx + r * 0.85, cy)
    ctx.lineTo(cx - r * 0.7, cy + r)
    ctx.closePath()
  } else if (kind === 'drop') {
    ctx.moveTo(cx, cy - r)
    ctx.bezierCurveTo(cx + r, cy - r * 0.1, cx + r * 0.8, cy + r, cx, cy + r)
    ctx.bezierCurveTo(cx - r * 0.8, cy + r, cx - r, cy - r * 0.1, cx, cy - r)
    ctx.closePath()
  } else {
    /* cake: a slab with a candle */
    ctx.rect(cx - r, cy - r * 0.1, r * 2, r * 1.1)
    ctx.rect(cx - r * 0.12, cy - r * 0.95, r * 0.24, r * 0.8)
  }
  ctx.fill()
  ctx.restore()
}

/* ── the favourite heart ────────────────────────────────────────────────
   The FontAwesome solid heart Stash's favorite-button draws. The HEART
   GLYPH IS NOT USABLE: on Windows it renders as the colour emoji, which
   ignores fillStyle entirely. Bezier path, measured 48.39px square with its
   centre 35.99px from the card's right edge and 36.70px from its top. */
/* Read off the live button on 2026-09-06, not copied from a FontAwesome
   release: Stash ships the FA6 heart, whose path fills the 512 viewBox edge
   to edge (bbox 0,32 512x448), and this was the FA5 one, which is inset
   about 24 units on each side. Measured, the drawn ink came to 48 x 43
   against the DOM glyph's 52 x 48 for the same 48.39 box, which is that
   inset. */
const FA_HEART = new Path2D(
  'M241 87.1l15 20.7 15-20.7C296 52.5 336.2 32 378.9 32 452.4 32 512 91.6 512 ' +
    '165.1l0 2.6c0 112.2-139.9 242.5-212.9 298.2-12.4 9.4-27.6 14.1-43.1 ' +
    '14.1s-30.8-4.6-43.1-14.1C139.9 410.2 0 279.9 0 167.7l0-2.6C0 91.6 59.6 32 ' +
    '133.1 32 175.8 32 216 52.5 241 87.1z',
)

export const HEART_SIZE = 48.39
export const HEART_RIGHT = 35.99
export const HEART_TOP = 36.7

/* The BUTTON is not the glyph, and confusing the two is how the canvas heart
   was reported as 2px small and 6.6px off. Measured on the live card,
   hovered: `button.favorite-button` is 50.39 square with its right edge
   16.39 in from the card's and its top 11.50 down; the `svg` inside it is
   48.39 square, centred 35.99 from the right and 36.70 down, which is what
   the three constants above already are. So the drawing is right and it is
   the HIT RECT that wants the button's box. */
export const FAV_BUTTON_SIZE = 50.39
export const FAV_BUTTON_RIGHT = 16.39
export const FAV_BUTTON_TOP = 11.5

function withHeartPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  draw: (path: Path2D, k: number) => void,
): void {
  const k = size / 512
  ctx.save()
  ctx.translate(cx - 256 * k, cy - 256 * k)
  ctx.scale(k, k)
  draw(FA_HEART, k)
  ctx.restore()
}

/* BOTH STATES ARE SOLID, and both colours are the theme's own rather than
   invented. `03_cards.css`:

     .favorite-button:not(.favorite)  color: rgba(255,255,255,0.85), no filter
     .favorite-button.favorite        color: #f472b6, with
                                      drop-shadow(0 0 6px rgba(244,114,182,.85))
                                      drop-shadow(0 0 14px rgba(244,114,182,.45))

   The path is `fill="currentColor"`, so the colour IS the fill and there is
   no outline anywhere. This drew the unfavourited heart as a hairline
   outline over a 0.26 wash: sampled at its centre, the theme's 223,222,224
   against this one's 164,161,180, which is the picture showing through. And
   it drew the favourited one #ff4d6d with a white keyline, where the theme's
   is the pink-400 above with two pink glows and no keyline. */
/* THE TEXTURE IS PADDED AND THE SPRITE MUST BE SIZED TO THE PADDING, not to
   the heart. The bake puts a HEART_SIZE heart in the middle of a larger
   square so the favourite's glow is not cut off at the texture edge; a
   caller that then sets the sprite to HEART_SIZE squashes the whole padded
   square into it and draws the heart at HEART_SIZE * HEART_SIZE / HEART_BOX.
   Measured before this was noticed: the canvas heart's ink came to 40 x 35
   against the DOM glyph's 52 x 48, which is that ratio exactly. Callers ask
   for a box with `heartBox()` and get a heart of the size they asked for. */
const HEART_PAD = 20
export const HEART_BOX = HEART_SIZE + HEART_PAD * 2

/** The sprite box that draws a heart `ink` pixels across. */
export function heartBox(ink: number): number {
  return (ink * HEART_BOX) / HEART_SIZE
}

export function bakeHeart(on: boolean): Texture {
  const [cv, ctx] = makeCanvas(HEART_BOX, HEART_BOX)
  withHeartPath(ctx, HEART_BOX / 2, HEART_BOX / 2, HEART_SIZE, (path, k) => {
    /* The context is scaled by k for the 512-unit path, and a canvas shadow
       blur scales with the transform, so a CSS Npx shadow is N/k here. At k
       of about 0.094 a literal 14 rendered as one pixel of glow. */
    if (on) {
      /* the svg's own filter, then the button's, in that order */
      ctx.fillStyle = '#f472b6'
      const passes: [string, number, number][] = [
        ['rgba(244,114,182,0.45)', 14, 0],
        ['rgba(244,114,182,0.85)', 6, 0],
        ['rgba(0,0,0,0.6)', 4, 1],
        ['rgba(244,114,182,0.7)', 6, 0],
      ]
      for (const [colour, blur, dy] of passes) {
        ctx.shadowColor = colour
        ctx.shadowBlur = blur / k
        ctx.shadowOffsetY = dy / k
        ctx.fill(path)
      }
      ctx.shadowColor = 'transparent'
      ctx.shadowBlur = 0
      ctx.shadowOffsetY = 0
      ctx.fill(path)
    } else {
      /* `filter: drop-shadow(rgba(0,0,0,0.9) 0 0 2px)` on the button, read
         off the live element. It is not decoration: the fill is translucent,
         so under the glyph's own interior the shadow is 0.9 x 0.85 black and
         the heart composites to a near-flat 223,222,224 rather than to the
         picture behind it. Predicting the sampled value from the fill alone
         gave 241,240,245 and the DOM's is 223,222,224; with the shadow the
         prediction is 222.4,222.2,223.3. */
      ctx.shadowColor = 'rgba(0,0,0,0.9)'
      ctx.shadowBlur = 2 / k
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.fill(path)
    }
  })
  return Texture.from(cv)
}

/* Twinkle hearts for the favourited-card vignette, porting
   refractBuildHearts(): three pink hues, filled and outline variants, glow
   baked in. Six shared textures for the whole grid. */
export const TWINKLE_PALETTE: RGB[] = [
  [255, 74, 130],
  [255, 102, 150],
  [255, 130, 170],
]

export function bakeTwinkleHearts(): Texture[] {
  const out: Texture[] = []
  for (const color of TWINKLE_PALETTE) {
    for (const outline of [false, true]) {
      const S = 34
      const [cv, ctx] = makeCanvas(S, S)
      withHeartPath(ctx, S / 2, S / 2, 24, (path, k) => {
        ctx.shadowColor = rgba(color, 0.5)
        ctx.shadowBlur = 7
        if (outline) {
          ctx.strokeStyle = rgba(color, 1)
          ctx.lineWidth = 2.6 / k
          ctx.stroke(path)
          ctx.stroke(path)
        } else {
          ctx.fillStyle = rgba(color, 1)
          ctx.fill(path)
          ctx.fill(path)
        }
      })
      out.push(Texture.from(cv))
    }
  }
  return out
}
