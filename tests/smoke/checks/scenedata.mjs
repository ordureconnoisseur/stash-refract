// New data for a scene already on the /scenes canvas grid (grid-scenes/src/
// grid.ts, setScenes). Hovering a card prefetches its scene into Stash's
// cache, and when that scene changed since the list was read, the cache hands
// the grid a new list. That used to rebuild the grid and free every texture
// while no card held one: every other cover went dark for about 100 ms and was
// fetched and baked again (the owner saw it on hovering, 1.29.4).
//
// The check edits one scene's details on the server, the way a scan, a tagger
// or another device would, then hovers that card. The edit gives the scene a
// new cover address (Stash puts the update time on it), so its card has to be
// made again, but only once the pointer has left it, and no cover on the page
// may go dark at any point: counted on every display frame from the grid's own
// read-out, not from pixels.
import { fail } from "../harness.mjs";

const G = "window.__refractSceneGrid";
const READY = `(() => { const g = ${G}; return !!g && g.liveCards > 4 && g.coversShown === g.liveCards; })()`;

// The second card: its scene id from its link, and the middle of its target.
const CARD = `(() => { const host = document.querySelectorAll(".refract-scenegrid-hits .refract-scenegrid-card")[1];
  const hit = host && host.querySelector(".refract-scenegrid-hit"); if (!hit) return null;
  const m = /\\/scenes\\/(\\d+)/.exec(hit.getAttribute("href") || ""); const r = hit.getBoundingClientRect();
  return m && r.width > 0 ? { id: m[1], x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()`;

// Every display frame from here on: the fewest covers drawn and the most cards on.
const WATCH = `(() => { const w = window.__sdWatch = { min: Infinity, live: 0, frames: 0, on: true };
  const tick = () => { if (!w.on) return; const g = ${G};
    if (g) { w.min = Math.min(w.min, g.coversShown); w.live = Math.max(w.live, g.liveCards); w.frames++; }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick); return true; })()`;

export const sceneDataKeepsCovers = {
    id: "scenegrid/new-data-keeps-covers",
    title: "new data for a scene on the /scenes grid remakes that card alone, after the pointer leaves it, and no cover goes dark",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/scenes");
        await ctx.waitFor(READY, 20000, "the scenes canvas with every cover drawn");
        await ctx.page.mouse("move", 5, 5);
        const card = await ctx.waitFor(CARD, 5000, "the second card's target and scene id");
        const before = (await ctx.stash.gql(`query($id: ID!) { findScene(id: $id) { details } }`, { id: card.id })).findScene;
        if (!before) throw fail(`scene ${card.id} from the card's link is not in the library`);
        const at = await ctx.ev(`({ mounts: ${G}.mounts, rebuilds: ${G}.rebuilds, refreshes: ${G}.refreshes })`);
        try {
            await ctx.stash.gql(`mutation($id: ID!, $d: String) { sceneUpdate(input: { id: $id, details: $d }) { id } }`,
                { id: card.id, d: "Refract smoke: new data " + Date.now() });
            await ctx.ev(WATCH);
            await ctx.page.mouse("move", card.x, card.y);
            // The prefetch reads the scene after its 100 ms dwell. The new
            // list should leave the hovered card waiting for the pointer to
            // go; any card made again, or a rebuild, also says it arrived.
            await ctx.waitFor(`(() => { const g = ${G}; return g.unsettled.includes(1) || g.rebuilds !== ${at.rebuilds} || g.mounts !== ${at.mounts}; })()`,
                8000, "the scene's new data to reach the grid");
            await ctx.waitFor(READY, 8000, "every cover drawn again");
            await ctx.frames(10);
            const seen = await ctx.ev(`window.__sdWatch`);
            if (seen.min < seen.live) throw fail(`a cover went dark while the changed card was hovered: on one frame only ${seen.min} of ${seen.live} cards drew a picture`);
            const held = await ctx.ev(`({ mounts: ${G}.mounts, rebuilds: ${G}.rebuilds, refreshes: ${G}.refreshes })`);
            if (held.rebuilds !== at.rebuilds) throw fail(`new data for one scene rebuilt the whole grid (${held.rebuilds - at.rebuilds} rebuilds)`);
            if (held.mounts !== at.mounts) throw fail(`${held.mounts - at.mounts} cards were made again while the pointer was still on the changed one`);

            await ctx.page.mouse("move", 5, 5);
            await ctx.waitFor(`${G}.refreshes > ${at.refreshes} && ${G}.unsettled.length === 0`, 8000, "the changed card to be remade once the pointer left");
            await ctx.waitFor(READY, 8000, "every cover drawn after the remake");
            await ctx.frames(10);
            const w = await ctx.ev(`(window.__sdWatch.on = false, window.__sdWatch)`);
            const after = await ctx.ev(`({ mounts: ${G}.mounts, rebuilds: ${G}.rebuilds, refreshes: ${G}.refreshes })`);
            if (after.rebuilds !== at.rebuilds) throw fail(`the grid was rebuilt (${after.rebuilds - at.rebuilds} times)`);
            if (after.mounts - at.mounts !== 1) throw fail(`${after.mounts - at.mounts} cards were made again for one changed scene, not 1`);
            if (!(w.frames > 10)) throw fail(`only ${w.frames} display frames were watched`);
            if (w.min < w.live) throw fail(`a cover went dark: on one frame only ${w.min} of ${w.live} cards drew a picture`);
            return `one card remade after the pointer left, no rebuild; every one of ${w.live} covers drawn on all ${w.frames} frames`;
        } finally {
            await ctx.ev(`(window.__sdWatch && (window.__sdWatch.on = false), true)`).catch(() => {});
            await ctx.stash.gql(`mutation($id: ID!, $d: String) { sceneUpdate(input: { id: $id, details: $d }) { id } }`,
                { id: card.id, d: before.details ?? null });
        }
    },
};

export default [sceneDataKeepsCovers];
