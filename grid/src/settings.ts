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

function bodyHas(cls: string): boolean {
  try {
    return !!document.body && document.body.classList.contains(cls)
  } catch {
    return false
  }
}

export function gridEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLE_KEY) === '1'
  } catch {
    return false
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
  ratingStars: boolean
  countryFlag: boolean
  hideName: boolean
  hideCountry: boolean
  hideStats: boolean
  hideTier: boolean
  /** Ascension's rank badge and score; this grid draws neither */
  ascension: boolean
}

export function readCardConfig(): CardConfig {
  let reduced = false
  try {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    /* older engines: treat as no preference */
  }
  return {
    playingCard: bodyHas('refract-perf-layout-card'),
    tiers: bodyHas('refract-flourish-tiers'),
    light: bodyHas('refract-light'),
    lite: bodyHas('refract-lite'),
    reducedMotion: reduced,
    ratingStars: bodyHas('refract-rating-system-stars'),
    countryFlag: bodyHas('refract-pc-country-flag'),
    hideName: bodyHas('refract-pc-hide-name'),
    hideCountry: bodyHas('refract-pc-hide-country'),
    hideStats: bodyHas('refract-pc-hide-stats'),
    hideTier: bodyHas('refract-pc-hide-tier'),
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
   Anything that would make the card actively wrong belongs above. */
export function knownGaps(cfg: CardConfig): string[] {
  const out: string[] = []
  if (cfg.ascension) out.push("Ascension's rank badge and score")
  return out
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
  ].join('')
}
