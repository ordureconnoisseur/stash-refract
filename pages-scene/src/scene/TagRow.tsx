import React, {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { stashComponent } from "../plugin-api";
import { useTagCounts } from "./useTagCounts";
import type { SlimTag } from "./types";

/*
   The tags, and the fold.

   Two decisions the theme settled and this panel keeps. Tags are ordered
   RAREST FIRST, by how many scenes in the library carry them, because a
   tag on forty thousand scenes says nothing about this one; and the row
   folds to whatever fits, with the remainder set as running prose behind
   a disclosure rather than as a scrolling box, because a dense list
   behind an inner scrollbar while whitespace goes unused in the same
   column is P7's canonical failure.

   The fold has to answer one question: how many rows of chips fit
   between the top of the row and the bottom of the panel. On the patched
   panel that question was expensive and, until this morning, not
   deterministic. refract.js has to guess when React has finished, so it
   asked repeatedly on a 125ms interval for up to twenty-four ticks and
   compared a geometry signature each time; when the pane was not
   measurable it returned a budget of zero, which meant no fold at all
   and dumped 138 chips into a 568px scrollport; and because the budget
   was computed at whatever moment a pass happened to land, the same
   scene at the same width folded at 32 chips cold and 26 warm. Commit
   `6d3b135` fixed both with a documented fallback of eight and a
   bidirectional correction loop.

   Here the question is asked once, in a layout effect, because this
   component IS the render: there is nothing to wait for and no signature
   to compare. The measure pass lays every chip out, reads the row each
   one landed on, and commits the count before the browser paints. The
   fallback of eight survives for the case that has no geometry at all, a
   tab that has never been shown, and the answer is re-taken when the
   pane resizes and at no other time.
*/

/* Kept from refract.js so the two panels fold identically. */
const LEAD_FALLBACK = 8;
const MIN_ROWS = 2;
const TAIL_RESERVE = 32;

/* Advanced Rating stores its criteria as tags with a marker prefix. They
   are its readouts, not this scene's subject matter, so they are lifted
   out of the run and shown as plain values (the theme does the same). */
const CRITERION_RE = /^\s*(?:\[|\()?\s*(?:adv|rating|crit)[\s:_-]/i;

export const TagRow: React.FC<{ tags: SlimTag[] }> = ({ tags }) => {
    const TagLink = stashComponent<{ tag: SlimTag; linkType?: string }>("TagLink");

    const subject = useMemo(
        () => tags.filter((t) => !CRITERION_RE.test(t.name)),
        [tags]
    );
    const ids = useMemo(() => subject.map((t) => t.id), [subject]);
    const counts = useTagCounts(ids);

    /*
       Rarest first. A tag with no count yet sorts last rather than
       first, so an unanswered query never promotes an unknown to the
       lead row; ties break on name so the order is stable between
       loads rather than dependent on the order the server returned.
    */
    const sorted = useMemo(() => {
        const known = (t: SlimTag) =>
            typeof counts[t.id] === "number" ? counts[t.id] : Number.MAX_SAFE_INTEGER;
        return subject.slice().sort((a, b) => {
            const d = known(a) - known(b);
            if (d !== 0) return d;
            return a.name.localeCompare(b.name);
        });
    }, [subject, counts]);

    const [leadCount, setLeadCount] = useState<number | null>(null);
    const [expanded, setExpanded] = useState(false);
    const rowRef = useRef<HTMLDivElement | null>(null);
    const measuredFor = useRef<string>("");

    const signature = useMemo(() => sorted.map((t) => t.id).join(","), [sorted]);

    /* A new tag set or a new reserve invalidates the answer. */
    useEffect(() => {
        if (measuredFor.current !== signature) setLeadCount(null);
    }, [signature]);

    /* And so does a resize of the surface the answer was measured in. */
    useEffect(() => {
        const row = rowRef.current;
        if (!row || typeof ResizeObserver === "undefined") return undefined;
        const port = scrollPortOf(row);
        if (!port) return undefined;
        let last = port.clientWidth + "x" + port.clientHeight;
        const ro = new ResizeObserver(() => {
            const now = port.clientWidth + "x" + port.clientHeight;
            if (now === last) return;
            last = now;
            measuredFor.current = "";
            setLeadCount(null);
        });
        ro.observe(port);
        return () => ro.disconnect();
    }, []);

    useLayoutEffect(() => {
        if (leadCount !== null) return;
        const row = rowRef.current;
        if (!row) return;
        const chips = Array.prototype.slice.call(
            row.children
        ) as HTMLElement[];
        if (!chips.length) {
            measuredFor.current = signature;
            setLeadCount(0);
            return;
        }

        const port = scrollPortOf(row);
        const rowTop = row.getBoundingClientRect().top;
        const portBottom = port ? port.getBoundingClientRect().bottom : 0;
        /* Everything the panel still has to draw below this row, measured
           rather than guessed: the record, the custom fields and the
           credit row are each present on some scenes and absent on
           others, and a constant reserve is wrong on every scene it was
           not measured on. Their heights do not depend on the fold, so
           reading them during the measure pass is safe. */
        const available =
            portBottom - rowTop - reservedBelow(row) - TAIL_RESERVE;

        const first = chips[0].getBoundingClientRect();
        const chipHeight = first.height;
        if (!port || !chipHeight || available <= 0) {
            /* No geometry to work from: the tab has never been shown, or
               the panel is not laid out. Eight is the documented
               fallback, and the answer is re-taken the moment the pane
               reports a size. */
            setLeadCount(Math.min(LEAD_FALLBACK, chips.length));
            return;
        }

        /* Row gap, read rather than assumed: the sheet owns it and a
           constant here would go stale the first time it moved. */
        const styles = window.getComputedStyle(row);
        const gap = parseFloat(styles.rowGap || "0") || 0;
        const rows = Math.max(
            MIN_ROWS,
            Math.floor((available + gap) / (chipHeight + gap))
        );

        /* Which chips landed on a row inside the budget. Reading the row
           each chip actually wrapped onto is the only honest way to
           count: chip widths vary by a factor of four and adding up
           max-content widths is guessing with extra steps. */
        const tops: number[] = [];
        let fit = 0;
        for (const chip of chips) {
            const top = Math.round(chip.getBoundingClientRect().top - rowTop);
            let idx = tops.indexOf(top);
            if (idx < 0) {
                const near = tops.findIndex((t) => Math.abs(t - top) <= 2);
                if (near >= 0) idx = near;
                else {
                    tops.push(top);
                    idx = tops.length - 1;
                }
            }
            if (idx < rows) fit += 1;
            else break;
        }

        measuredFor.current = signature;
        setLeadCount(Math.max(1, fit));
    }, [leadCount, signature]);

    const toggle = useCallback(() => setExpanded((e) => !e), []);

    if (!sorted.length) return null;

    /* While measuring, every chip is in the lead row. That is the whole
       measurement, and a layout effect commits the answer before the
       browser paints, so it is never seen. */
    const lead = leadCount === null ? sorted : sorted.slice(0, leadCount);
    const rest = leadCount === null ? [] : sorted.slice(leadCount);

    return (
        <section className="refract-sp-tags">
            <h2 className="refract-sp-label">
                Tags
                <span className="refract-sp-count">{sorted.length}</span>
            </h2>
            <div className="refract-sp-tag-row" ref={rowRef}>
                {lead.map((tag) => (
                    <span className="refract-sp-tag" key={tag.id}>
                        {TagLink ? <TagLink tag={tag} linkType="scene" /> : tag.name}
                        {typeof counts[tag.id] === "number" ? (
                            <span className="refract-sp-tag-n">{counts[tag.id]}</span>
                        ) : null}
                    </span>
                ))}
            </div>
            {rest.length ? (
                <>
                    <button
                        type="button"
                        className="refract-sp-more"
                        aria-expanded={expanded}
                        onClick={toggle}
                    >
                        {expanded ? "Show fewer" : rest.length + " more"}
                    </button>
                    {expanded ? (
                        <p className="refract-sp-tag-run">
                            {rest.map((tag, i) => (
                                <React.Fragment key={tag.id}>
                                    {i > 0 ? ", " : null}
                                    {TagLink ? (
                                        <TagLink tag={tag} linkType="scene" />
                                    ) : (
                                        tag.name
                                    )}
                                </React.Fragment>
                            ))}
                        </p>
                    ) : null}
                </>
            ) : null}
        </section>
    );
};

/*
   How much room the rest of the panel still needs.

   The tag row is not the last thing in the column: the record, the
   custom fields and the credit row follow it, and on this panel the
   credit row is pinned to the foot. Summing the siblings that follow,
   plus the column gap before each, is the only reserve that is right on
   a scene with three performers and on one with none.
*/
function reservedBelow(row: HTMLElement): number {
    const section = row.parentElement;
    const column = section && section.parentElement;
    if (!section || !column) return 0;
    const gap = parseFloat(window.getComputedStyle(column).rowGap || "0") || 0;
    let total = 0;
    let node = section.nextElementSibling as HTMLElement | null;
    while (node) {
        total += node.offsetHeight + gap;
        node = node.nextElementSibling as HTMLElement | null;
    }
    return total;
}

/* The nearest ancestor that actually scrolls. The panel's scrollport is
   `.tab-content`, not the tab pane and not the window, and a budget
   measured against the wrong box is a budget measured against nothing.
   6.10's rule applies here too: ask the element, never the stylesheet. */
function scrollPortOf(el: HTMLElement): HTMLElement | null {
    let node: HTMLElement | null = el.parentElement;
    while (node && node !== document.body) {
        const style = window.getComputedStyle(node);
        const oy = style.overflowY;
        if ((oy === "auto" || oy === "scroll") && node.clientHeight > 0) return node;
        node = node.parentElement;
    }
    return null;
}
