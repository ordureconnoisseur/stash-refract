import React, { useLayoutEffect, useRef, useState } from "react";

/*
   A run of chips with a budget, and a way past it.

   A relation list is not user-entered text, so DESIGN_SYSTEM 6.4 does
   not name it, but it fails in exactly the same way and worse: measured
   on tag 2629, the Scene Descriptor axis, its 1,328 sub-tag chips render
   4,731px tall and put the tab strip at y=4,998, so a 1000px window
   shows the first 19% of the page and nothing below the chips is
   reachable without scrolling past all of them. The theme caps that row
   at four rows; this reproduces the cap and the disclosure.

   Overflow is MEASURED rather than counted, because whether a run
   overflows depends on chip width and viewport, not on how many chips
   there are: measured on tag 67, its 22 chips run 110px against a 140px
   budget and want no control at all. `scrollHeight` against
   `clientHeight` is the honest question, and the 12px slack stops a run
   that spills by a hair from buying a control that hides nothing.
*/
export const ChipRun: React.FC<{
    /* The eyebrow above the run, or nothing for a run that needs no
       label because the chips say what they are (the aliases). */
    label?: string;
    className: string;
    /* Written on the wrapper so the stylesheet can give each run its own
       budget without this component knowing any lengths. */
    budget: "row" | "rows";
    count: number;
    /* "Show all 1,328 sub-tags", "Show all 6 aliases": the verb first,
       then what is behind the control, because a bare "more" says
       nothing about the cost and a bare count is not a control. It pairs
       with the fixed "Show fewer" below, so the two halves read as one
       control rather than as a quantity and a verb. */
    moreLabel: (count: number) => string;
    children?: React.ReactNode;
}> = ({ label, className, budget, count, moreLabel, children }) => {
    const [open, setOpen] = useState(false);
    const [clipped, setClipped] = useState(false);
    const listRef = useRef<HTMLDivElement | null>(null);

    useLayoutEffect(() => {
        const el = listRef.current;
        if (!el) return undefined;
        const measure = () => {
            setClipped(el.scrollHeight - el.clientHeight > 12);
        };
        measure();
        if (typeof ResizeObserver === "undefined") return undefined;
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, [count, open]);

    if (!count) return null;

    return (
        <div className={className + " refract-tr-run" + (open ? " is-open" : "")}>
            {label ? <span className="refract-tr-label">{label}</span> : null}
            <div
                className="refract-tr-run-list"
                data-budget={budget}
                ref={listRef}
            >
                {children}
            </div>
            {clipped || open ? (
                <button
                    type="button"
                    className="refract-tr-reveal"
                    onClick={() => setOpen(!open)}
                    aria-expanded={open ? "true" : "false"}
                >
                    {open ? "Show fewer" : moreLabel(count)}
                </button>
            ) : null}
        </div>
    );
};

/* One number, one place. Stash abbreviates counters on request and this
   is not that setting: these are the figures inside a sentence, where a
   thousands separator is what makes 1328 readable. */
export function num(n: number): string {
    try {
        return Number(n).toLocaleString();
    } catch {
        return String(n);
    }
}
