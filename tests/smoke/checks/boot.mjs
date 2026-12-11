// Boot: one initialiser that throws must cost only its own feature.
//
// Before 1.26.1, boot() called its 35 initialisers bare. One throw ended
// boot() there: the rating-system fetch, the task poll, the page watcher
// and the route sync never ran, and nothing recorded why (audit 2026-12,
// 2.2). Each call now goes through refractInit, which writes the throw
// down on window.__refractErrors and lets the next call run.
//
// The check makes initHistory, the second call, throw (its hashchange
// listener is refused), and waits for refractFetchRatingSystem, one of
// the last calls and the only writer of refract.ratingSystemType, to
// have stored the rating system. On 1.26.0 the key never comes back.
import { fail } from "../harness.mjs";

const SABOTAGE = `(() => {
    const add = EventTarget.prototype.addEventListener;
    let done = false;
    EventTarget.prototype.addEventListener = function (type) {
        if (!done && this === window && type === "hashchange" && /initHistory/.test(new Error().stack || "")) {
            done = true;
            throw new Error("refract-test: initHistory made to throw");
        }
        return add.apply(this, arguments);
    };
})();`;

export const bootSurvivesThrow = {
    id: "boot/survives-a-throw",
    title: "an initialiser that throws at boot is written down, and the rest of boot still runs",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/performers");
        await ctx.ev(`(localStorage.removeItem("refract.ratingSystemType"), true)`);
        const stop = await ctx.page.preload(SABOTAGE);
        let where;
        try {
            await ctx.goto("/performers");
            await ctx.waitFor(`localStorage.getItem("refract.ratingSystemType") !== null`, 15000, "boot() to get past the throw to the rating-system fetch");
            where = await ctx.ev(`(window.__refractErrors || []).map((e) => e.where + ": " + e.message)`);
        } finally {
            await stop();
        }
        if (!where.some((e) => /^boot initHistory: refract-test/.test(e))) throw fail(`initHistory threw but window.__refractErrors does not say so: ${JSON.stringify(where).slice(0, 200)}`);
        // A clean page again for whatever runs next.
        await ctx.goto("/performers");
        return "initHistory threw, was written down, and boot() went on to the rating-system fetch";
    },
};

export default [bootSurvivesThrow];
