/* WHERE THE CANVAS CARD MEETS THE DOM: one host per card, and Stash's own
   hover pieces over the drawn pills.

   The canvas draws a picture. Two things a picture cannot do:

   1. A plugin that decorates a performer card finds its cards by class and
      appends its own element to one. Ascension is the case on this machine:
      it collects `.thumbnail-section`, reads the id off an
      `a[href^="/performers/"]` inside it and REPLACES a `.rating-banner`
      with its rank badge. 6.20 rule 1 says we theme a third party's surface
      and never reimplement its behaviour, and its rank is a position in a
      whole-library sort it computes itself (`calculateAllPerformerRanks`
      over every rated performer), not a field on the card's own record - so
      drawing a picture of that badge would mean owning its ranking, which is
      P4's "own the state, own every bug in it". The honest answer is to give
      its own code the element it looks for. That is the scene grid's F6
      pattern, and this is the performer grid's copy of it.

   2. The hover list behind a card's tag count is Stash's `HoverPopover` with
      a `TagLink` per tag. Both are in `PluginApi.components` on v0.31.1, so
      the list, its links, its keyboard reach and the theme's
      `.hover-popover-content` styling are Stash's own rather than a copy.
      `PopoverCountButton` is NOT registered (it is not a `PatchComponent`),
      so the four count chips get Stash's own `OverlayTrigger` and `Tooltip`
      with the string `PopoverCountButton.getTitle` builds, over the anchor
      the hit layer already owns.

   Everything exported here is written for the other bundles to take: the
   scene grid, the entity grids and the home rows have the same two holes.
   Nothing in here knows what a performer is beyond the fields it is handed. */

import type { FC, ReactElement } from 'react'
import { pluginApi, react, type React as ReactType } from './pluginApi'

/* ── geometry ─────────────────────────────────────────────────────────── */

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/* ── the DOM host ─────────────────────────────────────────────────────── */

/* THE NEUTRALISING IS INLINE AND IMPORTANT, AND THAT IS NOT BELT AND BRACES.

   The host carries `performer-card`, which is how a third party's rules find
   it and how the theme dresses the badge inside it; the price is that every
   rule the theme and Stash aim at a performer card's chin lands on this one
   too. A stylesheet cannot reliably win that argument from outside: measured
   on the live page, a `(0,4,1)` rule of ours lost to the theme's chin padding
   because the winning declaration was inside an `@media` block, which a
   specificity count made from reading the source does not see. An inline
   declaration with `important` is the one thing in the cascade that a
   stylesheet cannot outrank, and these are OUR elements, so nothing another
   author wrote is being overwritten.

   `transform` is deliberately NOT in this list: the hit layer writes it on
   the host to walk the card's hover scale, and a plain assignment there would
   silently drop the priority set here. */
function force(el: HTMLElement, decls: Record<string, string>): void {
  for (const k of Object.keys(decls)) el.style.setProperty(k, decls[k], 'important')
}

/* Everything a card's chin, thumbnail and caption would otherwise inherit
   from being called a performer card. None of it paints; the canvas has the
   whole picture. */
const BLANK: Record<string, string> = {
  margin: '0',
  padding: '0',
  border: '0',
  background: 'none',
  'box-shadow': 'none',
  '-webkit-backdrop-filter': 'none',
  'backdrop-filter': 'none',
  filter: 'none',
  transition: 'none',
  animation: 'none',
  overflow: 'visible',
  contain: 'none',
  'min-width': '0',
  'max-width': 'none',
  'min-height': '0',
  'box-sizing': 'border-box',
  opacity: '1',
}

/** What a card host needs to know about the card it stands for. */
export interface CardHostSpec {
  /** the entity's id, for the anchor a plugin reads it off */
  id: string
  /** the route the entity's own page is at, with its trailing slash */
  route: string
  /** the card's box in the host layer's coordinates */
  card: Rect
  /* WHETHER THE DOM CARD WOULD HAVE A RATING BANNER, WHICH IS A GATE.

     `PerformerCard.Overlays` renders one only when `performer.rating100` is
     truthy, and `processPerformerCard` gives up at
     `if (!ratingBanner) return false`. So on the theme's own card an unrated
     performer never gets a badge, and that is the whole of why the DOM card
     draws nothing for one. Given a banner unconditionally, Ascension answered
     for them too, out of `getPerformerGlobalRank`'s one-past-the-end branch:
     measured on `/performers?sortby=name&perPage=40`, 14 of 24 canvas cards
     read `Rank #493 of 492 performers (Ascended Score: 0.00)` against nothing
     at all on the DOM card beside them. refract.js already names that shape a
     non-rank in `sanitiseAscensionHeadRank`, for the performer page.

     So the host reproduces Stash's own condition rather than inventing one. */
  ratingBanner: boolean
  /** the row a right-aligned read-out rides, in the card's own coordinates:
      the drawn country caption's row, or the row directly above the strip */
  badgeRow: Rect
}

/* THE THEME'S OWN TWO PARKING PATHS, MADE INTO ONE PLACE.

   `integrateAscensionBadges` in refract.js moves the badge out of the
   thumbnail and into the chin, and it picks between two hosts: inside
   `:scope > .stash-perf-country` when the caption is there (a space-between
   row, so the badge lands at the card's right edge), and the `.card-section`
   itself otherwise (`refract-chin-with-rank`, which in playing-card mode is
   `order: -1; align-self: flex-end`, so the badge takes the row the caption
   would have had). Both land in the same place on a card, so this host makes
   both land in the same place too: `.card-section` IS the badge row and the
   caption span fills it. Which path runs then does not matter, and the host
   does not have to know whether the user has hidden the country caption. */
export class CardHost {
  readonly el: HTMLElement
  private country: HTMLElement
  private section: HTMLElement

  constructor(spec: CardHostSpec) {
    const el = document.createElement('div')
    /* `performer-card` is what carries the theme's whole Ascension rule set
       (every rule in 13_plugins.css is scoped under it), so a badge inside
       this host is dressed exactly as it is on the DOM card, by the theme's
       own stylesheet rather than by a copy of it here. */
    el.className = 'refract-grid-card-host performer-card'
    /* Three of refract.js's own idempotence flags, set here rather than added
       to refract.js, so this host is invisible to the three passes that would
       otherwise build a card inside it: `data-stash-pc` is
       `initPerformerCards`'s flag, `data-refract-flip` is
       `injectPerformerCardFlip`'s, and `_stashTilt` is `cardTiltBind`'s. Not
       one pixel of a card is drawn in the DOM here; the canvas has it all. */
    el.setAttribute('data-stash-pc', '1')
    el.setAttribute('data-refract-flip', '1')
    ;(el as unknown as { _stashTilt?: boolean })._stashTilt = true
    force(el, {
      ...BLANK,
      /* `position` is not decoration and it is not safe unqualified: Stash's
         own `.card` rule sets `position: relative`, and an in-flow host walks
         diagonally down the page one card height per index while the canvas
         draws the cards correctly. The scene grid paid for this one. */
      position: 'absolute',
      display: 'block',
      float: 'none',
      flex: 'initial',
      'content-visibility': 'visible',
      /* A stage for someone else's element, never a target: the hit layer
         above owns every tap on this card. */
      'pointer-events': 'none',
    })

    /* Ascension's own selector. `replaceAllRatingBannersWithBadges` collects
       `.thumbnail-section:not(.processed)` and its MutationObserver watches
       the whole body for added nodes carrying that class, so a host appended
       mid-scroll is picked up the same way a card Stash rendered would be. */
    const thumb = document.createElement('div')
    thumb.className = 'thumbnail-section'
    force(thumb, {
      ...BLANK,
      position: 'absolute',
      display: 'block',
      left: '0',
      top: '0',
      right: '0',
      bottom: '0',
      'pointer-events': 'none',
    })

    /* `processPerformerCard` reads the id from the first
       `a[href^="/performers/"]` inside the card. It is not a control: the hit
       layer's own anchor is the card's link, and a second one would be a
       second tab stop over the same picture. */
    const idLink = document.createElement('a')
    idLink.className = 'refract-grid-host-id'
    idLink.href = spec.route + spec.id
    idLink.tabIndex = -1
    idLink.setAttribute('aria-hidden', 'true')
    force(idLink, { ...BLANK, position: 'absolute', left: '0', top: '0', width: '0', height: '0', overflow: 'hidden', opacity: '0', 'pointer-events': 'none' })
    thumb.appendChild(idLink)

    /* The element Ascension replaces. It draws nothing and it is not the
       canvas's rating banner: the canvas draws that. With the plugin absent,
       or on a performer it has no rank for (`getPerformerGlobalRank` answers
       null and the banner is put back), this stays an empty hidden div and
       the card carries no read-out, which is what the theme's page does. */
    if (spec.ratingBanner) {
      const banner = document.createElement('div')
      banner.className = 'rating-banner'
      force(banner, { ...BLANK, position: 'absolute', left: '0', top: '0', width: '0', height: '0', overflow: 'hidden', opacity: '0', 'pointer-events': 'none' })
      thumb.appendChild(banner)
    }
    el.appendChild(thumb)

    /* The chin IS the badge's row. Both of refract.js's parking paths land
       inside this box, so the read-out sits on the caption's line either
       way, and the flex arrangement is stated here rather than borrowed from
       the theme's `refract-country-with-rank` rule: with it the badge is the
       last item of a space-between row, without it (an older theme, or the
       chin path) it is the last item of a bottom-anchored column, and both
       come out at the row's right edge. */
    const section = document.createElement('div')
    section.className = 'card-section'
    force(section, {
      ...BLANK,
      position: 'absolute',
      display: 'flex',
      'flex-direction': 'column',
      'align-items': 'flex-end',
      'justify-content': 'flex-end',
      gap: '0',
      'pointer-events': 'none',
    })
    const country = document.createElement('span')
    country.className = 'stash-perf-country'
    force(country, {
      ...BLANK,
      position: 'static',
      display: 'flex',
      'align-items': 'center',
      'justify-content': 'space-between',
      width: '100%',
      'align-self': 'stretch',
      flex: '0 0 auto',
      color: 'transparent',
      'text-shadow': 'none',
      'pointer-events': 'none',
    })
    /* The caption's own name span, empty. Without a first child the
       space-between row `refract-country-with-rank` creates puts its one item
       at the START, so the badge would sit at the card's left edge instead of
       its right. On the DOM card this span holds the country name; here the
       canvas draws that, and this is the slack it takes. */
    const name = document.createElement('span')
    name.className = 'stash-perf-country-name'
    force(name, { ...BLANK, flex: '1 1 auto', 'min-width': '0', height: '0', 'pointer-events': 'none' })
    country.appendChild(name)
    section.appendChild(country)
    el.appendChild(section)

    this.el = el
    this.country = country
    this.section = section
    this.place(spec)
  }

  place(spec: CardHostSpec): void {
    force(this.el, {
      left: spec.card.x + 'px',
      top: spec.card.y + 'px',
      width: spec.card.w + 'px',
      height: spec.card.h + 'px',
    })
    const row = spec.badgeRow
    force(this.section, {
      left: row.x + 'px',
      top: row.y + 'px',
      width: row.w + 'px',
      height: row.h + 'px',
    })
    force(this.country, { height: row.h + 'px' })
  }

  /** Where the badge sits now, in viewport coordinates, for the harness.
      Null when nothing landed, which is the unranked case. */
  badgeRect(): Rect | null {
    const b = this.el.querySelector('.hon-battle-rank-badge') as HTMLElement | null
    if (!b) return null
    const r = b.getBoundingClientRect()
    return { x: r.x, y: r.y, w: r.width, h: r.height }
  }

  /** What the badge says. A canvas has no text to read back, and neither has
      a badge that another plugin drew; this is the only instrument that can
      compare the number on the canvas card with the number on the DOM one. */
  badgeText(): string | null {
    const b = this.el.querySelector('.hon-battle-rank-badge')
    if (!b) return null
    const rank = b.querySelector('.hon-rank-text')
    const score = b.querySelector('.refract-ascension-score')
    return (
      (rank ? (rank.textContent ?? '').trim() : '') +
      (score ? '|' + (score.textContent ?? '').trim() : '')
    )
  }

  remove(): void {
    this.el.remove()
  }
}

/** One layer holding every visible card's host. */
export class CardHostLayer {
  readonly el: HTMLElement

  constructor(root: HTMLElement) {
    this.el = document.createElement('div')
    this.el.className = 'refract-grid-hosts'
    root.appendChild(this.el)
  }

  create(spec: CardHostSpec): CardHost {
    const host = new CardHost(spec)
    this.el.appendChild(host.el)
    return host
  }

  destroy(): void {
    this.el.remove()
  }
}

/* ── Stash's own hover pieces ─────────────────────────────────────────── */

/** The four count chips Stash gives a tooltip and a link on a performer card. */
export type CountChipType = 'scene' | 'image' | 'gallery' | 'group'

export interface ChipTag {
  id: string
  name?: string | null
  sort_name?: string | null
}

/** One chip on one card: the element to render into, and what it stands for. */
export interface ChipHostView {
  /** stable across renders: the entity id and the chip's slot key */
  key: string
  /** the hit element the chip's own popover piece is rendered into */
  el: HTMLElement
  kind: 'count' | 'tags'
  /** count chips only */
  type?: CountChipType
  count?: number
  /** the tag chip only, in the order the card's record carries them */
  tags?: ChipTag[]
}

interface BootstrapShape {
  OverlayTrigger?: unknown
  Tooltip?: unknown
}

interface IntlShape {
  formatPlural?: (n: number) => string
  formatMessage?: (d: { id: string; defaultMessage?: string }) => string
}

interface LibsShape {
  Bootstrap?: BootstrapShape
  Intl?: { useIntl?: () => IntlShape }
}

function libs(): LibsShape {
  const api = pluginApi() as unknown as { libraries?: LibsShape } | null
  return api?.libraries ?? {}
}

function component(name: string): unknown {
  const api = pluginApi() as unknown as { components?: Record<string, unknown> } | null
  return api?.components?.[name] ?? null
}

type PortalFn = (node: unknown, into: Element) => ReactElement

function portal(): PortalFn | null {
  const api = pluginApi() as unknown as {
    ReactDOM?: { createPortal?: PortalFn }
  } | null
  const fn = api?.ReactDOM?.createPortal
  return typeof fn === 'function' ? fn : null
}

/** Which of Stash's pieces this host can actually use, for the console line
    and for the harness. Answered live, because the registry fills as Stash's
    lazy chunks load and a capability check that answers once answers no. */
export function hostCapability(): {
  HoverPopover: boolean
  TagLink: boolean
  PopoverCountButton: boolean
  OverlayTrigger: boolean
  createPortal: boolean
} {
  const bs = libs().Bootstrap ?? {}
  return {
    HoverPopover: !!component('HoverPopover'),
    TagLink: !!component('TagLink'),
    /* Not a `PatchComponent` in v0.31.1, so it is never registered. Recorded
       rather than assumed: it is the piece the count chips would otherwise
       have been built from wholesale. */
    PopoverCountButton: !!component('PopoverCountButton'),
    OverlayTrigger: !!bs.OverlayTrigger && !!bs.Tooltip,
    createPortal: !!portal(),
  }
}

/* Stash's own tooltip string for a count chip, from `PopoverCountButton`:

     const pluralCategory = intl.formatPlural(count)
     const plural = intl.formatMessage({ id: options[pluralCategory] || options.other })
     return count + " " + plural

   The message ids are Stash's own, so the string is translated wherever
   Stash's own card's is. */
const PLURALS: Record<CountChipType, { one: string; other: string }> = {
  scene: { one: 'scene', other: 'scenes' },
  image: { one: 'image', other: 'images' },
  gallery: { one: 'gallery', other: 'galleries' },
  group: { one: 'group', other: 'groups' },
}

function countTitle(intl: IntlShape | null, type: CountChipType, count: number): string {
  const options = PLURALS[type]
  let id = options.other
  try {
    const category = intl?.formatPlural ? intl.formatPlural(count) : count === 1 ? 'one' : 'other'
    id = (options as unknown as Record<string, string>)[category] || options.other
  } catch {
    id = options.other
  }
  let plural = id
  try {
    if (intl?.formatMessage) plural = intl.formatMessage({ id, defaultMessage: id })
  } catch {
    plural = id
  }
  return String(count) + ' ' + plural
}

/* Which branch a component takes decides how many hooks it calls, and React
   counts them, so the answer is decided ONCE and cached the way `component.ts`
   caches the router and the mutation. `PluginApi` is fixed for the life of the
   page, so the cache cannot go stale, and both branches call one hook. */
let cachedUseIntl: (() => IntlShape) | null | undefined

function useHostIntl(R: ReactType): IntlShape | null {
  if (cachedUseIntl === undefined) {
    const fn = libs().Intl?.useIntl
    cachedUseIntl = typeof fn === 'function' ? fn : null
  }
  if (cachedUseIntl) {
    try {
      return cachedUseIntl()
    } catch {
      return null
    }
  }
  return R.useRef<IntlShape | null>(null).current
}

/* A HOVER LIST HAS TO OPEN ON FOCUS TOO, AND STASH'S DOES NOT.

   `HoverPopover` shows on `onMouseEnter` and hides on `onMouseLeave`, and it
   has nothing else: on Stash's own card the tag list is unreachable without a
   pointer. Its `show` state is private, so the only way in from outside is
   the event it already listens for. React synthesises enter and leave from
   the native `mouseover` and `mouseout` by comparing `relatedTarget`, so a
   `mouseover` with no related target reads as an arrival from outside the
   tree and fires `onMouseEnter` exactly as a real pointer does. Dispatched on
   the trigger, so the popover a keyboard opens is the popover Stash renders.

   Patching `HoverPopover` on the plugin API would have been the other route
   and is worse: it is one global component, and the patch would reach every
   popover in Stash to serve one chip. */
function crossInto(el: Element | null, over: boolean): void {
  if (!el) return
  try {
    el.dispatchEvent(
      new MouseEvent(over ? 'mouseover' : 'mouseout', {
        bubbles: true,
        cancelable: true,
        relatedTarget: null,
      }),
    )
  } catch {
    /* an engine without the constructor costs the keyboard route, not the chip */
  }
}

/** The tag chip: Stash's own popover, Stash's own links, the theme's styling. */
const TagChip: FC<{ view: ChipHostView }> = ({ view }) => {
  const R = react()
  const HoverPopover = component('HoverPopover') as FC<Record<string, unknown>> | null
  const TagLink = component('TagLink') as FC<Record<string, unknown>> | null
  const faceRef = R.useRef<HTMLSpanElement | null>(null)

  /* The chip's host element is a real tab stop (the controller gives it a
     `tabindex` and a name), so focus and blur are listened for there and
     turned into the crossing the popover already understands. The trigger is
     the face's PARENT, because that div is the element `HoverPopover` hangs
     its own handlers on. */
  R.useEffect(() => {
    const host = view.el
    const trigger = (): Element | null => faceRef.current?.parentElement ?? null
    const onIn = (): void => crossInto(trigger(), true)
    const onOut = (): void => crossInto(trigger(), false)
    host.addEventListener('focus', onIn)
    host.addEventListener('blur', onOut)
    return () => {
      host.removeEventListener('focus', onIn)
      host.removeEventListener('blur', onOut)
    }
  }, [view.el])

  if (!HoverPopover || !TagLink) return null
  const tags = view.tags ?? []
  if (!tags.length) return null

  /* `linkType: 'performer'` is what Stash's own card passes, and it is the
     whole difference between a list that filters PERFORMERS by the tag and
     one that filters scenes. */
  const content = tags.map((t) =>
    R.createElement(TagLink, { key: t.id, tag: t, linkType: 'performer' }),
  )
  return R.createElement(
    HoverPopover,
    {
      /* Stash's own card asks for `bottom` on this chip, and the placement
         decides which side of the pill the list opens on. */
      placement: 'bottom',
      content,
      className: 'refract-grid-chip-trigger',
    },
    R.createElement('span', { className: 'refract-grid-chip-face', ref: faceRef }),
  )
}

/** A count chip: Stash's own tooltip over the anchor the hit layer owns. */
const CountChip: FC<{ view: ChipHostView }> = ({ view }) => {
  const R = react()
  const intl = useHostIntl(R)
  const bs = libs().Bootstrap ?? {}
  const OverlayTrigger = bs.OverlayTrigger as FC<Record<string, unknown>> | undefined
  const Tooltip = bs.Tooltip as FC<Record<string, unknown>> | undefined
  const type = view.type
  const count = view.count ?? 0
  const title = R.useMemo(() => (type ? countTitle(intl, type, count) : ''), [intl, type, count])
  if (!OverlayTrigger || !Tooltip || !type) return null
  return R.createElement(
    OverlayTrigger,
    {
      placement: 'bottom',
      overlay: R.createElement(Tooltip, { id: type + '-count-tooltip' }, title),
    },
    /* The trigger is a transparent face filling the chip, not a second link:
       the anchor it is rendered into is already the link, with the href
       Stash's own `NavUtils` built and an accessible name the bare count does
       not carry. `OverlayTrigger` clones this child and hangs its own
       handlers and ref on it. */
    R.createElement('span', { className: 'refract-grid-chip-face' }),
  )
}

const OneChip: FC<{ view: ChipHostView }> = ({ view }) => {
  const R = react()
  const p = portal()
  if (!p) return null
  const body =
    view.kind === 'tags'
      ? R.createElement(TagChip, { view })
      : R.createElement(CountChip, { view })
  return p(body, view.el)
}

/** Every chip on every visible card. One component, so the grid's own
    component renders it as a single child and never thinks about it again. */
export const CardChipHosts: FC<{ chips: ChipHostView[] }> = ({ chips }) => {
  const R = react()
  return R.createElement(
    R.Fragment,
    null,
    ...chips.map((c) => R.createElement(OneChip, { key: c.key, view: c })),
  ) as ReactElement
}
