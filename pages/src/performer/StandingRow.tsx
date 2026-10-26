import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRatingKeybinds } from "../keybinds";
import { stashComponent, warnOnce } from "../plugin-api";
import { canUpdatePerformer, usePerformerUpdate, useRatingSystemOptions } from "../stash-service";
import { careerRange, ratingDisplay, tierFor } from "./format";
import { useRank } from "./useRank";
import type { PerformerData } from "./types";

/*
   What she is in this library, in the figures the page states nowhere
   else: the rank (otherwise inside a plugin's badge) and the career
   (otherwise a detail row). Stated once, in words, at the top of the
   record.

   The scene count is not one of them. The Scenes tab directly below
   already carries it, so the header said the same number twice ("2274"
   over a "Scenes 2.3K" tab), and on a new performer it said "Scenes 0"
   in a headline face. Dropped on the user's ruling of 2026-10-26; the
   tab is where the count lives.
*/
export const StandingRow: React.FC<{ performer: PerformerData }> = ({ performer }) => {
    const rank = useRank(performer.rating100);
    const career = careerRange(performer.career_start, performer.career_end);

    const cells: Array<{ label: string; value: string; tail?: string }> = [];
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

/*
   The rating, as the scene page states it: one chip that names the tier
   and the score, and opens the stars.

   The stars used to be on screen all the time, and on a phone that was a
   full-width row of five 44px stars with Advanced Rating's button on a
   row of its own under them: two rows and a stray pill for one figure.
   The chip says the same figure in one pill, the tier colours it (the
   theme's one loud idea, P3), and the stars are one tap away.

   The group itself is untouched. `QualityGroup` is still the one static
   child that plugins append to, so Advanced Rating keeps its anchor and
   its button, which now sits beside the chip at the chip's height. Only
   Stash's own rating control inside the group is hidden while the chip
   is closed (pages.css), never the plugins' nodes.

   Escape closes it, and so does a press anywhere outside it, the way the
   More menu closes. The rating keys keep working with it closed.
*/
export const RatingControl: React.FC<{ performer: PerformerData; active?: boolean }> = ({
    performer,
    active = true,
}) => {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);
    const chip = useRef<HTMLButtonElement>(null);
    const opts = useRatingSystemOptions();
    const starsMode = opts.type !== "decimal";

    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e: MouseEvent) => {
            const t = e.target as Node | null;
            if (t && box.current && box.current.contains(t)) return;
            setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape" && e.key !== "Esc") return;
            /* Only when the key is ours: Escape elsewhere on the page is
               the hand-over's "go back", and it must still reach it. */
            const t = e.target as Node | null;
            if (!(t && box.current && box.current.contains(t))) return;
            e.preventDefault();
            e.stopPropagation();
            setOpen(false);
            try {
                if (chip.current) chip.current.focus();
            } catch {
                /* ignore */
            }
        };
        document.addEventListener("mousedown", onDown, true);
        document.addEventListener("keydown", onKey, true);
        return () => {
            document.removeEventListener("mousedown", onDown, true);
            document.removeEventListener("keydown", onKey, true);
        };
    }, [open]);

    /* A standby band closes its drawer, so the page comes back the way it
       reads at rest. */
    useEffect(() => {
        if (!active) setOpen(false);
    }, [active]);

    const r = performer.rating100;
    const rated = typeof r === "number" && r > 0;
    const tier = rated ? tierFor(r) : undefined;
    const value = rated ? ratingDisplay(r as number, starsMode) : "";
    const outOf = starsMode ? " of 5" : " of 10";
    const label = rated
        ? "Rated " + value + outOf + (tier ? ", " + tier : "") + ". Change rating"
        : "Not rated. Rate this performer";

    return (
        <div className={"refract-pr-rating" + (open ? " is-open" : "")} ref={box}>
            <button
                type="button"
                ref={chip}
                className="st-tier-chip refract-pr-tier-chip"
                aria-expanded={open}
                aria-label={label}
                title={label}
                data-tier={tier || ""}
                data-rated={rated ? "1" : "0"}
                onClick={() => setOpen((o) => !o)}
            >
                <span className="st-tier-name">{rated ? tier || "Rated" : "Rate"}</span>
                <span className="st-tier-value" hidden={!value}>
                    {value}
                </span>
            </button>
            <QualityGroup performer={performer} active={active} />
        </div>
    );
};
