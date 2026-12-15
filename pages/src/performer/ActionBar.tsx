import React, { useCallback, useEffect, useState } from "react";
import { formattedMessage, stashComponent, warnOnce } from "../plugin-api";
import { MoreActions } from "./MoreActions";
import type { MoreIntent } from "./MoreActions";
import { useCancelFocus } from "../confirmFocus";
import {
    canDestroyPerformer,
    stashService,
    useHistory,
    usePerformerDestroy,
} from "../stash-service";
import type { PerformerData } from "./types";

/*
   The action row.

   Edit is a door to Stash's own form (the hand-over is in
   PerformerRoute). Auto tag and Delete are Stash's own mutations,
   reached through StashService so the cache stays honest. Merge and
   Submit to Stash-Box are the two controls Stash's own row carries and
   this one does not draw as peers, and they live in the More actions
   menu: see MoreActions for how each is reached and why.

   Delete is the last item in the More menu, in the danger colour, and
   still goes through a confirmation, which is Stash's own AlertModal.
   It sat inline as a quiet danger button, which 6.5 permits, and on a
   phone that gave it a row of its own: the header ran to three rows of
   buttons. The shared entity header (canvas, 2026-10-20) keeps the row
   to Edit, one more action and More, and the user ruled Delete into
   More on 2026-10-26.

   The row is also this page's extension point for other people's
   controls. Plugins that add an action to a performer look for
   `.details-edit`, which is Stash's own class for this row and the
   first anchor performerSource tries; the owned page renders no
   `.detail-header`, so that plugin fell through to its last resort and
   pinned two buttons to the bottom-left corner of the window in a fixed
   z-1200 box, over the band at 807 and over the mobile dock at 390.
   The row now ends in a host carrying that class. It takes a line of its
   own under the row (cascade.css), so another plugin's buttons never
   push this page's own three on to a second row, and they still take
   the row's button recipe and ground. Empty, it occupies nothing.

   Some plugins look for Stash's header instead of its row. Performer
   Image Search (carrotwaxr) puts its Search Images button in the first
   `.detail-header:not(.sticky)` it finds: in the name row if that
   header has a visible `.performer-head > h2`, otherwise at the end of
   the header's last visible block, otherwise in the header itself.
   This page draws no `.detail-header`, so the button never showed
   (forum #247). The host therefore holds one empty `.detail-header` of
   its own, with no name row and no blocks, so such a plugin lands in
   the host and its button joins the same line as everyone else's.
   The box draws nothing (cascade.css), and it is only there while this
   page is the one on screen: on standby the tree is out of the
   document anyway, and Refract's own code and Stash's form read the
   first `.detail-header` they find, which must then be Stash's. It
   holds no `.details-edit`, because the hand-over to Merge looks for
   that row inside a `.detail-header` and must find Stash's.
*/
/*
   Auto tag rewrites metadata from file paths, cannot be undone, and can
   match the wrong thing. Stash therefore confirms it first and labels
   the button with an ellipsis to say so (`AutoTagConfirmDialog`, shown
   unless the user has ticked "don't show again", which this instance
   has not). This page fired the mutation straight off the click and
   dropped the ellipsis, so the label was honest about a dialog that did
   not exist and the safeguard was gone. Both are back: Stash's own
   three lines of warning, through Stash's own AlertModal, under Stash's
   own label. The owned studio and tag pages have carried this block
   since they shipped and this is a copy of theirs, so the three pages
   say one thing.
*/
const AUTO_TAG_MESSAGE_IDS = [
    "config.tasks.auto_tag_based_on_filenames",
    "config.tasks.auto_tag_confirm",
    "config.tasks.auto_tag_warning",
];

/* The same three lines in English, for a Stash that does not publish
   react-intl. Stash's own wording, so the two paths say one thing. */
const AUTO_TAG_FALLBACK = [
    "Auto tag content based on file paths.",
    "This will attempt to match your content against existing metadata.",
    "This process cannot be undone and may produce incorrect matches.",
];

const AutoTagWarning: React.FC = () => {
    const FormattedMessage = formattedMessage();
    if (!FormattedMessage) {
        return (
            <>
                {AUTO_TAG_FALLBACK.map((line) => (
                    <p key={line}>{line}</p>
                ))}
            </>
        );
    }
    return (
        <>
            {AUTO_TAG_MESSAGE_IDS.map((id) => (
                <p key={id}>
                    <FormattedMessage id={id} />
                </p>
            ))}
        </>
    );
};

export const ActionBar: React.FC<{
    performer: PerformerData;
    onEdit: () => void;
    onHandOver: (why: MoreIntent) => void;
    /* This page is the one on screen (see the header box above). */
    owned?: boolean;
}> = ({ performer, onEdit, onHandOver, owned = true }) => {
    const [confirming, setConfirming] = useState(false);
    const [confirmingAutoTag, setConfirmingAutoTag] = useState(false);
    const [busy, setBusy] = useState(false);
    const svc = stashService();
    const AlertModal = stashComponent<{
        text: React.ReactNode;
        show?: boolean;
        confirmVariant?: string;
        confirmButtonText?: string;
        onConfirm: () => void;
        onCancel: () => void;
    }>("AlertModal");

    const autoTag = useCallback(() => {
        setConfirmingAutoTag(false);
        const fn = svc.mutateMetadataAutoTag;
        if (!fn) return;
        setBusy(true);
        fn({ performers: [performer.id] })
            .catch((e) => warnOnce("could not start auto tagging", e))
            .then(() => setBusy(false));
    }, [svc, performer.id]);

    const [destroyPerformer] = usePerformerDestroy();
    const history = useHistory();

    /* Escape closes the confirmation.

       Stash's AlertModal renders `<Modal show={show}>` with no `onHide`,
       so react-bootstrap has nothing to call and its own keyboard
       handling cannot fire: measured, the dialog stayed open and only
       Cancel closed it. Stash's own performer delete dialog is built the
       same way and does not close either, measured with the switch off
       on 257, so this is the owned page doing something Stash does not
       rather than restoring something it lost. Escape is
       the standard way out of a destructive confirmation (6.14, and
       10.3's "nothing Stash could do before has become impossible"), so
       the page binds it for as long as the dialog is up and unbinds it
       the moment the dialog goes. Capture, because the modal is what has
       focus and the listener has to see the key before anything inside
       it can swallow it. */
    const anyConfirm = confirming || confirmingAutoTag;
    useEffect(() => {
        if (!anyConfirm) return undefined;
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape" && e.key !== "Esc") return;
            e.preventDefault();
            e.stopPropagation();
            setConfirming(false);
            setConfirmingAutoTag(false);
        };
        document.addEventListener("keydown", onKey, true);
        return () => document.removeEventListener("keydown", onKey, true);
    }, [anyConfirm]);

    /* Whichever confirmation is up, Cancel is what the keyboard is
       holding when it opens. See confirmFocus.ts for what was measured
       and why the footer could not simply be reordered. */
    useCancelFocus(anyConfirm);

    const confirmDelete = useCallback(() => {
        setConfirming(false);
        if (!canDestroyPerformer) return;
        destroyPerformer({ variables: { id: performer.id } })
            /* The performer this page renders no longer exists, so
               staying here would show Stash's loader failing to find
               it. Same destination Stash's own delete uses. */
            .then(() => history.push("/performers"))
            .catch((e) => warnOnce("could not delete performer", e));
    }, [destroyPerformer, history, performer.id]);

    return (
        <div className="refract-pr-action-row">
            <button type="button" className="btn btn-primary refract-pr-edit" onClick={onEdit}>
                Edit
            </button>
            <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmingAutoTag(true)}
                disabled={
                    busy ||
                    !svc.mutateMetadataAutoTag ||
                    !!performer.ignore_auto_tag ||
                    !AlertModal
                }
                title={
                    performer.ignore_auto_tag
                        ? "Auto tagging is switched off for this performer"
                        : undefined
                }
            >
                Auto tag&#8230;
            </button>
            {/* The two controls Stash's own row has and this one does
                not draw as peers, in Stash's order, behind a disclosure
                (P6: reachable beats visible). See MoreActions for what
                each item opens and why. */}
            <MoreActions
                performer={performer}
                onHandOver={onHandOver}
                onDelete={canDestroyPerformer ? () => setConfirming(true) : undefined}
            />
            {/* The extension point: `details-edit` is the class every
                plugin that adds an action to a detail page looks for,
                and this host is where they land. It is empty until one
                of them fills it, and takes a line of its own once one
                does. */}
            <span className="refract-pr-action-ext details-edit">
                {owned ? <span className="detail-header refract-pr-ext-head" /> : null}
            </span>
            {AlertModal ? (
                <AlertModal
                    show={confirming}
                    text={"Delete " + performer.name + "?"}
                    confirmVariant="danger"
                    confirmButtonText="Delete"
                    onConfirm={confirmDelete}
                    onCancel={() => setConfirming(false)}
                />
            ) : null}
            {AlertModal ? (
                <AlertModal
                    show={confirmingAutoTag}
                    text={<AutoTagWarning />}
                    confirmVariant="danger"
                    onConfirm={autoTag}
                    onCancel={() => setConfirmingAutoTag(false)}
                />
            ) : null}
        </div>
    );
};
