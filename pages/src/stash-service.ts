/*
   Stash's own data layer, reached through PluginApi.utils.StashService.

   Every performer write the owned page makes goes through these hooks
   rather than raw XHR, and the reason is in the route map's risk 6: the
   hooks carry an Apollo cache update (they evict the performer's
   impacted type fields), so our props re-render with the new value. A
   raw XHR write returns 200 and leaves the page showing the old number.
*/
import { pluginApi } from "./plugin-api";

type MutationTuple<V> = [
    (opts: { variables: V }) => Promise<unknown>,
    { loading?: boolean } | undefined,
];

interface StashServiceShape {
    usePerformerUpdate?: () => MutationTuple<{ input: Record<string, unknown> }>;
    usePerformerDestroy?: () => MutationTuple<{ id: string }>;
    mutateMetadataAutoTag?: (input: { performers: string[] }) => Promise<unknown>;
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
const performerUpdateHook = stashService().usePerformerUpdate;

const noopTuple: MutationTuple<{ input: Record<string, unknown> }> = [
    () => Promise.reject(new Error("refract-pages: mutation unavailable")),
    undefined,
];

const performerDestroyHook = stashService().usePerformerDestroy;

export const canUpdatePerformer = !!performerUpdateHook;
export const canDestroyPerformer = !!performerDestroyHook;

export function usePerformerUpdate(): MutationTuple<{ input: Record<string, unknown> }> {
    if (!performerUpdateHook) return noopTuple;
    return performerUpdateHook();
}

export function usePerformerDestroy(): MutationTuple<{ id: string }> {
    if (!performerDestroyHook) {
        return noopTuple as unknown as MutationTuple<{ id: string }>;
    }
    return performerDestroyHook();
}

/* react-router 5's history, from Stash's own copy of it. Ours would be
   a second router with no relationship to the one the app navigates. */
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
