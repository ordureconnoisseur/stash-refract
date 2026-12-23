// The sort menu's "Filter..." header. Stash 0.32's sort menu opens on a
// sticky `.sort-by-filter-container` with Stash's own slate (#394b59) and
// 5px of padding, set inside the menu's padding: under Refract it was a
// slate box sunk into the panel, the rows showed above it once the list
// scrolled, and on a phone the toolbar search box's rules and the filter
// panel's input rule reached its field (a 30px field at the top of a 55px
// band). The phone's toolbar menus are meant to be solid, with no blur of
// their own (the blur redone on every frame of a scroll is the iOS jank
// 12_mobile.css warns about), but the sort menu's bg-secondary rule kept it
// 0.9 glass with a 24px blur. And centred, the phone menu jumped from near
// the top to the middle as soon as the filter cut its list short.
//
// On /scenes: the header is solid, not Stash's slate, flush with the menu's
// top and sides at rest and still flush after the list scrolls under it,
// with its field centred in it. On a phone the menu (from the Sort and view
// sheet's Change row, as a phone user opens it) is also solid with no blur,
// its field is 40px, and typing in the field leaves the menu's top where it
// was.
import { fail } from "../harness.mjs";

const MEASURE = `(() => {
  const m = document.querySelector(".dropdown-menu.show");
  const h = m && m.querySelector(":scope > .sort-by-filter-container");
  const f = h && h.querySelector("input");
  if (!f) return null;
  const mc = getComputedStyle(m), hc = getComputedStyle(h);
  const mr = m.getBoundingClientRect(), hr = h.getBoundingClientRect(), fr = f.getBoundingClientRect();
  const bt = parseFloat(mc.borderTopWidth) || 0, bl = parseFloat(mc.borderLeftWidth) || 0;
  const alpha = (c) => { const x = /rgba?\\(([^)]+)\\)/.exec(c); const a = x ? x[1].split(",").map(parseFloat) : []; return a.length > 3 ? a[3] : 1; };
  const r1 = (n) => Math.round(n * 10) / 10;
  return {
    menuTop: r1(mr.top), top: r1(hr.top - (mr.top + bt)), side: r1(hr.left - (mr.left + bl)),
    hbg: hc.backgroundColor, halpha: alpha(hc.backgroundColor),
    mbg: mc.backgroundColor, malpha: alpha(mc.backgroundColor), mblur: mc.backdropFilter || mc.webkitBackdropFilter || "none",
    fieldH: r1(fr.height), offCentre: r1((hr.bottom - fr.bottom) - (fr.top - hr.top)),
  };
})()`;

const SLATE = "rgb(57, 75, 89)";

export const sortMenuHeader = {
    id: "toolbar/sort-menu-header",
    title: "the sort menu's Filter header is solid and flush with the menu, at rest and scrolled; on a phone the menu is solid and holds still while filtering",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await ctx.goto("/scenes");
        await ctx.waitFor(`document.querySelectorAll("a.refract-scenegrid-hit").length >= 3`, 20000, "the canvas scene grid's cards");
        await ctx.settle();
        await ctx.ev(`(document.querySelector(".sort-by-select .dropdown-toggle").click(), true)`);
        if (ctx.vp === "phone") {
            await ctx.waitFor(`!!document.querySelector('.refract-list-sheet [data-sheet-action="sort-field"]')`, 8000, "the Sort and view sheet's Change row");
            await ctx.settle();
            /* Pressed, not tapped: the row acts on click, and a touch from
               the harness in Chromium did not make one there (Firefox's
               did). What is checked is the menu it opens. */
            await ctx.ev(`(document.querySelector('.refract-list-sheet [data-sheet-action="sort-field"]').click(), true)`);
        }
        await ctx.waitFor(`!!document.querySelector(".dropdown-menu.show > .sort-by-filter-container")`, 8000, "the sort menu with its Filter header");
        await ctx.settle();
        const rest = await ctx.ev(MEASURE);
        await ctx.ev(`(document.querySelector(".dropdown-menu.show").scrollTop = 160, true)`);
        await ctx.settle();
        const scrolled = await ctx.ev(MEASURE);
        const bad = [];
        if (rest.hbg === SLATE) bad.push(`the header keeps Stash's slate (${rest.hbg})`);
        else if (rest.halpha < 0.99) bad.push(`the header is see-through (${rest.hbg}), so rows read through it as they scroll under`);
        if (Math.abs(rest.top) > 1 || Math.abs(rest.side) > 1) bad.push(`the header sits ${rest.top} px from the menu's top and ${rest.side} px from its side, not flush`);
        if (Math.abs(scrolled.top) > 1) bad.push(`scrolled, the header stops ${scrolled.top} px below the menu's top, and rows show above it`);
        if (Math.abs(rest.offCentre) > 2) bad.push(`the field is ${rest.offCentre} px off the middle of its header`);
        let held = "";
        if (ctx.vp === "phone") {
            if (rest.malpha < 0.99 || rest.mblur !== "none") bad.push(`the phone menu is ${rest.mbg} with backdrop ${rest.mblur}, not solid`);
            if (rest.fieldH < 40) bad.push(`the phone field is ${rest.fieldH} px tall`);
            await ctx.ev(`(() => { const f = document.querySelector(".dropdown-menu.show > .sort-by-filter-container input"); f.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(f, "Da"); f.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
            await ctx.waitFor(`document.querySelectorAll(".dropdown-menu.show .sort-by-option").length < 8`, 5000, "the filter to cut the list short");
            await ctx.settle();
            const typed = await ctx.ev(MEASURE);
            if (Math.abs(typed.menuTop - rest.menuTop) > 1) bad.push(`filtering moved the menu's top from ${rest.menuTop} to ${typed.menuTop} px`);
            held = `, holds its top at ${rest.menuTop} px while filtering, solid ${rest.mbg} with no blur, a ${rest.fieldH} px field`;
        }
        if (bad.length) throw fail(bad.join("; "));
        return `header ${rest.hbg}, flush at rest and scrolled (${scrolled.top} px)${held}`;
    },
};

export default [sortMenuHeader];
