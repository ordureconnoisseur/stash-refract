// pages-cardpics: the crop frame (geometry.ts), the stored values
// (contract.ts) and the measurements the sheet takes off the page
// (measure.ts: the card's anchor and the size the sharpness badge needs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { src } from "./lib/ts-hooks.mjs";

globalThis.location = new URL("http://stash.local:9999/performers/1");
const G = await import(src("pages-cardpics/src/geometry.ts"));
const C = await import(src("pages-cardpics/src/contract.ts"));

const near = (a, b, e = 1e-6, msg) => assert.ok(Math.abs(a - b) <= e, `${msg ? msg + ": " : ""}${a} is not within ${e} of ${b}`);
const ratio = (f) => f.w / f.h;
const inside = (f, W, H) => f.x >= -1e-9 && f.y >= -1e-9 && f.x + f.w <= W + 1e-9 && f.y + f.h <= H + 1e-9;
const frameOk = (f, W, H, msg) => {
    near(ratio(f), 2 / 3, 1e-9, `${msg} is 2:3`);
    assert.ok(inside(f, W, H), `${msg} lies inside ${W}x${H}: ${JSON.stringify(f)}`);
};

// ── geometry.ts ──────────────────────────────────────────────────────────

test("the largest 2:3 frame fits a tall, a wide and an exact picture", () => {
    assert.deepEqual(G.maxSize(400, 600), { w: 400, h: 600 });
    assert.deepEqual(G.maxSize(1000, 600), { w: 400, h: 600 });
    assert.deepEqual(G.maxSize(800, 1600), { w: 800, h: 1200 });
});

test("anchoredFrame places a cover fit like object-position", () => {
    assert.deepEqual(G.anchoredFrame(800, 1600), { x: 0, y: 200, w: 800, h: 1200 });
    assert.deepEqual(G.anchoredFrame(800, 1600, 0.5, 0), { x: 0, y: 0, w: 800, h: 1200 });
    assert.deepEqual(G.anchoredFrame(800, 1600, 0.5, 0.22), { x: 0, y: 88, w: 800, h: 1200 });
    assert.deepEqual(G.anchoredFrame(1000, 600, 0, 0.5), { x: 0, y: 0, w: 400, h: 600 });
    assert.deepEqual(G.anchoredFrame(1000, 600, 1, 0.5), { x: 600, y: 0, w: 400, h: 600 });
});

test("zoom runs from 100% (largest frame) to 400% and stays inside", () => {
    const W = 1200, H = 900;
    const f = G.anchoredFrame(W, H);
    near(G.zoomOf(f, W, H), 1);
    const z2 = G.withZoom(f, 2, W, H);
    near(G.zoomOf(z2, W, H), 2);
    frameOk(z2, W, H, "zoom 2");
    near(z2.x + z2.w / 2, f.x + f.w / 2, 1e-9, "zoom keeps the centre");
    near(G.zoomOf(G.withZoom(f, 9, W, H), W, H), 4, 1e-9, "zoom past 4 stops at 4");
    near(G.zoomOf(G.withZoom(f, 0.2, W, H), W, H), 1, 1e-9, "zoom under 1 stops at 1");
    // Zooming out by a corner of the picture slides back inside.
    const corner = G.moved(G.withZoom(f, 4, W, H), -1e4, -1e4, W, H);
    assert.deepEqual([corner.x, corner.y], [0, 0]);
    frameOk(G.withZoom(corner, 1, W, H), W, H, "zoomed out from a corner");
});

test("a very wide picture: zooming in stops at 1% of the picture's width, before 400%", () => {
    // 20:1. At 400% the frame would be 50px wide, under 1% of 6000.
    const W = 6000, H = 300;
    const z = G.withZoom(G.anchoredFrame(W, H), 4, W, H);
    near(z.w, 0.01 * W, 1e-9, "frame width");
    assert.ok(G.zoomOf(z, W, H) < 4);
    frameOk(z, W, H, "deepest zoom");
    assert.ok(C.validCrop(G.toCrop(z, W, H)), "the deepest crop is one the cards accept");
});

test("moved stops at the picture's edges", () => {
    const f = { x: 100, y: 100, w: 200, h: 300 };
    assert.deepEqual(G.moved(f, 50, -20, 1000, 1000), { x: 150, y: 80, w: 200, h: 300 });
    assert.deepEqual(G.moved(f, 5000, 5000, 1000, 1000), { x: 800, y: 700, w: 200, h: 300 });
    assert.deepEqual(G.moved(f, -5000, -5000, 1000, 1000), { x: 0, y: 0, w: 200, h: 300 });
});

test("a corner drag keeps the opposite corner and the 2:3 shape", () => {
    const W = 1000, H = 1500;
    const start = { x: 200, y: 300, w: 400, h: 600 };
    const se = G.resized(start, "se", 900, 1000, W, H);
    assert.deepEqual([se.x, se.y], [200, 300], "the north-west corner stays");
    frameOk(se, W, H, "se drag");
    const nw = G.resized(start, "nw", 0, 0, W, H);
    near(nw.x + nw.w, 600, 1e-9, "the south-east corner stays (x)");
    near(nw.y + nw.h, 900, 1e-9, "the south-east corner stays (y)");
    frameOk(nw, W, H, "nw drag");
    // Dragged past the edge: stops at the edge, still 2:3.
    const far = G.resized(start, "se", 5000, 5000, W, H);
    frameOk(far, W, H, "se drag past the edge");
    // Dragged onto the fixed corner: the smallest frame, not nothing.
    const tiny = G.resized(start, "se", 200, 300, W, H);
    near(G.zoomOf(tiny, W, H), 4, 1e-9, "a collapsed drag gives the deepest zoom");
});

test("toCrop and fromCrop round-trip, and fromCrop re-fits a rounded crop to 2:3", () => {
    const W = 800, H = 1600;
    const f = { x: 80, y: 160, w: 400, h: 600 };
    const c = G.toCrop(f, W, H);
    assert.deepEqual(c, [0.1, 0.1, 0.5, 0.375]);
    const back = G.fromCrop(c, W, H);
    assert.ok(G.sameFrame(back, f), JSON.stringify(back));
    // A crop stored with rounding error: same centre, back to 2:3.
    const r = G.fromCrop([0.1, 0.1, 0.5000004, 0.3749996], W, H);
    frameOk(r, W, H, "re-fitted crop");
    near(r.x + r.w / 2, 280, 0.01, "centre x");
    near(r.y + r.h / 2, 460, 0.01, "centre y");
    assert.equal(G.sameFrame(null, f), false);
});

test("cropBackground paints the crop into any box", () => {
    assert.deepEqual(G.cropBackground([0, 0, 1, 1]), { size: "100% 100%", position: "0% 0%" });
    assert.deepEqual(G.cropBackground([0.25, 0.5, 0.5, 0.5]), { size: "200% 200%", position: "50% 100%" });
    const b = G.cropBackground([0.1, 0.05, 0.6, 0.6]);
    assert.equal(b.size, `${100 / 0.6}% ${100 / 0.6}%`);
    assert.equal(b.position, `${(0.1 / 0.4) * 100}% ${(0.05 / 0.4) * 100}%`);
});

// ── contract.ts ──────────────────────────────────────────────────────────

test("validCrop: four finite numbers inside the picture, each side at least 1%", () => {
    assert.deepEqual(C.validCrop([0.1, 0.05, 0.6, 0.6]), [0.1, 0.05, 0.6, 0.6]);
    assert.deepEqual(C.validCrop([0, 0, 1, 1]), [0, 0, 1, 1]);
    assert.deepEqual(C.validCrop([0.5, 0.5, 0.5000001, 0.5]), [0.5, 0.5, 0.5000001, 0.5], "a rounding hair past 1 is fine");
    for (const bad of [null, "0,0,1,1", [0, 0, 1], [0, 0, 1, 1, 1], [0, 0, NaN, 1], [-0.1, 0, 0.5, 0.5], [0, 0, 0.005, 0.5], [0.6, 0, 0.5, 0.5], [0, 0, Infinity, 1]]) {
        assert.equal(C.validCrop(bad), null, JSON.stringify(bad));
    }
});

test("readFront and readBack take the stored JSON, as a string or an object", () => {
    const front = { v: 1, crop: [0.1, 0.05, 0.6, 0.6], img: [400, 600] };
    assert.deepEqual(C.readFront({ refract_front: JSON.stringify(front) }), front);
    assert.deepEqual(C.readFront({ refract_front: { ...front, path: "/image/3/image" } }), { ...front, path: "/image/3/image" });
    for (const cf of [null, {}, { refract_front: "" }, { refract_front: "{bad" }, { refract_front: "[1]" }, { refract_front: { crop: [0, 0, 1, 1] } }, { refract_front: { crop: [0, 0, 2, 1], img: [1, 1] } }]) {
        assert.equal(C.readFront(cf), null, JSON.stringify(cf));
    }
    // A back from before 1.26 has no crop: it still works, by its path.
    assert.deepEqual(C.readBack({ refract_back: JSON.stringify({ kind: "image", id: "4", path: "http://stash.local:9999/image/4/image" }) }), { kind: "image", id: "4", path: "/image/4/image" });
    // A damaged crop is dropped, the picture kept.
    assert.deepEqual(C.readBack({ refract_back: { path: "/x.jpg", crop: [0, 0, 9, 9], img: [10, 10] } }), { path: "/x.jpg" });
    assert.equal(C.readBack({ refract_back: { kind: "image" } }), null);
});

test("the stale rule: a crop belongs to a picture only at the size it was cut from", () => {
    assert.equal(C.fits({ img: [400, 600] }, 400, 600), true);
    assert.equal(C.fits({ img: [400, 600] }, 400.4, 599.6), true);
    assert.equal(C.fits({ img: [400, 600] }, 800, 1200), false);
    assert.equal(C.fits(null, 400, 600), false);
    assert.equal(C.fits({ img: null }, 400, 600), false);
});

test("paths: this host is stripped, another kept; the t= cache-buster is ignored", () => {
    assert.equal(C.relPath("http://stash.local:9999/performer/1/image?t=5"), "/performer/1/image?t=5");
    assert.equal(C.relPath("HTTP://STASH.LOCAL:9999"), "/");
    assert.equal(C.relPath("https://elsewhere.test/a.jpg"), "https://elsewhere.test/a.jpg");
    assert.equal(C.samePicture("/performer/1/image?t=5", "http://stash.local:9999/performer/1/image?t=9"), true);
    assert.equal(C.samePicture("/performer/1/image?t=5&x=1", "/performer/1/image?x=1"), true);
    assert.equal(C.samePicture("/performer/1/image", "/performer/2/image"), false);
    assert.equal(C.samePicture(null, "/a"), false);
});

test("the default back borrows the front's crop only for the same picture", () => {
    const cf = { refract_front: { v: 1, crop: [0.1, 0.1, 0.5, 0.5], img: [400, 600] } };
    assert.deepEqual(C.defaultBackCrop(cf, "/performer/1/image?t=2", "/performer/1/image?t=1"), { crop: [0.1, 0.1, 0.5, 0.5], img: [400, 600] });
    assert.equal(C.defaultBackCrop(cf, "/image/9/image", "/performer/1/image"), null);
    const picked = { refract_front: { ...cf.refract_front, path: "/image/9/image" } };
    assert.ok(C.defaultBackCrop(picked, "/image/9/image", "/performer/1/image"), "a front with its own picture lends to that picture");
    assert.equal(C.defaultBackCrop({}, "/a", "/a"), null);
});

test("saved values: crops rounded to six places without leaving the picture", () => {
    assert.deepEqual(C.roundCrop([0.1234567, 0.2, 0.5, 0.5]), [0.123457, 0.2, 0.5, 0.5]);
    const r = C.roundCrop([0.4000004, 0, 0.6000004, 1]);
    assert.ok(r[0] + r[2] <= 1 + 1e-12, `x + w = ${r[0] + r[2]}`);
    near(r[2], 0.6, 1e-6, "the size wins over the origin");
    assert.deepEqual(C.frontValue([0.1, 0.1, 0.5, 0.5], [400.4, 599.6], "http://stash.local:9999/image/2/image"), { v: 1, crop: [0.1, 0.1, 0.5, 0.5], img: [400, 600], path: "/image/2/image" });
    const prev = { kind: "image", id: "2", path: "/image/2/image", crop: [0, 0, 1, 1], img: [10, 10] };
    assert.deepEqual(C.backValue("/image/2/image?t=3", null, null, prev), { kind: "image", id: "2", path: "/image/2/image?t=3" }, "same picture keeps its other keys, loses the old crop");
    assert.deepEqual(C.backValue("/image/5/image", [0, 0, 0.5, 0.5], [100, 150], prev, { kind: "image", id: "5" }), { kind: "image", id: "5", path: "/image/5/image", crop: [0, 0, 0.5, 0.5], img: [100, 150] });
});

// ── measure.ts ───────────────────────────────────────────────────────────
// Only the parts that are arithmetic on what the page reports; the page is
// a few stand-in objects.

function fakeWindow({ width, dpr = 1, card = null, styles = {} }) {
    globalThis.window = { innerWidth: width, devicePixelRatio: dpr };
    globalThis.document = {
        documentElement: { clientWidth: width },
        querySelector: (sel) => (card && /refract-pr-card/.test(sel) ? card : null),
    };
    globalThis.getComputedStyle = (el) => styles.get ? styles.get(el) : { objectPosition: "50% 50%", getPropertyValue: () => "" };
}

const M = await import(src("pages-cardpics/src/measure.ts"));

test("faceAnchor: the kept anchor first, then the img's position, then the card's, else the centre", () => {
    fakeWindow({ width: 1600 });
    const img = (attrs, pos) => ({ getAttribute: (n) => attrs[n] ?? null, getAnimations: () => [], __pos: pos });
    const card = (im, anchor = "") => ({ querySelector: () => im, __anchor: anchor });
    globalThis.getComputedStyle = (el) => ({ objectPosition: el.__pos || "", getPropertyValue: () => el.__anchor || "" });
    assert.deepEqual(M.faceAnchor(null), [0.5, 0.5]);
    assert.deepEqual(M.faceAnchor(card(img({ "data-rfx-anchor": "50% 22%" }, "-99999px -99999px"))), [0.5, 0.22]);
    assert.deepEqual(M.faceAnchor(card(img({}, "30% 10%"))), [0.3, 0.1]);
    assert.deepEqual(M.faceAnchor(card(img({}, "left top"), "40% 60%")), [0.4, 0.6]);
    assert.deepEqual(M.faceAnchor(card(img({}, "150% -20%"))), [1, 0], "clamped to the picture");
    assert.deepEqual(M.faceAnchor(card(null)), [0.5, 0.5]);
});

test("faceAnchor reads where an object-position transition is going, not where it is", () => {
    fakeWindow({ width: 1600 });
    globalThis.KeyframeEffect = class {
        constructor(frames) { this.frames = frames; }
        getKeyframes() { return this.frames; }
    };
    const anim = { transitionProperty: "object-position", effect: new KeyframeEffect([{ objectPosition: "50% 50%" }, { objectPosition: "50% 22%" }]) };
    const im = { getAttribute: () => null, getAnimations: () => [anim], __pos: "50% 37%" };
    globalThis.getComputedStyle = (el) => ({ objectPosition: el.__pos || "", getPropertyValue: () => "" });
    assert.deepEqual(M.faceAnchor({ querySelector: () => im }), [0.5, 0.22]);
});

test("largest card: on a phone the page card (340 x 1.06) wins; a wider page card wins anywhere", () => {
    fakeWindow({ width: 393, dpr: 3 });
    const phone = M.largestCardPx();
    assert.equal(phone.css, Math.ceil(340 * 1.06));
    assert.equal(phone.dpr, 3);
    assert.equal(phone.device, Math.ceil(phone.css * 3));
    fakeWindow({ width: 1440, card: { getBoundingClientRect: () => ({ width: 520 }) } });
    assert.equal(M.largestCardPx().css, 520);
});

// Known bug, reported, not fixed here: gridLargest() guesses the grid is
// vw - 60 wide, so at 1440 and 1920 it counts one column too few and asks
// for a wider cut than any card draws. The widths below are the ones the
// comment above gridLargest records, and the smoke probe measured them
// again on c88dcc9 (largest zoom, cards at rest; 18 to 24px more while
// hovered). Drop the todo once the formula matches.
test("largest card on a desktop grid matches the measured card width", { todo: "gridLargest counts one column too few at 1440 and 1920 (measure.ts)" }, () => {
    const cases = [[1440, 344], [1920, 369], [2560, 413]];
    const off = [];
    for (const [w, want] of cases) {
        fakeWindow({ width: w });
        const got = M.largestCardPx();
        // The page card (361) is the floor, so compare with that taken in.
        const expect = Math.max(want, Math.ceil(340 * 1.06));
        if (Math.abs(got.css - expect) > 24) off.push(`${w} wide: ${got.css}, measured ${want}`);
    }
    assert.deepEqual(off, []);
});
