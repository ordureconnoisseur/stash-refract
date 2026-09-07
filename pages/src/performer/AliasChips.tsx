import React, { useLayoutEffect, useRef, useState } from "react";
import { observeDeferred } from "../deferredResize";

/*
   Aliases as chips with a budget.

   A list of unknown length needs one (DESIGN_SYSTEM 6.4: free user text
   never sets a surface's height). The run is clipped to one chip row and
   a control un-clips it. The control only appears when there is
   something clipped, which is measured rather than guessed from a count:
   six short aliases fit on one row at 1600 and do not at 807.

   Its two labels are a pair, in the same voice and the same grammar:
   "Show all 6" and "Show fewer". The first build said "all 6" and
   "fewer", which is a quantity against a comparative and reads as two
   different controls. It carries `aria-expanded`, because the thing it
   expands is the row beside it and a reader who cannot see the row has
   nothing else to go on. Its box takes the 44px floor with every other
   control on the page below 820 (10.3); it measured 33 x 22 at 390.
*/
export const AliasChips: React.FC<{ aliases: string[] }> = ({ aliases }) => {
    const [open, setOpen] = useState(false);
    const [clipped, setClipped] = useState(false);
    const listRef = useRef<HTMLDivElement | null>(null);

    useLayoutEffect(() => {
        const el = listRef.current;
        if (!el) return undefined;
        /* scrollHeight against clientHeight is the honest question: is
           there a second row inside the one-row window. The functional
           form is deliberate: React bails out of the re-render when the
           answer has not changed, so a delivery that says nothing new
           costs nothing. */
        const measure = () => {
            const next = el.scrollHeight - el.clientHeight > 1;
            setClipped((prev) => (prev === next ? prev : next));
        };
        measure();
        /* The observed box is the box the answer changes, so measuring
           inside the delivery is what produced the uncaught
           "ResizeObserver loop completed with undelivered
           notifications" on every load of a performer whose alias row
           clips. See deferredResize.ts. */
        return observeDeferred(el, measure);
    }, [aliases, open]);

    if (!aliases.length) return null;

    return (
        <div className={"refract-pr-alias" + (open ? " is-open" : "")}>
            <div className="refract-pr-alias-list" ref={listRef}>
                {aliases.map((a) => (
                    <span className="refract-pr-alias-chip" key={a}>
                        {a}
                    </span>
                ))}
            </div>
            {(clipped || open) && (
                <button
                    type="button"
                    className="refract-pr-alias-more"
                    onClick={() => setOpen(!open)}
                    aria-expanded={open}
                >
                    {open ? "Show fewer" : "Show all " + aliases.length}
                </button>
            )}
        </div>
    );
};
