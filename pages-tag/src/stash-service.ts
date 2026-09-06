/*
   Stash's own data layer, reached through PluginApi.utils.StashService.

   Every tag write the owned page makes goes through these hooks rather
   than raw XHR, and the reason is in the route map's risk 6: the hooks
   carry an Apollo cache update, so our props re-render with the new
   value. A raw XHR write returns 200 and leaves the page showing the old
   number.
*/
import { pluginApi } from "./plugin-api";
import type { TagData } from "./tag/types";

type MutationTuple<V> = [
    (opts?: { variables: V }) => Promise<unknown>,
    { loading?: boolean } | undefined,
];

interface StashServiceShape {
    useTagUpdate?: () => MutationTuple<{ input: Record<string, unknown> }>;
    useTagDestroy?: (input: { id: string }) => MutationTuple<never>;
    useFindTag?: (id: string) => { data?: { findTag?: TagData | null }; loading?: boolean };
    mutateMetadataAutoTag?: (input: { tags: string[] }) => Promise<unknown>;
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
const tagUpdateHook = stashService().useTagUpdate;
const tagDestroyHook = stashService().useTagDestroy;

const noopTuple: MutationTuple<never> = [
    () => Promise.reject(new Error("refract-tag: mutation unavailable")),
    undefined,
];

export const canUpdateTag = !!tagUpdateHook;
export const canDestroyTag = !!tagDestroyHook;

export function useTagUpdate(): MutationTuple<{ input: Record<string, unknown> }> {
    if (!tagUpdateHook) return noopTuple as unknown as MutationTuple<{ input: Record<string, unknown> }>;
    return tagUpdateHook();
}

/* Stash's own hook takes the id at hook time and builds its cache
   eviction from it, so the id is a hook argument here too rather than a
   mutation variable. */
export function useTagDestroy(id: string): MutationTuple<never> {
    if (!tagDestroyHook) return noopTuple;
    return tagDestroyHook({ id });
}

/* react-router 5's history, from Stash's own copy of it. Ours would be
   a second router with no relationship to the one the app navigates. */
interface RouterLibrary {
    useHistory?: () => { push: (to: string) => void; replace: (to: string) => void };
    useLocation?: () => { pathname: string; search: string };
}

const routerLibrary = (() => {
    const api = pluginApi();
    return (api && api.libraries && api.libraries.ReactRouterDOM) as RouterLibrary | undefined;
})();
const useRouterHistory = routerLibrary && routerLibrary.useHistory;
const useRouterLocation = routerLibrary && routerLibrary.useLocation;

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

export function useLocationPathname(): string {
    if (useRouterLocation) return useRouterLocation().pathname;
    return window.location.pathname;
}

/* Stash's UI configuration. Two values on this page: whether counters
   are abbreviated, and whether a tag page opens at the wider scope. Both
   are Stash's own settings and both keep applying here. */
const configurationHook = stashService().useConfiguration;

interface UiConfig {
    abbreviateCounters?: boolean;
    showChildTagContent?: boolean;
    showAllDetails?: boolean;
}

export function useUiConfig(): UiConfig {
    const result = configurationHook ? configurationHook() : undefined;
    const data = result && (result.data as { configuration?: { ui?: UiConfig } } | undefined);
    return (data && data.configuration && data.configuration.ui) || {};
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
