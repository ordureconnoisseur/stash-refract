// Group covers by shape (1.30.1, the owner's "option D, Automatic"): a
// list of groups whose covers are mostly landscape gets wide 16:9 boxes,
// any other list tall 2:3 ones (a tie goes tall), groups with Stash's own
// film picture left out of the count. A cover close to its box's shape
// fills it, cropped as before; any other is drawn whole over a blurred,
// darkened copy of itself. The shape is settled before the grid's first
// measure and never changes on that page, so nothing moves when the covers
// come in. grid-entities/src/coverShape.ts, plate.ts (drawWhole).
//
// Every check makes its own new groups with covers drawn here by ffmpeg
// (each with this run's mark in its bytes, so no two runs or groups share a
// picture file), lists them by a name only they have, and removes them at
// the end. No existing item's picture is touched.
import fs from "node:fs";
import path from "node:path";
import { fail } from "../harness.mjs";
import { decodePng } from "../../lib/png.mjs";
import { run } from "../../lib/proc.mjs";
import { SFW, BLACKOUT, withStorage } from "./picplugins.mjs";

// ── covers ─────────────────────────────────────────────────────────────

// RGB of the cover designs below.
const GREEN = [0x20, 0xc0, 0x40];
const RED = [0xe0, 0x20, 0x20];
const BLUE = [0x20, 0x40, 0xe0];
const hex = (c) => "0x" + c.map((v) => v.toString(16).padStart(2, "0")).join("");

// What each cover looks like. A plain cover is one colour with a darker
// box in it. A banded cover is green with a white grid on it (edges for a
// blur to show on) and a solid red band at one end and a blue one at the
// other: across a landscape one, top to bottom on a poster. Drawn whole,
// both bands show; cropped to a box of the other shape, they are cut off.
const PALETTE = ["0x8a5a3c", "0x3c6e8a", "0x7a3c8a", "0x8a7a3c", "0x3c8a5a", "0x5a3c8a"];
function design(kind, w, h, k) {
    if (kind === "plain") {
        const c = PALETTE[k % PALETTE.length];
        return `color=c=${c}:s=${w}x${h},drawbox=x=${Math.round(w * 0.3)}:y=${Math.round(h * 0.3)}:w=${Math.round(w * 0.4)}:h=${Math.round(h * 0.4)}:color=0x202020:t=fill`;
    }
    const landscape = w >= h;
    // the picture's middle is the middle of a cell, clear of the lines
    const step = 2 * Math.round(Math.min(w, h) / 9);
    const t = Math.max(4, Math.round(step / 14));
    const off = (n) => (((n - step) / 2) % step + step) % step;
    const grid = `drawgrid=x=${off(w)}:y=${off(h)}:w=${step}:h=${step}:t=${t}:c=white`;
    const band = landscape ? Math.round(w * 0.12) : Math.round(h * 0.12);
    const ends = landscape
        ? `drawbox=x=0:y=0:w=${band}:h=${h}:color=${hex(RED)}:t=fill,drawbox=x=${w - band}:y=0:w=${band}:h=${h}:color=${hex(BLUE)}:t=fill`
        : `drawbox=x=0:y=0:w=${w}:h=${band}:color=${hex(RED)}:t=fill,drawbox=x=0:y=${h - band}:w=${w}:h=${band}:color=${hex(BLUE)}:t=fill`;
    return `color=c=${hex(GREEN)}:s=${w}x${h},${grid},${ends}`;
}

const LAND = [1280, 720], FOUR3 = [960, 720], SQUARE = [600, 600], POSTER = [400, 600], DVD = [500, 710];

// Makes groups named `${token} 01` on, one per entry of `list`: null for a
// group with no picture (Stash shows its film icon), else [size, kind].
// Returns the ids in name order.
async function makeGroups(ctx, made, token, list) {
    const dir = path.join(ctx.stash.dir, "groupcovers-media");
    fs.mkdirSync(dir, { recursive: true });
    const ids = [];
    for (let k = 0; k < list.length; k++) {
        const name = `${token} ${String(k + 1).padStart(2, "0")}`;
        const input = { name };
        if (list[k]) {
            const [[w, h], kind = "plain"] = list[k];
            const f = path.join(dir, `${token}-${k}.jpg`);
            await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", design(kind, w, h, k), "-frames:v", "1", "-q:v", "2", f]);
            // A JPEG ends at its end marker; what follows is never read.
            const bytes = Buffer.concat([fs.readFileSync(f), Buffer.from(`refract-smoke ${token} ${k} ${process.pid} ${Date.now()}`)]);
            fs.rmSync(f, { force: true });
            input.front_image = "data:image/jpeg;base64," + bytes.toString("base64");
        }
        const id = (await ctx.stash.gql(`mutation($i: GroupCreateInput!) { groupCreate(input: $i) { id } }`, { i: input })).groupCreate.id;
        made.push(id);
        ids.push(id);
    }
    return ids;
}

async function removeGroups(ctx, made) {
    if (made.length) await ctx.stash.gql(`mutation($ids: [ID!]!) { groupsDestroy(ids: $ids) }`, { ids: made }).catch(() => {});
}

// A name no other group has, short enough to sit on one line of a phone's
// card: a letter for the list, then this run, browser and viewport.
const tokenFor = (ctx, letter) => `Gc${letter}${ctx.kind[0]}${ctx.vp[0]}${((process.pid * 1000 + (Date.now() % 1000)) % 46656).toString(36)}`;

// ── the list on screen ─────────────────────────────────────────────────

const DIAG = `(() => {
  const g = window.__refractEntityGrid && window.__refractEntityGrid.group;
  if (!g || !g.headerW) return null;
  return { iw: innerWidth, headerW: g.headerW, headerH: g.headerH, cardW: g.cardW, cols: g.cols, totalH: g.totalH, live: g.liveCards, pics: g.picturesShown, rows: (g.rowTops || []).length, shape: g.shape || null };
})()`;

// Opens the list of the groups named `token`, waits for its `n` cards (as
// rows: a phone may not mount the cards below the screen) and the
// pictures of those mounted, and gives the pointer a place off the cards.
//
// Refract's memory of covers is emptied first, so the list decides from
// its own covers as on a browser's first visit. Otherwise, when its covers
// answer after the canvas has started, it would take the shape the covers
// of earlier checks left (coverShape.ts, `lean`), which depends on timing.
// How a list's shape was arrived at when its covers answered too late to
// decide it (coverShape.ts): a guess, which it then keeps.
const GUESSED = ["partial", "seen", "default"];

// Opens a list, again if it had to guess its shape: a check of what the
// covers decide needs a visit on which they did. `tries` 1 takes it as it is.
async function openList(ctx, token, n, tries = 4) {
    for (let k = 1; ; k++) {
        await ctx.ev(`(localStorage.removeItem("refract-group-covers"), true)`).catch(() => {});
        await ctx.goto(`/groups?sortby=name&sortdir=asc&q=${encodeURIComponent(token)}`);
        await ctx.page.mouse("move", 2, 2);
        await ctx.waitFor(`(() => { const g = ${DIAG}; return !!g && g.cols > 0 && g.rows === Math.ceil(${n} / g.cols) && g.live > 0 && g.pics >= g.live; })()`, 20000, `the ${n} groups named ${token} with their pictures`);
        await ctx.settle(300, 2500);
        await ctx.frames(3);
        const d = await ctx.ev(DIAG);
        if (k >= tries || !d.shape || !GUESSED.includes(d.shape.how)) return d;
    }
}

// A card's picture box on screen: its click target, inset by the card's
// own margin (the same on every side, moving.mjs).
const BOX = (id) => `(() => {
  const g = window.__refractEntityGrid && window.__refractEntityGrid.group;
  const a = document.querySelector('a.refract-eg-hit[href$="/groups/${id}"]');
  if (!g || !a) return null;
  const r = a.getBoundingClientRect();
  const off = (r.width - g.headerW) / 2;
  return { x: r.x + off, y: r.y + off, w: g.headerW, h: g.headerH, iw: innerWidth, card: [r.width, r.height] };
})()`;

const ratioOf = (d) => d.headerH / d.headerW;
const WIDE = 9 / 16, TALL = 3 / 2;
const near = (v, want, tol = 0.015) => Math.abs(v - want) / want < tol;
const shapeName = (d) => (near(ratioOf(d), WIDE) ? "wide 16:9" : near(ratioOf(d), TALL) ? "tall 2:3" : `${d.headerW.toFixed(0)}x${d.headerH.toFixed(0)}`);
const dims = (d) => `${d.headerW.toFixed(1)}x${d.headerH.toFixed(1)}, ${d.cols} a row`;

// The mean colour of a square of side 2r about (x, y), in page pixels.
function colourAt(png, k, x, y, r = 3) {
    const x0 = Math.max(0, Math.round((x - r) * k)), x1 = Math.min(png.w, Math.round((x + r) * k));
    const y0 = Math.max(0, Math.round((y - r) * k)), y1 = Math.min(png.h, Math.round((y + r) * k));
    const sum = [0, 0, 0];
    let n = 0;
    for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
            const i = (yy * png.w + xx) * png.ch;
            for (let c = 0; c < 3; c++) sum[c] += png.data[i + c];
            n++;
        }
    }
    return sum.map((v) => Math.round(v / Math.max(1, n)));
}
const rgb = (c) => `rgb(${c.join(", ")})`;
const isRed = (c) => c[0] > 140 && c[1] < 110 && c[0] - c[2] > 70;
const isBlue = (c) => c[2] > 140 && c[0] < 110 && c[2] - c[0] > 70;
const isGreen = (c) => c[1] > 120 && c[1] - c[0] > 60 && c[1] - c[2] > 40;

// Fine detail in a part of the screen (picplugins.mjs): the 98th
// percentile of the brightness step between neighbouring CSS pixels.
function detail(png, k, x, y, w, h) {
    const x0 = Math.max(0, Math.round(x * k)), x1 = Math.min(png.w - 1, Math.round((x + w) * k));
    const y0 = Math.max(0, Math.round(y * k)), y1 = Math.min(png.h - 1, Math.round((y + h) * k));
    const lum = (xx, yy) => { const i = (yy * png.w + xx) * png.ch; return 0.299 * png.data[i] + 0.587 * png.data[i + 1] + 0.114 * png.data[i + 2]; };
    const d = Math.max(1, Math.round(k));
    const steps = [];
    for (let yy = y0; yy + d < y1; yy += d) for (let xx = x0; xx + d < x1; xx += d) {
        const l = lum(xx, yy);
        steps.push(Math.abs(l - lum(xx + d, yy)) + Math.abs(l - lum(xx, yy + d)));
    }
    if (!steps.length) return 0;
    steps.sort((a, b) => a - b);
    return steps[Math.floor(steps.length * 0.98)];
}

// Where to look on a banded cover in box `b`, drawn whole: its picture
// `pic` [x, y, w, h], its two bands, its middle, and a point of the
// backdrop on each side of it (halfway between the picture and the box's
// edge). The cover's own aspect is `ar`.
function whole(b, ar) {
    const boxAr = b.w / b.h;
    let pic;
    if (ar > boxAr) {
        const ph = b.w / ar;
        pic = [b.x, b.y + (b.h - ph) / 2, b.w, ph];
    } else {
        const pw = b.h * ar;
        pic = [b.x + (b.w - pw) / 2, b.y, pw, b.h];
    }
    const [px, py, pw, ph] = pic;
    const landscape = ar >= 1;
    const mid = [px + pw / 2, py + ph / 2];
    return {
        pic,
        first: landscape ? [px + pw * 0.05, mid[1]] : [mid[0], py + ph * 0.05],
        last: landscape ? [px + pw * 0.95, mid[1]] : [mid[0], py + ph * 0.95],
        mid,
        backdrop: landscape
            ? [[b.x + b.w / 2, b.y + (py - b.y) / 2], [b.x + b.w / 2, py + ph + (b.y + b.h - py - ph) / 2]]
            : [[b.x + (px - b.x) / 2, b.y + b.h / 2], [px + pw + (b.x + b.w - px - pw) / 2, b.y + b.h / 2]],
    };
}

// The banded cover in box `b` read off a screenshot.
async function readWhole(ctx, b, ar) {
    const png = decodePng(await ctx.page.png());
    const k = png.w / b.iw;
    const at = whole(b, ar);
    return {
        at,
        png,
        k,
        first: colourAt(png, k, ...at.first),
        last: colourAt(png, k, ...at.last),
        mid: colourAt(png, k, ...at.mid),
        backdrop: at.backdrop.map((p) => colourAt(png, k, ...p)),
    };
}

// A backdrop is the cover's own colour, darker than the cover: green over
// red and blue, its green at most 80% of the cover's middle (the copy is
// darkened to 55%), and not the box's bare #0b0b0b.
const isBackdrop = (c, mid) => c[1] >= 40 && c[1] <= mid[1] * 0.8 && c[1] - c[0] >= 20 && c[1] - c[2] >= 10;

// Checks a banded cover is drawn whole over its backdrop, or says what is
// wrong.
function wholeProblem(r, what) {
    const bands = r.at.pic[2] > r.at.pic[3] ? ["left", "right"] : ["top", "bottom"];
    if (!isGreen(r.mid)) return `${what}: the middle of the cover is not its green (${rgb(r.mid)})`;
    if (!isRed(r.first)) return `${what}: the red band at the cover's ${bands[0]} edge is not on screen (${rgb(r.first)} there): the cover is cropped`;
    if (!isBlue(r.last)) return `${what}: the blue band at the cover's ${bands[1]} edge is not on screen (${rgb(r.last)} there): the cover is cropped`;
    for (const c of r.backdrop) {
        if (!isBackdrop(c, r.mid)) return `${what}: beside the cover the box shows ${rgb(c)}, not a darkened copy of the cover (green at most 80% of its middle's ${r.mid[1]}, over red and blue)`;
    }
    return null;
}
const wholeSaid = (r) => `bands ${rgb(r.first)} and ${rgb(r.last)} at its ends, backdrop ${r.backdrop.map(rgb).join(" and ")} against its middle's ${rgb(r.mid)}`;

// ── wide boxes for a list of landscape covers ──────────────────────────

export const wideForLandscape = {
    id: "groups/covers-wide-for-landscape",
    title: "a list of groups whose covers are mostly landscape gets wide 16:9 boxes, every card the same, as wide as the scene grid's cards",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const made = [];
        try {
            // seven landscape (a 4:3 and a square among them), two posters,
            // two with Stash's picture
            const token = tokenFor(ctx, "W");
            await makeGroups(ctx, made, token, [[LAND], [LAND], [POSTER], [LAND], null, [FOUR3], [LAND], [SQUARE], [POSTER], [LAND], null]);
            const d = await openList(ctx, token, 11);
            if (!near(ratioOf(d), WIDE)) throw fail(`seven landscape covers of nine got ${shapeName(d)} boxes (${dims(d)}), not wide 16:9`);
            const boxes = (await Promise.all(made.map((id) => ctx.ev(BOX(id))))).filter(Boolean);
            if (boxes.length < 4) throw fail(`only ${boxes.length} of the 11 cards are on the list`);
            const widths = new Set(boxes.map((b) => b.card[0].toFixed(1)));
            if (widths.size !== 1) throw fail(`the cards are not all one width: ${[...widths].join(", ")}`);
            let scenes = "";
            if (ctx.vp === "desktop") {
                // A wide group card takes the scene grid's width at the same
                // zoom (Stash's own scene card sizes).
                await ctx.goto("/scenes");
                await ctx.waitFor(`(() => { const g = window.__refractSceneGrid; return !!g && g.cardW > 0 && g.liveCards > 0; })()`, 20000, "the scene grid");
                const s = await ctx.ev(`window.__refractSceneGrid.cardW`);
                if (Math.abs(s - d.cardW) > 1) throw fail(`the wide group cards are ${d.cardW.toFixed(1)} wide and the scene grid's ${s.toFixed(1)} at the same zoom`);
                scenes = `, cards ${d.cardW.toFixed(1)} wide as the scene grid's`;
            }
            return `wide 16:9 boxes, ${dims(d)}${scenes}${d.shape ? ` (decided by ${d.shape.how}: ${d.shape.land} landscape, ${d.shape.poster} tall)` : ""}`;
        } finally {
            await ctx.goto("/");
            await removeGroups(ctx, made);
        }
    },
};

// ── tall boxes for a list of posters ───────────────────────────────────

export const tallForPosters = {
    id: "groups/covers-tall-for-posters",
    title: "each list of groups takes its boxes from its own covers: mostly posters is tall 2:3 even after a wide list and with Stash's film pictures that would tip it, a tie is tall, and the landscape list is wide again after",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const made = [];
        try {
            const w = tokenFor(ctx, "L");
            await makeGroups(ctx, made, w, [[LAND], [LAND], [POSTER], [LAND], [LAND]]);
            // four posters and three landscape (one a square): tall, and the
            // two film pictures, landscape themselves, would make it wide
            // were they counted
            const p = tokenFor(ctx, "P");
            await makeGroups(ctx, made, p, [[POSTER], [LAND], null, [DVD], [SQUARE], [POSTER], null, [LAND], [POSTER]]);
            const t = tokenFor(ctx, "T");
            await makeGroups(ctx, made, t, [[LAND], [POSTER], [POSTER], [LAND], [FOUR3], [DVD]]);
            const said = [];
            const dw = await openList(ctx, w, 5);
            if (!near(ratioOf(dw), WIDE)) throw fail(`a list of four landscape covers and a poster got ${shapeName(dw)} boxes, not wide 16:9`);
            said.push(`landscape list wide (${dims(dw)})`);
            const dp = await openList(ctx, p, 9);
            if (!near(ratioOf(dp), TALL)) throw fail(`four posters and three landscape covers (with two of Stash's film pictures not counted) got ${shapeName(dp)} boxes, not tall 2:3${dp.shape ? ` (${JSON.stringify(dp.shape)})` : ""}`);
            said.push(`posters tall (${dims(dp)})`);
            const dt = await openList(ctx, t, 6);
            if (!near(ratioOf(dt), TALL)) throw fail(`three landscape covers and three posters got ${shapeName(dt)} boxes: a tie goes tall`);
            said.push("a tie tall");
            const again = await openList(ctx, w, 5);
            if (!near(ratioOf(again), WIDE)) throw fail(`the landscape list opened again got ${shapeName(again)} boxes, not wide 16:9 as before`);
            said.push("the landscape list wide again");
            return said.join("; ");
        } finally {
            await ctx.goto("/");
            await removeGroups(ctx, made);
        }
    },
};

// ── a cover of the other shape is drawn whole ──────────────────────────

export const drawnWhole = {
    id: "groups/covers-drawn-whole",
    title: "a cover whose shape is far from its box's is drawn whole, not cropped, over a blurred and darkened copy of itself: a landscape cover among posters, a poster among landscape covers, and the same in lite mode",
    vp: ["desktop"],
    timeout: 180000,
    async run(ctx) {
        const made = [];
        let lite = false;
        try {
            const p = tokenFor(ctx, "P");
            const [, , pLand] = await makeGroups(ctx, made, p, [[POSTER], [DVD], [LAND, "bands"], [POSTER], [POSTER]]);
            const w = tokenFor(ctx, "W");
            const [, wPost] = await makeGroups(ctx, made, w, [[LAND], [POSTER, "bands"], [LAND], [LAND], [LAND]]);
            const said = [];
            const look = async (token, n, id, ar, what) => {
                await openList(ctx, token, n);
                const b = await ctx.ev(BOX(id));
                if (!b) throw fail(`${what}: its card is not on the list`);
                const r = await readWhole(ctx, b, ar);
                const bad = wholeProblem(r, what);
                if (bad) throw fail(bad);
                return r;
            };
            const a = await look(p, 5, pLand, 16 / 9, "a landscape cover in a list of posters");
            said.push(`landscape among posters: ${wholeSaid(a)}`);
            const b = await look(w, 5, wPost, 2 / 3, "a poster in a list of landscape covers");
            said.push(`poster among landscape: ${wholeSaid(b)}`);

            await ctx.settings({ "refract.liteMode": "1" });
            lite = true;
            await ctx.goto("/groups");
            await ctx.waitFor(`document.body.classList.contains("refract-lite")`, 5000, "body.refract-lite");
            const c = await look(p, 5, pLand, 16 / 9, "lite mode, a landscape cover in a list of posters");
            const d = await look(w, 5, wPost, 2 / 3, "lite mode, a poster in a list of landscape covers");
            said.push(`lite: both whole, backdrops ${rgb(c.backdrop[0])} and ${rgb(d.backdrop[0])}`);
            return said.join("; ");
        } finally {
            if (lite) await ctx.settings({ "refract.liteMode": null });
            await ctx.goto("/");
            await removeGroups(ctx, made);
        }
    },
};

// ── nothing moves when the covers come in ──────────────────────────────

// From the page's start, every frame once the group grid's root is on the
// page: the root's height, and once cards are up, the grid's box, its
// first card's place and size, and how many pictures are in.
const RECORDER = `(() => {
  if (!/\\/groups/.test(location.pathname)) return;
  const out = (window.__gcFrames = []);
  const t0 = performance.now();
  const f = () => {
    const root = document.querySelector('.refract-eg-root[data-refract-eg="group"]');
    if (root) {
      const g = window.__refractEntityGrid && window.__refractEntityGrid.group;
      const live = g ? g.liveCards : 0;
      const e = { t: Math.round(performance.now() - t0), rootH: Math.round(root.getBoundingClientRect().height), live };
      if (g && g.headerW > 0 && live > 0) {
        const a = document.querySelector(".refract-eg-hits .refract-eg-hit");
        const r = a && a.getBoundingClientRect();
        Object.assign(e, { hw: +g.headerW.toFixed(2), hh: +g.headerH.toFixed(2), total: Math.round(g.totalH), card: r ? [+r.x.toFixed(1), +r.y.toFixed(1), +r.width.toFixed(1), +r.height.toFixed(1)] : null, pics: g.picturesShown });
      }
      out.push(e);
    }
    if (out.length < 900 && performance.now() - t0 < 20000) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
})();`;

export const noJump = {
    id: "groups/covers-no-jump",
    title: "a list of groups whose covers this browser has never seen is wide from its first frame, and no card moves or changes size as the covers come in",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const made = [];
        const stop = await ctx.page.preload(RECORDER);
        try {
            // Covers that answer after the canvas is ready come too late to
            // decide: the list then takes its best guess and keeps it, so
            // no card moves (coverShape.ts). On a busy machine that is an
            // ordinary visit, so a list is judged for being wide only when
            // its covers did decide, and another is opened when they did
            // not. Four late in a row is a list that never waits for them.
            const late = [];
            while (late.length < 4) {
                const token = tokenFor(ctx, "J" + late.length);
                await makeGroups(ctx, made, token, [[LAND], [POSTER], [LAND], [LAND], [FOUR3], [LAND], [POSTER], [LAND]]);
                const d = await openList(ctx, token, 8, 1);
                await ctx.sleep(ctx.t(500));
                const all = await ctx.ev(`window.__gcFrames || []`);
                const frames = all.filter((f) => f.hw);
                if (!frames.length) throw fail(`no frame of the group grid with cards up was recorded (${all.length} frames of its root)`);
                const first = frames[0];
                const how = d.shape && d.shape.how;
                const same = (f) => f.hw === first.hw && f.hh === first.hh && f.total === first.total && f.rootH === first.rootH && (!f.card || !first.card || f.card.every((v, i) => Math.abs(v - first.card[i]) < 0.6));
                const moved = all.slice(all.indexOf(first)).find((f) => !same(f));
                if (moved) throw fail(`the list changed after its first frame with cards (shape decided by ${how}): ${JSON.stringify(first)} then at ${moved.t} ms ${JSON.stringify(moved)}`);
                if (GUESSED.includes(how)) {
                    late.push(`${how} after ${d.shape.waited} ms, ${shapeName(d)}`);
                    continue;
                }
                if (!near(first.hh / first.hw, WIDE)) throw fail(`six landscape covers of eight: the first frame with cards has ${first.hw}x${first.hh} boxes, not wide 16:9 (and ${shapeName(d)} once the covers were in; decided by ${how})`);
                const last = frames[frames.length - 1];
                if (last.pics < 8) throw fail(`the recording ended before the covers were in (${last.pics} of 8 shown at ${last.t} ms)`);
                const allIn = frames.find((f) => f.pics >= 8);
                // Before the cards, the root is measured on the run's guess:
                // say when the page below it moved (a guess that was wrong).
                const before = [...new Set(all.slice(0, all.indexOf(first)).map((f) => f.rootH))];
                const guess = before.length && before.some((h) => h !== first.rootH) ? `; before the cards the root was ${before.join(", ")} px high` : "";
                const missed = late.length ? `; ${late.length} list(s) before it drew on a guess, their covers late, and did not move either (${late.join("; ")})` : "";
                return `wide from the first frame with cards at ${first.t} ms (${first.pics} of 8 covers in then, all 8 at ${allIn.t} ms), ${frames.length} frames with the same ${first.hw}x${first.hh} boxes, the first card at ${first.card && first.card.slice(0, 2).join(",")} and the grid ${first.rootH} px high${guess}${d.shape ? `; decided by ${d.shape.how} in ${d.shape.waited} ms, the first measure held ${d.shape.held ?? 0} ms past the canvas's start` : ""}${missed}`;
            }
            throw fail(`the covers came too late to decide the shape on four new lists in a row (${late.join("; ")})`);
        } finally {
            await stop().catch(() => {});
            await ctx.goto("/");
            await removeGroups(ctx, made);
        }
    },
};

// ── the backdrop follows SFW Switch and Image Blackout ─────────────────

const press = (id) => `(() => { const b = document.getElementById(${JSON.stringify(id)}); if (!b) return false; b.click(); return true; })()`;

export const backdropFollowsPlugins = {
    id: "groups/covers-backdrop-follows-plugins",
    title: "with SFW Switch on, a cover drawn whole and its backdrop blur together, with Image Blackout on neither shows, and both come back when switched off, without a reload",
    vp: ["desktop"],
    timeout: 180000,
    async run(ctx) {
        const made = [];
        const stops = [await ctx.page.preload(withStorage(SFW)), await ctx.page.preload(BLACKOUT)];
        try {
            await ctx.goto("/");
            await ctx.ev(`(localStorage.setItem("sfw_mode", "false"), sessionStorage.removeItem("__sfwNever"), true)`);
            const p = tokenFor(ctx, "S");
            const [, odd] = await makeGroups(ctx, made, p, [[POSTER], [LAND, "bands"], [DVD], [POSTER]]);
            await openList(ctx, p, 4);
            await ctx.waitFor(`!!document.getElementById("plugin_sfw") && !!document.getElementById("blackout-btn")`, 8000, "the stand-ins' buttons");
            const b = await ctx.ev(BOX(odd));
            if (!b) throw fail("the card with the landscape cover is not on the list");
            // The part of the box from its top to a quarter into the
            // picture: backdrop, the picture's top edge, grid lines.
            const read = async () => {
                await ctx.frames(3);
                const r = await readWhole(ctx, b, 16 / 9);
                const [, py, , ph] = r.at.pic;
                r.edge = detail(r.png, r.k, b.x + 2, b.y + 2, b.w - 4, py - b.y + ph * 0.3);
                r.box = detail(r.png, r.k, b.x + 2, b.y + 2, b.w - 4, b.h - 4);
                return r;
            };
            const before = await read();
            const bad = wholeProblem(before, "before any plugin, the landscape cover among posters");
            if (bad) throw fail(bad);
            if (before.edge < 12) throw fail(`the picture's top edge over its backdrop has too little detail to tell a blur by (${before.edge.toFixed(1)})`);
            const said = [];

            await ctx.ev(press("plugin_sfw"));
            await ctx.sleep(ctx.t(900));
            const sfw = await read();
            const rEdge = sfw.edge / before.edge, rBox = sfw.box / before.box;
            if (rEdge > 0.35 || rBox > 0.35) throw fail(`SFW Switch on, the cover and its backdrop keep ${Math.round(rEdge * 100)}% of the detail across the picture's top edge and ${Math.round(rBox * 100)}% across the box (want 35% or less of ${before.edge.toFixed(1)} and ${before.box.toFixed(1)})`);
            said.push(`SFW on: ${Math.round(rEdge * 100)}% of the edge's detail, ${Math.round(rBox * 100)}% of the box's, backdrop ${sfw.backdrop.map(rgb).join(" and ")}`);
            await ctx.ev(press("plugin_sfw"));
            await ctx.sleep(ctx.t(900));
            const back = await read();
            if (back.edge / before.edge < 0.85) throw fail(`SFW Switch off again, the cover's edge has ${Math.round((back.edge / before.edge) * 100)}% of its detail back (want 85% or more)`);
            const again = wholeProblem(back, "SFW Switch off again");
            if (again) throw fail(again);

            await ctx.ev(press("blackout-btn"));
            await ctx.sleep(ctx.t(900));
            const dark = await read();
            // Nothing of the cover: no green above red and blue anywhere in
            // the box, backdrop included.
            const tinted = [dark.mid, dark.first, dark.last, ...dark.backdrop].filter((c) => c[1] - Math.min(c[0], c[2]) > 18 || isRed(c) || isBlue(c));
            if (tinted.length) throw fail(`Image Blackout on, the box still shows the cover's colours: ${tinted.map(rgb).join(", ")} (middle, bands, backdrop: ${[dark.mid, dark.first, dark.last, ...dark.backdrop].map(rgb).join(", ")})`);
            if (dark.box > 6) throw fail(`Image Blackout on, the box still has the cover's edges (detail ${dark.box.toFixed(1)}, ${before.box.toFixed(1)} before)`);
            said.push(`Blackout on: box ${rgb(dark.mid)} with backdrop ${dark.backdrop.map(rgb).join(" and ")}, detail ${dark.box.toFixed(1)}`);
            await ctx.ev(press("blackout-btn"));
            await ctx.sleep(ctx.t(900));
            const lit = await read();
            const after = wholeProblem(lit, "Image Blackout off again");
            if (after) throw fail(after);
            said.push("both off: whole over its backdrop again");
            return said.join("; ");
        } finally {
            await ctx.ev(`(localStorage.removeItem("sfw_mode"), sessionStorage.removeItem("__sfwNever"), true)`).catch(() => {});
            for (const s of stops) await s().catch(() => {});
            await ctx.goto("/");
            await removeGroups(ctx, made);
        }
    },
};

// ── Stash's own cards ──────────────────────────────────────────────────
// Where Stash's own group cards draw the list (Refract's canvas lists
// switched off, or a browser with no WebGL), the same rule picks their box
// (refract.js, refractDomGroupCovers; forum #266, where a library of
// landscape covers still got tall boxes cropping each to a slice).

const DOMLIST = (n) => `(() => {
  const cards = Array.from(document.querySelectorAll(".group-card"));
  if (cards.length !== ${n} || cards.some((c) => { const i = c.querySelector("img"); return i && !i.complete; })) return null;
  const list = cards[0].parentElement;
  return { wide: list.classList.contains("refract-groups-wide"), cards: cards.map((c) => {
    const h = c.querySelector(".group-card-header") || c.querySelector("img"); const r = h.getBoundingClientRect(); const i = c.querySelector("img");
    return { name: c.textContent.trim().slice(-2), ar: r.width / r.height, whole: c.classList.contains("refract-gc-whole"), fit: i ? getComputedStyle(i).objectFit : null };
  }) };
})()`;

export const stashCards = {
    id: "groups/covers-stash-cards",
    title: "with Refract's canvas lists off, Stash's own group cards take their box from their covers too: wide for a list of mostly landscape covers, tall for posters, and a cover far from its box drawn whole",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const made = [];
        try {
            const wide = tokenFor(ctx, "S");
            const tall = tokenFor(ctx, "P");
            await makeGroups(ctx, made, wide, [[LAND], [LAND], [POSTER], [LAND], null]);
            await makeGroups(ctx, made, tall, [[POSTER], [DVD], [LAND]]);
            await ctx.ev(`(localStorage.setItem("refract.webglEntityGrids", "0"), localStorage.removeItem("refract-group-covers"), true)`);
            const out = [];
            for (const [token, n, wantWide] of [[wide, 5, true], [tall, 3, false]]) {
                await ctx.goto(`/groups?sortby=name&sortdir=asc&q=${encodeURIComponent(token)}`);
                const want = wantWide ? 16 / 9 : 2 / 3;
                const d = await ctx.waitFor(`(() => { const d = ${DOMLIST(n)}; return d && d.wide === ${wantWide} && d.cards[2].whole && d.cards.every((c) => Math.abs(c.ar - ${want}) / ${want} < 0.03) ? d : null; })()`, 15000, `Stash's ${n} group cards named ${token} in ${wantWide ? "wide" : "tall"} boxes`).catch(async () => {
                    throw fail(`${wantWide ? "mostly landscape" : "mostly poster"} covers on Stash's own cards: ${JSON.stringify(await ctx.ev(DOMLIST(n)))}`);
                });
                // the odd one out (a poster among landscape, a landscape
                // among posters) is drawn whole; the rest fill their box
                for (const [k, c] of d.cards.entries()) {
                    const shouldWhole = k === 2;
                    if (c.whole !== shouldWhole) throw fail(`card ${k + 1} of the ${wantWide ? "wide" : "tall"} list is ${c.whole ? "" : "not "}drawn whole (object-fit ${c.fit})`);
                    if (c.whole && c.fit !== "contain") throw fail(`card ${k + 1} is marked whole but drawn ${c.fit}`);
                }
                out.push(`${wantWide ? "wide" : "tall"}: ${d.cards.length} cards ${d.cards[0].ar.toFixed(2)}:1, card 3 whole`);
            }
            return out.join("; ");
        } finally {
            // the canvas lists back on (their default), on a settled page,
            // so no later check finds them off
            await ctx.goto("/");
            for (let k = 0; k < 3; k++) {
                const left = await ctx.ev(`(localStorage.removeItem("refract.webglEntityGrids"), localStorage.getItem("refract.webglEntityGrids"))`).catch(() => "?");
                if (left === null) break;
                await ctx.sleep(300);
            }
            await removeGroups(ctx, made);
        }
    },
};

export default [wideForLandscape, tallForPosters, drawnWhole, noJump, backdropFollowsPlugins, stashCards];
