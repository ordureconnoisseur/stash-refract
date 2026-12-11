import React from "react";
import { TagRoute } from "./tag/TagRoute";
import type { TagPageProps } from "./tag/types";
import { pluginApi, warnOnce } from "./plugin-api";
import "./styles/tag.css";
import "./styles/responsive.css";
import "./styles/cascade.css";

/*
   Registration.

   `instead` rewrites a named component. The registration itself needs
   nothing loaded: patch.tsx keys the function by name and reads it when
   the component is first rendered, so registering at plugin-load time is
   correct even though the Tags chunk is lazy.

   The chain semantics matter. Stash calls our function with the original
   component appended as the last argument, and if we never render that
   original, whoever registered after us never runs. So every path that
   is not ours renders it, including the disabled one: the theme's
   patched page is what ships today and must stay reachable.

   "TagPage" became an override point with stashapp/stash #6967
   (3050d900), first released in v0.32.0. On an older server the name is
   simply never called, so the registration costs nothing and the
   theme's DOM restyle keeps the page, which is the floor behaviour we
   want anyway. (A development mount that portalled the page in on
   v0.31.x, and a 1 s poll that said so in the console, went in 1.26.1.)
*/
type InsteadArgs = [TagPageProps, unknown, React.ComponentType<TagPageProps>];

function register(): void {
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
        window.setTimeout(register, 100);
        return;
    }

    try {
        api.patch.instead("TagPage", function (...args: unknown[]) {
            const next = args.pop() as InsteadArgs[2];
            const props = args[0] as TagPageProps;
            if (!props || !props.tag) {
                return React.createElement(next, props);
            }
            return React.createElement(TagRoute, {
                tag: props.tag,
                tabKey: props.tabKey,
                next,
            });
        });
    } catch (e) {
        /* Up to Stash 0.26 the registry held one instead function per
           component and a second registration threw. Losing the point
           costs the owned page, not the bundle. */
        warnOnce("could not patch TagPage", e);
    }
}

register();
