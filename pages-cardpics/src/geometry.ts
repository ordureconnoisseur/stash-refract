import { MIN_CROP, type Crop } from "./contract";

/*
   The frame, in the picture's natural pixels. Every operation returns a
   frame that is 2:3 and lies wholly inside the picture: the sheet never
   holds a frame that breaks either rule, so nothing downstream checks.

   "Zoom" is the largest 2:3 frame that fits (100%) over the current one,
   so 400% is a frame a quarter of the height of the largest.
*/

export interface Frame {
    x: number;
    y: number;
    w: number;
    h: number;
}

export const ASPECT = 2 / 3;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export function maxSize(W: number, H: number): { w: number; h: number } {
    if (W / H > ASPECT) return { w: H * ASPECT, h: H };
    return { w: W, h: W / ASPECT };
}

export function zoomOf(f: Frame, W: number, H: number): number {
    return maxSize(W, H).h / f.h;
}

function clampPos(f: Frame, W: number, H: number): Frame {
    return {
        w: f.w,
        h: f.h,
        x: Math.max(0, Math.min(W - f.w, f.x)),
        y: Math.max(0, Math.min(H - f.h, f.y)),
    };
}

/* The smallest frame: the deepest zoom, and never under MIN_CROP of the
   picture on either side, which only a picture many times wider (or
   taller) than it is high reaches before the zoom limit does. */
function leastH(W: number, H: number): number {
    const m = maxSize(W, H);
    return Math.min(m.h, Math.max(m.h / MAX_ZOOM, MIN_CROP * H, (MIN_CROP * W) / ASPECT));
}

/* Size from a height, held between the two zoom limits. */
function sized(h: number, W: number, H: number): { w: number; h: number } {
    const m = maxSize(W, H);
    const hh = Math.max(leastH(W, H), Math.min(m.h, h));
    return { w: hh * ASPECT, h: hh };
}

export function clampFrame(f: Frame, W: number, H: number): Frame {
    const s = sized(f.h, W, H);
    const cx = f.x + f.w / 2;
    const cy = f.y + f.h / 2;
    return clampPos({ x: cx - s.w / 2, y: cy - s.h / 2, w: s.w, h: s.h }, W, H);
}

/* What a card shows with no crop at all: the largest 2:3 frame, placed the
   way object-position (or background-position) places a cover fit. */
export function anchoredFrame(W: number, H: number, ax = 0.5, ay = 0.5): Frame {
    const m = maxSize(W, H);
    return { x: (W - m.w) * ax, y: (H - m.h) * ay, w: m.w, h: m.h };
}

export function withZoom(f: Frame, z: number, W: number, H: number): Frame {
    const m = maxSize(W, H);
    const zz = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
    const h = Math.max(leastH(W, H), m.h / zz);
    const w = h * ASPECT;
    const cx = f.x + f.w / 2;
    const cy = f.y + f.h / 2;
    return clampPos({ x: cx - w / 2, y: cy - h / 2, w, h }, W, H);
}

export function moved(f: Frame, dx: number, dy: number, W: number, H: number): Frame {
    return clampPos({ ...f, x: f.x + dx, y: f.y + dy }, W, H);
}

export type Corner = "nw" | "ne" | "sw" | "se";

/* A corner drag keeps the OPPOSITE corner where it was, follows whichever
   axis the pointer has moved further along, and stops at the picture's
   edge rather than leaving the 2:3 shape. */
export function resized(start: Frame, corner: Corner, px: number, py: number, W: number, H: number): Frame {
    const left = corner === "nw" || corner === "sw";
    const top = corner === "nw" || corner === "ne";
    const ax = left ? start.x + start.w : start.x;
    const ay = top ? start.y + start.h : start.y;
    const dw = Math.abs(ax - px);
    const dh = Math.abs(ay - py);
    let h = Math.max(dh, dw / ASPECT);
    /* Room from the fixed corner to the picture's edges. */
    const roomW = left ? ax : W - ax;
    const roomH = top ? ay : H - ay;
    h = Math.min(h, roomH, roomW / ASPECT);
    const m = maxSize(W, H);
    h = Math.max(leastH(W, H), Math.min(m.h, h));
    /* The minimum can exceed the room when the fixed corner is right at an
       edge; the frame then slides inward instead of poking out. */
    const w = h * ASPECT;
    const x = left ? ax - w : ax;
    const y = top ? ay - h : ay;
    return clampPos({ x, y, w, h }, W, H);
}

export function toCrop(f: Frame, W: number, H: number): Crop {
    return [f.x / W, f.y / H, f.w / W, f.h / H];
}

/* A stored crop read back against the picture it was cut from (the caller
   has checked the size: see `fits`). The fractions were rounded when they
   were saved, so the frame is re-fitted to 2:3 around the same centre. */
export function fromCrop(c: Crop, W: number, H: number): Frame {
    const f = { x: c[0] * W, y: c[1] * H, w: c[2] * W, h: c[3] * H };
    const h = Math.sqrt((f.w * f.h) / ASPECT);
    return clampFrame({ x: f.x + f.w / 2 - (h * ASPECT) / 2, y: f.y + f.h / 2 - h / 2, w: h * ASPECT, h }, W, H);
}

export function sameFrame(a: Frame | null, b: Frame | null): boolean {
    if (!a || !b) return false;
    const e = 0.5;
    return Math.abs(a.x - b.x) < e && Math.abs(a.y - b.y) < e && Math.abs(a.w - b.w) < e && Math.abs(a.h - b.h) < e;
}

/* CSS for painting a crop of `url` into a box of any size: the picture is
   scaled so the crop fills the box, then shifted so the crop's corner is
   at the box's corner. No canvas, so an external link paints as well as a
   picture on this host. */
export function cropBackground(c: Crop): { size: string; position: string } {
    const [x, y, w, h] = c;
    const sw = 100 / w;
    const sh = 100 / h;
    /* background-position percentages place the picture's p% point at the
       box's p% point, so a left edge at fraction x needs p = x / (1 - w). */
    const px = w >= 1 ? 0 : (x / (1 - w)) * 100;
    const py = h >= 1 ? 0 : (y / (1 - h)) * 100;
    return { size: `${sw}% ${sh}%`, position: `${px}% ${py}%` };
}
