/*
   The draft this page builds, and the two translations at its edges:
   a scraped record into a draft (the way Stash's own
   updatePerformerEditStateFromScraper reads one), and a draft into the
   PerformerCreateInput Stash's server takes.

   The page owns this state outright. That is the point of an owned create
   page: Stash's form commits a scraped record into formik the moment it is
   picked and cannot be reset, so a wrong pick used to cost a reload. Here a
   pick is a value in React state; picking another replaces it.
*/

export interface StashIdValue {
    endpoint: string;
    stash_id: string;
    updated_at?: string;
}

export interface TagValue {
    id: string;
    name: string;
}

export interface Draft {
    name: string;
    disambiguation: string;
    alias_list: string[];
    gender: string;
    birthdate: string;
    death_date: string;
    country: string;
    ethnicity: string;
    hair_color: string;
    eye_color: string;
    height_cm: string;
    weight: string;
    penis_length: string;
    circumcised: string;
    measurements: string;
    fake_tits: string;
    tattoos: string;
    piercings: string;
    career_start: string;
    career_end: string;
    urls: string[];
    details: string;
    tags: TagValue[];
    ignore_auto_tag: boolean;
    stash_ids: StashIdValue[];
    custom_fields: Record<string, unknown>;
}

export type FieldKey = keyof Draft;

export function emptyDraft(name = ""): Draft {
    return {
        name,
        disambiguation: "",
        alias_list: [],
        gender: "",
        birthdate: "",
        death_date: "",
        country: "",
        ethnicity: "",
        hair_color: "",
        eye_color: "",
        height_cm: "",
        weight: "",
        penis_length: "",
        circumcised: "",
        measurements: "",
        fake_tits: "",
        tattoos: "",
        piercings: "",
        career_start: "",
        career_end: "",
        urls: [],
        details: "",
        tags: [],
        ignore_auto_tag: false,
        stash_ids: [],
        custom_fields: {},
    };
}

/* A scraped performer as Stash's ScrapedPerformerData fragment carries it. */
export interface ScrapedTag {
    stored_id?: string | null;
    name: string;
}

export interface Scraped {
    stored_id?: string | null;
    name?: string | null;
    disambiguation?: string | null;
    gender?: string | null;
    urls?: string[] | null;
    birthdate?: string | null;
    ethnicity?: string | null;
    country?: string | null;
    eye_color?: string | null;
    height?: string | null;
    measurements?: string | null;
    fake_tits?: string | null;
    penis_length?: string | null;
    circumcised?: string | null;
    career_start?: string | null;
    career_end?: string | null;
    tattoos?: string | null;
    piercings?: string | null;
    aliases?: string | null;
    tags?: ScrapedTag[] | null;
    images?: string[] | null;
    details?: string | null;
    death_date?: string | null;
    hair_color?: string | null;
    weight?: string | null;
    remote_site_id?: string | null;
}

/* Stash matches a scraped tag to the library ignoring capitals and keeps
   the scraper's spelling ("night" for the library's "Night"). The sheet
   shows the library's name, as Stash's own form does: data.ts looks the
   matched ids up and lays the names over the record here. A tag the
   lookup missed keeps the scraped name; it is still the right tag. */
export function storedTagIds(recs: Scraped[]): string[] {
    const out: string[] = [];
    for (const r of recs) for (const t of (r && r.tags) || []) {
        const id = t && t.stored_id ? String(t.stored_id) : "";
        if (id && out.indexOf(id) < 0) out.push(id);
    }
    return out;
}

export function withLibraryTagNames(rec: Scraped, names: Record<string, string>): Scraped {
    if (!rec || !rec.tags || !rec.tags.length) return rec;
    return {
        ...rec,
        tags: rec.tags.map((t) => {
            const n = t && t.stored_id ? names[String(t.stored_id)] : undefined;
            return n ? { ...t, name: n } : t;
        }),
    };
}

/* Where a record came from. A stash-box answers a search with full
   records; a site scraper answers with names and needs a second read for
   the record itself (Stash's PerformerScrapeModal does the same). A link
   is one record read straight off a URL. */
export type Source =
    | { kind: "box"; endpoint: string; name: string; index: number }
    | { kind: "scraper"; id: string; name: string }
    | { kind: "link"; name: string };

export function sourceKey(s: Source | null): string {
    if (!s) return "";
    if (s.kind === "box") return "box:" + s.endpoint;
    if (s.kind === "scraper") return "scraper:" + s.id;
    return "link";
}

export const GENDERS: Array<[string, string]> = [
    ["FEMALE", "Female"],
    ["MALE", "Male"],
    ["TRANSGENDER_FEMALE", "Transgender female"],
    ["TRANSGENDER_MALE", "Transgender male"],
    ["INTERSEX", "Intersex"],
    ["NON_BINARY", "Non-binary"],
];

export const CIRCUMCISED: Array<[string, string]> = [
    ["CUT", "Cut"],
    ["UNCUT", "Uncut"],
];

/* Stash reads a scraped gender as an enum value first, then as a label,
   case-insensitively (translateScrapedGender). Same here, with spaces and
   hyphens folded so "Transgender Female" and "non-binary" both land. */
function toEnum(value: string | null | undefined, table: Array<[string, string]>): string {
    if (!value) return "";
    const norm = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
    for (const [v, label] of table) {
        if (norm === v) return v;
        if (label.toUpperCase().replace(/[\s-]+/g, "_") === norm) return v;
    }
    return "";
}

export function enumLabel(value: string, table: Array<[string, string]>): string {
    for (const [v, label] of table) if (v === value) return label;
    return value;
}

function str(v: string | null | undefined): string {
    return v ? String(v) : "";
}

function intString(v: string | null | undefined): string {
    if (!v) return "";
    const n = parseInt(v, 10);
    return Number.isFinite(n) && n > 0 ? String(n) : "";
}

/* A scraper sends height and weight as text, often with its unit
   ("5' 7\"", "1.70 m", "121 lbs", "8 st 9 lb"); Stash keeps them in cm
   and kg. A unit is read where there is one, metric first when a record
   gives both; a bare number is taken as cm or kg, as before. */
function num(v: string): number {
    return parseFloat(v.replace(",", "."));
}

function positive(n: number): string {
    const r = Math.round(n);
    return Number.isFinite(r) && r > 0 ? String(r) : "";
}

export function heightCm(v: string | null | undefined): string {
    const t = String(v == null ? "" : v).toLowerCase();
    let m = t.match(/(\d+(?:[.,]\d+)?)\s*cm\b/);
    if (m) return positive(num(m[1]));
    m = t.match(/(\d(?:[.,]\d+)?)\s*m\b/);
    if (m) return positive(num(m[1]) * 100);
    m = t.match(/(\d+)\s*(?:'|\u2032|ft\b|feet\b|foot\b)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|''|\u2033|in\b|inch(?:es)?\b)?)?/);
    if (m) return positive((parseInt(m[1], 10) * 12 + (m[2] ? parseFloat(m[2]) : 0)) * 2.54);
    m = t.match(/(\d+(?:\.\d+)?)\s*(?:"|\u2033|in\b|inch(?:es)?\b)/);
    if (m) return positive(parseFloat(m[1]) * 2.54);
    return intString(t);
}

export function weightKg(v: string | null | undefined): string {
    const t = String(v == null ? "" : v).toLowerCase();
    const LB = 0.45359237;
    let m = t.match(/(\d+(?:[.,]\d+)?)\s*kgs?\b/);
    if (m) return positive(num(m[1]));
    m = t.match(/(\d+)\s*(?:st|stone)s?\b\s*(?:(\d+(?:\.\d+)?)\s*(?:lbs?|pounds?)\b)?/);
    if (m) return positive((parseInt(m[1], 10) * 14 + (m[2] ? parseFloat(m[2]) : 0)) * LB);
    m = t.match(/(\d+(?:\.\d+)?)\s*(?:lbs?|pounds?)\b/);
    if (m) return positive(parseFloat(m[1]) * LB);
    return intString(t);
}

/* Aliases as Stash takes them: trimmed, no repeats and none equal to the
   name, capitals ignored (Stash refuses the save otherwise, "performer
   contains duplicate alias"). The first spelling stays. */
export function cleanAliases(list: string[], name: string): string[] {
    const seen: Record<string, boolean> = { [name.trim().toLowerCase()]: true };
    const out: string[] = [];
    for (const a of list) {
        const t = a.trim();
        if (!t || seen[t.toLowerCase()]) continue;
        seen[t.toLowerCase()] = true;
        out.push(t);
    }
    return out;
}

function floatString(v: string | null | undefined): string {
    if (!v) return "";
    const n = parseFloat(v);
    return Number.isFinite(n) && n > 0 ? String(n) : "";
}

export interface FromScraped {
    draft: Draft;
    unmatchedTags: string[];
}

export function draftFromScraped(rec: Scraped, source: Source | null): FromScraped {
    const d = emptyDraft(str(rec.name));
    d.disambiguation = str(rec.disambiguation);
    d.alias_list = cleanAliases(str(rec.aliases).split(","), d.name);
    d.gender = toEnum(rec.gender, GENDERS);
    d.birthdate = str(rec.birthdate);
    d.death_date = str(rec.death_date);
    d.country = str(rec.country);
    d.ethnicity = str(rec.ethnicity);
    d.hair_color = str(rec.hair_color);
    d.eye_color = str(rec.eye_color);
    d.height_cm = heightCm(rec.height);
    d.weight = weightKg(rec.weight);
    d.penis_length = floatString(rec.penis_length);
    d.circumcised = toEnum(rec.circumcised, CIRCUMCISED);
    d.measurements = str(rec.measurements);
    d.fake_tits = str(rec.fake_tits);
    d.tattoos = str(rec.tattoos);
    d.piercings = str(rec.piercings);
    d.career_start = str(rec.career_start);
    d.career_end = str(rec.career_end);
    d.urls = (rec.urls || []).filter(Boolean);
    d.details = str(rec.details);
    const unmatched: string[] = [];
    for (const t of rec.tags || []) {
        if (t.stored_id) d.tags.push({ id: String(t.stored_id), name: t.name });
        else if (t.name) unmatched.push(t.name);
    }
    if (source && source.kind === "box" && rec.remote_site_id) {
        d.stash_ids = [
            {
                endpoint: source.endpoint,
                stash_id: rec.remote_site_id,
                updated_at: new Date().toISOString(),
            },
        ];
    }
    return { draft: d, unmatchedTags: unmatched };
}

/* Stash accepts a year, a year and month, or a full date. */
const DATE_RE = /^\d{4}(-\d{2}(-\d{2})?)?$/;

/* A month and day that exist: Stash refuses 1990-13 or 2021-02-30 with
   its parser's own words, so the sheet says it first, in plain ones. */
function onCalendar(v: string): boolean {
    const [y, m, d] = v.split("-").map(Number);
    if (m === undefined) return true;
    if (m < 1 || m > 12) return false;
    if (d === undefined) return true;
    return d >= 1 && d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export type Problems = Partial<Record<FieldKey, string>>;

export function validate(d: Draft): Problems {
    const p: Problems = {};
    if (!d.name.trim()) p.name = "A performer needs a name.";
    for (const k of ["birthdate", "death_date", "career_start", "career_end"] as const) {
        const v = d[k].trim();
        if (v && !DATE_RE.test(v)) {
            p[k] = "Use a year, a year and month, or a full date: 1996, 1996-03 or 1996-03-14.";
        } else if (v && !onCalendar(v)) {
            p[k] = "There is no such date. Use a year, a year and month, or a full date: 1996, 1996-03 or 1996-03-14.";
        }
    }
    for (const k of ["height_cm", "weight"] as const) {
        const v = d[k].trim();
        if (v && !/^\d+$/.test(v)) p[k] = "A whole number.";
    }
    const pl = d.penis_length.trim();
    if (pl && !(parseFloat(pl) > 0)) p.penis_length = "A number above zero.";
    /* Stash's request code copies the input into plain objects, where a
       key called __proto__ sets the prototype instead of a field, so its
       value would never leave the page and Save would still say Saved. */
    if (Object.prototype.hasOwnProperty.call(d.custom_fields, "__proto__")) {
        p.custom_fields = "Stash cannot take a custom field called __proto__: it would be dropped on the way. Give it another name.";
    }
    const seen: Record<string, boolean> = {};
    for (const u of d.urls) {
        const k = u.trim();
        if (!k) continue;
        if (seen[k]) p.urls = "The same link is listed twice.";
        seen[k] = true;
    }
    return p;
}

/* The draft as PerformerCreateInput. Empty strings are left out rather
   than sent, so the payload says exactly what the author chose. */
export function toCreateInput(d: Draft, image: string | null): Record<string, unknown> {
    const input: Record<string, unknown> = { name: d.name.trim() };
    const put = (k: FieldKey) => {
        const v = String(d[k] || "").trim();
        if (v) input[k] = v;
    };
    put("disambiguation");
    put("birthdate");
    put("death_date");
    put("country");
    put("ethnicity");
    put("hair_color");
    put("eye_color");
    put("measurements");
    put("fake_tits");
    put("tattoos");
    put("piercings");
    put("career_start");
    put("career_end");
    put("details");
    if (d.gender) input.gender = d.gender;
    if (d.circumcised) input.circumcised = d.circumcised;
    if (d.height_cm.trim()) input.height_cm = parseInt(d.height_cm, 10);
    if (d.weight.trim()) input.weight = parseInt(d.weight, 10);
    if (d.penis_length.trim()) input.penis_length = parseFloat(d.penis_length);
    const aliases = d.alias_list.map((a) => a.trim()).filter(Boolean);
    if (aliases.length) input.alias_list = aliases;
    const urls = d.urls.map((u) => u.trim()).filter(Boolean);
    if (urls.length) input.urls = urls;
    if (d.tags.length) input.tag_ids = d.tags.map((t) => t.id);
    const ids = d.stash_ids.filter((x) => x.endpoint && x.stash_id.trim());
    if (ids.length) {
        input.stash_ids = ids.map((x) => {
            const o: Record<string, string> = { endpoint: x.endpoint, stash_id: x.stash_id.trim() };
            if (x.updated_at) o.updated_at = x.updated_at;
            return o;
        });
    }
    if (d.ignore_auto_tag) input.ignore_auto_tag = true;
    if (Object.keys(d.custom_fields).length) input.custom_fields = d.custom_fields;
    if (image) input.image = image;
    return input;
}

export const BLANK_IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/* The synthetic performer Stash's own PerformerCard is rendered from, so
   the card on the stage is the card the list will draw. Counts are zero
   because a performer not yet in the library has none. */
export function cardPerformer(
    d: Draft,
    image: string | null,
    id: string
): Record<string, unknown> {
    return {
        id,
        name: d.name.trim() || "New performer",
        disambiguation: d.disambiguation.trim() || null,
        gender: d.gender || null,
        birthdate: d.birthdate.trim() || null,
        death_date: d.death_date.trim() || null,
        country: d.country.trim() || null,
        /* No image: the page passes Stash's default picture for the name
           and gender (defaultFace.ts). The transparent pixel is the last
           resort only, so the card never shows a broken-image glyph. */
        image_path: image || BLANK_IMAGE,
        favorite: false,
        rating100: null,
        o_counter: 0,
        scene_count: 0,
        image_count: 0,
        gallery_count: 0,
        group_count: 0,
        performer_count: 0,
        tags: d.tags.map((t) => ({ id: t.id, name: t.name })),
        stash_ids: d.stash_ids.map((x) => ({ endpoint: x.endpoint, stash_id: x.stash_id })),
        alias_list: d.alias_list,
        urls: d.urls,
        custom_fields: {},
    };
}

/* The year a Stash date starts with, or "" for anything Stash would not
   take as a date (validate() says so on the field). */
function dateYear(v: string): string {
    const t = v.trim();
    return DATE_RE.test(t) ? t.slice(0, 4) : "";
}

/* The record fields the theme's stat strip reads for a list card by the
   performer's id (refract.js, RefractFrontStats: height_cm, career_length,
   measurements, weight), taken from the draft as Stash will store them, as
   JSON for the card's wrapper. career_length is what Stash's resolver
   derives from the two career dates (models.FormatYearRange: "2018 -",
   "- 2022", "2018 - 2022"), so the pill reads as the list will once the
   performer is saved. A value the form would refuse is left out. Empty
   when nothing is set. */
export function statStrip(d: Draft): string {
    const o: Record<string, string | number> = {};
    const h = d.height_cm.trim();
    if (/^\d+$/.test(h) && parseInt(h, 10) > 0) o.height_cm = parseInt(h, 10);
    const w = d.weight.trim();
    if (/^\d+$/.test(w) && parseInt(w, 10) > 0) o.weight = parseInt(w, 10);
    const m = d.measurements.trim();
    if (m) o.measurements = m;
    const s = dateYear(d.career_start);
    const e = dateYear(d.career_end);
    if (s || e) o.career_length = s && e ? s + " - " + e : s ? s + " -" : "- " + e;
    return Object.keys(o).length ? JSON.stringify(o) : "";
}

export function birthYear(date: string | null | undefined): string {
    const m = /^(\d{4})/.exec(date || "");
    return m ? m[1] : "";
}

type DisplayNamesLike = { of: (code: string) => string | undefined };
let displayNames: DisplayNamesLike | null | undefined;

export function countryName(code: string | null | undefined): string {
    if (!code) return "";
    if (!/^[A-Za-z]{2}$/.test(code)) return code;
    if (displayNames === undefined) {
        try {
            const DN = (
                Intl as unknown as {
                    DisplayNames?: new (l: string[], o: { type: string }) => DisplayNamesLike;
                }
            ).DisplayNames;
            displayNames = DN ? new DN([navigator.language || "en"], { type: "region" }) : null;
        } catch {
            displayNames = null;
        }
    }
    try {
        return (displayNames && displayNames.of(code.toUpperCase())) || code;
    } catch {
        return code;
    }
}

export function plural(n: number, one: string, many: string): string {
    return n + " " + (n === 1 ? one : many);
}

/* ---------- editing a performer that is already in the library ----------

   The Edit page (EditPage.tsx) is this page's twin and builds the same
   Draft, from the performer as Stash's page already holds it. What it
   sends is different in kind: a performerUpdate that names ONLY the
   fields that differ from the performer as the page opened it, so a value
   changed somewhere else meanwhile (another tab, a plugin, the card
   pictures sheet) is never written back over with the value this page
   started from. */

/* The card pictures' own keys (pages-cardpics contract.ts). The sheet
   never shows them, writes them or removes them: the tiles under the card
   edit them, through their own sheet. */
export const CARD_PICTURE_FIELDS = ["refract_front", "refract_back"];

export function isCardPictureField(k: string): boolean {
    return CARD_PICTURE_FIELDS.indexOf(k) >= 0;
}

/* The performer as Stash's PerformerData fragment carries it. */
export interface PerformerRecord {
    id: string | number;
    name?: string | null;
    disambiguation?: string | null;
    urls?: string[] | null;
    gender?: string | null;
    birthdate?: string | null;
    ethnicity?: string | null;
    country?: string | null;
    eye_color?: string | null;
    height_cm?: number | null;
    measurements?: string | null;
    fake_tits?: string | null;
    penis_length?: number | null;
    circumcised?: string | null;
    career_start?: string | null;
    career_end?: string | null;
    tattoos?: string | null;
    piercings?: string | null;
    alias_list?: string[] | null;
    ignore_auto_tag?: boolean | null;
    image_path?: string | null;
    tags?: Array<{ id: string | number; name: string }> | null;
    stash_ids?: Array<{ endpoint: string; stash_id: string; updated_at?: string | null }> | null;
    details?: string | null;
    death_date?: string | null;
    hair_color?: string | null;
    weight?: number | null;
    custom_fields?: Record<string, unknown> | null;
    [key: string]: unknown;
}

function numString(v: number | null | undefined): string {
    return typeof v === "number" && Number.isFinite(v) ? String(v) : "";
}

/* A custom value as Stash's CustomFieldInput can hold it. That editor is a
   text box: a number or a word goes in as itself, but an object or a list
   would show as "[object Object]" and be written back that way on the
   first blur, so those go in as their JSON text and come back out as
   JSON when saved (customDiff). */
function editableValue(v: unknown): unknown {
    return v !== null && typeof v === "object" ? JSON.stringify(v) : v;
}

/* The custom fields the sheet shows: every key but the card pictures'. */
export function editableCustomFields(cf: Record<string, unknown> | null | undefined): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(cf || {})) {
        if (isCardPictureField(k)) continue;
        out[k] = editableValue(v);
    }
    return out;
}

export function draftFromPerformer(p: PerformerRecord): Draft {
    const d = emptyDraft(str(p.name));
    d.disambiguation = str(p.disambiguation);
    d.alias_list = (p.alias_list || []).filter((a) => typeof a === "string");
    d.gender = str(p.gender);
    d.birthdate = str(p.birthdate);
    d.death_date = str(p.death_date);
    d.country = str(p.country);
    d.ethnicity = str(p.ethnicity);
    d.hair_color = str(p.hair_color);
    d.eye_color = str(p.eye_color);
    d.height_cm = numString(p.height_cm);
    d.weight = numString(p.weight);
    d.penis_length = numString(p.penis_length);
    d.circumcised = str(p.circumcised);
    d.measurements = str(p.measurements);
    d.fake_tits = str(p.fake_tits);
    d.tattoos = str(p.tattoos);
    d.piercings = str(p.piercings);
    d.career_start = str(p.career_start);
    d.career_end = str(p.career_end);
    d.urls = (p.urls || []).filter((u) => typeof u === "string");
    d.details = str(p.details);
    d.tags = (p.tags || []).map((t) => ({ id: String(t.id), name: t.name }));
    d.ignore_auto_tag = !!p.ignore_auto_tag;
    d.stash_ids = (p.stash_ids || []).map((s) => {
        const o: StashIdValue = { endpoint: s.endpoint, stash_id: s.stash_id };
        if (s.updated_at) o.updated_at = s.updated_at;
        return o;
    });
    d.custom_fields = editableCustomFields(p.custom_fields);
    return d;
}

/* Every field the sheet edits except the custom fields, which change key
   by key (customDiff). */
export const EDIT_FIELDS: FieldKey[] = [
    "name", "disambiguation", "alias_list", "gender", "birthdate", "death_date", "country",
    "ethnicity", "hair_color", "eye_color", "height_cm", "weight", "penis_length", "circumcised",
    "measurements", "fake_tits", "tattoos", "piercings", "details", "career_start", "career_end",
    "urls", "tags", "stash_ids", "ignore_auto_tag",
];

function list(v: string[]): string[] {
    return v.map((x) => x.trim()).filter(Boolean);
}

function wholeNumber(v: string): string {
    const t = v.trim();
    return /^\d+$/.test(t) ? String(parseInt(t, 10)) : t;
}

function decimal(v: string): string {
    const t = v.trim();
    return /^\d+(\.\d+)?$/.test(t) ? String(parseFloat(t)) : t;
}

/* A field as it would be stored, so that typing a space or an empty alias
   row, or re-ordering tags (Stash keeps them by name), is not a change. */
function comparable(d: Draft, k: FieldKey): string {
    switch (k) {
        case "alias_list":
        case "urls":
            return JSON.stringify(list(d[k]));
        case "tags":
            return JSON.stringify(d.tags.map((t) => String(t.id)).sort());
        case "stash_ids":
            return JSON.stringify(
                d.stash_ids
                    .filter((x) => x.endpoint && x.stash_id.trim())
                    .map((x) => x.endpoint + "\u0000" + x.stash_id.trim())
                    .sort()
            );
        case "ignore_auto_tag":
            return d.ignore_auto_tag ? "1" : "0";
        case "height_cm":
        case "weight":
            return wholeNumber(d[k]);
        case "penis_length":
            return decimal(d[k]);
        case "custom_fields":
            return "";
        default:
            return String(d[k] || "").trim();
    }
}

export function changedFields(base: Draft, d: Draft): FieldKey[] {
    return EDIT_FIELDS.filter((k) => comparable(base, k) !== comparable(d, k));
}

/* Undo a fill, not the author: each field the fill changed (`before` to
   `after`) goes back to what it held before, unless it was edited since,
   and then the edit stays. Fields the fill left alone are not touched. */
export function unfill(before: Draft, after: Draft, now: Draft): Draft {
    const out: Draft = { ...now };
    for (const k of changedFields(before, after)) {
        if (comparable(now, k) === comparable(after, k)) (out as unknown as Record<string, unknown>)[k] = before[k];
    }
    return out;
}

/* Two custom values the same once the editor has been through them: its
   blur turns "5" into 5 and true into "true", and an object went in as
   its JSON text. Neither is a change the author made. */
function shown(v: unknown): string {
    if (v === null || v === undefined) return "";
    return typeof v === "object" ? JSON.stringify(v) : String(v);
}

export function sameCustomValue(a: unknown, b: unknown): boolean {
    return JSON.stringify(a) === JSON.stringify(b) || shown(a) === shown(b);
}

export interface CustomDiff {
    partial: Record<string, unknown>;
    remove: string[];
    /* Every key that differs, in the order the sheet lists them. */
    keys: string[];
}

/* The custom fields as a write: `partial` for every key added or changed,
   `remove` for every key deleted, and nothing for the rest. Never `full`,
   which would replace the whole map and delete what other plugins keep
   in it, including a key written after this page opened. The card
   pictures' keys are never in either list, whatever the editor holds.
   `stored` is the map as the server sent it, so a value that went into
   the editor as JSON text goes back as the object or list it was. */
export function customDiff(
    base: Record<string, unknown>,
    now: Record<string, unknown>,
    stored: Record<string, unknown> | null | undefined
): CustomDiff {
    const partial: Record<string, unknown> = {};
    const remove: string[] = [];
    const keys: string[] = [];
    const was = stored || {};
    for (const k of Object.keys(now).sort()) {
        if (isCardPictureField(k) || !k.trim()) continue;
        if (Object.prototype.hasOwnProperty.call(base, k) && sameCustomValue(base[k], now[k])) continue;
        let v = now[k];
        const before = was[k];
        if (typeof v === "string" && before !== null && typeof before === "object") {
            try {
                v = JSON.parse(v);
            } catch {
                /* the author typed text over it: text it is */
            }
        }
        partial[k] = v;
        keys.push(k);
    }
    for (const k of Object.keys(base).sort()) {
        if (isCardPictureField(k)) continue;
        if (!Object.prototype.hasOwnProperty.call(now, k)) {
            remove.push(k);
            keys.push(k);
        }
    }
    return { partial, remove, keys };
}

/* A custom value of several lines, such as stashScribe's review. Stash's
   custom field editor holds each value in a one-line text input, and a
   browser takes the line breaks out of an input's value, so the first
   letter typed there wrote a review of several paragraphs back as one
   line. The Edit sheet shows these in a box of several lines of its own
   instead (DetailsForm) and gives Stash's editor the rest. */
export function hasLineBreak(v: unknown): boolean {
    return typeof v === "string" && /[\r\n]/.test(v);
}

export function multilineKeys(cf: Record<string, unknown>): string[] {
    return Object.keys(cf)
        .filter((k) => !isCardPictureField(k) && hasLineBreak(cf[k]))
        .sort();
}

/* A box of several lines hands back "\n" for every line end whatever it
   was given (the HTML rule for a textarea's value). It is shown that
   text, and a value stored with "\r\n" gets those back once edited. */
export function multilineShown(v: unknown): string {
    return typeof v === "string" ? v.replace(/\r\n?/g, "\n") : v === null || v === undefined ? "" : String(v);
}

export function multilineTyped(stored: unknown, typed: string): string {
    return typeof stored === "string" && stored.indexOf("\r\n") >= 0 ? typed.replace(/\r?\n/g, "\r\n") : typed;
}

/* What happens to the picture: left alone, replaced (a link Stash fetches
   or a data URL from a file), or taken away. */
export type ImageChange = { kind: "keep" } | { kind: "set"; src: string } | { kind: "remove" };

/* The draft as a PerformerUpdateInput holding the id and the changed
   fields only. A cleared text field goes as "" (what Stash's own form
   sends), a cleared date, number or choice as null. */
export function toUpdateInput(
    id: string,
    base: Draft,
    d: Draft,
    image: ImageChange,
    stored: Record<string, unknown> | null | undefined
): Record<string, unknown> {
    const input: Record<string, unknown> = { id };
    for (const k of changedFields(base, d)) {
        switch (k) {
            case "birthdate":
            case "death_date":
            case "career_start":
            case "career_end":
                input[k] = d[k].trim() || null;
                break;
            case "gender":
            case "circumcised":
                input[k] = d[k] || null;
                break;
            case "height_cm":
            case "weight":
                input[k] = d[k].trim() ? parseInt(d[k], 10) : null;
                break;
            case "penis_length":
                input[k] = d[k].trim() ? parseFloat(d[k]) : null;
                break;
            case "alias_list":
            case "urls":
                input[k] = list(d[k]);
                break;
            case "tags":
                input.tag_ids = d.tags.map((t) => String(t.id));
                break;
            case "stash_ids":
                input.stash_ids = d.stash_ids
                    .filter((x) => x.endpoint && x.stash_id.trim())
                    .map((x) => {
                        const o: Record<string, string> = { endpoint: x.endpoint, stash_id: x.stash_id.trim() };
                        if (x.updated_at) o.updated_at = x.updated_at;
                        return o;
                    });
                break;
            case "ignore_auto_tag":
                input.ignore_auto_tag = d.ignore_auto_tag;
                break;
            default:
                input[k] = String(d[k] || "").trim();
        }
    }
    const cf = customDiff(base.custom_fields, d.custom_fields, stored);
    if (cf.keys.length) {
        const w: Record<string, unknown> = {};
        if (Object.keys(cf.partial).length) w.partial = cf.partial;
        if (cf.remove.length) w.remove = cf.remove;
        input.custom_fields = w;
    }
    if (image.kind === "set") input.image = image.src;
    else if (image.kind === "remove") input.image = null;
    return input;
}

/* ---------- the lists at save: the author's own changes, over the server's ---------- */

/* The lists as the server holds them when the save goes out. */
export interface StoredLists {
    name?: string | null;
    alias_list?: string[] | null;
    urls?: string[] | null;
    tags?: Array<{ id: string | number; name?: string | null }> | null;
    stash_ids?: Array<{ endpoint: string; stash_id: string; updated_at?: string | null }> | null;
}

/* The list fields a save can carry, by their key in the input. */
export const LIST_INPUT: Array<[FieldKey, string]> = [
    ["alias_list", "alias_list"],
    ["urls", "urls"],
    ["tags", "tag_ids"],
    ["stash_ids", "stash_ids"],
];

/* The author's changes to an ordered list (aliases, links), base to mine,
   laid over theirs, the server's list now: a row taken out comes out of
   theirs, a row added is added to the end of theirs, and a row changed in
   place (a rename) changes in place in theirs. Rows are told apart by
   `key` (aliases ignore capitals). A row someone else added, changed or
   took out meanwhile stays as they left it, unless the author's own
   change was to that same row. */
export function mergeOrdered(base: string[], mine: string[], theirs: string[], key: (s: string) => string): string[] {
    const b = list(base);
    const m = list(mine);
    const out = list(theirs);
    /* Rows of base kept in mine, in order (a longest common run), so that
       what lies between two kept rows is a removal, an addition or, side
       by side, a rename. */
    const L: number[][] = [];
    for (let i = 0; i <= b.length; i++) L.push(new Array(m.length + 1).fill(0));
    for (let i = b.length - 1; i >= 0; i--) {
        for (let j = m.length - 1; j >= 0; j--) {
            L[i][j] = key(b[i]) === key(m[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
        }
    }
    const renames: Array<[string, string]> = [];
    const removed: string[] = [];
    const added: string[] = [];
    let i = 0;
    let j = 0;
    const gap = (bi: number, mj: number) => {
        const gone = b.slice(i, bi);
        const come = m.slice(j, mj);
        const n = Math.min(gone.length, come.length);
        for (let k = 0; k < n; k++) renames.push([gone[k], come[k]]);
        removed.push(...gone.slice(n));
        added.push(...come.slice(n));
    };
    while (i < b.length && j < m.length) {
        if (key(b[i]) === key(m[j])) {
            /* Kept, perhaps with other capitals: that is a rename too. */
            if (b[i] !== m[j]) renames.push([b[i], m[j]]);
            i++;
            j++;
            continue;
        }
        /* The next kept pair after this point. */
        let bi = i;
        let mj = j;
        while (bi < b.length && mj < m.length && key(b[bi]) !== key(m[mj])) {
            if (L[bi + 1][mj] >= L[bi][mj + 1]) bi++;
            else mj++;
        }
        /* None left: the gap runs to the end of both. */
        if (bi >= b.length || mj >= m.length) {
            bi = b.length;
            mj = m.length;
        }
        gap(bi, mj);
        i = bi;
        j = mj;
    }
    gap(b.length, m.length);
    const at = (s: string) => out.findIndex((x) => key(x) === key(s));
    for (const [from, to] of renames) {
        const p = at(from);
        if (key(from) === key(to)) {
            if (p >= 0) out[p] = to;
        } else if (at(to) >= 0) {
            if (p >= 0) out.splice(p, 1);
        } else if (p >= 0) out[p] = to;
        else out.push(to);
    }
    for (const r of removed) {
        const p = at(r);
        if (p >= 0) out.splice(p, 1);
    }
    for (const a of added) if (at(a) < 0) out.push(a);
    return out;
}

/* The same for sets: tags by id, stash IDs by stash-box and id. Theirs in
   their order, the author's additions after. */
function mergeSet<T>(base: T[], mine: T[], theirs: T[], key: (x: T) => string): T[] {
    const inBase: Record<string, boolean> = {};
    const inMine: Record<string, boolean> = {};
    base.forEach((x) => (inBase[key(x)] = true));
    mine.forEach((x) => (inMine[key(x)] = true));
    const out = theirs.filter((x) => !(inBase[key(x)] && !inMine[key(x)]));
    const have: Record<string, boolean> = {};
    out.forEach((x) => (have[key(x)] = true));
    for (const x of mine) {
        if (inBase[key(x)] || have[key(x)]) continue;
        have[key(x)] = true;
        out.push(x);
    }
    return out;
}

const aliasKey = (s: string) => s.trim().toLowerCase();
const urlKey = (s: string) => s.trim();
const stashIdKey = (x: { endpoint: string; stash_id: string }) => x.endpoint + "\u0000" + x.stash_id.trim();

/* A save's input with each list it carries rebased on the server's list
   as it is now (`theirs`), so a change made elsewhere while the page was
   open (an alias, a tag, a link, a stash ID) is not written over: the
   author's own additions, removals and renames, against the performer as
   the page opened it (`base`), are applied to the server's list. A list
   that comes out as the server already holds it is left out of the
   input. Lists the author did not change were never in it. */
export function rebaseLists(input: Record<string, unknown>, base: Draft, d: Draft, theirs: StoredLists): Record<string, unknown> {
    const out: Record<string, unknown> = { ...input };
    const now = draftFromPerformer({ id: "", ...theirs } as PerformerRecord);
    /* A list nobody else touched goes exactly as the author left it. */
    const untouched = (k: FieldKey) => comparable(base, k) === comparable(now, k);
    const finalName = typeof out.name === "string" ? out.name : String(theirs.name || base.name || "");
    if ("alias_list" in out && !untouched("alias_list")) {
        const merged = cleanAliases(mergeOrdered(base.alias_list, d.alias_list, now.alias_list, aliasKey), finalName);
        if (JSON.stringify(merged) === JSON.stringify(list(now.alias_list))) delete out.alias_list;
        else out.alias_list = merged;
    }
    if ("urls" in out && !untouched("urls")) {
        const merged = mergeOrdered(base.urls, d.urls, now.urls, urlKey);
        if (JSON.stringify(merged) === JSON.stringify(list(now.urls))) delete out.urls;
        else out.urls = merged;
    }
    if ("tag_ids" in out && !untouched("tags")) {
        const merged = mergeSet(base.tags, d.tags, now.tags, (t) => String(t.id)).map((t) => String(t.id));
        if (JSON.stringify(merged.slice().sort()) === JSON.stringify(now.tags.map((t) => String(t.id)).sort())) delete out.tag_ids;
        else out.tag_ids = merged;
    }
    if ("stash_ids" in out && !untouched("stash_ids")) {
        const valid = (xs: StashIdValue[]) => xs.filter((x) => x.endpoint && x.stash_id.trim());
        const merged = mergeSet(valid(base.stash_ids), valid(d.stash_ids), valid(now.stash_ids), stashIdKey).map((x) => {
            const o: StashIdValue = { endpoint: x.endpoint, stash_id: x.stash_id.trim() };
            if (x.updated_at) o.updated_at = x.updated_at;
            return o;
        });
        const keys = (xs: Array<{ endpoint: string; stash_id: string }>) => JSON.stringify(xs.map(stashIdKey).sort());
        if (keys(merged) === keys(valid(now.stash_ids))) delete out.stash_ids;
        else out.stash_ids = merged;
    }
    return out;
}

/* A scraped record laid over the draft the way Stash's own edit form takes
   one (updatePerformerEditStateFromScraper): a field the record carries
   replaces the field, a field it lacks leaves the field alone. Tags,
   links and aliases are added to rather than replaced, so a fill never
   takes away what the performer already has (bar an alias equal to the
   new name, which Stash would refuse); a stash-box record's id replaces
   only that stash-box's own entry. */
export function fillFromScraped(d: Draft, rec: Scraped, source: Source | null): FromScraped {
    const got = draftFromScraped(rec, source);
    const s = got.draft;
    const out: Draft = { ...d };
    const strings: FieldKey[] = [
        "name", "disambiguation", "gender", "birthdate", "death_date", "country", "ethnicity", "hair_color",
        "eye_color", "height_cm", "weight", "penis_length", "circumcised", "measurements", "fake_tits",
        "tattoos", "piercings", "career_start", "career_end", "details",
    ];
    for (const k of strings) {
        const v = String(s[k] || "").trim();
        if (v) (out as unknown as Record<string, unknown>)[k] = v;
    }
    const union = (a: string[], b: string[]) => {
        const seen: Record<string, boolean> = {};
        const r: string[] = [];
        for (const x of a.concat(b)) {
            const t = x.trim();
            if (!t || seen[t.toLowerCase()]) continue;
            seen[t.toLowerCase()] = true;
            r.push(t);
        }
        return r;
    };
    out.alias_list = cleanAliases(union(list(d.alias_list), s.alias_list), out.name);
    out.urls = union(list(d.urls), s.urls);
    const have: Record<string, boolean> = {};
    d.tags.forEach((t) => (have[String(t.id)] = true));
    out.tags = d.tags.concat(s.tags.filter((t) => !have[String(t.id)]));
    if (s.stash_ids.length) {
        const ep = s.stash_ids[0].endpoint;
        out.stash_ids = d.stash_ids.filter((x) => x.endpoint !== ep).concat(s.stash_ids);
    }
    return { draft: out, unmatchedTags: got.unmatchedTags };
}
