/* What the user has configured, read the way Refract itself reads it.

   Two sources, deliberately:

   - The GRIDS' OWN switch is a localStorage key, because that is the shape
     every Refract preference has (refract.js mirrors the whole set to the
     server UI config and back). This bundle never writes it.
   - Everything else is read off the BODY CLASS, not off storage. Section 5
     of the design system makes the body class the contract, and refract.js
     owns the storage-to-class mapping (defaults, migrations, retired keys,
     the server pull that lands after boot). Reading storage here would be a
     second reader of the same question, which 6.1 records as the exact way
     these settings drift apart.

   ONE key for all five grids, named in the lane brief. They are one feature:
   the same canvas, the same layout maths, the same fallbacks; five switches
   would be five ways to describe one decision. */

import { ratingOptions } from './pluginApi'

export const ENABLE_KEY = 'refract.webglEntityGrids'

function bodyHas(cls: string): boolean {
  try {
    return !!document.body && document.body.classList.contains(cls)
  } catch {
    return false
  }
}

export function gridEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLE_KEY) !== '0'
  } catch {
    return true
  }
}

export interface CardConfig {
  lite: boolean
  reducedMotion: boolean
  /** Stash's configured rating system, which decides what the banner says.
      It is in the signature because the one config read happens at
      registration and can land after a grid has already baked a banner from
      the defaults; a signature that carries it rebakes within one poll
      instead of leaving a stale number on the card. */
  ratingSig: string
  /** refract-hide-fav-hearts: the "Favourite hearts" switch is off, so a
      studio or tag card draws no heart at all */
  hideHearts: boolean
  /** refract-im-hide-title: the card customiser's "Image card" title is
      Hidden, so an image card is drawn without its title row. Only the
      image card has the switch; the other four ignore it. */
  hideImageTitle: boolean
}

export function readCardConfig(): CardConfig {
  let reduced = false
  try {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    /* older engines: treat as no preference */
  }
  const r = ratingOptions()
  return {
    lite: bodyHas('refract-lite'),
    reducedMotion: reduced,
    ratingSig: r.type + '/' + r.starPrecision,
    hideHearts: bodyHas('refract-hide-fav-hearts'),
    hideImageTitle: bodyHas('refract-im-hide-title'),
  }
}

/* Every colour these five cards use comes from a token (--glass-bg,
   --glass-border, --text, --fill-1, --shadow-md, the accent set), and the
   canvas is transparent over the real page, so the glass fill composites
   against the same ground the DOM card does. No look is a reason to hand
   the page back.

   Nothing here is a per-type reason. Those live in spec.ts, because they are
   questions about one page of subjects rather than about the look. */
export function unsupportedReason(_cfg: CardConfig): string | null {
  return null
}

/* A signature of everything the baked textures depend on. When it changes,
   every cached plate, frame and thumbnail is stale and the grid rebuilds. */
export function configSignature(cfg: CardConfig, themeSig: string): string {
  return [
    cfg.lite ? 'l' : '-',
    cfg.reducedMotion ? 'm' : '-',
    cfg.ratingSig,
    themeSig,
    cfg.hideHearts ? 'h' : '-',
    cfg.hideImageTitle ? 'T' : '-',
  ].join('')
}
