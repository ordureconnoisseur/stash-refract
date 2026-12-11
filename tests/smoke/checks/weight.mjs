// What Refract ships on every page load, and that the lighter build still
// draws. Audit 2026-12, the weight lane.
//
// The four canvas bundles (grid, grid-entities, grid-scenes, pages-front)
// once each compiled their own copy of Pixi, so Stash served it four times
// in its one plugin script. They now read one shared copy off
// `window.RefractPixi` (pixi/), and these checks hold that: Pixi is in the
// served script exactly once, and every canvas grid still puts pixels on
// the screen with it.
//
// The tagger (pages-tagger) is opt-in, so only its stub rides in that one
// script: the desks and their stylesheet are two files the stub fetches
// from the plugin's assets the first time a list draws in Tagger mode with
// the switch on. The tagger checks hold that: nothing is fetched while the
// switch is off, turning it on fetches the body once and the desks draw,
// and the switch itself still shows in Settings.
import { fail, JS } from "../harness.mjs";
import { decodePng, flatness } from "../../lib/png.mjs";

// A string only Pixi's own source carries: Application.init calls the
// devtools hook by this name. It is a global property name, so minifying
// keeps it, and Refract's own code never says it.
const PIXI_MARK = "__PIXI_APP_INIT__";
// What the four bundles import from the shared copy (pixi/src/index.ts).
const PIXI_NAMES = ["Application", "Container", "Graphics", "PerspectiveMesh", "Rectangle", "RenderTexture", "Sprite", "Texture"];

const pixiOnce = {
    id: "weight/pixi-once",
    title: "Stash serves Pixi once, and the shared copy has every name the canvas bundles read",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/performers");
        await ctx.waitFor(`!!document.querySelector(".refract-grid-canvas")`, 15000, "the performer grid");
        const got = await ctx.ev(`fetch("/plugin/refract/javascript", { credentials: "same-origin" }).then((r) => r.text()).then((t) => {
            const mark = ${JSON.stringify(PIXI_MARK)};
            let n = 0, i = -1;
            while ((i = t.indexOf(mark, i + 1)) !== -1) n++;
            const P = window.RefractPixi;
            const missing = ${JSON.stringify(PIXI_NAMES)}.filter((k) => !P || typeof P[k] !== "function");
            return { n, bytes: t.length, missing };
        })`);
        if (got.n !== 1) throw fail(`Pixi's marker ${PIXI_MARK} is in the served script ${got.n} times (want 1)`);
        if (got.missing.length) throw fail(`window.RefractPixi lacks ${got.missing.join(", ")}`);
        return `Pixi once in ${got.bytes} characters of served script; RefractPixi has all ${PIXI_NAMES.length} names`;
    },
};

// [name, page, canvas]. Every canvas grid, the front page's rows included.
const CANVASES = [
    ["home", "/", ".refract-front-canvas"],
    ["performers", "/performers", ".refract-grid-canvas"],
    ["scenes", "/scenes", ".refract-scenegrid-canvas"],
    ["studios", "/studios", ".refract-eg-canvas"],
    ["tags", "/tags", ".refract-eg-canvas"],
    ["groups", "/groups", ".refract-eg-canvas"],
    ["galleries", "/galleries", ".refract-eg-canvas"],
    ["images", "/images", ".refract-eg-canvas"],
];

// The part of a decoded screenshot inside a rectangle given in CSS pixels.
function crop(png, r, scale) {
    const x0 = Math.max(0, Math.floor(r.x * scale)), y0 = Math.max(0, Math.floor(r.y * scale));
    const x1 = Math.min(png.w, Math.floor((r.x + r.w) * scale)), y1 = Math.min(png.h, Math.floor((r.y + r.h) * scale));
    const w = Math.max(0, x1 - x0), h = Math.max(0, y1 - y0);
    const data = Buffer.alloc(w * h * png.ch);
    for (let y = 0; y < h; y++) png.data.copy(data, y * w * png.ch, ((y0 + y) * png.w + x0) * png.ch, ((y0 + y) * png.w + x1) * png.ch);
    return { w, h, ch: png.ch, data };
}

// The grid's canvas on screen must not be one flat colour: a canvas that
// is in the page and laid out but drew nothing (Pixi missing, a renderer
// that failed to start, a texture from another copy) shows only the page
// behind it. The page checks see the element and the whole screen; this
// looks at the canvas's own rectangle.
function draws([name, p, sel]) {
    return {
        id: `draw/${name}-grid`,
        title: `the ${name} canvas grid draws its cards`,
        vp: ["desktop"],
        async run(ctx) {
            await ctx.goto(p);
            await ctx.waitFor(`(() => { ${JS.visible}; const c = document.querySelector(${JSON.stringify(sel)}); return !!c && __vis(c, __scopeOf(c)); })()`, 15000, `Refract's ${name} canvas`);
            await ctx.settle();
            let last = null;
            const t0 = Date.now();
            while (Date.now() - t0 < ctx.t(8000)) {
                const r = await ctx.ev(`(() => {
                    const c = document.querySelector(${JSON.stringify(sel)});
                    c.scrollIntoView({ block: "nearest" });
                    const b = c.getBoundingClientRect();
                    const x = Math.max(0, b.left), y = Math.max(0, b.top);
                    return { x, y, w: Math.min(innerWidth, b.right) - x, h: Math.min(innerHeight, b.bottom) - y, iw: innerWidth };
                })()`);
                if (r.w < 40 || r.h < 40) throw fail(`the ${name} canvas shows only ${Math.round(r.w)} x ${Math.round(r.h)} px`);
                const png = decodePng(await ctx.page.png());
                const f = flatness(crop(png, r, png.w / r.iw));
                if (!f.flat) return `${Math.round(r.w)} x ${Math.round(r.h)} px of canvas, colour spread ${f.spread.toFixed(1)}`;
                last = f;
                await new Promise((res) => setTimeout(res, 400));
            }
            throw fail(`the ${name} canvas is one flat colour (${last && last.colour}): it drew nothing`);
        },
    };
}

// The tagger's body: two files beside the stub in pages-tagger/dist, not
// listed in refract.yml.
const BODY = "refract-tagger-body";
const BODY_JS = `pages-tagger/dist/${BODY}.js`;
const BODY_CSS = `pages-tagger/dist/${BODY}.css`;
// A class only the body's markup and stylesheet use.
const BODY_CLASS = "rtg-empty-title";
const SWITCH_KEY = "refract.ownTagger";

// [name, Tagger view of the list, what the desk calls the list's items].
// disp=3 is DisplayMode.Tagger. The suite's Stash has no stash-box, so
// Stash's tagger and Refract's desk both draw what they draw without one.
const TAGGER_LISTS = [
    ["performers", "/performers?disp=3", "performers"],
    ["scenes", "/scenes?disp=3", "scenes"],
    ["studios", "/studios?disp=3", "studios"],
    ["tags", "/tags?disp=3", "tags"],
];

// Stash's own tagger: the scene tagger's container, or the notice the
// other three give when no stash-box is set up.
const STASH_TAGGER = `(!!document.querySelector(".tagger-container") || /To use the \\w+ tagger a stash-box/.test(document.body.innerText))`;

// Refract's desk for that list, drawn and visible.
const deskFor = (plural) => `(() => { ${JS.visible};
    const d = document.querySelector(".refract-tg");
    return !!d && __laid(d) && document.body.classList.contains("refract-owned-tagger") && d.innerText.includes(${JSON.stringify(plural)}); })()`;

// What of the body is in the page now.
const BODY_IN_PAGE = `(() => ({
    desk: !!document.querySelector(".refract-tg"),
    els: Array.from(document.querySelectorAll('[data-refract="tagger"]')).map((e) => e.src || e.href),
    global: typeof window.RefractTaggerBody,
}))()`;

// Go to a path inside the app, the way a link in Stash does.
async function within(ctx, p) {
    await ctx.ev(`(() => { history.pushState(null, "", ${JSON.stringify(p)}); dispatchEvent(new PopStateEvent("popstate")); return true; })()`);
}

const bodyAsks = (ctx, from) => ctx.page.net.slice(from).filter((r) => r.url.includes(BODY));

const taggerOff = {
    id: "weight/tagger-off",
    title: "with the tagger switch off, its body is not in the served script or stylesheet and is never fetched",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.settings({ [SWITCH_KEY]: null });
        const from = ctx.page.net.length;
        const served = await ctx.ev(`Promise.all([
            fetch("/plugin/refract/javascript", { credentials: "same-origin" }).then((r) => r.text()),
            fetch("/plugin/refract/css", { credentials: "same-origin" }).then((r) => r.text()),
        ]).then(([js, css]) => ({ stub: js.includes(${JSON.stringify(BODY_JS)}), js: js.includes(${JSON.stringify(BODY_CLASS)}), css: css.includes(${JSON.stringify(BODY_CLASS)}) }))`);
        if (!served.stub) throw fail(`the served script has no tagger stub (it never names ${BODY_JS})`);
        if (served.js) throw fail("the tagger's desks are in the script every page load runs");
        if (served.css) throw fail("the tagger's stylesheet is in the one every page load fetches");
        for (const [name, p] of TAGGER_LISTS) {
            await ctx.goto(p);
            await ctx.waitFor(STASH_TAGGER, 15000, `Stash's own ${name} tagger`);
            await ctx.settle();
            const s = await ctx.ev(BODY_IN_PAGE);
            if (s.desk) throw fail(`Refract's desk drew on the ${name} list with the switch off`);
            if (s.els.length || s.global !== "undefined") throw fail(`the tagger's body was put in the ${name} page with the switch off (${s.els[0] || "window.RefractTaggerBody"})`);
        }
        const asked = bodyAsks(ctx, from);
        if (asked.length) throw fail(`with the switch off the page asked for ${asked[0].url}`);
        return `stub only in the served script and stylesheet; Stash's tagger on all ${TAGGER_LISTS.length} lists, nothing of the body fetched`;
    },
};

// Turned on the way a user does it: the switch in Settings, then the lists
// in Tagger view, reached inside the app without a reload. The body comes
// in once, as two files from the plugin's assets, and every desk draws
// with its stylesheet.
const taggerOn = {
    id: "weight/tagger-on",
    title: "turning the tagger on fetches its body once, and the four desks draw with their stylesheet",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.settings({ [SWITCH_KEY]: null });
        try {
            await ctx.goto("/settings?tab=interface");
            const row = `document.getElementById("plugin-refract-own-tagger")`;
            await ctx.waitFor(`(() => { ${JS.visible}; const e = ${row}; if (!e) return false; e.scrollIntoView({ block: "center" }); return __vis(e); })()`, 15000, "the Refract tagger switch in Settings");
            await ctx.settle();
            const from = ctx.page.net.length;
            const pt = await ctx.ev(`(() => { const l = ${row}.querySelector(".custom-switch"); const r = l.getBoundingClientRect(); return { x: r.left + 18, y: r.top + r.height / 2 }; })()`);
            await ctx.page.click(pt.x, pt.y);
            await ctx.waitFor(`localStorage.getItem(${JSON.stringify(SWITCH_KEY)}) === "1" && document.getElementById("refract-own-tagger-toggle").checked`, 3000, "the switch to turn on after a click");
            const drew = [];
            for (const [name, p, plural] of TAGGER_LISTS) {
                await within(ctx, p);
                await ctx.waitFor(deskFor(plural), 15000, `Refract's ${name} desk`);
                drew.push(name);
            }
            const sticky = await ctx.ev(`getComputedStyle(document.querySelector(".refract-tg")).getPropertyValue("--rtg-sticky-top").trim()`);
            if (sticky !== "120px") throw fail(`the desk drew without its stylesheet (--rtg-sticky-top is "${sticky}", not 120px)`);
            const s = await ctx.ev(BODY_IN_PAGE);
            if (s.global !== "object") throw fail(`window.RefractTaggerBody is ${s.global} after the desks drew`);
            const asked = bodyAsks(ctx, from);
            const of = (f) => asked.filter((r) => r.url.split("?")[0].endsWith("/plugin/refract/assets/" + f));
            const js = of(BODY_JS), css = of(BODY_CSS);
            if (js.length !== 1 || css.length !== 1) throw fail(`the body was asked for ${js.length} and ${css.length} times (script, stylesheet; want once each): ${asked.map((r) => r.url).join(" ") || "nothing"}`);
            const bad = [...js, ...css].filter((r) => r.status !== 200 || !/[?&]v=[0-9a-f]{12}$/.test(r.url));
            if (bad.length) throw fail(`body request ${bad[0].url} came back ${bad[0].status}${bad[0].failed ? " " + bad[0].failed : ""}`);
            return `switch on in Settings, then ${drew.join(", ")} drew Refract's desk; body fetched once (${js[0].url.split("/").pop()})`;
        } finally {
            await ctx.settings({ [SWITCH_KEY]: null });
        }
    },
};

// The switch lives in refract.js, not in the tagger's bundles, but it is
// the only way in to everything above: it must still show in Settings, say
// what it is, and say what is stored.
const taggerSetting = {
    id: "weight/tagger-setting",
    title: "the Refract tagger switch shows in Settings and reflects what is stored",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/");
        const row = `document.getElementById("plugin-refract-own-tagger")`;
        const read = `(() => { ${JS.visible}; const e = ${row}; if (!e) return null; e.scrollIntoView({ block: "center" });
            const t = document.getElementById("refract-own-tagger-toggle");
            return { vis: __vis(e), label: (e.querySelector("h3") || {}).textContent || "", help: ((e.querySelector(".sub-heading") || {}).textContent || "").length, on: !!t && t.checked, there: !!t }; })()`;
        const open = async () => {
            await ctx.goto("/settings?tab=interface");
            await ctx.waitFor(`(() => { const r = ${read}; return !!r && r.vis && r.there; })()`, 15000, "the Refract tagger switch in Settings");
            return ctx.ev(read);
        };
        try {
            await ctx.settings({ [SWITCH_KEY]: null });
            const off = await open();
            if (!/^Tagger for scenes, performers, studios and tags$/.test(off.label.trim())) throw fail(`the tagger row is labelled "${off.label}"`);
            if (off.help < 40) throw fail("the tagger row has no help text");
            if (off.on) throw fail("the switch shows on with nothing stored (the default is off)");
            await ctx.settings({ [SWITCH_KEY]: "1" });
            const on = await open();
            if (!on.on) throw fail(`the switch shows off with ${SWITCH_KEY} stored as "1"`);
            return `"${off.label.trim()}" shows, off by default and on once stored`;
        } finally {
            await ctx.settings({ [SWITCH_KEY]: null });
        }
    },
};

export default [pixiOnce, ...CANVASES.map(draws), taggerOff, taggerOn, taggerSetting];
