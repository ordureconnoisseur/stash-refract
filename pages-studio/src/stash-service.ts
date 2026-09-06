/*
   Stash's own data layer, reached through PluginApi.utils.StashService.

   Every studio write the owned page makes goes through these hooks
   rather than raw XHR, and the reason is in the route map's risk 6: the
   hooks carry an Apollo cache update (they evict the studio's impacted
   type fields), so our props re-render with the new value. A raw XHR
   write returns 200 and leaves the page showing the old number.
*/
import { pluginApi } from "./plugin-api";

type MutationTuple<V> = [
    (opts: { variables: V }) => Promise<unknown>,
    { loading?: boolean } | undefined,
];

interface StashServiceShape {
    useStudioUpdate?: () => MutationTuple<{ input: Record<string, unknown> }>;
    /* Stash's own useStudioDestroy takes the id at hook time, not at call
       time (Studio.tsx: useStudioDestroy({ id: studio.id })), because the
       cache eviction it installs needs to know which studio it is
       evicting. Ours does the same. */
    useStudioDestroy?: (input: { id: string }) => MutationTuple<Record<string, never>>;
    mutateMetadataAutoTag?: (input: { studios: string[] }) => Promise<unknown>;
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
const studioUpdateHook = stashService().useStudioUpdate;
const studioDestroyHook = stashService().useStudioDestroy;

const noopTuple: MutationTuple<{ input: Record<string, unknown> }> = [
    () => Promise.reject(new Error("refract-studio: mutation unavailable")),
    undefined,
];

export const canUpdateStudio = !!studioUpdateHook;
export const canDestroyStudio = !!studioDestroyHook;

export function useStudioUpdate(): MutationTuple<{ input: Record<string, unknown> }> {
    if (!studioUpdateHook) return noopTuple;
    return studioUpdateHook();
}

export function useStudioDestroy(id: string): MutationTuple<Record<string, never>> {
    if (!studioDestroyHook) {
        return noopTuple as unknown as MutationTuple<Record<string, never>>;
    }
    return studioDestroyHook({ id });
}

/* react-router 5's history and location, from Stash's own copy of them.
   Ours would be a second router with no relationship to the one the app
   navigates. */
interface RouterLibrary {
    useHistory?: () => { push: (to: string) => void; replace: (to: string) => void };
    useLocation?: () => { pathname: string; search: string };
    Link?: unknown;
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

export function useLocationPath(): string {
    if (useRouterLocation) return useRouterLocation().pathname;
    return window.location.pathname;
}

/* configuration.ui, for the two Stash settings this page honours:
   abbreviateCounters on the tab counts and showChildStudioContent as the
   scope control's opening position. Read through Stash's own hook so it
   shares the Apollo cache rather than issuing a second query. */
const configurationHook = stashService().useConfiguration;

export interface UiConfig {
    abbreviateCounters?: boolean;
    showChildStudioContent?: boolean;
}

export function useUiConfig(): UiConfig {
    const result = configurationHook ? configurationHook() : undefined;
    const data = result &&
        (result.data as { configuration?: { ui?: UiConfig } } | undefined);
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
