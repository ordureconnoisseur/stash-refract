/*
   Stash's own data layer, reached through PluginApi.utils.StashService.

   Every scene write the owned page makes goes through these hooks rather
   than raw XHR, and the reason is the performer route map's risk 6: the
   hooks carry Apollo cache updates (they evict the scene's impacted type
   fields and refresh the counters), so our props re-render with the new
   value. A raw XHR write returns 200 and leaves the page showing the old
   number.

   Every hook is resolved ONCE, at module load, so each branch below is
   on a constant. Resolving per render would make a hook call conditional
   on a value that could in principle change, and a hook order that can
   change is a crash waiting for the render that changes it. PluginApi is
   published before any plugin script runs, so these are undefined only
   on a Stash that genuinely lacks the hook.
*/
import { pluginApi } from "./plugin-api";

type MutationTuple<V> = [
    (opts?: { variables: V }) => Promise<unknown>,
    { loading?: boolean } | undefined,
];

interface StashServiceShape {
    useSceneUpdate?: () => MutationTuple<{ input: Record<string, unknown> }>;
    useSceneIncrementO?: (id: string) => MutationTuple<Record<string, unknown>>;
    useSceneIncrementPlayCount?: () => MutationTuple<{ id: string }>;
    useSceneGenerateScreenshot?: () => MutationTuple<{ id: string; at?: number }>;
    mutateMetadataScan?: (input: Record<string, unknown>) => Promise<unknown>;
    useConfiguration?: () => { data?: unknown };
}

export function stashService(): StashServiceShape {
    const api = pluginApi();
    return ((api && api.utils && api.utils.StashService) || {}) as StashServiceShape;
}

const svc = stashService();

const sceneUpdateHook = svc.useSceneUpdate;
const incrementOHook = svc.useSceneIncrementO;
const incrementPlayHook = svc.useSceneIncrementPlayCount;
const generateScreenshotHook = svc.useSceneGenerateScreenshot;

export const canUpdateScene = !!sceneUpdateHook;
export const canIncrementO = !!incrementOHook;
export const canIncrementPlay = !!incrementPlayHook;
export const canGenerateScreenshot = !!generateScreenshotHook;

function unavailable(): Promise<unknown> {
    return Promise.reject(new Error("refract-scene: mutation unavailable"));
}

const noopTuple = [unavailable, undefined] as unknown as MutationTuple<never>;

export function useSceneUpdate(): MutationTuple<{ input: Record<string, unknown> }> {
    if (!sceneUpdateHook) return noopTuple as MutationTuple<{ input: Record<string, unknown> }>;
    return sceneUpdateHook();
}

export function useSceneIncrementO(id: string): MutationTuple<Record<string, unknown>> {
    if (!incrementOHook) return noopTuple as MutationTuple<Record<string, unknown>>;
    return incrementOHook(id);
}

export function useSceneIncrementPlayCount(): MutationTuple<{ id: string }> {
    if (!incrementPlayHook) return noopTuple as MutationTuple<{ id: string }>;
    return incrementPlayHook();
}

export function useSceneGenerateScreenshot(): MutationTuple<{ id: string; at?: number }> {
    if (!generateScreenshotHook) {
        return noopTuple as MutationTuple<{ id: string; at?: number }>;
    }
    return generateScreenshotHook();
}

export function metadataScan(input: Record<string, unknown>): Promise<unknown> {
    const fn = svc.mutateMetadataScan;
    if (!fn) return unavailable();
    return fn(input);
}

/* Stash's UI configuration, from Apollo's cache. Safe to read here for
   values only Stash writes (abbreviateCounters, showStudioText,
   ratingSystemOptions, sfwContentMode); Refract's own map is read from
   localStorage instead, because refract.js writes it over XHR and
   Apollo's copy is stale until a reload. */
const configurationHook = svc.useConfiguration;

export interface StashUiConfig {
    abbreviateCounters?: boolean;
    showStudioText?: boolean;
    ratingSystemOptions?: { type?: string; starPrecision?: string };
}

export interface StashBox {
    name: string;
    endpoint: string;
}

export function useStashConfiguration(): {
    ui: StashUiConfig;
    sfwContentMode: boolean;
    stashBoxes: StashBox[];
} {
    const result = configurationHook ? configurationHook() : undefined;
    const data = result && (result.data as
        | {
              configuration?: {
                  ui?: StashUiConfig;
                  interface?: { sfwContentMode?: boolean };
                  general?: { stashBoxes?: StashBox[] };
              };
          }
        | undefined);
    const conf = data && data.configuration;
    return {
        ui: (conf && conf.ui) || {},
        sfwContentMode: !!(conf && conf.interface && conf.interface.sfwContentMode),
        stashBoxes: (conf && conf.general && conf.general.stashBoxes) || [],
    };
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

/* Stash's toast hook, so an error from a control this page owns reaches
   the user in the application's own voice rather than the console. */
interface ToastApi {
    success: (msg: unknown) => void;
    error: (msg: unknown) => void;
}

const useToastHook = (() => {
    const api = pluginApi();
    return (api && api.hooks && (api.hooks as Record<string, unknown>).useToast) as
        | (() => ToastApi)
        | undefined;
})();

const noToast: ToastApi = { success: () => undefined, error: () => undefined };

export function useToast(): ToastApi {
    if (!useToastHook) return noToast;
    return useToastHook();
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
