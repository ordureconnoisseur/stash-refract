/*
   A narrow, typed view of window.PluginApi.

   Stash publishes the whole API on the window with no version marker and
   no stability promise, so everything this bundle touches is declared
   here, optional, and read through a helper that tolerates absence. The
   rule downstream: never dereference PluginApi deeper than one level
   without going through this file.
*/
import type * as ReactTypes from "react";

export type ComponentRegistry = Record<string, React.ComponentType<never> | undefined>;

export interface StashPluginApi {
    React?: typeof ReactTypes;
    ReactDOM?: unknown;
    GQL?: Record<string, unknown>;
    libraries?: {
        Bootstrap?: Record<string, unknown>;
        Apollo?: Record<string, unknown>;
        Intl?: Record<string, unknown>;
        Mousetrap?: {
            bind: (key: string, fn: () => void) => void;
            unbind: (key: string) => void;
            trigger: (key: string) => void;
        };
        ReactRouterDOM?: Record<string, unknown>;
    };
    components?: ComponentRegistry;
    /* Only the development mount uses this, and only for a path Stash
       has no built-in route for: a plugin route at a built-in path never
       mounts, because App's Switch stops at the first match and every
       built-in route is listed before PluginRoutes. */
    register?: {
        route?: (path: string, component: unknown, options?: unknown) => void;
        component?: (name: string, component: unknown) => void;
    };
    loadableComponents?: Record<string, () => Promise<unknown>>;
    utils?: {
        loadComponents?: (loaders: Array<() => Promise<unknown>>) => Promise<unknown>;
        StashService?: Record<string, unknown>;
    };
    hooks?: Record<string, unknown>;
    patch?: {
        before?: (name: string, fn: unknown) => void;
        instead?: (name: string, fn: unknown) => void;
        after?: (name: string, fn: unknown) => void;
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
   chunk that defines a component has loaded, so a name missing at boot
   says nothing; a name missing at RENDER time means this Stash does not
   have it and we must not take the page over. */
export function stashComponent<P>(name: string): React.ComponentType<P> | undefined {
    const api = pluginApi();
    const reg = api && api.components;
    if (!reg) return undefined;
    return reg[name] as unknown as React.ComponentType<P> | undefined;
}

export function haveComponents(names: readonly string[]): boolean {
    for (const n of names) {
        if (!stashComponent(n)) return false;
    }
    return true;
}

export type Mousetrap = NonNullable<NonNullable<StashPluginApi["libraries"]>["Mousetrap"]>;

export function mousetrap(): Mousetrap | undefined {
    const api = pluginApi();
    return (api && api.libraries && api.libraries.Mousetrap) || undefined;
}

/* One line in the console the first time the override takes a page over,
   so "which page am I looking at" is answerable from a screenshot of the
   devtools. Risk 1 in the route map: an instead chain is order-dependent
   and otherwise silent. */
const announced: Record<string, boolean> = {};
export function announceOnce(what: string): void {
    if (announced[what]) return;
    announced[what] = true;
    try {
        // eslint-disable-next-line no-console
        console.info("[refract-group] " + what);
    } catch {
        /* ignore */
    }
}

export function warnOnce(what: string, err?: unknown): void {
    if (announced["warn:" + what]) return;
    announced["warn:" + what] = true;
    try {
        /* The second argument only when there IS one: console.warn(msg,
           undefined) prints a trailing "undefined", and the one line this
           bundle prints on a Stash that cannot host the page ended in it. */
        if (err === undefined) {
            // eslint-disable-next-line no-console
            console.warn("[refract-group] " + what);
        } else {
            // eslint-disable-next-line no-console
            console.warn("[refract-group] " + what, err);
        }
    } catch {
        /* ignore */
    }
}
