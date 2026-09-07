import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActionBar, QualityGroup } from "./ActionBar";
import { Band } from "./Band";
import { KinGrid } from "./KinGrid";
import {
    AliasChips,
    DetailsRow,
    ExtensionSlot,
    ReadoutGrid,
    TagRow,
    extensionHasContent,
} from "./Readout";
import { ScopeControl } from "./ScopeControl";
import { StudioTabs } from "./StudioTabs";
import { useScope } from "./useScope";
import { defaultTab } from "./format";
import { VALID_TABS } from "./types";
import { RefractErrorBoundary } from "../ErrorBoundary";
import { usePageKeybinds } from "../keybinds";
import { announceOnce, haveComponents, warnOnce } from "../plugin-api";
import { ownStudioPageEnabled } from "../settings";
import {
    canUpdateStudio,
    useHistory,
    useStudioUpdate,
    useUiConfig,
} from "../stash-service";
import type { StudioData, TabKey } from "./types";

/*
   The components this page composes out of Stash's own registry. Every
   one is a PatchComponent on v0.31.1, so third-party before/instead/after
   patches on them keep firing inside our layout. If any name is missing,
   this Stash is not one we know how to build a page from and the caller
   hands the route back rather than rendering half of it.

   `TabTitleCounter` and `CustomFields` are deliberately NOT required:
   each has a defined fallback (the message id as a plain label; no
   extension slot), and neither is worth refusing the whole page over.
*/
export const REQUIRED_COMPONENTS = [
    "RatingSystem",
    "TagLink",
    "ExternalLinkButtons",
    "FilteredSceneList",
    "FilteredGalleryList",
    "FilteredImageList",
    "FilteredPerformerList",
    "FilteredGroupList",
    "FilteredStudioList",
] as const;

export const OWNED_BODY_CLASS = "refract-owned-studio";

/*
   "Is this Stash one we can build a page from" is not a question the
   first render can answer.

   `PluginApi.components` fills as Stash's lazy chunks load, and on a cold
   load the page can render before every component it composes has
   registered. Reading the registry once and standing down on a miss
   answers "no" to a question that was only "not yet", intermittently:
   the performer lane measured one cold load in four falling through with
   every component present a moment later. So the check retries for three
   seconds and only then gives up.
*/
export function useCapability(): boolean {
    const [capable, setCapable] = useState(() => haveComponents(REQUIRED_COMPONENTS));

    useEffect(() => {
        if (capable) return undefined;
        let tries = 0;
        const t = window.setInterval(() => {
            tries += 1;
            if (haveComponents(REQUIRED_COMPONENTS)) {
                window.clearInterval(t);
                setCapable(true);
            } else if (tries > 60) {
                window.clearInterval(t);
                warnOnce(
                    "standing down: this Stash is missing one of " +
                        REQUIRED_COMPONENTS.join(", ")
                );
            }
        }, 50);
        return () => window.clearInterval(t);
    }, [capable]);

    return capable;
}

export function useOwned(): boolean {
    /* Both halves are evaluated every render, never short-circuited:
       `useCapability` is a hook, and a hook skipped because a flag is off
       is a hook order that changes the moment the flag goes on. */
    const capable = useCapability();
    return ownStudioPageEnabled() && capable;
}

export interface RouteProps {
    studio: StudioData;
    tabKey?: TabKey;
    /* What to render when we stand down. On the StudioPage override this
       is Stash's own page; on the panel host it is Stash's details panel,
       which is what that patch point was asked for. */
    fallback: React.ReactNode;
    /* Open Stash's edit form. The two hosts answer this differently and
       the difference is described in StudioView. */
    onEdit: () => void;
    /* The id to put on the page root, or nothing. On the StudioPage
       override this page IS the route, so it carries `studio-page`; on
       the panel host Stash's own element already has that id and this
       subtree is inside it, so a second one would be a duplicate id in
       the document. */
    rootId?: string;
    /* Whether this page also draws the tab strip and the six lists.

       True only when it has replaced Stash's page outright. On the
       details-panel host Stash's own tab body is still mounted below us
       and two of the same list on one page is a conflict that cannot be
       styled away: both own the URL query string and the saved view, and
       Stash's own localForage hook hangs the second one to mount
       permanently. useScope.ts carries the measurement. */
    ownTabs: boolean;
}

export const StudioRoute: React.FC<RouteProps> = ({
    studio,
    tabKey,
    fallback,
    onEdit,
    rootId,
    ownTabs,
}) => {
    const [handedBack, setHandedBack] = useState(false);

    useEffect(() => {
        announceOnce("owns /studios/" + studio.id);
    }, [studio.id]);

    if (handedBack) return <>{fallback}</>;

    return (
        <RefractErrorBoundary fallback={fallback} onTrip={() => setHandedBack(true)}>
            <StudioView
                studio={studio}
                tabKey={tabKey}
                onEdit={onEdit}
                rootId={rootId}
                ownTabs={ownTabs}
            />
        </RefractErrorBoundary>
    );
};

/*
   The page.

   The id is kept. `setRouteClass` gives the body
   `stash-route-studios-<id>` from the URL, but the theme's own
   `#studio-page`-scoped rules and any third party keying on it read the
   element, and an owned page that renames it takes those with it.

   **Edit is Stash's, and on this page it is free.** Stash renders
   `StudioDetailsPanel` only when it is not editing, so the host that
   carries this subtree unmounts the moment Stash's form opens and
   remounts when it closes. There is no keystroke to fire and no
   three-valued mode to document, which is the one place this page is
   simpler than the performer page rather than harder. The Edit button
   therefore has to reach Stash's own toggle, and Mousetrap is how: Stash
   binds `e` to `toggleEditing` on this page exactly as it does on the
   performer page.
*/
const StudioView: React.FC<{
    studio: StudioData;
    tabKey?: TabKey;
    onEdit: () => void;
    rootId?: string;
    ownTabs: boolean;
}> = ({ studio, tabKey, onEdit, rootId, ownTabs }) => {
    const ui = useUiConfig();
    const scope = useScope(ownTabs, ui);

    useEffect(() => {
        const was = document.title;
        document.title = studio.name;
        return () => {
            document.title = was;
        };
    }, [studio.name]);

    const [updateStudio] = useStudioUpdate();
    const toggleFavourite = useCallback(() => {
        if (!canUpdateStudio) return;
        updateStudio({
            variables: { input: { id: studio.id, favorite: !studio.favorite } },
        }).catch((e) => warnOnce("could not set favourite", e));
    }, [updateStudio, studio.id, studio.favorite]);

    /* The page's keybinds. `c`, `g` and `m` belong to the tabs and are
       bound there; `,` is deliberately absent, because the band has no
       collapsed state and that subtraction is settled (DESIGN_SYSTEM
       section 8). `d d` is Stash's delete chord and is not rebound:
       Delete is a button here and a keyboard chord that deletes a studio
       without a visible control is not a capability worth reproducing.
       `e` is Stash's and is bound: it opens the same edit form the Edit
       button does.

       Held through the shared module, which re-asserts them: the lists
       inside the tabs bind e and f over the page about 300ms after it
       mounts. See keybinds.ts. */
    usePageKeybinds({ e: onEdit, f: toggleFavourite });

    const scopeCounts = useMemo(
        () => ({
            own: studio.scene_count || 0,
            all: studio.scene_count_all ?? studio.scene_count ?? 0,
            children: (studio.child_studios || []).length,
        }),
        [studio]
    );

    /* The counts at each scope, in Stash's own tab order, so the two
       questions below ("does this studio hold anything of its own" and
       "which tab can answer the wider one") are asked of one table. */
    const tabCounts = useMemo(
        () => ({
            narrow: {
                scenes: studio.scene_count || 0,
                galleries: studio.gallery_count || 0,
                images: studio.image_count || 0,
                performers: studio.performer_count || 0,
                groups: studio.group_count || 0,
            },
            wide: {
                scenes: studio.scene_count_all ?? studio.scene_count ?? 0,
                galleries: studio.gallery_count_all ?? studio.gallery_count ?? 0,
                images: studio.image_count_all ?? studio.image_count ?? 0,
                performers: studio.performer_count_all ?? studio.performer_count ?? 0,
                groups: studio.group_count_all ?? studio.group_count ?? 0,
            },
        }),
        [studio]
    );

    /*
       A network that holds nothing of its own.

       146 of this library's 221 network studios are in that state, so
       Stash opens them on the Subsidiary Studios tab, and the theme
       hides every tab whose count is zero. With the scope control also
       standing down on that tab (which is right when the page says the
       wider numbers somewhere else), nothing on the page stated the
       1,139 scenes those 73 sites hold and nothing led to them. So on
       exactly this studio the control is drawn on that tab too: it is
       the page's only statement of the wide numbers and its only route
       to them, which is P6's own sentence.
    */
    const strandedWide = useMemo(() => {
        const n = tabCounts.narrow;
        const w = tabCounts.wide;
        const narrowEmpty = !n.scenes && !n.galleries && !n.images && !n.performers && !n.groups;
        const wideHasSomething =
            !!w.scenes || !!w.galleries || !!w.images || !!w.performers || !!w.groups;
        return narrowEmpty && wideHasSomething;
    }, [tabCounts]);

    /*
       Which tab is open, resolved the way Stash resolves it, because the
       scope control cannot act on one of them.

       The Subsidiary Studios list is direct children and nothing else, on
       both hosts: Stash gives that tab no `#showSubContent` to forward a
       click to, and the criterion behind the list carries no depth to set
       instead. So the control is not drawn there (ScopeControl has the
       argument and useScope has the second guard).

       The URL names the tab, and where it does not, Stash's own
       `useTabKey` replaces it with the resolved default on its first
       effect. Computing the same default here rather than waiting for
       that replace is what keeps the band from drawing a control for one
       frame and taking it away in the next, on exactly the studios that
       land on that tab.
    */
    const activeTab = useMemo(() => {
        if (tabKey && tabKey !== "default" && VALID_TABS.indexOf(tabKey) >= 0) {
            return tabKey;
        }
        const pick = (own?: number | null, all?: number | null) =>
            (scope.wide ? all ?? own : own) || 0;
        return defaultTab({
            scenes: pick(studio.scene_count, studio.scene_count_all),
            galleries: pick(studio.gallery_count, studio.gallery_count_all),
            images: pick(studio.image_count, studio.image_count_all),
            performers: pick(studio.performer_count, studio.performer_count_all),
            groups: pick(studio.group_count, studio.group_count_all),
            children: scopeCounts.children,
        });
    }, [tabKey, studio, scope.wide, scopeCounts.children]);

    /*
       Asking for the wide scope from a tab that cannot deliver it.

       The Subsidiary Studios list is direct children and nothing else
       (ScopeControl carries the argument), so the second segment does
       not pretend to filter it: it goes to the tab that can answer,
       resolved by Stash's own rule over the WIDE counts, and the scope
       value rides across the navigation. `replace`, not `push`, because
       this is a tab change and tab changes do not fill the back stack -
       Stash's own `useTabKey` uses replace for the same reason.

       Every other case is the plain forward, unchanged.
    */
    const history = useHistory();
    const onScopeChange = useCallback(
        (v: boolean) => {
            if (!v || activeTab !== "childstudios") {
                scope.setWide(v);
                return;
            }
            const w = tabCounts.wide;
            const to = defaultTab({
                scenes: w.scenes,
                galleries: w.galleries,
                images: w.images,
                performers: w.performers,
                groups: w.groups,
                children: scopeCounts.children,
            });
            scope.requestWide(true);
            history.replace("/studios/" + studio.id + "/" + to);
        },
        [scope, activeTab, tabCounts, scopeCounts.children, history, studio.id]
    );

    return (
        <div id={rootId} className="refract-sr">
            {/* The order is the theme's page, read top to bottom, so the
                two pages are the same page. What each row IS differs in
                two measured places, both recorded in the build log: the
                read-outs are eyebrow tiles in a plate rather than a
                two-column label list, so they share a vocabulary with the
                network grid directly below them; and the tags are chips
                rather than a row in that list. */}
            <Band studio={studio}>
                <AliasChips aliases={studio.aliases} />
                <QualityGroup studio={studio} />
                <ScopeControl
                    counts={scopeCounts}
                    wide={scope.wide}
                    onChange={onScopeChange}
                    actionable={activeTab !== "childstudios" || strandedWide}
                    abbreviateCounter={!!ui.abbreviateCounters}
                />
                <ReadoutGrid
                    studio={studio}
                    wide={scope.wide}
                    extension={
                        extensionHasContent(studio.custom_fields) ? (
                            <ExtensionSlot customFields={studio.custom_fields} />
                        ) : null
                    }
                />
                <DetailsRow details={studio.details} />
                <TagRow studio={studio} />
                {/* The ranked network stands down on the tab whose whole
                    job is to list the same studios. On `childstudios`
                    Stash renders all 21 (or 73) of them as cards
                    immediately below, so the grid was the same set
                    twice, in two orders, occupying the space above the
                    list it duplicated - and on a network with no own
                    content that is the tab the page opens on, so it was
                    the first thing seen. Everywhere else it is the only
                    thing on the page that says what is underneath, and
                    it stays. Same shape as the scope control's guard,
                    one line above. */}
                {activeTab === "childstudios" ? null : <KinGrid studio={studio} />}
                <ActionBar studio={studio} onEdit={onEdit} />
            </Band>
            {/* Stash's own strip stays when it is still mounted; see
                useScope.ts for why two of the same list on one page is
                not a styling question. */}
            {ownTabs ? (
                <StudioTabs
                    studio={studio}
                    tabKey={tabKey}
                    wide={scope.wide}
                    abbreviateCounter={!!ui.abbreviateCounters}
                />
            ) : null}
        </div>
    );
};
