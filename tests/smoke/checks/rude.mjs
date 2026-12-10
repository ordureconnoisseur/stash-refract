// Refract next to a badly behaved plugin (tests/fixtures/refract-smoke-rude):
// one that replaces a component without calling the rest of the chain,
// remounts the scene page every 3 seconds, adds a row to the home page and
// puts a button into the navbar by hand. Refract must still draw its own
// pages and its top bar, and nothing may throw (the usual end-of-check
// look at errors, swallowed errors and refused writes applies here too).
//
// The plugin is installed with the rest but disabled; this check turns it
// on for itself and off again, and every other check starts with a fresh
// page load, so the plugin never runs anywhere else.
import { fail, JS } from "../harness.mjs";
import { PAGES, surfaceScript } from "./pages.mjs";

export const RUDE = "refract-smoke-rude";

const VISIT = ["home", "scenes", "scene", "performers", "performer", "group"];

async function setRude(ctx, on) {
    await ctx.stash.gql("mutation($m: BoolMap!) { setPluginsEnabled(enabledMap: $m) }", { m: { [RUDE]: on } });
}

const BAR = `(() => { ${JS.visible}; const t = window.__refractTopBar; const h = document.getElementById("refract-topbar");
  return { mounted: !!t && !!t.mounted, failed: !!t && !!t.failed, seen: !!h && __vis(h) && !!h.shadowRoot && __vis(h.shadowRoot.querySelector("nav.bar")) }; })()`;

export const rudeNeighbour = {
    id: "plugins/rude-neighbour",
    title: "Refract draws its pages and top bar next to a plugin that breaks the rules",
    vp: ["desktop"],
    async run(ctx) {
        await setRude(ctx, true);
        try {
            const out = [];
            // What the plugin did, added up over the pages (each page load
            // starts its counts again).
            const seen = { links: 0, scene: 0, remounts: 0, front: 0, navbar: 0 };
            for (const name of VISIT) {
                const [, p, sels] = PAGES.find((x) => x[0] === name);
                await ctx.goto(p.replace(/ID:(\w+)/, (_, k) => ctx.ids[k]));
                await ctx.waitFor("!!window.__refractRude", 10000, "the rude plugin to load");
                const ok = await ctx.waitFor(`(${surfaceScript(sels)}).ok`, 15000, "Refract's surface").catch(() => false);
                if (!ok) throw fail(`${name}: ${(await ctx.ev(surfaceScript(sels))).missing}`);
                const bar = await ctx.waitFor(`(${BAR}).mounted && (${BAR}).seen && (${BAR})`, 10000, "Refract's top bar").catch(() => null);
                if (!bar) {
                    const b = await ctx.ev(BAR);
                    throw fail(`${name}: Refract's top bar is ${b.failed ? "marked failed" : b.mounted ? "mounted but not on screen" : "not mounted"}`);
                }
                if (name === "scene") {
                    // Outlast at least one forced remount, then look again.
                    const r0 = await ctx.ev("window.__refractRude.remounts");
                    await ctx.waitFor(`window.__refractRude.remounts > ${r0}`, 8000, "the rude plugin to remount the scene page");
                    await ctx.frames(3);
                    const again = await ctx.waitFor(`(${surfaceScript(sels)}).ok`, 8000, "Refract's scene page after a remount").catch(() => false);
                    if (!again) throw fail(`scene: after a forced remount ${(await ctx.ev(surfaceScript(sels))).missing}`);
                }
                await ctx.settle();
                const still = await ctx.ev(surfaceScript(sels));
                if (!still.ok) throw fail(`${name}: it showed, then ${still.missing}`);
                await ctx.notBlank(`the ${name} page next to the rude plugin`);
                const here = await ctx.ev("window.__refractRude");
                for (const k of Object.keys(seen)) seen[k] += here[k] || 0;
                out.push(name);
            }
            if (!seen.scene || !seen.remounts) throw fail(`the rude plugin's scene patch never ran (${JSON.stringify(seen)}): the test did not test anything`);
            if (!seen.front) throw fail(`the rude plugin's home row never ran (${JSON.stringify(seen)})`);
            if (!seen.navbar) throw fail(`the rude plugin never found the navbar to put its button in (${JSON.stringify(seen)})`);
            return `${out.join(", ")} drew with the top bar; the plugin remounted the scene page ${seen.remounts} times, ran its home row ${seen.front} times, planted its navbar button ${seen.navbar} times, replaced the link buttons ${seen.links} times`;
        } finally {
            await setRude(ctx, false);
        }
    },
};

export default [rudeNeighbour];
