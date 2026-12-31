// Headless Chromium (DevTools protocol) and headless Firefox Developer
// Edition (WebDriver BiDi) behind one small page interface, so a check is
// written once and runs in both.
//
// Firefox is the user's own browser: it always runs with a profile made
// here, under the run's scratch folder, and --no-remote, so it never touches
// his profile or his running Firefox.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { start, stop, freePort, sleep } from "./proc.mjs";
import { PRELOAD } from "./guard.mjs";
import { assertScratch } from "./stash.mjs";
import { WS } from "./ws.mjs";

export const CHROMIUM = process.env.REFRACT_TEST_CHROMIUM || "/usr/bin/chromium";
export const FIREFOX = process.env.REFRACT_TEST_FIREFOX || path.join(os.homedir(), "Apps/firefox-developer-edition/firefox");

// How long the browser has to answer one command. Every wait a check runs
// in the page is far shorter; past this the browser has dropped the answer
// (Firefox has lost a script.evaluate after a navigation, with "argument is
// not a global object" in its log, and the run then waited for good). The
// command fails instead, and owner.lost counts it so the runner can give
// the next check a new tab.
export const ANSWER_MS = 60000;

export function awaitAnswer(owner, pend, i, method, res, rej, ms = ANSWER_MS) {
    const t = setTimeout(() => {
        if (!pend.delete(i)) return;
        owner.lost = (owner.lost || 0) + 1;
        rej(new Error(`${method}: the browser gave no answer in ${ms / 1000}s`));
    }, ms);
    pend.set(i, { method, res: (v) => (clearTimeout(t), res(v)), rej: (e) => (clearTimeout(t), rej(e)) });
}

// ── Keys ────────────────────────────────────────────────────────────────

const CDP_KEYS = {
    Tab: { code: "Tab", vk: 9 },
    Enter: { code: "Enter", vk: 13, text: "\r" },
    Escape: { code: "Escape", vk: 27 },
    Space: { key: " ", code: "Space", vk: 32, text: " " },
    ArrowLeft: { code: "ArrowLeft", vk: 37 },
    ArrowUp: { code: "ArrowUp", vk: 38 },
    ArrowRight: { code: "ArrowRight", vk: 39 },
    ArrowDown: { code: "ArrowDown", vk: 40 },
    F10: { code: "F10", vk: 121 },
    Shift: { code: "ShiftLeft", vk: 16 },
    Backspace: { code: "Backspace", vk: 8 },
    // As a US keyboard types them; the shifted ones want { shift: true }.
    "<": { key: "<", code: "Comma", vk: 188, text: "<" },
    ">": { key: ">", code: "Period", vk: 190, text: ">" },
    ";": { key: ";", code: "Semicolon", vk: 186, text: ";" },
    "'": { key: "'", code: "Quote", vk: 222, text: "'" },
    "{": { key: "{", code: "BracketLeft", vk: 219, text: "{" },
    "}": { key: "}", code: "BracketRight", vk: 221, text: "}" },
};
const BIDI_KEYS = {
    Tab: "", Enter: "", Escape: "", Space: " ", ArrowLeft: "", ArrowUp: "",
    ArrowRight: "", ArrowDown: "", F10: "", Shift: "",
    Backspace: "\uE003",
};

// ── Chromium ────────────────────────────────────────────────────────────

class CdpPage {
    constructor(port, target, ws) {
        this.kind = "chromium";
        this.port = port;
        this.target = target;
        this.ws = ws;
        this.id = 0;
        this.pend = new Map();
        this.lost = 0;
        this.logs = [];
        this.net = [];
        this.reqs = new Map();
        ws.onmessage = (m) => this.onMessage(JSON.parse(m.data));
        ws.onclose = () => {
            for (const { rej } of this.pend.values()) rej(new Error("browser connection closed"));
            this.pend.clear();
        };
    }

    send(method, params = {}) {
        return new Promise((res, rej) => {
            const i = ++this.id;
            awaitAnswer(this, this.pend, i, method, res, rej);
            this.ws.send(JSON.stringify({ id: i, method, params }));
        });
    }

    onMessage(msg) {
        if (msg.id && this.pend.has(msg.id)) {
            const { res, rej, method } = this.pend.get(msg.id);
            this.pend.delete(msg.id);
            if (msg.error) rej(new Error(`${method}: ${msg.error.message} ${msg.error.data || ""}`));
            else res(msg.result);
            return;
        }
        const p = msg.params || {};
        switch (msg.method) {
            case "Page.javascriptDialogOpening":
                this.send("Page.handleJavaScriptDialog", { accept: false }).catch(() => {});
                this.logs.push({ level: "error", text: "dialog opened: " + p.message });
                break;
            case "Runtime.consoleAPICalled":
                this.logs.push({ level: p.type === "warning" ? "warn" : p.type, text: p.args.map((a) => a.value ?? a.description ?? a.unserializableValue ?? (a.preview ? JSON.stringify(a.preview.properties || a.preview) : a.type)).join(" "), at: ((f) => f && `${f.url}:${f.lineNumber + 1}:${f.columnNumber + 1}`)(p.stackTrace && p.stackTrace.callFrames[0]), args: p.args.map((a) => a.type + (a.subtype ? "/" + a.subtype : "")).join(",") });
                break;
            case "Runtime.exceptionThrown": {
                const d = p.exceptionDetails;
                this.logs.push({ level: "error", exception: true, text: "uncaught: " + ((d.exception && d.exception.description) || d.text) });
                break;
            }
            case "Log.entryAdded":
                if (p.entry.level === "error") this.logs.push({ level: "error", source: p.entry.source, text: p.entry.text + (p.entry.url ? " " + p.entry.url : ""), at: p.entry.url, entry: JSON.stringify(p.entry).slice(0, 300) });
                break;
            case "Network.requestWillBeSent":
                this.reqs.set(p.requestId, { method: p.request.method, url: p.request.url, post: p.request.postData || "" });
                break;
            case "Network.responseReceived": {
                const r = this.reqs.get(p.requestId);
                if (r) this.net.push({ ...r, status: p.response.status });
                break;
            }
            case "Network.loadingFailed": {
                const r = this.reqs.get(p.requestId);
                if (r) this.net.push({ ...r, status: 0, failed: p.errorText, canceled: !!p.canceled });
                break;
            }
        }
    }

    async init() {
        await this.send("Page.enable");
        await this.send("Runtime.enable");
        await this.send("Log.enable");
        await this.send("Network.enable", { maxPostDataSize: 65536 });
        await this.send("Page.addScriptToEvaluateOnNewDocument", { source: PRELOAD });
        await this.send("Emulation.setFocusEmulationEnabled", { enabled: true });
        await this.send("Page.bringToFront");
        return this;
    }

    async viewport(w, h, { mobile = false } = {}) {
        this.vp = { w, h, mobile };
        await this.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });
        await this.send("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
    }

    // Run `source` at the start of every new document in this tab, before
    // the page's own scripts (after the guard's preload). Returns a
    // function that stops it.
    async preload(source) {
        const { identifier } = await this.send("Page.addScriptToEvaluateOnNewDocument", { source });
        return () => this.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    }

    async ev(expr, timeout = 20000) {
        const r = await this.send("Runtime.evaluate", { expression: `(async () => (${expr}))()`, awaitPromise: true, returnByValue: true, timeout });
        if (r.exceptionDetails) throw new Error("eval: " + ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text));
        return r.result.value;
    }

    async goto(url) {
        await this.send("Page.navigate", { url });
        await sleep(200);
        const t0 = Date.now();
        for (;;) {
            try {
                if (await this.ev("document.readyState === 'complete' && location.href !== 'about:blank'", 3000)) return;
            } catch { /* page in between documents */ }
            if (Date.now() - t0 > 30000) throw new Error("page did not finish loading: " + url);
            await sleep(100);
        }
    }

    async key(name, { shift = false } = {}) {
        // A single letter types itself (a page's keyboard shortcut: e, f).
        const letter = /^[a-z]$/.test(name) ? { key: name, code: "Key" + name.toUpperCase(), vk: name.toUpperCase().charCodeAt(0), text: name } : null;
        const k = CDP_KEYS[name] || letter || { code: name, vk: 0 };
        const key = k.key || name;
        const modifiers = shift ? 8 : 0;
        if (shift) await this.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Shift", code: "ShiftLeft", windowsVirtualKeyCode: 16, modifiers });
        await this.send("Input.dispatchKeyEvent", { type: k.text ? "keyDown" : "rawKeyDown", key, code: k.code, windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk, text: k.text, unmodifiedText: k.text, modifiers });
        await this.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: k.code, windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk, modifiers });
        if (shift) await this.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Shift", code: "ShiftLeft", windowsVirtualKeyCode: 16 });
    }

    async mouse(type, x, y, { button = "left" } = {}) {
        const t = { down: "mousePressed", up: "mouseReleased", move: "mouseMoved" }[type];
        await this.send("Input.dispatchMouseEvent", { type: t, x, y, button: type === "move" ? "none" : button, buttons: type === "down" ? (button === "right" ? 2 : 1) : 0, clickCount: type === "move" ? 0 : 1 });
    }

    // A move with the button held down (a drag).
    async drag(x, y) {
        await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", buttons: 1 });
    }

    async click(x, y, { button = "left" } = {}) {
        await this.mouse("move", x, y);
        await this.mouse("down", x, y, { button });
        await this.mouse("up", x, y, { button });
    }

    // x and y are on the page's layout viewport (getBoundingClientRect), but
    // a touch lands on the visual viewport. They differ on Android when a box
    // has focus: the keyboard's bar shrinks the screen and the page pans under
    // it (48 px on the emulator), so the point is moved by the visual
    // viewport's offset and scale.
    async tap(x, y) {
        const [ox, oy, s] = await this.ev("window.visualViewport ? [visualViewport.offsetLeft, visualViewport.offsetTop, visualViewport.scale] : [0, 0, 1]").catch(() => [0, 0, 1]);
        x = (x - ox) * s;
        y = (y - oy) * s;
        // Both sent before either is answered: a busy page can take seconds
        // to answer the first, and a finger down that long is a hold (a scene
        // card ticks itself after 500 ms), not a tap.
        await Promise.all([
            this.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }),
            this.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }),
        ]);
    }

    // Every tab of this browser: { id, url, window }, and one closed by id.
    async tabs() {
        const list = (await (await fetch(`http://127.0.0.1:${this.port}/json/list`)).json()).filter((t) => t.type === "page");
        return Promise.all(list.map(async (t) => ({ id: t.id, url: t.url, window: (await this.send("Browser.getWindowForTarget", { targetId: t.id })).windowId })));
    }

    async closeTab(id) { await fetch(`http://127.0.0.1:${this.port}/json/close/${id}`); }

    // `n` quick taps on one spot. Sent without waiting for each to be
    // answered: on a busy machine the answers come too late for the second
    // to count as a double tap.
    async taps(x, y, n, gap = 90) {
        const sent = [];
        for (let i = 0; i < n; i++) {
            sent.push(this.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }), this.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }));
            await new Promise((r) => setTimeout(r, gap));
        }
        await Promise.all(sent);
    }

    // The viewport as a PNG, in a Buffer. small: a quarter of the size, for
    // looking at the colours only (much quicker to take and to read).
    async png({ small = false } = {}) {
        const v = this.vp;
        const opt = small && v ? { format: "png", clip: { x: 0, y: 0, width: v.w, height: v.h, scale: 0.25 } } : { format: "png" };
        const r = await this.send("Page.captureScreenshot", opt);
        return Buffer.from(r.data, "base64");
    }

    async shot(file) {
        fs.writeFileSync(file, await this.png());
        return file;
    }

    // Make this the tab that has focus again (after another one was open).
    async activate() {
        await this.send("Page.bringToFront");
    }

    async close() {
        try { await fetch(`http://127.0.0.1:${this.port}/json/close/${this.target.id}`); } catch { /* gone */ }
        try { this.ws.close(); } catch { /* gone */ }
        if (this.onClose) await this.onClose().catch(() => {});
    }
}

export class Chromium {
    static async launch(dir) {
        const b = new Chromium();
        b.dir = assertScratch(dir);
        b.port = await freePort();
        const profile = path.join(dir, "chromium-profile");
        fs.mkdirSync(profile, { recursive: true });
        b.child = start(CHROMIUM, [
            "--headless=new", `--remote-debugging-port=${b.port}`, "--remote-debugging-address=127.0.0.1", `--user-data-dir=${profile}`,
            "--no-first-run", "--no-default-browser-check", "--disable-background-networking", "--disable-sync", "--disable-extensions",
            "--disable-component-update", "--disable-features=Translate,MediaRouter,OptimizationHints", "--mute-audio", "--password-store=basic",
            "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--window-size=1600,1000", "about:blank",
        ], { log: path.join(dir, "chromium.log") });
        const t0 = Date.now();
        for (;;) {
            try {
                const r = await fetch(`http://127.0.0.1:${b.port}/json/version`);
                if (r.ok) break;
            } catch { /* not up yet */ }
            if (b.child.exitCode !== null) throw new Error("chromium exited; see " + path.join(dir, "chromium.log"));
            if (Date.now() - t0 > 30000) throw new Error("chromium did not start");
            await sleep(150);
        }
        b.version = (await (await fetch(`http://127.0.0.1:${b.port}/json/version`)).json()).Browser;
        return b;
    }

    // A browser-level connection, for making separate browser contexts.
    async browserSession() {
        if (this.bs) return this.bs;
        const v = await (await fetch(`http://127.0.0.1:${this.port}/json/version`)).json();
        const ws = new WS(v.webSocketDebuggerUrl);
        await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error("could not reach the browser")); });
        let id = 0;
        const pend = new Map();
        ws.onmessage = (m) => {
            const msg = JSON.parse(m.data);
            const p = msg.id && pend.get(msg.id);
            if (!p) return;
            pend.delete(msg.id);
            if (msg.error) p.rej(new Error(`${p.method}: ${msg.error.message}`));
            else p.res(msg.result);
        };
        this.bs = {
            ws,
            send: (method, params = {}) => new Promise((res, rej) => {
                const i = ++id;
                awaitAnswer(this.bs, pend, i, method, res, rej);
                ws.send(JSON.stringify({ id: i, method, params }));
            }),
        };
        return this.bs;
    }

    // A new tab. isolated: in a browser context of its own, with no
    // cookies, localStorage or sessionStorage shared with the other tabs
    // (a second device, as far as the page can tell).
    async newPage({ isolated = false } = {}) {
        let target;
        let onClose = null;
        if (isolated) {
            const bs = await this.browserSession();
            const { browserContextId } = await bs.send("Target.createBrowserContext", { disposeOnDetach: true });
            const { targetId } = await bs.send("Target.createTarget", { url: "about:blank", browserContextId });
            target = { id: targetId, webSocketDebuggerUrl: `ws://127.0.0.1:${this.port}/devtools/page/${targetId}` };
            onClose = () => bs.send("Target.disposeBrowserContext", { browserContextId });
        } else {
            target = await (await fetch(`http://127.0.0.1:${this.port}/json/new?about:blank`, { method: "PUT" })).json();
        }
        const ws = new WS(target.webSocketDebuggerUrl);
        await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error("could not reach the page")); });
        const page = new CdpPage(this.port, target, ws);
        page.onClose = onClose;
        return page.init();
    }

    async close() {
        try { if (this.bs) this.bs.ws.close(); } catch { /* gone */ }
        await stop(this.child, 3000);
    }
}

// ── Firefox ─────────────────────────────────────────────────────────────

class BidiSession {
    constructor(ws) {
        this.ws = ws;
        this.id = 0;
        this.pend = new Map();
        this.lost = 0;
        this.listeners = new Set();
        this.lastSent = null;
        this.biggest = 0;
        this.total = 0;
        this.recent = [];
        this.top = [];
        ws.onmessage = (m) => {
            if (m.data.length > this.biggest) this.biggest = m.data.length;
            this.total += m.data.length;
            const msg = JSON.parse(m.data);
            const what = `${msg.method || (this.pend.get(msg.id) || {}).method || msg.type} ${m.data.length} at ${new Date().toISOString().slice(11, 19)}`;
            this.recent.push(what);
            if (this.recent.length > 4) this.recent.shift();
            if (m.data.length > 500000) { this.top.push(what); this.top.sort((a, b) => +b.split(" ")[1] - +a.split(" ")[1]); this.top.length = Math.min(this.top.length, 3); }
            if (msg.id && this.pend.has(msg.id)) {
                const { res, rej, method } = this.pend.get(msg.id);
                this.pend.delete(msg.id);
                if (msg.type === "error") rej(new Error(`${method}: ${msg.error}: ${msg.message}`));
                else res(msg.result);
            } else if (msg.type === "event") for (const l of this.listeners) l(msg);
        };
        ws.onclose = (ev) => {
            this.closed = `code ${ev.code}${ev.reason ? ` "${ev.reason}"` : ""}, after ${this.lastSent || "nothing sent"}, largest message ${this.biggest} chars`;
            // Said out loud unless it was asked for (Firefox.close ends the session first).
            if (!/^session\.end /.test(this.lastSent || "")) console.error(`[firefox] the browser connection closed: ${this.closed}; ${this.total} chars in all; last: ${this.recent.join(" | ")}; largest: ${this.top.join(" | ")}`);
            for (const { rej } of this.pend.values()) rej(new Error("browser connection closed: " + this.closed));
            this.pend.clear();
        };
        ws.onerror = (ev) => console.error(`[firefox] browser connection error: ${(ev && (ev.message || (ev.error && ev.error.message))) || ev}`);
    }

    send(method, params = {}) {
        return new Promise((res, rej) => {
            // A message sent on a closed socket is dropped without a word, so
            // the caller would wait out the full answer timeout for nothing.
            if (this.closed) return rej(new Error(`${method}: browser connection closed: ${this.closed}`));
            const i = ++this.id;
            this.lastSent = `${method} at ${new Date().toISOString().slice(11, 19)}`;
            awaitAnswer(this, this.pend, i, method, res, rej);
            this.ws.send(JSON.stringify({ id: i, method, params }));
        });
    }
}

class BidiPage {
    constructor(session, ctx) {
        this.kind = "firefox";
        this.s = session;
        this.ctx = ctx;
        this.logs = [];
        this.net = [];
        this.reqs = new Map();
        this.onEvent = (m) => {
            const p = m.params || {};
            if (m.method === "log.entryAdded") {
                if (!p.source || p.source.context !== ctx) return;
                const level = p.level === "warn" ? "warn" : p.level;
                // Where it came from (the top stack frame), as Chromium's entries have it.
                const f = p.stackTrace && p.stackTrace.callFrames && p.stackTrace.callFrames[0];
                const at = f ? `${f.url}:${f.lineNumber + 1}:${f.columnNumber + 1}` : undefined;
                this.logs.push({ level, exception: p.type === "javascript", text: (p.type === "javascript" ? "uncaught: " : "") + (p.text || ""), at });
            } else if (m.method === "network.responseCompleted" || m.method === "network.fetchError") {
                if (p.context !== ctx) return;
                const r = { method: p.request.method, url: p.request.url, status: p.response ? p.response.status : 0 };
                if (m.method === "network.fetchError") r.failed = p.errorText;
                this.net.push(r);
            }
        };
        session.listeners.add(this.onEvent);
    }

    send(method, params) {
        return this.s.send(method, params);
    }

    // Answers the browser dropped (awaitAnswer), on this tab's session.
    get lost() {
        return this.s.lost || 0;
    }

    // As CdpPage.preload.
    async preload(source) {
        const { script } = await this.send("script.addPreloadScript", { functionDeclaration: "() => { " + source + " }", contexts: [this.ctx] });
        return () => this.send("script.removePreloadScript", { script });
    }

    async init() {
        await this.send("script.addPreloadScript", { functionDeclaration: "() => { " + PRELOAD + " }", contexts: [this.ctx] });
        return this;
    }

    async viewport(w, h, { mobile = false } = {}) {
        this.vp = { w, h, mobile };
        await this.send("browsingContext.setViewport", { context: this.ctx, viewport: { width: w, height: h }, devicePixelRatio: mobile ? 2 : 1 });
    }

    async ev(expr) {
        const r = await this.send("script.evaluate", {
            expression: `(async () => { const __v = await (${expr}); return JSON.stringify(__v === undefined ? null : __v); })()`,
            target: { context: this.ctx },
            awaitPromise: true,
            userActivation: true,
        });
        if (r.type === "exception") throw new Error("eval: " + (r.exceptionDetails.text || JSON.stringify(r.exceptionDetails).slice(0, 300)));
        const s = r.result && r.result.type === "string" ? r.result.value : null;
        return s == null ? null : JSON.parse(s);
    }

    async goto(url) {
        await this.send("browsingContext.navigate", { context: this.ctx, url, wait: "complete" });
    }

    async actions(actions) {
        await this.send("input.performActions", { context: this.ctx, actions });
    }

    async key(name, { shift = false } = {}) {
        const v = BIDI_KEYS[name] || name;
        const acts = [];
        if (shift) acts.push({ type: "keyDown", value: BIDI_KEYS.Shift });
        acts.push({ type: "keyDown", value: v }, { type: "keyUp", value: v });
        if (shift) acts.push({ type: "keyUp", value: BIDI_KEYS.Shift });
        await this.actions([{ type: "key", id: "kbd", actions: acts }]);
    }

    pointer(acts) {
        return this.actions([{ type: "pointer", id: "mouse", parameters: { pointerType: "mouse" }, actions: acts }]);
    }

    async mouse(type, x, y, { button = "left" } = {}) {
        const b = button === "right" ? 2 : 0;
        const move = { type: "pointerMove", x: Math.round(x), y: Math.round(y), origin: "viewport" };
        if (type === "move") return this.pointer([move]);
        if (type === "down") return this.pointer([move, { type: "pointerDown", button: b }]);
        return this.pointer([move, { type: "pointerUp", button: b }]);
    }

    async drag(x, y) {
        return this.pointer([{ type: "pointerMove", x: Math.round(x), y: Math.round(y), origin: "viewport" }]);
    }

    async click(x, y, { button = "left" } = {}) {
        const b = button === "right" ? 2 : 0;
        await this.pointer([{ type: "pointerMove", x: Math.round(x), y: Math.round(y), origin: "viewport" }, { type: "pointerDown", button: b }, { type: "pointerUp", button: b }]);
    }

    async tap(x, y) {
        await this.actions([{ type: "pointer", id: "finger", parameters: { pointerType: "touch" }, actions: [
            { type: "pointerMove", x: Math.round(x), y: Math.round(y), origin: "viewport" }, { type: "pointerDown", button: 0 }, { type: "pointerUp", button: 0 },
        ] }]);
    }

    async tabs() {
        const { contexts } = await this.s.send("browsingContext.getTree", { maxDepth: 0 });
        return contexts.map((c) => ({ id: c.context, url: c.url, window: c.clientWindow }));
    }

    async closeTab(id) { await this.s.send("browsingContext.close", { context: id }); }

    // `n` quick taps on one spot, as one gesture (see the Chromium one).
    async taps(x, y, n, gap = 90) {
        const one = [{ type: "pointerMove", x: Math.round(x), y: Math.round(y), origin: "viewport" }, { type: "pointerDown", button: 0 }, { type: "pointerUp", button: 0 }, { type: "pause", duration: gap }];
        await this.actions([{ type: "pointer", id: "finger", parameters: { pointerType: "touch" }, actions: Array.from({ length: n }, () => one).flat() }]);
    }

    // The viewport as a PNG, in a Buffer.
    async png() {
        const r = await this.send("browsingContext.captureScreenshot", { context: this.ctx });
        return Buffer.from(r.data, "base64");
    }

    async shot(file) {
        fs.writeFileSync(file, await this.png());
        return file;
    }

    // Make this the tab that has focus again (after another one was open).
    async activate() {
        try { await this.send("browsingContext.activate", { context: this.ctx }); } catch { /* older Firefox */ }
    }

    async close() {
        this.s.listeners.delete(this.onEvent);
        try { await this.send("input.releaseActions", { context: this.ctx }); } catch { /* gone */ }
        try { await this.send("browsingContext.close", { context: this.ctx }); } catch { /* gone */ }
        if (this.userContext) {
            try { await this.send("browser.removeUserContext", { userContext: this.userContext }); } catch { /* gone */ }
        }
    }
}

// Firefox preferences for a quiet, self-contained test profile.
const FF_PREFS = {
    "app.update.disabledForTesting": true,
    "app.update.auto": false,
    "app.update.staging.enabled": false,
    "app.update.service.enabled": false,
    "app.update.checkInstallTime": false,
    "browser.shell.checkDefaultBrowser": false,
    "browser.startup.homepage_override.mstone": "ignore",
    "browser.startup.page": 0,
    "browser.aboutwelcome.enabled": false,
    "browser.tabs.warnOnClose": false,
    "browser.sessionstore.resume_from_crash": false,
    "datareporting.policy.dataSubmissionEnabled": false,
    "datareporting.healthreport.uploadEnabled": false,
    "toolkit.telemetry.enabled": false,
    "toolkit.telemetry.unified": false,
    "app.normandy.enabled": false,
    "extensions.update.enabled": false,
    "extensions.autoDisableScopes": 15,
    "browser.safebrowsing.malware.enabled": false,
    "browser.safebrowsing.phishing.enabled": false,
    "network.captive-portal-service.enabled": false,
    "network.connectivity-service.enabled": false,
    "browser.newtabpage.enabled": false,
    "webgl.force-enabled": true,
    "media.autoplay.default": 0,
    // Silent, as --mute-audio makes Chromium; the page still reads its own
    // volume and mute.
    "media.volume_scale": "0.0",
    "devtools.chrome.enabled": false,
    "toolkit.startup.max_resumed_crashes": -1,
    "dom.disable_open_during_load": false,
};

export class Firefox {
    static async launch(dir) {
        const b = new Firefox();
        b.dir = assertScratch(dir);
        b.port = await freePort();
        const profile = path.join(dir, "firefox-profile");
        fs.mkdirSync(profile, { recursive: true });
        fs.writeFileSync(path.join(profile, "user.js"), Object.entries(FF_PREFS).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join("\n") + "\n");
        b.child = start(FIREFOX, ["--headless", "--no-remote", "--profile", profile, `--remote-debugging-port=${b.port}`, "--remote-allow-hosts", "127.0.0.1", "about:blank"], {
            log: path.join(dir, "firefox.log"),
            env: { MOZ_CRASHREPORTER_DISABLE: "1", MOZ_REMOTE_SETTINGS_DEVTOOLS: "1" },
        });
        const t0 = Date.now();
        for (;;) {
            try {
                const ws = new WS(`ws://127.0.0.1:${b.port}/session`);
                await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error("no")); });
                b.session = new BidiSession(ws);
                break;
            } catch { /* not up yet */ }
            if (b.child.exitCode !== null) throw new Error("firefox exited; see " + path.join(dir, "firefox.log"));
            if (Date.now() - t0 > 40000) throw new Error("firefox did not start");
            await sleep(250);
        }
        const s = await b.session.send("session.new", { capabilities: { alwaysMatch: { acceptInsecureCerts: true } } });
        b.version = `Firefox ${s.capabilities.browserVersion}`;
        await b.session.send("session.subscribe", { events: ["log.entryAdded", "network.responseCompleted", "network.fetchError"] });
        return b;
    }

    // A new tab. isolated: in a user context of its own (a container),
    // with no cookies or storage shared with the other tabs.
    async newPage({ isolated = false } = {}) {
        let userContext = null;
        if (isolated) userContext = (await this.session.send("browser.createUserContext", {})).userContext;
        const c = await this.session.send("browsingContext.create", userContext ? { type: "tab", userContext } : { type: "tab" });
        // A tab made this way is not the focused one until it is activated,
        // and a page that is not focused gets no keyboard focus.
        try { await this.session.send("browsingContext.activate", { context: c.context }); } catch { /* older Firefox */ }
        const page = new BidiPage(this.session, c.context);
        page.userContext = userContext;
        return page.init();
    }

    async close() {
        try { await this.session.send("session.end", {}); } catch { /* gone */ }
        await stop(this.child, 5000);
    }
}

export async function launch(kind, dir) {
    // Android's launcher builds on Chromium, so it loads only when asked for.
    if (kind === "android") return (await import("./android.mjs")).Android.launch(dir);
    return kind === "firefox" ? Firefox.launch(dir) : Chromium.launch(dir);
}
