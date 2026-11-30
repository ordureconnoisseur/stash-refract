import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Crop } from "./contract";
import { cropBackground } from "./geometry";
import { bridge } from "./api";
import { backZones, cloneCard, fitLayer, type CardClone, type Zone } from "./measure";
import { cssUrl } from "./picture";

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

/* The dossier back draws the picture twice, as the blurred wash behind
   everything and in the small portrait cell, and the crop goes to both;
   the gallery back and the front have the layer. */
function dossierPics(c: CardClone): HTMLElement[] {
    return c.back ? Array.from(c.back.querySelectorAll<HTMLElement>(".refract-back-photo, .refract-cb-portrait")) : [];
}

function cropSize(crop: Crop): { size: string; position: string } {
    const bg = cropBackground(crop);
    return { size: bg.size, position: bg.position };
}

function apply(c: CardClone, p: { image: string; size: string; position: string }): void {
    [c.layer, ...dossierPics(c)].forEach((el) => {
        el.dataset.refractCp = "1";
        el.style.backgroundImage = p.image;
        el.style.backgroundSize = p.size;
        el.style.backgroundPosition = p.position;
        /* As the browser writes it back, for the observer's comparison. */
        el.dataset.refractCpImg = el.style.backgroundImage;
    });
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
    /* Whether the back is the dossier or the gallery waits on one library
       query in refract.js; the copy is built once that is answered. */
    const [styleKnown, setStyleKnown] = useState(false);
    useEffect(() => {
        let live = true;
        const known = bridge().backStyleKnown as ((fn: () => void) => void) | undefined;
        if (typeof known !== "function") {
            setStyleKnown(true);
            return;
        }
        /* A refract.js whose query never answers still gets a preview. */
        const t = window.setTimeout(() => live && setStyleKnown(true), 3000);
        try {
            known(() => live && setStyleKnown(true));
        } catch {
            setStyleKnown(true);
        }
        return () => {
            live = false;
            window.clearTimeout(t);
        };
    }, []);

    useLayoutEffect(() => {
        const host = hostRef.current;
        if (!host) return;
        if (side === "back" && !styleKnown) return;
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
        let pmo: MutationObserver | null = null;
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
                /* The dossier paints its picture again when its query lands;
                   on the copy the crop stays on top of that. */
                const pics = dossierPics(c);
                if (pics.length) {
                    pmo = new MutationObserver(() => {
                        const p = paint.current;
                        if (!stop && p && pics.some((el) => el.style.backgroundImage !== el.dataset.refractCpImg)) apply(c, p);
                    });
                    pics.forEach((el) => pmo!.observe(el, { attributes: true, attributeFilter: ["style"] }));
                }
            }
        }
        return () => {
            stop = true;
            timers.forEach((t) => window.clearTimeout(t));
            if (mo) mo.disconnect();
            if (pmo) pmo.disconnect();
            host.textContent = "";
            cloneRef.current = null;
        };
    }, [side, pid, width, gen, styleKnown]);

    /* What the crop paints, kept for the observer below. */
    const paint = useRef<{ image: string; size: string; position: string } | null>(null);
    paint.current = url && crop ? { image: cssUrl(url), ...cropSize(crop) } : null;

    useEffect(() => {
        const c = cloneRef.current;
        if (!c) return;
        if (paint.current) {
            apply(c, paint.current);
            return;
        }
        c.layer.style.backgroundImage = "";
        /* Painted over, the dossier's own picture is gone from the copy; a
           fresh copy has it again, as the builder places it. */
        if (dossierPics(c).some((el) => el.dataset.refractCp)) setGen((g) => g + 1);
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
