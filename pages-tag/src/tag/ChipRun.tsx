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
        /* Deferred out of the observation cycle, which is the scene
           panel's own cure for the same fault (`DetailsPanel.tsx`, the
           tag fold and the description there). Answering inside the
           delivery mounts or unmounts the reveal, which resizes the run
           this observer is watching and the two runs and the description
           beside it, and Chrome reports that as "ResizeObserver loop
           completed with undelivered notifications" on the window's
           `error` event. Measured on tag 3, three cold runs each way:
           two of those per resize from 390 to 1600 and one back, against
           zero on a direct load at either size and zero on the theme's
           own page. A frame later the read is the same read and nothing
           is still inside the cycle. */
        let pending = 0;
        const later = () => {
            if (pending) return;
            pending = window.requestAnimationFrame(() => {
                pending = 0;
                measure();
            });
        };
        const ro = new ResizeObserver(later);
        ro.observe(el);
        return () => {
            ro.disconnect();
            if (pending) window.cancelAnimationFrame(pending);
        };
    }, [count, open]);

    /*
       Tab into the part the budget hides, and the run opens.

       Every chip stays in the tab order while the list is clipped with
       `overflow: hidden`, and Chrome scrolls a hidden overflow container
       to reveal a focused descendant. Measured on tag 44 (140 sub-tags,
       four rows drawn): the 56th Tab left the list at scrollTop 0 and the
       57th took it to 74, which moved the first chip from y 232.3 to
       159.3, above the clip edge. There is no scrollbar, no wheel target
       and no way back to rows one and two except more Tab presses, and
       the control underneath still read "Show all 140 sub-tags" while the
       run was already showing a different four rows.

       Opening is the friendlier of the two answers the review named, and
       it is what the reveal is for: taking the chips out of the tab order
       instead would keep the run tidy by making 84 links unreachable by
       keyboard, which is P6 pointing the other way.

       `scrollTop` IS the test, rather than the focused element's
       geometry. By the time a focus handler runs, Chrome has already
       scrolled and the element measures inside the clip, so its rect
       cannot tell a chip in row four from a chip in row nine; a non-zero
       scrollTop on a container the user cannot scroll can only mean focus
       went past the budget. Resetting it to 0 after opening puts the run
       back at its first row, so nothing has moved under the eye except
       the run growing. */
    const onListFocus = (e: React.FocusEvent<HTMLDivElement>) => {
        const el = listRef.current;
        if (!el || open || !el.contains(e.target as Node)) return;
        if (el.scrollTop > 0) {
            setOpen(true);
            el.scrollTop = 0;
        }
    };

    if (!count) return null;

    return (
        <div className={className + " refract-tr-run" + (open ? " is-open" : "")}>
            {label ? <span className="refract-tr-label">{label}</span> : null}
            <div
                className="refract-tr-run-list"
                data-budget={budget}
                ref={listRef}
                onFocus={onListFocus}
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
