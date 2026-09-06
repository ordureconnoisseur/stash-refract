import React, { useCallback, useEffect } from "react";
import { PortalHost } from "./mount";
import { StudioRoute, OWNED_BODY_CLASS, useOwned } from "./studio/StudioRoute";
import { VALID_TABS } from "./studio/types";
import type { StudioData, StudioPageProps, TabKey } from "./studio/types";
import { mousetrap, pluginApi, warnOnce } from "./plugin-api";
import { useLocationPath } from "./stash-service";
import "./styles/studio.css";
import "./styles/responsive.css";
import "./styles/cascade.css";

/*
   Registration, twice, for two Stash versions.

   `patch.instead("StudioPage", fn)` is the mechanism the lane template
   prescribes and it is registered first, unconditionally. Registration
   needs nothing loaded: `patch.tsx` keys the function by name and reads
   it when the component is first rendered.

   On the Stash this theme runs against, that name is never called.
   `StudioPage` gained its `PatchComponent` wrapper after v0.31.1, which
   is a source fact (`git diff v0.31.1 HEAD` on Studio.tsx adds both the
   import and the wrapper) and a measured one (the live registry holds
   `StudioDetailsPanel` and not `StudioPage`). So there is a second
   registration on `StudioDetailsPanel`, which IS a patch point on
   v0.31.1, and which renders once per studio page with the whole
   fragment as its prop. See `mount.tsx` for what that host does and why
   a portal is the honest way to do it.

   Exactly one of the two ever draws. The panel host checks for a
   container the page override has already claimed and stands down; on a
   Stash new enough to call `StudioPage`, the override wins and the panel
   renders Stash's own detail group inside our layout, unused.

   The chain semantics matter in both places. Stash calls our function
   with the original component appended as the last argument, and a
   function that never renders that original silently hides every plugin
   that registered after us. So every path that is not ours renders it,
   the disabled one included: the theme's patched page is what ships
   today and must stay reachable.
*/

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
   React-managed nodes). It is inside the header this page hides, and
   `click()` does not care whether an element is painted.

   Mousetrap stays as the fallback for a Stash that renders the row
   differently.
*/
function openStashEdit(): void {
    try {
        const btn = document.querySelector(
            "#studio-page > .detail-header .details-edit .btn.edit"
        ) as HTMLElement | null;
        if (btn) {
            btn.click();
            return;
        }
    } catch {
        /* fall through */
    }
    const mt = mousetrap();
    if (!mt) return;
    try {
        mt.trigger("e");
    } catch (e) {
        warnOnce("could not open Stash's edit form", e);
    }
}

type PageInsteadArgs = [StudioPageProps, unknown, React.ComponentType<StudioPageProps>];

interface PanelProps {
    studio: StudioData;
    collapsed?: boolean;
    fullWidth?: boolean;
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
   The v0.31.1 host.

   Stash renders this only while it is NOT editing, so the whole edit
   hand-over is the host's own lifecycle: our page disappears when the
   form opens and comes back when it closes, with no keystroke to fire
   and no mode to track. Edit therefore only has to reach Stash's own
   toggle, which Mousetrap does: `Studio.tsx` binds `e` to
   `toggleEditing` for as long as the page is mounted.
*/
const StudioPanelHost: React.FC<
    PanelProps & { next: React.ComponentType<PanelProps> }
> = ({ next: Next, ...props }) => {
    const owned = useOwned();
    const tabKey = useTabFromPath(props.studio.id);

    const openEdit = useCallback(openStashEdit, []);

    const stash = <Next {...props} />;

    /* Switched off, this host is Stash's own panel and nothing else.

       It has to be stated rather than left to the portal: `PortalHost`
       renders null when it is not active, so wrapping the whole return in
       it deleted Stash's detail group on every studio page whose owner
       had the switch OFF. Measured before it was noticed: zero
       `.detail-item` elements anywhere on a page that has a Stash ID to
       show. The template's rule is that every path which is not ours
       renders the original, and the disabled path is the one most likely
       to be forgotten. */
    if (!owned) return stash;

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
   The page override, for a Stash that has it. Same page, same props, one
   difference: it IS the route, so it carries the id and there is no
   portal and no body class needed for standing Stash's own header down,
   because Stash's own header was never rendered.
*/
const StudioPageOverride: React.FC<
    StudioPageProps & { next: React.ComponentType<StudioPageProps> }
> = ({ next: Next, studio, tabKey }) => {
    const owned = useOwned();

    const openEdit = useCallback(openStashEdit, []);

    useEffect(() => {
        if (!owned) return undefined;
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
    }, [owned]);

    const stash = <Next studio={studio} tabKey={tabKey} />;
    if (!owned) return stash;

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
