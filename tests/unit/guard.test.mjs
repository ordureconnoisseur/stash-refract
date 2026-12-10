// tests/lib/guard.mjs: the smoke suite's write guard. It lets one write
// through (Refract saving its settings) and must refuse everything else,
// however the document is dressed up. The old guard was a regular
// expression over the request text, and the review of 2026-12-09 got two
// writes past it: a second mutation in the same document, and the allowed
// text inside a comment. Both are here, with more of the same kind.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { gqlDocument, judgeQuery, PRELOAD, TAKE } from "../lib/guard.mjs";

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
    assert.deepEqual(got.roLoops, ["/scenes"]);
});
