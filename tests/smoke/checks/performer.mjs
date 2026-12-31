// The performer page and performer cards.
//
// Refract keeps each performer's card pictures in two custom fields,
// refract_front and refract_back, as JSON. Stash would list those as raw
// text in its Custom Fields panel; Refract must hide them, and the panel's
// header too when nothing else is left in it. Other plugins' fields (the
// Ascension plugin's hotornot_stats on performer 4) must still show.
import { fail, JS } from "../harness.mjs";

const OURS = ["refract_front", "refract_back"];

// Open every Custom Fields panel on the page, then report what shows.
const FIELDS = `(async () => { ${JS.visible};
  const opened = [];
  for (const b of document.querySelectorAll(".custom-fields .collapse-header button, .custom-fields .collapse-button")) {
    if (__laid(b) && b.getAttribute("aria-expanded") !== "true") { b.click(); opened.push(b); }
  }
  // Wait for each panel to say it is open and for its rows to draw.
  for (let i = 0; i < 40 && opened.some((b) => b.isConnected && b.getAttribute("aria-expanded") !== "true"); i++) await new Promise((r) => setTimeout(r, 50));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const rows = Array.from(document.querySelectorAll(".custom-fields .detail-item, [class*='custom-field-']")).filter((e) => __laid(e));
  const names = Array.from(new Set(rows.map((r) => (Array.from(r.classList).find((c) => c.startsWith("custom-field-")) || "").slice(13).replace(/-/g, "_")).filter(Boolean)));
  const header = Array.from(document.querySelectorAll(".custom-fields .collapse-header")).some((e) => __laid(e));
  const text = document.body.innerText;
  return { names, header, raw: ${JSON.stringify(OURS)}.filter((n) => text.includes(n)), json: /"crop"\\s*:|"kind"\\s*:\\s*"image"/.test(text) };
})()`;

async function openPerformer(ctx, id) {
    await ctx.goto(`/performers/${id}`);
    await ctx.waitFor(`(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-pr-card, .refract-pr")).some((e) => __vis(e)); })()`, 15000, "the performer page (.refract-pr)");
    await ctx.settle();
}

function fieldsCheck(id, who, expect) {
    return {
        id: `performer/no-raw-fields-${who}`,
        title: `no raw refract_front/refract_back on the performer page (${expect.note})`,
        vp: ["desktop", "phone"],
        async run(ctx) {
            await openPerformer(ctx, ctx.ids[id]);
            const f = await ctx.ev(FIELDS);
            const shown = f.names.filter((n) => OURS.includes(n));
            if (shown.length) throw fail(`the Custom Fields panel lists ${shown.join(" and ")} as raw text`);
            if (f.raw.length || f.json) throw fail(`the page shows ${f.raw.length ? f.raw.join(", ") : "card-picture JSON"} as text`);
            const others = f.names.filter((n) => !OURS.includes(n));
            if (expect.others) {
                const miss = expect.others.filter((n) => !others.includes(n));
                if (miss.length) throw fail(`another plugin's field ${miss.join(", ")} is hidden too`);
            } else if (f.header && !others.length) {
                throw fail("an empty Custom Fields panel is left on the page (its header shows with nothing in it)");
            }
            return others.length ? `only ${others.join(", ")} listed` : "no Custom Fields panel, nothing raw";
        },
    };
}

export const fieldsBoth = fieldsCheck("performerCardPics", "both", { note: "front and back set" });
export const fieldsFront = fieldsCheck("performerFrontOnly", "front", { note: "front only" });
export const fieldsOthers = fieldsCheck("performerAscension", "others", { note: "another plugin's fields stay", others: ["hotornot_stats"] });

// The tiles live under the card on Refract's Edit page; the profile no
// longer draws them.
export const cardPicTiles = {
    id: "performer/card-picture-tiles",
    title: "the Front and Back tiles are on the Edit page (not the profile), and the card-picture sheet opens and closes",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await openPerformer(ctx, ctx.ids.performerCardPics);
        await ctx.frames(3);
        const onProfile = await ctx.ev(`document.querySelectorAll(".refract-cp-tile").length`);
        if (onProfile) throw fail(`the profile still draws ${onProfile} card picture tile(s)`);
        await ctx.ev(`(document.querySelector(".refract-pr-edit").click(), true)`);
        await ctx.waitFor(`document.querySelectorAll(".refract-oe .roe-cp .refract-cp-tiles .refract-cp-tile").length === 2`, 10000, "the Front and Back tiles under the card on the Edit page");
        // The tiles mount with the page and fill in once the performer's
        // pictures load; judge the labels after that, or after 6 s.
        await ctx.waitFor(`(() => { const l = Array.from(document.querySelectorAll(".refract-cp-tile")).map((x) => x.getAttribute("aria-label") || ""); return /, cropped/.test(l[0] || "") && /^Back: Your pick/.test(l[1] || ""); })()`, 6000, "the tiles to show the stored pictures").catch(() => {});
        const t = await ctx.ev(`(() => { ${JS.visible}; const ts = Array.from(document.querySelectorAll(".refract-cp-tile"));
          const f = ts.find((x) => x.dataset.side === "front"); f.scrollIntoView({ block: "center" });
          return { shown: ts.filter(__vis).length, labels: ts.map((x) => x.getAttribute("aria-label")) }; })()`);
        if (t.shown !== 2) throw fail(`${t.shown} of 2 tiles are visible`);
        // Ada's front is a stored crop of her own picture, cut at its size.
        if (!/^Front: Performer image, cropped/.test(t.labels[0] || "")) throw fail(`the Front tile does not show the stored crop ("${t.labels[0]}")`);
        if (!/^Back: Your pick/.test(t.labels[1] || "")) throw fail(`the Back tile does not show the stored pick ("${t.labels[1]}")`);
        // The tile must hold still, in view and uncovered, before it is
        // pressed (the same place over three reads): a press aimed at where
        // it was a moment ago misses. The card above it used to grow by
        // about 300px after its first frame and push the tile under the
        // foot (edit/card-holds-still); the wait stays as a guard. Scrolled
        // back to the middle whenever it is not clear.
        const front = `document.querySelector('.refract-cp-tile[data-side="front"]')`;
        await ctx.ev(`(${front}.scrollIntoView({ block: "center", behavior: "instant" }), window.__cpAt = null, window.__cpStill = 0, true)`);
        await ctx.waitFor(`(() => { ${JS.visible}; const e = ${front}; const r = e.getBoundingClientRect();
          if (!__inside(e, __hitAt(r.left + r.width / 2, r.top + r.height / 2))) { e.scrollIntoView({ block: "center", behavior: "instant" }); window.__cpAt = null; window.__cpStill = 0; return false; }
          const k = [r.left, r.top, r.width, r.height].map(Math.round).join(",");
          if (k === window.__cpAt) window.__cpStill++; else { window.__cpAt = k; window.__cpStill = 0; } return window.__cpStill >= 3; })()`, 6000, "the Front tile to hold still in view");
        const c = await ctx.ev(`(() => { ${JS.visible}; const e = ${front}; const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
          const h = __hitAt(x, y); return { x, y, ok: __inside(e, h), on: __desc(h) }; })()`);
        if (!c.ok) throw fail(`the Front tile is covered by ${c.on} where it would be pressed`);
        await ctx.page.click(c.x, c.y);
        await ctx.waitFor(`(() => { ${JS.visible}; const d = document.querySelector(".refract-cp-sheet[role=dialog]"); return __vis(d) && /Card pictures/.test(d.textContent); })()`, 6000, "the card-picture sheet to open");
        await ctx.waitFor(`(() => { const d = document.querySelector(".refract-cp-sheet"); return !!d && d.contains(document.activeElement); })()`, 3000, "focus to move into the sheet").catch(() => {});
        await ctx.settle(300, 1500);
        const s = await ctx.ev(`(() => { ${JS.visible}; const d = document.querySelector(".refract-cp-sheet"); const r = d.getBoundingClientRect();
          return { inView: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1, focus: d.contains(document.activeElement), pic: !!d.querySelector(".refract-cp-pic, .refract-cp-stage, img") }; })()`);
        if (!s.inView) throw fail("the sheet opened partly off screen");
        if (!s.focus) throw fail("focus did not move into the sheet");
        await ctx.page.key("Escape");
        await ctx.waitFor(`!document.querySelector(".refract-cp-sheet")`, 4000, "Escape to close the sheet");
        if (!(await ctx.ev(`!!document.querySelector(".refract-oe")`))) throw fail("Escape closed the Edit page as well as the sheet");
        await ctx.ev(`(document.querySelector(".refract-oe .roe-cancel").click(), true)`);
        await ctx.waitFor(`!document.querySelector(".refract-oe")`, 6000, "Cancel to leave the Edit page");
        return `none on the profile; on the Edit page the tiles show the stored crop and pick, the sheet opened with focus inside and Escape closed it`;
    },
};

export const firstFlip = {
    id: "performer/first-flip-shows-back",
    title: "the first flip of a performer card shows its back (a click, or a tap on a phone)",
    vp: ["desktop", "phone"],
    async run(ctx) {
        // Stash's own cards (not the WebGL grid), with motion.
        await ctx.goto("/");
        await ctx.homeLoaded();
        await ctx.settings({ "refract.webglPerformerGrid": "0", "refract.liteMode": "0" });
        try {
            await ctx.goto("/performers?sortby=name&sortdir=asc");
            await ctx.waitFor(`document.querySelectorAll(".performer-card .refract-card-flip-btn").length > 3`, 20000, "performer cards with a flip button");
            await ctx.settle();
            const name = await ctx.ev(`(() => { const cs = Array.from(document.querySelectorAll(".performer-card")).filter((k) => k.querySelector(".refract-card-flip-btn"));
              const c = cs[1]; c.setAttribute("data-smoke-card", "1"); c.scrollIntoView({ block: "center" });
              return ((c.querySelector(".performer-name, .card-section-title, h5") || {}).textContent || "").trim(); })()`);
            // The card must hold still, the same place and size over four looks,
            // before it is pressed: Stash lays the cards out again once it has
            // measured the list, and on a slowed page the press landed on the
            // next performer's card.
            await ctx.waitFor(`(() => { const r = document.querySelector("[data-smoke-card]").getBoundingClientRect(); const k = [r.left, r.top, r.width, r.height].map(Math.round).join(",");
              if (k === window.__flipAt) window.__flipStill++; else { window.__flipAt = k; window.__flipStill = 0; } return window.__flipStill >= 3; })()`, 6000, "the card to hold still");
            const pt = await ctx.ev(`(() => { const r = document.querySelector("[data-smoke-card]").getBoundingClientRect(); return [r.right - 12, r.top + r.height / 2]; })()`);
            if (ctx.vp === "phone") await ctx.page.tap(pt[0], pt[1]);
            else await ctx.page.click(pt[0], pt[1]);
            const ST = `(() => { const c = document.querySelector("[data-smoke-card]"); const b = c && c.querySelector(".refract-card-back");
              return { flipped: !!c && c.classList.contains("refract-show-back"), kids: b ? b.children.length : 0, kind: b ? (b.classList.contains("refract-mirror-back") ? "gallery back" : "details back") : null }; })()`;
            const how = ctx.vp === "phone" ? "tap" : "click";
            // Whether it turns is one question, and whether its back is there
            // once it has is another: the 1.5 s are for the back.
            const turned = await ctx.waitFor(`${ST}.flipped`, 8000, "the card to turn").catch(() => false);
            if (!turned) throw fail(`a ${how} on ${name}'s card did not flip it`);
            let s = null;
            const more = ctx.patience(1500);
            while (more()) {
                s = await ctx.ev(ST);
                if (s.flipped && s.kids > 0) break;
                await ctx.sleep(100);
            }
            if (!s.flipped) throw fail(`${name}'s card turned back by itself after the ${how}`);
            if (!s.kids) throw fail(`${name}'s card flipped to a blank back (no back built within 1.5s of the flip)`);
            return `${name}'s card flipped to a ${s.kind} at the first ${how}`;
        } finally {
            await ctx.settings({ "refract.webglPerformerGrid": null, "refract.liteMode": null });
        }
    },
};

// Ascension puts its rank badge back on every card after a page change, in
// a pass that waits on its own cache, and two passes can be waiting at once.
// Refract's grid keeps its cards through a page change, so the late ones
// piled up: three badges on a card. The badge here is Ascension 1.4.1's own
// markup, added the way it adds it.
export const oneRankBadge = {
    id: "performer/one-rank-badge",
    title: "a performer card keeps one Ascension rank badge, the newest, however many are added",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await ctx.goto("/performers?sortby=name&sortdir=asc");
        await ctx.waitFor(`document.querySelectorAll(".performer-card .thumbnail-section a[href*='/performers/']").length > 2`, 15000, "performer cards a plugin can reach");
        await ctx.settle();
        await ctx.ev(`(() => {
          window.__cards = Array.from(document.querySelectorAll(".performer-card")).filter((c) => c.querySelector(".thumbnail-section a[href*='/performers/']")).slice(0, 3);
          window.__badge = (card, rank) => {
            const b = document.createElement("div");
            b.className = "hon-battle-rank-badge hon-battle-rank-badge-compact hon-badge-enter";
            b.innerHTML = '<span class="hon-rank-text">Rank #' + rank + '</span>';
            const banner = card.querySelector(".thumbnail-section .rating-banner");
            if (banner) banner.replaceWith(b); else card.querySelector(".thumbnail-section a[href*='/performers/']").appendChild(b);
          };
          window.__cards.forEach((c) => window.__badge(c, 7));
          return true;
        })()`);
        const READ = `window.__cards.map((c) => Array.from(c.querySelectorAll(".hon-battle-rank-badge")).map((b) => [b.querySelector(".hon-rank-text").textContent, b.classList.contains("refract-ascension-badge")]))`;
        await ctx.waitFor(`${READ}.every((l) => l.length === 1 && l[0][1])`, 5000, "Refract to place the first badge on each card");
        await ctx.ev(`(window.__cards.forEach((c) => { window.__badge(c, 8); window.__badge(c, 8); }), true)`);
        await ctx.waitFor(`${READ}.every((l) => l.every((b) => b[1]))`, 5000, "Refract to place the later badges");
        const got = await ctx.ev(READ);
        const many = Math.max(...got.map((l) => l.length));
        if (many !== 1) throw fail(`a card holds ${many} rank badges after two late passes; it should keep one`);
        if (got.some((l) => l[0][0] !== "8")) throw fail(`the badge kept says ${got.map((l) => l[0][0]).join(", ")}; the newest says 8`);
        return `${got.length} cards, one badge each, the newest`;
    },
};

export default [fieldsBoth, fieldsFront, fieldsOthers, cardPicTiles, firstFlip, oneRankBadge];
