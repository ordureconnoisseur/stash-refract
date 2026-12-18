import type { FC, ReactElement } from 'react'
import { continuePlaylistReady, pluginApi, pushAfterPaint, react } from './pluginApi'
import { GridController } from './grid'
import { markWebglDown, watchContextLoss } from '../../grid/src/webgl'
import type { CardSubject } from './renderer'

/* The React half: one div, four effects, no rendering.

   Nothing inside this component is a React child. React owns the container
   and its lifetime; the canvas, the hit rects and the frame loop belong to
   GridController, which is created on mount and stopped on unmount. That
   split is what keeps the DOM at a handful of transparent rects per VISIBLE
   card rather than the 97 nodes per card the theme's scene card carries.

   7.1's rule is honoured by construction: nothing here moves or re-parents a
   node React manages. Everything we touch, we made. */

export interface GridProps {
  scenes: CardSubject[]
  selectedIds: Set<string>
  zoomIndex: number
  onSelectChange?: (id: string, selected: boolean, shiftKey: boolean) => void
  /** Stash's own queue, so a card opens into the same playlist Stash would */
  /** `start` is the scrubbed moment in seconds, which goes on the end of the
      link as `t=`, after `continue`, exactly where Stash's queue puts it. */
  makeLink?: (id: string, index: number, start?: number) => string | null
  /** The grid could not draw: its WebGL context was lost or refused. The
      switch puts Stash's own grid in its place (grid/src/webgl.ts). */
  onFail?: () => void
}

/* The link for one card, queue and all, or the bare scene path when this list
   has no queue. One function, used for BOTH the anchor's href and the router
   push, so the two can never say different things: the href was the bare path
   while the click handler pushed the queue link, and middle-click, ctrl-click
   and copy-link-address all silently lost the playlist. */
function linkFor(p: GridProps, id: string, index: number, start?: number): string {
  const idx = index >= 0 ? index : p.scenes.findIndex((s) => s.id === id)
  const made = p.makeLink && p.makeLink(id, idx >= 0 ? idx : 0, start)
  if (made) return made
  /* No queue on this list: Stash's own card falls back to the bare path, with
     the scrubbed moment appended when there is one. */
  return '/scenes/' + id + (start === undefined ? '' : '?t=' + start)
}

export const SceneGrid: FC<GridProps> = (props) => {
  const R = react()
  const rootRef = R.useRef<HTMLDivElement | null>(null)
  const ctrlRef = R.useRef<GridController | null>(null)

  /* The current props, read by the controller's own event handlers without
     re-creating them. A handler that closed over the props would go stale the
     moment Stash re-rendered, and re-binding several hundred listeners per
     render is exactly the DOM churn we removed. */
  const propsRef = R.useRef(props)
  propsRef.current = props

  const history = useRouterHistory()
  const historyRef = R.useRef(history)
  historyRef.current = history

  R.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ctrl = new GridController(root, {
      navigate: (id, start) => {
        const link = linkFor(propsRef.current, id, -1, start)
        pushAfterPaint(() => {
          const h = historyRef.current
          if (h && typeof h.push === 'function') h.push(link)
          else window.location.assign(link)
        })
      },
      href: (id, index) => linkFor(propsRef.current, id, index),
      go: (path) => {
        const h = historyRef.current
        if (h && typeof h.push === 'function') h.push(path)
        else window.location.assign(path)
      },
      select: (id, selected, shiftKey) => {
        propsRef.current.onSelectChange?.(id, selected, shiftKey)
      },
      isSelecting: () => propsRef.current.selectedIds.size > 0,
    })
    ctrlRef.current = ctrl
    /* A grid that cannot draw hands its place to Stash's grid rather than
       leaving its empty box on the page: grid/src/webgl.ts. */
    let gone = false
    const fail = (): void => {
      if (!gone) propsRef.current.onFail?.()
    }
    const unwatch = watchContextLoss(root, fail)
    ctrl
      .start(propsRef.current.scenes, propsRef.current.selectedIds, propsRef.current.zoomIndex)
      .catch((e: unknown) => {
        /* Pixi's own words for a refused context; a grid stopped mid-start
           or any other error falls back without holding up the next one. */
        if (!gone && /webgl/i.test(String(e))) markWebglDown()
        fail()
      })

    /* The queue's `continue` default is a server read, so the first cards
       are mounted before it lands. */
    void continuePlaylistReady().then(() => ctrl.refreshHrefs())

    /* The card look lives in body classes the customiser flips live, and a
       class change fires no React render. One poll, four times a second,
       comparing a short signature; it relayouts only when something it
       actually draws has changed. */
    const look = window.setInterval(() => ctrl.refreshConfig(), 250)

    /* The container is Stash's own `.row`, so its width follows the sidebar,
       the window and the zoom slider alike. It also follows the page's
       scrollbar, which follows the grid's height, which is why this is a
       reflow and not a relayout: see grid/src/sizing.ts for the loop
       that closes when the cards resize with it. */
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
      ro?.disconnect()
      ctrl.stop()
      ctrlRef.current = null
    }
  }, [])

  R.useEffect(() => {
    ctrlRef.current?.setScenes(props.scenes)
  }, [props.scenes])

  R.useEffect(() => {
    ctrlRef.current?.setSelected(props.selectedIds)
  }, [props.selectedIds])

  R.useEffect(() => {
    ctrlRef.current?.setZoom(props.zoomIndex)
  }, [props.zoomIndex])

  return R.createElement('div', {
    /* Stash's own grid container classes, kept so the width, the negative
       gutter and Refract's mobile grid rule all still apply: the layout maths
       reads them back off this element rather than restating them.
       `refract-scenegrid-root` only adds position and containment. */
    className: 'row justify-content-center refract-scenegrid-root',
    ref: rootRef,
  }) as ReactElement
}

/* react-router 5, published by Stash as PluginApi.libraries.ReactRouterDOM. A
   missing router is not a reason to fail: the hit target is a real anchor and
   still navigates, it just costs a full page load.

   Which branch is taken is decided ONCE and cached, because the two branches
   are two different hooks and React counts them. PluginApi.libraries is fixed
   for the life of the page, so the cache cannot go stale, and both branches
   call exactly one hook either way. */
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
