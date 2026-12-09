// Settings > Interface > Refract, and lite mode.
import { fail, JS } from "../harness.mjs";

async function openSettings(ctx) {
    await ctx.goto("/settings?tab=interface");
    await ctx.waitFor(`(() => { ${JS.visible}; return __vis(document.querySelector("#refract-settings-section #plugin-refract-accent")); })()`, 15000, "the Refract section with its accent row");
    await ctx.sleep(600);
}

const swatch = (name) => `#refract-settings-section .refract-accent-swatch[aria-label="${name}"]`;

export const settingsAccent = {
    id: "settings/accent",
    title: "the Refract section renders and an accent swatch recolours the page",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await openSettings(ctx);
        const st = await ctx.ev(`(() => { const s = document.getElementById("refract-settings-section");
          return { swatches: s.querySelectorAll(".refract-accent-swatch").length, rows: s.querySelectorAll(".setting").length, on: (s.querySelector(".refract-accent-swatch.is-active") || {}).ariaLabel || null }; })()`);
        if (st.swatches < 7) throw fail(`only ${st.swatches} accent swatches`);
        if (st.on !== "Orange") throw fail(`the default accent is "${st.on}", not Orange`);
        const click = async (name) => {
            const c = await ctx.ev(`(() => { const b = document.querySelector(${JSON.stringify(swatch(name))}); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
            await ctx.sleep(200);
            const c2 = await ctx.ev(`(() => { const r = document.querySelector(${JSON.stringify(swatch(name))}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
            if (ctx.vp === "phone") await ctx.page.tap(c2.x, c2.y);
            else await ctx.page.click(c2.x, c2.y);
            return c;
        };
        try {
            await click("Blue");
            await ctx.waitFor(`document.body.classList.contains("refract-blue")`, 3000, "body.refract-blue after a click on Blue");
            const pressed = await ctx.ev(`document.querySelector(${JSON.stringify(swatch("Blue"))}).getAttribute("aria-pressed")`);
            if (pressed !== "true") throw fail("the Blue swatch does not say it is pressed");
            const accent = await ctx.ev(`getComputedStyle(document.body).getPropertyValue("--accent").trim() || getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()`);
            await click("Orange");
            await ctx.waitFor(`!Array.from(document.body.classList).some((c) => /^refract-(blue|pink|red|yellow|purple|green|teal)$/.test(c))`, 3000, "the accent class to go after a click on Orange");
            return `${st.swatches} swatches, ${st.rows} setting rows; Blue gave body.refract-blue${accent ? ` (--accent ${accent})` : ""}, Orange took it off`;
        } finally {
            await ctx.settings({ "refract.accent": null });
        }
    },
};

export const settingsAscension = {
    id: "settings/ascension-switch",
    title: "the Ascension history switch is offered when performers hold its data and the plugin is off",
    vp: ["desktop"],
    async run(ctx) {
        await openSettings(ctx);
        try {
            await ctx.waitFor(`(() => { ${JS.visible}; return __vis(document.getElementById("plugin-refract-ascension-history")) && !!document.getElementById("refract-ascension-history-toggle"); })()`, 8000, "the Ascension match history switch");
        } catch {
            const asc = await ctx.ev(`!!document.querySelector(".hon-battle-rank-badge, [data-plugin='hotornot']")`);
            throw fail(`no Ascension history switch, although performer ${ctx.ids.performerAscension} holds hotornot_stats${asc ? "" : " (Ascension is not installed)"}`);
        }
        return "the switch shows (Ascension is not installed, performer data is)";
    },
};

// Lite mode: the canvas pages stop drawing once nothing moves. WebGL draw
// calls are counted by the page guard (window.__smoke.draws).
const LITE_PAGES = [
    ["/", "home", ".refract-front-canvas"],
    ["/performers", "performers", ".refract-grid-canvas"],
    ["/studios", "studios", ".refract-eg-canvas, .refract-grid-canvas"],
];

export const liteQuiet = {
    id: "lite/canvas-pages-rest",
    title: "with lite mode on, the canvas pages stop drawing at rest",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        await ctx.settings({ "refract.liteMode": "1" });
        const out = [];
        const bad = [];
        try {
            for (const [p, name, sel] of LITE_PAGES) {
                await ctx.goto(p);
                await ctx.waitFor(`document.body.classList.contains("refract-lite")`, 5000, "body.refract-lite");
                await ctx.waitFor(`document.querySelector(${JSON.stringify(sel)})`, 15000, `the ${name} canvas`);
                // The pointer rests in a corner, away from every card.
                await ctx.page.mouse("move", 1595, 995);
                await ctx.sleep(6000);
                const a = await ctx.ev("window.__smoke.draws");
                await ctx.sleep(2000);
                const b = await ctx.ev("window.__smoke.draws");
                const rate = (b - a) / 2;
                if (!a) bad.push(`${name}: no WebGL draws counted at all (is the counter working?)`);
                else if (rate > 0) bad.push(`${name}: ${rate} draws a second at rest`);
                out.push(`${name} ${rate}/s`);
            }
        } finally {
            await ctx.settings({ "refract.liteMode": null });
        }
        if (bad.length) throw fail(bad.join("; "));
        return `at rest: ${out.join(", ")}`;
    },
};

export default [settingsAccent, settingsAscension, liteQuiet];
