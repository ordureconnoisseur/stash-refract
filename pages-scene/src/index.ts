import React from "react";
import { SceneRoute } from "./scene/SceneRoute";
import type { ScenePageProps } from "./scene/types";
import { pluginApi, warnOnce } from "./plugin-api";
import { warmScenePanels } from "./loadable";
import "./styles/scene.css";
import "./styles/responsive.css";
import "./styles/cascade.css";

/*
   Registration.

   `instead` rewrites a named component. The registration itself needs
   nothing loaded: patch.tsx keys the function by name and reads it when
   the component is first rendered, so registering at plugin-load time is
   correct even though the Scenes chunk is lazy.

   The chain semantics matter. Stash calls our function with the original
   component appended as the last argument, and if we never render that
   original, whoever registered after us never runs. So every path that
   is not ours renders it, including the disabled one: the theme's
   patched panel is what ships today and must stay reachable.

   "ScenePage" as a patch point arrives with the rest of the component
   patching in Stash v0.28.1. On an older server the name is simply never
   called, so the registration costs nothing and the theme's DOM restyle
   keeps the panel, which is the floor behaviour we want anyway.

   What this patch point is NOT: the player. `SceneLoader` renders
   `<ScenePage>` and `<ScenePlayer>` as SIBLINGS inside one `.row`
   (Scene.tsx v0.31.1 lines 1015-1050), so replacing ScenePage replaces
   the left column only. The player, its scrubber and its whole control
   bar stay Stash's, untouched and unwrapped, which is exactly what we
   want and is one query fewer than composing it ourselves would be.
*/
type Next = React.ComponentType<ScenePageProps>;

function register(): void {
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
        window.setTimeout(register, 100);
        return;
    }
    try {
        api.patch.instead("ScenePage", function (...args: unknown[]) {
            const next = args.pop() as Next;
            const props = args[0] as ScenePageProps;
            if (!props || !props.scene) {
                return React.createElement(next, props);
            }
            return React.createElement(SceneRoute, { ...props, next });
        });
    } catch (e) {
        /* Up to Stash 0.26 the registry held one instead function per
           component and a second registration threw. Losing the point
           costs the owned page, not the bundle. */
        warnOnce("could not patch ScenePage", e);
    }
}

register();

/* Load the chunks the panel composes before the first route renders.
   See the note in loadable.ts: this is what lets the panel take the page
   on its first render instead of several seconds in, and a slow mount
   was measured destroying another plugin's injected controls. */
warmScenePanels();
if (!pluginApi()) {
    /* PluginApi is published before plugin scripts run, so this is
       belt and braces for an unusual load order. */
    window.setTimeout(warmScenePanels, 200);
}
