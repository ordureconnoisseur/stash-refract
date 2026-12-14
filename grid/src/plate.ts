import { Texture } from 'pixi.js'
import { yearsOld } from './age'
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
export function rem(n: number): number {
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
/* Exported because `grid.ts` places the Ascension read-out against the strip
   and must not keep a second copy of where the strip is (6.1).

   `STRIP_INSET_X` is the chin's own side padding, measured: the DOM card's
   `a.stash-perf-country` is 255.81 wide on a 273.19 card and 153.73 on a
   171.09 one, which is the card less this on each side. `STRIP_BOTTOM` is the
   chin's padding-bottom plus the card's 1px bottom edge: the DOM strip's
   bottom sits 9.39 above the card's. `STRIP_RULE_H` is the gap between the
   strip ELEMENT's top and its pills' top, which is the strip's own 1px rule
   and its padding: measured as a constant 5.89 at both steps of the badge
   ladder (42.11 - 36.22 at scale 0.85, 47.83 - 41.94 at scale 1). */
export const STRIP_INSET_X = 8.69
export const STRIP_BOTTOM = 9.39
export const STRIP_RULE_H = 5.89
const PILL_PAD_X = 9.8
const PILL_BORDER = 2
const PILL_GAP = 0.4 /* rem, scaled */
const LABEL_SIZE = 0.6 /* rem, scaled */
/* THE PILL'S HEIGHT IS NOT LINEAR IN THE BADGE SCALE, and it used to be.

   `PILL_H = 42.6`, multiplied by the scale, was one measurement taken on a card
   whose strip had stepped down to 0.85 -- the common case, so it looked right.
   The 2px border does not scale with the padding, so the real height is a
   constant 4px plus a scaled content box, and a single number cannot be both.
   Measured on the DOM card at 1440 on `/performers`, where the fit ladder lands
   on both steps: the pill is **41.94** tall at scale 1 and **36.22** at 0.85,
   against this bake's 42.60 and 36.21. Right at 0.85 by construction, 0.66 too
   tall at 1, and 0.74 too SHORT at 0.7.

   The strip is pinned to the chin's bottom edge, so an error in the pill's
   height moves everything above it: the strip's top, the country caption on the
   line above that, and the Ascension read-out that rides the same line.

   So it is derived from the stylesheet instead, which is also the only form
   that stays right if a rem changes. `16_playing_card.css` gives the pill
   `padding: calc(0.4rem * s) calc(0.7rem * s) calc(0.45rem * s)`,
   `row-gap: calc(0.16rem * s)`, `border: 2px` and two rows of `line-height: 1`
   text at `calc(0.6rem * s)` and `calc(1.1rem * s)`. That is
   0.4 + 0.16 + 0.45 + 0.6 + 1.1 = 2.71rem of scaled box plus 4px of border:
   37.94 + 4 = 41.94 at scale 1 and 36.25 at 0.85, both of which are the
   measured numbers. Its `min-height: calc(2.1rem * s)` is 29.4 at scale 1 and
   never binds, so it is not in the sum. */
const PILL_PAD_TOP = 0.4 /* rem, scaled */
const PILL_PAD_BOTTOM = 0.45
const PILL_ROW_GAP = 0.16
const LABEL_TRACK = 0.08 /* em */
const VALUE_SIZE = 1.1 /* rem, scaled */
/* THE MARK'S OWN BOX AND THE GAP BESIDE IT.

   `.stash-perf-stats > * > svg` is `width: calc(1.1rem * var(--pc-badge-scale))`
   and the pill is a two-column grid with `column-gap: calc(0.3rem * scale)`,
   so an icon costs 1.1rem PLUS 0.3rem of the pill's width. The fit ladder
   counted 0.85 of 1.1rem and no gap at all, which under-measured every
   pill that has a mark by 6.51px at scale 1: measured on card 1 of
   `/performers`, the canvas kept scale 1 and drew a 65.25 x 42.59 Scenes
   pill where the DOM had already stepped to 0.85 and drew 61.80 x 36.22. */
const ICON_SIZE = 1.1 /* rem, scaled: the svg's own box */
const ICON_GAP = 0.3 /* rem, scaled: the pill grid's column-gap */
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

/* THE COUNTRY LINK IS THE ROW, NOT THE CAPTION.

   `a.stash-perf-country` is `display: block` in the chin's flex column, so on
   the DOM card it spans the whole strip row: 153.73 on a 171px card and
   255.81 on a 273px one, which is the card less `STRIP_INSET_X` on each side.
   This bake reported the caption's DRAWN extent instead, and on a phone that
   is the whole of the target: measured at 390 on `/tags/52/performers` the
   country link was 18.02 wide where the theme gives 142.21, about a ninth of
   it, on the axis a thumb is least accurate on. The height half of the same
   question was already answered by the touch floor in `grid.ts`; this is the
   width half, and it is answered by matching the theme rather than by picking
   a number.

   The band is a target, not a drawn thing: nothing on the plate moves. Once
   it spans the row it overlaps the Scenes pill's band, which is what the
   pairwise splitter in `grid.ts` exists for, so the two share the strip's
   height between them instead of the Scenes band silently taking 23px of the
   country's taps. */
function countryLinkW(cardW: number): number {
  return Math.max(0, cardW - STRIP_INSET_X * 2)
}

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
  /* Stops the age: a dead performer's card reads her age at death, as
     Stash's own card does. On the `performers` prop (PerformerData). */
  death_date?: string | null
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
/* THE VALUE, on refract's own 0-10 scale, before the display mode halves
   it. Split out because the gallery back needs the NUMBER and not the
   string: its edge meter is `rating10 * 10` per cent of the card's width,
   which is refract.js's own arithmetic, and deriving it back out of the
   printed string would be a second quantiser. Null exactly where the DOM
   card draws a dash. */
export function ratingValue10(
  rating100: number | null | undefined,
  cfg: Pick<CardConfig, 'ratingStars' | 'starPrecision'>,
): number | null {
  const r = rating100 ?? 0
  if (!(r > 0)) return null
  const legacy = cfg.ratingStars && cfg.starPrecision === 'full'
  const v10 = legacy ? Math.round(r / 20) * 2 : Math.trunc(r / 5) / 2
  return v10 > 0 ? v10 : null
}

export function ratingDisplay(
  rating100: number | null | undefined,
  cfg: Pick<CardConfig, 'ratingStars' | 'starPrecision'>,
): string | null {
  const v10 = ratingValue10(rating100, cfg)
  if (v10 == null) return null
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

/* refract.js's refractCareerLabel, character for character. Exported for
   the gallery back's own strip, which reads `career_length` off the flip
   query rather than rebuilding it from the two prop fields. */
export function careerLabel(v: string | null): string | null {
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

export type IconKind =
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
export const PILL_ICON: Record<PillKey, IconKind> = {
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

export interface Pill {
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
      const a = yearsOld(p.birthdate, p.death_date)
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

/* Exported for `back.ts`. The card's two faces are baked by two files and
   both need the same surface, the same tracking call and the same
   CSS-y-to-baseline arithmetic; a second copy of any of them is the "two
   readers of one question" 6.1 keeps recording. Nothing about the front's
   drawing changes by naming them. */
export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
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

export function track(ctx: CanvasRenderingContext2D, px: number): void {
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
export function baselineFor(ctx: CanvasRenderingContext2D, boxTop: number, lineH: number): number {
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

        /* the chip lives INSIDE `a.stash-perf-country`, which is the same
           block in either mode, so the link's box is the row either way */
        hitsOut?.push({
          key: 'country',
          x: STRIP_INSET_X,
          y: cy - d / 2,
          w: countryLinkW(w),
          h: d,
        })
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
        hitsOut?.push({
          key: 'country',
          x: STRIP_INSET_X,
          y: baseline - rem(COUNTRY_SIZE),
          w: countryLinkW(w),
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
/* A CSS `linear-gradient(135deg, ...)` OVER THE BOX IT IS PAINTED ON.

   `background-clip: text` clips a background to the glyphs, and the
   background is painted over the ELEMENT'S OWN box, not over the box the
   element sits in. So the ramp runs corner to corner across the label's own
   30 x 7 box, or the value's own 25 x 13 one, and each glyph reads whatever
   part of the ramp it happens to cover.

   135deg points down and right. The gradient line for angle a over a W x H
   box is |W sin a| + |H cos a| long and centred on the box, which at 135deg
   is (W + H) / sqrt(2) with the endpoints (W + H) / 4 out from the centre on
   each axis. */
export function css135(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): CanvasGradient {
  const d = (w + h) / 4
  const cx = x + w / 2
  const cy = y + h / 2
  return ctx.createLinearGradient(cx - d, cy - d, cx + d, cy + d)
}

/* TWO SCRATCH SURFACES PER BAND SIZE, REUSED. The chain used to make a new
   2x canvas for every pass, so one shadowed label cost five canvases and a
   card about 47, each a new surface the browser then had to collect. A
   reused pair measured 0.97 ms a label against 1.74 (2026-12-14, RTX 4090
   through ANGLE). Each surface is cleared and put back in the state it was
   made in before it is drawn on again. Nothing drawn inside a chain starts
   another chain, so one pair per size is never in use twice at once. */
type Scratch = [HTMLCanvasElement, CanvasRenderingContext2D]
const SCRATCH_SIZES = 24
const scratch = new Map<string, [Scratch, Scratch]>()

function scratchPair(w: number, h: number): [Scratch, Scratch] {
  const key = Math.max(1, Math.round(w * R2)) + 'x' + Math.max(1, Math.round(h * R2))
  let pair = scratch.get(key)
  if (pair) {
    scratch.delete(key)
  } else {
    pair = [makeCanvas(w, h), makeCanvas(w, h)]
    /* the state as made, for `fresh` to return to */
    pair[0][1].save()
    pair[1][1].save()
    if (scratch.size >= SCRATCH_SIZES) {
      const oldest = scratch.keys().next().value
      if (oldest !== undefined) scratch.delete(oldest)
    }
  }
  scratch.set(key, pair)
  return pair
}

function fresh([cv, c]: Scratch): void {
  c.restore()
  c.save()
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, cv.width, cv.height)
  c.restore()
}

export function dropShadowChain(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  w: number,
  h: number,
  passes: [string, number, number][],
  draw: (c: CanvasRenderingContext2D) => void,
): void {
  let [src, dst] = scratchPair(w, h)
  fresh(src)
  /* The scratch surface is a band of the card, so the caller draws in the
     card's own coordinates and this puts the band's origin under them. */
  src[1].translate(-bx, -by)
  draw(src[1])
  for (const [color, blur, oy] of passes) {
    fresh(dst)
    const nc = dst[1]
    nc.shadowColor = color
    nc.shadowBlur = blur
    nc.shadowOffsetY = oy
    nc.drawImage(src[0], 0, 0, w, h)
    ;[src, dst] = [dst, src]
  }
  ctx.drawImage(src[0], bx, by, w, h)
}

/* THE GENDER GLYPH, ONE MAPPING FOR EVERY CANVAS SURFACE.

   Stash's GenderIcon (ui/v2.5/src/components/Performers/GenderIcon.tsx)
   maps MALE to faMars, FEMALE to faVenus, NON_BINARY to faNonBinary and
   EVERY OTHER value (TRANSGENDER_FEMALE, TRANSGENDER_MALE, INTERSEX) to
   faTransgenderAlt, and draws nothing when the performer has no gender.
   The theme's list card keeps that svg (refract.js moves it into the name
   banner) and the theme's own table, REFRACT_GENDER_GLYPHS in refract.js,
   carries the same four paths for the banners it draws itself.

   The paths below are those Font Awesome free-solid paths, the same `d`
   as the svg Stash serves (read off the live card at 1440) and as
   refract.js's table. The viewBoxes are the ones Stash's svg carries, NOT
   the tight ones in refract.js's table: the canvas sits beside the list
   card, and the list card fits each path by these boxes. refract.js's
   tighter boxes belong to the performer page's header card, a different
   element. The back (back.ts) draws from this same table. */
export type GlyphKey = 'MALE' | 'FEMALE' | 'NON_BINARY' | 'TRANSGENDER'
const GENDER_GLYPH_DATA: Record<GlyphKey, [number, number, number, number, string]> = {
  FEMALE: [
    0, 0, 384, 512,
    'M80 176a112 112 0 1 1 224 0 112 112 0 1 1 -224 0zM223.9 349.1C305.9 334.1 368 262.3 368 176 368 78.8 289.2 0 192 0S16 78.8 16 176c0 86.3 62.1 158.1 144.1 173.1-.1 1-.1 1.9-.1 2.9l0 64-32 0c-17.7 0-32 14.3-32 32s14.3 32 32 32l32 0 0 32c0 17.7 14.3 32 32 32s32-14.3 32-32l0-32 32 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-32 0 0-64c0-1 0-1.9-.1-2.9z',
  ],
  MALE: [
    0, 0, 512, 512,
    'M320 32c0-17.7 14.3-32 32-32L480 0c17.7 0 32 14.3 32 32l0 128c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-50.7-95 95c19.5 28.4 31 62.7 31 99.8 0 97.2-78.8 176-176 176S32 401.2 32 304 110.8 128 208 128c37 0 71.4 11.4 99.8 31l95-95-50.7 0c-17.7 0-32-14.3-32-32zM208 416a112 112 0 1 0 0-224 112 112 0 1 0 0 224z',
  ],
  NON_BINARY: [
    0, 0, 384, 512,
    'M192 544c-97.2 0-176-78.8-176-176 0-86.3 62.1-158 144-173l0-47.2-49.7 24.8-3 1.3c-15.2 5.7-32.5-.8-39.9-15.7-7.4-14.8-2.2-32.6 11.5-41.3l2.8-1.6 38.8-19.4-38.8-19.4c-15.8-7.9-22.2-27.1-14.3-42.9 7.4-14.8 24.8-21.4 40-15.6l3 1.3 49.7 24.8 0-44.2c0-17.7 14.3-32 32-32s32 14.3 32 32l0 44.2 49.7-24.8 3-1.3c15.2-5.8 32.5 .8 39.9 15.6s2.2 32.7-11.5 41.3l-2.8 1.6-38.7 19.4 38.7 19.3c15.8 7.9 22.2 27.1 14.3 42.9-7.4 14.8-24.7 21.4-39.9 15.6l-3-1.3-49.7-24.8 0 47.2c81.9 15.1 144 86.8 144 173 0 97.2-78.8 176-176 176zm0-64a112 112 0 1 0 0-224 112 112 0 1 0 0 224z',
  ],
  TRANSGENDER: [
    0, 0, 576, 512,
    'M128-32c17.7 0 32 14.3 32 32s-14.3 32-32 32L97.9 32 136 70.1 151 55c9.4-9.4 24.6-9.4 33.9 0s9.4 24.6 0 33.9l-15 15 14.2 14.2c27.9-23.8 64.2-38.2 103.8-38.2 36.7 0 70.6 12.4 97.6 33.2L466.7 32 448 32c-17.7 0-32-14.3-32-32s14.3-32 32-32l96 0c17.7 0 32 14.3 32 32l0 96c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-18.7-84.4 84.4c13 23.1 20.4 49.9 20.4 78.3 0 77.4-55 142-128 156.8l0 35.2 32 0c17.7 0 32 14.3 32 32s-14.3 32-32 32l-32 0 0 16c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-16-32 0c-17.7 0-32-14.3-32-32s14.3-32 32-32l32 0 0-35.2c-73-14.8-128-79.4-128-156.8 0-31.4 9-60.7 24.7-85.4l-16.7-16.7-15 15c-9.4 9.4-24.6 9.4-33.9 0s-9.4-24.6 0-33.9l15-15-38.1-38.1 0 30.1c0 17.7-14.3 32-32 32S0 113.7 0 96L0 0C0-17.7 14.3-32 32-32l96 0zM288 336a96 96 0 1 0 0-192 96 96 0 1 0 0 192z',
  ],
}

/** A gender's glyph, keyed the way Stash keys it; null draws nothing. */
export function genderGlyph(gender: string | null | undefined): GlyphKey | null {
  if (!gender) return null
  if (gender === 'MALE' || gender === 'FEMALE' || gender === 'NON_BINARY') return gender
  return 'TRANSGENDER'
}

/* The fill, per gender, as the theme's own rules set it: 03_cards.css
   `.gender-icon[data-gender=...]` `color`, which the svg reads through
   `currentColor`. Pink for FEMALE and TRANSGENDER_FEMALE, blue for MALE and
   TRANSGENDER_MALE, purple for NON_BINARY and INTERSEX. The colour follows
   the gender value, not the glyph: a transgender woman's transgender
   symbol is pink. The same three colours feed the glow chain in
   16_playing_card.css. A value those rules do not name falls to purple. */
export function genderColour(gender: string | null | undefined): RGB {
  if (gender === 'FEMALE' || gender === 'TRANSGENDER_FEMALE') return [244, 114, 182]
  if (gender === 'MALE' || gender === 'TRANSGENDER_MALE') return [96, 165, 250]
  return [192, 132, 252]
}

const glyphPaths = new Map<GlyphKey, Path2D>()

/** Fill a glyph into a `slot` x `slot` box at (x, y) the way an svg with
    that viewBox fills a box of that size: `xMidYMid meet`, overflow
    visible. */
export function fillGenderGlyph(
  c: CanvasRenderingContext2D,
  key: GlyphKey,
  x: number,
  y: number,
  slot: number,
  colour: RGB,
): void {
  const [vx, vy, vw, vh, d] = GENDER_GLYPH_DATA[key]
  let path = glyphPaths.get(key)
  if (!path) {
    path = new Path2D(d)
    glyphPaths.set(key, path)
  }
  const k = slot / Math.max(vw, vh)
  c.save()
  c.translate(x + (slot - vw * k) / 2, y + (slot - vh * k) / 2)
  c.scale(k, k)
  c.translate(-vx, -vy)
  c.fillStyle = rgba(colour, 1)
  c.fill(path)
  c.restore()
}

/* Name banner. 16_playing_card.css draws no background strip at all: the
   name floats over the image and its legibility comes from a four-layer
   drop-shadow chain (sharp black drop, white-hot inner, bright colour rim,
   colour gas). The POC had this right; only its sizes were wrong. */
/* Exported for the gallery back, whose banner is a CLONE of this very
   element on the DOM card -- the same markup inside `.refract-card-back`,
   inheriting the identical rule -- so the two faces cannot be drawn by two
   functions here either. Nothing about the front's banner changes: the
   parameter is narrowed to the three fields this always read. */
export function drawName(
  ctx: CanvasRenderingContext2D,
  p: Pick<PlateSubject, 'name' | 'gender' | 'disambiguation'>,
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
  const glyph = genderGlyph(g)
  const glyphColor = genderColour(g)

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
    /* THE GLYPH IS STASH'S OWN SVG, FITTED TO THE SLOT THE WAY AN SVG IS.

       The DOM card's `.gender-icon` is the Font Awesome svg Stash's
       GenderIcon renders, in a box of exactly `1.35rem` (16_playing_card.css),
       with the default `preserveAspectRatio` (xMidYMid meet) and FA's
       `overflow: visible`. So the path is scaled by the box over the LARGER
       side of its viewBox, centred on the other axis, and allowed past the
       viewBox where FA's own path goes past it (the transgender and
       non-binary paths reach 32 units above and below theirs).

       This used to draw a TEXT character in "Segoe UI Symbol" with its font
       size solved from the ink box, and a mapping of its own: venus for
       TRANSGENDER_FEMALE, mars for TRANSGENDER_MALE, U+26A5 for NON_BINARY
       and INTERSEX. The DOM card beside it draws the transgender symbol for
       both transgender values and for INTERSEX, and FA's non-binary glyph
       for NON_BINARY, so every performer who is not plain male or female
       wore the wrong symbol on the canvas (reported on Mishelle Rios,
       TRANSGENDER_FEMALE, drawn as venus), and the male and female marks
       were a font's shapes rather than Stash's. Measured at 1440 in
       docs/briefs/gender-glyph/BUILD_LOG.md.

       The slot sits where it always did: `glyphX` across, and centred on
       the name's line box down, which is where the DOM's flex row centres
       its 1.35rem box. */
    const slot = rem(GENDER_SLOT)
    const gx = glyphX
    const gy = boxTop + lineH / 2 - slot / 2

    /* The gender icon's own chain: black drop, white core, colour gas. */
    const passes: [string, number, number][] = [
      ['rgba(0,0,0,0.95)', 2 * DROP, 1],
      ['rgba(255,255,255,1)', 2 * DROP, 0],
      [rgba(glyphColor, 0.95), 8 * DROP, 0],
    ]
    dropShadowChain(ctx, 0, bandTop, w, bandH, passes, (c) => {
      fillGenderGlyph(c, glyph, gx, gy, slot, glyphColor)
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

/* ONE PILL'S WIDTH, at a badge scale. Exported because the card's two faces
   are two files and both lay out the same component: the front spreads its
   pills across the card and the gallery back centres a different selection
   of them, but a pill is as wide as its widest row either way, and a second
   copy of that arithmetic is the "two readers of one question" 6.1 records.
   The front's own numbers are unchanged: this is the body of the closure
   `drawPills` used to carry, moved out and named. */
export function pillWidth(
  ctx: CanvasRenderingContext2D,
  p: Pill,
  scale: number,
): number {
  ctx.font = '700 ' + rem(LABEL_SIZE) * scale + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, rem(LABEL_SIZE) * scale * LABEL_TRACK)
  const lw = ctx.measureText(p.label.toUpperCase()).width
  ctx.font = '900 ' + rem(VALUE_SIZE) * scale + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, 0)
  const iw = p.icon ? (rem(ICON_SIZE) + rem(ICON_GAP)) * scale : 0
  const vw = ctx.measureText(p.value).width + iw
  /* the padding scales with the badge, the 2px border does not */
  return Math.max(lw, vw) + PILL_PAD_X * 2 * scale + PILL_BORDER * 2
}

/* The gap between two pills, which is `rem(PILL_GAP)` scaled by the badge
   ladder. Measured on the DOM back's own strip, whose stylesheet asks for
   `gap: 2.6cqw` and loses to the front's rule: at scale 1 the gap between
   two of its pills is 5.60px and at 0.7 it is 3.92, which is 0.4rem times
   the scale in both cases. The two strips are one component. */
export function pillGap(scale: number): number {
  return rem(PILL_GAP) * scale
}

/* The pill's height at a given badge scale: the border, which does not scale,
   plus the content box, which does. Exported because the gallery back draws the
   same component and must not re-derive it (6.1). */
export function pillHeight(scale: number): number {
  return (
    PILL_BORDER * 2 +
    rem(PILL_PAD_TOP + PILL_ROW_GAP + PILL_PAD_BOTTOM + LABEL_SIZE + VALUE_SIZE) * scale
  )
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

  const widthAt = (scale: number): number[] => pills.map((p) => pillWidth(ctx, p, scale))

  let scale = 1
  let widths = widthAt(scale)
  for (let i = 0; i < BADGE_STEPS.length; i++) {
    scale = BADGE_STEPS[i]
    widths = widthAt(scale)
    const total = widths.reduce((s, x) => s + x, 0) + rem(PILL_GAP) * scale * (pills.length - 1)
    if (total <= avail) break
  }

  const pillH = pillHeight(scale)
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
  return y - STRIP_RULE_H
}

/* ONE PILL. Exported for the gallery back, which draws the same component
   from a different selection of stats in a different place on the card.

   `mids` is the one thing the back has to say for itself: the eyebrow's and
   the value's centre lines, measured from the pill's own top edge. The
   front's `LABEL_MID` and `VALUE_MID` are one measurement each, taken on a
   card whose strip had stepped down to 0.85, and they are multiplied by the
   scale -- which is exact at 0.85 and drifts either side of it, because the
   2px border does not scale with the padding. The back's strip lands on 0.7
   and on 1 as often as on 0.85, so it passes the rows it derived from the
   CSS box instead. Omit it and the front's constants apply, unchanged. */
export function drawPill(
  ctx: CanvasRenderingContext2D,
  pill: Pill,
  color: RGB,
  bright: RGB,
  x: number,
  y: number,
  pw: number,
  ph: number,
  scale: number,
  mids?: { label: number; value: number; border?: number },
): void {
  const labelMid = mids ? mids.label : LABEL_MID * scale
  const valueMid = mids ? mids.value : VALUE_MID * scale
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
  /* Cast off the FILLED pill, not off a 2px stroke of its outline: a
     box-shadow is the box blurred, and a blurred thin line carries a small
     fraction of the ink at the same radius (the same error `bakeGlow` had
     for the tier halo). The fill itself is clipped away by the even-odd
     clip above, so only the shadow survives. Painted widest first, because
     CSS stacks a box-shadow list with the FIRST entry on top and these are
     translucent. */
  const halo = (blur: number, alpha: number): void => {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = rgba(color, 1)
    ctx.shadowColor = rgba(color, 1)
    ctx.shadowBlur = blur
    path()
    ctx.fill()
    ctx.restore()
  }
  halo(64, 0.28)
  halo(32, 0.6)
  halo(14, 1)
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

  /* THE BORDER IS DRAWN INSIDE THE BOX, WHICH IS WHERE CSS DRAWS ONE, and
     it does not scale with the badge.

     The front strokes the box's own outline at `PILL_BORDER * scale`, so
     half the line falls outside the pill and the line is thinner than the
     2px the stylesheet asks for. At the 0.85 the front's constants were
     taken at, 1.7px centred on the edge is close enough to 2px inside it
     that nothing showed. At the 0.7 the gallery back's strip lands on, it
     is not: measured row by row through a pill, the canvas's lit top edge
     sat a pixel above the DOM's and the pill read 7.2 luminance levels and
     6 points of ink under it, on all four pills at once.

     So a caller that has measured its own box says how wide the border
     really is and this strokes it inside, as a border-box border. Omit it
     and the front's own arithmetic applies, unchanged. */
  ctx.save()
  ctx.strokeStyle = rgba(bright, 0.95)
  if (mids?.border != null) {
    const bwd = mids.border
    ctx.lineWidth = bwd
    ctx.beginPath()
    ctx.roundRect(x + bwd / 2, y + bwd / 2, pw - bwd, ph - bwd, Math.max(0, r - bwd / 2))
  } else {
    ctx.lineWidth = PILL_BORDER * scale
    path()
  }
  ctx.stroke()
  ctx.restore()

  /* THE TWO INSET WHITES, CAST THE WAY AN INSET box-shadow IS CAST.

     `0 0 0 1px rgba(255,255,255,.35) inset` is a hard 1px ring and a stroke
     is the right tool for it. `0 0 10px rgba(255,255,255,.18) inset` is not
     a ring at all: it is the whole outside of the pill, blurred 10px,
     painted INSIDE it, so it lights the interior from every edge and fades
     over ten pixels. Approximating it with a 4px stroke carrying a 0.5-alpha
     shadow reproduced almost none of that, for the reason this file already
     records twice: a blurred thin line carries a small fraction of the ink
     that a blurred solid does at the same radius.

     What it cost is R4 of review3-grid. Measured at 1440 on the four pills
     of an untiered card, median luminance inside the DOM's own pill rects
     inset 3px, split into the 3-to-7px band and the core: the DOM reads
     BRIGHTER at the rim than at the core on all four pills (101.65 / 90.54,
     109.59 / 103.28, 107.20 / 100.18, 99.94 / 88.22) and this bake read
     DARKER at the rim on all four (73.36 / 75.86, 84.30 / 99.00, 80.12 /
     84.72, 73.51 / 74.86). An interior lit from its edge against one that is
     not, which is one missing light, not a fill that is too dark.

     The idiom is the standard one: clip to the pill, then fill the OUTSIDE
     of it with a zero-offset shadow. Nothing of the fill lands inside the
     clip; its shadow does, and that shadow is the inset shadow.

     Both are drawn against the PADDING box, not the border box: an inset
     shadow is painted inside the border, and the border paints over it. Two
     pixels of difference, and they are the two brightest pixels the shadow
     has, so casting from the border box put about four luminance levels too
     much into the interior. */
  const pbx = x + PILL_BORDER
  const pby = y + PILL_BORDER
  const pbw = Math.max(0, pw - PILL_BORDER * 2)
  const pbh = Math.max(0, ph - PILL_BORDER * 2)
  const pbr = Math.max(0, r - PILL_BORDER)
  const padBox = (): void => {
    ctx.beginPath()
    ctx.roundRect(pbx, pby, pbw, pbh, pbr)
  }

  ctx.save()
  padBox()
  ctx.clip()

  ctx.beginPath()
  ctx.rect(x - 1000, y - 1000, pw + 2000, ph + 2000)
  ctx.roundRect(pbx, pby, pbw, pbh, pbr)
  ctx.shadowColor = 'rgba(255,255,255,0.18)'
  ctx.shadowBlur = 10
  ctx.fillStyle = '#000000'
  ctx.fill('evenodd')
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0

  ctx.strokeStyle = 'rgba(255,255,255,0.35)'
  ctx.lineWidth = 2
  padBox()
  ctx.stroke()
  ctx.restore()

  const cx = x + pw / 2

  /* THE EYEBROW AND THE VALUE ARE GRADIENT-CLIPPED TEXT, AND EACH RUN
     CARRIES THE WHOLE RAMP.

     `.stash-perf-label` is
     `linear-gradient(135deg, rgba(badge-bright,.85) 0%, rgba(badge,.85) 100%)`
     clipped to the text, and the value span the same pair at alpha 1;
     `.stash-perf-stats > * > span` puts
     `drop-shadow(0 1px 2px black/.85) drop-shadow(0 0 4px badge/.85)` on
     both. On an untiered card `--badge-color-bright` is the literal white and
     `--badge-color` the accent, so each run ramps from white at its top left
     to accent purple at its bottom right and ends much nearer the accent than
     the white.

     This bake had the ramp neither in the right shape nor over the right
     box. The label was filled bright / white / bright over the PILL's box,
     which on an untiered card is white at all three stops, so the eyebrow was
     flat white with no accent in it at all; the value ran white / bright /
     colour over the pill's box too, so the glyphs sampled the pale half of a
     ramp that was two pills wide. Measured at 1440 dark on
     `/performers?q=1cunningkitten`, inside the DOM's own label boxes, ink over
     luminance 150 read 34.3 / 35.3 / 30.1 / 34.4 per cent against the DOM's
     8.1 / 10.9 / 6.6 / 9.8, and the accent tint (mean B - G) 37.1 / 53.8 /
     54.8 / 32.2 against 69.0 / 82.4 / 83.3 / 68.4. An eyebrow three to four
     times the brightness of the one it stands in for is 6.13 exactly, and P1
     with it.

     `background-clip: text` paints the background over the ELEMENT'S own box,
     so the ramp belongs to the run, not to the pill: `css135` builds it over
     the label's own 30 x 7 box and the value's own 25 x 13 one, which is what
     the DOM measures. The filter is a chain and not two shadows on one fill
     (the same correction the name banner already carries), and a
     `drop-shadow` radius is twice a canvas shadow's on this engine, which is
     `DROP`.

     AND BOTH RUNS SAT A PIXEL HIGH, which the same rewrite fixes for free.
     `textBaseline: 'middle'` centres the em square, not the line box, and
     `line-height: 1` centres the line box: scanned row by row at 1440, the
     eyebrow's ink filled rows 0 to 4 of the DOM's own 7-row box where the
     DOM's fills 1 to 5, and the value's rows 1 to 9 of a 13-row box where
     the DOM's fills 2 to 10. `baselineFor` is the half-leading arithmetic the
     line box is actually built from and every other run on this plate already
     uses it. */
  const inkChain: [string, number, number][] = [
    ['rgba(0,0,0,0.85)', 2 * DROP, 1],
    [rgba(color, 0.85), 4 * DROP, 0],
  ]
  const CHAIN_PAD = 4 * DROP + 4
  const labelFont = '700 ' + rem(LABEL_SIZE) * scale + 'px "Albert Sans", system-ui, sans-serif'
  const labelTrack = rem(LABEL_SIZE) * scale * LABEL_TRACK
  const labelText = pill.label.toUpperCase()

  ctx.save()
  ctx.font = labelFont
  track(ctx, labelTrack)
  const lw = ctx.measureText(labelText).width
  ctx.restore()

  if (labelText && lw > 0) {
    /* `line-height: 1` on the label, so its box is exactly the font size
       tall and its centre is the y this bake already draws on. */
    const lfs = rem(LABEL_SIZE) * scale
    const lx = cx - lw / 2
    const ly = y + labelMid - lfs / 2
    dropShadowChain(
      ctx,
      lx - CHAIN_PAD,
      ly - CHAIN_PAD,
      lw + CHAIN_PAD * 2,
      lfs + CHAIN_PAD * 2,
      inkChain,
      (c) => {
        c.textAlign = 'center'
        c.textBaseline = 'alphabetic'
        c.font = labelFont
        track(c, labelTrack)
        const lg = css135(c, lx, ly, lw, lfs)
        lg.addColorStop(0, rgba(bright, 0.85))
        lg.addColorStop(1, rgba(color, 0.85))
        c.fillStyle = lg
        c.fillText(labelText, cx, baselineFor(c, ly, lfs))
      },
    )
  }

  /* value: the metallic gradient the DOM clips into the number, plus one
     coloured glow pass */
  ctx.save()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.font = '900 ' + rem(VALUE_SIZE) * scale + 'px "Albert Sans", system-ui, sans-serif'
  track(ctx, 0)
  /* THE PILL IS A TWO-COLUMN CSS GRID, NOT A CENTRED [MARK][GAP][VALUE] RUN.

     `.stash-perf-stats > *` is `display: grid` with two auto columns and
     `justify-items: center`; the label spans both of them on the row above.
     So when the label is the widest thing in the pill, which it usually is,
     the slack goes into the two COLUMNS equally and each of the mark and the
     number is centred in its own column. Read off the live DOM card at 1440,
     the O count pill: content box 37.27 wide from the pill's left edge +
     10.33, tracks `21.02px 12.69px` with a 3.57px gap, mark 13.08 centred in
     the first (left edge 14.30) and the value 4.75 centred in the second
     (left edge 38.88). Both fall straight out of 13.08 + 3.57 + 4.75 = 21.40
     with the label's remaining 15.87 split in half.

     Drawing the pair as one centred run instead put the mark about 3px right
     of the DOM's and the number about 3px left of it, which is what
     review3-front's finding 6 measured as a mark "a fifth lighter": the ink
     was outside the box the measurement used. On card 1's O count, 43.2 per
     cent of the DOM's own 13.08px mark box cleared luminance 170 against the
     DOM's 61.5, and the canvas ink box read 9 x 13 against 13 x 13, because
     three of its columns were past the box's right edge. The mark itself is
     the same width and the same shape; it was in the wrong place. */
  const isz = pill.icon ? rem(ICON_SIZE) * scale : 0
  const colGap = pill.icon ? rem(ICON_GAP) * scale : 0
  const inset = PILL_BORDER + PILL_PAD_X * scale
  const contentX = x + inset
  const contentW = Math.max(0, pw - inset * 2)
  const valueW = ctx.measureText(pill.value).width
  const spare = Math.max(0, contentW - (isz + colGap + valueW)) / 2
  const col1 = isz + spare
  const col2 = valueW + spare
  const icx = contentX + col1 / 2
  const vx = contentX + col1 + colGap + (col2 - valueW) / 2
  const vy = y + valueMid
  /* NO DIM. `pillsFor` marks a pill with no value `empty` and this drew it
     at 0.55, on the strength of a comment in refract.js that says the
     `stash-perf-empty` class it adds is dimmed by CSS. Measured: no
     stylesheet in the theme carries a rule for that class, and the DOM card
     draws an empty pill's dash and mark at full strength. On card 1 of
     `/performers`, whose rating and age are both empty, the DOM's star
     peaks at luminance 244, the same as its scenes triangle; this build
     peaked at 176 and its star did not clear 170 anywhere. An old claim is
     measurable (10.1), and this one is out of date. */
  ctx.globalAlpha = 1
  if (pill.icon) {
    /* `.stash-perf-stats > * > svg` carries its own two-layer filter,
       `drop-shadow(0 0 2px white/.95) drop-shadow(0 0 8px badge/.95)`, and
       the mark was drawn with no glow at all. Same chain treatment as the
       name, on a band the size of the mark's own box plus its widest
       shadow. */
    const pad = 8 * DROP + 4
    dropShadowChain(
      ctx,
      icx - isz / 2 - pad,
      vy - isz / 2 - pad,
      isz + pad * 2,
      isz + pad * 2,
      [
        ['rgba(255,255,255,0.95)', 2 * DROP, 0],
        [rgba(color, 0.95), 8 * DROP, 0],
      ],
      (c) => {
        /* `.stash-perf-stats > * > svg` is `fill: rgba(--badge-color-bright, 1)`,
           a flat bright, not the metallic gradient the VALUE beside it is
           clipped from. Filling the mark with the value's gradient made it
           read a third dimmer than the theme's: on card 1's O count, 39
           percent of the mark's box cleared luminance 170 against the DOM's
           77 percent. */
        drawIcon(c, pill.icon!, icx, vy, isz, rgba(bright, 1))
      },
    )
  }
  ctx.restore()

  /* the value's own run, over its own box, through the same chain */
  if (pill.value && valueW > 0) {
    const vfs = rem(VALUE_SIZE) * scale
    const vby = vy - vfs / 2
    dropShadowChain(
      ctx,
      vx - CHAIN_PAD,
      vby - CHAIN_PAD,
      valueW + CHAIN_PAD * 2,
      vfs + CHAIN_PAD * 2,
      inkChain,
      (c) => {
        c.textAlign = 'left'
        c.textBaseline = 'alphabetic'
        c.font = '900 ' + rem(VALUE_SIZE) * scale + 'px "Albert Sans", system-ui, sans-serif'
        track(c, 0)
        const vg = css135(c, vx, vby, valueW, vfs)
        vg.addColorStop(0, rgba(bright, 1))
        vg.addColorStop(1, rgba(color, 1))
        c.fillStyle = vg
        c.fillText(pill.value, vx, baselineFor(c, vby, vfs))
      },
    )
  }
}

/* Small vector marks rather than glyphs. A glyph would be the heart mistake
   again: the platform substitutes a colour emoji for several of these and a
   colour emoji ignores fillStyle. */
/* THE MARKS ARE refract.js'S OWN, NOT APPROXIMATIONS OF THEM.

   Every one of these was hand-drawn here from a description: a ten-point
   polygon for the star, one teardrop for the O count, a slab with a candle
   for the cake. Measured against the DOM card, the star came out a thin
   9.5px polygon where the theme's is a solid FontAwesome star at 13.1px,
   and the O count a single drop where the theme's is the three-droplet
   cluster its own SVG draws. They are now the paths refract.js ships, taken
   from its own constants, in their own viewBoxes.

   Four of the twelve are STROKE glyphs rather than solids, because that is
   what the theme draws: `frontStatIcon` sends images, galleries, groups and
   tags to `MOBILE_NAV_ICONS`, the navbar's own set, which is why a card's
   count marks match the nav. The other eight are solid fills.

   The path is transformed into the card's coordinates through the matrix
   rather than by transforming the context, so the metallic gradient the
   caller built in card space still lands where the caller meant it to. */
interface IconOp {
  /** a filled subpath */
  f?: string
  /** a stroked subpath */
  s?: string
  /** a circle: cx, cy, r; filled when `fill` is set */
  c?: [number, number, number]
  /** a rounded rect: x, y, w, h, r */
  r?: [number, number, number, number, number]
  fill?: boolean
  alpha?: number
}

interface IconSpec {
  /** the viewBox, which is not always square */
  vw: number
  vh: number
  ops: IconOp[]
  /** stroke width in viewBox units, for the nav glyphs */
  sw?: number
  evenOdd?: boolean
}

const FA_STAR =
  'M316.9 18C311.6 7 300.4 0 288.1 0s-23.4 7-28.8 18L195 150.3 51.4 171.5' +
  'c-12 1.8-22 10.2-25.7 21.7s-.7 24.2 7.9 32.7L137.8 329 113.2 474.7c-2 12 3 24.2' +
  ' 12.9 31.3s23 8 33.8 2.3l128.3-68.5 128.3 68.5c10.8 5.7 23.9 4.9 33.8-2.3' +
  's14.9-19.3 12.9-31.3L438.6 329 542.7 225.9c8.6-8.5 11.7-21.2 7.9-32.7' +
  's-13.7-19.9-25.7-21.7L381.2 150.3 316.9 18z'
const FA_CAKE =
  'M86.4 5.5L61.8 47.6c-3.9 6.7-5.8 14.4-5.8 22.2C56 94.2 75.6 112 99.2 112' +
  ' s43.2-17.8 43.2-42.2c0-7.8-1.9-15.5-5.8-22.2L112 5.5C110.3 2 106.9 0 103.2 0H97.2' +
  ' c-3.7 0-7.1 2-8.8 5.5zm96 0L157.8 47.6c-3.9 6.7-5.8 14.4-5.8 22.2c0 24.4 19.6 42.2' +
  ' 43.2 42.2s43.2-17.8 43.2-42.2c0-7.8-1.9-15.5-5.8-22.2L208 5.5C206.3 2 202.9 0 199.2 0' +
  ' h-5.9c-3.7 0-7.1 2-8.8 5.5zm96 0L253.8 47.6c-3.9 6.7-5.8 14.4-5.8 22.2C248 94.2' +
  ' 267.6 112 291.2 112s43.2-17.8 43.2-42.2c0-7.8-1.9-15.5-5.8-22.2L304 5.5C302.3 2' +
  ' 298.9 0 295.2 0h-5.9c-3.7 0-7.1 2-8.8 5.5zM32 192c-17.7 0-32 14.3-32 32V416H384V224' +
  ' c0-17.7-14.3-32-32-32H32zm0 256c-17.7 0-32 14.3-32 32s14.3 32 32 32H352c17.7 0 32-14.3' +
  ' 32-32s-14.3-32-32-32H32z'
const FA_PLAY =
  'M188.3 147.1c-7.6 4.2-12.3 12.3-12.3 20.9l0 176c0 8.7 4.7 16.7 12.3 20.9' +
  's16.8 4.1 24.3-.5l144-88c7.1-4.4 11.5-12.1 11.5-20.5s-4.4-16.1-11.5-20.5l-144-88' +
  'c-7.4-4.5-16.7-4.7-24.3-.5z'
const O_CLUSTER =
  'M22.855.758L7.875 7.024l12.537 9.733c2.633 2.224 6.377 2.937 9.77 1.518c4.826-2.018 ' +
  '7.096-7.576 5.072-12.413C33.232 1.024 27.68-1.261 22.855.758zm-9.962 17.924L2.05 10.284' +
  'L.137 23.529a7.993 7.993 0 0 0 2.958 7.803a8.001 8.001 0 0 0 9.798-12.65zm15.339 7.015' +
  'l-8.156-4.69l-.033 9.223c-.088 2 .904 3.98 2.75 5.041a5.462 5.462 0 0 0 7.479-2.051' +
  'c1.499-2.644.589-6.013-2.04-7.523z'

const ICONS: Record<Exclude<IconKind, null>, IconSpec> = {
  star: { vw: 576, vh: 512, ops: [{ f: FA_STAR }] },
  cake: { vw: 448, vh: 512, ops: [{ f: FA_CAKE }] },
  play: { vw: 512, vh: 512, ops: [{ f: FA_PLAY }] },
  drop: { vw: 36, vh: 36, ops: [{ f: O_CLUSTER }] },
  height: {
    vw: 24,
    vh: 24,
    ops: [{ f: 'M12 1.5l4.2 5.2h-3v10.6h3L12 22.5 7.8 17.3h3V6.7h-3L12 1.5z' }],
  },
  hourglass: {
    vw: 24,
    vh: 24,
    ops: [
      {
        f:
          'M5 2h14v2.2h-1.1c0 3-1.9 5.6-4.6 6.8v1.9c2.7 1.3 4.6 3.9 4.6 6.9H19V22H5v-2.2h1.1' +
          'c0-3 1.9-5.6 4.6-6.9v-1.9C8 9.8 6.1 7.2 6.1 4.2H5V2z',
      },
    ],
  },
  tape: {
    vw: 24,
    vh: 24,
    ops: [{ f: 'M3 4.5h18v3.4H3V4.5zm3.4 5.8h11.2v3.4H6.4v-3.4zM3 16.1h18v3.4H3v-3.4z' }],
  },
  weight: {
    vw: 24,
    vh: 24,
    evenOdd: true,
    ops: [{ f: 'M8.6 3h6.8l3.9 18H4.7L8.6 3zm3.4 3.1a2.1 2.1 0 100 4.2 2.1 2.1 0 000-4.2z' }],
  },
  /* the navbar's own four, stroke-drawn at the nav's 2-unit weight */
  images: {
    vw: 24,
    vh: 24,
    sw: 2,
    ops: [
      { r: [3, 3, 18, 18, 2] },
      { c: [9, 9, 1.6], fill: true },
      { s: 'M21 16l-5-5-9 9' },
    ],
  },
  galleries: {
    vw: 24,
    vh: 24,
    sw: 2,
    ops: [{ r: [3, 7, 14, 14, 2] }, { r: [7, 3, 14, 14, 2], alpha: 0.55 }],
  },
  groups: {
    vw: 24,
    vh: 24,
    sw: 2,
    ops: [{ c: [8.5, 9, 5] }, { c: [15.5, 9, 5] }, { c: [12, 15.5, 5] }],
  },
  tags: {
    vw: 24,
    vh: 24,
    sw: 2,
    ops: [
      { s: 'M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8z' },
      { c: [7.5, 7.5, 1.5], fill: true },
    ],
  },
}

function drawIcon(
  ctx: CanvasRenderingContext2D,
  kind: Exclude<IconKind, null>,
  cx: number,
  cy: number,
  size: number,
  fill: string | CanvasGradient,
): void {
  const spec = ICONS[kind]
  /* `preserveAspectRatio` defaults to meet, so the viewBox fits inside the
     square the CSS gives the svg and is centred in it. */
  const k = size / Math.max(spec.vw, spec.vh)
  const m = new DOMMatrix()
    .translate(cx - (spec.vw * k) / 2, cy - (spec.vh * k) / 2)
    .scale(k)
  const at = (d: string): Path2D => {
    const out = new Path2D()
    out.addPath(new Path2D(d), m)
    return out
  }
  ctx.save()
  /* An inline `<svg>` is `overflow: hidden`, so ink outside the viewBox is
     CLIPPED on the DOM card and was not here. The O count's own path runs to
     y = -1.26, above its 36-unit box, and that sliver was being drawn. */
  ctx.beginPath()
  ctx.rect(cx - (spec.vw * k) / 2, cy - (spec.vh * k) / 2, spec.vw * k, spec.vh * k)
  ctx.clip()
  ctx.fillStyle = fill
  ctx.strokeStyle = fill
  ctx.lineWidth = (spec.sw ?? 0) * k
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const base = ctx.globalAlpha
  for (const op of spec.ops) {
    ctx.globalAlpha = base * (op.alpha ?? 1)
    if (op.f) {
      ctx.fill(at(op.f), spec.evenOdd ? 'evenodd' : 'nonzero')
    } else if (op.s) {
      ctx.stroke(at(op.s))
    } else if (op.c) {
      const p = new Path2D()
      p.arc(op.c[0], op.c[1], op.c[2], 0, Math.PI * 2)
      const t = new Path2D()
      t.addPath(p, m)
      if (op.fill) ctx.fill(t)
      else ctx.stroke(t)
    } else if (op.r) {
      const p = new Path2D()
      p.roundRect(op.r[0], op.r[1], op.r[2], op.r[3], op.r[4])
      const t = new Path2D()
      t.addPath(p, m)
      if (op.fill) ctx.fill(t)
      else ctx.stroke(t)
    }
  }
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
