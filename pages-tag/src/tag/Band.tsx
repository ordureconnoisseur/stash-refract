import React from "react";
import { FavouriteButton } from "./FavouriteButton";
import { Lineage } from "./Lineage";
import { AliasChips, Description, ExtensionSlot, StashIds, SubTags } from "./Record";
import { ScopeControl } from "./ScopeControl";
import type { TagData } from "./types";

/*
   The band: the tag's picture, and everything that says what the tag is.

   Three decisions worth stating, because each is a departure from the
   surface it replaces rather than a copy of it.

   1. **The lineage sits above the name.** See Lineage.tsx. It is the one
      thing this page moves and the one thing it is built around.
   2. **The picture is a plate, not a hero.** A tag's image is an
      arbitrary frame out of one of its scenes; it identifies nothing.
      The theme already ruled this and halved the width a studio logo
      gets, because at the full size the still was the brightest object
      on the page and louder than the tag's own name. Same 10rem here,
      and it draws only when the tag has a real image: Stash answers with
      a placeholder marked `default=true`, and a repeated placeholder
      destroys the information an empty slot carries (6.22).
   3. **The band is a grid, not a float.** Stash floats the picture and
      the theme has to fight that with `clear: left` on five selectors,
      a definite width on the wrapper to stop SVG logos resolving to
      22 x 22, and a `display: block` override on the row. Two grid
      tracks say the same thing and the head simply cannot indent into
      the picture's column.

   The backdrop is the tag's own image, blurred, over a FLOOR and under a
   veil. The floor is what makes this work on a tag: a portrait can carry
   a band on its own, an arbitrary frame grab cannot, and
   `refract-eh-banded` already learned that lesson on the studio logo.
*/
export const Band: React.FC<{
    tag: TagData;
    actions?: React.ReactNode;
    scope: {
        childCount: number;
        ownCount: number;
        allCount: number;
        noun: string;
        wide: boolean;
        onChange: (wide: boolean) => void;
    };
}> = ({ tag, actions, scope }) => {
    const shot = tag.image_path || "";
    const realShot = shot && shot.indexOf("default=true") === -1 ? shot : "";
    const aliases = (tag.aliases || []).filter(Boolean);
    const parents = tag.parents || [];
    const children = tag.children || [];

    return (
        <div className="refract-tr-band" data-plate={realShot ? "1" : undefined}>
            <div
                className="refract-tr-fill"
                data-shot={realShot ? "1" : undefined}
                style={
                    realShot
                        ? ({ "--refract-tr-shot": 'url("' + realShot + '")' } as React.CSSProperties)
                        : undefined
                }
                aria-hidden="true"
            >
                <div className="refract-tr-blur" />
                <div className="refract-tr-veil" />
            </div>

            {realShot ? (
                <div className="refract-tr-plate">
                    <img src={realShot} alt="" />
                </div>
            ) : null}

            <div className="refract-tr-head">
                <div className="refract-tr-identity">
                    <Lineage parents={parents} />
                    <h2 className="refract-tr-title">
                        <span className="refract-tr-name">{tag.name}</span>
                        <span className="refract-tr-name-icons">
                            <FavouriteButton id={tag.id} favourite={!!tag.favorite} />
                        </span>
                    </h2>
                </div>

                {actions ? <div className="refract-tr-actions">{actions}</div> : null}

                <AliasChips aliases={aliases} />

                <ScopeControl
                    childCount={scope.childCount}
                    ownCount={scope.ownCount}
                    allCount={scope.allCount}
                    noun={scope.noun}
                    wide={scope.wide}
                    onChange={scope.onChange}
                />

                <Description text={tag.description} />
                <SubTags tags={children} />
                <StashIds ids={tag.stash_ids || []} />
                <ExtensionSlot customFields={tag.custom_fields} />
            </div>
        </div>
    );
};
