import React, { useCallback, useEffect, useState } from "react";
import { ActionBar } from "./ActionBar";
import { Band } from "./Band";
import { ExtensionSlot, hasCustomFields } from "./ExtensionSlot";
import { portraitPath } from "./format";
import {
    buildTiles,
    CriterionMeters,
    DetailsRow,
    ReadoutGrid,
    splitTags,
    TagRow,
} from "./Readout";
import { PerformerTabs } from "./PerformerTabs";
import { QualityGroup, StandingRow } from "./StandingRow";
import { RefractErrorBoundary } from "../ErrorBoundary";
import { usePageKeybinds } from "../keybinds";
import { useReturnFromEdit } from "../useHandBack";
import { announceOnce, haveComponents, mousetrap, warnOnce } from "../plugin-api";
import { ownPerformerPageEnabled } from "../settings";
import { canUpdatePerformer, usePerformerUpdate } from "../stash-service";
import type { PerformerPageProps } from "./types";

/*
   The components this page composes out of Stash's own registry. Every
   one is a PatchComponent on v0.31.1, so third-party before/instead/after
   patches on them keep firing inside our layout. If any name is missing,
   this Stash is not one we know how to build a page from and we hand the
   route back rather than rendering half of it.
*/
export const REQUIRED_COMPONENTS = [
    "PerformerCard",
    "RatingSystem",
    "CustomFields",
    "TagLink",
    "TabTitleCounter",
    "ExternalLinkButtons",
    "PerformerScenesPanel",
    "PerformerGalleriesPanel",
    "PerformerImagesPanel",
    "PerformerGroupsPanel",
    "PerformerAppearsWithPanel",
] as const;

export const OWNED_BODY_CLASS = "refract-owned-performer";

/*
   view    ours.
   edit    Stash's page, told to open its edit form.
   stash   Stash's page, as it is: the door to Merge, Submit draft and
           Set image, which live in Stash's own action row.

   Both doors hand the page over and both hand it back, by different
   signals, because they end at different moments.

   `edit` ends when Stash's form closes. That is not a guess: Stash adds
   `edit` to `.detail-header`'s class list exactly while the form is
   open and takes it off on Cancel and on Save, so the form closing is
   one class removal away and needs no cooperation from Stash. The
   earlier build latched `edit` for the life of the route on the
   reasoning that the form holds unsaved input, which is sound WHILE the
   form is up and says nothing about afterwards: measured, Edit then
   Cancel left the user on Stash's restyled header with no return
   control and no navigation that brought this page back. `useHandBack`
   is the shared signal, copied unchanged from the owned tag page so the
   three surfaces behave alike.

   `stash` has no form whose closing says "done", so it ends on the next
   navigation of any kind (a tab click, or a different performer) and
   carries an explicit way back while it is up.
*/
type Mode = "view" | "edit" | "stash";

export interface RouteProps extends PerformerPageProps {
    /* Stash's own PerformerPage. Rendered as an ELEMENT, never called
       inline: calling it would interleave its hooks with ours in one
       fiber and the hook order would change with our mode. */
    next: React.ComponentType<PerformerPageProps>;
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

   `PluginApi.components` fills as Stash's lazy chunks load, and on a cold
   load PerformerPage can render before every component this page composes
   has registered. Reading the registry once and handing the route back on
   a miss therefore answers "no" to a question that was only "not yet",
   and it does so intermittently: measured, one cold load in four fell
   through to the patched page with the flag on and every component
   present a moment later. So the check retries for three seconds and only
   then stands down. A Stash that genuinely lacks a component never
   becomes capable and the retry costs it 3s of one interval; a Stash that
   was merely mid-load takes the page as soon as it can.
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

export const PerformerRoute: React.FC<RouteProps> = (props) => {
    const { performer, tabKey, next: Next } = props;
    const [mode, setMode] = useState<Mode>("view");
    const [handedBack, setHandedBack] = useState(false);

    /* The flag is read on every render, so the switch takes effect on the
       next navigation with no reload. */
    const enabled = ownPerformerPageEnabled();
    const capable = useCapability();
    const owning = enabled && capable && !handedBack && mode === "view";

    useEffect(() => {
        if (!owning) return undefined;
        announceOnce("owns /performers/" + performer.id);
        setBodyClass(true);
        return () => setBodyClass(false);
    }, [owning, performer.id]);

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
    const handOver = useCallback(() => setMode("stash"), []);
    const takeBack = useCallback(() => setMode("view"), []);

    /* A different performer is a different page, whatever mode this one
       was left in. */
    useEffect(() => setMode("view"), [performer.id]);

    /* A tab click is the user leaving the view they were handed, so the
       hand-over ends there. Only the hand-over: `edit` does not end on a
       tab change, because Stash's form holds unsaved input and snapping
       back to our page would discard it. Edit ends on the signal below
       instead, which is the form itself closing. */
    useEffect(() => setMode((m) => (m === "stash" ? "view" : m)), [tabKey]);

    /* The way back from the edit door. Watches for Stash's own
       `.detail-header.edit` to appear and then go: appearing proves the
       hand-over worked, and only then does its going mean the form
       closed rather than "it never opened". Cancel and Save both take
       the class off, so both return here. */
    useReturnFromEdit(mode === "edit", takeBack);

    const [updatePerformer] = usePerformerUpdate();
    const toggleFavourite = useCallback(() => {
        if (!canUpdatePerformer) return;
        updatePerformer({
            variables: { input: { id: performer.id, favorite: !performer.favorite } },
        }).catch((e) => warnOnce("could not set favourite", e));
    }, [updatePerformer, performer.id, performer.favorite]);

    /* The page's two keybinds. `c`, `g` and `m` belong to the tabs and
       are bound there; `,` is deliberately absent, because the band has
       no collapsed state and that subtraction is settled.

       Held through the shared module rather than a plain effect: the
       scene list inside the first tab binds e and f over the page about
       300ms after it mounts, and an effect with a dependency array never
       gets them back. See keybinds.ts for the measurement. */
    usePageKeybinds({ e: startEdit, f: toggleFavourite }, owning);

    const fallback = <Next performer={performer} tabKey={tabKey} />;

    if (!owning) {
        /* Handed over on purpose, and still able to come back. The
           control is a text control, not a peer of Stash's own action
           row: it reveals a view, it does not act (6.5). */
        if (mode === "stash" && enabled && capable && !handedBack) {
            return (
                <>
                    <div className="refract-pr-return">
                        <button
                            type="button"
                            className="refract-pr-more"
                            onClick={takeBack}
                        >
                            Back to Refract&rsquo;s page
                        </button>
                    </div>
                    {fallback}
                </>
            );
        }
        return fallback;
    }

    return (
        <RefractErrorBoundary fallback={fallback} onTrip={() => setHandedBack(true)}>
            <PerformerView
                performer={performer}
                tabKey={tabKey}
                onEdit={startEdit}
                onHandOver={handOver}
            />
        </RefractErrorBoundary>
    );
};

/* The id is kept: advanced-rating's urlPattern, Ascension's button gate
   and the theme's own #performer-page-scoped rules all key on the route
   and this id, not on Stash's inner class names. */
const PerformerView: React.FC<
    PerformerPageProps & { onEdit: () => void; onHandOver: () => void }
> = ({ performer, tabKey, onEdit, onHandOver }) => {
    useEffect(() => {
        const was = document.title;
        document.title = performer.name;
        return () => {
            document.title = was;
        };
    }, [performer.name]);

    const tags = performer.tags || [];
    /* Advanced Rating's criteria are tags, and they are scores. They
       leave the chip run and become the theme's own meters. */
    const { scored, plain } = splitTags(tags);
    /* A node, or null. The plate asks it whether to draw itself at all,
       and an element is truthy whether or not it renders anything. */
    const extension = hasCustomFields(performer.custom_fields) ? (
        <ExtensionSlot customFields={performer.custom_fields} />
    ) : null;

    /* Nothing to show and no picture to show it against. Every field is
       empty, Stash is answering with its shared silhouette, and the band
       would otherwise be 575px of blurred placeholder around 146px of
       head. 6.22 rule 1 (a repeated placeholder is anti-informative) and
       rule 3 (an empty screen says what would fill it and offers the
       action). */
    const sparse =
        !portraitPath(performer.image_path) &&
        !buildTiles(performer).length &&
        !extension &&
        !tags.length &&
        !(performer.details || "").trim() &&
        !(performer.alias_list || []).filter(Boolean).length;

    return (
        <div id="performer-page" className="refract-pr">
            <Band
                performer={performer}
                sparse={sparse}
                standing={<StandingRow performer={performer} />}
                quality={<QualityGroup performer={performer} />}
                actions={
                    <ActionBar
                        performer={performer}
                        onEdit={onEdit}
                        onHandOver={onHandOver}
                    />
                }
            >
                <ReadoutGrid performer={performer} extension={extension} />
                <CriterionMeters scores={scored} />
                <DetailsRow details={performer.details} />
                <TagRow tags={plain} />
                {sparse ? (
                    <p className="refract-pr-blank">
                        No details recorded yet. Edit adds them, and Auto tag looks
                        for scenes that match this name.
                    </p>
                ) : null}
            </Band>
            <PerformerTabs performer={performer} tabKey={tabKey} />
        </div>
    );
};
