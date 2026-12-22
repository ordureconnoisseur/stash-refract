/* THE BACK OF THE CARD, BAKED AS A SECOND PLATE.

   `plate.ts` bakes the face you see at rest. This bakes the face the flip
   turns to, and it is a second plate rather than a second configuration of
   the first, for the same reason `refract.js` hands the dossier to its own
   builder: it is a different anatomy, not a different arrangement of the
   front's.

   WHICH BACK. The theme ships two looks and this file bakes both, because
   `refract.js` chooses between them per reader and a canvas that draws only
   one of them offers a flip to some libraries and not to others. The DOSSIER
   is the default (`backStylePref()` returns "dossier" when nothing is
   stored) and is what a library with `Category: N` tags gets: a title bar, a
   hero row pairing the portrait with the score banner, the category ratings
   as the body, a 3-up media strip and a collector footer. The GALLERY look
   is the front's own shell -- its name banner, its tier sash and its stat
   strip -- around a middle the front cannot hold: a tray of this performer's
   top-rated media, over two scrims on the back's own picture, with an edge
   meter for the rating. It is what a reader gets who chose it, and what a
   library with no category ratings at all gets whatever it chose, because an
   empty dossier is a worse default than a picture. `effectiveBackStyle`
   below is that choice. It is the rule refract.js applies to the DOM card
   in refractBuildPerformerBack, and the two must agree.

   EVERY NUMBER IS MEASURED OFF THE LIVE BACK, not read out of the
   stylesheet, at 1440 and at 390, on a rich performer (Abella Danger: a
   legendary tier, eight categories, a favourite, four footer values) and on
   a sparse one (1cunningkitten: no tier, no rating, no categories, two
   footer values). Both dumps are in the build log.

   THE FIT IS LAYOUT, NOT MOTION. `refractFitDossierCats` cuts trailing
   category rows to the room the panel really has and writes "+N more" from
   what it cut. On the DOM it is called from the flip's midpoint, so the
   theme's own reduced-motion branch -- which returns before that line --
   never runs it and the panel overflows its own clip. That is a theme bug
   and this file does not copy it: the bake always fits. The build log
   records the discrepancy and the numbers on both sides of it. */

import { Texture } from 'pixi.js'
import { backCrop, backOf, canvasSafe, cropSource, type CardPicture } from './cardPictures'
import {
  baselineFor,
  careerLabel,
  css135,
  drawName,
  drawPill,
  dropShadowChain,
  DROP,
  fillGenderGlyph,
  genderColour,
  genderGlyph,
  makeCanvas,
  PILL_ICON,
  pillGap,
  pillHeight,
  pillWidth,
  ratingDisplay,
  ratingValue10,
  rem,
  track,
  type Pill,
} from './plate'
import { gql } from './pluginApi'
import { picsCanvasFilter, picsHidden } from './pics'
import { yearsOld } from './age'
import { sizedPicture } from './svgSize'
import type { CardConfig } from './settings'
import { rgba, type RGB, type Tier } from './tiers'

/* ── the seal ────────────────────────────────────────────────────────────
   The back has its own tier palette. `16_playing_card.css` declares
   `--seal`, `--tier-frame`, `--tier-glow` and `--tier-holo` per
   `.refract-cb-tier-*`, and those colours are NOT `tiers.ts`'s: the front's
   bronze is 215,148,92 and the back's is 205,127,50. Three knobs scale how
   lavish the face is, bronze matte through perfect animated. */
export interface Seal {
  c: RGB
  frame: number
  glow: number
  holo: number
}

const SEALS: Record<string, Seal> = {
  bronze: { c: [205, 127, 50], frame: 0.2, glow: 0.1, holo: 0 },
  silver: { c: [216, 219, 226], frame: 0.32, glow: 0.18, holo: 0 },
  gold: { c: [245, 197, 66], frame: 0.46, glow: 0.32, holo: 0.22 },
  diamond: { c: [185, 242, 255], frame: 0.58, glow: 0.46, holo: 0.45 },
  legendary: { c: [208, 139, 255], frame: 0.64, glow: 0.52, holo: 0.58 },
  /* Perfect is accent-INDEPENDENT, matching the front frame: a platinum
     core, with the rainbow numeral and holo carrying the colour. */
  perfect: { c: [255, 255, 255], frame: 0.8, glow: 0.62, holo: 0.95 },
}

export function sealFor(tier: Tier | null, cfg: CardConfig, accent: RGB): Seal {
  if (tier && cfg.tiers) {
    const s = SEALS[tier.name]
    if (s) return s
  }
  /* `.refract-cb`'s own block: the accent, at the middle settings. */
  return { c: accent, frame: 0.32, glow: 0.28, holo: 0 }
}

/* ── what the user configured ────────────────────────────────────────────
   The same two sources `settings.ts` documents: a body class where refract.js
   publishes one, and the storage key where it does not. The back's element
   switches ARE body classes; its slot list, its look and its label set are
   storage keys with no class, exactly like the front's `refract.pcPills`. */

const STYLE_KEY = 'refract.cbStyle'
const FOOT_KEY = 'refract.cbFoot'
/* The gallery look's own keys. Three of the six have a body class and are
   read off the body instead, per settings.ts's rule; these three do not.
   `refract.cbPills` is the strip's slot list, parsed refract.js's way (an
   unknown key dropped, a repeat dropped, capped at six because seven pills
   wrap to a second row and the strip stops reading as a strip). */
const PILLS_KEY = 'refract.cbPills'
const PILLS_MAX = 6
const PILLS_DEFAULT: FootKey[] = ['rating', 'height', 'career', 'scenes']
const TRAY_PHOTOS_KEY = 'refract.cbTrayPhotos'
const TRAY_ROWS_KEY = 'refract.cbTrayRows'
/* Where the rating is drawn on the gallery face: a pill in the strip, or a
   3px meter along the bottom edge. `refract.js` migrates the retired "sash"
   value onto the pill, and so does this. */
const RATING_DISP_KEY = 'refract.cbRating'
/* refract.js holds the explicit label set back from release outright:
   `REFRACT_CARDBACK_EXPLICIT_ENABLED` is false and `isCardBackExplicit()`
   returns false whatever the key says (and since 87a9439 no control writes
   the key either). So the second label set exists here for the day the
   feature ships, and the reader below is gated the same way,
   because a canvas card wearing labels the DOM card cannot is not parity. */
const EXPLICIT_ENABLED = false
const EXPLICIT_KEY = 'refract.cardBackExplicit'

export type FootKey =
  | 'rating'
  | 'age'
  | 'height'
  | 'career'
  | 'measure'
  | 'weight'
  | 'o'
  | 'scenes'

/* refract.js's BACK_STATS, in its order, with the footer's own shortening of
   three of them (refractFootLabel). "Meas" rather than "Stats" because the
   footer cell is narrower than a pill and reads as a caption. */
const FOOT_LABEL: Record<FootKey, string> = {
  rating: 'Rating',
  age: 'Age',
  height: 'Height',
  career: 'Career',
  measure: 'Meas',
  weight: 'Weight',
  /* `scenes` and `o` come from the label SET, not from here:
     refractFootLabel returns `L.scenes` and `L.o`, which is why the shipped
     footer reads "O-Count" and the catalogue's pill reads "O Count". */
  o: 'O-Count',
  scenes: 'Scenes',
}

function footLabel(key: FootKey, labels: Labels): string {
  if (key === 'scenes') return labels.scenes
  if (key === 'o') return labels.o
  return FOOT_LABEL[key]
}
const FOOT_DEFAULT: FootKey[] = ['scenes', 'o', 'measure', 'height', 'weight', 'career']
const FOOT_MAX = 6

function isFootKey(k: string): k is FootKey {
  return Object.prototype.hasOwnProperty.call(FOOT_LABEL, k)
}

function ls(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function bodyHas(cls: string): boolean {
  try {
    return !!document.body && document.body.classList.contains(cls)
  } catch {
    return false
  }
}

export interface BackConfig {
  /** what is stored; `effectiveStyle` decides what is drawn */
  style: 'dossier' | 'gallery'
  foot: FootKey[]
  /** the explicit label set (refract.cbExplicit) */
  explicit: boolean
  hideHead: boolean
  hideHero: boolean
  hideMedia: boolean
  hideFoot: boolean
  /** refract-pc-hide-back: no flip tab and no back at all */
  hideBack: boolean
  /* ── the gallery look ────────────────────────────────────────────────
     The dossier's five panels are one set of switches and the gallery's
     three elements are another; refract.js keeps them apart in CARD_ELEMS
     with `dossier: true` and `gallery: true`, and so does this. */
  /** the gallery strip's slot list, in the order it asks for */
  pills: FootKey[]
  /** refract-cb-tray-off: the media tray, which is why the face exists */
  tray: boolean
  trayPhotos: boolean
  /** two rows of three, or one */
  trayRows: 1 | 2
  ratingDisp: 'pill' | 'edge'
  /** refract-mb-hide-tier: the back's own copy of the tier sash */
  hideMbTier: boolean
  /** refract-mb-hide-name: the back's own copy of the name banner */
  hideMbName: boolean
  /** refract-mb-hide-stats: the back's stat strip */
  hideMbStats: boolean
}

export function readBackConfig(): BackConfig {
  const raw = ls(FOOT_KEY)
  let foot: FootKey[]
  if (raw == null) foot = FOOT_DEFAULT.slice()
  else {
    foot = []
    for (const part of String(raw).split(',')) {
      const k = part.trim()
      if (k && isFootKey(k) && foot.indexOf(k) === -1) foot.push(k)
    }
    foot = foot.slice(0, FOOT_MAX)
  }
  const rawPills = ls(PILLS_KEY)
  let pills: FootKey[]
  if (rawPills == null) pills = PILLS_DEFAULT.slice()
  else {
    pills = []
    for (const part of String(rawPills).split(',')) {
      const k = part.trim()
      if (k && isFootKey(k) && pills.indexOf(k) === -1) pills.push(k)
    }
    pills = pills.slice(0, PILLS_MAX)
  }
  const stored = ls(STYLE_KEY)
  return {
    style: stored === 'gallery' ? 'gallery' : 'dossier',
    foot,
    explicit: EXPLICIT_ENABLED && ls(EXPLICIT_KEY) === '1',
    hideHead: bodyHas('refract-cb-hide-head'),
    hideHero: bodyHas('refract-cb-hide-hero'),
    hideMedia: bodyHas('refract-cb-hide-media'),
    hideFoot: bodyHas('refract-cb-hide-foot'),
    hideBack: bodyHas('refract-pc-hide-back'),
    pills,
    /* The tray is on unless turned off, and the class refract.js writes for
       it says so the other way round. */
    tray: !bodyHas('refract-cb-tray-off'),
    trayPhotos: ls(TRAY_PHOTOS_KEY) !== '0',
    trayRows: ls(TRAY_ROWS_KEY) === '1' ? 1 : 2,
    ratingDisp: ls(RATING_DISP_KEY) === 'edge' ? 'edge' : 'pill',
    hideMbTier: bodyHas('refract-mb-hide-tier'),
    hideMbName: bodyHas('refract-mb-hide-name'),
    hideMbStats: bodyHas('refract-mb-hide-stats'),
  }
}

export function backSignature(b: BackConfig): string {
  return (
    [
      b.style[0],
      b.explicit ? 'x' : '-',
      b.hideHead ? 'H' : '-',
      b.hideHero ? 'E' : '-',
      b.hideMedia ? 'M' : '-',
      b.hideFoot ? 'F' : '-',
    ]
      .join('')
      .concat('|', b.foot.join(','))
      /* Appended, never inserted: the six leading positions and the foot
         list are quoted in the grid-back build log, so a reader comparing
         signatures across it still can. */
      .concat(
        '|',
        b.pills.join(','),
        '|',
        b.tray ? 't' : '-',
        b.trayPhotos ? 'p' : '-',
        String(b.trayRows),
        b.ratingDisp[0],
        b.hideMbTier ? 'T' : '-',
        b.hideMbName ? 'N' : '-',
        b.hideMbStats ? 'S' : '-',
      )
  )
}

/* ── does the library have category ratings ──────────────────────────────
   The dossier's body IS the category ratings, so on a library with none
   refract.js hands every card to the gallery builder instead. One cheap
   query, cached for the life of the page, asked exactly the way refract.js
   asks it: a regex against the shape `REFRACT_CATEGORY_RE` accepts, not a
   name that merely contains a colon (a library whose first such tag is
   "Ratio: 4:3" would otherwise answer no).

   OPTIMISTIC, like the theme's: yes until proven otherwise, because a first
   flip drawing the dossier is the common case. The `false` answer arrives as
   a callback so a card already flipped can drop its face. */
let hasCats: boolean | null = null
let catsSettled = false
const catsWaiting: ((v: boolean) => void)[] = []

export function libraryHasCategories(onSettled?: (v: boolean) => void): boolean {
  if (onSettled) {
    if (catsSettled) onSettled(hasCats === true)
    else catsWaiting.push(onSettled)
  }
  if (hasCats !== null) return hasCats
  hasCats = true
  const settle = (v: boolean): void => {
    hasCats = v
    catsSettled = true
    const ls2 = catsWaiting.splice(0)
    for (const fn of ls2) {
      try {
        fn(v)
      } catch {
        /* one bad listener is not the others' problem */
      }
    }
  }
  void gql<{ findTags?: { tags?: { id: string; name: string }[] } }>(
    'query { findTags(filter: { per_page: 1 }, tag_filter: { name: { value: ":\\\\s*[0-5]$", modifier: MATCHES_REGEX } })' +
      ' { tags { id name } } }',
  )
    .then((d) => {
      const tags = d.findTags?.tags ?? []
      settle(tags.some((t) => CATEGORY_RE.test(t.name || '')))
    })
    .catch(() => settle(true))
  return hasCats
}

export function effectiveBackStyle(b: BackConfig): 'dossier' | 'gallery' {
  return b.style === 'dossier' && libraryHasCategories() ? 'dossier' : 'gallery'
}

/* ── the category order ──────────────────────────────────────────────────
   advanced-rating stores its performer criteria as an ordered id list in its
   own plugin config with display names beside it, so the card-back rows sit
   in the order the plugin shows them, including any reordering the user did.
   Read once; the plugin's own default order until it lands. */
const CATEGORY_RE = /^(.+?)\s*:\s*([0-5])$/
const AR_DEFAULT_NAMES: Record<string, string> = {
  face: 'Face',
  breasts: 'Breasts',
  ass: 'Ass',
  body: 'Body Overall',
  genitals: 'Genitals',
  technique: 'Technique',
  energy: 'Energy & Presence',
  sluttiness: 'Sluttiness',
}
let catOrder: string[] = [
  'face',
  'breasts',
  'ass',
  'body overall',
  'genitals',
  'technique',
  'energy & presence',
  'sluttiness',
]
let catOrderAsked = false

export function loadCategoryOrder(onReady: () => void): void {
  if (catOrderAsked) return
  catOrderAsked = true
  void gql<{ configuration?: { plugins?: Record<string, Record<string, string>> } }>(
    'query { configuration { plugins } }',
  )
    .then((d) => {
      const cfg = d.configuration?.plugins?.advancedRating
      const raw = cfg?.performer_criteria_ids
      if (typeof raw !== 'string' || !raw.trim()) return
      const order = raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((id) => String(cfg?.['performer_name_' + id] || AR_DEFAULT_NAMES[id] || id).toLowerCase())
      if (order.length) {
        catOrder = order
        onReady()
      }
    })
    .catch(() => {
      /* the default order is a good default order */
    })
}

/* ── the query ───────────────────────────────────────────────────────────
   refract.js's own flip query, character for character in what it asks for,
   because the back is the same face drawn on another surface and a second
   field list is a second thing to keep in step. One request per card, fired
   when the card is first turned over, exactly as the theme fires it.

   `custom_fields` landed in Stash 0.28. Before that the whole query was
   rejected for naming it, so the narrow form is tried once and remembered. */
let withCustomFields = true

function flipQuery(full: boolean): string {
  return (
    'query RefractGridFlip($id: ID!) {' +
    '  findPerformer(id: $id) { id rating100 favorite o_counter scene_count measurements height_cm weight career_length birthdate death_date' +
    (full ? ' custom_fields' : '') +
    ' tags { id name } }' +
    '  findScenes(scene_filter: { performers: { value: [$id], modifier: INCLUDES } }, filter: { per_page: 9, sort: "rating", direction: DESC }) { count scenes { id title rating100 paths { screenshot } } }' +
    '  findImages(image_filter: { performers: { value: [$id], modifier: INCLUDES } }, filter: { per_page: 9, sort: "rating", direction: DESC }) { count images { id paths { thumbnail } } }' +
    '}'
  )
}

export interface BackPerformer {
  id: string
  rating100?: number | null
  favorite?: boolean | null
  o_counter?: number | null
  scene_count?: number | null
  measurements?: string | null
  height_cm?: number | null
  weight?: number | null
  career_length?: string | null
  birthdate?: string | null
  death_date?: string | null
  custom_fields?: Record<string, unknown> | null
  tags?: { id: string; name: string }[] | null
}

export interface BackData {
  performer: BackPerformer | null
  scenes: { id: string; title?: string | null; rating100?: number | null; screenshot: string | null }[]
  images: { id: string; thumbnail: string | null }[]
  /* The LIBRARY totals, not the tray's own count: the gallery tray shows a
     sample of six and its heading says how much they were drawn from, which
     is the part that means something. The query already asked for both. */
  sceneCount: number
  imageCount: number
}

interface FlipResponse {
  findPerformer?: BackPerformer | null
  findScenes?: { count?: number; scenes?: { id: string; title?: string | null; rating100?: number | null; paths?: { screenshot?: string | null } }[] }
  findImages?: { count?: number; images?: { id: string; paths?: { thumbnail?: string | null } }[] }
}

const dataCache = new Map<string, BackData>()
const dataPending = new Map<string, Promise<BackData>>()

export function cachedBack(id: string): BackData | undefined {
  return dataCache.get(id)
}

export function fetchBack(id: string): Promise<BackData> {
  const hit = dataCache.get(id)
  if (hit) return Promise.resolve(hit)
  const flight = dataPending.get(id)
  if (flight) return flight
  const run = (full: boolean): Promise<BackData> =>
    gql<FlipResponse>(flipQuery(full), { id }).then((d) => ({
      performer: d.findPerformer ?? null,
      scenes: (d.findScenes?.scenes ?? []).map((s) => ({
        id: s.id,
        title: s.title,
        rating100: s.rating100,
        screenshot: s.paths?.screenshot ?? null,
      })),
      images: (d.findImages?.images ?? []).map((i) => ({
        id: i.id,
        thumbnail: i.paths?.thumbnail ?? null,
      })),
      sceneCount: d.findScenes?.count ?? 0,
      imageCount: d.findImages?.count ?? 0,
    }))
  const p = run(withCustomFields)
    .catch((e: unknown) => {
      if (!withCustomFields) throw e
      withCustomFields = false
      return run(false)
    })
    .then((d) => {
      dataCache.set(id, d)
      dataPending.delete(id)
      return d
    })
    .catch((e: unknown) => {
      dataPending.delete(id)
      throw e
    })
  dataPending.set(id, p)
  return p
}

/* ── the pictures ────────────────────────────────────────────────────────
   The back paints the same photograph twice: a mirrored, blurred wash behind
   everything, and the portrait cell in the hero row. `refractBackImageUrl`
   answers WHICH picture for both, from one resolver, and this is that
   resolver: an explicit per-performer override beats the global rule, then
   the global rule (portrait, a top scene still, or a top library photo),
   then the portrait, which is the one picture that always exists. */
const BACK_SRC_KEY = 'refract.cbSrc'

/* The override is `refract_back`, a JSON string (or an object) in the
   performer's own `custom_fields`, so it lives in the library database
   rather than in this browser. refract.js stores the path host-relative on
   purpose: Stash builds `paths.*` from the REQUEST host, so an override
   saved on localhost would otherwise break for the same library reached
   over a domain. It is read in `cardPictures.ts`, with the back's own crop
   and whatever the card-pictures sheet has announced since the props were
   fetched. */
export function backImageUrl(portrait: string, d: BackData | null, id?: string | number | null): string {
  const over = backOf(id ?? d?.performer?.id ?? null, d?.performer?.custom_fields)?.path
  /* A picked picture that would not load (a link whose site refuses to
     share it with a canvas, or one that is gone) gives way to the rule. */
  if (over && pics.get(over) !== null) return over
  /* refract.js's own default is the top SCENE, not the portrait: only
     "portrait" and "photo" are read out of the key and everything else,
     including an unset key, means "scene". */
  const stored = ls(BACK_SRC_KEY)
  const src = stored === 'portrait' || stored === 'photo' ? stored : 'scene'
  if (src === 'scene' && d?.scenes[0]?.screenshot) return d.scenes[0].screenshot
  if (src === 'photo' && d?.images[0]?.thumbnail) return d.images[0].thumbnail
  /* Asked for a scene by a performer with none, or a photo from an empty
     library: the portrait, which is the one picture that always exists. */
  return portrait
}

/* Up to three: the top scene (labelled and rated), then the top library
   photos, then any remaining scene stills. */
export interface MediaItem {
  url: string
  href: string
  tag?: string
  rate?: number | null
}

export function mediaFor(d: BackData | null, labels: Labels): MediaItem[] {
  const out: MediaItem[] = []
  if (!d) return out
  const top = d.scenes[0]
  if (top?.screenshot) {
    out.push({ url: top.screenshot, href: '/scenes/' + top.id, tag: labels.topscene, rate: top.rating100 })
  }
  for (const im of d.images) {
    if (out.length >= 3) break
    if (im.thumbnail) out.push({ url: im.thumbnail, href: '/images/' + im.id })
  }
  for (const sc of d.scenes.slice(1)) {
    if (out.length >= 3) break
    if (sc.screenshot) out.push({ url: sc.screenshot, href: '/scenes/' + sc.id })
  }
  return out
}

/* A decoded picture, or a decode already under way. A plate bake is
   synchronous and cannot await anything, so the same contract `flags.ts`
   uses: return what is in hand, start what is not, call back once. */
const pics = new Map<string, HTMLImageElement | null>()
const picPending = new Set<string>()

export function picture(url: string | null | undefined, onReady: () => void): HTMLImageElement | null {
  if (!url) return null
  const have = pics.get(url)
  if (have !== undefined) return have
  if (picPending.has(url)) return null
  picPending.add(url)
  const img = new Image()
  img.decoding = 'async'
  /* An SVG with only a viewBox (Stash's default silhouette) is kept as a
     sized copy, or Firefox draws it squeezed and the back's crop reads it
     at the wrong size: svgSize.ts. */
  img.onload = () =>
    sizedPicture(img, url, (pic) => {
      picPending.delete(url)
      pics.set(url, pic)
      onReady()
    })
  img.onerror = () => {
    picPending.delete(url)
    pics.set(url, null)
    /* told too, so a back whose own picture will not come can draw the
       one the default rule gives it (`backImageUrl`) */
    onReady()
  }
  canvasSafe(img, url)
  img.src = url
  return null
}

/* ── the words ───────────────────────────────────────────────────────────
   Two label sets, exactly refract.js's. */
export interface Labels {
  score: string
  assets: string
  scenes: string
  o: string
  topscene: string
  empty: string
}

export function labelsFor(explicit: boolean): Labels {
  return explicit
    ? {
        score: 'Slut Score',
        assets: 'Assets',
        scenes: 'On-Cam Fucks',
        o: 'Loads',
        topscene: 'Best Fuck',
        empty: 'No assets rated yet',
      }
    : {
        score: 'Rating',
        assets: 'Ratings',
        scenes: 'Scenes',
        o: 'O-Count',
        topscene: 'Top Scene',
        empty: 'No category ratings yet',
      }
}

/* Career span in whole years, parsed from the free-text career_length
   ("2014 -", "2014-2020"). Open-ended ranges count up to now; a non-year
   string passes through if it is short enough to fit a cell. */
function careerYears(cl: string | null | undefined): string {
  if (!cl) return ''
  const s = String(cl).replace(/\s+/g, ' ').trim()
  const ys = s.match(/\d{4}/g)
  if (ys && ys.length) {
    const start = parseInt(ys[0], 10)
    const end = ys.length > 1 ? parseInt(ys[1], 10) : new Date().getFullYear()
    let span = end - start
    if (span < 0) span = 0
    return span + (span === 1 ? ' yr' : ' yrs')
  }
  return s.length <= 12 ? s : ''
}

/* The shared rule, as the text a pill or a foot cell takes: '' for none. */
function ageFrom(p: BackPerformer): string {
  const a = yearsOld(p.birthdate, p.death_date)
  return a != null ? String(a) : ''
}

function footValue(p: BackPerformer | null, key: FootKey): string {
  if (!p) return ''
  switch (key) {
    case 'scenes':
      return p.scene_count != null ? String(p.scene_count) : ''
    case 'o':
      return p.o_counter != null && p.o_counter > 0 ? String(p.o_counter) : ''
    case 'measure':
      return p.measurements || ''
    case 'height':
      return p.height_cm ? p.height_cm + 'cm' : ''
    case 'weight':
      return p.weight ? p.weight + 'kg' : ''
    case 'career':
      return careerYears(p.career_length)
    case 'age':
      return ageFrom(p)
    case 'rating':
      return p.rating100 != null ? String(Math.round((p.rating100 / 10) * 10) / 10) : ''
    default:
      return ''
  }
}

/* ── geometry, all measured ──────────────────────────────────────────────
   Read off the live back at 1440 and 390. Everything here is an absolute
   px: the dossier is a fixed panel and only the assets body flexes, which
   is why a 273px card and a 171px one differ by which rows fit rather than
   by type size. */
const CARD_BORDER = 1
const CB_RADIUS = 16
const CB_PAD = 11
const CB_GAP = 7

/* head */
const NAME_SIZES = [1.34, 1.18, 1.04, 0.92] /* rem, refractFitDossierCats */
const NAME_LINE = 1.05
const NAME_TRACK = 0.01 /* em */
/* `.refract-cb-name` carries `padding: .35em .3em` with an equal negative
   margin, so its box grows for the glow and its position does not move: the
   pair cancels and there is nothing here to port. */
const GENDER_SLOT = 1.18 /* rem */
const TITLE_GAP = 6
const HEAD_GAP = 10
const CHIP_SIZE = 0.6 /* rem */
const CHIP_LINE = 1.5
const CHIP_TRACK = 0.16 /* em */
const CHIP_PAD_X = 11
const CHIP_PAD_Y = 4

/* hero */
const HERO_GAP = 9
const PORTRAIT_W = 60
const PORTRAIT_RADIUS = 9
const SCORE_RADIUS = 10
const SCORE_PAD_Y = 7
const NUM_SIZE = 2.7 /* rem */
const NUM_LINE = 0.9
const NUM_TRACK = -0.02 /* em */
const SLBL_SIZE = 0.48 /* rem */
const SLBL_LINE = 1.5
const SLBL_TRACK = 0.26 /* em */
const SLBL_GAP = 7
const SLBL_RULE = 16
const SLBL_MT = 4
const FAV_SIZE = 0.8 /* rem, --fs-sm */
const FAV_TOP = 6
const FAV_RIGHT = 8

/* assets */
const AS_RADIUS = 8
const AS_PAD_X = 10
const AS_PAD_TOP = 7
const AS_PAD_BOT = 8
const AH_SIZE = 0.54 /* rem */
const AH_LINE = 1.5
const AH_TRACK = 0.18 /* em */
const AH_PAD_BOT = 4
const AH_MARGIN_BOT = 5
const ROW_GAP = 9
const ROW_H = 16.8 /* the value's own line box, --fs-sm * 1.5 */
const NAME_COL = 0.42 /* flex 0 0 42% */
const ROW_INNER_GAP = 10
const CAT_NAME_SIZE = 0.72 /* rem, --fs-xs */
const CAT_NAME_LINE = 1.5
const SEG_H = 9
const SEG_GAP = 3
const SEG_RADIUS = 2
const VAL_SIZE = 0.8 /* rem, --fs-sm */
const VAL_MIN = 0.7 /* em */
const GRID_PAD_RIGHT = 3
const MORE_SIZE = 0.58 /* rem */
const MORE_LINE = 1.5
const MORE_TRACK = 0.1 /* em */
const MORE_PAD_TOP = 2
const EMPTY_SIZE = 0.72 /* rem */
const EMPTY_LINE = 1.5

/* media */
const MEDIA_H = 56
const MEDIA_GAP = 6
const MEDIA_RADIUS = 7
const TAG_SIZE = 0.36 /* rem */
const TAG_TRACK = 0.1 /* em */
const RATE_SIZE = 0.44 /* rem */
const RATE_LINE = 1.5
const CHIP_INSET = 4
const MINI_PAD_X = 4
const MINI_PAD_Y = 1
const MINI_RADIUS = 3

/* foot */
const FOOT_PAD_TOP = 7
const FOOT_ROW_GAP = 5
const FOOT_COL_GAP = 14
const FOOT_LBL_SIZE = 0.54 /* rem */
const FOOT_VAL_SIZE = 0.8 /* rem, --fs-sm */
const FOOT_VAL_LINE = 1.5
const FOOT_GAP = 4
const FOOT_TRACK = 0.06 /* em, --track-label */

const SEG_ON: Record<number, RGB> = {
  1: [229, 72, 77],
  2: [240, 136, 62],
  3: [245, 197, 66],
  4: [155, 214, 74],
  5: [74, 222, 128],
}

/* ── the hit shapes the back reports ─────────────────────────────────────
   The three media thumbnails are real links on the DOM card, and a canvas
   picture cannot be clicked. Same contract as `PlateHit`. */
export interface BackHit {
  key: string
  href: string
  label: string
  x: number
  y: number
  w: number
  h: number
}

export interface BackSubject {
  id: string
  name: string
  gender?: string | null
  /* The gallery back's banner is a CLONE of the front's, qualifier and all:
     two performers with the same name are otherwise the same card on either
     face. */
  disambiguation?: string | null
}

function font(weight: number, px: number, face: string): string {
  return weight + ' ' + px + 'px ' + face
}

const SANS = '"Albert Sans", system-ui, sans-serif'
const DISPLAY = '"Concert One", "Segoe UI", system-ui, sans-serif'

/* A `text-shadow` LIST IS NOT A `filter` CHAIN, AND NEITHER IS FIVE FILLS.

   Each layer of a text-shadow is cast by the bare glyphs and painted behind
   them, so the layers do not compose the way a filter's do -- but drawing the
   text once per layer paints the glyph once per layer as well, and five
   antialiased fills of the same word are a heavier word. Measured on the
   dossier's name at 1440: the band came out 5.52 levels over the theme's and
   2.5 points of ink over it.

   So each layer is cast with the glyph itself pushed off the surface and the
   shadow offset brought back by the same amount, which lands the shadow and
   nothing else; the glyph is then painted once, on top, as the CSS paints
   it. */
const OFFSCREEN = 4000

function textShadows(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  layers: [string, number, number][],
  fill: string,
): void {
  ctx.save()
  for (const [colour, blur, oy] of layers) {
    ctx.shadowColor = colour
    ctx.shadowBlur = blur
    ctx.shadowOffsetX = OFFSCREEN
    ctx.shadowOffsetY = oy
    ctx.fillStyle = fill
    ctx.fillText(text, x - OFFSCREEN, y)
  }
  ctx.restore()
  ctx.save()
  ctx.fillStyle = fill
  ctx.fillText(text, x, y)
  ctx.restore()
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text
  const dots = '…'
  let lo = 0
  let hi = text.length
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (ctx.measureText(text.slice(0, mid) + dots).width <= maxW) lo = mid
    else hi = mid - 1
  }
  return lo > 0 ? text.slice(0, lo) + dots : dots
}

/* THE SUB-PATH AND THE PATH ARE TWO FUNCTIONS, AND THEY HAVE TO BE.

   A rounded rect that begins with `beginPath` cannot be the second shape of
   a compound evenodd path: it throws the first shape away. `insetShadow`
   built exactly that -- an outer rect, then this -- and the fill it produced
   was the rounded rect, solid black, over the whole face. Measured: the
   wash, the frost and every translucent panel over them came out at a mean
   luminance of 16 against the theme's 55, and the recipe itself was innocent
   (drawn on its own it matched the DOM's element to 0.42 of a level). */
function rrPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.moveTo(x + rad, y)
  ctx.arcTo(x + w, y, x + w, y + h, rad)
  ctx.arcTo(x + w, y + h, x, y + h, rad)
  ctx.arcTo(x, y + h, x, y, rad)
  ctx.arcTo(x, y, x + w, y, rad)
  ctx.closePath()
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
  rrPath(ctx, x, y, w, h, r)
}

/* An `inset` box-shadow, on a surface that has none: clip to the shape, then
   cast a shadow from everything OUTSIDE it, so the blur bleeds inward. The
   flag chip in `plate.ts` uses the same evenodd trick the other way round. */
function insetShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  colour: string,
  blur: number,
  spread: number,
): void {
  ctx.save()
  rr(ctx, x, y, w, h, r)
  ctx.clip()
  ctx.beginPath()
  ctx.rect(x - 400, y - 400, w + 800, h + 800)
  rrPath(ctx, x - spread, y - spread, w + spread * 2, h + spread * 2, r + spread)
  ctx.shadowColor = colour
  ctx.shadowBlur = blur
  ctx.fillStyle = '#000000'
  ctx.fill('evenodd')
  ctx.restore()
}

/* An inner RING of a given width: `inset 0 0 0 Npx colour`, which is a solid
   band N wide against the inside of the shape and nothing else. */
function innerRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  colour: string,
  width: number,
): void {
  ctx.save()
  rr(ctx, x, y, w, h, r)
  ctx.clip()
  ctx.strokeStyle = colour
  ctx.lineWidth = width * 2
  rr(ctx, x, y, w, h, r)
  ctx.stroke()
  ctx.restore()
}

/* A pill or panel drawn the way the CSS draws it: a fill, an outer glow
   chain cast by the shape, then a 1px border stroked on the shape's own
   midline. Returns nothing; every caller draws its own contents after. */
function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  opts: {
    fill?: string | CanvasGradient
    border?: string
    shadows?: [string, number, number][]
  },
): void {
  if (opts.shadows?.length) {
    /* AN OUTER BOX-SHADOW IS CLIPPED OUT OF ITS OWN SHAPE.

       The caster has to be opaque or the shadow is not the colour it says,
       but painting an opaque black shape and then a translucent fill over it
       turns a glass panel into a black one -- which is what the score banner
       and the media stills came out as. So the caster is clipped away: the
       shape's own area is excluded before it is filled, exactly as the CSS
       spec clips an outer shadow to outside the border box. */
    ctx.save()
    ctx.beginPath()
    ctx.rect(x - 400, y - 400, w + 800, h + 800)
    rrPath(ctx, x, y, w, h, r)
    ctx.clip('evenodd')
    for (const [colour, blur, oy] of opts.shadows) {
      ctx.shadowColor = colour
      ctx.shadowBlur = blur
      ctx.shadowOffsetY = oy
      ctx.fillStyle = 'rgba(0,0,0,1)'
      rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r)
      ctx.fill()
    }
    ctx.restore()
  }
  if (opts.fill) {
    ctx.save()
    ctx.fillStyle = opts.fill
    rr(ctx, x, y, w, h, r)
    ctx.fill()
    ctx.restore()
  }
  if (opts.border) {
    ctx.save()
    ctx.strokeStyle = opts.border
    ctx.lineWidth = 1
    rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r)
    ctx.stroke()
    ctx.restore()
  }
}

/* A card picture: exactly its stored crop when it has one that was cut from
   this very picture (cover-fitted and centred when the box is not 2:3),
   otherwise `cover` at the anchor, as it was always drawn. */
function drawPicture(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  pic: CardPicture | null,
  x: number,
  y: number,
  w: number,
  h: number,
  px: number,
  py: number,
): void {
  const src = cropSource(pic, img.naturalWidth, img.naturalHeight, w / h)
  picDraw(ctx, x, y, w, h, () => {
    if (src) ctx.drawImage(img, src[0], src[1], src[2], src[3], x, y, w, h)
    else coverRaw(ctx, img, x, y, w, h, px, py)
  })
}

/* A picture on the back, the way the page allows (pics.ts): not at all
   under Image Blackout, blurred inside its own box under SFW Switch. A back
   is baked again when that changes. Not on a mirrored surface (the wash's
   scratch): Chrome draws nothing for a filtered draw there, and the wash
   is blurred on its way to the card anyway. */
function picDraw(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, draw: () => void): void {
  if (picsHidden()) return
  const t = ctx.getTransform()
  const f = t.a > 0 ? picsCanvasFilter(Math.hypot(t.a, t.b)) : 'none'
  if (f === 'none') {
    draw()
    return
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.filter = f
  draw()
  ctx.restore()
}

/* `cover`, at a background-position given as two percentages. */
function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  px: number,
  py: number,
): void {
  picDraw(ctx, x, y, w, h, () => coverRaw(ctx, img, x, y, w, h, px, py))
}

function coverRaw(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  px: number,
  py: number,
): void {
  const iw = img.naturalWidth
  const ih = img.naturalHeight
  if (!iw || !ih) return
  const s = Math.max(w / iw, h / ih)
  const dw = iw * s
  const dh = ih * s
  ctx.drawImage(img, x + (w - dw) * px, y + (h - dh) * py, dw, dh)
}

export interface BackFace {
  texture: Texture
  hits: BackHit[]
}

export interface BakeBackOptions {
  subject: BackSubject
  tier: Tier | null
  cfg: CardConfig
  back: BackConfig
  accent: RGB
  w: number
  h: number
  /** the front's own thumbnail url, the picture that always exists */
  portrait: string | null
  /** null until the query lands; 'error' when it refused */
  data: BackData | null | 'error'
  /** the card's face anchor, as `object-position` percentages */
  anchor: [number, number]
  onPictureReady: () => void
}


/* == THE GALLERY FACE =====================================================
   THE FRONT'S OWN SHELL AROUND A TRAY. Every number below was read off the
   live DOM back at 1440 and at 390, not out of the stylesheet.

   THE GEOMETRY IS IN TWO UNITS AND THEY ARE NOT INTERCHANGEABLE. The tray,
   the scrims, the edge meter and the strip's placement are `cqw` against
   `.refract-mirror-back`'s own inline size, which is the card less its 1px
   border, so they scale with the zoom slider. The banner and the stat pills
   are `rem` and the badge ladder, because they are the FRONT's components
   and the front sizes them that way.

   THE STRIP'S OWN STYLESHEET ASKS FOR `gap: 2.6cqw` AND LOSES. Measured on
   the live back, the gap between two of its pills is 5.60px at scale 1 and
   3.92 at 0.7, which is the front's `0.4rem` times the badge scale in both
   cases; the more specific front rule wins. The two strips are one
   component and one gap, which is `pillGap`.

   WHAT IS NOT DRAWN HERE. The tier sash is the FRONT's own element, cloned
   into the back on the DOM card. On the canvas the frame and the sash are
   one texture, so the renderer keeps the sashed overlay while a gallery
   back is showing rather than swapping to the sashless one the dossier
   wants. And the tray's cells are SPANS on the DOM card, not anchors, so
   this face reports no hits at all: a flipped gallery card has exactly one
   target, the flip tab, which is what the DOM card has. */

/* cqw, against the back's own inline size */
const G_INSET = 3.5
const G_SCRIM_TOP = 33.7
const G_SCRIM_BOT = 40
const G_TRAY_BOTTOM = 25.3
const G_TRAY_PAD = 2.8
const G_TRAY_RADIUS = 3.5
const G_TRAY_BORDER = 0.35
const G_TRAY_GAP = 2.1
const G_TITLE_SIZE = 3
const G_TITLE_TRACK = 0.18 /* em */
const G_COUNT_SIZE = 2.8
const G_COUNT_TRACK = 0.06 /* em, --track-label */
const G_CELL_H = 14.7
const G_CELL_H_THIN = 17
const G_CELL_RADIUS = 2.1
const G_CELL_BORDER = 0.35
const G_TAG_SIZE = 2.6
const G_TAG_TRACK = 0.1 /* em, --track-eyebrow */
const G_TAG_LEFT = 1.4
const G_TAG_BOTTOM = 0.9
const G_SHADOW_Y = 0.35
const G_SHADOW_BLUR = 1
const G_STRIP_BOTTOM = 4.9
const G_EDGE_H = 1.05
const G_LINE = 1.5

/* refract.js's own three steps for this strip, which are not the front's
   five: the back drops trailing pills rather than shrinking past 0.7. */
const GALLERY_STEPS = [1, 0.85, 0.7]

/* THE PILL'S OWN BOX, FROM THE CSS RATHER THAN FROM ONE MEASUREMENT OF IT.

   `.stash-perf-stats > *` is `padding: 5.6px 9.8px 6.3px` with a 2px border
   and two rows -- an 8.4px eyebrow, a 2.24px row gap and a 15.4px value,
   each at `line-height: 1` -- and the padding and the type scale with the
   badge while the border does not. So a pill is `37.94 * scale + 4` tall,
   which reproduces the live back at every step of its ladder: 41.94
   measured at scale 1, 36.22 at 0.85 and 30.53 at 0.7, against 41.94, 36.25
   and 30.56 here.

   The front used to disagree: `plate.ts`'s `PILL_H` was 42.6 multiplied by the
   scale, the same number at 0.85 and 0.66px out at 1, which grid-back recorded
   and could not fix from here. It is fixed, and the HEIGHT is now imported from
   it rather than derived a second time, so the two strips cannot drift apart
   again (6.1). The two mid-lines stay here, because they are the back's own
   answer to a question the front solves with a pair of constants taken at 0.85:
   this strip lands on 0.7 and on 1 as often, so it computes them from the box. */
const PILL_PAD_TOP = 5.6
const PILL_LABEL_H = 8.4
const PILL_ROW_GAP = 2.24
const PILL_VALUE_H = 15.4
const PILL_BORDER_W = 2

function pillBox(scale: number): { h: number; labelMid: number; valueMid: number } {
  return {
    h: pillHeight(scale),
    labelMid: PILL_BORDER_W + (PILL_PAD_TOP + PILL_LABEL_H / 2) * scale,
    valueMid:
      PILL_BORDER_W + (PILL_PAD_TOP + PILL_LABEL_H + PILL_ROW_GAP + PILL_VALUE_H / 2) * scale,
  }
}

/* refract.js's BACK_STATS labels. The eight are the front catalogue's first
   eight in the back's own order and the labels are the same words, so the
   two strips differ by WHICH stats they carry rather than by how a stat is
   named. "Stats" rather than "Measurements" because the longer word does
   not fit a pill. */
const PILL_LABEL: Record<FootKey, string> = {
  rating: 'Rating',
  age: 'Age',
  height: 'Height',
  career: 'Career',
  measure: 'Stats',
  weight: 'Weight',
  o: 'O Count',
  scenes: 'Scenes',
}

/* WHAT THE DOM BACK'S PAINT PASS WRITES INTO EACH PILL, which is not what
   the collector footer writes into its cells. Four of the eight differ: the
   strip prints "160 cm" and "55 kg" where the footer prints "160CM" and
   "55KG"; it shows an O count and a scene count of ZERO where the footer
   shows nothing; and its career runs through refract.js's own
   refractCareerLabel rather than the footer's year arithmetic. Read off
   `refractPaintBack`, line for line, rather than assumed to be `footValue`
   with different capitals. */
function galleryValue(
  p: BackPerformer | null,
  key: FootKey,
  cfg: CardConfig,
  ratingDisp: 'pill' | 'edge',
): string | null {
  if (!p) return null
  switch (key) {
    case 'rating':
      /* One of two places the rating can live, so the pill fills only when
         it is the one in force. */
      return ratingDisp === 'pill' ? ratingDisplay(p.rating100, cfg) : null
    case 'age':
      return ageFrom(p) || null
    case 'height':
      return p.height_cm ? p.height_cm + ' cm' : null
    case 'career':
      return careerLabel(p.career_length ?? null)
    case 'measure':
      return p.measurements || null
    case 'weight':
      return p.weight ? p.weight + ' kg' : null
    case 'o':
      return p.o_counter != null ? String(p.o_counter) : null
    case 'scenes':
      return p.scene_count != null ? String(p.scene_count) : null
  }
}

interface TrayCell {
  url: string
  tag: 'SC' | 'PH'
}

/* refract.js's refractPaintTray, in its own order: the top-rated scenes,
   then the top-rated photos INTERLEAVED with them rather than concatenated
   after them, because six scene stills followed by nothing is the same
   filmstrip the front already implies. */
function trayCells(d: BackData | null, b: BackConfig): TrayCell[] {
  if (!d) return []
  let pool: TrayCell[] = []
  for (const sc of d.scenes) if (sc.screenshot) pool.push({ url: sc.screenshot, tag: 'SC' })
  if (b.trayPhotos) {
    const photos: TrayCell[] = []
    for (const im of d.images) if (im.thumbnail) photos.push({ url: im.thumbnail, tag: 'PH' })
    const mixed: TrayCell[] = []
    const n = Math.max(pool.length, photos.length)
    for (let i = 0; i < n; i++) {
      if (pool[i]) mixed.push(pool[i])
      if (photos[i]) mixed.push(photos[i])
    }
    pool = mixed
  }
  return pool.slice(0, b.trayRows === 1 ? 3 : 6)
}

function bakeGalleryBack(o: BakeBackOptions): BackFace {
  const { w, h, cfg, back, accent, tier } = o
  const [cv, ctx] = makeCanvas(w, h)
  const data = o.data === 'error' ? null : o.data
  const p = data?.performer ?? null

  /* The face's own box, which is also the container the `cqw` units resolve
     against: `.refract-card-back` is `inset: 0` inside the card's padding
     box, so it is the card less its 1px border. */
  const bx = CARD_BORDER
  const by = CARD_BORDER
  const bw = w - CARD_BORDER * 2
  const bh = h - CARD_BORDER * 2
  const q = bw / 100

  /* The FRONT's tier palette, which is what the banner, the pills and the
     edge meter all read. Not the dossier's `--seal`: that is a second set of
     colours for a second anatomy, and this face is the front's. */
  const colour: RGB = tier && cfg.tiers ? tier.color : accent
  const bright: RGB = tier && cfg.tiers ? tier.bright : [255, 255, 255]

  ctx.save()
  rr(ctx, bx, by, bw, bh, CB_RADIUS)
  ctx.clip()

  /* -- the picture ------------------------------------------------------
     `.refract-mb-img`: the whole face, `cover`, anchored where the FRONT's
     <img> is anchored, over `#15151a`. No blur and no frost -- on this face
     the picture IS the subject, which is also why lite mode loses nothing
     here. WHICH picture is `backImageUrl`'s answer, the same resolver the
     dossier uses, so a reader who set the back's picture to a top scene
     gets one on either look. */
  ctx.fillStyle = '#15151a'
  ctx.fillRect(bx, by, bw, bh)
  const url = backImageUrl(o.portrait ?? '', data, o.subject.id)
  const pic = picture(url, o.onPictureReady)
  const crop = backCrop(o.subject.id, data?.performer?.custom_fields, url, o.portrait)
  if (pic) drawPicture(ctx, pic, crop, bx, by, bw, bh, o.anchor[0], o.anchor[1])

  /* -- the two scrims ---------------------------------------------------
     Scrims, not blur, so the type over them reads on any photograph and
     lite mode loses nothing here. */
  const topH = G_SCRIM_TOP * q
  const gTop = ctx.createLinearGradient(0, by, 0, by + topH)
  gTop.addColorStop(0, 'rgba(6,6,8,0.9)')
  gTop.addColorStop(1, 'rgba(6,6,8,0)')
  ctx.fillStyle = gTop
  ctx.fillRect(bx, by, bw, topH)

  const botH = G_SCRIM_BOT * q
  const botY = by + bh - botH
  const gBot = ctx.createLinearGradient(0, by + bh, 0, botY)
  gBot.addColorStop(0, 'rgba(6,6,8,0.92)')
  gBot.addColorStop(1, 'rgba(6,6,8,0)')
  ctx.fillStyle = gBot
  ctx.fillRect(bx, botY, bw, botH)

  /* -- the name banner --------------------------------------------------
     The FRONT's element, cloned into the back on the DOM card, so it is the
     front's own drawing here too: the same ladder, the same gender glyph in
     the same slot, the same four-layer chain, the same qualifier. Its gate
     is the BACK's -- `refract-pc-hide-name` carries `:not(.refract-mb-name)`
     for exactly this reason, so a reader can have the name on the picture
     side and the numbers alone on the back, or the reverse. */
  if (!back.hideMbName) drawName(ctx, o.subject, colour, bright, w)

  /* -- the tray ---------------------------------------------------------
     The middle the front cannot hold, and the reason the flip is worth
     making. Drawn before the query lands as an empty panel with its
     heading, which is what the DOM shows in that moment; removed outright
     once the query says there is nothing rated, which lands the card on
     exactly the Mirror look. The degraded state is a designed state. */
  const cells = trayCells(data, back)
  if (back.tray && (cells.length > 0 || data == null)) {
    const border = G_TRAY_BORDER * q
    const pad = G_TRAY_PAD * q
    const gap = G_TRAY_GAP * q
    const trayW = bw - G_INSET * q * 2
    const inner = trayW - (border + pad) * 2
    const cellH = (cells.length > 0 && cells.length < 3 ? G_CELL_H_THIN : G_CELL_H) * q
    const cellW = (inner - gap * 2) / 3
    const rows = cells.length ? Math.ceil(cells.length / 3) : 0
    const gridH = rows ? rows * cellH + (rows - 1) * gap : 0

    /* The head is a title and a count on ONE baseline, which is what
       `align-items: baseline` puts them on: the two runs are different
       sizes, so their boxes start at different heights and the taller one
       decides where the row begins. */
    const titleSize = G_TITLE_SIZE * q
    const countSize = G_COUNT_SIZE * q
    const titleLine = titleSize * G_LINE
    const countLine = countSize * G_LINE
    ctx.font = font(600, titleSize, SANS)
    track(ctx, titleSize * G_TITLE_TRACK)
    const tOff = baselineFor(ctx, 0, titleLine)
    ctx.font = font(600, countSize, SANS)
    track(ctx, countSize * G_COUNT_TRACK)
    const cOff = baselineFor(ctx, 0, countLine)
    const baseOff = Math.max(tOff, cOff)
    const headH = baseOff + Math.max(titleLine - tOff, countLine - cOff)

    const trayH = border * 2 + pad * 2 + headH + gap + gridH
    const trayX = bx + G_INSET * q
    const trayY = by + bh - G_TRAY_BOTTOM * q - trayH

    ctx.save()
    ctx.fillStyle = 'rgba(8,8,10,0.62)'
    rr(ctx, trayX, trayY, trayW, trayH, G_TRAY_RADIUS * q)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'
    ctx.lineWidth = border
    rr(
      ctx,
      trayX + border / 2,
      trayY + border / 2,
      trayW - border,
      trayH - border,
      G_TRAY_RADIUS * q,
    )
    ctx.stroke()
    ctx.restore()

    const inX = trayX + border + pad
    const inY = trayY + border + pad
    const baseline = inY + baseOff

    /* WHAT THE HEADING SAYS depends on whether the tray is MIXED, and a
       cell is tagged only when it is. Six cells each labelled "SC" is the
       clearest tell of an unedited design: repeating a label on every
       member of a homogeneous set says nothing six times. */
    let hasSC = false
    let hasPH = false
    for (const c of cells) {
      if (c.tag === 'SC') hasSC = true
      else hasPH = true
    }
    const mixed = hasSC && hasPH
    ctx.save()
    ctx.font = font(600, titleSize, SANS)
    track(ctx, titleSize * G_TITLE_TRACK)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = 'rgba(233,233,242,0.72)'
    ctx.fillText(
      (mixed ? 'Top rated' : hasPH ? 'Top rated photos' : 'Top rated scenes').toUpperCase(),
      inX,
      baseline,
    )
    ctx.restore()

    /* The LIBRARY totals, not the tray's own count: the six are a sample,
       and saying how much they were drawn from is the part that means
       something. A zero drops out of the line rather than printing as
       though it meant something, and the text carries its own grounding
       because the panel behind it is translucent by design. Nothing before
       the query, because there is no total to print yet. */
    if (data) {
      const ns = data.sceneCount
      const ni = data.imageCount
      ctx.save()
      ctx.font = font(600, countSize, SANS)
      track(ctx, countSize * G_COUNT_TRACK)
      ctx.textAlign = 'right'
      ctx.textBaseline = 'alphabetic'
      ctx.shadowColor = 'rgba(0,0,0,0.85)'
      ctx.shadowBlur = G_SHADOW_BLUR * q
      ctx.shadowOffsetY = G_SHADOW_Y * q
      ctx.fillStyle = 'rgba(236,236,245,0.78)'
      ctx.fillText(
        back.trayPhotos && ni > 0 ? ns + ' SC / ' + ni + ' PH' : ns + ' SC',
        inX + inner,
        baseline,
      )
      ctx.restore()
    }

    const gridY = inY + headH + gap
    const cr = G_CELL_RADIUS * q
    const cb = G_CELL_BORDER * q
    for (let i = 0; i < cells.length; i++) {
      const cellX = inX + (i % 3) * (cellW + gap)
      const cellY = gridY + Math.floor(i / 3) * (cellH + gap)
      ctx.save()
      rr(ctx, cellX, cellY, cellW, cellH, cr)
      ctx.clip()
      ctx.fillStyle = '#24242a'
      ctx.fillRect(cellX, cellY, cellW, cellH)
      const img = picture(cells[i].url, o.onPictureReady)
      if (img) drawCover(ctx, img, cellX, cellY, cellW, cellH, 0.5, 0.5)
      ctx.restore()
      ctx.save()
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      ctx.lineWidth = cb
      rr(ctx, cellX + cb / 2, cellY + cb / 2, cellW - cb, cellH - cb, cr)
      ctx.stroke()
      ctx.restore()

      if (mixed) {
        const ts = G_TAG_SIZE * q
        ctx.save()
        ctx.font = font(600, ts, SANS)
        track(ctx, ts * G_TAG_TRACK)
        ctx.textAlign = 'left'
        ctx.textBaseline = 'alphabetic'
        ctx.shadowColor = 'rgba(0,0,0,0.9)'
        ctx.shadowBlur = G_SHADOW_BLUR * q
        ctx.shadowOffsetY = G_SHADOW_Y * q
        ctx.fillStyle = 'rgba(240,240,248,0.82)'
        ctx.fillText(cells[i].tag, cellX + G_TAG_LEFT * q, cellY + cellH - G_TAG_BOTTOM * q)
        ctx.restore()
      }
    }
  }

  /* -- the edge meter ---------------------------------------------------
     The rating's other form: a fill along the bottom edge, echoing the
     scene card's resume bar, which survives lite mode and scans across a
     whole grid at a glance. A DARK track, not a pale one: the back's
     picture is whatever the reader chose, and on a bright photograph a
     white-on-white track and fill both vanish. */
  const rating10 = ratingValue10(p?.rating100, cfg)
  if (back.ratingDisp === 'edge' && rating10 != null) {
    const eh = G_EDGE_H * q
    const ey = by + bh - eh
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowBlur = 1.4 * q
    ctx.shadowOffsetY = -G_SHADOW_Y * q
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(bx, ey, bw, eh)
    ctx.restore()
    const fw = (bw * Math.max(0, Math.min(100, rating10 * 10))) / 100
    if (fw > 0) {
      const g = ctx.createLinearGradient(bx, 0, bx + fw, 0)
      g.addColorStop(0, rgba(colour, 1))
      g.addColorStop(1, rgba(bright, 1))
      ctx.fillStyle = g
      ctx.fillRect(bx, ey, fw, eh)
    }
  }

  /* -- the stat strip ---------------------------------------------------
     The SAME component the front carries, in a different place with a
     different selection: centred rather than spread, inset from the BACK's
     box rather than the card's, and fitted by refract.js's own three-step
     ladder rather than the front's five-step one. A pill with no value is
     not drawn at all -- the back is a chosen selection of stats, not a form
     with blanks -- which is why `refract-mb-empty` is a `display: none` on
     the DOM where the front draws a dim dash. */
  if (!back.hideMbStats) {
    const pills: Pill[] = []
    for (const key of back.pills) {
      const value = galleryValue(p, key, cfg, back.ratingDisp)
      if (!value) continue
      pills.push({ key, label: PILL_LABEL[key], value, icon: PILL_ICON[key], empty: false })
    }
    if (pills.length) {
      const avail = bw - G_INSET * q * 2
      let scale = 1
      let widths: number[] = []
      let total = 0
      for (const step of GALLERY_STEPS) {
        scale = step
        widths = pills.map((pl) => pillWidth(ctx, pl, scale))
        total = widths.reduce((a, b) => a + b, 0) + pillGap(scale) * (pills.length - 1)
        if (total <= avail) break
      }
      /* Still too wide at the smallest step: DROP trailing pills rather
         than shrink further, because below about 7px a letterspaced
         uppercase label is texture and four readable stats beat six
         unreadable ones. */
      let n = pills.length
      while (n > 1 && total > avail) {
        n -= 1
        total = widths.slice(0, n).reduce((a, b) => a + b, 0) + pillGap(scale) * (n - 1)
      }

      const box = pillBox(scale)
      const py = by + bh - G_STRIP_BOTTOM * q - box.h
      let px = bx + G_INSET * q + (avail - total) / 2
      for (let i = 0; i < n; i++) {
        drawPill(ctx, pills[i], colour, bright, px, py, widths[i], box.h, scale, {
          label: box.labelMid,
          value: box.valueMid,
          border: PILL_BORDER_W,
        })
        px += widths[i] + pillGap(scale)
      }
    }
  }

  ctx.restore()
  return { texture: Texture.from(cv), hits: [] }
}

/* Which anatomy this card turns over to. `refract.js` asks the same question
   in `refractBuildPerformerBack` and hands the card to one builder or the
   other outright, rather than folding the two into one that would have to
   ignore most of itself; this does the same. */
export function bakeBack(o: BakeBackOptions): BackFace {
  if (effectiveBackStyle(o.back) === 'gallery') return bakeGalleryBack(o)
  const { w, h, cfg, back, accent, tier } = o
  const seal = sealFor(tier, cfg, accent)
  const S = seal.c
  const L = labelsFor(back.explicit)
  const hits: BackHit[] = []
  const [cv, ctx] = makeCanvas(w, h)

  const data = o.data === 'error' ? null : o.data
  const failed = o.data === 'error'
  const p = data?.performer ?? null

  /* the face's own box: the card less its 1px border */
  const bx = CARD_BORDER
  const by = CARD_BORDER
  const bw = w - CARD_BORDER * 2
  const bh = h - CARD_BORDER * 2

  ctx.save()
  rr(ctx, bx, by, bw, bh, CB_RADIUS)
  ctx.clip()

  /* ── the wash ──────────────────────────────────────────────────────────
     `.refract-back-photo`: inset -22, cover at the face anchor, mirrored,
     `filter: blur(20px) saturate(1.25) brightness(0.58)`. The 22px bleed is
     what keeps a 20px blur from showing a soft edge inside the card.
     `.refract-back-frost` then lays a 160deg gradient over it; its own
     `backdrop-filter: blur(2px)` is folded into the wash's own blur, because
     there is nothing else behind it to filter. */
  const url = backImageUrl(o.portrait ?? '', data, o.subject.id)
  const crop = backCrop(o.subject.id, data?.performer?.custom_fields, url, o.portrait)
  const wash = picture(url, o.onPictureReady)
  if (wash) {
    /* THE MIRROR AND THE FILTER ARE TWO PASSES, AND THEY HAVE TO BE.

       `ctx.filter` and a mirrored transform do not compose in Chrome: with
       `scaleX(-1)` on the context, a filtered `drawImage` produces NOTHING
       at all. Measured rather than guessed -- the same recipe drawn on an
       unclipped, unmirrored canvas matched the DOM's own element to 0.42 of
       a luminance level (83.07 against 82.65), and inside the plate it came
       out flat black, which is a 35-level hole in every window on the card.

       So the mirror goes on a scratch surface unfiltered and the filter is
       applied to the scratch. That is also the order CSS uses: `filter`
       renders the element and `transform` then places the result, so an
       isotropic blur is the same either way round. */
    const [sc, sctx] = makeCanvas(w + 44, h + 44)
    sctx.translate(w + 44, 0)
    sctx.scale(-1, 1)
    drawPicture(sctx, wash, crop, 0, 0, w + 44, h + 44, o.anchor[0], o.anchor[1])
    ctx.save()
    try {
      ctx.filter = 'blur(20px) saturate(1.25) brightness(0.58)'
    } catch {
      /* an engine with no canvas filter draws the picture unblurred, which
         is a picture rather than a hole */
    }
    ctx.drawImage(sc, -22, -22, w + 44, h + 44)
    ctx.restore()
  }
  const frost = ctx.createLinearGradient(bx, by, bx + bw * 0.342, by + bh * 0.94)
  frost.addColorStop(0, 'rgba(20,16,12,0.26)')
  frost.addColorStop(1, 'rgba(8,8,10,0.58)')
  ctx.fillStyle = frost
  ctx.fillRect(bx, by, bw, bh)

  /* ── the frame ─────────────────────────────────────────────────────────
     `.refract-cb`'s four inset shadows, in the CSS's own order: the later
     ones paint under the earlier ones, so they go on in reverse. */
  insetShadow(ctx, bx, by, bw, bh, CB_RADIUS, rgba(S, seal.glow * 0.5), 22, 0)
  insetShadow(ctx, bx, by, bw, bh, CB_RADIUS, 'rgba(0,0,0,0.55)', 28, 0)
  innerRing(ctx, bx, by, bw, bh, CB_RADIUS, 'rgba(0,0,0,0.34)', 4)
  innerRing(ctx, bx, by, bw, bh, CB_RADIUS, rgba(S, seal.frame), 1)

  /* ── the column ────────────────────────────────────────────────────────
     flex, gap 7, padding 11. head, hero, assets, media, foot; only the
     assets panel flexes, so a short card shrinks it and the rest overflows
     the clip exactly as it does on the DOM. */
  const cx = bx + CB_PAD
  const cw = bw - CB_PAD * 2
  const colTop = by + CB_PAD
  const colH = bh - CB_PAD * 2

  const showHead = !back.hideHead
  const showHero = !back.hideHero
  const showMedia = !back.hideMedia
  const showFoot = !back.hideFoot

  /* head height: the taller of the title and the tier chip */
  const chipText = tier && cfg.tiers && !cfg.hideTier ? tier.name : ''
  const chipSize = rem(CHIP_SIZE)
  let chipW = 0
  const chipH = chipSize * CHIP_LINE + CHIP_PAD_Y * 2 + 2
  if (chipText) {
    ctx.font = font(800, chipSize, SANS)
    track(ctx, chipSize * CHIP_TRACK)
    chipW = ctx.measureText(chipText.toUpperCase()).width + CHIP_PAD_X * 2 + 2
  }
  const hasGender = !!o.subject.gender
  const genderSlot = rem(GENDER_SLOT)
  const titleAvail = cw - (chipText ? HEAD_GAP + chipW : 0)
  const nameAvail = Math.max(0, titleAvail - (hasGender ? genderSlot + TITLE_GAP : 0))

  /* the name's own ladder, measured the way refractFitDossierCats measures
     it: step down while the run is wider than the box, then ellipsize */
  let nameSize = rem(NAME_SIZES[0])
  for (const step of NAME_SIZES) {
    nameSize = rem(step)
    ctx.font = font(400, nameSize, DISPLAY)
    track(ctx, nameSize * NAME_TRACK)
    if (ctx.measureText(o.subject.name).width <= nameAvail + 1) break
  }
  const nameLine = nameSize * NAME_LINE
  const titleH = Math.max(hasGender ? genderSlot : 0, nameLine)
  const headH = showHead ? Math.max(titleH, chipText ? chipH : 0) : 0

  /* hero height: the score banner's own box */
  const numSize = rem(NUM_SIZE)
  const numLine = numSize * NUM_LINE
  const slblSize = rem(SLBL_SIZE)
  const slblLine = slblSize * SLBL_LINE
  const heroH = showHero ? SCORE_PAD_Y * 2 + 2 + numLine + SLBL_MT + slblLine : 0

  /* foot height: however many rows the slots wrap onto */
  const footVal = rem(FOOT_VAL_SIZE)
  const footValLine = footVal * FOOT_VAL_LINE
  const footLbl = rem(FOOT_LBL_SIZE)
  interface FootCell {
    value: string
    label: string
    w: number
    vw: number
  }
  const footCells: FootCell[] = []
  if (showFoot) {
    for (const key of back.foot) {
      /* `text-transform: uppercase` is on `.refract-cb-foot-item`, so it
         reaches the value inside it too: the shipped footer reads "160CM"
         and "6 YRS", not "160cm" and "6 yrs". */
      const value = footValue(p, key).toUpperCase()
      if (!value) continue
      ctx.font = font(800, footVal, SANS)
      track(ctx, footVal * FOOT_TRACK)
      const vw = ctx.measureText(value).width
      ctx.font = font(400, footLbl, SANS)
      track(ctx, footLbl * FOOT_TRACK)
      const label = footLabel(key, L).toUpperCase()
      const lw = ctx.measureText(label).width
      footCells.push({ value, label, w: vw + FOOT_GAP + lw, vw })
    }
  }
  const footRows: FootCell[][] = []
  {
    let row: FootCell[] = []
    let used = 0
    for (const cell of footCells) {
      const need = row.length ? used + FOOT_COL_GAP + cell.w : cell.w
      if (row.length && need > cw) {
        footRows.push(row)
        row = [cell]
        used = cell.w
      } else {
        row.push(cell)
        used = need
      }
    }
    if (row.length) footRows.push(row)
  }
  const footH = showFoot
    ? FOOT_PAD_TOP + 1 + (footRows.length ? footRows.length * footValLine + (footRows.length - 1) * FOOT_ROW_GAP : 0)
    : 0

  const mediaItems = showMedia ? mediaFor(data, L) : []
  /* Before the query lands the strip is one cell holding the portrait, which
     is what `refract-cb-media-loading` shows. */
  const mediaCells = showMedia ? (mediaItems.length ? mediaItems.length : 1) : 0
  const mediaH = showMedia ? MEDIA_H : 0

  const parts: number[] = []
  if (showHead) parts.push(headH)
  if (showHero) parts.push(heroH)
  parts.push(0) /* the assets panel, sized below */
  if (showMedia) parts.push(mediaH)
  if (showFoot) parts.push(footH)
  const gaps = (parts.length - 1) * CB_GAP
  const fixed = headH + heroH + mediaH + footH
  /* the assets panel absorbs every bit of shrink; its floor is its own
     padding and border, which cannot shrink */
  const assetsFloor = AS_PAD_TOP + AS_PAD_BOT + 2
  const assetsH = Math.max(assetsFloor, colH - gaps - fixed)

  let y = colTop

  /* ── head ──────────────────────────────────────────────────────────── */
  if (showHead) {
    if (chipText) {
      const chipX = cx + cw - chipW
      const chipY = y + (headH - chipH) / 2
      panel(ctx, chipX, chipY, chipW, chipH, 999, {
        fill: rgba(S, seal.glow * 0.4),
        border: rgba(S, seal.frame + 0.15),
        shadows: [[rgba(S, seal.glow * 0.6), 8, 0]],
      })
      ctx.save()
      ctx.font = font(800, chipSize, SANS)
      track(ctx, chipSize * CHIP_TRACK)
      ctx.fillStyle = rgba(S, 1)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.fillText(
        chipText.toUpperCase(),
        chipX + CHIP_PAD_X + 1,
        baselineFor(ctx, chipY + CHIP_PAD_Y + 1, chipSize * CHIP_LINE),
      )
      ctx.restore()
    }

    const titleTop = y + (headH - titleH) / 2
    let nameX = cx
    if (hasGender) {
      drawGender(ctx, o.subject.gender ?? '', cx, titleTop + titleH / 2, genderSlot)
      nameX = cx + genderSlot + TITLE_GAP
    }
    ctx.save()
    ctx.font = font(400, nameSize, DISPLAY)
    track(ctx, nameSize * NAME_TRACK)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    const shown = ellipsize(ctx, o.subject.name, Math.max(0, nameAvail))
    const base = baselineFor(ctx, titleTop + (titleH - nameLine) / 2, nameLine)
    textShadows(
      ctx,
      shown,
      nameX,
      base,
      [
        ['rgba(0,0,0,0.92)', 2, 1],
        ['rgba(255,255,255,0.55)', 3, 0],
        [rgba(S, 0.7), 8, 0],
        [rgba(S, 0.4), 16, 0],
      ],
      '#ffffff',
    )
    ctx.restore()
    y += headH + CB_GAP
  }

  /* ── hero ──────────────────────────────────────────────────────────── */
  if (showHero) {
    const portrait = picture(url, o.onPictureReady)
    panel(ctx, cx, y, PORTRAIT_W, heroH, PORTRAIT_RADIUS, {
      fill: 'rgba(255,255,255,0.04)',
      shadows: [['rgba(0,0,0,0.5)', 10, 3]],
    })
    if (portrait) {
      ctx.save()
      rr(ctx, cx + 1, y + 1, PORTRAIT_W - 2, heroH - 2, PORTRAIT_RADIUS - 1)
      ctx.clip()
      drawPicture(ctx, portrait, crop, cx + 1, y + 1, PORTRAIT_W - 2, heroH - 2, o.anchor[0], o.anchor[1])
      ctx.restore()
    }
    innerRing(ctx, cx, y, PORTRAIT_W, heroH, PORTRAIT_RADIUS, 'rgba(255,255,255,0.06)', 1)
    panel(ctx, cx, y, PORTRAIT_W, heroH, PORTRAIT_RADIUS, { border: rgba(S, 0.4) })

    const sx = cx + PORTRAIT_W + HERO_GAP
    const sw = cw - PORTRAIT_W - HERO_GAP
    /* the sunburst ground: a radial wash over a repeating conic ray fan,
       both anchored at 50% 42% of the banner */
    const gx = sx + sw / 2
    const gy = y + heroH * 0.42
    panel(ctx, sx, y, sw, heroH, SCORE_RADIUS, {
      shadows: [
        [rgba(S, seal.glow), 18, 0],
        ['rgba(0,0,0,0.5)', 12, 4],
      ],
    })
    /* Two background layers, in the CSS's own order: a radial wash on top of
       a repeating conic ray fan, both anchored at 50% 42% of the banner. The
       first layer in a `background` list is the top one, so the rays go down
       first and the wash goes over them. */
    ctx.save()
    rr(ctx, sx, y, sw, heroH, SCORE_RADIUS)
    ctx.clip()
    ctx.fillStyle = rgba(S, 0.07)
    const reach = Math.hypot(sw, heroH)
    for (let a = 0; a < 360; a += 11) {
      ctx.beginPath()
      ctx.moveTo(gx, gy)
      ctx.arc(gx, gy, reach, (a * Math.PI) / 180, ((a + 5) * Math.PI) / 180)
      ctx.closePath()
      ctx.fill()
    }
    const rad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(sw, heroH) * 0.72)
    rad.addColorStop(0, rgba(S, 0.22))
    rad.addColorStop(0.72, 'rgba(0,0,0,0.18)')
    rad.addColorStop(1, 'rgba(0,0,0,0.18)')
    ctx.fillStyle = rad
    ctx.fillRect(sx, y, sw, heroH)
    ctx.restore()
    insetShadow(ctx, sx, y, sw, heroH, SCORE_RADIUS, 'rgba(0,0,0,0.55)', 16, 0)
    innerRing(ctx, sx, y, sw, heroH, SCORE_RADIUS, 'rgba(255,255,255,0.07)', 1)
    panel(ctx, sx, y, sw, heroH, SCORE_RADIUS, { border: rgba(S, seal.frame + 0.12) })

    const numText = p ? (p.rating100 != null ? String(p.rating100) : '--') : failed ? '--' : ''
    if (numText) {
      ctx.save()
      ctx.font = font(900, numSize, SANS)
      track(ctx, numSize * NUM_TRACK)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      const numTop = y + SCORE_PAD_Y + 1
      const nb = baselineFor(ctx, numTop, numLine)
      const nw = ctx.measureText(numText).width
      /* `background-size` IS PART OF THE RAMP, and the ramp is built per
         surface: `dropShadowChain` draws into a scratch context and a
         gradient belongs to the context it was made on.

         The numeral's background is 220 per cent wide (240 on legendary, 260
         on perfect) at `background-position: 0% 50%`, so the glyphs show the
         FIRST 45 per cent of a four-stop ramp, not the whole of it. Drawn
         across the numeral's own width the ramp ran white to seal to white
         to seal inside two characters and came out 8.5 levels brighter than
         the theme's. The tile starts at the box's left edge (0% of a
         negative overflow is zero) and runs 2.2 box-widths right, and the
         135deg line is measured over THAT box. */
      const tile = tier?.rainbow ? 2.6 : tier?.color2 ? 2.4 : 2.2
      const numGrad = (c: CanvasRenderingContext2D): CanvasGradient => {
      const grad = css135(c, gx - nw / 2, nb - numLine, nw * tile, numLine)
      if (tier?.rainbow) {
        for (const [at, c] of [
          [0, '#ff6b6b'],
          [0.2, '#ffd24d'],
          [0.4, '#4ade80'],
          [0.6, '#4dc3ff'],
          [0.8, '#c87bff'],
          [1, '#ff6b6b'],
        ] as [number, string][])
          grad.addColorStop(at, c)
      } else if (tier?.color2 && tier?.color3) {
        for (const [at, c] of [
          [0, '#f472b6'],
          [0.25, '#c084fc'],
          [0.5, '#60a5fa'],
          [0.75, '#ffffff'],
          [1, '#f472b6'],
        ] as [number, string][])
          grad.addColorStop(at, c)
      } else {
        grad.addColorStop(0, '#ffffff')
        grad.addColorStop(0.4, rgba(S, 1))
        grad.addColorStop(0.56, '#ffffff')
        grad.addColorStop(1, rgba(S, 1))
      }
        return grad
      }
      /* The numeral's `filter` IS a chain -- the black drop is thrown by the
         glyphs PLUS the glow the first pass added -- so it goes through the
         same composer the name banner on the front uses, and the glyph is
         painted once. `DROP` is that file's measured fact that a
         `drop-shadow` radius is twice a canvas shadow's on this engine. */
      const bandTop = y
      const bandH = heroH
      ctx.restore()
      dropShadowChain(
        ctx,
        sx,
        bandTop,
        sw,
        bandH,
        [
          [tier?.rainbow ? 'rgba(255,255,255,0.45)' : rgba(S, 0.55), 10 * DROP, 0],
          ['rgba(0,0,0,0.55)', 3 * DROP, 2],
        ],
        (c) => {
          c.font = font(900, numSize, SANS)
          track(c, numSize * NUM_TRACK)
          c.textAlign = 'center'
          c.textBaseline = 'alphabetic'
          c.fillStyle = numGrad(c)
          c.fillText(numText, gx, nb)
        },
      )

      ctx.save()
      ctx.font = font(800, slblSize, SANS)
      track(ctx, slblSize * SLBL_TRACK)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      const lblTop = numTop + numLine + SLBL_MT
      const lb = baselineFor(ctx, lblTop, slblLine)
      ctx.shadowColor = rgba(S, 0.4)
      ctx.shadowBlur = 8
      ctx.fillStyle = rgba(S, 1)
      const scoreLabel = L.score.toUpperCase()
      ctx.fillText(scoreLabel, gx, lb)
      ctx.shadowColor = 'rgba(0,0,0,0)'
      ctx.shadowBlur = 0
      /* the two hairlines flanking it, each a 16px gradient fading outward */
      const lw = ctx.measureText(scoreLabel).width
      const midY = lblTop + slblLine / 2
      for (const side of [-1, 1] as const) {
        const x0 = gx + side * (lw / 2 + SLBL_GAP)
        const x1 = x0 + side * SLBL_RULE
        const g = ctx.createLinearGradient(Math.min(x0, x1), 0, Math.max(x0, x1), 0)
        g.addColorStop(side < 0 ? 0 : 1, 'rgba(0,0,0,0)')
        g.addColorStop(side < 0 ? 1 : 0, rgba(S, 0.75))
        ctx.fillStyle = g
        ctx.fillRect(Math.min(x0, x1), midY - 0.5, SLBL_RULE, 1)
      }
      ctx.restore()
    }
    /* No numeral at all until the query lands: `.refract-cb-score-empty` is
       an empty banner with a 60px floor, which is what the theme shows for
       the fraction of a second before the record arrives. */

    if (p?.favorite && !cfg.hideHearts) {
      ctx.save()
      const fs = rem(FAV_SIZE)
      ctx.font = font(400, fs, SANS)
      ctx.textAlign = 'right'
      ctx.textBaseline = 'alphabetic'
      ctx.shadowColor = 'rgba(255,93,122,0.9)'
      ctx.shadowBlur = 8
      ctx.fillStyle = '#ff5d7a'
      ctx.fillText(
        '❤',
        sx + sw - FAV_RIGHT - 1,
        baselineFor(ctx, y + FAV_TOP + 1, fs * 1.5),
      )
      ctx.restore()
    }
    y += heroH + CB_GAP
  }

  /* ── assets ────────────────────────────────────────────────────────── */
  {
    panel(ctx, cx, y, cw, assetsH, AS_RADIUS, {
      fill: 'rgba(0,0,0,0.26)',
      border: 'rgba(255,255,255,0.1)',
    })
    ctx.save()
    rr(ctx, cx, y, cw, assetsH, AS_RADIUS)
    ctx.clip()

    const ix = cx + AS_PAD_X + 1
    const iw = cw - AS_PAD_X * 2 - 2
    const itop = y + AS_PAD_TOP + 1
    const ahSize = rem(AH_SIZE)
    const ahLine = ahSize * AH_LINE

    /* the panel's own eyebrow, its count, and the rule under both */
    const cats = categoriesOf(p)
    ctx.font = font(800, ahSize, SANS)
    track(ctx, ahSize * AH_TRACK)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = rgba(S, 1)
    const ahBase = baselineFor(ctx, itop, ahLine)
    ctx.fillText(L.assets.toUpperCase(), ix, ahBase)
    if (cats.length) {
      ctx.textAlign = 'right'
      track(ctx, ahSize * FOOT_TRACK)
      ctx.fillStyle = 'rgba(255,255,255,0.4)'
      ctx.fillText(String(cats.length), ix + iw, ahBase)
    }
    ctx.fillStyle = 'rgba(255,255,255,0.08)'
    ctx.fillRect(ix, itop + ahLine + AH_PAD_BOT, iw, 1)

    const gridTop = itop + ahLine + AH_PAD_BOT + 1 + AH_MARGIN_BOT
    const gridH = Math.max(0, y + assetsH - 1 - AS_PAD_BOT - gridTop)
    const rowW = iw - GRID_PAD_RIGHT

    if (!p && !failed) {
      ctx.save()
      ctx.font = font(400, rem(EMPTY_SIZE), SANS)
      track(ctx, 0)
      ctx.textAlign = 'left'
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      ctx.fillText('Loading', ix + 2, baselineFor(ctx, gridTop + 6, rem(EMPTY_SIZE) * EMPTY_LINE))
      ctx.restore()
    } else if (failed) {
      ctx.save()
      ctx.font = font(400, rem(EMPTY_SIZE), SANS)
      track(ctx, 0)
      ctx.textAlign = 'left'
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      ctx.fillText(
        "Couldn't load stats",
        ix + 2,
        baselineFor(ctx, gridTop + 6, rem(EMPTY_SIZE) * EMPTY_LINE),
      )
      ctx.restore()
    } else if (!cats.length) {
      ctx.save()
      const es = rem(EMPTY_SIZE)
      ctx.font = 'italic ' + font(400, es, SANS)
      track(ctx, 0)
      ctx.textAlign = 'center'
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      ctx.fillText(
        L.empty,
        ix + iw / 2,
        baselineFor(ctx, gridTop + (gridH - es * EMPTY_LINE) / 2, es * EMPTY_LINE),
      )
      ctx.restore()
    } else {
      /* THE FIT. Show "+N more" the moment the rows do not fit, then cut
         trailing rows until they do; never fewer than one, which is what
         refractFitDossierCats's `visible > 1` guard leaves. */
      const moreSize = rem(MORE_SIZE)
      const moreH = moreSize * MORE_LINE + MORE_PAD_TOP
      const need = (n: number): number => n * ROW_H + (n - 1) * ROW_GAP
      let visible = cats.length
      let more = false
      if (need(visible) > gridH + 1) {
        more = true
        const room = gridH - moreH
        while (visible > 1 && need(visible) > room + 1) visible -= 1
      }
      const listH = need(visible)
      /* `justify-content: safe center` inside the grid box */
      let ry = gridTop + Math.max(0, (gridH - (more ? moreH : 0) - listH) / 2)
      const valSize = rem(VAL_SIZE)
      const catSize = rem(CAT_NAME_SIZE)
      for (let i = 0; i < visible; i++) {
        const c = cats[i]
        const on = SEG_ON[c.score] ?? null
        ctx.save()
        ctx.font = font(800, valSize, SANS)
        track(ctx, 0)
        const valW = Math.max(ctx.measureText(String(c.score)).width, valSize * VAL_MIN)
        const nameW = rowW * NAME_COL
        const barX = ix + nameW + ROW_INNER_GAP
        const barW = rowW - nameW - ROW_INNER_GAP * 2 - valW
        ctx.restore()

        ctx.save()
        ctx.font = font(400, catSize, SANS)
        track(ctx, 0)
        ctx.textAlign = 'left'
        ctx.textBaseline = 'alphabetic'
        ctx.fillStyle = 'rgba(255,255,255,0.88)'
        const catLine = catSize * CAT_NAME_LINE
        ctx.fillText(
          ellipsize(ctx, c.name, nameW),
          ix,
          baselineFor(ctx, ry + (ROW_H - catLine) / 2, catLine),
        )
        ctx.restore()

        const segW = (barW - SEG_GAP * 4) / 5
        const segY = ry + (ROW_H - SEG_H) / 2
        for (let s = 1; s <= 5; s++) {
          const sxx = barX + (s - 1) * (segW + SEG_GAP)
          if (s <= c.score && on) {
            ctx.save()
            ctx.shadowColor = rgba(on, c.score === 5 ? 0.6 : c.score === 4 ? 0.55 : 0.6)
            ctx.shadowBlur = c.score === 5 ? 7 : 6
            ctx.fillStyle = rgba(on, 1)
            rr(ctx, sxx, segY, segW, SEG_H, SEG_RADIUS)
            ctx.fill()
            ctx.restore()
          } else {
            ctx.save()
            ctx.fillStyle = 'rgba(255,255,255,0.08)'
            rr(ctx, sxx, segY, segW, SEG_H, SEG_RADIUS)
            ctx.fill()
            ctx.strokeStyle = 'rgba(255,255,255,0.04)'
            ctx.lineWidth = 1
            rr(ctx, sxx + 0.5, segY + 0.5, segW - 1, SEG_H - 1, SEG_RADIUS)
            ctx.stroke()
            ctx.restore()
          }
        }

        ctx.save()
        ctx.font = font(800, valSize, SANS)
        track(ctx, 0)
        ctx.textAlign = 'right'
        ctx.textBaseline = 'alphabetic'
        ctx.fillStyle = on ? rgba(on, 1) : 'rgba(255,255,255,0.55)'
        ctx.fillText(String(c.score), ix + rowW, baselineFor(ctx, ry, valSize * FOOT_VAL_LINE))
        ctx.restore()
        ry += ROW_H + ROW_GAP
      }
      if (more) {
        ctx.save()
        ctx.font = font(700, moreSize, SANS)
        track(ctx, moreSize * MORE_TRACK)
        ctx.textAlign = 'right'
        ctx.textBaseline = 'alphabetic'
        ctx.fillStyle = rgba(S, 0.85)
        ctx.fillText(
          '+' + (cats.length - visible) + ' MORE',
          ix + iw,
          baselineFor(ctx, gridTop + gridH - moreSize * MORE_LINE, moreSize * MORE_LINE),
        )
        ctx.restore()
      }
    }
    ctx.restore()
    y += assetsH + CB_GAP
  }

  /* ── media ─────────────────────────────────────────────────────────── */
  if (showMedia) {
    const itemW = (cw - MEDIA_GAP * (mediaCells - 1)) / mediaCells
    for (let i = 0; i < mediaCells; i++) {
      const mx = cx + i * (itemW + MEDIA_GAP)
      const m = mediaItems[i]
      panel(ctx, mx, y, itemW, mediaH, MEDIA_RADIUS, {
        fill: 'rgba(255,255,255,0.04)',
        shadows: [
          ['rgba(0,0,0,0.5)', 12, 4],
          [rgba(S, seal.glow), 12, 0],
        ],
      })
      const img = picture(m ? m.url : url, o.onPictureReady)
      ctx.save()
      rr(ctx, mx + 1, y + 1, itemW - 2, mediaH - 2, MEDIA_RADIUS - 1)
      ctx.clip()
      if (img) drawCover(ctx, img, mx + 1, y + 1, itemW - 2, mediaH - 2, 0.5, 0.5)
      /* the item's own `::after`: a bottom-up scrim so a chip on a pale
         still is still readable */
      const scrim = ctx.createLinearGradient(0, y + mediaH, 0, y + mediaH * 0.42)
      scrim.addColorStop(0, 'rgba(0,0,0,0.5)')
      scrim.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = scrim
      ctx.fillRect(mx + 1, y + 1, itemW - 2, mediaH - 2)
      ctx.restore()
      panel(ctx, mx, y, itemW, mediaH, MEDIA_RADIUS, { border: rgba(S, seal.frame + 0.1) })

      if (m?.tag) {
        miniChip(ctx, m.tag.toUpperCase(), mx + 1 + CHIP_INSET, y + 1 + CHIP_INSET, {
          size: rem(TAG_SIZE),
          weight: 800,
          trackEm: TAG_TRACK,
          colour: rgba(S, 1),
          border: rgba(S, 0.5),
          align: 'left',
        })
      }
      if (m && m.rate != null) {
        miniChip(
          ctx,
          '★ ' + m.rate,
          mx + itemW - 1 - CHIP_INSET,
          y + mediaH - 1 - CHIP_INSET - (rem(RATE_SIZE) * RATE_LINE + MINI_PAD_Y * 2 + 2),
          {
            size: rem(RATE_SIZE),
            weight: 800,
            trackEm: 0,
            colour: '#ffffff',
            border: rgba(S, 0.5),
            align: 'right',
          },
        )
      }
      if (m) {
        hits.push({
          key: 'media' + i,
          href: m.href,
          label: m.href.indexOf('/scenes/') === 0 ? 'Scene ' + m.href.slice(8) : 'Image ' + m.href.slice(8),
          x: mx,
          y,
          w: itemW,
          h: mediaH,
        })
      }
    }
    y += mediaH + CB_GAP
  }

  /* ── foot ──────────────────────────────────────────────────────────── */
  if (showFoot) {
    ctx.fillStyle = 'rgba(255,255,255,0.1)'
    ctx.fillRect(cx, y, cw, 1)
    let fy = y + 1 + FOOT_PAD_TOP
    for (const row of footRows) {
      let fx = cx
      for (const cell of row) {
        ctx.save()
        ctx.font = font(800, footVal, SANS)
        track(ctx, footVal * FOOT_TRACK)
        ctx.textAlign = 'left'
        ctx.textBaseline = 'alphabetic'
        const base = baselineFor(ctx, fy, footValLine)
        ctx.fillStyle = rgba(S, 1)
        ctx.fillText(cell.value, fx, base)
        ctx.font = font(400, footLbl, SANS)
        track(ctx, footLbl * FOOT_TRACK)
        ctx.fillStyle = 'rgba(255,255,255,0.5)'
        /* one baseline for the pair: the row is `align-items: baseline` */
        ctx.fillText(cell.label, fx + cell.vw + FOOT_GAP, base)
        ctx.restore()
        fx += cell.w + FOOT_COL_GAP
      }
      fy += footValLine + FOOT_ROW_GAP
    }
  }

  /* ── the holographic sheen ─────────────────────────────────────────────
     `.refract-cb::after`: a 115deg foil glaze over the content, at
     `background-size: 300% 300%` and `mix-blend-mode: screen`, opacity
     var(--tier-holo). Invisible on bronze, silver and an untiered card;
     it builds to a full sweep on perfect. Baked at the animation's own
     starting position (14% 0%); the 7s sweep is not ported, and the build
     log records that with the two other back animations. */
  if (seal.holo > 0) {
    ctx.save()
    rr(ctx, bx, by, bw, bh, CB_RADIUS)
    ctx.clip()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = seal.holo
    /* 300% of the box, offset by CSS's own percentage arithmetic:
       (W - 3W) * 0.14 on x, (H - 3H) * 0 on y */
    const tw = bw * 3
    const th = bh * 3
    const tx = bx + (bw - tw) * 0.14
    const ty = by
    /* 115deg, CSS: 0deg points up and the angle turns clockwise */
    const a = ((115 - 90) * Math.PI) / 180
    const len = Math.abs(tw * Math.sin(a)) + Math.abs(th * Math.cos(a))
    const mx = tx + tw / 2
    const my = ty + th / 2
    const g = ctx.createLinearGradient(
      mx - (Math.cos(a) * len) / 2,
      my - (Math.sin(a) * len) / 2,
      mx + (Math.cos(a) * len) / 2,
      my + (Math.sin(a) * len) / 2,
    )
    if (tier?.rainbow) {
      g.addColorStop(0.16, 'rgba(0,0,0,0)')
      g.addColorStop(0.32, 'rgba(255,107,107,0.2)')
      g.addColorStop(0.41, 'rgba(255,210,77,0.2)')
      g.addColorStop(0.5, 'rgba(74,222,128,0.2)')
      g.addColorStop(0.59, 'rgba(77,195,255,0.2)')
      g.addColorStop(0.68, 'rgba(200,123,255,0.2)')
      g.addColorStop(0.84, 'rgba(0,0,0,0)')
    } else if (tier?.color2 && tier?.color3) {
      g.addColorStop(0.2, 'rgba(0,0,0,0)')
      g.addColorStop(0.35, 'rgba(244,114,182,0.18)')
      g.addColorStop(0.47, 'rgba(192,132,252,0.22)')
      g.addColorStop(0.59, 'rgba(96,165,250,0.18)')
      g.addColorStop(0.67, 'rgba(255,255,255,0.13)')
      g.addColorStop(0.84, 'rgba(0,0,0,0)')
    } else {
      g.addColorStop(0.24, 'rgba(0,0,0,0)')
      g.addColorStop(0.42, 'rgba(255,255,255,0.13)')
      g.addColorStop(0.5, rgba(S, 0.28))
      g.addColorStop(0.58, 'rgba(255,255,255,0.1)')
      g.addColorStop(0.76, 'rgba(0,0,0,0)')
    }
    ctx.fillStyle = g
    ctx.fillRect(bx, by, bw, bh)
    ctx.restore()
  }

  ctx.restore()
  return { texture: Texture.from(cv), hits }
}

interface Category {
  name: string
  score: number
}

/* Parsed out of the performer's own `Category: N` tags, in the order the
   advanced-rating plugin lists its criteria, anything it does not list
   falling to the end alphabetically. The trailing non-word run is stripped
   because the convention in the wild is `Ass ★: 5`. */
function categoriesOf(p: BackPerformer | null): Category[] {
  if (!p?.tags) return []
  const out: Category[] = []
  for (const t of p.tags) {
    const m = CATEGORY_RE.exec(t.name || '')
    if (m) out.push({ name: m[1].replace(/[\W_]+$/, '').trim(), score: parseInt(m[2], 10) })
  }
  out.sort((a, b) => {
    const an = a.name.toLowerCase()
    const bn = b.name.toLowerCase()
    let ia = catOrder.indexOf(an)
    if (ia === -1) ia = 999
    let ib = catOrder.indexOf(bn)
    if (ib === -1) ib = 999
    if (ia !== ib) return ia - ib
    return an < bn ? -1 : an > bn ? 1 : 0
  })
  return out
}

/* The gender glyph, in the dossier's own 1.18rem slot: the same svg the
   DOM back clones from the card's own `.gender-icon` (refract.js,
   `refract-cb-gender`), so the same mapping and the same paths as the
   front, from the one table in `plate.ts`. This used to carry a copy of the
   front's old text-glyph mapping, which drew venus for TRANSGENDER_FEMALE,
   mars for TRANSGENDER_MALE and U+26A5 for NON_BINARY and INTERSEX while the
   DOM back beside it drew Stash's transgender and non-binary symbols. NO
   shadow chain: the dossier's own rule is `filter: none !important`,
   because a filter makes the glyph its own stacking context and Chromium
   loses it under the holo overlay. */
function drawGender(
  ctx: CanvasRenderingContext2D,
  gender: string,
  x: number,
  midY: number,
  slot: number,
): void {
  const glyph = genderGlyph(gender)
  if (!glyph) return
  fillGenderGlyph(ctx, glyph, x, midY - slot / 2, slot, genderColour(gender))
}

/* The two chips on a media still: a bordered capsule with one short run of
   type in it, drawn from its left or its right edge. */
function miniChip(
  ctx: CanvasRenderingContext2D,
  text: string,
  ax: number,
  ay: number,
  o: {
    size: number
    weight: number
    trackEm: number
    colour: string
    border: string
    align: 'left' | 'right'
  },
): void {
  ctx.save()
  ctx.font = font(o.weight, o.size, SANS)
  track(ctx, o.size * o.trackEm)
  const line = o.size * 1.5
  const w = ctx.measureText(text).width + MINI_PAD_X * 2 + 2
  const h = line + MINI_PAD_Y * 2 + 2
  const x = o.align === 'left' ? ax : ax - w
  ctx.fillStyle = 'rgba(0,0,0,0.62)'
  rr(ctx, x, ay, w, h, MINI_RADIUS)
  ctx.fill()
  ctx.strokeStyle = o.border
  ctx.lineWidth = 1
  rr(ctx, x + 0.5, ay + 0.5, w - 1, h - 1, MINI_RADIUS)
  ctx.stroke()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = o.colour
  ctx.fillText(text, x + MINI_PAD_X + 1, baselineFor(ctx, ay + MINI_PAD_Y + 1, line))
  ctx.restore()
}

/* ── the flip tab ────────────────────────────────────────────────────────
   `.refract-card-flip-btn`: a 27 x 40 tab tucked into the card's right edge
   at mid-height, hidden until the card is hovered, sliding out of the edge
   over --dur-move. The top-right corner belongs to the tier ribbon and the
   heart and the bottom to the stat strip, so the side edge is the only clear
   zone; the tab is drawn at 27 and the TARGET is polish-3's 44px band, which
   the hit layer places.

   The DOM tab carries `backdrop-filter: var(--glass-blur-sm)` over whatever
   the card is showing under it. A baked texture has no backdrop, so the fill
   is the tab's own `rgba(10,10,12,0.62)` and the blur is the same gap the
   stat pills already record. */
export const TAB_W = 27
export const TAB_H = 40
export const TAB_RADIUS = 11
export const TAB_BAND = 44
const TAB_PAD = 8
export const TAB_BOX_W = TAB_W + TAB_PAD * 2
export const TAB_BOX_H = TAB_H + TAB_PAD * 2

/* Solar's "flip horizontal" pennants, the same drawing refract.js inlines:
   two equal pennants folding toward a solid axis, the near one filled and
   the far one outlined, so the mark says "this face / the face you would
   turn to" at any size. */
const TAB_NEAR = new Path2D(
  'M2 5.88641C2 4.18426 2 3.33319 2.54242 3.05405C3.08484 2.77491 3.77738 3.26959 5.16247 4.25894L6.74371 5.3884C7.35957 5.8283 7.6675 6.04825 7.83375 6.3713C8 6.69435 8 7.07277 8 7.8296V16.1705C8 16.9273 8 17.3057 7.83375 17.6288C7.6675 17.9518 7.35957 18.1718 6.74372 18.6117L5.16248 19.7411C3.77738 20.7305 3.08484 21.2251 2.54242 20.946C2 20.6669 2 19.8158 2 18.1136V5.88641Z',
)
const TAB_FAR = new Path2D(
  'M22 5.88641C22 4.18426 22 3.33319 21.4576 3.05405C20.9152 2.77491 20.2226 3.26959 18.8375 4.25894L17.2563 5.3884C16.6404 5.8283 16.3325 6.04825 16.1662 6.3713C16 6.69435 16 7.07277 16 7.8296V16.1705C16 16.9273 16 17.3057 16.1662 17.6288C16.3325 17.9518 16.6404 18.1718 17.2563 18.6117L18.8375 19.7411C20.2226 20.7305 20.9152 21.2251 21.4576 20.946C22 20.6669 22 19.8158 22 18.1136V5.88641Z',
)
const TAB_AXIS = new Path2D('M12 3v18')

export function bakeFlipTab(hovered: boolean, accent: RGB): Texture {
  const [cv, ctx] = makeCanvas(TAB_BOX_W, TAB_BOX_H)
  const x = TAB_PAD
  const y = TAB_PAD
  /* `border-radius: 11px 0 0 11px` and no right border: a tab, not a pill */
  ctx.beginPath()
  ctx.moveTo(x + TAB_W, y)
  ctx.lineTo(x + TAB_RADIUS, y)
  ctx.arcTo(x, y, x, y + TAB_RADIUS, TAB_RADIUS)
  ctx.lineTo(x, y + TAB_H - TAB_RADIUS)
  ctx.arcTo(x, y + TAB_H, x + TAB_RADIUS, y + TAB_H, TAB_RADIUS)
  ctx.lineTo(x + TAB_W, y + TAB_H)
  ctx.closePath()
  ctx.fillStyle = hovered ? rgba(accent, 0.9) : 'rgba(10,10,12,0.62)'
  ctx.fill()
  ctx.strokeStyle = hovered ? rgba(accent, 1) : 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1
  ctx.stroke()

  const g = 15
  const k = g / 24
  ctx.save()
  ctx.translate(x + (TAB_W - g) / 2, y + (TAB_H - g) / 2)
  ctx.scale(k, k)
  ctx.fillStyle = hovered ? '#ffffff' : 'rgba(255,255,255,0.92)'
  ctx.strokeStyle = ctx.fillStyle
  ctx.fill(TAB_NEAR)
  ctx.save()
  ctx.globalAlpha = 0.6
  ctx.lineWidth = 1.6
  ctx.stroke(TAB_FAR)
  ctx.restore()
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ctx.stroke(TAB_AXIS)
  ctx.restore()

  return Texture.from(cv)
}
