// tests/lib/guard.mjs: the smoke suite's write guard. It lets one write
// through (Refract saving its settings) and must refuse everything else,
// however the document is dressed up. The old guard was a regular
// expression over the request text, and the review of 2026-12-09 got two
// writes past it: a second mutation in the same document, and the allowed
// text inside a comment. Both are here, with more of the same kind.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { gqlDocument, judgeQuery, judgePermit, PRELOAD, TAKE } from "../lib/guard.mjs";
import { roLoopsTooMany } from "../smoke/harness.mjs";

const REFRACT = 'mutation($v: Any){ configureUISetting(key: "refract", value: $v) }';
const OLD_ALLOW = /configureUISetting\s*\(\s*key:\s*"refract"/;

const allowed = (q) => assert.deepEqual(judgeQuery(q), { write: true, allowed: true, what: 'configureUISetting(key: "refract")' }, q);
const blocked = (q) => {
    const v = judgeQuery(q);
    assert.equal(v.write, true, q);
    assert.equal(v.allowed, false, q);
    return v;
};
const notWrite = (q) => assert.deepEqual(judgeQuery(q), { write: false }, q);

test("Refract's own settings save is allowed", () => {
    allowed(REFRACT);
    allowed('mutation Save($v: Any) {\n  configureUISetting(key: "refract", value: $v)\n}');
    allowed('mutation { configureUISetting(key: "refract", value: {a: 1, b: [1, "x"]}) }');
    allowed('mutation { saved: configureUISetting(value: null, key: "refract") }');
    allowed('# a comment first\nmutation($v: Any = {}){ configureUISetting(key: """refract""", value: $v) }');
});

test("bypass: a second mutation in the same document is blocked", () => {
    const q = 'mutation { configureUISetting(key: "refract", value: {}) tagCreate(input: { name: "x" }) { id } }';
    assert.ok(OLD_ALLOW.test(q), "the old guard let this through");
    const v = blocked(q);
    assert.match(v.what, /^configureUISetting, tagCreate:/);
    // As a second operation, too.
    blocked('mutation A { configureUISetting(key: "refract", value: 1) } mutation B { tagDestroy(input: { id: 1 }) }');
    blocked('query Q { version { version } } mutation { tagDestroy(input: { id: 1 }) }');
});

test("bypass: the allowed text inside a comment is blocked", () => {
    const q = '# configureUISetting(key: "refract"\nmutation { tagCreate(input: { name: "x" }) { id } }';
    assert.ok(OLD_ALLOW.test(q), "the old guard let this through");
    assert.match(blocked(q).what, /^tagCreate:/);
});

test("the allowed text inside a string or block string is blocked", () => {
    blocked('mutation { tagCreate(input: { name: "configureUISetting(key: \\"refract\\"" }) { id } }');
    blocked('mutation { tagCreate(input: { name: """configureUISetting(key: "refract" """ }) { id } }');
    blocked('mutation { tagCreate(input: { name: """ \\""" configureUISetting(key: "refract" """ }) { id } }');
});

test("anything but the one plain field is blocked", () => {
    blocked('mutation { configureUISetting(key: "theme", value: 1) }');
    blocked('mutation { configureUISetting(key: "refractx", value: 1) }');
    blocked('mutation($k: String!) { configureUISetting(key: $k, value: 1) }');
    blocked('mutation { configureUISetting(key: "refract", key: "refract", value: 1) }');
    blocked('mutation { configureUISetting(value: 1) }');
    blocked('mutation { configureUISetting(key: "refract", value: 1) @include(if: true) }');
    blocked('mutation @foo { configureUISetting(key: "refract", value: 1) }');
    blocked('mutation { ...F } fragment F on Mutation { tagDestroy(input: { id: 1 }) }');
    blocked('mutation { ... on Mutation { tagDestroy(input: { id: 1 }) } }');
    blocked('mutation { configureUISetting(key: "refract", value: 1) } fragment F on Query { version { version } }');
    blocked("mutation { }");
});

test("reads and queries are not writes", () => {
    notWrite("query { findTags { count } }");
    notWrite("{ findTags { count } }");
    notWrite('{ findTags(filter: { q: "mutation { tagDestroy }" }) { count } }');
    notWrite("# mutation { tagDestroy(input: {id: 1}) }\nquery { version { version } }");
    notWrite("subscription { jobsSubscribe { type } }");
    notWrite("query Q($a: [Int!]! = [1, 2]) { findTags { tags { ... on Tag { id } ...F } } } fragment F on Tag { name }");
});

test("text that is not a document: a write if the word mutation is in it", () => {
    assert.match(blocked('mutation { tagCreate(input: { name: "unterminated }').what, /^unreadable document/);
    blocked("mutation { ~ }");
    notWrite("not graphql at all ~");
    notWrite("");
});

test("the reader keeps strings and escapes apart from names", () => {
    const d = gqlDocument('mutation { a(s: "\\u0072efract", t: "\\u{1F600}", u: "x\\"y") }');
    assert.equal(d.length, 1);
    assert.deepEqual(d[0].top[0].args.s, { str: "refract" });
    assert.deepEqual(d[0].top[0].args.t, { str: "\u{1F600}" });
    assert.deepEqual(d[0].top[0].args.u, { str: 'x"y' });
    assert.equal(gqlDocument('{ a(s: "\\q") }'), null);
    assert.equal(gqlDocument("type Query { a: Int }"), null);
});

// The guard as the page runs it: PRELOAD in a sandbox with a fake fetch,
// XHR and sessionStorage.
function sandbox() {
    const store = new Map();
    const sent = [];
    const listeners = [];
    class XHR {
        open(m, u) { this.m = m; this.u = u; }
        send(b) { sent.push({ via: "xhr", m: this.m, u: this.u, body: b }); }
    }
    class WS { send(d) { sent.push({ via: "ws", body: d }); } }
    const win = {
        location: { href: "http://127.0.0.1:1/scenes", origin: "http://127.0.0.1:1", pathname: "/scenes" },
        sessionStorage: {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => store.set(k, String(v)),
            removeItem: (k) => store.delete(k),
        },
        fetch: (u, init) => { sent.push({ via: "fetch", u, body: init && init.body }); return Promise.resolve(new Response("{}")); },
        XMLHttpRequest: XHR,
        WebSocket: WS,
        navigator: {},
        addEventListener: (type, fn) => listeners.push([type, fn]),
        Response, Request, URL, FormData, JSON, Object, Array, String, Promise,
    };
    win.window = win;
    vm.createContext(win);
    vm.runInContext(PRELOAD, win);
    return { win, sent, listeners, take: () => vm.runInContext(TAKE, win) };
}

test("in the page: the bypasses are refused and written down, the save goes through", async () => {
    const { win, sent, take } = sandbox();
    const post = (query) => win.fetch("/graphql", { method: "POST", body: JSON.stringify({ query }) }).then((r) => r.json());
    const a = await post('mutation { configureUISetting(key: "refract", value: {}) tagCreate(input: { name: "x" }) { id } }');
    const b = await post('# configureUISetting(key: "refract"\nmutation { tagCreate(input: { name: "x" }) { id } }');
    const c = await post(REFRACT);
    const d = await win.fetch("/graphql", { method: "POST", body: JSON.stringify([{ query: "{ version { version } }" }, { query: "mutation { tagDestroy(input: {id: 1}) }" }]) }).then((r) => r.json());
    const e = await win.fetch("/graphql", { method: "POST", body: JSON.stringify({ extensions: { persistedQuery: { sha256Hash: "x" } } }) }).then((r) => r.json());
    for (const r of [a, b, d, e]) assert.match(JSON.stringify(r.errors), /blocked/);
    assert.equal(c.errors, undefined);
    assert.equal(sent.length, 1, "only the settings save reached the network");
    const x = new win.XMLHttpRequest();
    x.open("POST", "/graphql");
    x.send(JSON.stringify({ query: 'mutation A { configureUISetting(key: "refract", value: 1) } mutation B { tagDestroy(input: { id: 1 }) }' }));
    assert.match(sent[1].u, /^data:/, "the XHR went to the refusal instead");
    new win.WebSocket().send(JSON.stringify({ type: "subscribe", payload: { query: "mutation { tagDestroy(input: {id: 1}) }" } }));
    assert.equal(sent.length, 2, "the websocket mutation was not sent");
    const got = take();
    assert.deepEqual(got.writes.map((w) => w.kind), ["blocked", "blocked", "allowed", "blocked", "blocked", "blocked", "blocked"]);
    assert.deepEqual(take().writes, [], "reading clears the list");
});

test("in the page: Refract's swallowed errors and ResizeObserver loops are kept", () => {
    const { win, listeners, take } = sandbox();
    win.__refractErrors.push({ where: "injectStudioName", message: "boom", stack: "at x (refract.js:1:2)" });
    assert.equal(win.__refractErrors.length, 1);
    const onError = listeners.find(([t]) => t === "error")[1];
    onError({ message: "ResizeObserver loop completed with undelivered notifications." });
    onError({ message: "something else" });
    const got = take();
    assert.deepEqual(got.errors, [{ where: "injectStudioName", message: "boom", stack: "at x (refract.js:1:2)", at: "/scenes" }]);
    assert.equal(got.roLoops.length, 1);
    assert.equal(got.roLoops[0].path, "/scenes");
    assert.equal(typeof got.roLoops[0].doc, "string", "each report says which page load it came from");
});

test("ResizeObserver loop reports are judged per page load, not per address", () => {
    const load = (doc, n) => Array.from({ length: n }, () => ({ path: "/scenes", doc }));
    // One report in each of three loads of the same address: fine.
    assert.equal(roLoopsTooMany([...load("1", 1), ...load("2", 1), ...load("3", 1)], []), null);
    // Two in one load is still the limit; three in one load is not.
    assert.equal(roLoopsTooMany(load("1", 2), []), null);
    assert.match(roLoopsTooMany([...load("1", 3), ...load("2", 1)], []), /^3 ResizeObserver loop reports in one load of \/scenes /);
});

// Permits: the Edit page checks save a performer they made, and nothing else.
const UPDATE = `mutation PerformerUpdate($input: PerformerUpdateInput!) {
  performerUpdate(input: $input) { ...PerformerData }
}
fragment PerformerData on Performer { id name custom_fields tags { ...SlimTag } }
fragment SlimTag on Tag { id name }`;
const P = [{ field: "performerUpdate", id: "42" }];

test("a permit lets through its own field on its own record only", () => {
    assert.deepEqual(judgePermit(UPDATE, { input: { id: "42", name: "x" } }, P), P[0]);
    assert.deepEqual(judgePermit(UPDATE, { input: { id: 42 } }, P), P[0], "a numeric id is the same id");
    assert.deepEqual(judgePermit('mutation($i: PerformerUpdateInput!) { done: performerUpdate(input: $i) { id } }', { i: { id: "42" } }, P), P[0]);
    // Another record, or no permit at all.
    assert.equal(judgePermit(UPDATE, { input: { id: "43" } }, P), null);
    assert.equal(judgePermit(UPDATE, { input: { id: "42" } }, []), null);
    assert.equal(judgePermit(UPDATE, { input: { id: "42" } }, undefined), null);
    // Another field on the same id.
    assert.equal(judgePermit('mutation($input: PerformerDestroyInput!) { performerDestroy(input: $input) }', { input: { id: "42" } }, P), null);
    assert.equal(judgePermit('mutation($input: TagUpdateInput!) { tagUpdate(input: $input) { id } }', { input: { id: "42" } }, P), null);
});

test("a permit refuses a second write, an inline input and other dressing", () => {
    const v = { input: { id: "42" } };
    assert.equal(judgePermit('mutation($input: PerformerUpdateInput!) { performerUpdate(input: $input) { id } tagCreate(input: { name: "x" }) { id } }', v, P), null);
    assert.equal(judgePermit('mutation A($input: PerformerUpdateInput!) { performerUpdate(input: $input) { id } } mutation B { tagDestroy(input: { id: 1 }) }', v, P), null);
    assert.equal(judgePermit('query Q { version { version } } mutation($input: PerformerUpdateInput!) { performerUpdate(input: $input) { id } }', v, P), null);
    assert.equal(judgePermit('mutation { performerUpdate(input: { id: "42", name: "x" }) { id } }', {}, P), null);
    assert.equal(judgePermit('mutation($input: PerformerUpdateInput!) { performerUpdate(input: $input) @skip(if: false) { id } }', v, P), null);
    assert.equal(judgePermit('mutation($input: PerformerUpdateInput!) @x { performerUpdate(input: $input) { id } }', v, P), null);
    assert.equal(judgePermit('mutation($input: PerformerUpdateInput!, $o: PerformerUpdateInput!) { performerUpdate(input: $input, other: $o) { id } }', { input: { id: "42" }, o: { id: "1" } }, P), null);
    assert.equal(judgePermit('mutation($input: PerformerUpdateInput!) { ...F } fragment F on Mutation { performerUpdate(input: $input) { id } }', v, P), null);
    assert.equal(judgePermit(UPDATE, { input: null }, P), null);
    assert.equal(judgePermit(UPDATE, { input: { name: "no id" } }, P), null);
    assert.equal(judgePermit("not a document", v, P), null);
});

test("in the page: a permitted save goes through with its variables kept, the rest is refused", async () => {
    const { win, sent, take } = sandbox();
    const post = (query, variables) => win.fetch("/graphql", { method: "POST", body: JSON.stringify({ query, variables }) }).then((r) => r.json());
    // No permit yet: refused.
    const a = await post(UPDATE, { input: { id: "42", details: "a" } });
    assert.match(JSON.stringify(a.errors), /blocked/);
    win.sessionStorage.setItem("__smoke.permits", JSON.stringify(P));
    const b = await post(UPDATE, { input: { id: "42", details: "b" } });
    const c = await post(UPDATE, { input: { id: "7", details: "c" } });
    const d = await post('mutation { tagCreate(input: { name: "x" }) { id } }');
    assert.equal(b.errors, undefined);
    for (const r of [c, d]) assert.match(JSON.stringify(r.errors), /blocked/);
    assert.equal(sent.length, 1, "only the permitted save reached the network");
    const got = take();
    assert.deepEqual(got.writes.map((w) => w.kind), ["blocked", "permitted", "blocked", "blocked"]);
    assert.deepEqual(got.captured, [{ field: "performerUpdate", id: "42", variables: { input: { id: "42", details: "b" } }, at: "/scenes" }]);
    assert.deepEqual(take().captured, [], "reading clears the list");
});

// A record the page makes itself (a new tag from a scrape) has no id yet:
// the permit names it instead.
const TAG = `mutation TagCreate($input: TagCreateInput!) {
  tagCreate(input: $input) { ...TagData }
}
fragment TagData on Tag { id name }`;
const N = [{ field: "tagCreate", name: "Glitter" }];

test("a name permit lets through its own create, by exact name, with no id", () => {
    assert.deepEqual(judgePermit(TAG, { input: { name: "Glitter" } }, N), N[0]);
    // Another name, other capitals, an id, another field, an inline input.
    assert.equal(judgePermit(TAG, { input: { name: "glitter" } }, N), null);
    assert.equal(judgePermit(TAG, { input: { name: "Glitter2" } }, N), null);
    assert.equal(judgePermit(TAG, { input: { name: "Glitter", id: "3" } }, N), null);
    assert.equal(judgePermit(TAG, { input: {} }, N), null);
    assert.equal(judgePermit('mutation($input: PerformerCreateInput!) { performerCreate(input: $input) { id } }', { input: { name: "Glitter" } }, N), null);
    assert.equal(judgePermit('mutation { tagCreate(input: { name: "Glitter" }) { id } }', {}, N), null);
    assert.equal(judgePermit('mutation($input: TagCreateInput!) { tagCreate(input: $input) { id } tagDestroy(input: { id: 1 }) }', { input: { name: "Glitter" } }, N), null);
    // An id permit never matches a create, and a name permit never an update.
    assert.equal(judgePermit(TAG, { input: { name: "Glitter" } }, [{ field: "tagCreate", id: "Glitter" }]), null);
    assert.equal(judgePermit('mutation($input: TagUpdateInput!) { tagUpdate(input: $input) { id } }', { input: { id: "5", name: "Glitter" } }, [{ field: "tagUpdate", name: "Glitter" }]), null);
});

test("in the page: a permitted create is kept by its name", async () => {
    const { win, sent, take } = sandbox();
    const post = (query, variables) => win.fetch("/graphql", { method: "POST", body: JSON.stringify({ query, variables }) }).then((r) => r.json());
    win.sessionStorage.setItem("__smoke.permits", JSON.stringify(N));
    const a = await post(TAG, { input: { name: "Glitter" } });
    const b = await post(TAG, { input: { name: "Stage Smoke" } });
    assert.equal(a.errors, undefined);
    assert.match(JSON.stringify(b.errors), /blocked/);
    assert.equal(sent.length, 1, "only the permitted create reached the network");
    const got = take();
    assert.deepEqual(got.writes.map((w) => w.kind), ["permitted", "blocked"]);
    assert.deepEqual(got.captured, [{ field: "tagCreate", name: "Glitter", variables: { input: { name: "Glitter" } }, at: "/scenes" }]);
});
