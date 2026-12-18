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

export default [dockSwitchKeepsPage];
