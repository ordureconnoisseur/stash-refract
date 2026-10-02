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

/* Stash's own strings, so a label this panel shows reads exactly as
   Stash's does, in the user's own language. Absent on a Stash that does
   not publish react-intl, and the caller carries the English. Same helper,
   same shape, as `pages/src/plugin-api.ts`. */
export function formattedMessage():
    | React.ComponentType<{ id: string }>
    | undefined {
    const api = pluginApi();
    const intl = api && api.libraries && (api.libraries.Intl as Record<string, unknown>);
    const fm = intl && intl.FormattedMessage;
    return typeof fm === "function"
        ? (fm as React.ComponentType<{ id: string }>)
        : undefined;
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
        console.info("[refract-scene] " + what);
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
        if (err === undefined) console.warn("[refract-scene] " + what);
        // eslint-disable-next-line no-console
        else console.warn("[refract-scene] " + what, err);
    } catch {
        /* ignore */
    }
}
