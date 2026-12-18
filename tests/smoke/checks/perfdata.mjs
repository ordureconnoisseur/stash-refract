// New data for a performer already on the /performers canvas grid (grid/src/
// grid.ts, setPerformers). The heart on a card writes the performer, and
// Stash's cache hands the grid a new list with that performer changed (its
// picture address too: Stash puts the update time on it). That used to
// rebuild the grid and free every texture while no card held one, so every
// picture on the page went dark and was fetched and baked again.
//
// The check makes its own performers, each with its own small picture, lists
// only them, and presses the heart on the second card. Only that card may be
// made again, and only once the pointer has left it; no picture on the page
// may go dark at any point (counted on every display frame from the grid's
// own read-out, not from pixels), and no other picture may be fetched again.
// A second press while the card waits takes the favourite back off (a card
// that waits must not read the performer as it was built). The performers
// are taken away at the end.
import fs from "node:fs";
import path from "node:path";
import { fail } from "../harness.mjs";
import { run } from "../../lib/proc.mjs";

const G = "window.__refractGrid";
const N = 6;
const READY = `(() => { const g = ${G}; return !!g && g.liveCards >= ${N} && g.thumbsDrawn >= g.liveCards
    && (g.picturesShown === undefined || g.picturesShown === g.liveCards); })()`;

// The second card: its performer id from its link, its heart's middle and
// a point on the card away from the heart.
const CARD = `(() => { const hit = document.querySelectorAll(".refract-grid-hits .refract-grid-hit")[1];
  const fav = document.querySelectorAll(".refract-grid-hits .refract-grid-fav")[1];
  if (!hit || !fav) return null;
  const m = /\\/performers\\/(\\d+)/.exec(hit.getAttribute("href") || ""); const r = hit.getBoundingClientRect(), f = fav.getBoundingClientRect();
  return m && r.width > 0 && f.width > 0 ? { id: m[1], x: r.left + r.width / 2, y: r.top + r.height * 0.6, fx: f.left + f.width / 2, fy: f.top + f.height / 2 } : null; })()`;

// Every display frame from here on: the fewest pictures drawn and the most cards on.
const WATCH = `(() => { const w = window.__pdWatch = { min: Infinity, live: 0, frames: 0, on: true };
  const tick = () => { if (!w.on) return; const g = ${G};
    if (g && g.picturesShown !== undefined) { w.min = Math.min(w.min, g.picturesShown); w.live = Math.max(w.live, g.liveCards); }
    w.frames++; requestAnimationFrame(tick); };
  requestAnimationFrame(tick); return true; })()`;

const COUNTS = `({ mounts: ${G}.mounts, rebuilds: ${G}.rebuilds, refreshes: ${G}.refreshes, drawn: ${G}.thumbsDrawn })`;

// N small pictures of flat neutral colours, each carrying this run's mark
// after its end so no two runs share a picture file (every test Stash shares
// one folder of them).
async function makePictures(dir, mark) {
    fs.mkdirSync(dir, { recursive: true });
    const out = [];
    for (let i = 0; i < N; i++) {
        const file = path.join(dir, `p${i}.jpg`);
        const v = (40 + i * 30).toString(16).padStart(2, "0");
        await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", `color=c=0x${v}${v}${v}:s=200x300:d=1`, "-frames:v", "1", file]);
        out.push("data:image/jpeg;base64," + Buffer.concat([fs.readFileSync(file), Buffer.from(`${mark} ${i}`)]).toString("base64"));
    }
    return out;
}

export const performerDataKeepsPictures = {
    id: "performer/new-data-keeps-pictures",
    title: "pressing the heart on a /performers card remakes that card alone, after the pointer leaves it, and no picture goes dark",
    vp: ["desktop"],
    async run(ctx) {
        const mark = `ZZ refract-smoke perfdata ${ctx.kind} ${process.pid} ${Date.now()}`;
        const pics = await makePictures(path.join(ctx.stash.dir, "perfdata-media"), mark);
        const made = [];
        try {
            for (let i = 0; i < N; i++) {
                const d = await ctx.stash.gql(`mutation($i: PerformerCreateInput!) { performerCreate(input: $i) { id } }`,
                    { i: { name: `${mark} ${i}`, image: pics[i] } });
                made.push(d.performerCreate.id);
            }
            await ctx.goto(`/performers?q=${encodeURIComponent(mark)}&sortby=name&sortdir=asc`);
            await ctx.waitFor(READY, 20000, `the performers canvas with all ${N} new performers' pictures drawn`);
            await ctx.page.mouse("move", 5, 5);
            const card = await ctx.waitFor(CARD, 5000, "the second card's target, heart and performer id");
            if (!made.includes(card.id)) throw fail(`the second card is performer ${card.id}, not one this check made`);
            await ctx.frames(5);
            const at = await ctx.ev(COUNTS);
            await ctx.permit("performerUpdate", card.id);
            try {
                await ctx.ev(WATCH);
                await ctx.page.mouse("move", card.x, card.y);
                await ctx.sleep(200);
                await ctx.page.click(card.fx, card.fy);
                // The write goes out and the new list comes back; the
                // pointer is still on the card, so it waits for it to go.
                // A remake, a rebuild or a picture drawn again also says the
                // new list arrived.
                for (const t0 = Date.now(); ;) {
                    const p = (await ctx.stash.gql(`query($id: ID!) { findPerformer(id: $id) { favorite } }`, { id: card.id })).findPerformer;
                    if (p && p.favorite) break;
                    if (Date.now() - t0 > ctx.t(8000)) throw fail(`the heart's write did not reach Stash: performer ${card.id} is still not a favourite`);
                    await ctx.sleep(100);
                }
                await ctx.waitFor(`(() => { const g = ${G}; return (g.unsettled && g.unsettled.includes(1)) || g.rebuilds !== ${JSON.stringify(at.rebuilds)}
                    || g.mounts !== ${JSON.stringify(at.mounts)} || g.thumbsDrawn !== ${at.drawn}; })()`,
                    8000, "the performer's new data to reach the grid");
                await ctx.sleep(500);
                await ctx.waitFor(READY, 8000, "every picture drawn again");
                await ctx.frames(10);
                const held = await ctx.ev(COUNTS);
                const seen = await ctx.ev(`window.__pdWatch`);
                if (held.drawn !== at.drawn) throw fail(`with the pointer still on the changed card, ${held.drawn - at.drawn} pictures were fetched and drawn again (of ${N} cards): new data for one performer rebuilt the grid`);
                if (seen.min < seen.live) throw fail(`a picture went dark while the changed card was hovered: on one frame only ${seen.min} of ${seen.live} cards drew one`);
                if (held.rebuilds !== at.rebuilds) throw fail(`new data for one performer rebuilt the whole grid (${held.rebuilds - at.rebuilds} rebuilds)`);
                if (held.mounts !== at.mounts) throw fail(`${held.mounts - at.mounts} cards were made again while the pointer was still on the changed one`);

                // A second press while the card still waits to be remade
                // takes the favourite back off: the card reads the performer
                // as the page has it now, not as it was built.
                await ctx.page.click(card.fx, card.fy);
                for (const t0 = Date.now(); ;) {
                    const p = (await ctx.stash.gql(`query($id: ID!) { findPerformer(id: $id) { favorite } }`, { id: card.id })).findPerformer;
                    if (p && !p.favorite) break;
                    if (Date.now() - t0 > ctx.t(8000)) throw fail(`a second press on the heart, while the changed card waited for the pointer to leave, did not take the favourite back off: performer ${card.id} is still a favourite`);
                    await ctx.sleep(100);
                }
                await ctx.sleep(ctx.t(600));

                await ctx.page.mouse("move", 5, 5);
                await ctx.waitFor(`${G}.refreshes > ${at.refreshes} && ${G}.unsettled.length === 0`, 8000, "the changed card to be remade once the pointer left");
                await ctx.waitFor(READY, 8000, "every picture drawn after the remake");
                await ctx.frames(10);
                const w = await ctx.ev(`(window.__pdWatch.on = false, window.__pdWatch)`);
                const after = await ctx.ev(COUNTS);
                if (after.rebuilds !== at.rebuilds) throw fail(`the grid was rebuilt (${after.rebuilds - at.rebuilds} times)`);
                if (after.mounts - at.mounts !== 1) throw fail(`${after.mounts - at.mounts} cards were made again for one changed performer, not 1`);
                if (after.drawn - at.drawn > 1) throw fail(`${after.drawn - at.drawn} pictures were drawn again for one changed performer, not 1 at most`);
                if (!(w.frames > 10)) throw fail(`only ${w.frames} display frames were watched`);
                if (w.min < w.live) throw fail(`a picture went dark: on one frame only ${w.min} of ${w.live} cards drew one`);
                // The remade card keeps its place in the tab order, and its
                // heart says what was pressed.
                const name = `${mark} ${made.indexOf(card.id)}`;
                const now = await ctx.ev(`(() => { const hit = document.querySelectorAll(".refract-grid-hits .refract-grid-hit")[1];
                    const fav = Array.from(document.querySelectorAll(".refract-grid-hits .refract-grid-fav")).find((b) => (b.getAttribute("aria-label") || "").includes(${JSON.stringify(name)}));
                    return { href: hit && hit.getAttribute("href"), pressed: fav ? fav.getAttribute("aria-pressed") : null }; })()`);
                if (now.href !== `/performers/${card.id}`) throw fail(`the remade card moved in the tab order: the second card's link is now ${now.href}, not /performers/${card.id}`);
                if (now.pressed !== "false") throw fail(`the remade card's heart reads aria-pressed=${now.pressed}, not false after the second press`);
                return `one card remade after the pointer left, no rebuild, ${after.drawn - at.drawn} picture drawn again; every one of ${w.live} pictures drawn on all ${w.frames} frames`;
            } finally {
                await ctx.ev(`(window.__pdWatch && (window.__pdWatch.on = false), true)`).catch(() => {});
                await ctx.unpermit();
            }
        } finally {
            await ctx.page.mouse("move", 5, 5).catch(() => {});
            await ctx.goto("/");
            if (made.length) await ctx.stash.gql(`mutation($ids: [ID!]!) { performersDestroy(ids: $ids) }`, { ids: made });
        }
    },
};

export default [performerDataKeepsPictures];
