// The gallery page's picture list draws every row, wherever the list
// scrolls. On a desktop the gallery page is a fixed frame and its pictures
// scroll inside their own panel (`.gallery-container`), not the window; a
// canvas list that followed the window alone stopped drawing part way down
// the panel (forum report 239: "the bottom half of all the pages seems to
// cut off").
import { fail, JS } from "../harness.mjs";
import { decodePng } from "../../lib/png.mjs";

// The list, its canvas, and the part of it that can be seen: the root,
// cut to the panel that scrolls it (if any) and to the window.
const STATE = `(() => {
    const root = document.querySelector(".refract-eg-root[data-refract-eg='image']");
    const canvas = root && root.querySelector("canvas.refract-eg-canvas");
    const d = window.__refractEntityGrid && window.__refractEntityGrid.image;
    if (!root || !canvas || !d) return null;
    let panel = null;
    for (let e = root.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
        if (/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1) { panel = e; break; }
    }
    const rr = root.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
    const pr = panel ? panel.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    const top = Math.max(rr.top, pr.top, 0), bottom = Math.min(rr.bottom, pr.bottom, innerHeight);
    const hits = Array.from(root.querySelectorAll("a.refract-eg-hit"))
        .map((a) => a.getBoundingClientRect())
        .filter((r) => r.width > 0 && r.bottom > top && r.top < bottom)
        .map((r) => [r.left, r.top, r.width, r.height]);
    return {
        panel: panel ? "." + String(panel.className).trim().split(/\\s+/)[0] : null,
        scrolled: Math.round(panel ? panel.scrollTop : scrollY),
        top: Math.round(top), bottom: Math.round(bottom),
        canvasTop: Math.round(cr.top), canvasBottom: Math.round(cr.bottom),
        rows: d.rowTops.length, totalH: d.totalH, hits,
        dpr: devicePixelRatio, iw: innerWidth,
    };
})()`;

// Scroll the list a fraction of its way: its panel if it has one, else the
// window, to the point where that fraction of the list has gone by above
// the bottom of the view (at 1 the list's last row sits at the bottom).
const SCROLL = (frac) => `(() => {
    const root = document.querySelector(".refract-eg-root[data-refract-eg='image']");
    const rr = root.getBoundingClientRect();
    for (let e = root.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
        if (/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1) {
            const er = e.getBoundingClientRect();
            const listTop = rr.top - er.top + e.scrollTop;
            e.scrollTop = Math.max(0, Math.round(listTop + (rr.height - e.clientHeight) * ${frac}));
            return true;
        }
    }
    const listTop = rr.top + scrollY;
    window.scrollTo(0, Math.max(0, Math.round(listTop + (rr.height - innerHeight) * ${frac})));
    return true;
})()`;

// How much a box of the screenshot varies: the largest standard deviation
// of its three colours. A drawn card (picture, glass, words) varies a lot;
// the page's own background behind a canvas that is not there does not.
function spreadIn(png, scale, [x, y, w, h]) {
    const x0 = Math.max(0, Math.floor((x + w * 0.1) * scale)), x1 = Math.min(png.w, Math.floor((x + w * 0.9) * scale));
    const y0 = Math.max(0, Math.floor((y + h * 0.1) * scale)), y1 = Math.min(png.h, Math.floor((y + h * 0.9) * scale));
    const sum = [0, 0, 0], sq = [0, 0, 0];
    let n = 0;
    for (let yy = y0; yy < y1; yy += 2) {
        for (let xx = x0; xx < x1; xx += 2) {
            const i = (yy * png.w + xx) * png.ch;
            for (let k = 0; k < 3; k++) {
                sum[k] += png.data[i + k];
                sq[k] += png.data[i + k] * png.data[i + k];
            }
            n++;
        }
    }
    if (!n) return 0;
    return Math.max(...sq.map((s, k) => Math.sqrt(Math.max(0, s / n - (sum[k] / n) ** 2))));
}

// Below this a card's box is taken as not drawn (see spreadIn).
const DRAWN_SPREAD = 12;

export const galleryScroll = {
    id: "gallery/picture-list-scrolls",
    title: "the gallery page draws every row of its pictures, wherever the list scrolls",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await ctx.goto(`/galleries/${ctx.ids.galleryLong}`);
        await ctx.waitFor(`(() => { const s = ${STATE}; return !!s && s.hits.length > 0; })()`, 15000, "the gallery's picture list and its card targets");
        await ctx.settle();
        const first = await ctx.ev(STATE);
        if (first.rows < 4) throw fail(`the long gallery shows only ${first.rows} rows; it needs more than a screen's worth to test scrolling`);
        // No scrolling back afterwards: a failure's screenshot is taken
        // after the check ends, and should show the list as it failed. The
        // next check goes to its own page.
        const seen = [];
        for (const frac of [0.5, 1]) {
            await ctx.ev(SCROLL(frac));
            await ctx.frames(3);
            await ctx.settle(300, 2000);
            await ctx.frames(2);
            const s = await ctx.ev(STATE);
            const where = `scrolled ${frac === 1 ? "to the end" : "half way"} (${s.scrolled} px${s.panel ? ` in ${s.panel}` : ""})`;
            if (s.scrolled <= 0) throw fail(`the list did not scroll: ${where}`);
            // The canvas must cover all of the list that can be seen.
            if (s.canvasTop > s.top + 1 || s.canvasBottom < s.bottom - 1) {
                throw fail(`${where}: the list shows from y ${s.top} to ${s.bottom}, but its canvas covers only ${s.canvasTop} to ${s.canvasBottom}, so ${Math.max(0, s.bottom - Math.max(s.canvasBottom, s.top))} px of it is not drawn`);
            }
            // Every row in view has its cards' click targets, down to the
            // bottom of what can be seen.
            if (!s.hits.length) throw fail(`${where}: no card has a click target in the ${s.bottom - s.top} px of the list in view`);
            const low = Math.max(...s.hits.map((h) => h[1] + h[3]));
            const tall = Math.max(...s.hits.map((h) => h[3]));
            if (low < s.bottom - tall - 60) throw fail(`${where}: the last card with a click target ends at y ${Math.round(low)}, but the list can be seen down to ${s.bottom}`);
            // And the cards in view are drawn: none of their boxes is
            // the page's flat background.
            const png = decodePng(await ctx.page.png());
            const scale = png.w / s.iw;
            const whole = s.hits.filter((h) => h[1] >= s.top && h[1] + h[3] <= s.bottom);
            if (!whole.length) throw fail(`${where}: no card is wholly in view to look at`);
            const blank = whole.filter((h) => spreadIn(png, scale, h) < DRAWN_SPREAD);
            if (blank.length) {
                const h = blank[0];
                throw fail(`${where}: ${blank.length} of the ${whole.length} cards in view are not drawn (the first at ${Math.round(h[0])},${Math.round(h[1])}, ${Math.round(h[2])}x${Math.round(h[3])}, varies by only ${spreadIn(png, scale, h).toFixed(1)})`);
            }
            const least = Math.min(...whole.map((h) => spreadIn(png, scale, h)));
            seen.push(`${where}: ${whole.length} cards in view all drawn (the plainest varies by ${least.toFixed(0)}), canvas ${s.canvasTop} to ${s.canvasBottom} over the list's ${s.top} to ${s.bottom}`);
        }
        return `${first.rows} rows; ${seen.join("; ")}`;
    },
};

// The card customiser's "Image card" title switch (forum report 239: "how
// do I get rid of the file names on image cards"). Hidden, an image card is
// drawn without its title row, on Refract's canvas list and on Stash's own
// cards alike, and the setting is stored on the server like every other.
const KEY = "refract.imHideTitle";
const CLS = "refract-im-hide-title";

// The first image card's height on the canvas list, read off its click
// target, which is the card's own box.
const CARD_H = `(() => {
    const root = document.querySelector(".refract-eg-root[data-refract-eg='image']");
    const a = root && Array.from(root.querySelectorAll("a.refract-eg-hit")).find((e) => e.getBoundingClientRect().height > 0);
    return a ? Math.round(a.getBoundingClientRect().height * 10) / 10 : null;
})()`;

const segBtn = (wrap, label) => `(() => Array.from(document.querySelectorAll(${JSON.stringify(wrap + " button")})).find((b) => b.textContent.trim() === ${JSON.stringify(label)}) || null)()`;

// Measured once the page has stopped moving: the customiser's preview card
// sits above the switch and grows as its picture and its style load, so a
// position read straight after the scroll can be a card's height stale.
async function press(ctx, expr, what) {
    const c = await ctx.ev(`(() => { const b = ${expr}; if (!b) return null; const r = b.getBoundingClientRect();
      if (r.top < 80 || r.bottom > innerHeight - 140) b.scrollIntoView({ block: "center" }); return true; })()`);
    if (!c) throw fail(`no ${what} to press`);
    await ctx.settle();
    const p = await ctx.waitFor(`(() => { const b = ${expr}; const r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const e = document.elementFromPoint(x, y); return e && (e === b || b.contains(e)) ? { x, y } : null; })()`, 3000, `${what} clear to press`);
    if (ctx.vp === "phone") await ctx.page.tap(p.x, p.y);
    else await ctx.page.click(p.x, p.y);
}

async function canvasCardH(ctx, what, where = `/galleries/${ctx.ids.galleryLong}`) {
    await ctx.goto(where);
    await ctx.waitFor(`${CARD_H} !== null`, 15000, `the picture list on ${where} ${what}`);
    await ctx.settle();
    return ctx.ev(CARD_H);
}

export const imageTitle = {
    id: "gallery/image-title-switch",
    title: "the Image card title switch takes the title row off image cards, canvas and Stash's own",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const reset = { [KEY]: null, "refract.webglEntityGrids": null };
        await ctx.goto("/settings?tab=interface");
        await ctx.settings(reset);
        try {
            const shown = await canvasCardH(ctx, "with titles");
            // Through the panel, as a user would.
            await ctx.goto("/settings?tab=interface");
            await ctx.waitFor(`(() => { ${JS.visible}; return __laid(document.querySelector("#plugin-refract-image-title")); })()`, 15000, "the Image card title setting in the card customiser");
            await ctx.settle();
            const before = await ctx.ev(`((b) => b && b.getAttribute("aria-pressed"))(${segBtn("#plugin-refract-image-title", "Shown")})`);
            if (before !== "true") throw fail(`with nothing stored the switch says ${before === "false" ? "Hidden" : "nothing"}, not Shown`);
            await press(ctx, segBtn("#plugin-refract-image-title", "Hidden"), "Hidden button for image card titles");
            await ctx.waitFor(`document.body.classList.contains(${JSON.stringify(CLS)})`, 3000, `body.${CLS} after a press on Hidden`);
            const t0 = Date.now();
            let server = {};
            while (Date.now() - t0 < ctx.t(6000)) {
                server = await ctx.stash.refract();
                if (server[KEY] === "1") break;
                await ctx.sleep(150);
            }
            if (server[KEY] !== "1") throw fail(`the server holds ${KEY}=${JSON.stringify(server[KEY] ?? null)}, not "1"`);

            // The canvas list: each card shorter by its title's line and margin.
            const hidden = await canvasCardH(ctx, "without titles");
            const lost = shown - hidden;
            if (!(lost >= 12 && lost <= 60)) throw fail(`an image card is ${shown} px tall with its title and ${hidden} px without it; it should lose one title row (12 to 60 px), not ${lost.toFixed(1)}`);
            // A live flip back re-lays the list without a reload.
            await ctx.ev(`(document.body.classList.remove(${JSON.stringify(CLS)}), true)`);
            const back = await ctx.waitFor(`(() => { const h = ${CARD_H}; return h !== null && Math.abs(h - ${shown}) < 1; })()`, 3000, "the list to take its titles back").catch(() => false);
            if (!back) throw fail(`with the class taken off on the page the card stayed ${await ctx.ev(CARD_H)} px, not back to ${shown}`);

            // Stash's own image cards, where Refract's lists are switched off.
            await ctx.settings({ "refract.webglEntityGrids": "0" });
            await ctx.goto(`/galleries/${ctx.ids.galleryLong}`);
            await ctx.waitFor(`(() => { ${JS.visible}; return document.body.classList.contains(${JSON.stringify(CLS)}) && __laid(document.querySelector(".image-card")); })()`, 15000, "Stash's own image cards, with the title switch Hidden");
            const dom = await ctx.ev(`(() => { const t = Array.from(document.querySelectorAll(".image-card .card-section-title")); return { n: t.length, shown: t.filter((e) => getComputedStyle(e).display !== "none").length }; })()`);
            if (!dom.n) throw fail("Stash's image cards have no .card-section-title to hide; the selector no longer matches");
            if (dom.shown) throw fail(`${dom.shown} of ${dom.n} titles on Stash's own image cards are still shown`);
            return `canvas card ${shown} px with its title, ${hidden} px without (${lost.toFixed(1)} px, one title row); back to ${shown} on a live flip; the server holds ${KEY}="1"; all ${dom.n} titles hidden on Stash's own cards`;
        } finally {
            await ctx.settings(reset);
        }
    },
};

// The same switch on the Images list, the other page drawn by the image
// canvas: the setting is read by the list, not by the gallery page.
export const imageTitleList = {
    id: "gallery/image-title-images-list",
    title: "the Image card title switch takes the title row off the Images list's cards too",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const reset = { [KEY]: null, "refract.webglEntityGrids": null };
        await ctx.goto("/");
        await ctx.settings(reset);
        try {
            const shown = await canvasCardH(ctx, "with titles", "/images");
            await ctx.settings({ [KEY]: "1" });
            const hidden = await canvasCardH(ctx, "without titles", "/images");
            const lost = shown - hidden;
            if (!(lost >= 12 && lost <= 60)) throw fail(`an Images list card is ${shown} px tall with its title and ${hidden} px without it; it should lose one title row (12 to 60 px), not ${lost.toFixed(1)}`);
            if (!(await ctx.ev(`document.body.classList.contains(${JSON.stringify(CLS)})`))) throw fail(`the stored setting did not put ${CLS} on the body`);
            return `Images list card ${shown} px with its title, ${hidden} px without (${lost.toFixed(1)} px)`;
        } finally {
            await ctx.settings(reset);
        }
    },
};

export default [galleryScroll, imageTitle, imageTitleList];
