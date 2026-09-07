import React, { useCallback, useState } from "react";
import { useCancelFocus } from "../confirmFocus";
import { useRatingKeybinds } from "../keybinds";
import { formattedMessage, stashComponent, warnOnce } from "../plugin-api";
import {
    canDestroyStudio,
    stashService,
    useHistory,
    useStudioDestroy,
    useStudioUpdate,
} from "../stash-service";
import type { StudioData } from "./types";

/*
   The action row.

   Stash's `DetailsEditNavbar` carries Edit, Auto Tag and Delete on this
   page (and nothing else: Merge and Submit draft are the performer
   page's, not the studio's, so there is no "More actions" door to build
   here). Auto tag and Delete are Stash's own mutations, reached through
   StashService so Apollo's cache stays honest. Edit is a door back to
   Stash's own form, which is the whole of the edit decision on this page
   and is described in StudioRoute.

   Delete wears the quiet danger recipe and sits inline, which
   DESIGN_SYSTEM 6.5 permits in a context whose contract is changing
   things, and it goes through Stash's own confirmation modal.
*/

/*
   Auto tag rewrites metadata across the library from file paths, cannot
   be undone, and can match the wrong thing. Stash therefore confirms it
   first and labels the button with an ellipsis to say so. This page fired
   the mutation straight off the click and dropped the ellipsis, so the
   label was honest about a dialog that did not exist and the safeguard
   was gone. Both are back: Stash's own three lines of warning, through
   Stash's own AlertModal, under Stash's own label. The tag page carries
   the same block for the same reason and this is a copy of it.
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
    studio: StudioData;
    onEdit: () => void;
}> = ({ studio, onEdit }) => {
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

    /* The keyboard lands on Cancel, not on the irreversible half.
       `AlertModal` renders its footer confirm-first and react-bootstrap
       starts the focus on the dialog itself, so before this the first
       Tab reached Confirm and Tab then Enter ran the job: measured here,
       `MetadataAutoTag {"studios":["464"]}` from the Auto tag dialog and
       `StudioDestroy {"id":"464"}` plus a push to /studios from Delete.
       The module is the performer page's, copied byte for byte, so the
       owned pages answer this one way. Both of this page's
       confirmations take it. */
    useCancelFocus(confirmingAutoTag);
    useCancelFocus(confirming);

    const autoTag = useCallback(() => {
        setConfirmingAutoTag(false);
        const fn = svc.mutateMetadataAutoTag;
        if (!fn) return;
        setBusy(true);
        fn({ studios: [studio.id] })
            .catch((e) => warnOnce("could not start auto tagging", e))
            .then(() => setBusy(false));
    }, [svc, studio.id]);

    const [destroyStudio] = useStudioDestroy(studio.id);
    const history = useHistory();

    const confirmDelete = useCallback(() => {
        setConfirming(false);
        if (!canDestroyStudio) return;
        destroyStudio({ variables: {} })
            /* The studio this page renders no longer exists, so staying
               here would show Stash's loader failing to find it. Same
               destination Stash's own delete uses. */
            .then(() => history.push("/studios"))
            .catch((e) => warnOnce("could not delete studio", e));
    }, [destroyStudio, history]);

    return (
        <div className="refract-sr-action-row details-edit">
            <button
                type="button"
                className="btn btn-primary refract-sr-edit"
                onClick={onEdit}
            >
                Edit
            </button>
            <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmingAutoTag(true)}
                disabled={
                    busy ||
                    !svc.mutateMetadataAutoTag ||
                    !!studio.ignore_auto_tag ||
                    !AlertModal
                }
                title={
                    studio.ignore_auto_tag
                        ? "Auto tagging is switched off for this studio"
                        : undefined
                }
            >
                Auto tag&#8230;
            </button>
            <button
                type="button"
                className="btn refract-sr-delete"
                onClick={() => setConfirming(true)}
                disabled={!canDestroyStudio}
            >
                Delete
            </button>
            {AlertModal ? (
                <AlertModal
                    show={confirming}
                    text={"Delete " + studio.name + "?"}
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

/*
   The rating control, in a wrapper whose React children never change.

   That is a contract, not an implementation detail. Advanced Rating
   appends its trigger inside this div with `insertAdjacentElement` and
   Ascension appends its badge after it, both with plain DOM calls
   against nodes React owns; a tree that reconciled past those nodes
   would destroy them.

   Quietened while it holds nothing. Measured: 1 of 2,401 studios here is
   rated and none is favourited, so on 2,400 pages this control is five
   identical grey placeholders, which is the 6.22 failure exactly. It is
   not removed, because rating a studio has to stay possible (P6); it
   comes back to full strength on hover, on focus and the moment a rating
   exists, so emphasis follows data (P3). The theme does the same thing
   with a `:has()` on Stash's star-fill classes; here the page knows the
   rating, so it is a class.
*/
export const QualityGroup: React.FC<{ studio: StudioData }> = ({ studio }) => {
    const RatingSystem = stashComponent<{
        value: number | null | undefined;
        onSetRating?: (value: number | null) => void;
        clickToRate?: boolean;
        withoutContext?: boolean;
        disabled?: boolean;
    }>("RatingSystem");

    const setRating = useSetRating(studio.id);

    useRatingKeybinds(setRating);

    if (!RatingSystem) return null;

    return (
        <div
            className={
                "quality-group refract-sr-quality" + (studio.rating100 ? "" : " is-unrated")
            }
        >
            <RatingSystem
                value={studio.rating100}
                onSetRating={setRating}
                clickToRate
                withoutContext
            />
        </div>
    );
};

function useSetRating(id: string) {
    const [updateStudio] = useStudioUpdate();
    return useCallback(
        (value: number | null) => {
            updateStudio({ variables: { input: { id, rating100: value } } }).catch((e) =>
                warnOnce("could not set rating", e)
            );
        },
        [id, updateStudio]
    );
}
