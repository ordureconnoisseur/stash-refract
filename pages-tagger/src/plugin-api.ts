/*
   A narrow, typed view of window.PluginApi, for the tagger.

   Stash publishes the whole API on the window with no version marker and
   no stability promise, so everything this bundle touches is declared
   here, optional, and read through a helper that tolerates absence.
   Copied from pages-create/src/plugin-api.ts (template rule: copy, do not
   edit another bundle) and narrowed to what the tagger uses: Stash's own
   StashService (its scrape queries, its batch mutations, its create
   hooks, its cache helpers) and its generated GraphQL module (the update
   mutation hooks and the documents the tagger's cache writes name).

   The tagger writes to the library, so it never writes through a
   document of its own: every mutation is one Stash's tagger sends, through
   Stash's own hook or helper, with Stash's own cache handling. If any of
   them is missing (services()), the list draws Stash's tagger instead.
*/
import type * as ReactTypes from "react";

export type ComponentRegistry = Record<string, React.ComponentType<never> | undefined>;

/* What an Apollo mutate/query call resolves to, as far as the tagger reads it. */
export interface GqlResult<T = Record<string, unknown>> {
    data?: T | null;
    errors?: ReadonlyArray<{ message: string }>;
}

export interface StashPluginApi {
    React?: typeof ReactTypes;
    ReactDOM?: unknown;
    GQL?: Record<string, unknown>;
    libraries?: {
        ReactRouterDOM?: Record<string, unknown>;
    } & Record<string, unknown>;
    components?: ComponentRegistry;
    utils?: {
        StashService?: Record<string, unknown>;
    };
    hooks?: Record<string, unknown>;
    patch?: {
        instead?: (name: string, fn: unknown) => void;
        after?: (name: string, fn: unknown) => void;
    };
    Event?: {
        addEventListener: (name: string, fn: (e: Event) => void) => void;
    };
}

interface PluginApiHost {
    PluginApi?: StashPluginApi;
}

export function pluginApi(): StashPluginApi | undefined {
    return (window as unknown as PluginApiHost).PluginApi;
}

export function stashService(): Record<string, unknown> {
    const api = pluginApi();
    return (api && api.utils && api.utils.StashService) || {};
}

export function gqlModule(): Record<string, unknown> {
    const api = pluginApi();
    return (api && api.GQL) || {};
}

/* ---------- the services the tagger needs, all or nothing ---------- */

export interface ApolloCacheLike {
    writeQuery: (o: { query: unknown; variables?: Record<string, unknown>; data: unknown }) => void;
}

export interface ApolloClientLike {
    cache: unknown;
}

/* Stash's mutation hooks return [mutate, result]; mutate resolves to the
   Apollo result. Typed loosely: the inputs are built by the ported
   builders (builders.ts), which are typed there. */
export type MutateFn = (opts: Record<string, unknown>) => Promise<GqlResult>;
export type MutationHook = (opts?: Record<string, unknown>) => [MutateFn, unknown];

export interface Services {
    /* StashService */
    stashBoxPerformerQuery: (q: string, endpoint: string) => Promise<GqlResult>;
    stashBoxStudioQuery: (q: string | null, endpoint: string) => Promise<GqlResult>;
    stashBoxTagQuery: (q: string | null, endpoint: string) => Promise<GqlResult>;
    mutateStashBoxBatchPerformerTag: (input: Record<string, unknown>) => Promise<GqlResult>;
    mutateStashBoxBatchStudioTag: (input: Record<string, unknown>) => Promise<GqlResult>;
    mutateStashBoxBatchTagTag: (input: Record<string, unknown>) => Promise<GqlResult>;
    queryFindStudio: (id: string) => Promise<GqlResult>;
    queryFindTag: (id: string) => Promise<GqlResult>;
    useStudioCreate: MutationHook;
    useTagCreate: MutationHook;
    useJobsSubscribe: () => { data?: unknown };
    useConfiguration: () => { data?: unknown; loading?: boolean };
    useConfigureUISetting: MutationHook;
    getClient: () => ApolloClientLike;
    evictQueries: (cache: unknown, queries: unknown[]) => void;
    performerMutationImpactedQueries: unknown[];
    studioMutationImpactedQueries: unknown[];
    /* GQL */
    usePerformerUpdateMutation: MutationHook;
    useStudioUpdateMutation: MutationHook;
    useTagUpdateMutation: MutationHook;
    useFindTagsQuery: (o: Record<string, unknown>) => { data?: unknown; loading?: boolean };
    useFindPerformersQuery: (o: Record<string, unknown>) => { data?: unknown };
    useFindStudiosQuery: (o: Record<string, unknown>) => { data?: unknown };
    FindPerformersDocument: unknown;
    FindStudiosDocument: unknown;
    FindTagsDocument: unknown;
    CriterionModifier: Record<string, string>;
    JobStatusUpdateType: Record<string, string>;
    GenderEnum: Record<string, string>;
}

const SERVICE_FNS = [
    "stashBoxPerformerQuery",
    "stashBoxStudioQuery",
    "stashBoxTagQuery",
    "mutateStashBoxBatchPerformerTag",
    "mutateStashBoxBatchStudioTag",
    "mutateStashBoxBatchTagTag",
    "queryFindStudio",
    "queryFindTag",
    "useStudioCreate",
    "useTagCreate",
    "useJobsSubscribe",
    "useConfiguration",
    "useConfigureUISetting",
    "getClient",
    "evictQueries",
];
const SERVICE_LISTS = [
    "performerMutationImpactedQueries",
    "studioMutationImpactedQueries",
];
const GQL_FNS = [
    "usePerformerUpdateMutation",
    "useStudioUpdateMutation",
    "useTagUpdateMutation",
    "useFindTagsQuery",
    "useFindPerformersQuery",
    "useFindStudiosQuery",
];
const GQL_VALUES = [
    "FindPerformersDocument",
    "FindStudiosDocument",
    "FindTagsDocument",
    "CriterionModifier",
    "JobStatusUpdateType",
    "GenderEnum",
];

let cached: Services | null | undefined;
let missingNames: string[] = [];

/* Every service, or null with the names that are missing. Read once: the
   modules are fixed for the life of the page. */
export function services(): Services | null {
    if (cached !== undefined) return cached;
    const ss = stashService();
    const gq = gqlModule();
    const missing: string[] = [];
    const out: Record<string, unknown> = {};
    SERVICE_FNS.forEach((n) => {
        if (typeof ss[n] === "function") out[n] = ss[n];
        else missing.push("StashService." + n);
    });
    SERVICE_LISTS.forEach((n) => {
        if (Array.isArray(ss[n])) out[n] = ss[n];
        else missing.push("StashService." + n);
    });
    GQL_FNS.forEach((n) => {
        if (typeof gq[n] === "function") out[n] = gq[n];
        else missing.push("GQL." + n);
    });
    GQL_VALUES.forEach((n) => {
        if (gq[n] !== undefined && gq[n] !== null) out[n] = gq[n];
        else missing.push("GQL." + n);
    });
    missingNames = missing;
    cached = missing.length ? null : (out as unknown as Services);
    return cached;
}

export function missingServices(): string[] {
    services();
    return missingNames;
}

const announced: Record<string, boolean> = {};
export function announceOnce(what: string): void {
    if (announced[what]) return;
    announced[what] = true;
    try {
        // eslint-disable-next-line no-console
        console.info("[refract-tagger] " + what);
    } catch {
        /* ignore */
    }
}

export function warnOnce(what: string, err?: unknown): void {
    if (announced["warn:" + what]) return;
    announced["warn:" + what] = true;
    try {
        /* The second argument only when there is one: `console.warn(msg,
           undefined)` prints a trailing "undefined". */
        // eslint-disable-next-line no-console
        if (err === undefined) console.warn("[refract-tagger] " + what);
        // eslint-disable-next-line no-console
        else console.warn("[refract-tagger] " + what, err);
    } catch {
        /* ignore */
    }
}

/* Apollo's errors arrive as an ApolloError (thrown) or as `errors` on the
   result (errorPolicy "all"). Stash's apolloError() reads the message off
   the first; this reads either. */
export function errorText(e: unknown): string {
    if (!e) return "";
    if (typeof e === "string") return e;
    const o = e as { graphQLErrors?: Array<{ message?: string }>; networkError?: { message?: string }; message?: string };
    if (o.graphQLErrors && o.graphQLErrors.length && o.graphQLErrors[0].message) return o.graphQLErrors[0].message;
    if (o.networkError && o.networkError.message) return o.networkError.message;
    return o.message || String(e);
}

/* ---------- the scene tagger's services, checked on their own ----------

   The scene desk saves through more of Stash than the other three
   (sceneUpdate, the performer / studio / tag creates and updates its
   inline rows make, the fingerprint submission), so a Stash that lacks
   one of these keeps its own scene tagger while the other desks still
   draw. */

export interface SceneServices {
    queryScrapeSceneQuery: (source: Record<string, unknown>, q: string) => Promise<GqlResult & { error?: { message: string } }>;
    queryScrapeScene: (source: Record<string, unknown>, sceneId: string) => Promise<GqlResult & { error?: { message: string } }>;
    stashBoxSceneBatchQuery: (ids: string[], endpoint: string) => Promise<GqlResult & { error?: { message: string } }>;
    queryFindPerformer: (id: string) => Promise<GqlResult>;
    queryFindStudio: (id: string) => Promise<GqlResult>;
    queryFindTag: (id: string) => Promise<GqlResult>;
    useSceneUpdate: MutationHook;
    usePerformerCreate: MutationHook;
    usePerformerUpdate: MutationHook;
    useStudioCreate: MutationHook;
    useStudioUpdate: MutationHook;
    useTagCreate: MutationHook;
    useTagUpdate: MutationHook;
    useSubmitStashBoxFingerprintsMutation: MutationHook;
    getClient: () => ApolloClientLike;
    FindPerformersDocument: unknown;
    FindStudiosDocument: unknown;
    FindTagsDocument: unknown;
    GenderEnum: Record<string, string>;
    /* Optional: the scene scrapers Stash's own tagger offers. Without it the
       desk lists stash-boxes only (tagger/scenes/handoff.tsx). */
    useListSceneScrapers?: () => { data?: { listScrapers?: SceneScraperRow[] | null } };
}

export interface SceneScraperRow {
    id: string;
    name: string;
    scene?: { supported_scrapes?: string[] | null } | null;
}

const SCENE_SERVICE_FNS = [
    "queryScrapeSceneQuery",
    "queryScrapeScene",
    "stashBoxSceneBatchQuery",
    "queryFindPerformer",
    "queryFindStudio",
    "queryFindTag",
    "useSceneUpdate",
    "usePerformerCreate",
    "usePerformerUpdate",
    "useStudioCreate",
    "useStudioUpdate",
    "useTagCreate",
    "useTagUpdate",
    "getClient",
];
const SCENE_GQL_FNS = ["useSubmitStashBoxFingerprintsMutation"];
const SCENE_GQL_VALUES = ["FindPerformersDocument", "FindStudiosDocument", "FindTagsDocument", "GenderEnum"];

let sceneCached: SceneServices | null | undefined;
let sceneMissing: string[] = [];

export function sceneServices(): SceneServices | null {
    if (sceneCached !== undefined) return sceneCached;
    const ss = stashService();
    const gq = gqlModule();
    const missing: string[] = [];
    const out: Record<string, unknown> = {};
    SCENE_SERVICE_FNS.forEach((n) => {
        if (typeof ss[n] === "function") out[n] = ss[n];
        else missing.push("StashService." + n);
    });
    SCENE_GQL_FNS.forEach((n) => {
        if (typeof gq[n] === "function") out[n] = gq[n];
        else missing.push("GQL." + n);
    });
    SCENE_GQL_VALUES.forEach((n) => {
        if (gq[n] !== undefined && gq[n] !== null) out[n] = gq[n];
        else missing.push("GQL." + n);
    });
    if (typeof ss.useListSceneScrapers === "function") out.useListSceneScrapers = ss.useListSceneScrapers;
    sceneMissing = missing;
    sceneCached = missing.length ? null : (out as unknown as SceneServices);
    return sceneCached;
}

export function missingSceneServices(): string[] {
    sceneServices();
    return sceneMissing;
}
