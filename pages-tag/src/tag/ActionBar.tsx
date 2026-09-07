import React, { useCallback, useState } from "react";
import { useCancelFocus } from "../confirmFocus";
import { formattedMessage, stashComponent, warnOnce } from "../plugin-api";
import { canDestroyTag, stashService, useHistory, useTagDestroy } from "../stash-service";
import type { TagData } from "./types";

/*
   The action row.

   Full parity with Stash's own row, in place. Stash draws Edit, Auto
   tag, Merge and Delete on this page and every one of them is here, so
   nothing on it needs the page handed over to reach.

   THE TWO THAT OPEN A DIALOG SAY SO, with one character and the same
   character: `&#8230;`, U+2026, one glyph rather than three full stops.
   Auto tag was written that way and Merge was written "Merge..." three
   ASCII dots, so one row drew two ellipses; at 390 the two buttons sit
   side by side, which is where the difference is easiest to see. The
   entity is written out for the same reason `&#8217;` is eleven lines
   down: a typographic character that a source file can lose to an
   encoding pass is safer as an entity.

   Edit is a door to Stash's own form (the hand-over is in TagRoute, and
   so is the way back from it). Auto tag and Delete are Stash's own
   mutations through StashService, so Apollo's cache stays honest. Merge
   is Stash's own `TagMergeModal` from the component registry: the dialog
   the user sees is the one Stash wrote, including its two steps and its
   redirect when the merge destination is another tag.

   Merge used to be a "More actions" button that replaced the whole page
   with Stash's, which is what the review measured and named: a control
   says what it does, and that one said the opposite. The door survives
   only for a Stash whose registry has no `TagMergeModal`, where there is
   genuinely nothing to open in place, and it is reversible now (Escape,
   see useHandBack.ts).

   Set image lives inside Stash's edit form on a tag page rather than in
   its action row, so Edit reaches it unchanged.

   Delete wears the quiet danger recipe and sits inline, which 6.5
   permits in a context whose contract is changing things, and it goes
   through a confirmation, which is Stash's own AlertModal.
*/

/*
   Auto tag rewrites metadata across the library from file paths, cannot
   be undone, and can match the wrong thing. Stash therefore confirms it
   first and labels the button with an ellipsis to say so. This page fired
   the mutation straight off the click and dropped the ellipsis, so the
   label was honest about a dialog that did not exist and the safeguard
   was gone. Both are back: Stash's own three lines of warning, through
   Stash's own AlertModal, under Stash's own label.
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
    tag: TagData;
    onEdit: () => void;
    onHandOver: () => void;
    confirming: boolean;
    setConfirming: (v: boolean) => void;
}> = ({ tag, onEdit, onHandOver, confirming, setConfirming }) => {
    const [busy, setBusy] = useState(false);
    const [confirmingAutoTag, setConfirmingAutoTag] = useState(false);
    const [merging, setMerging] = useState(false);

    /* The two AlertModal confirmations on this row open with the
       keyboard on Cancel rather than on the irreversible half. Merge is
       NOT in this list and must not be: it is Stash's `ModalComponent`,
       which already renders Cancel before Accept, and the helper takes
       the LAST footer button, which in that component is Accept. See
       confirmFocus.ts, and the numbers in this lane's build log. */
    useCancelFocus(confirming || confirmingAutoTag);
    const svc = stashService();
    const history = useHistory();
    const AlertModal = stashComponent<{
        text: React.ReactNode;
        show?: boolean;
        confirmVariant?: string;
        confirmButtonText?: string;
        onConfirm: () => void;
        onCancel: () => void;
    }>("AlertModal");

    /* Stash's own merge dialog, rendered in place. It is in the same
       chunk as the tag page itself, so on any Stash that can render this
       route at all it is in the registry by the time this row draws;
       the guard is for the one that is not. */
    const TagMergeModal = stashComponent<{
        show: boolean;
        onClose: (mergedId?: string) => void;
        tags: TagData[];
    }>("TagMergeModal");

    const autoTag = useCallback(() => {
        setConfirmingAutoTag(false);
        const fn = svc.mutateMetadataAutoTag;
        if (!fn) return;
        setBusy(true);
        fn({ tags: [tag.id] })
            .catch((e) => warnOnce("could not start auto tagging", e))
            .then(() => setBusy(false));
    }, [svc, tag.id]);

    const [destroyTag] = useTagDestroy(tag.id);

    const confirmDelete = useCallback(() => {
        setConfirming(false);
        if (!canDestroyTag) return;
        destroyTag()
            /* The tag this page renders no longer exists, so staying here
               would show Stash's loader failing to find it. Same
               destination Stash's own delete uses. */
            .then(() => history.push("/tags"))
            .catch((e) => warnOnce("could not delete tag", e));
    }, [destroyTag, history, setConfirming]);

    /* Stash's own behaviour on close: the merge destination defaults to
       this tag, and when the user picks another one the page has to
       follow the record. */
    const closeMerge = useCallback(
        (mergedId?: string) => {
            setMerging(false);
            if (mergedId !== undefined && mergedId !== tag.id) {
                history.replace("/tags/" + mergedId);
            }
        },
        [history, tag.id]
    );

    const autoTagDisabled = busy || !svc.mutateMetadataAutoTag || !!tag.ignore_auto_tag;

    return (
        <div className="refract-tr-action-row">
            <button type="button" className="btn btn-primary refract-tr-edit" onClick={onEdit}>
                Edit
            </button>
            <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmingAutoTag(true)}
                disabled={autoTagDisabled || !AlertModal}
                title={
                    tag.ignore_auto_tag
                        ? "Auto tagging is switched off for this tag"
                        : undefined
                }
            >
                Auto tag&#8230;
            </button>
            {TagMergeModal ? (
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setMerging(true)}
                >
                    Merge&#8230;
                </button>
            ) : (
                /* No merge dialog in this Stash's registry, so the only
                   way to Merge is Stash's own row. The label says what
                   the button does rather than promising a menu, and
                   Escape hands the page back (useHandBack.ts). */
                <button type="button" className="btn btn-secondary" onClick={onHandOver}>
                    Open Stash&#8217;s page
                </button>
            )}
            <button
                type="button"
                className="btn refract-tr-delete"
                onClick={() => setConfirming(true)}
                disabled={!canDestroyTag}
            >
                Delete
            </button>
            {AlertModal ? (
                <AlertModal
                    show={confirming}
                    text={"Delete " + tag.name + "?"}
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
            {TagMergeModal ? (
                <TagMergeModal show={merging} onClose={closeMerge} tags={[tag]} />
            ) : null}
        </div>
    );
};
