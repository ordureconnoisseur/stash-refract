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

/* A row whose children have not arrived yet has no kind, so this is the page
   still resolving rather than an answer about the row. Exported because the
   log has to tell the two apart and the string is produced here: one reader
   owns one question (6.1), and a log that matched on the words would go quiet
   the day the words changed. */
export const REASON_KIND_UNKNOWN = 'row type not drawn yet'

export function rowUnsupportedReason(cfg: FrontConfig, kind: RowKind | null): string | null {
  const page = pageUnsupportedReason(cfg)
  if (page) return page
  if (kind === null) return REASON_KIND_UNKNOWN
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
