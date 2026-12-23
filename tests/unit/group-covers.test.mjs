// Group covers by shape (grid-entities/src/coverShape.ts): which box a
// cover fills and which it is drawn whole in, how a list's covers decide
// its box (wide when landscape covers are a strict majority, a tie tall,
// Stash's default picture not counted), what a list is, and when the
// decision is taken: at once from covers this browser has seen, from the
// covers' sizes asked for while the canvas starts, from a list's kept shape
// on its later pages, or, when the covers are slow, from the best guess.
import { test } from "node:test";
import assert from "node:assert/strict";
import { src } from "./lib/ts-hooks.mjs";

/* A window with storage and real timers, and pictures whose size the test
   sets: SIZES maps a URL to [w, h, ms] (no entry: the picture never
   answers; w 0: it fails). */
const store = new Map();
globalThis.window = {
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    setTimeout, clearTimeout, setInterval, clearInterval,
    addEventListener() {},
};
const SIZES = new Map();
const made = [];
globalThis.Image = class {
    constructor() { this.naturalWidth = 0; this.naturalHeight = 0; this.removed = false; this.onload = null; this.onerror = null; made.push(this); }
    set src(v) {
        this.url = v;
        const s = SIZES.get(v);
        if (!s) return;
        setTimeout(() => {
            if (this.removed) return;
            if (s[0] > 0) { this.naturalWidth = s[0]; this.naturalHeight = s[1]; this.onload && this.onload(); }
            else this.onerror && this.onerror();
        }, s[2]);
    }
    removeAttribute(n) { if (n === "src") { this.removed = true; this.naturalWidth = 0; this.naturalHeight = 0; } }
};

let fresh = 0;
// A new copy of the module, its memory read again from the store.
const load = () => import(src("grid-entities/src/coverShape.ts") + "?n=" + ++fresh);
const url = (id, t = 1700000000, def = false) => `/group/${id}/frontimage?t=${t}${def ? "&default=true" : ""}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test("a cover fills its box within 20% of the box's shape, else it is drawn whole", async () => {
    const { fills } = await load();
    const WIDE = 16 / 9, TALL = 2 / 3;
    assert.equal(fills(1280 / 720, WIDE), true);
    assert.equal(fills(1.5, WIDE), true, "3:2 is 16% off 16:9");
    assert.equal(fills(4 / 3, WIDE), false, "4:3 is 25% off 16:9");
    assert.equal(fills(1, WIDE), false);
    assert.equal(fills(400 / 600, TALL), true);
    assert.equal(fills(500 / 710, TALL), true, "a DVD sleeve is 6% off 2:3");
    assert.equal(fills(1, TALL), false);
    assert.equal(fills(16 / 9, TALL), false);
});

test("a list is wide only when landscape covers are a strict majority; a tie and an empty list are tall", async () => {
    const { shapeOf, settledShape, isLandscape } = await load();
    assert.equal(isLandscape(600, 600), true, "a square counts as landscape");
    assert.equal(isLandscape(599, 600), false);
    assert.equal(shapeOf(3, 2), "wide");
    assert.equal(shapeOf(2, 2), "tall");
    assert.equal(shapeOf(0, 0), "tall");
    assert.equal(shapeOf(1, 0), "wide");
    // settled only when no answer from the covers still out could change it
    assert.equal(settledShape(4, 1, 2), "wide", "4 of 7 is a majority whatever the other two are");
    assert.equal(settledShape(3, 1, 2), null, "3 of 6 is not, and 5 of 6 would be");
    assert.equal(settledShape(1, 3, 2), "tall", "3 of 6 tall: landscape can reach 3, not more");
    assert.equal(settledShape(0, 0, 0), "tall");
    assert.equal(settledShape(0, 0, 1), null);
});

test("Stash's default picture is known by its URL, and a cover by its group and stamp", async () => {
    const { isDefaultCover, coverKey } = await load();
    assert.equal(isDefaultCover(url(5, 1, true)), true);
    assert.equal(isDefaultCover(url(5)), false);
    assert.equal(isDefaultCover("/stash/group/5/frontimage?default=true&t=2"), true, "under a base path, either order");
    assert.equal(coverKey(url(12, 1700)), "12@1700");
    assert.equal(coverKey("/stash/group/12/frontimage?t=99"), "12@99");
    assert.notEqual(coverKey(url(12, 1700)), coverKey(url(12, 1800)), "a new picture is a new cover");
    assert.equal(coverKey("https://elsewhere/x.jpg"), "https://elsewhere/x.jpg");
});

test("a list is its path and query less the page, page size, zoom and display mode", async () => {
    const { listKey, pageOf } = await load();
    assert.equal(listKey("/groups", ""), "/groups");
    assert.equal(listKey("/groups/", "?p=3&z=2&disp=0&perPage=60"), "/groups");
    assert.equal(listKey("/groups", "?sortby=name&q=Coast&p=2"), listKey("/groups", "?q=Coast&sortby=name"));
    assert.notEqual(listKey("/groups", "?q=Coast"), listKey("/groups", "?q=Studies"));
    assert.equal(listKey("/performers/3/groups", ""), "/performers/3/groups");
    assert.equal(pageOf(""), 1);
    assert.equal(pageOf("?sortby=name&p=4"), 4);
    assert.equal(pageOf("?p=0"), 1);
});

test("covers this browser has seen decide a list at once, with nothing fetched", async () => {
    store.clear();
    const m = await load();
    for (let i = 1; i <= 5; i++) m.noteCover(url(i), 1280, 720);
    m.noteCover(url(6), 400, 600);
    const before = made.length;
    const run = new m.ShapeRun([url(1), url(2), url(3), url(6), url(4), url(5)], "/groups", 1);
    assert.equal(run.shape, "wide");
    assert.equal(run.state().how, "covers");
    assert.equal(made.length, before, "no picture asked for");
    // a newer stamp is a cover not seen yet
    const run2 = new m.ShapeRun([url(1, 2), url(2, 2), url(6)], "/groups/x", 1);
    assert.equal(run2.shape, null);
});

test("default pictures are left out of the count", async () => {
    store.clear();
    const m = await load();
    m.noteCover(url(1), 1280, 720);
    m.noteCover(url(2, 1, true), 400, 600); // never noted: it is the default
    const run = new m.ShapeRun([url(2, 1, true), url(3, 1, true), url(4, 1, true), url(1)], "/groups", 1);
    assert.equal(run.shape, "wide", "one landscape cover of one counted");
    const none = new m.ShapeRun([url(2, 1, true), null, url(3, 1, true)], "/groups/y", 1);
    assert.equal(none.shape, "tall", "nothing to count is tall");
});

test("unknown covers are asked for and decide as soon as the rest cannot change it", async () => {
    store.clear();
    const m = await load();
    SIZES.clear();
    const urls = [];
    for (let i = 1; i <= 6; i++) { urls.push(url(100 + i)); SIZES.set(url(100 + i), i <= 4 ? [1280, 720, 5 * i] : [400, 600, 400]); }
    const run = new m.ShapeRun(urls, "/groups", 1);
    assert.equal(run.shape, null);
    const t0 = Date.now();
    const shape = await run.until(Promise.resolve(), 300);
    assert.equal(shape, "wide");
    assert.equal(run.state().how, "probe");
    assert.ok(Date.now() - t0 < 200, `decided once four of six were landscape, not at the grace (${Date.now() - t0} ms)`);
    // the two still out are given up: the answer cannot change
    const probes = made.filter((i) => urls.includes(i.url));
    assert.equal(probes.length, 6);
    // and the list keeps its shape, the covers theirs
    await sleep(1100);
    const again = await load();
    const run2 = new again.ShapeRun(urls.slice(0, 4), "/groups", 1);
    assert.equal(run2.shape, "wide");
    assert.equal(run2.state().how, "covers");
});

test("covers slower than the start-up fall back to the list's last shape, then those that answered, then what this browser has seen, then tall", async () => {
    SIZES.clear();
    // the list's last shape
    store.clear();
    let m = await load();
    m.noteCover(url(1), 400, 600);
    m.noteCover(url(2), 400, 600);
    m.noteCover(url(3), 400, 600);
    let r = new m.ShapeRun([url(1), url(2), url(3)], "/groups?q=a", 1); // settles tall, kept
    assert.equal(r.shape, "tall");
    r = new m.ShapeRun([url(50), url(51), url(52)], "/groups?q=a", 1);
    assert.equal(await r.until(Promise.resolve(), 30), "tall");
    assert.equal(r.state().how, "last");

    // those that answered
    store.clear();
    m = await load();
    SIZES.set(url(60), [1280, 720, 1]);
    r = new m.ShapeRun([url(60), url(61), url(62)], "/groups?q=b", 1);
    assert.equal(await r.until(Promise.resolve(), 60), "wide");
    assert.equal(r.state().how, "partial");

    // what this browser has seen
    store.clear();
    m = await load();
    m.noteCover(url(70), 1280, 720);
    m.noteCover(url(71), 1280, 720);
    r = new m.ShapeRun([url(72), url(73)], "/groups?q=c", 1);
    assert.equal(await r.until(Promise.resolve(), 30), "wide");
    assert.equal(r.state().how, "seen");

    // nothing at all
    store.clear();
    m = await load();
    r = new m.ShapeRun([url(80), url(81)], "/groups?q=d", 1);
    assert.equal(await r.until(Promise.resolve(), 30), "tall");
    assert.equal(r.state().how, "default");
});

test("the wait runs alongside the canvas's start: never shorter than it, the grace counted from the start", async () => {
    store.clear();
    SIZES.clear();
    const m = await load();
    const r = new m.ShapeRun([url(90), url(91)], "/groups?q=e", 1);
    let done = false;
    const ready = new Promise((res) => setTimeout(() => { done = true; res(); }, 120));
    await r.until(ready, 20);
    assert.equal(done, true, "the guess waits for the canvas, which takes longer than the grace");
});

test("answers held up by a long canvas start are let in before the guess, unless the list has a last shape", async () => {
    // The covers answer at once, but the canvas's start holds the page
    // for 60 ms without a break, so their answers are still queued when it
    // ends: one turn lets them in, and the covers decide. (The answers are
    // 0 ms timers queued behind the start's own, so they are surely in the
    // queue before the turn's timer. At 5 ms they sat in Node's 5 ms timer
    // list, which Node may run after a 0 ms timer set later, and the test
    // failed about one full unit run in eight on a loaded machine.)
    const busyStart = () => new Promise((res) => setTimeout(() => { const t = Date.now(); while (Date.now() - t < 60); res(); }, 0));
    store.clear();
    SIZES.clear();
    let m = await load();
    const urls = [url(400), url(401), url(402)];
    for (const u of urls) SIZES.set(u, [1280, 720, 0]);
    let r = new m.ShapeRun(urls, "/groups?q=g", 1);
    assert.equal(await r.until(busyStart(), 0), "wide");
    assert.equal(r.state().how, "probe");

    // With a last shape of its own, the list takes it at once.
    store.clear();
    m = await load();
    m.noteCover(url(410), 400, 600);
    m.noteCover(url(411), 400, 600);
    new m.ShapeRun([url(410), url(411)], "/groups?q=h", 1); // settles tall, kept
    const more = [url(420), url(421), url(422)];
    for (const u of more) SIZES.set(u, [1280, 720, 5]);
    r = new m.ShapeRun(more, "/groups?q=h", 1);
    assert.equal(await r.until(busyStart(), 0), "tall");
    assert.equal(r.state().how, "last");
});

test("a later page of a list keeps the shape its first page decided, and asks for nothing", async () => {
    store.clear();
    SIZES.clear();
    const m = await load();
    for (let i = 1; i <= 3; i++) m.noteCover(url(i), 1280, 720);
    assert.equal(new m.ShapeRun([url(1), url(2), url(3)], "/groups", 1).shape, "wide");
    const before = made.length;
    for (let i = 10; i <= 14; i++) m.noteCover(url(i), 400, 600);
    const p2 = new m.ShapeRun([url(10), url(11), url(12), url(13), url(14)], "/groups", 2);
    assert.equal(p2.shape, "wide", "page 2 is all posters, and keeps the list's wide boxes");
    assert.equal(p2.state().how, "list");
    assert.equal(made.length, before);
    // page 1 again decides from its own covers
    const p1 = new m.ShapeRun([url(10), url(11), url(12)], "/groups", 1);
    assert.equal(p1.shape, "tall");
});

test("a probe gives its picture up once the size is known, except the first twelve covers, which the grid is about to show", async () => {
    store.clear();
    SIZES.clear();
    const m = await load();
    const urls = [];
    for (let i = 1; i <= 20; i++) { urls.push(url(300 + i)); SIZES.set(url(300 + i), [400, 600, 2]); }
    const r = new m.ShapeRun(urls, "/groups?q=f", 1);
    await r.until(Promise.resolve(), 200);
    await sleep(30);
    const probes = made.filter((i) => urls.includes(i.url));
    const given = probes.filter((i) => i.removed).map((i) => urls.indexOf(i.url));
    assert.ok(given.every((k) => k >= 12), `only covers past the twelfth given up (${given})`);
    assert.equal(probes.filter((i) => !i.removed).length, 12);
});
