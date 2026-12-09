// Every page loads: Refract starts, the page's own element is there and
// shows, the page says what it should, and nothing went wrong on the way
// (no uncaught exception, no console error, no failed request, no write).
import { fail, JS } from "../harness.mjs";

// [id, path, element that proves the page drew, text the page must show]
// ID:name is a library id from READY.json.
const PAGES = [
    ["home", "/", ".refract-front-canvas", "Recently Released Scenes"],
    ["scenes", "/scenes", ".refract-scenegrid-canvas, .scene-card", "20 scenes"],
    ["scene", "/scenes/ID:scene", ".refract-sp", null],
    ["performers", "/performers", ".refract-grid-canvas, .performer-card", null],
    ["performer", "/performers/ID:performerCardPics", ".refract-pr", "Ada Fenwick"],
    ["studio", "/studios/ID:studioNetwork", ".refract-sr", "Lumen Network"],
    ["tag", "/tags/ID:tagParent", ".refract-tr", "Landscape"],
    ["group", "/groups/ID:group", ".refract-gr", "Coastline"],
    ["galleries", "/galleries", ".refract-eg-canvas, .gallery-card", null],
    ["images", "/images", ".refract-eg-canvas, .image-card", null],
    ["settings", "/settings?tab=interface", "#refract-settings-section", "Accent colour"],
    ["new-performer", "/performers/new", ".refract-oc-host, .new-view", null],
];

function pageCheck([id, p, sel, text]) {
    return {
        id: `page/${id}`,
        title: `${id} page loads cleanly`,
        vp: ["desktop", "phone"],
        async run(ctx) {
            const url = p.replace(/ID:(\w+)/, (_, k) => ctx.ids[k]);
            ctx.mark();
            await ctx.writes();
            await ctx.goto(url);
            await ctx.waitFor(`(() => { ${JS.visible}; return Array.from(document.querySelectorAll(${JSON.stringify(sel)})).some(__vis); })()`, 15000, `${sel} to show`);
            if (text) await ctx.waitFor(`document.body.innerText.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`, 8000, `the text "${text}"`);
            // Late errors: a second for anything a timer or a fetch throws.
            await ctx.sleep(1200);
            const problems = [];
            const errs = ctx.errors();
            if (errs.length) problems.push(`${errs.length} console error(s): ${errs.slice(0, 2).map((e) => e.text.slice(0, 160)).join(" | ")}`);
            const bad = ctx.badRequests();
            if (bad.length) problems.push(`${bad.length} failed request(s): ${bad.slice(0, 3).map((n) => `${n.status || n.failed} ${n.url.replace(ctx.base, "")}`).join(", ")}`);
            const blocked = await ctx.writes();
            if (blocked.length) problems.push(`tried to write: ${blocked.slice(0, 2).map((w) => w.what).join(" | ")}`);
            const leaks = ctx.leaks();
            if (leaks.length) problems.push(`write reached the server: ${leaks[0].method} ${leaks[0].url.replace(ctx.base, "")}`);
            if (problems.length) throw fail(problems.join("; "));
            return `${sel.split(",")[0]} showed${text ? `, "${text}" on the page` : ""}, no errors`;
        },
    };
}

export default PAGES.map(pageCheck);
