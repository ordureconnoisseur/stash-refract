/*
   A narrow, typed view of window.PluginApi, for the create page.

   Stash publishes the whole API on the window with no version marker and
   no stability promise, so everything this bundle touches is declared
   here, optional, and read through a helper that tolerates absence.
   Copied from pages/src/plugin-api.ts (template rule: copy, do not edit
   another bundle) and extended with the pieces this page needs: Stash's
   Apollo client and documents, its toast hook and its router.
*/
import type * as ReactTypes from "react";

export type ComponentRegistry = Record<string, React.ComponentType<never> | undefined>;

export interface ApolloClientLike {
    query: (opts: {
        query: unknown;
        variables?: Record<string, unknown>;
        fetchPolicy?: string;
    }) => Promise<{ data?: unknown; errors?: unknown }>;
    mutate?: (opts: { mutation: unknown; variables?: Record<string, unknown> }) => Promise<{ data?: unknown }>;
}

export interface StashPluginApi {
    React?: typeof ReactTypes;
    ReactDOM?: unknown;
    GQL?: Record<string, unknown>;
    libraries?: {
        Apollo?: { gql?: (src: string) => unknown } & Record<string, unknown>;
        ReactRouterDOM?: Record<string, unknown>;
        Intl?: Record<string, unknown>;
    };
    components?: ComponentRegistry;
    utils?: {
        StashService?: Record<string, unknown>;
    };
    hooks?: Record<string, unknown>;
    patch?: {
        instead?: (name: string, fn: unknown) => void;
    };
    Event?: {
        addEventListener: (name: string, fn: (e: Event) => void) => void;
        removeEventListener?: (name: string, fn: (e: Event) => void) => void;
    };
}

interface PluginApiHost {
    PluginApi?: StashPluginApi;
}

export function pluginApi(): StashPluginApi | undefined {
    return (window as unknown as PluginApiHost).PluginApi;
}

/* Stash's registry of patchable components, by name. Empty until the
   chunk that defines a component has loaded; on the create page every
   component asked for here has loaded, because the page itself imports
   them before it renders ImageInput. */
export function stashComponent<P>(name: string): React.ComponentType<P> | undefined {
    const api = pluginApi();
    const reg = api && api.components;
    if (!reg) return undefined;
    return reg[name] as unknown as React.ComponentType<P> | undefined;
}

export function stashService(): Record<string, unknown> {
    const api = pluginApi();
    return (api && api.utils && api.utils.StashService) || {};
}

/* Stash's own Apollo client, so every read shares its URL, its auth and
   its cache rules, and so a probe's fetch guard sees every request. */
export function apolloClient(): ApolloClientLike | undefined {
    const get = stashService().getClient as (() => ApolloClientLike) | undefined;
    if (typeof get !== "function") return undefined;
    try {
        return get();
    } catch {
        return undefined;
    }
}

export function gqlDoc(src: string): unknown {
    const api = pluginApi();
    const gql = api && api.libraries && api.libraries.Apollo && api.libraries.Apollo.gql;
    return typeof gql === "function" ? gql(src) : undefined;
}

export function stashDocument(name: string): unknown {
    const api = pluginApi();
    return api && api.GQL ? api.GQL[name] : undefined;
}

const announced: Record<string, boolean> = {};
export function announceOnce(what: string): void {
    if (announced[what]) return;
    announced[what] = true;
    try {
        // eslint-disable-next-line no-console
        console.info("[refract-create] " + what);
    } catch {
        /* ignore */
    }
}

export function warnOnce(what: string, err?: unknown): void {
    if (announced["warn:" + what]) return;
    announced["warn:" + what] = true;
    try {
        /* The second argument only when there is one: `console.warn(msg,
           undefined)` prints a trailing "undefined" beside every message
           that is a statement rather than a caught error. */
        // eslint-disable-next-line no-console
        if (err === undefined) console.warn("[refract-create] " + what);
        // eslint-disable-next-line no-console
        else console.warn("[refract-create] " + what, err);
    } catch {
        /* ignore */
    }
}
