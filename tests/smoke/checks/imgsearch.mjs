// Performer Image Search (carrotwaxr/stash-plugins) on Refract's own
// performer page (forum #247). The plugin puts its Search Images button in
// the first `.detail-header:not(.sticky)` it finds: in that header's name row
// if it has a visible `.performer-head > h2`, else at the end of the header's
// last visible `.detail-container` block, else in the header itself. It reads
// the name from the first `.performer-name`, then the first span of
// `.performer-head h2`, then the tab title.
//
// The plugin itself is not installed here: it searches the web. This check
// runs a stand-in with the same two rules, written for the test, watching the
// page the way the plugin does (a MutationObserver, one pass per 100 ms).
// Refract's page must take the button into the line under Edit and Auto tag,
// on a phone too, and hand it the right name. With nothing in it, the line
// must take no room.
import { fail, JS } from "../harness.mjs";

const STAND_IN = `(() => {
  if (window.__refractPisStandIn) return true;
  window.__refractPisStandIn = true;
  const shown = (e) => !!e && e.offsetParent !== null;
  const nameOf = () => {
    const a = document.querySelector(".performer-name");
    if (a) return a.textContent.trim();
    const b = document.querySelector(".performer-head h2 > span:first-child");
    if (b) return b.textContent.trim();
    return "Unknown Performer";
  };
  const place = () => {
    const header = document.querySelector(".detail-header:not(.sticky)");
    const old = document.querySelector(".pis-stand-in");
    if (!header) { if (old) old.remove(); return; }
    if (old && header.contains(old)) return;
    if (old) old.remove();
    const title = header.querySelector(".performer-head > h2");
    let target = header;
    if (shown(title)) target = title;
    else {
      const c = header.querySelector(".detail-container");
      const kids = c ? Array.from(c.children).filter(shown) : [];
      if (kids.length) target = kids[kids.length - 1];
    }
    const row = document.createElement(target === title ? "span" : "div");
    row.className = "pis-header-actions pis-stand-in";
    const b = document.createElement("button");
    b.className = "btn btn-secondary pis-search-button";
    b.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="16" height="16" fill="currentColor" style="margin-right: 6px;"><circle cx="208" cy="208" r="160" stroke="currentColor" stroke-width="64" fill="none"/></svg> Search Images';
    b.dataset.name = nameOf();
    row.appendChild(b);
    target.appendChild(row);
  };
  let t = null;
  const schedule = () => { if (t === null) t = setTimeout(() => { t = null; place(); }, 100); };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  schedule();
  return true;
})()`;

const MEASURE = `(() => { ${JS.visible};
  const b = document.querySelector(".pis-search-button");
  const line = document.querySelector("#performer-page .refract-pr-action-ext");
  const edit = document.querySelector("#performer-page .refract-pr-action-row .refract-pr-edit");
  const auto = edit && edit.nextElementSibling;
  if (!b) return { button: false, headers: document.querySelectorAll(".detail-header").length };
  const r = b.getBoundingClientRect(), er = edit && edit.getBoundingClientRect(), ar = auto && auto.getBoundingClientRect();
  const svg = b.querySelector("svg"), sr = svg && svg.getBoundingClientRect();
  return {
    button: true, inLine: !!line && line.contains(b), vis: __vis(b), name: b.dataset.name,
    top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), w: Math.round(r.width),
    editBottom: er && Math.round(er.bottom), autoH: ar && Math.round(ar.height),
    iconMid: sr && Math.round(sr.top + sr.height / 2 - (r.top + r.height / 2)),
    headers: document.querySelectorAll(".detail-header").length,
    rowInHeader: !!document.querySelector(".detail-header .details-edit"),
  };
})()`;

export const imageSearchSpot = {
    id: "performer/image-search-button",
    title: "Performer Image Search's button lands in the line under Edit with the right name, and the empty line takes no room",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const id = ctx.ids.performerCardPics;
        const name = (await ctx.stash.gql(`query($id: ID!) { findPerformer(id: $id) { name } }`, { id })).findPerformer.name;
        await ctx.goto(`/performers/${id}`);
        await ctx.waitFor(`(() => { ${JS.visible}; const e = document.querySelector("#performer-page .refract-pr-action-row"); return !!e && __vis(e); })()`, 15000, "the performer page's action row");
        await ctx.settle();

        // Nothing in the line yet: it must take no room.
        const empty = await ctx.ev(`(() => { const l = document.querySelector("#performer-page .refract-pr-action-ext"); return l ? { display: getComputedStyle(l).display, h: l.getBoundingClientRect().height } : null; })()`);
        if (!empty) throw fail("the performer page has no plugin line (.refract-pr-action-ext)");
        if (empty.display !== "none") throw fail(`with no plugin in it the plugin line still shows (display ${empty.display}, ${empty.h}px tall)`);

        await ctx.ev(STAND_IN);
        await ctx.waitFor(`!!document.querySelector(".pis-search-button")`, 5000, "the stand-in to place its button");
        await ctx.settle();
        const m = await ctx.ev(MEASURE);
        if (!m.button) throw fail(`the stand-in found no header to put its button in (${m.headers} .detail-header on the page)`);
        if (m.headers !== 1) throw fail(`the page has ${m.headers} .detail-header elements, not one`);
        if (m.rowInHeader) throw fail("a .details-edit sits inside a .detail-header on Refract's page, where the Merge hand-over would find it instead of Stash's");
        if (!m.inLine) throw fail("the button did not land in the line under Edit and Auto tag (.refract-pr-action-ext)");
        if (!m.vis) throw fail(`the button is not on screen (${m.w}x${m.h} at ${m.top})`);
        if (m.top < m.editBottom) throw fail(`the button sits beside Edit (top ${m.top}, Edit ends at ${m.editBottom}), not on a line of its own`);
        if (m.name !== name) throw fail(`the plugin would search for "${m.name}", not "${name}"`);
        if (Math.abs(m.h - m.autoH) > 3) throw fail(`the button is ${m.h}px tall against Auto tag's ${m.autoH}px: it did not take the row's look`);
        if (Math.abs(m.iconMid) > 4) throw fail(`the icon sits ${m.iconMid}px off the button's middle: icon and label are not on one line`);
        return `button under Edit (top ${m.top}, Edit ends ${m.editBottom}), ${m.w}x${m.h} like Auto tag's ${m.autoH}px, searches for "${m.name}"; empty line hidden`;
    },
};

export default [imageSearchSpot];
