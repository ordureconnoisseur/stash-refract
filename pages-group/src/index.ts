import React from "react";
import { DEV_MOUNT_PATH, DevGroupMount, devMountEnabled } from "./group/DevMount";
import { GroupRoute } from "./group/GroupRoute";
import type { GroupPageProps } from "./group/types";
import { pluginApi, stashComponent, warnOnce } from "./plugin-api";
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

   ONE THING TO KNOW BEFORE READING ANY OF THIS AS LIVE. "GroupPage" is
   not a patch point on any RELEASED Stash. `PatchComponent("GroupPage")`
   arrives upstream in 3050d900, "Make StudioPage, TagPage, GroupPage
   Patchable" (2026-06-04, PR 6967), which is on develop and in no tag:
   v0.31.1, the newest release and the one running here, is 66 commits
   before it. Verified three ways: from the tag's source, from the live
   registry after force-loading every lazy chunk (where PerformerPage and
   ScenePage are present and GroupPage, StudioPage and TagPage are not),
   and by the overseer independently.

   So on a released Stash this registration is never called, costs one
   function in a map, and the theme's DOM restyle keeps the group page,
   which is the floor behaviour the setting promises anyway. It becomes
   live on the Stash release that carries 3050d900, with no change here.
   The diagnostic below is what makes that legible from a console rather
   than from a silence.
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

    registerDevMount();
    watchForUnpatchableGroupPage();
}

/*
   The development mount. See DevMount.tsx for the whole argument; in
   short, `/refract-group/:id/:tab?` is a path Stash has no route for, so
   the router reaches PluginRoutes and this one matches, which is the
   only way to look at this page on a released Stash. Gated on a key
   refract.js never writes, so it cannot be switched on by accident and
   never reaches the server.
*/
function registerDevMount(): void {
    if (!devMountEnabled()) return;
    const api = pluginApi();
    const route = api && api.register && api.register.route;
    if (typeof route !== "function") return;
    try {
        route(DEV_MOUNT_PATH, DevGroupMount as unknown as never);
        // eslint-disable-next-line no-console
        console.info("[refract-group] development mount at " + DEV_MOUNT_PATH);
    } catch (e) {
        warnOnce("could not register the development mount", e);
    }
}

/*
   Say once, in the console, that this Stash cannot host the page.

   Silence is the wrong answer here: with the switch on and nothing
   changing, "the flag is broken" and "this Stash has no such patch
   point" look identical. The test is precise rather than a version
   string. `GroupSubGroupsPanel` is defined in the same file as
   `GroupPage` and registers when that chunk loads, so once it is in the
   registry the chunk has definitely run; if `GroupPage` is not there
   too, this Stash's Group.tsx has no PatchComponent on the page itself.
   A version check would answer the same question by proxy and would be
   wrong for anyone running a build between the two.
*/
function watchForUnpatchableGroupPage(): void {
    let ticks = 0;
    const t = window.setInterval(() => {
        ticks += 1;
        const chunkLoaded = !!stashComponent("GroupSubGroupsPanel");
        if (!chunkLoaded) {
            /* Two minutes of a 1s interval, then stop looking: the user
               may simply never open a group. */
            if (ticks > 120) window.clearInterval(t);
            return;
        }
        window.clearInterval(t);
        if (stashComponent("GroupPage")) return;
        warnOnce(
            "GroupPage not patchable on this Stash, so the theme's group page is in use. " +
                "The override point arrives upstream in 3050d900 (PR 6967) and is in no release " +
                "up to v0.31.1. To look at the owned page here, set localStorage " +
                "refract.devGroupMount to \"1\" and open /refract-group/<id>."
        );
    }, 1000);
}

register();
