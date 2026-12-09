// topbar/src/store.ts: the bar's one setting, `refract.topBar`.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { src } from "./lib/ts-hooks.mjs";

// The store reads and writes localStorage through bridge.ts.
const ls = new Map();
globalThis.localStorage = {
    getItem: (k) => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => ls.set(k, String(v)),
    removeItem: (k) => ls.delete(k),
};
const sheets = new Map();
globalThis.document = { getElementById: (id) => sheets.get(id) || null };

const { Store, LINE, RIGHT, oldOrder, forgetOldOrder } = await import(src("topbar/src/store.ts"));
const KEY = "refract.topBar";
const OLD = "refract-nav-order-v1";

const saved = () => JSON.parse(ls.get(KEY));
const put = (v) => ls.set(KEY, typeof v === "string" ? v : JSON.stringify(v));
const loaded = (v) => {
    put(v);
    const s = new Store();
    s.load();
    return s;
};
const all = (s) => new Set(s.list.filter((k) => k !== LINE && k !== RIGHT));

beforeEach(() => {
    ls.clear();
    sheets.clear();
});

test("nothing stored: empty, not known", () => {
    const s = new Store();
    assert.equal(s.load(), true);
    assert.equal(s.known, false);
    assert.deepEqual(s.list, [LINE, RIGHT]);
});

test("load says whether the setting changed since the last read", () => {
    put({ v: 1, order: ["a"], line: 1, right: 1, open: false });
    const s = new Store();
    assert.equal(s.load(), true);
    assert.equal(s.load(), false);
    put({ v: 1, order: ["b"], line: 1, right: 1, open: false });
    assert.equal(s.load(), true);
    assert.deepEqual(s.keysIn(0), ["b"]);
});

test("order, line and right split the keys into the three zones", () => {
    const s = loaded({ v: 1, order: ["a", "b", "c", "d", "e"], line: 2, right: 4, open: true });
    assert.equal(s.known, true);
    assert.equal(s.open, true);
    assert.deepEqual(s.keysIn(0), ["a", "b"]);
    assert.deepEqual(s.keysIn(1), ["c", "d"]);
    assert.deepEqual(s.keysIn(2), ["e"]);
    assert.equal(s.zoneOf("a"), 0);
    assert.equal(s.zoneOf("d"), 1);
    assert.equal(s.zoneOf("e"), 2);
    assert.equal(s.zoneOf("zz"), -1);
});

test("save writes back what load reads", () => {
    const s = new Store();
    s.load();
    for (const k of ["a", "b"]) s.append(k, 0);
    s.append("c", 1);
    s.append("x", 2);
    s.open = true;
    s.save(all(s));
    assert.deepEqual(saved(), { v: 1, order: ["a", "b", "c", "x"], line: 2, right: 3, open: true });
    const t = new Store();
    t.load();
    assert.deepEqual(t.list, s.list);
    // Saving marks the store's own write as read: no reload for it.
    assert.equal(s.load(), false);
});

test("a move is one splice: insertBefore a marker crosses the line", () => {
    const s = loaded({ v: 1, order: ["a", "b", "c"], line: 3, right: 3, open: false });
    s.insertBefore("a", RIGHT);
    assert.deepEqual(s.keysIn(0), ["b", "c"]);
    assert.deepEqual(s.keysIn(1), ["a"]);
    s.insertBefore("a", "b");
    assert.deepEqual(s.keysIn(0), ["a", "b", "c"]);
    s.insertBefore("c", null);
    assert.deepEqual(s.keysIn(2), ["c"]);
    s.insertBefore("b", "not-there");
    assert.deepEqual(s.list.at(-1), "b");
});

test("placeRight keeps Stash's tools in their default order", () => {
    const defaults = ["new", "c:gs-trigger", "i:refract-mvwall-item", "k:/stats", "help", "k:/settings"];
    const s = loaded({ v: 1, order: ["a", "k:/settings"], line: 1, right: 1, open: false });
    s.placeRight("new", defaults);
    s.placeRight("k:/stats", defaults);
    s.placeRight("i:plugin", defaults);
    assert.deepEqual(s.keysIn(2), ["new", "k:/stats", "k:/settings", "i:plugin"]);
});

test("damaged settings are read safely", () => {
    for (const bad of ["not json", "null", "[]", '{"order":"a"}', '{"v":1}']) {
        const s = loaded(bad);
        assert.equal(s.known, false, bad);
        assert.deepEqual(s.list, [LINE, RIGHT]);
    }
    const s = loaded({ v: 1, order: ["a", "a", 7, "", LINE, RIGHT, "x".repeat(301), "b"], line: 99, right: -5, open: "yes" });
    assert.deepEqual(s.keysIn(0), ["a", "b"], "duplicates, non-strings, markers and keys over 300 characters dropped");
    assert.deepEqual(s.keysIn(1), [], "line clamped to the key count, right to the line");
    assert.equal(s.open, false, "open only when it is exactly true");
    const f = loaded({ v: 1, order: ["a", "b"], line: 0.6, right: "x", open: true });
    assert.deepEqual(f.keysIn(0), ["a"], "a fractional line rounds");
    assert.deepEqual(f.keysIn(1), ["b"], "a missing right means everything after the line");
});

test("at most 160 keys are read, and own is kept to strings, 40 of them", () => {
    const order = Array.from({ length: 200 }, (_, i) => "k" + i);
    const own = [1, "a", ...Array.from({ length: 50 }, (_, i) => "o" + i)];
    const s = loaded({ v: 1, order, line: 200, right: 200, open: false, own });
    assert.equal(all(s).size, 160);
    assert.equal(s.own.size, 40);
    assert.ok(!s.own.has(1));
});

test("cap: past 160 keys, keys not on the bar go first, from the end of the hidden group", () => {
    const s = new Store();
    s.load();
    for (let i = 0; i < 100; i++) s.append("f" + i, 0);
    for (let i = 0; i < 100; i++) s.append("h" + i, 1);
    s.append("r0", 2);
    const present = new Set([...all(s)].filter((k) => !/^h[5-9]\d$/.test(k)));
    s.cap(present);
    assert.equal(all(s).size, 160);
    // 201 keys, 41 too many: the absent h99 back to h59 go.
    assert.ok(s.has("h50") && s.has("h58"), "the earlier absent keys behind the line stay");
    assert.ok(!s.has("h59") && !s.has("h99"), "the last absent keys behind the line went first");
    assert.ok(s.has("f99") && s.has("r0"), "keys on the bar are never dropped");
    s.cap(present);
    assert.equal(all(s).size, 160, "a second cap changes nothing");
});

test("aliases: only s: keys pointing at a placed key, at most 40, are read", () => {
    const order = ["s:Hide watched:abc", "i:x", ...Array.from({ length: 50 }, (_, i) => `s:t${i}:z`)];
    const alias = {
        "s:Show watched:def": "s:Hide watched:abc",
        "i:y": "s:Hide watched:abc",
        "s:a:1": "i:x",
        "s:b:1": "s:gone:1",
        "s:same:1": "s:same:1",
    };
    for (let i = 0; i < 50; i++) alias[`s:u${i}:z`] = `s:t${i}:z`;
    const s = loaded({ v: 1, order, line: order.length, right: order.length, open: false, alias });
    assert.equal(s.alias.get("s:Show watched:def"), "s:Hide watched:abc");
    for (const k of ["i:y", "s:a:1", "s:b:1", "s:same:1"]) assert.ok(!s.alias.has(k), k);
    assert.equal(s.alias.size, 40);
});

test("aliases: save keeps the 40 newest and drops ones that no longer point anywhere", () => {
    const s = new Store();
    s.load();
    s.append("s:keep:1", 0);
    for (let i = 0; i < 45; i++) s.alias.set(`s:a${i}:1`, "s:keep:1");
    s.alias.set("s:dead:1", "s:gone:1");
    s.append("s:placed:1", 0);
    s.alias.set("s:placed:1", "s:keep:1");
    s.save(all(s));
    const a = saved().alias;
    assert.equal(Object.keys(a).length, 40);
    assert.ok(!("s:a0:1" in a) && !("s:a4:1" in a), "the five oldest went");
    assert.ok("s:a5:1" in a && "s:a44:1" in a, "the 40 newest stayed");
    assert.ok(!("s:dead:1" in a), "an alias to a key no longer placed went");
    assert.ok(!("s:placed:1" in a), "an alias for a key that has its own place went");
});

test("learn: a button's new label points at the key that holds its place", () => {
    const s = loaded({ v: 1, order: ["s:Hide watched:a", "x", "s:Show watched:b"], line: 2, right: 3, open: false, own: ["s:Show watched:b"] });
    assert.equal(s.resolve("s:Show watched:b"), "s:Show watched:b");
    assert.equal(s.learn("s:Show watched:b", "s:Hide watched:a"), true);
    assert.equal(s.resolve("s:Show watched:b"), "s:Hide watched:a");
    assert.ok(!s.has("s:Show watched:b"), "the stray place the new label had is gone");
    assert.ok(!s.own.has("s:Show watched:b"));
    assert.equal(s.learn("s:Show watched:b", "s:Hide watched:a"), false, "learning it again changes nothing");
    assert.equal(s.learn("k", "k"), false);
    // A third label: older aliases follow to the same place.
    s.learn("s:Third:c", "s:Hide watched:a");
    assert.equal(s.resolve("s:Third:c"), "s:Hide watched:a");
    // An alias whose target has gone resolves to itself.
    s.remove("s:Hide watched:a");
    assert.equal(s.resolve("s:Show watched:b"), "s:Show watched:b");
});

test("learn re-points aliases that pointed at the label being folded in", () => {
    const s = new Store();
    s.load();
    s.append("s:A:1", 0);
    s.alias.set("s:C:1", "s:B:1");
    s.learn("s:B:1", "s:A:1");
    assert.equal(s.alias.get("s:C:1"), "s:A:1");
});

test("old nav order: read with route aliases folded, bad values ignored", () => {
    assert.deepEqual(oldOrder({}), []);
    ls.set(OLD, JSON.stringify(["k:/movies", "k:/scenes", 5, "i:plugin"]));
    assert.deepEqual(oldOrder({ "/movies": "/groups" }), ["k:/groups", "k:/scenes", "i:plugin"]);
    ls.set(OLD, "{broken");
    assert.deepEqual(oldOrder({}), []);
    ls.set(OLD, JSON.stringify({ a: 1 }));
    assert.deepEqual(oldOrder({}), []);
});

test("Reset forgets the old nav order and empties its style rules", () => {
    ls.set(OLD, JSON.stringify(["k:/scenes"]));
    const sheet = { textContent: "nav .x { order: 2 }" };
    sheets.set("st-nav-order-style", sheet);
    forgetOldOrder();
    assert.equal(ls.has(OLD), false);
    assert.equal(sheet.textContent, "");
    sheets.clear();
    forgetOldOrder();
});
