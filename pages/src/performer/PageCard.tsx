import React, { useEffect, useRef, useState } from "react";
import { stashComponent } from "../plugin-api";
import type { PerformerData } from "./types";

/*
   The header card IS the grid card.

   Rather than drawing a look-alike, the band renders Stash's own
   PerformerCard from the component registry. Everything the theme and
   the customiser do to a performer card then applies here unchanged and
   by construction: the tier frame, the playing-card layout, the neon
   stat strip, every refract-pc-hide-* body class, the tilt, the flip,
   and any third-party patch on PerformerCard or its five sub-points.
   There is no second implementation to keep in step, which is the whole
   argument for owning the page rather than patching it.

   The one thing this costs, recorded rather than hidden: PerformerCard
   wraps itself in a GridCard whose surface links to /performers/:id, so
   on the performer page the card is a self-link, and clicking the
   portrait no longer opens Stash's lightbox. The band offers the picture
   another way instead.

   cardWidth is measured from the slot rather than assumed, because the
   slot is a grid track that changes at every breakpoint and GridCard
   takes a number, not a length.
*/
export const PageCard: React.FC<{ performer: PerformerData }> = ({ performer }) => {
    const slotRef = useRef<HTMLDivElement | null>(null);
    const [width, setWidth] = useState<number | undefined>(undefined);

    useEffect(() => {
        const el = slotRef.current;
        if (!el) return undefined;
        const measure = () => {
            const w = Math.round(el.getBoundingClientRect().width);
            if (w > 0) setWidth((prev) => (prev === w ? prev : w));
        };
        measure();
        if (typeof ResizeObserver === "undefined") return undefined;
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const Card = stashComponent<{ performer: PerformerData; cardWidth?: number }>(
        "PerformerCard"
    );

    return (
        <div className="refract-pr-card" ref={slotRef}>
            {Card ? <Card performer={performer} cardWidth={width} /> : null}
        </div>
    );
};
