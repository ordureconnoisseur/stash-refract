/* Refract's tier ladder, section 4 of the design system.

   - thresholds: refract.js applyCardTier (v is the /10 scale, floor 5.0)
   - colours: css/01_tokens.css and css/03_cards.css --tier-color tokens
   - breathe periods: css/03_cards.css per-tier animation durations
   - sheen periods: refractCardSheen, silver 18s through legendary 9s
   - sparkles: diamond only (refractCardSparkle)
   - ring: legendary and perfect carry a rotating conic border on ::after
   - float: legendary and perfect bob (refractCardFloat*)

   Rule 4 of section 4 says tier colour is data and is the one palette
   allowed to override the accent, so these are literals. The UNTIERED
   fallback is the accent, and P2 says nothing may assume a hue, so that one
   is read off the live `--accent-rgb` token rather than written down. */

export type RGB = [number, number, number]

export interface Tier {
  name: string
  label: string
  color: RGB
  bright: RGB
  /** legendary: blue mid atmosphere */
  color2?: RGB
  /** legendary: purple outer halo */
  color3?: RGB
  /** perfect: rainbow halo stops, inner to outer */
  rainbow?: RGB[]
  breatheSec: number
  /** refractCardSheen period; absent means the tier has no sheen sweep */
  sheenSec?: number
  /** refractCardSparkle: five twinkling dots, diamond only */
  sparkle?: boolean
  /** the rotating conic border on ::after */
  ring?: boolean
  float?: 'legendary' | 'perfect'
}

const BRONZE: Tier = {
  name: 'bronze',
  label: 'BRONZE',
  color: [215, 148, 92],
  bright: [245, 197, 145],
  breatheSec: 7,
}
const SILVER: Tier = {
  name: 'silver',
  label: 'SILVER',
  color: [192, 196, 204],
  bright: [232, 236, 244],
  breatheSec: 6.5,
  sheenSec: 18,
}
const GOLD: Tier = {
  name: 'gold',
  label: 'GOLD',
  color: [230, 185, 78],
  bright: [255, 215, 120],
  breatheSec: 6,
  sheenSec: 14,
}
const DIAMOND: Tier = {
  name: 'diamond',
  label: 'DIAMOND',
  color: [165, 223, 219],
  bright: [224, 247, 244],
  breatheSec: 5.5,
  sheenSec: 11,
  sparkle: true,
}
const LEGENDARY: Tier = {
  name: 'legendary',
  label: 'LEGENDARY',
  color: [244, 114, 182],
  bright: [251, 207, 232],
  color2: [96, 165, 250],
  color3: [192, 132, 252],
  breatheSec: 5,
  sheenSec: 9,
  ring: true,
  float: 'legendary',
}
const PERFECT: Tier = {
  name: 'perfect',
  label: 'PERFECT',
  color: [255, 255, 255],
  bright: [255, 245, 220],
  rainbow: [
    [253, 230, 138],
    [147, 197, 253],
    [240, 171, 252],
  ],
  breatheSec: 4.5,
  ring: true,
  float: 'perfect',
}

export const ALL_TIERS: Tier[] = [BRONZE, SILVER, GOLD, DIAMOND, LEGENDARY, PERFECT]

const ACCENT_FALLBACK: RGB = [249, 115, 22]

/* P2: eight accent presets ship, plus light mode, plus a custom CSS
   override. Reading the token is the only way an untiered card is the
   user's colour in all of them. */
export function readAccent(): RGB {
  try {
    const raw = getComputedStyle(document.body).getPropertyValue('--accent-rgb')
    const parts = raw.split(',').map((s) => parseInt(s.trim(), 10))
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
      return [parts[0], parts[1], parts[2]]
    }
  } catch {
    /* fall through */
  }
  return ACCENT_FALLBACK
}

export function readAccentBright(): RGB {
  try {
    const raw = getComputedStyle(document.body).getPropertyValue('--accent-bright').trim()
    const m = /^#([0-9a-f]{6})$/i.exec(raw)
    if (m) {
      const n = parseInt(m[1], 16)
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    }
  } catch {
    /* fall through */
  }
  return [255, 255, 255]
}

/* refract.js applyCardTier, on the 0-100 scale Stash stores. The floor is
   5.0 and it is deliberate (section 4, rule 1): below it a card is default
   glass. Do not "fix" this. */
export function tierOf(rating100: number | null | undefined): Tier | null {
  if (rating100 == null || rating100 < 50) return null
  if (rating100 >= 100) return PERFECT
  if (rating100 >= 95) return LEGENDARY
  if (rating100 >= 85) return DIAMOND
  if (rating100 >= 75) return GOLD
  if (rating100 >= 65) return SILVER
  return BRONZE
}

export function rgba(c: RGB, a: number): string {
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'
}
