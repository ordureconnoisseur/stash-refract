// A canvas grid whose WebGL context goes shows Stash's own grid in its place,
// never its empty box (grid/src/webgl.ts, watchContextLoss; forum post #253).
// Real Chrome on Android drops every context when its GPU process goes, and
// refuses new ones for about a minute after: before, each list in that
// minute showed the grid's empty box over the page's near-black background,
// which is the screen going black.
//
// The context is taken away here with WEBGL_lose_context, which the browser
// treats as a loss like any other. Each kind of grid (scenes, performers, an
// entity grid) in turn, twice. Given back 300 ms later, as a browser does
// once its GPU process is back: the canvas grid must stay and draw its cards
// again. Not given back: the canvas grid must be gone within 1.5 s of the
// wait for it (RESTORE_WAIT_MS, 2 s) and Stash's cards up after it. Then a
// list opened in the next moments must start on Stash's grid without trying
// a context first.
//
// On the Android emulator the GPU process itself goes now and then, so a
// grid may find its context already lost, or none to be had: then the
// browser has done the losing, and the same holds (the step says which).
import { fail } from "../harness.mjs";
import { decodePng } from "../../lib/png.mjs";

// grid/src/webgl.ts RESTORE_WAIT_MS
const RESTORE_WAIT_MS = 2000;

const KINDS = [
    { route: "/scenes", root: ".refract-scenegrid-root", card: ".scene-card" },
    { route: "/performers", root: ".refract-grid-root", card: ".performer-card" },
    { route: "/galleries", root: '.refract-eg-root[data-refract-eg="gallery"]', card: ".gallery-card" },
];

const inApp = (r) => `(history.pushState(null, "", ${JSON.stringify(r)}), dispatchEvent(new PopStateEvent("popstate")), true)`;

// "lost" when this took the context away, "gone" when the browser already
// had, "" when there was no canvas context to reach. With `back`, the
// context is given back 300 ms later.
const LOSE = (root, back = false) => `(() => {
    const c = document.querySelector(${JSON.stringify(root + " canvas")});
    const gl = c && (c.getContext("webgl2") || c.getContext("webgl"));
    if (!gl) return "";
    window.__lostAt = performance.now();
    if (gl.isContextLost()) return "gone";
    const x = gl.getExtension("WEBGL_lose_context");
    if (!x) return "";
    x.loseContext();
    if (${back}) setTimeout(() => x.restoreContext(), 300);
    return "lost";
})()`;

// How much the grid's part of the screen varies, the largest per-channel
// standard deviation: an empty band over the page background is near 0,
// drawn cards well above.
const ROOT_RECT = (root) => `(() => { const e = document.querySelector(${JSON.stringify(root)}); if (!e) return null; const b = e.getBoundingClientRect(); const top = Math.max(0, b.top), bottom = Math.min(innerHeight - 90, b.bottom); return bottom - top < 60 ? null : [Math.max(0, b.left), top, Math.min(innerWidth, b.right) - Math.max(0, b.left), bottom - top, innerWidth]; })()`;
function spread(png, [x, y, w, h, iw]) {
    const sc = png.w / iw;
    const sum = [0, 0, 0], sq = [0, 0, 0];
    let n = 0;
    for (let yy = Math.floor(y * sc); yy < Math.min(png.h, Math.floor((y + h) * sc)); yy += 3) {
        for (let xx = Math.floor(x * sc); xx < Math.min(png.w, Math.floor((x + w) * sc)); xx += 3) {
            const i = (yy * png.w + xx) * png.ch;
            for (let k = 0; k < 3; k++) {
                sum[k] += png.data[i + k];
                sq[k] += png.data[i + k] * png.data[i + k];
            }
            n++;
        }
    }
    if (!n) return 0;
    return Math.max(...sq.map((q, k) => Math.sqrt(Math.max(0, q / n - (sum[k] / n) ** 2))));
}

// Stash's own cards on the page and no canvas grid: the grid gave its place up.
const NATIVE = (k) => `!document.querySelector(${JSON.stringify(k.root)}) && document.querySelectorAll(".main ${k.card}").length > 0`;

export const lostContextFallsBack = {
    id: "grid/lost-context-falls-back",
    title: "a canvas grid that loses its WebGL context gives its place to Stash's own grid",
    vp: ["phone"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        const out = [];
        for (const k of KINDS) {
            // A fresh start for each kind: the last one's loss would
            // otherwise send this list straight to Stash's grid.
            await ctx.ev(`(window.__refractWebglDown = 0, true)`);
            await ctx.ev(inApp(k.route));
            const canvasUp = `(() => { const r = document.querySelector(${JSON.stringify(k.root)}); return !!(r && r.querySelector("canvas") && r.getBoundingClientRect().height > 0); })()`;
            // Stash's grid shows for a moment before the canvas grid on a
            // first visit, so it only counts here once a grid has said its
            // context failed (markWebglDown).
            const refused = `!!window.__refractWebglDown && (${NATIVE(k)})`;
            await ctx.waitFor(`${canvasUp} || ${refused}`, 20000, `the ${k.route} canvas grid`);
            if (!(await ctx.ev(canvasUp))) {
                // No context to be had: the grid went to Stash's at once.
                out.push(`${k.route} started on Stash's grid, the browser had no context to give`);
                continue;
            }
            await ctx.frames(4);
            const ctxBack = `(() => { const c = document.querySelector(${JSON.stringify(k.root + " canvas")}); const gl = c && (c.getContext("webgl2") || c.getContext("webgl")); return !!gl && !gl.isContextLost(); })()`;
            // Given back: the canvas grid stays and draws again.
            const back = await ctx.ev(LOSE(k.root, true));
            if (back === "lost") {
                await ctx.waitFor(ctxBack, ctx.t(3000), `the ${k.route} context given back`);
                await ctx.sleep(RESTORE_WAIT_MS + 500);
                await ctx.frames(3);
                if (!(await ctx.ev(`!!document.querySelector(${JSON.stringify(k.root)})`))) throw fail(`${k.route}: the canvas grid gave its place up although its context came back`);
                const rect = await ctx.ev(ROOT_RECT(k.root));
                const sp = rect ? spread(decodePng(await ctx.page.png()), rect) : null;
                if (sp !== null && sp < 12) throw fail(`${k.route}: the context came back but the canvas grid is still empty (spread ${sp.toFixed(1)})`);
                out.push(`${k.route} redrew after its context came back` + (sp === null ? "" : ` (spread ${Math.round(sp)})`));
            } else if (!back) throw fail(`${k.route}: could not reach the grid canvas's WebGL context to lose it`);
            // Not given back.
            const how = back === "gone" ? "gone" : await ctx.ev(LOSE(k.root));
            if (!how) throw fail(`${k.route}: could not reach the grid canvas's WebGL context to lose it`);
            // The canvas grid goes in the same React commit that puts
            // Stash's grid in, so what takes time after it is Stash drawing
            // its own cards, waited for separately.
            // A context the browser took may also come back by itself.
            const gave = `!document.querySelector(${JSON.stringify(k.root)})`;
            try {
                await ctx.waitFor(how === "gone" ? `${gave} || ${ctxBack}` : gave, RESTORE_WAIT_MS + ctx.t(1500), `the ${k.route} canvas grid to give its place up`);
            } catch {
                throw fail(`${k.route}: ${((RESTORE_WAIT_MS + ctx.t(1500)) / 1000).toFixed(1)} s after the grid's context was lost for good, the canvas grid was still on the page, drawing nothing`);
            }
            if (!(await ctx.ev(gave))) {
                out.push(`${k.route}: the browser lost the context and gave it back, the canvas grid stayed`);
                continue;
            }
            await ctx.waitFor(NATIVE(k), ctx.t(8000), `Stash's own cards on ${k.route}`);
            out.push(`${k.route} fell back in ${Math.round(await ctx.ev(`performance.now() - window.__lostAt`))} ms` + (how === "gone" ? " (the browser had already lost the context)" : ""));
        }
        // The last loss was a moment ago: the next list starts on Stash's grid.
        if (!(await ctx.ev(`!!window.__refractWebglDown`))) return out.join(", ");
        await ctx.ev(inApp("/scenes"));
        await ctx.waitFor(`document.querySelectorAll(".main .scene-card").length > 0`, 20000, "Stash's scene cards on /scenes");
        await ctx.frames(4);
        if (await ctx.ev(`!!document.querySelector(".refract-scenegrid-root")`)) throw fail("a list opened just after a lost context started a canvas grid again instead of Stash's grid");
        return out.join(", ") + "; the next list started on Stash's grid";
    },
};

// What a GPU crash does on Android, all at once: every context on the page
// lost, the kept ones off the page included, and no new one given out for a
// while. Recorded here by a preload that keeps every WebGL context the page
// makes and, once told to, answers null for a new one.
const REFUSE = `
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) {
        const gl = /webgl/i.test(String(t));
        if (gl && window.__refuseWebgl && !this.__hadGl) return null;
        const c = real.call(this, t, ...a);
        if (c && gl) { this.__hadGl = true; (window.__allGl = window.__allGl || new Set()).add(c); }
        return c;
    };
`;
const GPU_GONE = `(() => {
    window.__refuseWebgl = true;
    let n = 0;
    for (const gl of window.__allGl || []) {
        if (gl.isContextLost()) continue;
        const x = gl.getExtension("WEBGL_lose_context");
        if (x) { x.loseContext(); n++; }
    }
    return n;
})()`;

export const gpuGoneFallsBack = {
    id: "front/gpu-gone-falls-back",
    title: "after every context is lost and new ones refused, the home rows and the next list show Stash's own",
    vp: ["phone"],
    async run(ctx) {
        const stop = await ctx.page.preload(REFUSE);
        try {
            await ctx.goto("/");
            await ctx.homeLoaded();
            await ctx.waitFor(`document.querySelectorAll("canvas.refract-front-canvas").length > 0`, 20000, "the home rows drawn on the canvas");
            await ctx.ev(inApp("/scenes"));
            // On the Android emulator the GPU process may go by itself first,
            // and then the grid is already on Stash's (markWebglDown).
            const already = `!!window.__refractWebglDown && !document.querySelector(".refract-scenegrid-root") && document.querySelectorAll(".main .scene-card").length > 0`;
            await ctx.waitFor(`!!document.querySelector(".refract-scenegrid-root canvas") || (${already})`, 20000, "the /scenes canvas grid");
            const byBrowser = await ctx.ev(already);
            await ctx.frames(4);
            const n = await ctx.ev(GPU_GONE);
            if (n < 2 && !byBrowser) throw fail(`only ${n} WebGL contexts to lose: the home rows' kept renderers were not among them`);
            // Home, with no context to be had: every row Stash's carousel.
            await ctx.ev(inApp("/"));
            const EMPTY = `document.querySelectorAll(".recommendation-row .refract-front-strip").length`;
            try {
                await ctx.waitFor(`document.querySelectorAll(".recommendation-row").length > 0 && ${EMPTY} === 0 && document.querySelectorAll(".recommendation-row .card, .recommendation-row [class*='-card']").length > 0`, ctx.t(8000), "the home rows on Stash's carousel");
            } catch {
                const left = await ctx.ev(`Array.from(document.querySelectorAll(".recommendation-row .refract-front-strip")).filter((s) => !s.querySelector("canvas")).length`);
                throw fail(`home: ${left} rows still an empty canvas strip 8 s after every context went and none could be had`);
            }
            const t0 = await ctx.ev(`performance.now()`);
            // And a list: Stash's grid, not an empty canvas box.
            await ctx.ev(inApp("/scenes"));
            try {
                await ctx.waitFor(`!document.querySelector(".refract-scenegrid-root") && document.querySelectorAll(".main .scene-card").length > 0`, RESTORE_WAIT_MS + ctx.t(3000), "Stash's scene cards on /scenes");
            } catch {
                throw fail("/scenes: with no context to be had, the canvas grid stayed on the page, drawing nothing");
            }
            return (byBrowser ? "the browser's GPU process went first; " : "") + `${n} contexts lost; home on Stash's carousels, /scenes on Stash's grid ${Math.round((await ctx.ev(`performance.now()`)) - t0)} ms after opening`;
        } finally {
            await ctx.ev(`(window.__refuseWebgl = false, true)`).catch(() => {});
            await stop();
        }
    },
};

export default [lostContextFallsBack, gpuGoneFallsBack];
