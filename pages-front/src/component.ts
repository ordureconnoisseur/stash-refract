import type { FC, ReactElement, ReactNode } from 'react'
import { component, gql, log, pluginApi, pushAfterPaint, react } from './pluginApi'
import { RowController, reservedStripHeight } from './row'
import { MAX_CONTEXTS } from './renderer'
import { contextShare } from '../../grid/src/webgl'
import { setRatingPrecision } from '../../grid/src/settings'
import {
  classDrawn,
  configSignature,
  frontPageEnabled,
  knownGaps,
  modeClass,
  readFrontConfig,
  REASON_EMPTY,
  rowKindReason,
  rowUnsupportedReason,
  urlClass,
  type RowClass,
  type RowKind,
} from './settings'
import { preview } from './preview'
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

/* ── the page's own gate, and why the switch is read once a visit ──────
   ONE READER, AND THE ROWS ASK IT TOO. The page gate used to live in
   `index.ts` and the rows inferred it from `page.mounted`, which is written in
   an effect and therefore lags one commit behind the render that stood the
   page down. Measured at 1440 with `/` on screen: the page handed back, the
   body class came off, and two rows of the NEW Stash tree had already rendered
   against a `page.mounted` that was still true, so one home page held two
   canvas rows and one carousel of 120 DOM cards, for as long as the page
   stayed on that route. A row now asks the page's gate directly, in the same
   render pass, so a page that stands down takes every row with it.

   THE SWITCH IS READ ONCE PER VISIT TO THE PAGE, because that is what its help
   text promises: "Takes effect the next time you open the home page." A change
   while `/` is open is therefore not applied and not half-applied; it is
   noted, once, in the log, and the next mount reads the key again. The latch
   is released when the route unmounts. */
let switchLatch: boolean | null = null
let switchDeferred = false

/** The switch, read the way this page is allowed to read it: once a visit. */
function switchOn(): boolean {
  if (switchLatch === null) switchLatch = frontPageEnabled()
  return switchLatch
}

/** The route left. The next visit reads the key again. */
export function releaseSwitch(): void {
  switchLatch = null
  switchDeferred = false
}

/* SAID OUT LOUD, ONCE. A latch nobody is told about is indistinguishable from
   a switch that does not work, which is the other half of the fault this
   replaces: the old build logged "falling back to the theme front page" over a
   page that was still two thirds canvas. */
export function noteSwitchChange(): void {
  if (switchLatch === null || switchDeferred) return
  const stored = frontPageEnabled()
  if (stored === switchLatch) return
  switchDeferred = true
  log(
    'the home page rows switch was turned ' +
      (stored ? 'on' : 'off') +
      ' while the home page is open; it takes effect the next time you open the home page',
  )
}

/** Whether the canvas draws this page at all, and if not, why. */
export function pageGateReason(): string | null {
  if (!switchOn()) return 'setting off'
  return null
}

/** The latch, for the harness: an unmeasurable claim is an unproven one. */
export function switchReport(): { latched: boolean | null; stored: boolean; deferred: boolean } {
  return { latched: switchLatch, stored: frontPageEnabled(), deferred: switchDeferred }
}

/* ── the canvas budget ─────────────────────────────────────────────────
   ONE WEBGL CONTEXT PER DRAWN ROW, and Chrome drops the oldest past about
   sixteen live ones with no error at all, so the page draws at most
   `MAX_CONTEXTS` rows and hands the rest back to Stash. That much was always
   true. What was wrong was HOW the limit was applied.

   The first gate asked "is there budget left right now", reading a counter
   the renderer increments after an `await app.init(...)`. Every row's first
   render happens before any of those awaits resolve, so every row saw an
   empty page and drew; the 400ms poll then re-read the counter, found it
   full, and retracted whichever rows it happened to be looking at. Measured
   over five loads of an eleven-row page: 7, 8, 9, 9 and 7 canvases, the
   fallbacks landing at row indexes [0,2,4,5], [0,2,5], [0,2], [2,4] and
   [2,3,4,5].

   The second gate assigned instead of asking: a row was granted a context if
   its RANK AMONG THE ROWS THAT WANT ONE was inside the budget. That is still
   a function of time, because `wants` is a function of time. A row is `still
   loading` until its own query lands, so a rank taken early counts only the
   rows that have landed and hands a context to a row further down the page;
   when the missing row lands it takes the rank back, the holder unmounts,
   and the holder's context comes back one event loop AFTER the newcomer
   asked for one. The newcomer meets a full page and reports `this row could
   not take a WebGL context`. Measured over fifteen loads of the eleven-row
   page: 6, 7 or 8 canvases, fallbacks anywhere in rows 7 to 10 rather than
   always the last three, and on four of the fifteen a row that was neither a
   canvas nor Stash's carousel but a heading over 67.8px of nothing.

   SO THE RANK IS GONE. A row draws if its DOCUMENT INDEX is inside the
   budget: the first `budget` rows of the page get a canvas and every row
   below them renders Stash's own carousel. A document index does not move
   when another row finishes loading, so no row is ever displaced, no context
   is ever handed back for another row to fail to catch, and the same page
   gives the same answer on every load. A row that is handed back for a look
   reason (a classic card style, an unsupported criterion) still spends its
   index; that is the price of the guarantee, and it is itself deterministic.

   THE DOCUMENT INDEX IS NOT SOMETHING A ROW KNOWS. Measured on the
   eleven-row page, the order in which rows first ask the gate is neither
   document order nor close to it: every PERFORMER row asks before every
   SCENE row, because each row type resolves its own query at its own speed,
   and a `SavedFilter` row does not exist at all until `useFindSavedFilter`
   returns, so it asks last however high up the page it sits. What IS
   reliable is that rows of the SAME class arrive in document order among
   themselves. So the page reads `ui.frontPageContent` once, on the query it
   already runs for the continue-playlist default, turns it into one class
   string per row, and each row claims the next unclaimed entry of its own
   class. A row's class comes from the url Stash built for it, which is
   Stash's own statement of what the row is.

   AND NOTHING IS GRANTED UNTIL THAT LIST HAS ARRIVED. It is one query and it
   is fast, but "fast" is the assumption the two earlier gates were built on.
   A row granted on ask order and re-ranked into document order a moment
   later is the same displacement, so the gate says `the row order has not
   arrived yet` until the answer is in. A query that fails answers too: with
   no list the page falls back to first-ask order, and the read-out says which
   it used. */
export const MAX_CANVAS_ROWS = MAX_CONTEXTS

/* THE BUDGET COUNTS WHAT IS ALREADY ON THE PAGE. `MAX_CONTEXTS` is this
   page's share, not the browser's ceiling, and this page is not the only
   thing on the document that takes a WebGL context: the performer grid and
   the scene grid each keep one of their own, and any other plugin may. A
   context past the browser's ceiling is not an error, it is the browser
   quietly dropping the OLDEST live context, which shows up as a row that
   went blank rather than as anything a `catch` can see. So the page counts
   the canvases that are already there when it mounts and spends what is
   left.

   Every canvas counts, not only a WebGL one. There is no way to ask a canvas
   whether it holds a context without creating one, and a 2D canvas costing
   us a row of budget it did not need is the safe direction to be wrong in. */
function foreignCanvases(): number {
  try {
    const all = document.getElementsByTagName('canvas')
    let n = 0
    for (let i = 0; i < all.length; i++) {
      if (!all[i].classList.contains('refract-front-canvas')) n++
    }
    return n
  } catch {
    return 0
  }
}

let budget = MAX_CANVAS_ROWS
let foreignAtMount = 0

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
}

const slots = new Map<number, RowSlot>()
let contentKeys: string[] = []
/* A ROW OF A KIND THIS PAGE DOES NOT DRAW COSTS NO CANVAS. The budget used to
   be spent by document index alone, so a Studios row at index 3 of eleven
   held slot 3 and the page drew seven canvases instead of eight, on a
   configuration Stash offers from its own customiser. Nothing about that row
   ever wanted a context: its kind is in `ui.frontPageContent` before any row
   has rendered, so skipping it costs the guarantee nothing. `contentSlot[i]`
   is the budget index of content entry `i`, or -1 for an entry whose kind has
   no cards here.

   A `SavedFilter` entry still spends a slot, because its configuration entry
   carries an id and not a mode: the kind is knowable only once the row has
   rendered, and a budget that changed when a row's kind became known is the
   fault front-fixes-3 removed. A saved filter over studios therefore costs a
   slot and says so on its own line, which is the same trade front-fixes-3
   made for a row handed back for a look reason. */
let contentSlot: number[] = []
let contentSlots = 0
/* Whether the content list has been answered for, either way. Until it has,
   no row is granted anything: see the header. */
let contentAnswered = false
/* How many entries of the list belong to another plugin, for the read-out. */
let pluginEntries = 0
let askSeq = 0

/* Reset with the page, so a route round trip starts from an empty budget
   rather than from the last visit's indexes, and the share of the browser's
   contexts is recounted against whatever else is on the document now. The
   content list is NOT reset: it is one query per session and it does not
   change under us. */
export function resetBudget(): void {
  slots.clear()
  askSeq = 0
  foreignAtMount = foreignCanvases()
  budget = Math.max(0, rowShare() - foreignAtMount)
}

/* THE PAGE'S SHARE, AND ON A PHONE IT IS SMALLER. Chrome on Android keeps
   eight live contexts a page, not sixteen, and Refract's share of those is
   six (grid/src/webgl.ts), so a phone draws at most six rows and Stash's
   carousel takes the rest, rather than a ninth context dropping the oldest,
   which could be a row on screen. A desktop's share is fourteen, so the
   cap of eight stands there as before. */
function rowShare(): number {
  return Math.min(MAX_CANVAS_ROWS, contextShare())
}

/** The content list: one order key per row, whether that row's kind can
    take a canvas, and whether it is a row Stash draws at all. */
export function setContentKeys(
  entries: { key: string; canDraw: boolean; stash: boolean }[],
): void {
  contentKeys = entries.map((e) => e.key)
  contentSlot = []
  contentSlots = 0
  for (const e of entries) {
    if (e.canDraw) {
      contentSlot.push(contentSlots)
      contentSlots++
    } else {
      contentSlot.push(-1)
    }
  }
  contentAnswered = true
  /* Only Stash's own rows ever speak in the log: another plugin's row has no
     `FilteredRecommendationRow`, so counting it held every line for the full
     wait on a page that was already complete. */
  pluginEntries = entries.filter((e) => !e.stash).length
  setRowLogExpected(entries.length - pluginEntries)
  reorder()
}

/* The budget index of a row at this place in the document: how many rows
   above it could take a canvas. A row past the end of the list, or any row at
   all when the list never arrived, falls back to ask order, which is what
   this did everywhere before the list existed. */
function budgetIndex(order: number): number {
  if (order >= 0 && order < contentSlot.length) return contentSlot[order]
  return contentSlots + (order - contentKeys.length)
}

/** The content list is not coming: an old server, or a query that failed. */
export function noContentKeys(): void {
  contentAnswered = true
}

/** What the budget is and what it was spent against, for the harness. */
export function budgetLimits(): {
  budget: number
  share: number
  foreign: number
  contentRows: number
  drawableRows: number
  pluginRows: number
  contentAnswered: boolean
} {
  return {
    budget,
    share: rowShare(),
    foreign: foreignAtMount,
    contentRows: contentKeys.length,
    /* How many of those rows are of a kind that can take one, which is the
       difference between "eleven rows and eight canvases" and "eleven rows,
       one of them a Studios row, and still eight canvases". */
    drawableRows: contentSlots,
    /* Entries Stash itself draws nothing for, which another plugin fills in
       its own `FrontPage` patch: Stash Curator's lanes are these. They keep
       their place in the document order and take no canvas. */
    pluginRows: pluginEntries,
    contentAnswered,
  }
}

/* WHICH ENTRY OF THE CONTENT LIST THIS ROW IS, which is not the same
   question as what kind of row it is. A saved filter's entry carries an id
   and no mode, so a saved-filter row can only ever be matched to a `saved`
   entry however plainly its url says `studios`; the `?c=` test is Stash's own
   tell, because `makeQueryParameters` writes a `c=` for every criterion and
   only a saved filter has criteria on this page. Everything else matches on
   the canonical class, so that `/scenes/markers` finds a `SCENE_MARKERS`
   entry and `/groups` finds a `MOVIES` one. */
function rowKey(props: RowProps): string {
  const u = typeof props.url === 'string' ? props.url : ''
  if (u.indexOf('?c=') >= 0) return 'saved'
  return 'm:' + urlClass(u)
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
      failed: failedRows.has(id),
    }
    slots.set(id, s)
    reorder()
  }
  return s
}

export function dropRow(id: number): void {
  slots.delete(id)
  failedRows.delete(id)
}

/** This row's place in the document, for the log and the read-out. */
export function rowOrder(id: number): number {
  const s = slots.get(id)
  return s ? s.order : -1
}

/* THE RENDERER COULD NOT TAKE A CONTEXT, AND THAT IS THE END OF IT for this
   visit to the page. The earlier build retried, three times, on a budget
   that might have moved; it had to, because the budget did move and a row
   could lose a race the budget itself was about to resolve. Nothing moves
   now, so a retry can only ask the same question again and get the same
   answer, and the retry's own cost was the empty row: clearing the flag made
   the gate say "draw" a second time, React re-rendered the SAME carousel
   component, its mount effect did not run again because the effect has no
   dependencies, and the row sat there as a heading over a dead strip. A row
   that cannot draw renders Stash's carousel, every time. */
export function markRowFailed(id: number): void {
  failedRows.add(id)
  const s = slots.get(id)
  if (!s) return
  s.failed = true
}

/* AND IT OUTLIVES THE BUDGET'S RESET. On a return to `/` the rows mount and
   start their renderers, then the page's own effect resets the budget, which
   clears every slot. A renderer that is refused a context answers a moment
   later (after a GPU crash the browser refuses every new one at once), and
   its failure then found no slot to mark: the poll made the slot again with
   `failed` unset, the gate said draw, and every drawn row sat on the page as
   an empty strip over the page's near-black background (measured after
   losing every context and refusing new ones: 8 of 8 rows, the band 98%
   dark, for as long as the page was up). Ids are never reused, so the set
   is kept by id and a row's own unmount clears its entry (`dropRow`). */
const failedRows = new Set<number>()

function granted(_id: number, me: RowSlot): boolean {
  if (!me.wants || me.failed) return false
  if (!contentAnswered) return false
  const slot = budgetIndex(me.order)
  return slot >= 0 && slot < budget
}

/** What the budget looks like, for the harness. */
export function budgetReport(): {
  id: number
  order: number
  slot: number
  wants: boolean
  failed: boolean
  granted: boolean
}[] {
  return [...slots.entries()]
    .map(([id, s]) => ({
      id,
      order: s.order,
      slot: budgetIndex(s.order),
      wants: s.wants,
      failed: s.failed,
      granted: granted(id, s),
    }))
    .sort((a, b) => a.order - b.order)
}

/* ── the log, in document order ────────────────────────────────────────
   ONE LINE PER ROW, AND THE LINES IN THE ORDER THE ROWS SIT ON THE PAGE.
   Rows do not answer in document order and never will: a row that draws
   answers from an async renderer once it has a context, and a row that falls
   back answers from a 400ms poll. Measured, the three-row page printed its
   three lines 1, 2, 0 and the eleven-row page printed 1, 5, 7, 9, 0, 4, 6, 2,
   8, 10, so a reader checking the log against the screen had to sort it
   first. The indices were right; the sequence was not.

   A line therefore waits for the rows above it, and ages out if they do not
   come: a line printed a little late is a small thing, a line never printed
   at all is the fault this log was rewritten to remove. The wait is bounded
   per line rather than by a page-wide quiet, so one slow row delays one turn
   and not the whole page.

   A row that speaks again after its turn (a context lost long after it was
   drawing) says so at once. That is a second EVENT, not a second answer, and
   holding it back would put it before rows that had already reported. */
/* WHEN A LINE IS RELEASED. The page knows how many rows its configuration
   has, so the ordinary release is completeness: once every row has spoken,
   the whole page prints in one ordered run. Measured, the two answers arrive
   more than a second apart, because a row that hands back answers on its
   first render and a row that draws answers after Pixi has a context: with a
   fixed short hold the six handed-back rows of a nine-row page printed before
   the three drawn ones, in the right indices and the wrong order.

   The age is the fallback, for the row that never speaks at all: a saved
   filter whose own query fails renders nothing, so its `FilteredRecommendationRow`
   never exists and its line never comes. It skips that row's turn rather than
   holding the page for it, and if the row speaks afterwards its line goes out
   at once, out of turn and honest about it.

   THE CAP IS NOT A TUNING KNOB, it is the bound on a page that is broken,
   and the ordinary page never reaches it: completeness releases the lines the
   moment the last row speaks. It has to be well clear of the spread between
   the two kinds of answer, which is wide and is not a constant. A row that
   hands back answers on its first render; a row that draws answers after
   Pixi has a context. Measured on this box: about three seconds apart on an
   eleven-row page, and about eight with two other WebGL contexts already on
   the document, which is a page carrying the performer grid as well. Every
   value short of that printed the handed-back rows first, in the right
   indices and the wrong order.

   Twelve seconds is therefore the answer to "this row is never coming", not
   to "this row is slow". A page slower than that loses the ordering for the
   row it is slow about and keeps every index, which is what this log
   guaranteed before it guaranteed order. */
const HOLD_MS = 12000
const TICK_MS = 250
const pending = new Map<number, { at: number; lines: string[] }>()
const spoken = new Set<number>()
let expectedRows = 0
let emitCursor = 0
let logTimer = 0

/** How many rows the configuration has, so the log knows when it is done. */
export function setRowLogExpected(n: number): void {
  expectedRows = n
}

/** Reset with the page, so a route round trip starts at row 0 again. */
export function resetRowLog(): void {
  pending.clear()
  spoken.clear()
  emitCursor = 0
  if (logTimer) window.clearInterval(logTimer)
  logTimer = 0
}

function flushReady(): void {
  for (;;) {
    const e = pending.get(emitCursor)
    if (!e) break
    for (const m of e.lines) log('row ' + emitCursor + ': ' + m)
    pending.delete(emitCursor)
    emitCursor++
  }
}

function tick(): void {
  flushReady()
  const complete = expectedRows > 0 && spoken.size >= expectedRows
  const now = Date.now()
  const waiting = [...pending.entries()].sort((a, b) => a[0] - b[0])
  for (const [order, e] of waiting) {
    if (order < emitCursor) continue
    /* Still young, and the page is not done: the rows above it may yet
       speak, and they get their turn first. Every entry ages, so nothing
       waits here forever. */
    if (!complete && now - e.at < HOLD_MS) break
    emitCursor = order
    flushReady()
  }
  if (!pending.size && logTimer) {
    window.clearInterval(logTimer)
    logTimer = 0
  }
}

/* THE LINE'S OWN SHAPE. Every fallback puts the user in front of Stash's own
   carousel and the line says so before it says why, because the reason alone
   left the reader to work out what had happened from it. A row that matched
   nothing is NOT a fallback: Stash draws no row there at all, so a line
   saying "Stash's carousel" about it contradicts itself. Met for real, when
   the disk under this Stash filled mid-sweep and the first row's query came
   back with nothing. */
export function rowLogLine(reason: string): string {
  return reason === REASON_EMPTY ? reason : "Stash's carousel, " + reason
}

/** One row's line, held until the rows above it have had their turn. */
export function announceRow(order: number, message: string): void {
  if (order < 0 || order < emitCursor) {
    log('row ' + order + ': ' + message)
    return
  }
  spoken.add(order)
  const at = pending.get(order)
  if (at) at.lines.push(message)
  else pending.set(order, { at: Date.now(), lines: [message] })
  tick()
  if (pending.size && !logTimer) logTimer = window.setInterval(tick, TICK_MS)
}

/* `continuePlaylistDefault` decides whether a scene link carries
   `continue=true`, and Stash's own card reads it from the configuration
   context, which is not on the plugin API. One guarded query at registration,
   cached for the session, defaulting to Stash's own default. This is the
   page's ONE query; every row's data is the props Stash already passed. */
let continuePlaylist = false
let facts: Promise<void> | null = null
/** Resolves when the page's own facts are in, so the mount log can wait for
    them rather than report a gap list that is missing a line. */
export function pageFacts(): Promise<void> {
  return facts ?? Promise.resolve()
}

export function setPageFacts(p: Promise<void>): void {
  facts = p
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
        content.map((e) => {
          if (e && e.__typename === 'SavedFilter') return { key: 'saved', canDraw: true, stash: true }
          /* NOT A ROW STASH DRAWS. Stash's `Control` renders nothing for an
             entry that is neither of its two kinds, and the plugin that wrote
             it (Stash Curator writes `CuratorLane`) swaps its own row in
             there. It keeps its index, so the rows below it still count
             their place right, and its key is one no Stash row can claim:
             as `m:unknown` it was claimable by a Stash row whose url this
             page does not know the kind of. */
          if (!e || e.__typename !== 'CustomFilter') {
            return { key: 'plugin', canDraw: false, stash: false }
          }
          const cls = modeClass(e.mode)
          return { key: 'm:' + cls, canDraw: classDrawn(cls), stash: true }
        }),
      )
    } else {
      noContentKeys()
    }
  } catch {
    /* a configuration we cannot read is Stash's default, not a failure. It is
       still an ANSWER: the budget waits for this question and a page that
       never answered it would draw no canvas at all. */
    noContentKeys()
  }
}

/* ── the page ──────────────────────────────────────────────────────────
   The front page's own lifetime. Stash's page is rendered as it is rather
   than rebuilt, and the reason is a measured one: the rows' data comes from
   `Control`, which resolves a saved filter through `useFindSavedFilter` and
   builds a `ListFilterModel` out of it. Neither `Control` nor
   `ListFilterModel` is on the plugin API, and reimplementing the second means
   reimplementing every criterion's saved-JSON-to-GraphQL translation. On this
   instance one of the three rows is a saved filter, so that is not a corner
   case.

   What this owns instead is real: the body class the theme stands down on,
   the page-level log line, and the count of live WebGL contexts the rows draw
   into. The cards themselves are owned one level down, at
   `FilteredRecommendationRow`, which is where Stash hands over a finished
   `ListFilterModel` AND the card elements it built from it.

   IT IS A HOOK, NOT A COMPONENT, and that is the 1.25.1 fix. It used to be a
   component that rendered Stash's page as its child, so the `FrontPage`
   patch returned an element of OUR type with no children. Every other
   plugin's `after` patch on `FrontPage` is handed whatever the `instead`
   chain returned, and a plugin that adds home rows does it by finding
   Stash's `.recommendations-container` in that element and putting its rows
   into the list. Stash Curator does exactly that, found nothing, and its rows
   were gone (forum #219). As a hook it runs in FrontPage's own fiber beside
   Stash's hooks, and the patch returns Stash's tree itself. `owned` is
   whether the canvas draws this visit; the effect runs while it is. */
export function makeOwnedFront(): (owned: boolean) => void {
  const R = react()
  return (owned) => {
    /* SET IN THE RENDER PASS AS WELL AS THE EFFECT. The rows render in the
       same pass as this hook, before any effect runs, and a row that finds
       `page.mounted` false hands its cards back to Stash. On a return to
       `/` that meant every row first built Stash's own carousel of DOM
       cards, then threw it away for the canvas one commit later: 1.7 to
       3.4 s for the page against 0.6 to 0.8 s with the flag set here
       (2026-12-14). The effect below still owns the teardown. */
    if (owned) page.mounted = true
    R.useEffect(() => {
      if (!owned) return undefined
      page.mounted = true
      try {
        document.body.classList.add(BODY_CLASS)
      } catch {
        /* ignore */
      }
      resetBudget()
      resetRowLog()
      const cfg = readFrontConfig()
      log('owned front page mounted; card signature ' + configSignature(cfg))
      /* After the facts, not before them: a gap list printed while the plugin
         list is still in flight is a gap list with a line missing. */
      void pageFacts().then(() => {
        const gaps = knownGaps(readFrontConfig())
        if (gaps.length) log('not drawn yet: ' + gaps.join('; '))
      })
      return () => {
        page.mounted = false
        releaseRows()
        /* The preview's video element, frame canvas and texture live as long
           as the page does, not as long as a row does: they are card-sized
           rather than card-specific and rebuilding them per hover would throw
           away the decoder. The page going away is where they are released. */
        preview.destroy()
        resetBudget()
        resetRowLog()
        try {
          document.body.classList.remove(BODY_CLASS)
        } catch {
          /* ignore */
        }
      }
    }, [owned])
  }
}

/* ── the height a drawn row holds while Stash's row is loading ─────────
   A row is Stash's own while its query is in flight, so what is on screen
   first is Stash's skeleton: 449px for a scene row at 1600 against the
   canvas row's 254, 631 for a performer row against 518. When the canvas row
   replaced it, every row below jumped, and the canvas row was a new element
   that `content-visibility: auto` first laid out at its 500px placeholder:
   measured on a route in from /stats, CLS 0.150 on a desktop and 0.214 on a
   phone, the performer row moving 246px up; now 0.019 and 0 (the 0.019 is
   Stash's studio carousel settling its slides sideways). So the skeleton of
   a row the canvas will draw is given the canvas row's own height
   (style.css), from the same formula the row measures itself with, and the
   canvas row is never skipped. Written before the first paint of the rows
   (a layout effect in each row) and taken off with the page. */
const RESERVE_KINDS: RowKind[] = ['scene', 'performer']
let reserved: RowKind[] | null = null

/** Reserve the drawn rows' heights for this visit, once, before they paint. */
export function reserveRows(): void {
  if (reserved) return
  const box =
    document.querySelector<HTMLElement>('.recommendations-container .recommendation-row') ??
    document.querySelector<HTMLElement>('.recommendations-container')
  const w = box ? box.clientWidth : 0
  if (!(w > 0)) return
  reserved = []
  const cfg = readFrontConfig()
  const body = document.body
  for (const kind of RESERVE_KINDS) {
    /* Only a kind this look draws: a row handed back to Stash keeps the
       skeleton Stash sized for its own cards. */
    if (rowUnsupportedReason(cfg, kind) !== null) continue
    body.style.setProperty('--refract-front-reserve-' + kind, reservedStripHeight(kind, w) + 'px')
    body.classList.add('refract-front-reserve-' + kind)
    reserved.push(kind)
  }
}

function releaseRows(): void {
  if (!reserved) return
  for (const kind of reserved) {
    document.body.style.removeProperty('--refract-front-reserve-' + kind)
    document.body.classList.remove('refract-front-reserve-' + kind)
  }
  reserved = null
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

/** What kind of row this is, from the url Stash built for it. */
function rowClassOf(props: RowProps): RowClass {
  return urlClass(props.url)
}

/* Everything except the budget: a look this row would be drawn WRONG in, or
   a row that is not ours to draw. Separate from the budget because the two
   answer different questions and the old read-out conflated them: with
   eleven rows it reported "no WebGL context budget left on this page" as the
   live reason for every row, including the nine that were drawing. */
export const REASON_NOT_MOUNTED = 'the owned front page is not mounted'
export const REASON_LOADING = 'still loading'
export const REASON_NO_ORDER = 'the row order has not arrived yet'

/* WHICH REASONS ARE NOT OUTCOMES. The page not mounted yet, a query still in
   flight, the row order still being fetched: those are the page resolving,
   and 6.22 rule 2 wants resolving told apart from absent and failed. The
   log's half of that rule is to report the answers and stay quiet about the
   rest, because a reader looking for the line that says what happened should
   not have to filter four lines of "not yet" per row first. */
const RESOLVING = [REASON_NOT_MOUNTED, REASON_LOADING, REASON_NO_ORDER]

export function rowResolving(reason: string | null): boolean {
  return reason !== null && RESOLVING.indexOf(reason) >= 0
}

export function rowBlockReason(props: RowProps): string | null {
  /* THE PAGE'S GATE, NOT A MOUNT FLAG. `page.mounted` answers "has the page's
     effect run", which on the commit that stands the page down is still true
     while the replacement tree renders. `pageGateReason` answers "is this page
     ours", in the render pass that decided it. Both are asked: the flag keeps
     a recommendation row rendered anywhere other than this page out, and the
     gate keeps a row from drawing into a page that has just handed back. */
  if (!page.mounted || pageGateReason() !== null) return REASON_NOT_MOUNTED
  if (hasUnsupportedCriteria(props)) return 'the filter carries an unsupported criterion'
  /* WHAT KIND OF ROW THIS IS is read from the url Stash built for it, which is
     there on the row's very first render and does not change, so a row of a
     kind this canvas has no cards for answers the same way on every load. Read
     from the children instead, it could not answer until its own query had
     landed, and while it could not answer it said nothing at all: a Studios row
     on a nine-row page produced no line in the log, and on an eleven-row page
     it took a canvas slot with it. */
  const cls = rowClassOf(props)
  if (props.loading) return REASON_LOADING
  /* BUT WHETHER THE ROW IS THERE AT ALL COMES FIRST. Stash renders NO ROW for
     a filter that matched nothing, so the page is one row shorter than the
     configuration and this line is the only place that says which entry went.
     It wins over the kind, whatever the kind is, because it is the line that
     describes what is on screen: an empty Studios row called "Stash's
     carousel, studio rows are not drawn on the canvas" named a carousel Stash
     had not drawn. Telling absent apart from handed back is 6.22 rule 2, and
     the branch order was the whole of the contradiction. */
  if (props.count === 0) return REASON_EMPTY
  if (cls !== 'unknown' && !classDrawn(cls)) return rowKindReason(cls)
  const kind = readRowKind(props)
  /* A row of a kind we do draw whose cards we cannot read: a card shape this
     build does not know, or a query that answered with a count and no rows.
     An answer rather than a wait, because the children are in by here. */
  if (kind === null) return rowKindReason('unknown')
  return rowUnsupportedReason(readFrontConfig(), kind)
}

/** This row's own reason, which is never another row's. */
export function rowGateReason(id: number, props: RowProps): string | null {
  const block = rowBlockReason(props)
  const slot = slotFor(id, props)
  if (block) {
    slot.wants = false
    return block
  }
  slot.wants = true
  if (slot.failed) return 'this row could not take a WebGL context'
  if (!contentAnswered) return REASON_NO_ORDER
  if (granted(id, slot)) return null
  return 'past the page limit of ' + budget + ' canvas rows'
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
      let gone = false
      const ctrl = new RowController(root, kind, {
        navigate: (href) =>
          pushAfterPaint(() => {
            const h = historyRef.current
            if (h && typeof h.push === 'function') h.push(href)
            else window.location.assign(href)
          }),
      })
      ctrlRef.current = ctrl
      /* A row whose renderer never started used to stay on the page as an
         empty strip at whatever height the stylesheet gave it: measured at
         500px and, at 1440x1520 where content-visibility skipped it, at 67.8px
         against the 509.8 it should have been. A visibly broken row is worse
         than Stash's carousel, so it says so and falls back. */
      let fallen = false
      let lostOn: HTMLCanvasElement | null = null
      const fell = (): void => {
        /* ONCE. A lost context is reported twice by the browser on this
           build, and a row that says the same thing twice is a row a reader
           has to work out the count of.

           AND IT DOES NOT WRITE THE LINE ITSELF. The gate poll logs every
           reason a row falls back for, so a line here as well printed the
           failure twice, which is half of why the log was not readable. The
           poll is the one reader of "what did this row decide". */
        if (fallen || gone) return
        fallen = true
        markRowFailed(failIdRef.current)
        onFailRef.current?.()
      }
      void ctrl.start(itemsRef.current).then((ok) => {
        /* THE ROW THAT WENT AWAY DID NOT FAIL. `start` also resolves false when
           the controller was stopped mid-init, which is an unmount and not a
           context refusal; marking that as a failure would fall the row back on
           its next mount for a reason that never happened. */
        if (gone) return
        if (ok) {
          ctrl.observeVisibility()
          /* SAID HERE, WHERE IT IS TRUE. The gate poll used to announce
             `drawing on the canvas` the moment the gate stopped refusing,
             which is not the same event: the render that follows can still
             decide otherwise, and on the eleven-row page it did, so the
             console said a row was drawing while the screen showed Stash's
             carousel with 75 cards in it. This runs after the renderer has a
             context and a canvas in the document. */
          announceRow(rowOrder(failIdRef.current), 'drawing on the canvas')
          /* AND A CONTEXT CAN GO AFTER IT WAS GRANTED. The browser drops the
             oldest live context when something else on the page takes one too
             many, and it does it silently: the canvas simply stops painting,
             which is the empty strip again by another route. The one event it
             does fire falls the row back on Stash's carousel like any other row
             that cannot draw. */
          lostOn = root.querySelector('canvas.refract-front-canvas')
          lostOn?.addEventListener('webglcontextlost', fell)
          return
        }
        fell()
      })

      /* The card look lives in body classes the customiser flips live, and a
         class change fires no React render. One poll, four times a second,
         comparing a short signature; it rebakes only when something it
         actually draws has changed. */
      const look = window.setInterval(() => ctrl.refreshConfig(), 250)

      /* THE RELAYOUT RUNS AFTER THE OBSERVER'S CALLBACK, NOT INSIDE IT.
         `relayout` writes `--refract-front-h` on the observed element, and at
         Stash's 576px breakpoint that height genuinely changes, because the
         performer card is 16rem below it and 20rem above. Written from inside
         the callback, the box the observer is reporting on changes during the
         delivery, and Chrome raises `ResizeObserver loop completed with
         undelivered notifications` on the window's error handler: measured,
         one per resize step on a walk across the breakpoint, none at all on a
         walk that does not cross it. It is a benign notice and the row still
         comes out at the right size, but it is an error event this page did
         not use to raise, and a frame's delay removes it.

         The row's width also follows the page's scrollbar, which follows the
         rows' heights, which is why the card is sized from a held width (see
         `measure` in row.ts and grid/src/sizing.ts): without it this observer
         and the scrollbar drove each other whenever the page stood within a
         few pixels of the window's height. */
      let ro: ResizeObserver | null = null
      let roFrame = 0
      if (typeof ResizeObserver !== 'undefined') {
        let lastW = root.clientWidth
        ro = new ResizeObserver(() => {
          const w = root.clientWidth
          if (Math.abs(w - lastW) < 1) return
          lastW = w
          if (roFrame) return
          roFrame = window.requestAnimationFrame(() => {
            roFrame = 0
            if (gone) return
            ctrl.relayout()
          })
        })
        ro.observe(root)
      }

      return () => {
        gone = true
        /* TAKEN OFF THE CANVAS, WHICH OUTLIVES THE ROW. A row that goes parks
           its renderer, canvas and all, for the next visit's row of its kind
           (renderer.ts, `kept`), so a listener left on it kept this row's
           whole strip alive (`fell` holds `root` and `ctrl`): about 450 DOM
           nodes and 185 listeners per row per visit to home, never freed.
           Measured 2026-12-16, home <-> /stats with garbage collected before
           each read: +1,154 nodes a round trip, against none on stock. */
        lostOn?.removeEventListener('webglcontextlost', fell)
        lostOn = null
        window.clearInterval(look)
        if (roFrame) window.cancelAnimationFrame(roFrame)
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
