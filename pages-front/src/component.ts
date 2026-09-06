import type { FC, ReactElement, ReactNode } from 'react'
import { component, gql, log, pluginApi, react } from './pluginApi'
import { RowController } from './row'
import { contextsAvailable } from './renderer'
import {
  configSignature,
  knownGaps,
  readFrontConfig,
  rowUnsupportedReason,
  type RowKind,
} from './settings'
import { readPerformer, readScene, type Subject } from './subject'

/* The React halves. Two components, both thin: React owns a container and
   its lifetime, and everything inside belongs to a controller that is created
   on mount and stopped on unmount. Section 7.1 is honoured by construction:
   nothing here moves or re-parents a node React manages. Everything we touch,
   we made. */

export const BODY_CLASS = 'refract-owned-front'

/* Page state the rows read. A module singleton rather than a context, because
   the rows are registered on their own patch point and are only ever rendered
   inside this page: a context would add a provider boundary for a fact that
   is already global to the document. */
export const page = {
  mounted: false,
  canvasRows: 0,
}

/* `continuePlaylistDefault` decides whether a scene link carries
   `continue=true`, and Stash's own card reads it from the configuration
   context, which is not on the plugin API. One guarded query at registration,
   cached for the session, defaulting to Stash's own default. This is the
   page's ONE query; every row's data is the props Stash already passed. */
let continuePlaylist = false
export async function loadContinueDefault(): Promise<void> {
  try {
    const d = await gql<{
      configuration?: { interface?: { continuePlaylistDefault?: boolean | null } }
    }>('query RefractFrontConfig { configuration { interface { continuePlaylistDefault } } }')
    continuePlaylist = !!d.configuration?.interface?.continuePlaylistDefault
  } catch {
    /* a configuration we cannot read is Stash's default, not a failure */
  }
}

/* ── the page ──────────────────────────────────────────────────────────
   The front page's own component. It renders Stash's page as its only child
   rather than rebuilding it, and the reason is a measured one: the rows'
   data comes from `Control`, which resolves a saved filter through
   `useFindSavedFilter` and builds a `ListFilterModel` out of it. Neither
   `Control` nor `ListFilterModel` is on the plugin API, and reimplementing
   the second means reimplementing every criterion's saved-JSON-to-GraphQL
   translation. On this instance one of the three rows is a saved filter, so
   that is not a corner case.

   What this component owns instead is real: the body class the theme stands
   down on, the page-level gate and its log line, and the count of live WebGL
   contexts the rows draw into. The cards themselves are owned one level down,
   at `FilteredRecommendationRow`, which is where Stash hands over a finished
   `ListFilterModel` AND the card elements it built from it. */
export function makeOwnedFront(): FC<{ next: FC<unknown>; inner: unknown }> {
  const R = react()
  return (p) => {
    R.useEffect(() => {
      page.mounted = true
      try {
        document.body.classList.add(BODY_CLASS)
      } catch {
        /* ignore */
      }
      const cfg = readFrontConfig()
      log('owned front page mounted; card signature ' + configSignature(cfg))
      const gaps = knownGaps(cfg)
      if (gaps.length) log('not drawn yet: ' + gaps.join('; '))
      return () => {
        page.mounted = false
        try {
          document.body.classList.remove(BODY_CLASS)
        } catch {
          /* ignore */
        }
      }
    }, [])
    return R.createElement(p.next, p.inner as Record<string, unknown>) as ReactElement
  }
}

/* ── one row ───────────────────────────────────────────────────────────
   `FilteredRecommendationRow` is handed the row's heading, its see-all URL,
   the count, the loading flag, the filter and the finished card elements. We
   keep the first four exactly as they are (they are rendered through Stash's
   own `RecommendationRow`, so the theme's header rules apply unchanged), read
   the entities out of the card elements' props, and draw them.

   The card elements are never rendered, so no hook inside one ever runs and
   none of their DOM is built. That is the whole saving: 270 cards and 19,000
   nodes become one canvas and a rect per visible card. */

export interface RowProps {
  className?: string
  isTouch?: boolean
  filter?: { criteria?: { criterionOption?: { messageID?: string } }[] }
  heading?: ReactNode
  count?: number
  loading?: boolean
  url?: string
  children?: unknown
}

function childArray(children: unknown): unknown[] {
  if (Array.isArray(children)) return children
  if (children == null || children === false) return []
  return [children]
}

/* What this row is, read off the card elements Stash built. A row whose
   children are not all one kind we draw is a row we hand back, which is what
   "the page is never worse than today" means in code. */
export function readRow(
  props: RowProps,
): { kind: RowKind; items: Subject[] } | null {
  const kids = childArray(props.children)
  if (!kids.length) return null
  const scenes: Subject[] = []
  const performers: Subject[] = []
  for (const k of kids) {
    const s = readScene(k, continuePlaylist)
    if (s) {
      scenes.push(s)
      continue
    }
    const p = readPerformer(k)
    if (p) {
      performers.push(p)
      continue
    }
    return null
  }
  if (scenes.length && performers.length) return null
  if (scenes.length) return { kind: 'scene', items: scenes }
  if (performers.length) return { kind: 'performer', items: performers }
  return null
}

/* Stash warns on a saved filter carrying a criterion this build does not
   understand, with a hover popover in the row header. Detecting one means
   `instanceof UnsupportedCriterion`, and the class is not on the plugin API;
   its option's `messageID` is, and it is the discriminator the class exists
   to carry. A row with one goes back to Stash rather than losing the warning:
   nothing Stash shows may disappear (rule 8), and a warning is the last thing
   to drop. */
function hasUnsupportedCriteria(props: RowProps): boolean {
  const criteria = props.filter?.criteria
  if (!Array.isArray(criteria)) return false
  return criteria.some((c) => c?.criterionOption?.messageID === 'unsupported_criterion')
}

/* The gate runs on a 400ms poll as well as on every render, so it reads the
   row's KIND rather than building its whole item list: a full read allocates
   an object per card, and forty of those two and a half times a second, per
   row, for a question answered by the first child, is the kind of quiet waste
   that ends up in a profile. */
function readRowKind(props: RowProps): RowKind | null {
  const kids = childArray(props.children)
  if (!kids.length) return null
  const first = kids[0]
  if (readScene(first, false)) return 'scene'
  if (readPerformer(first)) return 'performer'
  return null
}

export function rowGateReason(props: RowProps): string | null {
  if (!page.mounted) return 'the owned front page is not mounted'
  if (hasUnsupportedCriteria(props)) return 'the filter carries an unsupported criterion'
  if (props.loading) return 'still loading'
  const reason = rowUnsupportedReason(readFrontConfig(), readRowKind(props))
  if (reason) return reason
  if (!contextsAvailable()) return 'no WebGL context budget left on this page'
  return null
}

export function makeCarouselRow(): FC<RowProps> {
  const R = react()
  const Link = pluginApi()?.libraries?.ReactRouterDOM?.Link as FC<{ to: string }> | undefined
  const Intl = (pluginApi() as unknown as {
    libraries?: { Intl?: { FormattedMessage?: FC<{ id: string }> } }
  })?.libraries?.Intl
  const FormattedMessage = Intl?.FormattedMessage

  return (props) => {
    const rootRef = R.useRef<HTMLDivElement | null>(null)
    const ctrlRef = R.useRef<RowController | null>(null)
    const read = readRow(props)
    const kind: RowKind = read ? read.kind : 'scene'
    const items = read ? read.items : []

    const itemsRef = R.useRef(items)
    itemsRef.current = items
    const history = useRouterHistory()
    const historyRef = R.useRef(history)
    historyRef.current = history

    R.useEffect(() => {
      const root = rootRef.current
      if (!root) return
      page.canvasRows++
      const ctrl = new RowController(root, kind, {
        navigate: (href) => {
          const h = historyRef.current
          if (h && typeof h.push === 'function') h.push(href)
          else window.location.assign(href)
        },
      })
      ctrlRef.current = ctrl
      void ctrl.start(itemsRef.current).then((ok) => {
        if (ok) ctrl.observeVisibility()
      })

      /* The card look lives in body classes the customiser flips live, and a
         class change fires no React render. One poll, four times a second,
         comparing a short signature; it rebakes only when something it
         actually draws has changed. */
      const look = window.setInterval(() => ctrl.refreshConfig(), 250)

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
        page.canvasRows = Math.max(0, page.canvasRows - 1)
      }
    }, [])

    R.useEffect(() => {
      ctrlRef.current?.setItems(items)
    }, [items.length, items[0] ? (items[0] as { id: string }).id : ''])

    const RecommendationRow = component('RecommendationRow') as
      | FC<{ className?: string; header: ReactNode; link: ReactElement }>
      | null

    const strip = R.createElement('div', { ref: rootRef, key: 'strip' })

    const link =
      Link && FormattedMessage
        ? R.createElement(
            Link,
            { to: props.url ?? '#' },
            R.createElement(FormattedMessage, { id: 'view_all' }),
          )
        : R.createElement('a', { href: props.url ?? '#' }, 'View all')

    if (!RecommendationRow) {
      /* Should not happen: the registry holds it by the time a row renders.
         A plain equivalent rather than a blank row if it ever does. */
      return R.createElement(
        'div',
        { className: 'recommendation-row ' + (props.className ?? '') },
        R.createElement(
          'div',
          { className: 'recommendation-row-head' },
          R.createElement('div', null, R.createElement('h2', null, props.heading)),
          link,
        ),
        strip,
      ) as ReactElement
    }

    return R.createElement(
      RecommendationRow,
      { className: props.className, header: props.heading, link },
      strip,
    ) as ReactElement
  }
}

/* react-router 5, published by Stash as PluginApi.libraries.ReactRouterDOM. A
   missing router is not a reason to fail: the hit target is a real anchor and
   still navigates, it just costs a full page load.

   Which branch is taken is decided ONCE and cached, because the two branches
   are two different hooks and React counts them. */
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
