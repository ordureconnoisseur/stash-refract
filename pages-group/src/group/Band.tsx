import React from "react";
import { Sleeve } from "./Sleeve";
import { AliasLine } from "./Record";
import { realImage } from "./format";
import { stashComponent } from "../plugin-api";
import type { GroupData } from "./types";

/*
   The band: the sleeve, and the billing beside it.

   The ground is the front cover, blurred behind a veil, as a
   background-image rather than a backdrop-filter. That is one raster for
   the band instead of a compositor layer that recomposites with
   everything moving over it, and it is the same three-layer recipe the
   performer band and the studio band already use: floor, image, veil.
   The FLOOR is what makes it transferable, and a group needs it more
   than a performer does. A portrait fills its frame; a sleeve is often a
   flat colour with type on it, and blurring one of those yields a wash
   rather than a field.

   The head is a grid of sections rather than a stack, because the top
   line has to hold the name, the icons beside it and the action row
   without any of them wrapping under each other. Same arrangement as the
   owned performer page, deliberately: two owned pages that compose their
   heads differently would read as two products.
*/

export const Band: React.FC<{
    group: GroupData;
    actions?: React.ReactNode;
    standing?: React.ReactNode;
    quality?: React.ReactNode;
    children?: React.ReactNode;
}> = ({ group, actions, standing, quality, children }) => {
    const ExternalLinkButtons = stashComponent<{ urls?: string[] }>("ExternalLinkButtons");
    const shot = realImage(group.front_image_path) || realImage(group.back_image_path);

    /* No cover at all: the band is one column, not a 260px hole with
       the identity crushed beside it. Measured on the fixture's empty
       group before this existed, the name rendered "Untit..." in a
       260px track while 1,286px of band sat empty to its right. */
    const hasSleeve = !!shot;

    return (
        <div className="refract-gr-band" data-refract-sleeve={hasSleeve ? "1" : undefined}>
            <div
                className="refract-gr-fill"
                data-shot={shot ? "1" : undefined}
                style={
                    shot
                        ? ({
                              "--refract-gr-shot": 'url("' + shot.replace(/"/g, "%22") + '")',
                          } as React.CSSProperties)
                        : undefined
                }
                aria-hidden="true"
            >
                <div className="refract-gr-blur" />
                <div className="refract-gr-veil" />
            </div>

            <Sleeve group={group} />

            <div className="refract-gr-head">
                <h2 className="refract-gr-title">
                    <span className="refract-gr-name">{group.name}</span>
                    <span className="refract-gr-name-icons name-icons">
                        {ExternalLinkButtons ? (
                            <ExternalLinkButtons urls={group.urls || undefined} />
                        ) : null}
                    </span>
                </h2>

                {actions ? <div className="refract-gr-actions">{actions}</div> : null}

                <AliasLine aliases={group.aliases} />

                {standing}
                {quality}
                {children}
            </div>
        </div>
    );
};
