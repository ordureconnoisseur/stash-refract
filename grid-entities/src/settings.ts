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
    return localStorage.getItem(ENABLE_KEY) === '1'
  } catch {
    return false
  }
}

export interface CardConfig {
  light: boolean
  lite: boolean
  reducedMotion: boolean
  /** Stash's configured rating system, which decides what the banner says.
      It is in the signature because the one config read happens at
      registration and can land after a grid has already baked a banner from
      the defaults; a signature that carries it rebakes within one poll
      instead of leaving a stale number on the card. */
  ratingSig: string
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
    light: bodyHas('refract-light'),
    lite: bodyHas('refract-lite'),
    reducedMotion: reduced,
    ratingSig: r.type + '/' + r.starPrecision,
  }
}

/* Unlike the performer grid, LIGHT MODE IS NOT A FALLBACK HERE.

   The performer playing card bakes a dark palette into every texture, so its
   grid hands light mode back to the DOM. These five cards do not: every
   colour they use comes from a token that `14_light.css` already redefines
   (--glass-bg, --glass-border, --text, --fill-1, --shadow-md, the accent
   set), and the canvas is transparent over the real page, so the glass fill
   composites against the same ground the DOM card does. Reading the tokens
   off the live body is therefore the whole of light-mode support, and P2 and
   section 5 rule 1 both say that is the only correct way to do it.

   Nothing here is a per-type reason. Those live in spec.ts, because they are
   questions about one page of subjects rather than about the look. */
export function unsupportedReason(_cfg: CardConfig): string | null {
  return null
}

/* A signature of everything the baked textures depend on. When it changes,
   every cached plate, frame and thumbnail is stale and the grid rebuilds. */
export function configSignature(cfg: CardConfig, themeSig: string): string {
  return [
    cfg.light ? 'L' : '-',
    cfg.lite ? 'l' : '-',
    cfg.reducedMotion ? 'm' : '-',
    cfg.ratingSig,
    themeSig,
  ].join('')
}
