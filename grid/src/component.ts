import type { FC, ReactElement } from 'react'
import { pluginApi, pushAfterPaint, react, setFavorite, type ExtraCriteria, type MutateFn } from './pluginApi'
import { GridController } from './grid'
import { markWebglDown, watchContextLoss } from './webgl'
import { CardChipHosts, type ChipHostView } from './hosts'
import type { CardSubject } from './renderer'

/* The React half: one div, three effects, no rendering.

   Nothing inside this component is a React child. React owns the container
   and its lifetime; the canvas, the hit rects and the frame loop belong to
   GridController, which is created on mount and stopped on unmount. That
   split is what keeps the DOM at one transparent rect per VISIBLE card
   rather than fifteen to twenty nodes per card on the page.

   Section 7.1's rule is honoured by construction: nothing here moves or
   re-parents a node React manages. Everything we touch, we made. */

export interface GridProps {
  performers: CardSubject[]
  selectedIds: Set<string>
  zoomIndex: number
  onSelectChange?: (id: string, selected: boolean, shiftKey: boolean) => void
  /** What Stash handed the card grid when it rendered it inside another
      entity's page. It belongs in every count link's URL. */
  extraCriteria?: ExtraCriteria
  /** The grid could not draw: its WebGL context was lost or refused. The
      switch puts Stash's own grid in its place (grid/src/webgl.ts). */
  onFail?: () => void
}

export const PerformerGrid: FC<GridProps> = (props) => {
  const R = react()
  const rootRef = R.useRef<HTMLDivElement | null>(null)
  const ctrlRef = R.useRef<GridController | null>(null)

  /* THE ONE PLACE THIS COMPONENT RENDERS ANYTHING.

     Stash's own hover pieces are React components, so they have to be in a
     React tree, and they have to be in THIS one: `HoverPopover`, `TagLink`
     and the count tooltip all read Stash's configuration, intl and router
     contexts, which are above this fiber and nowhere else. They are portalled
     out of here into the chip elements the controller made, so the DOM stays
     one transparent rect per chip and the components stay under the providers
     they need. The list changes only when a card mounts, unmounts or gets its
     plate; the controller says so and never per frame. */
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

  /* Stash's own favourite mutation, and Stash's own toast for when it
     fails. Both are hooks, so both are called here, unconditionally and in
     a fixed order, and handed to the controller through a ref the way the
     other callbacks are: rule 2 says this fiber's hook count never varies,
     and re-creating the controller when a mutation identity changed would
     tear the whole grid down mid-scroll. */
  const mutate = useFavouriteMutation()
  const mutateRef = R.useRef(mutate)
  mutateRef.current = mutate
  const toast = useHostToast()
  const toastRef = R.useRef(toast)
  toastRef.current = toast

  R.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ctrl = new GridController(root, {
      navigate: (path) =>
        pushAfterPaint(() => {
          const h = historyRef.current
          if (h && typeof h.push === 'function') h.push(path)
          else window.location.assign(path)
        }),
      select: (id, selected, shiftKey) => {
        propsRef.current.onSelectChange?.(id, selected, shiftKey)
      },
      isSelecting: () => propsRef.current.selectedIds.size > 0,
      setFavourite: (id, on) => {
        const m = mutateRef.current
        if (m) return m({ variables: { input: { id, favorite: on } } })
        return setFavorite(id, on)
      },
      reportFailure: (message) => {
        const t = toastRef.current
        if (t) t(message)
      },
      chipsChanged: (next) => {
        /* The controller's last act is to publish an empty list so React
           drops its portals before the elements go, and that happens inside
           this effect's own cleanup. A state write after the fiber is gone is
           a write into nothing. */
        if (liveRef.current) setChips(next)
      },
      extraCriteria: () => propsRef.current.extraCriteria,
    })
    ctrlRef.current = ctrl
    /* A grid that cannot draw hands its place to Stash's grid rather than
       leaving its empty box on the page: webgl.ts. */
    let gone = false
    const fail = (): void => {
      if (!gone) propsRef.current.onFail?.()
    }
    const unwatch = watchContextLoss(root, fail)
    ctrl
      .start(propsRef.current.performers, propsRef.current.selectedIds, propsRef.current.zoomIndex)
      .catch((e: unknown) => {
        /* Pixi's own words for a refused context; a grid stopped mid-start
           or any other error falls back without holding up the next one. */
        if (!gone && /webgl/i.test(String(e))) markWebglDown()
        fail()
      })

    /* The card look lives in body classes the customiser flips live, and a
       class change fires no React render. One poll, four times a second,
       comparing a short signature; it relayouts only when something it
       actually draws has changed. */
    const look = window.setInterval(() => ctrl.refreshConfig(), 250)

    /* The container is Stash's own `.row`, so its width follows the sidebar,
       the window and the zoom slider alike. It also follows the page's
       scrollbar, which follows the grid's height, which is why this is a
       reflow and not a relayout: see sizing.ts for the loop that closes when
       the cards resize with it. */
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
      liveRef.current = false
      window.clearInterval(look)
      ro?.disconnect()
      ctrl.stop()
      ctrlRef.current = null
    }
  }, [])

  R.useEffect(() => {
    ctrlRef.current?.setPerformers(props.performers)
  }, [props.performers])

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
         them. `refract-grid-root` only adds position and containment. */
      className: 'row justify-content-center refract-grid-root',
      ref: rootRef,
    },
    /* Renders nothing here: every chip is portalled into an element the
       controller owns, so this div still has no in-flow children and the
       row's computed display, gap and padding stay the authentic ones. */
    R.createElement(CardChipHosts, { chips }),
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

/* THE FAVOURITE GOES THROUGH STASH'S OWN MUTATION.

   `PerformerCard.Overlays` in v0.31.1 calls `usePerformerUpdate()` and sends
   `{ variables: { input: { id, favorite } } }`. That is a `useMutation` over
   Stash's own document, so the write lands in Apollo's cache and every other
   view of that performer follows it. This bundle used to POST the same two
   fields to `/graphql` with `fetch` under its own operation name: the server
   accepted it and Apollo never saw it, so Stash's cached copy kept the old
   value until the page was reloaded.

   Cached the way `useRouterHistory` is and for the same reason: which branch
   runs decides how many hooks this fiber calls, and React counts them.
   `PluginApi` is fixed for the life of the page, so the cache cannot go
   stale, and every branch below calls exactly one hook. */
let cachedPerformerUpdate: (() => [MutateFn, unknown]) | null | undefined
let cachedUseToast: (() => { error: (e: unknown) => void }) | null | undefined

function useFavouriteMutation(): MutateFn | null {
  const R = react()
  if (cachedPerformerUpdate === undefined) {
    const fn = pluginApi()?.utils?.StashService?.usePerformerUpdate
    cachedPerformerUpdate = typeof fn === 'function' ? fn : null
  }
  const pair = cachedPerformerUpdate
    ? useCall(cachedPerformerUpdate)
    : useNothing<[MutateFn, unknown]>()
  const fn = pair && typeof pair[0] === 'function' ? pair[0] : null
  return R.useMemo(() => fn, [fn])
}

/* Stash's own toast container, so a failed write says so where every other
   Stash failure says it. Stash's own performer card is silent in this case;
   that half is Stash's and this half is ours. */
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

/* The hook a missing host hook is replaced by, so the count is the same
   either way. */
function useNothing<T>(): T | null {
  const R = react()
  return R.useRef<T | null>(null).current
}
