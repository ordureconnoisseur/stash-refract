// Picture plugins on Refract's own pages (forum post #259): SFW Switch,
// Image Blackout and Content Banners.
//
// SFW Switch (CommunityScripts sfwswitch 1.9) blurs Stash's card pictures
// with a stylesheet of its own, 30px, and a card under the pointer comes
// back sharp; its button in `.navbar-buttons` switches the sheet on and off
// (`disabled`, no DOM change), then recolours itself once the plugin's
// settings are read. Its "never unblur" setting adds <style
// id="sfw-never-unblur">. Image Blackout (image-blackout 1.0) puts a button
// in `.navbar-nav` that adds or removes <style id="image-blackout-style">,
// which hides every img and video and everything whose class says sprite,
// preview or hover. Neither reaches a picture Refract draws on a canvas,
// nor the pictures on its own pages, which carry Refract's own classes.
// Content Banners (2.4.0) puts its banner in the first `div.detail-header`
// of a performer, studio, group or tag page, which Refract's own pages did
// not have.
//
// The plugins are not installed here. Each check runs a stand-in written
// for the test that does to the page what the plugin does (the same
// selectors, the same switch, the same DOM), and looks at the pixels: a
// card picture's fine detail (how much neighbouring pixels differ, in the
// middle of the card) on the four canvas grids, before, with the plugin on,
// under the pointer, and after it is off again, all without a reload.
// The same measures were taken once with the three plugins' own code in a
// throwaway Stash, for 1.30.1, and agreed. PICPLUGINS_SHOTS=1 saves a
// screenshot at every measure, named for the grid and the step.
import { fail, JS } from "../harness.mjs";
import { decodePng } from "../../lib/png.mjs";

// ── Stand-ins ──────────────────────────────────────────────────────────

// SFW Switch: its blur and unblur-on-hover rules for card pictures (sfw.css,
// the image part), a sheet switched with `disabled`, the state kept in
// localStorage "sfw_mode" across loads as the plugin keeps it, the button
// put first in `.navbar-buttons` on a 100 ms poll, and a click that flips
// the sheet, waits (the plugin reads its settings over GraphQL there), adds
// or removes the never-unblur style when the test asks for that setting
// (sessionStorage "__sfwNever"), then recolours the button.
export const SFW = `(() => {
  const BLUR = ".thumbnail-container img, .detail-header-image, .scene-card-preview, .scene-card img, .image-card img, .group-card-image, .gallery-card img, .performer-card img, .studio-card-image, .studio-card img, .tag-card img";
  const SHARP = ".scene-card-preview:hover, .scene-card:hover img, .detail-header-image:hover, .image-card:hover img, .group-card:hover img, .gallery-card:hover img, .performer-card img:hover, .studio-card:hover img, .tag-card:hover img";
  const start = () => {
    if (document.getElementById("sfw-stand-in")) return;
    const st = document.createElement("style");
    st.id = "sfw-stand-in";
    st.textContent = BLUR + " { filter: blur(30px); transition: filter 0.25s ease; } " + SHARP + " { filter: blur(0); transition: filter 0.25s ease; }";
    document.head.appendChild(st);
    st.sheet.disabled = localStorage.getItem("sfw_mode") !== "true";
    const never = (on) => {
      const old = document.getElementById("sfw-never-unblur");
      if (on && !old) {
        const s = document.createElement("style");
        s.id = "sfw-never-unblur";
        s.textContent = BLUR + " { filter: blur(30px) !important; }";
        document.head.appendChild(s);
      } else if (!on && old) old.remove();
    };
    const colour = (b) => { b.style.color = st.sheet.disabled ? "#f5f8fa" : "#5cff00"; };
    const t = setInterval(() => {
      const bar = document.querySelector(".navbar-buttons");
      if (!bar) return;
      clearInterval(t);
      const a = document.createElement("a");
      a.className = "mr-2";
      a.innerHTML = '<button id="plugin_sfw" type="button" class="minimal d-flex align-items-center h-100 btn btn-primary" title="Toggle SFW Mode"><svg fill="currentColor" viewBox="1.5 1.5 13 13" width="16" height="16"><path d="M1.5 2h13A1.5 1.5 0 0 1 16 3.5v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 10.5v-7A1.5 1.5 0 0 1 1.5 2z"></path></svg></button>';
      bar.insertBefore(a, bar.childNodes[0]);
      const b = document.getElementById("plugin_sfw");
      b.addEventListener("click", async () => {
        st.sheet.disabled = !st.sheet.disabled;
        localStorage.setItem("sfw_mode", String(!st.sheet.disabled));
        await new Promise((r) => setTimeout(r, 60));
        never(!st.sheet.disabled && sessionStorage.getItem("__sfwNever") === "1");
        colour(b);
      });
      never(!st.sheet.disabled && sessionStorage.getItem("__sfwNever") === "1");
      colour(b);
    }, 100);
    setTimeout(() => clearInterval(t), 10000);
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start);
  else start();
})();`;

// Image Blackout, as it is: its rule word for word, its button appended to
// `.navbar-nav` (and again whenever the page changes and it is gone), off
// at every load.
export const BLACKOUT = `(() => {
  let on = false;
  const ID = "image-blackout-style";
  const RULE = 'img, video, .card-image, .card-image-container, .scene-card-preview-video, .scene-card-preview-image, .scene-scrubber, .scrubber, .scrubber-sprites, .scrubber-viewport, .preview-strip, .tag-card img, .tag-image, .tag-thumbnail, .sprite, .sprites, .sprite-image, .scrubber-sprite, .scrubber-item, [class*="svelte-1d03wug"], .ai-tagger, .ai-tag, .tagger-preview, [class*="sprite"], [class*="preview"], .performer-card img, .scene-card img, .gallery-card img, .hover-card, [class*="hover"] { display: none !important; visibility: hidden !important; background-image: none !important; }';
  const make = () => {
    const nav = document.querySelector(".navbar-nav");
    if (!nav || document.getElementById("blackout-btn")) return;
    const b = document.createElement("button");
    b.id = "blackout-btn";
    b.textContent = "B";
    b.style.cssText = "margin:0 4px;padding:2px 8px;border:none;border-radius:4px;cursor:pointer;background-color:#6c757d;color:white;font-size:16px";
    b.onclick = () => {
      on = !on;
      if (on) {
        if (!document.getElementById(ID)) {
          const s = document.createElement("style");
          s.id = ID;
          s.innerHTML = RULE;
          document.head.appendChild(s);
        }
        b.style.backgroundColor = "#28a745";
      } else {
        const s = document.getElementById(ID);
        if (s) s.remove();
        b.style.backgroundColor = "#6c757d";
      }
    };
    nav.appendChild(b);
  };
  const start = () => { make(); new MutationObserver(make).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start);
  else start();
})();`;

// Content Banners: on /performers, /studios, /groups and /tags/<id> it
// takes the first div.detail-header, adds content-banners-target and
// prepends its banner layer and title layer, retrying for 10 s and again
// whenever the page changes and the first header is another one; its
// stylesheet lays the layers behind the header's content. The banner here
// is a flat colour (#ff00c8), easy to find in a screenshot.
const BANNERS = `(() => {
  const CSS = ".content-banners-target { position: relative !important; min-height: 18rem; overflow: hidden; isolation: isolate; } .content-banners-target > *:not(.content-banners-layer):not(.content-banners-title-layer) { position: relative; z-index: 2; } .content-banners-layer { position: absolute; inset: 0; z-index: 0; pointer-events: none; background: #07090d; } .content-banners-media { position: absolute; inset: 0; background: #ff00c8; } .content-banners-title-layer { position: absolute; inset: 0; z-index: 3; pointer-events: none; }";
  const ROUTE = /^\\/(performers|studios|groups|tags)\\/(\\d+)/;
  let host = null;
  const target = () => (ROUTE.test(location.pathname) ? document.querySelector("div.detail-header") : null);
  const mount = () => {
    const t = target();
    if (t === host && (!t || t.querySelector(":scope > .content-banners-layer"))) return !!t;
    if (host) {
      host.classList.remove("content-banners-target");
      host.querySelectorAll(":scope > .content-banners-layer, :scope > .content-banners-title-layer").forEach((e) => e.remove());
    }
    host = t;
    if (!t) return false;
    t.classList.add("content-banners-target");
    const title = document.createElement("div");
    title.className = "content-banners-title-layer";
    const layer = document.createElement("div");
    layer.className = "content-banners-layer";
    layer.innerHTML = '<div class="content-banners-media"></div>';
    t.prepend(title);
    t.prepend(layer);
    return true;
  };
  const start = () => {
    const s = document.createElement("style");
    s.id = "content-banners-stand-in";
    s.textContent = CSS;
    document.head.appendChild(s);
    let n = 0;
    const retry = () => { if (!mount() && ++n < 40) setTimeout(retry, 250); };
    retry();
    new MutationObserver(() => { if (target() !== host) mount(); }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start);
  else start();
})();`;

// ── Pixels ─────────────────────────────────────────────────────────────

// The four canvas grids and the part of a card each measures (fractions of
// the card's click target): the middle of the picture, clear of names,
// stars and counts.
const GRIDS = {
    performers: { path: "/performers", hits: ".refract-grid-hits .refract-grid-hit", box: [0.12, 0.18, 0.88, 0.72] },
    scenes: { path: "/scenes", hits: ".refract-scenegrid-hits .refract-scenegrid-hit", box: [0.38, 0.1, 0.56, 0.45] },
    tags: { path: "/tags", hits: ".refract-eg-hits .refract-eg-hit", box: [0.2, 0.13, 0.8, 0.34] },
    home: { path: "/", hits: ".refract-front-hits .refract-front-hit", box: [0.38, 0.1, 0.56, 0.45] },
};

// The cards whose measured part is on screen, below the bars at the top
// and above a phone's dock (a home row on a phone shows one card whole and
// the next in part).
const CARDS = (g) => `(() => {
  const top = 70, b = ${JSON.stringify(g.box)};
  const dock = document.querySelector(".refract-mobile-dock");
  const dr = dock && dock.getBoundingClientRect();
  const bottom = dr && dr.height > 0 ? Math.min(innerHeight, dr.top) : innerHeight;
  const out = [];
  for (const a of document.querySelectorAll(${JSON.stringify(g.hits)})) {
    const r = a.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) continue;
    if (r.top + r.height * b[1] < top || r.left + r.width * b[0] < 0 || r.left + r.width * b[2] > innerWidth || r.top + r.height * b[3] > bottom) continue;
    out.push({ href: a.getAttribute("href") || "", x: r.x, y: r.y, w: r.width, h: r.height });
    if (out.length >= 10) break;
  }
  return { iw: innerWidth, cards: out };
})()`;

// Fine detail: how steep the picture's sharpest edges are, as the 98th
// percentile of the brightness step between neighbouring pixels (across
// plus down). The test pictures are soft gradients with hard-edged shapes,
// bars and fractals on them; a 30px blur spreads every edge over some sixty
// pixels and takes this to a small fraction.
function detail(png, k, c, box) {
    const x0 = Math.max(0, Math.round((c.x + c.w * box[0]) * k)), x1 = Math.min(png.w - 1, Math.round((c.x + c.w * box[2]) * k));
    const y0 = Math.max(0, Math.round((c.y + c.h * box[1]) * k)), y1 = Math.min(png.h - 1, Math.round((c.y + c.h * box[3]) * k));
    const lum = (x, y) => { const i = (y * png.w + x) * png.ch; return 0.299 * png.data[i] + 0.587 * png.data[i + 1] + 0.114 * png.data[i + 2]; };
    /* Read on the CSS pixel grid (every k-th device pixel), so a phone's
       2x screenshot gives the same share of edge steps as a desktop's. */
    const d = Math.max(1, Math.round(k));
    const steps = [];
    for (let y = y0; y + d < y1; y += d) {
        for (let x = x0; x + d < x1; x += d) {
            const l = lum(x, y);
            steps.push(Math.abs(l - lum(x + d, y)) + Math.abs(l - lum(x, y + d)));
        }
    }
    if (!steps.length) return 0;
    steps.sort((a, b) => a - b);
    return steps[Math.floor(steps.length * 0.98)];
}

// Each card's detail, the cards found again by their link: a plugin's rule
// can move the page (Image Blackout hides anything whose class says
// "preview" or "hover"). A card no longer on screen counts as null.
async function measure(ctx, g, cards, label) {
    await ctx.frames(3);
    const now = await ctx.ev(CARDS(g));
    const png = decodePng(await ctx.page.png());
    if (process.env.PICPLUGINS_SHOTS) await ctx.shot(`${g.path.replace(/\W/g, "") || "home"}-${label}`);
    const k = png.w / now.iw;
    const at = new Map(now.cards.map((c) => [c.href, c]));
    return cards.cards.map((c) => { const n = at.get(c.href); return n ? detail(png, k, n, g.box) : null; });
}

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
// A card whose picture has hard edges where it is measured (most do; a
// soft gradient alone does not, and tells nothing).
const EDGY = 12;
const edgy = (ref) => ref.filter((v) => v !== null && v >= EDGY).length;
// Each such card against itself before, then the middle of those.
const ratio = (now, ref) => median(now.map((v, i) => (ref[i] >= EDGY && v !== null ? v / ref[i] : null)).filter((v) => v !== null));
const f2 = (v) => (v === null ? "-" : v.toFixed(1));

async function openGrid(ctx, g) {
    await ctx.goto(g.path);
    await ctx.page.mouse("move", 2, 2);
    await ctx.waitFor(`(() => { const s = document.querySelectorAll(${JSON.stringify(g.hits)}); return s.length >= 2; })()`, 20000, `the cards on ${g.path}`);
    await ctx.settle(600, 4000);
    await ctx.sleep(ctx.t(1200));
    const cards = await ctx.ev(CARDS(g));
    if (cards.cards.length < 2) throw fail(`only ${cards.cards.length} cards on screen on ${g.path}`);
    return cards;
}

// The card with the sharpest picture before, to put the pointer on.
const sharpest = (before) => before.indexOf(Math.max(...before.map((v) => (v === null ? -1 : v))));

const RECT = (g, href) => `(() => {
  const a = Array.from(document.querySelectorAll(${JSON.stringify(g.hits)})).find((e) => e.getAttribute("href") === ${JSON.stringify(href)});
  if (!a) return null;
  const r = a.getBoundingClientRect();
  return { href: ${JSON.stringify(href)}, x: r.x, y: r.y, w: r.width, h: r.height, iw: innerWidth };
})()`;

// The middle of the part of a card that is measured: in the picture, clear
// of the pills and stars a card lays over it, and on screen.
const mid = (g, c) => [c.x + c.w * (g.box[0] + g.box[2]) / 2, c.y + c.h * (g.box[1] + g.box[3]) / 2];

// The pointer on a card, and that card's detail once it has risen.
async function hoverDetail(ctx, g, href, label = "hover") {
    const c = await ctx.ev(RECT(g, href));
    if (!c) throw fail(`${g.path}: the card ${href} is gone`);
    const [px, py] = mid(g, c);
    await ctx.page.mouse("move", px, py);
    await ctx.sleep(ctx.t(900));
    await ctx.frames(3);
    const now = (await ctx.ev(RECT(g, href))) || c;
    const png = decodePng(await ctx.page.png());
    if (process.env.PICPLUGINS_SHOTS) await ctx.shot(`${g.path.replace(/\W/g, "") || "home"}-${label}`);
    return { v: detail(png, png.w / now.iw, now, g.box), c: now };
}

const press = (id) => `(() => { const b = document.getElementById(${JSON.stringify(id)}); if (!b) return false; b.click(); return true; })()`;

async function waitButton(ctx, id) {
    await ctx.waitFor(`!!document.getElementById(${JSON.stringify(id)})`, 8000, `the stand-in's button #${id}`);
}

// After a switch: give Refract its read (a frame after the click, and
// again after the button is recoloured) and the grids a redraw.
async function afterSwitch(ctx) {
    await ctx.sleep(ctx.t(900));
    await ctx.frames(4);
}

// ── SFW Switch ─────────────────────────────────────────────────────────

// The SFW stand-in reads localStorage as it starts. Firefox runs a preload
// in every new document of the tab, some with no storage to read (it throws
// "The operation is insecure"), so the stand-in starts only where there is.
export const withStorage = (src) => `(() => { try { void localStorage.length; } catch (e) { console.info("[picplugins] stand-in not started in " + location.href + ": " + e.name); return; } ${src} })();`;

export const sfwSwitch = {
    id: "plugins/sfw-switch",
    title: "SFW Switch blurs the pictures on Refract's canvas grids and own pages, a card under the pointer comes back sharp, and switching it off brings them back, all without a reload",
    vp: ["desktop", "phone"],
    timeout: 240000,
    async run(ctx) {
        const stop = await ctx.page.preload(withStorage(SFW));
        const said = [];
        try {
            await ctx.goto("/");
            await ctx.ev(`(localStorage.setItem("sfw_mode", "false"), sessionStorage.removeItem("__sfwNever"), true)`);
            for (const name of ["performers", "scenes", "tags", "home"]) {
                const g = GRIDS[name];
                const cards = await openGrid(ctx, g);
                await waitButton(ctx, "plugin_sfw");
                const before = await measure(ctx, g, cards, "sfw-before");
                if (edgy(before) < 2) throw fail(`${g.path}: fewer than two card pictures have hard edges to tell a blur by (${before.map(f2).join(", ")})`);
                await ctx.ev(press("plugin_sfw"));
                await afterSwitch(ctx);
                const on = await measure(ctx, g, cards, "sfw-on");
                const rOn = ratio(on, before);
                if (rOn > 0.35) throw fail(`${g.path}: SFW Switch on, the card pictures keep ${Math.round(rOn * 100)}% of their detail (want 35% or less: ${on.map(f2).join(", ")} against ${before.map(f2).join(", ")})`);
                let hov = "";
                if (ctx.vp === "desktop" && name !== "home") {
                    // A card under the pointer comes back sharp, as Stash's
                    // card under the pointer does.
                    const pick = sharpest(before);
                    const { v } = await hoverDetail(ctx, g, cards.cards[pick].href, "sfw-hover");
                    const r = v / before[pick];
                    if (r < 0.45) throw fail(`${g.path}: SFW Switch on, the card under the pointer gets ${Math.round(r * 100)}% of its detail back (want 45% or more, as Stash's card under the pointer is sharp)`);
                    hov = `, under the pointer ${Math.round(r * 100)}%`;
                    await ctx.page.mouse("move", 2, 2);
                    await ctx.sleep(ctx.t(700));
                }
                await ctx.ev(press("plugin_sfw"));
                await afterSwitch(ctx);
                const off = await measure(ctx, g, cards, "sfw-off");
                const rOff = ratio(off, before);
                if (rOff < 0.85) throw fail(`${g.path}: SFW Switch off again, the card pictures have ${Math.round(rOff * 100)}% of their detail back (want 85% or more: ${off.map(f2).join(", ")} against ${before.map(f2).join(", ")})`);
                said.push(`${name} ${Math.round(rOn * 100)}%${hov}, off ${Math.round(rOff * 100)}%`);
            }

            // "Never unblur on hover": the card under the pointer stays
            // blurred.
            if (ctx.vp === "desktop") {
                const g = GRIDS.performers;
                await ctx.ev(`(sessionStorage.setItem("__sfwNever", "1"), true)`);
                const cards = await openGrid(ctx, g);
                await waitButton(ctx, "plugin_sfw");
                const before = await measure(ctx, g, cards, "sfw-before");
                await ctx.ev(press("plugin_sfw"));
                await afterSwitch(ctx);
                const st = await ctx.ev(`!!document.getElementById("sfw-never-unblur")`);
                if (!st) throw fail("the stand-in did not add its never-unblur style");
                const pick = sharpest(before);
                const r = (await hoverDetail(ctx, g, cards.cards[pick].href, "sfw-never-hover")).v / before[pick];
                if (r > 0.35) throw fail(`/performers: SFW Switch on with "never unblur", the card under the pointer keeps ${Math.round(r * 100)}% of its detail (want 35% or less)`);
                await ctx.page.mouse("move", 2, 2);
                await ctx.ev(press("plugin_sfw"));
                await afterSwitch(ctx);
                await ctx.ev(`(sessionStorage.removeItem("__sfwNever"), true)`);
                said.push(`never-unblur hovered ${Math.round(r * 100)}%`);
            }

            // A page loaded with SFW already on: Refract's own pictures on
            // the scene page (the performers' faces) are blurred too.
            await ctx.ev(`(localStorage.setItem("sfw_mode", "true"), true)`);
            await ctx.goto(`/scenes/${ctx.ids.scene}`);
            await ctx.waitFor(`(() => { const i = document.querySelector(".refract-sp-face img"); return !!i && i.complete && i.naturalWidth > 0; })()`, 15000, "a performer's face on the scene page");
            await ctx.sleep(ctx.t(600));
            const face = await ctx.ev(`(() => { const i = document.querySelector(".refract-sp-face img"); return { filter: getComputedStyle(i).filter, cls: document.body.classList.contains("refract-pics-blur") }; })()`);
            if (!/blur\(\s*[1-9]/.test(face.filter)) throw fail(`a scene page loaded with SFW Switch on leaves the performers' faces sharp (filter ${face.filter})`);
            said.push(`scene page faces ${face.filter}`);
            return said.join("; ");
        } finally {
            await ctx.ev(`(localStorage.removeItem("sfw_mode"), sessionStorage.removeItem("__sfwNever"), true)`).catch(() => {});
            await stop().catch(() => {});
            await ctx.page.mouse("move", 2, 2).catch(() => {});
            await ctx.goto("/");
        }
    },
};

// ── Image Blackout ─────────────────────────────────────────────────────

export const imageBlackout = {
    id: "plugins/image-blackout",
    title: "Image Blackout hides the pictures on Refract's canvas grids and own pages, the cards stay there and clickable, and switching it off brings the pictures back, all without a reload",
    vp: ["desktop", "phone"],
    timeout: 200000,
    async run(ctx) {
        const stop = await ctx.page.preload(BLACKOUT);
        const said = [];
        try {
            for (const name of ["performers", "scenes", "tags", "home"]) {
                const g = GRIDS[name];
                const cards = await openGrid(ctx, g);
                await waitButton(ctx, "blackout-btn");
                const before = await measure(ctx, g, cards, "blackout-before");
                if (edgy(before) < 2) throw fail(`${g.path}: fewer than two card pictures have hard edges to tell by (${before.map(f2).join(", ")})`);
                await ctx.ev(press("blackout-btn"));
                await afterSwitch(ctx);
                const on = await measure(ctx, g, cards, "blackout-on");
                const rOn = ratio(on, before);
                if (rOn > 0.25) throw fail(`${g.path}: Image Blackout on, the card pictures keep ${Math.round(rOn * 100)}% of their detail (want 25% or less: ${on.map(f2).join(", ")} against ${before.map(f2).join(", ")})`);
                // The cards are still there to click, under the pointer too.
                const pick = sharpest(before), href = cards.cards[pick].href;
                let c = await ctx.ev(RECT(g, href)), hovered = null;
                if (!c) throw fail(`${g.path}: Image Blackout on, the card ${href} is gone`);
                if (ctx.vp === "desktop") {
                    const h = await hoverDetail(ctx, g, href, "blackout-hover");
                    hovered = h.v / before[pick];
                    c = h.c;
                }
                const [cx, cy] = mid(g, c);
                const hit = await ctx.ev(`(() => { ${JS.visible};
                  const a = Array.from(document.querySelectorAll(${JSON.stringify(g.hits)})).find((e) => e.getAttribute("href") === ${JSON.stringify(href)});
                  const at = document.elementFromPoint(${cx}, ${cy});
                  const root = a && a.closest(".refract-grid-root, .refract-scenegrid-root, .refract-eg-root, .recommendation-row");
                  const cv = root && (root.querySelector("canvas") || (root.parentElement && root.parentElement.querySelector("canvas")));
                  return { there: !!a, under: !!a && !!at && (at === a || a.contains(at)), at: __desc(at), canvas: !!cv && __laid(cv) };
                })()`);
                if (!hit.there || !hit.under) throw fail(`${g.path}: Image Blackout on${hovered !== null ? ", pointer on a card" : ""}, the card is not there to click (${hit.at} under the pointer)`);
                if (!hit.canvas) throw fail(`${g.path}: Image Blackout on, the grid's canvas is hidden: the cards' frames and names went with the pictures`);
                if (hovered !== null) {
                    if (hovered > 0.3) throw fail(`${g.path}: Image Blackout on, the card under the pointer shows ${Math.round(hovered * 100)}% of its picture's detail (want 30% or less)`);
                    await ctx.page.mouse("move", 2, 2);
                    await ctx.sleep(ctx.t(700));
                }
                await ctx.ev(press("blackout-btn"));
                await afterSwitch(ctx);
                const off = await measure(ctx, g, cards, "blackout-off");
                const rOff = ratio(off, before);
                if (rOff < 0.85) throw fail(`${g.path}: Image Blackout off again, the card pictures have ${Math.round(rOff * 100)}% of their detail back (want 85% or more: ${off.map(f2).join(", ")} against ${before.map(f2).join(", ")})`);
                said.push(`${name} ${Math.round(rOn * 100)}%, off ${Math.round(rOff * 100)}%`);
            }

            // The performer page: its card is Stash's own PerformerCard,
            // whose img the plugin hides itself; the band's photo behind
            // it is Refract's.
            await ctx.goto(`/performers/${ctx.ids.performerCardPics}`);
            await ctx.waitFor(`(() => { ${JS.visible}; return __laid(document.querySelector(".refract-pr-band")); })()`, 15000, "the performer page's band");
            await waitButton(ctx, "blackout-btn");
            const PAGE = `(() => { ${JS.visible};
              const b = document.querySelector(".refract-pr-fill[data-shot] .refract-pr-blur");
              return { band: b ? getComputedStyle(b).backgroundImage : "absent", card: Array.from(document.querySelectorAll(".refract-pr-cardcol img")).some((i) => __laid(i)) };
            })()`;
            const was = await ctx.ev(PAGE);
            await ctx.ev(press("blackout-btn"));
            await afterSwitch(ctx);
            const page = await ctx.ev(PAGE);
            if (page.card) throw fail("Image Blackout on, the performer page's card still shows its picture");
            if (page.band !== "none" && page.band !== "absent") throw fail(`Image Blackout on, the performer page's band still shows its photo (${page.band.slice(0, 60)})`);
            await ctx.ev(press("blackout-btn"));
            await afterSwitch(ctx);
            const back = await ctx.ev(PAGE);
            if (was.band !== "absent" && back.band === "none") throw fail("Image Blackout off again, the performer page's band photo did not come back");
            said.push(`performer page card${page.band === "absent" ? "" : " and band photo"} hidden`);
            return said.join("; ");
        } finally {
            await stop().catch(() => {});
            await ctx.page.mouse("move", 2, 2).catch(() => {});
            await ctx.goto("/");
        }
    },
};

// ── Content Banners ────────────────────────────────────────────────────

// Where the banner went, and what shows at a point of the band clear of
// its content (read from a screenshot by the caller).
const BANNER = `(() => { ${JS.visible};
  const layer = document.querySelector(".content-banners-layer");
  const band = document.querySelector(".refract-pr-band, .refract-sr-band, .refract-tr-band, .refract-gr-band");
  if (!layer) return { layer: false, band: !!band, divHeaders: document.querySelectorAll("div.detail-header").length };
  const t = layer.parentElement, tr = t.getBoundingClientRect(), br = band ? band.getBoundingClientRect() : null;
  // A heading on the band: still on top of the banner?
  const head = band && band.querySelector("h1, h2");
  let onTop = null, at = "";
  if (head) {
    const r = head.getBoundingClientRect();
    const e = document.elementFromPoint(r.left + Math.min(20, r.width / 2), r.top + r.height / 2);
    onTop = !!e && (e === head || head.contains(e));
    at = __desc(e);
  }
  return {
    layer: true, inBand: !!band && band.contains(t), host: t.className,
    target: [tr.x, tr.y, tr.width, tr.height].map(Math.round), band: br && [br.x, br.y, br.width, br.height].map(Math.round),
    head: !!head, onTop, at, iw: innerWidth,
  };
})()`;

// The banner colour (#ff00c8) at the band's bottom right, clear of the
// card, the name and the figures.
function bannerShows(png, k, b) {
    const pts = [[0.97, 0.92], [0.9, 0.95], [0.97, 0.6]];
    let best = 0;
    for (const [fx, fy] of pts) {
        const x = Math.round((b[0] + b[2] * fx) * k), y = Math.round((b[1] + b[3] * fy) * k);
        if (x < 0 || y < 0 || x >= png.w || y >= png.h) continue;
        const i = (y * png.w + x) * png.ch;
        const r = png.data[i], g = png.data[i + 1], bl = png.data[i + 2];
        // Magenta: red and blue well over green.
        best = Math.max(best, Math.min(r, bl) - g);
    }
    return best;
}

export const contentBanners = {
    id: "plugins/content-banners",
    title: "Content Banners puts its banner across the top band of Refract's own performer, studio, tag and group pages, under the band's content, and Performer Image Search's button still lands under Edit",
    vp: ["desktop", "phone"],
    timeout: 180000,
    async run(ctx) {
        const stop = await ctx.page.preload(BANNERS);
        const said = [];
        try {
            const pages = [
                ["performer", `/performers/${ctx.ids.performerCardPics}`, ".refract-pr-band"],
                ["studio", `/studios/${ctx.ids.studioNetwork}`, ".refract-sr-band"],
                ["tag", `/tags/${ctx.ids.tagParent}`, ".refract-tr-band"],
                ["group", `/groups/${ctx.ids.group}`, ".refract-gr-band"],
            ];
            for (const [name, p, band] of pages) {
                await ctx.goto(p);
                await ctx.waitFor(`(() => { ${JS.visible}; return __laid(document.querySelector(${JSON.stringify(band)})); })()`, 15000, `the ${name} page's band`);
                try {
                    await ctx.waitFor(`!!document.querySelector(".content-banners-layer")`, 8000, "the banner");
                } catch { /* reported below */ }
                await ctx.settle(500, 3000);
                await ctx.sleep(ctx.t(500));
                const m = await ctx.ev(BANNER);
                if (!m.layer) throw fail(`${name} page: Content Banners found nowhere to put its banner (${m.divHeaders} div.detail-header on the page, band ${m.band ? "there" : "missing"})`);
                if (!m.inBand) throw fail(`${name} page: the banner went to ${m.host} outside the page's band`);
                const [tx, ty, tw, th] = m.target, [bx, by, bw, bh] = m.band;
                if (Math.abs(tx - bx) > 2 || Math.abs(ty - by) > 2 || Math.abs(tw - bw) > 2 || Math.abs(th - bh) > 2) throw fail(`${name} page: the banner covers ${tw}x${th} at ${tx},${ty}, the band is ${bw}x${bh} at ${bx},${by}`);
                if (m.head && !m.onTop) throw fail(`${name} page: the banner sits over the band's heading (${m.at} where the heading is)`);
                const png = decodePng(await ctx.page.png());
                const shows = bannerShows(png, png.w / m.iw, m.band);
                if (shows < 40) throw fail(`${name} page: the banner is in the band but does not show (its colour not found at the band's edge, ${shows})`);
                said.push(`${name} ${bw}x${bh}`);
            }

            // Performer Image Search still finds its spot under Edit: the
            // banner's header comes after the one that plugin writes in.
            await ctx.goto(`/performers/${ctx.ids.performerCardPics}`);
            await ctx.waitFor(`!!document.querySelector(".content-banners-layer")`, 10000, "the banner on the performer page");
            const firstHeader = await ctx.ev(`(() => { const f = document.querySelector(".detail-header:not(.sticky)"); return f ? { inExt: !!f.closest(".refract-pr-action-ext"), cls: f.className } : null; })()`);
            if (!firstHeader || !firstHeader.inExt) throw fail(`with the banner on the performer page, the first .detail-header is ${firstHeader ? firstHeader.cls : "none"}, not the one in the line under Edit where Performer Image Search puts its button`);
            said.push("the performer page's first header is still the one under Edit");
            return said.join("; ");
        } finally {
            await stop().catch(() => {});
            await ctx.goto("/");
        }
    },
};

// Stash Curator's tabs (forum post #265): Bootstrap's nav nav-tabs in one row
// that scrolls sideways, 42 px high. Refract made every strip of tabs on a
// phone wrap, so all but the first lay under the row's edge.
export const pluginTabs = {
    id: "plugins/tabs-their-own",
    title: "on a phone a plugin's own strip of tabs keeps to one scrolling row, every tab within reach, and a plain one wraps",
    vp: ["phone"],
    async run(ctx) {
        await ctx.goto("/stats");
        await ctx.ev(`(() => {
            const st = document.createElement("style");
            st.textContent = ".smoke-strip{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;height:42px;width:200px}.smoke-strip .nav-link{white-space:nowrap}.smoke-plain{width:200px}";
            const box = document.createElement("div");
            box.id = "smoke-tabs"; box.style.cssText = "position:fixed;left:20px;top:120px;z-index:99999;background:#111";
            const strip = (c) => '<div class="' + c + ' nav nav-tabs" role="tablist">' + ["Recommendations", "Find", "Curate", "Insights"].map((t) => '<a href="#" role="tab" class="nav-link">' + t + "</a>").join("") + "</div>";
            box.innerHTML = strip("smoke-strip") + strip("smoke-plain");
            box.addEventListener("click", (e) => { e.preventDefault(); window.__smokeTab = e.target.textContent; });
            document.body.append(st, box);
            return true;
        })()`);
        try {
            await ctx.frames(3);
            const rows = (c) => ctx.ev(`new Set([...document.querySelectorAll(".${c} .nav-link")].map((e) => Math.round(e.getBoundingClientRect().top))).size`);
            const own = await rows("smoke-strip"), plain = await rows("smoke-plain");
            if (own !== 1) throw fail(`the plugin's one row is ${own} rows`);
            if (plain < 2) throw fail("a plain strip, too long for its box, does not wrap");
            const at = await ctx.ev(`(() => { const s = document.querySelector(".smoke-strip"); s.scrollLeft = 9999; const r = s.lastElementChild.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
            await ctx.page.tap(at.x, at.y);
            await ctx.waitFor(`window.__smokeTab === "Insights"`, 3000, "a tap on the last tab");
            return `one row, the last tab takes a tap; the plain strip has ${plain} rows`;
        } finally {
            await ctx.ev(`(document.getElementById("smoke-tabs").remove(), true)`).catch(() => {});
        }
    },
};

export default [sfwSwitch, imageBlackout, contentBanners, pluginTabs];
