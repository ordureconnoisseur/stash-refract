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
}

register();
