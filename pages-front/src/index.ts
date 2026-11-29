import './style.css'
import type { FC, ReactElement } from 'react'
import { componentReady, log, react, whenReady } from './pluginApi'
import { readFrontConfig } from './settings'
import {
  announceRow,
  budgetLimits,
  budgetReport,
  dropRow,
  loadContinueDefault,
  makeCarouselRow,
  makeOwnedFront,
  noteSwitchChange,
  pageGateReason,
  releaseSwitch,
  rowGateReason,
  rowLogLine,
  rowOrder,
  rowResolving,
  setPageFacts,
  switchReport,
  type RowProps,
} from './component'

/* Registration and the two gates.

   TWO PATCH POINTS, and the split is a phase 0 finding rather than the shape
   the brief assumed. `FrontPage` is where the page's identity lives: the
   setting, the body class the theme stands down on, and the page-level
   fallback. But the CARDS cannot be owned there. Stash's FrontPage renders a
   `Control` per configured row, and `Control` resolves a saved filter through
   `useFindSavedFilter` and builds a `ListFilterModel` from its
   `object_filter`. Neither `Control` nor `ListFilterModel` is on the plugin
   API, and `ListFilterModel.configureFromSavedFilter` walks every criterion
   type's `setFromSavedCriterion`. Rebuilding that to own the page would be
   reimplementing Stash's filter model, which rule 4 of the lane template
   exists to forbid, and it would be wrong the first time a criterion changed
   shape upstream. On this instance one of the three home rows IS a saved
   filter, so it is the common case rather than a corner.

   `FilteredRecommendationRow` is one level down and is handed everything:
   the heading, the see-all URL, the count, the loading flag, the finished
   `ListFilterModel`, and the card elements Stash built from the query it
   already ran. So the page is owned at the top, the cards are owned at the
   row, and a row type this bundle does not draw renders Stash's own
   carousel untouched. Section 6.1's rule about one reader per question is
   why the gate is written once, in `rowGateReason`, and read by both the
   render and the poll. */

type NextFn = (props: unknown) => ReactElement | null

interface SwitchProps<P> {
  next: NextFn
  inner: P
}

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas')
    const gl =
      c.getContext('webgl2') ?? c.getContext('webgl') ?? c.getContext('experimental-webgl')
    if (!gl) return false
    const lose = (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')
    if (lose) lose.loseContext()
    return true
  } catch {
    return false
  }
}

export function register(): void {
  void whenReady().then(async (api) => {
    if (!api) {
      log('PluginApi never arrived; the theme keeps the front page')
      return
    }
    /* Decided once: a machine does not grow a GPU mid-session, and the probe
       costs a context. */
    const hasGL = webglAvailable()
    if (!hasGL) log('no WebGL context available; the theme keeps the front page')

    const R = react()
    setPageFacts(loadContinueDefault())
    /* The registry fills as Stash's lazy chunks load. Nothing here needs it
       at registration time, but asking now turns "the row header is missing"
       into a log line rather than a mystery. */
    void componentReady('RecommendationRow').then((c) => {
      if (!c) log('Stash never registered RecommendationRow; rows use a plain header')
    })

    const useOwnedFront = makeOwnedFront()
    const CarouselRow = makeCarouselRow()

    /* Stash's own ROW, rendered as its own component type so that switching
       between it and ours is an ordinary unmount rather than a change in how
       many hooks a fiber ran. Calling next() straight from an `instead`
       function runs STASH's hooks in OUR fiber, and the first time a row's
       gate flipped mid-session React would throw "rendered more hooks than
       during the previous render" and blank the page. The grid's build log
       records the same trap. */
    const NativeRow: FC<SwitchProps<RowProps>> = (p) => p.next(p.inner)

    /* THE PAGE IS THE OTHER WAY ROUND, and has to be (1.25.1, forum #219).
       Its patch returns STASH'S OWN TREE, unwrapped, because that return
       value is what every other plugin's `after` patch on `FrontPage` is
       handed. Stash Curator puts its home rows on the page by finding
       `.recommendations-container` in it and swapping its own lanes into the
       list; any plugin that adds rows the supported way does the same. When
       this returned an element of our own type with Stash's page rendered
       inside it, there was nothing there to find, and Curator's rows were gone
       with the switch on or off.

       So the page's hooks run in FrontPage's own fiber, before Stash's, and
       next() is called on EVERY render whatever the gate says. That is what
       makes calling it from here safe: the trap above is a call that happens
       on some renders and not others, and this one never skips. The gate
       decides only whether the owned page's effect runs, not which hooks do.
       It also stops a remount the old shape had: with a second plugin's
       `instead` on this point, Stash hands over a new Proxy as `next` on every
       render, and rendering it as a component type remounted the page each
       time.

       It polls because the gate's input is a localStorage key, and a change
       to it fires no React render. */
    let lastPageReason: string | null | undefined
    const usePageSwitch = (): void => {
      const tick = R.useState(0)
      const reason = hasGL ? pageGateReason() : 'no WebGL context'
      if (reason !== lastPageReason) {
        lastPageReason = reason
        if (reason) log('falling back to the theme front page: ' + reason)
        else log('drawing the owned front page')
      }
      useOwnedFront(reason === null)
      R.useEffect(() => {
        let seen = pageGateReason()
        const t = window.setInterval(() => {
          /* The key is latched for this visit, so a change to it is reported
             here rather than acted on. */
          noteSwitchChange()
          const now = pageGateReason()
          if (now !== seen) {
            seen = now
            tick[1]((n) => n + 1)
          }
        }, 400)
        /* THE LATCH IS THE ROUTE'S, and this effect is the route's lifetime:
           `FrontPage` unmounts on a navigation away and mounts again on the
           way back, which is exactly when the help text says the switch takes
           effect. */
        return () => {
          window.clearInterval(t)
          releaseSwitch()
        }
      }, [])
    }

    /* Every row's gate decision, published for the harness. A canvas has
       nothing to inspect, so without this "did this row fall back, and why"
       is unanswerable from a probe, and 10.1's rule is that an unmeasurable
       claim is an unproven one. */
    const gates = new Map<number, { props: RowProps; rendered: string | null }>()
    let nextGateId = 0
    ;(window as unknown as { __refractFrontGates?: () => unknown }).__refractFrontGates = () => ({
      config: readFrontConfig(),
      /* THE PAGE'S OWN GATE, and the latch behind it. Without these three the
         only evidence that a change to the switch was deferred rather than
         half-applied is the page looking right, and 10.1's rule is that an
         unmeasurable claim is an unproven one. `stored` is what the key says
         now, `latched` is what this visit committed to, and `deferred` is
         whether the log has said so. */
      page: pageGateReason(),
      switch: switchReport(),
      /* What the budget IS, and what it was spent against. The per-row report
         below says which rows got one; without this there is no way to say
         why the number was eight rather than seven, which is the difference
         between a page that is sharing the browser's contexts with a grid and
         a page that has lost one. */
      limits: budgetLimits(),
      /* The budget, per row, in DOCUMENT order: what each row wants, what it
         was granted and whether its renderer failed. Without this the answer
         to "why is there a Stash carousel at row 4" is a guess. */
      budget: budgetReport(),
      rows: [...gates.entries()].map(([id, g]) => ({
        id,
        url: g.props.url ?? null,
        /* what the last render decided, and what the gate says RIGHT NOW.
           The two disagreeing is the tell that a re-render never happened.
           Both are THIS row's own reason: the old read-out asked a global
           "is there budget left" and so reported the same sentence for every
           row on the page, including the ones that were drawing. */
        rendered: g.rendered,
        live: rowGateReason(id, g.props),
      })),
    })

    const RowSwitch: FC<SwitchProps<RowProps>> = (p) => {
      const tick = R.useState(0)
      const id = R.useRef(-1)
      if (id.current < 0) id.current = nextGateId++
      /* The poll reads the CURRENT props through a ref, not the first
         render's through the effect's closure. Measured, and it is the kind
         of bug that looks like nothing: a row's first render happens while
         Stash's query is still in flight, so the closed-over props carry
         `loading: true`, and `rowGateReason` short-circuits on that before it
         ever looks at a body class. The poll then compared "still loading"
         with "still loading" forever and no customiser change could ever
         reach it. It looked correct because the RENDER path used the current
         props and drew the right thing on first paint; only a class flipped
         mid-session showed it, and only because the harness publishes the
         rendered decision beside the live one. */
      const propsRef = R.useRef(p.inner)
      propsRef.current = p.inner
      /* WHAT THIS ROW LAST RENDERED, which is what the poll is for. The poll
         used to compare the gate against the gate's own previous answer, and a
         row whose render had already decided one thing while the effect's
         first read saw another then agreed with itself forever and never
         re-rendered: that is how two canvas rows survived the page handing
         back. The question the poll exists to ask is "does the gate still
         agree with what is on screen", so it asks that. */
      const renderedRef = R.useRef<string | null>(null)
      R.useEffect(() => {
        const mine = id.current
        let seen = rowGateReason(mine, propsRef.current)
        const t = window.setInterval(() => {
          const now = rowGateReason(mine, propsRef.current)
          /* The log's own baseline is separate, and stays the gate's previous
             answer: a row announces a CHANGE of outcome, and a re-render it
             did not need is not one. */
          if (now !== renderedRef.current) tick[1]((n) => n + 1)
          if (now !== seen) {
            seen = now
            /* THE ROW INDEX IS THE DOCUMENT'S, NOT THIS GATE'S. The id is the
               order rows first rendered, which on an eleven-row page reads
               0 to 10 in the order 1, 3, 5, 7, 9, 0, 2, 4, 6, 10: a reader
               matching `row 7` in the log to the eighth row on screen was
               matching the wrong row. `rowOrder` is the index in
               `ui.frontPageContent`, which is what the page looks like.

               AND ONLY OUTCOMES ARE LOGGED. A row that has fallen back says
               why; a row that draws says so from the renderer, once it has a
               canvas; the states in between say nothing, because they are the
               page resolving rather than an answer (6.22 rule 2).

               THE LINE SAYS WHAT THE ROW DID AND THEN WHY. A reason on its
               own left the reader to work out what had happened to the row
               from it: `past the page limit of 8 canvas rows` is the cause,
               and `Stash's carousel` is the outcome the user is looking at.
               `announceRow` holds it until the rows above it have spoken. */
            if (now !== null && !rowResolving(now)) announceRow(rowOrder(mine), rowLogLine(now))
          }
        }, 400)
        return () => {
          window.clearInterval(t)
          gates.delete(mine)
          dropRow(mine)
        }
      }, [])
      /* A row whose renderer failed re-renders through this, so the failure
         reaches the gate rather than leaving an empty strip on the page. */
      const onFail = R.useRef<() => void>(() => {})
      onFail.current = () => tick[1]((n) => n + 1)
      const reason = rowGateReason(id.current, p.inner)
      renderedRef.current = reason
      gates.set(id.current, { props: p.inner, rendered: reason })
      if (reason) return R.createElement(NativeRow, p)
      return R.createElement(CarouselRow, {
        ...p.inner,
        refractRowId: id.current,
        refractOnFail: () => onFail.current(),
      })
    }

    try {
      api.patch!.instead!('FrontPage', function (this: unknown, ...args: unknown[]) {
        const next = args.pop() as (...a: unknown[]) => ReactElement | null
        usePageSwitch()
        return next.apply(this, args)
      })
      log('registered on FrontPage')
    } catch (e) {
      /* Up to Stash 0.26 a second `instead` on one point threw, so another
         plugin holding this point costs the owned page and nothing else. */
      log('could not patch FrontPage: ' + (e instanceof Error ? e.message : String(e)))
      return
    }

    try {
      api.patch!.instead!('FilteredRecommendationRow', function (...args: unknown[]) {
        const next = args.pop() as NextFn
        const props = (args[0] ?? {}) as RowProps
        /* One component type, always: `RowSwitch`'s own gate answers "the
           owned front page is not mounted" first, so a recommendation row
           anywhere else in Stash renders Stash's own. */
        return R.createElement(RowSwitch, { next, inner: props })
      })
      log('registered on FilteredRecommendationRow')
    } catch (e) {
      log(
        'could not patch FilteredRecommendationRow: ' +
          (e instanceof Error ? e.message : String(e)),
      )
    }
  })
}

register()
