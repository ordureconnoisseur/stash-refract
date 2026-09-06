import React, { useCallback, useEffect, useState } from "react";
import { ActionBar } from "./ActionBar";
import { Band } from "./Band";
import { QualityGroup, StandingRow } from "./Billing";
import { GroupTabs } from "./GroupTabs";
import { ExtensionSlot, Notes, ReadoutGrid } from "./Record";
import { RefractErrorBoundary } from "../ErrorBoundary";
import { announceOnce, haveComponents, mousetrap, warnOnce } from "../plugin-api";
import { ownGroupPageEnabled } from "../settings";
import type { GroupPageProps } from "./types";

/*
   The components this page composes out of Stash's own registry. Every
   one is a PatchComponent, so third-party before / instead / after
   patches on them keep firing inside our layout. If any name is missing,
   this Stash is not one we know how to build a page from and we hand the
   route back rather than rendering half of it.

   Note what is NOT in this list, because it is the group page's own
   shape rather than an oversight: `GroupScenesPanel` and
   `GroupPerformersPanel` are not registered components on any Stash
   (their files carry no PatchComponent wrapper), so this page composes
   `FilteredSceneList` and `FilteredPerformerList` directly. Only
   `GroupSubGroupsPanel` is a panel we can render as one.
*/
export const REQUIRED_COMPONENTS = [
    "RatingSystem",
    "CustomFields",
    "TagLink",
    "TabTitleCounter",
    "ExternalLinkButtons",
    "LightboxLink",
    "FilteredSceneList",
    "FilteredPerformerList",
    "GroupSubGroupsPanel",
] as const;

export const OWNED_BODY_CLASS = "refract-owned-group";

/*
   view   ours.
   edit   Stash's page, told to open its edit form.

   Two values, not the performer page's three. That page needs a third
   because Merge, Submit draft and Set image live in a Stash row it does
   not render; this one's Stash row is Edit and Delete and both are here,
   so there is nothing left to hand the page back FOR.
*/
type Mode = "view" | "edit";

export interface RouteProps extends GroupPageProps {
    /* Stash's own GroupPage. Rendered as an ELEMENT, never called
       inline: calling it would interleave its hooks with ours in one
       fiber and the hook order would change with our mode. */
    next: React.ComponentType<GroupPageProps>;
}

function setBodyClass(on: boolean): void {
    try {
        if (!document.body) return;
        document.body.classList.toggle(OWNED_BODY_CLASS, on);
    } catch {
        /* ignore */
    }
}

/*
   "Is this Stash one we can build a page from" is not a question the
   first render can answer.

   `PluginApi.components` fills as Stash's lazy chunks load, and on a
   cold load GroupPage can render before every component this page
   composes has registered. Reading the registry once and handing the
   route back on a miss therefore answers "no" to a question that was
   only "not yet", intermittently. So the check retries for three seconds
   and only then stands down. A Stash that genuinely lacks a component
   never becomes capable and the retry costs it 3s of one interval; a
   Stash that was merely mid-load takes the page as soon as it can. This
   is the correction the performer lane's build log records against the
   route map, applied here from the start.
*/
function useCapability(): boolean {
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

export const GroupRoute: React.FC<RouteProps> = (props) => {
    const { group, tabKey, next: Next } = props;
    const [mode, setMode] = useState<Mode>("view");
    const [handedBack, setHandedBack] = useState(false);

    /* The flag is read on every render, so the switch takes effect on the
       next navigation with no reload. */
    const enabled = ownGroupPageEnabled();
    const capable = useCapability();
    const owning = enabled && capable && !handedBack && mode === "view";

    useEffect(() => {
        if (!owning) return undefined;
        announceOnce("owns /groups/" + group.id);
        setBodyClass(true);
        return () => setBodyClass(false);
    }, [owning, group.id]);

    /* Edit is Stash's. Ours is a door to it: flip to the handed-over
       render, then fire the key Stash binds to toggleEditing. React runs
       child effects before parent effects, so by the time this runs
       Stash's page has mounted and re-bound "e" over ours. */
    useEffect(() => {
        if (mode !== "edit") return;
        const mt = mousetrap();
        if (!mt) return;
        try {
            mt.trigger("e");
        } catch {
            /* ignore */
        }
    }, [mode]);

    const startEdit = useCallback(() => setMode("edit"), []);

    /* The page's one keybind. Stash also binds `d d` for delete and `,`
       for the collapse; `,` is deliberately absent, because the band has
       no collapsed state and that subtraction is settled (DESIGN_SYSTEM
       section 8). `d d` is a chord and Mousetrap owns the sequence, so
       it is bound here the same way Stash binds it. */
    useEffect(() => {
        if (!owning) return undefined;
        const mt = mousetrap();
        if (!mt) return undefined;
        mt.bind("e", startEdit);
        return () => {
            try {
                mt.unbind("e");
            } catch {
                /* ignore */
            }
        };
    }, [owning, startEdit]);

    const fallback = <Next group={group} tabKey={tabKey} />;

    if (!owning) return fallback;

    return (
        <RefractErrorBoundary fallback={fallback} onTrip={() => setHandedBack(true)}>
            <GroupView group={group} tabKey={tabKey} onEdit={startEdit} />
        </RefractErrorBoundary>
    );
};

/* The id is kept, and so is the route contract `/groups/:id/:tab?`:
   the theme's own `#group-page`-scoped rules, `setRouteClass`'s
   `body.stash-route-groups-<id>` and any plugin keying on the route all
   go on working. The `row` class Stash puts beside it is NOT kept: it is
   a Bootstrap row whose negative side margins the theme then has to
   cancel, and this page has no Bootstrap grid inside it to serve. */
const GroupView: React.FC<GroupPageProps & { onEdit: () => void }> = ({
    group,
    tabKey,
    onEdit,
}) => {
    useEffect(() => {
        const was = document.title;
        document.title = group.name;
        return () => {
            document.title = was;
        };
    }, [group.name]);

    return (
        <div id="group-page" className="refract-gr">
            <Band
                group={group}
                standing={<StandingRow group={group} />}
                quality={<QualityGroup group={group} />}
                actions={<ActionBar group={group} onEdit={onEdit} />}
            >
                <ReadoutGrid
                    group={group}
                    extension={<ExtensionSlot customFields={group.custom_fields} />}
                />
                <Notes group={group} />
            </Band>
            <GroupTabs group={group} tabKey={tabKey} />
        </div>
    );
};
