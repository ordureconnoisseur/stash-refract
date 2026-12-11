(function() {
  "use strict";
  const host$1 = window;
  const React = host$1.PluginApi && host$1.PluginApi.React;
  if (!React) {
    throw new Error("refract-cardpics: PluginApi.React is not available");
  }
  const R = React;
  R.createElement;
  R.cloneElement;
  R.Fragment;
  R.Component;
  R.memo;
  R.forwardRef;
  R.createContext;
  const useState = R.useState;
  const useEffect = R.useEffect;
  const useLayoutEffect = R.useLayoutEffect;
  const useMemo = R.useMemo;
  const useCallback = R.useCallback;
  const useRef = R.useRef;
  R.useContext;
  R.useReducer;
  R.isValidElement;
  R.Children;
  const host = window;
  const ReactDOM = host.PluginApi && host.PluginApi.ReactDOM;
  if (!ReactDOM) {
    throw new Error("refract-cardpics: PluginApi.ReactDOM is not available");
  }
  const D = ReactDOM;
  D.createPortal;
  D.flushSync;
  class RefractErrorBoundary extends R.Component {
    constructor(props) {
      super(props);
      this.state = { tripped: false };
    }
    static getDerivedStateFromError() {
      return { tripped: true };
    }
    componentDidCatch(error) {
      try {
        console.warn("[refract-cardpics] card pictures stopped:", error);
      } catch {
      }
      if (this.props.onTrip) {
        try {
          this.props.onTrip(error);
        } catch {
        }
      }
    }
    render() {
      if (this.state.tripped) return this.props.fallback;
      return this.props.children;
    }
  }
  const FRONT_FIELD = "refract_front";
  const BACK_FIELD = "refract_back";
  function rawObject(cf, key) {
    try {
      const raw = cf ? cf[key] : null;
      if (raw == null || raw === "") return null;
      const o = typeof raw === "string" ? JSON.parse(raw) : raw;
      return o && typeof o === "object" && !Array.isArray(o) ? o : null;
    } catch {
      return null;
    }
  }
  function parsedField(cf, key) {
    return rawObject(cf, key);
  }
  function finite(n) {
    return typeof n === "number" && isFinite(n);
  }
  const MIN_CROP = 0.01;
  function validCrop(c) {
    if (!Array.isArray(c) || c.length !== 4 || !c.every(finite)) return null;
    const [x, y, w, h] = c;
    const eps = 1e-6;
    if (x < -eps || y < -eps || w < MIN_CROP - eps || h < MIN_CROP - eps) return null;
    if (x + w > 1 + eps || y + h > 1 + eps) return null;
    return [x, y, w, h];
  }
  function validSize(s) {
    if (!Array.isArray(s) || s.length !== 2 || !s.every(finite)) return null;
    const [w, h] = s;
    return w > 0 && h > 0 ? [w, h] : null;
  }
  function readFront(cf) {
    const o = rawObject(cf, FRONT_FIELD);
    if (!o) return null;
    const crop = validCrop(o.crop);
    const img = validSize(o.img);
    if (!crop || !img) return null;
    const out = { v: 1, crop, img };
    if (typeof o.path === "string" && o.path) out.path = o.path;
    return out;
  }
  function readBack(cf) {
    const o = rawObject(cf, BACK_FIELD);
    if (!o || typeof o.path !== "string" || !o.path) return null;
    const out = { ...o, path: relPath(o.path) };
    const crop = validCrop(o.crop);
    const img = validSize(o.img);
    if (crop && img) {
      out.crop = crop;
      out.img = img;
    } else {
      delete out.crop;
      delete out.img;
    }
    return out;
  }
  function fits(cut2, W, H) {
    return !!cut2 && !!cut2.img && Math.round(cut2.img[0]) === Math.round(W) && Math.round(cut2.img[1]) === Math.round(H);
  }
  function defaultBackCrop(cf, url, image) {
    const f = readFront(cf);
    if (!f || !url) return null;
    const frontUrl = f.path || image;
    return frontUrl && samePicture(url, frontUrl) ? { crop: f.crop, img: f.img } : null;
  }
  function relPath(u) {
    const s = String(u || "");
    const m = s.match(/^(https?:\/\/[^/]+)/i);
    if (m && m[1].toLowerCase() === String(location.origin).toLowerCase()) return s.slice(m[1].length) || "/";
    return s;
  }
  function samePicture(a, b) {
    if (!a || !b) return false;
    const norm = (u) => {
      const r = relPath(u);
      return r.replace(/([?&])t=[^&]*(&|$)/, "$1").replace(/[?&]$/, "");
    };
    return norm(a) === norm(b);
  }
  function roundCrop(c) {
    const r = (n) => Math.round(n * 1e6) / 1e6;
    let [x, y, w, h] = c.map(r);
    w = Math.min(1, Math.max(0, w));
    h = Math.min(1, Math.max(0, h));
    x = Math.max(0, Math.min(x, r(1 - w)));
    y = Math.max(0, Math.min(y, r(1 - h)));
    return [x, y, w, h];
  }
  function frontValue(crop, img, path) {
    const out = { v: 1, crop: roundCrop(crop), img: [Math.round(img[0]), Math.round(img[1])] };
    if (path) out.path = relPath(path);
    return out;
  }
  function backValue(path, crop, img, previous, extra) {
    const base = previous && samePicture(previous.path, path) ? { ...previous } : {};
    delete base.crop;
    delete base.img;
    const out = { ...base, ...extra || {}, path: relPath(path) };
    if (crop && img) {
      out.crop = roundCrop(crop);
      out.img = [Math.round(img[0]), Math.round(img[1])];
    }
    return out;
  }
  function api$1() {
    return window.PluginApi;
  }
  function bridge() {
    return window.__refractCardPicturesBridge || {};
  }
  function client() {
    const c = api$1()?.utils?.StashService?.getClient?.();
    if (!c) throw new Error("Stash's data client is not available on this page");
    return c;
  }
  const docs = {};
  function gql(text) {
    if (docs[text]) return docs[text];
    const g = api$1()?.libraries?.Apollo?.gql;
    if (!g) throw new Error("Stash's GraphQL parser is not available on this page");
    docs[text] = g([text]);
    return docs[text];
  }
  function errorText(err) {
    const e = err;
    const parts = [];
    (e?.graphQLErrors || []).forEach((g) => g?.message && parts.push(g.message));
    (e?.networkError?.result?.errors || []).forEach((g) => g?.message && parts.push(g.message));
    if (!parts.length && e?.networkError?.message) parts.push(e.networkError.message);
    if (!parts.length && e?.message) parts.push(e.message);
    if (!parts.length) parts.push(String(err || "unknown error"));
    return parts.join("; ");
  }
  let narrow = false;
  function hasCustomFields() {
    if (narrow) return false;
    try {
      if (bridge().narrow?.()) return false;
    } catch {
    }
    return true;
  }
  const NO_CUSTOM_FIELDS = "This Stash has no custom fields, so a card-only crop and a per-performer back cannot be saved. Stash 0.28 or newer supports them; replacing the image works on every version.";
  function queryText(full) {
    return `query RefractCardPictures($id: ID!) {
  findPerformer(id: $id) { id name image_path${full ? " custom_fields" : ""} }
  findScenes(scene_filter: { performers: { value: [$id], modifier: INCLUDES } }, filter: { per_page: 12, sort: "rating", direction: DESC }) { scenes { id title paths { screenshot } } }
  findImages(image_filter: { performers: { value: [$id], modifier: INCLUDES } }, filter: { per_page: 12, sort: "rating", direction: DESC }) { images { id title paths { thumbnail image } } }
}`;
  }
  async function runQuery(id) {
    const full = hasCustomFields();
    try {
      const r = await client().query({ query: gql(queryText(full)), variables: { id }, fetchPolicy: "no-cache" });
      return { data: r.data || {}, full };
    } catch (err) {
      if (full && /custom_fields/.test(errorText(err))) {
        narrow = true;
        const r = await client().query({ query: gql(queryText(false)), variables: { id }, fetchPolicy: "no-cache" });
        return { data: r.data || {}, full: false };
      }
      throw err;
    }
  }
  async function fetchPics(id) {
    const { data, full } = await runQuery(id);
    const p = data.findPerformer;
    if (!p) throw new Error("this performer was not found");
    const image = p.image_path || null;
    return {
      id: String(p.id),
      name: p.name || "",
      image,
      hasImage: !!image && !/[?&]default=true/.test(image),
      cf: full ? p.custom_fields || {} : null,
      scenes: (data.findScenes?.scenes || []).filter((s) => s.paths && s.paths.screenshot).map((s) => ({ id: String(s.id), title: s.title || "", url: String(s.paths.screenshot) })),
      photos: (data.findImages?.images || []).filter((i) => i.paths && (i.paths.image || i.paths.thumbnail)).map((i) => ({
        id: String(i.id),
        title: i.title || "",
        url: String(i.paths.image || i.paths.thumbnail),
        thumb: String(i.paths.thumbnail || i.paths.image)
      })),
      narrow: !full
    };
  }
  async function imageNow(id) {
    const r = await client().query({
      query: gql(`query RefractCardPicturesImage($id: ID!) { findPerformer(id: $id) { id image_path } }`),
      variables: { id },
      fetchPolicy: "no-cache"
    });
    const p = r.data?.findPerformer;
    if (!p) throw new Error("this performer was not found");
    return p.image_path || null;
  }
  async function update(id, vars) {
    const full = hasCustomFields();
    const fields = full ? "id image_path custom_fields" : "id image_path";
    const decl = ["$id: ID!"];
    const inner = ["id: $id"];
    if (vars.image !== void 0) {
      decl.push("$image: String");
      inner.push("image: $image");
    }
    if (vars.cf !== void 0) {
      decl.push("$cf: CustomFieldsInput");
      inner.push("custom_fields: $cf");
    }
    const text = `mutation RefractCardPicturesSave(${decl.join(", ")}) {
  performerUpdate(input: { ${inner.join(", ")} }) { ${fields} }
}`;
    let res;
    try {
      res = await client().mutate({ mutation: gql(text), variables: { id, ...vars } });
    } catch (err) {
      throw new Error(errorText(err));
    }
    const out = (res && res.data)?.performerUpdate;
    if (!out || !out.id) {
      throw new Error(res && res.errors && res.errors[0] && res.errors[0].message || "the server did not confirm the change");
    }
    return { image: out.image_path || null, cf: full ? out.custom_fields || {} : null };
  }
  function fieldWrite(key, value) {
    return value ? { partial: { [key]: JSON.stringify(value) } } : { remove: [key] };
  }
  function saveFront(id, value) {
    if (!hasCustomFields()) return Promise.reject(new Error(NO_CUSTOM_FIELDS));
    return update(id, { cf: fieldWrite(FRONT_FIELD, value) });
  }
  function saveBack(id, value) {
    if (!hasCustomFields()) return Promise.reject(new Error(NO_CUSTOM_FIELDS));
    return update(id, { cf: fieldWrite(BACK_FIELD, value) });
  }
  function replaceImage(id, dataUrl) {
    return hasCustomFields() ? update(id, { image: dataUrl, cf: { remove: [FRONT_FIELD] } }) : update(id, { image: dataUrl });
  }
  const EVENT = "refract:card-pictures";
  function announce(id, cf) {
    try {
      window.dispatchEvent(
        new CustomEvent(EVENT, {
          detail: {
            id: String(id),
            front: parsedField(cf, FRONT_FIELD),
            back: parsedField(cf, BACK_FIELD)
          }
        })
      );
    } catch {
    }
  }
  const ASPECT = 2 / 3;
  const MIN_ZOOM = 1;
  const MAX_ZOOM = 4;
  function maxSize(W, H) {
    if (W / H > ASPECT) return { w: H * ASPECT, h: H };
    return { w: W, h: W / ASPECT };
  }
  function zoomOf(f, W, H) {
    return maxSize(W, H).h / f.h;
  }
  function clampPos(f, W, H) {
    return {
      w: f.w,
      h: f.h,
      x: Math.max(0, Math.min(W - f.w, f.x)),
      y: Math.max(0, Math.min(H - f.h, f.y))
    };
  }
  function leastH(W, H) {
    const m = maxSize(W, H);
    return Math.min(m.h, Math.max(m.h / MAX_ZOOM, MIN_CROP * H, MIN_CROP * W / ASPECT));
  }
  function sized(h, W, H) {
    const m = maxSize(W, H);
    const hh = Math.max(leastH(W, H), Math.min(m.h, h));
    return { w: hh * ASPECT, h: hh };
  }
  function clampFrame(f, W, H) {
    const s = sized(f.h, W, H);
    const cx = f.x + f.w / 2;
    const cy = f.y + f.h / 2;
    return clampPos({ x: cx - s.w / 2, y: cy - s.h / 2, w: s.w, h: s.h }, W, H);
  }
  function anchoredFrame(W, H, ax = 0.5, ay = 0.5) {
    const m = maxSize(W, H);
    return { x: (W - m.w) * ax, y: (H - m.h) * ay, w: m.w, h: m.h };
  }
  function withZoom(f, z, W, H) {
    const m = maxSize(W, H);
    const zz = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
    const h = Math.max(leastH(W, H), m.h / zz);
    const w = h * ASPECT;
    const cx = f.x + f.w / 2;
    const cy = f.y + f.h / 2;
    return clampPos({ x: cx - w / 2, y: cy - h / 2, w, h }, W, H);
  }
  function moved(f, dx, dy, W, H) {
    return clampPos({ ...f, x: f.x + dx, y: f.y + dy }, W, H);
  }
  function resized(start, corner, px, py, W, H) {
    const left = corner === "nw" || corner === "sw";
    const top = corner === "nw" || corner === "ne";
    const ax = left ? start.x + start.w : start.x;
    const ay = top ? start.y + start.h : start.y;
    const dw = Math.abs(ax - px);
    const dh = Math.abs(ay - py);
    let h = Math.max(dh, dw / ASPECT);
    const roomW = left ? ax : W - ax;
    const roomH = top ? ay : H - ay;
    h = Math.min(h, roomH, roomW / ASPECT);
    const m = maxSize(W, H);
    h = Math.max(leastH(W, H), Math.min(m.h, h));
    const w = h * ASPECT;
    const x = left ? ax - w : ax;
    const y = top ? ay - h : ay;
    return clampPos({ x, y, w, h }, W, H);
  }
  function toCrop(f, W, H) {
    return [f.x / W, f.y / H, f.w / W, f.h / H];
  }
  function fromCrop(c, W, H) {
    const f = { x: c[0] * W, y: c[1] * H, w: c[2] * W, h: c[3] * H };
    const h = Math.sqrt(f.w * f.h / ASPECT);
    return clampFrame({ x: f.x + f.w / 2 - h * ASPECT / 2, y: f.y + f.h / 2 - h / 2, w: h * ASPECT, h }, W, H);
  }
  function sameFrame(a, b) {
    if (!a || !b) return false;
    const e = 0.5;
    return Math.abs(a.x - b.x) < e && Math.abs(a.y - b.y) < e && Math.abs(a.w - b.w) < e && Math.abs(a.h - b.h) < e;
  }
  function cropBackground(c) {
    const [x, y, w, h] = c;
    const sw = 100 / w;
    const sh = 100 / h;
    const px = w >= 1 ? 0 : x / (1 - w) * 100;
    const py = h >= 1 ? 0 : y / (1 - h) * 100;
    return { size: `${sw}% ${sh}%`, position: `${px}% ${py}%` };
  }
  function pageCard() {
    return document.querySelector(".refract-pr-card .performer-card") || /* Refract's Edit page (pages-create EditPage), where the tiles sit
    under the live card. */
    document.querySelector(".refract-oe .roe-card .performer-card") || document.querySelector(".detail-header-image.refract-ph-card");
  }
  function pictureEl(card) {
    return card.querySelector(".refract-pp-stage") || card.querySelector("img.performer-card-image") || card.querySelector("img.performer");
  }
  function visible(el) {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    let n = el;
    while (n && n !== document.body) {
      const cs = getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
      n = n.parentElement;
    }
    return true;
  }
  function union(els) {
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    els.forEach((e) => {
      const q = e.getBoundingClientRect();
      if (q.width < 1 || q.height < 1) return;
      l = Math.min(l, q.left);
      t = Math.min(t, q.top);
      r = Math.max(r, q.right);
      b = Math.max(b, q.bottom);
    });
    return isFinite(l) ? new DOMRect(l, t, r - l, b - t) : null;
  }
  function relative(box, r, label) {
    if (!r || !box.width || !box.height) return null;
    const x = Math.max(0, (r.left - box.left) / box.width);
    const y = Math.max(0, (r.top - box.top) / box.height);
    const x2 = Math.min(1, (r.right - box.left) / box.width);
    const y2 = Math.min(1, (r.bottom - box.top) / box.height);
    if (x2 - x < 0.01 || y2 - y < 0.01) return null;
    return { label, x, y, w: x2 - x, h: y2 - y };
  }
  function drawn(root, sel) {
    return Array.from(root.querySelectorAll(sel)).filter(visible);
  }
  function frontZones(card) {
    if (!card) return [];
    const pic = pictureEl(card);
    const box = (pic || card).getBoundingClientRect();
    const out = [];
    const banner = drawn(card, ".refract-pc-name-banner:not(.refract-mb-name)");
    out.push(relative(box, union(banner), "Name banner"));
    const pills = drawn(card, ".stash-perf-stats:not(.refract-mb-stats) > *, .stash-perf-country");
    out.push(relative(box, union(pills), "Stat pills"));
    return out.filter(Boolean);
  }
  function backZones(back) {
    if (!back) return [];
    const box = back.getBoundingClientRect();
    const out = [];
    out.push(relative(box, union(drawn(back, ".refract-mb-name")), "Name banner"));
    out.push(relative(box, union(drawn(back, ".refract-mb-tray")), "Photos cover this"));
    const mode = back.getAttribute("data-rating-mode");
    if (mode === "edge") out.push(relative(box, union(drawn(back, ".refract-mb-edge")), "Rating"));
    out.push(relative(box, union(drawn(back, ".refract-mb-stats > *:not(.refract-mb-empty)")), mode === "pill" ? "Rating and stats" : "Stat pills"));
    const dossier = [
      [".refract-cb-head", "Name"],
      [".refract-cb-hero", "Rating"],
      [".refract-cb-media", "Photos cover this"],
      [".refract-cb-foot", "Stats"]
    ];
    dossier.forEach(([sel, label]) => out.push(relative(box, union(drawn(back, sel)), label)));
    return out.filter(Boolean);
  }
  function faceAnchor(card) {
    const parse = (v) => {
      const m = String(v || "").trim().match(/^(-?[\d.]+)%\s+(-?[\d.]+)%$/);
      return m ? [Math.max(0, Math.min(1, +m[1] / 100)), Math.max(0, Math.min(1, +m[2] / 100))] : null;
    };
    if (card) {
      const img = card.querySelector("img.performer-card-image, img.performer");
      const kept = img ? img.getAttribute("data-rfx-anchor") : null;
      const a = kept && parse(kept) || img && parse(restingPosition(img)) || parse(getComputedStyle(card).getPropertyValue("--refract-face-anchor"));
      if (a) return a;
    }
    return [0.5, 0.5];
  }
  function restingPosition(img) {
    try {
      for (const an of img.getAnimations ? img.getAnimations() : []) {
        if (an.transitionProperty !== "object-position") continue;
        const k = an.effect instanceof KeyframeEffect ? an.effect.getKeyframes() : [];
        const end = k[k.length - 1];
        if (end && typeof end.objectPosition === "string") return end.objectPosition;
      }
    } catch {
    }
    return getComputedStyle(img).objectPosition;
  }
  const LARGEST_ZOOM_WIDTH = 470;
  const CONTAINER_PADDING = 30;
  const CARD_MARGIN = 10;
  function gridLargest() {
    const vw = document.documentElement.clientWidth || window.innerWidth;
    if (vw <= 768) {
      return Math.max(0, (vw - 46) / 2);
    }
    const usable = Math.max(LARGEST_ZOOM_WIDTH + CONTAINER_PADDING, vw - 60) - CONTAINER_PADDING;
    const n = Math.max(1, Math.ceil(usable / LARGEST_ZOOM_WIDTH));
    return usable / n - CARD_MARGIN;
  }
  function largestCardPx() {
    const card = pageCard();
    const page = card ? card.getBoundingClientRect().width : 0;
    const css = Math.ceil(Math.max(page, gridLargest(), 340 * 1.06));
    const dpr = window.devicePixelRatio || 1;
    return { css, device: Math.ceil(css * dpr), dpr };
  }
  function strip(el) {
    el.querySelectorAll("a[href]").forEach((a) => a.removeAttribute("href"));
    el.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    el.querySelectorAll("button, a, input, [tabindex]").forEach((n) => n.setAttribute("tabindex", "-1"));
    el.querySelectorAll(
      ".refract-card-flip-btn, .refract-pr-pp-flip, .refract-pr-lightbox, .favorite-button, .refract-cp-tiles"
    ).forEach((n) => n.remove());
  }
  function cloneCard(side, pid) {
    const src = pageCard();
    if (!src) return null;
    const r = src.getBoundingClientRect();
    const width = src.offsetWidth || r.width;
    const height = src.offsetHeight || r.height;
    if (!width || !height) return null;
    const card = src.cloneNode(true);
    card.classList.remove("refract-show-back", "is-flipping", "refract-flipping");
    card.querySelectorAll(".refract-card-back").forEach((n) => n.remove());
    card.style.width = width + "px";
    card.style.height = height + "px";
    card.style.maxWidth = "none";
    card.style.margin = "0";
    card.style.transform = "none";
    card.style.setProperty("scale", "none");
    card.style.setProperty("rotate", "none");
    card.style.setProperty("translate", "none");
    card.style.setProperty("animation", "none", "important");
    card.style.position = "relative";
    card.style.flex = "none";
    card.setAttribute("aria-hidden", "true");
    card.setAttribute("inert", "");
    strip(card);
    const root = document.createElement("div");
    root.className = "refract-cp-clone";
    root.appendChild(card);
    let back = null;
    const layer = document.createElement("div");
    layer.className = "refract-cp-layer";
    if (side === "back") {
      const build = bridge().buildBack;
      try {
        if (build) build(card, pid);
      } catch {
      }
      back = card.querySelector(".refract-card-back");
      card.classList.add("refract-show-back", "refract-cp-backside");
      const img = back && back.querySelector(".refract-mb-img");
      if (img && img.parentNode) img.parentNode.insertBefore(layer, img.nextSibling);
      else if (back) back.insertBefore(layer, back.firstChild);
      else card.appendChild(layer);
    } else {
      const pic = pictureEl(card);
      const host2 = pic && pic.parentElement ? pic.parentElement : card;
      if (pic && pic.tagName !== "IMG") {
        pic.insertBefore(layer, pic.firstChild);
      } else {
        host2.insertBefore(layer, pic ? pic.nextSibling : host2.firstChild);
      }
      card.classList.add("refract-cp-frontside");
    }
    return { root, card, layer, back, width, height };
  }
  function fitLayer(c) {
    const pic = c.back ? c.back : pictureEl(c.card);
    if (!pic) return;
    if (pic.tagName === "IMG" || pic.classList.contains("refract-pp-stage") || pic === c.back) {
      const cr = c.card.getBoundingClientRect();
      const pr = pic.getBoundingClientRect();
      const k = cr.width ? c.width / cr.width : 1;
      const parent = c.layer.offsetParent;
      const or = parent ? parent.getBoundingClientRect() : cr;
      c.layer.style.left = (pr.left - or.left) * k + "px";
      c.layer.style.top = (pr.top - or.top) * k + "px";
      c.layer.style.width = pr.width * k + "px";
      c.layer.style.height = pr.height * k + "px";
    }
  }
  const plain = /* @__PURE__ */ new Set();
  const MIN_SIDE = 300;
  const MAX_SIDE = 2048;
  function lengthOf(v) {
    if (v == null || !v.trim()) return void 0;
    const m = /^\s*(\d*\.?\d+(?:e[+-]?\d+)?)\s*(?:px)?\s*$/i.exec(v);
    return m ? Number(m[1]) : NaN;
  }
  function sizeFor(svg) {
    const vb = (svg.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
    if (vb.length !== 4 || !vb.every(Number.isFinite)) return null;
    const vw = vb[2];
    const vh = vb[3];
    if (!(vw > 0) || !(vh > 0)) return null;
    const w = lengthOf(svg.getAttribute("width"));
    const h = lengthOf(svg.getAttribute("height"));
    if (Number.isNaN(w) || Number.isNaN(h)) return null;
    if (w !== void 0 && h !== void 0) return null;
    const W = w !== void 0 ? w : h !== void 0 ? h * vw / vh : vw;
    const H = h !== void 0 ? h : w !== void 0 ? w * vh / vw : vh;
    if (!(W > 0) || !(H > 0)) return null;
    const big = Math.max(W, H);
    const s = big < MIN_SIDE ? MIN_SIDE / big : big > MAX_SIDE ? MAX_SIDE / big : 1;
    return [Math.max(1, Math.round(W * s)), Math.max(1, Math.round(H * s))];
  }
  function textOf(buf) {
    const head = new Uint8Array(buf, 0, Math.min(buf.byteLength, 200));
    let s = "";
    for (let i = 0; i < head.length; i++) s += String.fromCharCode(head[i]);
    const m = /^\s*<\?xml[^>]*?encoding\s*=\s*["']([\w.:-]+)["']/i.exec(s);
    try {
      return new TextDecoder(m ? m[1] : "utf-8").decode(buf);
    } catch {
      return new TextDecoder().decode(buf);
    }
  }
  async function sizedText(url) {
    const res = await fetch(url, { cache: "force-cache" });
    const type = res.headers.get("content-type") || "";
    if (!res.ok || !/^\s*image\/svg\+xml\b/i.test(type)) {
      res.body?.cancel().catch(() => void 0);
      return null;
    }
    const doc = new DOMParser().parseFromString(textOf(await res.arrayBuffer()), "image/svg+xml");
    const root = doc.documentElement;
    if (!root || root.localName !== "svg" || root.namespaceURI !== "http://www.w3.org/2000/svg") return null;
    if (doc.getElementsByTagName("parsererror").length) return null;
    const size = sizeFor(root);
    if (!size) return null;
    root.setAttribute("width", String(size[0]));
    root.setAttribute("height", String(size[1]));
    return new XMLSerializer().serializeToString(doc);
  }
  function sizedPicture(img, url, use) {
    if (img.naturalWidth !== 300 && img.naturalHeight !== 150 || plain.has(url)) {
      use(img);
      return;
    }
    const asLoaded = () => {
      plain.add(url);
      use(img);
    };
    sizedText(url).then((text) => {
      if (text === null) return asLoaded();
      const out = new Image();
      out.decoding = "async";
      out.onload = () => use(out.naturalWidth && out.naturalHeight ? out : img);
      out.onerror = asLoaded;
      out.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(text);
    }, asLoaded);
  }
  function sameOrigin(url) {
    if (/^(data|blob):/i.test(url)) return true;
    try {
      return new URL(url, location.href).origin === location.origin;
    } catch {
      return false;
    }
  }
  function loadPicture(url, forCanvas = false) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (forCanvas && !sameOrigin(url)) img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => sizedPicture(img, url, (pic) => {
        const W = pic.naturalWidth;
        const H = pic.naturalHeight;
        if (!W || !H) reject(new Error("that picture has no size this browser can read"));
        else resolve({ img: pic, W, H });
      });
      img.onerror = () => reject(
        new Error(
          forCanvas && !sameOrigin(url) ? "the site this link points to does not let a browser cut its pictures. Save the picture and use From a file instead" : "nothing came back from that address. Check the link, or pick another picture"
        )
      );
      img.src = url;
    });
  }
  const sizes = /* @__PURE__ */ new Map();
  function pictureSize(url) {
    let p = sizes.get(url);
    if (!p) {
      p = loadPicture(url).then(
        ({ W, H }) => ({ W, H }),
        () => null
      );
      sizes.set(url, p);
    }
    return p;
  }
  function cssUrl(url) {
    return `url("${String(url).replace(/[\\"'()\u0000-\u001f\u007f]/g, (c) => "\\" + c.charCodeAt(0).toString(16) + " ")}")`;
  }
  const canvasAnswers = /* @__PURE__ */ new Map();
  function canvasAllows(url) {
    if (sameOrigin(url)) return Promise.resolve(true);
    let p = canvasAnswers.get(url);
    if (!p) {
      p = loadPicture(url, true).then(
        () => true,
        () => false
      );
      canvasAnswers.set(url, p);
    }
    return p;
  }
  function readFile(file) {
    return new Promise((resolve, reject) => {
      if (file.type && !/^image\//i.test(file.type)) {
        reject(new Error("that file is not a picture"));
        return;
      }
      const fr = new FileReader();
      fr.onerror = () => reject(new Error("that file could not be read"));
      fr.onload = () => resolve(String(fr.result));
      fr.readAsDataURL(file);
    });
  }
  async function cut(url, f, outW, outH, quality) {
    const { img } = await loadPicture(url, true);
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(outW));
    cv.height = Math.max(1, Math.round(outH));
    const ctx = cv.getContext("2d");
    if (!ctx) throw new Error("this browser cannot cut pictures");
    ctx.fillStyle = "#101014";
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, cv.width, cv.height);
    try {
      return cv.toDataURL("image/jpeg", quality);
    } catch {
      throw new Error(
        "the site this link points to does not let a browser cut its pictures. Save the picture and use From a file instead"
      );
    }
  }
  function dossierPics(c) {
    return c.back ? Array.from(c.back.querySelectorAll(".refract-back-photo, .refract-cb-portrait")) : [];
  }
  function cropSize(crop) {
    const bg = cropBackground(crop);
    return { size: bg.size, position: bg.position };
  }
  function apply(c, p) {
    [c.layer, ...dossierPics(c)].forEach((el) => {
      el.dataset.refractCp = "1";
      el.style.backgroundImage = p.image;
      el.style.backgroundSize = p.size;
      el.style.backgroundPosition = p.position;
      el.dataset.refractCpImg = el.style.backgroundImage;
    });
  }
  const Preview = ({ side, pid, url, crop, width, offscreen, onBackZones }) => {
    const hostRef = useRef(null);
    const cloneRef = useRef(null);
    const zonesCb = useRef(onBackZones);
    zonesCb.current = onBackZones;
    const [gen, setGen] = useState(0);
    const [styleKnown, setStyleKnown] = useState(false);
    useEffect(() => {
      let live = true;
      const known = bridge().backStyleKnown;
      if (typeof known !== "function") {
        setStyleKnown(true);
        return;
      }
      const t = window.setTimeout(() => live && setStyleKnown(true), 3e3);
      try {
        known(() => live && setStyleKnown(true));
      } catch {
        setStyleKnown(true);
      }
      return () => {
        live = false;
        window.clearTimeout(t);
      };
    }, []);
    useLayoutEffect(() => {
      const host2 = hostRef.current;
      if (!host2) return;
      if (side === "back" && !styleKnown) return;
      const c = cloneCard(side, pid);
      cloneRef.current = c;
      host2.textContent = "";
      if (!c) return;
      const k = width / c.width;
      host2.style.height = c.height * k + "px";
      c.root.style.transform = `scale(${k})`;
      host2.appendChild(c.root);
      fitLayer(c);
      let stop = false;
      let mo = null;
      let pmo = null;
      const timers = [];
      if (side === "back") {
        const measure = () => {
          if (stop) return;
          if (c.back && !c.card.contains(c.back)) {
            stop = true;
            setGen((g) => g + 1);
            return;
          }
          fitLayer(c);
          zonesCb.current(backZones(c.back));
        };
        measure();
        [120, 400, 900, 1800].forEach((ms) => timers.push(window.setTimeout(measure, ms)));
        if (c.back && typeof MutationObserver !== "undefined") {
          mo = new MutationObserver(() => window.requestAnimationFrame(measure));
          mo.observe(c.card, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "data-rating-mode"] });
          const pics = dossierPics(c);
          if (pics.length) {
            pmo = new MutationObserver(() => {
              const p = paint.current;
              if (!stop && p && pics.some((el) => el.style.backgroundImage !== el.dataset.refractCpImg)) apply(c, p);
            });
            pics.forEach((el) => pmo.observe(el, { attributes: true, attributeFilter: ["style"] }));
          }
        }
      }
      return () => {
        stop = true;
        timers.forEach((t) => window.clearTimeout(t));
        if (mo) mo.disconnect();
        if (pmo) pmo.disconnect();
        host2.textContent = "";
        cloneRef.current = null;
      };
    }, [side, pid, width, gen, styleKnown]);
    const paint = useRef(null);
    paint.current = url && crop ? { image: cssUrl(url), ...cropSize(crop) } : null;
    useEffect(() => {
      const c = cloneRef.current;
      if (!c) return;
      if (paint.current) {
        apply(c, paint.current);
        return;
      }
      c.layer.style.backgroundImage = "";
      if (dossierPics(c).some((el) => el.dataset.refractCp)) setGen((g) => g + 1);
    });
    return /* @__PURE__ */ R.createElement(
      "div",
      {
        className: "refract-cp-preview" + (offscreen ? " is-offscreen" : ""),
        style: { width },
        ref: hostRef,
        "aria-hidden": "true"
      }
    );
  };
  const BACK_SRC_KEY = "refract.cbSrc";
  function backSourcePref() {
    try {
      const v = window.localStorage.getItem(BACK_SRC_KEY);
      return v === "portrait" || v === "photo" ? v : "scene";
    } catch {
      return "scene";
    }
  }
  const NAMES = {
    scene: "Top-rated scene",
    photo: "Top-rated photo",
    portrait: "Performer image"
  };
  function defaultBack(d) {
    const pref = backSourcePref();
    let actual = "portrait";
    let url = d.image;
    if (pref === "scene" && d.scenes[0]) {
      actual = "scene";
      url = d.scenes[0].url;
    } else if (pref === "photo" && d.photos[0]) {
      actual = "photo";
      url = d.photos[0].thumb;
    }
    return { pref, actual, url, label: NAMES[actual], prefLabel: NAMES[pref] };
  }
  const CORNERS = ["nw", "ne", "sw", "se"];
  const Stage = ({ url, W, H, frame, onFrame, zones, locked, status, describedBy }) => {
    const boxRef = useRef(null);
    const [box, setBox] = useState({ w: 0, h: 0 });
    const drag = useRef(null);
    const [dragging, setDragging] = useState(false);
    useEffect(() => {
      const el = boxRef.current;
      if (!el) return;
      const fit = () => setBox({ w: el.clientWidth, h: el.clientHeight });
      fit();
      if (typeof ResizeObserver === "undefined") {
        window.addEventListener("resize", fit);
        return () => window.removeEventListener("resize", fit);
      }
      const ro = new ResizeObserver(fit);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);
    const ready = !!(url && W && H && box.w && box.h);
    const G = 16;
    const scale = ready ? Math.max(0.01, Math.min((box.w - 2 * G) / W, (box.h - 2 * G) / H)) : 1;
    const pw = W * scale;
    const ph = H * scale;
    const left = (box.w - pw) / 2;
    const top = (box.h - ph) / 2;
    const begin = (mode) => (e) => {
      if (locked || !frame || e.button > 0) return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      drag.current = { mode, px: e.clientX, py: e.clientY, start: frame, scale, id: e.pointerId };
      setDragging(true);
      const frameEl = boxRef.current?.querySelector(".refract-cp-frame");
      frameEl?.focus({ preventScroll: true });
    };
    const move = (e) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      e.preventDefault();
      const dx = (e.clientX - d.px) / d.scale;
      const dy = (e.clientY - d.py) / d.scale;
      if (d.mode === "move") {
        onFrame(moved(d.start, dx, dy, W, H));
      } else {
        const cx = (d.mode === "nw" || d.mode === "sw" ? d.start.x : d.start.x + d.start.w) + dx;
        const cy = (d.mode === "nw" || d.mode === "ne" ? d.start.y : d.start.y + d.start.h) + dy;
        onFrame(resized(d.start, d.mode, cx, cy, W, H));
      }
    };
    const end = (e) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      drag.current = null;
      setDragging(false);
    };
    const onKey = (e) => {
      if (locked || !frame) return;
      const step = Math.max(1, (e.shiftKey ? 10 : 2) / scale);
      let dx = 0, dy = 0;
      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      else return;
      e.preventDefault();
      e.stopPropagation();
      onFrame(moved(frame, dx, dy, W, H));
    };
    const f = frame && ready ? frame : null;
    return /* @__PURE__ */ R.createElement("div", { className: "refract-cp-stage" + (locked ? " is-locked" : "") + (dragging ? " is-dragging" : ""), ref: boxRef }, ready ? /* @__PURE__ */ R.createElement(
      "div",
      {
        className: "refract-cp-pic",
        style: {
          left,
          top,
          width: pw,
          height: ph,
          backgroundImage: cssUrl(String(url))
        },
        "aria-hidden": "true"
      }
    ) : null, f ? /* @__PURE__ */ R.createElement(
      "div",
      {
        className: "refract-cp-frame",
        role: "group",
        "aria-roledescription": "crop frame",
        "aria-label": locked ? "The card's picture, as your default draws it" : "Crop frame. Arrow keys move it.",
        "aria-describedby": describedBy,
        tabIndex: locked ? -1 : 0,
        onKeyDown: onKey,
        onPointerDown: begin("move"),
        onPointerMove: move,
        onPointerUp: end,
        onPointerCancel: end,
        style: { left: left + f.x * scale, top: top + f.y * scale, width: f.w * scale, height: f.h * scale }
      },
      /* @__PURE__ */ R.createElement("span", { className: "refract-cp-thirds", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement("i", null), /* @__PURE__ */ R.createElement("i", null), /* @__PURE__ */ R.createElement("i", null), /* @__PURE__ */ R.createElement("i", null)),
      zones.map((z, i) => /* @__PURE__ */ R.createElement(
        "span",
        {
          key: i + z.label,
          className: "refract-cp-zone",
          "aria-hidden": "true",
          style: {
            left: z.x * 100 + "%",
            top: z.y * 100 + "%",
            width: z.w * 100 + "%",
            height: z.h * 100 + "%"
          }
        },
        /* @__PURE__ */ R.createElement("span", null, z.label)
      )),
      locked ? null : CORNERS.map((c) => /* @__PURE__ */ R.createElement(
        "span",
        {
          key: c,
          className: "refract-cp-handle is-" + c,
          "aria-hidden": "true",
          onPointerDown: begin(c),
          onPointerMove: move,
          onPointerUp: end,
          onPointerCancel: end
        }
      ))
    ) : null, status ? /* @__PURE__ */ R.createElement("div", { className: "refract-cp-stage-status" }, status) : null);
  };
  const entries = {};
  let seq = 0;
  function entry(id) {
    return entries[id] = entries[id] || {
      data: null,
      dataSeq: 0,
      error: null,
      errorSeq: 0,
      loading: null,
      loadingSeq: 0,
      subs: /* @__PURE__ */ new Set()
    };
  }
  function notify(e) {
    e.subs.forEach((fn) => {
      try {
        fn();
      } catch {
      }
    });
  }
  function fetchInto(id) {
    const e = entry(id);
    const n = ++seq;
    const p = fetchPics(id).then(
      (d) => {
        if (n < e.dataSeq) return;
        e.data = d;
        e.dataSeq = n;
        e.error = null;
      },
      (err) => {
        if (n < e.dataSeq) return;
        e.error = String(err && err.message || err);
        e.errorSeq = n;
      }
    ).then(() => {
      if (e.loadingSeq === n) e.loading = null;
      notify(e);
    });
    e.loading = p;
    e.loadingSeq = n;
    return n;
  }
  function load(id, force = false) {
    const e = entry(id);
    if (!force) {
      if (e.loading) return e.loading;
      if (e.data) return Promise.resolve();
    }
    fetchInto(id);
    return e.loading || Promise.resolve();
  }
  function refresh(id) {
    return fetchInto(id);
  }
  function current(id) {
    return entry(id).data;
  }
  function applySaved(id, saved) {
    const e = entry(id);
    if (!e.data) return;
    e.data = {
      ...e.data,
      image: saved.image || e.data.image,
      hasImage: !!(saved.image || e.data.image) && !/[?&]default=true/.test(saved.image || e.data.image || ""),
      cf: saved.cf
    };
    e.dataSeq = ++seq;
    e.error = null;
    notify(e);
  }
  function usePics(id) {
    const [, tick] = useState(0);
    useEffect(() => {
      if (!id) return;
      const e2 = entry(id);
      const fn = () => tick((n) => n + 1);
      e2.subs.add(fn);
      load(id);
      return () => {
        e2.subs.delete(fn);
      };
    }, [id]);
    if (!id) return { data: null, error: null, dataSeq: 0, errorSeq: 0 };
    const e = entry(id);
    return { data: e.data, error: e.error, dataSeq: e.dataSeq, errorSeq: e.errorSeq };
  }
  function sentence(t) {
    const v = t.trim();
    if (!v) return v;
    return v.charAt(0).toUpperCase() + v.slice(1) + (/[.!?]$/.test(v) ? "" : ".");
  }
  const PHONE_QUERY = "(max-width: 600px)";
  function usePhone() {
    const mq = useMemo(() => window.matchMedia ? window.matchMedia(PHONE_QUERY) : null, []);
    const [phone, setPhone] = useState(() => !!(mq && mq.matches));
    useEffect(() => {
      if (!mq) return;
      const fn = () => setPhone(mq.matches);
      if (mq.addEventListener) mq.addEventListener("change", fn);
      else mq.addListener(fn);
      return () => {
        if (mq.removeEventListener) mq.removeEventListener("change", fn);
        else mq.removeListener(fn);
      };
    }, [mq]);
    return phone;
  }
  function initialFront(d) {
    const f = readFront(d.cf);
    let source = { kind: "current", url: d.hasImage ? d.image : null };
    if (f && f.path) {
      const sc = d.scenes.find((s) => samePicture(s.url, f.path));
      const ph = d.photos.find((p) => samePicture(p.url, f.path) || samePicture(p.thumb, f.path));
      source = sc ? { kind: "scene", id: sc.id, url: sc.url, title: sc.title } : ph ? { kind: "photo", id: ph.id, url: f.path, title: ph.title } : { kind: "saved", url: f.path };
    }
    return blank(source, f ? { crop: f.crop, img: f.img } : null);
  }
  function initialBack(d) {
    const b = readBack(d.cf);
    if (!b) {
      const url = defaultBack(d).url;
      return blank({ kind: "default", url }, defaultBackCrop(d.cf, url, d.image));
    }
    const sc = d.scenes.find((s) => samePicture(s.url, b.path));
    const ph = d.photos.find((p) => samePicture(p.url, b.path) || samePicture(p.thumb, b.path));
    const source = d.image && samePicture(d.image, b.path) ? (
      /* The performer's image as it is now: the stored path can
         carry the update time of a save long ago. */
      { kind: "same", url: d.image }
    ) : sc ? { kind: "scene", id: sc.id, url: sc.url, title: sc.title } : ph ? { kind: "photo", id: ph.id, url: b.path, title: ph.title } : { kind: "saved", url: b.path };
    return blank(source, b.crop && b.img ? { crop: b.crop, img: b.img } : null);
  }
  function blank(source, pending) {
    return { source, W: 0, H: 0, frame: null, loading: !!source.url, loadError: null, reset: false, pending };
  }
  function fromWhat(kind) {
    return kind === "scene" ? "frame" : "image";
  }
  const ICON_CLOSE = /* @__PURE__ */ R.createElement("svg", { viewBox: "0 0 24 24", width: "18", height: "18", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement("path", { d: "M6 6l12 12M18 6L6 18" }));
  const Sheet = ({ pid, side: firstSide, since, onClose, returnTo }) => {
    const phone = usePhone();
    const pics = usePics(pid);
    const data = pics.dataSeq >= since ? pics.data : null;
    const loadError = pics.errorSeq >= since ? pics.error : null;
    const [side, setSide] = useState(firstSide);
    const [front, setFront] = useState(null);
    const [back, setBack] = useState(null);
    const [mode, setMode] = useState("crop");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [confirming, setConfirming] = useState(false);
    const saveRef = useRef(null);
    const asked = useRef(false);
    useEffect(() => {
      if (confirming) {
        asked.current = true;
      } else if (asked.current) {
        asked.current = false;
        const b = saveRef.current;
        if (b && !b.disabled) b.focus();
        else dialogRef.current?.focus();
      }
    }, [confirming]);
    const refocus = useRef(false);
    useEffect(() => {
      if (saving || !refocus.current) return;
      refocus.current = false;
      const b = saveRef.current;
      if (b && !b.disabled) b.focus();
      else dialogRef.current?.focus();
    }, [saving]);
    const [linkOpen, setLinkOpen] = useState(false);
    const [linkText, setLinkText] = useState("");
    const [strip2, setStrip] = useState(null);
    const [backZoneList, setBackZoneList] = useState([]);
    const dialogRef = useRef(null);
    const fileRef = useRef(null);
    const titleId = "refract-cp-title";
    const helpId = "refract-cp-help";
    const fieldsOk = data ? !data.narrow && hasCustomFields() : true;
    const anchor = useMemo(() => faceAnchor(pageCard()), []);
    useEffect(() => {
      if (!data) return;
      setFront((s) => s || initialFront(data));
      setBack((s) => s || initialBack(data));
      if (data.narrow) setMode("replace");
    }, [data]);
    const st = side === "front" ? front : back;
    const setSt = side === "front" ? setFront : setBack;
    const loadSide = useCallback(
      (which, s) => {
        if (!s || !s.loading || !s.source.url) return;
        const set = which === "front" ? setFront : setBack;
        const url = s.source.url;
        loadPicture(url).then(
          ({ W, H }) => set((cur) => {
            if (!cur || cur.source.url !== url) return cur;
            const frame = cur.pending && fits(cur.pending, W, H) ? fromCrop(cur.pending.crop, W, H) : anchoredFrame(W, H, anchor[0], anchor[1]);
            return { ...cur, W, H, frame, loading: false, loadError: null, pending: null };
          }),
          (err) => set(
            (cur) => cur && cur.source.url === url ? { ...cur, loading: false, loadError: String(err && err.message || err) } : cur
          )
        );
      },
      [anchor]
    );
    useEffect(() => loadSide("front", front), [front && front.source.url, front && front.loading]);
    useEffect(() => loadSide("back", back), [back && back.source.url, back && back.loading]);
    useEffect(() => {
      const prev = document.activeElement;
      const html = document.documentElement;
      html.classList.add("refract-cp-open");
      const t = window.setTimeout(() => {
        const el = dialogRef.current?.querySelector('[role="radio"][aria-checked="true"]');
        (el || dialogRef.current)?.focus();
      }, 0);
      return () => {
        window.clearTimeout(t);
        html.classList.remove("refract-cp-open");
        const back2 = returnTo && returnTo() || (prev && prev.isConnected ? prev : null);
        if (back2) back2.focus({ preventScroll: true });
      };
    }, []);
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (confirming) setConfirming(false);
        else if (linkOpen) setLinkOpen(false);
        else if (!saving) onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const root = dialogRef.current;
      if (!root) return;
      const scope = root.querySelector(".refract-cp-confirm") || root;
      const items = Array.from(
        scope.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]):not([type="file"]), select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.tabIndex >= 0 && (el.offsetParent !== null || el === document.activeElement));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !scope.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !scope.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    const keyRef = useRef(onKeyDown);
    keyRef.current = onKeyDown;
    useEffect(() => {
      const outside = (e) => {
        if (e.key !== "Escape" && e.key !== "Tab") return;
        const root = dialogRef.current;
        if (root && e.target instanceof Node && root.contains(e.target)) return;
        keyRef.current(e);
      };
      document.addEventListener("keydown", outside, true);
      return () => document.removeEventListener("keydown", outside, true);
    }, []);
    const choose = (src) => {
      setError(null);
      setLinkOpen(false);
      if (side === "front" && src.kind === "file") setMode("replace");
      setSt((cur) => {
        if (cur && cur.source.kind === src.kind && cur.source.url === src.url) return cur;
        return blank(src, src.kind === "default" && data ? defaultBackCrop(data.cf, src.url, data.image) : null);
      });
    };
    const pickFile = (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return;
      readFile(file).then(
        (url) => choose({ kind: "file", url, title: file.name }),
        (err) => setError(sentence(String(err && err.message || err)))
      );
    };
    const useLink = (e) => {
      e.preventDefault();
      const v = linkText.trim();
      if (!/^(https?:\/\/|\/)/i.test(v)) {
        setError("A link starts with http:// or https://.");
        return;
      }
      choose({ kind: "link", url: v });
    };
    const setFrame = (f) => setSt((cur) => cur ? { ...cur, frame: f, reset: false } : cur);
    const zoom = st && st.frame && st.W ? zoomOf(st.frame, st.W, st.H) : 1;
    const onZoom = (e) => {
      if (!st || !st.frame) return;
      setFrame(withZoom(st.frame, Number(e.target.value) / 100, st.W, st.H));
    };
    const reset = () => setSt(
      (cur) => cur && cur.W ? { ...cur, frame: anchoredFrame(cur.W, cur.H, anchor[0], anchor[1]), reset: true } : cur
    );
    const locked = !!st && st.source.kind === "default";
    const crop = st && st.frame && st.W ? toCrop(st.frame, st.W, st.H) : null;
    const frontZoneList = useMemo(() => side === "front" ? frontZones(pageCard()) : [], [side, phone]);
    const zones = side === "front" ? frontZoneList : backZoneList;
    const BACK_FILE_W = 720;
    const outSize = () => {
      if (!st || !st.frame) return [0, 0];
      let w = st.frame.w;
      if (side === "back" && st.source.kind === "file") w = Math.min(w, BACK_FILE_W);
      if (side === "front" && mode === "replace") w = Math.min(w, 2e3);
      return [Math.round(w), Math.round(w * 3 / 2)];
    };
    const [outW, outH] = outSize();
    const largest = useMemo(() => largestCardPx(), [phone]);
    const sharp = outW >= largest.device;
    const fileOnlyReplace = side === "front" && !!st && st.source.kind === "file";
    const backBlocked = side === "back" && !fieldsOk;
    const cropBlocked = !fieldsOk;
    const canSave = !!data && !!st && !saving && !st.loading && !st.loadError && !backBlocked && (st.source.kind === "default" || !!st.frame) && !(side === "front" && mode === "crop" && (cropBlocked || fileOnlyReplace));
    const foreignUrl = st && !st.loading && !st.loadError && st.source.url && !sameOrigin(st.source.url) && !(side === "front" && mode === "replace") ? st.source.url : null;
    const [canvasAnswer, setCanvasAnswer] = useState(null);
    useEffect(() => {
      if (!foreignUrl) return;
      let live = true;
      canvasAllows(foreignUrl).then((ok) => {
        if (live) setCanvasAnswer({ url: foreignUrl, ok });
      });
      return () => {
        live = false;
      };
    }, [foreignUrl]);
    const notInGrid = !!foreignUrl && !!canvasAnswer && canvasAnswer.url === foreignUrl && !canvasAnswer.ok;
    const finish = (saved) => {
      applySaved(pid, saved);
      announce(pid, saved.cf);
      onClose();
    };
    const stillCurrent = async (url) => {
      if (!data || !url || !data.image || !samePicture(url, data.image)) return;
      const now = await imageNow(pid);
      if (!now || relPath(now) !== relPath(url)) {
        throw new Error(
          "this performer was changed somewhere else after this sheet opened, so the picture here may be out of date. Close the sheet and open it again"
        );
      }
    };
    const doSave = async () => {
      if (!data || !st) return;
      setError(null);
      setSaving(true);
      try {
        if (side === "front") {
          if (mode === "replace") {
            if (!st.frame || !st.source.url) throw new Error("there is no picture to cut");
            await stillCurrent(st.source.url);
            const dataUrl = await cut(st.source.url, st.frame, outW, outH, 0.92);
            finish(await replaceImage(pid, dataUrl));
          } else if (st.source.kind === "current" && st.reset) {
            finish(await saveFront(pid, null));
          } else {
            if (!st.frame || !st.source.url) throw new Error("there is no picture to crop");
            await stillCurrent(st.source.url);
            const path = st.source.kind === "current" ? null : st.source.url;
            finish(await saveFront(pid, frontValue(toCrop(st.frame, st.W, st.H), [st.W, st.H], path)));
          }
        } else {
          const prev = readBack(data.cf);
          const k = st.source.kind;
          if (k === "default") {
            finish(await saveBack(pid, null));
          } else {
            if (!st.frame || !st.source.url) throw new Error("there is no picture to crop");
            const extra = k === "scene" ? { kind: "scene", id: st.source.id } : k === "photo" ? { kind: "image", id: st.source.id } : k === "same" ? { kind: "portrait" } : k === "file" ? { kind: "file" } : k === "link" ? { kind: "url" } : {};
            if (k === "file") {
              const dataUrl = await cut(st.source.url, st.frame, outW, outH, 0.85);
              finish(await saveBack(pid, backValue(dataUrl, [0, 0, 1, 1], [outW, outH], null, extra)));
            } else {
              const keep = st.reset ? null : toCrop(st.frame, st.W, st.H);
              if (keep) await stillCurrent(st.source.url);
              finish(await saveBack(pid, backValue(st.source.url, keep, keep ? [st.W, st.H] : null, prev, extra)));
            }
          }
        }
      } catch (err) {
        const why = String(err && err.message || err).trim();
        setError("Not saved: " + why + (/[.!?]$/.test(why) ? "" : "."));
        refocus.current = true;
        setSaving(false);
        load(pid, true);
      }
    };
    const onSave = () => {
      if (!canSave) return;
      if (side === "front" && mode === "replace") setConfirming(true);
      else doSave();
    };
    const name = data && data.name || current(pid) && current(pid).name || "";
    const def = data ? defaultBack(data) : null;
    const sourceIs = (k, id) => !!st && st.source.kind === k && (id === void 0 || st.source.id === id);
    const disabledAll = side === "back" && !fieldsOk;
    const option = (k, label, sub, src, enabled = true) => /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "refract-cp-opt" + (sourceIs(k) ? " is-on" : ""),
        "aria-pressed": sourceIs(k),
        disabled: disabledAll || !enabled,
        onClick: () => choose(src)
      },
      /* @__PURE__ */ R.createElement("span", { className: "refract-cp-opt-label" }, label),
      sub ? /* @__PURE__ */ R.createElement("span", { className: "refract-cp-opt-sub" }, sub) : null
    );
    const sceneCells = data ? data.scenes.map((s) => /* @__PURE__ */ R.createElement(
      "button",
      {
        key: "s" + s.id,
        type: "button",
        className: "refract-cp-cell is-scene" + (sourceIs("scene", s.id) ? " is-on" : ""),
        "aria-pressed": sourceIs("scene", s.id),
        "aria-label": "Scene: " + (s.title || "untitled"),
        title: s.title || void 0,
        disabled: disabledAll,
        onClick: () => choose({ kind: "scene", id: s.id, url: s.url, title: s.title })
      },
      /* @__PURE__ */ R.createElement("span", { style: { backgroundImage: cssUrl(s.url) } })
    )) : [];
    const photoCells = data ? data.photos.map((p) => /* @__PURE__ */ R.createElement(
      "button",
      {
        key: "p" + p.id,
        type: "button",
        className: "refract-cp-cell is-photo" + (sourceIs("photo", p.id) ? " is-on" : ""),
        "aria-pressed": sourceIs("photo", p.id),
        "aria-label": "Photo: " + (p.title || "untitled"),
        title: p.title || void 0,
        disabled: disabledAll,
        onClick: () => choose({ kind: "photo", id: p.id, url: p.url, title: p.title })
      },
      /* @__PURE__ */ R.createElement("span", { style: { backgroundImage: cssUrl(p.thumb) } })
    )) : [];
    const savedOption = st && st.source.kind === "saved" ? option("saved", "Your pick", side === "front" ? "Saved for the card" : "Saved for this performer", st.source) : null;
    const linkForm = linkOpen ? /* @__PURE__ */ R.createElement("form", { className: "refract-cp-link", onSubmit: useLink }, /* @__PURE__ */ R.createElement("label", { className: "refract-cp-eyebrow", htmlFor: "refract-cp-link-input" }, "Link to a picture"), /* @__PURE__ */ R.createElement("div", { className: "refract-cp-link-row" }, /* @__PURE__ */ R.createElement(
      "input",
      {
        id: "refract-cp-link-input",
        className: "form-control",
        type: "url",
        inputMode: "url",
        placeholder: "https://",
        value: linkText,
        autoFocus: true,
        onChange: (e) => setLinkText(e.target.value)
      }
    ), /* @__PURE__ */ R.createElement("button", { type: "submit", className: "btn btn-primary" }, "Use"))) : null;
    const fileLink = /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("div", { className: "refract-cp-more" }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "btn btn-secondary refract-cp-morebtn" + (sourceIs("file") ? " is-on" : ""), disabled: disabledAll, onClick: () => fileRef.current?.click() }, "From a file…"), /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "btn btn-secondary refract-cp-morebtn" + (sourceIs("link") ? " is-on" : ""),
        "aria-expanded": linkOpen,
        disabled: disabledAll,
        onClick: () => setLinkOpen((v) => !v)
      },
      "From a link…"
    )), linkForm);
    const pickList = /* @__PURE__ */ R.createElement("div", { className: "refract-cp-pick" }, disabledAll ? /* @__PURE__ */ R.createElement("p", { className: "refract-cp-note" }, NO_CUSTOM_FIELDS) : null, /* @__PURE__ */ R.createElement("h3", { className: "refract-cp-eyebrow" }, "Pick a picture"), /* @__PURE__ */ R.createElement("div", { className: "refract-cp-opts" }, savedOption, side === "back" ? /* @__PURE__ */ R.createElement(R.Fragment, null, option("default", "Your default", def ? def.label + ", set in Settings" : null, { kind: "default", url: def ? def.url : null }), option("same", "Same as the front", data && !data.hasImage ? "This performer has no image yet" : "Cropped on its own", { kind: "same", url: data ? data.image : null }, !!data && data.hasImage)) : option(
      "current",
      "Current image",
      data && !data.hasImage ? "This performer has no image yet" : "This performer's image",
      { kind: "current", url: data && data.hasImage ? data.image : null },
      !!data && data.hasImage
    )), sceneCells.length ? /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("h3", { className: "refract-cp-eyebrow" }, "Scenes"), /* @__PURE__ */ R.createElement("div", { className: "refract-cp-grid is-scenes" }, sceneCells)) : null, photoCells.length ? /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("h3", { className: "refract-cp-eyebrow" }, "Photos"), /* @__PURE__ */ R.createElement("div", { className: "refract-cp-grid is-photos" }, photoCells)) : null, fileLink);
    const chips = /* @__PURE__ */ R.createElement("div", { className: "refract-cp-phonepick" }, disabledAll ? /* @__PURE__ */ R.createElement("p", { className: "refract-cp-note" }, NO_CUSTOM_FIELDS) : null, /* @__PURE__ */ R.createElement("div", { className: "refract-cp-chips", role: "group", "aria-label": "Pick a picture" }, side === "back" ? /* @__PURE__ */ R.createElement(R.Fragment, null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "refract-cp-chip" + (sourceIs("default") ? " is-on" : ""), "aria-pressed": sourceIs("default"), disabled: disabledAll, onClick: () => choose({ kind: "default", url: def ? def.url : null }) }, "Your default"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "refract-cp-chip" + (sourceIs("same") ? " is-on" : ""), "aria-pressed": sourceIs("same"), disabled: disabledAll || !data || !data.hasImage, onClick: () => choose({ kind: "same", url: data ? data.image : null }) }, "Same as the front")) : /* @__PURE__ */ R.createElement("button", { type: "button", className: "refract-cp-chip" + (sourceIs("current") ? " is-on" : ""), "aria-pressed": sourceIs("current"), disabled: !data || !data.hasImage, onClick: () => choose({ kind: "current", url: data ? data.image : null }) }, "Current image"), st && st.source.kind === "saved" ? /* @__PURE__ */ R.createElement("button", { type: "button", className: "refract-cp-chip is-on", "aria-pressed": "true", disabled: disabledAll }, "Your pick") : null, /* @__PURE__ */ R.createElement("button", { type: "button", className: "refract-cp-chip" + (strip2 === "scenes" || sourceIs("scene") ? " is-on" : ""), "aria-expanded": strip2 === "scenes", disabled: disabledAll || !sceneCells.length, onClick: () => setStrip((v) => v === "scenes" ? null : "scenes") }, "Scenes"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "refract-cp-chip" + (strip2 === "photos" || sourceIs("photo") ? " is-on" : ""), "aria-expanded": strip2 === "photos", disabled: disabledAll || !photoCells.length, onClick: () => setStrip((v) => v === "photos" ? null : "photos") }, "Photos"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "refract-cp-chip" + (sourceIs("file") ? " is-on" : ""), disabled: disabledAll, onClick: () => fileRef.current?.click() }, "File…"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "refract-cp-chip" + (linkOpen || sourceIs("link") ? " is-on" : ""), "aria-expanded": linkOpen, disabled: disabledAll, onClick: () => setLinkOpen((v) => !v) }, "Link…")), strip2 === "scenes" ? /* @__PURE__ */ R.createElement("div", { className: "refract-cp-strip is-scenes" }, sceneCells) : null, strip2 === "photos" ? /* @__PURE__ */ R.createElement("div", { className: "refract-cp-strip is-photos" }, photoCells) : null, linkForm);
    const whenYouSave = side === "front" ? /* @__PURE__ */ R.createElement("fieldset", { className: "refract-cp-when" }, /* @__PURE__ */ R.createElement("legend", { className: "refract-cp-eyebrow" }, "When you save"), /* @__PURE__ */ R.createElement("label", { className: "refract-cp-radio" + (mode === "crop" ? " is-on" : "") + (cropBlocked || fileOnlyReplace ? " is-disabled" : "") }, /* @__PURE__ */ R.createElement("input", { type: "radio", name: "refract-cp-mode", value: "crop", checked: mode === "crop", disabled: cropBlocked || fileOnlyReplace, onChange: () => setMode("crop") }), /* @__PURE__ */ R.createElement("span", null, /* @__PURE__ */ R.createElement("span", { className: "refract-cp-radio-label" }, "Crop the card only"), /* @__PURE__ */ R.createElement("span", { className: "refract-cp-radio-sub" }, cropBlocked ? NO_CUSTOM_FIELDS : fileOnlyReplace ? "A picture from a file can only replace the image: there is nowhere to keep it for the card alone." : "Stash keeps the whole image. Refract's card uses your crop."))), /* @__PURE__ */ R.createElement("label", { className: "refract-cp-radio" + (mode === "replace" ? " is-on" : "") }, /* @__PURE__ */ R.createElement("input", { type: "radio", name: "refract-cp-mode", value: "replace", checked: mode === "replace", onChange: () => setMode("replace") }), /* @__PURE__ */ R.createElement("span", null, /* @__PURE__ */ R.createElement("span", { className: "refract-cp-radio-label" }, "Replace the image"), /* @__PURE__ */ R.createElement("span", { className: "refract-cp-radio-sub" }, "Stash stores only the cropped picture. The rest of the original is gone.")))) : null;
    let status = null;
    if (loadError && !data) status = "Could not load this performer: " + loadError;
    else if (!data || !st) status = "Loading…";
    else if (st.loadError) status = "This picture could not be shown: " + st.loadError + ".";
    else if (!st.source.url) status = side === "front" ? "This performer has no image yet. Pick a picture for the card." : "There is no picture to show.";
    else if (st.loading) status = "Loading the picture…";
    let sizeText = "";
    if (st && st.W && st.frame) {
      sizeText = locked ? `Drawn from a ${st.W} x ${st.H} ${fromWhat(st.source.kind)}, as your default places it` : `${outW} x ${outH} px, cut from a ${st.W} x ${st.H} ${fromWhat(st.source.kind)}`;
    }
    const sharpTitle = `The largest card on this screen is drawn ${largest.css} px wide, ${largest.device} device pixels at this screen's ${largest.dpr}x.`;
    const sides = /* @__PURE__ */ R.createElement("div", { className: "refract-cp-sides", role: "radiogroup", "aria-label": "Side of the card" }, ["front", "back"].map((s) => /* @__PURE__ */ R.createElement(
      "button",
      {
        key: s,
        type: "button",
        role: "radio",
        "aria-checked": side === s,
        tabIndex: side === s ? 0 : -1,
        className: "refract-segmented-btn refract-cp-side" + (side === s ? " is-active" : ""),
        onClick: () => {
          setSide(s);
          setError(null);
          setLinkOpen(false);
          setStrip(null);
        },
        onKeyDown: (e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const next = side === "front" ? "back" : "front";
            setSide(next);
            setError(null);
            window.setTimeout(() => {
              dialogRef.current?.querySelector('[role="radio"][aria-checked="true"]')?.focus();
            }, 0);
          }
        }
      },
      s === "front" ? "Front" : "Back"
    )));
    const previewUrl = st && st.source.url ? st.source.url : null;
    return /* @__PURE__ */ R.createElement(
      "div",
      {
        className: "refract-cp-backdrop" + (phone ? " is-phone" : ""),
        onMouseDown: (e) => {
          if (e.target === e.currentTarget && !saving) onClose();
        }
      },
      /* @__PURE__ */ R.createElement(
        "div",
        {
          className: "refract-cp-sheet" + (phone ? " is-phone" : ""),
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": titleId,
          tabIndex: -1,
          ref: dialogRef,
          onKeyDown
        },
        phone ? /* @__PURE__ */ R.createElement("div", { className: "refract-cp-grab", "aria-hidden": "true" }) : null,
        /* @__PURE__ */ R.createElement("header", { className: "refract-cp-head" }, /* @__PURE__ */ R.createElement("div", { className: "refract-cp-titles" }, /* @__PURE__ */ R.createElement("h2", { className: "refract-cp-title", id: titleId }, "Card pictures"), name ? /* @__PURE__ */ R.createElement("span", { className: "refract-cp-name" }, name) : null), phone ? null : sides, /* @__PURE__ */ R.createElement("button", { type: "button", className: "refract-cp-close", "aria-label": "Close", onClick: onClose, disabled: saving }, ICON_CLOSE)),
        phone ? sides : null,
        /* @__PURE__ */ R.createElement("div", { className: "refract-cp-body" }, phone ? null : pickList, /* @__PURE__ */ R.createElement("section", { className: "refract-cp-centre", "aria-label": "Crop" }, /* @__PURE__ */ R.createElement(
          Stage,
          {
            url: st && !st.loading && !st.loadError ? st.source.url : null,
            W: st ? st.W : 0,
            H: st ? st.H : 0,
            frame: st ? st.frame : null,
            onFrame: setFrame,
            zones,
            locked: locked || disabledAll,
            status,
            describedBy: helpId
          }
        ), /* @__PURE__ */ R.createElement("div", { className: "refract-cp-controls" }, /* @__PURE__ */ R.createElement("label", { className: "refract-cp-zoom" }, /* @__PURE__ */ R.createElement("span", null, "Zoom"), /* @__PURE__ */ R.createElement(
          "input",
          {
            type: "range",
            min: MIN_ZOOM * 100,
            max: MAX_ZOOM * 100,
            step: 1,
            value: Math.round(zoom * 100),
            disabled: !st || !st.frame || locked || disabledAll,
            onChange: onZoom,
            "aria-valuetext": Math.round(zoom * 100) + "%"
          }
        ), /* @__PURE__ */ R.createElement("output", null, Math.round(zoom * 100), "%")), /* @__PURE__ */ R.createElement(
          "button",
          {
            type: "button",
            className: "refract-cp-reset",
            onClick: reset,
            disabled: !st || !st.frame || locked || disabledAll || st.reset && sameFrame(st.frame, anchoredFrame(st.W, st.H, anchor[0], anchor[1]))
          },
          "Reset"
        )), /* @__PURE__ */ R.createElement("p", { className: "refract-cp-help" + (phone ? " is-sr" : ""), id: helpId }, locked ? "Your default is drawn as it comes. Pick a picture to crop it for this performer." : "Drag the frame to move it, a corner to resize it. It keeps the card's 2:3 shape. Arrow keys nudge it."), phone ? chips : null, phone ? whenYouSave : null), phone ? null : /* @__PURE__ */ R.createElement("aside", { className: "refract-cp-side-col" }, /* @__PURE__ */ R.createElement("h3", { className: "refract-cp-eyebrow" }, "On the card"), /* @__PURE__ */ R.createElement(Preview, { side, pid, url: previewUrl, crop, width: 240, offscreen: false, onBackZones: setBackZoneList }), /* @__PURE__ */ R.createElement("p", { className: "refract-cp-hint" }, "Updates as you move the frame."), whenYouSave), phone ? /* @__PURE__ */ R.createElement(Preview, { side, pid, url: previewUrl, crop, width: 240, offscreen: true, onBackZones: setBackZoneList }) : null),
        /* @__PURE__ */ R.createElement("footer", { className: "refract-cp-foot" }, /* @__PURE__ */ R.createElement("div", { className: "refract-cp-size" }, /* @__PURE__ */ R.createElement("span", null, sizeText), sizeText && !locked ? /* @__PURE__ */ R.createElement("span", { className: "refract-cp-badge" + (sharp ? " is-good" : " is-warn"), title: sharpTitle }, sharp ? "Sharp at every card size" : "Soft on the largest cards") : null), error ? /* @__PURE__ */ R.createElement("p", { className: "refract-cp-error", role: "alert" }, error) : null, notInGrid ? /* @__PURE__ */ R.createElement("p", { className: "refract-cp-note refract-cp-gridnote", role: "status" }, "This picture will show on the performer page but not in the card grid, because the site it comes from does not allow it.") : null, /* @__PURE__ */ R.createElement("div", { className: "refract-cp-actions" }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "btn btn-secondary", onClick: onClose, disabled: saving }, "Cancel"), /* @__PURE__ */ R.createElement("button", { type: "button", className: "btn btn-primary", ref: saveRef, onClick: onSave, disabled: !canSave }, saving ? "Saving…" : side === "front" ? "Save the front" : "Save the back"))),
        confirming ? /* @__PURE__ */ R.createElement("div", { className: "refract-cp-confirm-wrap" }, /* @__PURE__ */ R.createElement("div", { className: "refract-cp-confirm", role: "alertdialog", "aria-modal": "true", "aria-labelledby": "refract-cp-confirm-title", "aria-describedby": "refract-cp-confirm-text" }, /* @__PURE__ */ R.createElement("h3", { id: "refract-cp-confirm-title" }, "Replace this performer's image?"), /* @__PURE__ */ R.createElement("p", { id: "refract-cp-confirm-text" }, "Stash will keep only the part inside the frame. The rest of the picture is gone for good, and this cannot be undone."), /* @__PURE__ */ R.createElement("div", { className: "refract-cp-actions" }, /* @__PURE__ */ R.createElement("button", { type: "button", className: "btn btn-secondary", autoFocus: true, onClick: () => setConfirming(false) }, "Keep the original"), /* @__PURE__ */ R.createElement(
          "button",
          {
            type: "button",
            className: "btn btn-danger",
            onClick: () => {
              setConfirming(false);
              doSave();
            }
          },
          "Replace the image"
        )))) : null,
        /* @__PURE__ */ R.createElement("input", { ref: fileRef, type: "file", accept: "image/*", className: "refract-cp-file", tabIndex: -1, "aria-hidden": "true", onChange: pickFile })
      )
    );
  };
  function thumbStyle(url, crop) {
    if (!url) return {};
    const u = cssUrl(url);
    if (crop) {
      const bg = cropBackground(crop);
      return { backgroundImage: u, backgroundSize: bg.size, backgroundPosition: bg.position };
    }
    const a = faceAnchor(pageCard());
    return { backgroundImage: u, backgroundSize: "cover", backgroundPosition: `${a[0] * 100}% ${a[1] * 100}%` };
  }
  function usePictureSize(url) {
    const [got, setGot] = useState({ url: null, size: null });
    useEffect(() => {
      if (!url) return;
      let live = true;
      pictureSize(url).then((size) => {
        if (live) setGot({ url, size });
      });
      return () => {
        live = false;
      };
    }, [url]);
    return url && got.url === url ? got.size : void 0;
  }
  const Tiles = ({ pid, image, onOpen }) => {
    const { data } = usePics(pid);
    const askedFor = useRef(null);
    const known = data ? data.image : null;
    useEffect(() => {
      if (!image || !data || known === image || askedFor.current === image) return;
      askedFor.current = image;
      load(pid, true);
    }, [pid, image, known]);
    const cf = data ? data.cf : null;
    const front = data ? readFront(cf) : null;
    const back = data ? readBack(cf) : null;
    const def = data ? defaultBack(data) : null;
    const fieldsOk = data ? !data.narrow && hasCustomFields() : true;
    const pickSize = usePictureSize(front && front.path ? front.path : null);
    const pickMissing = !!(front && front.path) && pickSize === null;
    let frontUrl = (data ? data.image : image) || null;
    let frontCut = front ? { crop: front.crop, img: front.img } : null;
    if (data && front && front.path && pickMissing) {
      frontUrl = data.hasImage ? data.image : null;
      frontCut = null;
    } else if (data && front && front.path) {
      frontUrl = front.path;
    }
    const frontSize = usePictureSize(data && frontCut ? frontUrl : null);
    const frontWait = !!frontCut && frontSize === void 0;
    const frontStale = !!frontCut && !frontWait && !(frontSize && fits(frontCut, frontSize.W, frontSize.H));
    const frontCrop = frontCut && !frontWait && !frontStale ? frontCut.crop : null;
    let frontSource = "Performer image";
    let frontAction = "Crop…";
    if (data && front && front.path && pickMissing) {
      frontSource = "Your pick is missing";
    } else if (data && front && front.path) {
      frontSource = frontStale ? "Your pick" : "Your pick, cropped";
    } else if (data && front) {
      frontSource = frontStale ? "Performer image" : "Performer image, cropped";
    } else if (data && !data.hasImage) {
      frontSource = "No image yet";
      frontAction = "Choose…";
    }
    let backSource = " ";
    let backUrl = null;
    let backCut = null;
    if (back) {
      backSource = "Your pick";
      backUrl = back.path;
      backCut = back.crop && back.img ? { crop: back.crop, img: back.img } : null;
    } else if (def && data) {
      backSource = def.label + ", your default";
      backUrl = def.url;
      backCut = defaultBackCrop(cf, def.url, data.image);
    }
    const backSize = usePictureSize(backCut ? backUrl : null);
    const backWait = !!backCut && backSize === void 0;
    const backCrop = backCut && backSize && fits(backCut, backSize.W, backSize.H) ? backCut.crop : null;
    const own = !!back;
    const press = (side) => (e) => onOpen(side, e.currentTarget);
    return /* @__PURE__ */ R.createElement("div", { className: "refract-cp-tiles", "data-pid": pid }, /* @__PURE__ */ R.createElement("div", { className: "refract-cp-tilerow" }, /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "refract-cp-tile",
        "data-side": "front",
        "aria-label": `Front: ${frontSource}. ${frontAction.replace("…", "")}`,
        onClick: press("front")
      },
      /* @__PURE__ */ R.createElement("span", { className: "refract-cp-thumb", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement("span", { style: thumbStyle(frontWait || data && !data.hasImage && !(front && front.path) ? null : frontUrl, frontCrop) })),
      /* @__PURE__ */ R.createElement("span", { className: "refract-cp-tiletext" }, /* @__PURE__ */ R.createElement("span", { className: "refract-cp-tilelabel" }, "Front"), /* @__PURE__ */ R.createElement("span", { className: "refract-cp-tilesource" }, frontSource), /* @__PURE__ */ R.createElement("span", { className: "refract-cp-tileaction" }, frontAction))
    ), /* @__PURE__ */ R.createElement(
      "button",
      {
        type: "button",
        className: "refract-cp-tile",
        "data-side": "back",
        "aria-label": `Back: ${backSource.trim() || "loading"}. Change`,
        onClick: press("back")
      },
      /* @__PURE__ */ R.createElement("span", { className: "refract-cp-thumb", "aria-hidden": "true" }, /* @__PURE__ */ R.createElement("span", { style: thumbStyle(backWait ? null : backUrl, backCrop) })),
      /* @__PURE__ */ R.createElement("span", { className: "refract-cp-tiletext" }, /* @__PURE__ */ R.createElement("span", { className: "refract-cp-tilelabel" }, "Back"), /* @__PURE__ */ R.createElement("span", { className: "refract-cp-tilesource" }, backSource), /* @__PURE__ */ R.createElement("span", { className: "refract-cp-tileaction" }, "Change…"))
    )), pickMissing ? /* @__PURE__ */ R.createElement("p", { className: "refract-cp-tilenote" }, "The picture picked for the front could not be loaded, so the card shows the performer's own image instead.") : null, own ? null : /* @__PURE__ */ R.createElement("p", { className: "refract-cp-tilenote" }, fieldsOk ? "The back follows your default until you pick one for this performer." : "The back follows your default. Keeping a pick for one performer needs Stash 0.28 or newer."));
  };
  function makeRoot(el) {
    const D$1 = D;
    if (typeof D$1.createRoot === "function") {
      const r = D$1.createRoot(el);
      return { render: (n) => r.render(n), unmount: () => r.unmount() };
    }
    return {
      render: (n) => D$1.render && D$1.render(n, el),
      unmount: () => D$1.unmountComponentAtNode && D$1.unmountComponentAtNode(el)
    };
  }
  let sheetHost = null;
  let sheetRoot = null;
  let openCount = 0;
  function tileFor(pid, side) {
    return document.querySelector(
      `.refract-cp-tiles[data-pid="${String(pid).replace(/"/g, "")}"] .refract-cp-tile[data-side="${side}"]`
    );
  }
  function open(opts) {
    const pid = String(opts.pid || "");
    if (!pid) return;
    const side = opts.side === "back" ? "back" : "front";
    if (!sheetHost || !sheetHost.isConnected) {
      sheetHost = document.createElement("div");
      sheetHost.className = "refract-cp-root";
      const stop = (e) => e.stopPropagation();
      sheetHost.addEventListener("keydown", stop);
      sheetHost.addEventListener("keypress", stop);
      sheetHost.addEventListener("keyup", stop);
      document.body.appendChild(sheetHost);
      sheetRoot = makeRoot(sheetHost);
    }
    const opener = opts.opener || null;
    const n = ++openCount;
    const close = () => {
      if (n !== openCount) return;
      sheetRoot && sheetRoot.render(null);
    };
    const returnTo = () => opener && opener.isConnected ? opener : tileFor(pid, side);
    const since = refresh(pid);
    sheetRoot.render(
      /* @__PURE__ */ R.createElement(RefractErrorBoundary, { fallback: null, onTrip: () => document.documentElement.classList.remove("refract-cp-open") }, /* @__PURE__ */ R.createElement(Sheet, { key: n, pid, side, since, onClose: close, returnTo }))
    );
  }
  function mountTiles(el, opts) {
    const root = makeRoot(el);
    let gone = false;
    const draw = (o) => {
      if (gone) return;
      const pid = String(o.pid || "");
      root.render(
        /* @__PURE__ */ R.createElement(RefractErrorBoundary, { fallback: null }, /* @__PURE__ */ R.createElement(
          Tiles,
          {
            key: pid,
            pid,
            image: o.image || null,
            onOpen: (side, opener) => open({ pid, side, opener })
          }
        ))
      );
    };
    draw(opts);
    return {
      update: draw,
      unmount: () => {
        if (gone) return;
        gone = true;
        window.setTimeout(() => root.unmount(), 0);
      }
    };
  }
  window.addEventListener("refract:card-pictures", (e) => {
    const id = e.detail && e.detail.id;
    if (id && !document.querySelector(".refract-cp-sheet")) load(String(id), true);
  });
  const api = { open, mountTiles, version: 1 };
  window.RefractCardPictures = api;
  try {
    window.dispatchEvent(new CustomEvent("refract:card-pictures-ready"));
  } catch {
  }
})();
