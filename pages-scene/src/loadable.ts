/*
   The scene panels that are NOT in the component registry.

   `PluginApi.components` only holds what Stash wrapped in
   `PatchComponent`. On the scene page that is exactly one panel,
   `SceneFileInfoPanel`. The other seven (details, queue, markers, group,
   galleries, video filter, history) are plain function components, so
   there is no registry entry to compose and no patch point for a third
   party to hook.

   They are still first-party API surface, through the other door:
   `PluginApi.loadableComponents` publishes the lazy import of each one
   by name (`pluginApi.tsx`, v0.31.1 and develop alike), and every one of
   those modules has the panel as its default export. Calling the loader
   returns the module; `.default` is the panel. That is how this bundle
   renders Stash's own markers panel, history panel and queue viewer
   rather than a second implementation of each.

   What this door does NOT give us, and the route map should say so: a
   plugin patching one of those seven names cannot, because the name is
   not patchable on Stash's own page either. Nothing is lost relative to
   Stash; nothing is gained.

   The load is async and the modules are separate chunks, so the hook
   below holds the panel in state and renders nothing until it arrives.
   That matches Stash, which wraps the same components in `lazyComponent`
   and shows its own suspense fallback.
*/
import { useEffect, useState } from "react";
import { pluginApi, warnOnce } from "./plugin-api";

export type LoadableName =
    | "SceneDetailPanel"
    | "SceneMarkersPanel"
    | "SceneHistoryPanel"
    | "SceneGroupPanel"
    | "SceneGalleriesPanel"
    | "SceneVideoFilterPanel"
    | "QueueViewer"
    | "ExternalPlayerButton"
    | "GalleryViewer"
    | "SceneFileInfoPanel"
    | "DeleteScenesDialog"
    | "GenerateDialog"
    | "SubmitStashBoxDraft"
    | "TagLink"
    | "PerformerCard";

type AnyComponent = React.ComponentType<never>;

const cache: Partial<Record<LoadableName, AnyComponent>> = {};
const pending: Partial<Record<LoadableName, Promise<AnyComponent | undefined>>> = {};

export function loadableAvailable(name: LoadableName): boolean {
    const api = pluginApi();
    const l = api && api.loadableComponents;
    return !!(l && typeof l[name] === "function");
}

export function loadPanel(name: LoadableName): Promise<AnyComponent | undefined> {
    if (cache[name]) return Promise.resolve(cache[name]);
    const existing = pending[name];
    if (existing) return existing;

    const api = pluginApi();
    const loader = api && api.loadableComponents && api.loadableComponents[name];
    if (typeof loader !== "function") {
        warnOnce("no loadable component named " + name);
        return Promise.resolve(undefined);
    }

    const p = Promise.resolve()
        .then(() => loader())
        .then((mod) => {
            const m = mod as { default?: AnyComponent } & Record<string, AnyComponent>;
            /* Prefer the default export, which every one of these modules
               has; fall back to a same-named named export so a future
               Stash that drops the default still resolves. */
            const c = (m && (m.default || m[name])) as AnyComponent | undefined;
            if (!c) warnOnce("loadable " + name + " has no component export");
            if (c) cache[name] = c;
            return c;
        })
        .catch((e) => {
            warnOnce("could not load " + name, e);
            return undefined;
        });
    pending[name] = p;
    return p;
}

/* One panel, held in state. The name is constant per call site, so the
   hook order never changes. */
export function useLoadablePanel<P>(name: LoadableName): React.ComponentType<P> | undefined {
    const [comp, setComp] = useState<AnyComponent | undefined>(() => cache[name]);

    useEffect(() => {
        if (cache[name]) {
            setComp(() => cache[name]);
            return undefined;
        }
        let live = true;
        loadPanel(name).then((c) => {
            if (live && c) setComp(() => c);
        });
        return () => {
            live = false;
        };
    }, [name]);

    return comp as unknown as React.ComponentType<P> | undefined;
}

/*
   Warm every chunk this page composes, at BUNDLE LOAD, not at mount.

   This is not an optimisation, it is a correctness fix, and it cost a
   measured defect to find. `PluginApi.components` fills as chunks load;
   `SceneFileInfoPanel`, `TagLink`, `PerformerCard` and `CustomFields`
   all live behind lazy imports. With them in the capability check and
   nothing loading them, the check failed on the first renders, the route
   handed back to Stash's page, Stash's page rendered every lazy panel
   and so filled the registry, and only THEN did the owned panel take
   over, several seconds in.

   The cost of that was not a flash. Advanced Rating polls for its anchor
   for four seconds after a location change and never retries for the
   same path; it found Stash's transient toolbar, injected its rating
   trigger and its favourite heart into it, and both went away with the
   subtree when the owned panel replaced it. A plugin's control vanished
   because of how long we took to mount.

   Warming at load runs while Stash is still booting (plugin scripts are
   loaded before the first route renders), so the registry is filled
   before the first `ScenePage` render and the panel takes the page
   immediately.
*/
export function warmScenePanels(): void {
    const names: LoadableName[] = [
        "SceneFileInfoPanel",
        "TagLink",
        "PerformerCard",
        "SceneDetailPanel",
        "SceneMarkersPanel",
        "SceneHistoryPanel",
        "SceneGroupPanel",
        "SceneGalleriesPanel",
        "SceneVideoFilterPanel",
        "QueueViewer",
        "ExternalPlayerButton",
    ];
    for (const n of names) {
        if (loadableAvailable(n)) loadPanel(n);
    }
}
