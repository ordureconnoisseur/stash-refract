// Filling a performer from a scraper or a stash-box, end to end, on the
// Edit page ("Fill from a stash-box or scraper") and on the New performer
// page, against the fakes in lib/fakes.mjs: a script scraper ("Smoke
// Scraper") and a stash-box ("Smoke Box") that this run's Stash really
// calls, answered from 127.0.0.1 by the suite itself.
//
// What a fill must do: fill the sheet and list exactly what would change
// (the foot's count agreeing), add the stash-box's ID, list the record's
// pictures without choosing one, leave a value the performer already holds
// unchanged, list the tags the library does not have as the New performer
// page does, and on an error or an empty answer say so and leave the sheet
// as it was. A save after a fill sends only what changed; Cancel sends
// nothing.
//
// The performers the Edit checks fill are made by the check itself
// ("Zz Smoke edit ..."), and the one write each may make is permitted for
// its id alone, as in edit.mjs.
import { fail, JS } from "../harness.mjs";
import { SCRAPER_NAME, BOX_NAME, Q, LINKS } from "../../lib/fakes.mjs";
import {
    FRONT, BACK, ENDPOINT, PROFILE, openProfile, press, editPage, makePerformer, dropPerformer, readBack,
    savedInput, sameKeys, noLeaks, expectEqual, cardPicturesKept, sorted,
    FILL_READ_MS, FILL_RECORD, installFillScraper, removeFillScraper,
} from "./edit.mjs";

// Page helpers for the fill panel and what a fill leaves, as window.__sf
// (on top of edit.mjs's __oe).
const FILL = `(() => { const T = (e) => e ? e.textContent.replace(/\\s+/g, " ").trim() : null; window.__sf = {
  panel() { return document.querySelector(".refract-oe .roc-drawer .roe-fill"); },
  srcBtn() { return this.panel().querySelector(".roc-source-btn"); },
  source() { const b = this.srcBtn(); return b ? T(b.querySelector("span")) : null; },
  items() { return Array.from(this.panel().querySelectorAll('.roc-menu [role="menuitemradio"]')); },
  item(name) { return this.items().find((b) => T(b) === name); },
  box() { return this.panel().querySelector('input[aria-label="Performer name or link"]'); },
  query(t) { __oe.set(this.box(), t); this.box().focus(); return true; },
  status() { const p = this.panel(); return p ? T(p.querySelector(".roe-fill-status")) : null; },
  plate() { const p = this.panel(); return p ? T(p.querySelector(".roc-plate")) : null; },
  out() { return this.plate() || this.status(); },
  error() { const p = this.panel(); return p ? T(p.querySelector('[role="alert"]')) : null; },
  picks() { const p = this.panel(); return p ? Array.from(p.querySelectorAll(".roc-pick")) : []; },
  hits() { return this.picks().map((b) => b.getAttribute("aria-label").replace(/^Use /, "")); },
  cards() { return this.panel().querySelectorAll(".roc-cand .performer-card").length; },
  // Searching or reading: the panel says so.
  busy() { return /^(Searching|Reading)/.test(this.status() || "") || !!this.panel().querySelector(".is-reading"); },
  filled() { const f = __oe.q(".roe-filled"); if (!f) return null;
    return { head: T(f.querySelector(".roe-filled-head")),
      lines: Array.from(f.querySelectorAll(".roe-filled-list li")).map((li) => ({ k: li.dataset.field, label: T(li.querySelector(".roe-filled-k")), from: T(li.querySelector(".roe-from")), to: T(li.querySelector(".roe-to")) })),
      note: Array.from(f.querySelectorAll("p.roc-quiet")).map(T).join(" ") }; },
  faces() { return Array.from(document.querySelectorAll(".roc-face[data-face]")).map((b) => ({ label: b.getAttribute("aria-label"), chosen: b.getAttribute("aria-pressed") === "true", src: b.querySelector("img").getAttribute("src") })); },
  unmatched() { const u = document.querySelector(".roc-unmatched"); return u ? { text: T(u.querySelector("p")), chips: Array.from(u.querySelectorAll(".roc-chip.is-add")).map(T) } : null; },
  rows(prefix) { return Array.from(document.querySelectorAll('input[aria-label^="' + prefix + ' "]')).filter((e) => /^\\D+ \\d+$/.test(e.getAttribute("aria-label"))).map((e) => e.value); },
  // Everything the sheet holds, for "nothing changed" and for the values a fill set.
  sheet() {
    const o = {};
    for (const k of ["name", "disambiguation", "gender", "birthdate", "death_date", "ethnicity", "hair_color", "eye_color", "height_cm", "weight",
      "penis_length", "circumcised", "measurements", "fake_tits", "tattoos", "piercings", "details", "career_start", "career_end"]) { const e = __oe.input(k); o[k] = e ? e.value : null; }
    o.aliases = this.rows("Alias"); o.urls = this.rows("Link"); o.country = __oe.single("country"); o.tags = __oe.chips("tags");
    o.stash_ids = Array.from(document.querySelectorAll('input[aria-label^="Stash ID "]')).map((e) => { const b = document.querySelector('[aria-label="Stash-box for stash ID ' + e.getAttribute("aria-label").slice(9) + '"]');
      return (b ? b.options[b.selectedIndex].textContent.trim() : "?") + " " + e.value; });
    o.faces = this.faces().map((f) => f.label + (f.chosen ? " (chosen)" : ""));
    const s = __oe.q(".roe-status"); o.status = s ? s.textContent.trim() : null;
    const sv = __oe.q(".roe-save"); o.saveOff = sv ? sv.disabled : null;
    return o;
  },
}; return true; })()`;

// ── steps ────────────────────────────────────────────────────────────────

const ANSWERED = `!__sf.panel() || !!__oe.q(".roe-filled") || (!__sf.busy() && !!(__sf.hits().length || __sf.plate()))`;

// The panel opens searching the first source for the performer's name, as
// Stash's own dialog does: it is let answer before anything else is asked.
async function openFill(ctx) {
    await ctx.ev(FILL);
    if (!(await ctx.ev(`!!__sf.panel()`))) await press(ctx, `__oe.q(".roe-fill-btn")`, "the fill button");
    await ctx.waitFor(`!!__sf.panel() && !!__sf.srcBtn()`, 8000, "the fill panel with its sources");
    await ctx.waitFor(ANSWERED, 15000, "the answer for the performer's own name");
}

const tapOrClick = (ctx, sel, what) => (ctx.vp === "phone" ? press(ctx, sel, what) : ctx.ev(`(${sel}.click(), true)`));

async function openSources(ctx) {
    await tapOrClick(ctx, `__sf.srcBtn()`, "the source button");
    await ctx.waitFor(`__sf.items().length > 0`, 4000, "the source menu");
}

// Search a source, or read a link (source null), and wait for the answer. A
// change of source searches by itself; the source already chosen is searched
// with Enter.
async function search(ctx, source, text) {
    await ctx.ev(FILL);
    await ctx.ev(`__sf.query(${JSON.stringify(text)})`);
    await ctx.frames(1);
    if (source && (await ctx.ev(`__sf.source()`)) !== source) {
        await openSources(ctx);
        if (!(await ctx.ev(`!!__sf.item(${JSON.stringify(source)})`))) throw fail(`no source ${source} in the menu`);
        await tapOrClick(ctx, `__sf.item(${JSON.stringify(source)})`, source);
    } else {
        await ctx.page.key("Enter");
    }
    await ctx.frames(1);
    await ctx.waitFor(ANSWERED, 15000, `an answer for "${text}"`);
}

// Pick a result and wait for the fill or the panel's error.
async function pickHit(ctx, i) {
    await tapOrClick(ctx, `__sf.picks()[${i}]`, `result ${i + 1}`);
    await ctx.frames(1);
    await ctx.waitFor(`!!__oe.q(".roe-filled") || (!!__sf.panel() && !__sf.busy() && !!__sf.error())`, 15000, "the fill");
}

async function hitIndex(ctx, source, hitName) {
    const hits = await ctx.ev(`__sf.hits()`);
    const i = hits.findIndex((h) => h === hitName || h.startsWith(hitName + ",") || h.startsWith(hitName + " ("));
    if (i < 0) throw fail(`no "${hitName}" among the ${source} results ${JSON.stringify(hits)} (${await ctx.ev(`__sf.error() || __sf.out()`)})`);
    return i;
}

// Fill the sheet from a source's result, or from a link (source null).
async function fillFrom(ctx, source, text, hitName) {
    await openFill(ctx);
    await search(ctx, source, text);
    if (source) await pickHit(ctx, await hitIndex(ctx, source, hitName));
    if (!(await ctx.ev(`!!__oe.q(".roe-filled")`))) throw fail(`${source ? `picking "${hitName}"` : "the link"} did not fill the sheet: ${await ctx.ev(`__sf.error() || __sf.out()`)}`);
    await ctx.frames(2);
}

// The change list shortens a value past 90 characters to its first 88 and "...".
const shown = (got, want) => got === want || (want.length > 90 && got === want.slice(0, 88) + "...");

// The fill's change list against what it should be: { field: { from, to } }
// (from or to left out when any will do), and the foot's count agreeing.
function checkLines(f, want, status, problems) {
    const got = f.lines.map((l) => l.k);
    const keys = Object.keys(want);
    const extra = got.filter((k) => !keys.includes(k));
    const missing = keys.filter((k) => !got.includes(k));
    if (extra.length) problems.push(`listed but should not be: ${extra.map((k) => { const l = f.lines.find((x) => x.k === k); return `${l.label} (${l.from} -> ${l.to})`; }).join(", ")}`);
    if (missing.length) problems.push(`not listed: ${missing.join(", ")}`);
    for (const l of f.lines) {
        const w = want[l.k];
        if (!w) continue;
        if (w.from !== undefined && !shown(l.from, w.from)) problems.push(`${l.label} is listed from "${l.from}", not "${w.from}"`);
        if (w.to !== undefined && !shown(l.to, w.to)) problems.push(`${l.label} is listed as becoming "${l.to}", not "${w.to}"`);
    }
    const n = keys.length;
    const head = `${n} ${n === 1 ? "field would change" : "fields would change"} when you save:`;
    if (!f.head.includes(head)) problems.push(`the fill says "${f.head}", not "... ${head}"`);
    if (status !== `${n} ${n === 1 ? "change" : "changes"}`) problems.push(`the foot says "${status}" after a fill that should list ${n}`);
}

// The pictures a fill lists: n of the record's, none chosen.
function checkFaces(sheet, n, source, f, problems) {
    const want = Array.from({ length: n }, (_, i) => `Picture ${i + 1} of ${n}`);
    expectEqual(sheet.faces, want, "the pictures under the card", problems);
    const note = `${n} ${n === 1 ? "picture" : "pictures"} from ${source} to choose from under the card; the current one stays until you pick another.`;
    if (!f.note.includes(note)) problems.push(`the fill's picture note is "${f.note}"`);
}

// A real click on one of the listed pictures, once the sticky card column
// has settled after the scroll, and only where the picture itself is.
async function pressFace(ctx, i) {
    const el = `document.querySelectorAll(".roc-face[data-face]")[${i}]`;
    await ctx.ev(`(${el}.scrollIntoView({ block: "center", behavior: "instant" }), window.__sfAt = null, window.__sfStill = 0, true)`);
    // The picture must hold still (the same place over three reads) before
    // it is pressed: a press aimed at where it was a moment ago misses.
    await ctx.waitFor(`(() => { const r = ${el}.getBoundingClientRect(); const k = [r.left, r.top, r.width, r.height].map(Math.round).join(",");
      if (k === window.__sfAt) window.__sfStill++; else { window.__sfAt = k; window.__sfStill = 0; } return window.__sfStill >= 3; })()`, 5000, `picture ${i + 1} to hold still`);
    const at = await ctx.ev(`(() => { ${JS.visible}; const e = ${el}; const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const h = __hitAt(x, y); return { x, y, ok: __inside(e, h), on: __desc(h) }; })()`);
    if (!at.ok) throw fail(`picture ${i + 1} is covered by ${at.on} where it would be pressed`);
    // What the press reaches, to say so if it does not choose the picture.
    await ctx.ev(`(() => { ${JS.visible}; const log = window.__sfPress = []; const face = ${el};
      ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach((t) => document.addEventListener(t, (ev) => {
        if (window.__sfPress === log) log.push(t + " " + Math.round(ev.clientX) + "," + Math.round(ev.clientY) + " on " + __desc(ev.target) + (__inside(face, ev.target) ? " (the picture)" : ""));
      }, true)); return true; })()`);
    if (ctx.vp === "phone") await ctx.page.tap(at.x, at.y);
    else await ctx.page.click(at.x, at.y);
    try {
        await ctx.waitFor(`__sf.faces()[${i}] && __sf.faces()[${i}].chosen`, 4000, `picture ${i + 1} to be chosen`);
    } catch (e) {
        const after = await ctx.ev(`(() => { ${JS.visible}; const e = ${el}; const r = e ? e.getBoundingClientRect() : null;
          return { now: r ? [r.left, r.top, r.width, r.height].map(Math.round).join(",") : "gone", events: (window.__sfPress || []).join("; ") || "no events", chosen: __sf.faces().map((f) => f.chosen) }; })()`);
        throw fail(`pressing picture ${i + 1} at ${Math.round(at.x)},${Math.round(at.y)} did not choose it: it was at ${await ctx.ev("window.__sfAt")}, now ${after.now}; the press reached: ${after.events}; chosen ${JSON.stringify(after.chosen)}`);
    } finally {
        await ctx.ev(`(window.__sfPress = null, true)`).catch(() => {});
    }
}

// A performer's picture address without Stash's "t=" (its last update, there
// to beat the browser cache): the same picture after any save.
const picture = (u) => String(u || "").replace(/([?&])t=\d+&?/, "$1").replace(/[?&]$/, "");

async function libraryTag(ctx, name) {
    const r = await ctx.stash.gql(`query($n: String!) { findTags(tag_filter: { name: { value: $n, modifier: EQUALS } }) { tags { id name } } }`, { n: name });
    const t = r.findTags.tags.find((x) => x.name === name);
    if (!t) throw fail(`the library has no tag "${name}"`);
    return t;
}

// A stored picture's bytes, to tell which picture went in.
async function pictureSha(ctx, imagePath) {
    const { createHash } = await import("node:crypto");
    const r = await fetch(imagePath);
    if (!r.ok) throw fail(`the stored picture did not load (${r.status})`);
    return createHash("sha256").update(Buffer.from(await r.arrayBuffer())).digest("hex");
}

// Back on the profile after Save or Cancel, where Edit was opened from:
// its Edit button in view, not as deep in the profile as the Edit sheet
// (made long by a fill) had been scrolled.
const LEFT = `!document.querySelector(".refract-oe") && document.body.classList.contains("refract-owned-performer")`;

// The Edit button is given a moment: on a phone the dock slides back in
// and Stash's "saved" notice comes up as the profile returns, and either
// can sit over the button for a few frames under a loaded machine. What
// this guards is the page left scrolled deep, which does not settle.
async function backOnProfile(ctx, what, deep) {
    await ctx.waitFor(LEFT, 15000, `${what} to go back to the profile`);
    await ctx.frames(3);
    const ok = await ctx.waitFor(PROFILE, 2000, "the profile's Edit button in view").catch(() => false);
    if (!ok) {
        const why = await ctx.ev(`(() => { const b = document.querySelector(".refract-pr-edit"); if (!b) return "there is no Edit button";
          const r = b.getBoundingClientRect(); if (r.bottom <= 0 || r.top >= innerHeight) return "its Edit button is off screen at " + Math.round(r.top) + " px";
          const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return "its Edit button is covered by " + (e ? e.tagName.toLowerCase() + "." + String(e.className).split(" ").slice(0, 2).join(".") : "nothing it can hit"); })()`);
        const diag = await ctx.ev(`(() => { const v = window.visualViewport; const b = document.querySelector(".refract-pr-edit"); const r = b && b.getBoundingClientRect();
          const a = document.activeElement; const h = getComputedStyle(document.documentElement), bd = getComputedStyle(document.body);
          return JSON.stringify({ vv: v && [v.offsetTop, v.pageTop, v.height, v.scale], inner: [innerWidth, innerHeight], de: document.documentElement.scrollTop, body: document.body.scrollTop,
            btn: r && [Math.round(r.top), Math.round(r.height)], active: a && (a.tagName + "." + String(a.className).slice(0, 40)), pe: [h.pointerEvents, bd.pointerEvents], tf: [h.transform, bd.transform], ov: [h.overflowY, bd.overflowY, bd.position, bd.top] }); })()`);
        // Firefox has twice left its visual viewport hundreds of px below a
        // layout scroll of 0 here. Whether that view catches up on its own
        // or stays put is what says if a person would see it.
        const scrollY = await ctx.ev(`Math.round(scrollY)`);
        await ctx.waitFor(PROFILE, 3000, "the profile's Edit button in view").catch(() => false);
        const later = await ctx.ev(`(() => { const v = window.visualViewport; const b = document.querySelector(".refract-pr-edit"); const r = b && b.getBoundingClientRect();
          return JSON.stringify({ vv: v && [Math.round(v.offsetTop), Math.round(v.pageTop)], scrollY: Math.round(scrollY), btn: r && Math.round(r.top),
            client: [document.documentElement.clientWidth, document.documentElement.clientHeight], scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight] }); })()`);
        throw fail(`after ${what} the profile shows scrolled to ${scrollY} px and ${why} (the Edit sheet was at ${deep} px) DIAG ${diag} 3s LATER ${later}`);
    }
}

async function saveBack(ctx) {
    const deep = await ctx.ev(`Math.round(scrollY)`);
    await ctx.waitFor(`!__oe.q(".roe-save").disabled`, 4000, "Save to turn on");
    await ctx.ev(`(__oe.q(".roe-save").click(), true)`);
    await backOnProfile(ctx, "Save", deep);
}

async function cancelToProfile(ctx) {
    if (await ctx.ev(`!!document.querySelector(".refract-oe .roe-cancel")`)) {
        const deep = await ctx.ev(`Math.round(scrollY)`);
        await ctx.ev(`(document.querySelector(".refract-oe .roe-cancel").click(), true)`);
        await backOnProfile(ctx, "Cancel", deep);
    }
}

// The seeded performer of the name and link checks: some fields that the
// scraper's record repeats (gender, ethnicity, a link), some it changes
// (height, country) and some it leaves empty (eye colour), a stash ID of
// another stash-box, another plugin's custom field and the card pictures.
async function seedVera(ctx, what) {
    const landscape = await libraryTag(ctx, "Landscape");
    return makePerformer(ctx, what, {
        alias_list: ["Vera L"], gender: "FEMALE", country: "GB", ethnicity: "Caucasian", eye_color: "Green", height_cm: 168,
        urls: [LINKS.vera], tag_ids: [landscape.id], stash_ids: [{ endpoint: ENDPOINT, stash_id: "keep-1" }],
        custom_fields: { otherplugin_key: "kept", refract_front: FRONT, refract_back: BACK },
    });
}

// What the scraper's record (fakes.mjs veraScraped) changes on seedVera.
const VERA_LINES = {
    alias_list: { from: "Vera L", to: "Vera L, V. Lind, Verushka" },
    birthdate: { from: "empty", to: "1994-07" },
    country: { from: "United Kingdom", to: "Sweden" },
    hair_color: { from: "empty", to: "Blonde" },
    height_cm: { from: "168", to: "170" },
    weight: { from: "empty", to: "55" },
    measurements: { from: "empty", to: "34B-25-35" },
    piercings: { from: "empty", to: "Navel" },
    details: { from: "empty", to: "Swedish model and photographer." },
    career_start: { from: "empty", to: "2014" },
    career_end: { from: "empty", to: "2019" },
    urls: { from: LINKS.vera, to: `${LINKS.vera}, https://social.smoke.test/veralind` },
    tags: { from: "Landscape", to: "Landscape, Night" },
};

// ── the checks ───────────────────────────────────────────────────────────

export const editByName = {
    id: "scrape/edit-fill-by-name",
    title: "Edit page, scraper by name: the fill lists exactly what would change (text heights and weights in cm and kg, no alias that repeats the name, library tag names), the foot agrees, pictures listed and none chosen; Save sends only those fields and the rest stays, custom fields and card pictures included",
    vp: ["desktop", "phone"],
    timeout: 150000,
    async run(ctx) {
        let id = null;
        try {
            id = await seedVera(ctx, "scrape name");
            const before = await readBack(ctx, id);
            await openProfile(ctx, id);
            await ctx.permit("performerUpdate", id);
            await ctx.captured();
            await editPage(ctx);
            await openFill(ctx);
            await openSources(ctx);
            const srcs = await ctx.ev(`__sf.items().map((b) => b.textContent.trim())`);
            await ctx.ev(`(__sf.srcBtn().click(), true)`);
            // Stash-boxes first, then the scrapers (Stash's own Freeones among them).
            if (srcs[0] !== BOX_NAME || !srcs.includes(SCRAPER_NAME)) throw fail(`the fill offers ${JSON.stringify(srcs)}, not the stash-box first and then the scrapers`);
            await search(ctx, SCRAPER_NAME, Q.vera);
            const problems = [];
            expectEqual(await ctx.ev(`__sf.hits()`), ["Vera Lind, b. 1994, Sweden", "Vera Lindqvist, Finland"], "the scraper's results", problems);
            await pickHit(ctx, await hitIndex(ctx, SCRAPER_NAME, "Vera Lind"));
            const f = await ctx.ev(`__sf.filled()`);
            if (!f) throw fail(`picking "Vera Lind" did not fill the sheet: ${await ctx.ev(`__sf.error() || __sf.out()`)}`);
            await ctx.frames(2);
            const sheet = await ctx.ev(`__sf.sheet()`);
            if (!f.head.startsWith(`Filled from ${SCRAPER_NAME}.`)) problems.push(`the fill says "${f.head}"`);
            checkLines(f, { name: { from: before.name, to: "Vera Lind" }, ...VERA_LINES }, sheet.status, problems);
            checkFaces(sheet, 3, SCRAPER_NAME, f, problems);
            const um = await ctx.ev(`__sf.unmatched()`);
            if (!um || JSON.stringify(um.chips) !== JSON.stringify(["Glitter", "Stage Smoke"])) problems.push(`the tags the library lacks are ${JSON.stringify(um)}`);
            expectEqual(sheet.eye_color, "Green", "eye colour (the record's is empty)", problems);
            expectEqual(sheet.stash_ids, [`${ENDPOINT} keep-1`], "the stash IDs (a scraper adds none)", problems);
            const changed = sorted(await ctx.ev(`__oe.changed()`));
            expectEqual(changed, sorted(["name", ...Object.keys(VERA_LINES)]), "the fields marked changed", problems);
            if (problems.length) throw fail(problems.join("; "));

            await saveBack(ctx);
            const sent = await savedInput(ctx, id);
            sameKeys(sent, ["id", "name", ...Object.keys(VERA_LINES).filter((k) => k !== "tags"), "tag_ids"], "a save after a fill");
            const p = await readBack(ctx, id);
            const night = await libraryTag(ctx, "Night");
            expectEqual(p.name, "Vera Lind", "name", problems);
            expectEqual(sorted(p.alias_list), ["V. Lind", "Vera L", "Verushka"], "aliases", problems);
            expectEqual(p.birthdate, "1994-07", "birthdate", problems);
            expectEqual(p.country, "SE", "country", problems);
            expectEqual(p.height_cm, 170, "height_cm", problems);
            expectEqual(p.weight, 55, "weight", problems);
            expectEqual(p.career_start, "2014", "career_start", problems);
            expectEqual(p.career_end, "2019", "career_end", problems);
            expectEqual(p.urls, [LINKS.vera, "https://social.smoke.test/veralind"], "urls", problems);
            expectEqual(sorted(p.tags.map((t) => t.name)), ["Landscape", "Night"], "tags", problems);
            if (!p.tags.some((t) => t.id === night.id)) problems.push("the matched tag is not the library's Night");
            for (const k of ["gender", "ethnicity", "eye_color", "stash_ids", "disambiguation", "death_date", "tattoos", "fake_tits"]) {
                expectEqual(p[k], before[k], k + " (untouched)", problems);
            }
            expectEqual(picture(p.image_path), picture(before.image_path), "the picture (none chosen)", problems);
            expectEqual(p.custom_fields, before.custom_fields, "custom fields", problems);
            cardPicturesKept(p.custom_fields, problems);
            noLeaks(ctx);
            if (problems.length) throw fail("read back: " + problems.join("; "));
            return `${f.lines.length} fields listed and saved, 5' 7" as 170 cm and 121 lbs as 55 kg, 3 pictures listed none chosen, custom fields and stash IDs untouched`;
        } finally {
            await cancelToProfile(ctx).catch(() => {});
            await ctx.unpermit();
            await dropPerformer(ctx, id);
        }
    },
};

export const editByLink = {
    id: "scrape/edit-fill-by-link",
    title: "Edit page, a pasted link: the scraper reads the page, the fill lists what would change (\"170 cm\" and \"55 kg\" as numbers), the one picture is listed and not chosen; Save sends only those fields",
    vp: ["desktop"],
    timeout: 120000,
    async run(ctx) {
        let id = null;
        try {
            id = await seedVera(ctx, "scrape link");
            const before = await readBack(ctx, id);
            await openProfile(ctx, id);
            await ctx.permit("performerUpdate", id);
            await ctx.captured();
            await editPage(ctx);
            await fillFrom(ctx, null, LINKS.vera);
            const f = await ctx.ev(`__sf.filled()`);
            const sheet = await ctx.ev(`__sf.sheet()`);
            const problems = [];
            if (!f.head.startsWith("Filled from the link.")) problems.push(`the fill says "${f.head}"`);
            checkLines(f, { name: { from: before.name, to: "Vera Lind" }, ...VERA_LINES }, sheet.status, problems);
            checkFaces(sheet, 1, "the link", f, problems);
            const first = (await ctx.ev(`__sf.faces()`))[0];
            if (!first || !/^data:image\/png;base64,/.test(first.src)) problems.push("the listed picture is not the one Stash read off the page");
            if (problems.length) throw fail(problems.join("; "));
            await saveBack(ctx);
            const sent = await savedInput(ctx, id);
            sameKeys(sent, ["id", "name", ...Object.keys(VERA_LINES).filter((k) => k !== "tags"), "tag_ids"], "a save after a link fill");
            const p = await readBack(ctx, id);
            expectEqual(p.height_cm, 170, "height_cm", problems);
            expectEqual(p.weight, 55, "weight", problems);
            expectEqual(picture(p.image_path), picture(before.image_path), "the picture (none chosen)", problems);
            expectEqual(p.custom_fields, before.custom_fields, "custom fields", problems);
            noLeaks(ctx);
            if (problems.length) throw fail("read back: " + problems.join("; "));
            return `${f.lines.length} fields from the link listed and saved; its picture listed, not chosen`;
        } finally {
            await cancelToProfile(ctx).catch(() => {});
            await ctx.unpermit();
            await dropPerformer(ctx, id);
        }
    },
};

export const editFromBox = {
    id: "scrape/edit-fill-from-box",
    title: "Edit page, stash-box: the fill adds the stash-box's ID beside another box's, fills the fields, lists both pictures and chooses none; choosing one sets the picture and Save sends exactly it",
    vp: ["desktop"],
    timeout: 120000,
    async run(ctx) {
        let id = null;
        const F = ctx.fakes;
        const R = F.records.boxVera;
        try {
            id = await makePerformer(ctx, "scrape box", {
                gender: "FEMALE", stash_ids: [{ endpoint: ENDPOINT, stash_id: "keep-1" }],
                custom_fields: { otherplugin_key: "kept", refract_front: FRONT, refract_back: BACK },
            });
            const before = await readBack(ctx, id);
            await openProfile(ctx, id);
            await ctx.permit("performerUpdate", id);
            await ctx.captured();
            await editPage(ctx);
            await openFill(ctx);
            await search(ctx, BOX_NAME, Q.vera);
            const problems = [];
            expectEqual(await ctx.ev(`__sf.hits()`), ["Vera Lind (Swedish), b. 1994, Sweden, 2 images, 2 aliases", "Vera Lindgren, b. 1990, Norway, 1 image"], "the stash-box's results", problems);
            if ((await ctx.ev(`__sf.cards()`)) !== 2) problems.push(`the results are not drawn as performer cards (${await ctx.ev(`__sf.cards()`)} cards for 2 results)`);
            await pickHit(ctx, await hitIndex(ctx, BOX_NAME, "Vera Lind"));
            const f = await ctx.ev(`__sf.filled()`);
            if (!f) throw fail(`picking "Vera Lind" did not fill the sheet: ${await ctx.ev(`__sf.error() || __sf.out()`)}`);
            await ctx.frames(2);
            const sheet = await ctx.ev(`__sf.sheet()`);
            const WANT = {
                name: { to: "Vera Lind" },
                disambiguation: { from: "empty", to: "Swedish" },
                alias_list: { from: "empty", to: "V. Lind, VERA L" },
                birthdate: { from: "empty", to: "1994-07-12" },
                country: { from: "empty", to: "Sweden" },
                ethnicity: { to: "Caucasian" },
                eye_color: { to: "Blue" },
                hair_color: { to: "Blonde" },
                height_cm: { from: "empty", to: "170" },
                measurements: { to: "34B-25-35" },
                fake_tits: { to: "Natural" },
                tattoos: { to: "Left wrist, Star" },
                career_start: { to: "2014" },
                urls: { to: `https://twitter.com/veralind, ${LINKS.vera}` },
                stash_ids: { from: `${ENDPOINT} keep-1`, to: `${ENDPOINT} keep-1, ${BOX_NAME} ${R.id}` },
            };
            checkLines(f, WANT, sheet.status, problems);
            checkFaces(sheet, 2, BOX_NAME, f, problems);
            expectEqual(sheet.stash_ids, [`${ENDPOINT} keep-1`, `${BOX_NAME} ${R.id}`], "the sheet's stash IDs", problems);
            if (problems.length) throw fail(problems.join("; "));

            // Choose the second picture: the card shows it and Save sends it.
            await pressFace(ctx, 1);
            const faces = await ctx.ev(`__sf.faces()`);
            if (faces[1].src !== F.img("box-vera-2")) problems.push(`the second picture is ${faces[1].src.slice(0, 80)}`);
            const st = await ctx.ev(`__oe.status()`);
            const n = Object.keys(WANT).length + 1;
            if (st !== `${n} changes`) problems.push(`with a picture chosen the foot says "${st}", not "${n} changes"`);
            if (problems.length) throw fail(problems.join("; "));
            await saveBack(ctx);
            const sent = await savedInput(ctx, id);
            sameKeys(sent, ["id", ...Object.keys(WANT), "image"], "a save after a stash-box fill and a chosen picture");
            if (sent.image !== F.img("box-vera-2")) problems.push(`the save sent the picture ${String(sent.image).slice(0, 80)}, not the second one`);
            const p = await readBack(ctx, id);
            expectEqual(sorted(p.stash_ids.map((s) => s.endpoint + " " + s.stash_id)), sorted([`${ENDPOINT} keep-1`, `${F.base}/graphql ${R.id}`]), "stash IDs", problems);
            expectEqual(p.disambiguation, "Swedish", "disambiguation", problems);
            expectEqual(p.birthdate, "1994-07-12", "birthdate", problems);
            expectEqual(p.height_cm, 170, "height_cm", problems);
            expectEqual(p.custom_fields, before.custom_fields, "custom fields", problems);
            cardPicturesKept(p.custom_fields, problems);
            if (/[?&]default=true/.test(p.image_path || "")) problems.push("the picture was not stored");
            else if ((await pictureSha(ctx, p.image_path)) !== F.pics["box-vera-2"].sha) problems.push("the stored picture is not the second one");
            noLeaks(ctx);
            if (problems.length) throw fail("read back: " + problems.join("; "));
            return `${Object.keys(WANT).length} fields and the stash-box's ID added beside the other box's; 2 pictures listed, the chosen one stored byte for byte`;
        } finally {
            await cancelToProfile(ctx).catch(() => {});
            await ctx.unpermit();
            await dropPerformer(ctx, id);
        }
    },
};

export const editSame = {
    id: "scrape/edit-fill-nothing-new",
    title: "Edit page: a fill whose values the performer already holds (from the stash-box and from the scraper) changes nothing: it says so, the foot stays at no changes and Save stays off",
    vp: ["desktop"],
    timeout: 120000,
    async run(ctx) {
        const F = ctx.fakes;
        const R = F.records.boxVera;
        const landscape = await libraryTag(ctx, "Landscape");
        const night = await libraryTag(ctx, "Night");
        const cases = [
            {
                source: BOX_NAME,
                input: {
                    name: "Vera Lind", disambiguation: "Swedish", alias_list: ["V. Lind", "Vera L"], gender: "FEMALE", birthdate: "1994-07-12", country: "SE",
                    ethnicity: "Caucasian", eye_color: "Blue", hair_color: "Blonde", height_cm: 170, measurements: "34B-25-35", fake_tits: "Natural",
                    tattoos: "Left wrist, Star", career_start: "2014", urls: ["https://twitter.com/veralind", LINKS.vera],
                    stash_ids: [{ endpoint: F.base + "/graphql", stash_id: R.id }],
                },
            },
            {
                source: SCRAPER_NAME,
                input: {
                    name: "Vera Lind", alias_list: ["V. Lind", "vera L", "Verushka"], gender: "FEMALE", birthdate: "1994-07", country: "SE", ethnicity: "Caucasian",
                    hair_color: "Blonde", height_cm: 170, weight: 55, measurements: "34B-25-35", piercings: "Navel", career_start: "2014", career_end: "2019",
                    details: "Swedish model and photographer.", urls: [LINKS.vera, "https://social.smoke.test/veralind"], tag_ids: [landscape.id, night.id],
                },
            },
        ];
        const notes = [];
        for (const c of cases) {
            let id = null;
            try {
                const r = await ctx.stash.gql(`mutation($i: PerformerCreateInput!) { performerCreate(input: $i) { id } }`, { i: c.input });
                id = String(r.performerCreate.id);
                await openProfile(ctx, id);
                await editPage(ctx);
                await ctx.ev(FILL);
                const was = await ctx.ev(`__sf.sheet()`);
                await fillFrom(ctx, c.source, Q.vera, "Vera Lind");
                const f = await ctx.ev(`__sf.filled()`);
                const now = await ctx.ev(`__sf.sheet()`);
                const problems = [];
                const say = `Filled from ${c.source}. ${c.source} has nothing the sheet did not already hold.`;
                if (f.head !== say) problems.push(`the fill says "${f.head}"` + (f.lines.length ? ` and lists ${f.lines.map((l) => `${l.label} (${l.from} -> ${l.to})`).join(", ")}` : ""));
                if (now.status !== "No changes yet" || !now.saveOff) problems.push(`the foot says "${now.status}" with Save ${now.saveOff ? "off" : "on"}`);
                for (const k of Object.keys(was)) if (k !== "faces" && k !== "status" && k !== "saveOff") expectEqual(now[k], was[k], k, problems);
                const changed = await ctx.ev(`__oe.changed()`);
                if (changed.length) problems.push(`fields marked changed: ${changed.join(", ")}`);
                if (problems.length) throw fail(`${c.source}: ${problems.join("; ")}`);
                await cancelToProfile(ctx);
                const blocked = await ctx.writes();
                if (blocked.length) throw fail(`${c.source}: the page tried to write: ${blocked.map((w) => w.what).join(", ")}`);
                notes.push(c.source);
            } finally {
                await cancelToProfile(ctx).catch(() => {});
                await dropPerformer(ctx, id);
            }
        }
        noLeaks(ctx);
        return `${notes.join(" and ")}: nothing to change, said so, Save off`;
    },
};

export const editTags = {
    id: "scrape/edit-fill-unknown-tags",
    title: "Edit page: tags the library lacks are listed as the New performer page lists them; adding one makes the tag and puts it on the sheet, the rest are left out of the save",
    vp: ["desktop"],
    timeout: 120000,
    async run(ctx) {
        let id = null;
        let made = null;
        try {
            id = await seedVera(ctx, "scrape tags");
            await openProfile(ctx, id);
            await ctx.permit("performerUpdate", id);
            await ctx.permitNew("tagCreate", "Glitter");
            await ctx.captured();
            await editPage(ctx);
            await fillFrom(ctx, SCRAPER_NAME, Q.vera, "Vera Lind");
            const um = await ctx.ev(`__sf.unmatched()`);
            const want = { text: `2 tags from ${SCRAPER_NAME} are not in your library. Add any you want as a new tag; the rest are left out.`, chips: ["Glitter", "Stage Smoke"] };
            if (JSON.stringify(um) !== JSON.stringify(want)) throw fail(`the tags the library lacks show as ${JSON.stringify(um)}`);
            await press(ctx, `Array.from(document.querySelectorAll(".roc-unmatched .roc-chip.is-add")).find((c) => c.textContent.trim() === "Glitter")`, "the Glitter chip");
            await ctx.waitFor(`__oe.chips("tags").includes("Glitter")`, 8000, "Glitter on the sheet's tags");
            const after = await ctx.ev(`({ um: __sf.unmatched(), tags: __oe.chips("tags"), status: __oe.status() })`);
            const problems = [];
            expectEqual(after.um && after.um.chips, ["Stage Smoke"], "the chips left", problems);
            expectEqual(after.tags, ["Landscape", "Night", "Glitter"], "the sheet's tags", problems);
            const tagWrites = (await ctx.captured()).filter((c) => c.field === "tagCreate");
            if (tagWrites.length !== 1 || tagWrites[0].variables.input.name !== "Glitter") problems.push(`the tag writes were ${JSON.stringify(tagWrites)}`);
            made = await libraryTag(ctx, "Glitter").catch(() => null);
            if (!made) problems.push("Glitter is not in the library");
            if (problems.length) throw fail(problems.join("; "));
            await saveBack(ctx);
            const sent = await savedInput(ctx, id);
            const p = await readBack(ctx, id);
            expectEqual(sorted(p.tags.map((t) => t.name)), ["Glitter", "Landscape", "Night"], "tags read back", problems);
            if (!sent.tag_ids || !sent.tag_ids.map(String).includes(String(made.id))) problems.push(`the save's tag_ids ${JSON.stringify(sent.tag_ids)} lack the new tag`);
            if ((await ctx.stash.gql(`{ findTags(tag_filter: { name: { value: "Stage Smoke", modifier: EQUALS } }) { count } }`)).findTags.count) problems.push("Stage Smoke was made although it was not chosen");
            noLeaks(ctx);
            if (problems.length) throw fail(problems.join("; "));
            return "2 unknown tags listed as on the New performer page; Glitter made and saved, Stage Smoke left out";
        } finally {
            await cancelToProfile(ctx).catch(() => {});
            await ctx.unpermit();
            await dropPerformer(ctx, id);
            if (made) await ctx.stash.gql(`mutation($id: ID!) { tagDestroy(input: { id: $id }) }`, { id: made.id }).catch(() => {});
        }
    },
};

export const editErrors = {
    id: "scrape/edit-fill-errors",
    title: "Edit page: a failed search, a failed read, an empty answer and a link no scraper reads each say so plainly and leave the sheet exactly as it was",
    vp: ["desktop"],
    timeout: 150000,
    async run(ctx) {
        let id = null;
        try {
            id = await seedVera(ctx, "scrape errors");
            const before = await readBack(ctx, id);
            await openProfile(ctx, id);
            await editPage(ctx);
            await openFill(ctx);
            const was = await ctx.ev(`__sf.sheet()`);
            const STEPS = [
                { what: "the scraper's search fails", source: SCRAPER_NAME, q: Q.broken, error: new RegExp(`^${SCRAPER_NAME} did not answer\\.`) },
                { what: "the stash-box's search fails", source: BOX_NAME, q: Q.broken, error: new RegExp(`^${BOX_NAME} did not answer\\..*down for maintenance`) },
                { what: "the scraper finds nobody", source: SCRAPER_NAME, q: Q.none, out: new RegExp(`^Nobody called ${Q.none} on ${SCRAPER_NAME}\\.`) },
                { what: "the stash-box finds nobody", source: BOX_NAME, q: Q.none, out: new RegExp(`^Nobody called ${Q.none} on ${BOX_NAME}\\.`) },
                { what: "a result's read fails", source: SCRAPER_NAME, q: Q.vera, pick: "Vera Lindqvist", error: /\S/ },
                { what: "a link reads as nothing", q: LINKS.nobody, out: /^No scraper could read that link\./ },
                { what: "a link's read fails", q: LINKS.broken, error: /\S/ },
                { what: "a link no scraper reads", q: "https://unknown.example.test/people/vera", error: /^The link could not be read\.\s*No scraper reads links from unknown\.example\.test\.?/ },
            ];
            const notes = [];
            const problems = [];
            for (const s of STEPS) {
                await search(ctx, s.source || null, s.q);
                if (s.pick) await pickHit(ctx, await hitIndex(ctx, s.source, s.pick));
                const got = await ctx.ev(`({ error: __sf.error(), out: __sf.out(), filled: !!__oe.q(".roe-filled"), sheet: __sf.sheet() })`);
                if (got.filled) problems.push(`${s.what}: the sheet was filled`);
                if (s.error) {
                    if (!got.error) problems.push(`${s.what}: no error shown (the panel says "${got.out}")`);
                    else if (!s.error.test(got.error)) problems.push(`${s.what}: the error reads "${got.error}"`);
                    else if (/[{}[\]]|\\"|Internal system error|runtime error|index out of range/.test(got.error)) problems.push(`${s.what}: the error shows Stash's internals: "${got.error}"`);
                    else notes.push(got.error);
                } else if (!s.out.test(got.out)) problems.push(`${s.what}: the panel says "${got.out}", not "${s.out}"`);
                for (const k of Object.keys(was)) expectEqual(got.sheet[k], was[k], `${s.what}: ${k}`, problems);
            }
            if (problems.length) throw fail(problems.join("; "));
            await cancelToProfile(ctx);
            const blocked = await ctx.writes();
            if (blocked.length) throw fail(`the page tried to write: ${blocked.map((w) => w.what).join(", ")}`);
            noLeaks(ctx);
            if (JSON.stringify(await readBack(ctx, id)) !== JSON.stringify(before)) throw fail("the performer changed");
            return `${STEPS.length} failures and empty answers said so with the sheet untouched: ${notes.map((n) => `"${n.slice(0, 70)}"`).join(", ")}`;
        } finally {
            await cancelToProfile(ctx).catch(() => {});
            await dropPerformer(ctx, id);
        }
    },
};

export const editUndoCancel = {
    id: "scrape/edit-fill-undo-cancel",
    title: "Edit page: Undo the fill puts the sheet back as it was; Cancel after a fill sends nothing, the profile comes back where Edit was opened and the performer is as it was",
    vp: ["desktop", "phone"],
    timeout: 120000,
    async run(ctx) {
        let id = null;
        try {
            id = await seedVera(ctx, "scrape cancel");
            const before = await readBack(ctx, id);
            await openProfile(ctx, id);
            await ctx.permit("performerUpdate", id);
            await ctx.captured();
            await editPage(ctx);
            await ctx.ev(FILL);
            const was = await ctx.ev(`__sf.sheet()`);
            await fillFrom(ctx, BOX_NAME, Q.vera, "Vera Lind");
            await ctx.ev(`(Array.from(document.querySelectorAll(".roe-filled button")).find((b) => b.textContent.trim() === "Undo the fill").click(), true)`);
            await ctx.waitFor(`!__oe.q(".roe-filled")`, 4000, "Undo the fill to close the panel");
            await ctx.frames(2);
            const undone = await ctx.ev(`__sf.sheet()`);
            const problems = [];
            for (const k of Object.keys(was)) expectEqual(undone[k], was[k], `after Undo, ${k}`, problems);
            if (problems.length) throw fail(problems.join("; "));
            await fillFrom(ctx, SCRAPER_NAME, Q.vera, "Vera Lind");
            await ctx.ev(`(document.querySelector(".refract-oe .roe-filled-list li:last-child").scrollIntoView({ block: "center" }), true)`);
            await ctx.frames(2);
            await cancelToProfile(ctx);
            const sent = await ctx.captured();
            if (sent.length) throw fail(`Cancel sent ${sent.map((c) => c.field).join(", ")}`);
            const blocked = await ctx.writes();
            if (blocked.length) throw fail(`Cancel tried to write: ${blocked.map((w) => w.what).join(", ")}`);
            noLeaks(ctx);
            if (JSON.stringify(await readBack(ctx, id)) !== JSON.stringify(before)) throw fail("the performer changed although nothing was saved");
            return "Undo put every field and the picture list back; Cancel after a fill sent nothing";
        } finally {
            await cancelToProfile(ctx).catch(() => {});
            await ctx.unpermit();
            await dropPerformer(ctx, id);
        }
    },
};

export const editPhone = {
    id: "scrape/edit-fill-phone-fits",
    title: "Edit page on a phone: the fill panel, its results and the list of what would change fit the screen, nothing overlaps and nothing runs off",
    vp: ["phone"],
    timeout: 120000,
    async run(ctx) {
        let id = null;
        const MEASURE = `(() => { ${JS.visible};
          const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
          const out = { vw: innerWidth, docW: document.documentElement.scrollWidth, parts: [], clipped: [], over: [] };
          const sel = [".roc-drawer", ".roe-fill", ".roe-fill .roc-field > *", ".roe-fill .roc-cand", ".roe-filled", ".roe-filled-list li", ".roe-filled-actions button", ".roc-unmatched .roc-chip"];
          for (const s of sel) for (const e of document.querySelectorAll(".refract-oe " + s)) {
            if (!__laid(e)) continue;
            const b = box(e); out.parts.push({ s, b });
            const name = s + " (" + (e.getAttribute("aria-label") || e.textContent.replace(/\s+/g, " ").trim().slice(0, 30) || e.tagName.toLowerCase()) + ")";
            if (b.l < -1 || b.r > innerWidth + 1) out.clipped.push(name + " runs off the screen (" + Math.round(b.l) + " to " + Math.round(b.r) + ")");
            if (e.tagName !== "INPUT" && !e.matches(".roc-cand") && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== "auto") out.clipped.push(name + " text runs past its box (" + e.scrollWidth + " > " + e.clientWidth + ")");
          }
          for (const set of [".roe-fill .roc-field > *", ".roe-fill .roc-cand"]) {
            const row = Array.from(document.querySelectorAll(".refract-oe " + set)).filter(__laid).map(box);
            for (let i = 0; i < row.length; i++) for (let j = i + 1; j < row.length; j++) {
              const a = row[i], c = row[j];
              if (Math.min(a.r, c.r) - Math.max(a.l, c.l) > 1 && Math.min(a.b, c.b) - Math.max(a.t, c.t) > 1) out.over.push(set + " items " + (i + 1) + " and " + (j + 1));
            }
          }
          // Nothing of the page's, or of another plugin's, may sit on the answer.
          const panel = document.querySelector(".refract-oe .roc-drawer");
          for (const c of document.querySelectorAll(".refract-oe .roe-fill .roc-pick")) {
            const b = box(c), x = (b.l + b.r) / 2, y = Math.min(b.b, innerHeight) - 6;
            if (b.t > innerHeight - 40) continue;
            for (const yy of [b.t + 12, (b.t + Math.min(b.b, innerHeight)) / 2]) { const h = document.elementFromPoint(x, yy); if (h && !panel.contains(h)) out.over.push("a result is covered by " + (h.className || h.tagName) + ": they"); }
          }
          for (const li of document.querySelectorAll(".refract-oe .roe-filled-list li")) { const k = li.querySelector(".roe-filled-k"), f = li.querySelector(".roe-from");
            if (k && f) { const a = box(k), c = box(f); if (Math.min(a.r, c.r) - Math.max(a.l, c.l) > 1 && Math.min(a.b, c.b) - Math.max(a.t, c.t) > 1) out.over.push("the label and the old value of " + li.dataset.field); } }
          return out; })()`;
        try {
            id = await seedVera(ctx, "scrape phone");
            await openProfile(ctx, id);
            await editPage(ctx);
            const problems = [];
            const look = async (when) => {
                await ctx.shot("scrape-phone " + when);
                const m = await ctx.ev(MEASURE);
                if (m.docW > m.vw + 1) problems.push(`${when}: the page scrolls sideways (${m.docW} px in ${m.vw})`);
                for (const c of m.clipped) problems.push(`${when}: ${c}`);
                for (const o of m.over) problems.push(`${when}: ${o} overlap`);
                return m;
            };
            await openFill(ctx);
            await ctx.frames(3);
            await look("the open panel");
            await search(ctx, SCRAPER_NAME, Q.vera);
            await ctx.frames(2);
            await look("the results");
            await pickHit(ctx, await hitIndex(ctx, SCRAPER_NAME, "Vera Lind"));
            await ctx.frames(3);
            const m = await look("the list of what would change");
            if (!m.parts.some((p) => p.s === ".roe-filled-list li")) problems.push("no change list to measure");
            if (problems.length) throw fail(problems.join("; "));
            return `panel, results and change list inside ${m.vw} px; no overlaps`;
        } finally {
            await cancelToProfile(ctx).catch(() => {});
            await dropPerformer(ctx, id);
        }
    },
};

// ── the New performer page, with the same fakes ─────────────────────────

const NEW = `(() => { const T = (e) => e ? e.textContent.replace(/\\s+/g, " ").trim() : null; window.__nc = {
  q() { return document.getElementById("roc-q"); },
  set(el, v) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); return true; },
  source() { return T(document.querySelector(".roc-source-btn span")); },
  menu() { return Array.from(document.querySelectorAll('.roc-menu [role="menuitemradio"]')).map(T); },
  picks() { return Array.from(document.querySelectorAll(".roc-stage .roc-pick")).map((b) => b.getAttribute("aria-label")); },
  plate() { return T(document.querySelector(".roc-stage .roc-plate")); },
  status() { return T(document.getElementById("roc-status")); },
  composed() { return !!document.querySelector(".roc-composed"); },
  lines() { return Array.from(document.querySelectorAll(".roc-back .roc-line")).map((l) => T(l.querySelector(".roc-line-label")) + ": " + T(l.querySelector(".roc-line-value"))); },
}; return true; })()`;

async function newSearch(ctx, source, text) {
    await ctx.ev(NEW);
    if ((await ctx.ev(`__nc.source()`)) !== source) {
        await ctx.ev(`(document.querySelector(".roc-source-btn").click(), true)`);
        await ctx.waitFor(`__nc.menu().length > 0`, 4000, "the source menu");
        await ctx.ev(`(Array.from(document.querySelectorAll('.roc-menu [role="menuitemradio"]')).find((b) => b.textContent.trim() === ${JSON.stringify(source)}).click(), true)`);
        await ctx.waitFor(`__nc.source() === ${JSON.stringify(source)}`, 4000, `${source} as the source`);
    }
    await ctx.ev(`(__nc.set(__nc.q(), ${JSON.stringify(text)}), __nc.q().focus(), true)`);
    await ctx.frames(1);
    await ctx.page.key("Enter");
    // Results stay on screen (dimmed) while a new search runs: wait for this source's count.
    const done = `/^\\d+ results? on ${source.replace(/[.*+?^${}()|[\]\\]/g, "\\\\$&")}$/.test(__nc.status() || "")`;
    await ctx.waitFor(`${done} || !!__nc.plate()`, 15000, `${source}'s answer for "${text}"`);
}

async function newPick(ctx, label) {
    const picks = await ctx.ev(`__nc.picks()`);
    const i = picks.findIndex((p) => p === `Use ${label}` || p.startsWith(`Use ${label},`) || p.startsWith(`Use ${label} (`));
    if (i < 0) throw fail(`no "${label}" among the New performer page's results ${JSON.stringify(picks)}`);
    await ctx.ev(`(document.querySelectorAll(".roc-stage .roc-pick")[${i}].click(), true)`);
    await ctx.waitFor(`__nc.composed() || /could not be read/.test(__nc.plate() || "")`, 15000, `the page composed from "${label}"`);
    if (!(await ctx.ev(`__nc.composed()`))) throw fail(`"${label}" could not be read: ${await ctx.ev(`__nc.plate()`)}`);
    await ctx.frames(3);
}

export const createFill = {
    id: "scrape/create-fill",
    title: "New performer page with the same fakes: the stash-box's and the scraper's results compose the performer (first picture chosen, text heights in cm, no alias that repeats the name, the same unknown-tag list as the Edit page), and Add to library saves it",
    vp: ["desktop"],
    timeout: 150000,
    async run(ctx) {
        const F = ctx.fakes;
        const cleanup = async () => {
            const r = await ctx.stash.gql(`{ findPerformers(performer_filter: { name: { value: "Vera Lind", modifier: EQUALS } }) { performers { id } } }`);
            for (const p of r.findPerformers.performers) await dropPerformer(ctx, p.id);
        };
        try {
            await cleanup();
            await ctx.goto("/performers/new");
            await ctx.waitFor(`!!document.getElementById("roc-q")`, 15000, "the New performer page's search");
            await ctx.ev(NEW);
            const problems = [];

            // The stash-box: whole records with their pictures.
            await newSearch(ctx, BOX_NAME, Q.vera);
            await newPick(ctx, "Vera Lind");
            let faces = await ctx.ev(`Array.from(document.querySelectorAll(".roc-face[data-face]")).map((b) => ({ label: b.getAttribute("aria-label"), chosen: b.getAttribute("aria-pressed") === "true", src: b.querySelector("img").getAttribute("src") }))`);
            expectEqual(faces.map((f) => f.label + (f.chosen ? " (chosen)" : "")), ["Picture 1 of 2 (chosen)", "Picture 2 of 2"], "the stash-box record's pictures", problems);
            if (faces[0] && faces[0].src !== F.img("box-vera-1")) problems.push(`the first picture is ${faces[0].src.slice(0, 80)}`);
            const boxLines = await ctx.ev(`__nc.lines()`);
            // The record's stash ID shows as a link named after its stash-box.
            if (!boxLines.some((l) => l.startsWith("Links: Smoke Box"))) problems.push(`the record does not show the stash-box's ID: ${JSON.stringify(boxLines)}`);
            if (problems.length) throw fail("from the stash-box: " + problems.join("; "));

            // Back to search; the scraper: names, then the chosen one read.
            await ctx.ev(`(document.querySelector(".roc-back-to").click(), true)`);
            await ctx.waitFor(`!!document.getElementById("roc-q") && !__nc.composed()`, 6000, "the search again");
            await newSearch(ctx, SCRAPER_NAME, Q.vera);
            await newPick(ctx, "Vera Lind");
            faces = await ctx.ev(`Array.from(document.querySelectorAll(".roc-face[data-face]")).map((b) => b.getAttribute("aria-label") + (b.getAttribute("aria-pressed") === "true" ? " (chosen)" : ""))`);
            expectEqual(faces, ["Picture 1 of 3 (chosen)", "Picture 2 of 3", "Picture 3 of 3"], "the scraper record's pictures", problems);
            await ctx.ev(`(document.querySelector(".roc-correct .roc-link").click(), true)`);
            await ctx.waitFor(`!!document.getElementById("roc-f-name-in")`, 6000, "the form in the drawer");
            await ctx.frames(3);
            await ctx.ev(FILL);
            const d = await ctx.ev(`({ height: document.getElementById("roc-f-height_cm-in").value, weight: document.getElementById("roc-f-weight-in").value, aliases: __sf.rows("Alias"), um: __sf.unmatched() })`);
            expectEqual(d.height, "170", "height (5' 7\")", problems);
            expectEqual(d.weight, "55", "weight (121 lbs)", problems);
            expectEqual(d.aliases, ["V. Lind", "vera l", "Verushka"], "aliases", problems);
            expectEqual(d.um, { text: `2 tags from ${SCRAPER_NAME} are not in your library. Add any you want as a new tag; the rest are left out.`, chips: ["Glitter", "Stage Smoke"] }, "the tags the library lacks", problems);
            if (problems.length) throw fail("from the scraper: " + problems.join("; "));

            // Add to library: the one create, the name as composed.
            await ctx.permitNew("performerCreate", "Vera Lind");
            await ctx.captured();
            await ctx.ev(`(Array.from(document.querySelectorAll(".roc-add-btn")).filter((b) => b.offsetParent).pop().click(), true)`);
            await ctx.waitFor(`/^\\/performers\\/\\d+/.test(location.pathname) || !!document.querySelector(".roc-save-err")`, 20000, "the new performer's page");
            const err = await ctx.ev(`(document.querySelector(".roc-save-err") || {}).textContent || ""`);
            if (err) throw fail(`Add to library failed: ${err}`);
            const sent = (await ctx.captured()).filter((c) => c.field === "performerCreate");
            if (sent.length !== 1) throw fail(`the guard saw ${sent.length} performerCreate`);
            const input = sent[0].variables.input;
            expectEqual(input.height_cm, 170, "height_cm sent", problems);
            expectEqual(input.weight, 55, "weight sent", problems);
            if ((input.alias_list || []).some((a) => a.toLowerCase() === "vera lind")) problems.push(`the create sent an alias equal to the name: ${JSON.stringify(input.alias_list)}`);
            if (input.image !== F.img("vera-1")) problems.push(`the create sent the picture ${String(input.image).slice(0, 80)}, not the first`);
            const newId = (await ctx.ev(`location.pathname`)).split("/")[2];
            const p = await readBack(ctx, newId);
            expectEqual(p.name, "Vera Lind", "name read back", problems);
            if (/[?&]default=true/.test(p.image_path || "")) problems.push("the picture was not stored");
            else if ((await pictureSha(ctx, p.image_path)) !== F.pics["vera-1"].sha) problems.push("the stored picture is not the first one");
            noLeaks(ctx);
            if (problems.length) throw fail("Add to library: " + problems.join("; "));
            return "stash-box and scraper records composed (first picture chosen, 170 cm, 55 kg, unknown tags listed as on the Edit page); Add to library saved it with its picture";
        } finally {
            await ctx.unpermit();
            await cleanup().catch(() => {});
        }
    },
};

export const createErrors = {
    id: "scrape/create-fill-errors",
    title: "New performer page with the same fakes: a stash-box that fails and a link no scraper reads say so in words, not in Stash's internals",
    vp: ["desktop"],
    timeout: 90000,
    async run(ctx) {
        await ctx.goto("/performers/new");
        await ctx.waitFor(`!!document.getElementById("roc-q")`, 15000, "the New performer page's search");
        await ctx.ev(NEW);
        const plate = `(() => { const p = document.querySelector(".roc-stage .roc-plate.is-error"); return p ? p.innerText.replace(/\\s+/g, " ").trim() : null; })()`;
        const STEPS = [
            { what: "the stash-box's search fails", source: BOX_NAME, q: Q.broken, want: /^Smoke Box did not answer\. .*error 503.*down for maintenance/ },
            { what: "a link no scraper reads", source: BOX_NAME, q: "https://unknown.example.test/people/vera", want: /No scraper reads links from unknown\.example\.test\b/ },
        ];
        const problems = [];
        const notes = [];
        for (const s of STEPS) {
            await newSearch(ctx, s.source, s.q);
            await ctx.waitFor(`!!${plate}`, 15000, `the error for ${s.what}`);
            const text = await ctx.ev(plate);
            if (!s.want.test(text)) problems.push(`${s.what}: the page says "${text}"`);
            else if (/[{}[\]]|\\"|Internal system error|runtime error|index out of range|\.\./.test(text)) problems.push(`${s.what}: the page shows Stash's internals or a doubled stop: "${text}"`);
            else notes.push(text);
        }
        if (problems.length) throw fail(problems.join("; "));
        const blocked = await ctx.writes();
        if (blocked.length) throw fail(`the page tried to write: ${blocked.map((w) => w.what).join(", ")}`);
        return notes.map((n) => `"${n.slice(0, 90)}"`).join(", ");
    },
};

export const createReadKeepsTyping = {
    id: "scrape/create-read-keeps-typing",
    title: "New performer page: a scraper record still being read when the author moves on to Fill in by hand does not replace what they type",
    vp: ["desktop"],
    timeout: 90000,
    async run(ctx) {
        try {
            await installFillScraper(ctx);
            await ctx.goto("/performers/new");
            await ctx.waitFor(`!!document.getElementById("roc-q")`, 15000, "the New performer page's search");
            await ctx.ev(NEW);
            await newSearch(ctx, "Smoke Fill", "Zz Smoke read race");
            const picks = await ctx.ev(`__nc.picks()`);
            const i = picks.findIndex((p) => p.startsWith(`Use ${FILL_RECORD.name}`));
            if (i < 0) throw fail(`no "${FILL_RECORD.name}" among the results ${JSON.stringify(picks)}`);
            await ctx.ev(`(document.querySelectorAll(".roc-stage .roc-pick")[${i}].click(), true)`);
            await ctx.waitFor(`/Reading Smoke Fill/.test(document.querySelector(".roc-stage").textContent)`, 4000, "the page to say it is reading the record");
            // The author does not wait: by hand, and typing.
            await ctx.ev(`(() => { const b = Array.from(document.querySelectorAll(".roc-stage button")).find((x) => /^Fill in by hand$/.test(x.textContent.trim())); if (!b) throw new Error("no Fill in by hand"); b.click(); return true; })()`);
            await ctx.waitFor(`__nc.composed() && !!document.getElementById("roc-f-details-in")`, 6000, "the page composed by hand");
            const set = (id, v) => ctx.ev(`(() => { const e = document.getElementById(${JSON.stringify(id)}); if (!e) return false; const P = e instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
              Object.getOwnPropertyDescriptor(P.prototype, "value").set.call(e, ${JSON.stringify(v)}); e.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
            await set("roc-f-name-in", "Zz Smoke typed name");
            await set("roc-f-details-in", "typed while it read");
            // Past the scraper's answer.
            await ctx.sleep(FILL_READ_MS + ctx.t(2000));
            const got = await ctx.ev(`({ composed: __nc.composed(), form: !!document.getElementById("roc-f-name-in"), record: (document.querySelector(".roc-composed") || document.body).innerText.includes(${JSON.stringify(FILL_RECORD.name)}), name: (document.getElementById("roc-f-name-in") || {}).value, details: (document.getElementById("roc-f-details-in") || {}).value,
              hair: (document.getElementById("roc-f-hair_color-in") || {}).value, reading: /Reading Smoke Fill/.test(document.body.textContent) })`);
            const problems = [];
            if (!got.composed) problems.push("the page left the draft");
            if (!got.form) problems.push(`the draft typed by hand was replaced (the form closed${got.record ? `; the page shows the record read before, "${FILL_RECORD.name}"` : ""})`);
            expectEqual(got.name, "Zz Smoke typed name", "the name typed by hand", problems);
            expectEqual(got.details, "typed while it read", "details typed by hand", problems);
            expectEqual(got.hair || "", "", "hair colour (the record's would be " + JSON.stringify(FILL_RECORD.hair_color) + ")", problems);
            if (got.reading) problems.push("the page still says it is reading");
            // Emptied again, so leaving the page does not ask.
            await set("roc-f-name-in", "");
            await set("roc-f-details-in", "");
            await ctx.frames(3);
            if (problems.length) throw fail(problems.join("; "));
            const blocked = await ctx.writes();
            if (blocked.length) throw fail(`the page tried to write: ${blocked.map((w) => w.what).join(", ")}`);
            return "the record read after Fill in by hand was dropped; the name and details typed stayed";
        } finally {
            await removeFillScraper(ctx);
        }
    },
};

export default [editByName, editByLink, editFromBox, editSame, editTags, editErrors, editUndoCancel, editPhone, createFill, createErrors, createReadKeepsTyping];
