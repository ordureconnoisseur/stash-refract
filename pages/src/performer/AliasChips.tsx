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
    /* The run's content, as a value. Band hands over a freshly filtered
       array on every render, so keyed on the array itself the measure
       below ran again (a forced style and layout, and a new observer
       whose first delivery measured once more) every time the page
       re-rendered for anything at all. Measured on a performer with
       aliases: two runs of this effect per visit where one says it all.
       The chips are the same chips when the names are the same names. */
    const aliasKey = aliases.join("\n");

    useLayoutEffect(() => {
        const el = listRef.current;
        const row = el ? el.parentElement : null;
        if (!el || !row) return undefined;
        /*
           The question has to be asked of the ROW, not of the window.

           `scrollHeight` against `clientHeight` is the honest question
           about the window the chips are in, and it was the wrong
           question, because the control that answers it stands in that
           window's row and takes width off it. Measured on 265 at 600:
           the run needs 473px and the row offers 511, so cold it fits on
           one line and no control is drawn; arriving from 390 the
           control was already up, the list got 511 less the control's 69
           and a gap, the run still wrapped, and the control therefore
           kept itself alive. Twenty pixels of band height that encode
           nothing, on the one width where the run is between the two
           answers.

           So the measure is the run's own single-line width against the
           row's content width, and the control can move neither. The
           chips do not shrink (`white-space: nowrap` and a flex item's
           default `min-width: auto`), so each one's box IS its natural
           width even while the run is wrapped.
        */
        const measure = () => {
            const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
            let needed = 0;
            for (let i = 0; i < el.children.length; i++) {
                needed += (el.children[i] as HTMLElement).getBoundingClientRect().width;
                if (i) needed += gap;
            }
            const rcs = getComputedStyle(row);
            const avail =
                row.getBoundingClientRect().width -
                (parseFloat(rcs.paddingLeft) || 0) -
                (parseFloat(rcs.paddingRight) || 0);
            const next = needed - avail > 1;
            /* The functional form is deliberate: React bails out of the
               re-render when the answer has not changed, so a delivery
               that says nothing new costs nothing. */
            setClipped((prev) => (prev === next ? prev : next));
        };
        measure();
        /* The ROW is what is observed now. Its width is the viewport's
           business and nothing this component renders can change it,
           which is the other half of breaking the loop. Measuring
           inside the delivery is what produced the uncaught
           "ResizeObserver loop completed with undelivered
           notifications" on every load of a performer whose alias row
           clips. See deferredResize.ts. */
        return observeDeferred(row, measure);
    }, [aliasKey, open]);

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
