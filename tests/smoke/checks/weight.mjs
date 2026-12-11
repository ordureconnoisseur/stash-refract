// What Refract ships on every page load, and that the lighter build still
// draws. Audit 2026-12, the weight lane.
//
// The four canvas bundles (grid, grid-entities, grid-scenes, pages-front)
// once each compiled their own copy of Pixi, so Stash served it four times
// in its one plugin script. They now read one shared copy off
// `window.RefractPixi` (pixi/), and these checks hold that: Pixi is in the
// served script exactly once, and every canvas grid still puts pixels on
// the screen with it.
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

export default [pixiOnce, ...CANVASES.map(draws)];
