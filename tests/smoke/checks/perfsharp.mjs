// Performer pictures on the /performers canvas grid as sharp as 1.29.3 drew
// them (forum post 255: "slightly zoomed in" and "quite blurry" on 1.29).
//
// Since 1.29.4 a picture bigger than its card is resized to the card's own
// pixel size off the main thread (grid/src/prepare.ts) and the bake copies
// it in. It was not copied: it was drawn to the card's CSS size under the
// screen's scale, a second resample by a fraction of a pixel (171.1 CSS px is
// 342.2 device px into a 342 px canvas), and on neutral slanted edges that
// widened the 10-90% edge rise by 0.15 to 0.5 px in Chrome and Firefox. And a
// picture resized for one card size that arrived after the size changed (the
// zoom slider, a resize) was stretched to the new size, while the fresh one
// at the right size was thrown away.
//
// The check makes its own performers, each with a big generated test pattern
// of its own, and lists only them. Every bake of a resized picture has to be
// a pixel-for-pixel copy into a canvas of the bitmap's size (read from a
// wrapper around drawImage). Then, where the zoom changes the card size, the
// list is loaded at another zoom with every picture held back on its way,
// the zoom is put back and the pictures let go: every card has to come out
// as a fresh load at that zoom draws it, compared pixel by pixel. The
// performers are taken away at the end.
//
// Both screenshots are taken with the grid's anchor measured on the settled
// page, as a scroll that stops measures it (grid.ts, onScroll). A fresh load
// measures it once at mount, and when the page above the grid settles a
// pixel or so lower after that, the canvas keeps its first place until the
// next scroll: the cards land where they should, but every one is sampled a
// quarter pixel off, up to about 1 a channel on these patterns. That is older
// than this check (9152c7ce: 5 of 6 fresh loads in Firefox) and not what it
// is after, so it is taken out of the comparison.
import fs from "node:fs";
import path from "node:path";
import { fail } from "../harness.mjs";
import { run } from "../../lib/proc.mjs";
import { decodePng } from "../../lib/png.mjs";

const G = "window.__refractGrid";
const SIZES = [[1200, 1800], [1600, 2400], [2400, 3600], [3000, 3000], [3600, 2400], [1000, 2000]];
const N = SIZES.length;
const READY = `(() => { const g = ${G}; return !!g && g.liveCards >= ${N} && g.thumbsDrawn >= g.liveCards; })()`;

// Performer pictures held back while sessionStorage says so, until the check
// lets them go; and every ImageBitmap drawn into a canvas, with where its
// rectangle lands in that canvas's own pixels.
const HOOK = `(() => {
  const f = window.fetch;
  const held = [];
  window.__psHeld = () => held.length;
  window.__psRelease = () => { const h = held.splice(0); for (const go of h) go(); return h.length; };
  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (sessionStorage.getItem("__psHold") === "1" && /\\/performer\\/\\d+\\/image/.test(url)) {
      return new Promise((go) => held.push(go)).then(() => f.call(window, input, init));
    }
    return f.call(window, input, init);
  };
  const log = window.__psDraws = [];
  const di = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (img, ...a) {
    try {
      if (typeof ImageBitmap !== "undefined" && img instanceof ImageBitmap && a.length === 8 && log.length < 1000) {
        const m = this.getTransform();
        log.push({ bw: img.width, bh: img.height, sw: a[2], sh: a[3], dw: a[6] * m.a, dh: a[7] * m.d, cw: this.canvas.width, ch: this.canvas.height });
      }
    } catch (e) { /* the draw goes ahead whatever the log does */ }
    return di.call(this, img, ...a);
  };
})()`;

// A scroll event with nothing moved: the grid measures its anchor again when
// the scroll settles (160 ms).
const SETTLE = `(dispatchEvent(new Event("scroll")), true)`;

const inApp = (r) => `(() => { history.pushState(null, "", ${JSON.stringify(r)}); dispatchEvent(new PopStateEvent("popstate")); return true; })()`;

const STATE = `(() => { const g = ${G}; return { top: g.canvasTop, cardW: g.cardW, cardH: g.cardH, dpr: devicePixelRatio, iw: innerWidth,
  hits: Array.from(document.querySelectorAll(".refract-grid-hits .refract-grid-hit")).map((a) => { const r = a.getBoundingClientRect();
    return { href: a.getAttribute("href"), x: r.x, y: r.y, w: r.width, h: r.height }; }) }; })()`;

// Big generated test patterns (ffmpeg's testsrc2: bars, ramps and text), each
// carrying this run's mark after its end so no two runs share a picture file.
async function makePictures(dir, mark) {
    fs.mkdirSync(dir, { recursive: true });
    const out = [];
    for (let i = 0; i < N; i++) {
        const [w, h] = SIZES[i];
        const file = path.join(dir, `big${i}.jpg`);
        await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", `testsrc2=s=${w}x${h}:d=1`, "-frames:v", "1", "-q:v", "3", file]);
        out.push("data:image/jpeg;base64," + Buffer.concat([fs.readFileSync(file), Buffer.from(`${mark} ${i}`)]).toString("base64"));
    }
    return out;
}

// Each listed card's pixels, by performer link, from one screenshot.
function cards(png, st) {
    const k = png.w / st.iw;
    const out = new Map();
    for (const h of st.hits) {
        const x = Math.round(h.x * k), y = Math.round(h.y * k), w = Math.round(h.w * k), hh = Math.round(h.h * k);
        if (x < 0 || y < 0 || x + w > png.w || y + hh > png.h) continue;
        const data = Buffer.alloc(w * hh * 3);
        for (let r = 0; r < hh; r++) {
            for (let c = 0; c < w; c++) {
                const s = ((y + r) * png.w + x + c) * png.ch, d = (r * w + c) * 3;
                data[d] = png.data[s];
                data[d + 1] = png.data[s + 1];
                data[d + 2] = png.data[s + 2];
            }
        }
        out.set(h.href, { w, h: hh, data });
    }
    return out;
}

// Every bake of a resized picture in a fresh load: at least N into a card
// canvas of W x H device pixels, each a 1:1 copy. Returns how many.
function copiesInto(draws, W, H, at) {
    const bakes = draws.filter((d) => d.cw === W && d.ch === H);
    if (bakes.length < N) {
        const sizes = [...new Set(draws.map((d) => `${d.cw}x${d.ch}`))].slice(0, 4).join(", ");
        throw fail(`${at}: only ${bakes.length} of ${N} pictures were resized off the main thread and baked into a ${W}x${H} card canvas (${draws.length} bitmap draws in all${sizes ? `, into ${sizes}` : ""})`);
    }
    const bad = bakes.find((d) => Math.abs(d.sw - W) > 1e-6 || Math.abs(d.sh - H) > 1e-6 || Math.abs(d.dw - W) > 1e-6 || Math.abs(d.dh - H) > 1e-6);
    if (bad) throw fail(`${at}: a picture resized for its card was resampled a second time: a ${+bad.sw.toFixed(2)}x${+bad.sh.toFixed(2)} part of a ${bad.bw}x${bad.bh} bitmap drawn over ${+bad.dw.toFixed(2)}x${+bad.dh.toFixed(2)} pixels of the ${W}x${H} card canvas, not copied 1:1`);
    return bakes.length;
}

const meanDiff = (a, b) => {
    let s = 0;
    for (let i = 0; i < a.data.length; i++) s += Math.abs(a.data[i] - b.data[i]);
    return s / a.data.length;
};

export const performerPicturesSharp = {
    id: "performer/big-pictures-sharp",
    title: "big performer pictures are copied into their cards without a second resample, and a zoom change with pictures on their way leaves every card as a fresh load draws it",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const mark = `ZZ refract-smoke sharp ${ctx.kind} ${ctx.vp} ${process.pid} ${Date.now()}`;
        const pics = await makePictures(path.join(ctx.stash.dir, "perfsharp-media"), mark);
        const stop = await ctx.page.preload(HOOK);
        const made = [];
        const list = (z) => `/performers?q=${encodeURIComponent(mark)}&sortby=name&sortdir=asc&z=${z}`;
        try {
            for (let i = 0; i < N; i++) {
                const d = await ctx.stash.gql(`mutation($i: PerformerCreateInput!) { performerCreate(input: $i) { id } }`,
                    { i: { name: `${mark} ${i}`, image: pics[i] } });
                made.push(d.performerCreate.id);
            }
            // A fresh load at the usual zoom: the reference, and every bake
            // a copy.
            await ctx.goto(list(1));
            await ctx.ev(`(sessionStorage.removeItem("__psHold"), true)`);
            await ctx.page.mouse("move", 2, 2);
            await ctx.waitFor(READY, 20000, `the performers canvas with all ${N} new performers' pictures drawn`);
            await ctx.ev(SETTLE);
            await ctx.sleep(ctx.t(600));
            await ctx.frames(3);
            const ref = await ctx.ev(STATE);
            const W = Math.round(ref.cardW * Math.min(ref.dpr, 2)), H = Math.round(ref.cardH * Math.min(ref.dpr, 2));
            const copies = (draws, at) => copiesInto(draws, W, H, at);
            const first = copies(await ctx.ev(`window.__psDraws.splice(0)`), "a fresh load");
            const before = cards(decodePng(await ctx.page.png()), ref);
            if (before.size < 2) throw fail(`only ${before.size} of ${N} cards are wholly on screen to compare`);

            // Another zoom with every picture held on its way, the zoom put
            // back, then the pictures let go.
            await ctx.ev(`(sessionStorage.setItem("__psHold", "1"), true)`);
            await ctx.goto(list(0));
            await ctx.page.mouse("move", 2, 2);
            await ctx.waitFor(`(() => { const g = ${G}; return !!g && g.liveCards >= ${N} && window.__psHeld() >= ${Math.min(N, 8)}; })()`, 20000, "the list at the smaller zoom with its pictures held back");
            const small = await ctx.ev(`${G}.cardW`);
            if (Math.abs(small - ref.cardW) < 0.5) {
                await ctx.ev(`(sessionStorage.removeItem("__psHold"), window.__psRelease(), true)`);
                return `${first} pictures copied 1:1 into ${W}x${H} card canvases; the zoom does not change the card size here (${ref.cardW.toFixed(1)} px), so no zoom change was tried`;
            }
            await ctx.ev(`window.__psDraws.splice(0).length`);
            await ctx.ev(inApp(list(1)));
            await ctx.waitFor(`Math.abs(${G}.cardW - ${ref.cardW}) < 0.01`, 8000, "the cards back at the usual size");
            await ctx.frames(3);
            const released = await ctx.ev(`(sessionStorage.removeItem("__psHold"), window.__psRelease())`);
            await ctx.waitFor(READY, 20000, "every picture drawn after the zoom change");
            await ctx.ev(SETTLE);
            await ctx.sleep(ctx.t(1200));
            await ctx.frames(3);
            const draws = await ctx.ev(`window.__psDraws.splice(0)`);
            const stale = draws.find((d) => d.cw === W && d.ch === H && (d.bw < W || d.bh < H));
            if (stale) throw fail(`a picture resized for the ${small.toFixed(1)} px card was stretched into the ${W}x${H} canvas of the ${ref.cardW.toFixed(1)} px card after the zoom change (a ${stale.bw}x${stale.bh} bitmap)`);
            const second = copies(draws, "after the zoom change");
            const st = await ctx.ev(STATE);
            if (st.top !== ref.top) throw fail(`the canvas sits at ${st.top} px after the zoom change and at ${ref.top} px on a fresh load, both after a scroll settled, so the cards cannot be compared pixel for pixel`);
            const after = cards(decodePng(await ctx.page.png()), st);
            const diffs = [];
            for (const [href, a] of before) {
                const b = after.get(href);
                if (!b) throw fail(`the card for ${href} is not on screen after the zoom change`);
                if (b.w !== a.w || b.h !== a.h) throw fail(`the card for ${href} is ${b.w}x${b.h} after the zoom change, ${a.w}x${a.h} on a fresh load`);
                diffs.push(meanDiff(a, b));
            }
            const worst = Math.max(...diffs);
            if (worst > 1) throw fail(`after a zoom change with ${released} pictures on their way, a card differs from a fresh load by ${worst.toFixed(2)} a channel on average (want 1 or less; all: ${diffs.map((d) => d.toFixed(2)).join(", ")})`);
            return `${first} pictures copied 1:1 into ${W}x${H} card canvases; zoom ${small.toFixed(1)} -> ${ref.cardW.toFixed(1)} px with ${released} pictures held: ${second} copies, the ${diffs.length} cards on screen within ${worst.toFixed(2)} of a fresh load`;
        } finally {
            await ctx.ev(`(sessionStorage.removeItem("__psHold"), window.__psRelease && window.__psRelease(), true)`).catch(() => {});
            await stop().catch(() => {});
            await ctx.goto("/");
            if (made.length) await ctx.stash.gql(`mutation($ids: [ID!]!) { performersDestroy(ids: $ids) }`, { ids: made });
        }
    },
};

// Lite bakes the same pictures. 1.29.4 baked them at 1x in lite, a quarter of
// the pixels on a 2x screen, and they came out soft (forum post 255); since
// 1.30.0 lite bakes at the screen's pixels too, at most 2x. On the phone
// (pixel ratio 2 or more) every bake, lite on, is a 1:1 copy into a canvas of
// the card's device pixels.
export const performerPicturesSharpLite = {
    id: "performer/big-pictures-sharp-lite",
    title: "with lite mode on, big performer pictures are baked at the screen's pixels (at most 2x) and copied in 1:1, as outside lite",
    vp: ["phone"],
    async run(ctx) {
        const mark = `ZZ refract-smoke sharplite ${ctx.kind} ${ctx.vp} ${process.pid} ${Date.now()}`;
        const pics = await makePictures(path.join(ctx.stash.dir, "perfsharp-media"), mark);
        const stop = await ctx.page.preload(HOOK);
        const made = [];
        let lite = false;
        try {
            for (let i = 0; i < N; i++) {
                const d = await ctx.stash.gql(`mutation($i: PerformerCreateInput!) { performerCreate(input: $i) { id } }`,
                    { i: { name: `${mark} ${i}`, image: pics[i] } });
                made.push(d.performerCreate.id);
            }
            await ctx.goto("/");
            await ctx.settings({ "refract.liteMode": "1" });
            lite = true;
            await ctx.goto(`/performers?q=${encodeURIComponent(mark)}&sortby=name&sortdir=asc&z=1`);
            await ctx.waitFor(`document.body.classList.contains("refract-lite")`, 5000, "body.refract-lite");
            await ctx.ev(`(sessionStorage.removeItem("__psHold"), true)`);
            await ctx.waitFor(READY, 20000, `the performers canvas in lite with all ${N} new performers' pictures drawn`);
            await ctx.frames(3);
            const st = await ctx.ev(STATE);
            if (st.dpr < 2) return `the screen's pixel ratio is ${st.dpr}, where lite and the rest bake alike; nothing to compare`;
            const W = Math.round(st.cardW * Math.min(st.dpr, 2)), H = Math.round(st.cardH * Math.min(st.dpr, 2));
            const n = copiesInto(await ctx.ev(`window.__psDraws.splice(0)`), W, H, "in lite");
            return `lite at pixel ratio ${st.dpr}: ${n} pictures copied 1:1 into ${W}x${H} card canvases (the ${st.cardW.toFixed(1)} x ${st.cardH.toFixed(1)} px card at ${Math.min(st.dpr, 2)}x)`;
        } finally {
            if (lite) await ctx.settings({ "refract.liteMode": null }).catch(() => {});
            await stop().catch(() => {});
            await ctx.goto("/");
            if (made.length) await ctx.stash.gql(`mutation($ids: [ID!]!) { performersDestroy(ids: $ids) }`, { ids: made });
        }
    },
};

export default [performerPicturesSharp, performerPicturesSharpLite];
