/* Everything this bundle knows about the host.

   React is read off `window.PluginApi` rather than imported, so the bundle
   carries no React of its own and nothing in it evaluates before Stash has
   published the API. `import type` is erased at compile time, so the types
   below cost nothing at runtime. Copied from grid/src/pluginApi.ts rather
   than imported: that folder belongs to another lane and is read-only to
   this one. */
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
