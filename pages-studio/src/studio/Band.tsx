import React from "react";
import { LogoPlate } from "./LogoPlate";
import { NameIcons } from "./NameIcons";
import { hasRealLogo } from "./types";
import type { StudioData } from "./types";

/*
   The band: the mark, and the identity beside it.

   Three layers, the same shape the performer header uses, with one
   difference that is the whole reason it transfers: a FLOOR between the
   image and the veil. A performer band can lean on a portrait. A studio
   logo is a transparent wordmark measured between 1.89:1 and 5.30:1, so
   blurring one yields a smear rather than a colour field, and with a
   floor underneath the mark only has to tint something the page already
   guarantees.

   The floor is an accent radial over `--bg-1`, so the band follows the
   accent for free.

   The image layer draws only when there is a real mark; without one the
   band is floor and veil, which still reads as a coloured field. That is
   the design degrading in tiers rather than falling off a cliff (P5), and
   it is what makes lite mode and `prefers-reduced-transparency` cheap:
   both drop the blurred layer and nothing else has to change.

   **The composition is three grid rows, not a float.** The theme's
   studio header floats the mark and lays a block beside it, which works
   and costs a `clear: left` on six sibling selectors, an `inline-flex`
   correction on the rating wrapper (`clear` is ignored on an inline-level
   box, so the stars stayed beside the mark at x=214 while everything else
   sat at 45.5), and a `margin-bottom: 0` to stop the float outliving the
   name. Two rows say the same thing with no clearing at all: the mark
   and the name share row one, and the whole record takes row two at full
   width. A grid row is as tall as its tallest item, which is exactly
   what all that clearing was for.
*/

export const Band: React.FC<{
    studio: StudioData;
    /* The record, in the order the theme's page reads it: aliases, the
       rating, the scope choice, the read-outs, the description, the
       tags, the network, the actions. The band owns the ground, the mark
       and the name; the caller owns that order, because it is a
       composition decision and not a layout one. */
    children?: React.ReactNode;
    /* The action row. It sits beside the name, top right, as the
       performer page's does (the shared entity header), and takes a row
       of its own under the name on a phone. */
    actions?: React.ReactNode;
}> = ({ studio, children, actions }) => {
    const logo = hasRealLogo(studio);

    return (
        <div className={"refract-sr-band" + (logo ? " has-logo" : "")}>
            <div
                className="refract-sr-fill"
                style={
                    logo
                        ? ({
                              "--refract-sr-shot": 'url("' + studio.image_path + '")',
                          } as React.CSSProperties)
                        : undefined
                }
                aria-hidden="true"
            >
                {logo ? <div className="refract-sr-blur" /> : null}
                <div className="refract-sr-veil" />
            </div>

            <LogoPlate studio={studio} />

            <h2 className="refract-sr-title">
                <span className="refract-sr-name studio-name">{studio.name}</span>
                <NameIcons studio={studio} />
            </h2>
            {actions ? <div className="refract-sr-actions">{actions}</div> : null}

            <div className="refract-sr-head">{children}</div>
        </div>
    );
};
