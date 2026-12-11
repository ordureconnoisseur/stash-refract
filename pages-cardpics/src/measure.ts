import { bridge } from "./api";

/*
   Everything the sheet knows about the card it is cutting for, it reads off
   the card itself, never off a constant: where the name banner and the
   pills sit depends on the card settings, the tier, the pill count and the
   card's own size, and a hand-copied number would be right for one of
   those at a time.

   The FRONT is measured on the real card on this page: Refract's own page
   renders Stash's PerformerCard in `.refract-pr-card`, and on Stash's page
   refract.js turns `.detail-header-image` into the card (`.refract-ph-card`).

   The BACK exists on neither page until something builds it, so it is
   built: the page card is cloned off screen and refract.js's own back
   builder (through the bridge) puts the back on the clone, with the
   reader's current back settings. That is the same builder every card in
   the grid uses, so the tray and the rating sit where they will sit.
*/

export interface Zone {
    label: string;
    x: number;
    y: number;
    w: number;
    h: number;
}

export function pageCard(): HTMLElement | null {
    return (
        (document.querySelector(".refract-pr-card .performer-card") as HTMLElement | null) ||
        /* Refract's Edit page (pages-create EditPage), where the tiles sit
           under the live card. */
        (document.querySelector(".refract-oe .roe-card .performer-card") as HTMLElement | null) ||
        (document.querySelector(".detail-header-image.refract-ph-card") as HTMLElement | null)
    );
}

/* The picture's box inside the card: the `<img>` on a performer card, the
   stage's front copy on Stash's page. */
function pictureEl(card: HTMLElement): HTMLElement | null {
    return (
        (card.querySelector(".refract-pp-stage") as HTMLElement | null) ||
        (card.querySelector("img.performer-card-image") as HTMLElement | null) ||
        (card.querySelector("img.performer") as HTMLElement | null)
    );
}

function visible(el: Element | null): el is HTMLElement {
    if (!el) return false;
    const r = (el as HTMLElement).getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    let n: Element | null = el;
    while (n && n !== document.body) {
        const cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
        n = n.parentElement;
    }
    return true;
}

function union(els: Element[]): DOMRect | null {
    let l = Infinity,
        t = Infinity,
        r = -Infinity,
        b = -Infinity;
    els.forEach((e) => {
        const q = e.getBoundingClientRect();
        if (q.width < 1 || q.height < 1) return;
        l = Math.min(l, q.left);
        t = Math.min(t, q.top);
        r = Math.max(r, q.right);
        b = Math.max(b, q.bottom);
    });
    return isFinite(l) ? new DOMRect(l, t, r - l, b - t) : null;
}

function relative(box: DOMRect, r: DOMRect | null, label: string): Zone | null {
    if (!r || !box.width || !box.height) return null;
    const x = Math.max(0, (r.left - box.left) / box.width);
    const y = Math.max(0, (r.top - box.top) / box.height);
    const x2 = Math.min(1, (r.right - box.left) / box.width);
    const y2 = Math.min(1, (r.bottom - box.top) / box.height);
    if (x2 - x < 0.01 || y2 - y < 0.01) return null;
    return { label, x, y, w: x2 - x, h: y2 - y };
}

/* The visible children of a strip rather than the strip's own box: a
   flex row of pills can be wider than the pills it holds, and the shading
   should cover what covers the picture. */
function drawn(root: Element, sel: string): Element[] {
    return Array.from(root.querySelectorAll(sel)).filter(visible);
}

export function frontZones(card: HTMLElement | null): Zone[] {
    if (!card) return [];
    const pic = pictureEl(card);
    const box = (pic || card).getBoundingClientRect();
    const out: Array<Zone | null> = [];
    const banner = drawn(card, ".refract-pc-name-banner:not(.refract-mb-name)");
    out.push(relative(box, union(banner), "Name banner"));
    const pills = drawn(card, ".stash-perf-stats:not(.refract-mb-stats) > *, .stash-perf-country");
    out.push(relative(box, union(pills), "Stat pills"));
    return out.filter(Boolean) as Zone[];
}

export function backZones(back: HTMLElement | null): Zone[] {
    if (!back) return [];
    const box = back.getBoundingClientRect();
    const out: Array<Zone | null> = [];
    out.push(relative(box, union(drawn(back, ".refract-mb-name")), "Name banner"));
    out.push(relative(box, union(drawn(back, ".refract-mb-tray")), "Photos cover this"));
    const mode = back.getAttribute("data-rating-mode");
    if (mode === "edge") out.push(relative(box, union(drawn(back, ".refract-mb-edge")), "Rating"));
    out.push(relative(box, union(drawn(back, ".refract-mb-stats > *:not(.refract-mb-empty)")), mode === "pill" ? "Rating and stats" : "Stat pills"));
    /* The dossier back: its panels are what covers the picture. */
    const dossier: Array<[string, string]> = [
        [".refract-cb-head", "Name"],
        [".refract-cb-hero", "Rating"],
        [".refract-cb-media", "Photos cover this"],
        [".refract-cb-foot", "Stats"],
    ];
    dossier.forEach(([sel, label]) => out.push(relative(box, union(drawn(back, sel)), label)));
    return out.filter(Boolean) as Zone[];
}

/* Where the card anchors a cover fit, as fractions: the img's own
   object-position. Once refract.js draws a crop on the img it moves that
   position off the picture (-99999px) and keeps the old one in
   `data-rfx-anchor`, so that is read first. Reading only the computed
   position put the sheet's Reset, its starting frame, the default back
   frame and the tile thumbnails at the centre while the card drew from the
   top. */
export function faceAnchor(card: HTMLElement | null): [number, number] {
    const parse = (v: string): [number, number] | null => {
        const m = String(v || "").trim().match(/^(-?[\d.]+)%\s+(-?[\d.]+)%$/);
        return m ? [Math.max(0, Math.min(1, +m[1] / 100)), Math.max(0, Math.min(1, +m[2] / 100))] : null;
    };
    if (card) {
        const img = card.querySelector("img.performer-card-image, img.performer") as HTMLElement | null;
        const kept = img ? img.getAttribute("data-rfx-anchor") : null;
        const a =
            (kept && parse(kept)) ||
            (img && parse(restingPosition(img))) ||
            parse(getComputedStyle(card).getPropertyValue("--refract-face-anchor"));
        if (a) return a;
    }
    return [0.5, 0.5];
}

/* Where the img's object-position is going, not a frame on the way there.
   Stash gives `.detail-header-image img` a half-second transition on
   everything, so on Stash's performer page the portrait eases from 50% 50%
   to Refract's 50% 22% while the page settles, and the tiles, drawn in
   that half second, kept the value of the moment: measured 23% to 42%. */
function restingPosition(img: HTMLElement): string {
    try {
        for (const an of img.getAnimations ? img.getAnimations() : []) {
            if ((an as CSSTransition).transitionProperty !== "object-position") continue;
            const k = an.effect instanceof KeyframeEffect ? an.effect.getKeyframes() : [];
            const end = k[k.length - 1];
            if (end && typeof end.objectPosition === "string") return end.objectPosition;
        }
    } catch {
        /* the computed value below */
    }
    return getComputedStyle(img).objectPosition;
}

/* ── The largest card on this screen ───────────────────────────────────
   The sharpness badge compares the cut against the widest a card is ever
   drawn here, in device pixels. Measured over CDP on this build:

     grid, largest zoom step   1440 wide: 344   1920: 369   2560: 413
     grid, phone (two up)       393 wide: 173
     Refract's page card        340 at rest, 360 drawn under its own scale

   The grid's width follows Stash's calculateCardWidth with the largest
   performer zoom width (470) and a 30px container padding, so that is
   computed for this window rather than copied; the page card is measured
   live. The larger of the two wins. */
const LARGEST_ZOOM_WIDTH = 470;
const CONTAINER_PADDING = 30;
const CARD_MARGIN = 10;

function gridLargest(): number {
    const vw = document.documentElement.clientWidth || window.innerWidth;
    if (vw <= 768) {
        /* Refract's own two-column grid on phones: half the row less the
           page padding and the gap. */
        return Math.max(0, (vw - 46) / 2);
    }
    const usable = Math.max(LARGEST_ZOOM_WIDTH + CONTAINER_PADDING, vw - 60) - CONTAINER_PADDING;
    const n = Math.max(1, Math.ceil(usable / LARGEST_ZOOM_WIDTH));
    return usable / n - CARD_MARGIN;
}

export function largestCardPx(): { css: number; device: number; dpr: number } {
    const card = pageCard();
    const page = card ? card.getBoundingClientRect().width : 0;
    const css = Math.ceil(Math.max(page, gridLargest(), 340 * 1.06));
    const dpr = window.devicePixelRatio || 1;
    return { css, device: Math.ceil(css * dpr), dpr };
}

/* ── The card clone the preview shows ──────────────────────────────────
   A deep copy of the page card at the page card's own size, scaled down as
   a whole, so every cqw-sized overlay is exactly the one on the page. Its
   picture is hidden and a crop layer painted where the picture was. */
export interface CardClone {
    root: HTMLElement;
    card: HTMLElement;
    layer: HTMLElement;
    back: HTMLElement | null;
    width: number;
    height: number;
}

function strip(el: HTMLElement): void {
    el.querySelectorAll("a[href]").forEach((a) => a.removeAttribute("href"));
    el.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    el.querySelectorAll("button, a, input, [tabindex]").forEach((n) => n.setAttribute("tabindex", "-1"));
    el.querySelectorAll(
        ".refract-card-flip-btn, .refract-pr-pp-flip, .refract-pr-lightbox, .favorite-button, .refract-cp-tiles"
    ).forEach((n) => n.remove());
}

export function cloneCard(side: "front" | "back", pid: string): CardClone | null {
    const src = pageCard();
    if (!src) return null;
    const r = src.getBoundingClientRect();
    const width = src.offsetWidth || r.width;
    const height = src.offsetHeight || r.height;
    if (!width || !height) return null;
    const card = src.cloneNode(true) as HTMLElement;
    /* Whatever face or turn the page card was caught in, the copy is at
       rest on the side asked for. */
    card.classList.remove("refract-show-back", "is-flipping", "refract-flipping");
    card.querySelectorAll(".refract-card-back").forEach((n) => n.remove());
    card.style.width = width + "px";
    card.style.height = height + "px";
    card.style.maxWidth = "none";
    card.style.margin = "0";
    card.style.transform = "none";
    /* The individual transform properties are not `transform`. The copy
       lies flat, at the size its overlays were laid out for. */
    card.style.setProperty("scale", "none");
    card.style.setProperty("rotate", "none");
    card.style.setProperty("translate", "none");
    /* The top tiers breathe and float (keyframes on `scale` and the glow),
       and an animation outranks an inline style. */
    card.style.setProperty("animation", "none", "important");
    card.style.position = "relative";
    card.style.flex = "none";
    card.setAttribute("aria-hidden", "true");
    card.setAttribute("inert", "");
    strip(card);
    const root = document.createElement("div");
    root.className = "refract-cp-clone";
    root.appendChild(card);

    let back: HTMLElement | null = null;
    const layer = document.createElement("div");
    layer.className = "refract-cp-layer";
    if (side === "back") {
        const build = bridge().buildBack as ((c: HTMLElement, p: string) => void) | undefined;
        try {
            if (build) build(card, pid);
        } catch {
            /* the preview still shows the picture */
        }
        back = card.querySelector(".refract-card-back") as HTMLElement | null;
        card.classList.add("refract-show-back", "refract-cp-backside");
        const img = back && back.querySelector(".refract-mb-img");
        if (img && img.parentNode) img.parentNode.insertBefore(layer, img.nextSibling);
        else if (back) back.insertBefore(layer, back.firstChild);
        else card.appendChild(layer);
    } else {
        const pic = pictureEl(card);
        const host = pic && pic.parentElement ? pic.parentElement : card;
        if (pic && pic.tagName !== "IMG") {
            /* The stage on Stash's page: the layer goes inside it, over its
               two faces. */
            pic.insertBefore(layer, pic.firstChild);
        } else {
            host.insertBefore(layer, pic ? pic.nextSibling : host.firstChild);
        }
        card.classList.add("refract-cp-frontside");
    }
    return { root, card, layer, back, width, height };
}

/* Places the layer exactly over the picture box of the clone. Called once
   the clone is in the document, because only then do boxes exist. */
export function fitLayer(c: CardClone): void {
    const pic = c.back ? c.back : pictureEl(c.card);
    if (!pic) return;
    if (pic.tagName === "IMG" || pic.classList.contains("refract-pp-stage") || pic === c.back) {
        const cr = c.card.getBoundingClientRect();
        const pr = pic.getBoundingClientRect();
        const k = cr.width ? c.width / cr.width : 1;
        const parent = c.layer.offsetParent as HTMLElement | null;
        const or = parent ? parent.getBoundingClientRect() : cr;
        c.layer.style.left = (pr.left - or.left) * k + "px";
        c.layer.style.top = (pr.top - or.top) * k + "px";
        c.layer.style.width = pr.width * k + "px";
        c.layer.style.height = pr.height * k + "px";
    }
}
