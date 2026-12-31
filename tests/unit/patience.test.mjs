// How long a smoke check waits (tests/smoke/harness.mjs, patience).
import test from "node:test";
import assert from "node:assert/strict";
import { patience } from "../smoke/harness.mjs";

// Looks taken when each one costs `cost` ms, and when it stopped.
function run(ms, looks, cost) {
    let t = 0;
    const more = patience(ms, looks, () => t);
    let n = 0;
    while (more()) { n++; t += cost; }
    return { n, t };
}

test("a page that answers at once is given up on when the time is up", () => {
    assert.deepEqual(run(10000, 40, 100), { n: 100, t: 10000 });
});

test("a page that answers slowly gets its looks before it is given up on", () => {
    assert.deepEqual(run(1500, 6, 800), { n: 6, t: 4800 });
});

test("four times the time is the end, however few looks there were", () => {
    assert.deepEqual(run(1500, 6, 5000), { n: 2, t: 10000 });
});
