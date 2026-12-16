// Lite mode keeps a baked card picture in one place, the GPU, and keeps
// about a screenful of them (grid/src/liteMemory.ts). Each canvas page reads
// out its caches' budget and fill and how many 2D canvases it let go after
// their upload (`memory` in each grid's diagnostics). Outside lite nothing is
// let go and the caches keep up to 150 a kind.
import { fail, VIEWPORTS } from "../harness.mjs";
import { decodePng } from "../../lib/png.mjs";

// Each canvas page: where it is, its diagnostics, and when its pictures are in.
const PAGES = [
    ["/performers", "performers", "window.__refractGrid", "g.liveCards > 0 && g.thumbsDrawn >= g.liveCards"],
    ["/scenes", "scenes", "window.__refractSceneGrid", "g.liveCards > 0 && g.coversDrawn >= g.liveCards"],
    ["/studios", "studios", "(window.__refractEntityGrid || {}).studio", "g.liveCards > 0 && g.thumbsDrawn > 0"],
    ["/", "home", "((window.__refractFront || {}).rows || [])[0]", "g.liveCards > 0 && g.thumbsDrawn > 0"],
];

const read = (diag) => `(() => { const g = ${diag}; return g ? { memory: g.memory, live: g.liveCards } : null; })()`;

export const liteLetGo = {
    id: "lite/canvases-let-go",
    title: "with lite mode on, the canvas pages let each baked canvas go and keep a screenful of pictures",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        await ctx.settings({ "refract.liteMode": "1" });
        const out = [];
        const bad = [];
        try {
            for (const [p, name, diag, ready] of PAGES) {
                await ctx.goto(p);
                await ctx.waitFor(`document.body.classList.contains("refract-lite")`, 5000, "body.refract-lite");
                await ctx.waitFor(`(() => { const g = ${diag}; return !!g && (${ready}); })()`, 20000, `the ${name} canvas with its pictures in`);
                await ctx.settle(300, 2000);
                const g = await ctx.ev(read(diag));
                const m = g.memory;
                if (!(m.released > 0)) bad.push(`${name}: no baked canvas was let go (released ${m.released})`);
                if (!(m.cacheMax < 150)) bad.push(`${name}: the picture cache keeps ${m.cacheMax}, not lite's screenful`);
                if (m.pictures > m.cacheMax + g.live) bad.push(`${name}: ${m.pictures} pictures kept over a budget of ${m.cacheMax} with ${g.live} cards mounted`);
                out.push(`${name} let go ${m.released}, keeps ${m.pictures} (budget ${m.cacheMax} plus ${g.live} cards mounted)`);
            }
        } finally {
            await ctx.settings({ "refract.liteMode": null });
        }
        if (bad.length) throw fail(bad.join("; "));
        // And outside lite nothing is let go.
        await ctx.goto("/performers");
        await ctx.waitFor(`(() => { const g = window.__refractGrid; return !!g && !document.body.classList.contains("refract-lite") && g.liveCards > 0 && g.thumbsDrawn >= g.liveCards; })()`, 20000, "the performers canvas outside lite");
        const n = await ctx.ev(read("window.__refractGrid"));
        if (n.memory.released !== 0) throw fail(`outside lite the performers grid let ${n.memory.released} canvases go`);
        return `${out.join("; ")}; outside lite: none let go, ${n.memory.cacheMax} kept`;
    },
};

// The scene grid's hover preview needs its cover's brightness. With the
// canvas let go it is read back from the GPU instead, and must agree with
// the canvas's own measure outside lite (the floor it sets is a fraction of
// it, preview.ts `emptyFloor`).
export const liteCoverLum = {
    id: "lite/scene-cover-brightness",
    title: "with lite mode on, a scene cover's brightness reads the same from the GPU as from its canvas",
    vp: ["desktop"],
    async run(ctx) {
        const want = `(() => { const g = window.__refractSceneGrid; return !!g && g.liveCards > 0 && g.coversDrawn >= g.liveCards; })()`;
        await ctx.goto("/scenes?sortby=title");
        await ctx.waitFor(want, 20000, "the scenes canvas with its covers in");
        const full = await ctx.ev("window.__refractSceneGrid.firstCoverLum");
        await ctx.settings({ "refract.liteMode": "1" });
        let lite;
        try {
            await ctx.goto("/scenes?sortby=title");
            await ctx.waitFor(`document.body.classList.contains("refract-lite")`, 5000, "body.refract-lite");
            await ctx.waitFor(want, 20000, "the scenes canvas with its covers in, in lite");
            const m = await ctx.ev("window.__refractSceneGrid.memory");
            if (!(m.released > 0)) throw fail(`lite let no scene canvas go (released ${m.released}), so the GPU read is not what this measured`);
            lite = await ctx.ev("window.__refractSceneGrid.firstCoverLum");
        } finally {
            await ctx.settings({ "refract.liteMode": null });
        }
        if (!(full >= 0)) throw fail(`outside lite the first cover's brightness is ${full}`);
        if (!(lite >= 0)) throw fail(`in lite the first cover's brightness is ${lite} (unreadable from the GPU)`);
        if (Math.abs(lite - full) > 8) throw fail(`the first cover's brightness is ${lite.toFixed(1)} in lite but ${full.toFixed(1)} outside it`);
        return `first cover ${full.toFixed(1)} from its canvas, ${lite.toFixed(1)} from the GPU in lite`;
    },
};

// How much a box of the screenshot varies (gallery.mjs, spreadIn): a drawn
// card varies a lot, an empty one is the page's flat background.
function spreadIn(png, scale, [x, y, w, h]) {
    const x0 = Math.max(0, Math.floor((x + w * 0.1) * scale)), x1 = Math.min(png.w, Math.floor((x + w * 0.9) * scale));
    const y0 = Math.max(0, Math.floor((y + h * 0.1) * scale)), y1 = Math.min(png.h, Math.floor((y + h * 0.9) * scale));
    const sum = [0, 0, 0], sq = [0, 0, 0];
    let n = 0;
    for (let yy = y0; yy < y1; yy += 2) {
        for (let xx = x0; xx < x1; xx += 2) {
            const i = (yy * png.w + xx) * png.ch;
            for (let k = 0; k < 3; k++) {
                sum[k] += png.data[i + k];
                sq[k] += png.data[i + k] * png.data[i + k];
            }
            n++;
        }
    }
    if (!n) return 0;
    return Math.max(...sq.map((s, k) => Math.sqrt(Math.max(0, s / n - (sum[k] / n) ** 2))));
}

const HITS = `Array.from(document.querySelectorAll("a.refract-grid-hit")).map((a) => { const r = a.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }).filter((h) => h[1] >= 0 && h[1] + h[3] <= innerHeight && h[2] > 20)`;

// A canvas whose pictures were let go cannot be uploaded again, so when the
// GPU loses the context and gives it back the grid bakes everything anew
// (renderer.ts, takeRestored). WEBGL_lose_context does to one canvas what a
// GPU reset does to all of them.
export const liteRestore = {
    id: "lite/context-restored",
    title: "with lite mode on, the performers grid draws its cards again after the GPU loses and restores its context",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        await ctx.settings({ "refract.liteMode": "1" });
        try {
            await ctx.goto("/performers");
            await ctx.waitFor(`document.body.classList.contains("refract-lite")`, 5000, "body.refract-lite");
            await ctx.waitFor(`(() => { const g = window.__refractGrid; return !!g && g.liveCards > 0 && g.thumbsDrawn >= g.liveCards && g.memory.released > 0; })()`, 20000, "the performers canvas with its pictures in and their canvases let go");
            await ctx.settle(300, 2000);
            const before = await ctx.ev(`({ drawn: window.__refractGrid.thumbsDrawn, released: window.__refractGrid.memory.released })`);
            const lost = await ctx.ev(`(() => {
                const cv = document.querySelector(".refract-grid-canvas");
                const gl = cv && (cv.getContext("webgl2") || cv.getContext("webgl"));
                const ext = gl && gl.getExtension("WEBGL_lose_context");
                if (!ext) return false;
                window.__liteLose = ext;
                ext.loseContext();
                return true;
            })()`);
            if (!lost) return "skipped: this browser offers no WEBGL_lose_context";
            await ctx.waitFor(`(() => { const cv = document.querySelector(".refract-grid-canvas"); const gl = cv && (cv.getContext("webgl2") || cv.getContext("webgl")); return !!gl && gl.isContextLost(); })()`, 5000, "the context lost");
            await ctx.sleep(300);
            await ctx.ev(`(window.__liteLose.restoreContext(), true)`);
            await ctx.waitFor(`(() => { const g = window.__refractGrid; return g.thumbsDrawn > ${before.drawn} && g.memory.released > ${before.released} && g.thumbsDrawn - ${before.drawn} >= g.liveCards; })()`, 20000, "the cards' pictures baked again after the context came back");
            await ctx.settle(300, 2000);
            await ctx.frames(3);
            const iw = await ctx.ev("innerWidth");
            const hits = await ctx.ev(HITS);
            if (!hits.length) throw fail("no performer card wholly in view to look at");
            const png = decodePng(await ctx.page.png());
            const scale = png.w / iw;
            const blank = hits.filter((h) => spreadIn(png, scale, h) < 12);
            if (blank.length) throw fail(`${blank.length} of the ${hits.length} cards in view are not drawn after the context came back`);
            const after = await ctx.ev(`({ drawn: window.__refractGrid.thumbsDrawn, released: window.__refractGrid.memory.released })`);
            return `context lost and restored: ${after.drawn - before.drawn} pictures baked again, ${after.released - before.released} canvases let go again, all ${hits.length} cards in view drawn`;
        } finally {
            await ctx.settings({ "refract.liteMode": null });
        }
    },
};

// Lite's DOM cards are still at rest: no animation runs once nothing moves.
// The classic card layout's favourite hearts beat for as long as the page
// was open until lite held them (css/15_lite.css); outside lite they beat,
// which is what shows this can see one.
const DOM_CARDS = { "refract.webglPerformerGrid": "0", "refract.webglEntityGrids": "0", "refract.perfCardStyle": "classic" };
const RUNNING = `document.getAnimations().filter((a) => a.playState === "running").map((a) => (a.animationName || a.constructor.name) + " on " + ((a.effect && a.effect.target && (a.effect.target.className || a.effect.target.tagName)) || "?").toString().slice(0, 60))`;

export const liteDomStill = {
    id: "lite/dom-cards-still",
    title: "with lite mode on, Stash's own card lists run no animation at rest, favourite hearts included",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        await ctx.settings(DOM_CARDS);
        const out = [];
        try {
            await ctx.goto("/performers");
            await ctx.waitFor(`document.querySelector(".performer-card .favorite-button.favorite")`, 15000, "a favourite performer's card");
            await ctx.page.mouse("move", 1595, 995);
            await ctx.settle(400, 3000);
            const full = (await ctx.ev(RUNNING)).filter((n) => n.startsWith("refractHeartbeat"));
            if (!full.length) throw fail("outside lite no favourite heart beats on the classic cards, so this check cannot see one");
            out.push(`outside lite ${full.length} hearts beat`);
            await ctx.settings({ "refract.liteMode": "1" });
            for (const p of ["/performers", "/studios"]) {
                await ctx.goto(p);
                await ctx.waitFor(`document.body.classList.contains("refract-lite") && document.querySelector(".performer-card, .studio-card")`, 15000, `lite and the cards on ${p}`);
                await ctx.page.mouse("move", 1595, 995);
                await ctx.settle(400, 3000);
                await ctx.sleep(1500);
                const run = await ctx.ev(RUNNING);
                if (run.length) throw fail(`${p}: ${run.length} animations still run in lite at rest: ${run.slice(0, 4).join(", ")}`);
                out.push(`${p} still`);
            }
        } finally {
            await ctx.settings({ ...Object.fromEntries(Object.keys(DOM_CARDS).map((k) => [k, null])), "refract.liteMode": null });
        }
        return out.join("; ");
    },
};

// The test library is small: at the full desktop size every card fits on
// one screen and the scene list cannot scroll. The checks that need cards
// out of view, or room to scroll, use a smaller window for their run.
const SMALL = [900, 560];
const smaller = (ctx) => ctx.page.viewport(SMALL[0], SMALL[1], { mobile: false });
const fullSize = (ctx) => ctx.page.viewport(VIEWPORTS.desktop.w, VIEWPORTS.desktop.h, { mobile: false });

const IN_APP = (r) => `(() => { history.pushState(null, "", ${JSON.stringify(r)}); dispatchEvent(new PopStateEvent("popstate")); return true; })()`;

// A grid's renderer is kept for the next visit (renderer.ts, park), and its
// drawing buffer, the size of the view at the screen's pixels, is never
// shown while it waits: lite shrinks it to one pixel once the next page has
// drawn, and the next visit sizes it again.
export const liteParked = {
    id: "lite/kept-renderer-small",
    title: "with lite mode on, a kept grid renderer holds a one-pixel drawing buffer and only the cards in view, and draws full size again on return",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        await ctx.settings({ "refract.liteMode": "1" });
        await smaller(ctx);
        try {
            const ready = `(() => { const g = window.__refractGrid; return !!g && document.body.classList.contains("refract-lite") && g.liveCards > 0 && g.thumbsDrawn >= g.liveCards; })()`;
            await ctx.goto("/performers");
            await ctx.waitFor(ready, 20000, "the performers canvas in lite");
            const shown = await ctx.ev("window.__refractGrid.memory.buffer");
            if (!(shown[0] > 100 && shown[1] > 100)) throw fail(`the performers grid draws into a ${shown.join("x")} buffer`);
            const before = await ctx.ev("(() => { const g = window.__refractGrid; return { live: g.liveCards, pictures: g.memory.pictures, plates: g.memory.plates }; })()");
            // Cards on screen, wholly or in part: what the kept renderer holds on to.
            const inView = await ctx.ev(`Array.from(document.querySelectorAll("a.refract-grid-hit")).filter((a) => { const r = a.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 20; }).length`);
            // The grid takes its diagnostics with it when it goes; the old
            // object still reads the renderer it parked.
            await ctx.ev("(window.__liteOldGrid = window.__refractGrid, true)");
            // In the app, so the renderer is kept rather than the page reloaded.
            await ctx.ev(IN_APP("/scenes"));
            await ctx.waitFor(`!document.querySelector(".refract-grid-canvas") && document.querySelector(".refract-scenegrid-canvas")`, 10000, "the scenes page, the performers grid gone");
            // The scene grid's kept renderer, the same way: plates for the scene
            // cards in view only (its pictures also count studio logos and avatars).
            await ctx.waitFor(`(() => { const g = window.__refractSceneGrid; return !!g && g.liveCards > 0 && g.coversDrawn >= g.liveCards; })()`, 20000, "the scenes canvas with its covers in");
            const sceneInView = await ctx.ev(`Array.from(document.querySelectorAll("a.refract-scenegrid-hit")).filter((a) => { const r = a.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 20; }).length`);
            await ctx.ev("(window.__liteOldScenes = window.__refractSceneGrid, true)");
            await ctx.ev(IN_APP("/performers"));
            await ctx.waitFor(ready, 20000, "the performers canvas again");
            // The trim waits until the next page has drawn and the browser is
            // idle (grid/src/liteMemory.ts, afterSettle): about two seconds.
            await ctx.waitFor(`(() => { const m = window.__liteOldScenes.memory; return m.buffer[0] === 1 && m.plates <= ${sceneInView}; })()`, 10000, "the kept scene renderer to be made small").catch(() => {});
            const sceneHeld = await ctx.ev("(() => { const m = window.__liteOldScenes.memory; return { pictures: m.pictures, plates: m.plates, buffer: m.buffer }; })()");
            if (!(sceneHeld.buffer[0] === 1 && sceneHeld.buffer[1] === 1)) throw fail(`the kept scene renderer holds a ${sceneHeld.buffer.join("x")} drawing buffer, not 1x1`);
            if (sceneHeld.plates > sceneInView || !(sceneHeld.plates > 0)) throw fail(`the kept scene renderer holds ${sceneHeld.plates} plates with ${sceneInView} scene cards in view`);
            // and away again, so the performers renderer is the kept one
            await ctx.ev("(window.__liteOldGrid = window.__refractGrid, true)");
            await ctx.ev(IN_APP("/scenes"));
            await ctx.waitFor(`!document.querySelector(".refract-grid-canvas") && document.querySelector(".refract-scenegrid-canvas")`, 10000, "the scenes page, the performers grid gone");
            await ctx.waitFor(`(() => { const m = window.__liteOldGrid.memory; return m.buffer[0] === 1 && m.plates <= ${inView}; })()`, 10000, "the kept performers renderer to be made small").catch(() => {});
            const kept = await ctx.ev("window.__liteOldGrid.memory.buffer");
            if (!(kept[0] === 1 && kept[1] === 1)) throw fail(`the kept performers renderer holds a ${kept.join("x")} drawing buffer, not 1x1`);
            const held = await ctx.ev("(() => { const m = window.__liteOldGrid.memory; return { pictures: m.pictures, plates: m.plates }; })()");
            if (held.pictures > inView || held.plates > inView) throw fail(`the kept renderer holds ${held.pictures} pictures and ${held.plates} plates with ${inView} cards in view`);
            if (!(held.plates > 0)) throw fail("the kept renderer let go of the cards in view as well");
            await ctx.ev(IN_APP("/performers"));
            await ctx.waitFor(ready, 20000, "the performers canvas again");
            const back = await ctx.ev("window.__refractGrid.memory.buffer");
            if (back[0] !== shown[0] || back[1] !== shown[1]) throw fail(`back on the list the buffer is ${back.join("x")}, not ${shown.join("x")}`);
            const iw = await ctx.ev("innerWidth");
            const hits = await ctx.ev(HITS);
            if (!hits.length) throw fail("no performer card wholly in view to look at");
            const png = decodePng(await ctx.page.png());
            const blank = hits.filter((h) => spreadIn(png, png.w / iw, h) < 12);
            if (blank.length) throw fail(`${blank.length} of the ${hits.length} cards in view are not drawn on return`);
            return `at ${SMALL.join("x")}: drawn at ${shown.join("x")} with ${before.live} cards mounted (${before.pictures} pictures, ${before.plates} plates), kept at ${kept.join("x")} holding ${held.pictures} pictures and ${held.plates} plates for ${inView} cards in view (scenes kept ${sceneHeld.plates} plates for ${sceneInView} in view), back at ${back.join("x")} with all ${hits.length} cards in view drawn`;
        } finally {
            await fullSize(ctx);
            await ctx.settings({ "refract.liteMode": null });
        }
    },
};

// Leaving home for a page that is still loading, the old page is hidden
// (display: none on .recommendations-container) with its rows still mounted.
// A row that laid itself out for that nothing rebaked every card at the 120px
// floor on the way out and every card again at full size on the way back
// (row.ts, relayout). The test library loads too fast for the hidden moment to
// last a frame, so the check hides the container the same way first. A kept
// renderer comes back as it went: same renderer, no rebake.
export const liteHomeReturn = {
    id: "lite/home-return-no-rebake",
    title: "returning home in the app hands each row its kept renderer with no card baked again, with lite mode on and off",
    vp: ["desktop"],
    async run(ctx) {
        const rowsReady = `(() => { const r = (window.__refractFront || {}).rows || []; return r.length > 0 && r.every((g) => g.liveCards > 0 && g.thumbsDrawn > 0); })()`;
        const read = `((window.__refractFront || {}).rows || []).map((g) => ({ kind: g.kind, serial: g.renderer.serial, rebakes: g.renderer.rebakes, w: g.cardW }))`;
        const said = [];
        try {
            for (const lite of ["1", null]) {
                await ctx.goto("/");
                await ctx.homeLoaded();
                await ctx.settings({ "refract.liteMode": lite });
                await ctx.goto("/");
                await ctx.homeLoaded();
                await ctx.waitFor(rowsReady, 20000, "the home rows drawn");
                const before = await ctx.ev(read);
                await ctx.ev(`(() => { const c = document.querySelector(".recommendations-container"); if (c) c.style.setProperty("display", "none", "important"); return !!c; })()`);
                await ctx.sleep(400);
                await ctx.ev(IN_APP("/scenes"));
                await ctx.waitFor(`!document.querySelector(".refract-front-canvas") && !!document.querySelector(".refract-scenegrid-canvas")`, 10000, "the scenes page, the home rows gone");
                await ctx.ev(IN_APP("/"));
                await ctx.waitFor(rowsReady, 20000, "the home rows drawn again");
                const after = await ctx.ev(read);
                const mode = lite ? "lite" : "not lite";
                const same = after.filter((a) => before.some((b) => b.serial === a.serial));
                if (!same.length) throw fail(`${mode}: no home row got its kept renderer back (before ${JSON.stringify(before)}, after ${JSON.stringify(after)})`);
                const again = same.filter((a) => a.rebakes !== before.find((b) => b.serial === a.serial).rebakes);
                if (again.length) throw fail(`${mode}: ${again.map((a) => a.kind).join(", ")} row baked its cards again on the way home (before ${JSON.stringify(before)}, after ${JSON.stringify(after)})`);
                said.push(`${mode}: ${same.length} of ${after.length} rows kept their renderer, no rebake`);
            }
            return said.join("; ");
        } finally {
            await ctx.settings({ "refract.liteMode": null });
        }
    },
};

// In lite a canvas page at rest asks for no frames (grid/src/liteSleep.ts):
// each grid's and home row's frame loop sleeps once it has drawn everything,
// a scroll wakes it, the cards that scroll brings in are drawn, and it sleeps
// again. Outside lite the loop asks for every frame, as before.
export const liteAsleep = {
    id: "lite/loops-sleep-at-rest",
    title: "with lite mode on, every canvas page's frame loop sleeps at rest and wakes to draw a scroll",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        await ctx.settings({ "refract.liteMode": "1" });
        const out = [];
        const bad = [];
        const loop = (diag) => `(() => { const g = ${diag}; return g && g.loop ? g.loop : null; })()`;
        await smaller(ctx);
        try {
            for (const [p, name, diag, ready] of PAGES) {
                await ctx.goto(p);
                await ctx.waitFor(`document.body.classList.contains("refract-lite")`, 5000, "body.refract-lite");
                const drawn = `(() => { const g = ${diag}; return !!g && (${ready}); })()`;
                await ctx.waitFor(drawn, 20000, `the ${name} canvas with its pictures in`);
                await ctx.waitFor(`(${loop(diag)} || {}).asleep === true`, 5000, `the ${name} loop asleep at rest`);
                const a = await ctx.ev(loop(diag));
                await ctx.sleep(1000);
                const b = await ctx.ev(loop(diag));
                if (!b.asleep || b.frames !== a.frames) {
                    bad.push(`${name}: asked for ${b.frames - a.frames} frames in a second at rest`);
                    continue;
                }
                const y0 = await ctx.ev("scrollY");
                await ctx.ev("(scrollBy(0, 400), true)");
                if ((await ctx.ev("scrollY")) === y0) {
                    bad.push(`${name}: the page has no room to scroll`);
                    continue;
                }
                await ctx.waitFor(`(${loop(diag)} || {}).frames > ${b.frames}`, 2000, `the ${name} loop woken by a scroll`);
                await ctx.waitFor(drawn, 20000, `the ${name} cards the scroll brought in drawn`);
                await ctx.waitFor(`(${loop(diag)} || {}).asleep === true`, 5000, `the ${name} loop asleep again`);
                const c = await ctx.ev(loop(diag));
                out.push(`${name} asleep (${c.sleeps} sleeps, ${c.frames} frames)`);
                await ctx.ev("(scrollTo(0, 0), true)");
            }
            if (!bad.length) {
                // The scroll above brought new performer cards in; they are drawn.
                await ctx.goto("/performers");
                await ctx.waitFor(`(() => { const g = window.__refractGrid; return !!g && g.liveCards > 0 && g.thumbsDrawn >= g.liveCards && g.loop.asleep; })()`, 20000, "the performers loop asleep");
                const f0 = (await ctx.ev(loop("window.__refractGrid"))).frames;
                // Scroll a card that was below the window to just under the navbar, so it is wholly in view.
                const moved = await ctx.ev(`(() => { const a = Array.from(document.querySelectorAll("a.refract-grid-hit")).find((a) => a.getBoundingClientRect().top >= innerHeight); if (!a) return null; const d = a.getBoundingClientRect().top - 90; scrollBy(0, d); return Math.round(d); })()`);
                if (moved === null) throw fail("no performer card below the window to scroll to");
                // The scroll event comes on the next frame: until then the loop is still asleep with the old cards drawn.
                await ctx.waitFor(`window.__refractGrid.loop.frames > ${f0}`, 2000, "the performers loop woken by the scroll");
                await ctx.waitFor(`(() => { const g = window.__refractGrid; return g.thumbsDrawn >= g.liveCards && g.loop.asleep; })()`, 20000, "the performers loop asleep after the scroll");
                const iw = await ctx.ev("innerWidth");
                const hits = await ctx.ev(HITS);
                if (!hits.length) throw fail("no performer card wholly in view to look at");
                const png = decodePng(await ctx.page.png());
                const blank = hits.filter((h) => spreadIn(png, png.w / iw, h) < 12);
                if (blank.length) {
                    const f = await ctx.shot("lite-scrolled-blank");
                    const st = await ctx.ev(`(() => { const g = window.__refractGrid; const c = document.querySelector(".refract-grid-canvas"); const r = c ? c.getBoundingClientRect() : null; return { y: scrollY, loop: g.loop, live: g.liveCards, drawn: g.thumbsDrawn, canvas: r ? [Math.round(r.top), Math.round(r.height)] : null, hits: ${HITS}.map((h) => h.map(Math.round)) }; })()`);
                    bad.push(`performers: ${blank.length} of the ${hits.length} cards in view after a scroll are not drawn (scrolled ${moved}; ${JSON.stringify(st)}; ${f})`);
                }
                else out.push(`all ${hits.length} performer cards in view drawn after a scroll`);
            }
        } finally {
            await fullSize(ctx);
            await ctx.settings({ "refract.liteMode": null });
        }
        if (bad.length) throw fail(bad.join("; "));
        await ctx.goto("/performers");
        await ctx.waitFor(`(() => { const g = window.__refractGrid; return !!g && !document.body.classList.contains("refract-lite") && g.liveCards > 0 && g.thumbsDrawn >= g.liveCards; })()`, 20000, "the performers canvas outside lite");
        await ctx.sleep(1500);
        const n = await ctx.ev(loop("window.__refractGrid"));
        if (n.asleep || n.sleeps) throw fail(`outside lite the performers loop slept (${n.sleeps} times)`);
        return `${out.join("; ")}; outside lite: never asleep`;
    },
};

export default [liteLetGo, liteCoverLum, liteRestore, liteDomStill, liteParked, liteHomeReturn, liteAsleep];
