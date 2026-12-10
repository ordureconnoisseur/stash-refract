/* What the user has configured, read the way Refract itself reads it.

   Two sources, deliberately, and for the same reason the performer grid has
   two:

   - The GRID'S OWN switch is a localStorage key, because that is the shape
     every Refract preference has (refract.js mirrors the whole set to the
     server UI config and back). The grid never writes it.
   - Everything else is read off the BODY CLASS. Section 5 of the design
     system makes the body class the contract, and refract.js owns the
     storage-to-class mapping: the defaults, the retired keys, the count-pill
     split migration, the side-class inversion fix, and the server pull that
     lands after boot. Reading storage here would be a second reader of one
     question, which 6.1 records as exactly how these drift apart. */

import { readCodeConfig, type CodePlace } from './scenecode'

export const ENABLE_KEY = 'refract.webglSceneGrid'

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

export type Side = 'left' | 'right' | 'bottom'

export interface CardConfig {
  /** `refract-minimal-cards`: the Refract scene card. Absent means Classic. */
  minimal: boolean
  /** Extravagant rating flourish: tier frames, glow, sheen, sparkles, ribbon */
  tiers: boolean
  lite: boolean
  reducedMotion: boolean
  /* `prefers-reduced-transparency`. P5 asks for a DEFINED behaviour in five
     conditions and this was the one nobody had answered here: the config
     signature could not carry the mode, so the canvas could not respond to it
     even in principle, and a round-4 review measured the theme's own DOM card
     changing by 2.31 mean channel levels over the card and 10.55 at its rim
     under the feature while the canvas card changed by 0.09.

     What the DOM card does is in 01_tokens.css: `--glass-bg` goes from
     `rgba(255,255,255,0.06)` to `rgba(28,28,30,0.95)` and `.card` loses its
     `backdrop-filter`. The canvas has no backdrop to filter, so the ruling is
     the first half of that and it is the performer grid's own answer, which
     `grid/src/renderer.ts` has carried since grid-fixes-2: the plate goes
     opaque. */
  reducedTransparency: boolean
  /** Stash is set to STARS, so the rating banner is a star rather than a pill */
  ratingStars: boolean

  hideRating: boolean
  ratingSide: Side
  hideTier: boolean
  tierSide: Side
  hideStudio: boolean
  studioSide: Side
  studioText: boolean
  hideDuration: boolean
  hidePerformers: boolean
  hideOCount: boolean
  hideTagCount: boolean
  hideTitle: boolean
  /** The Scene code item: off by default (`refract-sc-hide-code`), and its
      place, read the one way both canvas cards read it (scenecode.ts). */
  showCode: boolean
  codePlace: CodePlace
  /** refract-hide-fav-hearts: the "Favourite hearts" switch is off, so a
      scene tagged Favourite draws no heart vignette */
  hideHearts: boolean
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
  /* Only the NON-default side emits a class, and the rating banner's class
     names the RIGHT while every other one names the left. refract.js's
     applyCardSideClasses had that inverted once and put three elements in one
     corner; the cure there was to key on the side the class NAMES, which is
     what these three reads do. */
  const studioSide: Side = bodyHas('refract-sc-studio-bottom')
    ? 'bottom'
    : bodyHas('refract-sc-studio-left')
      ? 'left'
      : 'right'
  return {
    minimal: bodyHas('refract-minimal-cards'),
    tiers: bodyHas('refract-flourish-tiers'),
    lite: bodyHas('refract-lite'),
    reducedMotion: reduced,
    reducedTransparency: opaque,
    ratingStars: bodyHas('refract-rating-system-stars'),

    hideRating: bodyHas('refract-sc-hide-rating'),
    ratingSide: bodyHas('refract-sc-rating-right') ? 'right' : 'left',
    hideTier: bodyHas('refract-sc-hide-tier'),
    tierSide: bodyHas('refract-sc-tier-left') ? 'left' : 'right',
    hideStudio: bodyHas('refract-sc-hide-studio'),
    studioSide,
    studioText: bodyHas('refract-sc-studio-text'),
    hideDuration: bodyHas('refract-sc-hide-duration'),
    hidePerformers: bodyHas('refract-sc-hide-performers'),
    hideOCount: bodyHas('refract-sc-hide-ocount'),
    hideTagCount: bodyHas('refract-sc-hide-tagcount'),
    hideTitle: bodyHas('refract-sc-hide-title'),
    hideHearts: bodyHas('refract-hide-fav-hearts'),
    ...readCodeConfig(bodyHas),
  }
}

/* Every reason the grid hands the page back to Stash's DOM cards. Each one is
   a look the canvas would draw WRONG rather than merely differently, so the
   honest answer is the native grid and not an approximation.

   Returned as a string so the caller can log which one fired: a silent
   fallback is indistinguishable from a broken registration. */
export function unsupportedReason(cfg: CardConfig): string | null {
  if (!cfg.minimal) return 'classic scene card layout'
  /* The studio has three positions, not two, and the third moves the logo out
     of the corner and down beside the count pills. Drawing it in the corner
     anyway would be a card drawn WRONG, which the brief says is a fallback and
     not a gap. */
  if (cfg.studioSide === 'bottom' && !cfg.hideStudio) return 'studio logo in the bottom corner'
  return null
}

/* Elements the grid knows about but does not draw. Kept apart from the
   fallback reasons because these are gaps in ONE card rather than a look the
   canvas would get wrong, and the caller reports them rather than refusing.

   THEY ARE THE SWITCH'S OWN, IN THE SWITCH'S OWN WORDS. The Scene list switch
   in refract.js names what is not drawn yet, and this list has to say the same
   thing: a user who reads one and then the other has to be told the same
   thing, not two different things. So the switch's help text and this list
   change together, and both are now empty: the Scene list row's help text
   should carry NO not-drawn sentence at all.

   THE LIST IS EMPTY, and here is what left it and when.

   The Advanced Rating plugin's favourite button went first, when each card got
   a real host element carrying `scene-card`: the plugin finds the canvas cards
   the same way it finds Stash's own and mounts its button on all of them, 45
   of 45 live cards on a 250-scene page (scenegrid-fixes F6).

   THE TILT went next. `initCardTilts` binds every `.grid-card`, which is what
   Stash's `GridCard` puts on a scene card, and the canvas draws the same
   rotation and the same glare out of the shared module in `grid/src/tilt.ts`:
   worst drawn corner 0.07px from the theme's own transformed box, glare
   opacity to four decimals (scenegrid-tilt).

   THE HOVER LISTS are the last, and they are the theme's own two rather than
   Stash's: a Refract scene card hides `.card-popovers` outright, so what a
   pointer opens on one is the tag list refract.js portals from
   `.stash-tag-count` and the performer read-out it portals from
   `.stash-performer-link`. Each canvas card now carries both of those
   elements, so refract.js's own delegated listeners open the same two lists
   over the drawn pills, item for item and href for href, and from the
   keyboard as well (`hosts.ts`).

   This is NOT conditional the way the performer grid's clause is. That one
   asks `hostCapability()` because it depends on Stash's registry filling; this
   one depends on refract.js, and refract.js is the file that reads this grid's
   switch. Where the grid is drawn the listeners are bound, and the run reports
   `hoverLists` off the body's own flags rather than assuming it. */
export function knownGaps(_cfg: CardConfig): string[] {
  return []
}

/* A signature of everything the baked textures depend on. When it changes,
   every cached plate and tier texture is stale and the grid rebuilds. */
export function configSignature(cfg: CardConfig): string {
  return [
    cfg.tiers ? 't' : '-',
    cfg.lite ? 'l' : '-',
    cfg.reducedMotion ? 'm' : '-',
    cfg.reducedTransparency ? 'r' : '-',
    cfg.ratingStars ? 's' : '-',
    cfg.hideRating ? 'R' : '-',
    cfg.ratingSide === 'right' ? 'r' : '-',
    cfg.hideTier ? 'T' : '-',
    cfg.tierSide === 'left' ? 'l' : '-',
    cfg.hideStudio ? 'S' : '-',
    cfg.studioSide[0],
    cfg.studioText ? 'x' : '-',
    cfg.hideDuration ? 'D' : '-',
    cfg.hidePerformers ? 'P' : '-',
    cfg.hideOCount ? 'O' : '-',
    cfg.hideTagCount ? 'G' : '-',
    cfg.hideTitle ? 'N' : '-',
  ]
    .join('')
    /* Appended after a separator, never inserted, so the leading positions
       still read the way earlier logs quote them. */
    .concat('|', cfg.hideHearts ? 'h' : '-')
    .concat('|', cfg.showCode ? cfg.codePlace[0] : '-')
}
