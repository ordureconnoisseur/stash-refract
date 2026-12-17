// The phone list toolbar fits with a plugin's own button in it, in a
// language with long labels. Forum #253 (Android, Spanish UI, a plugin that
// adds a "Performers Toolkit" button): the button was squeezed to 35px with
// its label over two lines, it sat in front of the search field, the row
// ran past the toolbar and the sort label was cut under its caret.
//
// Why: the phone tier sized its row for its own controls only. Every other
// item got the slimming tier's 200 x 30 clip with min-width 0 and no order,
// and the sort toggle was a flex box, where text-overflow does nothing, so
// a long label was cut mid-letter instead of ending in an ellipsis.
//
// The check sets the interface to Spanish on the throwaway Stash (and puts
// the language back after), sorts performers by rating ("Puntuación"), adds
// a stand-in plugin button the way a plugin would, and measures the row at
// 360, 390 and 412: every visible item inside the toolbar and none over
// another, the plugin's label on one line and not cut, the sort label
// either whole or ending in an ellipsis, the search field at its 120 floor
// or wider, nothing wider than the screen, and, in every frame for 40
// frames after the search field takes focus and 40 after it loses it, the
// toolbar the same height, with the plugin's button still there. Then once more at 390 with an
// icon-only button, small enough to fit beside the controls.
import { fail, VIEWPORTS } from "../harness.mjs";

const LABEL = "Performers Toolkit";
const PLUGIN_BUTTON = `(() => {
    const add = () => {
        const tb = document.querySelector(".filtered-list-toolbar");
        if (!tb || tb.querySelector(":scope > .smoke-plugin-button")) return;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-secondary smoke-plugin-button";
        const label = sessionStorage.getItem("smoke-plugin-label") ?? ${JSON.stringify(LABEL)};
        b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>' + (label ? '<span class="smoke-plugin-label"> ' + label + '</span>' : '');
        tb.appendChild(b);
    };
    new MutationObserver(add).observe(document, { childList: true, subtree: true });
})();`;

const MEASURE = `(() => {
    const tb = document.querySelector(".filtered-list-toolbar");
    if (!tb) return { error: "no toolbar" };
    const T = tb.getBoundingClientRect();
    const name = (e) => String(e.className || e.tagName).trim().split(/\\s+/).filter((c) => !/^(btn|btn-secondary|dropdown)$/.test(c)).join(".") || e.tagName;
    const items = Array.from(tb.children).filter((e) => getComputedStyle(e).display !== "none").map((e) => ({ e, r: e.getBoundingClientRect() })).filter((x) => x.r.width > 0.5 && x.r.height > 0.5);
    const bad = [];
    for (const x of items) {
        if (x.r.left < T.left - 0.5 || x.r.right > T.right + 0.5 || x.r.top < T.top - 0.5 || x.r.bottom > T.bottom + 0.5) bad.push(name(x.e) + " runs out of the toolbar (" + [x.r.left, x.r.right].map(Math.round).join("-") + " in " + [T.left, T.right].map(Math.round).join("-") + ")");
    }
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i].r, b = items[j].r;
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w > 1 && h > 1) bad.push(name(items[i].e) + " and " + name(items[j].e) + " overlap by " + Math.round(w) + "px");
    }
    const btn = tb.querySelector(":scope > .smoke-plugin-button");
    const lab = btn && btn.querySelector(".smoke-plugin-label");
    if (!btn) bad.push("the plugin's button is not in the toolbar");
    else if (!lab) {
        if (btn.scrollWidth > btn.clientWidth + 1 || btn.getBoundingClientRect().width < 20) bad.push("the plugin's icon button is cut (" + btn.scrollWidth + "px of content in " + btn.clientWidth + ")");
    } else {
        const g = document.createRange();
        g.selectNodeContents(lab);
        const lines = new Set(Array.from(g.getClientRects()).filter((q) => q.width > 0.5).map((q) => Math.round(q.top))).size;
        if (lines !== 1) bad.push("the plugin's label is on " + lines + " lines");
        if (btn.scrollWidth > btn.clientWidth + 1) bad.push("the plugin's button is cut (" + btn.scrollWidth + "px of content in " + btn.clientWidth + ")");
        const br = btn.getBoundingClientRect(), lr = g.getBoundingClientRect();
        if (lr.right > br.right + 0.5) bad.push("the plugin's label runs out of its button");
    }
    const sort = tb.querySelector(".sort-by-select .dropdown-toggle");
    let sortText = "";
    if (!sort) bad.push("no sort button");
    else {
        sortText = sort.textContent.trim();
        const cs = getComputedStyle(sort);
        if (sort.scrollWidth > sort.clientWidth + 0.5) {
            const flexy = /flex|grid/.test(cs.display);
            if (flexy || cs.textOverflow !== "ellipsis" || cs.overflowX === "visible") bad.push("the sort label '" + sortText + "' is cut without an ellipsis (" + sort.scrollWidth + "px in " + sort.clientWidth + ", display " + cs.display + ")");
        }
    }
    const field = tb.querySelector(".search-term-input");
    if (field && field.getBoundingClientRect().width < 119.5) bad.push("the search field is " + Math.round(field.getBoundingClientRect().width) + "px, under its 120 floor");
    // The caption under the toolbar ("N per page" and "1-40 of N"), once:
    // the forum recording showed it twice, which no flow here reproduces
    // (LOG, issue 2), so this only holds the line.
    const shown = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0.5 && r.height > 0.5 && cs.visibility !== "hidden" && parseFloat(cs.opacity) > 0 && parseFloat(cs.fontSize) > 0; };
    const caps = Array.from(document.querySelectorAll(".paginationIndex")).filter(shown).length;
    const perPage = Array.from(document.querySelectorAll(".pagination-index-container[data-per-page]")).filter(shown).length;
    if (caps !== 1 || perPage > 1) bad.push("the caption shows " + caps + " times, its per-page " + perPage + " times");
    const sw = document.documentElement.scrollWidth;
    if (sw > innerWidth + 0.5) bad.push("the page is " + sw + "px wide on a " + innerWidth + "px screen");
    return { bad, rows: new Set(items.map((x) => Math.round(x.r.top))).size, h: Math.round(T.height), sortText, sortCut: sort ? sort.scrollWidth > sort.clientWidth + 0.5 : false };
})()`;

export const pluginButtonFits = {
    id: "list/phone-toolbar-plugin-button",
    title: "phone list toolbar in Spanish with a plugin's button: everything fits, nothing is cut mid-word",
    vp: ["phone"],
    async run(ctx) {
        const before = (await ctx.stash.gql(`query { configuration { interface { language } } }`)).configuration.interface.language || "en-GB";
        const stop = await ctx.page.preload(PLUGIN_BUTTON);
        const out = [];
        const bad = [];
        try {
            await ctx.stash.gql(`mutation($l: String) { configureInterface(input: { language: $l }) { language } }`, { l: "es-ES" });
            // The reporter's button with its label at three widths, and an
            // icon-only one, which fits on the first row beside the controls.
            const cases = [[360, LABEL], [390, LABEL], [412, LABEL], [390, ""]];
            for (const [w, label] of cases) {
                const at = label ? `${w}` : `${w} icon-only`;
                await ctx.page.viewport(w, VIEWPORTS.phone.h, { mobile: true });
                await ctx.ev(`(sessionStorage.setItem("smoke-plugin-label", ${JSON.stringify(label)}), true)`);
                await ctx.goto("/performers?sortby=rating");
                await ctx.waitFor(`(() => { const s = document.querySelector(".filtered-list-toolbar .sort-by-select .dropdown-toggle"); return !!s && s.textContent.trim() === "Puntuación" && !!document.querySelector(".filtered-list-toolbar > .smoke-plugin-button"); })()`, 15000, "the Spanish list toolbar with the plugin's button");
                await ctx.frames(3);
                const m = await ctx.ev(MEASURE);
                if (m.error) throw fail(`${at}: ${m.error}`);
                for (const b of m.bad) bad.push(`${at}: ${b}`);
                // Focus the search field, then leave it: no row may move, in
                // any frame, or the page below jumps each time. Every frame
                // for 40 frames each way, since the widths ease.
                const f = await ctx.ev(`new Promise((done) => {
                    const tb = document.querySelector(".filtered-list-toolbar");
                    const rest = tb.getBoundingClientRect().height;
                    tb.querySelector(".search-term-input input").focus();
                    const hs = [];
                    let n = 0;
                    let seen = false;
                    const step = () => {
                        hs.push(tb.getBoundingClientRect().height);
                        if (n === 39) {
                            const b = tb.querySelector(":scope > .smoke-plugin-button");
                            const r = b && b.getBoundingClientRect();
                            seen = !!r && r.width > 20 && getComputedStyle(b).opacity !== "0";
                            document.activeElement && document.activeElement.blur();
                        }
                        if (++n < 80) return requestAnimationFrame(step);
                        const off = (a) => a.filter((h) => Math.abs(h - rest) > 0.5);
                        const on = off(hs.slice(0, 40)), after = off(hs.slice(40));
                        done({ rest, on: on.length, after: after.length, lo: Math.min(...hs), hi: Math.max(...hs), seen });
                    };
                    requestAnimationFrame(step);
                })`);
                if (f.on || f.after) bad.push(`${at}: the toolbar went from ${f.rest.toFixed(1)}px to between ${f.lo.toFixed(1)} and ${f.hi.toFixed(1)}px tall in ${f.on} of 40 frames after the search field took focus and ${f.after} of 40 after it lost it`);
                if (!f.seen) bad.push(`${at}: the plugin's button folded away when the search field took focus`);
                out.push(`${at}: ${m.rows} row${m.rows === 1 ? "" : "s"}, ${m.h}px, sort '${m.sortText}'${m.sortCut ? " (ellipsis)" : ""}`);
            }
        } finally {
            await ctx.ev(`(sessionStorage.removeItem("smoke-plugin-label"), true)`).catch(() => {});
            await stop();
            await ctx.stash.gql(`mutation($l: String) { configureInterface(input: { language: $l }) { language } }`, { l: before });
            await ctx.page.viewport(VIEWPORTS.phone.w, VIEWPORTS.phone.h, { mobile: true });
            await ctx.goto("/performers");
        }
        if (bad.length) throw fail(bad.join("; "));
        return out.join("; ");
    },
};

export default [pluginButtonFits];
