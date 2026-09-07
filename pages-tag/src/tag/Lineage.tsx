import React from "react";
import { LineageStep } from "./icons";
import { stashComponent } from "../plugin-api";
import type { SlimTag } from "./types";

/*
   Where this tag sits, above its own name.

   This is the one thing the owned page moves, and it moves because a
   tag's parents are not a detail about it, they are what it means. This
   library runs a deliberate two-axis taxonomy: every tag hangs under
   Performer Attribute or under Scene Descriptor, and the same word under
   each is two different tags doing two different jobs. Reading that off
   the fourth row of a table below the name is reading it too late.

   Stash's own TagLink draws each one, so the hover popover, the
   hierarchy glyph and the link are Stash's, unchanged, and a third
   party's patch on TagLink still fires. The mark that closes the run is
   ours: it says the run is a direction rather than a set, which is the
   difference between this row and the sub-tag row below.

   A tag with no parents draws nothing. An empty slot carries
   information (6.22) and "Parents: none" carries none.
*/
export const Lineage: React.FC<{ parents: SlimTag[] }> = ({ parents }) => {
    const TagLink = stashComponent<{
        tag: SlimTag;
        linkType?: string;
        hoverPlacement?: string;
        showHierarchyIcon?: boolean;
        hierarchyTooltipID?: string;
    }>("TagLink");

    if (!TagLink || !parents.length) return null;

    return (
        <nav className="refract-tr-lineage" aria-label="Parent tags">
            {parents.map((p, i) => (
                <React.Fragment key={p.id}>
                    {i > 0 ? <span className="refract-tr-lineage-sep" aria-hidden="true" /> : null}
                    <TagLink
                        tag={p}
                        linkType="details"
                        hoverPlacement="bottom"
                        showHierarchyIcon={p.parent_count !== 0}
                        hierarchyTooltipID="tag_parent_tooltip"
                    />
                </React.Fragment>
            ))}
            <LineageStep />
        </nav>
    );
};
