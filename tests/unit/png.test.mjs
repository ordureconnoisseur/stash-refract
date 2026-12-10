// tests/lib/png.mjs flatness(): the smoke suite's blank-screen guard. A
// black sheet over the whole page must read as flat even when the page
// scrolls, because the scrollbar is drawn beside the page, outside the
// sheet (the mutation run of 2026-12-10 let five desktop pages through
// that way).
import { test } from "node:test";
import assert from "node:assert/strict";
import { flatness } from "../lib/png.mjs";

// A w x h RGB picture filled by fn(x, y) -> [r, g, b].
function picture(w, h, fn) {
    const data = new Uint8Array(w * h * 3);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) data.set(fn(x, y), (y * w + x) * 3);
    }
    return { w, h, ch: 3, data };
}

test("one colour everywhere is flat", () => {
    const f = flatness(picture(400, 250, () => [0, 0, 0]));
    assert.equal(f.flat, true);
    assert.equal(f.colour, "#000000");
});

test("a page with something on it is not flat", () => {
    const f = flatness(picture(400, 250, (x, y) => (x > 100 && x < 200 && y > 50 && y < 120 ? [240, 240, 240] : [10, 10, 10])));
    assert.equal(f.flat, false);
});

test("a black sheet beside a scrollbar is flat once the scrollbar is left out", () => {
    // 400 wide at a quarter scale: the page is 396, the scrollbar the last 4.
    const png = picture(400, 250, (x) => (x >= 396 ? [139, 139, 139] : [0, 0, 0]));
    assert.equal(flatness(png).flat, false, "the scrollbar alone breaks the reading");
    assert.equal(flatness(png, { width: 396 }).flat, true);
});

test("a crop never reads outside the picture", () => {
    const png = picture(40, 30, () => [5, 5, 5]);
    assert.equal(flatness(png, { width: 4000, height: 3000 }).flat, true);
    assert.equal(flatness(png, { width: 0, height: 0 }).flat, true);
});
