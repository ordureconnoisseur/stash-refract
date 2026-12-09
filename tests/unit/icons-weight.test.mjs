// topbar/src/icons.ts, the parts that need no page: how much smaller a heavy
// (solid) icon is drawn, and the short hash every icon signature is made of.
// cleanSvg needs a real DOM and is in dom.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { src } from "./lib/ts-hooks.mjs";

// icons.ts makes a <template> when it loads; nothing here draws with it.
globalThis.document = { createElement: () => ({}) };

const I = await import(src("topbar/src/icons.ts") + "?expose=scaleFor");
const near = (a, b, eps, what) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a}, wanted ${b}`);

test("scaleFor: an icon with no more ink than an outline keeps its size", () => {
    for (const ink of [0, 0.05, 0.2, 0.25, 0.3, 0.32]) assert.equal(I.scaleFor(ink), 1, `ink ${ink}`);
    for (const bad of [NaN, -1, undefined]) assert.equal(I.scaleFor(bad), 1, `ink ${bad}`);
});

test("scaleFor: heavier icons shrink by (0.25 / ink) ^ 0.35", () => {
    // The two the feature was tuned on (f2f1a52): a filled square and a filled bell.
    near(I.scaleFor(0.628), 0.724, 0.001, "ink 0.628");
    near(I.scaleFor(0.424), 0.831, 0.001, "ink 0.424");
    // Just over the free amount it is already a little smaller.
    assert.ok(I.scaleFor(0.33) < 1);
    // Rounded to three places, so it travels cleanly through a style value.
    for (const ink of [0.33, 0.4, 0.5, 0.628, 0.9]) {
        const s = I.scaleFor(ink);
        assert.equal(Math.round(s * 1000) / 1000, s, `ink ${ink}`);
    }
});

test("scaleFor: never under 0.72, however solid", () => {
    for (const ink of [0.75, 0.9, 1, 5]) assert.equal(I.scaleFor(ink), 0.72, `ink ${ink}`);
    let last = 1;
    for (let ink = 0.3; ink <= 1; ink += 0.01) {
        const s = I.scaleFor(ink);
        assert.ok(s <= last, `goes down as ink goes up (ink ${ink.toFixed(2)})`);
        last = s;
    }
});

test("hash: FNV-1a in base 36, stable across runs", () => {
    // Checked against a plain FNV-1a written out here, plus one pinned
    // value: stored keys (s:<label>:<sig>) already hold these, so a change
    // to hash() would orphan every saved place.
    assert.equal(I.hash(""), (2166136261).toString(36));
    assert.equal(I.hash("Hide watched"), "1mdij1r");
    const fnv = (s) => {
        let h = 2166136261;
        for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
        return (h >>> 0).toString(36);
    };
    for (const s of ["a", "Hide watched", "<svg viewBox=\"0 0 24 24\"></svg>"]) assert.equal(I.hash(s), fnv(s));
    assert.notEqual(I.hash("ab"), I.hash("ba"));
});

test("iconSig: one letter for the kind, then the hash", () => {
    assert.equal(I.iconSig({ t: "letter", ch: "H" }), "lH");
    assert.equal(I.iconSig({ t: "svg", html: "<svg></svg>" }), "s" + I.hash("<svg></svg>"));
    assert.equal(I.iconSig({ t: "mask", url: "u" }), "m" + I.hash("u"));
    assert.equal(I.iconSig({ t: "img", src: "x.png" }), "i" + I.hash("x.png"));
    assert.equal(I.iconSig({ t: "glyph", text: "a", font: "F" }), "g" + I.hash("aF"));
    assert.deepEqual(I.letterIcon("  hide"), { t: "letter", ch: "H" });
    assert.deepEqual(I.letterIcon(""), { t: "letter", ch: "?" });
});
