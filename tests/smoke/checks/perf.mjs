// Speed and leaks: what Refract costs while nothing is asked of it, and
// what it leaves behind. Audit 2026-12, sections 4.1, 4.2, 4.5 and 4.7.
//
// Each check counts something exact (writes, reads, requests, contexts,
// observers) instead of timing it: a count does not move with how busy
// the machine is, so the limits can be tight without being flaky.
import { fail } from "../harness.mjs";

// ---- playback -------------------------------------------------------------
//
// While a scene plays, video.js changes its progress bar about 48 times a
// second. Before 1.26.1 every change ran Refract's body-wide observers,
// which measured the tab strip (a forced style and layout pass each time)
// and rewrote body classes and the rating banner (each a full restyle):
// about 240 writes and as many forced layouts per 10 s of playback.
//
// The check plays the scene for 2.5 s of video time and counts:
// - DOM writes outside the player and Stash's scrubber. Nothing else on
//   the page has a reason to change while a video plays. Limit 5, not 0:
//   a late answer (an image, a count) may still land in the window.
//   1.26.0 made about 60.
// - element size reads (scrollWidth, scrollHeight, clientWidth,
//   clientHeight, offsetWidth, offsetHeight, getBoundingClientRect) made
//   by Refract's script. Limit 5, for the same reason. 1.26.0 made about
//   two hundred.
const PLAY_SECONDS = 2.5;
const PLAY_WRITES_MAX = 5;
const PLAY_READS_MAX = 5;

const PLAYBACK = `new Promise((res, rej) => {
    const v = document.querySelector(".video-js video, video");
    if (!v) { rej(new Error("no video element")); return; }
    const mine = (s) => /\\/plugin\\/refract\\//.test(s || "");
    const desc = (n) => { const el = n && (n.nodeType === 1 ? n : n.parentElement); if (!el) return "?"; return el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\\s+/).slice(0, 3).join(".") : ""); };
    const inPlayer = (n) => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return !!(el && el.closest && el.closest(".video-js, .scrubber-wrapper")); };
    const out = { writes: 0, reads: 0, w: {}, r: {}, played: 0 };
    const mo = new MutationObserver((recs) => {
        for (const r of recs) {
            if (inPlayer(r.target)) continue;
            out.writes++;
            const k = r.type + (r.attributeName ? " " + r.attributeName : "") + " on " + desc(r.target);
            out.w[k] = (out.w[k] || 0) + 1;
        }
    });
    const undo = [];
    const wrap = (proto, name, getter) => {
        const d = Object.getOwnPropertyDescriptor(proto, name);
        if (!d) return;
        const fn = getter ? d.get : d.value;
        const counted = function () {
            const st = new Error().stack || "";
            if (mine(st)) { out.reads++; const at = (st.split("\\n").find((l) => mine(l) && !/counted/.test(l)) || "").trim().slice(0, 80); out.r[name + " " + at] = (out.r[name + " " + at] || 0) + 1; }
            return fn.apply(this, arguments);
        };
        Object.defineProperty(proto, name, getter ? { ...d, get: counted } : { ...d, value: counted });
        undo.push(() => Object.defineProperty(proto, name, d));
    };
    for (const n of ["scrollWidth", "scrollHeight", "clientWidth", "clientHeight"]) wrap(Element.prototype, n, true);
    for (const n of ["offsetWidth", "offsetHeight"]) wrap(HTMLElement.prototype, n, true);
    wrap(Element.prototype, "getBoundingClientRect", false);
    let last = null;
    const tick = () => {
        const t = v.currentTime;
        if (last !== null && t > last && t - last < 1) out.played += t - last;
        last = t;
    };
    const finish = (err) => {
        clearInterval(iv); clearTimeout(to); v.removeEventListener("timeupdate", onTime);
        mo.disconnect(); undo.forEach((f) => f());
        if (err) rej(err); else res(out);
    };
    const onTime = () => { tick(); if (out.played >= ${PLAY_SECONDS}) finish(); };
    const iv = setInterval(tick, 100);
    const to = setTimeout(() => finish(new Error("the video played only " + out.played.toFixed(1) + " s in the time allowed (paused " + v.paused + ", readyState " + v.readyState + ")")), __LIMIT__);
    v.muted = true; v.loop = true;
    v.addEventListener("timeupdate", onTime);
    mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
    const p = v.play(); if (p && p.catch) p.catch((e) => finish(new Error("play() refused: " + e.message)));
})`;

export const playbackQuiet = {
    id: "perf/playback-quiet",
    title: "while a scene plays, Refract neither writes to the page nor measures it",
    vp: ["desktop"],
    async run(ctx) {
        // Playing makes Stash record a play and the resume point, which the
        // write guard refuses (and Stash's player then throws). Its own
        // switch for that (Settings > Interface > Track activity) is off
        // for this check, set on the test Stash, and put back after.
        const ui = (await ctx.stash.gql("{ configuration { ui } }")).configuration.ui || {};
        const had = Object.prototype.hasOwnProperty.call(ui, "trackActivity") ? ui.trackActivity : null;
        await ctx.stash.gql(`mutation { configureUISetting(key: "trackActivity", value: false) }`);
        let got;
        try {
            await ctx.goto(`/scenes/${ctx.ids.scene}`);
            await ctx.waitFor(`!!document.querySelector(".refract-sp-details") && !!document.querySelector(".video-js video")`, 15000, "the scene page and its player");
            await ctx.settle();
            try {
                got = await ctx.ev(PLAYBACK.replace("__LIMIT__", String(ctx.t(20000))));
            } catch (e) {
                throw fail(`could not play the scene: ${String(e.message || e).slice(0, 200)}`);
            }
            await ctx.ev(`(() => { const v = document.querySelector("video"); if (v) v.pause(); return true; })()`);
        } finally {
            await ctx.stash.gql(`mutation($v: Any) { configureUISetting(key: "trackActivity", value: $v) }`, { v: had });
        }
        const top = (m) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} x${n}`).join(" | ");
        if (got.writes > PLAY_WRITES_MAX) throw fail(`${got.writes} DOM writes outside the player in ${got.played.toFixed(1)} s of playback (limit ${PLAY_WRITES_MAX}): ${top(got.w)}`);
        if (got.reads > PLAY_READS_MAX) throw fail(`Refract read element sizes ${got.reads} times in ${got.played.toFixed(1)} s of playback (limit ${PLAY_READS_MAX}): ${top(got.r)}`);
        return `${got.played.toFixed(1)} s played: ${got.writes} writes outside the player, ${got.reads} size reads by Refract`;
    },
};

// ---- navigation ------------------------------------------------------------
//
// Moving between pages must not leave Refract's listeners and observers
// behind. Before 1.26.1 every visit to a list page added a document click
// listener and a MutationObserver for the view-mode menu and removed
// neither: each held the page it was made on, so a session's memory grew
// with every page opened (audit 2026-12, 4.2: about 20,000 nodes and 15
// document listeners per round of pages).
//
// The check counts, from the moment it starts, the document listeners
// Refract's script adds and has not removed, and the MutationObservers it
// starts and has not disconnected. It goes round the list pages once to
// warm up, then twice more, and compares the counts after the first and
// the last round: they must not grow by more than NAV_GROWTH_MAX. A
// count, not a timing, so a busy machine does not move it. Limit 2, not
// 0: a carousel observer is let go when its carousel next changes, so one
// or two can be pending at any moment. 1.26.0 grew by 10 document click
// listeners over the same two rounds.
const NAV_ROUTES = ["/scenes", "/galleries", "/images", "/studios", "/performers"];
const NAV_GROWTH_MAX = 2;

const NAV_INSTALL = `(() => {
    if (window.__smokeNav) return true;
    const mine = (s) => /\\/plugin\\/refract\\//.test(s || "");
    const N = window.__smokeNav = { doc: [], mo: new Set() };
    const capOf = (o) => !!(o && typeof o === "object" ? o.capture : o);
    const add = EventTarget.prototype.addEventListener;
    const rem = EventTarget.prototype.removeEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, opts) {
        if (this === document && fn && mine(new Error().stack)) {
            const c = capOf(opts);
            if (!N.doc.some((x) => x.type === type && x.fn === fn && x.cap === c)) N.doc.push({ type, fn, cap: c });
        }
        return add.apply(this, arguments);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, opts) {
        if (this === document) {
            const c = capOf(opts);
            N.doc = N.doc.filter((x) => !(x.type === type && x.fn === fn && x.cap === c));
        }
        return rem.apply(this, arguments);
    };
    const obs = MutationObserver.prototype.observe;
    const dis = MutationObserver.prototype.disconnect;
    MutationObserver.prototype.observe = function () {
        if (mine(new Error().stack)) N.mo.add(this);
        return obs.apply(this, arguments);
    };
    MutationObserver.prototype.disconnect = function () {
        N.mo.delete(this);
        return dis.apply(this, arguments);
    };
    return true;
})()`;

const NAV_COUNT = `(() => {
    const N = window.__smokeNav;
    const types = {};
    for (const x of N.doc) types[x.type] = (types[x.type] || 0) + 1;
    return { doc: N.doc.length, mo: N.mo.size, types };
})()`;

export const navFlat = {
    id: "perf/nav-flat",
    title: "going round the list pages leaves no Refract listeners or observers behind",
    vp: ["desktop"],
    async run(ctx) {
        // A fresh load of a list page sometimes draws nothing under the
        // navbar on 1.26.x (seen on /scenes and /performers, under
        // investigation separately); if that happens here the check fails
        // on this wait and the run's retry has another go.
        await ctx.goto("/performers");
        await ctx.waitFor(`!!document.querySelector(".filtered-list-toolbar")`, 15000, "the performers page");
        await ctx.settle();
        await ctx.ev(NAV_INSTALL);
        const round = async () => {
            for (const r of NAV_ROUTES) {
                await ctx.ev(`(() => { history.pushState(null, "", ${JSON.stringify(r)}); dispatchEvent(new PopStateEvent("popstate")); return true; })()`);
                await ctx.waitFor(`location.pathname === ${JSON.stringify(r)} && !!document.querySelector(".filtered-list-toolbar")`, 15000, `the ${r} page`);
                await ctx.settle(300, 4000);
            }
        };
        await round();
        const first = await ctx.ev(NAV_COUNT);
        await round();
        await round();
        const last = await ctx.ev(NAV_COUNT);
        const grew = (k) => last[k] - first[k];
        const kinds = Object.keys(last.types).filter((t) => last.types[t] > (first.types[t] || 0)).map((t) => `${t} +${last.types[t] - (first.types[t] || 0)}`).join(", ");
        if (grew("doc") > NAV_GROWTH_MAX) throw fail(`Refract's document listeners grew from ${first.doc} to ${last.doc} over two rounds of ${NAV_ROUTES.length} pages (limit +${NAV_GROWTH_MAX}): ${kinds}`);
        if (grew("mo") > NAV_GROWTH_MAX) throw fail(`Refract's live MutationObservers grew from ${first.mo} to ${last.mo} over two rounds of ${NAV_ROUTES.length} pages (limit +${NAV_GROWTH_MAX})`);
        return `after two more rounds of ${NAV_ROUTES.length} pages: document listeners ${first.doc} -> ${last.doc}, observers ${first.mo} -> ${last.mo}`;
    },
};

// ---- one WebGL probe ---------------------------------------------------------
//
// The performer grid, the entity grids, the scene grid and the front page
// each need to know at boot whether the browser can draw with WebGL. Each
// used to make a throwaway context to find out, so every page load made
// four (audit 2026-12, 4.5). The first now asks and leaves the answer on
// window.__refractWebgl for the others.
//
// A preload counts the canvases Refract's scripts ask for a WebGL context
// with no options: that is the probe's call (Pixi, drawing for real,
// always passes options). The limit is 1, the one probe; rel-1.26.1 makes
// 4. A count, so a slow machine does not move it.
const GL_INSTALL = `(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    const P = window.__smokeGl = { canvases: new Set() };
    HTMLCanvasElement.prototype.getContext = function (type) {
        if (arguments.length === 1 && /webgl/.test(String(type)) && /\\/plugin\\/refract\\//.test(new Error().stack || "")) P.canvases.add(this);
        return get.apply(this, arguments);
    };
})();`;

export const oneWebglProbe = {
    id: "perf/one-webgl-probe",
    title: "a page load makes one throwaway WebGL context, not one per canvas bundle",
    vp: ["desktop"],
    async run(ctx) {
        const stop = await ctx.page.preload(GL_INSTALL);
        let probes;
        try {
            await ctx.goto("/performers");
            await ctx.waitFor(`!!window.__smokeGl && window.__smokeGl.canvases.size > 0`, 15000, "a canvas bundle to ask whether WebGL works");
            // Every bundle asks when Stash's plugin API is ready; give the
            // last of them time to have asked too.
            await ctx.settle(500, 4000);
            probes = await ctx.ev(`window.__smokeGl.canvases.size`);
        } finally {
            await stop();
        }
        if (probes > 1) throw fail(`${probes} throwaway WebGL contexts on one page load (limit 1)`);
        await ctx.goto("/performers");
        return `${probes} throwaway WebGL context on a page load`;
    },
};

// ---- one read of Stash's UI config --------------------------------------------
//
// refract.js's settings pull and rating-system class and the performer and
// entity grids all read Stash's `configuration { ui }` at load, and each
// sent the query itself: 4 requests on every page load, and a 5th each
// time the settings page drew Refract's section (audit 2026-12, 4.7 and
// the dead Custom CSS Source control). refract.js now sends it once and
// shares the answer.
//
// A preload counts the requests, by XHR or fetch, whose body is that query
// ({ configuration { ui } } and nothing else: the scene grid and front page
// ask for `interface` fields with it, which this one answer cannot give, so
// they are not counted). Loads /performers, then opens the Refract
// settings section in the same page. Limit 1; rel-1.26.1 sends 5. A count,
// so a slow machine does not move it.
const CFG_INSTALL = `(() => {
    const N = window.__smokeCfg = { n: 0 };
    const hit = (body) => typeof body === "string" && /^\\s*(query\\s*)?\\{\\s*configuration\\s*\\{\\s*ui\\s*\\}\\s*\\}\\s*$/.test((() => { try { return JSON.parse(body).query || ""; } catch (e) { return ""; } })());
    const send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (body) {
        if (hit(body)) N.n++;
        return send.apply(this, arguments);
    };
    const f = window.fetch;
    window.fetch = function (input, init) {
        if (init && hit(init.body)) N.n++;
        return f.apply(this, arguments);
    };
})();`;

export const oneConfigRead = {
    id: "perf/one-config-read",
    title: "a page load, then opening Refract's settings, reads Stash's UI config once",
    vp: ["desktop"],
    async run(ctx) {
        const stop = await ctx.page.preload(CFG_INSTALL);
        let n;
        try {
            await ctx.goto("/performers");
            await ctx.waitFor(`!!window.__smokeCfg && window.__smokeCfg.n > 0`, 15000, "the UI config to be asked for");
            await ctx.settle(500, 4000);
            const atLoad = await ctx.ev(`window.__smokeCfg.n`);
            await ctx.ev(`(() => { history.pushState(null, "", "/settings?tab=interface"); dispatchEvent(new PopStateEvent("popstate")); return true; })()`);
            await ctx.waitFor(`!!document.querySelector("#refract-settings-section #plugin-refract-accent")`, 15000, "the Refract settings section");
            await ctx.settle(500, 4000);
            n = { atLoad, total: await ctx.ev(`window.__smokeCfg.n`) };
        } finally {
            await stop();
        }
        if (n.total > 1) throw fail(`Stash's UI config was asked for ${n.total} times (${n.atLoad} at load, ${n.total - n.atLoad} on opening settings; limit 1 in all)`);
        await ctx.goto("/performers");
        return `the UI config was asked for ${n.total} time over a page load and opening settings`;
    },
};

export default [playbackQuiet, navFlat, oneWebglProbe, oneConfigRead];
