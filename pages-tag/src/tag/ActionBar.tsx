import React, { useCallback, useState } from "react";
import { stashComponent, warnOnce } from "../plugin-api";
import { canDestroyTag, stashService, useHistory, useTagDestroy } from "../stash-service";
import type { TagData } from "./types";

/*
   The action row.

   Edit is a door to Stash's own form (the hand-over is in TagRoute).
   Auto tag and Delete are Stash's own mutations, reached through
   StashService so the cache stays honest. Merge is not owned and is
   reachable through Stash's page in view mode, which is where it was
   reached from before: P6 says reachable beats visible, and one click is
   not lost access. Set image lives inside Stash's edit form on a tag
   page rather than in its action row, so Edit reaches it unchanged.

   Delete wears the quiet danger recipe and sits inline, which 6.5
   permits in a context whose contract is changing things, and it goes
   through a confirmation, which is Stash's own AlertModal.
*/
export const ActionBar: React.FC<{
    tag: TagData;
    onEdit: () => void;
    onHandOver: () => void;
    confirming: boolean;
    setConfirming: (v: boolean) => void;
}> = ({ tag, onEdit, onHandOver, confirming, setConfirming }) => {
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
        fn({ tags: [tag.id] })
            .catch((e) => warnOnce("could not start auto tagging", e))
            .then(() => setBusy(false));
    }, [svc, tag.id]);

    const [destroyTag] = useTagDestroy(tag.id);
    const history = useHistory();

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

    return (
        <div className="refract-tr-action-row">
            <button type="button" className="btn btn-primary refract-tr-edit" onClick={onEdit}>
                Edit
            </button>
            <button
                type="button"
                className="btn btn-secondary"
                onClick={autoTag}
                disabled={busy || !svc.mutateMetadataAutoTag || !!tag.ignore_auto_tag}
                title={
                    tag.ignore_auto_tag
                        ? "Auto tagging is switched off for this tag"
                        : undefined
                }
            >
                Auto tag
            </button>
            {/* Merge is Stash's, it lives in its own action row, and
                nothing may become unreachable. This is the door to that row:
                it hands the page back in VIEW mode, where Merge is one click
                away, rather than reimplementing its dialog. Measured: the
                row that appears carries Edit, Auto tag, Merge... and Delete,
                with the edit form closed. */}
            <button type="button" className="btn btn-secondary" onClick={onHandOver}>
                More actions
            </button>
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
        </div>
    );
};
