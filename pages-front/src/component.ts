import type { FC, ReactElement, ReactNode } from 'react'
import { component, gql, log, pluginApi, react } from './pluginApi'
import { RowController } from './row'
import { contextsAvailable, MAX_CONTEXTS } from './renderer'
import { setRatingPrecision } from '../../grid/src/settings'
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

/* ── the canvas budget ─────────────────────────────────────────────────
   ONE WEBGL CONTEXT PER DRAWN ROW, and Chrome drops the oldest past about
   sixteen live ones with no error at all, so the page draws at most
   MAX_CONTEXTS rows and hands the rest back to Stash. That much was always
   true. What was wrong was HOW the limit was applied.

   The old gate asked "is there budget left right now", reading a counter the
   renderer increments after an `await app.init(...)`. Every row's first
   render happens before any of those awaits resolve, so every row saw an
   empty page and drew; the 400ms poll then re-read the counter, found it
   full, and retracted whichever rows it happened to be looking at. Measured
   over five loads of an eleven-row page: 7, 8, 9, 9 and 7 canvases, the
   fallbacks landing at row indexes [0,2,4,5], [0,2,5], [0,2], [2,4] and
   [2,3,4,5]. Nine contexts on a cap of eight, a Stash carousel at an
   arbitrary index, and a different answer every load.

   The cure is to stop asking and start assigning. Every row registers, says
   whether it wants a canvas, and is granted one if its rank among the
   wanting rows is inside the budget. Nothing about that depends on timing,
   so the same page gives the same answer every load, and the rows that fall
   back are the LAST ones rather than a lottery.

   RANK IS DOCUMENT ORDER, AND NOTHING ABOUT A ROW GIVES IT DIRECTLY.
   Measured on the eleven-row page, the order in which rows first ask the
   gate is neither document order nor anything close to it: every PERFORMER
   row asks before every SCENE row, because each row type resolves its own
   query at its own speed, and a `SavedFilter` row does not exist at all
   until `useFindSavedFilter` returns, so it asks last however high up the
   page it sits. Ranking by that order put three scene rows out of eight and
   left Stash carousels at document rows 5, 7 and 9, in the middle of the
   page, which is the fault this exists to fix.

   What IS reliable is that rows of the SAME class arrive in document order
   among themselves. So the page reads `ui.frontPageContent` once, on the
   query it already runs for the continue-playlist default, turns it into one
   class string per row, and each row claims the next unclaimed entry of its
   own class. A row's class comes from the url Stash built for it, which is
   Stash's own statement of what the row is: a saved filter's carries its
   criteria, and every other row's first path segment is its mode. With no
   content list (an old server, a failed query) it falls back to first-ask
   order and the read-out says so. */
export const MAX_CANVAS_ROWS = MAX_CONTEXTS

interface RowSlot {
  /** what class of content entry this row is, for the order claim */
  key: string
  /** document order, the index in `ui.frontPageContent` */
  order: number
  /** the order this row first asked the gate, the tie-break with no list */
  asked: number
  /** every gate except the budget passes */
  wants: boolean
  /** the renderer asked for a context and did not get one */
  failed: boolean
  /** the budget as it stood when it failed */
  failedAt: number
  /** how many times its renderer has come back empty-handed */
  attempts: number
}

const slots = new Map<number, RowSlot>()
/* Bumped whenever the shape of the budget changes: a row registers, a row
   goes away, or a row gives a context back. A failure is only current for
   the version it happened in, which is what lets a row that lost a race
   retry instead of sitting out the session.

   The race it exists for: a saved-filter row mounts LAST however high up the
   page it sits, so by the time it registers the eight rows below it already
   hold the eight contexts. Its rank displaces the eighth, which gives its
   context back a poll later, and this counter is how the displaced context
   reaches the row that was waiting for it. Measured before it existed: the
   saved-filter row at document index 2 failed on every one of five loads and
   stayed Stash's carousel. */
let budgetVersion = 0
let contentKeys: string[] = []
let askSeq = 0

/* Reset with the page, so a route round trip starts from an empty budget
   rather than from the last visit's ranks. */
export function resetBudget(): void {
  slots.clear()
  askSeq = 0
  budgetVersion++
}

/** A drawn row gave its context back. */
export function noteContextReleased(): void {
  budgetVersion++
}

/** The content list, as one class string per row. */
export function setContentKeys(keys: string[]): void {
  contentKeys = keys
  reorder()
}

/** A row's class, from the url Stash built for it. */
function rowKey(props: RowProps): string {
  const u = typeof props.url === 'string' ? props.url : ''
  if (u.indexOf('?c=') >= 0) return 'saved'
  const path = u.split('?')[0].replace(/^[/]/, '')
  return 'm:' + path.toLowerCase()
}

/** Every row's order, recomputed from the content list whenever the set of
    rows or the list itself changes. Rows of one class take that class's
    entries in the order they asked, which is document order among them. */
function reorder(): void {
  const seen = new Map<string, number>()
  const asked = [...slots.values()].sort((a, b) => a.asked - b.asked)
  for (const slot of asked) {
    const n = seen.get(slot.key) ?? 0
    seen.set(slot.key, n + 1)
    let found = -1
    let k = 0
    for (let i = 0; i < contentKeys.length; i++) {
      if (contentKeys[i] !== slot.key) continue
      if (k === n) {
        found = i
        break
      }
      k++
    }
    slot.order = found >= 0 ? found : contentKeys.length + slot.asked
  }
}

function slotFor(id: number, props: RowProps): RowSlot {
  let s = slots.get(id)
  if (!s) {
    s = {
      key: rowKey(props),
      order: 0,
      asked: askSeq++,
      wants: false,
      failed: false,
      failedAt: -1,
      attempts: 0,
    }
    slots.set(id, s)
    reorder()
    budgetVersion++
  }
  return s
}

export function dropRow(id: number): void {
  if (slots.delete(id)) budgetVersion++
}

/** The renderer could not take a context. The slot is released so a row
    further down can use it, and this row says so rather than sitting there
    as an empty strip. */
const MAX_ATTEMPTS = 3

export function markRowFailed(id: number): void {
  const s = slots.get(id)
  if (!s) return
  s.failed = true
  s.failedAt = budgetVersion
  s.attempts++
  /* `wants` STAYS TRUE, and that is the whole retry. A failed row that gives
     up its rank leaves the row it should have displaced holding the context,
     so the budget settles with the wrong eight rows drawing and the failure
     never clears: measured, the saved-filter row failed on all five loads
     and stayed Stash's carousel. Keeping the rank pushes the eighth row out,
     the eighth row hands its context back a poll later, and this row takes
     it on the version bump that follows. */
}

function granted(id: number, me: RowSlot): boolean {
  if (!me.wants) return false
  let rank = 0
  for (const [other, s] of slots) {
    if (other === id || !s.wants) continue
    if (s.order < me.order || (s.order === me.order && other < id)) rank++
  }
  return rank < MAX_CANVAS_ROWS
}

/** What the budget looks like, for the harness. */
export function budgetReport(): {
  id: number
  order: number
  wants: boolean
  failed: boolean
  granted: boolean
}[] {
  return [...slots.entries()]
    .map(([id, s]) => ({
      id,
      order: s.order,
      wants: s.wants,
      failed: s.failed,
      attempts: s.attempts,
      granted: granted(id, s),
    }))
    .sort((a, b) => a.order - b.order)
}

/* `continuePlaylistDefault` decides whether a scene link carries
   `continue=true`, and Stash's own card reads it from the configuration
   context, which is not on the plugin API. One guarded query at registration,
   cached for the session, defaulting to Stash's own default. This is the
   page's ONE query; every row's data is the props Stash already passed. */
let continuePlaylist = false
/* Whether the Ascension plugin is installed AND enabled, which is what makes
   its badge appear on a performer card. Asked once, of Stash, because the
   body class this used to read is set from a card this page never draws. */
let ascension = false
export function ascensionPresent(): boolean {
  return ascension
}

let facts: Promise<void> | null = null
/** Resolves when the page's own facts are in, so the mount log can wait for
    them rather than report a gap list that is missing a line. */
export function pageFacts(): Promise<void> {
  return facts ?? Promise.resolve()
}

export function setPageFacts(p: Promise<void>): void {
  facts = p
}

export async function loadPluginList(): Promise<void> {
  try {
    const d = await gql<{ plugins?: { id?: string; name?: string; enabled?: boolean }[] | null }>(
      'query RefractFrontPlugins { plugins { id name enabled } }',
    )
    const list = d.plugins
    if (Array.isArray(list)) {
      ascension = list.some(
        (p) =>
          !!p?.enabled &&
          (/^ascension/i.test(String(p.id ?? '')) || String(p.name ?? '') === 'Ascension'),
      )
    }
  } catch {
    /* a plugin list we cannot read is not a plugin we can claim is there */
  }
}

export async function loadContinueDefault(): Promise<void> {
  try {
    const d = await gql<{
      configuration?: {
        interface?: { continuePlaylistDefault?: boolean | null }
        ui?: {
          frontPageContent?: { __typename?: string; mode?: string }[] | null
          ratingSystemOptions?: { starPrecision?: string } | null
        } | null
      }
    }>('query RefractFrontConfig { configuration { interface { continuePlaylistDefault } ui } }')
    continuePlaylist = !!d.configuration?.interface?.continuePlaylistDefault
    /* The row order, and the page's ONE query pays for it. `ui` is a scalar
       blob on this schema, so the list comes back whole and only its shape
       is read: one entry per row, in the order the rows appear. */
    /* The same blob the grid asks its own question of. `configuration.ui` is
       a Map! scalar and cannot be subselected, so the whole thing comes back
       and each reader takes its field: the row order below, and the star
       precision the shared plate quantises a rating with, which this page
       never read and therefore quantised by the default. */
    setRatingPrecision(d.configuration?.ui?.ratingSystemOptions?.starPrecision)
    const content = d.configuration?.ui?.frontPageContent
    if (Array.isArray(content)) {
      setContentKeys(
        content.map((e) =>
          e && e.__typename === 'SavedFilter'
            ? 'saved'
            : 'm:' + String(e?.mode ?? '').toLowerCase(),
        ),
      )
    }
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
      resetBudget()
      const cfg = readFrontConfig()
      log('owned front page mounted; card signature ' + configSignature(cfg))
      /* After the facts, not before them: a gap list printed while the plugin
         list is still in flight is a gap list with a line missing. */
      void pageFacts().then(() => {
        const gaps = knownGaps(readFrontConfig(), ascensionPresent())
        if (gaps.length) log('not drawn yet: ' + gaps.join('; '))
      })
      return () => {
        page.mounted = false
        resetBudget()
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

/* Everything except the budget: a look this row would be drawn WRONG in, or
   a row that is not ours to draw. Separate from the budget because the two
   answer different questions and the old read-out conflated them: with
   eleven rows it reported "no WebGL context budget left on this page" as the
   live reason for every row, including the nine that were drawing. */
export function rowBlockReason(props: RowProps): string | null {
  if (!page.mounted) return 'the owned front page is not mounted'
  if (hasUnsupportedCriteria(props)) return 'the filter carries an unsupported criterion'
  if (props.loading) return 'still loading'
  return rowUnsupportedReason(readFrontConfig(), readRowKind(props))
}

/** This row's own reason, which is never another row's. */
export function rowGateReason(id: number, props: RowProps): string | null {
  const block = rowBlockReason(props)
  const slot = slotFor(id, props)
  if (block) {
    slot.wants = false
    return block
  }
  if (slot.failed) {
    /* TRY AGAIN WHEN THE PAGE HAS MOVED ON, and not otherwise. A row can lose
       a context race that the budget itself is about to resolve: a row high up
       the page that registers late displaces the eighth row, which hands its
       context back a poll later. Retrying on a changed budget alone was not
       enough, because two rows can lose the same race and only one context
       comes back; asking whether there is room right now catches the second.
       Capped, so a machine whose WebGL is genuinely gone settles on Stash's
       carousel instead of flickering between the two every 400ms. */
    const worthRetrying =
      slot.attempts < MAX_ATTEMPTS && (slot.failedAt !== budgetVersion || contextsAvailable())
    if (!worthRetrying) return 'this row could not take a WebGL context'
    slot.failed = false
  }
  slot.wants = true
  if (granted(id, slot)) return null
  return 'past the page limit of ' + MAX_CANVAS_ROWS + ' canvas rows'
}

export interface CarouselRowProps extends RowProps {
  /** this row's gate id, so a failure can name the row it belongs to */
  refractRowId?: number
  /** called when the renderer asked for a context and did not get one */
  refractOnFail?: () => void
}

export function makeCarouselRow(): FC<CarouselRowProps> {
  const R = react()
  const Link = pluginApi()?.libraries?.ReactRouterDOM?.Link as FC<{ to: string }> | undefined
  const Intl = (pluginApi() as unknown as {
    libraries?: { Intl?: { FormattedMessage?: FC<{ id: string }> } }
  })?.libraries?.Intl
  const FormattedMessage = Intl?.FormattedMessage

  return (props) => {
    const rootRef = R.useRef<HTMLDivElement | null>(null)
    const ctrlRef = R.useRef<RowController | null>(null)
    const failIdRef = R.useRef(-1)
    failIdRef.current = props.refractRowId ?? -1
    const onFailRef = R.useRef<(() => void) | undefined>(undefined)
    onFailRef.current = props.refractOnFail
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
        if (ok) {
          ctrl.observeVisibility()
          return
        }
        /* A row whose renderer never started used to stay on the page as an
           empty strip at whatever height the stylesheet gave it: measured at
           500px and, at 1440x1520 where content-visibility skipped it, at
           67.8px against the 509.8 it should have been. A visibly broken row
           is worse than Stash's carousel, so it says so and falls back. */
        markRowFailed(failIdRef.current)
        log('row ' + failIdRef.current + ': this row could not take a WebGL context')
        onFailRef.current?.()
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
        const held = ctrl.heldContext()
        ctrl.stop()
        ctrlRef.current = null
        page.canvasRows = Math.max(0, page.canvasRows - 1)
        /* Only a row that actually HELD a context frees one, and saying so
           here rather than on every unmount is what keeps a failed row's
           retry from looping: a row that never got a context and unmounts
           does not pretend to have released one. */
        if (held) noteContextReleased()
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
