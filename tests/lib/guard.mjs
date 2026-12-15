// The script every page runs before its own: it stops the page from
// writing to Stash, writes down what Refract swallowed, and counts WebGL
// draws.
//
// Writes. Every GraphQL mutation and every request that is not a GET is
// refused (the page gets a GraphQL error back) and written down, except
// the one write a page may make on its own (see allowedWrite), which goes
// through to the throwaway Stash and is written down as allowed, and a
// write a check permits for a record it made (see judgePermit), which goes
// through and is written down with its variables. The list survives
// navigation (sessionStorage), so the suite reads it once per check.
//
// Swallowed errors. Refract notes every error its handlers swallow on
// window.__refractErrors. The list is made here, before Refract runs, so
// each entry is also kept in sessionStorage and survives navigation.
//
// ResizeObserver loops. The browser reports "ResizeObserver loop ..." as a
// window error event, not always on the console. Each one is counted per
// page here (1.25.0's flashing bug showed dozens a page).
//
// Draws. drawArrays / drawElements and their instanced forms are counted on
// every WebGL context, for the lite mode check.

// Read a GraphQL document far enough to judge it: every definition, and for
// each operation its type and the selections at its top level (fields with
// their arguments, and fragment spreads). Strings, block strings and
// comments are read as what they are, so text inside them never counts.
// Returns null for text that is not a document this can read.
//
// Plain ES2020 with no outside names: it is also put into every page as
// source text (see PRELOAD).
export function gqlDocument(text) {
    const src = String(text == null ? "" : text);
    const n = src.length;
    const toks = [];
    const NAME = /[_A-Za-z][_0-9A-Za-z]*/y;
    const NUM = /-?(0|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?/y;
    let i = 0;
    while (i < n) {
        const c = src[i];
        if (c === " " || c === "\t" || c === "\n" || c === "\r" || c === "," || c === "﻿") { i++; continue; }
        if (c === "#") {
            while (i < n && src[i] !== "\n" && src[i] !== "\r") i++;
            continue;
        }
        if (c === '"') {
            let v = "";
            let j;
            if (src.startsWith('"""', i)) {
                j = i + 3;
                for (;;) {
                    if (j >= n) return null;
                    if (src.startsWith('\\"""', j)) { v += '"""'; j += 4; continue; }
                    if (src.startsWith('"""', j)) { j += 3; break; }
                    v += src[j++];
                }
            } else {
                j = i + 1;
                for (;;) {
                    if (j >= n || src[j] === "\n" || src[j] === "\r") return null;
                    const d = src[j];
                    if (d === '"') { j++; break; }
                    if (d === "\\") {
                        const e = src[j + 1];
                        if (e === "u") {
                            let hex;
                            if (src[j + 2] === "{") {
                                const end = src.indexOf("}", j + 3);
                                if (end < 0) return null;
                                hex = src.slice(j + 3, end);
                                j = end + 1;
                            } else {
                                hex = src.slice(j + 2, j + 6);
                                j += 6;
                            }
                            if (!/^[0-9A-Fa-f]{1,6}$/.test(hex)) return null;
                            v += String.fromCodePoint(parseInt(hex, 16));
                            continue;
                        }
                        const esc = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };
                        if (!(e in esc)) return null;
                        v += esc[e];
                        j += 2;
                        continue;
                    }
                    v += d;
                    j++;
                }
            }
            toks.push({ t: "str", v });
            i = j;
            continue;
        }
        if (src.startsWith("...", i)) { toks.push({ t: "p", v: "..." }); i += 3; continue; }
        if ("!$&():=@[]{}|".indexOf(c) >= 0) { toks.push({ t: "p", v: c }); i++; continue; }
        NAME.lastIndex = i;
        let m = NAME.exec(src);
        if (m) { toks.push({ t: "name", v: m[0] }); i += m[0].length; continue; }
        NUM.lastIndex = i;
        m = NUM.exec(src);
        if (m && m[0] && m[0] !== "-") { toks.push({ t: "num", v: m[0] }); i += m[0].length; continue; }
        return null;
    }

    let p = 0;
    const isP = (v) => !!toks[p] && toks[p].t === "p" && toks[p].v === v;
    const isName = () => !!toks[p] && toks[p].t === "name";
    const bad = () => { throw new Error("not a document"); };
    const expect = (v) => { if (!isP(v)) bad(); p++; };
    const name = () => { if (!isName()) bad(); return toks[p++].v; };
    function value() {
        const k = toks[p];
        if (!k) bad();
        if (k.t === "str") { p++; return { str: k.v }; }
        if (k.t === "num" || k.t === "name") { p++; return {}; }
        if (isP("$")) { p++; return { variable: name() }; }
        if (isP("[")) { p++; while (!isP("]")) value(); p++; return {}; }
        if (isP("{")) { p++; while (!isP("}")) { name(); expect(":"); value(); } p++; return {}; }
        return bad();
    }
    function args() {
        const a = {};
        if (!isP("(")) return a;
        p++;
        while (!isP(")")) {
            const k = name();
            expect(":");
            const v = value();
            // The same argument twice: never the allowed write.
            a[k] = Object.prototype.hasOwnProperty.call(a, k) ? { dup: true } : v;
        }
        p++;
        return a;
    }
    function directives() {
        let any = false;
        while (isP("@")) { p++; name(); args(); any = true; }
        return any;
    }
    function type() {
        if (isP("[")) { p++; type(); expect("]"); } else name();
        if (isP("!")) p++;
    }
    function selections() {
        expect("{");
        const out = [];
        while (!isP("}")) {
            if (isP("...")) {
                p++;
                if (isName() && toks[p].v !== "on") {
                    out.push({ spread: name(), directives: directives() });
                } else {
                    if (isName()) { p++; name(); }
                    const d = directives();
                    out.push({ inline: selections(), directives: d });
                }
                continue;
            }
            let field = name();
            let alias = null;
            if (isP(":")) { p++; alias = field; field = name(); }
            const a = args();
            const d = directives();
            const sub = isP("{") ? selections() : null;
            out.push({ field, alias, args: a, directives: d, sub });
        }
        p++;
        return out;
    }
    const defs = [];
    try {
        while (p < toks.length) {
            if (isP("{")) { defs.push({ kind: "query", top: selections() }); continue; }
            const kw = name();
            if (kw === "query" || kw === "mutation" || kw === "subscription") {
                const nm = isName() ? name() : null;
                if (isP("(")) {
                    p++;
                    while (!isP(")")) {
                        expect("$"); name(); expect(":"); type();
                        if (isP("=")) { p++; value(); }
                        directives();
                    }
                    p++;
                }
                const d = directives();
                defs.push({ kind: kw, name: nm, directives: d, top: selections() });
            } else if (kw === "fragment") {
                const nm = name();
                if (name() !== "on") bad();
                name();
                directives();
                defs.push({ kind: "fragment", name: nm, top: selections() });
            } else {
                bad();
            }
        }
    } catch (e) {
        return null;
    }
    return defs.length ? defs : null;
}

// Is one GraphQL request a write, and is it the one write a page may make?
// That one is Refract saving its settings: a document holding nothing but a
// single mutation whose only selection is configureUISetting with the
// literal argument key: "refract" (an alias is fine, a directive is not: a
// directive could make the server skip it or run something else). A second
// operation, a fragment, a second field, a spread, a variable for the key:
// all blocked. Text that cannot be read as a document is a write when the
// word mutation appears in it at all.
//
// Returns { write: false } or { write: true, allowed, what }.
export function judgeQuery(text) {
    const q = String(text == null ? "" : text);
    const doc = gqlDocument(q);
    const flat = q.replace(/\s+/g, " ").slice(0, 80);
    if (!doc) {
        return /(^|[^_0-9A-Za-z])mutation([^_0-9A-Za-z]|$)/.test(q)
            ? { write: true, allowed: false, what: "unreadable document: " + flat }
            : { write: false };
    }
    const muts = doc.filter((d) => d.kind === "mutation");
    if (!muts.length) return { write: false };
    const m = muts[0];
    const first = m.top[0] || {};
    const ok = doc.length === 1 && !m.directives && m.top.length === 1 &&
        first.field === "configureUISetting" && !first.directives && !first.sub &&
        !!first.args.key && first.args.key.str === "refract";
    if (ok) return { write: true, allowed: true, what: 'configureUISetting(key: "refract")' };
    const names = [];
    for (const d of muts) for (const s of d.top) names.push(s.field || (s.spread ? "..." + s.spread : "...inline"));
    return { write: true, allowed: false, what: (names.join(", ") || "empty mutation") + (doc.length > 1 ? " (" + doc.length + " definitions)" : "") + ": " + flat };
}

// The one write a page may make, as people read it.
export const ALLOWED_WRITE = 'a document holding only mutation { configureUISetting(key: "refract", value: ...) }';

// A permit: a write one check lets through on purpose, to a record that
// check made itself on the throwaway Stash (the Edit page's save, say).
// permits is a list of { field, id }, or { field, name } for a record the
// page itself makes (a new tag, say). A request passes when its document
// holds exactly one mutation, that mutation holds exactly one field, the
// field is a permit's field, its one argument is `input` given as a
// variable, and that variable's id is the permit's id; for a name permit,
// the variable has no id and its name is exactly the permit's name.
// Fragments may come along (they only shape what comes back). A second
// field, a second mutation, a query beside it, a directive, an input
// written into the document instead of passed as a variable, another id,
// another name or another field: all refused, as before. Returns the
// permit used, or null.
export function judgePermit(text, variables, permits) {
    if (!Array.isArray(permits) || !permits.length) return null;
    const doc = gqlDocument(String(text == null ? "" : text));
    if (!doc) return null;
    if (doc.some((d) => d.kind !== "mutation" && d.kind !== "fragment")) return null;
    const muts = doc.filter((d) => d.kind === "mutation");
    if (muts.length !== 1) return null;
    const m = muts[0];
    if (m.directives || m.top.length !== 1) return null;
    const f = m.top[0];
    if (!f.field || f.directives || f.spread || f.inline) return null;
    const names = Object.keys(f.args || {});
    if (names.length !== 1 || names[0] !== "input" || !f.args.input.variable) return null;
    const v = variables && typeof variables === "object" ? variables[f.args.input.variable] : null;
    if (!v || typeof v !== "object") return null;
    const hasId = v.id !== null && v.id !== undefined;
    for (const p of permits) {
        if (!p || p.field !== f.field) continue;
        if (p.name !== undefined) {
            if (!hasId && typeof v.name === "string" && v.name === p.name) return p;
        } else if (hasId && String(p.id) === String(v.id)) return p;
    }
    return null;
}

export const PRELOAD = `(() => {
  if (window.__smoke) return;
  ${gqlDocument.toString()}
  ${judgeQuery.toString()}
  ${judgePermit.toString()}
  const S = window.__smoke = { draws: 0, writes: [] };
  // The writes a check permits (see judgePermit), set by the check itself.
  function permits() {
    try { return JSON.parse(sessionStorage.getItem("__smoke.permits") || "[]"); } catch (e) { return []; }
  }
  function keep(key, item, max) {
    try {
      const a = JSON.parse(sessionStorage.getItem(key) || "[]");
      a.push(item);
      sessionStorage.setItem(key, JSON.stringify(a.slice(-max)));
    } catch (e) {}
  }
  function note(w) {
    w.at = location.pathname;
    S.writes.push(w);
    keep("__smoke.writes", w, 200);
  }

  // Refract's swallowed errors (refract.js refractNoteError pushes here).
  const errs = [];
  Object.defineProperty(errs, "push", {
    value: function () {
      for (let k = 0; k < arguments.length; k++) {
        const x = arguments[k];
        Array.prototype.push.call(this, x);
        try { keep("__smoke.rfxerr", { where: String(x && x.where), message: String(x && x.message), stack: String((x && x.stack) || ""), at: location.pathname }, 100); } catch (e) {}
      }
      return this.length;
    },
  });
  window.__refractErrors = errs;

  // ResizeObserver loop reports, counted per page load: the path and this
  // document's start time, so a check that loads the same address eight
  // times is judged per load and not on the eight added together.
  const roDoc = String(Math.round((typeof performance !== "undefined" && performance.timeOrigin) || Date.now()));
  window.addEventListener("error", (ev) => {
    if (/ResizeObserver loop/i.test(String((ev && ev.message) || ""))) keep("__smoke.roloop", { path: location.pathname, doc: roDoc }, 500);
  }, true);

  function opsOf(text) {
    // One GraphQL body, a batch, or the "operations" part of a multipart body.
    let j = null;
    try { j = JSON.parse(text); } catch (e) { return [{ query: String(text || "") }]; }
    return (Array.isArray(j) ? j : [j]).filter(Boolean);
  }
  // Decide on one request. Returns null to let it through, or the reason.
  function judge(method, url, body) {
    method = String(method || "GET").toUpperCase();
    let u;
    try { u = new URL(url, location.href); } catch (e) { return null; }
    if (method === "GET" || method === "HEAD" || method === "OPTIONS") return null;
    const gql = u.origin === location.origin && /\\/graphql\\/?$/.test(u.pathname);
    if (!gql) {
      note({ kind: "blocked", what: method + " " + u.pathname });
      return "write";
    }
    let text = body;
    if (body && typeof FormData !== "undefined" && body instanceof FormData) text = body.get("operations");
    if (typeof text !== "string") text = "";
    for (const op of opsOf(text)) {
      if (!op || typeof op.query !== "string") {
        note({ kind: "blocked", what: "a GraphQL request with no query text" });
        return "mutation";
      }
      const v = judgeQuery(op.query);
      if (!v.write) continue;
      if (v.allowed) { note({ kind: "allowed", what: v.what }); continue; }
      const p = judgePermit(op.query, op.variables, permits());
      if (p) {
        // Let through, and the variables kept for the check to read.
        note({ kind: "permitted", what: p.field + " on " + (p.name !== undefined ? JSON.stringify(p.name) : p.id) });
        keep("__smoke.captured", p.name !== undefined
          ? { field: p.field, name: p.name, variables: op.variables || null, at: location.pathname }
          : { field: p.field, id: String(p.id), variables: op.variables || null, at: location.pathname }, 50);
        continue;
      }
      note({ kind: "blocked", what: v.what });
      return "mutation";
    }
    return null;
  }
  const refusal = () => new Response(JSON.stringify({ data: null, errors: [{ message: "write blocked by the Refract smoke test" }] }),
    { status: 200, headers: { "content-type": "application/json" } });
  const ofetch = window.fetch;
  window.fetch = function (input, init) {
    try {
      const req = input instanceof Request ? input : null;
      const method = (init && init.method) || (req && req.method) || "GET";
      const url = req ? req.url : String(input);
      let body = init && init.body;
      if (req && !body && method.toUpperCase() !== "GET") {
        // A Request with its own body: read a copy, then decide.
        return req.clone().text().then((t) => (judge(method, url, t) ? refusal() : ofetch.call(window, input, init)));
      }
      if (judge(method, url, body)) return Promise.resolve(refusal());
    } catch (e) {}
    return ofetch.apply(this, arguments);
  };
  const oopen = XMLHttpRequest.prototype.open;
  const osend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) { this.__smoke = [m, u]; return oopen.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function (body) {
    const mu = this.__smoke || ["GET", ""];
    if (judge(mu[0], mu[1], body)) {
      // Answer the way the fetch refusal does, events and all: the request
      // goes to a data: URL holding the refusal instead.
      const r = JSON.stringify({ data: null, errors: [{ message: "write blocked by the Refract smoke test" }] });
      oopen.call(this, "GET", "data:application/json," + encodeURIComponent(r), true);
      return osend.call(this);
    }
    return osend.apply(this, arguments);
  };
  if (navigator.sendBeacon) {
    const ob = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (u, d) { return judge("POST", u, typeof d === "string" ? d : "") ? false : ob(u, d); };
  }
  const owsSend = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    try {
      const j = JSON.parse(data);
      const pl = j && j.payload;
      if (pl && typeof pl.query === "string") {
        const v = judgeQuery(pl.query);
        if (v.write && !v.allowed) { note({ kind: "blocked", what: "websocket " + v.what }); return; }
      }
    } catch (e) {}
    return owsSend.apply(this, arguments);
  };
  // WebGL draw counting.
  function wrapGL(proto) {
    if (!proto) return;
    for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"]) {
      const f = proto[k];
      if (typeof f !== "function") continue;
      proto[k] = function () { S.draws++; return f.apply(this, arguments); };
    }
  }
  try { wrapGL(window.WebGLRenderingContext && WebGLRenderingContext.prototype); } catch (e) {}
  try { wrapGL(window.WebGL2RenderingContext && WebGL2RenderingContext.prototype); } catch (e) {}
  try {
    const ext = WebGLRenderingContext.prototype.getExtension;
    WebGLRenderingContext.prototype.getExtension = function (n) {
      const x = ext.apply(this, arguments);
      if (x && n === "ANGLE_instanced_arrays" && !x.__smoke) {
        x.__smoke = 1;
        for (const k of ["drawArraysInstancedANGLE", "drawElementsInstancedANGLE"]) {
          const f = x[k];
          if (typeof f === "function") x[k] = function () { S.draws++; return f.apply(this, arguments); };
        }
      }
      return x;
    };
  } catch (e) {}
})();`;

// Read and clear what the tab has gathered since the last read, across
// every page it went through: the writes, Refract's swallowed errors, the
// ResizeObserver loop reports (the path of the page each came from), and
// the variables of every permitted write.
export const TAKE = `(() => {
  const take = (k) => { let a = []; try { a = JSON.parse(sessionStorage.getItem(k) || "[]"); sessionStorage.removeItem(k); } catch (e) {} return a; };
  return { writes: take("__smoke.writes"), errors: take("__smoke.rfxerr"), roLoops: take("__smoke.roloop"), captured: take("__smoke.captured") };
})()`;
