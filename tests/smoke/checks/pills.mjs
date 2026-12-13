// The performer card's stat pills in the card customiser: on the front, on
// the gallery back and on the dossier's collector footer, each pill is its own
// control. Pressing one opens its menu, and Move right swaps it with its
// neighbour.
//
// On both backs the whole strip is an element of the card too, with its own
// hit target over every pill. That target once sat on top of the pills and
// took every click, so a back pill could not be picked, moved or removed
// (forum #243). The check asks what is really under the middle of each pill
// before it presses one.
import { fail, JS } from "../harness.mjs";

const KEYS = ["refract.pcPills", "refract.cbPills", "refract.cbFoot", "refract.cbStyle", "refract.previewKind", "refract.minimalCards"];
const RESET = Object.fromEntries(KEYS.map((k) => [k, null]));
// The dossier is offered only on a library that rates by category: one tag
// shaped "Name: 4" is enough to say it does.
const CATEGORY = "Refract Test Category: 4";

const STRIPS = [
    { name: "front", side: "Front", style: null, band: ".refract-cc-hit-bottom", key: "refract.pcPills", first: "rating,age,o,scenes" },
    { name: "gallery back", side: "Back", style: "gallery", band: ".refract-cc-hit-bottom", key: "refract.cbPills" },
    { name: "dossier footer", side: "Back", style: "dossier", band: ".refract-cc-hit-dfoot", key: "refract.cbFoot" },
];

const q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
const middleOf = (find) => `(() => { ${JS.visible}; const e = (${find}); if (!__laid(e)) return null;
  const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`;

// A real press at the middle of what `find` returns, after the pointer has
// rested there: the customiser follows the pointer, so the page is scrolled
// only when the target is out of view or under the phone's dock.
async function press(ctx, find, what) {
    await ctx.waitFor(`(() => { ${JS.visible}; const e = (${find}); if (!__laid(e)) return false;
      const r = e.getBoundingClientRect();
      if (r.top < 80 || r.bottom > innerHeight - 140) e.scrollIntoView({ block: "center" });
      return true; })()`, 8000, what);
    await ctx.frames(2);
    let c = await ctx.waitFor(middleOf(find), 5000, what);
    await ctx.page.mouse("move", c.x, c.y);
    await ctx.frames(2);
    c = await ctx.waitFor(middleOf(find), 5000, what);
    if (ctx.vp === "phone") await ctx.page.tap(c.x, c.y);
    else await ctx.page.click(c.x, c.y);
    await ctx.frames(2);
}

// Every pill target, and what the page would hand a click at its middle.
const PILLS = `(() => { ${JS.visible};
  return Array.from(document.querySelectorAll(".refract-cc-pill-hit")).filter(__laid).map((b) => {
    const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { label: b.getAttribute("aria-label"), mine: top === b,
      top: top ? top.tagName.toLowerCase() + "." + String(top.className).trim().split(/\\s+/).join(".") + (top.getAttribute("aria-label") ? ' "' + top.getAttribute("aria-label") + '"' : "") : "nothing" }; }); })()`;

export const statPills = {
    id: "customiser/stat-pills",
    title: "the performer card's stat pills on the front, the gallery back and the dossier footer can each be picked and moved in the customiser",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const made = await ctx.stash.gql(`mutation($i: TagCreateInput!) { tagCreate(input: $i) { id } }`, { i: { name: CATEGORY } });
        const out = [];
        try {
            for (const s of STRIPS) {
                await ctx.goto("/settings?tab=interface");
                await ctx.settings({ ...RESET, "refract.previewKind": "performer", "refract.cbStyle": s.style });
                await ctx.goto("/settings?tab=interface");
                await ctx.waitFor(`(() => { ${JS.visible}; return __laid(document.querySelector("#plugin-refract-card-preview .performer-card")); })()`, 20000, "the customiser's performer card");
                await ctx.page.mouse("move", 5, 5);
                await press(ctx, `Array.from(document.querySelectorAll(".refract-cc-face-btn")).find((b) => b.textContent.trim() === ${JSON.stringify(s.side)})`, `the ${s.side} switch`);
                await ctx.waitFor(`${q(s.band)} !== null`, 8000, `the ${s.name}'s band (${s.band})`);
                await press(ctx, q(s.band), `the ${s.name}'s band`);
                const pills = await ctx.waitFor(`(() => { const p = ${PILLS}; return p.length >= 2 ? p : null; })()`, 8000, `two or more pill targets on the ${s.name}`);
                const covered = pills.filter((p) => !p.mine);
                if (covered.length) throw fail(`${s.name}: ${covered.length} of ${pills.length} pills are under something else, so a press lands there (${covered[0].label}: ${covered[0].top})`);

                const before = await ctx.ev(`localStorage.getItem(${JSON.stringify(s.key)})`);
                await press(ctx, q(".refract-cc-pill-hit"), `the ${s.name}'s first pill`);
                await ctx.waitFor(`(() => { ${JS.visible}; return __laid(document.querySelector(".refract-cc-slot-menu")); })()`, 5000, `the ${s.name}'s first pill to open its menu`);
                await press(ctx, `Array.from(document.querySelectorAll(".refract-cc-slot-move")).find((b) => /right/i.test(b.textContent))`, "Move right");
                const after = await ctx.waitFor(`(() => { const v = localStorage.getItem(${JSON.stringify(s.key)}); return v && v !== ${JSON.stringify(before)} ? v : null; })()`, 5000, `Move right to change ${s.key}`);
                const was = (before || s.first || "").split(",");
                const now = after.split(",");
                if (was.length > 1 && !(now[0] === was[1] && now[1] === was[0])) throw fail(`${s.name}: Move right on the first pill made ${s.key} "${after}" from "${before || s.first}"; the first two should have swapped`);
                out.push(`${s.name}: ${pills.length} pills, ${after}`);
            }
        } finally {
            await ctx.settings(RESET);
            await ctx.stash.gql(`mutation($id: ID!) { tagDestroy(input: { id: $id }) }`, { id: made.tagCreate.id });
        }
        return out.join("; ");
    },
};

export default [statPills];
