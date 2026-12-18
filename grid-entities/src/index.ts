import './style.css'
import type { FC, ReactElement } from 'react'
import { loadRatingOptions, react, whenReady } from './pluginApi'
import { gridEnabled, readCardConfig, unsupportedReason } from './settings'
import { EntityGrid } from './component'
import { chipCapability, chipsDrawable } from './chips'
import {
  ITEMS_PROP,
  KINDS,
  PATCH_POINT,
  describe,
  pageReason,
  type Described,
  type Kind,
  type Subject,
} from './spec'
import { webglAvailable, webglDown } from '../../grid/src/webgl'

/* Registration and the fallback gate, five times over.

   Stash wraps each of these grids in its own patch point, so it keeps the
   toolbar, the filters, the sort, the paging, the zoom slider and the whole
   of selection state; we are handed the items for the current page and
   nothing else. There is no URL to parse, no filter state to translate, and
   no native node to hide.

   FIVE REGISTRATIONS, ONE SETTING. They are one feature and they fail
   independently: a rated studio takes the studio grid back to Stash's cards
   and leaves the other four drawing. */

export interface InsteadProps {
  selectedIds?: Set<string>
  zoomIndex?: number
  onSelectChange?: (id: string, selected: boolean, shiftKey: boolean) => void
  /** `ImageCardGrid` only: opens Stash's Lightbox at that index. It arrives
      in the props Stash computed, which is why the canvas can give the image
      card its lightbox back without reaching for a new mechanism. */
  onPreview?: (index: number, ev: MouseEvent) => void
  [key: string]: unknown
}

type NextFn = (props: InsteadProps) => ReactElement | null

interface SwitchProps {
  next: NextFn
  inner: InsteadProps
  kind: Kind
}

/* One shared empty set, so a missing prop cannot make the selection effect
   fire on every render with a new object. */
const EMPTY_SELECTION: Set<string> = new Set()

function itemsOf(kind: Kind, props: InsteadProps): Subject[] | null {
  const v = props[ITEMS_PROP[kind]]
  return Array.isArray(v) ? (v as Subject[]) : null
}

function log(msg: string): void {
  try {
    if (window.console && console.info) console.info('[refract-entitygrids] ' + msg)
  } catch {
    /* ignore */
  }
}

export function register(): void {
  void whenReady().then((api) => {
    if (!api) {
      log('PluginApi never arrived; the native grids are unchanged')
      return
    }
    /* Decided once: a machine does not grow a GPU mid-session, and the probe
       costs a context. */
    if (!webglAvailable()) {
      log('no WebGL context available; the native grids are unchanged')
      return
    }

    /* One read of Stash's UI config, for the rating system the banner has to
       agree with. It never blocks a grid: until it lands the banner uses
       Stash's own defaults, which is the same race refract.js runs for its
       rating-system body class. */
    void loadRatingOptions()

    const R = react()

    /* Stash's own grid, rendered as its own component so that switching
       between it and ours is an ordinary unmount, not a change in how many
       hooks this fiber ran. Calling next(props) straight from the `instead`
       function would run STASH's hooks (useContainerDimensions, useCardWidth)
       in OUR fiber, and the first time the gate flipped mid-session React
       would throw "rendered more hooks than during the previous render" and
       blank the page. */
    const NativeGrid: FC<SwitchProps> = (p) => p.next(p.inner)

    /* One stable component type between Stash and either grid, so the gate
       may be re-read on every render without ever reordering hooks. Its own
       hooks are unconditional and always the same count; only the element it
       RETURNS changes, which is an ordinary unmount and mount.

       It polls, because the look is in body classes the settings flip live
       and a class change fires no React render. */
    const lastReason = new Map<Kind, string | null | undefined>()

    function gateReason(kind: Kind, props: InsteadProps): { reason: string | null; page: Described[] | null } {
      if (!gridEnabled()) return { reason: 'setting off', page: null }
      const items = itemsOf(kind, props)
      if (!items) return { reason: 'no ' + ITEMS_PROP[kind] + ' prop', page: null }
      const cfgReason = unsupportedReason(readCardConfig())
      if (cfgReason) return { reason: cfgReason, page: null }
      const page = items.map((o) => describe(kind, o))
      return { reason: pageReason(page), page }
    }

    const GridSwitch: FC<SwitchProps> = (p) => {
      const kind = p.kind
      const tick = R.useState(0)
      R.useEffect(() => {
        let seen = gateReason(kind, p.inner).reason
        const t = window.setInterval(() => {
          const now = gateReason(kind, p.inner).reason
          if (now !== seen) {
            seen = now
            tick[1]((n) => n + 1)
          }
        }, 400)
        return () => window.clearInterval(t)
      }, [])
      /* THIS VISIT'S GRID COULD NOT DRAW: its context was lost or refused
         (grid/src/webgl.ts). Stash's grid takes its place until the list is
         left, and a list opened shortly after one did starts there. */
      const lost = R.useRef<boolean | null>(null)
      if (lost.current === null) lost.current = webglDown()
      const onFail = (): void => {
        if (lost.current) return
        lost.current = true
        tick[1]((n) => n + 1)
      }

      const props = p.inner
      const reason = lost.current ? 'no WebGL context' : gateReason(kind, props).reason
      if (reason !== lastReason.get(kind)) {
        lastReason.set(kind, reason)
        if (reason) log(kind + ': falling back to the DOM grid: ' + reason)
        else {
          log(kind + ': drawing the WebGL grid')
          /* NOTHING IS LEFT TO NAME, and that is why this line is now
             conditional rather than unconditional prose.

             The count row's links and labels came back, the rating banner
             is drawn on all four types that carry one and now fades under
             the pointer the way Stash's does, the studio overlay is drawn
             in both its forms and fades with it, an image card's animated
             preview plays under the pointer, the card tilts in 3D with a
             glare sweeping across it, and the hover lists behind the counts
             are Stash's own popovers over the drawn pills.

             The one way a list can still be missing is a host that does not
             publish the pieces it is built from, so the line ASKS rather
             than asserting: `chipsDrawable()` reads
             `PluginApi.components`, `PluginApi.libraries` and
             `PluginApi.ReactDOM` live. On a host that has them, nothing is
             printed, because a console line repeating a sentence the code
             has outgrown is worse than no line at all. */
          if (!chipsDrawable()) {
            const c = chipCapability()
            const missing = (Object.keys(c) as (keyof typeof c)[]).filter((k) => !c[k])
            log(
              kind +
                ": not drawn: the count row's hover popover lists, because" +
                ' this host does not publish ' +
                missing.join(', ') +
                ' (the chips still carry their label and their destination)',
            )
          }
        }
      }

      const items = itemsOf(kind, props)
      if (reason || !items) {
        return R.createElement(NativeGrid, p)
      }
      return R.createElement(EntityGrid, {
        kind,
        items,
        selectedIds: props.selectedIds ?? EMPTY_SELECTION,
        zoomIndex: typeof props.zoomIndex === 'number' ? props.zoomIndex : 1,
        onSelectChange: props.onSelectChange,
        onPreview: typeof props.onPreview === 'function' ? props.onPreview : undefined,
        onFail,
      })
    }

    for (const kind of KINDS) {
      const point = PATCH_POINT[kind]
      try {
        api.patch!.instead!(point, function (...args: unknown[]) {
          const next = args.pop() as NextFn
          const props = (args[0] ?? {}) as InsteadProps
          return R.createElement(GridSwitch, { next, inner: props, kind })
        })
        log('registered on ' + point)
      } catch (e) {
        /* Up to Stash 0.26 a second `instead` on one point threw, so another
           plugin holding this point costs that one grid and nothing else. */
        log(
          'could not patch ' +
            point +
            ': ' +
            (e instanceof Error ? e.message : String(e)),
        )
      }
    }
  })
}

register()
