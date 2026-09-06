/* Everything this bundle knows about the host.

   React is read off `window.PluginApi` rather than imported, so the bundle
   carries no React of its own and nothing in it evaluates before Stash has
   published the API. `import type` is erased at compile time, so the types
   below cost nothing at runtime. */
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
  if (!R) throw new Error('refract-scenegrid: PluginApi.React is not available')
  return R
}

/* Stash publishes PluginApi on the window as its app bundle evaluates, and
   plugin scripts are separate <script> tags whose order against that is not
   contractual. Poll rather than assume: a miss costs the grid, and the DOM
   grid is what the user gets. */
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

/* Stash's own O-counter mutation. Refract's scene card draws the count as a
   read-only badge; Stash's stock card draws it as a button, so wiring the
   badge restores an affordance the theme dropped (P6) rather than inventing
   one. `sceneAddO` is Stash's current mutation; `sceneIncrementO` is
   deprecated and not used here. */
const SCENE_ADD_O = `
  mutation RefractSceneGridAddO($id: ID!) {
    sceneAddO(id: $id) { count }
  }
`

export async function addO(id: string): Promise<number | null> {
  const d = await gql<{ sceneAddO?: { count?: number } }>(SCENE_ADD_O, { id })
  return d.sceneAddO?.count ?? null
}

/* Stash's `interface.continuePlaylistDefault`, which its own scene card feeds
   to `queue.makeLink`. Asked for once and cached: it is a user setting, not
   page state, and a card's href cannot wait on a round trip.

   It is genuinely asynchronous, so the reader is in two halves. An href built
   before the answer lands carries Stash's own default of `false` and would
   stay wrong for the life of the mount, which is how the first cut shipped
   `continue=false` where the DOM card had `continue=true`; the promise is
   what lets the grid rewrite those hrefs the moment the answer arrives. */
let continueDefault = false
let continuePromise: Promise<boolean> | null = null
const CONTINUE_QUERY = `
  query RefractSceneGridContinueDefault {
    configuration { interface { continuePlaylistDefault } }
  }
`

export function continuePlaylistReady(): Promise<boolean> {
  if (!continuePromise) {
    continuePromise = gql<{
      configuration?: { interface?: { continuePlaylistDefault?: boolean } }
    }>(CONTINUE_QUERY)
      .then((d) => {
        continueDefault = !!d.configuration?.interface?.continuePlaylistDefault
        return continueDefault
      })
      .catch(() => {
        /* an older server without the field keeps Stash's own default */
        return continueDefault
      })
  }
  return continuePromise
}

export function continuePlaylistDefault(): boolean {
  void continuePlaylistReady()
  return continueDefault
}
