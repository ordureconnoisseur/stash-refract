import './style.css'
import type { FC, ReactElement } from 'react'
import { react, readStarPrecision, whenReady, type ExtraCriteria } from './pluginApi'
import {
  gridEnabled,
  knownGaps,
  readCardConfig,
  setRatingPrecision,
  unsupportedReason,
} from './settings'
import { PerformerGrid } from './component'
import { premakeRenderer, type CardSubject } from './renderer'
import { webglAvailable, webglDown } from './webgl'

/* Registration and the fallback gate.

   The override is registered on Stash's own patch point, so Stash keeps the
   toolbar, the filters, the sort, the paging, the zoom slider and the whole
   of selection state; we are handed the performers for the current page and
   nothing else. That is the difference between this and the plan's Phase 1,
   which mounted on a body class and hid Stash's grid: there is no URL to
   parse, no filter state to translate, and no native node to hide. */

export interface InsteadProps {
  performers?: unknown[]
  selectedIds?: Set<string>
  zoomIndex?: number
  onSelectChange?: (id: string, selected: boolean, shiftKey: boolean) => void
  extraCriteria?: unknown
}

type NextFn = (props: InsteadProps) => ReactElement | null

interface SwitchProps {
  next: NextFn
  inner: InsteadProps
}

/* One shared empty set, so a missing prop cannot make the selection effect
   fire on every render with a new object. */
const EMPTY_SELECTION: Set<string> = new Set()

/* The single reader of "should the canvas draw this page". One function so
   the poll and the render can never disagree about it. */
function gateReason(props: InsteadProps): string | null {
  if (!gridEnabled()) return 'setting off'
  if (!Array.isArray(props.performers)) return 'no performers prop'
  return unsupportedReason(readCardConfig())
}

function log(msg: string): void {
  try {
    if (window.console && console.info) console.info('[refract-grid] ' + msg)
  } catch {
    /* ignore */
  }
}

/* After the first page's own work: a pause, then the browser's next idle
   period (or a timer where there is no idle callback). */
function whenIdle(fn: () => void): void {
  window.setTimeout(() => {
    const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
    if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 4000 })
    else window.setTimeout(fn, 500)
  }, 1500)
}

export function register(): void {
  void whenReady().then((api) => {
    if (!api) {
      log('PluginApi never arrived; the native grid is unchanged')
      return
    }
    /* Decided once: a machine does not grow a GPU mid-session, and the probe
       costs a context. */
    if (!webglAvailable()) {
      log('no WebGL context available; the native grid is unchanged')
      return
    }

    /* The first visit's renderer, made once the first page has settled
       (renderer.ts, premakeRenderer). */
    whenIdle(() => {
      if (!gridEnabled()) return
      const cfg = readCardConfig()
      if (unsupportedReason(cfg)) return
      premakeRenderer(cfg)
    })

    /* Asked for here rather than at the first bake, so the answer is
       usually in hand before a card is drawn. It is not awaited: the config
       poll compares a signature that carries the precision, so a late answer
       rebakes within 250ms rather than leaving a wrong number on screen.
       A failure leaves Stash's own default, which is what a fresh install
       has. */
    void readStarPrecision()
      .then((p) => setRatingPrecision(p))
      .catch(() => {
        log('could not read the rating precision; assuming full stars')
      })

    const R = react()

    /* Stash's own grid, rendered as its own component so that switching
       between it and ours is an ordinary unmount, not a change in how many
       hooks this fiber ran. Calling next() straight from the `instead`
       function would run Stash's hooks in OUR fiber, and the first time the
       gate flipped mid-session React would throw "rendered more hooks than
       during the previous render" and blank the page. */
    const NativeGrid: FC<SwitchProps> = (p) => p.next(p.inner)

    /* One stable component type between Stash and either grid, so the gate
       may be re-read on every render without ever reordering hooks. Its own
       hooks are unconditional and always the same count; only the element it
       RETURNS changes, which is an ordinary unmount and mount.

       It polls, because the gate's inputs are body classes the card
       customiser flips live and a class change fires no React render. Without
       the poll, switching to the Classic performer card while sitting on the
       list left the canvas drawing the playing card until something else
       happened to re-render. Measured: `gridRoot: true, nativeCards: 0` after
       the class came off. */
    let lastReason: string | null | undefined
    const GridSwitch: FC<SwitchProps> = (p) => {
      const props = p.inner
      const tick = R.useState(0)
      R.useEffect(() => {
        let seen = gateReason(p.inner)
        const t = window.setInterval(() => {
          const now = gateReason(p.inner)
          if (now !== seen) {
            seen = now
            tick[1]((n) => n + 1)
          }
        }, 400)
        return () => window.clearInterval(t)
      }, [])
      /* THIS VISIT'S GRID COULD NOT DRAW: its context was lost or refused
         (webgl.ts). Stash's grid takes its place until the list is left, and
         a list opened shortly after one did starts there. */
      const lost = R.useRef<boolean | null>(null)
      if (lost.current === null) lost.current = webglDown()
      const onFail = (): void => {
        if (lost.current) return
        lost.current = true
        tick[1]((n) => n + 1)
      }
      const performers = Array.isArray(props.performers)
        ? (props.performers as CardSubject[])
        : null
      const reason = lost.current ? 'no WebGL context' : gateReason(props)
      const gaps = reason ? [] : knownGaps(readCardConfig())

      if (reason !== lastReason) {
        lastReason = reason
        if (reason) log('falling back to the DOM grid: ' + reason)
        else {
          log('drawing the WebGL grid')
          /* Say what is missing rather than letting the user find it. */
          if (gaps.length) log('not drawn yet: ' + gaps.join('; '))
        }
      }
      if (reason || !performers) {
        return R.createElement(NativeGrid, p)
      }
      return R.createElement(PerformerGrid, {
        performers,
        selectedIds: props.selectedIds ?? EMPTY_SELECTION,
        zoomIndex: typeof props.zoomIndex === 'number' ? props.zoomIndex : 1,
        onSelectChange: props.onSelectChange,
        /* Passed straight through to the count links, the way Stash's own
           card passes it to `PerformerCard.Popovers`. A grid rendered inside
           a tag's or a studio's page carries the parent as a second criterion
           and the canvas card dropped it. */
        extraCriteria: props.extraCriteria as ExtraCriteria | undefined,
        onFail,
      })
    }

    try {
      api.patch!.instead!('PerformerCardGrid', function (...args: unknown[]) {
        const next = args.pop() as NextFn
        const props = (args[0] ?? {}) as InsteadProps
        return R.createElement(GridSwitch, { next, inner: props })
      })
      log('registered on PerformerCardGrid')
    } catch (e) {
      /* Up to Stash 0.26 a second `instead` on one point threw, so another
         plugin holding this point costs the grid and nothing else. */
      log(
        'could not patch PerformerCardGrid: ' +
          (e instanceof Error ? e.message : String(e)),
      )
    }
  })
}

register()
