import React from "react";
import { AliasChips } from "./AliasChips";
import { FavouriteButton } from "./FavouriteButton";
import { PageCard } from "./PageCard";
import { portraitPath } from "./format";
import { stashComponent } from "../plugin-api";
import type { PerformerData } from "./types";

/*
   The band: the card, and the identity beside it.

   The backdrop is the performer's own portrait, blurred behind a veil,
   as a background-image rather than a backdrop-filter. That is one
   raster for the band instead of a compositor layer that recomposites
   with everything moving over it, and it is what the patched band
   already does.

   The head is a grid of sections rather than a stack, because the top
   line has to hold the name, the icons beside it and the action row
   without any of them wrapping under each other.
*/

export const Band: React.FC<{
    performer: PerformerData;
    actions?: React.ReactNode;
    standing?: React.ReactNode;
    quality?: React.ReactNode;
    /* A performer with no picture and nothing recorded. The band then
       stops being a stage for a portrait and becomes the size of what
       it holds: see the note on the class in pages.css. */
    sparse?: boolean;
    children?: React.ReactNode;
}> = ({ performer, actions, standing, quality, sparse, children }) => {
    const ExternalLinkButtons = stashComponent<{ urls?: string[] }>("ExternalLinkButtons");
    const shot = portraitPath(performer.image_path);
    const aliases = (performer.alias_list || []).filter(Boolean);

    return (
        <div className={"refract-pr-band" + (sparse ? " is-sparse" : "")}>
            <div
                className="refract-pr-fill"
                data-shot={shot ? "1" : undefined}
                style={
                    shot
                        ? ({
                              "--refract-pr-shot": 'url("' + shot + '")',
                          } as React.CSSProperties)
                        : undefined
                }
                aria-hidden="true"
            >
                <div className="refract-pr-blur" />
                <div className="refract-pr-veil" />
            </div>

            <PageCard performer={performer} />

            <div className="refract-pr-head">
                <h2 className="refract-pr-title">
                    <span className="refract-pr-name">{performer.name}</span>
                    {performer.disambiguation ? (
                        <span className="refract-pr-disambiguation">
                            {performer.disambiguation}
                        </span>
                    ) : null}
                    <span className="refract-pr-name-icons">
                        <FavouriteButton
                            id={performer.id}
                            favourite={!!performer.favorite}
                        />
                        {ExternalLinkButtons ? (
                            <ExternalLinkButtons urls={performer.urls || undefined} />
                        ) : null}
                    </span>
                </h2>

                {actions ? <div className="refract-pr-actions">{actions}</div> : null}

                <AliasChips aliases={aliases} />

                {standing}
                {quality}
                {children}
            </div>
        </div>
    );
};
