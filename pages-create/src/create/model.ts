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
    d.alias_list = str(rec.aliases)
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean);
    d.gender = toEnum(rec.gender, GENDERS);
    d.birthdate = str(rec.birthdate);
    d.death_date = str(rec.death_date);
    d.country = str(rec.country);
    d.ethnicity = str(rec.ethnicity);
    d.hair_color = str(rec.hair_color);
    d.eye_color = str(rec.eye_color);
    d.height_cm = intString(rec.height);
    d.weight = intString(rec.weight);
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

export type Problems = Partial<Record<FieldKey, string>>;

export function validate(d: Draft): Problems {
    const p: Problems = {};
    if (!d.name.trim()) p.name = "A performer needs a name.";
    for (const k of ["birthdate", "death_date", "career_start", "career_end"] as const) {
        const v = d[k].trim();
        if (v && !DATE_RE.test(v)) {
            p[k] = "Use a year, a year and month, or a full date: 1996, 1996-03 or 1996-03-14.";
        }
    }
    for (const k of ["height_cm", "weight"] as const) {
        const v = d[k].trim();
        if (v && !/^\d+$/.test(v)) p[k] = "A whole number.";
    }
    const pl = d.penis_length.trim();
    if (pl && !(parseFloat(pl) > 0)) p.penis_length = "A number above zero.";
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
