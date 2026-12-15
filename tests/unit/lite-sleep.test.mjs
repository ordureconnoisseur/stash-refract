// Lite's sleeping frame loop (grid/src/liteSleep.ts), which every canvas grid
// and home row runs its frames on: in lite a loop with nothing to do stops
// asking for frames, and input, a wake call or its quarter-second look starts
// it again. Outside lite it asks for every frame, as before.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { src } from "./lib/ts-hooks.mjs";

/* A fake window: display frames and timers run only when the test says. */
let frames = new Map();
let timers = new Map();
let listeners = new Map();
let nextId = 1;
globalThis.window = {
    requestAnimationFrame(fn) { const id = nextId++; frames.set(id, fn); return id; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setTimeout(fn, ms) { const id = nextId++; timers.set(id, { fn, ms }); return id; },
    clearTimeout(id) { timers.delete(id); },
    addEventListener(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, []); listeners.get(ev).push(fn); },
};
globalThis.document = { addEventListener() {} };

const { FrameLoop } = await import(src("grid/src/liteSleep.ts"));

/* One display frame: every callback asked for before it runs once. */
function frame() {
    const now = [...frames.values()];
    frames = new Map();
    for (const fn of now) {
        try { fn(); } catch { /* a throwing body; the loop's own concern */ }
    }
}
function runFrames(n) { for (let i = 0; i < n; i++) frame(); }
function fireTimers() {
    const now = [...timers.values()];
    timers = new Map();
    for (const t of now) t.fn();
}
function fire(ev) { for (const fn of listeners.get(ev) ?? []) fn(); }

const loops = [];
function make(body, lite = () => true) {
    const l = new FrameLoop(body, lite);
    loops.push(l);
    return l;
}
beforeEach(() => {
    for (const l of loops.splice(0)) l.stop();
    frames = new Map();
    timers = new Map();
});

test("outside lite a quiet loop asks for every frame", () => {
    let runs = 0;
    const l = make(() => { runs++; return false; }, () => false);
    l.start();
    runFrames(200);
    assert.equal(runs, 200);
    assert.equal(l.asleep, false);
    assert.equal(l.sleeps, 0);
    assert.equal(frames.size, 1);
});

test("in lite a quiet loop stops asking after 30 frames and arms one look", () => {
    let runs = 0;
    const l = make(() => { runs++; return false; });
    l.start();
    runFrames(100);
    assert.equal(runs, 30);
    assert.equal(l.asleep, true);
    assert.equal(l.sleeps, 1);
    assert.equal(frames.size, 0, "no frame asked for");
    assert.equal(timers.size, 1);
    assert.equal([...timers.values()][0].ms, 250);
});

test("a busy body keeps the loop awake, and the quiet count starts again after it", () => {
    let busyUntil = 50;
    let runs = 0;
    const l = make(() => ++runs <= busyUntil);
    l.start();
    runFrames(79);
    assert.equal(l.asleep, false, "50 busy frames, then 29 quiet");
    frame();
    assert.equal(l.asleep, true);
    assert.equal(runs, 80);
});

test("a wake runs frames again from the next display frame and cancels the look", () => {
    let runs = 0;
    const l = make(() => { runs++; return false; });
    l.start();
    runFrames(30);
    assert.equal(l.asleep, true);
    l.wake();
    assert.equal(timers.size, 0, "the look is cancelled");
    assert.equal(frames.size, 1);
    runFrames(30);
    assert.equal(runs, 60);
    assert.equal(l.asleep, true);
    assert.equal(l.sleeps, 2);
});

test("a wake on an awake loop asks for no second frame", () => {
    const l = make(() => false);
    l.start();
    runFrames(5);
    l.wake();
    l.wake();
    assert.equal(frames.size, 1);
});

test("the look runs one frame's work from a timer and wakes the loop when it finds some", () => {
    let busy = false;
    let runs = 0;
    const l = make(() => { runs++; return busy; });
    l.start();
    runFrames(30);
    fireTimers();
    assert.equal(runs, 31);
    assert.equal(l.asleep, true, "nothing found: still asleep");
    assert.equal(timers.size, 1, "and looks again");
    busy = true;
    fireTimers();
    assert.equal(l.asleep, false, "work found: awake");
    assert.equal(timers.size, 0);
    assert.equal(frames.size, 1);
});

test("page input wakes every sleeping loop", () => {
    const a = make(() => false);
    const b = make(() => false);
    a.start();
    b.start();
    runFrames(30);
    assert.ok(a.asleep && b.asleep);
    for (const ev of ["scroll", "wheel", "pointermove", "pointerdown", "keydown", "touchstart", "resize"]) {
        runFrames(30);
        assert.ok(a.asleep && b.asleep, ev + ": asleep before");
        fire(ev);
        assert.ok(!a.asleep && !b.asleep, ev + " wakes both");
    }
});

test("lite switched off wakes a loop at its next look and keeps it awake", () => {
    let lite = true;
    let runs = 0;
    const l = make(() => { runs++; return false; }, () => lite);
    l.start();
    runFrames(30);
    lite = false;
    fireTimers();
    assert.equal(l.asleep, false);
    runFrames(100);
    assert.equal(runs, 131);
    assert.equal(l.asleep, false);
});

test("stop cancels the frame and the look, and a stopped loop does not wake", () => {
    const l = make(() => false);
    l.start();
    runFrames(30);
    l.stop();
    assert.equal(timers.size, 0);
    l.wake();
    fire("scroll");
    assert.equal(frames.size, 0);
    const m = make(() => true);
    m.start();
    m.stop();
    assert.equal(frames.size, 0);
});

test("a body that throws does not end the loop, in a frame or in a look", () => {
    let mode = "throw";
    const l = make(() => { if (mode === "throw") throw new Error("boom"); return false; });
    l.start();
    runFrames(10);
    assert.equal(frames.size, 1, "still asking");
    mode = "quiet";
    runFrames(30);
    assert.equal(l.asleep, true);
    mode = "throw";
    assert.throws(() => fireTimers());
    assert.equal(l.asleep, false, "a look that threw wakes the loop");
});
