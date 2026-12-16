// Home's canvas rows let go of their page when it is left. 1.29.4 kept every
// visit's rows alive for good: the DOM node count, with garbage collected
// before each read, rose by 1,154 a round trip home -> /stats -> home (stock
// Stash: none), about 450 nodes and 185 listeners per row per visit.
//
// Why: since 1.28.1 a row that goes parks its renderer, canvas and all, for
// the next visit's row of its kind (pages-front renderer.ts, `kept`). Each
// row put a `webglcontextlost` listener on that canvas and never took it off,
// and the listener held the row's strip and controller. The kept canvas
// gathered one more listener, and one more strip, every visit.
//
// The check counts the listeners on home's canvases over three more visits
// (a preload follows addEventListener and removeEventListener on canvases),
// in both browsers: a kept canvas must not gather more. In Chromium it also
// collects garbage on /stats after each trip and reads the page's DOM node
// count, which must not climb. Firefox has no way to collect garbage from a
// test, so there it is the listener count alone. Desktop only: the rows and
// the canvas they keep are the same on a phone.
import { fail } from "../harness.mjs";

const TRIPS = 3;
// Nodes a trip may add on average with garbage collected (1.29.4: 1,154).
const NODES_PER_TRIP = 60;

const inApp = (r) => `(() => { history.pushState(null, "", ${JSON.stringify(r)}); dispatchEvent(new PopStateEvent("popstate")); return true; })()`;

// Follows the listeners on every canvas: type -> set of handlers.
const TRACK = `(() => {
  if (window.__refractCanvasListeners) return;
  const reg = window.__refractCanvasListeners = new WeakMap();
  const add = EventTarget.prototype.addEventListener, rm = EventTarget.prototype.removeEventListener;
  const fnOf = (f) => f;
  EventTarget.prototype.addEventListener = function (type, f, o) {
    if (f && this instanceof HTMLCanvasElement) {
      let m = reg.get(this); if (!m) reg.set(this, (m = new Map()));
      let s = m.get(type); if (!s) m.set(type, (s = new Set()));
      s.add(fnOf(f));
    }
    return add.call(this, type, f, o);
  };
  EventTarget.prototype.removeEventListener = function (type, f, o) {
    if (f && this instanceof HTMLCanvasElement) { const m = reg.get(this); const s = m && m.get(type); if (s) s.delete(fnOf(f)); }
    return rm.call(this, type, f, o);
  };
})();`;

const COUNT = `(() => Array.from(document.querySelectorAll("canvas.refract-front-canvas")).map((c) => {
  const m = window.__refractCanvasListeners && window.__refractCanvasListeners.get(c);
  if (!c.__refractTag) c.__refractTag = "c" + (window.__refractTagN = (window.__refractTagN || 0) + 1);
  let n = 0; const by = {};
  if (m) for (const [t, s] of m) { n += s.size; if (s.size) by[t] = s.size; }
  return { tag: c.__refractTag, n, by };
}))()`;

const DRAWN = `document.querySelectorAll(".recommendation-row > .refract-front-strip canvas.refract-front-canvas").length >= 2`;

export const rowsLetGo = {
    id: "front/rows-let-go",
    title: "home's canvas rows let go of the page when it is left: no listeners pile up on a kept canvas, no DOM nodes kept",
    vp: ["desktop"],
    async run(ctx) {
        const stop = await ctx.page.preload(TRACK);
        const cdp = typeof ctx.page.send === "function" && ctx.kind === "chromium";
        try {
            await ctx.goto("/");
            await ctx.waitFor(DRAWN, 20000, "home's canvas rows");
            await ctx.settle(400, 3000);
            const first = await ctx.ev(COUNT);
            if (!first.length) throw fail("no canvas row on home");
            const seen = [first];
            const nodes = [];
            const readNodes = async () => {
                for (let i = 0; i < 3; i++) await ctx.page.send("HeapProfiler.collectGarbage");
                const r = await ctx.page.send("Performance.getMetrics");
                return (r.metrics.find((x) => x.name === "Nodes") || {}).value;
            };
            if (cdp) {
                await ctx.page.send("HeapProfiler.enable");
                await ctx.page.send("Performance.enable");
            }
            for (let k = 0; k < TRIPS; k++) {
                await ctx.ev(inApp("/stats"));
                await ctx.waitFor(`!document.querySelector("canvas.refract-front-canvas")`, 10000, "the home rows to go after leaving home");
                await ctx.settle(400, 3000);
                if (cdp) nodes.push(await readNodes());
                await ctx.ev(inApp("/"));
                await ctx.waitFor(DRAWN, 20000, "home's canvas rows, back again");
                await ctx.settle(400, 3000);
                seen.push(await ctx.ev(COUNT));
            }
            if (cdp) {
                await ctx.page.send("Performance.disable").catch(() => {});
                await ctx.page.send("HeapProfiler.disable").catch(() => {});
            }
            const bad = [];
            // The same canvas, back on the page with more listeners than
            // it had on an earlier visit.
            const most = new Map();
            const grew = [];
            for (const visit of seen) for (const c of visit) {
                const was = most.get(c.tag);
                if (was && c.n > was.n) grew.push(`${c.tag} ${was.n} -> ${c.n} (${Object.entries(c.by).map(([t, n]) => `${t} ${n}`).join(", ")})`);
                if (!was || c.n > was.n) most.set(c.tag, c);
            }
            if (grew.length) bad.push(`listeners pile up on a kept canvas each visit: ${grew.slice(0, 3).join("; ")}`);
            let nodeNote = "";
            if (nodes.length >= 2) {
                const per = (nodes[nodes.length - 1] - nodes[0]) / (nodes.length - 1);
                nodeNote = `, DOM nodes on /stats after each trip ${nodes.join(", ")}`;
                if (per > NODES_PER_TRIP) bad.push(`the page keeps ${Math.round(per)} DOM nodes a trip to home and back (garbage collected; limit ${NODES_PER_TRIP}): ${nodes.join(", ")}`);
            }
            if (bad.length) throw fail(bad.join("; "));
            const last = seen[seen.length - 1];
            return `${last.length} canvases, listeners ${last.map((c) => c.n).join("/")} on every visit${nodeNote}${cdp ? "" : " (no garbage collection from a test in Firefox: listeners only)"}`;
        } finally {
            await stop().catch(() => {});
        }
    },
};

export default [rowsLetGo];
