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
import { LESS_LABEL, MORE_LABEL } from "./types";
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

   Here the question is asked in a layout effect, because this component
   IS the render: there is nothing to wait for. The measure pass lays
   every chip out, reads the row each one landed on, and commits the
   count before the browser paints.

   It is asked AGAIN whenever any of its inputs move, and that took two
   goes. The first draft attached a ResizeObserver to the scrollport in a
   passive effect with an empty dependency list. Measured with the
   constructor instrumented, that effect ran exactly once, 2,461ms in,
   found the row but NOT a scrollport, and returned without observing
   anything: `.tab-content` is not yet a bounded, scrolling box at the
   moment React flushes the first commit's passive effects, and an empty
   dependency list never asks again. So the fold was taken once and never
   re-taken, and opening the star rating from the tier chip, which takes
   the scrollport from 666px to 397px, left 21 chips in place and pushed
   the credit row 236px below the panel.

   The regression lane's rule for the patched panel applies here: an
   unmeasurable pane is not an answer, it is a reason to ask again, and
   the correction has to work in both directions. So:

   - the observer is attached from the MEASURE path, not from a one-shot
     effect, so a scrollport that appears late is picked up;
   - what is observed is every element the answer depends on, not just
     the scrollport: the port's own box, and every sibling of the tag
     section in the column. "Read more" does not resize the scrollport
     at all, it grows a sibling above the row, which is why a port-only
     observer would still have missed it;
   - and the column's child LIST is watched too, because the reserve can
     change without anything resizing: turning "Scene metadata" off
     removes the record from the column rather than shrinking it, and a
     size-only observer reads that as nothing happening. Measured before
     this line went in: the fold correctly re-budgeted from 21 chips to
     24 when the record left, and then stayed at 24 when it came back;
   - the answer is compared against a SIGNATURE of the four inputs, the
     port width, the port height, the row's top inside the port and the
     reserve below it, so an observer fire that changes nothing costs
     one rect read;
   - none of those four inputs moves when the fold moves, so the loop
     cannot feed itself: changing the chip count changes the row's
     height, and the row's height is not an input;
   - an unmeasurable pane places the documented fallback of eight,
     records NO signature, and schedules another ask on the next frame,
     up to a bounded number of tries.
*/

/* Kept from refract.js so the two panels fold identically. */
const LEAD_FALLBACK = 8;
const MIN_ROWS = 2;
const TAIL_RESERVE = 32;

/* How many frames to keep asking while the pane reports no geometry.
   Measured: the pane became measurable on the first retry on every cold
   load of 103836 and 32880, and the ceiling is only here so a tab that
   is never shown stops asking. */
const UNMEASURABLE_RETRIES = 40;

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
    /* The geometry the last answer was given for. Empty means no answer
       has been recorded, which is what an unmeasurable pane leaves. */
    const geometryFor = useRef<string>("");
    const observerRef = useRef<ResizeObserver | null>(null);
    const childrenRef = useRef<MutationObserver | null>(null);
    const observedRef = useRef<Element[]>([]);
    const retriesRef = useRef<number>(0);
    const rafRef = useRef<number>(0);
    const observerRafRef = useRef<number>(0);
    const aliveRef = useRef<boolean>(true);

    const signature = useMemo(() => sorted.map((t) => t.id).join(","), [sorted]);

    /* A new tag set invalidates the answer. */
    useEffect(() => {
        if (measuredFor.current !== signature) setLeadCount(null);
    }, [signature]);

    /* Nothing may outlive the component. */
    useEffect(
        () => () => {
            aliveRef.current = false;
            if (observerRef.current) observerRef.current.disconnect();
            if (childrenRef.current) childrenRef.current.disconnect();
            if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
            if (observerRafRef.current) {
                window.cancelAnimationFrame(observerRafRef.current);
            }
        },
        []
    );

    const reask = useCallback(() => {
        measuredFor.current = "";
        geometryFor.current = "";
        setLeadCount(null);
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
        /* Attached here rather than in a one-shot effect: at the moment
           React flushes the first commit's passive effects there is no
           scrollport to find, and an effect with an empty dependency
           list never looks again. */
        attachObservers(row, port, observerRef, childrenRef, observedRef, () => {
            /* Deferred to the next frame, and not for tidiness: the
               re-measure changes the row's height, the row is a sibling
               of things the credit slot's own observer watches, and doing
               that work inside the delivery raised two "ResizeObserver
               loop completed with undelivered notifications" per load.
               Measured before this line: 4 uncaught errors against the
               patched panel's 2. After: 2 and 2. */
            if (observerRafRef.current) return;
            observerRafRef.current = window.requestAnimationFrame(() => {
                observerRafRef.current = 0;
                if (!aliveRef.current) return;
                const now = geometrySignature(row, scrollPortOf(row));
                if (!now || now === geometryFor.current) return;
                reask();
            });
        });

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
        if (!port || !port.clientHeight || !chipHeight || available <= 0) {
            /* No geometry to work from: the tab has never been shown, or
               the panel is not laid out. Eight is the documented
               fallback, and NO signature is recorded, so this is a
               placement rather than an answer. Ask again on the next
               frame; the observers alone are not enough, because a pane
               that is not yet a scrollport has nothing to observe. */
            setLeadCount(Math.min(LEAD_FALLBACK, chips.length));
            if (retriesRef.current < UNMEASURABLE_RETRIES) {
                retriesRef.current += 1;
                rafRef.current = window.requestAnimationFrame(() => {
                    rafRef.current = 0;
                    reask();
                });
            }
            return;
        }
        retriesRef.current = 0;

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
        geometryFor.current = geometrySignature(row, port) || "";
        setLeadCount(Math.max(1, fit));
    }, [leadCount, signature, reask]);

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
                {sorted.length === 1 ? "Tag" : "Tags"}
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
                        {expanded ? LESS_LABEL : rest.length + " " + MORE_LABEL.toLowerCase()}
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

/*
   The four numbers the answer depends on, as one string.

   Port width and height, the row's top inside the port, and the reserve
   below it. None of them moves when the fold moves, which is what makes
   an observer that re-asks on a change loop-free: the fold changes the
   ROW's height, and the row's height is not in here.
*/
function geometrySignature(row: HTMLElement, port: HTMLElement | null): string {
    if (!port || !port.clientHeight) return "";
    const rowTop = Math.round(
        row.getBoundingClientRect().top - port.getBoundingClientRect().top
    );
    return (
        port.clientWidth +
        "x" +
        port.clientHeight +
        "@" +
        rowTop +
        "+" +
        Math.round(reservedBelow(row))
    );
}

/*
   Observe everything the answer depends on.

   The scrollport, because the star rating and a width change resize it;
   and every sibling of the tag section in the column, because "Read
   more" does not touch the scrollport at all, it grows the description
   above the row. Re-attached from the measure path, so a scrollport that
   only becomes one later is picked up, and idempotent: the same set of
   elements re-observed is a no-op.
*/
function attachObservers(
    row: HTMLElement,
    port: HTMLElement | null,
    observerRef: React.MutableRefObject<ResizeObserver | null>,
    childrenRef: React.MutableRefObject<MutationObserver | null>,
    observedRef: React.MutableRefObject<Element[]>,
    onChange: () => void
): void {
    const section = row.parentElement;
    const column = section && section.parentElement;

    /* The reserve changes when a sibling arrives or leaves, and neither
       is a resize of anything that is being watched. One observer on the
       column's child list, attached once. */
    if (column && !childrenRef.current && typeof MutationObserver !== "undefined") {
        const mo = new MutationObserver(onChange);
        mo.observe(column, { childList: true });
        childrenRef.current = mo;
    }

    if (typeof ResizeObserver === "undefined") return;
    const want: Element[] = [];
    if (port) want.push(port);
    if (column) {
        for (const child of Array.prototype.slice.call(
            column.children
        ) as Element[]) {
            if (child !== section) want.push(child);
        }
    }
    if (!want.length) return;
    const same =
        observedRef.current.length === want.length &&
        want.every((el, i) => observedRef.current[i] === el);
    if (same && observerRef.current) return;
    if (observerRef.current) observerRef.current.disconnect();
    const ro = new ResizeObserver(onChange);
    for (const el of want) ro.observe(el);
    observerRef.current = ro;
    observedRef.current = want;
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
