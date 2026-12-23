/* Can this browser draw with WebGL at all?

   The performer grid, the entity grids, the scene grid and the front page
   each need the answer at boot. Each used to find out for itself by
   making a context and throwing it away, so every page load made four
   throwaway contexts (audit 2026-12, 4.5). The answer is now kept on the
   window: the first bundle to ask makes the one context, the others read
   what it found. A machine does not gain or lose a GPU mid-session, so
   the answer is good for the life of the page.

   Each bundle carries its own copy of this function (they are built
   separately), which is why the shared part is a window property rather
   than a module variable. */

interface WebglWindow {
  __refractWebgl?: boolean
}

export function webglAvailable(): boolean {
  const w = window as unknown as WebglWindow
  if (typeof w.__refractWebgl === 'boolean') return w.__refractWebgl
  let ok = false
  try {
    const c = document.createElement('canvas')
    const gl =
      c.getContext('webgl2') ?? c.getContext('webgl') ?? c.getContext('experimental-webgl')
    if (gl) {
      ok = true
      const lose = (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')
      if (lose) lose.loseContext()
    }
  } catch {
    ok = false
  }
  w.__refractWebgl = ok
  return ok
}

/* A CANVAS THAT LOSES ITS CONTEXT SHOWS STASH'S OWN GRID, NEVER A BLACK BAND.

   The probe above is right at boot and can be wrong later. A browser takes a
   live context away when the GPU process goes or when the page holds more
   than it allows (Chrome on Android keeps eight, desktop sixteen), and for a
   while after a GPU crash it refuses new ones altogether. Measured in
   Chrome 133 on an Android 16 emulator (refract-notes/pageblank,
   2026-12-18), after its GPU process crashed: every canvas
   on the page lost its context, `getContext` then answered null for about a
   minute, and each list in that minute mounted a grid whose `app.init`
   threw. What was left on screen was the grid's empty box over the page's
   near-black background: luminance 14 out of 255 across the whole band, on
   every list the dock opened. After the first crash the browser gave the
   lost contexts back 1.3 to 1.6 s later; after the next ones it did not.

   So a grid whose context goes waits a moment for the browser to give it
   back, and redraws if it does (each renderer's takeRestored, as before).
   If it does not, or a new grid cannot get a context at all, the grid says
   so and its switch renders Stash's own grid in its place (each package's
   index.ts), and every grid mounted shortly after that starts on Stash's
   grid without asking, since the answer would be the same refusal. The
   fallback lasts for the page visit: a list that fell back stays on
   Stash's grid until it is left, so a context that comes back later does
   not swap the cards under the reader's thumb. */

interface DownWindow {
  __refractWebglDown?: number
}

/* How long after a lost or refused context a new grid starts on Stash's
   grid without trying. Chrome's refusal after a GPU crash lasted about a
   minute on the emulator; a grid that tries again too soon costs one failed
   `app.init` and falls back the same way, so this only saves the attempt. */
const DOWN_MS = 30000

/** A grid's context was lost, or a new one refused. */
export function markWebglDown(): void {
  try {
    ;(window as unknown as DownWindow).__refractWebglDown = Date.now()
  } catch {
    /* nothing to remember it on: each grid still falls back by itself */
  }
}

/** Whether a context went or was refused a moment ago. */
export function webglDown(): boolean {
  const t = (window as unknown as DownWindow).__refractWebglDown
  return typeof t === 'number' && Date.now() - t < DOWN_MS
}

/* How long a lost context has to come back before the grid gives its place
   to Stash's. The emulator's came back in 1.3 to 1.6 s when they came back
   at all. Until then the band shows the page's own background, as it does
   while any list loads. */
export const RESTORE_WAIT_MS = 2000

/* Calls `fn` once if a canvas inside `root` loses its context and does not
   get it back within RESTORE_WAIT_MS. Listened for in the capture phase on
   the root (neither event bubbles), so a canvas that a renderer is still
   setting up, and one taken over from the last visit, is covered from the
   moment it goes in. Refract never drops a mounted canvas's context itself:
   the probe above uses a canvas of its own, and a renderer is only destroyed
   after its grid has gone, by which time this is no longer listening. */
export function watchContextLoss(root: HTMLElement, fn: () => void): () => void {
  let fired = false
  let wait = 0
  const lost = (): void => {
    if (fired || wait) return
    wait = window.setTimeout(() => {
      wait = 0
      fired = true
      markWebglDown()
      fn()
    }, RESTORE_WAIT_MS)
  }
  const restored = (): void => {
    window.clearTimeout(wait)
    wait = 0
  }
  root.addEventListener('webglcontextlost', lost, true)
  root.addEventListener('webglcontextrestored', restored, true)
  return () => {
    window.clearTimeout(wait)
    wait = 0
    root.removeEventListener('webglcontextlost', lost, true)
    root.removeEventListener('webglcontextrestored', restored, true)
  }
}

/* EVERY CONTEXT REFRACT HOLDS, COUNTED ACROSS ITS BUNDLES.

   A browser keeps a fixed number of live WebGL contexts per page and drops
   the OLDEST when a new one goes past it: sixteen in desktop Chrome, eight
   in Chrome on Android. The oldest is not necessarily one nobody is looking
   at. Refract keeps renderers between visits (each grid's `parked`, the home
   rows' `kept`) and makes two at idle ahead of the first visit. Counted in
   Chrome on the test library's home page, two drawn rows: five live
   contexts (the two made at idle, the two rows and Pixi's own test
   context), six after one list. A home page with five drawn rows is at
   eight before the first list, and that list's context then drops the
   oldest, which can be a row the reader is looking at.

   So each renderer says when it takes a context, when it puts its renderer
   aside off the page, when it takes it back and when it lets it go, here on
   the window where all four bundles see the same count. A renderer about to
   take a context first lets go of renderers put aside, oldest first, until
   the new one fits under the browser's number with room to spare. A page's
   own canvases are never dropped by this, and on a desktop, where the
   number is sixteen and Refract holds at most about twelve, nothing is ever
   dropped and nothing changes. */

export interface Held {
  /** when it was put aside, for the oldest-first order */
  since: number
  /** set while the renderer is aside: lets it go (destroys it) */
  drop: (() => void) | null
}

interface LedgerWindow {
  __refractContexts?: Set<Held>
}

function held(): Set<Held> {
  const w = window as unknown as LedgerWindow
  return (w.__refractContexts ??= new Set())
}

/* Pixi's test context, made once when its first batcher starts, and one for
   anything else on the page that draws with WebGL. */
const RESERVE = 2

/** How many contexts Refract may hold at once in this browser. */
export function contextShare(): number {
  let android = false
  try {
    android = /Android/i.test(navigator.userAgent)
  } catch {
    /* no user agent: the desktop number */
  }
  return (android ? 8 : 16) - RESERVE
}

/** How many more contexts fit before the share is used. */
export function contextsFree(): number {
  return contextShare() - held().size
}

/** A renderer is about to take a context: make room for it, and count it. */
export function holdContext(): Held {
  const set = held()
  if (set.size >= contextShare()) {
    const aside = Array.from(set)
      .filter((h) => h.drop)
      .sort((a, b) => a.since - b.since)
    for (const h of aside) {
      if (set.size < contextShare()) break
      const drop = h.drop
      h.drop = null
      try {
        drop?.()
      } catch {
        /* a renderer that would not go quietly is still not counted */
      }
      set.delete(h)
    }
  }
  const h: Held = { since: 0, drop: null }
  set.add(h)
  return h
}

/** The renderer let its context go. */
export function releaseContext(h: Held | null): void {
  if (h) {
    h.drop = null
    held().delete(h)
  }
}

/** The renderer went aside off the page, to be taken back or dropped. */
export function putAside(h: Held | null, drop: () => void): void {
  if (!h) return
  h.since = performance.now()
  h.drop = drop
}

/** The renderer is back on a page and may not be dropped. */
export function takeBack(h: Held | null): void {
  if (h) h.drop = null
}

/* NO FIRST CANVAS WHILE STASH IS MAKING ITS DATABASE.

   Stash keeps its list settings in an IndexedDB database (localforage).
   A browser that has never opened this Stash makes it on its first page,
   in two version upgrades, and each step waits for the page's main thread.
   A renderer's first context and shaders hold that thread in one piece
   (3 s in headless Chromium with SwiftShader), so a front page that drew
   its first row then kept the database half made for that long. A page
   left by a full load in that time goes into Chromium's back-forward cache
   frozen mid-upgrade, and while it sits there every later page of the site
   waits for the database forever: a list page draws nothing at all, with
   no error. Stash does the same with no plugin when left in its own shorter
   window; measured in refract-notes/coldblank131 (2026-12-23), 6 of 30
   first visits left at a random point in the first 1.5 s against 19 of 30
   with Refract.

   So the first renderer of a first visit waits until the database is
   listed at version 2, asked every 50 ms. Made with nothing else holding
   the thread it took 0.25 s there. The wait gives up after 5 s, for a
   Stash that makes no such database. A key in localStorage then remembers
   that the wait is over, so later visits start at once without asking and
   a give-up costs one first visit only. All four bundles share the one
   wait. */

interface StoreWindow {
  __refractStashStore?: Promise<void>
}

const STORE_DONE_KEY = 'refract.stashStore'
const STORE_ASK_MS = 50
const STORE_WAIT_MS = 5000

export function stashStoreMade(): Promise<void> {
  const w = window as unknown as StoreWindow
  if (w.__refractStashStore) return w.__refractStashStore
  const made = new Promise<void>((resolve) => {
    try {
      if (localStorage.getItem(STORE_DONE_KEY) === '1') return resolve()
    } catch {
      /* no storage: ask the browser every visit, which is quick */
    }
    let factory: IDBFactory | null = null
    try {
      factory = window.indexedDB
    } catch {
      /* a page that may not use it has no database to wait for */
    }
    const idb = factory
    if (!idb || typeof idb.databases !== 'function') return resolve()
    const done = (): void => {
      try {
        localStorage.setItem(STORE_DONE_KEY, '1')
      } catch {
        /* as above */
      }
      resolve()
    }
    const until = performance.now() + STORE_WAIT_MS
    const ask = (): void => {
      Promise.resolve()
        .then(() => idb.databases())
        .then(
          (dbs) => {
            if (dbs.some((d) => d.name === 'localforage' && (d.version ?? 0) >= 2)) done()
            else if (performance.now() >= until) done()
            else window.setTimeout(ask, STORE_ASK_MS)
          },
          () => resolve(),
        )
    }
    ask()
  })
  w.__refractStashStore = made
  return made
}
