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
    const c = await rest(ctx, find, what);
    if (ctx.vp === "phone") await ctx.page.tap(c.x, c.y);
    else await ctx.page.click(c.x, c.y);
    await ctx.frames(2);
}

// The pointer brought to rest there, without a press. Returns the spot.
async function rest(ctx, find, what) {
    await ctx.waitFor(`(() => { ${JS.visible}; const e = (${find}); if (!__laid(e)) return false;
      const r = e.getBoundingClientRect();
      if (r.top < 80 || r.bottom > innerHeight - 140) e.scrollIntoView({ block: "center" });
      return true; })()`, 8000, what);
    await ctx.frames(2);
    let c = await ctx.waitFor(middleOf(find), 5000, what);
    await ctx.page.mouse("move", c.x, c.y);
    await ctx.frames(2);
    c = await ctx.waitFor(middleOf(find), 5000, what);
    return c;
}

// The settings page, open and there. Left before its own code has arrived,
// Firefox logs an error for the import that was cut off.
async function openSettings(ctx) {
    await ctx.goto("/settings?tab=interface");
    await ctx.waitFor(`document.querySelector("#plugin-refract-card-preview") !== null`, 20000, "the card customiser");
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
                await openSettings(ctx);
                await ctx.settings({ ...RESET, "refract.previewKind": "performer", "refract.cbStyle": s.style });
                await ctx.goto("/settings?tab=interface");
                await ctx.waitFor(`(() => { ${JS.visible}; return __laid(document.querySelector("#plugin-refract-card-preview .performer-card")); })()`, 20000, "the customiser's performer card");
                await ctx.page.mouse("move", 5, 5);
                await press(ctx, `Array.from(document.querySelectorAll(".refract-cc-face-btn")).find((b) => b.textContent.trim() === ${JSON.stringify(s.side)})`, `the ${s.side} switch`);
                await ctx.waitFor(`${q(s.band)} !== null`, 8000, `the ${s.name}'s band (${s.band})`);
                // Resting on the band is what brings its pills up. A press as
                // well could land on a pill that had just come up under the
                // pointer: it opened that pill's menu, and the check's own
                // press then closed it.
                await rest(ctx, q(s.band), `the ${s.name}'s band`);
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

// The dossier's footer is empty until Stash answers, and the customiser
// builds the previewed back again after every render. Two things went wrong
// with that, by how long the answer took:
//  - 150 ms, a server on another machine: measuring the empty footer took the
//    pills' targets away, which was a render, so under a resting pointer they
//    came and went about twice a second for as long as it stayed, with a
//    question to Stash each time; a press in a gap did nothing.
//  - 900 ms, a slow one: the customiser had stopped looking by then (its last
//    look was 420 ms after a render), so the stats were drawn and none of
//    them could be pressed. Seen in Firefox in a full run of 2026-12-31.
// Answers are held back here: with the test's own Stash the first is
// sometimes quick enough to hide both.
export const pillsHoldStill = {
    id: "customiser/pills-hold-still",
    title: "the dossier footer's pill targets come up and stay put while the pointer rests on them, on a Stash that takes a moment to answer",
    vp: ["desktop"],
    async run(ctx) {
        const s = STRIPS[2];
        const made = await ctx.stash.gql(`mutation($i: TagCreateInput!) { tagCreate(input: $i) { id } }`, { i: { name: CATEGORY } });
        const out = [];
        try {
            await openSettings(ctx);
            await ctx.settings({ ...RESET, "refract.previewKind": "performer", "refract.cbStyle": s.style });
            for (const late of [150, 900]) {
                await ctx.goto("/settings?tab=interface");
                await ctx.waitFor(`(() => { ${JS.visible}; return __laid(document.querySelector("#plugin-refract-card-preview .performer-card")); })()`, 20000, "the customiser's performer card");
                await ctx.page.mouse("move", 5, 5);
                await press(ctx, `Array.from(document.querySelectorAll(".refract-cc-face-btn")).find((b) => b.textContent.trim() === ${JSON.stringify(s.side)})`, `the ${s.side} switch`);
                await ctx.waitFor(`${q(s.band)} !== null`, 8000, `the ${s.name}'s band (${s.band})`);
                // Refract asks through XMLHttpRequest, Stash through fetch.
                await ctx.ev(`(() => { window.__late = 0;
                    const send = XMLHttpRequest.prototype.send, f = window.fetch;
                    XMLHttpRequest.prototype.send = function (b) { window.__late++; setTimeout(() => send.call(this, b), ${late}); };
                    window.fetch = function (...a) { window.__late++; return new Promise((ok) => setTimeout(ok, ${late})).then(() => f.apply(window, a)); };
                    return true; })()`);
                await rest(ctx, q(s.band), `the ${s.name}'s band`);
                const pills = await ctx.waitFor(`(() => { const p = ${PILLS}; return p.length >= 2 ? p.length : 0; })()`, 8000, `two or more pill targets on the ${s.name}, with answers ${late} ms late`);
                await ctx.sleep(1000);
                const seen = await ctx.ev(`new Promise((done) => { let gone = 0; window.__late = 0;
                    const mo = new MutationObserver((l) => { for (const m of l) for (const n of m.removedNodes) if (n.nodeType === 1 && n.matches(".refract-cc-pill-hit")) gone++; });
                    mo.observe(document.body, { subtree: true, childList: true });
                    setTimeout(() => { mo.disconnect(); done({ gone, asked: window.__late, left: document.querySelectorAll(".refract-cc-pill-hit").length }); }, 4000); })`);
                if (seen.gone) throw fail(`answers ${late} ms late: with the pointer resting on the ${s.name}, pill targets were taken away ${seen.gone} times in 4 s, and Stash was asked ${seen.asked} questions`);
                if (seen.left !== pills) throw fail(`answers ${late} ms late: the ${s.name} had ${pills} pill targets and ${seen.left} after 4 s of rest`);
                out.push(`answers ${late} ms late: ${pills} targets, none taken away in 4 s of rest, ${seen.asked} questions to Stash`);
            }
            return out.join("; ");
        } finally {
            await ctx.settings(RESET);
            await ctx.stash.gql(`mutation($id: ID!) { tagDestroy(input: { id: $id }) }`, { id: made.tagCreate.id });
        }
    },
};

export default [statPills, pillsHoldStill];
