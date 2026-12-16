// Home reached inside the app does not jump while its rows load. 1.29.4
// scored a cumulative layout shift of 0.150 on a desktop and 0.214 on a
// phone here (Chromium; the target is 0.05 or less), almost all of it the
// performer row and the rows under it moving up by 246 px (desktop) when
// the canvas scene row took the scene skeleton's place.
//
// Why: Stash shows its own skeleton row while a row's scenes load (a 365 px
// card on a phone and a desktop alike), and Refract then swaps in the canvas
// row, a new element 254 px tall on a desktop. The theme gives every
// recommendation row `content-visibility: auto` with a 500 px placeholder, so
// for a frame the new row stood 500 px tall too. Now the skeleton of a row
// the canvas will draw is the canvas row's height from the start, and the
// canvas row is never collapsed to the placeholder.
//
// Chromium measures the shift itself (the Layout Instability API, summed
// like CLS over the in-app visit). Firefox has no such API, so the check
// follows every row's heading after each layout (in a ResizeObserver, which
// runs once the frame's layout is final) and fails on any that moves by more
// than 2 px while it is on screen. It follows the heading rather than the
// element, because the canvas row is a new element in the skeleton's place:
// what a reader sees jump is "Recently Added Performers". That stand-in is
// checked in Chromium too.
// Stash's own studio carousel still settles its slides sideways a second
// in (0.019 on a desktop); no row moves for it.
import { fail } from "../harness.mjs";

const LIMIT = 0.05;

const inApp = (r) => `(() => { history.pushState(null, "", ${JSON.stringify(r)}); dispatchEvent(new PopStateEvent("popstate")); return true; })()`;

const WATCH = `(() => {
  const S = window.__refractHomeShift = { api: false, cls: 0, shifts: [], jumps: [], seen: 0 };
  try {
    if (!(PerformanceObserver.supportedEntryTypes || []).includes("layout-shift")) throw new Error("no layout-shift entries here");
    const po = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { S.cls += e.value; S.shifts.push(+e.value.toFixed(4)); } });
    po.observe({ type: "layout-shift" });
    S.api = true; S.stop = () => po.disconnect();
  } catch (e) { S.stop = () => {}; }
  const last = new Map();
  const name = (r) => { const h = r.querySelector("h2"); return h ? h.textContent.trim().slice(0, 32) : String(r.className).split(" ").find((c) => /-recommendations$/.test(c)) || "a row"; };
  const sample = () => {
    const vh = innerHeight;
    const n = new Map();
    for (const r of document.querySelectorAll(".recommendation-row")) {
      if (!r.isConnected) continue;
      const b = r.getBoundingClientRect();
      const top = b.top + scrollY;
      const nm = name(r);
      const key = nm + "#" + (n.set(nm, (n.get(nm) || 0) + 1), n.get(nm));
      const was = last.get(key);
      if (was !== undefined && Math.abs(top - was.top) > 2 && was.top - scrollY < vh && was.top - scrollY + was.h > 0)
        S.jumps.push(nm + " " + Math.round(was.top) + ">" + Math.round(top) + " at " + Math.round(performance.now() - S.t0) + " ms");
      last.set(key, { top, h: b.height });
      if (!r.__refractShiftSeen) { r.__refractShiftSeen = true; ro.observe(r); S.seen++; }
    }
  };
  const ro = new ResizeObserver(sample);
  ro.observe(document.documentElement);
  const mo = new MutationObserver(() => { for (const r of document.querySelectorAll(".recommendation-row")) if (!r.__refractShiftSeen) { r.__refractShiftSeen = true; ro.observe(r); S.seen++; } });
  mo.observe(document.body, { childList: true, subtree: true });
  const stop = S.stop;
  S.stop = () => { stop(); ro.disconnect(); mo.disconnect(); };
  S.t0 = performance.now();
  return true;
})()`;

// Home has settled: both canvas rows drawn, no skeleton left, and every
// carousel Stash draws itself started.
const SETTLED = `(() => document.querySelectorAll(".recommendation-row > .refract-front-strip canvas").length >= 2
  && !document.querySelector(".recommendation-row .skeleton-card")
  && Array.from(document.querySelectorAll(".recommendation-row > .slick-slider:not(.refract-front-strip)")).every((s) => s.classList.contains("slick-initialized")))()`;

export const homeNoShift = {
    id: "front/no-layout-shift",
    title: "home reached inside the app keeps its rows in place while they load (layout shift 0.05 or less)",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await ctx.goto("/stats");
        await ctx.storeReady();
        await ctx.settle(500, 4000);
        await ctx.ev(WATCH);
        await ctx.ev(inApp("/"));
        await ctx.waitFor(SETTLED, 20000, "the home rows to finish loading (both canvas rows drawn, no skeleton left)");
        await ctx.settle(600, 4000);
        await ctx.sleep(ctx.t(800));
        const s = await ctx.ev(`(() => { const S = window.__refractHomeShift; S.stop(); return { api: S.api, cls: +S.cls.toFixed(4), shifts: S.shifts, jumps: S.jumps, seen: S.seen }; })()`);
        if (!s.seen) throw fail("no home row was seen while the page loaded");
        const bad = [];
        if (s.api && s.cls > LIMIT) bad.push(`layout shift ${s.cls} (limit ${LIMIT}; shifts ${s.shifts.join(", ")})`);
        if (s.jumps.length) bad.push(`rows moved on screen: ${s.jumps.slice(0, 4).join("; ")}`);
        if (bad.length) throw fail(bad.join("; "));
        return `${s.api ? `layout shift ${s.cls}` : "no layout-shift API in this browser"}, no row heading moved on screen (${s.seen} row elements followed)`;
    },
};

export default [homeNoShift];
