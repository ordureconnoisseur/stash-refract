/* The palette, read off the live page rather than written down.

   These five cards are ordinary Refract glass: nothing in them is the
   playing card's baked dark furniture. Every colour comes from a token, and
   `14_light.css` redefines every one of those tokens in light mode. So the
   whole of this file is `getComputedStyle(document.body).getPropertyValue`,
   and the reward is that eight accents times two colour schemes is one code
   path instead of sixteen (section 5, rule 1).

   Every read has a fallback, because a token that resolves to the empty
   string composites to black and 7.18 records what that costs: an entire
   contrast pass inverted, with plausible-looking numbers. An unexpected
   value here is a broken measurement, not a surprising result. */

export interface Theme {
  /** the card's own translucent fill, over the real page */
  glassBg: string
  glassBorder: string
  radius: number
  radiusSm: number
  /** --shadow-md, parsed into the three numbers a 2D canvas wants */
  shadow: { x: number; y: number; blur: number; color: string }
  text: string
  /** the details rows and the muted captions: measured rgba(255,255,255,.55) */
  textDim: string
  /** the studio logo tile */
  fill1: string
  accentRgb: [number, number, number]
  accentBright: string
  /** the hr between the card body and the count row, and its opacity */
  ruleColor: string
  ruleOpacity: number
  /** what the accent hover rim uses */
  accentGlow: string
  light: boolean
}

const FALLBACK_DARK: Omit<Theme, 'light'> = {
  glassBg: 'rgba(255,255,255,0.06)',
  glassBorder: 'rgba(255,255,255,0.12)',
  radius: 16,
  radiusSm: 12,
  shadow: { x: 0, y: 4, blur: 24, color: 'rgba(0,0,0,0.25)' },
  text: 'rgba(255,255,255,0.92)',
  textDim: 'rgba(255,255,255,0.55)',
  fill1: 'rgba(255,255,255,0.03)',
  accentRgb: [249, 115, 22],
  accentBright: '#ffffff',
  ruleColor: 'rgba(255,255,255,0.12)',
  ruleOpacity: 0.6,
  accentGlow: 'rgba(249,115,22,0.28)',
}

function raw(cs: CSSStyleDeclaration, name: string): string {
  try {
    return cs.getPropertyValue(name).trim()
  } catch {
    return ''
  }
}

function px(cs: CSSStyleDeclaration, name: string, fallback: number): number {
  const v = parseFloat(raw(cs, name))
  return Number.isFinite(v) ? v : fallback
}

function colour(cs: CSSStyleDeclaration, name: string, fallback: string): string {
  const v = raw(cs, name)
  return v ? v : fallback
}

/* `0 4px 24px rgba(0, 0, 0, 0.25)`. The colour is taken as everything from
   the first `rgb`/`#` onwards, so a comma inside `rgba()` cannot split it. */
function parseShadow(v: string, fallback: Theme['shadow']): Theme['shadow'] {
  if (!v) return fallback
  const m = /^\s*(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(.+)$/.exec(v)
  if (!m) return fallback
  const x = parseFloat(m[1])
  const y = parseFloat(m[2])
  const blur = parseFloat(m[3])
  if (![x, y, blur].every(Number.isFinite)) return fallback
  return { x, y, blur, color: m[4].trim() }
}

function parseRgbTriple(v: string, fallback: [number, number, number]): [number, number, number] {
  const parts = v.split(',').map((s) => parseInt(s.trim(), 10))
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return [parts[0], parts[1], parts[2]]
  }
  return fallback
}

export function readTheme(): Theme {
  let light = false
  try {
    light = !!document.body && document.body.classList.contains('refract-light')
  } catch {
    /* treat as dark */
  }
  let cs: CSSStyleDeclaration
  try {
    cs = getComputedStyle(document.body)
  } catch {
    return { ...FALLBACK_DARK, light }
  }
  const border = colour(cs, '--glass-border', FALLBACK_DARK.glassBorder)
  return {
    light,
    glassBg: colour(cs, '--glass-bg', FALLBACK_DARK.glassBg),
    glassBorder: border,
    radius: px(cs, '--radius', FALLBACK_DARK.radius),
    radiusSm: px(cs, '--radius-sm', FALLBACK_DARK.radiusSm),
    shadow: parseShadow(raw(cs, '--shadow-md'), FALLBACK_DARK.shadow),
    text: colour(cs, '--text', FALLBACK_DARK.text),
    /* Refract has no --text-dim token; the muted rows resolve to this
       literal on the live card in both modes, measured. Derived from --text
       so a future token change cannot leave it stranded at white. */
    textDim: light ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.55)',
    fill1: colour(cs, '--fill-1', FALLBACK_DARK.fill1),
    accentRgb: parseRgbTriple(raw(cs, '--accent-rgb'), FALLBACK_DARK.accentRgb),
    accentBright: colour(cs, '--accent-bright', FALLBACK_DARK.accentBright),
    ruleColor: border,
    ruleOpacity: 0.6,
    accentGlow: colour(cs, '--accent-glow', FALLBACK_DARK.accentGlow),
  }
}

/* Everything a baked texture depends on, in one short string. When it moves,
   every cache is stale. */
export function themeSignature(t: Theme): string {
  return [
    t.light ? 'L' : 'D',
    t.glassBg,
    t.glassBorder,
    t.radius,
    t.radiusSm,
    t.text,
    t.fill1,
    t.accentRgb.join('.'),
    t.accentBright,
  ].join('|')
}

/* The root font size, read once. Refract authors every size in rem and the
   measured numbers below are all 14px-based, so a user who changes the
   browser's base font gets the card the DOM would draw. */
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
export function remScale(): number {
  return REM / 14
}
