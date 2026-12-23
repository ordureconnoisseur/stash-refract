// First visits. Ten times: a new browser (a profile made on disk for it,
// so nothing cached and no browser storage), and nothing of Refract's on
// the server either. Each one opens home and, once Refract has started
// there, loads /scenes in full; the scene list must draw every time.
//
// It guards the blank /scenes of 1.26.1's testing: .main empty, no list,
// no spinner, no error, about one load in four in Chromium. That one was
// not Refract's. Stash makes its own browser database on a browser's first
// page, and Chromium froze that page in its back-forward cache in the
// middle of it, so /scenes waited for the database forever (see
// storeReady in harness.mjs, which every load here waits for, as a
// person's first page gets to). Anything Refract does on a first visit
// that leaves /scenes empty shows up here.
import fs from "node:fs";
import path from "node:path";
import { CACHE } from "../../lib/library.mjs";
import { assertScratch } from "../../lib/stash.mjs";
import { launch } from "../../lib/browser.mjs";
import { removeOnExit, forget } from "../../lib/proc.mjs";
import { fail, JS, VIEWPORTS } from "../harness.mjs";

export const COLD_LOADS = 10;

const DRAWN = `(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-scenegrid-canvas")).some((e) => __laid(e)); })()`;
const STATE = `(() => {
    const m = document.querySelector(".main");
    return { main: m ? m.children.length : -1, list: !!document.querySelector(".main .item-list-container"), spinner: !!document.querySelector(".main .LoadingIndicator") };
})()`;

export const coldScenes = {
    id: "page/scenes-cold",
    title: `/scenes draws its list on ${COLD_LOADS} first visits from new browsers`,
    vp: ["desktop"],
    // Ten browsers, each making Stash's database once: 70 s in Firefox,
    // and the database alone can take 9 s a browser on a busy machine.
    timeout: 300000,
    async run(ctx) {
        const saved = await ctx.stash.refract();
        const v = VIEWPORTS.desktop;
        const took = [];
        try {
            for (let i = 1; i <= COLD_LOADS; i++) {
                await ctx.stash.gql('mutation($v: Any){ configureUISetting(key: "refract", value: $v) }', { v: {} });
                const dir = assertScratch(path.join(CACHE, `cold-${process.pid}-${ctx.kind}-${i}`));
                removeOnExit(dir);
                const browser = await launch(ctx.kind, dir);
                let page = null;
                try {
                    page = await browser.newPage();
                    await page.activate().catch(() => {});
                    await page.viewport(v.w, v.h, { mobile: v.mobile });
                    await page.goto(ctx.base + "/");
                    await ctx.waitFor("document.body && document.body.classList.contains('stash-liquid-glass')", 20000, `Refract to start (first visit ${i})`, page);
                    // Then straight on, as soon as Stash has its database: no
                    // wait for the home rows, so a first visit that leaves
                    // early is what this tries.
                    await ctx.storeReady(page);
                    const t0 = Date.now();
                    await page.goto(ctx.base + "/scenes");
                    const ok = await ctx.waitFor(DRAWN, 10000, "the scene list", page).then(() => true, () => false);
                    if (!ok) {
                        const st = await page.ev(STATE).catch(() => null);
                        const why = !st ? "" : st.main === 0 ? ": the page's main area is empty (Stash drew no list, no spinner)" : st.spinner ? ": still loading" : st.list ? ": Stash's list is there without Refract's grid" : "";
                        throw fail(`first visit ${i} of ${COLD_LOADS}: /scenes drew no scene list in ${(ctx.t(10000) / 1000).toFixed(0)}s${why}`);
                    }
                    took.push(Date.now() - t0);
                } finally {
                    if (page) {
                        await ctx.gather(page);
                        ctx.extraLogs.push(...page.logs);
                        await page.close().catch(() => {});
                    }
                    await browser.close().catch(() => {});
                    fs.rmSync(dir, { recursive: true, force: true });
                    forget(dir);
                }
            }
        } finally {
            await ctx.stash.gql('mutation($v: Any){ configureUISetting(key: "refract", value: $v) }', { v: saved });
        }
        return `${COLD_LOADS} of ${COLD_LOADS} first visits drew the scene list (in ${Math.min(...took)} to ${Math.max(...took)} ms)`;
    },
};

// First visits again, three of them, leaving home the moment Refract's
// first canvas goes in rather than once Stash has its database.
//
// It guards the blank /performers of 1.30.0's testing (refract-notes/
// coldblank131): the same frozen half-made database as above, but made
// far more likely by Refract. A home row's first canvas holds the page's
// main thread in one piece (3 s in this headless Chromium), and it started
// while Stash was making its database, so the database stayed half made
// for that long and a full load of a list page in that time came up empty
// (Refract 1.30.0: 19 of 30 first visits left at a random point in the
// first 1.5 s, against 6 of 30 with Refract off). Refract's renderers now
// wait for the database first (stashStoreMade in grid/src/webgl.ts), so
// when the first canvas goes in the database is made, and a page left at
// that moment is a safe one to leave.
export const COLD_CANVAS_LOADS = 3;
const LIST_MS = 20000;

// Where Stash's database stood when the first of Refract's canvases went
// into the page, asked of the browser at that moment.
const WATCH = `(() => {
    if (window.__coldCanvas) return;
    const w = (window.__coldCanvas = { at: null, store: null });
    new MutationObserver((recs, obs) => {
        for (const r of recs) for (const n of r.addedNodes) {
            if (n.nodeType !== 1 || n.tagName !== "CANVAS" || !/(^| )refract-(front|grid|scenegrid|eg)-canvas( |$)/.test(n.className)) continue;
            obs.disconnect();
            w.at = Math.round(performance.now());
            if (!indexedDB.databases) { w.store = "unknown (no indexedDB.databases)"; return; }
            indexedDB.databases().then((dbs) => {
                const d = dbs.find((x) => x.name === "localforage");
                w.store = d ? "localforage v" + d.version : "not made";
            }, (e) => { w.store = "unknown (" + e + ")"; });
            return;
        }
    }).observe(document, { childList: true, subtree: true });
})();`;

const GRID_DRAWN = `(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-grid-canvas")).some((e) => __laid(e)); })()`;

export const coldFirstCanvas = {
    id: "page/cold-first-canvas",
    title: `on ${COLD_CANVAS_LOADS} first visits from new browsers, Stash's database is made before Refract's first canvas, and /performers loaded then draws`,
    vp: ["desktop"],
    timeout: 180000,
    async run(ctx) {
        const saved = await ctx.stash.refract();
        const v = VIEWPORTS.desktop;
        const seen = [];
        try {
            for (let i = 1; i <= COLD_CANVAS_LOADS; i++) {
                await ctx.stash.gql('mutation($v: Any){ configureUISetting(key: "refract", value: $v) }', { v: {} });
                const dir = assertScratch(path.join(CACHE, `coldcanvas-${process.pid}-${ctx.kind}-${i}`));
                removeOnExit(dir);
                const browser = await launch(ctx.kind, dir);
                let page = null;
                try {
                    page = await browser.newPage();
                    await page.activate().catch(() => {});
                    await page.viewport(v.w, v.h, { mobile: v.mobile });
                    await page.preload(WATCH);
                    await page.goto(ctx.base + "/");
                    await ctx.waitFor(`(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-front-canvas")).some((e) => __laid(e)); })()`, 30000, `the home page's first row canvas (first visit ${i})`, page);
                    const w = await ctx.waitFor("window.__coldCanvas && window.__coldCanvas.store && window.__coldCanvas", 5000, "the database's state at the first canvas", page);
                    // Leave at once, by a full load, as a person typing an
                    // address or opening a bookmark would.
                    const t0 = Date.now();
                    await page.goto(ctx.base + "/performers");
                    // Generous: what this guards against never draws at all,
                    // and in Chromium the list took 6 to 9 s here, the home
                    // page having been left with its rows still starting.
                    const drew = await ctx.waitFor(GRID_DRAWN, LIST_MS, "the performer list", page).then(() => true, () => false);
                    const made = +(/^localforage v(\d+)$/.exec(w.store) || [])[1] >= 2;
                    if (!made || !drew) {
                        const st = drew ? null : await page.ev(STATE).catch(() => null);
                        const why = !st ? "" : st.main === 0 ? " (the page's main area is empty: Stash drew no list, no spinner)" : st.spinner ? " (still loading)" : st.list ? " (Stash's list is there without Refract's grid)" : "";
                        const parts = [];
                        if (!made) parts.push(`Refract's first canvas went in at ${w.at} ms while Stash's database was ${w.store}, not yet made`);
                        parts.push(drew ? "/performers drew all the same" : `/performers, loaded then, drew no list in ${(ctx.t(LIST_MS) / 1000).toFixed(0)}s${why}`);
                        throw fail(`first visit ${i} of ${COLD_CANVAS_LOADS}: ${parts.join("; ")}`);
                    }
                    seen.push(`${w.at} ms, list in ${Date.now() - t0} ms`);
                } finally {
                    if (page) {
                        await ctx.gather(page);
                        ctx.extraLogs.push(...page.logs);
                        await page.close().catch(() => {});
                    }
                    await browser.close().catch(() => {});
                    fs.rmSync(dir, { recursive: true, force: true });
                    forget(dir);
                }
            }
        } finally {
            await ctx.stash.gql('mutation($v: Any){ configureUISetting(key: "refract", value: $v) }', { v: saved });
        }
        return `${COLD_CANVAS_LOADS} of ${COLD_CANVAS_LOADS}: the database was made before the first canvas, and /performers drew (first canvas at ${seen.join("; ")})`;
    },
};

export default [coldScenes, coldFirstCanvas];
