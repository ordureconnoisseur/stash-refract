// What a check gets to work with, and how its result is written down.
//
// A check is { id, title, vp: ["desktop", "phone"], run(ctx) }. run returns a
// one-line reason for its PASS, or throws fail("reason") for a FAIL. Any
// other error is a FAIL too, with the error as the reason.
import fs from "node:fs";
import path from "node:path";
import { sleep } from "../lib/proc.mjs";
import { TAKE_WRITES } from "../lib/guard.mjs";

export class Fail extends Error {}
export const fail = (reason) => new Fail(reason);

export const VIEWPORTS = {
    desktop: { w: 1600, h: 1000, mobile: false },
    phone: { w: 390, h: 844, mobile: true },
};

// Console lines that say nothing about Refract.
const NOISE = [
    /favicon/i,
    /ResizeObserver loop/i,
    /WebSocket|ws:\/\/|websocket/i,
    /Error loading plugins: (NetworkError|The operation was aborted)/i,
    /Download the React DevTools/i,
];

export function realErrors(logs) {
    return logs.filter((l) => l.level === "error" && !NOISE.some((r) => r.test(l.text)));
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
// which shows request bodies) a mutation other than the allowed ones.
export function leakedWrites(net, base, allow) {
    return net.filter((n) => {
        if (!n.url.startsWith(base)) return false;
        const m = (n.method || "GET").toUpperCase();
        if (m === "GET" || m === "HEAD" || m === "OPTIONS") return false;
        if (!/\/graphql\/?$/.test(new URL(n.url).pathname)) return true;
        if (!n.post) return false;
        let ops = [];
        try {
            const j = JSON.parse(n.post);
            ops = Array.isArray(j) ? j : [j];
        } catch {
            return false;
        }
        return ops.some((o) => /(^|[\s}])mutation\b/.test(String(o.query || "")) && !allow.some((r) => r.test(String(o.query || ""))));
    });
}

export class Ctx {
    constructor({ page, stash, ids, browser, out, allow }) {
        this.page = page;
        this.stash = stash;
        this.base = stash.base;
        this.ids = ids;
        this.browser = browser;
        this.out = out;
        this.allow = allow;
        this.vp = "desktop";
        this.allowed = [];
        // What one check leaves for a later one (the top bar's first-run order).
        this.state = {};
        this.mark();
    }

    // Start a fresh window on the page's console and network.
    mark() {
        this.logMark = this.page.logs.length;
        this.netMark = this.page.net.length;
    }

    errors() {
        return realErrors(this.page.logs.slice(this.logMark));
    }

    badRequests() {
        return badRequests(this.page.net.slice(this.netMark), this.base);
    }

    leaks() {
        return leakedWrites(this.page.net.slice(this.netMark), this.base, this.allow);
    }

    // The writes the page tried since the last call. Allowed ones are kept
    // for the summary; blocked ones are returned.
    async writes() {
        let all = [];
        try {
            all = (await this.page.ev(TAKE_WRITES)) || [];
        } catch { /* between documents */ }
        for (const w of all) if (w.kind === "allowed") this.allowed.push(w);
        return all.filter((w) => w.kind !== "allowed");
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
        await this.waitFor(`(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-front-canvas, .recommendation-row")).some(__vis); })()`, 15000, "the home page rows");
    }

    async waitFor(expr, ms = 10000, what = expr) {
        const t0 = Date.now();
        let last = null;
        while (Date.now() - t0 < ms) {
            try {
                // A DOM node cannot travel back by value: it counts as true.
                const v = await this.page.ev(`(async () => { try { const v = await (${expr}); return v && typeof v === "object" && "nodeType" in v ? true : v; } catch (e) { return false; } })()`);
                if (v) return v;
            } catch (e) {
                last = e;
            }
            await sleep(120);
        }
        throw fail(`timed out after ${(ms / 1000).toFixed(0)}s waiting for ${what}` + (last ? ` (${String(last.message).slice(0, 120)})` : ""));
    }

    async shot(name) {
        fs.mkdirSync(this.out, { recursive: true });
        const f = path.join(this.out, `${this.browser}-${this.vp}-${name.replace(/[^\w.-]+/g, "_")}.png`);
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
    // Is the element on screen: laid out, not hidden by CSS, some size.
    visible: `function __vis(e) {
        if (!e || !e.isConnected) return false;
        const r = e.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) return false;
        if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
        const s = getComputedStyle(e);
        return s.visibility !== "hidden" && s.display !== "none";
    }`,
};
