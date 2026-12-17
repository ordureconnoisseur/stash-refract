// Tag pictures that move (forum report 254): a tag whose picture is an
// animated GIF or a video plays on the tags list, as it does on Stash's own
// cards (where a GIF plays in its <img>, and the Tag Video plugin plays a
// video). The canvas list baked every picture to a still, so a GIF froze on
// its first frame and a video, which an <img> cannot load, left the card
// empty. grid-entities/src/animated.ts and anim.ts.
//
// Two tags are made here, each with a picture whose colour turns all the
// time (a GIF and an MP4, drawn by ffmpeg), and taken away again at the
// end so no other check sees them. Each picture's bytes carry this run's
// own mark: every test Stash shares one folder of picture files, and two
// runs making the same picture at once would share one file that the first
// to finish would delete under the other. The check looks at the screen:
// the middle of each card's picture has to change colour from one moment to
// the next, at rest and while the pointer tilts the card.
import fs from "node:fs";
import path from "node:path";
import { fail } from "../harness.mjs";
import { decodePng } from "../../lib/png.mjs";
import { run } from "../../lib/proc.mjs";

// The mean colour of a square of side 2r about (x, y), in page pixels.
function colourAt(png, scale, x, y, r = 8) {
    const x0 = Math.max(0, Math.round((x - r) * scale)), x1 = Math.min(png.w, Math.round((x + r) * scale));
    const y0 = Math.max(0, Math.round((y - r) * scale)), y1 = Math.min(png.h, Math.round((y + r) * scale));
    const sum = [0, 0, 0];
    let n = 0;
    for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
            const i = (yy * png.w + xx) * png.ch;
            for (let k = 0; k < 3; k++) sum[k] += png.data[i + k];
            n++;
        }
    }
    return sum.map((v) => Math.round(v / Math.max(1, n)));
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// How far apart, in RGB, two looks at a picture have to be to call it
// moving. A full turn of the hue takes 4 s, so looks half a second apart
// differ by 45 degrees of hue, which on these colours is over 100.
const MOVED = 40;

async function makeMedia(dir, mark) {
    fs.mkdirSync(dir, { recursive: true });
    const gif = path.join(dir, "turning.gif"), mp4 = path.join(dir, "turning.mp4");
    const src = (size, rate) => `color=c=0xff3020:s=${size}:r=${rate}:d=4,hue=H=PI*t/2`;
    await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", src("64x40", 8), "-loop", "0", gif]);
    await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", src("160x96", 25) + ",format=yuv420p",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "28", "-movflags", "+faststart", "-metadata", `comment=${mark}`, "-an", mp4]);
    // A GIF ends at its trailer byte; what follows it is never read.
    const g = Buffer.concat([fs.readFileSync(gif), Buffer.from(mark)]);
    return {
        gif: "data:image/gif;base64," + g.toString("base64"),
        mp4: "data:video/mp4;base64," + fs.readFileSync(mp4).toString("base64"),
    };
}

const STATE = (ids) => `(() => {
    const g = window.__refractEntityGrid && window.__refractEntityGrid.tag;
    if (!g || !g.headerW) return null;
    const out = { iw: innerWidth, headerW: g.headerW, headerH: g.headerH, cards: {} };
    for (const id of ${JSON.stringify(ids)}) {
        const a = document.querySelector('a.refract-eg-hit[href$="/tags/' + id + '"]');
        if (!a) return null;
        const r = a.getBoundingClientRect();
        out.cards[id] = [r.x, r.y, r.width, r.height];
    }
    return out;
})()`;

export const movingTagPictures = {
    id: "tags/moving-pictures-play",
    title: "a tag whose picture is an animated GIF or a video plays it on the tags list, at rest and tilted",
    vp: ["desktop"],
    async run(ctx) {
        const mark = `refract-smoke ${ctx.kind} ${process.pid} ${Date.now()}`;
        const media = await makeMedia(path.join(ctx.stash.dir, "moving-media"), mark);
        const made = [];
        const create = async (name, image) => {
            const id = (await ctx.stash.gql(`mutation($i: TagCreateInput!) { tagCreate(input: $i) { id } }`, { i: { name, image } })).tagCreate.id;
            made.push(id);
            return id;
        };
        try {
            const gif = await create(`000 Turning GIF ${ctx.kind}`, media.gif);
            const vid = await create(`000 Turning video ${ctx.kind}`, media.mp4);
            const pics = [["GIF", gif], ["video", vid]];
            await ctx.goto("/tags?sortby=name&sortdir=asc");
            await ctx.waitFor(STATE([gif, vid]), 20000, "the tags list's canvas with both new tags on it");
            const s = await ctx.ev(STATE([gif, vid]));
            const centre = (id) => {
                const [x, y, w] = s.cards[id];
                const off = (w - s.headerW) / 2;
                return [x + w / 2, y + off + s.headerH / 2];
            };
            // The pictures load and start; nothing here waits for a
            // particular frame, so the same wait serves both builds.
            await ctx.sleep(ctx.t(1500));
            const look = async () => {
                const png = decodePng(await ctx.page.png());
                const scale = png.w / s.iw;
                return Object.fromEntries(pics.map(([, id]) => [id, colourAt(png, scale, ...centre(id))]));
            };
            const looks = [];
            for (let k = 0; k < 3; k++) {
                looks.push(await look());
                await ctx.sleep(450);
            }
            const seen = [];
            for (const [what, id] of pics) {
                const cs = looks.map((l) => l[id]);
                let most = 0;
                for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) most = Math.max(most, dist(cs[i], cs[j]));
                if (most < MOVED) throw fail(`the ${what} tag's picture does not move: the middle of it read ${cs.map((c) => `rgb(${c})`).join(", ")} over three looks about half a second apart (they differ by at most ${most.toFixed(0)}, want ${MOVED} or more)`);
                seen.push(`${what} moves at rest (up to ${most.toFixed(0)} apart)`);
            }

            // Tilted under the pointer: the picture is still there and
            // still moving, inside the card the tilt draws.
            const [gx, gy, gw, gh] = s.cards[gif];
            await ctx.page.mouse("move", gx + gw * 0.7, gy + gh * 0.6);
            await ctx.sleep(400);
            const tilted = [];
            for (let k = 0; k < 3; k++) {
                tilted.push((await look())[gif]);
                await ctx.sleep(450);
            }
            let most = 0;
            for (let i = 0; i < tilted.length; i++) for (let j = i + 1; j < tilted.length; j++) most = Math.max(most, dist(tilted[i], tilted[j]));
            if (most < MOVED) throw fail(`with the pointer on it, the GIF tag's picture does not move: the middle of it read ${tilted.map((c) => `rgb(${c})`).join(", ")} (they differ by at most ${most.toFixed(0)}, want ${MOVED} or more); at rest: ${seen.join("; ")}`);
            seen.push(`GIF moves under the pointer (up to ${most.toFixed(0)} apart)`);
            await ctx.page.mouse("move", 5, 5);
            return seen.join("; ");
        } finally {
            await ctx.goto("/");
            if (made.length) await ctx.stash.gql(`mutation($ids: [ID!]!) { tagsDestroy(ids: $ids) }`, { ids: made });
        }
    },
};

export default [movingTagPictures];
