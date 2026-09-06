/*
   Stash's own data layer, reached through PluginApi.utils.StashService.

   Every group write the owned page makes goes through these hooks rather
   than raw XHR, and the reason is the one the performer route wrote down
   as risk 6: the hooks carry an Apollo cache update (they evict the
   group's impacted type fields and queries), so our props re-render with
   the new value. A raw XHR write returns 200 and leaves the page showing
   the old number.
*/
import { pluginApi } from "./plugin-api";

type MutationTuple<V> = [
    (opts?: { variables?: V }) => Promise<unknown>,
    { loading?: boolean } | undefined,
];

interface StashServiceShape {
    useGroupUpdate?: () => MutationTuple<{ input: Record<string, unknown> }>;
    useGroupDestroy?: (input: { id: string }) => MutationTuple<{ id: string }>;
    useConfiguration?: () => { data?: unknown };
}

export function stashService(): StashServiceShape {
    const api = pluginApi();
    return ((api && api.utils && api.utils.StashService) || {}) as StashServiceShape;
}

/* Resolved ONCE, at module load, so the branch below is on a constant.
   Reading it per render would make the hook call conditional on a value
   that could in principle change, and a hook order that can change is a
   crash waiting for the render that changes it. PluginApi is published
   before any plugin script runs, so this is never undefined by timing;
   it is undefined only on a Stash that does not have the hook. */
const groupUpdateHook = stashService().useGroupUpdate;
const groupDestroyHook = stashService().useGroupDestroy;

const noopTuple: MutationTuple<never> = [
    () => Promise.reject(new Error("refract-group: mutation unavailable")),
    undefined,
];

export const canUpdateGroup = !!groupUpdateHook;
export const canDestroyGroup = !!groupDestroyHook;

export function useGroupUpdate(): MutationTuple<{ input: Record<string, unknown> }> {
    if (!groupUpdateHook) return noopTuple as unknown as MutationTuple<{ input: Record<string, unknown> }>;
    return groupUpdateHook();
}

/* Stash bakes the id into this one at hook-creation time and the mutation
   is then called with no variables, which is why the tuple's caller takes
   an optional argument. Same shape as Stash's own page. */
export function useGroupDestroy(id: string): MutationTuple<{ id: string }> {
    if (!groupDestroyHook) return noopTuple as unknown as MutationTuple<{ id: string }>;
    return groupDestroyHook({ id });
}

/* react-router 5's history, from Stash's own copy of it. Ours would be a
   second router with no relationship to the one the app navigates. */
interface RouterLibrary {
    useHistory?: () => { push: (to: string) => void; replace: (to: string) => void };
}

const routerLibrary = (() => {
    const api = pluginApi();
    return (api && api.libraries && api.libraries.ReactRouterDOM) as RouterLibrary | undefined;
})();
const useRouterHistory = routerLibrary && routerLibrary.useHistory;

export function useHistory(): { push: (to: string) => void; replace: (to: string) => void } {
    if (useRouterHistory) return useRouterHistory();
    return {
        push: (to: string) => {
            window.location.href = to;
        },
        replace: (to: string) => {
            window.location.replace(to);
        },
    };
}

const configurationHook = stashService().useConfiguration;

/* Stash's own UI preferences, the two this page actually reads. Apollo
   has them cached from boot, so this costs nothing after the first
   render. Refract's own map is NOT read from here (see settings.ts). */
export function useStashUiConfig(): {
    abbreviateCounters: boolean;
} {
    const result = configurationHook ? configurationHook() : undefined;
    const data = result && (result.data as
        | { configuration?: { ui?: { abbreviateCounters?: boolean } } }
        | undefined);
    const ui = data && data.configuration && data.configuration.ui;
    return { abbreviateCounters: !!(ui && ui.abbreviateCounters) };
}

/* Stash's rating system, read the way Stash's own RatingSystem component
   reads it (configuration.ui.ratingSystemOptions, defaulting to stars at
   full precision when the object is absent). Only the type matters to the
   keybinds: stars takes one key, decimal takes two. Through Stash's hook
   so it shares the Apollo cache rather than issuing a second query. */
export interface RatingSystemOptions {
    type?: string;
    starPrecision?: string;
}

export function useRatingSystemOptions(): RatingSystemOptions {
    const result = configurationHook ? configurationHook() : undefined;
    const data = result && (result.data as
        | { configuration?: { ui?: { ratingSystemOptions?: RatingSystemOptions } } }
        | undefined);
    const ui = data && data.configuration && data.configuration.ui;
    return (ui && ui.ratingSystemOptions) || {};
}
