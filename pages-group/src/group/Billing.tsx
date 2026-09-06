import React, { useCallback } from "react";
import { useRatingKeybinds } from "../keybinds";
import { stashComponent, warnOnce } from "../plugin-api";
import { canUpdateGroup, useGroupUpdate } from "../stash-service";
import { counted, num, releaseDate, runningTime } from "./format";
import type { GroupData } from "./types";

/*
   The billing line.

   A film states four things before anything else: how much of it there
   is, how long it runs, when it came out, and how it was rated. Stash
   has all four and prints three of them as rows of a table where
   "Duration" carries exactly the weight of "Director", which is a table
   with no hierarchy rather than a page with a headline.

   So the four figures come out of the table and are stated once, in
   words, at the top of the record. Everything that is a NAME (studio,
   director, the containing group) stays in the read-out grid below,
   because a name is read by scanning a column and a figure is read at a
   glance.

   The recursive counts are the group-specific part. `scene_count` is
   this group's own; `scene_count_all` is the same count at depth -1,
   across every sub-group. When they differ the cell says both, because
   the difference is the whole meaning of a box set and it appears
   nowhere else on the page: Stash's tab badge shows only the shallow
   number.
*/
export const StandingRow: React.FC<{ group: GroupData }> = ({ group }) => {
    const cells: Array<{ label: string; value: string; tail?: string; title?: string }> = [];

    const scenes = counted(group.scene_count);
    const scenesAll = counted(group.scene_count_all);
    if (group.scene_count != null) {
        cells.push({
            label: "Scenes",
            value: num(scenes),
            tail: scenesAll > scenes ? "of " + num(scenesAll) + " including sub-groups" : undefined,
        });
    }

    const run = runningTime(group.duration);
    if (run) {
        cells.push({ label: "Running time", value: run.short, title: run.exact });
    }

    const date = releaseDate(group.date);
    if (date) {
        cells.push({ label: "Released", value: date.short, title: date.full });
    }

    const subs = counted(group.sub_group_count);
    const subsAll = counted(group.sub_group_count_all);
    if (subs) {
        cells.push({
            /* Stash calls these sub-groups, on the tab and in its own
               Add and Remove actions, so this page calls them that too.
               One vocabulary per page (DESIGN_SYSTEM 6.21). */
            label: "Sub-groups",
            value: num(subs),
            tail: subsAll > subs ? "of " + num(subsAll) + " including nested" : undefined,
        });
    }

    if (!cells.length) return null;

    return (
        <div className="refract-gr-standing">
            {cells.map((c) => (
                <div className="refract-gr-standing-cell" key={c.label}>
                    <span className="refract-gr-standing-label">{c.label}</span>
                    <span className="refract-gr-standing-value" title={c.title}>
                        {c.value}
                        {c.tail ? (
                            <span className="refract-gr-standing-tail"> {c.tail}</span>
                        ) : null}
                    </span>
                </div>
            ))}
        </div>
    );
};

/*
   The rating control, in a wrapper whose React children never change.

   That is a contract, not an implementation detail, and it is the same
   one the owned performer page states: third parties append siblings
   inside `.quality-group` with plain DOM calls, and a React tree that
   reconciled past them would destroy them. One static child, forever.
*/
export const QualityGroup: React.FC<{ group: GroupData }> = ({ group }) => {
    const RatingSystem = stashComponent<{
        value: number | null | undefined;
        onSetRating?: (value: number | null) => void;
        clickToRate?: boolean;
        withoutContext?: boolean;
        disabled?: boolean;
    }>("RatingSystem");

    const [updateGroup] = useGroupUpdate();
    const setRating = useCallback(
        (value: number | null) => {
            if (!canUpdateGroup) return;
            updateGroup({
                variables: { input: { id: group.id, rating100: value } },
            }).catch((e) => warnOnce("could not set rating", e));
        },
        [group.id, updateGroup]
    );

    useRatingKeybinds(setRating);

    if (!RatingSystem) return null;

    return (
        <div className="quality-group">
            <RatingSystem
                value={group.rating100}
                onSetRating={setRating}
                clickToRate
                withoutContext
                disabled={!canUpdateGroup}
            />
        </div>
    );
};
