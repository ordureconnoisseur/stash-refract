import React, { useCallback, useState } from "react";
import { BoxIcon, HeartIcon } from "./icons";
import { stashComponent, warnOnce } from "../plugin-api";
import { canUpdateStudio, useStudioUpdate } from "../stash-service";
import type { StudioData } from "./types";

/*
   The three controls that sit with the name: favourite, organised, and
   the external-link dropdowns.

   Favourite and organised are state, not brand, so each keeps its own
   colour when set while the rest of the row sits muted. Both write
   through Stash's `useStudioUpdate`, never raw XHR, so Apollo's cache
   learns about the change and the prop this renders from re-renders with
   the new value (route map risk 6). Nothing here reads its own answer
   back out of the DOM.

   The links are Stash's own `ExternalLinkButtons`, so the theme's
   brand-glow rules keep applying to them and a third party's patch on
   that component still fires. It is also the ONLY route to a studio's
   URLs on this page: the theme hides Stash's full-width list of raw
   hrefs (`18_entity_pages.css` rule 1, HIDDEN_INVENTORY REPLACED), and
   this page does not draw one either, so the dropdowns carry all of them
   or the links are lost (P6). Verified on Brazzers: ten URLs, three
   buttons, every URL reachable.
*/
export const NameIcons: React.FC<{ studio: StudioData }> = ({ studio }) => {
    const ExternalLinkButtons = stashComponent<{ urls?: string[] }>("ExternalLinkButtons");
    const [updateStudio] = useStudioUpdate();
    const [busy, setBusy] = useState(false);

    const write = useCallback(
        (patch: Record<string, unknown>, what: string) => {
            if (!canUpdateStudio) return;
            setBusy(true);
            updateStudio({ variables: { input: { id: studio.id, ...patch } } })
                .catch((e) => warnOnce("could not set " + what, e))
                .then(() => setBusy(false));
        },
        [updateStudio, studio.id]
    );

    const favourite = !!studio.favorite;
    const organised = !!studio.organized;

    return (
        <span className="name-icons refract-sr-name-icons">
            <button
                type="button"
                className={"refract-sr-icon-btn refract-sr-favourite" + (favourite ? " is-on" : "")}
                onClick={() => write({ favorite: !favourite }, "favourite")}
                disabled={!canUpdateStudio}
                aria-pressed={favourite}
                title={favourite ? "Remove from favourites" : "Add to favourites"}
            >
                <HeartIcon />
            </button>
            <button
                type="button"
                className={"refract-sr-icon-btn refract-sr-organised" + (organised ? " is-on" : "")}
                onClick={() => write({ organized: !organised }, "organised")}
                disabled={!canUpdateStudio || busy}
                aria-pressed={organised}
                title={organised ? "Mark as not organised" : "Mark as organised"}
            >
                <BoxIcon />
            </button>
            {ExternalLinkButtons ? (
                <ExternalLinkButtons urls={studio.urls || undefined} />
            ) : null}
        </span>
    );
};
