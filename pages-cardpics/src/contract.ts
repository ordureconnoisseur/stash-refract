/*
   The data contract, as written in card-pictures-1.26.md. Two keys in the
   performer's `custom_fields`, each a JSON string:

     refract_front  {"v":1,"crop":[x,y,w,h],"img":[W,H],"path":"<optional>"}
     refract_back   {"path":"...", ...older keys..., "crop":[x,y,w,h], "img":[W,H]}

   `crop` is fractions of the picture's natural size, top-left origin, every
   value in [0,1], x+w <= 1 and y+h <= 1, and 2:3 in PIXELS (so w/h is not
   2/3 unless the picture is square). `img` is the natural size the crop was
   cut against. A front with no `path` is the performer's own image; one
   with a path is another picture used on the card only.

   Writes are ALWAYS `partial` and removals are `remove`: other plugins keep
   their own keys in this map, and a `full` write would delete them.

   The card-drawing side reads the same keys, so this file decides nothing
   it does not have to: it parses defensively and writes exactly the shape
   above.
*/

export const FRONT_FIELD = "refract_front";
export const BACK_FIELD = "refract_back";

export type Crop = [number, number, number, number];
export type Size = [number, number];

export interface FrontPicture {
    v: 1;
    crop: Crop;
    img: Size;
    path?: string;
}

export interface BackPicture {
    path: string;
    crop?: Crop;
    img?: Size;
    [key: string]: unknown;
}

export type CustomFields = Record<string, unknown> | null | undefined;

function rawObject(cf: CustomFields, key: string): Record<string, unknown> | null {
    try {
        const raw = cf ? cf[key] : null;
        if (raw == null || raw === "") return null;
        const o = typeof raw === "string" ? JSON.parse(raw) : raw;
        return o && typeof o === "object" && !Array.isArray(o) ? (o as Record<string, unknown>) : null;
    } catch {
        return null;
    }
}

/* What the event carries: the stored value as parsed JSON, or null. */
export function parsedField(cf: CustomFields, key: string): Record<string, unknown> | null {
    return rawObject(cf, key);
}

function finite(n: unknown): n is number {
    return typeof n === "number" && isFinite(n);
}

export function validCrop(c: unknown): Crop | null {
    if (!Array.isArray(c) || c.length !== 4 || !c.every(finite)) return null;
    const [x, y, w, h] = c as number[];
    const eps = 1e-6;
    if (x < -eps || y < -eps || w <= 0 || h <= 0) return null;
    if (x + w > 1 + eps || y + h > 1 + eps) return null;
    return [x, y, w, h];
}

export function validSize(s: unknown): Size | null {
    if (!Array.isArray(s) || s.length !== 2 || !s.every(finite)) return null;
    const [w, h] = s as number[];
    return w > 0 && h > 0 ? [w, h] : null;
}

export function readFront(cf: CustomFields): FrontPicture | null {
    const o = rawObject(cf, FRONT_FIELD);
    if (!o) return null;
    const crop = validCrop(o.crop);
    const img = validSize(o.img);
    if (!crop || !img) return null;
    const out: FrontPicture = { v: 1, crop, img };
    if (typeof o.path === "string" && o.path) out.path = o.path;
    return out;
}

/* An override written before 1.26 is `{kind, id, path}` with no crop. It
   keeps working: the path is all a card ever needed from it. */
export function readBack(cf: CustomFields): BackPicture | null {
    const o = rawObject(cf, BACK_FIELD);
    if (!o || typeof o.path !== "string" || !o.path) return null;
    const out: BackPicture = { ...o, path: relPath(o.path) };
    const crop = validCrop(o.crop);
    const img = validSize(o.img);
    if (crop && img) {
        out.crop = crop;
        out.img = img;
    } else {
        delete out.crop;
        delete out.img;
    }
    return out;
}

/* The crop the DEFAULT back (no pick of its own) is drawn with: the
   front's, when the default shows the very picture the front crops, so
   the photograph does not move when the card turns. A back that names its
   picture never borrows it. Same rule as refract.js's refractPicBackCrop
   and the grid's backCrop. */
export function defaultBackCrop(cf: CustomFields, url: string | null | undefined, image: string | null | undefined): Crop | null {
    const f = readFront(cf);
    if (!f || !url) return null;
    const frontUrl = f.path || image;
    return frontUrl && samePicture(url, frontUrl) ? f.crop : null;
}

/* Stash builds `paths.*` as absolute URLs from the REQUEST host, so a path
   saved on localhost breaks over a domain or a tailnet. Only this host is
   stripped; an external link keeps its own. Same rule as refract.js's
   refractRelPath, because both sides store into the same key. */
export function relPath(u: string): string {
    const s = String(u || "");
    const m = s.match(/^(https?:\/\/[^/]+)/i);
    if (m && m[1].toLowerCase() === String(location.origin).toLowerCase()) return s.slice(m[1].length) || "/";
    return s;
}

/* Two paths name the same picture if they match once the host and Stash's
   cache-busting `t` are set aside. */
export function samePicture(a: string | null | undefined, b: string | null | undefined): boolean {
    if (!a || !b) return false;
    const norm = (u: string) => {
        const r = relPath(u);
        return r.replace(/([?&])t=[^&]*(&|$)/, "$1").replace(/[?&]$/, "");
    };
    return norm(a) === norm(b);
}

/* Six decimals is a tenth of a pixel on a 100,000px picture. Rounding can
   push x+w a hair past 1, so the origin gives way rather than the size. */
export function roundCrop(c: Crop): Crop {
    const r = (n: number) => Math.round(n * 1e6) / 1e6;
    let [x, y, w, h] = c.map(r);
    w = Math.min(1, Math.max(0, w));
    h = Math.min(1, Math.max(0, h));
    x = Math.max(0, Math.min(x, r(1 - w)));
    y = Math.max(0, Math.min(y, r(1 - h)));
    return [x, y, w, h];
}

export function frontValue(crop: Crop, img: Size, path?: string | null): FrontPicture {
    const out: FrontPicture = { v: 1, crop: roundCrop(crop), img: [Math.round(img[0]), Math.round(img[1])] };
    if (path) out.path = relPath(path);
    return out;
}

/* A back keeps whatever older keys the stored value carried only while it
   still names the same picture; a new picture starts clean. */
export function backValue(
    path: string,
    crop: Crop | null,
    img: Size | null,
    previous: BackPicture | null,
    extra?: Record<string, unknown>
): BackPicture {
    const base: Record<string, unknown> =
        previous && samePicture(previous.path, path) ? { ...previous } : {};
    delete base.crop;
    delete base.img;
    const out: BackPicture = { ...base, ...(extra || {}), path: relPath(path) };
    if (crop && img) {
        out.crop = roundCrop(crop);
        out.img = [Math.round(img[0]), Math.round(img[1])];
    }
    return out;
}
