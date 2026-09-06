import React, { useLayoutEffect, useRef, useState } from "react";

/*
   Aliases as chips with a budget.

   A list of unknown length needs one (DESIGN_SYSTEM 6.4: free user text
   never sets a surface's height). The run is clipped to one chip row and
   an "all N" control un-clips it. The control only appears when there is
   something clipped, which is measured rather than guessed from a count:
   six short aliases fit on one row at 1600 and do not at 807.
*/
export const AliasChips: React.FC<{ aliases: string[] }> = ({ aliases }) => {
    const [open, setOpen] = useState(false);
    const [clipped, setClipped] = useState(false);
    const listRef = useRef<HTMLDivElement | null>(null);

    useLayoutEffect(() => {
        const el = listRef.current;
        if (!el) return undefined;
        const measure = () => {
            /* scrollHeight against clientHeight is the honest question:
               is there a second row inside the one-row window. */
            setClipped(el.scrollHeight - el.clientHeight > 1);
        };
        measure();
        if (typeof ResizeObserver === "undefined") return undefined;
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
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
                >
                    {open ? "fewer" : "all " + aliases.length}
                </button>
            )}
        </div>
    );
};
