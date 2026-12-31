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
  const S = window.__refractHomeShift = { api: false, cls: 0, shifts: [], moved: [], jumps: [], seen: 0, t0: performance.now() };
  const who = (n) => { const e = n && (n.nodeType === 1 ? n : n.parentElement); return e ? e.tagName.toLowerCase() + "." + String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).trim().split(/\\s+/).slice(0, 3).join(".") : "something gone since"; };
  const box = (r) => [r.x, r.y, r.width, r.height].map(Math.round).join(",");
  try {
    if (!(PerformanceObserver.supportedEntryTypes || []).includes("layout-shift")) throw new Error("no layout-shift entries here");
    const po = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { S.cls += e.value; S.shifts.push(+e.value.toFixed(4)); if (e.value > 0.01) S.moved.push(...(e.sources || []).map((x) => who(x.node) + " " + box(x.previousRect) + " > " + box(x.currentRect) + " at " + Math.round(e.startTime - S.t0) + " ms")); } });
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
  return true;
})()`;

// Home has settled: both canvas rows drawn, no skeleton left, and every
// carousel Stash draws itself started.
const SETTLED = `(() => document.querySelectorAll(".recommendation-row > .refract-front-strip canvas").length >= 2
  && !document.querySelector(".recommendation-row .skeleton-card")
  && Array.from(document.querySelectorAll(".recommendation-row > .slick-slider:not(.refract-front-strip)")).every((s) => s.classList.contains("slick-initialized")))()`;

// Chromium's shift and every row's heading, over one visit to home from
// another page of the app.
async function wayHome(ctx) {
    await ctx.goto("/stats");
    await ctx.storeReady();
    await ctx.settle(500, 4000);
    await ctx.ev(WATCH);
    await ctx.ev(inApp("/"));
    await ctx.waitFor(SETTLED, 20000, "the home rows to finish loading (both canvas rows drawn, no skeleton left)");
    await ctx.settle(600, 4000);
    await ctx.sleep(ctx.t(800));
    const s = await ctx.ev(`(() => { const S = window.__refractHomeShift; S.stop(); return { api: S.api, cls: +S.cls.toFixed(4), shifts: S.shifts, moved: S.moved, jumps: S.jumps, seen: S.seen }; })()`);
    if (!s.seen) throw fail("no home row was seen while the page loaded");
    const bad = [];
    if (s.api && s.cls > LIMIT) bad.push(`layout shift ${s.cls} (limit ${LIMIT}; shifts ${s.shifts.join(", ")}; moved: ${s.moved.slice(0, 6).join("; ") || "not named"})`);
    if (s.jumps.length) bad.push(`rows moved on screen: ${s.jumps.slice(0, 4).join("; ")}`);
    if (bad.length) throw fail(bad.join("; "));
    return `${s.api ? `layout shift ${s.cls}` : "no layout-shift API in this browser"}, no row heading moved on screen (${s.seen} row elements followed)`;
}

export const homeNoShift = {
    id: "front/no-layout-shift",
    title: "home reached inside the app keeps its rows in place while they load (layout shift 0.05 or less)",
    vp: ["desktop", "phone"],
    run: wayHome,
};

// The same visit with the performers' answer in before the scenes', and a
// script that reads the rows as they are added (as the theme's own do). The
// scene row still loading above stood at the theme's 500 px placeholder, not
// at the height kept for it, so the performer row was drawn under a row 240 px
// too tall and jumped up when the browser corrected it. Until 1.30.3 that was
// down to which answer came first: seen on a phone in the gate of 2026-12-31.
const SCENES_LAST = `(() => {
  const f = window.fetch;
  window.fetch = async function (u, o) {
    const r = await f.apply(this, arguments);
    if (o && typeof o.body === "string" && /"operationName":"FindScenes"/.test(o.body)) {
      const t = Date.now();
      while (Date.now() - t < 20000 && !document.querySelector(".performer-recommendations > .refract-front-strip canvas")) await new Promise((k) => setTimeout(k, 50));
      window.__scenesLast = !!document.querySelector(".performer-recommendations > .refract-front-strip");
    }
    return r;
  };
  // Each loading row's height at the moment it is added, before any frame.
  const first = window.__firstHeights = {};
  new MutationObserver(() => {
    for (const r of document.querySelectorAll(".recommendation-row")) {
      const h = Math.round(r.getBoundingClientRect().height);
      const kind = r.querySelector(".skeleton-card") && (String(r.className).match(/(scene|performer)-recommendations/) || [])[1];
      if (kind && !first[kind]) first[kind] = h;
    }
  }).observe(document, { childList: true, subtree: true });
})()`;

export const homeNoShiftScenesLast = {
    id: "front/no-shift-scenes-last",
    title: "home's rows keep their place when the performers' answer comes before the scenes'",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const stop = await ctx.page.preload(SCENES_LAST);
        try {
            const said = await wayHome(ctx);
            if (!(await ctx.ev("window.__scenesLast === true"))) throw fail("the performer row was not drawn before the scenes' answer, so the order was not tested");
            const h = await ctx.ev(`(() => { const o = {}; for (const k of ["scene", "performer"]) { const r = document.querySelector("." + k + "-recommendations"); o[k] = [window.__firstHeights[k] || 0, Math.round(r.getBoundingClientRect().height)]; } return o; })()`);
            const off = Object.entries(h).filter(([, [a, b]]) => Math.abs(a - b) > 3).map(([k, [a, b]]) => `${k} row ${a} px while loading, ${b} px drawn`);
            if (off.length) throw fail(`a loading row does not stand at its own height: ${off.join("; ")}`);
            return `${said}; loading and drawn heights ${Object.entries(h).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(", ")}`;
        } finally {
            await stop();
        }
    },
};

// Stash's own blues (its body, cards, secondary and primary colours). None
// may be seen on the home page while its rows load, which on a busy server
// or a phone can be seconds: the rows' empty cards were Stash's (#30404d)
// until 1.30.3.
const HOLD = `(() => { const f = window.fetch; window.__letGo = null; const held = new Promise((r) => { window.__letGo = r; }); window.fetch = async function (u, o) { const r = await f.apply(this, arguments); if (o && typeof o.body === "string" && /"operationName":"Find(Scenes|Performers|Studios|Groups|Tags|Galleries|Images)"/.test(o.body)) await held; return r; }; })()`;
const BLUES = `(() => {
  const blue = ["48, 64, 77", "32, 43, 51", "57, 75, 89", "19, 124, 189"];
  const out = [];
  for (const e of document.body.querySelectorAll("*")) {
    const r = e.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
    const c = getComputedStyle(e);
    if (c.visibility === "hidden" || !blue.some((b) => c.backgroundColor.startsWith("rgb(" + b) || c.backgroundColor.startsWith("rgba(" + b)) || / 0\\)$/.test(c.backgroundColor)) continue;
    out.push(e.tagName.toLowerCase() + "." + String(e.className).split(" ").slice(0, 3).join(".") + " " + c.backgroundColor);
  }
  const k = document.querySelector(".recommendation-row .skeleton-card"), s = k && getComputedStyle(k);
  return { out, empty: document.querySelectorAll(".recommendation-row .skeleton-card").length, look: s && [s.backgroundColor, s.borderTopLeftRadius].join(" ") };
})()`;

export const homeLoadingLook = {
    id: "front/loading-look",
    title: "while the home page's rows load, their empty cards have Refract's look and nothing on screen has Stash's blue",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const stop = await ctx.page.preload(HOLD);
        try {
            await ctx.goto("/");
            await ctx.waitFor(`document.querySelectorAll(".recommendation-row .skeleton-card").length > 0`, 20000, "the empty cards of a row that is loading");
            await ctx.sleep(ctx.t(600));
            const s = await ctx.ev(BLUES);
            if (process.env.HOME_SHOTS) await ctx.shot("home-loading");
            if (!s.empty) throw fail("the empty cards went before they were looked at");
            if (s.out.length) throw fail(`Stash's blue on screen: ${[...new Set(s.out)].slice(0, 4).join("; ")}`);
            return `${s.empty} empty cards, ${s.look}`;
        } finally {
            await stop();
            await ctx.ev("(window.__letGo && window.__letGo(), true)").catch(() => {});
        }
    },
};

export default [homeNoShift, homeNoShiftScenesLast, homeLoadingLook];
