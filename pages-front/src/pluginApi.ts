/* Everything this bundle knows about the host.

   React is read off `window.PluginApi` rather than imported, so the bundle
   carries no React of its own and nothing in it evaluates before Stash has
   published the API. `import type` is erased at compile time, so the types
   below cost nothing at runtime. Copied from the grid's pluginApi for the
   same reasons, with the component registry and the favourite mutation added.

   The registry matters here in a way it did not for the grid: this page
   composes Stash's own `RecommendationRow` (the row header and the see-all
   link) around our carousel, and section 7.3's rule about a third-party
   element being absent applies just as much to a HOST element that a lazy
   chunk has not loaded yet. So the registry is polled, not read once. */
import type * as ReactNS from 'react'

export type React = typeof ReactNS

interface PatchApi {
  instead?: (point: string, fn: (...args: unknown[]) => unknown) => void
  before?: unknown
  after?: unknown
}

interface RouterHistory {
  push: (path: string) => void
}

export interface PluginApiShape {
  React?: React
  ReactDOM?: unknown
  patch?: PatchApi
  components?: Record<string, unknown>
  libraries?: {
    ReactRouterDOM?: {
      useHistory?: () => RouterHistory
      Link?: unknown
    }
  }
}

export function pluginApi(): PluginApiShape | null {
  const w = window as unknown as { PluginApi?: PluginApiShape }
  return w.PluginApi ?? null
}

/* The React instance every component in this bundle is built from. Callers
   only ever reach this after `whenReady` has resolved, so the throw is a
   programming error, not a runtime condition. */
export function react(): React {
  const R = pluginApi()?.React
  if (!R) throw new Error('refract-front: PluginApi.React is not available')
  return R
}

/* Stash publishes PluginApi on the window as its app bundle evaluates, and
   plugin scripts are separate <script> tags whose order against that is not
   contractual. Poll rather than assume: a miss costs the owned page, and the
   theme's page is what the user gets. */
export function whenReady(timeoutMs = 20000): Promise<PluginApiShape | null> {
  return new Promise((resolve) => {
    const started = Date.now()
    const tick = (): void => {
      const api = pluginApi()
      if (api && api.React && api.patch && typeof api.patch.instead === 'function') {
        resolve(api)
        return
      }
      if (Date.now() - started > timeoutMs) {
        resolve(null)
        return
      }
      setTimeout(tick, 100)
    }
    tick()
  })
}

/* The component registry fills as Stash's lazy chunks load, so a capability
   check has to retry for a few seconds rather than answer "no" once. By the
   time a row renders, the FrontPage chunk that registered `RecommendationRow`
   is necessarily loaded, so this resolves immediately in practice; the poll
   exists for the registration path, which runs at plugin load. */
export function componentReady(name: string, timeoutMs = 20000): Promise<unknown | null> {
  return new Promise((resolve) => {
    const started = Date.now()
    const tick = (): void => {
      const c = pluginApi()?.components?.[name]
      if (c) {
        resolve(c)
        return
      }
      if (Date.now() - started > timeoutMs) {
        resolve(null)
        return
      }
      setTimeout(tick, 100)
    }
    tick()
  })
}

export function component(name: string): unknown | null {
  return pluginApi()?.components?.[name] ?? null
}

export function log(msg: string): void {
  try {
    if (window.console && console.info) console.info('[refract-front] ' + msg)
  } catch {
    /* ignore */
  }
}

/* ── GraphQL ───────────────────────────────────────────────────────────
   Same origin, so the session cookie or the ApiKey header Stash already set
   applies; there is no key to carry and nothing to proxy. */
interface GQLResponse<T> {
  data?: T
  errors?: { message: string }[]
}

export async function gql<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await fetch('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error('GraphQL HTTP ' + String(res.status))
  const body = (await res.json()) as GQLResponse<T>
  if (body.errors?.length) throw new Error(body.errors[0].message)
  if (!body.data) throw new Error('GraphQL: empty response')
  return body.data
}

const UPDATE_FAVORITE = `
  mutation RefractFrontSetFavorite($input: PerformerUpdateInput!) {
    performerUpdate(input: $input) { id favorite }
  }
`

export async function setFavorite(id: string, favorite: boolean): Promise<void> {
  await gql(UPDATE_FAVORITE, { input: { id, favorite } })
}

/* PAINT THE PRESS, THEN GO. A card click used to push the route inside the
   click handler, so the browser built the next page before it showed the
   press: 120 ms from click to the next frame on a performer card, against
   48 ms with the push one frame later (2026-12-14). The push then runs inside
   `flushSync`, so the new page is built in that one task instead of being
   spread over React's scheduler, and it arrives no later than it did. One
   push at a time: a second click while one is waiting is the same click. */
let pushPending = false
export function pushAfterPaint(go: () => void): void {
  if (pushPending) return
  pushPending = true
  window.requestAnimationFrame(() => {
    window.setTimeout(() => {
      pushPending = false
      const dom = pluginApi()?.ReactDOM as unknown as { flushSync?: (fn: () => void) => void } | undefined
      if (dom && typeof dom.flushSync === 'function') dom.flushSync(go)
      else go()
    }, 0)
  })
}
