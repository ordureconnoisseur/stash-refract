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

/* Stash publishes its own URL builders on the plugin API. Using them rather
   than rebuilding a query string is P4 in one line: the criterion encoding,
   the reserved-character escaping and the default sort all belong to Stash,
   they have changed between releases, and a card that links somewhere Stash
   would not is worse than a card that does not link at all. */
export interface NavUtilsShape {
  makePerformerScenesUrl?: (p: unknown) => string
  makePerformerImagesUrl?: (p: unknown) => string
  makePerformerGalleriesUrl?: (p: unknown) => string
  makePerformerGroupsUrl?: (p: unknown) => string
  makePerformersCountryUrl?: (p: unknown) => string
}

/* Stash's own generated mutation hook, in the shape its own card calls it:
   `PerformerCard.Overlays` (v0.31.1) does
   `const [updatePerformer] = usePerformerUpdate()` and then
   `updatePerformer({ variables: { input: { id, favorite: v } } })`. */
export type MutateFn = (opts: { variables: { input: Record<string, unknown> } }) => Promise<unknown>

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
  utils?: {
    NavUtils?: NavUtilsShape
    /* Stash's own generated hooks. One matters here: the performer mutation
       its own card calls. Going through it is what puts the write in
       Apollo's cache; the bare `fetch('/graphql')` below never did. */
    StashService?: {
      usePerformerUpdate?: () => [MutateFn, unknown]
    }
  }
  hooks?: {
    /* Stash's own toast, so a failed write says so where every other Stash
       failure says it. */
    useToast?: () => { error: (e: unknown) => void }
  }
}

export function navUtils(): NavUtilsShape | null {
  return pluginApi()?.utils?.NavUtils ?? null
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
  if (!R) throw new Error('refract-grid: PluginApi.React is not available')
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

/* THE FLOOR UNDER THE FAVOURITE, NOT THE PATH TO IT.

   A heart written this way reaches the server and never reaches Apollo, so
   Stash's own cached copy of the performer keeps the old value until the
   page is reloaded: the same card in a list Stash still holds, the performer
   page behind it, the favourite filter. The path is Stash's own
   `usePerformerUpdate` (see `component.ts`); this stays for a host that does
   not publish `StashService`, which is not in the plugin API's documented
   contract, and it is a named fallback rather than the default. */
const UPDATE_FAVORITE = `
  mutation PerformerUpdate($input: PerformerUpdateInput!) {
    performerUpdate(input: $input) { id favorite }
  }
`

export async function setFavorite(id: string, favorite: boolean): Promise<void> {
  await gql(UPDATE_FAVORITE, { input: { id, favorite } })
}

/* `configuration.ui` is a Map! scalar in Stash's schema, so it cannot be
   subselected: the whole blob comes back and the caller reads one field out
   of it. The same query and the same reasoning as refract.js's
   refractFetchRatingSystem, which reads the type off it; this reads the
   precision, which refract.js has never needed and therefore never
   published. Read-only, once per page. */
interface UIConfigResponse {
  configuration?: {
    ui?: {
      ratingSystemOptions?: { type?: string; starPrecision?: string }
    }
  }
}

export async function readStarPrecision(): Promise<string | null> {
  const data = await gql<UIConfigResponse>('query { configuration { ui } }')
  return data.configuration?.ui?.ratingSystemOptions?.starPrecision ?? null
}
