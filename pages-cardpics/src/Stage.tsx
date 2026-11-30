import React, { useEffect, useRef, useState } from "react";
import { moved, resized, type Corner, type Frame } from "./geometry";
import type { Zone } from "./measure";
import { cssUrl } from "./picture";

/*
   The picture and the frame on it. Hand-written, no cropping library: the
   frame is a box over a contain-fitted picture, and every change goes
   through geometry.ts, which never returns a frame that is not 2:3 or that
   leaves the picture.

   Pointer events cover mouse, pen and touch alike; `touch-action: none` on
   the frame and its corners keeps a drag on a phone from scrolling the
   sheet instead. The frame takes focus, and the arrow keys nudge it.
*/

interface Props {
    url: string | null;
    W: number;
    H: number;
    frame: Frame | null;
    onFrame: (f: Frame) => void;
    zones: Zone[];
    /* "Your default" shows the picture as the card draws it, with nothing
       to move. */
    locked: boolean;
    status?: string | null;
    describedBy?: string;
}

type Drag = { mode: "move" | Corner; px: number; py: number; start: Frame; scale: number; id: number };

const CORNERS: Corner[] = ["nw", "ne", "sw", "se"];

export const Stage: React.FC<Props> = ({ url, W, H, frame, onFrame, zones, locked, status, describedBy }) => {
    const boxRef = useRef<HTMLDivElement | null>(null);
    const [box, setBox] = useState({ w: 0, h: 0 });
    const drag = useRef<Drag | null>(null);
    const [dragging, setDragging] = useState(false);

    useEffect(() => {
        const el = boxRef.current;
        if (!el) return;
        const fit = () => setBox({ w: el.clientWidth, h: el.clientHeight });
        fit();
        if (typeof ResizeObserver === "undefined") {
            window.addEventListener("resize", fit);
            return () => window.removeEventListener("resize", fit);
        }
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const ready = !!(url && W && H && box.w && box.h);
    /* A margin round the picture, so a corner square on its edge is never
       cut in half by the stage, and stays a full target for a finger. */
    const G = 16;
    const scale = ready ? Math.max(0.01, Math.min((box.w - 2 * G) / W, (box.h - 2 * G) / H)) : 1;
    const pw = W * scale;
    const ph = H * scale;
    const left = (box.w - pw) / 2;
    const top = (box.h - ph) / 2;

    const begin = (mode: Drag["mode"]) => (e: React.PointerEvent) => {
        if (locked || !frame || e.button > 0) return;
        e.preventDefault();
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        drag.current = { mode, px: e.clientX, py: e.clientY, start: frame, scale, id: e.pointerId };
        setDragging(true);
        const frameEl = boxRef.current?.querySelector(".refract-cp-frame") as HTMLElement | null;
        frameEl?.focus({ preventScroll: true });
    };
    const move = (e: React.PointerEvent) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        e.preventDefault();
        const dx = (e.clientX - d.px) / d.scale;
        const dy = (e.clientY - d.py) / d.scale;
        if (d.mode === "move") {
            onFrame(moved(d.start, dx, dy, W, H));
        } else {
            /* The dragged corner's own position, in picture pixels. */
            const cx = (d.mode === "nw" || d.mode === "sw" ? d.start.x : d.start.x + d.start.w) + dx;
            const cy = (d.mode === "nw" || d.mode === "ne" ? d.start.y : d.start.y + d.start.h) + dy;
            onFrame(resized(d.start, d.mode, cx, cy, W, H));
        }
    };
    const end = (e: React.PointerEvent) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        drag.current = null;
        setDragging(false);
    };

    const onKey = (e: React.KeyboardEvent) => {
        if (locked || !frame) return;
        const step = Math.max(1, (e.shiftKey ? 10 : 2) / scale);
        let dx = 0,
            dy = 0;
        if (e.key === "ArrowLeft") dx = -step;
        else if (e.key === "ArrowRight") dx = step;
        else if (e.key === "ArrowUp") dy = -step;
        else if (e.key === "ArrowDown") dy = step;
        else return;
        e.preventDefault();
        e.stopPropagation();
        onFrame(moved(frame, dx, dy, W, H));
    };

    const f = frame && ready ? frame : null;
    return (
        <div className={"refract-cp-stage" + (locked ? " is-locked" : "") + (dragging ? " is-dragging" : "")} ref={boxRef}>
            {ready ? (
                <div
                    className="refract-cp-pic"
                    style={{
                        left,
                        top,
                        width: pw,
                        height: ph,
                        backgroundImage: cssUrl(String(url)),
                    }}
                    aria-hidden="true"
                />
            ) : null}
            {f ? (
                <div
                    className="refract-cp-frame"
                    role="group"
                    aria-roledescription="crop frame"
                    aria-label={locked ? "The card's picture, as your default draws it" : "Crop frame. Arrow keys move it."}
                    aria-describedby={describedBy}
                    tabIndex={locked ? -1 : 0}
                    onKeyDown={onKey}
                    onPointerDown={begin("move")}
                    onPointerMove={move}
                    onPointerUp={end}
                    onPointerCancel={end}
                    style={{ left: left + f.x * scale, top: top + f.y * scale, width: f.w * scale, height: f.h * scale }}
                >
                    <span className="refract-cp-thirds" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                        <i />
                    </span>
                    {zones.map((z, i) => (
                        <span
                            key={i + z.label}
                            className="refract-cp-zone"
                            aria-hidden="true"
                            style={{
                                left: z.x * 100 + "%",
                                top: z.y * 100 + "%",
                                width: z.w * 100 + "%",
                                height: z.h * 100 + "%",
                            }}
                        >
                            <span>{z.label}</span>
                        </span>
                    ))}
                    {locked
                        ? null
                        : CORNERS.map((c) => (
                              <span
                                  key={c}
                                  className={"refract-cp-handle is-" + c}
                                  aria-hidden="true"
                                  onPointerDown={begin(c)}
                                  onPointerMove={move}
                                  onPointerUp={end}
                                  onPointerCancel={end}
                              />
                          ))}
                </div>
            ) : null}
            {status ? <div className="refract-cp-stage-status">{status}</div> : null}
        </div>
    );
};
