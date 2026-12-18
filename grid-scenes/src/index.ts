import './style.css'
import type { FC, ReactElement } from 'react'
import { continuePlaylistDefault, react, whenReady } from './pluginApi'
import { gridEnabled, knownGaps, readCardConfig, unsupportedReason } from './settings'
import { SceneGrid } from './component'
import { premakeRenderer, type CardSubject } from './renderer'
import { webglAvailable, webglDown } from '../../grid/src/webgl'

/* Registration and the fallback gate.

   The override is registered on Stash's own patch point, so Stash keeps the
   toolbar, the filters, the sort, the paging, the zoom slider, the queue and
   the whole of selection state; we are handed the scenes for the current page
   and nothing else. That is the difference between this and
   GRID_REBUILD_PLAN's Phase 1, which mounted on a body class and hid Stash's
   grid: there is no URL to parse, no filter state to translate, and no native
   node to hide. */

interface SceneQueue {
  makeLink?: (id: string, opts: { sceneIndex?: number; continue?: boolean; start?: number }) => string
}

export interface InsteadProps {
  scenes?: unknown[]
  queue?: SceneQueue
  selectedIds?: Set<string>
  zoomIndex?: number
  onSelectChange?: (id: string, selected: boolean, shiftKey: boolean) => void
  fromGroupId?: string
}

type NextFn = (props: InsteadProps) => ReactElement | null

interface SwitchProps {
  next: NextFn
  inner: InsteadProps
}

/* One shared empty set, so a missing prop cannot make the selection effect
   fire on every render with a new object. */
const EMPTY_SELECTION: Set<string> = new Set()

/* The single reader of "should the canvas draw this page". One function so the
   poll and the render can never disagree about it. */
function gateReason(props: InsteadProps): string | null {
  if (!gridEnabled()) return 'setting off'
  if (!Array.isArray(props.scenes)) return 'no scenes prop'
  /* A group's scene list numbers its scenes from the group, which is a piece
     of card furniture this grid does not draw. Stash's own card is the honest
     answer there. */
  if (props.fromGroupId) return 'group scene numbering'
  return unsupportedReason(readCardConfig())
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

function log(msg: string): void {
  try {
    if (window.console && console.info) console.info('[refract-scenegrid] ' + msg)
  } catch {
    /* ignore */
  }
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
       (renderer.ts, premakeRenderer). Read the settings then, not now: they
       may still be loading. */
    whenIdle(() => {
      if (!gridEnabled()) return
      const cfg = readCardConfig()
      if (unsupportedReason(cfg)) return
      premakeRenderer(cfg)
    })

    const R = react()

    /* Stash's own grid, rendered as its own component so that switching
       between it and ours is an ordinary unmount, not a change in how many
       hooks this fiber ran. Calling next(props) straight from the `instead`
       function would run Stash's hooks in OUR fiber, and the first time the
       gate flipped mid-session React would throw "rendered more hooks than
       during the previous render" and blank the page. */
    const NativeGrid: FC<SwitchProps> = (p) => p.next(p.inner)

    /* One stable component type between Stash and either grid, so the gate may
       be re-read on every render without ever reordering hooks. Its own hooks
       are unconditional and always the same count; only the element it RETURNS
       changes, which is an ordinary unmount and mount.

       It polls, because the gate's inputs are body classes the card customiser
       flips live and a class change fires no React render. */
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
         (grid/src/webgl.ts). Stash's grid takes its place until the list is
         left, and a list opened shortly after one did starts there. */
      const lost = R.useRef<boolean | null>(null)
      if (lost.current === null) lost.current = webglDown()
      const onFail = (): void => {
        if (lost.current) return
        lost.current = true
        tick[1]((n) => n + 1)
      }
      const scenes = Array.isArray(props.scenes) ? (props.scenes as CardSubject[]) : null
      const reason = lost.current ? 'no WebGL context' : gateReason(props)
      const gaps = reason ? [] : knownGaps(readCardConfig())

      if (reason !== lastReason) {
        lastReason = reason
        if (reason) log('falling back to the DOM grid: ' + reason)
        else {
          log('drawing the WebGL grid')
          /* Say what is missing rather than letting the user find it. */
          if (gaps.length) log('not drawn: ' + gaps.join('; '))
        }
      }
      if (reason || !scenes) {
        return R.createElement(NativeGrid, p)
      }
      const queue = props.queue
      return R.createElement(SceneGrid, {
        scenes,
        selectedIds: props.selectedIds ?? EMPTY_SELECTION,
        zoomIndex: typeof props.zoomIndex === 'number' ? props.zoomIndex : 1,
        onSelectChange: props.onSelectChange,
        onFail,
        /* Stash builds a playlist link when the list has a queue, so a card
           opened from a filtered list keeps that list as its up-next. Losing
           it would be a lost affordance under P6. */
        /* Stash's own SceneCard passes `continue: configuration.interface
           .continuePlaylistDefault` beside the index, so the DOM card's href
           carries `&continue=true` when the user has that on. Reading the same
           setting is what makes the two links identical. */
        makeLink:
          queue && typeof queue.makeLink === 'function'
            ? (id: string, index: number, start?: number) => {
                try {
                  /* `start` rides with the rest rather than being appended by
                     hand, so the order of the parameters is Stash's own:
                     `onScrubberClick` passes it to the same `makeLink`, which
                     puts `t=` last, after `continue`. */
                  return queue.makeLink!(id, {
                    sceneIndex: index,
                    continue: continuePlaylistDefault(),
                    start,
                  })
                } catch {
                  return null
                }
              }
            : undefined,
      })
    }

    try {
      api.patch!.instead!('SceneCardGrid', function (...args: unknown[]) {
        const next = args.pop() as NextFn
        const props = (args[0] ?? {}) as InsteadProps
        return R.createElement(GridSwitch, { next, inner: props })
      })
      log('registered on SceneCardGrid')
    } catch (e) {
      /* Up to Stash 0.26 a second `instead` on one point threw, so another
         plugin holding this point costs the grid and nothing else. */
      log(
        'could not patch SceneCardGrid: ' + (e instanceof Error ? e.message : String(e)),
      )
    }
  })
}

register()
