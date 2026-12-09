// Refract's own top bar (topbar/). Desktop only, apart from the phone check
// that it is not there and the dock is. The checks share one browser tab
// and run in this order: each starts from where the one before left off,
// and the first one puts the bar back to a first run.
//
// The fake plugin (tests/fixtures/refract-smoke-nav) gives the bar two
// buttons: "Smoke menu", a drop-down with an id, and a toggle with no id
// whose label and icon change ("Hide watched" / "Show watched").
import { fail, JS } from "../harness.mjs";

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

async function center(ctx, sel, what) {
    const c = await ctx.ev(copyAt(sel));
    if (!c) throw fail(`no copy of ${what} on the bar`);
    return c;
}

async function barReady(ctx) {
    await ctx.waitFor("window.__refractTopBar && window.__refractTopBar.mounted && document.getElementById('refract-topbar')", 15000, "the top bar to mount");
}

// Settled: the first run has saved its arrangement and no move is going on.
async function barSettled(ctx) {
    await barReady(ctx);
    await ctx.waitFor("localStorage.getItem('refract.topBar') && !window.__refractTopBar.bar.seeding", 12000, "the bar's first run to save its layout");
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
    for (let i = 1; i <= 4; i++) {
        await p.drag(from.x - i * 3, from.y);
        await ctx.sleep(30);
    }
    const busy = await ctx.ev("!!(window.__refractTopBar.bar.drag && window.__refractTopBar.bar.drag.busy)");
    const x = await toX();
    const y = await ctx.ev(`(() => { const r = document.getElementById("refract-topbar").shadowRoot.querySelector(".line").getBoundingClientRect(); return r.top + r.height / 2; })()`);
    const steps = 8;
    const sx = from.x - 12;
    for (let i = 1; i <= steps; i++) {
        await p.drag(sx + ((x - sx) * i) / steps, from.y + ((y - from.y) * i) / steps);
        await ctx.sleep(40);
    }
    await ctx.sleep(250);
    await p.drag(x, y);
    await ctx.sleep(150);
    await p.mouse("up", x, y);
    await ctx.sleep(600);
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
        await ctx.goto("/scenes");
        // Let the list finish loading first: leaving a page while Stash
        // still fetches its code makes Firefox log an error for it.
        await ctx.waitFor(`(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-scenegrid-canvas, .scene-card")).some(__vis); })()`, 15000, "the scene list");
        // A clean first run: no saved arrangement here or on the server.
        await ctx.settings({ "refract.topBar": null, "refract-nav-order-v1": null, "refract-topbar-weights-v1": null });
        await ctx.goto("/scenes");
        await barSettled(ctx);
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
        await barSettled(ctx);
        const z = await zones(ctx);
        const stash = await ctx.ev(STASH_ORDER);
        if (stash.length < 5) throw fail(`could not read Stash's own bar (${stash.length} links)`);
        const front = keys(z.front);
        const got = libOnly(front, stash);
        if (got.join() !== stash.join()) throw fail(`library order ${got.join(" ")} is not Stash's ${stash.join(" ")}`);
        const plug = z.front.filter((i) => i.key === MENU || /^s:Hide watched:/.test(i.key));
        if (plug.length !== 2) throw fail(`the plugin's two buttons are not both in front: front is ${short(z.front)}; behind the line: ${short(z.hidden)}`);
        ctx.state.seed = front;
        return `${got.length} library links in Stash's order, then ${plug.map((i) => i.label).join(" and ")}`;
    },
};

export const topbarTabFirst = {
    id: "topbar/tab-first",
    title: "Tab from the top of the page goes to the bar first",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/scenes");
        await barSettled(ctx);
        await ctx.sleep(300);
        await ctx.page.key("Tab");
        await ctx.sleep(200);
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
        await barSettled(ctx);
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
        await barSettled(ctx);
        const read = `(() => { const sr = document.getElementById("refract-topbar").shadowRoot;
          const s = (sel) => { const i = sr.querySelector(sel + " .ico"); if (!i) return null; const v = i.style.getPropertyValue("--ico-s") || getComputedStyle(i).getPropertyValue("--ico-s"); return v ? parseFloat(v) : 1; };
          return { solid: s(${JSON.stringify(toggleSel("Hide watched"))}), outline: s(${JSON.stringify(byKey(MENU))}) }; })()`;
        let w = null;
        const t0 = Date.now();
        while (Date.now() - t0 < 5000) {
            w = await ctx.ev(read);
            if (w && w.solid !== null && w.solid < 1) break;
            await ctx.sleep(200);
        }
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

async function closeMenu(ctx) {
    if (await menuOpen(ctx)) {
        await ctx.page.key("Escape");
        await ctx.sleep(300);
    }
    if (await menuOpen(ctx)) {
        await ctx.page.click(5, 990);
        await ctx.sleep(300);
    }
}

export const topbarDropdownClick = {
    id: "topbar/plugin-dropdown-click",
    title: "the plugin's drop-down opens from its copy with a click, and its item works",
    vp: ["desktop"],
    async run(ctx) {
        await barSettled(ctx);
        await ctx.ev("(window.__refractSmoke.picks.length = 0, true)");
        const c = await center(ctx, byKey(MENU), "Smoke menu");
        await ctx.page.click(c.x, c.y);
        await ctx.waitFor(`(() => { ${JS.visible}; const m = document.querySelector("#refract-smoke-menu .dropdown-menu.show"); return m && __vis(m); })()`, 4000, "the drop-down to open on screen");
        const item = await ctx.ev(`(() => { const b = document.querySelector("#refract-smoke-menu .refract-smoke-beta"); const r = b.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, hit: !!hit && b.contains(hit) }; })()`);
        if (!item.hit) throw fail("the drop-down opened but its item is covered (a click would not reach it)");
        await ctx.page.click(item.x, item.y);
        await ctx.waitFor("window.__refractSmoke.picks.includes('beta')", 3000, "the click on Beta to reach the plugin");
        await ctx.sleep(300);
        await closeMenu(ctx);
        return "opened over its copy, Beta picked";
    },
};

export const topbarDropdownKeyboard = {
    id: "topbar/plugin-dropdown-keyboard",
    title: "the plugin's drop-down works from the keyboard (Enter, ArrowDown, Enter)",
    vp: ["desktop"],
    async run(ctx) {
        await barSettled(ctx);
        await closeMenu(ctx);
        await ctx.ev("(window.__refractSmoke.picks.length = 0, true)");
        const ok = await ctx.ev(`(() => { const sr = document.getElementById("refract-topbar").shadowRoot; const e = sr.querySelector(${JSON.stringify(byKey(MENU))}); if (!e) return false; e.focus(); return sr.activeElement === e; })()`);
        if (!ok) throw fail("could not focus the menu's copy");
        await ctx.page.key("Enter");
        await ctx.waitFor(`document.querySelector("#refract-smoke-menu .dropdown-menu.show")`, 4000, "Enter to open the drop-down");
        await ctx.sleep(250);
        const where = await ctx.ev(`(() => { const a = document.activeElement; const m = document.getElementById("refract-smoke-menu"); return a && m && m.contains(a) ? "plugin" : (a ? a.id || a.tagName : "nothing"); })()`);
        await ctx.page.key("ArrowDown");
        await ctx.sleep(200);
        const on = await ctx.ev(`(() => { const a = document.activeElement; return a && a.closest && a.closest("#refract-smoke-menu .dropdown-menu") ? a.textContent.trim() : null; })()`);
        if (!on) {
            await closeMenu(ctx);
            throw fail(`ArrowDown did not reach the menu's items (focus after Enter: ${where})`);
        }
        await ctx.page.key("Enter");
        try {
            await ctx.waitFor("window.__refractSmoke.picks.length > 0", 3000, "Enter to pick the item");
        } finally {
            await ctx.sleep(300);
            await closeMenu(ctx);
        }
        const picks = await ctx.ev("window.__refractSmoke.picks.join(',')");
        const back = await ctx.ev(`(() => { const h = document.getElementById("refract-topbar"); const s = h.shadowRoot.activeElement; return document.activeElement === h && s ? s.dataset.key || s.className : null; })()`);
        return `picked "${picks}" with the keys${back ? `, focus back on ${back}` : ""}`;
    },
};

export const topbarLabelChange = {
    id: "topbar/label-change-keeps-place",
    title: "a plugin button whose label changes keeps its place",
    vp: ["desktop"],
    async run(ctx) {
        await barSettled(ctx);
        const before = await zones(ctx);
        const i = before.front.findIndex((x) => x.label === "Hide watched");
        if (i < 0) throw fail(`the toggle is not in front to begin with (front: ${short(before.front)})`);
        await ctx.ev("window.__refractSmoke.toggle()");
        try {
            await ctx.waitFor(`document.getElementById("refract-topbar").shadowRoot.querySelector(${JSON.stringify(toggleSel("Show watched"))})`, 4000, `the copy to say "Show watched"`);
            await ctx.sleep(600);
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
            await ctx.sleep(400);
        }
        return `stayed at place ${i + 1} of ${before.front.length} under its first key`;
    },
};

export const topbarDrag = {
    id: "topbar/drag-past-line-and-back",
    title: "a button dragged behind the line goes there, and drags back",
    vp: ["desktop"],
    async run(ctx) {
        await barSettled(ctx);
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
        await ctx.sleep(700);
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
        await barSettled(ctx);
        const stash = await ctx.ev(STASH_ORDER);
        // Move Scenes behind the line first, so Reset has something to undo.
        const sc = await center(ctx, byKey("k:/scenes"), "Scenes");
        await ctx.page.click(sc.x, sc.y, { button: "right" });
        await ctx.waitFor(`(() => { const m = document.getElementById("refract-topbar").shadowRoot.querySelector(".menu"); return m && !m.hidden; })()`, 3000, "the right-click menu to open");
        const hide = await center(ctx, '.menu [data-act="hide"]', "the menu's Hide item");
        await ctx.page.click(hide.x, hide.y);
        await ctx.sleep(500);
        let z = await zones(ctx);
        if (z.front.some((x) => x.key === "k:/scenes")) throw fail("the menu's Hide did not move Scenes behind the line");
        // Reset from another copy's menu.
        const pf = await center(ctx, byKey("k:/performers"), "Performers");
        await ctx.page.click(pf.x, pf.y, { button: "right" });
        await ctx.waitFor(`(() => { const m = document.getElementById("refract-topbar").shadowRoot.querySelector(".menu"); return m && !m.hidden; })()`, 3000, "the right-click menu to open");
        const rs = await center(ctx, '.menu [data-act="reset"]', "the menu's Reset item");
        await ctx.page.click(rs.x, rs.y);
        await ctx.sleep(700);
        z = await zones(ctx);
        const got = libOnly(keys(z.front), stash);
        if (got.join() !== stash.join()) throw fail(`after Reset the library reads ${got.join(" ")}; Stash's order is ${stash.join(" ")}`);
        if (z.hidden.length) throw fail(`after Reset ${short(z.hidden)} is still behind the line`);
        if (ctx.state.seed && keys(z.front).join() !== ctx.state.seed.join()) throw fail(`after Reset the front is ${keys(z.front).join(" ")}, the first run had ${ctx.state.seed.join(" ")}`);
        return `Scenes hidden, then Reset: ${got.length} library links back in Stash's order, nothing behind the line`;
    },
};

export const topbarPhone = {
    id: "topbar/phone-dock",
    title: "on a phone the bar is gone and the dock shows",
    vp: ["phone"],
    async run(ctx) {
        await ctx.goto("/scenes");
        await ctx.waitFor(`(() => { ${JS.visible}; return __vis(document.querySelector(".refract-mobile-dock")); })()`, 10000, "the dock to show");
        await ctx.sleep(800);
        const st = await ctx.ev(`(() => { ${JS.visible}; const h = document.getElementById("refract-topbar"); const d = document.querySelector(".refract-mobile-dock"); const r = d.getBoundingClientRect();
          return { bar: !!h && __vis(h) && !!h.shadowRoot && __vis(h.shadowRoot.querySelector("nav.bar")), dockIn: r.bottom <= innerHeight + 1 && r.top >= innerHeight / 2, items: d.querySelectorAll(".refract-dock-item").length }; })()`);
        if (st.bar) throw fail("the top bar shows on a phone");
        if (!st.dockIn) throw fail("the dock is not at the bottom of the screen");
        return `no top bar, dock at the bottom with ${st.items} buttons`;
    },
};

export default [
    topbarPresent, topbarSeedOrder, topbarTabFirst, topbarPluginCopied, topbarIconWeight,
    topbarDropdownClick, topbarDropdownKeyboard, topbarLabelChange, topbarDrag, topbarReset, topbarPhone,
];
