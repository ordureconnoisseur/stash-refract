import React, { useCallback } from "react";
import { useRatingKeybinds } from "../keybinds";
import { stashComponent, warnOnce } from "../plugin-api";
import { canUpdatePerformer, usePerformerUpdate } from "../stash-service";
import { careerRange } from "./format";
import { useRank } from "./useRank";
import type { PerformerData } from "./types";

/*
   What she is in this library: three figures, none of which exists as a
   single element anywhere else on the page. The scene count lives on a
   tab, the rank inside a plugin's badge, the career in a detail row.
   Stated once, in words, at the top of the record.
*/
export const StandingRow: React.FC<{ performer: PerformerData }> = ({ performer }) => {
    const rank = useRank(performer.rating100);
    const career = careerRange(performer.career_start, performer.career_end);
    const scenes = performer.scene_count;

    const cells: Array<{ label: string; value: string; tail?: string }> = [];
    if (scenes != null) cells.push({ label: "Scenes", value: String(scenes) });
    if (rank) {
        cells.push({
            label: "Ranking",
            value: String(rank.position),
            tail: rank.of ? "of " + rank.of.toLocaleString() : undefined,
        });
    }
    if (career) {
        const parts = career.split(" to ");
        cells.push({ label: "Active", value: parts[0], tail: parts[1] ? "to " + parts[1] : undefined });
    }

    if (!cells.length) return null;

    return (
        <div className="refract-pr-standing">
            {cells.map((c) => (
                <div className="refract-pr-standing-cell" key={c.label}>
                    <span className="refract-pr-standing-label">{c.label}</span>
                    <span className="refract-pr-standing-value">
                        {c.value}
                        {c.tail ? (
                            <span className="refract-pr-standing-tail"> {c.tail}</span>
                        ) : null}
                    </span>
                </div>
            ))}
        </div>
    );
};

/*
   The rating control, in a wrapper whose React children never change.

   That is a contract, not an implementation detail. Advanced Rating
   appends its trigger inside this div with insertAdjacentElement, and
   Ascension appends its rank badge after it; a React tree that
   reconciled past those nodes would destroy them, which is exactly the
   failure the patched band met when it re-parented this group and lost
   the whole control on Edit then Cancel. One static child, forever.

   "Forever" now includes a hand-over: the band stays mounted and hidden
   while Stash's page is up, so this div and everything appended to it
   outlive Edit, Save and the More actions door. `active` is the one
   thing that stands down while it is hidden, because a keybind is
   global and Stash's page is binding the same key for itself.
*/
export const QualityGroup: React.FC<{ performer: PerformerData; active?: boolean }> = ({
    performer,
    active = true,
}) => {
    const RatingSystem = stashComponent<{
        value: number | null | undefined;
        onSetRating?: (value: number | null) => void;
        clickToRate?: boolean;
        withoutContext?: boolean;
        disabled?: boolean;
    }>("RatingSystem");

    const [updatePerformer] = usePerformerUpdate();
    const setRating = useCallback(
        (value: number | null) => {
            if (!canUpdatePerformer) return;
            updatePerformer({
                variables: { input: { id: performer.id, rating100: value } },
            }).catch((e) => warnOnce("could not set rating", e));
        },
        [performer.id, updatePerformer]
    );

    useRatingKeybinds(setRating, active);

    if (!RatingSystem) return null;

    return (
        <div className="quality-group">
            <RatingSystem
                value={performer.rating100}
                onSetRating={setRating}
                clickToRate
                withoutContext
                disabled={!canUpdatePerformer}
            />
        </div>
    );
};
