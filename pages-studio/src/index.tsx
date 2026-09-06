import React, { useCallback, useEffect, useState } from "react";
import { PortalHost } from "./mount";
import { StudioRoute, OWNED_BODY_CLASS, useOwned } from "./studio/StudioRoute";
import { VALID_TABS } from "./studio/types";
import type { StudioData, StudioPageProps, TabKey } from "./studio/types";
import { mousetrap, pluginApi, stashComponent, warnOnce } from "./plugin-api";
import { devMountEnabled, ownStudioPageEnabled } from "./settings";
import { useLocationPath } from "./stash-service";
import "./styles/studio.css";
import "./styles/responsive.css";
import "./styles/cascade.css";

/*
   Registration, and the version floor.

   The page is `patch.instead("StudioPage", fn)`. That patch point exists
   only on Stash's development branch: commit 3050d900, 2026-06-04,
   "Make StudioPage, TagPage, GroupPage Patchable" (#6967), which is in
   no release, including the v0.31.1 this theme runs against. So the
   floor is **Stash newer than 0.31.1**, and on anything older the name
   is simply never called: the registration costs nothing, the theme's
   patched page keeps the route, and the bundle says so once in the
   console rather than failing silently.

   The chain semantics matter. Stash calls our function with the original
   component appended as the last argument, and a function that never
   renders that original silently hides every plugin that registered
   after us. So every path that is not ours renders it, the disabled one
   included: the theme's patched page is what ships today and must stay
   reachable. That rule is easy to keep on the enabled path and easy to
   forget on the disabled one, which is exactly where this lane broke it
   once (see the build log).

   Beside it, a DEVELOPMENT-ONLY mount on `StudioDetailsPanel`, which IS
   a patch point on v0.31.1. It exists so the page can be looked at and
   measured against the theme's on the real library today, and it is
   gated on a key the theme never writes, so no user ever reaches it: the
   theme's own switch drives `StudioPage` and nothing else. What that
   mount can and cannot do is in `mount.tsx` and `useScope.ts`.
*/

type PageInsteadArgs = [StudioPageProps, unknown, React.ComponentType<StudioPageProps>];

interface PanelProps {
    studio: StudioData;
    collapsed?: boolean;
    fullWidth?: boolean;
}

/*
   Opening Stash's edit form.

   The performer lane fires `Mousetrap.trigger("e")`, and on this page
   that does nothing. Measured: the button clicked, the form never
   opened, no error. `Studio.tsx` binds `e` to `toggleEditing`, but so
   does every `Filtered*List` on the page ("edit selected"), Mousetrap
   keeps ONE handler per key, and the list mounts after the page, so the
   binding that answers is the list's, which no-ops without a selection.
   That is equally true on Stash's own page; it is simply not visible
   there because the button is right beside the keystroke.

   So the door is Stash's own Edit button, which the theme has always
   preferred anyway: leave the native control where React put it and
   forward the click to it (P4, and CLAUDE.md's rule about not moving
   React-managed nodes). On the development mount it is inside the header
   this page hides, and `click()` does not care whether an element is
   painted. Mousetrap stays the fallback for the page override, where
   Stash's row is not rendered at all.
*/
function stashEditButton(): HTMLElement | null {
    try {
        return document.querySelector(
            "#studio-page .detail-header .details-edit .btn.edit"
        ) as HTMLElement | null;
    } catch {
        return null;
    }
}

function openStashEdit(): boolean {
    const btn = stashEditButton();
    if (btn) {
        btn.click();
        return true;
    }
    const mt = mousetrap();
    if (!mt) return false;
    try {
        mt.trigger("e");
    } catch (e) {
        warnOnce("could not open Stash's edit form", e);
    }
    return false;
}

/* The tab from the URL. `StudioDetailsPanel` is handed no tabKey, and
   Stash's own loader validates the segment before it renders the page,
   so reading it back off the path is the same value by a shorter route.
   `useLocationPath` is Stash's router, so this re-renders on navigation
   between tabs rather than going stale. */
function useTabFromPath(id: string): TabKey | undefined {
    const path = useLocationPath();
    const m = new RegExp("^/studios/" + id + "/([a-z]+)").exec(path || "");
    if (!m) return undefined;
    const tab = m[1] as TabKey;
    return VALID_TABS.indexOf(tab) >= 0 ? tab : undefined;
}

/*
   The development mount.

   Stash renders `StudioDetailsPanel` only while it is NOT editing, so
   the whole edit hand-over is this host's own lifecycle: the page
   disappears when the form opens and comes back when it closes, with no
   keystroke to fire and no mode to track.

   It also says the version floor out loud. This component only ever
   mounts on a studio page, which is the one moment the Studios chunk has
   loaded and `PluginApi.components` can honestly be asked whether this
   Stash has `StudioPage`. Asked at boot the answer is always "not yet".
*/
const StudioPanelHost: React.FC<
    PanelProps & { next: React.ComponentType<PanelProps> }
> = ({ next: Next, ...props }) => {
    const owned = useOwned();
    const dev = devMountEnabled();
    const tabKey = useTabFromPath(props.studio.id);
    const openEdit = useCallback(openStashEdit, []);

    /* The version floor, said only when it is the reason the page is not
       here.

       It used to be said whenever `StudioPage` was missing, which on
       v0.31.1 with the switch on is every time, including the times the
       page went on to mount through this very host. So the console
       carried "the theme's patched studio page is in use" a line above
       "owns the studio page through StudioDetailsPanel", and one of the
       two was always wrong. There are two doors; the warning belongs to
       the case where neither opened. `dev` is read from localStorage and
       is settled on the first render, so this cannot fire ahead of the
       capability poll and then be contradicted by it. */
    useEffect(() => {
        if (!ownStudioPageEnabled()) return;
        if (dev) return;
        if (stashComponent("StudioPage")) return;
        warnOnce(
            "StudioPage is not a patch point on this Stash (needs newer than " +
                "0.31.1, stashapp/stash #6967) and the StudioDetailsPanel mount " +
                "is off, so the theme's patched studio page is in use."
        );
    }, [dev]);

    const stash = <Next {...props} />;

    /* Not the development mount: this host is Stash's own panel and
       nothing else. It has to be stated rather than left to the portal,
       because `PortalHost` renders null when it is not active, and
       wrapping the whole return in it deleted Stash's detail group on
       every studio page whose owner had the switch off. */
    if (!dev || !owned) return stash;

    return (
        <PortalHost active bodyClass={OWNED_BODY_CLASS}>
            <StudioRoute
                studio={props.studio}
                tabKey={tabKey}
                fallback={stash}
                onEdit={openEdit}
                ownTabs={false}
            />
        </PortalHost>
    );
};

/*
   The page, on a Stash that has the patch point. It IS the route, so it
   carries the id, there is no portal, and Stash's own header and tab
   body are not rendered at all: the page owns the tabs too.
*/
const StudioPageOverride: React.FC<
    StudioPageProps & { next: React.ComponentType<StudioPageProps> }
> = ({ next: Next, studio, tabKey }) => {
    const owned = useOwned();
    /* view: ours. stash: Stash's own page, told to open its edit form.
       There is no third value, because Stash's studio action row carries
       nothing the owned one does not (no Merge, no Submit draft), so
       there is no reason to hand the page back except to edit. */
    const [mode, setMode] = useState<"view" | "stash">("view");
    const openEdit = useCallback(() => setMode("stash"), []);

    /*
       The hand-over, and why it is a click rather than the performer
       lane's keystroke.

       On this path Stash's own page is not rendered, so its Edit button
       does not exist until we render it, and `Mousetrap.trigger("e")` is
       answered by whichever `Filtered*List` bound the key last, which
       no-ops without a selection: measured on the development Stash,
       the button clicked and the form never opened.

       So the mode flips first, Stash's page mounts as a CHILD element
       (never by calling `next` inline: its hooks and ours would
       interleave in one fiber and the order would change with the mode),
       and this effect then clicks the real button. React runs child
       effects before parent effects, so by the time this runs Stash's
       action row is in the DOM. The short retry covers the case where it
       is not yet, and gives up rather than looping.

       Leaving edit (Save or Cancel) leaves Stash's page in view mode
       until the next navigation. That is the accepted cost, and it is
       the same one the performer lane documented.
    */
    useEffect(() => {
        if (mode !== "stash") return undefined;
        let tries = 0;
        const t = window.setInterval(() => {
            tries += 1;
            if (openStashEdit() || tries > 20) window.clearInterval(t);
        }, 50);
        return () => window.clearInterval(t);
    }, [mode]);

    const active = owned && mode === "view";

    useEffect(() => {
        if (!active) return undefined;
        try {
            if (document.body) document.body.classList.add(OWNED_BODY_CLASS);
        } catch {
            /* ignore */
        }
        return () => {
            try {
                if (document.body) document.body.classList.remove(OWNED_BODY_CLASS);
            } catch {
                /* ignore */
            }
        };
    }, [active]);

    const stash = <Next studio={studio} tabKey={tabKey} />;
    if (!active) return stash;

    return (
        <StudioRoute
            studio={studio}
            tabKey={tabKey}
            fallback={stash}
            onEdit={openEdit}
            rootId="studio-page"
            ownTabs
        />
    );
};

function register(): void {
    const api = pluginApi();
    if (!api || !api.patch || typeof api.patch.instead !== "function" || !api.React) {
        window.setTimeout(register, 100);
        return;
    }

    try {
        api.patch.instead("StudioPage", function (...args: unknown[]) {
            const next = args.pop() as PageInsteadArgs[2];
            const props = args[0] as StudioPageProps;
            if (!props || !props.studio) {
                return React.createElement(next, props);
            }
            return React.createElement(StudioPageOverride, {
                studio: props.studio,
                tabKey: props.tabKey,
                next,
            });
        });
    } catch (e) {
        warnOnce("could not patch StudioPage", e);
    }

    try {
        api.patch.instead("StudioDetailsPanel", function (...args: unknown[]) {
            const next = args.pop() as React.ComponentType<PanelProps>;
            const props = args[0] as PanelProps;
            if (!props || !props.studio) {
                return React.createElement(next, props);
            }
            return React.createElement(StudioPanelHost, { ...props, next });
        });
    } catch (e) {
        warnOnce("could not patch StudioDetailsPanel", e);
    }
}

register();
