// Refract's own performer Edit page (pages-create EditPage.tsx, opened by
// the pages bundle's PerformerRoute in place of Stash's form).
//
// The rules it must keep: the save is one performerUpdate holding the id
// and only the fields that changed; custom fields go as `partial` and
// `remove`, never `full`, so other plugins' keys survive, even one written
// while the page is open; refract_front and refract_back are never in the
// sheet or the write; Cancel sends nothing; leaving with changes asks
// first. Stash's own components (DateInput here, patched by the fake
// plugin below) are borrowed, not copied.
//
// The checks that save work on performers they make themselves on this
// run's throwaway Stash ("Zz Smoke edit ..."), and permit exactly one
// write: performerUpdate on that performer's id (ctx.permit, see
// judgePermit in lib/guard.mjs). Every other write is still refused, and
// the permitted write's variables are read back from the guard, which is
// how "only the changed fields are sent" is proved.
import fs from "node:fs";
import path from "node:path";
import { fail, JS, VIEWPORTS } from "../harness.mjs";

// The fake plugin that patches Stash's DateInput (fixtures/).
export const DATEINPUT = "refract-smoke-dateinput";

const EDIT_OPENS = "refract.performerEditOpens";
const CARD_KEYS = ["refract_front", "refract_back"];
// Card pictures as pages-cardpics stores them (any JSON text will do: the
// sheet must leave the two keys exactly as they are).
export const FRONT = JSON.stringify({ v: 1, kind: "crop", crop: [0.1, 0.05, 0.8, 0.9] });
export const BACK = JSON.stringify({ v: 1, kind: "image", src: "https://example.test/back.jpg" });
export const ENDPOINT = "https://stashbox.example.test/graphql";
// An 8x12 PNG.
export const PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAMCAIAAADkharWAAAAFklEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==";
export const PNG = "data:image/png;base64," + PNG_B64;

export const READ = `query($id: ID!) { findPerformer(id: $id) {
  name disambiguation alias_list gender birthdate death_date country ethnicity hair_color eye_color
  height_cm weight penis_length circumcised measurements fake_tits tattoos piercings career_start career_end
  urls details tags { id name } ignore_auto_tag stash_ids { endpoint stash_id } custom_fields image_path } }`;

// Page helpers for the sheet, defined again on each page as window.__oe.
export const HELP = `(() => { const R = () => document.querySelector(".refract-oe");
window.__oe = {
  q(s) { const r = R(); return r ? r.querySelector(s) : null; },
  all(s) { const r = R(); return r ? Array.from(r.querySelectorAll(s)) : []; },
  // The control a field's label points at (a date's wrapper holds Stash's input).
  input(k) { const w = document.getElementById("roc-f-" + k + "-in"); if (!w) return null; return /^(INPUT|TEXTAREA|SELECT)$/.test(w.tagName) ? w : w.querySelector("input"); },
  // A value set the way typing sets it, so React sees it.
  set(el, v) {
    const P = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(P.prototype, "value").set.call(el, v);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
    return true;
  },
  field(k, v) { const el = this.input(k); if (!el) throw new Error("no field " + k); return this.set(el, v); },
  // Leave a box; Stash's custom field editor keeps a value on blur.
  leave(el) {
    let fired = false; const on = () => { fired = true; };
    el.addEventListener("focusout", on);
    el.blur();
    el.removeEventListener("focusout", on);
    if (!fired) el.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  },
  labelled(l) { return this.q('[aria-label="' + l + '"]'); },
  setLabelled(l, v) { const el = this.labelled(l); if (!el) throw new Error("no box " + l); return this.set(el, v); },
  button(text) { return this.all("button").find((b) => b.textContent.trim() === text) || null; },
  press(text) { const b = this.button(text); if (!b) throw new Error("no button " + text); b.click(); return true; },
  pressLabelled(l) { const b = this.labelled(l); if (!b) throw new Error("no button " + l); b.click(); return true; },
  status() { const s = this.q(".roe-status"); return s ? s.textContent.trim() : null; },
  changed() { return this.all(".roc-row.is-changed").map((r) => r.dataset.field); },
  sections() { return this.all(".roe-sheet [data-section]").map((e) => e.dataset.section); },
  // Stash's react-select pickers (country, tags).
  select(k) { return document.querySelector('[aria-labelledby="roc-f-' + k + '-label"] input.react-select__input'); },
  chips(k) { return Array.from(document.querySelectorAll('[aria-labelledby="roc-f-' + k + '-label"] .react-select__multi-value')).map((x) => x.textContent.trim()); },
  single(k) { const v = document.querySelector('[aria-labelledby="roc-f-' + k + '-label"] .react-select__single-value'); return v ? v.textContent.trim() : ""; },
  focusedOption() { const o = document.querySelector(".react-select__option--is-focused"); return o ? o.textContent.trim() : null; },
  options() { return Array.from(document.querySelectorAll(".react-select__option")).map((o) => o.textContent.trim()); },
  // Stash's custom field editor.
  cfOpen() { const b = this.q(".custom-fields-input .collapse-button"); if (b && !this.q(".custom-fields-input .collapse.show")) b.click(); return true; },
  cfReady() { return !!this.q(".custom-fields-input .collapse.show .custom-fields-new"); },
  cfRow(k) { const l = this.q('.custom-fields-row label[title="' + k + '"]'); return l ? l.closest(".custom-fields-row") : null; },
  cfKeys() { return this.all(".custom-fields-row label[title]").map((l) => l.title); },
  cfSet(k, v) { const i = this.cfRow(k).querySelector("input"); i.focus(); this.set(i, v); this.leave(i); return true; },
  cfRemove(k) { this.cfRow(k).querySelector(".custom-fields-remove").click(); return true; },
  // Every box the sheet holds for custom field k: Refract's own box of
  // several lines (a value with line breaks) or a row of Stash's editor.
  cfBoxes(k) {
    const own = this.all(".roc-custom-multi").filter((r) => r.dataset.customKey === k).map((r) => r.querySelector("textarea"));
    const row = this.cfRow(k);
    return own.concat(row ? [row.querySelector("input")] : []).filter(Boolean);
  },
  cfBox(k) { return this.cfBoxes(k)[0] || null; },
  // The new row, a step at a time (cfAdd below): Stash's editor resets
  // the value box in an effect once the name is in, so a step must wait
  // for the page to draw, as a person typing would.
  cfNewName(k) { const i = this.q(".custom-fields-new input"); i.focus(); this.set(i, k); this.leave(i); return true; },
  cfNewValue(v) { const i = this.q(".custom-fields-new").querySelectorAll("input")[1]; i.focus(); this.set(i, v); this.leave(i); return true; },
  cfNewAdd() { const add = this.q(".custom-fields-add"); if (!add || add.disabled) throw new Error("the add button is off"); add.click(); return true; },
  // A picture from a file, as the file box hands one over.
  file(b64, name) {
    const bin = atob(b64); const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const dt = new DataTransfer(); dt.items.add(new File([bytes], name, { type: "image/png" }));
    const inp = this.q("input.roc-file"); inp.files = dt.files;
    inp.dispatchEvent(new Event("change", { bubbles: true })); return true;
  },
  cardText() { const c = this.q(".roe-card"); return c ? c.textContent : ""; },
}; return true; })()`;

// ── getting there ────────────────────────────────────────────────────────

export async function openProfile(ctx, id) {
    await ctx.goto(`/performers/${id}`);
    await ctx.waitFor(`(() => { ${JS.visible}; return __vis(document.querySelector(".refract-pr-edit")); })()`, 15000, "the performer page's Edit button");
    await ctx.settle();
}

// A real click (a tap on a phone) in the middle of an element.
// The point is read once the element holds still. On Android a box that
// takes focus brings up the keyboard's bar a moment later, which shrinks the
// screen and scrolls the page, so a point read straight away can miss: there
// the element must hold still for 300 ms, elsewhere for 3 frames.
export async function press(ctx, sel, what) {
    const hold = ctx.kind === "android" ? 300 : 0;
    const pt = await ctx.ev(`new Promise((res) => { const e = ${sel}; if (!e) return res(null); e.scrollIntoView({ block: "center" });
      const t0 = performance.now(); let last = "", since = 0, same = 0;
      const f = (now) => { const r = e.getBoundingClientRect(), v = window.visualViewport;
        const k = [r.left, r.top, r.width, r.height, v ? v.height : 0, v ? v.offsetTop : 0].map(Math.round).join();
        if (k !== last) { last = k; since = now; same = 0; } else same++;
        if ((same >= 3 && now - since >= ${hold}) || now - t0 > 3000) res([r.left + r.width / 2, r.top + r.height / 2]); else requestAnimationFrame(f); };
      requestAnimationFrame(f); })`);
    if (!pt) throw fail(`no ${what} to press`);
    if (ctx.vp === "phone") await ctx.page.tap(pt[0], pt[1]);
    else await ctx.page.click(pt[0], pt[1]);
}

export const OWN_EDIT = `!!document.querySelector(".refract-oe .roe-sheet [data-section]")`;
const STASH_FORM = `(() => { ${JS.visible}; return __vis(document.querySelector("form#performer-edit")); })()`;
export const PROFILE = `(() => { ${JS.visible}; return !document.querySelector(".refract-oe") && document.body.classList.contains("refract-owned-performer") && __vis(document.querySelector(".refract-pr-edit")); })()`;

// From the profile, open Refract's Edit page: "button" (a real click),
// "key" (the e key) or "quick" (the button's click(), for checks that are
// about the sheet).
async function openEdit(ctx, how = "quick") {
    if (how === "key") {
        await ctx.ev(`(document.activeElement && document.activeElement !== document.body && document.activeElement.blur(), true)`);
        await ctx.page.key("e");
    } else if (how === "button") {
        await press(ctx, `document.querySelector(".refract-pr-edit")`, "Edit button");
    } else {
        await ctx.ev(`(document.querySelector(".refract-pr-edit").click(), true)`);
    }
}

export async function editPage(ctx, how) {
    await openEdit(ctx, how);
    await ctx.waitFor(OWN_EDIT, 10000, "Refract's Edit page (.refract-oe)");
    await ctx.ev(HELP);
    await ctx.settle();
}

// Cancel on Stash's own form (its return path to Refract's profile).
async function cancelStashForm(ctx) {
    await ctx.ev(`(() => { const b = Array.from(document.querySelectorAll("form#performer-edit button")).find((x) => /^cancel$/i.test(x.textContent.trim())); if (!b) throw new Error("no Cancel on Stash's form"); b.click(); return true; })()`);
    await ctx.waitFor(PROFILE, 10000, "Refract's performer page after Stash's Cancel");
}

// ── the throwaway performers ─────────────────────────────────────────────

export async function makePerformer(ctx, what, input = {}) {
    const r = await ctx.stash.gql(`mutation($i: PerformerCreateInput!) { performerCreate(input: $i) { id } }`, {
        i: { name: `Zz Smoke edit ${what} ${Date.now()}`, ...input },
    });
    return String(r.performerCreate.id);
}

export async function dropPerformer(ctx, id) {
    if (!id) return;
    try {
        await ctx.stash.gql(`mutation($id: ID!) { performerDestroy(input: { id: $id }) }`, { id });
    } catch { /* the run's Stash is thrown away anyway */ }
}

export async function readBack(ctx, id) {
    return (await ctx.stash.gql(READ, { id })).findPerformer;
}

// Two tags of the library by name, for the tag picker.
export async function libraryTags(ctx, n = 2) {
    const r = await ctx.stash.gql(`{ findTags(filter: { per_page: 40, sort: "name", direction: ASC }) { tags { id name } } }`);
    const tags = r.findTags.tags.filter((t) => /^[A-Za-z][A-Za-z ]+$/.test(t.name));
    // A name no other tag starts with, so the picker's first option is it.
    const unique = tags.filter((t) => !tags.some((o) => o !== t && o.name.toLowerCase().startsWith(t.name.toLowerCase())));
    if (unique.length < n) throw fail(`the library has only ${unique.length} tags the picker can be typed into`);
    return unique.slice(0, n);
}

// Type into one of Stash's pickers and take the option that matches.
async function pick(ctx, k, text) {
    await ctx.ev(`(() => { const i = __oe.select(${JSON.stringify(k)}); i.focus(); __oe.set(i, ${JSON.stringify(text)}); return true; })()`);
    await ctx.waitFor(`__oe.options().includes(${JSON.stringify(text)})`, 8000, `"${text}" among the ${k} picker's options`);
    for (let i = 0; i < 8; i++) {
        if ((await ctx.ev(`__oe.focusedOption()`)) === text) break;
        await ctx.page.key("ArrowDown");
    }
    if ((await ctx.ev(`__oe.focusedOption()`)) !== text) throw fail(`could not move to "${text}" in the ${k} picker`);
    await ctx.page.key("Enter");
}

// Empty one of Stash's pickers with Backspace, as a person would.
async function emptyPicker(ctx, k) {
    for (let i = 0; i < 12; i++) {
        const left = await ctx.ev(`(() => { const i = __oe.select(${JSON.stringify(k)}); i.focus(); return ${k === "tags" ? `__oe.chips("tags").length` : `__oe.single(${JSON.stringify(k)}).length`}; })()`);
        if (!left) return;
        await ctx.page.key("Backspace");
        await ctx.sleep(60);
    }
    throw fail(`Backspace did not empty the ${k} picker`);
}

// Press a remove button until there is none, one press per frame so each
// press acts on the list as it now stands.
async function removeAll(ctx, sel, what) {
    for (let i = 0; i < 12; i++) {
        if (!(await ctx.ev(`(() => { const b = ${sel}; if (!b) return false; b.click(); return true; })()`))) return;
        await ctx.frames(2);
    }
    throw fail(`${what} is still there after 12 presses`);
}

async function cfAdd(ctx, k, v) {
    await ctx.ev(`__oe.cfNewName(${JSON.stringify(k)})`);
    await ctx.frames(2);
    await ctx.ev(`__oe.cfNewValue(${JSON.stringify(v)})`);
    await ctx.frames(2);
    await ctx.ev(`__oe.cfNewAdd()`);
    await ctx.frames(2);
}

export async function save(ctx) {
    await ctx.waitFor(`!__oe.q(".roe-save").disabled`, 4000, "Save to turn on");
    await ctx.ev(`(__oe.q(".roe-save").click(), true)`);
    await ctx.waitFor(PROFILE, 15000, "the save to finish and the profile to come back");
}

// The one permitted save since the last call: its input.
export async function savedInput(ctx, id) {
    const got = await ctx.captured();
    const mine = got.filter((c) => c.field === "performerUpdate" && c.id === String(id));
    if (mine.length !== 1) throw fail(`expected one performerUpdate for performer ${id}, the guard saw ${mine.length}`);
    if (got.length !== mine.length) throw fail(`other permitted writes went out too: ${got.map((c) => c.field + " " + c.id).join(", ")}`);
    const input = mine[0].variables && mine[0].variables.input;
    if (!input || String(input.id) !== String(id)) throw fail(`the save did not carry performer ${id} as its input`);
    return input;
}

export function sameKeys(input, want, what) {
    const got = Object.keys(input).sort();
    const exp = want.slice().sort();
    const extra = got.filter((k) => !exp.includes(k));
    const missing = exp.filter((k) => !got.includes(k));
    if (extra.length || missing.length) {
        throw fail(`${what}: the save sent ${got.join(", ")}` + (extra.length ? `; not changed but sent: ${extra.join(", ")}` : "") + (missing.length ? `; changed but not sent: ${missing.join(", ")}` : ""));
    }
}

export function noLeaks(ctx) {
    const leaks = ctx.leaks();
    if (leaks.length) throw fail(`a write reached Stash without the guard: ${leaks[0].method} ${leaks[0].url.replace(ctx.base, "")}`);
}

export const sorted = (a) => (a || []).slice().sort();
export function expectEqual(got, want, what, problems) {
    if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${what} is ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
}

export function cardPicturesKept(cf, problems) {
    if (!cf || cf.refract_front !== FRONT) problems.push(`refract_front changed (${JSON.stringify(cf && cf.refract_front).slice(0, 80)})`);
    if (!cf || cf.refract_back !== BACK) problems.push(`refract_back changed (${JSON.stringify(cf && cf.refract_back).slice(0, 80)})`);
}

// ── the checks ───────────────────────────────────────────────────────────

export const opens = {
    id: "edit/opens-refract-page",
    title: "Edit (the button and the e key) opens Refract's Edit page; with Edit opens set to Stash's form, both open Stash's form",
    vp: ["desktop"],
    async run(ctx) {
        const id = ctx.ids.performerTall;
        await openProfile(ctx, id);
        for (const how of ["button", "key"]) {
            await openEdit(ctx, how);
            await ctx.waitFor(OWN_EDIT, 10000, `Refract's Edit page after the ${how === "key" ? "e key" : "Edit button"}`);
            const s = await ctx.ev(`(() => { ${HELP}; return { form: !!document.querySelector("form#performer-edit"), owned: document.body.classList.contains("refract-owned-performer"), title: document.title, url: location.pathname }; })()`);
            if (s.form) throw fail(`Stash's form opened beside Refract's Edit page (${how})`);
            if (!s.owned) throw fail("the body lost refract-owned-performer on the Edit page");
            await ctx.ev(`(__oe.q(".roe-cancel").click(), true)`);
            await ctx.waitFor(PROFILE, 8000, "Cancel to go back to the profile");
        }
        await ctx.settings({ [EDIT_OPENS]: "stash" });
        try {
            await openProfile(ctx, id);
            for (const how of ["button", "key"]) {
                await openEdit(ctx, how);
                await ctx.waitFor(STASH_FORM, 10000, `Stash's form after the ${how === "key" ? "e key" : "Edit button"} with Edit opens set to Stash's form`);
                if (await ctx.ev(`!!document.querySelector(".refract-oe")`)) throw fail("Refract's Edit page opened although the setting says Stash's form");
                await cancelStashForm(ctx);
            }
        } finally {
            await ctx.settings({ [EDIT_OPENS]: null });
        }
        return "the button and e open Refract's page; set to Stash's form, both open Stash's form and its Cancel comes back";
    },
};

export const stashFormLink = {
    id: "edit/stash-form-link",
    title: `"Use Stash's form instead" opens Stash's form, its Cancel comes back to Refract's profile, and Edit opens Refract's page again`,
    vp: ["desktop", "phone"],
    async run(ctx) {
        await openProfile(ctx, ctx.ids.performerTall);
        await editPage(ctx);
        // The link shows once: in the foot on a desktop, in the sheet's head on a phone.
        const shown = await ctx.ev(`(() => { ${JS.visible}; return __oe.all(".roe-stash").filter((e) => __laid(e)).map((e) => e.classList.contains("roe-stash-head") ? "head" : "foot"); })()`);
        const want = ctx.vp === "phone" ? "head" : "foot";
        if (shown.length !== 1 || shown[0] !== want) throw fail(`the Stash form link shows in ${JSON.stringify(shown)}, expected the ${want} only`);
        await press(ctx, `Array.from(document.querySelectorAll(".refract-oe .roe-stash")).find((e) => e.getClientRects().length)`, "Use Stash's form instead link");
        await ctx.waitFor(STASH_FORM, 10000, "Stash's form after the link");
        if (await ctx.ev(`!!document.querySelector(".refract-oe")`)) throw fail("Refract's Edit page stayed open under Stash's form");
        await cancelStashForm(ctx);
        await editPage(ctx);
        await ctx.ev(`(__oe.q(".roe-cancel").click(), true)`);
        await ctx.waitFor(PROFILE, 8000, "Cancel to go back to the profile");
        return `the ${want} link opened Stash's form; its Cancel came back to Refract's profile and Edit opened Refract's page again`;
    },
};

export const layout = {
    id: "edit/layout",
    title: "the Edit page's layout: card column beside the sheet (sticky on a desktop, in the flow on a phone), tiles under the card, nothing overlapping",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await openProfile(ctx, ctx.ids.performerCardPics);
        await editPage(ctx);
        await ctx.waitFor(`__oe.all(".roe-cp .refract-cp-tile").length === 2`, 8000, "the two card picture tiles under the card");
        // A phone is measured at the suite's width and again at 393 px, the
        // width the layout was drawn for.
        const notes = [];
        try {
            for (const width of ctx.vp === "phone" ? [0, 393] : [0]) {
                if (width) await ctx.page.viewport(width, 852, { mobile: true });
                await ctx.ev(`(window.scrollTo(0, 0), true)`);
                await ctx.frames(width ? 6 : 3);
                const m = await ctx.ev(`(() => { ${JS.visible};
                  const r = (s) => { const e = __oe.q(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top + scrollY, r: b.right, b: b.bottom + scrollY, w: b.width, h: b.height }; };
                  const left = __oe.q(".roe-left"); const foot = __oe.q(".roe-foot"); const dock = document.querySelector(".refract-mobile-dock");
                  const fr = foot.getBoundingClientRect(); const dr = dock && __laid(dock) ? dock.getBoundingClientRect() : null;
                  // The card wrapper: a top-rated card floats a little out of it.
                  return { pos: getComputedStyle(left).position, card: r(".roe-card"), cardIn: r(".roe-card .performer-card") || r(".roe-card"), pic: r(".roe-pic"), cp: r(".roe-cp"), sheet: r(".roe-sheet"), left: r(".roe-left"),
                    docW: document.documentElement.scrollWidth, vw: innerWidth, sections: __oe.sections(), status: __oe.status(), saveOff: __oe.q(".roe-save").disabled,
                    footPos: getComputedStyle(foot).position, foot: { t: fr.top, b: fr.bottom, h: fr.height }, dockTop: dr ? dr.top : null, vh: innerHeight,
                    profileTiles: document.querySelectorAll(".refract-pr .refract-cp-tile").length };
                })()`);
                const problems = [];
                const SECTIONS = ["Identity", "Appearance", "Marks and notes", "Career", "Links", "Tags", "Stash IDs", "Custom fields"];
                expectEqual(m.sections, SECTIONS, "the sheet's sections", problems);
                if (m.status !== "No changes yet" || !m.saveOff) problems.push(`a fresh sheet says "${m.status}" with Save ${m.saveOff ? "off" : "on"}`);
                if (m.docW > m.vw + 1) problems.push(`the page scrolls sideways (${m.docW} px wide in a ${m.vw} px window)`);
                if (m.profileTiles) problems.push("the profile's own tiles are still drawn under the Edit page");
                const over = (a, b) => a && b && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
                if (m.cp && m.card && m.cp.t < m.card.b - 1) problems.push("the tiles are not under the card");
                if (ctx.vp === "desktop") {
                    if (m.pos !== "sticky") problems.push(`the card column is ${m.pos}, not sticky`);
                    if (!(m.left.r <= m.sheet.l + 1)) problems.push("the card column is not beside the sheet");
                    if (m.footPos !== "sticky") problems.push(`the foot is ${m.footPos}, not sticky`);
                } else {
                    if (m.pos === "sticky" || m.pos === "fixed") problems.push(`the card column is ${m.pos} on a phone`);
                    const parts = { card: m.card, picture: m.pic, tiles: m.cp, sheet: m.sheet };
                    const names = Object.keys(parts);
                    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
                        if (over(parts[names[i]], parts[names[j]])) problems.push(`the ${names[i]} overlaps the ${names[j]}`);
                    }
                    if (m.cardIn && (m.cardIn.l < -1 || m.cardIn.r > m.vw + 1)) problems.push(`the card runs off the screen (${Math.round(m.cardIn.l)} to ${Math.round(m.cardIn.r)})`);
                    if (m.footPos !== "fixed") problems.push(`the foot is ${m.footPos}, not fixed`);
                    if (m.foot.h > 80) problems.push(`the foot is ${Math.round(m.foot.h)} px high, more than one row`);
                    if (m.dockTop != null && m.foot.b > m.dockTop + 1) problems.push("the foot sits over the dock");
                    if (m.foot.b > m.vh + 1) problems.push("the foot is below the screen");
                }
                if (problems.length) throw fail((width ? `at ${width} px: ` : "") + problems.join("; "));
                notes.push(ctx.vp === "desktop"
                    ? `sticky card column ${Math.round(m.left.w)} px beside the sheet, tiles under the card, ${m.sections.length} sections in order, Save off`
                    : `card ${Math.round(m.cardIn.w)} px in a ${m.vw} px screen`);
            }
        } finally {
            if (ctx.vp === "phone") { await ctx.page.viewport(VIEWPORTS.phone.w, VIEWPORTS.phone.h, { mobile: true }); await ctx.frames(3); }
        }
        return ctx.vp === "desktop" ? notes[0] : `card column in the flow, nothing overlaps, foot fixed above the dock; ${notes.join(", ")}`;
    },
};

// The card holds still as an owned page draws it: full height from its
// first frame, so nothing under it moves. Every card in a list skips
// rendering while off screen (03_cards.css, content-visibility: auto) and
// is laid out at a 200px-high placeholder until its first render; the
// Edit page's card kept that placeholder for one frame and then grew by
// about 300px on a phone, taking the picture strip and the tiles with it.
// (The card's picture cannot move it: its box has a fixed shape before it
// loads, measured with the picture held back.)
//
// A recorder reads the card's height, and on the Edit page the tiles'
// place (once they are drawn: a frame where they have no size yet is not
// a move), at every frame from the first one that has the card, and stops
// itself 30 frames after the page is complete.
function recordCard(below) {
    return `(() => { window.__hold = { rows: [], done: false, quiet: 0 };
      const tick = () => { const h = window.__hold; if (h.done) return;
        const c = document.querySelector(".refract-oc-host .roc-card");
        if (c) { const b = ${below ? `document.querySelector(${JSON.stringify(below)})` : "null"};
          const br = b ? b.getBoundingClientRect() : null;
          const row = [Math.round(c.getBoundingClientRect().height), br && br.height > 0 ? Math.round(br.top + scrollY) : null];
          h.rows.push(row);
          const img = c.querySelector("img");
          if (img && img.complete && (!${JSON.stringify(below)} || row[1] != null)) h.quiet++;
          if (h.quiet >= 30) h.done = true; }
        requestAnimationFrame(tick); };
      requestAnimationFrame(tick); return true; })()`;
}

function judgeHold(rows, what, problems) {
    if (!rows.length) { problems.push(`${what}: the recorder saw no card`); return null; }
    const last = rows[rows.length - 1];
    const heights = [...new Set(rows.map((r) => r[0]))];
    if (heights.length > 1) problems.push(`${what}: the card was ${heights.join(" then ")} px high`);
    const tops = [...new Set(rows.map((r) => r[1]).filter((t) => t != null))];
    if (tops.length > 1) problems.push(`${what}: the tiles moved from ${tops.join(" to ")} px`);
    return last[0];
}

export const cardHolds = {
    id: "edit/card-holds-still",
    title: "the card on the Edit and New performer pages is its full height from its first frame, so nothing under it moves",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const problems = [];
        const notes = [];
        try {
            if (ctx.vp === "phone") await ctx.page.viewport(393, 852, { mobile: true });
            await openProfile(ctx, ctx.ids.performerCardPics);
            await ctx.ev(recordCard(".refract-oe .roe-cp"));
            await ctx.ev(`(document.querySelector(".refract-pr-edit").click(), true)`);
            await ctx.waitFor(`window.__hold.done`, 10000, "the Edit page's card and tiles drawn, and 30 frames more");
            let rows = await ctx.ev(`window.__hold.rows`);
            const h = judgeHold(rows, "Edit", problems);
            notes.push(`Edit ${h} px over ${rows.length} frames`);
            await ctx.ev(HELP);
            await ctx.ev(`(__oe.q(".roe-cancel").click(), true)`);
            await ctx.waitFor(PROFILE, 8000, "Cancel to go back to the profile");

            await ctx.goto("/performers/new");
            await ctx.waitFor(`!!document.getElementById("roc-q")`, 15000, "the New performer page's search field");
            await ctx.ev(recordCard(null));
            await ctx.ev(`(() => { const q = document.getElementById("roc-q"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(q, "Zz Smoke hold"); q.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
            await ctx.frames(2);
            await ctx.ev(`(() => { const b = Array.from(document.querySelectorAll(".roc-stage button")).find((x) => /^Fill in by hand$/.test(x.textContent.trim())); if (!b) throw new Error("no Fill in by hand"); b.click(); return true; })()`);
            await ctx.waitFor(`window.__hold.done`, 10000, "the New page's card drawn, and 30 frames more");
            rows = await ctx.ev(`window.__hold.rows`);
            const n = judgeHold(rows, "New", problems);
            notes.push(`New ${n} px over ${rows.length} frames`);
            // The name taken out again, so the draft is empty and leaving
            // the page does not ask.
            await ctx.ev(`(() => { const i = document.getElementById("roc-f-name-in"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
            await ctx.frames(3);
        } finally {
            if (ctx.vp === "phone") { await ctx.page.viewport(VIEWPORTS.phone.w, VIEWPORTS.phone.h, { mobile: true }); await ctx.frames(3); }
        }
        if (problems.length) throw fail(problems.join("; "));
        return `the card holds its height from the first frame (${notes.join(", ")})${ctx.vp === "phone" ? " at 393 px" : ""}`;
    },
};

export const dateInputPatch = {
    id: "edit/borrowed-dateinput-patched",
    title: "a plugin's patch to Stash's DateInput shows on Refract's Edit page (each date field carries the fake plugin's marker)",
    vp: ["desktop"],
    async run(ctx) {
        await openProfile(ctx, ctx.ids.performerTall);
        await editPage(ctx);
        const m = await ctx.ev(`["birthdate", "death_date", "career_start", "career_end"].map((k) => { const w = document.getElementById("roc-f-" + k + "-in"); return { k, marked: !!w && !!w.querySelector("[data-smoke-dateinput]"), input: !!w && !!w.querySelector("input") }; })`);
        const missing = m.filter((x) => !x.marked).map((x) => x.k);
        if (missing.length) throw fail(`no DateInput patch marker beside ${missing.join(", ")}: Refract drew its own date box instead of Stash's`);
        const plain = m.filter((x) => !x.input).map((x) => x.k);
        if (plain.length) throw fail(`no date box in ${plain.join(", ")}`);
        return "all four date fields are Stash's DateInput with the fake plugin's patch";
    },
};

export const cancelSendsNothing = {
    id: "edit/cancel-sends-nothing",
    title: "changes then Cancel send nothing; leaving with changes asks first (Back to, a link, a reload)",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const id = ctx.ids.performerTall;
        const before = await readBack(ctx, id);
        await openProfile(ctx, id);
        await editPage(ctx);
        await ctx.ev(`(() => { __oe.field("name", "Zz Smoke cancelled name"); __oe.field("details", "Never saved."); __oe.field("gender", "${before.gender === "MALE" ? "FEMALE" : "MALE"}"); return true; })()`);
        await ctx.waitFor(`__oe.status() === "3 changes"`, 4000, `"3 changes" in the foot`);
        await ctx.waitFor(`__oe.cardText().includes("Zz Smoke cancelled name")`, 4000, "the card to show the new name");
        // Every leave but Cancel asks first; the answer here is "stay".
        await ctx.ev(`(window.__asked = [], window.confirm = (m) => { window.__asked.push(String(m)); return false; }, true)`);
        await ctx.ev(`(__oe.q(".roe-back").click(), true)`);
        await ctx.ev(`(() => { const top = document.getElementById("refract-topbar"); const a = (top && top.shadowRoot && top.shadowRoot.querySelector('a[href="/scenes"]'))
            || document.querySelector('.refract-mobile-dock a[data-href="/scenes"]') || document.querySelector('a[href="/scenes"]');
            if (!a) throw new Error("no link to /scenes"); a.click(); return true; })()`);
        await ctx.frames(3);
        const st = await ctx.ev(`(() => { const e = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(e);
          return { asked: window.__asked, still: !!document.querySelector(".refract-oe"), path: location.pathname, unload: e.defaultPrevented }; })()`);
        const problems = [];
        if (!st.still || !/^\/performers\//.test(st.path)) problems.push(`the page left to ${st.path} without waiting for an answer`);
        if (st.asked.length !== 2) problems.push(`asked ${st.asked.length} time(s) for Back to and a link, not 2`);
        else if (!st.asked.every((m) => /Leave without saving/.test(m))) problems.push(`the question was "${st.asked[0]}"`);
        if (!st.unload) problems.push("a reload or closed tab would not ask (beforeunload not held)");
        if (problems.length) throw fail(problems.join("; "));
        await ctx.ev(`(__oe.q(".roe-cancel").click(), true)`);
        await ctx.waitFor(PROFILE, 8000, "Cancel to go back to the profile");
        const asked = await ctx.ev(`(window.__asked || []).length`);
        if (asked !== 2) throw fail("Cancel asked before leaving");
        const blocked = await ctx.writes();
        if (blocked.length) throw fail(`Cancel tried to write: ${blocked.map((w) => w.what).join(", ")}`);
        noLeaks(ctx);
        const after = await readBack(ctx, id);
        if (JSON.stringify(after) !== JSON.stringify(before)) throw fail("the performer changed although nothing was saved");
        return "three changes showed on the card; Back to and a link asked and stayed, a reload would ask; Cancel left with no write and the performer is as it was";
    },
};

export const saveEveryField = {
    id: "edit/save-every-field",
    title: "every field set through the sheet is saved and reads back, and clearing every field clears it",
    vp: ["desktop"],
    timeout: 180000,
    async run(ctx) {
        const [t1, t2] = await libraryTags(ctx, 2);
        let id = null;
        try {
            id = await makePerformer(ctx, "every field", {
                stash_ids: [{ endpoint: ENDPOINT, stash_id: "seed-1" }],
                custom_fields: { smoke_note: "first", refract_front: FRONT, refract_back: BACK },
            });
            await openProfile(ctx, id);
            await ctx.permit("performerUpdate", id);
            await ctx.captured();
            await editPage(ctx);
            const name = `Zz Smoke edit saved ${Date.now()}`;
            const W = {
                name, disambiguation: "smoke", gender: "FEMALE", birthdate: "1990-04-02", death_date: "2030-05-06",
                ethnicity: "Mixed", hair_color: "Auburn", eye_color: "Green", height_cm: "171", weight: "58", penis_length: "12.5",
                circumcised: "CUT", measurements: "34C-26-36", fake_tits: "Natural", tattoos: "Rose on the left arm", piercings: "Navel",
                details: "Line one.\nLine two.", career_start: "2012-01-01", career_end: "2020-06-30",
            };
            await ctx.ev(`(() => { const w = ${JSON.stringify(W)}; for (const k in w) __oe.field(k, w[k]); return true; })()`);
            await ctx.ev(`(() => { __oe.setLabelled("Alias 1", "Smoke Alias"); __oe.press("Add an alias"); return true; })()`);
            await ctx.ev(`(__oe.setLabelled("Alias 2", "Second Alias"), true)`);
            await ctx.ev(`(() => { __oe.setLabelled("Link 1", "https://example.test/one"); __oe.press("Add a link"); return true; })()`);
            await ctx.ev(`(__oe.setLabelled("Link 2", "https://example.test/two"), true)`);
            await ctx.ev(`(__oe.setLabelled("Stash ID 1", "seed-2"), true)`);
            await ctx.ev(`(__oe.input("ignore_auto_tag").click(), true)`);
            await pick(ctx, "country", "France");
            await pick(ctx, "tags", t1.name);
            await pick(ctx, "tags", t2.name);
            await ctx.ev(`__oe.cfOpen()`);
            await ctx.waitFor(`__oe.cfReady()`, 4000, "Stash's custom field editor to open");
            const keys = await ctx.ev(`__oe.cfKeys()`);
            if (keys.some((k) => CARD_KEYS.includes(k))) throw fail(`the sheet lists ${keys.filter((k) => CARD_KEYS.includes(k)).join(", ")}`);
            await ctx.ev(`__oe.cfSet("smoke_note", "second")`);
            await ctx.ev(`(() => { __oe.pressLabelled("Add a picture from a link or a file"); return true; })()`);
            await ctx.waitFor(`!!document.getElementById("roc-add-url")`, 3000, "the picture link box");
            await ctx.ev(`(() => { __oe.set(document.getElementById("roc-add-url"), ${JSON.stringify(PNG)}); __oe.press("Use link"); return true; })()`);
            const ALL = ["name", "disambiguation", "alias_list", "gender", "birthdate", "death_date", "country", "ethnicity", "hair_color", "eye_color",
                "height_cm", "weight", "penis_length", "circumcised", "measurements", "fake_tits", "tattoos", "piercings", "career_start", "career_end",
                "urls", "details", "tags", "ignore_auto_tag", "stash_ids", "custom_fields"];
            await ctx.waitFor(`__oe.status() === "${ALL.length + 1} changes"`, 5000, `"${ALL.length + 1} changes" in the foot`).catch(async () => {
                throw fail(`the foot says "${await ctx.ev(`__oe.status()`)}" with ${JSON.stringify(await ctx.ev(`__oe.changed()`))} marked`);
            });
            await save(ctx);
            const sent = await savedInput(ctx, id);
            sameKeys(sent, ["id", ...ALL.filter((k) => k !== "tags"), "tag_ids", "image"], "setting every field");
            if (sent.custom_fields.full || sent.custom_fields.remove) throw fail(`custom fields went as ${JSON.stringify(sent.custom_fields)}`);
            let p = await readBack(ctx, id);
            const problems = [];
            for (const k of ["name", "disambiguation", "gender", "birthdate", "death_date", "ethnicity", "hair_color", "eye_color", "circumcised",
                "measurements", "fake_tits", "tattoos", "piercings", "details", "career_start", "career_end"]) expectEqual(p[k], W[k], k, problems);
            expectEqual(p.height_cm, 171, "height_cm", problems);
            expectEqual(p.weight, 58, "weight", problems);
            expectEqual(p.penis_length, 12.5, "penis_length", problems);
            expectEqual(p.country, "FR", "country", problems);
            expectEqual(sorted(p.alias_list), ["Second Alias", "Smoke Alias"], "alias_list", problems);
            expectEqual(p.urls, ["https://example.test/one", "https://example.test/two"], "urls", problems);
            expectEqual(sorted(p.tags.map((t) => String(t.id))), sorted([String(t1.id), String(t2.id)]), "tags", problems);
            expectEqual(p.ignore_auto_tag, true, "ignore_auto_tag", problems);
            expectEqual(p.stash_ids, [{ endpoint: ENDPOINT, stash_id: "seed-2" }], "stash_ids", problems);
            expectEqual(p.custom_fields.smoke_note, "second", "custom_fields.smoke_note", problems);
            cardPicturesKept(p.custom_fields, problems);
            if (/[?&]default=true/.test(p.image_path || "")) problems.push("the picture was not stored");
            if (problems.length) throw fail("after setting every field: " + problems.join("; "));

            // Now clear every field the sheet can clear (a name is required).
            await editPage(ctx);
            const opened = await ctx.ev(`({ name: __oe.input("name").value, aliases: [1, 2, 3].map((i) => __oe.labelled("Alias " + i)).filter(Boolean).map((e) => e.value) })`);
            if (opened.name !== name || JSON.stringify(sorted(opened.aliases)) !== JSON.stringify(["Second Alias", "Smoke Alias"])) throw fail(`the sheet reopened without the saved values (${JSON.stringify(opened)})`);
            const CLEAR = ["disambiguation", "gender", "birthdate", "death_date", "ethnicity", "hair_color", "eye_color", "height_cm", "weight", "penis_length",
                "circumcised", "measurements", "fake_tits", "tattoos", "piercings", "details", "career_start", "career_end"];
            await ctx.ev(`(() => { for (const k of ${JSON.stringify(CLEAR)}) __oe.field(k, ""); return true; })()`);
            for (const l of ["Remove alias 1", "Remove link 1", "Remove stash ID 1"]) await removeAll(ctx, `__oe.labelled(${JSON.stringify(l)})`, l);
            await ctx.ev(`(__oe.input("ignore_auto_tag").click(), true)`);
            await emptyPicker(ctx, "country");
            await emptyPicker(ctx, "tags");
            await ctx.ev(`__oe.cfOpen()`);
            await ctx.waitFor(`__oe.cfReady()`, 4000, "Stash's custom field editor to open");
            await removeAll(ctx, `(__oe.cfRow(__oe.cfKeys()[0]) || { querySelector: () => null }).querySelector(".custom-fields-remove")`, "a custom field's remove button");
            await ctx.ev(`(__oe.q(".roc-faces-none").click(), true)`);
            const CLEARED = [...CLEAR, "alias_list", "urls", "stash_ids", "ignore_auto_tag", "country", "tags", "custom_fields"];
            await ctx.waitFor(`__oe.status() === "${CLEARED.length + 1} changes"`, 5000, `"${CLEARED.length + 1} changes" in the foot`).catch(async () => {
                throw fail(`clearing: the foot says "${await ctx.ev(`__oe.status()`)}" with ${JSON.stringify(await ctx.ev(`__oe.changed()`))} marked`);
            });
            await save(ctx);
            const cleared = await savedInput(ctx, id);
            sameKeys(cleared, ["id", ...CLEARED.filter((k) => k !== "tags"), "tag_ids", "image"], "clearing every field");
            expectEqual(cleared.custom_fields, { remove: ["smoke_note"] }, "the cleared custom fields write", problems);
            expectEqual(cleared.image, null, "the cleared picture", problems);
            p = await readBack(ctx, id);
            for (const k of ["disambiguation", "ethnicity", "hair_color", "eye_color", "measurements", "fake_tits", "tattoos", "piercings", "details"]) {
                if (p[k]) problems.push(`${k} is still "${p[k]}"`);
            }
            for (const k of ["gender", "birthdate", "death_date", "height_cm", "weight", "penis_length", "circumcised", "career_start", "career_end"]) {
                if (p[k] !== null) problems.push(`${k} is still ${JSON.stringify(p[k])}`);
            }
            if (p.country) problems.push(`country is still ${p.country}`);
            for (const k of ["alias_list", "urls", "tags", "stash_ids"]) if ((p[k] || []).length) problems.push(`${k} still holds ${JSON.stringify(p[k])}`);
            if (p.ignore_auto_tag) problems.push("ignore_auto_tag is still on");
            expectEqual(Object.keys(p.custom_fields || {}).sort(), CARD_KEYS.slice().sort(), "the custom fields left", problems);
            cardPicturesKept(p.custom_fields, problems);
            if (!/[?&]default=true/.test(p.image_path || "")) problems.push("the picture was not removed");
            expectEqual(p.name, name, "name", problems);
            if (problems.length) throw fail("after clearing every field: " + problems.join("; "));
            noLeaks(ctx);
            return `${ALL.length} fields and the picture saved and read back, then ${CLEARED.length} fields and the picture cleared; refract_front and refract_back untouched`;
        } finally {
            await ctx.unpermit();
            await dropPerformer(ctx, id);
        }
    },
};

export const onlyChanged = {
    id: "edit/only-changed-fields-sent",
    title: "the save holds the id and only the changed fields (a picture from a file among them); the rest is not sent and stays",
    vp: ["desktop"],
    async run(ctx) {
        const [t1, t2] = await libraryTags(ctx, 2);
        let id = null;
        try {
            id = await makePerformer(ctx, "only changed", {
                disambiguation: "kept", alias_list: ["Kept Alias"], gender: "FEMALE", birthdate: "1991-02-03", country: "GB",
                ethnicity: "Mixed", hair_color: "Black", eye_color: "Brown", height_cm: 165, weight: 52, measurements: "32B-24-34",
                tattoos: "None", piercings: "Ears", career_start: "2015-01-01", urls: ["https://example.test/kept"], details: "Before.",
                tag_ids: [String(t1.id)], stash_ids: [{ endpoint: ENDPOINT, stash_id: "kept-1" }],
                custom_fields: { otherplugin_key: "kept", refract_front: FRONT, refract_back: BACK },
            });
            const before = await readBack(ctx, id);
            await openProfile(ctx, id);
            await ctx.permit("performerUpdate", id);
            await ctx.captured();
            await editPage(ctx);
            await ctx.ev(`(__oe.field("details", "After."), true)`);
            await pick(ctx, "tags", t2.name);
            await ctx.ev(`(() => { __oe.pressLabelled("Add a picture from a link or a file"); return true; })()`);
            await ctx.waitFor(`!!__oe.q("input.roc-file")`, 3000, "the picture file box");
            await ctx.ev(`__oe.file(${JSON.stringify(PNG_B64)}, "smoke.png")`);
            await ctx.waitFor(`__oe.status() === "3 changes"`, 5000, `"3 changes" in the foot`).catch(async () => {
                throw fail(`the foot says "${await ctx.ev(`__oe.status()`)}" with ${JSON.stringify(await ctx.ev(`__oe.changed()`))} marked`);
            });
            await save(ctx);
            const sent = await savedInput(ctx, id);
            sameKeys(sent, ["id", "details", "tag_ids", "image"], "one text field, one tag and a picture");
            const problems = [];
            expectEqual(sorted(sent.tag_ids.map(String)), sorted([String(t1.id), String(t2.id)]), "the tag_ids sent", problems);
            if (!/^data:image\/png;base64,/.test(sent.image || "")) problems.push(`the picture went as ${String(sent.image).slice(0, 40)}, not the file's data`);
            const after = await readBack(ctx, id);
            for (const k of Object.keys(before)) {
                if (k === "details" || k === "tags" || k === "image_path") continue;
                if (JSON.stringify(after[k]) !== JSON.stringify(before[k])) problems.push(`${k} changed from ${JSON.stringify(before[k])} to ${JSON.stringify(after[k])}`);
            }
            expectEqual(after.details, "After.", "details", problems);
            if (/[?&]default=true/.test(after.image_path || "")) problems.push("the picture from the file was not stored");
            if (problems.length) throw fail(problems.join("; "));
            noLeaks(ctx);
            return `sent ${Object.keys(sent).join(", ")} and nothing else; every other field reads back as it was`;
        } finally {
            await ctx.unpermit();
            await dropPerformer(ctx, id);
        }
    },
};

export const customSurvive = {
    id: "edit/custom-fields-survive",
    title: "other plugins' custom fields (one written while the page is open) and the card pictures survive a save; adding, changing and deleting a custom field goes as partial and remove, never full",
    vp: ["desktop"],
    timeout: 150000,
    async run(ctx) {
        let id = null;
        try {
            id = await makePerformer(ctx, "custom fields", {
                custom_fields: { otherplugin_key: "kept", edit_me: "old", drop_me: "bye", refract_front: FRONT, refract_back: BACK },
            });
            await openProfile(ctx, id);
            await ctx.permit("performerUpdate", id);
            await ctx.captured();
            await editPage(ctx);
            // Another plugin writes while the page is open.
            await ctx.stash.gql(`mutation($i: PerformerUpdateInput!) { performerUpdate(input: $i) { id } }`, {
                i: { id, custom_fields: { partial: { otherplugin_late: "written while open" } } },
            });
            await ctx.ev(`(__oe.field("tattoos", "A star"), true)`);
            await ctx.waitFor(`__oe.status() === "1 change"`, 4000, `"1 change" in the foot`);
            await save(ctx);
            const first = await savedInput(ctx, id);
            sameKeys(first, ["id", "tattoos"], "one field changed");
            const problems = [];
            let p = await readBack(ctx, id);
            expectEqual(p.tattoos, "A star", "tattoos", problems);
            expectEqual(p.custom_fields.otherplugin_key, "kept", "otherplugin_key", problems);
            expectEqual(p.custom_fields.otherplugin_late, "written while open", "otherplugin_late (written while the page was open)", problems);
            cardPicturesKept(p.custom_fields, problems);
            if (problems.length) throw fail("after saving one field: " + problems.join("; "));

            // Add, change and delete through Stash's editor in the sheet.
            await editPage(ctx);
            await ctx.ev(`__oe.cfOpen()`);
            await ctx.waitFor(`__oe.cfReady()`, 4000, "Stash's custom field editor to open");
            const keys = await ctx.ev(`__oe.cfKeys()`);
            expectEqual(keys.slice().sort(), ["drop_me", "edit_me", "otherplugin_key", "otherplugin_late"], "the keys the sheet lists", problems);
            if (problems.length) throw fail(problems.join("; "));
            await ctx.ev(`__oe.cfSet("edit_me", "new")`);
            await ctx.ev(`__oe.cfRemove("drop_me")`);
            await cfAdd(ctx, "added_key", "added");
            await ctx.waitFor(`__oe.status() === "3 changes"`, 4000, `"3 changes" in the foot`).catch(async () => {
                throw fail(`the foot says "${await ctx.ev(`__oe.status()`)}"; the editor holds ${JSON.stringify(await ctx.ev(`__oe.cfKeys()`))}`);
            });
            await save(ctx);
            const second = await savedInput(ctx, id);
            sameKeys(second, ["id", "custom_fields"], "custom fields changed");
            expectEqual(second.custom_fields, { partial: { added_key: "added", edit_me: "new" }, remove: ["drop_me"] }, "the custom fields write", problems);
            p = await readBack(ctx, id);
            const cf = p.custom_fields || {};
            expectEqual(Object.keys(cf).sort(), ["added_key", "edit_me", "otherplugin_key", "otherplugin_late", "refract_back", "refract_front"], "the custom field keys", problems);
            expectEqual(cf.edit_me, "new", "edit_me", problems);
            expectEqual(cf.added_key, "added", "added_key", problems);
            expectEqual(cf.otherplugin_key, "kept", "otherplugin_key", problems);
            expectEqual(cf.otherplugin_late, "written while open", "otherplugin_late", problems);
            cardPicturesKept(cf, problems);
            if (problems.length) throw fail("after the custom field edits: " + problems.join("; "));
            noLeaks(ctx);
            return "a save of one field sent only it; both foreign keys and the card pictures survived; add, change and delete went as partial and remove, no full";
        } finally {
            await ctx.unpermit();
            await dropPerformer(ctx, id);
        }
    },
};

export const unsendableKey = {
    id: "edit/custom-key-proto-refused",
    title: "a custom field called __proto__, which Stash's request code drops, is refused with a message rather than saved as nothing",
    vp: ["desktop"],
    async run(ctx) {
        let id = null;
        try {
            id = await makePerformer(ctx, "proto key");
            await openProfile(ctx, id);
            await editPage(ctx);
            await ctx.permit("performerUpdate", id);
            await ctx.captured();
            await ctx.ev(`__oe.cfOpen()`);
            await ctx.waitFor(`__oe.cfReady()`, 4000, "Stash's custom field editor to open");
            await cfAdd(ctx, "__proto__", "lost");
            await ctx.waitFor(`!__oe.q(".roe-save").disabled`, 4000, "Save to turn on");
            await ctx.ev(`(__oe.q(".roe-save").click(), true)`);
            await ctx.sleep(1500);
            const s = await ctx.ev(`(() => { const e = document.getElementById("roc-f-custom_fields-err"); return { open: !!document.querySelector(".refract-oe .roe-sheet"), msg: e ? e.textContent : null }; })()`);
            const sent = await ctx.captured();
            if (sent.length) throw fail(`Save sent ${sent.length} write(s) for a key Stash drops: ${JSON.stringify(sent.map((c) => c.variables && c.variables.input))}`);
            if (!s.open) throw fail("the Edit page closed as if it had saved");
            if (!/__proto__/.test(s.msg || "")) throw fail(`no message under the custom fields names the key (got ${JSON.stringify(s.msg)})`);
            await ctx.ev(`(window.confirm = () => true, __oe.q(".roe-cancel").click(), true)`);
            await ctx.waitFor(PROFILE, 8000, "Cancel to go back to the profile");
            return "Save stayed on the page, sent nothing and said why";
        } finally {
            await ctx.unpermit();
            await dropPerformer(ctx, id);
        }
    },
};

// A performer scraper in the run's throwaway Stash: a name search answers
// one hit, and reading it takes FILL_READ_MS and answers FILL_RECORD, so a
// check can type while the page waits for it.
export const FILL_READ_MS = 2500;
export const FILL_RECORD = { name: "Fill Result Name", hair_color: "Fill hair", eye_color: "Fill eyes", ethnicity: "Fill ethnicity" };
const FILL_SCRIPT = `let s = ""; process.stdin.on("data", (d) => (s += d)); process.stdin.on("end", () => {
  if (process.argv[2] === "name") { process.stdout.write(JSON.stringify([{ name: ${JSON.stringify(FILL_RECORD.name)} }])); return; }
  setTimeout(() => process.stdout.write(${JSON.stringify(JSON.stringify(FILL_RECORD))}), ${FILL_READ_MS});
});`;

export async function installFillScraper(ctx) {
    const dir = path.join(ctx.stash.dir, "scrapers");
    const script = path.join(dir, "smoke-fill.cjs");
    fs.writeFileSync(script, FILL_SCRIPT);
    const run = (arg) => `    action: script\n    script:\n      - ${JSON.stringify(process.execPath)}\n      - ${JSON.stringify(script)}\n      - ${arg}\n`;
    fs.writeFileSync(path.join(dir, "smoke-fill.yml"), `name: Smoke Fill\nperformerByName:\n${run("name")}performerByFragment:\n${run("fragment")}`);
    await ctx.stash.gql(`mutation { reloadScrapers }`);
}

export async function removeFillScraper(ctx) {
    for (const f of ["smoke-fill.yml", "smoke-fill.cjs"]) fs.rmSync(path.join(ctx.stash.dir, "scrapers", f), { force: true });
    try {
        await ctx.stash.gql(`mutation { reloadScrapers }`);
    } catch { /* the run's Stash is thrown away anyway */ }
}

export const fillKeepsTyping = {
    id: "edit/fill-keeps-typing",
    title: "filling from a scraper keeps what was typed while it read, and Undo the fill takes back only the fill",
    vp: ["desktop"],
    timeout: 90000,
    async run(ctx) {
        let id = null;
        try {
            await installFillScraper(ctx);
            id = await makePerformer(ctx, "fill", { hair_color: "Stored hair" });
            const stored = await readBack(ctx, id);
            await openProfile(ctx, id);
            await editPage(ctx);
            await ctx.ev(`(__oe.q(".roe-fill-btn").click(), true)`);
            await ctx.waitFor(`(() => { const s = document.querySelector(".roe-fill select"); return !!s && Array.from(s.options).some((o) => o.textContent === "Smoke Fill"); })()`, 8000, "the Smoke Fill scraper in the fill panel's sources");
            await ctx.ev(`(() => { const s = document.querySelector(".roe-fill select"); const o = Array.from(s.options).find((x) => x.textContent === "Smoke Fill");
              Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, o.value); s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
            await ctx.frames(2);
            await ctx.ev(`(Array.from(document.querySelectorAll(".roe-fill button")).find((b) => b.textContent.trim() === "Search").click(), true)`);
            await ctx.waitFor(`!!document.querySelector(".roe-fill-hit")`, 10000, "the scraper's hit");
            await ctx.ev(`(document.querySelector(".roe-fill-hit").click(), true)`);
            // The scraper is reading; the author goes on typing meanwhile.
            await ctx.waitFor(`/^Reading /.test((document.querySelector(".roe-fill-out") || {}).textContent || "")`, 4000, "the fill panel to say it is reading");
            await ctx.ev(`(__oe.field("details", "typed while it read"), true)`);
            await ctx.waitFor(`!!document.querySelector(".roe-filled")`, FILL_READ_MS + 8000, "the filled panel");
            const problems = [];
            const val = (k) => ctx.ev(`__oe.input(${JSON.stringify(k)}).value`);
            expectEqual(await val("details"), "typed while it read", "details typed while the scraper read", problems);
            expectEqual(await val("eye_color"), FILL_RECORD.eye_color, "eye color from the fill", problems);
            if (problems.length) throw fail("after the fill: " + problems.join("; "));
            // After the fill: one of its fields corrected, another field typed.
            await ctx.ev(`(__oe.field("hair_color", "Corrected hair"), true)`);
            await ctx.ev(`(__oe.field("piercings", "typed after the fill"), true)`);
            await ctx.frames(2);
            await ctx.ev(`(Array.from(document.querySelectorAll(".roe-filled button")).find((b) => b.textContent.trim() === "Undo the fill").click(), true)`);
            await ctx.frames(3);
            expectEqual(await val("details"), "typed while it read", "details (typed while it read) after Undo the fill", problems);
            expectEqual(await val("piercings"), "typed after the fill", "piercings (typed after the fill) after Undo the fill", problems);
            expectEqual(await val("hair_color"), "Corrected hair", "hair color (the fill's, corrected by hand) after Undo the fill", problems);
            expectEqual(await val("eye_color"), "", "eye color (the fill's alone) after Undo the fill", problems);
            expectEqual(await val("ethnicity"), "", "ethnicity (the fill's alone) after Undo the fill", problems);
            expectEqual(await val("name"), stored.name, "name (the fill's alone) after Undo the fill", problems);
            if (problems.length) throw fail(problems.join("; "));
            await ctx.ev(`(window.confirm = () => true, __oe.q(".roe-cancel").click(), true)`);
            await ctx.waitFor(PROFILE, 8000, "Cancel to go back to the profile");
            noLeaks(ctx);
            return "typing during the read survived the fill; Undo the fill took back only the fields the fill set and nobody touched since";
        } finally {
            await dropPerformer(ctx, id);
            await removeFillScraper(ctx);
        }
    },
};

// Hold every performerUpdate the page sends until window.__smokeRelease().
const HOLD_SAVES = `(() => { const of = window.fetch; window.__smokeHeld = 0; let go; const gate = new Promise((r) => (go = r));
  window.__smokeRelease = () => go();
  window.fetch = function (input, init) {
    const b = init && init.body; const t = typeof b === "string" ? b : (b && b.get ? String(b.get("operations")) : "");
    if (!/performerUpdate/.test(t)) return of.apply(this, arguments);
    window.__smokeHeld++; const self = this, args = arguments; return gate.then(() => of.apply(self, args));
  }; return true; })()`;

// The browser's own Back and Forward, which leave a page without a click
// the page can refuse (the router's Prompt asks instead). In-app moves
// between two performers are a pushState plus the popstate the router
// listens for, as a link from one to the other would be.
const MOVE_TO = (p) => `(history.pushState(null, "", ${JSON.stringify(p)}), window.dispatchEvent(new PopStateEvent("popstate", { state: null })), true)`;

export const lateSave = {
    id: "edit/late-save-stays-put",
    title: "a save still running when the page is left does not close the next Edit page, and Back to waits for it",
    vp: ["desktop"],
    timeout: 120000,
    async run(ctx) {
        let a = null, b = null;
        try {
            a = await makePerformer(ctx, "late save a");
            b = await makePerformer(ctx, "late save b");
            const nameB = (await readBack(ctx, b)).name;
            // B first, so it is in Stash's cache and coming back to it
            // keeps the same performer page (no loading screen between).
            await openProfile(ctx, b);
            await ctx.ev(MOVE_TO(`/performers/${a}`));
            await ctx.waitFor(`location.pathname.startsWith("/performers/${a}") && ${PROFILE}`, 15000, "performer A's profile");
            await ctx.settle();
            await ctx.permit("performerUpdate", a);
            await ctx.captured();
            await editPage(ctx);
            await ctx.ev(`(__oe.field("details", "Saved late."), true)`);
            await ctx.ev(HOLD_SAVES);
            await ctx.ev(`(__oe.q(".roe-save").click(), true)`);
            await ctx.waitFor(`window.__smokeHeld === 1`, 4000, "the save to go out (and be held)");
            const problems = [];
            const backOff = await ctx.ev(`__oe.q(".roe-back").disabled`);
            if (!backOff) problems.push("Back to stayed on while the save ran (Cancel and the Stash links are off)");
            // The browser's Back, answered "leave".
            await ctx.ev(`(window.confirm = () => true, history.back(), true)`);
            await ctx.waitFor(`location.pathname.startsWith("/performers/${b}") && ${PROFILE}`, 8000, "performer B's profile after Back");
            await editPage(ctx);
            await ctx.waitFor(`document.querySelector(".refract-oe").textContent.includes(${JSON.stringify(nameB)})`, 4000, "B's Edit page");
            await ctx.ev(`(__oe.field("hair_color", "Typed on B"), true)`);
            await ctx.waitFor(`__oe.status() === "1 change"`, 4000, `"1 change" on B's page`);
            await ctx.ev(`(window.__smokeRelease(), true)`);
            await ctx.sleep(1200);
            const end = await ctx.ev(`(() => { const r = document.querySelector(".refract-oe"); return { open: !!r && r.textContent.includes(${JSON.stringify(nameB)}),
                hair: r && __oe.input("hair_color") ? __oe.input("hair_color").value : null, path: location.pathname }; })()`);
            if (!end.open) problems.push(`A's save, ending, closed B's Edit page and dropped what was typed there (now on ${end.path})`);
            else if (end.hair !== "Typed on B") problems.push(`B's typing is gone (hair colour reads ${JSON.stringify(end.hair)})`);
            const sent = await savedInput(ctx, a);
            sameKeys(sent, ["id", "details"], "A's save");
            if ((await readBack(ctx, a)).details !== "Saved late.") problems.push("A's save did not land");
            if (problems.length) throw fail(problems.join("; "));
            await ctx.ev(`(__oe.q(".roe-cancel").click(), true)`);
            await ctx.waitFor(PROFILE, 8000, "Cancel on B");
            noLeaks(ctx);
            return "Back to was off while A saved; after the browser's Back to B and typing there, A's save landed and B's page stayed open with its typing";
        } finally {
            await ctx.unpermit();
            await dropPerformer(ctx, a);
            await dropPerformer(ctx, b);
        }
    },
};

export const multilineMarks = {
    id: "edit/multiline-marks-kept",
    title: "tattoos and piercings keep their lines when edited (Stash's form writes them as several lines)",
    vp: ["desktop"],
    timeout: 120000,
    async run(ctx) {
        let id = null;
        try {
            const TAT = "Rose on the left arm\nStar on the right ankle";
            const PIE = "Ears\nNavel";
            id = await makePerformer(ctx, "multiline marks", { tattoos: TAT, piercings: PIE });
            await openProfile(ctx, id);
            await ctx.permit("performerUpdate", id);
            await ctx.captured();
            await editPage(ctx);
            const problems = [];
            const shown = await ctx.ev(`({ t: __oe.input("tattoos").value, p: __oe.input("piercings").value })`);
            if (shown.t !== TAT) problems.push(`Tattoos shows ${JSON.stringify(shown.t)}, not its two lines`);
            if (shown.p !== PIE) problems.push(`Piercings shows ${JSON.stringify(shown.p)}, not its two lines`);
            // Typing at the end of each box, from what the box holds.
            await ctx.ev(`(() => { for (const k of ["tattoos", "piercings"]) { const i = __oe.input(k); i.focus(); __oe.set(i, i.value + " (new)"); } return true; })()`);
            await save(ctx);
            const sent = await savedInput(ctx, id);
            sameKeys(sent, ["id", "tattoos", "piercings"], "a save of the two boxes");
            const back = await readBack(ctx, id);
            expectEqual(back.tattoos, TAT + " (new)", "tattoos after the save", problems);
            expectEqual(back.piercings, PIE + " (new)", "piercings after the save", problems);
            if (problems.length) throw fail(problems.join("; "));
            noLeaks(ctx);
            return "both boxes showed their two lines; typing at the end and saving kept every line";
        } finally {
            await ctx.unpermit();
            await dropPerformer(ctx, id);
        }
    },
};

// stashScribe keeps a review of several paragraphs in a custom field.
// Stash's custom field editor is one line a value, and a one-line box
// drops line breaks: typing one letter there wrote the review back as one
// long line (found on the real library, 6 breaks to 0).
const REVIEW = "First paragraph of the review.\nIts second line.\n\nA new paragraph.\n- one point\n- another point\nThe last line.";
const breaks = (v) => (String(v).match(/\n/g) || []).length;

export const customMultiline = {
    id: "edit/custom-multiline-kept",
    title: "a custom field of several lines (stashScribe's review) keeps every line break: left alone through a save, and edited in a box of several lines",
    vp: ["desktop"],
    timeout: 150000,
    async run(ctx) {
        let id = null;
        try {
            id = await makePerformer(ctx, "multiline custom", {
                custom_fields: { stashScribe_review: REVIEW, plain_key: "plain", refract_front: FRONT, refract_back: BACK },
            });
            await openProfile(ctx, id);
            await ctx.permit("performerUpdate", id);
            await ctx.captured();
            const problems = [];
            // A save of another field leaves the review byte for byte.
            await editPage(ctx);
            await ctx.ev(`(__oe.field("tattoos", "A star"), true)`);
            await save(ctx);
            sameKeys(await savedInput(ctx, id), ["id", "tattoos"], "a save of one other field");
            let p = await readBack(ctx, id);
            expectEqual(p.custom_fields.stashScribe_review, REVIEW, "the review after a save of another field", problems);
            if (problems.length) throw fail(problems.join("; "));

            // The review shows once, in a box of several lines with every break.
            await editPage(ctx);
            await ctx.ev(`__oe.cfOpen()`);
            await ctx.waitFor(`__oe.cfReady()`, 4000, "Stash's custom field editor to open");
            const box = await ctx.ev(`(() => { const bs = __oe.cfBoxes("stashScribe_review"); const b = bs[0];
              return { n: bs.length, tag: b ? b.tagName.toLowerCase() : null, value: b ? b.value : null, cls: b ? b.className : "", stash: __oe.cfKeys() }; })()`);
            if (box.n !== 1) throw fail(`the sheet has ${box.n} boxes for stashScribe_review, not one`);
            if (box.tag !== "textarea") problems.push(`stashScribe_review is in a one-line ${box.tag}, which drops line breaks`);
            if (!/\bform-control\b/.test(box.cls)) problems.push(`the review's box is not dressed like Tattoos and Piercings (class "${box.cls}")`);
            if (box.value !== REVIEW) problems.push(`the review's box shows ${breaks(box.value)} of its ${breaks(REVIEW)} line breaks`);
            expectEqual(box.stash, ["plain_key"], "the keys Stash's editor lists", problems);

            // A new field named after the review is refused, as Stash
            // refuses a name it lists itself, and the review stays.
            await ctx.ev(`__oe.cfNewName("stashScribe_review")`);
            await ctx.frames(2);
            const clash = await ctx.ev(`({ said: (__oe.q(".custom-fields-input") || {}).textContent || "", value: __oe.cfBox("stashScribe_review").value, status: __oe.status() })`);
            if (!/already a field called stashScribe_review/.test(clash.said)) problems.push("a new field named stashScribe_review was not refused");
            if (clash.value !== REVIEW) problems.push("naming a new field stashScribe_review changed the review's box");
            if (clash.status !== "No changes yet") problems.push(`naming a new field after the review counts as "${clash.status}"`);
            await ctx.ev(`__oe.cfNewName("")`);
            await ctx.frames(2);
            if (await ctx.ev(`/already a field called/.test((__oe.q(".custom-fields-input") || {}).textContent || "")`)) problems.push("the refusal stayed after the new name was cleared");

            // One letter typed at the end, as a person would.
            await ctx.ev(`(() => { const b = __oe.cfBox("stashScribe_review"); b.focus(); __oe.set(b, b.value + "!"); __oe.leave(b); return true; })()`);
            await ctx.waitFor(`__oe.status() === "1 change"`, 4000, `"1 change" in the foot`).catch(async () => {
                problems.push(`the foot says "${await ctx.ev(`__oe.status()`)}" after one letter in the review`);
            });
            await save(ctx);
            const sent = await savedInput(ctx, id);
            sameKeys(sent, ["id", "custom_fields"], "a save of the review");
            expectEqual(sent.custom_fields, { partial: { stashScribe_review: REVIEW + "!" } }, "the custom fields write", problems);
            p = await readBack(ctx, id);
            const back = p.custom_fields.stashScribe_review;
            if (back !== REVIEW + "!") problems.push(`the review reads back with ${breaks(back)} of its ${breaks(REVIEW)} line breaks: ${JSON.stringify(back).slice(0, 120)}`);
            expectEqual(p.custom_fields.plain_key, "plain", "plain_key", problems);
            cardPicturesKept(p.custom_fields, problems);
            if (problems.length) throw fail(problems.join("; "));
            noLeaks(ctx);
            return `a save of another field left the review byte for byte; the review showed once in a box of several lines, and one letter typed there saved with all ${breaks(REVIEW)} line breaks, as partial`;
        } finally {
            await ctx.unpermit();
            await dropPerformer(ctx, id);
        }
    },
};

// Every control in the sheet with the name a screen reader reads out: its
// row's label (or its own words for a button), never a placeholder.
const NAMELESS = `(() => {
  const text = (id) => { const x = document.getElementById(id); return x ? x.textContent.trim() : ""; };
  const name = (el) => {
    const lb = el.getAttribute("aria-labelledby");
    if (lb) { const t = lb.split(/\\s+/).map(text).join(" ").trim(); if (t) return t; }
    const al = el.getAttribute("aria-label"); if (al && al.trim()) return al.trim();
    if (el.labels && el.labels.length) { const t = Array.from(el.labels).map((l) => l.textContent.trim()).join(" ").trim(); if (t) return t; }
    if (el.tagName === "BUTTON" && el.textContent.trim()) return el.textContent.trim();
    if (el.title && el.title.trim()) return el.title.trim();
    return "";
  };
  const sheet = document.querySelector(".refract-oe .roe-sheet");
  const els = Array.from(sheet.querySelectorAll("input, select, textarea, button"))
    .filter((e) => e.type !== "hidden" && e.type !== "file" && e.getClientRects().length && !e.closest("[aria-hidden=true]"));
  const row = (e) => { const r = e.closest("[data-field]"); return r ? r.dataset.field : "?"; };
  return { count: els.length, nameless: els.filter((e) => !name(e)).map((e) => row(e) + " " + e.tagName.toLowerCase() + (e.placeholder ? ' (placeholder "' + e.placeholder + '")' : "")),
    dates: ["birthdate", "death_date", "career_start", "career_end"].map((k) => { const i = __oe.input(k); return [k, i ? name(i) : null]; }) };
})()`;

export const namesForReaders = {
    id: "edit/names-for-readers",
    title: "every control in the sheet has a name from its label, and a refused date says so to a screen reader",
    vp: ["desktop"],
    timeout: 120000,
    async run(ctx) {
        let id = null;
        try {
            const [t1] = await libraryTags(ctx, 1);
            id = await makePerformer(ctx, "names", {
                alias_list: ["One"], urls: ["https://example.test/one"], tag_ids: [t1.id], country: "FR",
                stash_ids: [{ endpoint: ENDPOINT, stash_id: "names-1" }],
            });
            await openProfile(ctx, id);
            await editPage(ctx);
            const problems = [];
            const got = await ctx.ev(NAMELESS);
            if (got.nameless.length) problems.push(`${got.nameless.length} of ${got.count} controls have no name: ${got.nameless.join(", ")}`);
            const want = { birthdate: "Birthdate", death_date: "Death date", career_start: "Career start", career_end: "Career end" };
            for (const [k, n] of got.dates) if (n !== want[k]) problems.push(`the ${k} box is named ${JSON.stringify(n)}, not "${want[k]}"`);
            // A refused date: the box is marked invalid and points at the message.
            await ctx.ev(`(__oe.field("birthdate", "1990-1"), true)`);
            await ctx.waitFor(`!__oe.q(".roe-save").disabled`, 4000, "Save to turn on");
            await ctx.ev(`(__oe.q(".roe-save").click(), true)`);
            await ctx.waitFor(`!!document.getElementById("roc-f-birthdate-err")`, 4000, "the birthdate message");
            const bad = await ctx.ev(`(() => { const i = __oe.input("birthdate"); const d = (i.getAttribute("aria-describedby") || "").split(/\\s+/).map((x) => document.getElementById(x)).filter(Boolean);
              return { invalid: i.getAttribute("aria-invalid"), said: d.map((x) => x.textContent.trim()).join(" ") }; })()`);
            if (bad.invalid !== "true") problems.push(`a refused birthdate box is not marked invalid (aria-invalid ${JSON.stringify(bad.invalid)})`);
            if (!/a year and month/.test(bad.said)) problems.push(`a refused birthdate box does not point at its message (reads ${JSON.stringify(bad.said)})`);
            if (problems.length) throw fail(problems.join("; "));
            if ((await ctx.writes()).length) throw fail("a refused date still tried to write");
            await ctx.ev(`(window.confirm = () => true, __oe.q(".roe-cancel").click(), true)`);
            await ctx.waitFor(PROFILE, 8000, "Cancel");
            return `${got.count} controls named, the four date boxes by their labels; a refused date is marked invalid and points at its message`;
        } finally {
            await dropPerformer(ctx, id);
        }
    },
};

const UPDATE = `mutation($i: PerformerUpdateInput!) { performerUpdate(input: $i) { id } }`;
const OTHER_BOX = "https://other-box.example.test/graphql";

export const opensFresh = {
    id: "edit/opens-fresh",
    title: "Edit opens with the performer as stored now: values changed over GraphQL after the profile loaded show on the sheet",
    vp: ["desktop"],
    async run(ctx) {
        let id = null;
        try {
            id = await makePerformer(ctx, "fresh", { details: "Old details.", hair_color: "Old hair", alias_list: ["Smoke old alias"] });
            await openProfile(ctx, id);
            // Changed elsewhere after the profile loaded its copy.
            await ctx.stash.gql(UPDATE, { i: { id, details: "Details from elsewhere.", hair_color: "Hair from elsewhere", alias_list: ["Smoke old alias", "Smoke alias from elsewhere"] } });
            await editPage(ctx);
            const got = await ctx.ev(`({ details: __oe.input("details").value, hair: __oe.input("hair_color").value,
              aliases: [1, 2, 3].map((i) => __oe.labelled("Alias " + i)).filter(Boolean).map((e) => e.value), status: __oe.status() })`);
            const problems = [];
            expectEqual(got.details, "Details from elsewhere.", "details on the sheet", problems);
            expectEqual(got.hair, "Hair from elsewhere", "hair colour on the sheet", problems);
            // Stash keeps aliases in alphabetical order.
            expectEqual(sorted(got.aliases), sorted(["Smoke old alias", "Smoke alias from elsewhere"]), "aliases on the sheet", problems);
            expectEqual(got.status, "No changes yet", "the foot", problems);
            await ctx.ev(`(__oe.q(".roe-cancel").click(), true)`);
            await ctx.waitFor(PROFILE, 8000, "Cancel to go back to the profile");
            const blocked = await ctx.writes();
            if (blocked.length) problems.push(`Cancel tried to write: ${blocked.map((w) => w.what).join(", ")}`);
            if (problems.length) throw fail(problems.join("; "));
            return "details, hair colour and a new alias written after the profile loaded all showed on the sheet, with no changes counted";
        } finally {
            await dropPerformer(ctx, id);
        }
    },
};

export const listsKeepOutside = {
    id: "edit/lists-keep-outside-changes",
    title: "an alias, a link, a tag and a stash ID added over GraphQL while the Edit page is open survive a save that renames and adds others",
    vp: ["desktop"],
    timeout: 90000,
    async run(ctx) {
        let id = null;
        try {
            const [t1, t2, t3] = await libraryTags(ctx, 3);
            id = await makePerformer(ctx, "lists", {
                alias_list: ["Smoke first alias", "Smoke second alias"],
                urls: ["https://example.test/first", "https://example.test/second"],
                tag_ids: [t1.id],
                stash_ids: [{ endpoint: ENDPOINT, stash_id: "smoke-mine" }],
            });
            await ctx.permit("performerUpdate", id);
            await openProfile(ctx, id);
            await editPage(ctx);
            // Meanwhile, elsewhere: one more of each.
            await ctx.stash.gql(UPDATE, { i: {
                id,
                alias_list: ["Smoke first alias", "Smoke second alias", "Smoke alias from elsewhere"],
                urls: ["https://example.test/first", "https://example.test/second", "https://elsewhere.test/added"],
                tag_ids: [t1.id, t2.id],
                stash_ids: [{ endpoint: ENDPOINT, stash_id: "smoke-mine" }, { endpoint: OTHER_BOX, stash_id: "smoke-theirs" }],
            } });
            // On the page: a rename of another alias and another link, a
            // tag added, a stash ID changed.
            await ctx.ev(`(() => { __oe.setLabelled("Alias 2", "Smoke second alias renamed"); __oe.setLabelled("Link 1", "https://example.test/first-renamed"); __oe.setLabelled("Stash ID 1", "smoke-mine-2"); return true; })()`);
            await pick(ctx, "tags", t3.name);
            await ctx.waitFor(`__oe.status() === "4 changes"`, 4000, `"4 changes" in the foot`);
            await ctx.captured();
            await save(ctx);
            const input = await savedInput(ctx, id);
            sameKeys(input, ["id", "alias_list", "urls", "tag_ids", "stash_ids"], "the lists");
            const p = await readBack(ctx, id);
            const problems = [];
            expectEqual(sorted(p.alias_list), sorted(["Smoke first alias", "Smoke second alias renamed", "Smoke alias from elsewhere"]), "aliases read back", problems);
            expectEqual(sorted(p.urls), sorted(["https://example.test/first-renamed", "https://example.test/second", "https://elsewhere.test/added"]), "links read back", problems);
            expectEqual(sorted(p.tags.map((t) => t.name)), sorted([t1.name, t2.name, t3.name]), "tags read back", problems);
            expectEqual(sorted(p.stash_ids.map((x) => x.endpoint + " " + x.stash_id)), sorted([`${ENDPOINT} smoke-mine-2`, `${OTHER_BOX} smoke-theirs`]), "stash IDs read back", problems);
            noLeaks(ctx);
            if (problems.length) throw fail(problems.join("; "));
            return "the alias, link, tag and stash ID added elsewhere survived; the rename, the new tag and the changed stash ID saved";
        } finally {
            await ctx.unpermit();
            await dropPerformer(ctx, id);
        }
    },
};

// What the page asks Stash for, by operation, from here on: window.__ops,
// each { op, q (the query, one line), v (variables) }. Wraps fetch on top
// of the guard, as HOLD_SAVES does.
export const RECORD_OPS = `(() => { if (window.__ops) return true; window.__ops = []; const of = window.fetch;
  window.fetch = function (input, init) {
    try { const b = init && init.body; const t = typeof b === "string" ? b : (b && b.get ? String(b.get("operations")) : "");
      if (t) for (const o of [].concat(JSON.parse(t))) window.__ops.push({ op: o.operationName || null, q: String(o.query || "").replace(/\\s+/g, " ").slice(0, 600), v: o.variables || null });
    } catch (e) { /* not GraphQL */ }
    return of.apply(this, arguments);
  }; return true; })()`;

// The heavy reads the default picture used to cost, among recorded
// operations and console lines: Apollo's warning that a partial
// configuration replaced Stash's cached one (in a production build, a
// go.apollo.dev link carrying message 15 and "configuration"), Stash
// fetching its whole configuration again after that, and a list of every
// performer (per_page -1, or more than a page of 100).
export function heavyReads(ops, logs) {
    const out = [];
    const warned = logs.map((l) => { try { return decodeURIComponent(l.text); } catch { return l.text; } })
        .find((t) => /Cache data may be lost when replacing the configuration field/.test(t) || /go\.apollo\.dev\/c\/err[^]*"message":15[^]*"configuration"/.test(t));
    if (warned) out.push(`Apollo warned that Stash's cached configuration was replaced (${warned.slice(0, 90)})`);
    const again = ops.filter((o) => o.op === "Configuration").length;
    if (again) out.push(`Stash fetched its whole configuration again (Configuration x${again})`);
    for (const o of ops) {
        if (!/\bfindPerformers\b/.test(o.q)) continue;
        const inQ = /per_page:\s*(-?\d+)/.exec(o.q);
        const f = o.v && (o.v.filter || o.v.f);
        const n = inQ ? Number(inQ[1]) : f && typeof f.per_page === "number" ? f.per_page : null;
        if (n === -1 || (n !== null && n > 100)) out.push(`${o.op || "a query"} asked for ${n === -1 ? "every performer" : n + " performers at once"}`);
    }
    return out;
}

// Stash's rule for a performer's default picture (internal/api/images.go):
// FNV-64a of the name, mod 30 (or mod 6 for male and transgender male).
function stashSlot(name, gender) {
    let h = 0xcbf29ce484222325n;
    for (const b of Buffer.from(name, "utf8")) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn;
    const male = gender === "MALE" || gender === "TRANSGENDER_MALE";
    return (male ? "m" : "f") + String(h % (male ? 6n : 30n));
}

// The card's picture, and whether its bytes are the ones Stash serves as
// another performer's default picture.
const CARD_SRC = (card) => `Array.from(document.querySelectorAll(${JSON.stringify(card + " img")})).map((i) => i.getAttribute("src") || "").find((s) => /image\\?default=true|^data:image\\/svg/.test(s)) || null`;
const SAME_BYTES = (a, b) => `(async () => { const h = async (u) => { const r = await fetch(u, { credentials: "same-origin" }); const x = new Uint8Array(await r.arrayBuffer()); let k = 0; for (let i = 0; i < x.length; i++) k = (k * 31 + x[i]) | 0; return x.length + ":" + k; };
  return (await h(${JSON.stringify(a)})) === (await h(${JSON.stringify(b)})); })()`;

export const defaultFaceLight = {
    id: "edit/default-face-light",
    title: "the default picture on the Edit and New performer pages is Stash's, leaves Stash's cached configuration alone and never reads every performer",
    vp: ["desktop"],
    timeout: 90000,
    async run(ctx) {
        const made = [];
        try {
            // Three names on one of Stash's pictures: two performers that
            // share it (so the page can check the rule), and a third name
            // that is typed, which must borrow the picture from one of them.
            const tag = String(Date.now());
            const bySlot = {};
            let three = null;
            for (let i = 0; !three && i < 5000; i++) {
                const n = `Zz Smoke face ${tag} ${i}`;
                const k = stashSlot(n, null);
                (bySlot[k] = bySlot[k] || []).push(n);
                if (bySlot[k].length === 3) three = bySlot[k];
            }
            for (const n of three.slice(0, 2)) made.push(String((await ctx.stash.gql(`mutation($i: PerformerCreateInput!) { performerCreate(input: $i) { id } }`, { i: { name: n } })).performerCreate.id));
            const typed = three[2];
            const pair = made.slice();
            const id = await makePerformer(ctx, "no picture");
            made.push(id);
            const problems = [];
            const borrowed = async (card, where) => {
                await ctx.waitFor(`(() => { const s = ${CARD_SRC(card)}; return /\\/performer\\/\\d+\\/image\\?default=true$/.test(s || "") && !s.endsWith("/performer/${id}/image?default=true"); })()`, 8000, `${where}: the picture for the typed name`).catch(() => {});
                const src = await ctx.ev(CARD_SRC(card));
                const m = /\/performer\/(\d+)\/image\?default=true$/.exec(src || "");
                if (!m) return problems.push(`${where}: the card shows ${src ? src.slice(0, 50) : "no picture"}, not Stash's default picture for "${typed}"`);
                const who = await readBack(ctx, m[1]);
                if (stashSlot(who.name, who.gender) !== stashSlot(typed, null)) problems.push(`${where}: the card borrows ${who.name}'s picture, which is not the one Stash gives "${typed}"`);
                else if (!(await ctx.ev(SAME_BYTES(src, `/performer/${pair[0]}/image?default=true`)))) problems.push(`${where}: the borrowed picture's bytes differ from Stash's for that name`);
            };

            // The Edit page of a performer with no picture: its own default
            // picture, with nothing read.
            await openProfile(ctx, id);
            await ctx.ev(RECORD_OPS);
            let from = ctx.logs().length;
            await editPage(ctx);
            const own = `/performer/${id}/image?default=true`;
            await ctx.waitFor(`(${CARD_SRC(".roe-card")} || "").endsWith(${JSON.stringify(own)})`, 6000, "the performer's own default picture on the card").catch(() => {});
            await ctx.sleep(ctx.t(1500));
            let ops = await ctx.ev(`window.__ops`);
            const src = await ctx.ev(CARD_SRC(".roe-card"));
            if (!(src || "").endsWith(own)) problems.push(`the card does not show the performer's own default picture (${(src || "none").slice(0, 60)})`);
            for (const h of heavyReads(ops, ctx.logs().slice(from))) problems.push(`opening Edit: ${h}`);
            const looked = ops.filter((o) => /^Refract(CreateDefaults|DefaultFaces|SfwMode)/.test(o.op || "")).map((o) => o.op);
            if (looked.length) problems.push(`opening Edit looked a default picture up although Stash serves the performer's own (${looked.join(", ")})`);

            // A new name: the picture for it is looked up a page at a time.
            await ctx.ev(`(__oe.field("name", ${JSON.stringify(typed)}), true)`);
            await borrowed(".roe-card", "Edit page");
            ops = await ctx.ev(`window.__ops`);
            for (const h of heavyReads(ops, ctx.logs().slice(from))) problems.push(`after a new name: ${h}`);
            await ctx.ev(`(__oe.q(".roe-cancel").click(), true)`);
            await ctx.waitFor(PROFILE, 8000, "Cancel to go back to the profile");

            // The New performer page, by hand with the same name.
            await ctx.goto("/performers/new");
            await ctx.waitFor(`!!document.getElementById("roc-q")`, 15000, "the New performer page's search field");
            await ctx.ev(RECORD_OPS);
            from = ctx.logs().length;
            await ctx.ev(`(() => { const q = document.getElementById("roc-q"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(q, ${JSON.stringify(typed)}); q.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
            await ctx.frames(2);
            await ctx.ev(`(() => { const b = Array.from(document.querySelectorAll(".roc-stage button")).find((x) => /^Fill in by hand$/.test(x.textContent.trim())); if (!b) throw new Error("no Fill in by hand"); b.click(); return true; })()`);
            await ctx.waitFor(`!!document.querySelector(".roc-composed")`, 8000, "the page composed by hand");
            await borrowed(".roc-composed", "New performer page");
            await ctx.sleep(ctx.t(1000));
            ops = await ctx.ev(`window.__ops`);
            for (const h of heavyReads(ops, ctx.logs().slice(from))) problems.push(`New performer page: ${h}`);
            const pages = ops.filter((o) => /^RefractDefaultFaces/.test(o.op || "")).length;
            if (!pages) problems.push("the New performer page read no page of performers (the recorder may be blind)");
            // The name taken out again, so the draft is empty and leaving
            // the page does not ask.
            await ctx.ev(`(() => { const i = document.getElementById("roc-f-name-in"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
            await ctx.frames(3);
            if (problems.length) throw fail(problems.join("; "));
            return `Edit shows the performer's own default picture with nothing read; a new name borrows Stash's picture for it, on Edit and on the New page (${pages} page${pages === 1 ? "" : "s"} of 100 read); no configuration replaced or refetched`;
        } finally {
            for (const m of made) await dropPerformer(ctx, m);
        }
    },
};

export default [opens, opensFresh, defaultFaceLight, stashFormLink, layout, cardHolds, dateInputPatch, cancelSendsNothing, saveEveryField, onlyChanged, customSurvive, listsKeepOutside, customMultiline, lateSave, multilineMarks, namesForReaders, unsendableKey, fillKeepsTyping];
