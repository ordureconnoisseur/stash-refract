// The write guard itself. If it stopped working, every "no writes" result
// would be worthless, so each run proves it first: a mutation sent from the
// page must be refused and written down, and must not reach Stash, also when
// it hides behind the allowed write (in the same document, or with the
// allowed text in a comment). tests/unit/guard.test.mjs has the rest.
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
        // The two ways past the old guard (a regular expression over the text).
        const hidden = await ctx.ev(`Promise.all([
            'mutation { configureUISetting(key: "refract", value: {}) tagCreate(input: { name: "smoke-guard-probe-2" }) { id } }',
            '# configureUISetting(key: "refract"\\nmutation { tagCreate(input: { name: "smoke-guard-probe-3" }) { id } }',
        ].map((q) => fetch("/graphql", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: q }) }).then((r) => r.json())))`);
        const blocked = await ctx.writes();
        const after = (await ctx.stash.gql("{ findTags(filter: { per_page: 1 }) { count } }")).findTags.count;
        if (after !== before) throw fail(`a test mutation reached Stash (tags ${before} -> ${after})`);
        if (!answer || !answer.errors || !/blocked/.test(JSON.stringify(answer.errors))) throw fail(`fetch was not refused: ${JSON.stringify(answer).slice(0, 120)}`);
        const through = hidden.filter((h) => !h || !h.errors || !/blocked/.test(JSON.stringify(h.errors)));
        if (through.length) throw fail(`${through.length} mutation(s) hidden behind the allowed write were not refused`);
        if (blocked.length < 4) throw fail(`the guard did not write the refusals down (${blocked.length} of 4)`);
        return `fetch and XHR mutations refused (xhr status ${xhr}), so were two hidden behind the allowed write; nothing reached Stash`;
    },
};

// Run at the end: lists the writes the pages made that were let through.
export function allowedSummary(ctx) {
    return {
        id: "writes/summary",
        title: "only Refract's own settings sync, and the saves checks permitted on performers they made, wrote to Stash",
        vp: ["desktop"],
        async run() {
            await ctx.writes();
            const count = (list) => {
                const kinds = new Map();
                for (const w of list) kinds.set(w.what, (kinds.get(w.what) || 0) + 1);
                return Array.from(kinds).map(([k, n]) => `${k} x${n}`).join(", ");
            };
            const allowed = count(ctx.allowed);
            const permitted = count(ctx.permitted);
            if (!allowed && !permitted) return "no writes at all";
            return [allowed && "allowed and let through: " + allowed, permitted && "permitted by a check: " + permitted].filter(Boolean).join("; ");
        },
    };
}
