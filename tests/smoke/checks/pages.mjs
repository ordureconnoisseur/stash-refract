// Every page loads: Refract starts, Refract's own surface for the page is
// there and can be seen (in the viewport, not covered), the page says what
// it should, the screen is not one flat colour, and nothing went wrong on
// the way (no uncaught exception, no console error, no failed request, no
// write, nothing swallowed).
//
// Only Refract's own surface counts. Where Refract draws a page itself by
// default (the canvas grids, the owned detail pages), Stash's own version
// of the page is a failure here, not a pass: it is what shows when
// Refract's patch did not take.
import { fail, JS } from "../harness.mjs";

// [id, path, elements that must all show, text the page must show]
// ID:name is a library id from READY.json.
export const PAGES = [
    ["home", "/", [".refract-front-canvas"], "Recently Released Scenes"],
    ["scenes", "/scenes", [".refract-scenegrid-canvas"], "20 scenes"],
    ["scene", "/scenes/ID:scene", [".refract-sp", ".refract-sp .video-js, .video-js", ".refract-sp-details"], null],
    ["performers", "/performers", [".refract-grid-canvas"], null],
    ["performer", "/performers/ID:performerCardPics", [".refract-pr"], "Ada Fenwick"],
    ["studio", "/studios/ID:studioNetwork", [".refract-sr"], "Lumen Network"],
    ["tag", "/tags/ID:tagParent", [".refract-tr"], "Landscape"],
    ["group", "/groups/ID:group", [".refract-gr"], "Coastline"],
    ["galleries", "/galleries", [".refract-eg-canvas"], null],
    ["images", "/images", [".refract-eg-canvas"], null],
    ["settings", "/settings?tab=interface", ["#refract-settings-section"], "Accent colour"],
    ["new-performer", "/performers/new", [".refract-oc-host"], null],
];

// Layout a page must have once its surface shows, by page id and view.
// The script returns { ok, why }. Scene page on desktop: the player sits
// beside the details panel and takes the rest of the row (the scene
// player stylesheet does that; without it the player keeps Stash's width
// and leaves a third of the row empty).
export const LAYOUT = {
    scene: {
        desktop: `(() => {
            const panel = document.querySelector(".refract-sp");
            const player = document.querySelector(".scene-player-container");
            if (!panel || !player) return { ok: false, why: "no " + (panel ? ".scene-player-container" : ".refract-sp") };
            const a = panel.getBoundingClientRect(), b = player.getBoundingClientRect();
            const free = Math.round(document.documentElement.clientWidth - b.right);
            if (b.left < a.right - 1) return { ok: false, why: "the player (x " + Math.round(b.left) + ") overlaps the details panel (ends at x " + Math.round(a.right) + ")" };
            if (free > 60) return { ok: false, why: "the player is " + Math.round(b.width) + " px wide and leaves " + free + " px of the row empty to its right" };
            return { ok: true, why: "player " + Math.round(b.width) + " px beside the panel" };
        })()`,
    },
};

// For each selector: the first element that is laid out, scrolled into
// view if it is off screen, then tested for being seen. Returns
// { ok, seen: [description...], missing: "what is wrong" }.
export function surfaceScript(sels) {
    return `(() => {
        ${JS.visible};
        const seen = [];
        for (const sel of ${JSON.stringify(sels)}) {
            const all = Array.from(document.querySelectorAll(sel));
            const el = all.find((e) => __laid(e));
            if (!el) return { ok: false, seen, missing: all.length ? sel + " is in the page but hidden (" + __desc(all[0]) + ")" : sel + " is not in the page" };
            const r = el.getBoundingClientRect();
            if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) el.scrollIntoView({ block: "nearest" });
            if (!__vis(el, __scopeOf(el))) {
                const r2 = el.getBoundingClientRect();
                const on = __hitAt(Math.min(Math.max(r2.left + r2.width / 2, 0), innerWidth - 1), Math.min(Math.max(r2.top + r2.height / 2, 0), innerHeight - 1));
                return { ok: false, seen, missing: sel + " (" + __desc(el) + ") is covered or out of view; on top of it: " + __desc(on) };
            }
            seen.push(__desc(el));
        }
        return { ok: true, seen };
    })()`;
}

function pageCheck([id, p, sels, text]) {
    return {
        id: `page/${id}`,
        title: `${id} page loads cleanly`,
        vp: ["desktop", "phone"],
        async run(ctx) {
            const url = p.replace(/ID:(\w+)/, (_, k) => ctx.ids[k]);
            await ctx.goto(url);
            let got = null;
            try {
                await ctx.waitFor(`(${surfaceScript(sels)}).ok`, 15000, "Refract's surface");
            } catch {
                got = await ctx.ev(surfaceScript(sels)).catch(() => null);
                // On a list page with no canvas grid, say whether Stash's own
                // cards drew instead (the patch did not take). Only there: a
                // detail page can hold a card or two of its own.
                const grid = sels.some((s) => /-canvas$/.test(s)) && (!got || / is not in the page$/.test(got.missing));
                const stash = grid ? await ctx.ev(`document.querySelectorAll(".performer-card, .scene-card, .studio-card, .tag-card, .group-card, .gallery-card, .image-card").length`).catch(() => 0) : 0;
                const empty = grid && !stash ? await ctx.ev(`(() => { const m = document.querySelector(".main"); return !!m && !m.children.length; })()`).catch(() => false) : false;
                const why = stash ? ` (Stash's own cards are there instead: ${stash})` : empty ? " (the page's main area is empty: Stash drew no list at all)" : "";
                throw fail(`${got ? got.missing : sels.join(" + ") + " never showed"}${why}`);
            }
            if (text) await ctx.waitFor(`document.body.innerText.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`, 8000, `the text "${text}"`);
            // Late errors: whatever a timer or a fetch throws once the page
            // has drawn. Wait for it to go quiet, then look again.
            await ctx.settle();
            got = await ctx.ev(surfaceScript(sels));
            if (!got.ok) throw fail(`it showed, then: ${got.missing}`);
            await ctx.notBlank(`the ${id} page`);
            const layout = LAYOUT[id] && LAYOUT[id][ctx.vp];
            if (layout) {
                const l = await ctx.ev(layout);
                if (!l.ok) throw fail(`the ${id} page is laid out wrong: ${l.why}`);
                got.seen.push(l.why);
            }
            const problems = [];
            const bad = ctx.badRequests();
            if (bad.length) problems.push(`${bad.length} failed request(s): ${bad.slice(0, 3).map((n) => `${n.status || n.failed} ${n.url.replace(ctx.base, "")}`).join(", ")}`);
            const leaks = ctx.leaks();
            if (leaks.length) problems.push(`write reached the server: ${leaks[0].method} ${leaks[0].url.replace(ctx.base, "")}`);
            if (problems.length) throw fail(problems.join("; "));
            return `${got.seen.join(", ")}${text ? `; "${text}" on the page` : ""}`;
        },
    };
}

export default PAGES.map(pageCheck);
