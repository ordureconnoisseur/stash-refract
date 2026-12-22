// A dropdown in a dialog keeps its arrow. Stash draws a select's arrow as
// its background-image (appearance none), and Refract's dialog rule set the
// `background` shorthand on every `.form-control` in a modal, which wiped it:
// every select in every dialog, Stash's own and plugins' (StashGifs'
// settings, 2026-12), looked like a plain box.
//
// Stash's own Import dialog (Settings, Tasks, "Import from file") has two
// selects. Opening it imports nothing; the check cancels it. Each select must
// still carry Stash's arrow, on Refract's own dialog fill (translucent, not
// Stash's solid slate), so the fix did not simply hand the select back to
// stock.
import { fail } from "../harness.mjs";

const SELECTS = `(() => [...document.querySelectorAll(".modal select")].map((e) => {
  const cs = getComputedStyle(e);
  const m = /rgba?\\(([^)]+)\\)/.exec(cs.backgroundColor);
  const a = m ? m[1].split(",").map((x) => parseFloat(x)) : [];
  return { arrow: /url\\(/.test(cs.backgroundImage), alpha: a.length > 3 ? a[3] : 1, bg: cs.backgroundColor, w: Math.round(e.getBoundingClientRect().width) };
}))()`;

export const dialogSelectArrow = {
    id: "dialogs/select-arrow",
    title: "a dropdown in a dialog keeps Stash's arrow on Refract's dialog fill (Stash's Import dialog)",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/settings?tab=tasks");
        await ctx.waitFor(`[...document.querySelectorAll("button")].some((b) => /^import from file/i.test(b.textContent.trim()))`, 20000, "Settings > Tasks' Import from file button");
        await ctx.settle();
        await ctx.ev(`[...document.querySelectorAll("button")].find((b) => /^import from file/i.test(b.textContent.trim())).click()`);
        await ctx.waitFor(`document.querySelectorAll(".modal select").length > 0`, 8000, "the Import dialog's selects");
        await ctx.settle();
        const s = await ctx.ev(SELECTS);
        await ctx.ev(`(() => { const b = [...document.querySelectorAll(".modal button")].find((x) => /^cancel$/i.test(x.textContent.trim())); if (b) b.click(); })()`);
        await ctx.waitFor(`!document.querySelector(".modal select")`, 5000, "the Import dialog to close");
        const bare = s.filter((x) => !x.arrow).length;
        if (bare) throw fail(`${bare} of ${s.length} selects in Stash's Import dialog have no arrow (background-image none)`);
        const solid = s.filter((x) => x.alpha >= 0.99);
        if (solid.length) throw fail(`a select in the dialog lost Refract's dialog fill (${solid[0].bg})`);
        return `${s.length} selects in the Import dialog keep Stash's arrow on Refract's fill (${s[0].bg})`;
    },
};

export default [dialogSelectArrow];
