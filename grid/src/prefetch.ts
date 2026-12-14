/* FETCH A SCENE BEFORE IT IS OPENED. Shared by the scene grid and the home
   page's scene rows; each bundle compiles its own copy.

   A scene card hovered for a moment, or pressed, is about to be opened. So
   its scene goes into Stash's own Apollo cache then (the same query and
   variables Stash's scene page asks for), and the scene page's code is
   loaded once, at idle, while a scene list is on screen. The page then
   draws from the cache instead of waiting on the network. Measured on 1.27.2
   with a GPU (refract-notes/speed-2026-12): the first visit to a scene page
   280 -> 106 ms (stock Stash 203), and with 40 ms of network lag 401 -> 118
   (stock 405).

   Not for performer cards: the performer page already draws from the data
   the list carried, and warming it measured no gain.

   Every reach into the plugin API is guarded: a Stash without one of these
   names just does not prefetch. */
interface Client {
  query: (o: { query: unknown; variables: Record<string, unknown> }) => Promise<unknown>
}
interface Api {
  utils?: { StashService?: { getClient?: () => Client } }
  GQL?: { FindSceneDocument?: unknown }
  loadableComponents?: Record<string, (() => Promise<unknown>) | undefined>
}

/* Long enough that a pointer crossing the grid on its way somewhere else
   fetches nothing, short next to the time a reader takes to click. */
const DWELL_MS = 100

const fetched = new Set<string>()
let codeWarm = false
let idleAsked = false

function api(): Api | null {
  return (window as unknown as { PluginApi?: Api }).PluginApi ?? null
}

/** The scene page's code, once a session. */
function warmScenePage(): void {
  if (codeWarm) return
  codeWarm = true
  const lc = api()?.loadableComponents
  for (const name of ['Scene', 'ScenePlayer']) {
    try {
      const p = lc?.[name]?.()
      if (p && typeof (p as Promise<unknown>).catch === 'function') (p as Promise<unknown>).catch(() => undefined)
    } catch {
      /* not this Stash's name for it */
    }
  }
}

/** Ask for the scene page's code when the browser is idle. Call when a scene list shows. */
export function warmScenePageWhenIdle(): void {
  if (codeWarm || idleAsked) return
  idleAsked = true
  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  if (ric) ric(warmScenePage, { timeout: 4000 })
  else window.setTimeout(warmScenePage, 1500)
}

/** Put one scene into Stash's cache now. */
export function prefetchScene(id: string | null | undefined): void {
  if (!id || fetched.has(id)) return
  const a = api()
  const doc = a?.GQL?.FindSceneDocument
  let client: Client | undefined
  try {
    client = a?.utils?.StashService?.getClient?.()
  } catch {
    client = undefined
  }
  if (!client || !doc) return
  fetched.add(id)
  warmScenePage()
  client.query({ query: doc, variables: { id } }).catch(() => fetched.delete(id))
}

/** For one card: start the dwell on enter, drop it on leave, fetch at once on a press. */
export class ScenePrefetch {
  private timer = 0

  enter(id: string): void {
    window.clearTimeout(this.timer)
    this.timer = window.setTimeout(() => prefetchScene(id), DWELL_MS)
  }

  leave(): void {
    window.clearTimeout(this.timer)
  }

  press(id: string): void {
    window.clearTimeout(this.timer)
    prefetchScene(id)
  }
}
