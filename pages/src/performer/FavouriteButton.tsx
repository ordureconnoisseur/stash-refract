import React, { useCallback } from "react";
import { HeartIcon } from "./icons";
import { canUpdatePerformer, usePerformerUpdate } from "../stash-service";
import { warnOnce } from "../plugin-api";

/*
   State, not a brand: the heart keeps its own colour while every other
   glyph in this row sits muted (the band's existing rule, kept).

   The write goes through Stash's usePerformerUpdate so Apollo's cache
   learns about it and the prop we render from re-renders with the new
   value. Nothing here reads the answer back out of the DOM.
*/
export const FavouriteButton: React.FC<{
    id: string;
    favourite: boolean;
}> = ({ id, favourite }) => {
    const [updatePerformer] = usePerformerUpdate();

    const toggle = useCallback(() => {
        if (!canUpdatePerformer) return;
        updatePerformer({ variables: { input: { id, favorite: !favourite } } }).catch((e) =>
            warnOnce("could not set favourite", e)
        );
    }, [id, favourite, updatePerformer]);

    return (
        <button
            type="button"
            className={
                "refract-pr-icon-btn refract-pr-favourite" + (favourite ? " is-on" : "")
            }
            onClick={toggle}
            disabled={!canUpdatePerformer}
            aria-pressed={favourite}
            title={favourite ? "Remove from favourites" : "Add to favourites"}
        >
            <HeartIcon />
        </button>
    );
};
