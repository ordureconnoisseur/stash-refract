import React, { useCallback } from "react";
import { HeartIcon } from "./icons";
import { canUpdateTag, useTagUpdate } from "../stash-service";
import { usePageKeybinds } from "../keybinds";
import { warnOnce } from "../plugin-api";

/*
   State, not a brand: the heart keeps its own colour while every other
   glyph in this row sits muted.

   The write goes through Stash's useTagUpdate so Apollo's cache learns
   about it and the prop we render from re-renders with the new value.
   Nothing here reads the answer back out of the DOM.
*/
export const FavouriteButton: React.FC<{
    id: string;
    favourite: boolean;
}> = ({ id, favourite }) => {
    const [updateTag] = useTagUpdate();

    const toggle = useCallback(() => {
        if (!canUpdateTag) return;
        updateTag({ variables: { input: { id, favorite: !favourite } } }).catch((e) =>
            warnOnce("could not set favourite", e)
        );
    }, [id, favourite, updateTag]);

    /* `f` is Stash's favourite key on this page, bound beside the handler
       it fires so the two cannot drift. Through the shared module because
       the lists inside the tabs bind `f` over the page shortly after it
       mounts; see keybinds.ts. */
    usePageKeybinds({ f: toggle });

    return (
        <button
            type="button"
            className={"refract-tr-icon-btn refract-tr-favourite" + (favourite ? " is-on" : "")}
            onClick={toggle}
            disabled={!canUpdateTag}
            aria-pressed={favourite}
            title={favourite ? "Remove from favourites" : "Add to favourites"}
        >
            <HeartIcon />
        </button>
    );
};
