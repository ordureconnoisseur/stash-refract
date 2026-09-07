/* What the user has configured, read the way Refract itself reads it.

   Two sources, the same split the grid uses and for the same reason
   (DESIGN_SYSTEM 6.1: one reader owns one question):

   - The PAGE'S OWN switch is a localStorage key, because that is the shape
     every Refract preference has (refract.js mirrors the whole set to the
     server UI config and back). This bundle never writes it.
   - Everything else is read off the BODY CLASS. Section 5 makes the body
     class the contract, and refract.js owns the storage-to-class mapping with
     its defaults, migrations and the server pull that lands after boot. */

import { readCardConfig, type CardConfig } from '../../grid/src/settings'

export const ENABLE_KEY = 'refract.ownFrontPage'

export function bodyHas(cls: string): boolean {
  try {
    return !!document.body && document.body.classList.contains(cls)
  } catch {
    return false
  }
}

export function frontPageEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLE_KEY) === '1'
  } catch {
    return false
  }
}

/* The grid's card config plus the scene card's own axes, which a performer
   grid never needed.

   `refract-minimal-cards` is NOT the Minimal rating flourish and is not the
   absence of tiers: refract.js sets it for the REFRACT SCENE CARD STYLE, the
   tidy chin with no description, file path or resolution badge. Its absence
   is the Classic scene card, which draws three more elements and a taller
   chin. The two are different settings that happen to have similar names, and
   reading one for the other would draw the wrong card. */
export interface FrontConfig extends CardConfig {
  /** Refract scene card style; its absence is Stash's Classic scene card */
  refractSceneCard: boolean
  hideSceneTitle: boolean
  hideSceneStudio: boolean
  hideSceneDuration: boolean
  hideScenePerformers: boolean
  hideSceneOCount: boolean
  hideSceneTagCount: boolean
  hideSceneRating: boolean
  hideSceneTier: boolean
}

export function readFrontConfig(): FrontConfig {
  const base = readCardConfig()
  return {
    ...base,
    refractSceneCard: bodyHas('refract-minimal-cards'),
    hideSceneTitle: bodyHas('refract-sc-hide-title'),
    hideSceneStudio: bodyHas('refract-sc-hide-studio'),
    hideSceneDuration: bodyHas('refract-sc-hide-duration'),
    hideScenePerformers: bodyHas('refract-sc-hide-performers'),
    hideSceneOCount: bodyHas('refract-sc-hide-ocount'),
    hideSceneTagCount: bodyHas('refract-sc-hide-tagcount'),
    hideSceneRating: bodyHas('refract-sc-hide-rating'),
    hideSceneTier: bodyHas('refract-sc-hide-tier'),
  }
}

export type RowKind = 'scene' | 'performer'

/* ── the eight kinds of row Stash's front page can hold ─────────────────
   `Control` switches on the row's `FilterMode` and renders one of eight
   recommendation rows: scenes, studios, groups (`MOVIES` and `GROUPS` both
   land on the group row), performers, galleries, images, tags and scene
   markers. All eight go through `FilteredRecommendationRow`, so all eight
   reach this bundle's gate. This page draws two of them.

   THE CLASS HAS TO BE READABLE FROM BOTH ENDS, because the two ends answer
   different halves of the question. `ui.frontPageContent` names the mode
   before any row has rendered, which is what the canvas budget needs: a fact
   that does not change while the page loads. A row's own `url` is what Stash
   built for it and is the only reading available for a saved filter, whose
   configuration entry carries an id and no mode at all.

   The two vocabularies do not agree on their own. The marker row's url is
   `/scenes/markers` against the mode `SCENE_MARKERS`, and the group row's url
   is `/groups` against a mode that is `MOVIES` on any configuration written
   before Stash renamed them. Both were mismatches in the budget's order
   claim: a markers row matched no entry in the content list and was sorted
   past the end of the page. So both are normalised here, in one place, and a
   string that matches neither table is `unknown` rather than a guess. */
export type RowClass =
  | 'scenes'
  | 'performers'
  | 'studios'
  | 'tags'
  | 'galleries'
  | 'images'
  | 'groups'
  | 'markers'
  | 'unknown'

const MODE_CLASS: Record<string, RowClass> = {
  scenes: 'scenes',
  performers: 'performers',
  studios: 'studios',
  tags: 'tags',
  galleries: 'galleries',
  images: 'images',
  groups: 'groups',
  movies: 'groups',
  scene_markers: 'markers',
}

const PATH_CLASS: Record<string, RowClass> = {
  scenes: 'scenes',
  performers: 'performers',
  studios: 'studios',
  tags: 'tags',
  galleries: 'galleries',
  images: 'images',
  groups: 'groups',
  movies: 'groups',
  'scenes/markers': 'markers',
}

/** The class of a `ui.frontPageContent` entry's `mode`. */
export function modeClass(mode: unknown): RowClass {
  return MODE_CLASS[String(mode ?? '').toLowerCase()] ?? 'unknown'
}

/** The class of a row, from the url Stash built for it. */
export function urlClass(url: unknown): RowClass {
  const u = typeof url === 'string' ? url : ''
  const path = u.split('?')[0].replace(/^[/]/, '').replace(/[/]$/, '')
  return PATH_CLASS[path.toLowerCase()] ?? 'unknown'
}

/** The two classes this page draws on the canvas. */
export function classDrawn(cls: RowClass): boolean {
  return cls === 'scenes' || cls === 'performers'
}

/* The word a line of the log uses for a row of this class. Singular, because
   the sentence is about the kind and not about the page's rows. */
const CLASS_NOUN: Record<RowClass, string> = {
  scenes: 'scene',
  performers: 'performer',
  studios: 'studio',
  tags: 'tag',
  galleries: 'gallery',
  images: 'image',
  groups: 'group',
  markers: 'scene marker',
  unknown: 'this',
}

/* A row of a kind the canvas has no cards for. It is an ANSWER, not the page
   resolving: the kind comes from the url Stash built, which is there on the
   row's first render and never changes, so the row can say so before its own
   query has even been asked. */
export function rowKindReason(cls: RowClass): string {
  if (cls === 'unknown') return "this row's cards are not drawn on the canvas"
  return CLASS_NOUN[cls] + ' rows are not drawn on the canvas'
}

/* A row whose filter matched nothing. Stash renders no row at all for it
   (`FilteredRecommendationRow` returns null on a count of zero), so the page
   has one fewer row than the configuration has entries, and the log is the
   only place that says which entry went missing. Absent and permanent, in the
   sense 6.22 rule 2 means. */
export const REASON_EMPTY = 'nothing matched, so Stash draws no row here'

/* Every reason the page hands a row back to Stash's own carousel. Each one is
   a look the canvas would draw WRONG rather than merely differently, so the
   honest answer is the DOM row.

   Light mode is inherited from the grid: every colour in the shared plate
   bakes is the dark palette. The rest are per row type, because a page can
   hold both kinds and one unsupported look should cost one row, not the page.

   Returned as a string so the caller can log which one fired: a silent
   fallback is indistinguishable from a broken registration. */
export function pageUnsupportedReason(cfg: FrontConfig): string | null {
  if (cfg.light) return 'light mode'
  return null
}

/* The kind is now read off the url Stash built for the row, which is there on
   the row's first render, so `kind` is never a "not yet" here: a row whose
   cards cannot be read at all is answered by `rowKindReason` instead. */
export function rowUnsupportedReason(cfg: FrontConfig, kind: RowKind): string | null {
  const page = pageUnsupportedReason(cfg)
  if (page) return page
  if (kind === 'performer' && !cfg.playingCard) return 'classic performer card layout'
  if (kind === 'scene' && !cfg.refractSceneCard) return 'classic scene card style'
  return null
}

/* Elements the page knows about but does not draw yet. Kept apart from the
   fallback reasons because these are gaps in ONE card rather than a look the
   canvas would get wrong, and the caller reports them rather than refusing.

   ASCENSION IS NOT READ OFF THE BODY CLASS HERE. `refract-has-ascension` is
   set by refract.js only on finding `.performer-card .hon-battle-rank-badge`,
   and this page renders no performer cards at all, so the class is never set
   and the one line that would tell the user what they lost was suppressed by
   the same absence that causes the loss. Measured: the theme's home page body
   ends `refract-cb-tray-off refract-has-ascension` and the owned page's ends
   `refract-owned-front refract-cb-tray-off`, and the mount log listed three
   gaps on an instance where Ascension is installed and the theme's page draws
   its badge. The caller asks Stash which plugins are enabled instead, which
   is a question this page can answer honestly. */
export function knownGaps(cfg: FrontConfig, ascension: boolean): string[] {
  const out: string[] = []
  void cfg
  if (ascension) out.push("Ascension's rank badge and score")
  out.push('the scene card hover preview video and its scrubber')
  out.push('the performer hover popup on a scene card; the names are on the links')
  /* The larger of the two absent popovers, and it was the one the list did
     not name: the theme's tag pill opens a popover of per-tag links (15 chips
     on the first card of row 0, paged when a scene has more), and here the
     pill is a number painted on the canvas inside the card's hit rect. The
     count is still shown and the card still opens; what is gone is the links.
     A page that tells a user what it costs them has to name the bigger one. */
  out.push("the tag popover behind a scene card's tag count, whose links are on the tag pages")
  out.push("the performer card's flip tab")
  return out
}

/* A signature of everything the baked textures depend on. When it changes,
   every cached plate is stale and the rows rebuild. */
export function configSignature(cfg: FrontConfig): string {
  return [
    cfg.tiers ? 't' : '-',
    cfg.refractSceneCard ? 'R' : '-',
    cfg.lite ? 'l' : '-',
    cfg.reducedMotion ? 'm' : '-',
    cfg.ratingStars ? 's' : '-',
    cfg.countryFlag ? 'f' : '-',
    cfg.hideName ? 'N' : '-',
    cfg.hideCountry ? 'C' : '-',
    cfg.hideStats ? 'S' : '-',
    cfg.hideTier ? 'T' : '-',
    cfg.hideSceneTitle ? 'i' : '-',
    cfg.hideSceneStudio ? 'u' : '-',
    cfg.hideSceneDuration ? 'r' : '-',
    cfg.hideScenePerformers ? 'p' : '-',
    cfg.hideSceneOCount ? 'o' : '-',
    cfg.hideSceneTagCount ? 'g' : '-',
    cfg.hideSceneRating ? 'b' : '-',
    cfg.hideSceneTier ? 'B' : '-',
  ]
    .join('')
    /* THE SHARED PLATE GAINED TWO INPUTS in the grid-fixes-2 merge: Stash's
       star precision, which decides how a rating is quantised, and the
       customiser's front-pill roster, which decides which pills the strip
       draws at all. Both are read by `bakePlate` through `readCardConfig`,
       so a signature that does not carry them serves a stale texture the
       first time a user changes either. Appended after a separator, never
       inserted, for the reason the grid's own signature gives: the eighteen
       leading positions are quoted in two build logs and a review. */
    .concat('|', cfg.starPrecision[0], '|', cfg.pills.join(','))
}

export type { CardConfig }
