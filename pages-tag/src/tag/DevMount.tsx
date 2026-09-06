import React, { useEffect, useRef, useState } from "react";
import { TagRoute } from "./TagRoute";
import { VALID_TABS } from "./TagTabs";
import { pluginApi, warnOnce } from "../plugin-api";
import { devMountEnabled, ownTagPageEnabled } from "../settings";
import { stashService, useLocationPathname } from "../stash-service";
import type { TabKey, TagData } from "./types";

/*
   A mount of last resort, for development only.

   `TagPage` is not an override point on any RELEASED Stash. It became a
   `PatchComponent` on develop (stashapp/stash #6967) and v0.31.1, the
   newest release and the one running here, has no `PatchComponent` in
   `Tag.tsx` at all. `register.route("/tags/:id")` cannot reach the page
   either: `App.tsx` renders one react-router v5 `<Switch>` whose
   non-exact `/tags` route matches every tag URL and stops the walk long
   before `<PluginRoutes />`. And `register.route(..., { override: true })`,
   which would answer this, is also develop-only. Three mechanisms, none
   of them present.

   So on the Stash that is actually running, the page as it ships cannot
   be seen, and a design nobody has looked at is not a design
   (DESIGN_SYSTEM P9). This host puts it on screen: it portals the page
   into the route beside Stash's own, from a component registered on a
   patch point that DOES exist, which keeps our tree inside Stash's
   providers exactly as the settings panel does.

   What it is honest about:

   - Stash's own page still renders underneath, hidden. Geometry,
     contrast, overflow and behaviour are true; anything that counts
     nodes, observer ticks or style recalculation is NOT, because a
     hidden second page is still a page.
   - It is gated on `refract.tagPageDevMount`, which the theme never
     writes and only this lane's development plugin seeds.
   - It renames Stash's `#tag-page` while it is hidden, because two
     elements cannot share an id and every rule and plugin selector on
     this page keys on that one.

   It is not the shipping path and it must not become one. When Stash
   gains the override point this file is deleted.
*/

const DEV_CONTAINER_ID = "refract-tag-dev-mount";

function tagRouteMatch(pathname: string): { id: string; tabKey?: TabKey } | null {
    const m = /^\/tags\/(\d+)(?:\/([a-z]+))?\/?$/.exec(pathname || "");
    if (!m) return null;
    const tab = m[2] as TabKey | undefined;
    return {
        id: m[1],
        tabKey: tab && VALID_TABS.indexOf(tab) >= 0 ? tab : undefined,
    };
}

const findTagHook = stashService().useFindTag;

export const TagDevMountHost: React.FC = () => {
    const pathname = useLocationPathname();
    const match = tagRouteMatch(pathname);
    const active = devMountEnabled() && ownTagPageEnabled() && !!match;

    /* The hook is called on every render, active or not, because a hook
       order that changes with the route is a crash waiting for the
       navigation that changes it. It is handed an empty id off the tag
       route, which Stash's query rejects harmlessly. */
    const result = findTagHook ? findTagHook(match ? match.id : "") : undefined;
    const tag = (result && result.data && result.data.findTag) || null;

    const [container, setContainer] = useState<HTMLElement | null>(null);
    const tokenRef = useRef({});

    /* `container` is deliberately NOT a dependency. It was, and the effect
       then tore its own container down and rebuilt it on every tick: the
       cleanup removed the node, the next run made a fresh one, the state
       changed, the effect re-ran, and the portal target was detached more
       often than it was attached. The page announced itself and never
       appeared. The interval owns the container; the effect owns only
       whether the interval runs. */
    useEffect(() => {
        if (!active) {
            setContainer(null);
            return undefined;
        }
        const t = window.setInterval(() => {
            /* `:not(.refract-tr)` is load-bearing and it cost a wrong
               diagnosis to find. Our own root carries `id="tag-page"` for
               the theme's rules and every plugin scoped to this page, and
               it is inserted BEFORE Stash's, so a bare `#tag-page` lookup
               returns OURS the moment the portal has rendered once. The
               interval then renamed our page, hid it, and claimed a second
               time from inside its own container: two copies rendered, both
               display:none, and the probe reported an empty page while the
               console said the route had been taken. */
            const stashPage = document.querySelector(
                "#tag-page:not(.refract-tr)"
            ) as HTMLElement | null;
            const parent = stashPage ? stashPage.parentElement : null;
            if (!stashPage || !parent) return;

            /* Two hosts exist, because Stash renders the navbar's utility
               slot twice. Claim with a heartbeat so only one portals; a
               claim older than 2s belonged to a host that unmounted. */
            const holder = parent as HTMLElement & {
                _refractTagClaim?: { token: unknown; at: number };
            };
            const claim = holder._refractTagClaim;
            const now = Date.now();
            if (claim && claim.token !== tokenRef.current && now - claim.at < 2000) return;
            holder._refractTagClaim = { token: tokenRef.current, at: now };

            stashPage.id = "tag-page-stash";
            stashPage.setAttribute("data-refract-tag-dev-hidden", "1");

            let box = document.getElementById(DEV_CONTAINER_ID);
            if (!box || !box.isConnected) {
                box = document.createElement("div");
                box.id = DEV_CONTAINER_ID;
                parent.insertBefore(box, stashPage);
            }
            setContainer((prev) => (prev === box ? prev : box));
        }, 300);
        return () => {
            window.clearInterval(t);
            const box = document.getElementById(DEV_CONTAINER_ID);
            if (box && box.parentNode) box.parentNode.removeChild(box);
            const hidden = document.querySelector("[data-refract-tag-dev-hidden]");
            if (hidden) {
                hidden.removeAttribute("data-refract-tag-dev-hidden");
                (hidden as HTMLElement).id = "tag-page";
            }
        };
    }, [active]);

    if (!active || !container || !tag) return null;

    const api = pluginApi();
    const dom = api && (api.ReactDOM as { createPortal?: typeof import("react-dom").createPortal });
    if (!dom || typeof dom.createPortal !== "function") {
        warnOnce("development mount needs ReactDOM.createPortal");
        return null;
    }

    return dom.createPortal(
        <TagRoute tag={tag as TagData} tabKey={match ? match.tabKey : undefined} />,
        container
    );
};
