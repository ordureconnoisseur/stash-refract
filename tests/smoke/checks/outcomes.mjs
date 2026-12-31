// What the user gets, not only what is on the page: a click on a card
// takes you to it, a setting changed in Refract's panel reaches another
// device, and a first visit writes to the server only as much as it must.
import { fail, JS } from "../harness.mjs";

// [list page, Refract's grid canvas, its click targets]. The first card's
// target is clicked like a user would; the page must go where its link
// says (Stash may then open a tab of it: /performers/1/galleries).
const GRIDS = [
    ["performers", "/performers", ".refract-grid-canvas", "a.refract-grid-hit"],
    ["scenes", "/scenes", ".refract-scenegrid-canvas", "a.refract-scenegrid-hit"],
    ["studios", "/studios", ".refract-eg-canvas", "a.refract-eg-hit"],
    ["tags", "/tags", ".refract-eg-canvas", "a.refract-eg-hit"],
    ["groups", "/groups", ".refract-eg-canvas", "a.refract-eg-hit"],
    ["galleries", "/galleries", ".refract-eg-canvas", "a.refract-eg-hit"],
    ["images", "/images", ".refract-eg-canvas", "a.refract-eg-hit"],
];

// A point inside the first visible target where the target itself is on
// top (not a performer link, a studio link or a preview laid over it).
const POINT = (hit) => `(() => {
    ${JS.visible};
    const all = Array.from(document.querySelectorAll(${JSON.stringify(hit)})).filter((a) => __laid(a));
    const a = all.find((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }) || all[0];
    if (!a) return { none: "no card target in the page" };
    const r = a.getBoundingClientRect();
    for (const fy of [0.5, 0.35, 0.65, 0.2, 0.8, 0.92]) {
        for (const fx of [0.5, 0.3, 0.7, 0.15, 0.85]) {
            const x = r.left + r.width * fx, y = r.top + r.height * fy;
            if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
            const h = __hitAt(x, y);
            if (h && (h === a || (a.contains(h) && h.closest("a") === a))) return { x, y, href: a.getAttribute("href") };
        }
    }
    return { none: "the first card's target is covered everywhere by " + __desc(__hitAt(r.left + r.width / 2, r.top + r.height / 2)), href: a.getAttribute("href") };
})()`;

function gridClick([name, p, canvas, hit]) {
    return {
        id: `click/${name}-card`,
        title: `a click on the first card of the ${name} grid opens it`,
        vp: ["desktop", "phone"],
        async run(ctx) {
            await ctx.goto(p);
            await ctx.waitFor(`(() => { ${JS.visible}; const c = document.querySelector(${JSON.stringify(canvas)}); return !!c && __vis(c, __scopeOf(c)) && !!document.querySelector(${JSON.stringify(hit)}); })()`, 15000, `Refract's ${name} grid and its card targets`);
            await ctx.settle();
            const pt = await ctx.ev(POINT(hit));
            if (pt.none) throw fail(pt.none);
            const want = new URL(pt.href, ctx.base).pathname.replace(/\/+$/, "");
            const from = await ctx.ev("location.pathname");
            if (ctx.vp === "phone") await ctx.page.tap(pt.x, pt.y);
            else await ctx.page.click(pt.x, pt.y);
            const at = `(() => { const p = location.pathname.replace(/\\/+$/, ""); return p === ${JSON.stringify(want)} || p.startsWith(${JSON.stringify(want + "/")}); })()`;
            const ok = await ctx.waitFor(at, 6000, `the click to open ${want}`).catch(() => false);
            if (!ok) {
                const now = await ctx.ev("location.pathname + location.search");
                const box = await ctx.ev("!!document.querySelector('.Lightbox, .lightbox')");
                throw fail(`a click on the first card (link ${want}) left the page on ${now}${now.startsWith(from) ? " (nothing happened)" : ""}${box ? "; a lightbox opened instead" : ""}`);
            }
            const landed = await ctx.ev("location.pathname + location.search");
            // The page it opened must draw, not only change the address.
            await ctx.waitFor(`(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-pr, .refract-sp, .refract-sr, .refract-tr, .refract-gr, .gallery-container, .image-container, .detail-header, #image-page, .image-page")).some((e) => __laid(e)); })()`, 10000, `the page at ${landed} to draw`);
            return `clicked the first card at ${Math.round(pt.x)},${Math.round(pt.y)}; landed on ${landed}`;
        },
    };
}

const swatch = (name) => `#refract-settings-section .refract-accent-swatch[aria-label="${name}"]`;
const segBtn = (wrap, label) => `(() => Array.from(document.querySelectorAll(${JSON.stringify(wrap + " button")})).find((b) => b.textContent.trim() === ${JSON.stringify(label)}) || null)()`;

// Scroll an element into view, then click (or tap) its middle like a user.
async function press(ctx, expr, what) {
    const c = await ctx.ev(`(() => { const b = ${expr}; if (!b) return null; b.scrollIntoView({ block: "center" }); return true; })()`);
    if (!c) throw fail(`no ${what} to press`);
    await ctx.frames(2);
    const p = await ctx.ev(`(() => { const r = (${expr}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    if (ctx.vp === "phone") await ctx.page.tap(p.x, p.y);
    else await ctx.page.click(p.x, p.y);
}

// The settings this changes, what Refract stores for them, and what a page
// shows when they are on.
const ROUND = {
    keys: { "refract.accent": "blue", "refract.textSize": "larger", "refract.favHearts": "0" },
    classes: ["refract-blue", "refract-text-lg", "refract-hide-fav-hearts"],
    accent: "#3b82f6",
};

export const settingsRoundTrip = {
    id: "settings/round-trip-to-another-device",
    title: "settings changed in Refract's panel reach a second browser with nothing stored",
    vp: ["desktop"],
    async run(ctx) {
        const reset = Object.fromEntries(Object.keys(ROUND.keys).map((k) => [k, null]));
        await ctx.goto("/settings?tab=interface");
        await ctx.settings(reset);
        await ctx.goto("/settings?tab=interface");
        await ctx.waitFor(`(() => { ${JS.visible}; return __laid(document.querySelector(${JSON.stringify(swatch("Blue"))})) && __laid(document.querySelector("#plugin-refract-fav-hearts")); })()`, 15000, "the Refract section with its swatches and the card options");
        try {
            await press(ctx, `document.querySelector(${JSON.stringify(swatch("Blue"))})`, "Blue swatch");
            await press(ctx, segBtn(".refract-text-size-seg", "Larger"), "Larger text button");
            await press(ctx, segBtn("#plugin-refract-fav-hearts", "Hidden"), "Hidden button for favourite hearts");
            await ctx.waitFor(`${JSON.stringify(ROUND.classes)}.every((c) => document.body.classList.contains(c))`, 3000, `this page to take ${ROUND.classes.join(", ")}`);
            // The server copy is written 400 ms after the last change.
            const t0 = Date.now();
            let server = {};
            while (Date.now() - t0 < ctx.t(6000)) {
                server = await ctx.stash.refract();
                if (Object.entries(ROUND.keys).every(([k, v]) => server[k] === v)) break;
                await ctx.sleep(150);
            }
            const missing = Object.entries(ROUND.keys).filter(([k, v]) => server[k] !== v);
            if (missing.length) throw fail(`the server did not get ${missing.map(([k, v]) => `${k}=${v} (has ${JSON.stringify(server[k] ?? null)})`).join(", ")}; it holds ${Object.keys(server).length} keys`);
            const other = await ctx.otherDevice(async (page) => {
                const stored = await page.ev("localStorage.length").catch(() => null);
                await page.goto(ctx.base + "/");
                await ctx.waitFor("document.body && document.body.classList.contains('stash-liquid-glass')", 20000, "Refract to start on the second device", page);
                const ok = await ctx.waitFor(`${JSON.stringify(ROUND.classes)}.every((c) => document.body.classList.contains(c))`, 8000, "the settings to arrive", page).catch(() => false);
                return {
                    ok,
                    stored,
                    cls: await page.ev(`${JSON.stringify(ROUND.classes)}.filter((c) => document.body.classList.contains(c))`),
                    accent: await page.ev(`getComputedStyle(document.body).getPropertyValue("--accent").trim().toLowerCase()`),
                };
            });
            if (!other.ok) throw fail(`the second device shows ${other.cls.join(", ") || "none"} of ${ROUND.classes.join(", ")}`);
            if (other.accent !== ROUND.accent) throw fail(`the second device has --accent ${other.accent}, not ${ROUND.accent}`);
            return `Blue, Larger text, hearts Hidden: on the server, and on a second device (fresh storage) as ${other.cls.join(", ")} with --accent ${other.accent}`;
        } finally {
            await ctx.settings(reset);
        }
    },
};

// A first visit from a new browser, with nothing on the server either:
// Refract writes its settings to the server this many times, and no more.
// Today that is one: the top bar saving the arrangement of its first run.
// More means something saves on every load (or in a loop).
export const COLD_BOOT_WRITES = 1;

export const coldBootWrites = {
    id: "writes/cold-boot",
    title: `a first visit from a new browser writes Refract's settings ${COLD_BOOT_WRITES} time(s)`,
    vp: ["desktop"],
    async run(ctx) {
        const saved = await ctx.stash.refract();
        // This tab off the site first (a plain file). Run on its own, the check starts while
        // this tab's own first visit is still going: its bar was saved just
        // after the server was emptied, and the second browser, finding it
        // there, rightly had nothing to write.
        await ctx.gather();
        await ctx.goto("/plugin/refract/css", { refract: false });
        await ctx.sleep(300);
        await ctx.stash.gql('mutation($v: Any){ configureUISetting(key: "refract", value: $v) }', { v: {} });
        try {
            const got = await ctx.otherDevice(async (page) => {
                await page.goto(ctx.base + "/");
                await ctx.waitFor("document.body && document.body.classList.contains('stash-liquid-glass')", 20000, "Refract to start", page);
                // A browser with an empty cache: everything is fetched and
                // compiled again, and the bar's first run lasts 5 s on top.
                // Measured 7 to 20 s here, and over 30 s at a load of 110.
                const ts = Date.now();
                await ctx.waitFor("!!localStorage.getItem('refract.topBar') && window.__refractTopBar && !window.__refractTopBar.bar.seeding", 60000, "the top bar's first run", page);
                const ran = Date.now() - ts;
                await ctx.waitFor(`(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-front-canvas, .recommendation-row")).some((e) => __laid(e)); })()`, 15000, "the home page rows", page);
                // Writes are 400 ms behind a change, and later than that on a
                // page still busy with its first visit: wait for the ones
                // that are due, then for the page to be quiet for longer.
                const before = ctx.allowed.length;
                const t0 = Date.now();
                let last = Date.now();
                let n = 0;
                let due = 0;
                while (n < COLD_BOOT_WRITES ? Date.now() - t0 < ctx.t(15000) : Date.now() - last < ctx.t(1500) && Date.now() - t0 < ctx.t(23000)) {
                    await ctx.gather(page);
                    if (ctx.allowed.length - before !== n) {
                        n = ctx.allowed.length - before;
                        last = Date.now();
                        due = due || last - t0;
                    }
                    await ctx.sleep(150);
                }
                return Object.assign(ctx.allowed.slice(before), { due, ran });
            });
            if (got.length !== COLD_BOOT_WRITES) throw fail(`a first visit wrote Refract's settings ${got.length} times, expected ${COLD_BOOT_WRITES}: ${got.map((w) => w.at).join(", ")}`);
            return `${got.length} write(s) on a first visit (${got.map((w) => w.what + " on " + w.at).join(", ")}), seen ${(got.due / 1000).toFixed(1)}s after the bar's first run, which took ${(got.ran / 1000).toFixed(1)}s`;
        } finally {
            await ctx.stash.gql('mutation($v: Any){ configureUISetting(key: "refract", value: $v) }', { v: saved });
        }
    },
};

export default [...GRIDS.map(gridClick), settingsRoundTrip, coldBootWrites];
