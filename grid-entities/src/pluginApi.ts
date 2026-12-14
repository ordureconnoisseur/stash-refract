/* Everything this bundle knows about the host.

   React is read off `window.PluginApi` rather than imported, so the bundle
   carries no React of its own and nothing in it evaluates before Stash has
   published the API. `import type` is erased at compile time, so the types
   below cost nothing at runtime. Copied from grid/src/pluginApi.ts rather
   than imported: that folder belongs to another lane and is read-only to
   this one. */
import type * as ReactNS from 'react'
import { sharedUiConfig } from '../../grid/src/uiConfig'

export type React = typeof ReactNS

interface PatchApi {
  instead?: (point: string, fn: (...args: unknown[]) => unknown) => void
  before?: unknown
  after?: unknown
}

interface RouterHistory {
  push: (path: string) => void
}

export interface IntlShape {
  formatMessage: (d: { id: string }, v?: Record<string, unknown>) => string
  formatPlural: (n: number) => string
}

export interface PluginApiShape {
  React?: React
  ReactDOM?: unknown
  patch?: PatchApi
  libraries?: {
    Apollo?: Record<string, unknown>
    ReactRouterDOM?: {
      useHistory?: () => RouterHistory
      Link?: unknown
    }
    /* react-intl, the same instance Stash formats its own tooltips through,
       so a count chip's label is the user's language and the plural rule is
       Stash's rather than a table written here. */
    Intl?: {
      useIntl?: () => IntlShape
    }
  }
  utils?: {
    /* Stash's own URL builder. The build log left the count row inert
       rather than reimplement this scheme per type per count; it does not
       have to be reimplemented, because Stash publishes it. */
    NavUtils?: Record<string, (o: unknown) => string>
    /* Stash's own generated hooks, 226 of them. Three matter here: the two
       favourite mutations its own studio and tag cards call, and the
       configuration query its own components read. Going through these is
       what puts a favourite in Apollo's cache (N9); the bare
       `fetch('/graphql')` below never did. */
    StashService?: {
      useStudioUpdate?: () => [MutateFn, unknown]
      useTagUpdate?: () => [MutateFn, unknown]
      useConfiguration?: () => { data?: ConfigurationQuery }
    }
  }
  hooks?: {
    /* Stash's own toast, so a failed write says so where every other Stash
       failure says it. */
    useToast?: () => { error: (e: unknown) => void }
  }
}

export type MutateFn = (opts: { variables: { input: Record<string, unknown> } }) => Promise<unknown>

export interface ConfigurationQuery {
  configuration?: {
    interface?: {
      sfwContentMode?: boolean | null
      showStudioAsText?: boolean | null
    } | null
  } | null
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
  if (!R) throw new Error('refract-entitygrids: PluginApi.React is not available')
  return R
}

/* Stash publishes PluginApi on the window as its app bundle evaluates, and
   plugin scripts are separate <script> tags whose order against that is not
   contractual. Poll rather than assume: a miss costs the grids, and Stash's
   own DOM grids are what the user gets. */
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

const UPDATE_STUDIO_FAVORITE = `
  mutation RefractEntityGridStudioFavorite($input: StudioUpdateInput!) {
    studioUpdate(input: $input) { id favorite }
  }
`

const UPDATE_TAG_FAVORITE = `
  mutation RefractEntityGridTagFavorite($input: TagUpdateInput!) {
    tagUpdate(input: $input) { id favorite }
  }
`

/* Only two of the five types have a favourite at all. The mutation is named
   per type rather than dispatched generically so a wrong kind is a compile
   error rather than a GraphQL one. */
export async function setStudioFavorite(id: string, favorite: boolean): Promise<void> {
  await gql(UPDATE_STUDIO_FAVORITE, { input: { id, favorite } })
}

export async function setTagFavorite(id: string, favorite: boolean): Promise<void> {
  await gql(UPDATE_TAG_FAVORITE, { input: { id, favorite } })
}

let ratingOpts = { type: 'stars', starPrecision: 'full' }

/** Stash's configured rating system, or its own defaults until the one read
    at registration comes back. */
export function ratingOptions(): { type: string; starPrecision: string } {
  return ratingOpts
}

export async function loadRatingOptions(): Promise<void> {
  ratingOpts = await readRatingOptions()
}

/* Stash's rating system, which decides what the banner says: five stars at
   some precision, or a decimal out of ten. One read, at registration, of the
   same UI config refract.js already fetched for its own body class: the
   one request is shared (grid/src/uiConfig.ts). */
export async function readRatingOptions(): Promise<{ type: string; starPrecision: string }> {
  const fallback = { type: 'stars', starPrecision: 'full' }
  try {
    const ui = await sharedUiConfig(async () => {
      const data = await gql<{ configuration?: { ui?: Record<string, unknown> } }>(
        '{ configuration { ui } }',
      )
      return data.configuration?.ui ?? null
    })
    const o = (ui && (ui.ratingSystemOptions as Record<string, unknown> | undefined)) || null
    if (!o) return fallback
    return {
      type: typeof o.type === 'string' ? o.type : fallback.type,
      starPrecision:
        typeof o.starPrecision === 'string' ? o.starPrecision : fallback.starPrecision,
    }
  } catch {
    return fallback
  }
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
