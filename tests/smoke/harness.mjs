// What a check gets to work with, and how its result is written down.
//
// A check is { id, title, vp: ["desktop", "phone"], run(ctx) }, and
// timeout (ms) if it needs longer than the runner's 120 s. run returns a
// one-line reason for its PASS, or throws fail("reason") for a FAIL. Any
// other error is a FAIL too, with the error as the reason.
//
// A check starts from wherever the last one left the tab, so its first step
// is always to go to the page it needs (ctx.goto): any check can run alone
// with --only.
import fs from "node:fs";
import path from "node:path";
import { sleep } from "../lib/proc.mjs";
import { TAKE, judgeQuery, judgePermit } from "../lib/guard.mjs";
import { decodePng, flatness } from "../lib/png.mjs";

export class Fail extends Error {}
export const fail = (reason) => new Fail(reason);

export const VIEWPORTS = {
    desktop: { w: 1600, h: 1000, mobile: false },
    phone: { w: 390, h: 844, mobile: true },
};

// Console lines that say nothing about Refract.
const NOISE = [
    /favicon/i,
    /WebSocket|ws:\/\/|websocket/i,
    /Error loading plugins: (NetworkError|The operation was aborted)/i,
    /Download the React DevTools/i,
    // Firefox, when a check leaves a page while its fonts still load:
    // status 2152398850 is 0x804B0002, NS_BINDING_ABORTED, the load was
    // cancelled. Only that code: a font that is really missing (404, bad
    // path) logs another status, and badRequests fails on its response.
    /downloadable font: download failed \(.*\): status=2152398850\b/,
    // Android: Stash's own VR video plugin (webvr-polyfill) asks a website
    // for the phone's VR lens settings, and Stash's own CSP refuses it.
    // Stock Stash does the same on any phone; nothing of Refract's.
    /dpdb\.webvr\.rocks/,
    /^Failed to recalculate device parameters\.?$/,
    // Android Chrome: Stash's video player loads Google's Chromecast sender
    // script, and the test phone has no internet by design.
    /net::ERR_INTERNET_DISCONNECTED https:\/\/www\.gstatic\.com\/cv\/js\/sender\//,
    // Android Chrome: the same VR plugin plays a tiny data: video to keep
    // the screen awake (NoSleep, in Stash's ScenePlayer chunk), and Stash's
    // own CSP refuses data: media.
    /Refused to load media from 'data:video\/mp4;base64,AAAAIGZ0eXBtcDQy/,
];

// "ResizeObserver loop completed with undelivered notifications" is not
// noise: one now and then is harmless, dozens a page is a layout fighting
// itself every frame (1.25.0's flashing bug looked like that). They are
// counted per page instead (see roLoopsTooMany), so they are not console
// errors here.
const RO_LOOP = /ResizeObserver loop/i;
export const RO_LOOPS_PER_PAGE = 2;

export function realErrors(logs) {
    return logs.filter((l) => l.level === "error" && !RO_LOOP.test(l.text) && !NOISE.some((r) => r.test(l.text)));
}

// Too many ResizeObserver loop reports? `paths` holds one entry per report
// the page saw (from the preload): the page's path and which load of it.
// They are counted per load. Counted per path they were added up over every
// load of that address in a check, so scenecode/places, which loads /scenes
// eight times, failed on three single reports in three different loads
// (Firefox desktop, 1.29.1 gate, twice). `logs` is the console, for a
// browser that logs them without the event.
export function roLoopsTooMany(paths, logs) {
    const per = new Map();
    for (const p of paths) {
        const k = typeof p === "string" ? p : `${p.path}\u0000${p.doc}`;
        per.set(k, (per.get(k) || 0) + 1);
    }
    const worst = Array.from(per).sort((a, b) => b[1] - a[1])[0];
    if (worst && worst[1] > RO_LOOPS_PER_PAGE) return `${worst[1]} ResizeObserver loop reports in one load of ${worst[0].split("\u0000")[0]} (more than ${RO_LOOPS_PER_PAGE} a page means a layout that keeps resizing itself)`;
    const lines = logs.filter((l) => RO_LOOP.test(l.text)).length;
    if (!paths.length && lines > RO_LOOPS_PER_PAGE) return `${lines} ResizeObserver loop lines on the console (more than ${RO_LOOPS_PER_PAGE} a page means a layout that keeps resizing itself)`;
    return null;
}

// Errors Refract swallowed and wrote down on window.__refractErrors that a
// check may let pass. Each one says exactly what it is and why it is fine;
// anything else on that list fails the check.
export const SWALLOWED_OK = [
    // boot/survives-a-throw makes initHistory throw on purpose, to see that
    // boot() writes it down and carries on.
    { where: /^boot initHistory$/, message: /^refract-test: / },
];

export function realSwallowed(list) {
    return list.filter((e) => !SWALLOWED_OK.some((a) => a.where.test(e.where) && a.message.test(e.message)));
}

// Requests that went wrong: same-origin answers of 400 and up, and requests
// that failed outright (not ones the page cancelled itself).
export function badRequests(net, base) {
    return net.filter((n) => {
        if (!n.url.startsWith(base)) return false;
        if (/favicon/.test(n.url)) return false;
        if (n.canceled) return false;
        if (n.failed && /ABORTED|NS_BINDING_ABORTED|cancel/i.test(n.failed)) return false;
        return n.status >= 400 || (n.status === 0 && n.failed);
    });
}

// Writes that reached the network without the page's guard seeing them:
// anything but a GET to somewhere other than /graphql, and (in Chromium,
// which shows request bodies) a mutation other than the allowed ones and
// the ones the check permitted (permits, see judgePermit).
export function leakedWrites(net, base, permits = []) {
    return net.filter((n) => {
        if (!n.url.startsWith(base)) return false;
        const m = (n.method || "GET").toUpperCase();
        if (m === "GET" || m === "HEAD" || m === "OPTIONS") return false;
        if (!/\/graphql\/?$/.test(new URL(n.url).pathname)) return true;
        if (!n.post) return false;
        let ops = [];
        try {
            const j = JSON.parse(n.post);
            ops = (Array.isArray(j) ? j : [j]).filter(Boolean);
        } catch {
            // Not JSON (a multipart upload, say): read the text as it is.
            ops = [{ query: n.post }];
        }
        return ops.some((o) => {
            if (typeof o.query !== "string") return true;
            const v = judgeQuery(o.query);
            return v.write && !v.allowed && !judgePermit(o.query, o.variables, permits);
        });
    });
}

// Whether a wait goes on: `const more = patience(...); while (more()) ...`. Time
// alone does not end it. On a machine at five times its cores in work the page
// can answer two looks in the seconds meant for thirty, and a check that gave
// up then failed for something the page did a moment later (the gate runs of
// 2026-12-31: one step took up to 13 times as long in one run as in another).
// So the time must be up and the page must have been looked at `looks` times,
// but never past four times the time.
export function patience(ms, looks, now = Date.now) {
    const t0 = now();
    let n = 0;
    return () => {
        const gone = now() - t0;
        const on = gone < ms || (n < looks && gone < ms * 4);
        n++;
        return on;
    };
}

export class Ctx {
    constructor({ page, stash, ids, browser, out, kind, slow = 1 }) {
        this.page = page;
        this.stash = stash;
        this.base = stash.base;
        this.ids = ids;
        this.browser = browser;
        this.kind = kind;
        this.out = out;
        this.vp = "desktop";
        this.allowed = [];
        // Writes the checks permitted (ctx.permit), for the summary, and
        // the permits in force.
        this.permitted = [];
        this.permits = [];
        this.captures = [];
        // How much slower this machine is than the one the timeouts were
        // set on (from how long the browser took to start and load a first
        // page). Every wait is multiplied by it; see t().
        this.slow = slow;
        this.extraLogs = [];
        this.mark();
    }

    // A wait or timeout, scaled to this machine.
    t(ms) {
        return Math.round(ms * this.slow);
    }

    // The same for a loop that looks until something is so: true while it
    // should look again. A look every 250 ms of the time asked for is owed.
    patience(ms) {
        return patience(this.t(ms), Math.ceil(ms / 250));
    }

    // Start a fresh window on the page's console and network, and on what
    // the preload gathers (writes, swallowed errors, ResizeObserver loops).
    mark() {
        this.logMark = this.page.logs.length;
        this.netMark = this.page.net.length;
        this.extraLogs = [];
        this.got = { blocked: [], swallowed: [], roLoops: [] };
    }

    logs() {
        return this.page.logs.slice(this.logMark).concat(this.extraLogs);
    }

    errors() {
        return realErrors(this.logs());
    }

    badRequests() {
        return badRequests(this.page.net.slice(this.netMark), this.base);
    }

    leaks() {
        return leakedWrites(this.page.net.slice(this.netMark), this.base, this.permits);
    }

    // Let the page write field (a mutation such as performerUpdate) for
    // the record id only, a record the check made itself on this throwaway
    // Stash. The guard still refuses everything else, and keeps each
    // permitted write's variables for ctx.captured(). Take it back with
    // ctx.unpermit() in a finally.
    async permit(field, id) {
        this.permits.push({ field, id: String(id) });
        await this.page.ev(`(sessionStorage.setItem("__smoke.permits", ${JSON.stringify(JSON.stringify(this.permits))}), true)`);
    }

    // The same for a record the page makes itself, known by its name (a
    // new tag, say): field is the create mutation, name the exact name.
    async permitNew(field, name) {
        this.permits.push({ field, name: String(name) });
        await this.page.ev(`(sessionStorage.setItem("__smoke.permits", ${JSON.stringify(JSON.stringify(this.permits))}), true)`);
    }

    async unpermit() {
        this.permits = [];
        try {
            await this.page.ev(`(sessionStorage.removeItem("__smoke.permits"), true)`);
        } catch { /* between documents: the next permit() writes over it */ }
    }

    // The permitted writes since the last call, oldest first: each
    // { field, id, variables }, or { field, name, variables } for permitNew.
    async captured() {
        await this.gather();
        const c = this.captures;
        this.captures = [];
        return c;
    }

    // Read what the preload gathered in a tab (this one unless given)
    // since the last read. Allowed writes are kept for the summary.
    async gather(page = this.page) {
        let g = null;
        try {
            g = await page.ev(TAKE);
        } catch { /* between documents */ }
        if (!g) return;
        for (const w of g.writes || []) (w.kind === "allowed" ? this.allowed : w.kind === "permitted" ? this.permitted : this.got.blocked).push(w);
        this.captures.push(...(g.captured || []));
        this.got.swallowed.push(...(g.errors || []));
        this.got.roLoops.push(...(g.roLoops || []));
    }

    // The writes the page tried and was refused since the last call.
    async writes() {
        await this.gather();
        const b = this.got.blocked;
        this.got.blocked = [];
        return b;
    }

    // Everything that should fail a check whatever it found itself:
    // console errors, refused writes, errors Refract swallowed, too many
    // ResizeObserver loops. Each as a short line; empty when clean.
    async problems() {
        await this.gather();
        const out = [];
        const errs = this.errors();
        if (errs.length) out.push(`the console logged: ${errs.slice(0, 2).map((e) => (e.text.trim() ? e.text.slice(0, 160) + (e.at ? ` (at ${e.at.replace(/^https?:\/\/[^/]+/, "")})` : "") : `(no text: ${JSON.stringify(e)})`.slice(0, 160))).join(" | ")}`);
        if (this.got.blocked.length) out.push(`the page tried to write: ${this.got.blocked.slice(0, 2).map((w) => w.what).join(" | ")}`);
        const sw = realSwallowed(this.got.swallowed);
        if (sw.length) {
            const kinds = new Map();
            for (const e of sw) {
                const k = `${e.where}: ${e.message}`;
                if (!kinds.has(k)) kinds.set(k, { e, n: 0 });
                kinds.get(k).n++;
            }
            const top = Array.from(kinds.values()).slice(0, 3).map(({ e, n }) => `${e.where} threw "${e.message.slice(0, 100)}"${n > 1 ? ` x${n}` : ""} on ${e.at}${e.stack ? ` (${e.stack.slice(0, 90)})` : ""}`);
            out.push(`Refract swallowed ${sw.length} error${sw.length > 1 ? "s" : ""} (${kinds.size} kind${kinds.size > 1 ? "s" : ""}): ${top.join(" | ")}`);
        }
        const ro = roLoopsTooMany(this.got.roLoops, this.logs());
        if (ro) out.push(ro);
        return out;
    }

    ev(expr) {
        return this.page.ev(expr);
    }

    sleep(ms) {
        return sleep(ms);
    }

    // Navigate and wait for Refract to have started on the page.
    async goto(p, { refract = true } = {}) {
        await this.page.goto(this.base + p);
        if (refract) await this.waitFor("document.body && document.body.classList.contains('stash-liquid-glass')", 20000, "Refract to start (body.stash-liquid-glass)");
    }

    // Wait for the home page's rows, so leaving it next does not cut off
    // the code Stash is still fetching (Firefox logs an error for that).
    async homeLoaded() {
        await this.waitFor(`(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-front-canvas, .recommendation-row")).some((e) => __laid(e)); })()`, 15000, "the home page rows");
    }

    // Wait for Stash to finish making its own browser database, on the
    // first page a new browser loads. Leave before this and every list
    // page of the server can stay blank in Chromium.
    //
    // Stash keeps the sidebar and view settings in IndexedDB (localforage,
    // a database called "localforage"), and a browser's first page makes
    // it in two version upgrades: about a second with a profile on disk,
    // up to 9 s on a busy machine. Chromium keeps the page it leaves in
    // its back-forward cache, frozen. Frozen in an upgrade, it never
    // finishes it, so the next page's open of the database waits for good
    // (still blank after 3 minutes): Stash's list pages (FilteredSceneList
    // and the rest, through useSidebarState) draw nothing until they have
    // read it. A person does not leave their first page that fast; a
    // script does. Measured 2026-12-10, Chromium 156, home then /scenes in
    // a new browser: blank 10 times in 41 with Refract, 7 in 13 with
    // Refract off; after this wait, 0 in 12; with the back-forward cache
    // off, 0 in 16. Firefox: 0 in 10.
    async storeReady(page = this.page) {
        await this.waitFor(`(async () => {
            if (!indexedDB.databases) return true;
            const dbs = await indexedDB.databases();
            return dbs.some((d) => d.name === "localforage" && d.version >= 2);
        })()`, 30000, "Stash's browser database (localforage) to be made", page);
    }

    // Wait for the page to draw n more frames (input handlers that run on
    // the next frame have run by then).
    async frames(n = 2, page = this.page) {
        try {
            await page.ev(`new Promise((res) => { let k = ${n}; const f = () => (--k <= 0 ? res(true) : requestAnimationFrame(f)); requestAnimationFrame(f); })`);
        } catch { /* between documents */ }
    }

    // Wait until the page is quiet: no DOM change and no new finished
    // request for quietMs, or maxMs at most (a page that never settles is
    // not a failure here; whatever it logged on the way still counts).
    async settle(quietMs = 400, maxMs = 3000) {
        const q = this.t(quietMs);
        const m = this.t(maxMs);
        try {
            return await this.page.ev(`new Promise((res) => {
                const now = () => performance.now();
                const t0 = now();
                let last = t0;
                let n = performance.getEntriesByType("resource").length;
                const mo = new MutationObserver(() => { last = now(); });
                mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
                const tick = () => {
                    const k = performance.getEntriesByType("resource").length;
                    if (k !== n) { n = k; last = now(); }
                    if (now() - last >= ${q} || now() - t0 >= ${m}) { mo.disconnect(); res(Math.round(now() - t0)); }
                    else setTimeout(tick, 50);
                };
                tick();
            })`);
        } catch {
            return null;
        }
    }

    // Fail if the screen is one flat colour from edge to edge: an opaque
    // layer over the page, or a page that drew nothing.
    async notBlank(what = "the page") {
        let png;
        try {
            png = decodePng(await this.page.png({ small: true }));
        } catch (e) {
            throw fail(`could not take a screenshot to look at ${what}: ${e.message}`);
        }
        // The page area only: a scrollbar is drawn beside it, outside
        // anything the page puts over itself.
        const [iw, ih, cw, chh] = await this.ev("[innerWidth, innerHeight, document.documentElement.clientWidth, document.documentElement.clientHeight]").catch(() => [1, 1, 1, 1]);
        const f = flatness(png, { width: Math.floor((png.w * cw) / iw), height: Math.floor((png.h * chh) / ih) });
        if (f.flat) throw fail(`${what} is one flat colour (${f.colour}) across the whole screen`);
        return f;
    }

    // Run fn(page) in a tab of its own browser context: no cookies or
    // storage shared with the main tab, as a second device would be. What
    // that tab logs and gathers counts for the check.
    async otherDevice(fn) {
        const page = await this.browser.newPage({ isolated: true });
        try {
            // The tab in front: a tab behind another gets no animation
            // frames, and Refract waits on frames.
            await page.activate().catch(() => {});
            const v = this.page.vp;
            if (v) await page.viewport(v.w, v.h, { mobile: v.mobile });
            return await fn(page);
        } finally {
            await this.gather(page);
            this.extraLogs.push(...page.logs);
            await page.close().catch(() => {});
            await this.page.activate().catch(() => {});
        }
    }

    async waitFor(expr, ms = 10000, what = expr, page = this.page) {
        const more = this.patience(ms);
        const t0 = Date.now();
        let last = null;
        while (more()) {
            try {
                // A DOM node cannot travel back by value: it counts as true.
                const v = await page.ev(`(async () => { try { const v = await (${expr}); return v && typeof v === "object" && "nodeType" in v ? true : v; } catch (e) { return false; } })()`);
                if (v) return v;
            } catch (e) {
                last = e;
            }
            await sleep(120);
        }
        throw fail(`timed out after ${((Date.now() - t0) / 1000).toFixed(0)}s waiting for ${what}` + (last ? ` (${String(last.message).slice(0, 120)})` : ""));
    }

    async shot(name) {
        fs.mkdirSync(this.out, { recursive: true });
        const f = path.join(this.out, `${this.kind}-${this.vp}-${name.replace(/[^\w.-]+/g, "_")}.png`);
        // The check's whole console beside the picture, every level.
        try {
            fs.writeFileSync(f.replace(/\.png$/, ".console.txt"), this.logs().map((l) => `[${l.level}]${l.at ? " " + l.at : ""} ${l.text}`).join("\n") + "\n");
        } catch { /* no log */ }
        try {
            await this.page.shot(f);
            return f;
        } catch {
            return null;
        }
    }

    // Set Refract settings the way a returning user has them: on the server
    // (pulled at boot) and in this browser's localStorage. null removes a key.
    async settings(map) {
        const cur = await this.stash.refract();
        for (const [k, v] of Object.entries(map)) {
            if (v === null) delete cur[k];
            else cur[k] = v;
        }
        await this.stash.gql('mutation($v: Any){ configureUISetting(key: "refract", value: $v) }', { v: cur });
        const js = Object.entries(map)
            .map(([k, v]) => (v === null ? `localStorage.removeItem(${JSON.stringify(k)});` : `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(String(v))});`))
            .join("");
        try {
            await this.page.ev(`(() => { ${js} return true; })()`);
        } catch { /* no page yet: the server copy is enough */ }
    }
}

// Script fragments shared by checks.
export const JS = {
    // __laid(e): laid out, not hidden by CSS, some size. Says nothing about
    // whether it is in view or covered.
    //
    // __vis(e, scope): __laid, at least partly inside the viewport, and not
    // covered: of five points spread over its visible part, at least one
    // hits the element or something inside it (or inside scope, for a
    // canvas whose click targets sit in a layer above it). Points are
    // followed into shadow roots. An opaque layer over the page fails it.
    visible: `function __laid(e) {
        if (!e || !e.isConnected) return false;
        const r = e.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) return false;
        if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
        const s = getComputedStyle(e);
        return s.visibility !== "hidden" && s.display !== "none";
    }
    function __hitAt(x, y) {
        let el = document.elementFromPoint(x, y);
        while (el && el.shadowRoot) {
            const inner = el.shadowRoot.elementFromPoint(x, y);
            if (!inner || inner === el) break;
            el = inner;
        }
        return el;
    }
    function __inside(outer, el) {
        for (let n = el; n; n = n.parentNode || n.host) if (n === outer) return true;
        return false;
    }
    function __desc(e) {
        if (!e) return "nothing";
        const r = e.getBoundingClientRect();
        const cls = String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className || "").split(/\\s+/).filter(Boolean).slice(0, 2);
        return e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (cls.length ? "." + cls.join(".") : "") + " " + Math.round(r.width) + "x" + Math.round(r.height);
    }
    // The grid or row a canvas belongs to: its click targets sit above it.
    function __scopeOf(e) {
        return (e && e.closest && e.closest(".refract-grid-root, .refract-scenegrid-root, .refract-eg-root, .recommendation-row")) || e;
    }
    function __vis(e, scope) {
        if (!__laid(e)) return false;
        const r = e.getBoundingClientRect();
        const x0 = Math.max(r.left, 0), x1 = Math.min(r.right, innerWidth);
        const y0 = Math.max(r.top, 0), y1 = Math.min(r.bottom, innerHeight);
        if (x1 - x0 < 1 || y1 - y0 < 1) return false;
        // Only an element counts as a scope: arr.filter(__vis) passes an index.
        const box = scope && scope.nodeType === 1 ? scope : e;
        const pts = [[0.5, 0.5], [0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85]];
        return pts.some(([fx, fy]) => {
            const h = __hitAt(x0 + (x1 - x0) * fx, y0 + (y1 - y0) * fy);
            return !!h && __inside(box, h);
        });
    }`,
};
