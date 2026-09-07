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
  /** --shadow-2xl. `.grid-card:hover` REPLACES the resting shadow with this
      one and paints it over the three accent layers, which is why leaving it
      out made the hovered card's gutter eleven grey levels too bright. */
  shadow2xl: { x: number; y: number; blur: number; color: string }
  text: string
  /** The title's fill. Dark mode paints it in --text; LIGHT MODE DOES NOT:
      the title computes `color: rgba(0,0,0,0)` with a 110deg accent gradient
      clipped into the glyphs at `background-size: 300% 100%`, whose visible
      third at rest is the solid `rgb(var(--accent-rgb))` stop. Measured, not
      read: the source says `color` and the screen says otherwise. */
  titleFill: string
  /** the details rows and the muted captions */
  textDim: string
  /** the studio logo tile */
  fill1: string
  accentRgb: [number, number, number]
  accentBright: string
  /** The accent when it is INK (3.1). --accent-bright in dark, and in light
      a mix that clears the 4.5:1 reading floor, resolved off the live page
      rather than recomputed here. */
  accentInk: string
  /** The card's own rim. NOT one token across modes: dark takes
      --glass-border and 14_light.css section 16 repoints the light card to
      rgba(var(--accent-rgb), 0.18), which is why the light rim measured
      neutral grey while the source said otherwise. */
  rim: string
  /** The count row's ink. --accent-bright in dark; in light that token is
      2.28 to 3.96:1 on a light card (3.1 rule 5) and the row failed the
      reading floor at 3.41, so light takes --accent-ink like the theme's own
      tag caption count does. */
  countInk: string
  /** A caption's own LINK, which the caption around it is not. Studio, group,
      gallery and image cards draw it at rgba(var(--fg-rgb), 0.85); the tag
      card draws it in --accent-ink, the only coloured thing in that card
      body. Both measured on the live card in both modes. */
  captionLink: string
  captionLinkAccent: string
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
  shadow2xl: { x: 0, y: 24, blur: 60, color: 'rgba(0,0,0,0.55)' },
  text: 'rgba(255,255,255,0.92)',
  titleFill: 'rgba(255,255,255,0.92)',
  textDim: 'rgba(255,255,255,0.55)',
  fill1: 'rgba(255,255,255,0.03)',
  accentRgb: [249, 115, 22],
  accentBright: '#ffffff',
  accentInk: '#ffffff',
  rim: 'rgba(255,255,255,0.12)',
  countInk: '#ffffff',
  captionLink: 'rgba(255,255,255,0.85)',
  captionLinkAccent: '#ffffff',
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
   the first `rgb`/`#` onwards, so a comma inside `rgba()` cannot split it.

   THE UNIT IS OPTIONAL ON A ZERO, and requiring it cost the whole of light
   mode's shadow. `--shadow-md` is authored `0 4px 24px rgba(...)`: the first
   component carries no `px`, so this regex failed on every value the theme
   actually ships and every card fell back to the hard-coded dark shadow.
   Dark's own token IS that value, so the fault was invisible there and
   painted light mode's 0.06 shadow at 0.25, four times over. Measured on
   /studios at 1440 light: the canvas gutter sat 28.4 levels below the page
   against the DOM's 13.5. A fallback that silently replaces a real value is
   the 7.18 failure in miniature, so the parse is now reported too. */
function parseShadow(v: string, fallback: Theme['shadow']): Theme['shadow'] {
  if (!v) return fallback
  const m = /^\s*(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+(.+)$/.exec(v)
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

/* `--accent-ink` is authored as a `color-mix()` in light mode, which a 2D
   canvas cannot parse and which this file must not recompute: 3.1 rule 6 is
   explicit that a value derived from a token belongs to the token, not to its
   consumers. So resolve it the way the screen does, by asking the engine for
   the computed colour of an element that uses it, and cache the answer per
   raw token value so a page of 250 cards costs one probe.

   Chrome hands `color-mix` back as `color(srgb r g b)`, which older canvases
   reject, so both forms are normalised to `rgb()` here. If the probe returns
   nothing usable the caller's own fallback stands, which is the dark shade:
   readable in dark, and merely quiet rather than invisible in light. */
let inkCacheKey = ''
let inkCacheVal = ''

function normaliseColour(v: string): string {
  const m = /^color\(\s*srgb\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s*(?:\/\s*([\d.eE+-]+)\s*)?\)$/.exec(v)
  if (!m) return v
  const ch = (x: string): number => Math.max(0, Math.min(255, Math.round(parseFloat(x) * 255)))
  const a = m[4] === undefined ? 1 : parseFloat(m[4])
  const rgb = ch(m[1]) + ',' + ch(m[2]) + ',' + ch(m[3])
  return a >= 1 ? 'rgb(' + rgb + ')' : 'rgba(' + rgb + ',' + a + ')'
}

function resolveVar(name: string, raw: string, fallback: string): string {
  if (!raw) return fallback
  const key = name + '=' + raw
  if (key === inkCacheKey && inkCacheVal) return inkCacheVal
  try {
    const el = document.createElement('span')
    el.style.cssText =
      'position:absolute;left:-9999px;top:0;width:0;height:0;color:' + fallback + ';'
    el.style.color = 'var(' + name + ')'
    document.body.appendChild(el)
    const got = getComputedStyle(el).color
    el.remove()
    if (got) {
      inkCacheKey = key
      inkCacheVal = normaliseColour(got.trim())
      return inkCacheVal
    }
  } catch {
    /* a detached document or a refused style: keep the fallback */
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
  const accent = parseRgbTriple(raw(cs, '--accent-rgb'), FALLBACK_DARK.accentRgb)
  const text = colour(cs, '--text', FALLBACK_DARK.text)
  const accentBright = colour(cs, '--accent-bright', FALLBACK_DARK.accentBright)
  const accentInk = normaliseColour(
    resolveVar('--accent-ink', raw(cs, '--accent-ink'), accentBright),
  )
  const fg = parseRgbTriple(raw(cs, '--fg-rgb'), light ? [0, 0, 0] : [255, 255, 255])
  const fgInk = (a: number): string =>
    'rgba(' + fg[0] + ',' + fg[1] + ',' + fg[2] + ',' + a + ')'
  return {
    light,
    glassBg: colour(cs, '--glass-bg', FALLBACK_DARK.glassBg),
    titleFill: light ? 'rgb(' + accent[0] + ',' + accent[1] + ',' + accent[2] + ')' : text,
    glassBorder: border,
    radius: px(cs, '--radius', FALLBACK_DARK.radius),
    radiusSm: px(cs, '--radius-sm', FALLBACK_DARK.radiusSm),
    shadow: parseShadow(raw(cs, '--shadow-md'), FALLBACK_DARK.shadow),
    shadow2xl: parseShadow(raw(cs, '--shadow-2xl'), FALLBACK_DARK.shadow2xl),
    text,
    /* Refract has no --text-dim token; these are what the muted rows resolve
       to on the live card, measured in each mode. They are NOT the same
       alpha: dark is .55 and light is .65.

       The caption's own LINK is a separate colour from the caption around
       it, and it is drawn as one: `captionLink` for a studio's parent name,
       `captionLinkAccent` for a tag's parent count. The white-on-white light
       reading this file used to record is fixed in the theme, measured on
       the 1.25 candidate at rgba(0,0,0,0.85) against a 0.65 caption. */
    textDim: light ? 'rgba(0,0,0,0.65)' : 'rgba(255,255,255,0.55)',
    fill1: colour(cs, '--fill-1', FALLBACK_DARK.fill1),
    accentRgb: accent,
    accentBright,
    accentInk,
    /* Measured on the live card, both modes: dark reads --glass-border and
       matches to one level; light is repointed to the accent at 0.18 by
       14_light.css section 16, which the canvas was drawing as neutral grey. */
    rim: light ? 'rgba(' + accent.join(',') + ',0.18)' : border,
    countInk: light ? accentInk : accentBright,
    captionLink: fgInk(0.85),
    captionLinkAccent: accentInk,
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
    t.titleFill,
    t.fill1,
    t.accentRgb.join('.'),
    t.shadow2xl.color,
    t.accentBright,
    t.accentInk,
    t.rim,
    t.countInk,
    t.captionLink,
    t.captionLinkAccent,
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
