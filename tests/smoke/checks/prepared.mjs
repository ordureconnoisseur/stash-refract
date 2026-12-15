// Card pictures big enough to be shrunk for the card are resized off the main
// thread (grid/src/prepare.ts) rather than drawn down from a full-size <img>.
// The test library's pictures are 400x600, smaller than a card on a 2x
// screen, so they keep the <img> (the faster path never enlarges); the tall
// performer's 800x1600 picture is the one that takes it. Measured on 600
// performers with 1200x1800 pictures: first /performers main-thread busy
// 1349 -> 512 ms (refract-notes/speed-2026-12/v1291/cov-*).
import { fail } from "../harness.mjs";

export const preparedPictures = {
    id: "performer/pictures-resized-off-thread",
    title: "a performer picture larger than its card is resized off the main thread and drawn",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const tall = ctx.ids.performerTall;
        const name = (await ctx.stash.gql(`query($id: ID!) { findPerformer(id: $id) { name } }`, { id: tall })).findPerformer.name;
        await ctx.goto(`/performers?q=${encodeURIComponent(name)}`);
        await ctx.waitFor(`!!(window.__refractGrid && window.__refractGrid.liveCards > 0)`, 15000, "the performers grid with the tall performer");
        await ctx.waitFor(`window.__refractGrid.thumbsDrawn >= window.__refractGrid.liveCards`, 15000, "every card's picture drawn");
        const g = await ctx.ev(`({ live: window.__refractGrid.liveCards, drawn: window.__refractGrid.thumbsDrawn, prepared: window.__refractGrid.preparedBaked })`);
        if (!(g.prepared >= 1)) throw fail(`${name}'s 800x1600 picture was drawn through an <img> (prepared ${g.prepared} of ${g.drawn} pictures)`);
        return `${g.prepared} of ${g.drawn} pictures resized off the main thread (${g.live} cards)`;
    },
};

export default [preparedPictures];
