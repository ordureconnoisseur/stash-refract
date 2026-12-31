// Refract's own top bar (topbar/). Desktop only, apart from the phone check
// that it is not there and the dock is. Each check sets up the bar it needs
// itself (freshBar puts it back to a first run), so any of them runs alone.
//
// The fake plugin (tests/fixtures/refract-smoke-nav) gives the bar two
// buttons: "Smoke menu", a drop-down with an id, and a toggle with no id
// whose label and icon change ("Hide watched" / "Show watched").
import { fail, JS, VIEWPORTS } from "../harness.mjs";

const MENU = "i:refract-smoke-menu";

// The bar as the user sees it: the keys and labels in each zone.
const ZONES = `(() => {
  const h = document.getElementById("refract-topbar");
  const sr = h && h.shadowRoot;
  if (!sr) return null;
  const its = (z) => Array.from(sr.querySelectorAll(".zone." + z + " > .it")).map((i) => ({ key: i.dataset.key, label: i.getAttribute("aria-label") || i.getAttribute("title") || "" }));
  return { front: its("front"), hidden: its("hidden"), right: its("right") };
})()`;

const keys = (list) => list.map((i) => i.key);
const short = (list) => list.map((i) => i.label || i.key).join(", ");

// Where a copy sits, by key or by label, or null.
const copyAt = (sel) => `(() => {
  const sr = document.getElementById("refract-topbar").shadowRoot;
  const e = sr.querySelector(${JSON.stringify(sel)});
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
})()`;
const byKey = (k) => `.zone > .it[data-key="${k}"]`;
const toggleSel = (label) => `.zone > .it[aria-label="${label}"]`;

async function zones(ctx) {
    const z = await ctx.ev(ZONES);
    if (!z) throw fail("the bar is not on the page");
    return z;
}

// Where to press a copy: its middle, once nothing on the bar is still
// moving (the group behind the line slides open) and a press there would
// reach it (not a neighbour, not a clipped edge).
const pressable = (sel) => `(() => {
  const sr = document.getElementById("refract-topbar").shadowRoot;
  const e = sr.querySelector(${JSON.stringify(sel)});
  if (!e) return null;
  const bar = sr.querySelector("nav.bar") || sr.host;
  const moving = (bar.getAnimations ? bar.getAnimations({ subtree: true }) : []).some((a) => a.playState === "running" && !(a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity));
  const r = e.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const h = sr.elementFromPoint(x, y);
  return { x, y, w: r.width, moving, hit: !!h && (h === e || e.contains(h)), on: h ? (h.getAttribute("aria-label") || h.className || h.tagName) : "nothing" };
})()`;

async function center(ctx, sel, what) {
    const c = await ctx.ev(copyAt(sel));
    if (!c) throw fail(`no copy of ${what} on the bar`);
    const ok = await ctx.waitFor(`(() => { const p = ${pressable(sel)}; return !!p && !p.moving && p.hit && p.w > 0 && p; })()`, 4000, `${what} to come to rest where a press reaches it`).catch(() => null);
    if (!ok) {
        const p = await ctx.ev(pressable(sel));
        throw fail(`${what} cannot be pressed: ${!p ? "it is gone" : p.moving ? "the bar never stopped moving" : `a press at its middle lands on ${p.on}`}`);
    }
    return ok;
}

async function barReady(ctx) {
    await ctx.waitFor("window.__refractTopBar && window.__refractTopBar.mounted && document.getElementById('refract-topbar')", 15000, "the top bar to mount");
}

// Settled: the first run has saved its arrangement and no move is going on.
async function barSettled(ctx) {
    await barReady(ctx);
    await ctx.waitFor("localStorage.getItem('refract.topBar') && !window.__refractTopBar.bar.seeding && !(window.__refractTopBar.bar.drag && window.__refractTopBar.bar.drag.busy)", 12000, "the bar's first run to save its layout");
}

// The scene list loaded (leaving a page while Stash still fetches its code
// makes Firefox log an error for it).
async function sceneList(ctx) {
    await ctx.waitFor(`(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-scenegrid-canvas, .scene-card")).some((e) => __laid(e)); })()`, 15000, "the scene list");
}

// Start on /scenes with the bar as it is.
async function onBar(ctx) {
    await ctx.goto("/scenes");
    await sceneList(ctx);
    await barSettled(ctx);
}

// Start on /scenes with the bar at a first run: no saved arrangement here
// or on the server.
async function freshBar(ctx) {
    await ctx.goto("/scenes");
    await sceneList(ctx);
    await ctx.settings({ "refract.topBar": null, "refract-nav-order-v1": null, "refract-topbar-weights-v1": null });
    await onBar(ctx);
}

// Stash's own bar, left to right: the library links as `k:` keys.
const STASH_ORDER = `(() => {
  const nav = document.querySelector("nav.top-nav");
  const first = nav && nav.querySelector(".navbar-collapse > .navbar-nav");
  if (!first) return [];
  return Array.from(first.children).map((c) => {
    const k = c.getAttribute("data-rb-event-key") || (c.querySelector("[data-rb-event-key]") || c).getAttribute("data-rb-event-key")
      || ((c.querySelector("a[href]") || {}).getAttribute ? c.querySelector("a[href]").getAttribute("href") : null);
    return k ? "k:" + k.replace(/\\/+$/, "") : null;
  }).filter(Boolean);
})()`;

const libOnly = (list, known) => list.filter((k) => known.includes(k));

// Press, move a few px to pick it up, then move in steps to the x that
// `toX` gives (asked once the drag has begun, since picking a button up
// opens the group behind the line) on the bar's middle row, and release.
async function dragTo(ctx, from, toX) {
    const p = ctx.page;
    await p.mouse("move", from.x, from.y);
    await p.mouse("down", from.x, from.y);
    // Each move waits for a frame, so the bar sees every one of them however
    // busy the machine is.
    for (let i = 1; i <= 4; i++) {
        await p.drag(from.x - i * 3, from.y);
        await ctx.frames(1);
    }
    let busy = false;
    try {
        await ctx.waitFor("!!(window.__refractTopBar.bar.drag && window.__refractTopBar.bar.drag.busy)", 1500, "the drag to begin");
        busy = true;
    } catch { /* reported by the caller */ }
    const x = await toX();
    const y = await ctx.ev(`(() => { const r = document.getElementById("refract-topbar").shadowRoot.querySelector(".line").getBoundingClientRect(); return r.top + r.height / 2; })()`);
    const steps = 8;
    const sx = from.x - 12;
    for (let i = 1; i <= steps; i++) {
        await p.drag(sx + ((x - sx) * i) / steps, from.y + ((y - from.y) * i) / steps);
        await ctx.frames(1);
    }
    await p.drag(x, y);
    await ctx.frames(2);
    await p.mouse("up", x, y);
    await ctx.waitFor("!(window.__refractTopBar.bar.drag && window.__refractTopBar.bar.drag.busy)", 3000, "the drop to finish");
    await ctx.frames(2);
    return busy;
}

const STORED = "JSON.parse(localStorage.getItem('refract.topBar') || 'null')";
const storedZone = (st, key) => {
    if (!st) return "nothing stored";
    const i = st.order.indexOf(key);
    return i < 0 ? "not stored" : i < st.line ? "front" : i < st.right ? "behind the line" : "right";
};

export const topbarPresent = {
    id: "topbar/present",
    title: "the top bar replaces Stash's bar on desktop",
    vp: ["desktop"],
    async run(ctx) {
        await freshBar(ctx);
        const st = await ctx.ev(`(() => { ${JS.visible};
          const h = document.getElementById("refract-topbar"); const r = h.getBoundingClientRect();
          const tb = window.__refractTopBar; const nav = document.querySelector("nav.top-nav");
          const navShown = !!nav && Array.from(nav.querySelectorAll("a[href], button")).some(__vis) && getComputedStyle(nav).visibility !== "hidden" && !nav.classList.contains("refract-tb-decoy");
          return { failed: tb.failed, top: Math.round(r.top), h: Math.round(r.height), shown: __vis(h.shadowRoot.querySelector("nav.bar")), navShown, decoy: !!nav && nav.classList.contains("refract-tb-decoy") }; })()`);
        if (st.failed) throw fail("the bar says it failed (window.__refractTopBar.failed)");
        if (!st.shown) throw fail("the bar's nav is not visible");
        if (st.top > 40 || st.h < 30) throw fail(`the bar is not at the top (top ${st.top}px, height ${st.h}px)`);
        if (!st.decoy) throw fail("Stash's own bar is not hidden behind the bar (no .refract-tb-decoy)");
        const z = await zones(ctx);
        return `bar at the top (${st.h}px), ${z.front.length} in front, ${z.right.length} on the right, Stash's bar hidden`;
    },
};

export const topbarSeedOrder = {
    id: "topbar/first-run-order",
    title: "the first run lays the library out in Stash's order, plugins included",
    vp: ["desktop"],
    async run(ctx) {
        await freshBar(ctx);
        const z = await zones(ctx);
        const stash = await ctx.ev(STASH_ORDER);
        if (stash.length < 5) throw fail(`could not read Stash's own bar (${stash.length} links)`);
        const front = keys(z.front);
        const got = libOnly(front, stash);
        if (got.join() !== stash.join()) throw fail(`library order ${got.join(" ")} is not Stash's ${stash.join(" ")}`);
        const plug = z.front.filter((i) => i.key === MENU || /^s:Hide watched:/.test(i.key));
        if (plug.length !== 2) throw fail(`the plugin's two buttons are not both in front: front is ${short(z.front)}; behind the line: ${short(z.hidden)}`);
        return `${got.length} library links in Stash's order, then ${plug.map((i) => i.label).join(" and ")}`;
    },
};

export const topbarTabFirst = {
    id: "topbar/tab-first",
    title: "Tab from the top of the page goes to the bar first",
    vp: ["desktop"],
    async run(ctx) {
        await onBar(ctx);
        await ctx.ev("(document.activeElement && document.activeElement.blur && document.activeElement.blur(), true)");
        await ctx.page.key("Tab");
        await ctx.waitFor("document.activeElement && document.activeElement !== document.body", 2000, "the Tab to focus something");
        const f = await ctx.ev(`(() => { const a = document.activeElement; const h = document.getElementById("refract-topbar");
          const s = h && h.shadowRoot.activeElement;
          return { host: a === h, inner: s ? (s.className || s.tagName) + (s.dataset && s.dataset.key ? " " + s.dataset.key : "") : null,
                   other: a && a !== h ? (a.tagName + "." + String(a.className).slice(0, 60) + " " + (a.getAttribute("aria-label") || a.textContent || "").trim().slice(0, 40)) : null }; })()`);
        if (!f.host) throw fail(`the first Tab went to ${f.other || "nothing"}, not the bar`);
        return `first Tab focused the bar (${f.inner})`;
    },
};

export const topbarPluginCopied = {
    id: "topbar/plugin-buttons",
    title: "the plugin's buttons are copied into the bar",
    vp: ["desktop"],
    async run(ctx) {
        await onBar(ctx);
        const z = await zones(ctx);
        const all = [...z.front, ...z.hidden, ...z.right];
        const menu = all.find((i) => i.key === MENU);
        const tog = all.find((i) => /^s:Hide watched:/.test(i.key));
        if (!menu) throw fail(`no copy of the plugin's "Smoke menu" (${MENU}); keys: ${keys(all).join(" ")}`);
        if (!tog) throw fail(`no copy of the plugin's "Hide watched" toggle; keys: ${keys(all).join(" ")}`);
        if (menu.label !== "Smoke menu") throw fail(`the menu's copy is labelled "${menu.label}"`);
        return `${menu.key} and ${tog.key} copied with their labels`;
    },
};

export const topbarIconWeight = {
    id: "topbar/solid-icon-weight",
    title: "a solid plugin icon is drawn smaller (--ico-s < 1), an outline one is not",
    vp: ["desktop"],
    async run(ctx) {
        await onBar(ctx);
        const read = `(() => { const sr = document.getElementById("refract-topbar").shadowRoot;
          const s = (sel) => { const i = sr.querySelector(sel + " .ico"); if (!i) return null; const v = i.style.getPropertyValue("--ico-s") || getComputedStyle(i).getPropertyValue("--ico-s"); return v ? parseFloat(v) : 1; };
          return { solid: s(${JSON.stringify(toggleSel("Hide watched"))}), outline: s(${JSON.stringify(byKey(MENU))}) }; })()`;
        // The weight is measured after the icon is drawn: wait for it.
        await ctx.waitFor(`(() => { const w = ${read}; return w && w.solid !== null && w.solid < 1; })()`, 5000, "the toggle's icon to be weighed").catch(() => {});
        const w = await ctx.ev(read);
        if (!w || w.solid === null) throw fail("no icon on the toggle's copy");
        if (!(w.solid < 1)) throw fail(`the solid icon keeps full size (--ico-s ${w.solid})`);
        if (w.outline !== null && w.outline < 0.99) throw fail(`the outline icon was shrunk too (--ico-s ${w.outline})`);
        if (w.solid < 0.72) throw fail(`the solid icon went below the 0.72 floor (--ico-s ${w.solid})`);
        return `solid --ico-s ${w.solid}, outline ${w.outline === null ? "none" : w.outline}`;
    },
};

async function menuOpen(ctx) {
    return ctx.ev(`(() => { ${JS.visible}; const m = document.querySelector("#refract-smoke-menu .dropdown-menu"); return !!m && m.classList.contains("show") && __vis(m); })()`);
}

const MENU_SHUT = `!document.querySelector("#refract-smoke-menu .dropdown-menu.show")`;

async function closeMenu(ctx) {
    if (await menuOpen(ctx)) {
        await ctx.page.key("Escape");
        await ctx.waitFor(MENU_SHUT, 1500, "Escape to close the drop-down").catch(() => {});
    }
    if (await menuOpen(ctx)) {
        await ctx.page.click(5, 990);
        await ctx.waitFor(MENU_SHUT, 1500, "a click outside to close the drop-down").catch(() => {});
    }
}

export const topbarDropdownClick = {
    id: "topbar/plugin-dropdown-click",
    title: "the plugin's drop-down opens from its copy with a click, and its item works",
    vp: ["desktop"],
    async run(ctx) {
        await onBar(ctx);
        await ctx.ev("(window.__refractSmoke.picks.length = 0, true)");
        const c = await center(ctx, byKey(MENU), "Smoke menu");
        await ctx.page.click(c.x, c.y);
        await ctx.waitFor(`(() => { ${JS.visible}; const m = document.querySelector("#refract-smoke-menu .dropdown-menu.show"); return m && __vis(m); })()`, 4000, "the drop-down to open on screen");
        const item = await ctx.ev(`(() => { const b = document.querySelector("#refract-smoke-menu .refract-smoke-beta"); const r = b.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, hit: !!hit && b.contains(hit) }; })()`);
        if (!item.hit) throw fail("the drop-down opened but its item is covered (a click would not reach it)");
        await ctx.page.click(item.x, item.y);
        await ctx.waitFor("window.__refractSmoke.picks.includes('beta')", 3000, "the click on Beta to reach the plugin");
        await ctx.waitFor(MENU_SHUT, 2000, "the drop-down to close after the pick").catch(() => {});
        await closeMenu(ctx);
        return "opened over its copy, Beta picked";
    },
};

export const topbarDropdownKeyboard = {
    id: "topbar/plugin-dropdown-keyboard",
    title: "the plugin's drop-down works from the keyboard (Enter, ArrowDown, Enter)",
    vp: ["desktop"],
    async run(ctx) {
        await onBar(ctx);
        await closeMenu(ctx);
        await ctx.ev("(window.__refractSmoke.picks.length = 0, true)");
        const ok = await ctx.ev(`(() => { const sr = document.getElementById("refract-topbar").shadowRoot; const e = sr.querySelector(${JSON.stringify(byKey(MENU))}); if (!e) return false; e.focus(); return sr.activeElement === e; })()`);
        if (!ok) throw fail("could not focus the menu's copy");
        await ctx.page.key("Enter");
        await ctx.waitFor(`document.querySelector("#refract-smoke-menu .dropdown-menu.show")`, 4000, "Enter to open the drop-down");
        await ctx.frames(2);
        const where = await ctx.ev(`(() => { const a = document.activeElement; const m = document.getElementById("refract-smoke-menu"); return a && m && m.contains(a) ? "plugin" : (a ? a.id || a.tagName : "nothing"); })()`);
        await ctx.page.key("ArrowDown");
        const inMenu = `(() => { const a = document.activeElement; return a && a.closest && a.closest("#refract-smoke-menu .dropdown-menu") ? a.textContent.trim() : null; })()`;
        const on = await ctx.waitFor(inMenu, 2000, "ArrowDown to reach the menu's items").catch(() => null);
        if (!on) {
            await closeMenu(ctx);
            throw fail(`ArrowDown did not reach the menu's items (focus after Enter: ${where})`);
        }
        await ctx.page.key("Enter");
        // Where focus goes once the menu closes: back to the copy on the bar
        // that opened it, as a keyboard user expects.
        const FOCUS = `(() => { const h = document.getElementById("refract-topbar"); const s = h && h.shadowRoot.activeElement; const a = document.activeElement;
          return a === h && s ? (s.dataset.key || s.className || s.tagName) : a && a !== document.body ? "outside the bar: " + a.tagName + (a.id ? "#" + a.id : "") + " " + (a.getAttribute("aria-label") || a.textContent || "").trim().slice(0, 30) : "nothing"; })()`;
        let back;
        try {
            await ctx.waitFor("window.__refractSmoke.picks.length > 0", 3000, "Enter to pick the item");
            await ctx.waitFor(MENU_SHUT, 2000, "the drop-down to close after the pick");
            back = await ctx.waitFor(`${FOCUS} === ${JSON.stringify(MENU)} && ${JSON.stringify(MENU)}`, 2000, "focus to come back to the menu's copy").catch(() => null);
            if (!back) back = await ctx.ev(FOCUS);
        } finally {
            await closeMenu(ctx);
        }
        const picks = await ctx.ev("window.__refractSmoke.picks.join(',')");
        if (back !== MENU) throw fail(`picked "${picks}" with the keys, but focus went to ${back}, not back to the menu's copy (${MENU})`);
        return `picked "${picks}" with the keys, focus back on ${back}`;
    },
};

export const topbarLabelChange = {
    id: "topbar/label-change-keeps-place",
    title: "a plugin button whose label changes keeps its place",
    vp: ["desktop"],
    async run(ctx) {
        await freshBar(ctx);
        const before = await zones(ctx);
        const i = before.front.findIndex((x) => x.label === "Hide watched");
        if (i < 0) throw fail(`the toggle is not in front to begin with (front: ${short(before.front)})`);
        await ctx.ev("window.__refractSmoke.toggle()");
        try {
            await ctx.waitFor(`document.getElementById("refract-topbar").shadowRoot.querySelector(${JSON.stringify(toggleSel("Show watched"))})`, 4000, `the copy to say "Show watched"`);
            await barSettled(ctx);
            await ctx.frames(2);
            const after = await zones(ctx);
            const j = after.front.findIndex((x) => x.label === "Show watched");
            if (j < 0) {
                const hid = after.hidden.find((x) => x.label === "Show watched");
                throw fail(hid ? `after the label change the button moved behind the line as ${hid.key}` : "after the label change the button left the front");
            }
            if (j !== i) throw fail(`after the label change the button moved from place ${i + 1} to ${j + 1}`);
            if (keys(after.front).join() !== keys(before.front).join()) throw fail(`the front changed: ${keys(before.front).join(" ")} -> ${keys(after.front).join(" ")}`);
        } finally {
            await ctx.ev("window.__refractSmoke.watched && window.__refractSmoke.toggle()");
            await ctx.waitFor(`document.getElementById("refract-topbar").shadowRoot.querySelector(${JSON.stringify(toggleSel("Hide watched"))})`, 4000, `the copy to say "Hide watched" again`).catch(() => {});
        }
        return `stayed at place ${i + 1} of ${before.front.length} under its first key`;
    },
};

export const topbarDrag = {
    id: "topbar/drag-past-line-and-back",
    title: "a button dragged behind the line goes there, and drags back",
    vp: ["desktop"],
    async run(ctx) {
        await freshBar(ctx);
        const start = await zones(ctx);
        const tog = start.front.find((x) => x.label === "Hide watched");
        if (!tog) throw fail(`the toggle is not in front (front: ${short(start.front)})`);
        const key = tog.key;
        const sel = byKey(key);
        // Out: drop it between the line and the chevron.
        const from = await center(ctx, sel, "the toggle");
        const busy1 = await dragTo(ctx, from, async () => {
            const m = await ctx.ev(`(() => { const sr = document.getElementById("refract-topbar").shadowRoot; const c = (e) => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; };
              return { line: c(sr.querySelector(".line")), chev: c(sr.querySelector(".chev")) }; })()`);
            return (m.line + m.chev) / 2;
        });
        if (!busy1) throw fail("pressing and moving the toggle 12px did not pick it up");
        let z = await zones(ctx);
        let where = storedZone(await ctx.ev(STORED), key);
        if (where !== "behind the line") throw fail(`after dragging past the line the toggle is stored ${where} (front: ${short(z.front)})`);
        if (z.front.some((x) => x.key === key)) throw fail("after dragging past the line the toggle still shows in front");
        // Back: open the group behind the line, drag it to the end of the front.
        if (!(await ctx.ev(`document.getElementById("refract-topbar").shadowRoot.querySelector(".zone.hidden").classList.contains("open")`))) {
            const ch = await center(ctx, ".chev", "the chevron");
            await ctx.page.click(ch.x, ch.y);
            await ctx.waitFor(`document.getElementById("refract-topbar").shadowRoot.querySelector(".zone.hidden").classList.contains("open")`, 3000, "the chevron to open the group behind the line");
        }
        // The group opens with a transition: center() waits it out.
        const from2 = await center(ctx, sel, "the toggle behind the line");
        const busy2 = await dragTo(ctx, from2, async () => {
            const m = await ctx.ev(`(() => { const sr = document.getElementById("refract-topbar").shadowRoot; const c = (e) => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; };
              const f = Array.from(sr.querySelectorAll(".zone.front > .it")).filter((e) => e.style.display !== "none"); return { last: c(f[f.length - 1]), line: c(sr.querySelector(".line")) }; })()`);
            return (m.last + m.line) / 2;
        });
        if (!busy2) throw fail("pressing and moving the toggle behind the line did not pick it up");
        z = await zones(ctx);
        where = storedZone(await ctx.ev(STORED), key);
        if (!z.front.some((x) => x.key === key)) throw fail(`dragging it back did not bring it to the front (stored ${where}; behind the line: ${short(z.hidden)})`);
        if (keys(z.front).join() !== keys(start.front).join()) throw fail(`the front after the round trip is ${keys(z.front).join(" ")}, was ${keys(start.front).join(" ")}`);
        return "dropped behind the line, stored there, dragged back to its old place";
    },
};

export const topbarReset = {
    id: "topbar/menu-reset",
    title: "the right-click menu's Reset puts the bar back in Stash's order",
    vp: ["desktop"],
    async run(ctx) {
        await freshBar(ctx);
        const stash = await ctx.ev(STASH_ORDER);
        const seed = keys((await zones(ctx)).front);
        // Move Scenes behind the line first, so Reset has something to undo.
        const sc = await center(ctx, byKey("k:/scenes"), "Scenes");
        await ctx.page.click(sc.x, sc.y, { button: "right" });
        await ctx.waitFor(`(() => { const m = document.getElementById("refract-topbar").shadowRoot.querySelector(".menu"); return m && !m.hidden; })()`, 3000, "the right-click menu to open");
        const hide = await center(ctx, '.menu [data-act="hide"]', "the menu's Hide item");
        await ctx.page.click(hide.x, hide.y);
        await ctx.waitFor(`!document.getElementById("refract-topbar").shadowRoot.querySelector(${JSON.stringify(".zone.front > .it[data-key=\"k:/scenes\"]")})`, 3000, "Scenes to leave the front").catch(() => {});
        await barSettled(ctx);
        let z = await zones(ctx);
        if (z.front.some((x) => x.key === "k:/scenes")) throw fail("the menu's Hide did not move Scenes behind the line");
        // Reset from another copy's menu.
        const pf = await center(ctx, byKey("k:/performers"), "Performers");
        await ctx.page.click(pf.x, pf.y, { button: "right" });
        await ctx.waitFor(`(() => { const m = document.getElementById("refract-topbar").shadowRoot.querySelector(".menu"); return m && !m.hidden; })()`, 3000, "the right-click menu to open");
        const rs = await center(ctx, '.menu [data-act="reset"]', "the menu's Reset item");
        await ctx.page.click(rs.x, rs.y);
        await ctx.waitFor(`document.getElementById("refract-topbar").shadowRoot.querySelector(${JSON.stringify(".zone.front > .it[data-key=\"k:/scenes\"]")})`, 3000, "Scenes to come back after Reset").catch(() => {});
        await barSettled(ctx);
        z = await zones(ctx);
        const got = libOnly(keys(z.front), stash);
        if (got.join() !== stash.join()) throw fail(`after Reset the library reads ${got.join(" ")}; Stash's order is ${stash.join(" ")}`);
        if (z.hidden.length) throw fail(`after Reset ${short(z.hidden)} is still behind the line`);
        if (keys(z.front).join() !== seed.join()) throw fail(`after Reset the front is ${keys(z.front).join(" ")}, the first run had ${seed.join(" ")}`);
        return `Scenes hidden, then Reset: ${got.length} library links back in Stash's order, nothing behind the line`;
    },
};

export const topbarOpenIn = {
    id: "topbar/menu-opens-tabs",
    title: "the right-click menu opens a link in a new tab and in a new window, and leaves this page where it is",
    vp: ["desktop"],
    async run(ctx) {
        await freshBar(ctx);
        const here = await ctx.ev("location.href");
        const before = await ctx.page.tabs();
        const mine = before.find((t) => t.url === here);
        if (!mine) throw fail(`this page is not among the browser's tabs (${before.map((t) => t.url).join(", ")})`);
        const got = [];
        try {
            for (const act of ["tab", "window"]) {
                const pf = await center(ctx, byKey("k:/performers"), "Performers");
                await ctx.page.click(pf.x, pf.y, { button: "right" });
                await ctx.waitFor(`(() => { const m = document.getElementById("refract-topbar").shadowRoot.querySelector(".menu"); return m && !m.hidden; })()`, 3000, "the right-click menu to open");
                const b = await center(ctx, `.menu [data-act="${act}"]`, `the menu's item for a new ${act}`);
                await ctx.page.click(b.x, b.y);
                const known = new Set([...before, ...got].map((t) => t.id));
                let t = null;
                for (let i = 0; i < 80 && !(t && /\/performers/.test(t.url)); i++) {
                    await ctx.sleep(100);
                    t = (await ctx.page.tabs()).find((x) => !known.has(x.id));
                }
                if (!t) throw fail(`"new ${act}" opened nothing`);
                got.push(t);
                if (new URL(t.url).pathname !== "/performers") throw fail(`"new ${act}" opened ${t.url}`);
                if ((t.window === mine.window) !== (act === "tab")) throw fail(`"new ${act}" opened in ${t.window === mine.window ? "this" : "another"} window`);
            }
        } finally {
            for (const t of got) await ctx.page.closeTab(t.id).catch(() => {});
        }
        if ((await ctx.ev("location.href")) !== here) throw fail("this page went somewhere too");
        return "Performers in a new tab of this window, then in a window of its own; this page stayed";
    },
};

export const topbarPhone = {
    id: "topbar/phone-dock",
    title: "on a phone the bar is gone and the dock shows its buttons",
    vp: ["phone"],
    async run(ctx) {
        await ctx.goto("/scenes");
        await sceneList(ctx);
        const DOCK = `(() => { ${JS.visible}; const h = document.getElementById("refract-topbar"); const d = document.querySelector(".refract-mobile-dock"); const r = d ? d.getBoundingClientRect() : null;
          const items = d ? Array.from(d.querySelectorAll(".refract-dock-item")) : [];
          return { dock: !!d && __vis(d), bar: !!h && __vis(h) && !!h.shadowRoot && __vis(h.shadowRoot.querySelector("nav.bar")), dockIn: !!r && r.bottom <= innerHeight + 1 && r.top >= innerHeight / 2,
                   items: items.length, shown: items.filter((e) => __vis(e)).map((e) => e.getAttribute("aria-label") || e.getAttribute("data-href") || e.textContent.trim()) }; })()`;
        await ctx.waitFor(`(${DOCK}).shown.length >= 5`, 10000, "the dock to show at least 5 buttons").catch(() => {});
        const st = await ctx.ev(DOCK);
        if (st.bar) throw fail("the top bar shows on a phone");
        if (!st.dock) throw fail("the dock is not on screen");
        if (!st.dockIn) throw fail("the dock is not at the bottom of the screen");
        if (st.shown.length < 5) throw fail(`only ${st.shown.length} of the dock's ${st.items} buttons can be seen (${st.shown.join(", ") || "none"})`);
        return `no top bar, dock at the bottom with ${st.shown.length} buttons seen: ${st.shown.join(", ")}`;
    },
};

// Where a link takes you: click it as a user would and read the address.
async function landsOn(ctx, point, want, what) {
    if (ctx.vp === "phone") await ctx.page.tap(point.x, point.y);
    else await ctx.page.click(point.x, point.y);
    const ok = await ctx.waitFor(`location.pathname.replace(/\\/+$/, "") === ${JSON.stringify(want)}`, 6000, `${what} to go to ${want}`).catch(() => false);
    if (!ok) throw fail(`${what} should go to ${want}, but the page is still on ${await ctx.ev("location.pathname")}`);
}

export const topbarLinks = {
    id: "topbar/library-links-go-there",
    title: "every library link on the bar takes you to its page",
    vp: ["desktop"],
    async run(ctx) {
        await onBar(ctx);
        const z = await zones(ctx);
        const links = [...z.front, ...z.right].filter((i) => /^k:\//.test(i.key));
        if (links.length < 8) throw fail(`only ${links.length} library links on the bar (${keys(links).join(" ")})`);
        const went = [];
        for (const l of links) {
            const want = l.key.slice(2);
            // Start each from a page that is not the target.
            if ((await ctx.ev("location.pathname")) === want) {
                await ctx.goto("/");
                await barSettled(ctx);
            }
            const c = await ctx.ev(`(() => { const sr = document.getElementById("refract-topbar").shadowRoot; const e = sr.querySelector(${JSON.stringify(byKey(l.key))});
              if (!e) return null; const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
              let h = document.elementFromPoint(x, y); if (h && h.shadowRoot) h = h.shadowRoot.elementFromPoint(x, y);
              return { x, y, w: r.width, hit: !!h && (h === e || e.contains(h)) }; })()`);
            if (!c || c.w < 1) throw fail(`${l.label || l.key} is not on the bar to click`);
            if (!c.hit) throw fail(`${l.label || l.key} is covered on the bar (a click would not reach it)`);
            await landsOn(ctx, c, want, l.label || l.key);
            went.push(want);
            await barSettled(ctx);
        }
        return `${went.length} links, each landed on its page: ${went.join(" ")}`;
    },
};

export const dockLinks = {
    id: "topbar/dock-links-go-there",
    title: "every link on the phone dock takes you to its page",
    vp: ["phone"],
    async run(ctx) {
        await ctx.goto("/");
        await ctx.homeLoaded();
        const LIST = `(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-mobile-dock a.refract-dock-item[href]")).filter((e) => __vis(e)).map((e) => new URL(e.getAttribute("href"), location.href).pathname.replace(/\\/+$/, "") || "/"); })()`;
        const list = await ctx.ev(LIST);
        if (!list.length) throw fail("the dock has no links to tap");
        const went = [];
        for (const want of list) {
            if ((await ctx.ev("location.pathname.replace(/\\/+$/, '') || '/'")) === want) {
                await ctx.goto(want === "/" ? "/scenes" : "/");
            }
            // The dock shrinks to a capsule when the page scrolls down, and a
            // tap on the capsule only expands it (by design). Tap the dock as
            // a reader sees it: at the top of the page, expanded.
            await ctx.ev("(window.scrollTo(0, 0), true)");
            await ctx.waitFor(`!document.querySelector(".refract-mobile-dock.refract-dock-contracted")`, 3000, "the dock to expand").catch(() => {});
            await ctx.waitFor(`(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-mobile-dock a.refract-dock-item[href]")).some((e) => __vis(e) && (new URL(e.getAttribute("href"), location.href).pathname.replace(/\\/+$/, "") || "/") === ${JSON.stringify(want)}); })()`, 8000, `the dock's ${want} link`);
            await ctx.frames(2);
            const c = await ctx.ev(`(() => { const e = Array.from(document.querySelectorAll(".refract-mobile-dock a.refract-dock-item[href]")).find((e) => (new URL(e.getAttribute("href"), location.href).pathname.replace(/\\/+$/, "") || "/") === ${JSON.stringify(want)});
              const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const at = document.elementFromPoint(x, y);
              return { x, y, state: { contracted: !!document.querySelector(".refract-mobile-dock.refract-dock-contracted"), scrollY: Math.round(window.scrollY), at: at ? (at.closest(".refract-dock-item") === e ? "the link" : at.tagName.toLowerCase() + "." + String(at.className).split(" ").slice(0, 2).join(".")) : "nothing" } }; })()`);
            try {
                await landsOn(ctx, c, want === "/" ? "" : want, `the dock's ${want} link`);
            } catch (e) {
                // Say what the tap met, so the next miss explains itself.
                throw fail(`${e.message} (at the tap: dock ${c.state.contracted ? "contracted" : "expanded"}, scrolled ${c.state.scrollY} px, the point was on ${c.state.at})`);
            }
            went.push(want);
        }
        return `${went.length} dock links, each landed on its page: ${went.join(" ")}`;
    },
};

// The group behind the line drops down from the line (--dl, bar.ts layout()).
// A window resize that crosses a --nav-btn-size step (1441, 1921, 2561 px)
// moves the line; the bar's resize observer must read it again in that same
// frame. Read three frames after each resize, not after a fixed wait: on a
// machine drawing without a GPU a frame at 2560 px can take over a second,
// and a read before it lands shows the old value however right the bar is.
const LINE = `(() => {
  const B = window.__refractTopBar && window.__refractTopBar.bar;
  if (!B) return null;
  const sr = document.getElementById("refract-topbar").shadowRoot;
  const line = sr.querySelector(".line"), hid = sr.querySelector(".zone.hidden"), it = sr.querySelector(".zone > .it");
  return { line: line.offsetLeft, dl: parseFloat(hid.style.getPropertyValue("--dl")), item: it ? it.offsetWidth : 0 };
})()`;

export const topbarResizeLine = {
    id: "topbar/resize-keeps-drop-offset",
    title: "after a resize across a button-size step the drop-down still starts at the line",
    vp: ["desktop"],
    async run(ctx) {
        await onBar(ctx);
        const seen = [];
        try {
            let last = null;
            for (const w of [1440, 1442, 1922, 2562, 1440]) {
                await ctx.page.viewport(w, VIEWPORTS.desktop.h, { mobile: false });
                await ctx.frames(3);
                const r = await ctx.ev(LINE);
                if (!r) throw fail(`no bar at ${w}px`);
                if (last && w > last.w && r.item === last.item) throw fail(`the buttons kept ${r.item}px at ${w}px, so the resize did not cross a step`);
                if (Math.abs(r.dl - Math.max(0, r.line - 8)) > 0.5) throw fail(`at ${w}px the drop-down offset is ${r.dl}px but the line sits at ${r.line}px (want ${Math.max(0, r.line - 8)}px); seen so far: ${seen.join(", ")}`);
                seen.push(`${w}: ${r.item}px buttons, line ${r.line}`);
                last = { ...r, w };
            }
        } finally {
            await ctx.page.viewport(VIEWPORTS.desktop.w, VIEWPORTS.desktop.h, { mobile: false });
            await ctx.frames(2);
        }
        return seen.join("; ");
    },
};

export default [
    topbarPresent, topbarSeedOrder, topbarTabFirst, topbarPluginCopied, topbarIconWeight,
    topbarDropdownClick, topbarDropdownKeyboard, topbarLabelChange, topbarDrag, topbarReset, topbarOpenIn, topbarLinks,
    topbarPhone, dockLinks, topbarResizeLine,
];
