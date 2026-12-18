import type { FC, ReactElement } from 'react'
import {
  pluginApi,
  pushAfterPaint,
  react,
  setStudioFavorite,
  setTagFavorite,
  type ConfigurationQuery,
  type IntlShape,
  type MutateFn,
} from './pluginApi'
import { GridController } from './grid'
import { markWebglDown, watchContextLoss } from '../../grid/src/webgl'
import { EntityChipHosts, type ChipHostView } from './chips'
import { NO_CTX, ROUTE, type DescribeCtx, type Kind, type Subject } from './spec'

/* The React half: one div, four effects, no rendering.

   Nothing inside this component is a React child. React owns the container
   and its lifetime; the canvas, the hit rects and the frame loop belong to
   GridController, which is created on mount and stopped on unmount. That
   split is what keeps the DOM at one transparent rect per VISIBLE card
   rather than fifteen to twenty nodes per card on the page.

   7.1's rule is honoured by construction: nothing here moves or re-parents a
   node React manages. Everything we touch, we made. */

export interface EntityGridProps {
  kind: Kind
  items: Subject[]
  selectedIds: Set<string>
  zoomIndex: number
  onSelectChange?: (id: string, selected: boolean, shiftKey: boolean) => void
  /** Stash's own `ImageList.onPreview`, which opens the Lightbox at this
      index. Only `ImageCardGrid` is handed one. */
  onPreview?: (index: number, ev: MouseEvent) => void
  /** The grid could not draw: its WebGL context was lost or refused. The
      switch puts Stash's own grid in its place (grid/src/webgl.ts). */
  onFail?: () => void
}

/* N9. THE FAVOURITE GOES THROUGH STASH'S OWN MUTATION.

   `StudioCard` calls `useStudioUpdate()` and sends
   `{ variables: { input: { id, favorite } } }`; `TagCard` calls
   `useTagUpdate()` with the same shape. Both are `useMutation` hooks over
   Stash's own documents, so the write lands in Apollo's cache and every
   other view of that studio follows. The bundle used to POST the same
   fields to `/graphql` with `fetch`, which the server accepted and Apollo
   never saw: Stash's cached list kept the old value until the page was
   reloaded.

   The bare fetch stays as the floor, for a host that does not publish
   `StashService` (the hook is not in the plugin API's documented contract).
   It is a named fallback rather than the path. */
async function setFavourite(
  kind: Kind,
  mutate: MutateFn | null,
  id: string,
  on: boolean,
): Promise<void> {
  if (kind !== 'studio' && kind !== 'tag') {
    /* group, gallery and image have no favourite field in Stash's schema,
       so no heart is drawn and this is unreachable */
    return
  }
  if (mutate) {
    await mutate({ variables: { input: { id, favorite: on } } })
    return
  }
  if (kind === 'studio') return setStudioFavorite(id, on)
  return setTagFavorite(id, on)
}

export const EntityGrid: FC<EntityGridProps> = (props) => {
  const R = react()
  const rootRef = R.useRef<HTMLDivElement | null>(null)
  const ctrlRef = R.useRef<GridController | null>(null)

  /* THE HOVER LISTS BEHIND THE COUNT CHIPS.

     Stash's own popover pieces are React components, so they have to be in a
     React tree, and they have to be in THIS one: `HoverPopover`, `TagLink`
     and the router `Link` inside every row read Stash's configuration, intl
     and router contexts, which are above this fiber and nowhere else. They
     are portalled out of here into the stage elements the controller made,
     so the DOM stays one transparent rect per chip plus one empty stage, and
     the components stay under the providers they need. The list changes only
     when a card mounts or unmounts; the controller says so and never per
     frame. */
  const [chips, setChips] = R.useState<ChipHostView[]>([])
  const liveRef = R.useRef(true)

  /* The current props, read by the controller's own event handlers without
     re-creating them. A handler that closed over the props would go stale
     the moment Stash re-rendered, and re-binding several hundred listeners
     per render is exactly the DOM churn we removed. */
  const propsRef = R.useRef(props)
  propsRef.current = props

  const history = useRouterHistory()
  const historyRef = R.useRef(history)
  historyRef.current = history

  const ctx = useDescribeCtx()
  const ctxRef = R.useRef(ctx)
  ctxRef.current = ctx

  /* Stash's own favourite mutation, and Stash's own toast for when it
     fails. Both are hooks, so both are called here, unconditionally and in
     a fixed order, and handed to the controller through the ref the other
     callbacks already use (rule 2: this fiber's hook count never varies). */
  const mutate = useFavouriteMutation(props.kind)
  const mutateRef = R.useRef(mutate)
  mutateRef.current = mutate
  const toast = useHostToast()
  const toastRef = R.useRef(toast)
  toastRef.current = toast

  R.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const kind = propsRef.current.kind
    const push = (path: string): void => {
      const h = historyRef.current
      if (h && typeof h.push === 'function') h.push(path)
      else window.location.assign(path)
    }
    const ctrl = new GridController(
      kind,
      root,
      {
        navigate: (id) => pushAfterPaint(() => push(ROUTE[kind] + id)),
        route: push,
        select: (id, selected, shiftKey) => {
          propsRef.current.onSelectChange?.(id, selected, shiftKey)
        },
        isSelecting: () => propsRef.current.selectedIds.size > 0,
        /* Null where the host hands the grid no such callback, which is the
           four types that have no lightbox and any host that stops passing
           it. The controller draws no glyph and mounts no target then. */
        openPreview: propsRef.current.onPreview
          ? (index, ev) => propsRef.current.onPreview?.(index, ev)
          : null,
        setFavourite: (id, on) => setFavourite(kind, mutateRef.current, id, on),
        reportFailure: (message) => {
          const t = toastRef.current
          if (t) t(message)
        },
        chipsChanged: (next) => {
          /* The controller's last act is to publish an empty list so React
             drops its portals before the elements go, and that happens
             inside this effect's own cleanup. A state write after the fiber
             is gone is a write into nothing. */
          if (liveRef.current) setChips(next)
        },
      },
      ctxRef.current,
    )
    ctrlRef.current = ctrl
    /* A grid that cannot draw hands its place to Stash's grid rather than
       leaving its empty box on the page: grid/src/webgl.ts. */
    let gone = false
    const fail = (): void => {
      if (!gone) propsRef.current.onFail?.()
    }
    const unwatch = watchContextLoss(root, fail)
    ctrl
      .start(propsRef.current.items, propsRef.current.selectedIds, propsRef.current.zoomIndex)
      .catch((e: unknown) => {
        /* Pixi's own words for a refused context; a grid stopped mid-start
           or any other error falls back without holding up the next one. */
        if (!gone && /webgl/i.test(String(e))) markWebglDown()
        fail()
      })

    /* The palette lives in body classes the accent picker flips live, and a
       class change fires no React render. One poll,
       four times a second, comparing a short signature; it relayouts only
       when something it actually draws has changed.

       THE READ WAITS FOR A FRAME TO HAVE BEEN DRAWN. The signature is read
       off the body's computed style, and a computed-style read in a timer
       that lands after some script has touched the page makes the browser
       work out the page's style there and then, ahead of the frame that
       would have done it anyway. A timeout posted from a frame callback runs
       after that frame's style and layout are done, so the read finds them
       clean. One tick waits at most a frame longer than it did; a tick that
       finds one still waiting adds nothing, and a hidden tab, which draws no
       frames, reads nothing until it is shown. */
    let lookFrame = 0
    let lookTimer = 0
    const look = window.setInterval(() => {
      if (lookFrame || lookTimer) return
      lookFrame = window.requestAnimationFrame(() => {
        lookFrame = 0
        lookTimer = window.setTimeout(() => {
          lookTimer = 0
          ctrl.refreshConfig()
        }, 0)
      })
    }, 250)

    /* The container is Stash's own `.row`, so its width follows the sidebar,
       the window and the zoom slider alike. It also follows the page's
       scrollbar, which follows the grid's height, which is why this is a
       reflow and not a relayout: see grid/src/sizing.ts for the loop that
       closes when the cards resize with it. */
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      /* start() has just measured it (grid.ts, widthAtStart); measuring
         again here would work the page's layout out a second time over
         start's own writes. */
      let lastW = ctrl.widthAtStart
      ro = new ResizeObserver(() => {
        const w = root.clientWidth
        if (Math.abs(w - lastW) < 1) return
        lastW = w
        ctrl.reflow()
      })
      ro.observe(root)
    }

    return () => {
      gone = true
      unwatch()
      window.clearInterval(look)
      window.cancelAnimationFrame(lookFrame)
      window.clearTimeout(lookTimer)
      ro?.disconnect()
      ctrl.stop()
      liveRef.current = false
      ctrlRef.current = null
    }
  }, [])

  R.useEffect(() => {
    ctrlRef.current?.setItems(props.items)
  }, [props.items])

  /* The interface configuration arrives from Apollo, which means it can
     arrive AFTER the first paint. When it does, the SFW relabel and the
     studio overlay change what a card says, so the controller re-describes
     rather than holding the first answer for the life of the route. */
  R.useEffect(() => {
    ctrlRef.current?.setContext(ctx)
  }, [ctx])

  R.useEffect(() => {
    ctrlRef.current?.setSelected(props.selectedIds)
  }, [props.selectedIds])

  R.useEffect(() => {
    ctrlRef.current?.setZoom(props.zoomIndex)
  }, [props.zoomIndex])

  return R.createElement(
    'div',
    {
      /* Stash's own grid container classes, kept so that the width, the
         negative gutter and Refract's mobile grid rule all still apply: the
         layout maths reads them back off this element rather than restating
         them. `refract-eg-root` only adds position and containment. */
      className: 'row justify-content-center refract-eg-root',
      'data-refract-eg': props.kind,
      ref: rootRef,
    },
    /* Renders nothing HERE: every popover is portalled into a stage element
       the controller owns, so this div still has no in-flow children and the
       row's computed display, gap and padding stay the authentic ones. */
    R.createElement(EntityChipHosts, { chips }),
  ) as ReactElement
}

/* react-router 5, published by Stash as PluginApi.libraries.ReactRouterDOM.
   A missing router is not a reason to fail: the hit target is a real anchor
   and still navigates, it just costs a full page load.

   Which branch is taken is decided ONCE and cached, because the two branches
   are two different hooks and React counts them. PluginApi.libraries is
   fixed for the life of the page, so the cache cannot go stale, and both
   branches call exactly one hook either way. */
let cachedUseHistory: (() => { push: (p: string) => void }) | null | undefined

function useRouterHistory(): { push: (p: string) => void } | null {
  const R = react()
  if (cachedUseHistory === undefined) {
    const fn = pluginApi()?.libraries?.ReactRouterDOM?.useHistory
    cachedUseHistory = typeof fn === 'function' ? fn : null
  }
  if (cachedUseHistory) {
    try {
      return cachedUseHistory()
    } catch {
      return null
    }
  }
  return R.useRef<{ push: (p: string) => void } | null>(null).current
}

/* Stash's own favourite mutation for this grid's type, and its own toast.

   Cached the way `useRouterHistory` is and for the same reason: which branch
   runs decides how many hooks this fiber calls, and React counts them.
   `PluginApi` is fixed for the life of the page, so the cache cannot go
   stale, and every branch below calls exactly one hook. */
let cachedStudioUpdate: (() => [MutateFn, unknown]) | null | undefined
let cachedTagUpdate: (() => [MutateFn, unknown]) | null | undefined
let cachedUseToast: (() => { error: (e: unknown) => void }) | null | undefined
let cachedUseConfiguration: (() => { data?: ConfigurationQuery }) | null | undefined

function useFavouriteMutation(kind: Kind): MutateFn | null {
  const R = react()
  const svc = pluginApi()?.utils?.StashService
  if (cachedStudioUpdate === undefined) {
    const fn = svc?.useStudioUpdate
    cachedStudioUpdate = typeof fn === 'function' ? fn : null
  }
  if (cachedTagUpdate === undefined) {
    const fn = svc?.useTagUpdate
    cachedTagUpdate = typeof fn === 'function' ? fn : null
  }
  /* BOTH are called, on every render, whatever the kind: `kind` is a prop,
     and a hook that runs only for some values of a prop is the "rendered
     more hooks" crash waiting for the first grid that changes type. The one
     this grid does not use is discarded. */
  const studio = cachedStudioUpdate ? useCall(cachedStudioUpdate) : useNothing<[MutateFn, unknown]>()
  const tag = cachedTagUpdate ? useCall(cachedTagUpdate) : useNothing<[MutateFn, unknown]>()
  const pair = kind === 'studio' ? studio : kind === 'tag' ? tag : null
  const fn = pair && typeof pair[0] === 'function' ? pair[0] : null
  return R.useMemo(() => fn, [fn])
}

function useHostToast(): ((message: string) => void) | null {
  const R = react()
  if (cachedUseToast === undefined) {
    const fn = pluginApi()?.hooks?.useToast
    cachedUseToast = typeof fn === 'function' ? fn : null
  }
  const toast = cachedUseToast
    ? useCall(cachedUseToast)
    : useNothing<{ error: (e: unknown) => void }>()
  return R.useMemo(() => {
    if (!toast || typeof toast.error !== 'function') return null
    return (message: string) => {
      try {
        toast.error(new Error(message))
      } catch {
        /* a toast that refuses is not a reason to lose the revert */
      }
    }
  }, [toast])
}

/* One hook, called safely: a host hook that throws (no provider above us,
   for instance) must not take the grid down with it. */
function useCall<T>(fn: () => T): T | null {
  try {
    return fn()
  } catch {
    return null
  }
}
function useNothing<T>(): T | null {
  return react().useRef<T | null>(null).current
}

/* The count row's words and destinations, both the host's own, plus the two
   interface settings the card's own vocabulary depends on. */
let cachedUseIntl: (() => IntlShape) | null | undefined

function useDescribeCtx(): DescribeCtx {
  const R = react()
  if (cachedUseIntl === undefined) {
    const fn = pluginApi()?.libraries?.Intl?.useIntl
    cachedUseIntl = typeof fn === 'function' ? fn : null
  }
  const intl = cachedUseIntl ? useCall(cachedUseIntl) : useNothing<IntlShape>()

  /* `interface.sfwContentMode` relabels the O counter "Likes" and swaps its
     drops for a thumbs-up; `interface.showStudioAsText` decides whether a
     gallery or image card's studio overlay is the name or the logo. Read
     through Stash's own configuration query, so it is the same cached
     result its own components read rather than a second fetch. */
  if (cachedUseConfiguration === undefined) {
    const fn = pluginApi()?.utils?.StashService?.useConfiguration
    cachedUseConfiguration = typeof fn === 'function' ? fn : null
  }
  const cfg = cachedUseConfiguration
    ? useCall(cachedUseConfiguration)
    : useNothing<{ data?: ConfigurationQuery }>()
  const iface = cfg?.data?.configuration?.interface ?? null
  const sfw = iface?.sfwContentMode === true
  const asText = iface?.showStudioAsText === true

  return R.useMemo(() => buildCtx(intl, sfw, asText), [intl, sfw, asText])
}

/* PopoverCountButton's own getTitle: the plural category from intl, the
   countable's message id, and `${count} ${plural}`.

   The O counter is NOT in this table, and putting it here was N1. It is not
   a PopoverCountButton at all: `OCounterButton` formats `o_count` (or
   `o_count_sfw`) on its own, with no count in front of it, and there has
   never been an `o_counter` key in Stash's catalogue. `formatMessage` on a
   missing id returns the id, so a shipped card read "1 o_counter". */
const PLURALS: Record<string, [string, string]> = {
  scene: ['scene', 'scenes'],
  image: ['image', 'images'],
  gallery: ['gallery', 'galleries'],
  marker: ['marker', 'markers'],
  group: ['group', 'groups'],
  sub_group: ['sub_group', 'sub_groups'],
  /* The other half of the group card's related-group chip. Both forms are in
     Stash's catalogue ("Containing Group" / "Containing Groups"), which is
     what lets the chip be labelled after the list it opens. */
  containing_group: ['containing_group', 'containing_groups'],
  performer: ['performer', 'performers'],
  studio: ['studio', 'studios'],
  tag: ['tag', 'tags'],
}

function buildCtx(intl: IntlShape | null, sfw: boolean, studioAsText: boolean): DescribeCtx {
  const nav = pluginApi()?.utils?.NavUtils ?? null
  const base = { nav, sfw, studioAsText }
  if (!intl) return { ...NO_CTX, ...base }
  /* One message id, through Stash's own catalogue. A miss returns the
     FALLBACK rather than the id: react-intl hands back the id it was given,
     which is how a storage key reached a card. */
  const msg = (id: string, fallback: string): string => {
    try {
      const v = intl.formatMessage({ id })
      return v && v !== id ? v : fallback
    } catch {
      return fallback
    }
  }
  return {
    ...base,
    msg,
    label: (type, count) => {
      const forms = PLURALS[type] ?? [type, type + 's']
      let id = forms[1]
      try {
        id = forms[intl.formatPlural(count) === 'one' ? 0 : 1] || forms[1]
      } catch {
        /* a locale without a plural rule: the plural form */
      }
      return String(count) + ' ' + msg(id, id)
    },
  }
}
