// A plugin page that keeps its own bottom bar clear of Stash's bar must keep
// it clear of Refract's phone dock too (StashGifs, 2026-12). Up to 575px
// Stash's bar is fixed at the foot of the screen, and StashGifs finds how much
// room to leave by measuring `.top-nav`: `offsetHeight` when it is fixed
// (useNavHeight), and how far its top is from the foot when that is in the
// lower half (useFitBelowNav). Refract hid the bar outright, so both read 0
// and the dock covered StashGifs' search, sound and settings buttons.
//
// The check reads `.top-nav` exactly as StashGifs does and wants the dock's
// whole footprint back, and the same number from --refract-dock-h on :root,
// resolved to px, for plugins that read that instead. The stand-in bar must
// be invisible and never take a tap, and the dock must still take its own.
// On a desktop the variable must say 0px: there is no dock to leave room for.
import { fail } from "../harness.mjs";

const MEASURE = `(() => {
  const nav = document.querySelector(".top-nav");
  const dock = document.querySelector(".refract-mobile-dock");
  const v = getComputedStyle(document.documentElement).getPropertyValue("--refract-dock-h").trim();
  if (!nav) return { nav: false, v };
  const cs = getComputedStyle(nav);
  const fixed = cs.position === "fixed";
  const r = nav.getBoundingClientRect();
  const out = { nav: true, v, vis: cs.visibility, display: cs.display,
    room: fixed ? nav.offsetHeight : 0,
    below: fixed && r.top > innerHeight / 2 ? Math.round(innerHeight - r.top) : 0 };
  if (!dock) return out;
  const d = dock.getBoundingClientRect();
  out.dock = d.height > 0;
  out.need = Math.round(innerHeight - d.top);
  const at = (x, y) => document.elementFromPoint(x, y);
  const mid = at(d.left + d.width / 2, d.top + d.height / 2);
  out.dockTakesTap = !!mid && dock.contains(mid);
  const gap = at(innerWidth / 2, innerHeight - 4);
  out.navTakesTap = !!gap && nav.contains(gap);
  return out;
})()`;

export const dockRoomForPlugins = {
    id: "dock/room-for-plugin-bars",
    title: "a plugin that measures Stash's bottom bar on a phone gets the dock's footprint, and --refract-dock-h says it",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await ctx.goto("/scenes");
        await ctx.settle();
        if (ctx.vp === "desktop") {
            const m = await ctx.ev(MEASURE);
            if (m.v !== "0px") throw fail(`--refract-dock-h on :root reads "${m.v}" on a desktop, not 0px`);
            return "--refract-dock-h is 0px with no dock";
        }
        await ctx.waitFor(`(() => { const d = document.querySelector(".refract-mobile-dock"); return !!d && d.getBoundingClientRect().height > 0; })()`, 15000, "the phone dock");
        await ctx.settle();
        const m = await ctx.ev(MEASURE);
        if (!m.nav) throw fail("the page has no .top-nav for a plugin to measure");
        if (!m.dock) throw fail("the phone dock is not on screen");
        if (Math.abs(m.room - m.need) > 1) throw fail(`a plugin measuring .top-nav leaves ${m.room}px for it (StashGifs' useNavHeight) but the dock takes ${m.need}px of the screen's foot`);
        if (Math.abs(m.below - m.need) > 1) throw fail(`a plugin fitting itself above .top-nav stops ${m.below}px from the foot (StashGifs' useFitBelowNav), not above the dock's ${m.need}px`);
        if (!/px$/.test(m.v) || Math.abs(parseFloat(m.v) - m.need) > 1) throw fail(`--refract-dock-h on :root reads "${m.v}", not the dock's ${m.need}px`);
        if (m.vis !== "hidden") throw fail(`Stash's bar, standing in for the dock, can be seen (visibility ${m.vis})`);
        if (m.navTakesTap) throw fail("Stash's invisible bar takes a tap at the foot of the screen");
        if (!m.dockTakesTap) throw fail("a tap on the dock no longer reaches the dock");
        return `.top-nav reads ${m.room}px fixed at the foot, the dock's ${m.need}px; --refract-dock-h ${m.v}; the dock still takes taps`;
    },
};

export default [dockRoomForPlugins];
