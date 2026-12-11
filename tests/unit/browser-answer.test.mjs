// tests/lib/browser.mjs awaitAnswer(): a command the browser never answers
// fails after a time limit instead of holding the run for good (Firefox
// once lost a script.evaluate after a navigation and the gate waited half
// an hour), and the loss is counted so the runner can open a new tab.
import { test } from "node:test";
import assert from "node:assert/strict";
import { awaitAnswer } from "../lib/browser.mjs";

function ask(owner, pend, i, ms) {
    return new Promise((res, rej) => awaitAnswer(owner, pend, i, "script.evaluate", res, rej, ms));
}

test("a command with no answer fails after the limit and is counted", async () => {
    const owner = { lost: 0 };
    const pend = new Map();
    const p = ask(owner, pend, 1, 30);
    assert.equal(pend.size, 1);
    await assert.rejects(p, /script\.evaluate: the browser gave no answer in 0\.03s/);
    assert.equal(owner.lost, 1);
    assert.equal(pend.size, 0, "the dropped command is no longer waited for");
});

test("an answer in time is passed on and stops the clock", async () => {
    const owner = { lost: 0 };
    const pend = new Map();
    const p = ask(owner, pend, 7, 30);
    pend.get(7).res({ ok: 1 });
    pend.delete(7);
    assert.deepEqual(await p, { ok: 1 });
    await new Promise((r) => setTimeout(r, 60));
    assert.equal(owner.lost, 0, "an answered command is never counted as lost");
});

test("an error answer is passed on as it is, not counted as lost", async () => {
    const owner = { lost: 0 };
    const pend = new Map();
    const p = ask(owner, pend, 3, 30);
    pend.get(3).rej(new Error("script.evaluate: no such frame"));
    pend.delete(3);
    await assert.rejects(p, /no such frame/);
    await new Promise((r) => setTimeout(r, 60));
    assert.equal(owner.lost, 0);
});
