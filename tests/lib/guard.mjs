// The script every page runs before its own: it stops the page from
// writing to Stash and counts WebGL draws.
//
// Writes. Every GraphQL mutation and every request that is not a GET is
// refused (the page gets a GraphQL error back) and written down, except the
// ones in ALLOW, which go through to the throwaway Stash and are written
// down as allowed. The list survives navigation (sessionStorage), so the
// suite reads it once per page.
//
// Draws. drawArrays / drawElements and their instanced forms are counted on
// every WebGL context, for the lite mode check.

// Refract keeps its settings on the server under ui.refract; the top bar's
// first run and every settings change write it. That is the only write a
// page is allowed to make on its own.
export const ALLOW = [/configureUISetting\s*\(\s*key:\s*"refract"/];

export const PRELOAD = `(() => {
  if (window.__smoke) return;
  const ALLOW = [${ALLOW.map((r) => r.toString()).join(", ")}];
  const S = window.__smoke = { draws: 0, writes: [] };
  const KEY = "__smoke.writes";
  function note(w) {
    w.at = location.pathname;
    S.writes.push(w);
    try {
      const a = JSON.parse(sessionStorage.getItem(KEY) || "[]");
      a.push(w);
      sessionStorage.setItem(KEY, JSON.stringify(a.slice(-200)));
    } catch (e) {}
  }
  function opsOf(text) {
    // One GraphQL body, a batch, or the "operations" part of a multipart body.
    let j = null;
    try { j = JSON.parse(text); } catch (e) { return [{ query: String(text || "") }]; }
    return (Array.isArray(j) ? j : [j]).filter(Boolean);
  }
  function mutationIn(op) {
    const q = String((op && op.query) || "").replace(/"(?:[^"\\\\]|\\\\.)*"/g, '""').replace(/#[^\\n]*/g, "");
    return /(^|[\\s}])mutation\\b/.test(q);
  }
  function nameOf(op) {
    const q = String((op && op.query) || "");
    const m = q.match(/mutation\\s*([A-Za-z_][\\w]*)?[\\s\\S]*?\\{\\s*([A-Za-z_][\\w]*)/);
    return (op && op.operationName) || (m ? (m[1] || m[2]) : "?");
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
      if (!mutationIn(op)) continue;
      const q = String(op.query || "");
      if (ALLOW.some((r) => r.test(q))) { note({ kind: "allowed", what: nameOf(op) + ": " + q.replace(/\\s+/g, " ").slice(0, 80) }); continue; }
      note({ kind: "blocked", what: nameOf(op) + ": " + q.replace(/\\s+/g, " ").slice(0, 80) });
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
      const p = j && j.payload;
      if (p && mutationIn(p)) {
        const q = String(p.query || "");
        if (!ALLOW.some((r) => r.test(q))) { note({ kind: "blocked", what: "websocket " + nameOf(p) }); return; }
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

// Read and clear the write list a page has gathered (all pages since the
// last read, in this tab).
export const TAKE_WRITES = `(() => {
  let a = [];
  try { a = JSON.parse(sessionStorage.getItem("__smoke.writes") || "[]"); sessionStorage.removeItem("__smoke.writes"); } catch (e) {}
  return a;
})()`;
