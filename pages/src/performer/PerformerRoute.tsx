import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ActionBar } from "./ActionBar";
import { Band } from "./Band";
import { CardPicturesSlot } from "./CardPicturesSlot";
import { ownEditOn, performerEditApi } from "./editPage";
import { ExtensionSlot, hasCustomFields, slotFields } from "./ExtensionSlot";
import { portraitPath } from "./format";
import {
    buildTiles,
    CriterionMeters,
    DetailsRow,
    PluginTagsSlot,
    ReadoutGrid,
    splitTags,
    TagRow,
} from "./Readout";
import { PerformerTabs } from "./PerformerTabs";
import { RatingControl, StandingRow } from "./StandingRow";
import { RefractErrorBoundary } from "../ErrorBoundary";
import { usePageKeybinds } from "../keybinds";
import { useStashPageEvent } from "../pageEvent";
import { useEscapeToReturn, useReturnFromDialog, useReturnFromEdit } from "../useHandBack";
import type { MoreIntent } from "./MoreActions";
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
   view      ours.
   own-edit  ours too: Refract's own Edit page (the create bundle's
             EditPage, editPage.ts), in the fourth slot. The profile
             stands by exactly as it does for a hand-over, and the body
             class stays on, because no part of Stash's page is up.
   edit      Stash's page, told to open its edit form: Edit when "Edit
             opens" is set to Stash's form, and "Use Stash's form
             instead" on Refract's Edit page.
   stash   Stash's page, told to open its Merge dialog. The one action
           in Stash's own row that this Stash publishes no component
           for, so the only way to it is Stash's own button.

   Both doors hand the page over and both hand it back, by different
   signals, because they end at different moments.

   `stash` used to be a mode of its own meaning "here is Stash's page,
   find what you came for". That was the More actions button, and it read
   as the page breaking. It is now always for one named thing.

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

   `stash` ends when the Merge dialog ends, by the same rule: it
   appears, and then it goes. Escape covers a hand-over whose dialog
   never opened, the next navigation of any kind ends it, and an
   explicit way back is drawn while it is up.

   IN BOTH HANDED-OVER MODES THE BAND STAYS MOUNTED AND HIDDEN, and
   Stash's page renders beside it. See STANDBY below.
*/
type Mode = "view" | "own-edit" | "edit" | "stash";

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

/*
   The container the page renders into, and the switch that puts it in
   the document or takes it out.

   The container is created once and never re-created, because it is what
   holds the tree together: React portals into it, so its children are
   React's and are reconciled normally whether or not it is attached,
   while the container itself belongs to us and can be moved without
   breaking the fiber (the rule in CLAUDE.md is about moving nodes React
   manages; this one it does not).

   `host` is an element React renders in Stash's tree, at the place the
   page belongs, and it is `display: contents`, so it is the address
   rather than a box: geometry is identical to rendering the page there
   directly. A layout effect, not an effect, because the container has to
   be in place before the browser paints the frame that brings the page
   back.

   React 17 binds its delegated listeners to a portal container as well
   as to the root, so clicks inside the page work the same in both
   states, and the whole point of the container is that in one of them
   there is nothing to click.
*/
function useStandbyStage(
    attached: boolean,
    mounted: boolean
): [HTMLElement | null, React.RefObject<HTMLDivElement>] {
    const host = useRef<HTMLDivElement>(null);
    const stage = useRef<HTMLElement | null>(null);
    if (!stage.current && typeof document !== "undefined") {
        stage.current = document.createElement("div");
        stage.current.className = "refract-pr-stage";
        stage.current.style.display = "contents";
    }

    useLayoutEffect(() => {
        const el = stage.current;
        if (!el) return undefined;
        if (attached && mounted) {
            const parent = host.current;
            if (parent && el.parentNode !== parent) parent.appendChild(el);
        } else if (el.parentNode) {
            el.parentNode.removeChild(el);
        }
        return () => {
            if (el.parentNode) el.parentNode.removeChild(el);
        };
    }, [attached, mounted]);

    return [stage.current, host];
}

export const PerformerRoute: React.FC<RouteProps> = (props) => {
    const { performer, tabKey, next: Next } = props;
    const [mode, setMode] = useState<Mode>("view");
    /* Why the page was handed over, when it was handed over to reach one
       named thing. `undefined` is the door that opens nothing, which is
       the only kind this page had before the menu. */
    const [intent, setIntent] = useState<MoreIntent | undefined>(undefined);
    const [handedBack, setHandedBack] = useState(false);

    /* The flag is read on every render, so the switch takes effect on the
       next navigation with no reload. */
    const enabled = ownPerformerPageEnabled();
    const capable = useCapability();
    /*
       STANDBY: two flags, not one.

       `mounted` is whether this page's tree exists at all. `owning` is
       whether it is the page the user is looking at. They differ for
       exactly as long as a hand-over lasts, and that gap is the fix for
       a real defect rather than a nicety.

       Measured on the user's Stash: Edit then Cancel took the band from
       629 nodes to 623 and the six that went were Advanced Rating's
       injected button and its spans. That plugin appends its trigger
       inside `.quality-group` with insertAdjacentElement and re-injects
       only when `stash:location` reports a CHANGED pathname
       (performer-rating-ui.js, onLocationChange). A hand-over changes no
       path, so unmounting the band destroyed the node and nothing ever
       put it back: the control stayed missing until the user happened to
       navigate. Stash's own page keeps its header mounted through the
       same round trip and keeps the button, so this was a regression the
       owned page introduced.

       The route map's item 1 is the promise being kept here: the rating
       group holds one static React child and third parties may append
       siblings inside it, which Refract will never reconcile past. An
       unmount reconciles past everything, so the promise cannot survive
       one. Re-firing a signal at the plugin was the alternative and it is
       worse: it makes Refract responsible for one plugin's private
       protocol (P4), and it would have to be re-argued for every plugin
       that ever anchors here.

       So the band stays MOUNTED and leaves the DOCUMENT. It renders
       through a portal into a container this component owns, and the
       container is lifted out of the page for the length of the
       hand-over. React's tree, its state, its effects and every node a
       plugin appended are all untouched; nothing of ours is reachable
       from `document` while Stash's page is up.

       `display: none` was built first and measured, and it is not
       enough. A hidden copy is still a copy, and the plugins that inject
       here find each other by asking the document a question:

       - Ascension's rank badge and performerSource's two image buttons
         both stop when their own node already exists somewhere in the
         document, so with the band merely hidden they stayed in it and
         Stash's edit header lost "Rank #98 of 492", the record pill and
         both buttons for the length of the hand-over.
       - performerSource also takes the first `.details-edit` it can
         find, and the band's extension host carries that class.

       Trading a control lost after the hand-over for three controls lost
       during it is not a fix. Out of the document, every one of those
       questions gets the answer it got before this page existed, so the
       plugins re-home onto Stash's page exactly as they always did, and
       the band brings its own copies back with it.

       The standby tree also stands down from anything global while it is
       away: its tabs unmount (they are Stash's own panels and Stash is
       rendering its own copies), and its keybinds are released.
    */
    const mounted = enabled && capable && !handedBack;
    const owning = mounted && mode === "view";
    /* Refract's Edit page is on screen. Stash's page is not, so the body
       class that tells refract.js and the theme "this page is Refract's"
       stays on through it (refractOwnsPerformerPage). */
    const ownEditing = mounted && mode === "own-edit";
    const ours = owning || ownEditing;
    const [stage, host] = useStandbyStage(owning, mounted);

    useEffect(() => {
        if (!owning) return;
        announceOnce("owns /performers/" + performer.id);
    }, [owning, performer.id]);

    useEffect(() => {
        if (!ours) return undefined;
        setBodyClass(true);
        return () => setBodyClass(false);
    }, [ours]);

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

    /* Whenever Stash's page is the one on screen, a plugin that set up on
       the userscript library's page event gets to set up on it again if
       an earlier copy of the page took its work away (pageEvent.ts). */
    useStashPageEvent(!ours, "page:performer:any");

    /* Edit: Refract's own Edit page, unless the author chose Stash's form
       or the create bundle that draws it is missing (editPage.ts). */
    const editFrom = useRef<{ id: string; y: number } | null>(null);
    const startEdit = useCallback(() => {
        const own = ownEditOn();
        if (own) editFrom.current = { id: String(performer.id), y: window.pageYOffset || 0 };
        setMode(own ? "own-edit" : "edit");
    }, [performer.id]);
    const closeEdit = useCallback(() => setMode("view"), []);

    /* The way back from Refract's Edit page lands where the way in
       started. The Edit page opens at the top and a fill makes its sheet
       long; without this, Save or Cancel left the profile as deep as the
       sheet had been scrolled, its head and Edit button off screen on a
       phone. A layout effect after the stage's own, so the profile is
       back in the document and the frame is painted in place. Another
       performer's page starts where it starts. */
    useLayoutEffect(() => {
        if (mode !== "view" || !editFrom.current) return;
        const from = editFrom.current;
        editFrom.current = null;
        if (from.id !== String(performer.id)) return;
        try {
            window.scrollTo(0, from.y);
        } catch {
            /* ignore */
        }
    }, [mode, performer.id]);
    const stashFormInstead = useCallback(() => setMode("edit"), []);
    const handOver = useCallback((why: MoreIntent) => {
        setIntent(why);
        setMode("stash");
    }, []);
    const takeBack = useCallback(() => {
        setIntent(undefined);
        setMode("view");
    }, []);

    /*
       The Merge door, and what makes it a door rather than a teleport.

       `PerformerMergeModal` is a plain export of
       `PerformerMergeDialog.tsx`: no `PatchComponent` wrapper on
       v0.31.1 or on develop, so it is not in `PluginApi.components`, and
       `loadableComponents.Performers` resolves to the route module whose
       only export is the router. There is no door to the dialog, and
       writing a second one is the thing P4 forbids: that file changed by
       39 lines between two Stash tags and owning it is owning every bug
       in it forever.

       So the item hands the page over AND presses the button the user
       would have pressed. Stash's own row mounts, its Merge button is
       clicked, its dialog opens, and what the user sees is the merge
       dialog rather than a bare page they did not ask for. This is the
       same answer the owned scene panel gives for the same dialog, one
       step simpler because the performer page has no dropdown to open
       first: Stash's Merge is a button in `.details-edit`, not a menu
       item.

       The search is scoped to `#performer-page .detail-header
       .details-edit`, which is Stash's own row and only Stash's: this
       page renders no `.detail-header`, and its own extension host
       carries the `details-edit` class. It polls rather than guessing a
       delay, because Stash's page mounts on its own schedule, and it
       gives up after three seconds with a line in the console rather
       than clicking something it did not identify. The label is checked
       before the click and a mismatch is reported, so a future Stash
       that reorders the row cannot make this press Delete.
    */
    useEffect(() => {
        if (mode !== "stash" || intent !== "merge") return undefined;
        let tries = 0;
        const t = window.setInterval(() => {
            tries += 1;
            if (tries > 60) {
                window.clearInterval(t);
                warnOnce("handed the page over for Merge but never found Stash's row");
                setIntent(undefined);
                return;
            }
            const row = document.querySelector(
                "#performer-page .detail-header .details-edit"
            );
            if (!row) return;
            const buttons = Array.prototype.slice.call(
                row.querySelectorAll("button, .btn")
            ) as HTMLElement[];
            const item = buttons.filter((b) =>
                /^merge/i.test((b.textContent || "").trim())
            )[0];
            if (!item) {
                /* The row is up but the button is not there yet: Stash
                   renders it from the same pass, so this is a frame, not
                   a verdict. The try counter is what ends it. */
                return;
            }
            window.clearInterval(t);
            setIntent(undefined);
            item.click();
        }, 50);
        return () => window.clearInterval(t);
    }, [mode, intent]);

    /* A different performer is a different page, whatever mode this one
       was left in. */
    useEffect(() => setMode("view"), [performer.id]);

    /* A tab click is the user leaving the view they were handed, so the
       hand-over ends there. Only the hand-over: `edit` does not end on a
       tab change, because Stash's form holds unsaved input and snapping
       back to our page would discard it. Edit ends on the signal below
       instead, which is the form itself closing. */
    useEffect(() => setMode((m) => (m === "stash" || m === "own-edit" ? "view" : m)), [tabKey]);

    /* The way back from the edit door. Watches for Stash's own
       `.detail-header.edit` to appear and then go: appearing proves the
       hand-over worked, and only then does its going mean the form
       closed rather than "it never opened". Cancel and Save both take
       the class off, so both return here. */
    useReturnFromEdit(mode === "edit", takeBack);

    /* And the way back from the Merge door. The dialog the hand-over
       opened is the thing whose closing says "finished": it appears, and
       then it goes, and only a dialog that appeared can mean anything by
       going. Cancel, the close button and Escape inside the dialog all
       end at the same place, which is this page. */
    useReturnFromDialog(mode === "stash" && intent === undefined, takeBack);

    /* And the universal one. Escape is what everyone presses to undo a
       thing they opened, and before this it left the user standing on
       Stash's page. It covers a hand-over whose dialog never opened,
       which is the case the watcher above deliberately will not guess
       at.

       It stands aside for anything that owns the key first: Stash's own
       edit form, an open modal or dropdown, and any field being typed
       in. `mode` gates it as well, so Edit never reaches it at all: the
       form is Stash's and Escape inside it is Stash's to answer. */
    useEscapeToReturn(mode === "stash", takeBack);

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

    /*
       Four slots, and they never change shape.

       React reconciles a fragment's children by position, so the slots
       are fixed and each one is emptied rather than removed. That is
       what makes the standby tree survive: slot three holds the same
       element type in the same place in every mode, so a hand-over is a
       prop change to it and not an unmount. Writing this as an early
       return for the handed-over case, which is how it read before,
       changes the tree's top-level type and remounts everything under
       it, which is the defect.

       Slot three is the page itself, always a portal into the stage, so
       a hand-over is a prop change and an element moving out of the
       document rather than an unmount of anything.
    */
    return (
        <>
            {/* Handed over on purpose, and still able to come back. The
                control is a text control, not a peer of Stash's own
                action row: it reveals a view, it does not act (6.5). */}
            {mounted && mode === "stash" ? (
                <div className="refract-pr-return">
                    <button type="button" className="refract-pr-more" onClick={takeBack}>
                        Back to Refract&rsquo;s page
                    </button>
                </div>
            ) : null}
            {ours ? null : fallback}
            {mounted ? (
                <div className="refract-pr-host" style={HOST_STYLE} ref={host}>
                    {stage
                        ? createPortal(
                              <RefractErrorBoundary
                                  /* Only while we are the visible page.
                                     A throw on standby must not put a
                                     second copy of Stash's page on
                                     screen beside the one in slot two;
                                     `onTrip` unmounts this slot
                                     instead. */
                                  fallback={owning ? fallback : null}
                                  onTrip={() => setHandedBack(true)}
                              >
                                  <PerformerView
                                      performer={performer}
                                      tabKey={tabKey}
                                      owned={owning}
                                      onEdit={startEdit}
                                      onHandOver={handOver}
                                  />
                              </RefractErrorBoundary>,
                              stage
                          )
                        : null}
                </div>
            ) : null}
            {/* Slot four: Refract's Edit page, while it is open. It goes
                when the page closes; the profile in slot three is what
                has to survive, and it does, on standby. */}
            {ownEditing ? (
                <RefractErrorBoundary fallback={null} onTrip={stashFormInstead}>
                    <OwnEdit performer={performer} onClose={closeEdit} onUseStashForm={stashFormInstead} />
                </RefractErrorBoundary>
            ) : null}
        </>
    );
};

/* Refract's Edit page, with the card pictures tiles under its card (they
   live here now, not on the profile). A throw hands over to Stash's form
   (the boundary above), as a missing create bundle does. */
const OwnEdit: React.FC<{
    performer: PerformerPageProps["performer"];
    onClose: () => void;
    onUseStashForm: () => void;
}> = ({ performer, onClose, onUseStashForm }) => {
    useEffect(() => {
        const was = document.title;
        document.title = performer.name;
        return () => {
            document.title = was;
        };
    }, [performer.name]);
    const api = performerEditApi();
    useEffect(() => {
        if (!api) onUseStashForm();
    }, [api, onUseStashForm]);
    if (!api) return null;
    const EditPage = api.EditPage;
    return (
        <EditPage
            key={performer.id}
            performer={performer}
            onClose={onClose}
            onUseStashForm={onUseStashForm}
            tiles={<CardPicturesSlot pid={String(performer.id)} image={performer.image_path || null} />}
        />
    );
};

/* Not a box, an address. One object each, so the identity never changes
   and React never rewrites the attribute. */
const HOST_STYLE: React.CSSProperties = { display: "contents" };
const STANDBY_STYLE: React.CSSProperties = { display: "none" };

/* The id is kept: advanced-rating's urlPattern, Ascension's button gate
   and the theme's own #performer-page-scoped rules all key on the route
   and this id, not on Stash's inner class names. */
const PerformerView: React.FC<
    PerformerPageProps & {
        owned: boolean;
        onEdit: () => void;
        onHandOver: (why: MoreIntent) => void;
    }
> = ({ performer, tabKey, owned, onEdit, onHandOver }) => {
    /* The title belongs to whichever page is on screen. On standby it is
       Stash's, through its own Helmet, so ours is asserted and given up
       with the hand-over rather than held across it. */
    useEffect(() => {
        if (!owned) return undefined;
        const was = document.title;
        document.title = performer.name;
        return () => {
            document.title = was;
        };
    }, [performer.name, owned]);

    const tags = performer.tags || [];
    /* Advanced Rating's criteria are tags, and they are scores. They
       leave the chip run and become the theme's own meters. */
    const { scored, plain } = splitTags(tags);
    /* A node, or null. The plate asks it whether to draw itself at all,
       and an element is truthy whether or not it renders anything. */
    const fields = slotFields(performer.custom_fields);
    const extension = hasCustomFields(fields) ? (
        <ExtensionSlot customFields={fields} />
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
        <div
            /* Both of these are belt and braces. On standby the whole
               tree is out of the document, so nothing can see this id
               and nothing can paint; they hold the same line a second
               time in case a future React defers the layout effect that
               lifts the stage out. */
            id={owned ? "performer-page" : undefined}
            className="refract-pr"
            style={owned ? undefined : STANDBY_STYLE}
        >
            <Band
                performer={performer}
                owned={owned}
                sparse={sparse}
                standing={<StandingRow performer={performer} />}
                quality={<RatingControl performer={performer} active={owned} />}
                actions={
                    <ActionBar
                        performer={performer}
                        onEdit={onEdit}
                        onHandOver={onHandOver}
                        owned={owned}
                    />
                }
            >
                <ReadoutGrid performer={performer} extension={extension} />
                <CriterionMeters scores={scored} />
                <DetailsRow details={performer.details} />
                <TagRow tags={plain} />
                <PluginTagsSlot />
                {sparse ? (
                    <p className="refract-pr-blank">
                        No details recorded yet. Edit adds them, and Auto tag looks
                        for scenes that match this name.
                    </p>
                ) : null}
            </Band>
            {/* Stash's panels. On standby Stash's own page is rendering
                its copies of them, so ours stand down: two mounted
                copies of the same list would run the same queries and
                claim the same tab keys. The band above is what has to
                survive the round trip, and it does. */}
            {owned ? <PerformerTabs performer={performer} tabKey={tabKey} /> : null}
        </div>
    );
};
