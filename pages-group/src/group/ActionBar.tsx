import React, { useCallback, useState } from "react";
import { useCancelFocus } from "../confirmFocus";
import { usePageKeybinds } from "../keybinds";
import { stashComponent, warnOnce } from "../plugin-api";
import { canDestroyGroup, useGroupDestroy, useHistory } from "../stash-service";
import type { GroupData } from "./types";

/*
   The action row.

   Stash's own row on this page is Edit and Delete and nothing else:
   `DetailsEditNavbar` renders Auto tag only when it is handed a callback
   and Save only while editing, and the group page passes neither, so the
   two buttons here are full parity. Measured on the fixture, the patched
   row reads exactly ["Edit", "Delete"]. That is why this page has no
   "More actions" door, which the owned performer page needs because
   Merge, Submit draft and Set image live in a row it does not render.

   Edit is a door to Stash's own form (the hand-over is in GroupRoute).
   Delete is Stash's own mutation through StashService, so Apollo's cache
   learns that the group is gone rather than the page showing a deleted
   record until a reload.

   Delete wears the quiet danger recipe and sits inline, which
   DESIGN_SYSTEM 6.5 permits in a context whose contract is changing
   things, and it goes through a confirmation, which is Stash's own
   AlertModal.
*/
export const ActionBar: React.FC<{
    group: GroupData;
    onEdit: () => void;
}> = ({ group, onEdit }) => {
    const [confirming, setConfirming] = useState(false);

    /* The confirmation opens with the keyboard on Cancel rather than on
       Delete. Stash's own group page puts Cancel first in its footer and
       `AlertModal`, which this row uses, puts it second, so without this
       one Tab and one Enter ran the delete. See confirmFocus.ts. */
    useCancelFocus(confirming);
    const AlertModal = stashComponent<{
        text: React.ReactNode;
        show?: boolean;
        confirmVariant?: string;
        confirmButtonText?: string;
        onConfirm: () => void;
        onCancel: () => void;
    }>("AlertModal");

    /* Stash binds `d d` on this page to open the same confirmation, so
       this page binds it too. It sits here rather than in the route
       because the confirmation is this component's state and a chord
       Mousetrap owns as a sequence has to be bound and unbound as one
       thing.

       This binding used to buy parity and nothing else. Measured with
       real key events through CDP, `d d` and `e` did nothing on this page
       OR on Stash's own, because Stash's `ListOperationButtons` inside
       the scene list binds them AFTER the header does and Mousetrap's
       bind replaces rather than stacks. That is now fixed rather than
       matched: the shared module re-asserts the page's keys while the
       page is mounted, so the page wins the combo back. See keybinds.ts
       for the measurement and for why a detail page should win it. */
    usePageKeybinds({ "d d": () => setConfirming(true) });

    const [destroyGroup] = useGroupDestroy(group.id);
    const history = useHistory();

    const confirmDelete = useCallback(() => {
        setConfirming(false);
        if (!canDestroyGroup) return;
        destroyGroup()
            /* The group this page renders no longer exists, so staying
               here would show Stash's loader failing to find it. Same
               destination Stash's own delete uses. */
            .then(() => history.push("/groups"))
            .catch((e) => warnOnce("could not delete group", e));
    }, [destroyGroup, history]);

    return (
        <div className="refract-gr-action-row">
            <button type="button" className="btn btn-primary refract-gr-edit" onClick={onEdit}>
                Edit
            </button>
            <button
                type="button"
                className="btn refract-gr-delete"
                onClick={() => setConfirming(true)}
                disabled={!canDestroyGroup}
            >
                Delete
            </button>
            {AlertModal ? (
                <AlertModal
                    show={confirming}
                    text={"Delete " + group.name + "?"}
                    confirmVariant="danger"
                    confirmButtonText="Delete"
                    onConfirm={confirmDelete}
                    onCancel={() => setConfirming(false)}
                />
            ) : null}
        </div>
    );
};
