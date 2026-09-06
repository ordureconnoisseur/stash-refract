import React, { useState } from "react";
import { num } from "./format";
import { RouteLink } from "./RouteLink";
import { useRankedChildren } from "./useChildCounts";
import type { StudioData } from "./types";

/*
   The network, ranked, in the slot the performer band gives a body.

   A studio page never says what is under it. Stash puts the subsidiaries
   behind the last tab and the header does not mention they exist, so a
   network reads as an empty studio: measured, Brazzers' own header
   occupied the leftmost 450px of 1,546 and said nothing about the 21
   sites holding 963 scenes.

   The geometry is the performer read-out grid's, deliberately: six
   tracks, a 1px gap letting the plate through as hairlines, one rim at
   `--radius`, a name over a count in each cell. Two entity pages that
   look like one page is the point of owning them.

   Ranked by what each site holds, never alphabetically. Capped at
   twelve, with the rest one click away, because the cap is a budget and
   a budget without a way past it loses access (P6). The counts arrive
   from one query; until they do the grid keeps Stash's order and simply
   has no numbers, rather than re-sorting itself under the reader.
*/

const CAP = 12;

export const KinGrid: React.FC<{ studio: StudioData }> = ({ studio }) => {
    const [open, setOpen] = useState(false);
    const kin = useRankedChildren(studio);

    if (!kin.length) return null;

    const shown = open ? kin : kin.slice(0, CAP);

    return (
        <div className={"refract-sr-kin" + (open ? " is-open" : "")}>
            <div className="refract-sr-kin-head">
                <span className="refract-sr-kin-label">
                    The network, by what each site holds
                </span>
                {kin.length > CAP ? (
                    <button
                        type="button"
                        className="refract-sr-kin-more"
                        aria-expanded={open}
                        onClick={() => setOpen(!open)}
                    >
                        {open ? "Show the top " + CAP : "All " + num(kin.length) + " sites"}
                    </button>
                ) : null}
            </div>
            <div className="refract-sr-kin-grid">
                {shown.map((k) => (
                    <RouteLink
                        className="refract-sr-kin-cell"
                        key={k.id}
                        to={"/studios/" + k.id}
                    >
                        <span className="refract-sr-kin-name">{k.name}</span>
                        {/* Resolving is not absent (6.22 rule 2): the cell
                            keeps its height and simply has no number yet,
                            rather than printing a placeholder that would
                            then have to be unprinted. */}
                        <span className="refract-sr-kin-count">
                            {k.count === null ? "" : num(k.count)}
                        </span>
                    </RouteLink>
                ))}
            </div>
        </div>
    );
};
