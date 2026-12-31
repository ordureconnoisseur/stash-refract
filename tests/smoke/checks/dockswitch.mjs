// A page change from the phone dock keeps the page it leaves on screen until
// the next one is up (refract.js, refractDockNavigate; forum post #253).
// Before, the screen held only the page's own near-black background between
// the tap and the next list's first cards: the route's code on a first
// visit, Stash's lists rendering nothing until their sidebar state is read,
// then the toolbar over an empty band until the canvas grid started.
// Measured at 390x844, DPR 3, 4x CPU throttle: 150 to 1500 ms of it on 10 of
// 12 switches, which a phone shows as the screen going black.
//
// Counted in the page, the same in both browsers: every animation frame
// drawn after the route changed and before the new page was up. Up: the old
// page's content has left the DOM, nothing is loading, and every canvas grid
// on the new page has started anew (a read-out object that was not there at
// the tap) with cards mounted. Frames after REFRACT_DOCK_HOLD_MS (2 s, when
// the hold lets go of a page that never comes up) do not count.
import { fail } from "../harness.mjs";

const ARM = `(() => {
  window.__dockArm = (href) => {
    const main = document.querySelector(".main");
    const bag = window.__refractEntityGrid || {};
    const S = window.__dockS = { href, t0: performance.now(), before: location.pathname, old: main && main.firstElementChild,
      seen: [window.__refractSceneGrid, window.__refractGrid, ...Object.values(bag)], empty: 0, at: [], up: null };
    const readout = (r) => {
      const k = r.getAttribute("data-refract-eg");
      return k ? (window.__refractEntityGrid || {})[k] : r.classList.contains("refract-scenegrid-root") ? window.__refractSceneGrid : window.__refractGrid;
    };
    const up = () => {
      const m = document.querySelector(".main");
      if (location.pathname === S.before || !m) return false;
      if (S.old && S.old.isConnected) return false;
      if (!m.firstElementChild || m.querySelector(".LoadingIndicator")) return false;
      for (const r of m.querySelectorAll(".refract-scenegrid-root, .refract-grid-root, .refract-eg-root")) {
        const d = readout(r);
        if (!d || S.seen.includes(d) || !(d.liveCards > 0) || !r.querySelector("canvas")) return false;
      }
      return true;
    };
    const tick = () => {
      if (window.__dockS !== S) return;
      const t = performance.now() - S.t0;
      if (up()) { S.up = Math.round(t); return; }
      if (location.pathname !== S.before && t < 1800) { S.empty++; if (S.at.length < 6) S.at.push(Math.round(t)); }
      if (t > 15000) { S.up = -1; return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return true;
  };
  return true;
})()`;

export const dockSwitchKeepsPage = {
    id: "dock/switch-keeps-page",
    title: "a page change from the phone dock never draws an empty page between the old page and the new one",
    vp: ["phone"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        await ctx.waitFor(`!!(window.__refractPremade && window.__refractPremade.scenes && window.__refractPremade.performers)`, 20000, "both grid renderers to be made at idle on the home page");
        await ctx.ev(ARM);
        // Studios first: its grid makes its renderer on the spot, the
        // longest wait; scenes and performers take the ones made at idle.
        const out = [], bad = [];
        for (const route of ["/studios", "/scenes", "/tags", "/performers"]) {
            const box = await ctx.ev(`(() => { const a = document.querySelector('.refract-mobile-dock .refract-dock-item[data-href="${route}"]'); if (!a) return null; const r = a.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()`);
            if (!box) throw fail(`the dock has no ${route} button to tap`);
            await ctx.ev(`window.__dockArm(${JSON.stringify(route)})`);
            await ctx.page.tap(box.x, box.y);
            await ctx.waitFor(`!!window.__dockS && window.__dockS.up !== null`, 16000, `the ${route} page to come up after the dock tap`);
            const s = await ctx.ev(`({ up: window.__dockS.up, empty: window.__dockS.empty, at: window.__dockS.at, path: location.pathname })`);
            if (s.up < 0) throw fail(`${route}: the page was not up 15 s after the dock tap (at ${s.path})`);
            if (s.empty) bad.push(`${route}: ${s.empty} frame${s.empty === 1 ? "" : "s"} with the new page not up yet (at +${s.at.join(", +")} ms)`);
            out.push(`${route} up at +${s.up} ms`);
            await ctx.sleep(ctx.t(700));
        }
        if (bad.length) throw fail("a dock switch drew an empty page where the old page should have stayed: " + bad.join("; "));
        return out.join(", ") + ", no frame in between";
    },
};

// While Chrome's GPU process hangs or restarts the browser has no picture of
// the old page to keep, and runs the view transition's update callback
// seconds later or not at all (Android emulator: 1.9 to 4.1 s on four taps,
// more than 14 s on one). The switch must go ahead without the hold after
// REFRACT_DOCK_CAPTURE_MS (500 ms) rather than leave the tap doing nothing.
// Here a stand-in startViewTransition never calls back, as the hung GPU did.
// The time to the router's pushState is taken in the page, since the new
// list's first render can hold the page's thread for a second after it.
const STALL = `(() => {
  const S = window.__vtStall = { calls: 0, skipped: 0, t: 0, pushed: null, orig: document.startViewTransition, push: history.pushState };
  document.startViewTransition = function () {
    S.calls++;
    S.t = performance.now();
    S.pushed = null;
    const never = new Promise(() => {});
    return { ready: never, finished: never, updateCallbackDone: never, skipTransition() { S.skipped++; } };
  };
  history.pushState = function () {
    if (S.t && S.pushed === null) S.pushed = Math.round(performance.now() - S.t);
    return S.push.apply(this, arguments);
  };
  return true;
})()`;

export const dockSwitchWithoutCapture = {
    id: "dock/switch-without-capture",
    title: "a dock tap still changes the page when the browser cannot capture the old one",
    vp: ["phone"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        await ctx.ev(STALL);
        const out = [];
        try {
            for (const route of ["/scenes", "/tags"]) {
                const box = await ctx.ev(`(() => { const a = document.querySelector('.refract-mobile-dock .refract-dock-item[data-href="${route}"]'); if (!a) return null; const r = a.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()`);
                if (!box) throw fail(`the dock has no ${route} button to tap`);
                const t0 = Date.now();
                await ctx.page.tap(box.x, box.y);
                let at = null;
                const more = ctx.patience(5000);
                while (more()) {
                    at = await ctx.ev(`({ path: location.pathname, hold: document.documentElement.classList.contains("refract-dock-hold") })`);
                    if (at.path === route && !at.hold) break;
                    await ctx.sleep(50);
                }
                const st = await ctx.ev(`({ calls: window.__vtStall.calls, pushed: window.__vtStall.pushed })`);
                if (!st.calls) throw fail(`${route}: the dock did not start a view transition, so this check tests nothing`);
                if (at.path !== route) throw fail(`${route}: still at ${at.path} ${Date.now() - t0} ms after the tap, with the browser never calling back`);
                if (at.hold) throw fail(`${route}: the page changed but the hold stayed on the document`);
                if (st.pushed === null || st.pushed > 500 + ctx.t(500)) throw fail(`${route}: the page changed ${st.pushed} ms after the tap, not within 0.5 s plus slack`);
                const ms = st.pushed;
                await ctx.waitFor(`!!document.querySelector(".main") && !!document.querySelector(".main").firstElementChild && !document.querySelector(".main .LoadingIndicator")`, 15000, `the ${route} page to come up`);
                out.push(`${route} went at ${ms} ms`);
                await ctx.sleep(ctx.t(500));
            }
        } finally {
            await ctx.ev(`(window.__vtStall && (document.startViewTransition = window.__vtStall.orig, history.pushState = window.__vtStall.push), true)`).catch(() => {});
        }
        return out.join(", ") + ", without the browser calling back";
    },
};

export default [dockSwitchKeepsPage, dockSwitchWithoutCapture];
