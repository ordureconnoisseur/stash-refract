import React, { useCallback, useState } from "react";
import { stashComponent, warnOnce } from "../plugin-api";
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
   Submit draft are not owned yet and are reachable through Stash's page
   in edit mode, which is where they were reached from before.

   Delete wears the quiet danger recipe and sits inline, which
   DESIGN_SYSTEM 6.5 permits in a context whose contract is changing
   things, and it goes through a confirmation, which is Stash's own
   AlertModal.
*/
export const ActionBar: React.FC<{
    performer: PerformerData;
    onEdit: () => void;
    onHandOver: () => void;
}> = ({ performer, onEdit, onHandOver }) => {
    const [confirming, setConfirming] = useState(false);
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
        const fn = svc.mutateMetadataAutoTag;
        if (!fn) return;
        setBusy(true);
        fn({ performers: [performer.id] })
            .catch((e) => warnOnce("could not start auto tagging", e))
            .then(() => setBusy(false));
    }, [svc, performer.id]);

    const [destroyPerformer] = usePerformerDestroy();
    const history = useHistory();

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
                onClick={autoTag}
                disabled={busy || !svc.mutateMetadataAutoTag || !!performer.ignore_auto_tag}
                title={
                    performer.ignore_auto_tag
                        ? "Auto tagging is switched off for this performer"
                        : undefined
                }
            >
                Auto tag
            </button>
            {/* Merge, Submit draft and Set image are Stash's, they live in
                its own action row, and P6 says nothing may become
                unreachable. This is the door to that row: it hands the
                page back in VIEW mode, where all three are one click
                away, rather than reimplementing three dialogs. */}
            <button type="button" className="btn btn-secondary" onClick={onHandOver}>
                More actions
            </button>
            <button
                type="button"
                className="btn refract-pr-delete"
                onClick={() => setConfirming(true)}
                disabled={!canDestroyPerformer}
            >
                Delete
            </button>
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
        </div>
    );
};
