import React from "react";
import { PerformerRoute } from "./performer/PerformerRoute";
import type { PerformerPageProps } from "./performer/types";
import { pluginApi, warnOnce } from "./plugin-api";
import "./styles/pages.css";
import "./styles/responsive.css";
import "./styles/cascade.css";

/*
   Registration.

   `instead` rewrites a named component. The registration itself needs
   nothing loaded: patch.tsx keys the function by name and reads it when
   the component is first rendered, so registering at plugin-load time is
   correct even though the Performers chunk is lazy.

   The chain semantics matter. Stash calls our function with the original
   component appended as the last argument, and if we never render that
   original, whoever registered after us never runs. So every path that
   is not ours renders it, including the disabled one: the theme's
   patched page is what ships today and must stay reachable.

   "PerformerPage" as a patch point arrives in Stash v0.28.1 (before that
   Performer.tsx exports a plain component). On an older server the name
   is simply never called, so the registration costs nothing and the
   theme's DOM restyle keeps the page, which is the floor behaviour we
   want anyway.
*/
type InsteadArgs = [PerformerPageProps, unknown, React.ComponentType<PerformerPageProps>];

function register(): void {
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
        window.setTimeout(register, 100);
        return;
    }
    try {
        api.patch.instead("PerformerPage", function (...args: unknown[]) {
            const next = args.pop() as InsteadArgs[2];
            const props = args[0] as PerformerPageProps;
            if (!props || !props.performer) {
                return React.createElement(next, props);
            }
            return React.createElement(PerformerRoute, {
                performer: props.performer,
                tabKey: props.tabKey,
                next,
            });
        });
    } catch (e) {
        /* Up to Stash 0.26 the registry held one instead function per
           component and a second registration threw. Losing the point
           costs the owned page, not the bundle. */
        warnOnce("could not patch PerformerPage", e);
    }
}

register();
