/* WHERE THE CANVAS ROW MEETS THE DOM: one host element per drawn card.

   The row draws a picture. Three things a picture cannot do, all of them
   things the theme's own home row does today, and all three somebody else's
   code rather than ours:

   1. A PLUGIN THAT DECORATES A CARD FINDS IT BY CLASS. The Ascension plugin
      collects `.thumbnail-section`, reads the performer's id off an
      `a[href^="/performers/"]` inside it and replaces a `.rating-banner` with
      its rank badge; the Advanced Rating plugin collects `.scene-card`, reads
      the scene's id off an `a[href*="/scenes/"]` and appends its favourite
      button. 6.20 rule 1 is that we theme a third party's surface and never
      reimplement its behaviour, and P4 is that owning a piece of state means
      owning every bug in it: Ascension's rank is a position in a
      whole-library sort it computes itself, and the favourite is a tag write
      against another plugin's data model. So the honest answer is to give
      each plugin's own code the element it looks for.

   2. THE SCENE CARD'S TWO HOVER LISTS ARE refract.js's, and both are
      DELEGATED listeners on `document.body` rather than per-card handlers:
      `initPerformerNameTooltip` opens on `.stash-performer-link
      [data-performer-name]` and `initTagCountPopover` opens on
      `.stash-tag-count`, cloning the chips out of the inline
      `.stash-tag-popup` it finds inside. Delegation is what makes them
      reachable from here at all: an element in this hit layer carrying those
      classes gets the theme's own popover, in the theme's own styling, with
      the theme's own hover bridge and body portal, rather than a copy of any
      of it.

   3. `:hover` ON THE CARD DECIDES WHETHER A THIRD PARTY'S CONTROL IS VISIBLE.
      `13_plugins.css` hides the Advanced Rating heart unless
      `.scene-card:hover`, so the host has to be an ANCESTOR of the elements
      the pointer actually lands on. `:hover` matches every ancestor of the
      hit-test target, which is why the card's rects live inside the host
      rather than beside it.

   The performer host is `grid/src/hosts.ts` unchanged, imported rather than
   copied: it already carries the DOM performer card's class anatomy and the
   three idempotence flags that keep refract.js's own card passes off it. Two
   small functions from `grid/src/grid.ts` are NOT exported there and are
   reproduced below with that said out loud. */

import { CardHost, type CardHostSpec, type Rect } from '../../grid/src/hosts'
import type { PlateHit } from '../../grid/src/plate'

export type { Rect, CardHostSpec }
export { CardHost }

/* ── the caption's row ─────────────────────────────────────────────────
   COPIED, NOT IMPORTED, and the copy is the smaller wrong. `CHIN_GAP`,
   `captionRowH` and `badgeRow` live in `grid/src/grid.ts`, which does not
   export them and which this lane may not edit. The numbers and the reasoning
   are that file's; the comments are shortened. */

/* The chin's own column gap, measured on the DOM card. */
const CHIN_GAP = 2.8
/* The measured `--fs-sm` on this instance at the default root size, for a
   page with no Refract tokens at all. */
const CAPTION_H_FALLBACK = 11.2

let captionH = 0

export function resetCaptionRowH(): void {
  captionH = 0
}

/* THE TOKEN IS RESOLVED, NOT PARSED. `getComputedStyle(body).getPropertyValue`
   hands back `0.8rem`, and the root size on this instance is 14 rather than
   16; read as `0.8 * 16` the row comes out 12.8 against the badge's real 11.2
   and the read-out sits 0.8px low on every card. A never-painted probe span
   is asked instead, once, and the answer is thrown away on a relayout because
   the root size moves with the browser's zoom. */
export function captionRowH(): number {
  if (captionH > 0) return captionH
  try {
    const probe = document.createElement('span')
    probe.style.cssText =
      'position:absolute;left:-9999px;top:0;visibility:hidden;font-size:var(--fs-sm);line-height:1'
    document.body.appendChild(probe)
    const px = parseFloat(getComputedStyle(probe).fontSize)
    probe.remove()
    if (isFinite(px) && px > 0) {
      captionH = px
      return px
    }
  } catch {
    /* no document to ask */
  }
  captionH = CAPTION_H_FALLBACK
  return captionH
}

/* Where the Ascension read-out rides, in the card's own coordinates: the
   caption's row when the plate drew one, the row above the strip when it did
   not, and the strip's own bottom inset when the card draws neither.

   THE ROW IS THE CAPTION'S LINE, NOT THE CAPTION'S TARGET. The plate reports
   the country as a hit box 1.3 line-heights tall, which is what a finger aims
   at; `a.stash-perf-country` on the DOM card is one `--fs-sm` and the badge
   fills it. Same top edge, the badge's own height. */
export function badgeRowFor(hits: PlateHit[], cardW: number, cardH: number): Rect {
  const h = captionRowH()
  const country = hits.find((q) => q.key === 'country')
  if (country) return { x: country.x, y: country.y, w: country.w, h }
  const pills = hits.filter((q) => q.key !== 'country')
  if (pills.length) {
    const left = Math.min(...pills.map((q) => q.x))
    const top = Math.min(...pills.map((q) => q.y))
    return { x: left, y: Math.max(0, top - CHIN_GAP - h), w: Math.max(0, cardW - left * 2), h }
  }
  const inset = CHIN_GAP + h
  return { x: inset, y: Math.max(0, cardH - inset - h), w: Math.max(0, cardW - inset * 2), h }
}

/* ── the scene card's host ─────────────────────────────────────────────── */

/* Everything a card's box would otherwise inherit from being called a scene
   card. None of it paints: the canvas has the whole picture.

   THE NEUTRALISING IS INLINE AND IMPORTANT, for the reason `hosts.ts` gives
   at length: a stylesheet cannot reliably win against a declaration inside an
   `@media` block, and an inline `important` is the one thing in the cascade a
   stylesheet cannot outrank. These are our own elements, so nothing another
   author wrote is overwritten. It is also why this bundle's stylesheet is
   unchanged by this lane, which keeps the shipped `refract-front.css`
   byte-identical and the measuring rig down to one dev plugin. */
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

export function force(el: HTMLElement, decls: Record<string, string>): void {
  for (const k of Object.keys(decls)) el.style.setProperty(k, decls[k], 'important')
}

/* A card in a carousel MOVES, which is the one difference from every grid
   that has taken this pattern. The grids write a host's `left` and `top`
   once; a strip rewrites its position on every frame of a slide, and a
   position written as a layout property fifteen times a frame is exactly the
   cost this page exists to remove. So the box is stated once at the origin
   and the motion is a transform, and `transform` is deliberately kept OUT of
   the neutralised set above so that per-frame write keeps its priority. */
/* THE CARD'S OWN 1px BORDER IS IN THE HOST, AND IT IS NOT DECORATION.

   A third party positions its control against the card's PADDING box:
   `.adv-favourite-card-btn` is `top: 6; right: 6` and `.mv-add-btn` the same,
   and on the DOM card that lands 7px in from the card's outer edge because
   `.scene-card` has a 1px border. Measured with the host's border at zero,
   the heart sat at 6: one pixel out on both axes, on every card.

   So the host carries the same transparent 1px border the DOM card has, which
   costs one pixel of inset on the host's own children and is paid back by
   `HOST_BORDER` below. The canvas draws that border's pixels; this one only
   has to exist so the box a plugin measures from is the box it measures from
   on the DOM card. */
export const HOST_BORDER = 1

export class SceneCardHost {
  /** The positioner. Append this to the hit layer. */
  readonly el: HTMLElement
  /** The card. Append the card's own rects to this. */
  readonly body: HTMLElement

  constructor() {
    /* TWO ELEMENTS, AND THE SECOND ONE IS NOT TIDINESS.

       The card's geometry cannot live on the element that carries
       `scene-card`, because a third party writes to that element's inline
       style. Measured: stash-multiview's own card pass does
       `card.style.position = 'relative'` on every `.scene-card` it finds
       before appending its button, and a plain inline assignment REPLACES the
       inline declaration, priority and all, so the host's
       `position: absolute !important` was gone and every card fell back into
       flow: the row walked diagonally down the page, one card height per
       slot, 192px at a time, while the canvas drew it correctly.

       That is the reverse of the trap `hosts.ts` documents. An inline
       `important` is what a STYLESHEET cannot outrank; it is not what another
       script's inline write cannot outrank, and a stylesheet `!important`
       would have survived this one. This bundle adds no CSS rule, so the
       answer is structural instead, and it is the better one either way: the
       positioner carries no class anyone is looking for, and the card inside
       it is free to be written to. `position: relative` there is what
       multiview wanted anyway, and an absolute write would land in the same
       place, because the card fills its slot and has no offsets of its own. */
    const el = document.createElement('div')
    el.className = 'refract-front-slot'
    force(el, {
      ...BLANK,
      position: 'absolute',
      left: '0',
      top: '0',
      display: 'block',
      float: 'none',
      flex: 'initial',
      'content-visibility': 'visible',
      /* The slot is a positioner and nothing else; the card inside it takes
         the events. */
      'pointer-events': 'none',
      /* A transform is what moves it, so tell the compositor once. */
      'will-change': 'transform',
    })

    const card = document.createElement('div')
    /* `scene-card` is what a third party's `querySelectorAll` finds, and what
       the theme's own `.scene-card:hover` reveal rule reads. */
    card.className = 'refract-front-card scene-card'
    /* Two of refract.js's own idempotence flags, set here rather than added to
       refract.js, so the card is invisible to the two passes that would
       otherwise build one inside it: `data-stash-sc` is `initSceneCards`'s
       "already processed" flag and `_stashTilt` is `cardTiltBind`'s. Not one
       pixel of a card is drawn in the DOM here. */
    card.setAttribute('data-stash-sc', '1')
    ;(card as unknown as { _stashTilt?: boolean })._stashTilt = true
    force(card, {
      ...BLANK,
      /* In flow inside the slot, which it fills, so an inline `position`
         write by another script cannot move it. */
      position: 'relative',
      display: 'block',
      float: 'none',
      flex: 'initial',
      width: '100%',
      height: '100%',
      'content-visibility': 'visible',
      /* See HOST_BORDER. `box-sizing: border-box` is in the blank set, so the
         card's box is still exactly the slot's and only its padding box, the
         one a plugin's `top` and `right` resolve against, moves in by one. */
      border: '1px solid transparent',
      /* The card is the card's own box and the card's own link fills it, so a
         pointer on it is a pointer on the card either way. Leaving it
         hit-testable is what lets a control a plugin appended AFTER the fact
         take a click without a rule of ours reaching into its element:
         `pointer-events` inherits, and a `none` card would make that button
         inert. */
      'pointer-events': 'auto',
    })
    el.appendChild(card)
    this.el = el
    this.body = card
  }

  /** The card's box. Size is written only when the layout changes, because a
      width is a layout property; the position is a transform and is not. */
  size(w: number, h: number): void {
    force(this.el, { width: w + 'px', height: h + 'px' })
  }

  place(x: number, y: number): void {
    this.el.style.setProperty('transform', 'translate3d(' + x + 'px,' + y + 'px,0)', 'important')
  }

  remove(): void {
    this.el.remove()
  }
}

/* The performer host is `grid/src/hosts.ts`'s, moved the same way: `place()`
   there writes `left` and `top` with `important`, so the host is given the
   ORIGIN as its box and carried by a transform, which is the one property
   that file deliberately leaves unforced. */
export function placeCardHost(host: CardHost, x: number, y: number): void {
  host.el.style.setProperty('transform', 'translate3d(' + x + 'px,' + y + 'px,0)', 'important')
}

/* ── wearing the theme's own class without wearing its paint ───────────── */

/* Everything a rect in the hit layer would inherit from carrying one of
   refract.js's own scene-card class names. The classes are worn for exactly
   one reason each, and neither is a look:

   - `.stash-performer-link` is the selector `initPerformerNameTooltip`
     delegates on. Its rule also sets `position: relative`, a `-9px` overlap
     margin, a `transform` transition and a hover `transform`, all of which
     are for a circle sitting in a flex row of circles. Here the circle is on
     the canvas and this is the target over it, positioned by a transform of
     its own, so `position` and `transform` have to be ours and the transition
     has to be off or every avatar target would ease its way across the row
     one slide behind the picture.
   - `.stash-tag-count` is the selector `initTagCountPopover` delegates on.
     Its rule paints the whole pill, which the canvas has already drawn.

   Inline and `important` because the theme's rules are two classes and a
   type; these are our own elements, so nothing another author wrote is
   overwritten, and no rule is added to this bundle's stylesheet. */
const NEUTRAL_TARGET: Record<string, string> = {
  position: 'absolute',
  left: '0',
  top: '0',
  display: 'block',
  margin: '0',
  padding: '0',
  border: '0',
  background: 'none',
  'box-shadow': 'none',
  transition: 'none',
  animation: 'none',
  color: 'transparent',
  'text-shadow': 'none',
  'font-size': '0',
  'line-height': '0',
  'flex-shrink': '1',
  'white-space': 'normal',
  'pointer-events': 'auto',
  /* THE HOVER BRIDGE IS A PSEUDO-ELEMENT AND IT HAS TO NOT BE CLIPPED.
     `.stash-tag-count::after` is an invisible 14px strip above the pill with
     `pointer-events: auto`, so a pointer travelling from the pill up to the
     popover never leaves the pill and the popover never closes underneath it.
     `.refract-front-sub` in this bundle's stylesheet is `overflow: hidden`,
     which would cut that strip off; the DOM badge has no such rule. Nothing
     in these targets has content to clip, so making them visible costs
     nothing and buys the theme's own bridge. */
  overflow: 'visible',
}

export function neutraliseTarget(el: HTMLElement, radius: string): void {
  force(el, { ...NEUTRAL_TARGET, 'border-radius': radius })
}

/* A HOVER LIST HAS TO OPEN ON FOCUS TOO, AND THE THEME'S DOES NOT.

   Both of refract.js's card popovers are opened by a delegated `mouseover`
   listener on `document.body` and closed by a delegated `mouseout`, and
   neither has a keyboard path: on the theme's own card the tag list and the
   performer picture are unreachable without a pointer. The handlers early-out
   only when `e.relatedTarget` is inside the element they matched, so a
   `mouseover` that carries NO related target reads as an arrival from outside
   exactly as a real pointer's does, and is the one door in from here that
   does not mean owning the popover's state.

   Dispatched on the element the delegation matches, so what a keyboard opens
   is the popover the theme renders, in the place the theme puts it. */
export function openOnFocus(el: HTMLElement): void {
  const cross = (type: 'mouseover' | 'mouseout'): void => {
    try {
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, relatedTarget: null }))
    } catch {
      /* an engine without the constructor costs the keyboard route, not the target */
    }
  }
  el.addEventListener('focus', () => cross('mouseover'))
  el.addEventListener('blur', () => cross('mouseout'))
}
