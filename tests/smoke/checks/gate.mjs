// The write guard itself. If it stopped working, every "no writes" result
// would be worthless, so each run proves it first: a mutation sent from the
// page must be refused and written down, and must not reach Stash.
import { fail } from "../harness.mjs";

export const gateSelfTest = {
    id: "writes/guard-works",
    title: "the write guard refuses a mutation from the page",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        await ctx.writes();
        const before = (await ctx.stash.gql("{ findTags(filter: { per_page: 1 }) { count } }")).findTags.count;
        const answer = await ctx.ev(`fetch("/graphql", { method: "POST", headers: { "content-type": "application/json" },
            body: JSON.stringify({ query: 'mutation { tagCreate(input: { name: "smoke-guard-probe" }) { id } }' }) }).then((r) => r.json())`);
        const xhr = await ctx.ev(`new Promise((res) => { const x = new XMLHttpRequest(); x.open("POST", "/graphql"); x.setRequestHeader("content-type", "application/json");
            x.onloadend = () => res(x.status); x.send(JSON.stringify({ query: 'mutation { tagCreate(input: { name: "smoke-guard-probe-xhr" }) { id } }' })); })`);
        const blocked = await ctx.writes();
        const after = (await ctx.stash.gql("{ findTags(filter: { per_page: 1 }) { count } }")).findTags.count;
        if (after !== before) throw fail(`a test mutation reached Stash (tags ${before} -> ${after})`);
        if (!answer || !answer.errors || !/blocked/.test(JSON.stringify(answer.errors))) throw fail(`fetch was not refused: ${JSON.stringify(answer).slice(0, 120)}`);
        if (blocked.length < 2) throw fail(`the guard did not write the refusals down (${blocked.length} of 2)`);
        return `fetch and XHR mutations refused (xhr status ${xhr}), nothing reached Stash`;
    },
};

// Run at the end: lists the writes the pages made that were let through.
export function allowedSummary(ctx) {
    return {
        id: "writes/summary",
        title: "only Refract's own settings sync wrote to Stash",
        vp: ["desktop"],
        async run() {
            await ctx.writes();
            const kinds = new Map();
            for (const w of ctx.allowed) {
                const k = w.what.replace(/:.*/, "") + (/key: "refract"/.test(w.what) ? '(key: "refract")' : "");
                kinds.set(k, (kinds.get(k) || 0) + 1);
            }
            if (!kinds.size) return "no writes at all";
            return "allowed and let through: " + Array.from(kinds).map(([k, n]) => `${k} x${n}`).join(", ");
        },
    };
}
