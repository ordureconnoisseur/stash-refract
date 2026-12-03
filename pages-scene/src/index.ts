import React from "react";
import { SceneRoute } from "./scene/SceneRoute";
import type { ScenePageProps } from "./scene/types";
import { pluginApi, warnOnce } from "./plugin-api";
import { warmScenePanels } from "./loadable";
import { ownScenePageEnabled } from "./settings";
import { chainElement } from "./scene/chain";
import { keepLinkPlace, markLink } from "./patch-link";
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
/*
   Only while the switch is on (forum #226).

   This used to register whatever the switch said and let SceneRoute
   render Stash's panel when it was off. That kept Refract in Stash's
   patch chain for users who had turned the page off, and being in the
   chain is not free: with another plugin patching ScenePage, the plugin
   ahead in the chain is handed a fresh `next` every render (see
   scene/chain.tsx), so turning the switch off could not take Refract out
   of the way of the very fault it was turned off for. Now off means not
   registered, and Stash's panel is exactly what it is without Refract.

   Turning the switch on later registers on the next navigation:
   `stash:location` is dispatched from an effect, which React runs before
   the scene route renders its scene (SceneLoader's layout effect sets the
   scene and the re-render flushes pending effects first), so the first
   ScenePage render already goes through the patch. Turning it off later
   leaves the patch registered until a reload; SceneRoute then renders
   Stash's panel through the chain as before.
*/
/*
   And with the switch on, behind another plugin (forum #230, Stash TV).

   A plugin that loads first and patches ScenePage too is handed a fresh
   Proxy of this function on every render, and Stash TV renders it as an
   element type, so with the switch on Refract's whole panel was mounted
   again on every watch-position save. The function is marked, and an
   `after` patch on ScenePage swaps each element of the marked type for
   one of a type that never changes (patch-link.ts). Alone or first in the
   chain, the after patch finds nothing and changes nothing. Both are
   registered together and only while the switch is on.
*/
let registered = false;
let watching = false;

function register(): void {
    if (registered) return;
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
        window.setTimeout(register, 100);
        return;
    }
    if (!ownScenePageEnabled()) {
        if (!watching && api.Event && typeof api.Event.addEventListener === "function") {
            watching = true;
            api.Event.addEventListener("stash:location", () => {
                if (!registered && ownScenePageEnabled()) register();
            });
        }
        return;
    }
    registered = true;
    try {
        api.patch.instead(
            "ScenePage",
            markLink(function (...args: unknown[]) {
                const next = args.pop();
                const props = args[0] as ScenePageProps;
                if (!props || !props.scene) {
                    return chainElement(next, args[1], props);
                }
                return React.createElement(SceneRoute, { ...props, next, nextSecond: args[1] });
            }),
        );
    } catch (e) {
        /* Up to Stash 0.26 the registry held one instead function per
           component and a second registration threw. Losing the point
           costs the owned page, not the bundle. */
        warnOnce("could not patch ScenePage", e);
        return;
    }
    if (typeof api.patch.after === "function") {
        try {
            api.patch.after("ScenePage", keepLinkPlace);
        } catch (e) {
            warnOnce("could not keep ScenePage's place behind another plugin", e);
        }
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
