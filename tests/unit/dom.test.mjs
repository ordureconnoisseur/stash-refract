// The top bar's pure parts that need a real page: cleanSvg (what is left of
// a plugin's icon after cleaning) and harvest (which key each of Stash's
// nav items gets). They run in headless Chromium on a blank page served from
// 127.0.0.1, so links have a real origin. No Stash is started.
//
// Skipped when Chromium is not installed (REFRACT_TEST_CHROMIUM to point at one).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { bundle } from "./lib/bundle.mjs";
import { CHROMIUM, launch } from "../lib/browser.mjs";
import { CACHE } from "../lib/library.mjs";

const HAVE = fs.existsSync(CHROMIUM);
const skip = HAVE ? false : `no Chromium at ${CHROMIUM}`;
const DIR = path.join(CACHE, "unit-dom");

let server, browser, page, base;

before(async () => {
    if (!HAVE) return;
    server = http.createServer((req, res) => {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end("<!doctype html><html><head><title>t</title></head><body></body></html>");
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}`;
    fs.mkdirSync(DIR, { recursive: true });
    browser = await launch("chromium", DIR);
    page = await browser.newPage();
    await page.goto(base + "/scenes");
    await page.ev(`(window.__icons = ${bundle("topbar/src/icons.ts")}, true)`);
});

after(async () => {
    if (page) await page.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
    if (server) server.close();
    if (HAVE) fs.rmSync(DIR, { recursive: true, force: true });
});

/* ── cleanSvg ────────────────────────────────────────────────────────── */

// Parse `html` as the page would, clean the first <svg>, and describe what is left.
async function clean(html) {
    return page.ev(`(() => {
        const host = document.createElement("div");
        host.innerHTML = ${JSON.stringify(html)};
        document.body.appendChild(host);
        try {
            const out = window.__icons.cleanSvg(host.querySelector("svg"));
            const t = document.createElement("template");
            t.innerHTML = out;
            const svg = t.content.querySelector("svg");
            const all = [svg, ...svg.querySelectorAll("*")];
            return {
                out,
                tags: all.map((e) => e.localName),
                attrs: all.flatMap((e) => Array.from(e.attributes).map((a) => e.localName + "@" + a.name + "=" + a.value)),
            };
        } finally {
            host.remove();
        }
    })()`);
}

const has = (r, s) => r.attrs.includes(s);
const anyAttr = (r, re) => r.attrs.filter((a) => re.test(a));

test("cleanSvg drops elements that can run code, load things or carry text", { skip }, async () => {
    const r = await clean(`<svg viewBox="0 0 24 24">
        <script>window.bad = 1</script>
        <foreignObject><div>html</div></foreignObject>
        <style>path { fill: red }</style>
        <a href="javascript:alert(1)"><path d="M0 0"/></a>
        <set attributeName="href" to="javascript:1"/>
        <animate attributeName="d" to="M1 1"/>
        <image href="http://example.invalid/x.png"/>
        <title>Tooltip</title><desc>words</desc>
        <path d="M1 1h2"/>
    </svg>`);
    const left = new Set(r.tags);
    for (const t of ["script", "foreignObject", "style", "a", "set", "animate", "image", "title", "desc"]) assert.ok(!left.has(t), `${t} left in: ${r.out}`);
    assert.ok(left.has("path"));
});

test("cleanSvg strips handlers, style, class, colour and tabindex", { skip }, async () => {
    const r = await clean(`<svg viewBox="0 0 24 24" onload="x()" class="fa-x" style="color:red" tabindex="0" color="red">
        <path d="M0 0" onclick="y()" ONMOUSEOVER="z()" class="p" style="fill:red"/>
    </svg>`);
    assert.deepEqual(anyAttr(r, /@(on\w+|class|style|tabindex|color)=/i), [], r.out);
});

test("cleanSvg keeps only same-document links: outside href, xlink:href and src go", { skip }, async () => {
    const r = await clean(`<svg viewBox="0 0 24 24" xmlns:xlink="http://www.w3.org/1999/xlink">
        <defs><linearGradient id="g"><stop offset="0" stop-color="#f00"/></linearGradient></defs>
        <feImage href="http://example.invalid/a.png"/>
        <use href="https://example.invalid/sprite.svg#icon"/>
        <use xlink:href="data:image/svg+xml,&lt;svg/&gt;"/>
        <mpath href="#g"/>
        <path d="M0 0" fill="url(#g)"/>
    </svg>`);
    assert.deepEqual(anyAttr(r, /@(href|xlink:href|src)=(?!#)/), [], r.out);
    assert.ok(!r.tags.includes("use"), "an outside <use> is removed, not kept empty");
    assert.ok(has(r, "mpath@href=#g"), "a #link stays");
});

test("cleanSvg inlines <use href=#id> from the page's sprite and takes its viewBox", { skip }, async () => {
    await page.ev(`(() => {
        const d = document.createElement("div");
        d.id = "sprite-host";
        d.innerHTML = '<svg style="display:none"><symbol id="sym-bell" viewBox="0 0 16 16"><path d="M8 1v14"/></symbol></svg>';
        document.body.appendChild(d);
        return true;
    })()`);
    try {
        const r = await clean(`<svg width="20" height="20"><use href="#sym-bell"/></svg>`);
        assert.ok(!r.tags.includes("use"), r.out);
        assert.ok(r.tags.includes("g") && r.tags.includes("path"), "the symbol's drawing is copied in");
        assert.ok(has(r, "svg@viewBox=0 0 16 16"), `the symbol's viewBox wins over width/height: ${r.out}`);
    } finally {
        await page.ev(`(document.getElementById("sprite-host").remove(), true)`);
    }
});

test("cleanSvg turns fills and strokes to currentColor, but keeps none, transparent and url(#)", { skip }, async () => {
    const r = await clean(`<svg viewBox="0 0 24 24">
        <path d="M0 0" fill="#ff0000" stroke="rgb(0,0,0)"/>
        <path d="M1 1" fill="none" stroke="currentColor"/>
        <path d="M2 2" fill="transparent" stroke="url(#g)"/>
        <stop stop-color="#0f0"/><feFlood flood-color="blue"/>
    </svg>`);
    const fills = anyAttr(r, /^path@(fill|stroke)=/);
    assert.deepEqual(fills, [
        "path@fill=currentColor", "path@stroke=currentColor",
        "path@fill=none", "path@stroke=currentColor",
        "path@fill=transparent", "path@stroke=url(#g)",
    ]);
    assert.ok(has(r, "stop@stop-color=currentColor") && has(r, "feFlood@flood-color=currentColor"), r.out);
});

test("cleanSvg: width and height become a viewBox, the svg is hidden from readers and takes the button's colour", { skip }, async () => {
    const r = await clean(`<svg width="24px" height="18"><path d="M0 0"/></svg>`);
    assert.ok(has(r, "svg@viewBox=0 0 24 18"), r.out);
    assert.deepEqual(anyAttr(r, /^svg@(width|height)=/), []);
    assert.ok(has(r, "svg@aria-hidden=true") && has(r, "svg@focusable=false") && has(r, "svg@fill=currentColor"), r.out);
    // A viewBox it already has is kept, and its own fill is kept as a colour word.
    const r2 = await clean(`<svg viewBox="0 0 10 10" width="99" height="99" fill="none"><path d="M0 0"/></svg>`);
    assert.ok(has(r2, "svg@viewBox=0 0 10 10") && has(r2, "svg@fill=none"), r2.out);
});

test("cleanSvg works on a copy: the plugin's own icon is untouched", { skip }, async () => {
    const same = await page.ev(`(() => {
        const host = document.createElement("div");
        host.innerHTML = '<svg width="5" height="5" class="k" onclick="1"><script>1</script><path fill="red" d="M0 0"/></svg>';
        const before = host.innerHTML;
        window.__icons.cleanSvg(host.querySelector("svg"));
        return host.innerHTML === before;
    })()`);
    assert.equal(same, true);
});

/* ── harvest ─────────────────────────────────────────────────────────── */

const DEFS = [
    { href: "/", label: "Home", icon: "home", always: true },
    { href: "/scenes", label: "Scenes", icon: "scenes" },
    { href: "/images", label: "Images", icon: "images" },
    { href: "/groups", label: "Groups", icon: "movies", aliases: ["/movies"] },
    { href: "/galleries", label: "Galleries", icon: "galleries" },
    { href: "/scenes/markers", label: "Markers", icon: "markers", aliases: ["/markers"] },
    { href: "/performers", label: "Performers", icon: "performers" },
    { href: "/studios", label: "Studios", icon: "studios" },
    { href: "/tags", label: "Tags", icon: "tags" },
    { href: "/stats", label: "Stats", icon: "stats" },
    { href: "/settings", label: "Settings", icon: "settings" },
];

const ICON = `<svg viewBox="0 0 16 16"><path d="M1 1h14v14H1z"/></svg>`;
// Stash 0.32's own bar, cut down to what harvest reads.
const lib = (href, label) =>
    `<div class="col-4 nav-link"><a href="${href}" class="minimal btn btn-primary">${ICON}<span>${label}</span></a></div>`;
// `second` is the collapse's second list (where Stash puts the search
// trigger); `loose` is anything a plugin drops straight into the nav.
const stashNav = (left, right = "", { second = "", loose = "" } = {}) => `
    <nav class="top-nav navbar">
      <div class="navbar-brand"><a href="/"><button class="btn">Stash</button></a></div>
      <div class="navbar-collapse collapse">
        <div class="navbar-nav">${left}</div>
        <div class="navbar-nav">${second}</div>
      </div>
      <div class="navbar-buttons navbar-nav">${right}</div>
      ${loose}
    </nav>`;

// Lay out `html`, run a fresh harvest over its <nav> at `at` (a path), and
// list what came out.
async function harvest(html, { at = "/scenes", bodyClass = "" } = {}) {
    const code = bundle("topbar/src/harvest.ts");
    return page.ev(`(() => {
        history.replaceState(null, "", ${JSON.stringify(at)});
        document.body.className = ${JSON.stringify(bodyClass)};
        const host = document.createElement("div");
        host.innerHTML = ${JSON.stringify(html)};
        document.body.appendChild(host);
        try {
            const H = ${code};
            const r = H.harvest(host.querySelector("nav"), ${JSON.stringify(DEFS)}, {});
            return {
                items: r.items.map((i) => ({ key: i.key, kind: i.kind, group: i.group, label: i.label, active: i.active, root: i.root ? i.root.getAttribute("data-t") || i.root.id || i.root.localName : null })),
                lib: Array.from(r.lib),
            };
        } finally {
            host.remove();
            document.body.className = "";
        }
    })()`);
}

const keys = (r) => r.items.map((i) => i.key);
const item = (r, k) => r.items.find((i) => i.key === k);

test("harvest: Stash's library links are k:<route>, /movies is /groups, and only those Stash shows are kept", { skip }, async () => {
    const r = await harvest(stashNav(lib("/scenes", "Scenes") + lib("/movies", "Movies") + lib("/performers", "Performers")));
    assert.deepEqual(r.lib.sort(), ["k:/groups", "k:/performers", "k:/scenes"]);
    for (const k of r.lib) assert.equal(item(r, k).kind, "own");
    // Stats and Settings always come from Refract's own list, on the right.
    assert.equal(item(r, "k:/stats").group, "right");
    assert.equal(item(r, "k:/settings").group, "right");
    // Images, Tags and the rest were switched off in Stash, so they stay out.
    for (const k of ["k:/images", "k:/tags", "k:/galleries", "k:/"]) assert.ok(!item(r, k), `${k} should not be there`);
});

test("harvest: with no library link in Stash's bar, the whole library shows", { skip }, async () => {
    const r = await harvest(stashNav(""));
    for (const d of DEFS.filter((d) => !d.always)) assert.ok(item(r, "k:" + d.href), `k:${d.href} missing`);
    assert.ok(!item(r, "k:/"), "Home is the orb, never a button");
});

test("harvest: the page you are on is active, through an alias too", { skip }, async () => {
    const nav = stashNav(lib("/scenes", "Scenes") + lib("/groups", "Groups") + lib("/scenes/markers", "Markers"));
    let r = await harvest(nav, { at: "/movies/3" });
    assert.deepEqual(r.items.filter((i) => i.active).map((i) => i.key), ["k:/groups"]);
    // The longest match wins: a marker page is Markers, not Scenes.
    r = await harvest(nav, { at: "/scenes/markers" });
    assert.deepEqual(r.items.filter((i) => i.active).map((i) => i.key), ["k:/scenes/markers"]);
});

test("harvest: plugin items get h:<path>, i:<id>, c:<class> or s:<label>:<icon>", { skip }, async () => {
    const left =
        lib("/scenes", "Scenes") +
        `<div class="nav-link" data-t="pluginlink"><a href="/plugin/foo/page" class="btn">${ICON}<span>Foo</span></a></div>` +
        `<div class="nav-link" data-t="filtered"><a href="/scenes?c=abc" class="btn">${ICON}<span>Unwatched</span></a></div>` +
        `<div id="my-plugin-item"><button class="btn" title="Mine">${ICON}</button></div>` +
        `<div id="react-aria-3"><button class="btn" title="Aria">${ICON}</button></div>` +
        `<div id="1234"><button class="btn" title="Numbered">${ICON}</button></div>` +
        `<div id=":r5:"><button class="btn" title="Colon">${ICON}</button></div>` +
        `<div data-t="nolabel"><button class="btn">${ICON}</button></div>`;
    const r = await harvest(stashNav(left, "", {
        second: `<div class="other">${ICON}</div><button class="btn gs-trigger" title="Search">${ICON}</button>`,
        loose: `<button class="btn" id="loose-one" title="Loose">${ICON}</button>`,
    }));
    assert.equal(item(r, "h:/plugin/foo/page").kind, "link");
    // A plugin's link to a filtered list is not the Scenes link.
    assert.equal(item(r, "h:/scenes").label, "Unwatched");
    assert.equal(item(r, "k:/scenes").kind, "own");
    assert.equal(item(r, "i:my-plugin-item").label, "Mine");
    const s = r.items.filter((i) => i.key.startsWith("s:")).map((i) => i.key.replace(/:[a-z]\w*$/, ""));
    assert.deepEqual(s.sort(), ["s:Aria", "s:Colon", "s:Numbered", "s:Plugin button"], "ids React or a counter made are not kept as keys");
    // From the collapse's second list only the search trigger is taken, on the right.
    assert.equal((item(r, "c:gs-trigger") || {}).group, "right", `keys: ${keys(r).join(" ")}`);
    assert.equal(r.items.filter((i) => i.group === "right" && !/^(k:|c:|i:loose)/.test(i.key)).length, 0, keys(r).join(" "));
    // A button a plugin put straight into the nav is kept, on the right.
    assert.equal(item(r, "i:loose-one").group, "right");
});

test("harvest: New is 'new' whatever page it points at; Help only when Refract shows it", { skip }, async () => {
    const right =
        `<a href="/performers/new" data-t="new"><button class="btn btn-primary">New</button></a>` +
        `<button class="nav-utility minimal btn" title="Help" data-t="help">${ICON}</button>`;
    let r = await harvest(stashNav(lib("/scenes", "Scenes"), right), { at: "/performers" });
    assert.equal(item(r, "new").group, "right");
    assert.ok(!item(r, "help"), "Help is hidden by default");
    r = await harvest(stashNav(lib("/scenes", "Scenes"), right), { bodyClass: "refract-show-help" });
    assert.equal(item(r, "help").group, "right");
});

test("harvest: what the theme hides stays hidden (logout, donate, manual, plain nav-utility buttons)", { skip }, async () => {
    const right =
        `<a href="/logout"><button class="nav-utility minimal btn" title="Log out">${ICON}</button></a>` +
        `<a href="https://opencollective.com/stashapp"><button class="btn">Donate</button></a>` +
        `<a href="/help/manual"><button class="btn">Manual</button></a>` +
        `<button class="btn nav-utility" id="plain-util" title="Plain">${ICON}</button>` +
        `<div class="stash-interactive-tools-utility-item"><button class="btn nav-utility" id="sit-util" title="Kept">${ICON}</button></div>` +
        `<button class="btn" id="d-none-one" hidden>${ICON}</button>`;
    const r = await harvest(stashNav(lib("/scenes", "Scenes"), right));
    const plugin = r.items.filter((i) => !i.key.startsWith("k:"));
    assert.deepEqual(plugin.map((i) => i.key), ["i:sit-util"], "only the interactive-tools utility survives");
});

test("harvest: Multiview is its own kind, labelled from its button", { skip }, async () => {
    const right = `<div id="refract-mvwall-item" aria-label="Multiview (2)" class="has-items"><button class="btn">${ICON}<span class="refract-mvwall-count">2</span></button></div>`;
    const r = await harvest(stashNav(lib("/scenes", "Scenes"), right));
    const m = item(r, "i:refract-mvwall-item");
    assert.equal(m.kind, "mvw");
    assert.equal(m.label, "Multiview (2)");
});

test("harvest: a button Stash renders twice collapses to the one it lays out", { skip }, async () => {
    const left =
        lib("/scenes", "Scenes") +
        `<div id="twin" data-t="first" style="display:inline-block;width:0;height:0;overflow:hidden;padding:0;border:0"><button class="btn" title="Twin">${ICON}</button></div>` +
        `<div id="twin" data-t="second"><button class="btn" title="Twin">${ICON}</button></div>`;
    const r = await harvest(stashNav(left));
    const twins = r.items.filter((i) => i.key === "i:twin");
    assert.equal(twins.length, 1);
    assert.equal(twins[0].root, "second");
});
