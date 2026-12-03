import { sizedPicture } from "../../grid/src/svgSize";
import type { Frame } from "./geometry";

/*
   Loading pictures, and cutting them in the browser.

   Showing a picture needs nothing special. CUTTING one (Replace the image,
   or a back from a file) draws it into a canvas and reads the canvas back,
   and a browser refuses that read for a picture from another site unless
   the site allows it. This Stash's own pictures, data URLs and file blobs
   are always allowed; a link to elsewhere is asked for with CORS and, when
   the site says no, the sheet says so in plain words instead of failing
   halfway through a save.
*/

export interface Loaded {
    img: HTMLImageElement;
    W: number;
    H: number;
}

export function sameOrigin(url: string): boolean {
    if (/^(data|blob):/i.test(url)) return true;
    try {
        return new URL(url, location.href).origin === location.origin;
    } catch {
        return false;
    }
}

export function loadPicture(url: string, forCanvas = false): Promise<Loaded> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        if (forCanvas && !sameOrigin(url)) img.crossOrigin = "anonymous";
        img.decoding = "async";
        /* An SVG with only a viewBox (Stash's default silhouette) comes back
           as a sized copy, so the frame, the stored `img` size and the cut
           all work in the size the cards draw it at, in every browser:
           ../../grid/src/svgSize.ts. */
        img.onload = () =>
            sizedPicture(img, url, (pic) => {
                const W = pic.naturalWidth;
                const H = pic.naturalHeight;
                if (!W || !H) reject(new Error("that picture has no size this browser can read"));
                else resolve({ img: pic, W, H });
            });
        img.onerror = () =>
            reject(
                new Error(
                    forCanvas && !sameOrigin(url)
                        ? "the site this link points to does not let a browser cut its pictures. Save the picture and use From a file instead"
                        : "nothing came back from that address. Check the link, or pick another picture"
                )
            );
        img.src = url;
    });
}

/* A picture's natural size, asked once per address; null when it will not
   load. The tiles use it to tell a picked picture that has gone missing
   from one still on its way. */
const sizes = new Map<string, Promise<{ W: number; H: number } | null>>();
export function pictureSize(url: string): Promise<{ W: number; H: number } | null> {
    let p = sizes.get(url);
    if (!p) {
        p = loadPicture(url).then(
            ({ W, H }) => ({ W, H }),
            () => null
        );
        sizes.set(url, p);
    }
    return p;
}

/* A CSS url() for an inline style that holds any URL exactly as given:
   quotes, backslash, parentheses and control characters (a newline ends a
   CSS string) are written as CSS escapes, so a stored link can never end
   the value early or reach the next declaration. Every url() in this
   bundle goes through it; refract.js's refractCssBgUrl is the same rule. */
export function cssUrl(url: string): string {
    return `url("${String(url).replace(/[\\"'()\u0000-\u001f\u007f]/g, (c) => "\\" + c.charCodeAt(0).toString(16) + " ")}")`;
}

/* Whether a canvas may draw this picture: always for this Stash's own
   pictures and data URLs, and for a picture from another site only when
   that site allows it (asked with CORS, once per address). The card grid
   and the front page draw on a canvas; Stash's own cards and the
   performer page do not, so they show the picture either way. */
const canvasAnswers = new Map<string, Promise<boolean>>();
export function canvasAllows(url: string): Promise<boolean> {
    if (sameOrigin(url)) return Promise.resolve(true);
    let p = canvasAnswers.get(url);
    if (!p) {
        p = loadPicture(url, true).then(
            () => true,
            () => false
        );
        canvasAnswers.set(url, p);
    }
    return p;
}

export function readFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        if (file.type && !/^image\//i.test(file.type)) {
            reject(new Error("that file is not a picture"));
            return;
        }
        const fr = new FileReader();
        fr.onerror = () => reject(new Error("that file could not be read"));
        fr.onload = () => resolve(String(fr.result));
        fr.readAsDataURL(file);
    });
}

/* The frame's region at `outW` x `outH`, as a JPEG data URL. JPEG has no
   alpha, so the card's own ground goes down first and a transparent PNG
   lands on the theme's dark rather than on black. */
export async function cut(url: string, f: Frame, outW: number, outH: number, quality: number): Promise<string> {
    const { img } = await loadPicture(url, true);
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(outW));
    cv.height = Math.max(1, Math.round(outH));
    const ctx = cv.getContext("2d");
    if (!ctx) throw new Error("this browser cannot cut pictures");
    ctx.fillStyle = "#101014";
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, cv.width, cv.height);
    try {
        return cv.toDataURL("image/jpeg", quality);
    } catch {
        throw new Error(
            "the site this link points to does not let a browser cut its pictures. Save the picture and use From a file instead"
        );
    }
}
