import { Texture } from 'pixi.js'
import { flagImage } from './flags'
import { PILL_CATALOGUE, type CardConfig, type PillKey } from './settings'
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
/* .refract-pc-name-dis, 16_playing_card.css: a step down at the muted
   weight, so it reads as a qualifier on the name rather than part of it. */
const DIS_SIZE = 0.68
const DIS_LEAD = 0.32 /* em of the name's own size */
const DIS_TRACK = 0.01
const DIS_ALPHA = 0.72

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
/* The flag chip is a DISC, not a bitmap rectangle: `.refract-flag-chip` in
   08_misc_mid.css is a 28px circle with a 1.5px accent ring, a dark drop and
   `background-size: cover`, and 03_cards.css sets the 28px explicitly with
   its reasoning (a flag at the caption's own cap height is a coloured speck;
   28 is 78% of the 36.2px pill beside it, which is as large as it can be and
   still not be the headline). The canvas drew the raw `fi fi-xx` bitmap at
   the caption's height, letterboxed and square. */
const FLAG_CHIP = 28
const FLAG_RING = 2
/* Measured on the live card in flag mode: the chip's bottom edge sits this
   far below where the caption's text baseline would be. The chin is a flex
   column pinned to the card's bottom, so the taller line grows UP into the
   picture and the strip does not move; both forms therefore share a bottom
   edge, which is the number to anchor from. */
const FLAG_CHIP_DROP = 1.31

export interface PlateSubject {
  id: string
  name: string
  /* Stash prints this after the name for exactly one reason: two performers
     with the same name are otherwise the same card. refract.js redraws it
     inside the banner's own name span; the canvas dropped it, and dropped it
     from the hit anchor's accessible name too. */
  disambiguation?: string | null
  gender?: string | null
  country?: string | null
  birthdate?: string | null
  rating100?: number | null
  scene_count?: number | null
  o_counter?: number | null
  /* The rest of the customiser's pill catalogue. Every one of these is
     already on the `performers` prop (Stash's PerformerData fragment), so
     honouring the slot list costs no query. */
  height_cm?: number | null
  weight?: number | null
  measurements?: string | null
  career_start?: string | null
  career_end?: string | null
  image_count?: number | null
  gallery_count?: number | null
  group_count?: number | null
  tags?: { id: string }[] | null
}

/* Where a drawn thing sits on the plate, so the hit layer can put a real
   anchor over it. The plate is a picture; a picture cannot be clicked. */
export interface PlateHit {
  /** 'country', or the pill's slot key */
  key: string
  x: number
  y: number
  w: number
  h: number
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

/* THE NUMBER THE DOM CARD SHOWS, reproduced from rating100.

   This was `rating100 / 20` and it disagreed with the card beside it on
   every rating that is not a multiple of 5: Abella Danger read 4.75 on the
   DOM grid and 4.9 here, on about a third of all rated cards. The mistake is
   that Stash's rating is not shown raw anywhere. Two quantisations sit
   between the stored 0-100 and the printed number, and refract.js walks
   through both because it reads the value off Stash's own rendered banner.

   1. `RatingBanner.tsx` (v0.31.1) writes the class. In the LEGACY case
      (stars AND full precision) it is `rating-${round(rating/20)}`, a whole
      star. In every other case, including half, quarter and tenth stars and
      decimal mode alike, it is `rating-100-${Math.trunc(rating / 5)}`, which
      TRUNCATES to a twentieth of the scale.
   2. `initPerformerCards` parses that class back: `rating-100-N` becomes
      N * 5 / 10 on refract's 0-10 scale, `rating-N` becomes N * 2. Stars
      mode then halves it and rounds to two decimals; decimal mode prints the
      0-10 value as it stands, so 82 is "8" and not "8.2".

   So the precision matters, and it is the one part of the rating system
   refract.js does not publish as a body class (its own comment says why: the
   banner is ambiguous between every non-legacy mode). settings.ts reads it
   once from Stash's config.

   Returns null where the DOM card draws a dash: a rating that quantises to
   zero is not a rating, which is refract.js's `ratingNum && ratingNum > 0`. */
export function ratingDisplay(
  rating100: number | null | undefined,
  cfg: Pick<CardConfig, 'ratingStars' | 'starPrecision'>,
): string | null {
  const r = rating100 ?? 0
  if (!(r > 0)) return null
  const legacy = cfg.ratingStars && cfg.starPrecision === 'full'
  const v10 = legacy ? Math.round(r / 20) * 2 : Math.trunc(r / 5) / 2
  if (!(v10 > 0)) return null
  const shown = cfg.ratingStars ? Math.round((v10 / 2) * 100) / 100 : v10
  return String(shown)
}

/* Stash's own career_length, rebuilt from the two fields the prop carries.
   `FormatYearRange` (pkg/models/date.go) is four cases and no more; the
   resolver returns null when both are absent. refract.js then turns the
   range into a span, because "2018 -" rendered literally is a year with a
   dash hanging off it, which is not a fact anyone can read at pill size. */
function careerLength(
  start: string | null | undefined,
  end: string | null | undefined,
): string | null {
  const a = start ? String(start).trim() : ''
  const b = end ? String(end).trim() : ''
  if (!a && !b) return null
  if (!b) return a + ' -'
  if (!a) return '- ' + b
  return a + ' - ' + b
}

/* refract.js's refractCareerLabel, character for character. */
function careerLabel(v: string | null): string | null {
  if (!v) return null
  const t = v.trim().replace(/\s+/g, ' ')
  if (!t) return null
  if (/^\d+$/.test(t)) return t + ' yrs'
  const m = /^(\d{4})\s*[-\u2013\u2014]?\s*(\d{4})?$/.exec(t)
  if (m) {
    const from = parseInt(m[1], 10)
    const to = m[2] ? parseInt(m[2], 10) : new Date().getFullYear()
    const span = Math.max(0, to - from)
    return span <= 0 ? '<1 yr' : span + (span === 1 ? ' yr' : ' yrs')
  }
  return t.length <= 9 ? t : null
}

type IconKind =
  | 'star'
  | 'cake'
  | 'drop'
  | 'play'
  | 'height'
  | 'hourglass'
  | 'tape'
  | 'weight'
  | 'images'
  | 'galleries'
  | 'groups'
  | 'tags'
  | null

/* One mark per slot, the same noun getting the same mark it gets in the
   navigation and the card popovers (6.12). Marks rather than glyphs, for the
   reason the heart already records: the platform substitutes a colour emoji
   for several of these and a colour emoji ignores fillStyle. */
const PILL_ICON: Record<PillKey, IconKind> = {
  rating: 'star',
  age: 'cake',
  o: 'drop',
  scenes: 'play',
  height: 'height',
  career: 'hourglass',
  measure: 'tape',
  weight: 'weight',
  images: 'images',
  galleries: 'galleries',
  groups: 'groups',
  tags: 'tags',
}

interface Pill {
  key: PillKey
  label: string
  value: string
  icon: IconKind
  /** Stash's own dim treatment for a stat the performer does not have */
  empty: boolean
}

/* What counts as "the performer does not have this", per pill, is refract.js's
   own rule in the DOM card (buildPerformerStats): rating is real only when
   above zero, O count and scene count only when non-zero, age whenever Stash
   printed one, and every count only when non-zero. An empty pill draws a "-"
   and takes the dim `stash-perf-empty` treatment.

   THE SLOT LIST DECIDES WHICH PILLS THESE ARE. `refract.pcPills` is the card
   customiser's own control, six slots from a twelve-item catalogue, and this
   drew the historic four whatever it said: seeded
   `height,career,tags,galleries`, the DOM card drew HEIGHT / CAREER / TAGS /
   GALLERIES and the canvas beside it drew RATING / AGE / O COUNT / SCENES,
   with nothing logged. Every value below comes off the `performers` prop, so
   there is no roster this has to refuse.

   The order is the slot list's order, which is what refract.js's inline
   `order` does on the DOM card. */
function valueFor(k: PillKey, p: PlateSubject, cfg: CardConfig): string | null {
  switch (k) {
    case 'rating':
      return ratingDisplay(p.rating100, cfg)
    case 'age': {
      const a = age(p.birthdate)
      return a != null ? String(a) : null
    }
    case 'o':
      return p.o_counter ? String(p.o_counter) : null
    case 'scenes':
      return p.scene_count ? String(p.scene_count) : null
    case 'height':
      return p.height_cm ? p.height_cm + ' cm' : null
    case 'career':
      return careerLabel(careerLength(p.career_start, p.career_end))
    case 'measure':
      return p.measurements ? String(p.measurements) : null
    case 'weight':
      return p.weight ? p.weight + ' kg' : null
    case 'images':
      return p.image_count ? String(p.image_count) : null
    case 'galleries':
      return p.gallery_count ? String(p.gallery_count) : null
    case 'groups':
      return p.group_count ? String(p.group_count) : null
    case 'tags':
      return p.tags && p.tags.length ? String(p.tags.length) : null
  }
}

export function pillsFor(p: PlateSubject, cfg: CardConfig): Pill[] {
  const slots = cfg.pills.length ? cfg.pills : ['rating', 'age', 'o', 'scenes']
  const out: Pill[] = []
  for (const k of slots as PillKey[]) {
    const def = PILL_CATALOGUE.find((d) => d.key === k)
    if (!def) continue
    const v = valueFor(k, p, cfg)
    out.push({
      key: k,
      label: def.label,
      value: v == null ? '-' : v,
      icon: PILL_ICON[k],
      empty: v == null,
    })
  }
  return out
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

/* The name as the banner draws it, so a probe can read a picture. The
   diagnostics object exists because there is nothing to inspect in a canvas
   and an unmeasurable claim is an unproven one; a wrong rating and a missing
   disambiguation are both things that could only be caught by reading these
   back beside the DOM card. */
export function bannerText(p: PlateSubject): string {
  const dis = (p.disambiguation ?? '').trim().replace(/^\(|\)$/g, '')
  return dis ? p.name + ' ' + dis : p.name
}

export function bakePlate(
  p: PlateSubject,
  tier: Tier | null,
  cfg: CardConfig,
  accent: RGB,
  accentBright: RGB,
  w: number,
  h: number,
  onFlagReady: () => void = () => {},
  hitsOut?: PlateHit[],
): Texture {
  const color: RGB = tier && cfg.tiers ? tier.color : accent
  const bright: RGB = tier && cfg.tiers ? tier.bright : accentBright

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
    stripTop = drawPills(ctx, pills, color, bright, w, h, hitsOut)
  }

  if (!cfg.hideCountry && p.country) {
    /* The customiser makes this ONE fact in ONE of two forms, never both:
       a card carrying "Czechia" and the Czech flag side by side would be the
       same fact told twice, which is why refract.js made it a mode. */
    const baseline = stripTop - COUNTRY_BOTTOM_GAP + rem(COUNTRY_SIZE)
    if (cfg.countryFlag) {
      const img = flagImage(p.country, onFlagReady)
      if (img && img.naturalWidth) {
        /* A DISC, cover-cropped, struck from the stat pill's die, not the
           raw `fi fi-xx` bitmap letterboxed into a rectangle.

           03_cards.css builds the chip from the pill's own recipe at disc
           scale, and says why: a flat 1px border in the base colour read as
           a sticker sitting on a card whose every other object is neon. So
           2px in the BRIGHT variant, an inset white hairline, an inset
           bloom, three glow layers at 10 / 22 / 40 (the pill's 14 / 32 / 64
           taken to three quarters, the ratio of the two shortest sides) and
           a ground shadow. No tint over the artwork: the pill fills itself
           because it is a container for a number, and the chip's content IS
           the picture. */
        const d = FLAG_CHIP
        const cx = STRIP_INSET_X + d / 2
        const cy = baseline + FLAG_CHIP_DROP - d / 2
        const disc = (r: number): void => {
          ctx.beginPath()
          ctx.arc(cx, cy, r, 0, Math.PI * 2)
        }

        /* the glow chain and the ground shadow, cast by an opaque disc that
           is then clipped away so nothing darkens the flag */
        ctx.save()
        ctx.beginPath()
        ctx.rect(-10000, -10000, 20000, 20000)
        ctx.arc(cx, cy, d / 2, 0, Math.PI * 2)
        ctx.clip('evenodd')
        for (const [blur, alpha, oy] of [
          [10, 1, 0],
          [22, 0.6, 0],
          [40, 0.28, 0],
          [12, 0.6, 4],
        ] as [number, number, number][]) {
          ctx.shadowColor = oy ? 'rgba(0,0,0,' + alpha + ')' : rgba(color, alpha)
          ctx.shadowBlur = blur
          ctx.shadowOffsetY = oy
          ctx.fillStyle = '#000000'
          disc(d / 2)
          ctx.fill()
        }
        ctx.restore()

        /* `background-clip: padding-box`: the picture stops at the ring's
           inner edge, so a pale flag never paints under a pale ring, and
           `background-size: cover`, because flag-icons ships `contain` and
           that letterboxes a 4:3 flag inside a circle. */
        const inner = d / 2 - FLAG_RING
        ctx.save()
        disc(inner)
        ctx.clip()
        const iw = img.naturalWidth
        const ih = img.naturalHeight
        const sc = Math.max((inner * 2) / iw, (inner * 2) / ih)
        ctx.drawImage(img, cx - (iw * sc) / 2, cy - (ih * sc) / 2, iw * sc, ih * sc)
        /* the two inset whites, the lit inner edge and the bloom */
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'
        ctx.lineWidth = 2
        disc(inner)
        ctx.stroke()
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'
        ctx.lineWidth = 3
        ctx.shadowColor = 'rgba(255,255,255,0.5)'
        ctx.shadowBlur = 6
        disc(inner)
        ctx.stroke()
        ctx.restore()

        ctx.save()
        disc(d / 2 - FLAG_RING / 2)
        ctx.strokeStyle = rgba(bright, 0.95)
        ctx.lineWidth = FLAG_RING
        ctx.stroke()
        ctx.restore()

        hitsOut?.push({ key: 'country', x: cx - d / 2, y: cy - d / 2, w: d, h: d })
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
        /* The caption is Stash's own country LINK on the DOM card, restored
           there on 2026-09-06 for the reason its source states: browsing by
           country from the grid stopped being possible when the caption
           became a span. The canvas paints it inside the card's own anchor,
           so a click went to the performer instead; the hit layer needs the
           caption's own box back. */
        const cw = ctx.measureText(country).width
        hitsOut?.push({
          key: 'country',
          x: STRIP_INSET_X,
          y: baseline - rem(COUNTRY_SIZE),
          w: cw,
          h: rem(COUNTRY_SIZE) * 1.3,
        })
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

  /* The disambiguation, back on the banner. Stash prints it after the name
     for exactly one reason: two performers with the same name are otherwise
     the same card. refract.js redraws it inside the banner's own name span
     (16_playing_card.css sizes it `0.68em`, weight 400, tracking 0.01em,
     opacity 0.72, with a 0.32em lead), deliberately INSIDE the span so the
     fit ladder measures the pair and shrinks them together instead of
     pushing one off the edge. This port had neither the text nor that
     property of the ladder. */
  const dis = (p.disambiguation ?? '').trim().replace(/^\(|\)$/g, '')

  /* The same ladder refract.js walks on the DOM card, measuring the name and
     its qualifier as one run. */
  let size = rem(NAME_SIZES[0])
  for (let i = 0; i < NAME_SIZES.length; i++) {
    size = rem(NAME_SIZES[i])
    ctx.font = '400 ' + size + 'px "Concert One", "Segoe UI", system-ui, sans-serif'
    track(ctx, size * NAME_TRACK)
    let run = ctx.measureText(p.name).width
    if (dis) {
      run += size * DIS_LEAD
      ctx.font =
        '400 ' + size * DIS_SIZE + 'px "Concert One", "Segoe UI", system-ui, sans-serif'
      track(ctx, size * DIS_SIZE * DIS_TRACK)
      run += ctx.measureText(dis).width
    }
    if (run <= maxW) break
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
  if (dis) {
    const nameW = ctx.measureText(p.name).width
    const disX = nameX + nameW + size * DIS_LEAD
    ctx.font =
      '400 ' + size * DIS_SIZE + 'px "Concert One", "Segoe UI", system-ui, sans-serif'
    track(ctx, size * DIS_SIZE * DIS_TRACK)
    ctx.globalAlpha = DIS_ALPHA
    for (const [sc, blur, oy] of passes) {
      ctx.shadowColor = sc
      ctx.shadowBlur = blur
      ctx.shadowOffsetY = oy
      ctx.fillText(dis, disX, base)
    }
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
  hitsOut?: PlateHit[],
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
    if (!pills[i].empty) {
      hitsOut?.push({ key: pills[i].key, x, y, w: widths[i], h: pillH })
    }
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

  /* THE FILL IS THE TIER, NOT A DARK PLATE.

     16_playing_card.css gives the pill
     `linear-gradient(135deg, rgba(badge-color,.42), rgba(badge-color,.22))`
     over the picture, with no dark layer anywhere in it, so a tiered card's
     pill is LIGHTER than the image behind it. This bake put a
     `rgba(10,12,18,.42)` plate in first and came out darker than the image:
     measured on the same Legendary card, pill interior median luminance 67
     against the DOM's 158, over an image reading 73 here and 134 there. More
     legible, and a visibly different card; 6.7 makes the pill a glass fill
     and the ruling was to match the DOM.

     The ground shadow stays: `0 6px 16px rgba(0,0,0,.6)` is the last entry
     in the same box-shadow list and is what separates the pill from the
     picture. */
  /* The shadow is cast by an opaque shape, then the shape itself is clipped
     away: a canvas shadow takes the source's alpha, so casting it straight
     off the translucent fill would have left almost nothing, and filling
     opaque first would have put back the dark plate this is removing. */
  ctx.save()
  ctx.beginPath()
  ctx.rect(-10000, -10000, 20000, 20000)
  ctx.roundRect(x, y, pw, ph, r)
  ctx.clip('evenodd')
  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 16
  ctx.shadowOffsetY = 6
  ctx.fillStyle = '#000000'
  path()
  ctx.fill()
  ctx.restore()

  ctx.save()
  const fill = ctx.createLinearGradient(x, y, x + pw, y + ph)
  fill.addColorStop(0, rgba(color, 0.42))
  fill.addColorStop(1, rgba(color, 0.22))
  ctx.fillStyle = fill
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
  } else if (kind === 'height') {
    /* a rule between two end bars, the mark the dock already uses */
    ctx.rect(cx - r * 0.75, cy - r, r * 1.5, r * 0.22)
    ctx.rect(cx - r * 0.75, cy + r * 0.78, r * 1.5, r * 0.22)
    ctx.rect(cx - r * 0.11, cy - r * 0.78, r * 0.22, r * 1.56)
  } else if (kind === 'hourglass') {
    ctx.moveTo(cx - r * 0.72, cy - r)
    ctx.lineTo(cx + r * 0.72, cy - r)
    ctx.lineTo(cx + r * 0.08, cy)
    ctx.lineTo(cx + r * 0.72, cy + r)
    ctx.lineTo(cx - r * 0.72, cy + r)
    ctx.lineTo(cx - r * 0.08, cy)
    ctx.closePath()
  } else if (kind === 'tape') {
    /* a measuring tape: a band with three graduations */
    ctx.rect(cx - r, cy - r * 0.55, r * 2, r * 1.1)
    ctx.rect(cx - r * 0.55, cy - r * 0.55, r * 0.16, r * 0.5)
    ctx.rect(cx - r * 0.08, cy - r * 0.55, r * 0.16, r * 0.72)
    ctx.rect(cx + r * 0.39, cy - r * 0.55, r * 0.16, r * 0.5)
  } else if (kind === 'weight') {
    /* a kettlebell: a handle over a body */
    ctx.moveTo(cx - r * 0.85, cy + r)
    ctx.lineTo(cx - r * 0.55, cy - r * 0.15)
    ctx.lineTo(cx + r * 0.55, cy - r * 0.15)
    ctx.lineTo(cx + r * 0.85, cy + r)
    ctx.closePath()
    ctx.moveTo(cx - r * 0.34, cy - r * 0.3)
    ctx.arc(cx, cy - r * 0.3, r * 0.34, Math.PI, 0)
    ctx.closePath()
  } else if (kind === 'images') {
    ctx.rect(cx - r, cy - r * 0.8, r * 1.7, r * 1.6)
    ctx.rect(cx - r * 0.55, cy - r * 1.05, r * 1.7, r * 0.22)
  } else if (kind === 'galleries') {
    /* two frames, the second offset: a set of pictures rather than one */
    ctx.rect(cx - r, cy - r * 0.55, r * 1.5, r * 1.35)
    ctx.rect(cx - r * 0.45, cy - r, r * 1.5, r * 0.32)
  } else if (kind === 'groups') {
    ctx.rect(cx - r, cy - r * 0.9, r * 0.42, r * 1.8)
    ctx.rect(cx - r * 0.36, cy - r * 0.9, r * 1.36, r * 1.8)
  } else if (kind === 'tags') {
    ctx.moveTo(cx - r, cy - r * 0.85)
    ctx.lineTo(cx + r * 0.1, cy - r * 0.85)
    ctx.lineTo(cx + r, cy + r * 0.05)
    ctx.lineTo(cx - r * 0.1, cy + r * 0.95)
    ctx.lineTo(cx - r, cy + r * 0.95)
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
const FA_HEART = new Path2D(
  'M462.3 62.6C407.5 15.9 326 24.3 275.7 76.2L256 96.5l-19.7-20.3C186 24.3 ' +
    '104.5 15.9 49.7 62.6c-62.8 53.6-66.1 149.8-9.9 207.9l193.5 199.8c12.5 ' +
    '12.9 32.8 12.9 45.3 0l193.5-199.8c56.3-58.1 53-154.3-9.8-207.9z',
)

export const HEART_SIZE = 48.39
export const HEART_RIGHT = 35.99
export const HEART_TOP = 36.7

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

export function bakeHeart(on: boolean): Texture {
  const S = HEART_SIZE + 12
  const [cv, ctx] = makeCanvas(S, S)
  withHeartPath(ctx, S / 2, S / 2, HEART_SIZE, (path, k) => {
    if (on) {
      ctx.shadowColor = 'rgba(255,77,109,0.9)'
      ctx.shadowBlur = 10
      ctx.fillStyle = '#ff4d6d'
      ctx.fill(path)
      ctx.shadowBlur = 22
      ctx.fill(path)
      ctx.shadowBlur = 0
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'
      ctx.lineWidth = 1.6 / k
      ctx.stroke(path)
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.7)'
      ctx.shadowBlur = 6
      ctx.shadowOffsetY = 2
      ctx.fillStyle = 'rgba(255,255,255,0.26)'
      ctx.fill(path)
      ctx.shadowBlur = 0
      ctx.shadowOffsetY = 0
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'
      ctx.lineWidth = 1.3 / k
      ctx.stroke(path)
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
