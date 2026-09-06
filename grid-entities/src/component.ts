import type { FC, ReactElement } from 'react'
import {
  pluginApi,
  react,
  setStudioFavorite,
  setTagFavorite,
  type IntlShape,
} from './pluginApi'
import { GridController } from './grid'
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
}

async function setFavourite(kind: Kind, id: string, on: boolean): Promise<void> {
  if (kind === 'studio') return setStudioFavorite(id, on)
  if (kind === 'tag') return setTagFavorite(id, on)
  /* group, gallery and image have no favourite field in Stash's schema, so
     no heart is drawn and this is unreachable */
}

export const EntityGrid: FC<EntityGridProps> = (props) => {
  const R = react()
  const rootRef = R.useRef<HTMLDivElement | null>(null)
  const ctrlRef = R.useRef<GridController | null>(null)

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
        navigate: (id) => push(ROUTE[kind] + id),
        route: push,
        select: (id, selected, shiftKey) => {
          propsRef.current.onSelectChange?.(id, selected, shiftKey)
        },
        isSelecting: () => propsRef.current.selectedIds.size > 0,
        setFavourite: (id, on) => setFavourite(kind, id, on),
      },
      ctxRef.current,
    )
    ctrlRef.current = ctrl
    void ctrl.start(
      propsRef.current.items,
      propsRef.current.selectedIds,
      propsRef.current.zoomIndex,
    )

    /* The palette lives in body classes the accent picker and the light
       toggle flip live, and a class change fires no React render. One poll,
       four times a second, comparing a short signature; it relayouts only
       when something it actually draws has changed. */
    const look = window.setInterval(() => ctrl.refreshConfig(), 250)

    /* The container is Stash's own `.row`, so its width follows the sidebar,
       the window and the zoom slider alike. */
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      let lastW = root.clientWidth
      ro = new ResizeObserver(() => {
        const w = root.clientWidth
        if (Math.abs(w - lastW) < 1) return
        lastW = w
        ctrl.relayout()
      })
      ro.observe(root)
    }

    return () => {
      window.clearInterval(look)
      ro?.disconnect()
      ctrl.stop()
      ctrlRef.current = null
    }
  }, [])

  R.useEffect(() => {
    ctrlRef.current?.setItems(props.items)
  }, [props.items])

  R.useEffect(() => {
    ctrlRef.current?.setSelected(props.selectedIds)
  }, [props.selectedIds])

  R.useEffect(() => {
    ctrlRef.current?.setZoom(props.zoomIndex)
  }, [props.zoomIndex])

  return R.createElement('div', {
    /* Stash's own grid container classes, kept so that the width, the
       negative gutter and Refract's mobile grid rule all still apply: the
       layout maths reads them back off this element rather than restating
       them. `refract-eg-root` only adds position and containment. */
    className: 'row justify-content-center refract-eg-root',
    'data-refract-eg': props.kind,
    ref: rootRef,
  }) as ReactElement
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

/* The count row's words and destinations, both the host's own.

   Cached the way `useRouterHistory` is and for the same reason: which branch
   runs decides how many hooks this fiber calls, and React counts them. Both
   branches call exactly one. */
let cachedUseIntl: (() => IntlShape) | null | undefined

function useDescribeCtx(): DescribeCtx {
  const R = react()
  if (cachedUseIntl === undefined) {
    const fn = pluginApi()?.libraries?.Intl?.useIntl
    cachedUseIntl = typeof fn === 'function' ? fn : null
  }
  let intl: IntlShape | null = null
  if (cachedUseIntl) {
    try {
      intl = cachedUseIntl()
    } catch {
      intl = null
    }
  } else {
    intl = R.useRef<IntlShape | null>(null).current
  }
  return R.useMemo(() => buildCtx(intl), [intl])
}

/* PopoverCountButton's own getTitle: the plural category from intl, the
   countable's message id, and `${count} ${plural}`. */
const PLURALS: Record<string, [string, string]> = {
  scene: ['scene', 'scenes'],
  image: ['image', 'images'],
  gallery: ['gallery', 'galleries'],
  marker: ['marker', 'markers'],
  group: ['group', 'groups'],
  sub_group: ['sub_group', 'sub_groups'],
  performer: ['performer', 'performers'],
  studio: ['studio', 'studios'],
  tag: ['tag', 'tags'],
  o: ['o_counter', 'o_counter'],
}

function buildCtx(intl: IntlShape | null): DescribeCtx {
  const nav = pluginApi()?.utils?.NavUtils ?? null
  if (!intl) return { ...NO_CTX, nav }
  return {
    nav,
    label: (type, count) => {
      const opts = PLURALS[type] ?? [type, type + 's']
      let id = opts[1]
      try {
        id = opts[intl.formatPlural(count) === 'one' ? 0 : 1] || opts[1]
      } catch {
        /* a locale without a plural rule: the plural form */
      }
      try {
        return String(count) + ' ' + intl.formatMessage({ id })
      } catch {
        return String(count) + ' ' + id
      }
    },
  }
}
