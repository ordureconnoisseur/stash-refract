// A dead performer's age stops at her death date, as Stash's own card has it.
// The canvas cards once worked it out from the birthdate alone, so a
// performer who died at 33 read 41 on the Performers page while her profile
// said 33 (forum #244).
//
// The check gives one made-up performer a death date for its length and
// takes it away again after. The canvas paints pixels, so the card's age is
// read through the grid's read-out (`__refractGrid.cards`), which reports
// the pills from the same function the plate is baked from.
import { fail, JS } from "../harness.mjs";

const NAME = "Iris Calloway";
const DIED = "2015-02-10";

// Stash's rule, written out again here rather than imported, so the check
// does not agree with the code it is checking by construction.
function yearsBetween(birth, end) {
    const [by, bm, bd] = birth.split("-").map(Number);
    const [ey, em, ed] = end.split("-").map(Number);
    return ey - by - (em < bm || (em === bm && ed < bd) ? 1 : 0);
}
const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

async function poll(ctx, read, ok, ms = 15000) {
    const t0 = Date.now();
    let v = await read();
    while (!ok(v) && Date.now() - t0 < ctx.t(ms)) {
        await ctx.sleep(200);
        v = await read();
    }
    return v;
}

export const ageAtDeath = {
    id: "performer/age-at-death",
    title: "a dead performer's card and profile show her age at death, not the age she would be today",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const d = await ctx.stash.gql(`query($n: String!) { findPerformers(performer_filter: { name: { value: $n, modifier: EQUALS } }) { performers { id birthdate death_date } } }`, { n: NAME });
        const p = d.findPerformers.performers[0];
        if (!p || !p.birthdate) throw fail(`the library has no ${NAME} with a birthdate`);
        if (p.death_date) throw fail(`${NAME} already has a death date (${p.death_date}); an earlier run did not put it back`);
        const atDeath = String(yearsBetween(p.birthdate, DIED));
        const alive = String(yearsBetween(p.birthdate, today()));
        if (atDeath === alive) throw fail(`the test dates give the same age either way (${alive}); pick an earlier death date`);
        const out = [];
        const setDeath = (v) => ctx.stash.gql(`mutation($i: PerformerUpdateInput!) { performerUpdate(input: $i) { id death_date } }`, { i: { id: p.id, death_date: v } });

        await setDeath(DIED);
        try {
            // The canvas card on the Performers page.
            await ctx.goto(`/performers?q=${encodeURIComponent(NAME)}`);
            await ctx.waitFor(`!!(window.__refractGrid && window.__refractGrid.cards)`, 20000, "the canvas performer grid's read-out");
            const read = () => ctx.ev(`(() => { const c = (window.__refractGrid.cards || []).find((x) => x.id === ${JSON.stringify(p.id)});
              if (!c) return null; const a = c.pills.find((q) => q.key === "age"); return a ? a.value : "(no age pill)"; })()`);
            const card = await poll(ctx, read, (v) => v === atDeath);
            if (card == null) throw fail(`no canvas card for ${NAME} (performer ${p.id}) was mounted`);
            if (card !== atDeath) throw fail(`the Performers page card reads age ${card}, not ${atDeath}, her age at death${card === alive ? " (that is the age she would be today)" : ""}`);
            out.push(`card: ${card}`);

            // Her profile: the read-out tile, and the age pill on the card beside it.
            await ctx.goto(`/performers/${p.id}`);
            const tile = await ctx.waitFor(`(() => { const t = document.querySelector(".refract-pr-tile-age"); if (!t) return null;
              const l = t.querySelector(".refract-pr-tile-label"), v = t.querySelector(".refract-pr-tile-value");
              return { label: l && l.textContent, value: v && v.firstChild && v.firstChild.nodeType === 3 ? v.firstChild.textContent : (v && v.textContent) }; })()`, 20000, "the profile's Age tile");
            if (tile.label !== "Age at death") throw fail(`the profile's age tile is labelled "${tile.label}", not "Age at death"`);
            if (String(tile.value).trim() !== atDeath) throw fail(`the profile's age tile reads "${tile.value}", not ${atDeath}`);
            out.push(`profile tile: ${atDeath}`);

            const pill = await poll(ctx, () => ctx.ev(`(() => { ${JS.visible};
              const pills = Array.from(document.querySelectorAll(".stash-perf-stats > *")).filter(__laid);
              const a = pills.find((e) => /\\bage\\b/i.test((e.querySelector(".stash-perf-label") || {}).textContent || ""));
              return a ? a.lastElementChild.textContent.trim() : null; })()`), (v) => v === atDeath, 8000);
            if (pill != null && pill !== atDeath) throw fail(`the profile card's age pill reads ${pill}, not ${atDeath}`);
            out.push(pill == null ? "profile card: no age pill shown" : `profile card: ${pill}`);
        } finally {
            await setDeath(null);
        }
        const back = await ctx.stash.gql(`query($id: ID!) { findPerformer(id: $id) { death_date } }`, { id: p.id });
        if (back.findPerformer.death_date) throw fail(`${NAME}'s death date was not taken away again (${back.findPerformer.death_date})`);
        return `${NAME} born ${p.birthdate}, died ${DIED}: ${out.join("; ")} (alive she would be ${alive})`;
    },
};

export default [ageAtDeath];
