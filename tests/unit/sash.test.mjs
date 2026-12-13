// The tier sash on the canvas cards (grid/src/sash.ts): each tier's whole
// palette, as 16_playing_card.css paints it on Stash's own card. The scene
// grid and the home rows once kept their own flat bake, so a Perfect scene
// card was a white bar on /scenes and a rainbow on a group's Scenes tab
// (forum #242).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { src } from "./lib/ts-hooks.mjs";

const S = await import(src("grid/src/sash.ts"));
const PT = await import(src("grid/src/tiers.ts"));
const ST = await import(src("grid-scenes/src/tiers.ts"));

// A context that writes down the colours it is handed.
function fakeCtx() {
    const grads = [];
    const ctx = {
        grads, fills: [], shadows: [],
        createLinearGradient() { const g = { stops: [], addColorStop(at, c) { this.stops.push([at, c]); } }; grads.push(g); return g; },
        fillRect() { ctx.fills.push(ctx.fillStyle); ctx.shadows.push(ctx.shadowColor); },
        set fillStyle(v) { this._f = v; }, get fillStyle() { return this._f; },
    };
    return ctx;
}
const tier = (table, name) => table.ALL_TIERS.find((t) => t.name === name);
const colours = (g) => g.stops.map(([, c]) => c.replace(/\s+/g, ""));

test("Perfect's sash is the rainbow on both tier tables, never a white bar", () => {
    for (const table of [PT, ST]) {
        const ctx = fakeCtx();
        S.paintSashBody(ctx, tier(table, "perfect"), 154, 18);
        const c = colours(ctx.grads[0]);
        assert.ok(c.includes("rgba(255,107,157,0.8)"), `pink ends: ${c}`);
        assert.ok(c.includes("rgba(253,230,138,0.9)") && c.includes("rgba(147,197,253,0.9)") && c.includes("rgba(240,171,252,0.9)"), `gold, blue and violet: ${c}`);
        assert.ok(!c.some((x) => x.startsWith("rgba(255,255,255")), `no white in the body: ${c}`);
        assert.equal(ctx.fills.at(-1), "rgba(255,255,255,0.9)", "Perfect's rules are white");
    }
});

test("Legendary's sash runs pink, blue, purple; the others are their one colour", () => {
    for (const table of [PT, ST]) {
        const ctx = fakeCtx();
        const L = tier(table, "legendary");
        S.paintSashBody(ctx, L, 154, 18);
        const c = colours(ctx.grads[0]);
        const rgb = (v) => v.join(",");
        assert.ok(c.some((x) => x.startsWith(`rgba(${rgb(L.color2)},`)) && c.some((x) => x.startsWith(`rgba(${rgb(L.color3)},`)), `blue and purple in it: ${c}`);
        for (const name of ["bronze", "silver", "gold", "diamond"]) {
            const t = tier(table, name);
            const k = fakeCtx();
            S.paintSashBody(k, t, 154, 18);
            assert.ok(colours(k.grads[0]).every((x) => x.startsWith(`rgba(${rgb(t.color)},`)), `${name} is its own colour only`);
        }
    }
});

test("Perfect's letters are a rainbow on a performer card and the bright face on a scene card", () => {
    const P = tier(ST, "perfect");
    const perf = colours(S.sashLabelFill(fakeCtx(), P, 154, 18, true));
    const scene = colours(S.sashLabelFill(fakeCtx(), P, 154, 18, false));
    assert.ok(perf.includes("rgba(134,239,172,1)"), `performer letters carry the green: ${perf}`);
    assert.ok(scene.includes("rgba(255,255,255,0.95)") && !scene.includes("rgba(134,239,172,1)"), `scene letters are bright-white-bright: ${scene}`);
    const L = tier(ST, "legendary");
    for (const rainbow of [true, false]) {
        const c = colours(S.sashLabelFill(fakeCtx(), L, 154, 18, rainbow));
        assert.ok(c.some((x) => x.startsWith(`rgba(${L.color2.join(",")},`)), `Legendary letters carry blue either way: ${c}`);
    }
});

test("every canvas that bakes a sash paints it through the one painter", () => {
    const read = (rel) => readFileSync(new URL("../../" + rel, import.meta.url), "utf8");
    for (const [file, fn] of [["grid/src/renderer.ts", "function bakeOverlay("], ["grid-scenes/src/renderer.ts", "function bakeRibbon("], ["pages-front/src/frame.ts", "export function bakeTierOverlay("]]) {
        const s = read(file);
        const at = s.indexOf(fn);
        assert.ok(at > 0, `${file} still has ${fn}`);
        const body = s.slice(at, s.indexOf("\n}\n", at));
        assert.ok(body.includes("paintSashBody(ctx, tier"), `${file}'s ${fn} paints its sash through paintSashBody`);
        assert.ok(body.includes("sashLabelFill(ctx, tier"), `${file}'s ${fn} fills its label through sashLabelFill`);
        assert.ok(!/addColorStop\([^)]*tier\.color\b/.test(body), `${file}'s ${fn} has no flat sash of its own left`);
    }
});
