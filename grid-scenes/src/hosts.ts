/* WHERE THE CANVAS SCENE CARD MEETS THE THEME'S OWN HOVER LISTS.

   The performer grid's `grid/src/hosts.ts` answers two holes on a canvas
   card: another plugin's element, and the hover list behind a count. The
   scene grid has both holes and the first was closed in scenegrid-fixes F6,
   by the host every card already carries. This file is the second half, and
   it is NOT `grid/src/hosts.ts`'s `CardChipHosts`, for a reason that is a
   measurement rather than a preference.

   WHAT THE THEME'S DOM SCENE CARD ACTUALLY OPENS, read off the live page at
   1440 with the switch off, ten pointer positions across card 0:

     `body.stash-liquid-glass .scene-card .card-popovers { display: none
     !important }` (08_misc_mid.css, "Hide native card popovers - performers
     shown as circles, tags shown in our badge"). So Stash's own tag,
     performer, group, marker, gallery and organised popovers are not on a
     Refract scene card at all: `document.querySelectorAll('.hover-popover-
     content').length` is 0 with the tag chip hovered, and 0 at every one of
     the ten positions. The two hover lists a Refract scene card has are the
     theme's own, both portalled to `body` by refract.js:

       .stash-performer-link[data-performer-name]  ->  .refract-performer-
         name-tooltip-portal, and with `refract-performer-card-hover` on the
         body a mini card: the performer's image above the name.
       .stash-tag-count  ->  .refract-tag-popup-portal, one
         `.stash-tag-popup-chip` per tag, each linking to `/tags/<id>`.

   The ruling for this lane is that each popover shows the same list, item for
   item and HREF for href, as the DOM card's for the same scene. Stash's
   `TagLink` links a tag to a FILTERED SCENE LIST
   (`/scenes?c=(...tags INCLUDES_ALL <id>...)`); the theme's chip links to the
   TAG'S OWN PAGE. So rendering `grid/src/hosts.ts`'s `TagChip` here would put
   a different list, with different links, beside a DOM card showing the
   theme's. The module's PATTERN is what carries over, and it is the same
   pattern F6 used: give the code that already draws the thing the element it
   looks for, and never own its state.

   So a canvas card's tag pill gets a real `.stash-tag-count` anchor with the
   theme's own inline `.stash-tag-popup` inside it, and each performer circle
   gets `.stash-performer-link` and the `data-performer-name` refract.js reads.
   refract.js's own delegated listeners then do the rest, which means the
   portal, the positioning, the styling, the 160ms grace and the travel onto
   the list are Stash-and-Refract's own code and not a copy of it.

   Nothing here paints. Every visible pixel is on the canvas. */

import { hostCapability } from '../../grid/src/hosts'

/* Read-only, and re-exported so the harness can record it: it says which of
   Stash's own popover pieces are in the registry on this instance. They ARE
   available here (HoverPopover and TagLink are both `PatchComponent`s on
   v0.31.1) and are deliberately not used, for the reason above. The line is
   in the diagnostics so a future reader can see the choice was made against a
   live answer rather than an assumption. */
export { hostCapability }

/* THE NEUTRALISING IS INLINE AND IMPORTANT, AND THAT IS NOT BELT AND BRACES.

   The lesson and the helper are `grid/src/hosts.ts`'s. These elements carry
   the theme's own class names, which is the whole point of them, and the
   price is that every rule the theme aims at a tag badge or a performer link
   lands here too: `.stash-tag-count` is a painted accent pill with a border,
   a glow and padding, and `.stash-performer-link` carries `margin-left: -9px`,
   `position: relative` and a `transform: scale(1.18)` on hover, each of which
   would move a hit rect that the canvas draws somewhere else. A stylesheet
   cannot reliably win that argument from outside; an inline declaration with
   `important` is the one thing in the cascade a stylesheet cannot outrank,
   and these are OUR elements, so nothing another author wrote is overwritten.

   `left`, `top`, `width` and `height` are written plainly by the caller, so
   they are not in this set. */
function force(el: HTMLElement, decls: Record<string, string>): void {
  for (const k of Object.keys(decls)) el.style.setProperty(k, decls[k], 'important')
}

/* Everything a tag badge or a performer link would otherwise inherit from
   being called one. None of it paints; the canvas has the whole picture. */
const BLANK: Record<string, string> = {
  position: 'absolute',
  display: 'block',
  float: 'none',
  flex: 'initial',
  margin: '0',
  padding: '0',
  border: '0',
  background: 'none',
  'box-shadow': 'none',
  '-webkit-backdrop-filter': 'none',
  'backdrop-filter': 'none',
  filter: 'none',
  transform: 'none',
  transition: 'none',
  animation: 'none',
  color: 'transparent',
  'font-size': '0',
  'line-height': '0',
  'text-shadow': 'none',
  'text-decoration': 'none',
  'min-width': '0',
  'max-width': 'none',
  'min-height': '0',
  'max-height': 'none',
  'box-sizing': 'border-box',
  overflow: 'visible',
  contain: 'none',
  'content-visibility': 'visible',
  'z-index': 'auto',
  opacity: '1',
  'pointer-events': 'auto',
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

function place(el: HTMLElement, r: Rect): void {
  el.style.left = r.x + 'px'
  el.style.top = r.y + 'px'
  el.style.width = r.w + 'px'
  el.style.height = r.h + 'px'
}

/* A HOVER LIST HAS TO OPEN ON FOCUS TOO, AND THE THEME'S DOES NOT.

   `initTagCountPopover` and `initPerformerNameTooltip` listen for `mouseover`
   and `mouseout` on the body and nothing else, so on the theme's own card
   both lists are unreachable without a pointer. Their state is private to
   refract.js, so the only way in from outside is the event they already
   listen for. A `mouseover` with no `relatedTarget` reads to those handlers
   exactly as an arrival from outside the badge does, which is the same
   crossing `grid/src/hosts.ts` dispatches to open Stash's `HoverPopover` from
   a keyboard. Dispatched on the element itself and allowed to bubble, so the
   list a keyboard opens is the list refract.js renders.

   Patching refract.js would have been the other route and is worse: it is one
   file for the whole theme and this lane may not edit it. */
export function crossInto(el: Element | null, over: boolean): void {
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

/* THE OPEN LIST IS PART OF THE CARD, AND THE BROWSER DOES NOT THINK SO.

   `.refract-tag-popup-portal` is `position: fixed` on the body with
   `pointer-events: auto` while it is shown, and refract.js puts it directly
   OVER the card it belongs to (`top = badge.top - height - 6`). So travelling
   from the badge onto the list leaves the host's subtree, `pointerleave`
   fires, and on the canvas that ends the card's hover and stops the preview
   mid-frame. Measured on the theme's own DOM card, pointer moved onto the
   open list: `.scene-card:hover` goes from 1 to 0, so the DOM card drops its
   own hover there too and its card visibly un-scales while the list it opened
   is still up.

   The ruling for this lane is that the preview keeps playing while a popover
   is open and the drawn card does not move, so the canvas holds the hover
   instead. That is the theme's own stated intent one rule along
   (`08_misc_mid.css`: `.scene-card:has(.stash-performer-popup:hover)`, written
   for the inline popup that this theme now hides), and it is the canvas ahead
   of the DOM card rather than behind it.

   `pointerleave`'s `relatedTarget` is the element being entered, and it is
   read SYNCHRONOUSLY rather than waiting for the portal's own `pointerenter`:
   the boundary events for one move are dispatched old-chain-first, so a hold
   decided on the portal's enter would arrive one event too late and the card
   would blink out and back.

   `pointermove` on the window is the release, because the list can also go
   away without a `pointerleave`: refract.js dismisses it on scroll. It is
   bound only while a hold is live. */
export class PopoverHold {
  private el: HTMLElement | null = null
  private onRelease: ((to: Node | null) => void) | null = null
  private host: HTMLElement | null = null

  /** The theme's portal, which refract.js creates lazily on the first hover
      of any tag badge anywhere. Re-read every time, because it removes and
      rebuilds the element if it ever leaves the document. */
  portal(): HTMLElement | null {
    if (this.el && document.contains(this.el)) return this.el
    this.el = document.querySelector('.refract-tag-popup-portal')
    return this.el
  }

  /** Is `t` inside the open list? */
  holds(t: EventTarget | null): boolean {
    const p = this.portal()
    return !!p && t instanceof Node && p.contains(t)
  }

  /** Keep `host` hovered until the pointer is on neither it nor the list. */
  hold(host: HTMLElement, release: (to: Node | null) => void): void {
    this.release(null)
    this.host = host
    this.onRelease = release
    window.addEventListener('pointermove', this.onMove, { passive: true })
  }

  private onMove = (): void => {
    const p = this.portal()
    const onList = !!p && p.matches(':hover')
    const onCard = !!this.host && this.host.matches(':hover')
    if (!onList && !onCard) this.release(null)
    /* Back on the card is not a release here: the host's own `pointerenter`
       has already fired and taken the hover back, and releasing would clear
       a preview that never stopped. */
    else if (onCard) this.forget()
  }

  private forget(): void {
    this.onRelease = null
    this.host = null
    window.removeEventListener('pointermove', this.onMove)
  }

  release(to: Node | null): void {
    const r = this.onRelease
    this.forget()
    if (r) r(to)
  }

  /** The held card is going away (virtualised out, or the grid stopped). Drop
      the hold WITHOUT its release: the caller is already unmounting the card
      and its preview, and a release would clear a preview that has moved on. */
  dropIf(host: HTMLElement): void {
    if (this.host === host) this.forget()
  }

  /** For the harness: which card is held, and whether the list is up. */
  state(): { held: boolean; open: boolean } {
    const p = this.portal()
    return {
      held: !!this.onRelease,
      open: !!p && p.classList.contains('refract-tag-popup-portal--show'),
    }
  }
}

/* ── the tag badge ────────────────────────────────────────────────────── */

export interface TagChip {
  id: string
  name: string
}

export interface TagHostSpec {
  /** the scene's id, for the href the theme's own badge carries */
  id: string
  /** the card's title, for an accessible name the bare count does not have */
  title: string
  /** the drawn tag pill's box, in the card's own coordinates */
  rect: Rect
  /** the scene's tags in the order its record carries them */
  tags: TagChip[]
  /** what a click on the badge does: the grid routes it in the app */
  onClick: (e: MouseEvent, href: string) => void
}

/** The transparent twin of the theme's own tag badge, over the drawn pill.
    refract.js's `initTagCountPopover` finds it by class and opens the same
    portal it opens for a DOM card. */
export function makeTagHost(spec: TagHostSpec): HTMLAnchorElement {
  const a = document.createElement('a')
  a.className = 'refract-scenegrid-tag stash-tag-count'
  /* The theme's own badge links to the SCENE, not to a tag list:
     `badge.href = sceneId ? "/scenes/" + sceneId : "/tags"`. Href for href. */
  a.href = '/scenes/' + spec.id
  /* The DOM badge's accessible name is its visible text, the bare count.
     There is no text here to read, so the name says what the count is of, the
     way the O pill's and the checkbox's already do. */
  a.setAttribute(
    'aria-label',
    'Tags of ' + spec.title + ', ' + spec.tags.length + '.',
  )
  a.setAttribute('aria-haspopup', 'true')
  force(a, BLANK)
  place(a, spec.rect)

  /* The theme hides the inline list outright
     (`.stash-tag-count .stash-tag-popup { display: none !important }`) and
     reads it as the data source for the portal, cloning href and text off
     each chip. So this is the list, in the record's own order, and it is
     never painted.

     IT IS BUILT ON THE FIRST CROSSING, NOT AT MOUNT, and that is the whole
     difference between a grid that costs 80 nodes for its hover lists and one
     that costs 1,156. Measured on `/performers/5/scenes`, whose 40 scenes
     carry about 25 tags each: filled at mount the page went from 1,403 nodes
     to 2,479, a thousand elements for a list nobody had opened, on the
     surface whose whole reason for existing is that a DOM card's node count
     is the cost. Filled on demand it is 1,483, and every list a pointer or a
     keyboard actually reaches is complete before anything reads it.

     `mouseover` ON THE ANCHOR is what fills it, because refract.js's own
     listener is delegated on `document.body` in the bubble phase: the target
     phase on this element always runs first, whatever the pointer did to get
     here. The focus route fills it itself before dispatching the crossing. */
  const popup = document.createElement('div')
  popup.className = 'stash-tag-popup'
  a.appendChild(popup)
  let filled = false
  const fill = (): void => {
    if (filled) return
    filled = true
    for (const t of spec.tags) {
      const chip = document.createElement('a')
      chip.className = 'stash-tag-popup-chip'
      chip.href = '/tags/' + t.id
      chip.textContent = t.name
      popup.appendChild(chip)
    }
  }
  a.addEventListener('mouseover', fill)

  /* The DOM badge's click goes through refract.js's `stopProp`, which stops
     it reaching the card and then routes it in the app. A bare
     `stopPropagation` here did only the first half, so the browser followed
     the href and reloaded the whole app. The grid owns the routing. */
  const href = a.getAttribute('href') as string
  a.addEventListener('click', (e) => spec.onClick(e, href))
  a.addEventListener('focus', () => {
    fill()
    crossInto(a, true)
  })
  a.addEventListener('blur', () => crossInto(a, false))
  return a
}

/* ── the performer circles ────────────────────────────────────────────── */

/** Turn a circle's hit anchor into the element refract.js's performer tooltip
    looks for. The canvas draws the avatar; this is only where it is. */
export function hostPerformerLink(a: HTMLAnchorElement, name: string): void {
  a.classList.add('stash-performer-link')
  a.dataset.performerName = name
  /* The `title` this anchor used to carry has to GO. The DOM card's circle has
     no `title`: its hover read-out is the portal, and leaving the attribute on
     would give the canvas card two of them, the theme's card and the browser's
     own tooltip, one under the other. The accessible name is on `aria-label`
     either way. */
  a.removeAttribute('title')
  force(a, BLANK)
  a.addEventListener('focus', () => crossInto(a, true))
  a.addEventListener('blur', () => crossInto(a, false))
}

/** Whether refract.js has bound the two delegated listeners these hosts need.
    Not a gate on anything: the file that reads this grid's switch is the file
    that binds them, so it cannot be false where the grid is drawn. It is in
    the diagnostics so a run can say so rather than assume it. */
export function themeHoverListsBound(): { tags: boolean; performers: boolean } {
  const b = document.body as unknown as {
    _refractTagPopupInit?: boolean
    _refractPerfTipInit?: boolean
  }
  return { tags: !!b?._refractTagPopupInit, performers: !!b?._refractPerfTipInit }
}
