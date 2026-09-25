/*
   The Stash components that are NOT in the component registry.

   `PluginApi.components` holds only what Stash wrapped in
   `PatchComponent`. The dialog behind "Submit to Stash-Box" is not one
   of them: `SubmitStashBoxDraft` is a plain function component in
   `components/Dialogs/SubmitDraft.tsx`, so there is no registry entry to
   compose and no patch point for a third party to hook.

   It is still first-party API surface, through the other door:
   `PluginApi.loadableComponents` publishes the lazy import of that
   module by name (`pluginApi.tsx`, v0.31.1 and develop alike) and the
   module's default export is the dialog. That is how this bundle opens
   Stash's own draft dialog rather than writing a second one. The owned
   scene panel reaches the same dialog the same way; this file is its
   loader with the scene names taken out.

   What this door does NOT give us, and the route map should say so: a
   plugin patching `SubmitStashBoxDraft` cannot, because the name is not
   patchable on Stash's own page either. Nothing is lost relative to
   Stash; nothing is gained.

   The load is async and the module is a separate chunk, so the hook
   below holds the component in state and renders nothing until it
   arrives. That matches Stash, which wraps the same component in
   `lazyComponent` and shows its own suspense fallback.
*/
import { useEffect, useState } from "react";
import { pluginApi, warnOnce } from "./plugin-api";

export type LoadableName = "SubmitStashBoxDraft";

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
            /* Prefer the default export, which this module has; fall back
               to a same-named named export so a future Stash that drops
               the default still resolves. */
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

/* One component, held in state. The name is constant per call site, so
   the hook order never changes. */
export function useLoadable<P>(name: LoadableName): React.ComponentType<P> | undefined {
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
