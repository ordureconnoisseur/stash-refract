/* THE HOVER LISTS BEHIND A CARD'S COUNTS, on the five entity grids.

   The last thing the canvas studio, tag, group, gallery and image cards did
   not do that the theme's DOM cards do. It is the same hole the performer
   grid closed in `grid/src/hosts.ts` and the home rows closed in
   `pages-front/src/card-hosts.ts`, and this is those two modules' pattern on
   this surface: Stash's own `HoverPopover`, holding Stash's own links, in a
   portal into the hit layer's own element, so the list, its hrefs, its
   keyboard reach and the theme's `.hover-popover-content` styling are
   Stash's rather than a copy of Stash's.

   WHAT IS TAKEN FROM THE SHARED MODULE AND WHAT IS NOT.

   `hostCapability()` is imported from `grid/src/hosts.ts`, read-only, the
   way `renderer.ts` imports the shared tilt. It is the one question with one
   answer for every canvas grid: which of Stash's pieces this host can use,
   asked live, because the registry fills as Stash's lazy chunks load and a
   check that answers once answers no.

   `CardChipHosts` is NOT taken, and the reason is a fact about the module
   rather than a preference. Its `TagChip` passes `linkType: 'performer'` as
   a literal and its `CountChip` covers the four types a performer card
   counts. These five cards need `linkType` studio, group, gallery and image,
   and four list shapes a performer card has none of: a group's scenes, a
   group's containing groups, a gallery's and an image's performers, and an
   image's galleries. There is no seam in the module for any of that, and
   `grid/src` belongs to another lane.

   FOR THE OVERSEER: the honest form is one module for all three callers,
   with `linkType` on the tag chip and an open content slot for the rest.
   The shape below is deliberately the shared module's, function for
   function, so that merge is a move rather than a rewrite. */

import type { FC, ReactElement } from 'react'
import { hostCapability } from '../../grid/src/hosts'
import { pluginApi, react, type React as ReactType } from './pluginApi'
import type { ChipPopover, Subject } from './spec'

/* ── what the host can reach ──────────────────────────────────────────── */

interface BootstrapShape {
  Badge?: unknown
}

interface RouterShape {
  Link?: unknown
}

interface ApiExtras {
  components?: Record<string, unknown>
  ReactDOM?: { createPortal?: (node: unknown, into: Element) => ReactElement }
  libraries?: { Bootstrap?: BootstrapShape; ReactRouterDOM?: RouterShape }
  utils?: { NavUtils?: Record<string, (o: unknown, ...rest: unknown[]) => string> }
}

function extras(): ApiExtras {
  return (pluginApi() ?? {}) as unknown as ApiExtras
}

function component(name: string): unknown {
  return extras().components?.[name] ?? null
}

function portal(): ((node: unknown, into: Element) => ReactElement) | null {
  const fn = extras().ReactDOM?.createPortal
  return typeof fn === 'function' ? fn : null
}

function navUrl(fn: string, o: unknown): string | null {
  const f = extras().utils?.NavUtils?.[fn]
  if (typeof f !== 'function') return null
  try {
    const u = f(o)
    return typeof u === 'string' && u.length > 0 ? u : null
  } catch {
    /* a shape NavUtils did not expect is a name without a link, not a
       broken popover */
    return null
  }
}

/** Everything this surface's popovers need, over `hostCapability`'s answer.
    `Badge` and `Link` are what Stash's own unregistered link components are
    built from, and they are published LIBRARIES rather than components, so
    they are asked for separately. */
export function chipCapability(): {
  HoverPopover: boolean
  TagLink: boolean
  Badge: boolean
  Link: boolean
  NavUtils: boolean
  createPortal: boolean
} {
  const api = extras()
  const cap = hostCapability()
  return {
    HoverPopover: cap.HoverPopover,
    TagLink: cap.TagLink,
    Badge: !!api.libraries?.Bootstrap?.Badge,
    Link: !!api.libraries?.ReactRouterDOM?.Link,
    NavUtils: !!api.utils?.NavUtils,
    createPortal: cap.createPortal,
  }
}

/** True when every list on every one of the five cards can be drawn from
    Stash's own pieces. The console line asks this rather than claiming. */
export function chipsDrawable(): boolean {
  const c = chipCapability()
  return c.HoverPopover && c.TagLink && c.Badge && c.Link && c.createPortal
}

/* ── the titles Stash's own links print ───────────────────────────────── */

function s(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null
}

/* Stash's `TextUtils.fileNameFromPath`, which both title helpers below end
   in. Reproduced rather than imported for the same reason `spec.ts`
   reproduces `galleryTitle`: importing it would mean bundling Stash. */
function basename(path: string | null): string | null {
  if (!path) return null
  const parts = path.split(/[\\/]/)
  return parts[parts.length - 1] || null
}

/** Stash's `objectTitle`: the record's own title, else the first file's
    basename. `SceneLink` prints this. */
function sceneTitle(o: Subject): string {
  const t = s(o.title)
  if (t) return t
  const files = (Array.isArray(o.files) ? o.files : []) as Subject[]
  if (files.length) {
    const b = basename(s(files[0].path))
    if (b) return b
  }
  return ''
}

/** Stash's `galleryTitle`: title, else the first file's basename, else the
    folder's. Note the ORDER: files before folder, which is the opposite way
    round from the card's own name in `spec.ts` and matches Stash's
    `src/core/galleries.ts`, which is what `GalleryLink` calls. */
function galleryLinkTitle(o: Subject): string {
  const t = s(o.title)
  if (t) return t
  const files = (Array.isArray(o.files) ? o.files : []) as Subject[]
  if (files.length) {
    const b = basename(s(files[0].path))
    if (b) return b
  }
  const folder = o.folder as Subject | null | undefined
  if (folder) {
    const b = basename(s(folder.path))
    if (b) return b
  }
  return ''
}

/* Stash's `sortPerformers`: gender order first, then name. The order is part
   of the list, so a popover that showed the same people in a different order
   would not be the same popover. */
const GENDER_ORDER = [
  'FEMALE',
  'TRANSGENDER_FEMALE',
  'MALE',
  'TRANSGENDER_MALE',
  'INTERSEX',
  'NON_BINARY',
]

function genderIndex(g: string | null): number {
  if (!g) return GENDER_ORDER.length
  const i = GENDER_ORDER.indexOf(g)
  return i < 0 ? GENDER_ORDER.length : i
}

function sortPerformers(list: Subject[]): Subject[] {
  const out = list.slice()
  out.sort((a, b) => {
    const ag = s(a.gender)
    const bg = s(b.gender)
    if (ag === bg) return (s(a.name) ?? '').localeCompare(s(b.name) ?? '')
    return genderIndex(ag) - genderIndex(bg)
  })
  return out
}

/* ── Stash's own link components, four of which are not registered ─────── */

/* `TagLink` is a `PatchComponent` and is in `PluginApi.components`, so it is
   used as it is. `SceneLink`, `GalleryLink`, `PerformerLink` and `GroupTag`
   are NOT: they are plain function components in Stash's own modules and
   nothing publishes them. What they render is three elements deep, and every
   one of those elements IS published - `Badge` and `Link` off
   `PluginApi.libraries`, the URL off `PluginApi.utils.NavUtils` - so the
   pieces below are Stash's and only the arrangement is ours. That is the
   same fallback `grid/src/hosts.ts` took for `PopoverCountButton`. */

/** Stash's `CommonLinkComponent`: one `Badge.tag-item.tag-link` holding one
    router `Link`. The class names are what the theme's
    `.hover-popover-content .tag-item.badge` rules find. */
function commonLink(
  R: ReactType,
  key: string,
  link: string,
  className: string | undefined,
  children: unknown,
): ReactElement | null {
  const api = extras()
  const Badge = api.libraries?.Bootstrap?.Badge as FC<Record<string, unknown>> | undefined
  const Link = api.libraries?.ReactRouterDOM?.Link as FC<Record<string, unknown>> | undefined
  if (!Badge || !Link) return null
  return R.createElement(
    Badge,
    {
      key,
      className: 'tag-item tag-link' + (className ? ' ' + className : ''),
      variant: 'secondary',
    },
    R.createElement(Link, { to: link }, children as never),
  )
}

/** Stash's `SceneLink`. `linkType` defaults to `details` on the group card
    and the gallery card alike, so the destination is the scene's own page. */
function sceneLink(R: ReactType, o: Subject): ReactElement | null {
  const id = String(o.id ?? '')
  return commonLink(R, 'scene-' + id, '/scenes/' + id, undefined, sceneTitle(o))
}

/** Stash's `GalleryLink`, same shape, same default. */
function galleryLink(R: ReactType, o: Subject): ReactElement | null {
  const id = String(o.id ?? '')
  return commonLink(R, 'gallery-' + id, '/galleries/' + id, undefined, galleryLinkTitle(o))
}

/** One row of Stash's `PerformerPopoverButton`: the performer's picture as a
    link, then `PerformerLink` under it. The container's class is what the
    theme's `.hover-popover-content .performer-tag-container` rules find, and
    they are the rules that turn this list into the theme's own text list or,
    with the performer-card-hover preference on, into a panel of portraits.
    Both come free, because these are the class names Stash writes. */
function performerRow(
  R: ReactType,
  o: Subject,
  linkType: 'gallery' | 'image',
): ReactElement | null {
  const id = String(o.id ?? '')
  const name = s(o.name) ?? ''
  const url =
    navUrl(linkType === 'gallery' ? 'makePerformerGalleriesUrl' : 'makePerformerImagesUrl', o) ??
    '/performers/' + id
  const api = extras()
  const Link = api.libraries?.ReactRouterDOM?.Link as FC<Record<string, unknown>> | undefined
  if (!Link) return null
  const disambiguation = s(o.disambiguation)
  const body: unknown[] = [R.createElement('span', { key: 'n' }, name)]
  if (disambiguation) {
    body.push(
      R.createElement(
        'span',
        { key: 'd', className: 'performer-disambiguation' },
        ' (' + disambiguation + ')',
      ),
    )
  }
  return R.createElement(
    'div',
    { className: 'performer-tag-container row', key: 'perf-' + id },
    R.createElement(
      Link,
      { to: '/performers/' + id, className: 'performer-tag col m-auto zoom-2' },
      R.createElement('img', {
        className: 'image-thumbnail',
        alt: name,
        src: s(o.image_path) ?? '',
      }),
    ),
    commonLink(R, 'pl-' + id, url, 'd-block', body),
  ) as ReactElement
}

/** Stash's `GroupTag`, which is what `ContainingGroupsCount`'s popover is
    made of: the group's front image as a link, then `GroupLink` with
    `linkType="sub_group"` and the relationship's own description in
    brackets. */
function groupRow(
  R: ReactType,
  entry: { group: Subject; description?: string },
): ReactElement | null {
  const g = entry.group
  const id = String(g.id ?? '')
  const name = s(g.name) ?? ''
  const url = navUrl('makeSubGroupsUrl', g) ?? '/groups/' + id
  const api = extras()
  const Link = api.libraries?.ReactRouterDOM?.Link as FC<Record<string, unknown>> | undefined
  if (!Link) return null
  const body: unknown[] = [name, ' ']
  if (entry.description) {
    body.push(
      R.createElement(
        'span',
        { key: 'd', className: 'group-description' },
        '(' + entry.description + ')',
      ),
    )
  }
  return R.createElement(
    'div',
    { className: 'group-tag-container', key: 'grp-' + id },
    R.createElement(
      Link,
      { to: '/groups/' + id, className: 'group-tag col m-auto zoom-2' },
      R.createElement('img', {
        className: 'image-thumbnail',
        alt: name,
        src: s(g.front_image_path) ?? '',
      }),
    ),
    commonLink(R, 'gl-' + id, url, 'd-block', body),
  ) as ReactElement
}

/** The list one chip opens, built from the record's own array. */
function contentFor(R: ReactType, pop: ChipPopover): unknown[] {
  switch (pop.kind) {
    case 'tags': {
      const TagLink = component('TagLink') as FC<Record<string, unknown>> | null
      if (!TagLink) return []
      return pop.items.map((t) =>
        R.createElement(TagLink, { key: String(t.id ?? ''), tag: t, linkType: pop.linkType }),
      )
    }
    case 'scenes':
      return pop.items.map((o) => sceneLink(R, o)).filter(Boolean)
    case 'galleries':
      return pop.items.map((o) => galleryLink(R, o)).filter(Boolean)
    case 'performers':
      return sortPerformers(pop.items)
        .map((o) => performerRow(R, o, pop.linkType))
        .filter(Boolean)
    case 'groups':
      return pop.items.map((e) => groupRow(R, e)).filter(Boolean)
  }
}

/* ── one chip ─────────────────────────────────────────────────────────── */

/** One popover chip: the element to portal into, and the list it opens. */
export interface ChipHostView {
  /** stable across renders: the entity id, the chip's slot and the serial
      that tells one mount of that slot from the next */
  key: string
  /** the element in the hit layer the popover's own piece is rendered into.
      It is a stage, not the trigger: the trigger is the chip BUTTON, which
      is what a pointer is actually over. */
  el: HTMLElement
  /** the chip button itself, which owns the pointer, the tab stop and the
      focus ring, and which the popover anchors on unless `target` says
      otherwise */
  anchor: HTMLElement
  /** THE BOX THE LIST HANGS ON, where Stash's own is not the control's.
      `ContainingGroupsCount` wraps its link in `HoverPopover`'s trigger
      div, which is 21 tall against the link's 17, and Popper measures the
      reference's bottom: anchoring on the link alone opened the list 6px
      high. Absent means the anchor is the reference, which is every other
      chip on these five cards. */
  target?: HTMLElement
  popover: ChipPopover
}

/* A HOVER LIST HAS TO OPEN ON FOCUS TOO, AND STASH'S DOES NOT.

   `HoverPopover` shows on `onMouseEnter` and hides on `onMouseLeave`, and it
   has nothing else: on Stash's own card every one of these lists is
   unreachable without a pointer. Its `show` state is private, so the only
   way in from outside is the event it already listens for. React synthesises
   enter and leave from the native `mouseover` and `mouseout` by comparing
   `relatedTarget`, so a crossing with NO related target reads as an arrival
   from outside the tree and fires `onMouseEnter` exactly as a real pointer
   does.

   Here it carries the POINTER as well as the keyboard, which is the one
   difference from `grid/src/hosts.ts`. The trigger `HoverPopover` renders is
   a `<div>`, and the element a pointer is over is the chip, which is a
   `<button>`: a div inside a button is not phrasing content, so the trigger
   is not put inside the chip. It sits beside it in the hit layer, drawing
   nothing and taking no pointer, and the chip's own pointer and focus
   crossings are forwarded into it. `HoverPopover`'s own `target` prop then
   anchors the popover on the chip, so the list opens on the pill the user
   aimed at.

   Patching `HoverPopover` on the plugin API would have been the other route
   and is worse: it is one global component, and the patch would reach every
   popover in Stash to serve these. */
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
    /* an engine without the constructor costs the chip's list, not the chip */
  }
}

const OneChip: FC<{ view: ChipHostView }> = ({ view }) => {
  const R = react()
  const HoverPopover = component('HoverPopover') as FC<Record<string, unknown>> | null
  const faceRef = R.useRef<HTMLSpanElement | null>(null)

  /* The chip button is the trigger for every purpose except React's: the
     pointer is over it, the tab stop is on it, and the focus ring is its
     own. Its four crossings become the two `HoverPopover` understands. The
     element they are dispatched on is the face's PARENT, because that div is
     where `HoverPopover` hangs its handlers. */
  R.useEffect(() => {
    const chip = view.anchor
    const trigger = (): Element | null => faceRef.current?.parentElement ?? null
    const onIn = (): void => crossInto(trigger(), true)
    const onOut = (): void => crossInto(trigger(), false)
    chip.addEventListener('pointerenter', onIn)
    chip.addEventListener('pointerleave', onOut)
    chip.addEventListener('focus', onIn)
    chip.addEventListener('blur', onOut)
    return () => {
      chip.removeEventListener('pointerenter', onIn)
      chip.removeEventListener('pointerleave', onOut)
      chip.removeEventListener('focus', onIn)
      chip.removeEventListener('blur', onOut)
      /* A chip that scrolls out from under an open popover has to close it,
         or the list outlives the card it belongs to. */
      onOut()
    }
  }, [view.anchor])

  const p = portal()
  if (!p || !HoverPopover) return null
  const content = contentFor(R, view.popover)
  if (!content.length) return null

  /* `target` is Stash's own prop on `HoverPopover` and it takes a ref. The
     object is rebuilt per render on purpose: it is read during render and
     never stored, and the chip element is fixed for this view's life. The
     REFERENCE is `view.target` where the DOM hangs its list on a box that is
     not the control (the group card's containing-groups half; see
     `ChipHostView`), and the anchor everywhere else. */
  return p(
    R.createElement(
      HoverPopover,
      {
        /* Every one of these lists is `placement="bottom"` on Stash's own
           card, and the placement decides which side of the pill it opens
           on. */
        placement: 'bottom',
        content,
        target: { current: view.target ?? view.anchor },
        className: 'refract-eg-chip-trigger',
      },
      R.createElement('span', { className: 'refract-eg-chip-face', ref: faceRef }),
    ),
    view.el,
  )
}

/** Every popover chip on every visible card. One component, so the grid's
    own component renders it as a single child and never thinks about it
    again, and nothing it renders is in the row's flow. */
export const EntityChipHosts: FC<{ chips: ChipHostView[] }> = ({ chips }) => {
  const R = react()
  return R.createElement(
    R.Fragment,
    null,
    ...chips.map((c) => R.createElement(OneChip, { key: c.key, view: c })),
  ) as ReactElement
}
