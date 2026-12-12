// Settings > Interface > Refract, and lite mode.
import { fail, JS } from "../harness.mjs";

async function openSettings(ctx) {
    await ctx.goto("/settings?tab=interface");
    await ctx.waitFor(`(() => { ${JS.visible}; return __laid(document.querySelector("#refract-settings-section #plugin-refract-accent")); })()`, 15000, "the Refract section with its accent row");
    await ctx.settle();
}

// What each swatch must give --accent (css/01_tokens.css).
const ACCENTS = { Orange: "#f97316", Blue: "#3b82f6" };
const ACCENT_NOW = `getComputedStyle(document.body).getPropertyValue("--accent").trim().toLowerCase()`;

const swatch = (name) => `#refract-settings-section .refract-accent-swatch[aria-label="${name}"]`;

export const settingsAccent = {
    id: "settings/accent",
    title: "the Refract section renders and an accent swatch recolours the page",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await ctx.goto("/settings?tab=interface");
        await ctx.settings({ "refract.accent": null });
        await openSettings(ctx);
        const st = await ctx.ev(`(() => { const s = document.getElementById("refract-settings-section");
          return { swatches: s.querySelectorAll(".refract-accent-swatch").length, rows: s.querySelectorAll(".setting").length, on: (s.querySelector(".refract-accent-swatch.is-active") || {}).ariaLabel || null }; })()`);
        if (st.swatches < 7) throw fail(`only ${st.swatches} accent swatches`);
        if (st.on !== "Orange") throw fail(`the default accent is "${st.on}", not Orange`);
        const click = async (name) => {
            const c = await ctx.ev(`(() => { const b = document.querySelector(${JSON.stringify(swatch(name))}); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
            await ctx.frames(2);
            const c2 = await ctx.ev(`(() => { const r = document.querySelector(${JSON.stringify(swatch(name))}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
            if (ctx.vp === "phone") await ctx.page.tap(c2.x, c2.y);
            else await ctx.page.click(c2.x, c2.y);
            return c;
        };
        try {
            const before = await ctx.ev(ACCENT_NOW);
            if (before !== ACCENTS.Orange) throw fail(`--accent is ${before || "not set"} before any change, not Orange's ${ACCENTS.Orange}`);
            await click("Blue");
            await ctx.waitFor(`document.body.classList.contains("refract-blue")`, 3000, "body.refract-blue after a click on Blue");
            const pressed = await ctx.ev(`document.querySelector(${JSON.stringify(swatch("Blue"))}).getAttribute("aria-pressed")`);
            if (pressed !== "true") throw fail("the Blue swatch does not say it is pressed");
            const blue = await ctx.waitFor(`${ACCENT_NOW} === ${JSON.stringify(ACCENTS.Blue)} && ${ACCENT_NOW}`, 2000, "--accent to turn Blue").catch(() => null);
            if (!blue) throw fail(`Blue gave body.refract-blue, but --accent is ${(await ctx.ev(ACCENT_NOW)) || "not set"}, not ${ACCENTS.Blue}`);
            await click("Orange");
            await ctx.waitFor(`!Array.from(document.body.classList).some((c) => /^refract-(blue|pink|red|yellow|purple|green|teal)$/.test(c))`, 3000, "the accent class to go after a click on Orange");
            const orange = await ctx.waitFor(`${ACCENT_NOW} === ${JSON.stringify(ACCENTS.Orange)} && ${ACCENT_NOW}`, 2000, "--accent to turn Orange").catch(() => null);
            if (!orange) throw fail(`after Orange --accent is ${await ctx.ev(ACCENT_NOW)}, not ${ACCENTS.Orange}`);
            return `${st.swatches} swatches, ${st.rows} setting rows; Blue gave --accent ${blue}, Orange gave ${orange} back`;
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
            await ctx.waitFor(`(() => { ${JS.visible}; const e = document.getElementById("plugin-refract-ascension-history"); if (!e) return false; e.scrollIntoView({ block: "center" }); return __vis(e) && !!document.getElementById("refract-ascension-history-toggle"); })()`, 8000, "the Ascension match history switch");
        } catch {
            const asc = await ctx.ev(`!!document.querySelector(".hon-battle-rank-badge, [data-plugin='hotornot']")`);
            throw fail(`no Ascension history switch, although performer ${ctx.ids.performerAscension} holds hotornot_stats${asc ? "" : " (Ascension is not installed)"}`);
        }
        return "the switch shows (Ascension is not installed, performer data is)";
    },
};

// Lite mode: the lite stylesheet applies, and the canvas pages stop drawing
// once nothing moves. WebGL draw calls are counted by the page guard
// (window.__smoke.draws).
//
// The style token: lite pins the glass platforms (the navbar among them)
// to an opaque rgb(35, 35, 35) (css/15_lite.css, section 4), where the
// full look has a see-through glass fill.
const LITE_NAV = "rgb(35, 35, 35)";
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
                const nav = await ctx.ev(`(() => { const n = document.querySelector("nav.top-nav"); return n ? getComputedStyle(n).backgroundColor : null; })()`);
                if (nav !== LITE_NAV) bad.push(`${name}: lite mode is on but the navbar's fill is ${nav}, not lite's ${LITE_NAV} (is css/15_lite.css applied?)`);
                // The pointer rests in a corner, away from every card. At
                // rest means: no draw for 2 s, within 12 s of arriving.
                await ctx.page.mouse("move", 1595, 995);
                const t0 = Date.now();
                let last = Date.now();
                let n = await ctx.ev("window.__smoke.draws");
                const first = n;
                let rest = false;
                while (Date.now() - t0 < ctx.t(12000)) {
                    await ctx.sleep(250);
                    const m = await ctx.ev("window.__smoke.draws");
                    if (m !== n) {
                        n = m;
                        last = Date.now();
                    } else if (Date.now() - last >= 2000) {
                        rest = true;
                        break;
                    }
                }
                const a = await ctx.ev("window.__smoke.draws");
                await ctx.sleep(1000);
                const rate = (await ctx.ev("window.__smoke.draws")) - a;
                if (!first && !a) bad.push(`${name}: no WebGL draws counted at all (is the counter working?)`);
                else if (!rest || rate > 0) bad.push(`${name}: still drawing ${rate} a second after ${((Date.now() - t0) / 1000).toFixed(0)}s`);
                out.push(`${name} at rest after ${((last - t0) / 1000).toFixed(1)}s, navbar ${nav}`);
            }
        } finally {
            await ctx.settings({ "refract.liteMode": null });
        }
        if (bad.length) throw fail(bad.join("; "));
        return `at rest: ${out.join(", ")}`;
    },
};

// "Reset card customiser" puts every card element, and the place of each
// one that has a place, back to how Refract ships, on the server and on
// the page after its reload, and leaves the settings that reach past the
// cards alone. The two items that ship differently are the ones a reset
// can get wrong: the Scene code ships OFF and the image card's title ships
// SHOWN, so a reset that cleared one by writing "shown" or "hidden" for
// everything would turn the code on or the titles off.
const RESET_SET = {
    "refract.scHideCode": "0", "refract.scCodeSide": "pill", "refract.imHideTitle": "1",
    "refract.scHideRating": "1", "refract.scStudioSide": "left", "refract.minimalCards": "classic",
};
const RESET_CLEARS = ["refract.scHideCode", "refract.scCodeSide", "refract.imHideTitle", "refract.scHideRating", "refract.scStudioSide"];
const RESET_KEEPS = { "refract.minimalCards": "classic" };
const BODY = `Array.from(document.body.classList).filter((c) => /^refract-(sc|im)-/.test(c) || c === "refract-minimal-cards").sort()`;

export const customiserReset = {
    id: "settings/card-customiser-reset",
    title: "Reset card customiser puts the scene code back off and the image card title back on, and leaves the card style alone",
    vp: ["desktop"],
    async run(ctx) {
        const undo = Object.fromEntries(Object.keys(RESET_SET).map((k) => [k, null]));
        await ctx.goto("/settings?tab=interface");
        await ctx.settings(RESET_SET);
        try {
            await ctx.goto("/settings?tab=interface");
            const btn = `Array.from(document.querySelectorAll("button")).find((b) => b.textContent.trim() === "Reset card customiser")`;
            await ctx.waitFor(`(() => { ${JS.visible}; return __laid(${btn}); })()`, 20000, "the Reset card customiser button");
            const before = await ctx.ev(BODY);
            for (const c of ["refract-sc-code-pill", "refract-im-hide-title", "refract-sc-hide-rating"]) {
                if (!before.includes(c)) throw fail(`before the reset the body lacks ${c} (has ${before.join(", ") || "none"}), so the stored settings did not apply`);
            }
            if (before.includes("refract-sc-hide-code")) throw fail("before the reset the Scene code is still off; the stored \"0\" did not apply");

            // The reset asks first: answer yes, as a user would.
            await ctx.ev(`(window.confirm = () => true, window.__refractBeforeReset = 1, true)`);
            // Measured after the scroll has settled: the preview card above
            // it is still loading its picture, and the page moves with it.
            await ctx.ev(`(${btn}).scrollIntoView({ block: "center" }), true`);
            await ctx.settle();
            const c = await ctx.ev(`(() => { const r = (${btn}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
            const hit = await ctx.ev(`(() => { const e = document.elementFromPoint(${c.x}, ${c.y}); return !!e && e.closest("button") === (${btn}); })()`);
            if (!hit) throw fail("the Reset card customiser button is covered where the check would click it");
            await ctx.page.click(c.x, c.y);
            await ctx.waitFor(`!window.__refractBeforeReset && document.body && document.body.classList.contains("stash-liquid-glass")`, 15000, "the page to reload after the reset");

            const server = await ctx.stash.refract();
            const left = RESET_CLEARS.filter((k) => k in server);
            if (left.length) throw fail(`after the reset the server still holds ${left.map((k) => `${k}=${JSON.stringify(server[k])}`).join(", ")}`);
            for (const [k, v] of Object.entries(RESET_KEEPS)) {
                if (server[k] !== v) throw fail(`the reset changed ${k}: the server holds ${JSON.stringify(server[k] ?? null)}, not ${JSON.stringify(v)} (only card elements and their places are reset)`);
            }
            const stored = await ctx.ev(`${JSON.stringify(RESET_CLEARS)}.filter((k) => localStorage.getItem(k) !== null)`);
            if (stored.length) throw fail(`after the reset this browser still stores ${stored.join(", ")}`);

            const after = await ctx.waitFor(`(() => { const c = ${BODY}; return c.includes("refract-sc-hide-code") ? c : false; })()`, 8000, "the Scene code to be off again (body.refract-sc-hide-code)");
            const wrong = ["refract-sc-code-pill", "refract-sc-code-instead", "refract-im-hide-title", "refract-sc-hide-rating"].filter((x) => after.includes(x));
            if (wrong.length) throw fail(`after the reset the body still has ${wrong.join(", ")}`);
            return `the server and this browser dropped ${RESET_CLEARS.length} card keys and kept minimalCards="classic"; the body went from ${before.join(" ")} to ${after.join(" ")}`;
        } finally {
            await ctx.settings(undo);
        }
    },
};

export default [settingsAccent, settingsAscension, customiserReset, liteQuiet];
