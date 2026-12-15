// The scene and performer grids' renderers are made at idle once the first
// page has settled (grid-scenes and grid renderer.ts, premakeRenderer), and the
// first visit to each list takes the one made for it rather than making its
// own while the page waits. Measured: first /scenes 712 -> 330 ms, first
// /performers 513 -> 202 ms on desktop (refract-notes/speed-2026-12/v1291).
import { fail } from "../harness.mjs";

const inApp = (r) => `(() => { history.pushState(null, "", ${JSON.stringify(r)}); dispatchEvent(new PopStateEvent("popstate")); return true; })()`;

export const premadeRenderers = {
    id: "perf/renderers-made-at-idle",
    title: "the first scenes and performers lists of a session take a renderer made at idle on the page before",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        await ctx.waitFor(`!!(window.__refractPremade && window.__refractPremade.scenes && window.__refractPremade.performers)`, 20000, "both renderers to be made at idle on the home page");
        const out = [];
        for (const [route, diag] of [["/scenes", "__refractSceneGrid"], ["/performers", "__refractGrid"]]) {
            await ctx.ev(inApp(route));
            await ctx.waitFor(`!!(window.${diag} && window.${diag}.cardW)`, 15000, `the ${route} grid to start`);
            const premade = await ctx.ev(`window.${diag}.premade`);
            if (premade !== true) throw fail(`the first ${route} of the session made its own renderer instead of taking the one made at idle`);
            await ctx.waitFor(`window.${diag}.liveCards > 0`, 10000, `cards on the ${route} grid`);
            out.push(`${route}: took the renderer made at idle, ${await ctx.ev(`window.${diag}.liveCards`)} cards`);
        }
        return out.join("; ");
    },
};

export default [premadeRenderers];
