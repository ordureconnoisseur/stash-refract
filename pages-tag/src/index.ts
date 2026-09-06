import React from "react";
import { TagDevMountHost } from "./tag/DevMount";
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

   "TagPage" as an override point does NOT exist on any released Stash.
   It arrives with stashapp/stash #6967, which is on develop and in no
   tag; v0.31.1 has no PatchComponent in Tag.tsx at all. On such a server
   the name is simply never called, so the registration costs nothing and
   the theme's DOM restyle keeps the page, which is the floor behaviour
   we want anyway. The development mount below is how the page is looked
   at in the meantime, and it is not the shipping path.
*/
type InsteadArgs = [TagPageProps, unknown, React.ComponentType<TagPageProps>];

/* Set the first time Stash calls our override, which is proof that
   `TagPage` is a patch point here. Read by the watcher below. */
let tagPageIsPatchable = false;

function register(): void {
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
        window.setTimeout(register, 100);
        return;
    }

    try {
        api.patch.instead("TagPage", function (...args: unknown[]) {
            tagPageIsPatchable = true;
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

    /* The development mount, hosted on two components Stash's own tag
       page renders. It renders nothing at all unless
       refract.tagPageDevMount is set, which the theme never does.

       The host has to sit inside the PAGE's React tree, not the navbar's,
       and that is a measured requirement rather than a preference. The
       first version registered on `MainNavBar.UtilityItems`, the way the
       theme's settings panel does. A portal keeps its React position, so
       every component in the portalled page then rendered inside Stash's
       `<Navbar>` context, and react-bootstrap's `Nav` answers that
       context by emitting `navbar-nav` instead of `nav`. Bootstrap makes
       `.navbar-nav` a COLUMN: the tab strip came out as three full-width
       rows stacked down the page, on the real server only, while the same
       build was a correct row on a Stash with the override point. Nothing
       in the CSS was wrong and nothing in the console said anything.

       `HeaderImage` and `BackgroundImage` are both Stash's, both rendered
       by its tag page, and neither is in the navbar. Two of them because
       a plugin replacing one without chaining would otherwise take the
       harness with it. */
    const instead = api.patch.instead;
    ["HeaderImage", "BackgroundImage"].forEach((point) => {
        try {
            instead(point, function (...args: unknown[]) {
                const next = args.pop() as React.ComponentType<Record<string, unknown>>;
                const props = (args[0] as Record<string, unknown>) || {};
                return React.createElement(
                    React.Fragment,
                    null,
                    React.createElement(next, props),
                    React.createElement(TagDevMountHost, { key: "refract-tag-dev-host" })
                );
            });
        } catch (e) {
            warnOnce("could not patch " + point, e);
        }
    });

    watchForUnpatchableTagPage();
}

/*
   Say once, in the console, that this Stash cannot host the page.

   Silence is the wrong answer here, and this bundle had it. With the
   switch on and nothing changing, "the flag is broken" and "this Stash
   has no such patch point" look identical, and on every released Stash
   today it is the second one. The bundle's other diagnostics do not
   cover it: the patch call succeeds, every required component is
   present, and the override is simply never called.

   The group bundle answers the same question by looking for a component
   registered from the same module as `GroupPage`. `Tag.tsx` registers
   nothing but `TagPage` on any revision, so there is no such sibling
   here, and a version string would be wrong for anyone running a build
   between the two commits. The test used instead is the direct one: the
   user is on a tag page, and our override has not been called. That is
   the fact the message reports, and it is true whatever the version.

   It looks for three consecutive seconds on the route, so a page that is
   merely mid-load never trips it, and it gives up after ten minutes of
   ticks so a session left open does not keep a timer for the day.
*/
const TAG_ROUTE = /^\/tags\/\d+(\/|$)/;

function watchForUnpatchableTagPage(): void {
    let ticks = 0;
    let onRoute = 0;
    const t = window.setInterval(() => {
        ticks += 1;
        if (tagPageIsPatchable || ticks > 600) {
            window.clearInterval(t);
            return;
        }
        if (!TAG_ROUTE.test(window.location.pathname || "")) {
            onRoute = 0;
            return;
        }
        onRoute += 1;
        if (onRoute < 3) return;
        window.clearInterval(t);
        warnOnce(
            "TagPage not patchable on this Stash, so the theme's tag page is in use. " +
                "The override point arrives upstream in 3050d900 (PR 6967) and is in no release " +
                "up to v0.31.1. To look at the owned page here, set localStorage " +
                "refract.tagPageDevMount to \"1\" and reload."
        );
    }, 1000);
}

register();
