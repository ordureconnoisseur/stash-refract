import type { Services } from "../plugin-api";
import {
    cleanAliases,
    GENDER_ENUM,
    Kind,
    Rec,
    ScrapedPerformer,
    ScrapedStudio,
    ScrapedTag,
    StashIdInput,
    stringToGender,
} from "./builders";

/*
   What differs between the three taggers, in one place: how a local item
   reads, how a StashDB record reads, which fields the ledger compares, and
   what counts as evidence that the two are the same thing.

   The ledger's rows are keyed by the INPUT key the builders write
   (alias_list, height_cm, urls, parent_id ...), because that is what the
   exclusion map has to name for a field to be left alone (builders.ts says
   where Stash's own field names fail to). `excl` lists every key one
   toggle covers.
*/

export interface LocalItem {
    id: string;
    name: string;
    disambiguation: string;
    image: string | null;
    stashIds: StashIdInput[];
    raw: Rec;
}

export interface Fact {
    key: string;
    label: string;
    value: string;
    /* The same value is on the local item: evidence the two are one. */
    agrees?: boolean;
}

export interface Candidate {
    raw: Rec;
    name: string;
    disambiguation: string;
    images: string[];
    remoteId: string;
    facts: Fact[];
    /* Facts that agree with the local item, by label, for the rank and
       for the tile's "matches" line. */
    agreements: string[];
    score: number;
    nameMatch: boolean;
    /* Facts both sides have that disagree. A name match with any of
       these is someone else with the same name, so the desk will not
       pick it by itself. */
    conflicts?: number;
}

export type RowShape = "text" | "list" | "image" | "long";

export interface FieldRow {
    key: string;
    label: string;
    shape: RowShape;
    excl: string[];
    yours: string[];
    theirs: string[];
    /* Whether the author may leave it alone. Every field Stash's dialogs
       offer a tick for can be; stash_ids never. */
    toggle: boolean;
    /* Shown for information only: a value the save does not write. */
    note?: string;
}

export type RowStatus = "same" | "new" | "differs" | "yours";

const DEFAULT_IMAGE = /[?&]default=true/;

function str(v: unknown): string {
    if (v === null || v === undefined) return "";
    return String(v).trim();
}

function list(v: unknown): string[] {
    if (!Array.isArray(v)) return [];
    return v.map((x) => str(x)).filter(Boolean);
}

function norm(s: string): string {
    return s.trim().toLowerCase().replace(/\s+/g, " ");
}

export function rowStatus(r: FieldRow): RowStatus | null {
    const a = r.yours.filter(Boolean);
    const b = r.theirs.filter(Boolean);
    if (!a.length && !b.length) return null;
    if (!b.length) return "yours";
    if (!a.length) return "new";
    if (r.shape === "image") return "differs";
    const na = a.map(norm).sort();
    const nb = b.map(norm).sort();
    if (r.shape === "list") {
        const same = na.length === nb.length && na.every((x, i) => x === nb[i]);
        return same ? "same" : "differs";
    }
    return na.join("\n") === nb.join("\n") ? "same" : "differs";
}

/* ---------- dates, heights, countries ---------- */

function year(d: string): string {
    const m = /^(\d{4})/.exec(d);
    return m ? m[1] : "";
}

export function ageFrom(birth: string, death?: string): string {
    const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth.trim());
    if (!b) return "";
    const endD = death && /^\d{4}-\d{2}-\d{2}$/.test(death.trim()) ? new Date(death.trim() + "T00:00:00") : new Date();
    const by = +b[1];
    const bm = +b[2];
    const bd = +b[3];
    let age = endD.getFullYear() - by;
    if (endD.getMonth() + 1 < bm || (endD.getMonth() + 1 === bm && endD.getDate() < bd)) age--;
    return age > 0 && age < 130 ? String(age) : "";
}

type DisplayNamesLike = { of: (code: string) => string | undefined };
let displayNames: DisplayNamesLike | null | undefined;

export function countryName(code: string): string {
    if (!code) return "";
    if (!/^[A-Za-z]{2}$/.test(code)) return code;
    if (displayNames === undefined) {
        try {
            const DN = (Intl as unknown as { DisplayNames?: new (l: string[], o: { type: string }) => DisplayNamesLike })
                .DisplayNames;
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

const GENDER_LABEL: Record<string, string> = {
    FEMALE: "Female",
    MALE: "Male",
    TRANSGENDER_FEMALE: "Transgender female",
    TRANSGENDER_MALE: "Transgender male",
    INTERSEX: "Intersex",
    NON_BINARY: "Non-binary",
};

export function careerRange(s: string, e: string): string {
    const a = year(s) || s;
    const b = year(e) || e;
    if (!a && !b) return "";
    return a && b ? a + " - " + b : a ? a + " -" : "- " + b;
}

/* ---------- adapters ---------- */

export interface Adapter {
    kind: Kind;
    noun: string;
    plural: string;
    path: string;
    /* The tagger's list of Stash field names (constants.ts) the config's
       "leave alone" list is written in, with their labels. */
    configFields: Array<[string, string]>;
    /* Stash's config name to the input keys it should guard. */
    configToKeys: (name: string) => string[];
    configKey: "excludedPerformerFields" | "excludedStudioFields" | "excludedTagFields";
    local: (raw: Rec) => LocalItem;
    search: (svc: Services, q: string, endpoint: string) => Promise<Rec[]>;
    candidate: (raw: Rec, local: LocalItem) => Candidate;
    rows: (local: LocalItem, cand: Candidate, imageIndex: number) => FieldRow[];
}

function resultList(r: { data?: unknown } | undefined, key: string): Rec[] {
    const d = r && (r.data as Record<string, unknown> | undefined);
    const v = d && d[key];
    return Array.isArray(v) ? (v as Rec[]) : [];
}

const PERFORMER_CONFIG: Array<[string, string]> = [
    ["name", "Name"],
    ["image", "Image"],
    ["disambiguation", "Disambiguation"],
    ["aliases", "Aliases"],
    ["gender", "Gender"],
    ["birthdate", "Birthdate"],
    ["death_date", "Death date"],
    ["country", "Country"],
    ["ethnicity", "Ethnicity"],
    ["hair_color", "Hair colour"],
    ["eye_color", "Eye colour"],
    ["height", "Height"],
    ["weight", "Weight"],
    ["penis_length", "Penis length"],
    ["circumcised", "Circumcised"],
    ["measurements", "Measurements"],
    ["fake_tits", "Fake tits"],
    ["tattoos", "Tattoos"],
    ["piercings", "Piercings"],
    ["career_start", "Career start"],
    ["career_end", "Career end"],
    ["urls", "URLs"],
    ["details", "Details"],
];

export const performerAdapter: Adapter = {
    kind: "performer",
    noun: "performer",
    plural: "performers",
    path: "/performers/",
    configFields: PERFORMER_CONFIG,
    configKey: "excludedPerformerFields",
    configToKeys: (n) => (n === "height" ? ["height", "height_cm"] : n === "aliases" ? ["aliases", "alias_list"] : [n]),
    local: (raw) => {
        const img = str(raw.image_path);
        return {
            id: str(raw.id),
            name: str(raw.name),
            disambiguation: str(raw.disambiguation),
            image: img && !DEFAULT_IMAGE.test(img) ? img : null,
            stashIds: (raw.stash_ids as StashIdInput[]) || [],
            raw,
        };
    },
    search: async (svc, q, endpoint) => resultList(await svc.stashBoxPerformerQuery(q, endpoint), "scrapeSinglePerformer"),
    candidate: (raw, local) => {
        const s = raw as ScrapedPerformer;
        const L = local.raw;
        const facts: Fact[] = [];
        const agreements: string[] = [];
        let score = 0;
        let conflicts = 0;
        const name = str(s.name);
        const aliases = str(s.aliases)
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean);
        const nameMatch = norm(name) === norm(local.name);
        const aliasMatch =
            !nameMatch &&
            (aliases.some((a) => norm(a) === norm(local.name)) ||
                list(L.alias_list).some((a) => norm(a) === norm(name)));
        if (nameMatch) {
            score += 4;
            agreements.push("Name");
        } else if (aliasMatch) {
            score += 2;
            agreements.push("Alias");
        }
        const dis = str(s.disambiguation);
        if (dis && local.disambiguation && norm(dis) === norm(local.disambiguation)) {
            score += 2;
            agreements.push("Disambiguation");
        }
        const birth = str(s.birthdate);
        const age = ageFrom(birth, str(s.death_date));
        if (age) {
            const agrees = !!birth && birth === str(L.birthdate);
            facts.push({ key: "age", label: "Age", value: age, agrees });
            if (!agrees && birth && str(L.birthdate)) conflicts += 1;
            if (agrees) {
                score += 3;
                agreements.push("Birthdate");
            }
        }
        const h = Number.parseFloat(str(s.height));
        if (h > 0) {
            const mine = Number(L.height_cm) || 0;
            const agrees = mine > 0 && Math.abs(mine - h) <= 2;
            facts.push({ key: "height", label: "Height", value: Math.round(h) + "cm", agrees });
            if (!agrees && mine > 0) conflicts += 1;
            if (agrees) {
                score += 1;
                agreements.push("Height");
            }
        }
        const career = careerRange(str(s.career_start), str(s.career_end));
        if (career) {
            const agrees = !!year(str(s.career_start)) && year(str(s.career_start)) === year(str(L.career_start));
            facts.push({ key: "career", label: "Career", value: career, agrees });
            if (!agrees && year(str(s.career_start)) && year(str(L.career_start))) conflicts += 1;
            if (agrees) {
                score += 1;
                agreements.push("Career");
            }
        }
        const m = str(s.measurements);
        if (m) {
            const agrees = !!str(L.measurements) && norm(m) === norm(str(L.measurements));
            facts.push({ key: "measure", label: "Stats", value: m, agrees });
            if (!agrees && str(L.measurements)) conflicts += 1;
            if (agrees) {
                score += 1;
                agreements.push("Measurements");
            }
        }
        const c = str(s.country);
        if (c) {
            const agrees = !!str(L.country) && c.toUpperCase() === str(L.country).toUpperCase();
            facts.push({ key: "country", label: "Country", value: countryName(c), agrees });
            if (!agrees && str(L.country)) conflicts += 1;
            if (agrees) {
                score += 1;
                agreements.push("Country");
            }
        }
        return {
            raw,
            name,
            disambiguation: dis,
            images: (s.images || []).filter(Boolean) as string[],
            remoteId: str(s.remote_site_id),
            facts,
            agreements,
            score,
            conflicts,
            nameMatch,
        };
    },
    rows: (local, cand, imageIndex) => {
        const s = cand.raw as ScrapedPerformer;
        const L = local.raw;
        const g = stringToGender(s.gender ?? undefined, true, GENDER_ENUM);
        const h = Number.parseFloat(str(s.height));
        const w = Number.parseFloat(str(s.weight));
        const theirAliases = cleanAliases(
            local.name,
            str(s.aliases)
                .split(",")
                .map((a) => a.trim())
                .filter(Boolean)
        );
        const tags = (s.tags || []) as Array<{ stored_id?: string | null; name?: string | null }>;
        const storedTags = tags.filter((t) => t.stored_id).map((t) => str(t.name));
        const loose = tags.length - storedTags.length;
        const T = (key: string, label: string, yours: unknown, theirs: unknown, shape: RowShape = "text"): FieldRow => ({
            key,
            label,
            shape,
            excl: key === "height_cm" ? ["height_cm", "height"] : key === "alias_list" ? ["alias_list", "aliases"] : [key],
            yours: shape === "list" ? list(yours) : [str(yours)].filter(Boolean),
            theirs: shape === "list" ? list(theirs) : [str(theirs)].filter(Boolean),
            toggle: true,
        });
        const rows: FieldRow[] = [
            {
                key: "image",
                label: "Image",
                shape: "image",
                excl: ["image"],
                yours: local.image ? [local.image] : [],
                theirs: cand.images.length > imageIndex ? [cand.images[imageIndex]] : [],
                toggle: true,
            },
            T("name", "Name", L.name, s.name),
            T("disambiguation", "Disambiguation", L.disambiguation, s.disambiguation),
            T("alias_list", "Aliases", L.alias_list, theirAliases, "list"),
            T("gender", "Gender", GENDER_LABEL[str(L.gender)] || str(L.gender), g ? GENDER_LABEL[g] || g : ""),
            T("birthdate", "Birthdate", L.birthdate, s.birthdate),
            T("death_date", "Death date", L.death_date, s.death_date),
            T("country", "Country", countryName(str(L.country)), countryName(str(s.country))),
            T("ethnicity", "Ethnicity", L.ethnicity, s.ethnicity),
            T("hair_color", "Hair colour", L.hair_color, s.hair_color),
            T("eye_color", "Eye colour", L.eye_color, s.eye_color),
            T("height_cm", "Height", L.height_cm ? L.height_cm + " cm" : "", h > 0 ? h + " cm" : ""),
            T("weight", "Weight", L.weight ? L.weight + " kg" : "", w > 0 ? w + " kg" : ""),
            T("measurements", "Measurements", L.measurements, s.measurements),
            T("fake_tits", "Fake tits", L.fake_tits, s.fake_tits),
            T("career_start", "Career start", L.career_start, s.career_start),
            T("career_end", "Career end", L.career_end, s.career_end),
            T("tattoos", "Tattoos", L.tattoos, s.tattoos, "long"),
            T("piercings", "Piercings", L.piercings, s.piercings, "long"),
            T("urls", "URLs", L.urls, s.urls, "list"),
            T("details", "Details", L.details, s.details, "long"),
        ];
        if (tags.length) {
            const yoursTags = ((L.tags as Array<{ name?: string }>) || []).map((t) => str(t.name));
            rows.push({
                key: "tag_ids",
                label: "Tags",
                shape: "list",
                excl: ["tag_ids"],
                yours: yoursTags,
                theirs: storedTags,
                toggle: true,
                note: loose ? loose + (loose === 1 ? " tag is" : " tags are") + " not in your library and will not be added" : undefined,
            });
        }
        return rows;
    },
};

const STUDIO_CONFIG: Array<[string, string]> = [
    ["name", "Name"],
    ["image", "Image"],
    ["url", "URL"],
    ["parent_studio", "Parent studio"],
];

export const studioAdapter: Adapter = {
    kind: "studio",
    noun: "studio",
    plural: "studios",
    path: "/studios/",
    configFields: STUDIO_CONFIG,
    configKey: "excludedStudioFields",
    configToKeys: (n) => (n === "url" ? ["url", "urls"] : n === "parent_studio" ? ["parent_studio", "parent_id"] : [n]),
    local: (raw) => {
        const img = str(raw.image_path);
        return {
            id: str(raw.id),
            name: str(raw.name),
            disambiguation: "",
            image: img && !DEFAULT_IMAGE.test(img) ? img : null,
            stashIds: (raw.stash_ids as StashIdInput[]) || [],
            raw,
        };
    },
    search: async (svc, q, endpoint) => resultList(await svc.stashBoxStudioQuery(q, endpoint), "scrapeSingleStudio"),
    candidate: (raw, local) => {
        const s = raw as ScrapedStudio;
        const L = local.raw;
        const facts: Fact[] = [];
        const agreements: string[] = [];
        let score = 0;
        const name = str(s.name);
        const nameMatch = norm(name) === norm(local.name);
        if (nameMatch) {
            score += 4;
            agreements.push("Name");
        } else if (list(L.aliases).some((a) => norm(a) === norm(name))) {
            score += 2;
            agreements.push("Alias");
        }
        const parent = str(s.parent?.name);
        if (parent) {
            const mine = str((L.parent_studio as { name?: string } | null)?.name);
            const agrees = !!mine && norm(mine) === norm(parent);
            facts.push({ key: "parent", label: "Part of", value: parent, agrees });
            if (agrees) {
                score += 2;
                agreements.push("Parent");
            }
        }
        const urls = s.urls || [];
        if (urls.length) {
            let host = "";
            try {
                host = new URL(urls[0]).hostname.replace(/^www\./, "");
            } catch {
                host = urls[0];
            }
            const mine = list(L.urls).map(norm);
            const agrees = urls.some((u) => mine.indexOf(norm(u)) !== -1);
            facts.push({ key: "url", label: "Site", value: host, agrees });
            if (agrees) {
                score += 2;
                agreements.push("URL");
            }
        }
        return {
            raw,
            name,
            disambiguation: "",
            images: s.image ? [s.image] : [],
            remoteId: str(s.remote_site_id),
            facts,
            agreements,
            score,
            nameMatch,
        };
    },
    rows: (local, cand) => {
        const s = cand.raw as ScrapedStudio;
        const L = local.raw;
        const tags = (s.tags || []) as Array<{ stored_id?: string | null; name?: string | null }>;
        const stored = tags.filter((t) => t.stored_id).map((t) => str(t.name));
        const loose = tags.length - stored.length;
        const rows: FieldRow[] = [
            {
                key: "image",
                label: "Logo",
                shape: "image",
                excl: ["image"],
                yours: local.image ? [local.image] : [],
                theirs: cand.images,
                toggle: true,
            },
            { key: "name", label: "Name", shape: "text", excl: ["name"], yours: [local.name], theirs: [str(s.name)], toggle: true },
            {
                key: "parent_id",
                label: "Parent studio",
                shape: "text",
                excl: ["parent_id"],
                yours: [str((L.parent_studio as { name?: string } | null)?.name)].filter(Boolean),
                theirs: [str(s.parent?.name)].filter(Boolean),
                toggle: true,
            },
            { key: "urls", label: "URLs", shape: "list", excl: ["urls"], yours: list(L.urls), theirs: list(s.urls), toggle: true },
            {
                key: "aliases",
                label: "Aliases",
                shape: "list",
                excl: ["aliases"],
                yours: list(L.aliases),
                theirs: str(s.aliases)
                    .split(",")
                    .map((a) => a.trim())
                    .filter(Boolean),
                toggle: true,
            },
            {
                key: "details",
                label: "Details",
                shape: "long",
                excl: ["details"],
                yours: [str(L.details)].filter(Boolean),
                theirs: [str(s.details)].filter(Boolean),
                toggle: true,
            },
        ];
        if (tags.length) {
            rows.push({
                key: "tag_ids",
                label: "Tags",
                shape: "list",
                excl: ["tag_ids"],
                yours: ((L.tags as Array<{ name?: string }>) || []).map((t) => str(t.name)),
                theirs: stored,
                toggle: true,
                note: loose ? loose + (loose === 1 ? " tag is" : " tags are") + " not in your library and will not be added" : undefined,
            });
        }
        return rows;
    },
};

const TAG_CONFIG: Array<[string, string]> = [
    ["name", "Name"],
    ["description", "Description"],
    ["aliases", "Aliases"],
    ["parent_tags", "Parent tags"],
];

export const tagAdapter: Adapter = {
    kind: "tag",
    noun: "tag",
    plural: "tags",
    path: "/tags/",
    configFields: TAG_CONFIG,
    configKey: "excludedTagFields",
    configToKeys: (n) => (n === "parent_tags" ? ["parent_tags", "parent_ids"] : [n]),
    local: (raw) => {
        const img = str(raw.image_path);
        return {
            id: str(raw.id),
            name: str(raw.name),
            disambiguation: "",
            image: img && !DEFAULT_IMAGE.test(img) ? img : null,
            stashIds: (raw.stash_ids as StashIdInput[]) || [],
            raw,
        };
    },
    search: async (svc, q, endpoint) => resultList(await svc.stashBoxTagQuery(q, endpoint), "scrapeSingleTag"),
    candidate: (raw, local) => {
        const s = raw as ScrapedTag;
        const L = local.raw;
        const facts: Fact[] = [];
        const agreements: string[] = [];
        let score = 0;
        const name = str(s.name);
        const nameMatch = norm(name) === norm(local.name);
        if (nameMatch) {
            score += 4;
            agreements.push("Name");
        } else if (
            list(s.alias_list).some((a) => norm(a) === norm(local.name)) ||
            list(L.aliases).some((a) => norm(a) === norm(name))
        ) {
            score += 2;
            agreements.push("Alias");
        }
        const parent = str(s.parent?.name);
        if (parent) {
            const mine = ((L.parents as Array<{ name?: string }>) || []).map((p) => norm(str(p.name)));
            const agrees = mine.indexOf(norm(parent)) !== -1;
            facts.push({ key: "parent", label: "Under", value: parent, agrees });
            if (agrees) {
                score += 2;
                agreements.push("Parent");
            }
        }
        const n = list(s.alias_list).length;
        if (n) facts.push({ key: "aliases", label: "Aliases", value: String(n) });
        return {
            raw,
            name,
            disambiguation: str(s.description),
            images: [],
            remoteId: str(s.remote_site_id),
            facts,
            agreements,
            score,
            nameMatch,
        };
    },
    rows: (local, cand) => {
        const s = cand.raw as ScrapedTag;
        const L = local.raw;
        return [
            { key: "name", label: "Name", shape: "text", excl: ["name"], yours: [local.name], theirs: [str(s.name)], toggle: true },
            {
                key: "description",
                label: "Description",
                shape: "long",
                excl: ["description"],
                yours: [str(L.description)].filter(Boolean),
                theirs: [str(s.description)].filter(Boolean),
                toggle: true,
            },
            { key: "aliases", label: "Aliases", shape: "list", excl: ["aliases"], yours: list(L.aliases), theirs: list(s.alias_list), toggle: true },
            {
                key: "parent_ids",
                label: "Parent tag",
                shape: "list",
                excl: ["parent_ids"],
                yours: ((L.parents as Array<{ name?: string }>) || []).map((p) => str(p.name)),
                theirs: [str(s.parent?.name)].filter(Boolean),
                toggle: true,
            },
        ];
    },
};

export const ADAPTERS: Record<Kind, Adapter> = {
    performer: performerAdapter,
    studio: studioAdapter,
    tag: tagAdapter,
};

/* Rank: most agreeing facts first, StashDB's own order breaking ties. */
export function rank(cands: Candidate[]): Candidate[] {
    return cands
        .map((c, i) => ({ c, i }))
        .sort((a, b) => b.c.score - a.c.score || a.i - b.i)
        .map((x) => x.c);
}

/* The one candidate the desk may pick by itself: the only result whose
   name is the local item's name, and only when none of its facts
   contradicts what the item already has (a StashDB "Mia Skye" born in
   another year is another Mia Skye). Picked, never saved: the queue
   says it was picked by name, and Save all lists it for a yes. */
export function namePick(cands: Candidate[]): number {
    let hit = -1;
    for (let i = 0; i < cands.length; i++) {
        if (cands[i].nameMatch) {
            if (hit !== -1) return -1;
            hit = i;
        }
    }
    return hit >= 0 && (cands[hit].conflicts || 0) > 0 ? -1 : hit;
}
