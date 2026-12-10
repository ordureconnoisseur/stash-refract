import React from "react";
import { GroupRoute } from "./group/GroupRoute";
import type { GroupPageProps } from "./group/types";
import { pluginApi, warnOnce } from "./plugin-api";
import "./styles/group.css";
import "./styles/responsive.css";
import "./styles/cascade.css";

/*
   Registration.

   `instead` rewrites a named component. The registration itself needs
   nothing loaded: patch.tsx keys the function by name and reads it when
   the component is first rendered, so registering at plugin-load time is
   correct even though the Groups chunk is lazy.

   The chain semantics matter. Stash calls our function with the original
   component appended as the last argument, and if we never render that
   original, whoever registered after us never runs. So every path that
   is not ours renders it, including the disabled one: the theme's
   patched page is what ships today and must stay reachable.

   `PatchComponent("GroupPage")` arrived upstream in 3050d900, "Make
   StudioPage, TagPage, GroupPage Patchable" (2026-06-04, PR 6967), first
   released in v0.32.0. On an older Stash this registration is never
   called, costs one function in a map, and the theme's DOM restyle keeps
   the group page, which is the floor behaviour the setting promises
   anyway. (A development mount at /refract-group/:id for v0.31.x, and a
   1 s poll that reported the missing patch point in the console, went
   in 1.26.1.)
*/
type InsteadArgs = [GroupPageProps, unknown, React.ComponentType<GroupPageProps>];

function register(): void {
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
        window.setTimeout(register, 100);
        return;
    }
    try {
        api.patch.instead("GroupPage", function (...args: unknown[]) {
            const next = args.pop() as InsteadArgs[2];
            const props = args[0] as GroupPageProps;
            if (!props || !props.group) {
                return React.createElement(next, props);
            }
            return React.createElement(GroupRoute, {
                group: props.group,
                tabKey: props.tabKey,
                next,
            });
        });
    } catch (e) {
        /* Up to Stash 0.26 the registry held one instead function per
           component and a second registration threw. Losing the point
           costs the owned page, not the bundle. */
        warnOnce("could not patch GroupPage", e);
    }
}

register();
