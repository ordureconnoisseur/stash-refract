import React, { useCallback, useEffect, useState } from "react";
import { PortalHost } from "./mount";
import {
    REQUIRED_COMPONENTS,
    StudioRoute,
    OWNED_BODY_CLASS,
    useOwned,
} from "./studio/StudioRoute";
import { VALID_TABS } from "./studio/types";
import type { StudioData, StudioPageProps, TabKey } from "./studio/types";
import {
    announceOnce,
    haveComponents,
    mousetrap,
    pluginApi,
    stashComponent,
    warnOnce,
} from "./plugin-api";
import { ownStudioPageEnabled } from "./settings";
import { useReturnFromEdit } from "./studio/useHandBack";
import { useLocationPath } from "./stash-service";
import "./styles/studio.css";
import "./styles/responsive.css";
import "./styles/cascade.css";

/*
   Registration: two doors, and which one a given Stash opens.

   The page wants `patch.instead("StudioPage", fn)`. That patch point
   arrived after v0.31.1: commit 3050d900, 2026-06-04, "Make StudioPage,
   TagPage, GroupPage Patchable" (#6967), which is on the development
   branch and in no release. So on every Stash anyone is running today
   the name is never called and that registration costs nothing.

   `StudioDetailsPanel` IS a patch point on v0.31.1, it renders exactly
   once per studio page, it is handed the whole `StudioDataFragment`, and
   it sits inside every provider the page needs. It is a component
   override like any other, so it is the shipping mount wherever
   `StudioPage` is not one, rather than a development detour: the switch
   the user turns on has to do what it says on the Stash the user has.
   It used to be gated on `refract.studioPageDevMount`, a key no user
   interface writes, which made the switch inert on every released Stash
   and said so only in the console. That key is gone.

   The two doors cannot both carry the page, and the reason is Stash's
   own render order rather than a lock of ours. Where `StudioPage` is
   patchable our override holds the route and Stash's page body is never
   rendered, so `StudioDetailsPanel` is never reached; the panel host
   stands down on the registry check anyway, so a crash that hands the
   route back does not get a second attempt at the same crash through
   the other door.

   The chain semantics matter. Stash calls our function with the original
   component appended as the last argument, and a function that never
   renders that original silently hides every plugin that registered
   after us. So every path that is not ours renders it, the disabled one
   included: the theme's patched page is what ships today and must stay
   reachable. That rule is easy to keep on the enabled path and easy to
   forget on the disabled one, which is exactly where this lane broke it
   once (see the build log).

   What each door says in the console is one line, from the door that
   actually opened. The case where NEITHER is patchable is the one no
   component of ours can report, because in it none of them is ever
   rendered, so it rides on Stash's own route event instead
   (`watchForNoDoor` below).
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
   The details-panel door, which is the shipping mount on every released
   Stash.

   Stash renders `StudioDetailsPanel` only while it is NOT editing, so
   the whole edit hand-over is this host's own lifecycle: the page
   disappears when the form opens and comes back when it closes, with no
   keystroke to fire and no mode to track.

   It opens only where the page override cannot. This component mounts
   only on a studio page, which is the one moment the Studios chunk has
   loaded and `PluginApi.components` can honestly be asked whether this
   Stash has `StudioPage`; asked at boot the answer is always "not yet",
   which is why the question is not asked there. Where the answer is yes,
   this door stays shut and the override holds the route.
*/
const StudioPanelHost: React.FC<
    PanelProps & { next: React.ComponentType<PanelProps> }
> = ({ next: Next, ...props }) => {
    const owned = useOwned();
    /* Read at render, not from state: on a Stash that has `StudioPage`
       our override holds the route and this component is never reached
       at all, and on one that does not the answer never changes. */
    const pageDoorOpen = !!stashComponent("StudioPage");
    const tabKey = useTabFromPath(props.studio.id);
    const openEdit = useCallback(openStashEdit, []);

    const stash = <Next {...props} />;

    /* Standing down means rendering Stash's own panel and nothing else.
       It has to be stated rather than left to the portal, because
       `PortalHost` renders null when it is not active, and wrapping the
       whole return in it deleted Stash's detail group on every studio
       page whose owner had the switch off. */
    if (pageDoorOpen || !owned) return stash;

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

       Leaving edit (Save or Cancel) used to leave Stash's page in view
       mode until the next navigation, which made the two doors answer
       the same click differently: on v0.31.1 the details-panel host
       simply remounts when Stash stops editing, so Cancel came straight
       back to the band, and here it did not. `useReturnFromEdit` closes
       that, on Stash's own signal rather than a timer.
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

    /* The way back. Stash adds `edit` to its own `.detail-header` while
       the form is open and takes it off on Save and on Cancel, so the
       mode follows the form rather than latching for the life of the
       route. It waits for the class to APPEAR before it will act on the
       class going, so a hand-over that opened nothing stays handed over
       and Stash's own Edit button is right there. Same file the tag and
       group pages use. */
    const returnToView = useCallback(() => setMode("view"), []);
    useReturnFromEdit(mode !== "view", returnToView);

    const active = owned && mode === "view";

    /* The one line for this door. Its counterpart for the other one is
       in mount.tsx, and exactly one of them can be printed per Stash. */
    useEffect(() => {
        if (!active) return;
        announceOnce("mounted through StudioPage");
    }, [active]);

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

/*
   The case neither door can report.

   If this Stash has neither `StudioPage` nor `StudioDetailsPanel`, then
   nothing in this bundle is ever rendered on a studio page and there is
   no component to say so from. Stash publishes a route event, so the
   check rides on that.

   "Missing" is only an answer once the Studios chunk has loaded: at boot
   `PluginApi.components` is empty and every name reads as absent, which
   is "not yet" rather than "no". `REQUIRED_COMPONENTS` are the ones this
   page composes and they all arrive with that chunk, so their presence
   is the proof that the registry has been filled and the two door names
   are genuinely not in it. Until then the check simply retries, and it
   gives up in silence rather than reporting an absence it cannot stand
   behind (6.22 rule 2).
*/
const STUDIO_ROUTE = /^\/studios\/\d+/;

function noDoorHere(): boolean {
    if (!ownStudioPageEnabled()) return false;
    if (!STUDIO_ROUTE.test(window.location.pathname)) return false;
    if (stashComponent("StudioPage") || stashComponent("StudioDetailsPanel")) return false;
    return haveComponents(REQUIRED_COMPONENTS);
}

function checkDoors(): void {
    let tries = 0;
    const t = window.setInterval(() => {
        tries += 1;
        if (!STUDIO_ROUTE.test(window.location.pathname) || tries > 40) {
            window.clearInterval(t);
            return;
        }
        if (stashComponent("StudioPage") || stashComponent("StudioDetailsPanel")) {
            window.clearInterval(t);
            return;
        }
        if (noDoorHere()) {
            window.clearInterval(t);
            warnOnce(
                "neither StudioPage nor StudioDetailsPanel is a patch point on " +
                    "this Stash, so the theme's patched studio page is in use."
            );
        }
    }, 100);
}

function watchForNoDoor(): void {
    const api = pluginApi();
    const ev = api && api.Event;
    if (ev && typeof ev.addEventListener === "function") {
        try {
            ev.addEventListener("stash:location", checkDoors);
        } catch {
            /* ignore */
        }
    }
    /* A cold load straight onto a studio page has already dispatched
       whatever route event there was to hear. */
    checkDoors();
}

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

    watchForNoDoor();
}

register();
