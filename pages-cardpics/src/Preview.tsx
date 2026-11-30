import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Crop } from "./contract";
import { cropBackground } from "./geometry";
import { backZones, cloneCard, fitLayer, type CardClone, type Zone } from "./measure";

/*
   The card as it will look: a copy of this page's own card, with the
   picture replaced by the crop as it stands. Rebuilt when the side
   changes; only the crop layer's background moves with the frame, so a
   drag repaints one element.

   On a phone the sheet has no room for it, but the back's covered areas
   are still measured off this copy, so it is built there too and kept off
   screen.
*/

interface Props {
    side: "front" | "back";
    pid: string;
    url: string | null;
    crop: Crop | null;
    width: number;
    offscreen: boolean;
    onBackZones: (z: Zone[]) => void;
}

export const Preview: React.FC<Props> = ({ side, pid, url, crop, width, offscreen, onBackZones }) => {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const cloneRef = useRef<CardClone | null>(null);
    const zonesCb = useRef(onBackZones);
    zonesCb.current = onBackZones;
    /* Bumped when the back is taken off the copy from outside: refract.js
       drops every built back once it learns the library has no category
       ratings (the dossier was its optimistic first answer), and a sheet
       opened before that answer would otherwise keep a blank card. */
    const [gen, setGen] = useState(0);

    useLayoutEffect(() => {
        const host = hostRef.current;
        if (!host) return;
        const c = cloneCard(side, pid);
        cloneRef.current = c;
        host.textContent = "";
        if (!c) return;
        const k = width / c.width;
        host.style.height = c.height * k + "px";
        c.root.style.transform = `scale(${k})`;
        host.appendChild(c.root);
        fitLayer(c);
        let stop = false;
        let mo: MutationObserver | null = null;
        const timers: number[] = [];
        if (side === "back") {
            /* The back paints twice: at once from what the card knows, and
               again when its query lands with the tray and the stats. */
            const measure = () => {
                if (stop) return;
                if (c.back && !c.card.contains(c.back)) {
                    stop = true;
                    setGen((g) => g + 1);
                    return;
                }
                fitLayer(c);
                zonesCb.current(backZones(c.back));
            };
            measure();
            [120, 400, 900, 1800].forEach((ms) => timers.push(window.setTimeout(measure, ms)));
            if (c.back && typeof MutationObserver !== "undefined") {
                mo = new MutationObserver(() => window.requestAnimationFrame(measure));
                mo.observe(c.card, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "data-rating-mode"] });
            }
        }
        return () => {
            stop = true;
            timers.forEach((t) => window.clearTimeout(t));
            if (mo) mo.disconnect();
            host.textContent = "";
            cloneRef.current = null;
        };
    }, [side, pid, width, gen]);

    useEffect(() => {
        const c = cloneRef.current;
        if (!c) return;
        const s = c.layer.style;
        if (!url || !crop) {
            s.backgroundImage = "";
            return;
        }
        const bg = cropBackground(crop);
        s.backgroundImage = `url("${url.replace(/"/g, "%22")}")`;
        s.backgroundSize = bg.size;
        s.backgroundPosition = bg.position;
    });

    return (
        <div
            className={"refract-cp-preview" + (offscreen ? " is-offscreen" : "")}
            style={{ width }}
            ref={hostRef}
            aria-hidden="true"
        />
    );
};
