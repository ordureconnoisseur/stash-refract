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
/* How far past the banner's line box the name's bloom is composed. The
   widest shadow in either chain is 14px and its offsets are 1px. */
const NAME_BAND_PAD = 28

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
  scaleShadows(ctx, R2)
  return [c, ctx]
}

/* A CANVAS SHADOW IS IN DEVICE PIXELS. IT DOES NOT FOLLOW THE TRANSFORM.

   Every plate is baked at 2x with the context scaled to match, so
   `ctx.shadowBlur = 14`, written to mean the CSS's `drop-shadow(0 0 14px)`,
   was drawn as 14 DEVICE pixels, which is 7 of the units the rest of the
   bake is written in. Measured in the live page rather than argued from the
   spec: a 20px square with `shadowBlur = 14` on a scale-1 canvas still had
   alpha 19 ten logical pixels out and 1 at twenty; the same square on a
   scale-2 canvas was down to 1 at ten and 0 at twelve. `shadowOffsetY = 10`
   came out ten logical pixels at scale 1 and five at scale 2. Neither
   follows the transform in Chrome.

   That halved every glow, bloom, rim and drop on the card at once, which is
   what the review measured as "the whole card reads dimmer than the
   theme's" on four different elements. Correcting it here rather than
   doubling twenty-odd literals means the units are the same everywhere in
   the file and the trap is not left for the next person; the two places
   that hand-compensated for the opposite belief (`bakeHeart` and
   `drawIcon`, which divided by their path scale) drop that compensation. */
/* AND A `filter: drop-shadow()` IS NOT A `box-shadow`, AT THE SAME NUMBER.

   Measured in the live page, a 40x20 white bar on black, profiled outwards
   from its edge: `box-shadow: 0 0 14px` and a canvas `shadowBlur = 14`
   returned the SAME fifteen numbers (76.3, 56.6, 39.8, 26.2, 16.0, 8.9,
   5.1, 2.4, 1.4, 0.9, 0, ...), so every box-shadow port in this file and
   the renderer is already in the right units. `filter: drop-shadow(0 0
   14px)` on the same bar returned 61.7, 54.4, 47.0, 40.3, 33.8, 28.3,
   22.8, 18.5, 14.6, 11.1, 8.8, 6.4, 4.8, 3.6, 2.7: a far wider falloff.
   Sweeping the canvas blur against it, 28 fits to a mean absolute error of
   2.11 across those fifteen samples, against 10.59 for 14, 3.16 for 24 and
   2.79 for 32. So a drop-shadow's radius is TWICE a box-shadow's on this
   engine, and the name banner, the gender glyph, the favourite heart and
   the tier ribbon's label all come from `filter` chains rather than from
   box-shadows. */
export const DROP = 2

export function scaleShadows(ctx: CanvasRenderingContext2D, scale: number): void {
  if (scale === 1) return
  const proto = Object.getPrototypeOf(ctx) as object
  for (const key of ['shadowBlur', 'shadowOffsetX', 'shadowOffsetY']) {
    const d = Object.getOwnPropertyDescriptor(proto, key)
    const get = d?.get
    const set = d?.set
    if (!get || !set) continue
    Object.defineProperty(ctx, key, {
      configurable: true,
      get(): number {
        return (get.call(this) as number) / scale
      },
      set(v: number): void {
        set.call(this, v * scale)
      },
    })
  }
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
  _accentBright: RGB,
  w: number,
  h: number,
  onFlagReady: () => void = () => {},
  hitsOut?: PlateHit[],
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
  /* TAB ORDER IS DRAWN ORDER, AND THE COUNTRY IS DRAWN ABOVE THE STRIP.

     The controller lays one anchor over each reported hit, in the order they
     are reported, so a card's keyboard walk went hit, favourite, check,
     Scenes, then Country: one step out of step with the card on every card
     that has a country, because the caption sits ABOVE the pills. The strip
     has to be measured first, because the caption's baseline is derived from
     the strip's top edge, so the pill hits are collected here and appended
     after the country's rather than reported as they are drawn. */
  const pillHits: PlateHit[] = []
  let stripTop = h - STRIP_BOTTOM
  const pills = cfg.hideStats ? [] : pillsFor(p, cfg)
  if (pills.some((q) => !q.empty)) {
    stripTop = drawPills(ctx, pills, color, bright, w, h, hitsOut ? pillHits : undefined)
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

  /* and now the strip's own, below the caption in the reading order */
  if (hitsOut) for (const q of pillHits) hitsOut.push(q)

  return Texture.from(cv)
}

/* A CSS `filter` IS A CHAIN, AND FOUR fillText PASSES ARE NOT ONE.

   `.refract-pc-name-text` carries
   `drop-shadow(0 1px 2px black) drop-shadow(0 0 2px white)
    drop-shadow(0 0 6px bright) drop-shadow(0 0 14px color/.6)`,
   and each of those filters the OUTPUT of the one before it: the 6px bright
   halo is thrown by the letters PLUS their 2px white cladding, and the 14px
   colour gas is thrown by all three together. This drew the same text four
   times with four shadows, so every halo came off the bare glyphs, and the
   result is a tight glow where the theme has a broad bloom. Measured on a
   single card with no neighbour to wash it (`?q=1cunningkitten`, one
   result), the canvas name band read a median luminance of 34.33 against
   the DOM card's 65.00 in the same box.

   So compose them the way the filter composes them: draw once into a
   scratch surface, then redraw that surface into the next one with each
   shadow in turn, then stamp the result. It happens once per plate bake,
   on a band the height of the banner rather than the whole card. */
function dropShadowChain(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  w: number,
  h: number,
  passes: [string, number, number][],
  draw: (c: CanvasRenderingContext2D) => void,
): void {
  let [cv, c] = makeCanvas(w, h)
  /* The scratch surface is a band of the card, so the caller draws in the
     card's own coordinates and this puts the band's origin under them. */
  c.translate(-bx, -by)
  draw(c)
  for (const [color, blur, oy] of passes) {
    const [ncv, nc] = makeCanvas(w, h)
    nc.shadowColor = color
    nc.shadowBlur = blur
    nc.shadowOffsetY = oy
    nc.drawImage(cv, 0, 0, w, h)
    cv = ncv
    c = nc
  }
  ctx.drawImage(cv, bx, by, w, h)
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

  /* The band the banner and its bloom live in. The widest shadow in either
     chain is 14px and the offsets are 1px, so the band is the line box plus
     a generous margin, not the whole card. */
  const bandTop = Math.max(0, boxTop - NAME_BAND_PAD)
  const bandH = lineH + NAME_BAND_PAD * 2

  if (glyph) {
    /* The gender icon's own chain: black drop, white core, colour gas. */
    const passes: [string, number, number][] = [
      ['rgba(0,0,0,0.95)', 2 * DROP, 1],
      ['rgba(255,255,255,1)', 2 * DROP, 0],
      [rgba(glyphColor, 0.95), 8 * DROP, 0],
    ]
    dropShadowChain(ctx, 0, bandTop, w, bandH, passes, (c) => {
      c.font = '700 ' + rem(GENDER_SLOT) * 0.9 + 'px "Segoe UI Symbol", system-ui, sans-serif'
      track(c, 0)
      c.textBaseline = 'middle'
      c.textAlign = 'left'
      c.fillStyle = rgba(glyphColor, 1)
      c.fillText(glyph, glyphX, boxTop + lineH / 2)
    })
  }

  const passes: [string, number, number][] = [
    ['rgba(0,0,0,0.95)', 2 * DROP, 1],
    ['rgba(255,255,255,1)', 2 * DROP, 0],
    [rgba(bright, 1), 6 * DROP, 0],
    [rgba(color, 0.6), 14 * DROP, 0],
  ]
  /* The name and its qualifier are ONE filtered subject, exactly as they
     are one span on the DOM card, so they go into the same scratch layer
     and the chain runs over the pair. */
  dropShadowChain(ctx, 0, bandTop, w, bandH, passes, (c) => {
    c.font = '400 ' + size + 'px "Concert One", "Segoe UI", system-ui, sans-serif'
    track(c, size * NAME_TRACK)
    c.textAlign = 'left'
    c.textBaseline = 'alphabetic'
    c.fillStyle = '#ffffff'
    c.fillText(p.name, nameX, base)
    if (dis) {
      const nameW = c.measureText(p.name).width
      const disX = nameX + nameW + size * DIS_LEAD
      c.font =
        '400 ' + size * DIS_SIZE + 'px "Concert One", "Segoe UI", system-ui, sans-serif'
      track(c, size * DIS_SIZE * DIS_TRACK)
      c.globalAlpha = DIS_ALPHA
      c.fillText(dis, disX, base)
    }
  })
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

  /* THE PILL IS GLASS, NOT A DARK PLATE, and two lanes measured their way to
     the same sentence from opposite ends of the card.

     16_playing_card.css gives it
     `background: linear-gradient(135deg, rgba(badge-color,.42),
     rgba(badge-color,.22))` over `backdrop-filter: var(--glass-blur-xs)`,
     with no dark layer anywhere in it, so the picture reads through and the
     pill is LIGHTER than the image behind it. This bake put an opaque
     `rgba(10,12,18,.42)` slab in first. Measured on the untiered home card,
     the theme's fill sampled 159,126,190 against this one's 50,45,62, about
     thirty luminance points BELOW its own surroundings where the DOM's
     matches the picture beside it; measured on a Legendary grid card, pill
     interior median luminance 67 against the DOM's 158, over an image reading
     73 here and 134 there. P1 and 6.7 agree, and the ruling was to match the
     DOM.

     The 6px backdrop blur is the one part of the recipe a texture drawn OVER
     the cover cannot reproduce, and it is recorded as a gap rather than
     faked: the fill's colour and its luminance relationship to the picture
     are what the eye reads at this size, and both are now the DOM's.

     THE GROUND SHADOW STAYS, and it had to change technique to survive the
     fill. `0 6px 16px rgba(0,0,0,.6)` is the last entry in the same
     box-shadow list and is what separates the pill from the picture, but a
     canvas shadow takes its source's alpha, so casting it off the translucent
     fill would leave almost nothing and filling opaque first would put the
     dark plate back. It is cast by an opaque shape drawn inside a clip that
     excludes the pill itself.

     THE GLOW CHAIN IS INSIDE THAT CLIP TOO, and that is the one place the
     two lanes' pills differed. A CSS outer box-shadow is never painted under
     its own border box; an unclipped canvas glow is, and with a translucent
     fill it smears a coloured ring back through the glass the fill exists to
     keep clear. Built both ways on the merged source and measured on the same
     bronze card, card-relative against the DOM's own pill rects, walking
     inward from the rim along each pill's middle row: the DOM's interior is
     12.3 levels BRIGHTER at the core than in the band 3 to 7px in, because
     nothing but its two inset whites lights it from the edge. Clipped, the
     canvas reads +19.2 the other way; unclipped, +22.4. Clipped is the
     closer of the two and it is the arrangement kept. */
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
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0
  /* the tube-light chain at the measured radii 14 / 32 / 64, in the order
     the box-shadow list paints them */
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
  withHeartPath(ctx, HEART_BOX / 2, HEART_BOX / 2, HEART_SIZE, (path) => {
    /* The shadows below are the CSS's own radii, in card units. They used to
       be divided by the 512-unit path's scale, on the belief that a canvas
       shadow follows the transform; measured, it does not (see
       `scaleShadows`), and the division was inflating each of them by about
       eleven times. */
    if (on) {
      /* the svg's own filter, then the button's, in that order */
      ctx.fillStyle = '#f472b6'
      const passes: [string, number, number][] = [
        ['rgba(244,114,182,0.45)', 14 * DROP, 0],
        ['rgba(244,114,182,0.85)', 6 * DROP, 0],
        ['rgba(0,0,0,0.6)', 4 * DROP, 1],
        ['rgba(244,114,182,0.7)', 6 * DROP, 0],
      ]
      for (const [colour, blur, dy] of passes) {
        ctx.shadowColor = colour
        ctx.shadowBlur = blur
        ctx.shadowOffsetY = dy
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
      ctx.shadowBlur = 2 * DROP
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
