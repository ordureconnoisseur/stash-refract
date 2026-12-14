/* Everything this bundle knows about the host.

   React is read off `window.PluginApi` rather than imported, so the bundle
   carries no React of its own and nothing in it evaluates before Stash has
   published the API. `import type` is erased at compile time, so the types
   below cost nothing at runtime. */
import type * as ReactNS from 'react'
import { sharedUiConfig, type UiMap } from './uiConfig'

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
   would not is worse than a card that does not link at all.

   THE SECOND AND THIRD ARGUMENTS ARE NOT OPTIONAL DECORATION. Stash's own
   `PerformerCard.Popovers` calls
   `makePerformerScenesUrl(performer, extraCriteria?.performer, extraCriteria?.scenes)`,
   and `extraCriteria` is on the props of every card grid Stash renders inside
   another entity's page: on `/tags/52/performers` the DOM card's Scenes link
   carries the tag as a second criterion and the canvas card's did not, so the
   same chip on the same performer went to two different lists. */
export interface NavUtilsShape {
  makePerformerScenesUrl?: (p: unknown, from?: unknown, extra?: unknown) => string
  makePerformerImagesUrl?: (p: unknown, from?: unknown, extra?: unknown) => string
  makePerformerGalleriesUrl?: (p: unknown, from?: unknown, extra?: unknown) => string
  makePerformerGroupsUrl?: (p: unknown, from?: unknown, extra?: unknown) => string
  makePerformersCountryUrl?: (p: unknown) => string
}

/* What Stash's own card grid is handed when it is rendered inside another
   entity's page, and passes straight through to its cards' count links. */
export interface ExtraCriteria {
  scenes?: unknown
  images?: unknown
  galleries?: unknown
  groups?: unknown
  performer?: unknown
}

/* Stash's own generated mutation hook, in the shape its own card calls it:
   `PerformerCard.Overlays` (v0.31.1) does
   `const [updatePerformer] = usePerformerUpdate()` and then
   `updatePerformer({ variables: { input: { id, favorite: v } } })`. */
export type MutateFn = (opts: { variables: { input: Record<string, unknown> } }) => Promise<unknown>

export interface PluginApiShape {
  React?: React
  /* `createPortal` is the whole reason this is named rather than `unknown`:
     Stash's own popover pieces are rendered THROUGH it into elements the
     controller made, so they stay inside Stash's React tree (its intl,
     configuration and router providers are all above us) while living in the
     hit layer's coordinates. */
  ReactDOM?: { createPortal?: (node: unknown, into: Element) => unknown }
  patch?: PatchApi
  /* Every component Stash registers with `PatchComponent`, by name. On
     v0.31.1 this holds `HoverPopover` and `TagLink`, which is what makes the
     tag chip's hover list Stash's own rather than a copy of it, and does NOT
     hold `PopoverCountButton`, `CountButton` or `FavoriteIcon`, none of which
     are patch points. It fills as Stash's lazy chunks load, so a capability
     check reads it when it needs it rather than once at registration. */
  components?: Record<string, unknown>
  libraries?: {
    ReactRouterDOM?: {
      useHistory?: () => RouterHistory
      Link?: unknown
    }
    /* Stash publishes the whole of react-bootstrap and react-intl. The count
       chips need `OverlayTrigger` and `Tooltip` for the tooltip Stash's own
       `PopoverCountButton` shows, and `useIntl` for the string it puts in it. */
    Bootstrap?: { OverlayTrigger?: unknown; Tooltip?: unknown }
    Intl?: { useIntl?: () => unknown }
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
   precision. Read-only, and the one request refract.js already made for
   the page (uiConfig.ts). */
interface UIConfigResponse {
  configuration?: { ui?: UiMap }
}

export async function readStarPrecision(): Promise<string | null> {
  const ui = await sharedUiConfig(async () => {
    const data = await gql<UIConfigResponse>('query { configuration { ui } }')
    return data.configuration?.ui ?? null
  })
  const o = ui && (ui.ratingSystemOptions as { starPrecision?: unknown } | undefined)
  return o && typeof o.starPrecision === 'string' ? o.starPrecision : null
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
