import { hostCapability } from './hosts'

/* What the user has configured, read the way Refract itself reads it.

   Two sources, deliberately:

   - The GRID'S OWN switch is a localStorage key, because that is the shape
     every Refract preference has (refract.js mirrors the whole set to the
     server UI config and back). The grid never writes it.
   - Everything else is read off the BODY CLASS, not off storage. Section 5 of
     the design system makes the body class the contract, and refract.js owns
     the storage-to-class mapping (defaults, migrations, retired keys, the
     server pull that lands after boot). Reading storage here would be a
     second reader of the same question, which 6.1 records as the exact way
     these settings drift apart. */

export const ENABLE_KEY = 'refract.webglPerformerGrid'

/* The card customiser's front-pill slot list. refract.js reads this key
   straight out of localStorage (`frontPillsPref`) and turns it into DOM,
   with no body class for anyone else to read, so there is no class for the
   grid to follow the way it follows every other element switch. Reading the
   key here is therefore not a second reader of a published fact; it is the
   only reader this surface can have short of refract.js publishing a class.
   The parse is deliberately refract.js's own, character for character: an
   unknown key is dropped, a repeat is dropped, and the list is capped at six
   slots, because seven pills wrap to a second row and the strip stops
   reading as a strip. */
export const PILLS_KEY = 'refract.pcPills'
export const PILLS_MAX = 6

export type PillKey =
  | 'rating'
  | 'age'
  | 'o'
  | 'scenes'
  | 'height'
  | 'career'
  | 'measure'
  | 'weight'
  | 'images'
  | 'galleries'
  | 'groups'
  | 'tags'

/* Same catalogue, same labels, same order as refract.js's FRONT_STATS.
   "Stats" rather than "Measurements" because the longer word does not fit a
   pill; refract.js says the same thing beside its own row. */
export const PILL_CATALOGUE: { key: PillKey; label: string }[] = [
  { key: 'rating', label: 'Rating' },
  { key: 'age', label: 'Age' },
  { key: 'o', label: 'O Count' },
  { key: 'scenes', label: 'Scenes' },
  { key: 'height', label: 'Height' },
  { key: 'career', label: 'Career' },
  { key: 'measure', label: 'Stats' },
  { key: 'weight', label: 'Weight' },
  { key: 'images', label: 'Images' },
  { key: 'galleries', label: 'Galleries' },
  { key: 'groups', label: 'Groups' },
  { key: 'tags', label: 'Tags' },
]

export const PILLS_DEFAULT: PillKey[] = ['rating', 'age', 'o', 'scenes']

function isPillKey(k: string): k is PillKey {
  return PILL_CATALOGUE.some((d) => d.key === k)
}

export function readPills(): PillKey[] {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(PILLS_KEY)
  } catch {
    raw = null
  }
  if (raw == null) return PILLS_DEFAULT.slice()
  const out: PillKey[] = []
  for (const part of String(raw).split(',')) {
    const k = part.trim()
    if (k && isPillKey(k) && out.indexOf(k) === -1) out.push(k)
  }
  return out.slice(0, PILLS_MAX)
}

/* Stash's star precision, which decides the number the rating pill shows.

   refract.js publishes the rating system TYPE as a body class and stops
   there, because that is all its own card needed: it reads the value off
   Stash's rendered banner and never has to know how Stash quantised it. The
   canvas has no banner to read, so it has to quantise the same way, and the
   quantisation depends on the precision. `refractFetchRatingSystem` says why
   the banner cannot answer this: star half, quarter and tenth all write the
   same class decimal mode does.

   One guarded read of `configuration { ui }`, at registration, cached for
   the life of the page. Stash's own default when the key has never been set
   is full precision (utils/rating.ts), which is what this starts on, and the
   config poll rebakes if the answer turns out to be something else. */
export type StarPrecision = 'full' | 'half' | 'quarter' | 'tenth'

let starPrecision: StarPrecision = 'full'

export function ratingPrecision(): StarPrecision {
  return starPrecision
}

export function setRatingPrecision(v: unknown): void {
  if (v === 'full' || v === 'half' || v === 'quarter' || v === 'tenth') {
    starPrecision = v
  }
}

function bodyHas(cls: string): boolean {
  try {
    return !!document.body && document.body.classList.contains(cls)
  } catch {
    return false
  }
}

/* AN UNSET SWITCH IS ON, which is the theme's own reader since polish-final:
   `refract.js` answers `localStorage.getItem(key) !== "0"` for all nine owned
   surfaces, and every other bundle follows it. So a cold load with no key at
   all draws the canvas grid, and only an explicit "0" stands it down. The
   catch branch answers TRUE for the same reason: a browser that refuses
   localStorage has not asked for the DOM grid, it has said nothing, and
   saying nothing is now the same as saying yes. */
export function gridEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLE_KEY) !== '0'
  } catch {
    return true
  }
}

export interface CardConfig {
  /** playing-card layout; the only performer layout this grid draws */
  playingCard: boolean
  /** Extravagant rating flourish: tier frames, ribbon and neon */
  tiers: boolean
  light: boolean
  lite: boolean
  reducedMotion: boolean
  /* `prefers-reduced-transparency`. P5 asks for a DEFINED behaviour in this
     condition, and the review found the config signature could not carry the
     mode at all, so the canvas could not answer it even in principle. What
     the DOM card does is in 01_tokens.css: `--glass-bg` goes from
     `rgba(255,255,255,0.06)` to `rgba(28,28,30,0.95)` and `.grid-card` loses
     its `backdrop-filter`. The canvas has no backdrop to filter, so the
     ruling is the first half of that: the plate goes opaque. */
  reducedTransparency: boolean
  ratingStars: boolean
  /** Stash's star precision, which decides how a rating is quantised */
  starPrecision: StarPrecision
  countryFlag: boolean
  hideName: boolean
  hideCountry: boolean
  hideStats: boolean
  hideTier: boolean
  /** the customiser's front-pill slot list, in the order it asks for */
  pills: PillKey[]
  /** Whether a DOM performer card on this page carries an Ascension badge.
      The grid no longer draws or withholds anything on this: Ascension puts
      its own badge into the DOM host every canvas card carries (`hosts.ts`),
      so the answer is the plugin's rather than ours. Kept for a reader who
      wants the document's answer; nothing in this bundle reads it. */
  ascension: boolean
}

export function readCardConfig(): CardConfig {
  let reduced = false
  let opaque = false
  try {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    opaque = window.matchMedia('(prefers-reduced-transparency: reduce)').matches
  } catch {
    /* older engines: treat as no preference */
  }
  return {
    playingCard: bodyHas('refract-perf-layout-card'),
    tiers: bodyHas('refract-flourish-tiers'),
    light: bodyHas('refract-light'),
    lite: bodyHas('refract-lite'),
    reducedMotion: reduced,
    reducedTransparency: opaque,
    ratingStars: bodyHas('refract-rating-system-stars'),
    starPrecision: starPrecision,
    countryFlag: bodyHas('refract-pc-country-flag'),
    hideName: bodyHas('refract-pc-hide-name'),
    hideCountry: bodyHas('refract-pc-hide-country'),
    hideStats: bodyHas('refract-pc-hide-stats'),
    hideTier: bodyHas('refract-pc-hide-tier'),
    pills: readPills(),
    ascension: !!document.querySelector('.hon-battle-rank-badge'),
  }
}

/* Every reason the grid hands the page back to Stash's DOM cards. Each one
   is a look the canvas would draw WRONG rather than merely differently, so
   the honest answer is the native grid, not an approximation.

   Returned as a string so the caller can log which one fired: a silent
   fallback is indistinguishable from a broken registration. */
export function unsupportedReason(cfg: CardConfig): string | null {
  if (!cfg.playingCard) return 'classic performer card layout'
  if (cfg.light) return 'light mode'
  return null
}

/* Elements the grid knows about but does not draw yet. Kept apart from the
   fallback reasons above because these are gaps in ONE card, not a look the
   canvas would get wrong, and the caller reports them rather than refusing.
   Anything that would make the card actively wrong belongs above.

   THE WORDS ARE THE SWITCH'S, VERBATIM. `refract.js`'s "Performer list"
   row names four gaps ("the card's 3D tilt under the pointer and the glare
   that sweeps with it, the back of the card, the Ascension rank, and the
   hover lists behind a card's counts") and this list named one of them, so
   a user who read the switch and then the console got two different
   answers about the same card. The row is the source of truth because it
   is what a user reads before flipping the switch; this file cannot import
   it (refract.js is not a module and the row's text exists only inside a
   React element that is built when the settings panel is open), so the
   strings are copied and this comment says where from. Change one, change
   the other.

   TWO OF THE FOUR ARE CLOSED, so two of the four are gone from this list and
   the row's wording is now AHEAD of the code rather than behind it. The
   Ascension rank is drawn by Ascension itself, into the DOM host every card
   now carries (`hosts.ts`), so there is no longer a gap to name: where the
   plugin is installed the badge lands on the canvas card, and where it is not
   there was never a rank. The hover list behind the tag count is Stash's own
   `HoverPopover` with a `TagLink` per tag, and the count chips carry Stash's
   own tooltip, so that clause goes too - but CONDITIONALLY, because those
   pieces come out of `PluginApi.components` and a host that does not publish
   them cannot draw the list. That condition is answerable, which is the
   difference from the `.hon-battle-rank-badge` query this replaces: that one
   asked the document for a DOM performer card, which is the thing this grid
   removes, so it read false on every list and the line was never printed.

   THE BACK IS DRAWN NOW, BOTH OF IT. The dossier landed first and the
   gallery look with it, and `back.ts` chooses between them by refract.js's
   own rule, so every card that has a back on the DOM card has one here and
   no card that does not has one. That clause therefore goes as well.

   AND SO IS THE TILT, which is the fourth. `grid-tilt` put the card under
   the pointer on `renderer.ts`'s hover path and `grid-tilt-2` gave the
   shared module its glare option and its resize; what is left on that
   surface is the hit layer not leaning with the card it covers, and lite
   mode lifting the canvas card 1.04 where the theme does not, both recorded
   in `docs/briefs/grid-tilt/BUILD_LOG.md`. Neither is "the tilt is not
   drawn", and a console line saying it is would be wrong rather than
   cautious.

   So the performer grid now prints NO not-drawn line at all on a host that
   publishes the three pieces the count hovers need. The switch's own help in
   refract.js still names four gaps. It is the source of truth for what a
   user reads before flipping the switch, this bundle cannot edit it
   (refract.js is another lane's file and not a module), and a console line
   that repeats a sentence the code has outgrown is worse than one that
   disagrees with it: the closed clauses are recorded in
   `docs/briefs/grid-hosts/BUILD_LOG.md`,
   `docs/briefs/grid-tilt/BUILD_LOG.md` and
   `docs/briefs/grid-back-2/BUILD_LOG.md`, the last of which carries the
   sentence the row should now read, for the overseer to put in. */
export function knownGaps(cfg: CardConfig): string[] {
  void cfg
  const gaps: string[] = []
  const pieces = hostCapability()
  if (!pieces.HoverPopover || !pieces.TagLink || !pieces.createPortal) {
    gaps.push("the hover lists behind a card's counts")
  }
  return gaps
}

/* A signature of everything the baked textures depend on. When it changes,
   every cached plate and tier texture is stale and the grid rebuilds. */
export function configSignature(cfg: CardConfig): string {
  return [
    cfg.tiers ? 't' : '-',
    cfg.lite ? 'l' : '-',
    cfg.reducedMotion ? 'm' : '-',
    cfg.ratingStars ? 's' : '-',
    cfg.countryFlag ? 'f' : '-',
    cfg.hideName ? 'N' : '-',
    cfg.hideCountry ? 'C' : '-',
    cfg.hideStats ? 'S' : '-',
    cfg.hideTier ? 'T' : '-',
  ]
    .join('')
    /* Appended, never inserted: the nine leading positions are quoted in
       three build logs and a review, so a reader comparing signatures
       across those documents still can. */
    .concat(
      '|',
      cfg.starPrecision[0],
      '|',
      cfg.pills.join(','),
      '|',
      cfg.reducedTransparency ? 'r' : '-',
    )
}
