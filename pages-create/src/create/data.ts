/*
   Every read this page makes, through Stash's own Apollo client and, where
   Stash has one, Stash's own document.

   The owned page does its work through GraphQL rather than through Stash's
   hidden form: the stash-box search is Stash's `ScrapeSinglePerformer`
   document with a `stash_box_endpoint` source (exactly what
   `stashBoxPerformerQuery` sends), a site scraper is the same document
   with a `scraper_id`, a pasted link is `ScrapePerformerURL`, and the
   duplicate check is one small `findPerformers` by name or alias.

   Every search is `network-only`. A repeated query answered from Apollo's
   cache never reaches `window.fetch`, which cost The Mint a round of
   stale results; this page does not read fetch, but a stale cache answer
   would be just as wrong here.
*/
import { apolloClient, gqlDoc, readConfig, stashDocument } from "../plugin-api";
import { storedTagIds, withLibraryTagNames } from "./model";
import type { PerformerRecord, Scraped, Source, StoredLists } from "./model";

function client() {
    const c = apolloClient();
    if (!c) throw new Error("Stash's data client is not available on this page.");
    return c;
}

function errorText(e: unknown): string {
    if (!e) return "unknown error";
    const m = (e as { message?: string }).message;
    return plainError(String(m || e));
}

/* Stash passes a stash-box's failure on as the stash-box client's own
   error, an object in JSON: {"networkErrors":{"code":503,"message":
   "Response body ..."},"graphqlErrors":null}. That is said in words: the
   error number and what the stash-box said, unless what it said is a web
   page; for a refused key, where the key is set. Anything else is left
   as Stash wrote it. */
export function plainError(text: string): string {
    const t = String(text || "").replace(/^GraphQL error: /, "");
    const at = t.indexOf("{");
    if (at < 0) return t;
    let o: unknown;
    try {
        o = JSON.parse(t.slice(at));
    } catch {
        return t;
    }
    if (!o || typeof o !== "object" || !("networkErrors" in o || "graphqlErrors" in o)) return t;
    const r = o as {
        networkErrors?: { code?: number; message?: string } | null;
        graphqlErrors?: Array<{ message?: string } | null> | null;
    };
    const lead = t.slice(0, at);
    const said = (r.graphqlErrors || []).map((g) => (g && g.message ? String(g.message).trim() : "")).filter(Boolean);
    if (said.length) return lead + said.join("; ");
    const n = r.networkErrors;
    if (!n) return t;
    let body = String(n.message || "")
        .replace(/^Response body\s*/i, "")
        .trim();
    if (/<[a-z!/][^>]*>/i.test(body)) body = "";
    if (body.length > 140) body = body.slice(0, 137).trim() + "...";
    let out = "failed with " + (n.code ? "error " + n.code : "an error") + (body ? " (" + body + ")" : "");
    if (n.code === 401 || n.code === 403) out += "; check its API key under Settings, Metadata providers";
    return lead + out;
}

export class ReadError extends Error {}

async function run<T>(query: unknown, variables: Record<string, unknown>, policy = "network-only"): Promise<T> {
    if (!query) throw new ReadError("This Stash does not publish the query this page needs.");
    try {
        const r = await client().query({ query, variables, fetchPolicy: policy });
        return (r.data || {}) as T;
    } catch (e) {
        throw new ReadError(errorText(e));
    }
}

/* ---------- sources ---------- */

const CONFIG_Q = "query RefractCreateBoxes { configuration { general { stashBoxes { name endpoint } } } }";

interface ScraperRow {
    id: string;
    name: string;
    performer?: { supported_scrapes?: string[] | null; urls?: string[] | null } | null;
}

export interface Sources {
    boxes: Source[];
    scrapers: Source[];
    urlPatterns: string[];
}

/* `fresh` after "Reload scrapers": the scraper list changes on the server,
   and a cache-first read would answer with the list from before. */
export async function loadSources(fresh = false): Promise<Sources> {
    const [cfg, list] = await Promise.all([
        /* From Stash's own cached configuration, never a query that writes
           this part over it (readConfig). */
        readConfig<{ configuration?: { general?: { stashBoxes?: Array<{ name?: string; endpoint: string }> } } }>(CONFIG_Q)
            .then((c) => c || {})
            .catch((e) => {
                throw new ReadError(errorText(e));
            }),
        run<{ listScrapers?: ScraperRow[] }>(stashDocument("ListPerformerScrapersDocument"), {}, fresh ? "network-only" : "cache-first"),
    ]);
    const boxesRaw = (cfg.configuration && cfg.configuration.general && cfg.configuration.general.stashBoxes) || [];
    const boxes: Source[] = boxesRaw.map((b, index) => ({
        kind: "box",
        endpoint: b.endpoint,
        /* Stash's stashboxDisplayName: the name, or "Stash-Box #n" when the
           author left it blank. */
        name: b.name || "Stash-Box #" + (index + 1),
        index,
    }));
    const rows = list.listScrapers || [];
    const scrapers: Source[] = rows
        .filter((s) => !!(s.performer && (s.performer.supported_scrapes || []).indexOf("NAME") >= 0))
        .map((s) => ({ kind: "scraper", id: s.id, name: s.name }));
    const urlPatterns: string[] = [];
    for (const s of rows) for (const u of (s.performer && s.performer.urls) || []) urlPatterns.push(u);
    return { boxes, scrapers, urlPatterns };
}

export async function reloadScrapers(): Promise<void> {
    const c = client();
    const m = stashDocument("ReloadScrapersDocument");
    if (!m || !c.mutate) throw new ReadError("This Stash cannot reload scrapers from here.");
    await c.mutate({ mutation: m });
}

/* ---------- the performer on the Edit page ---------- */

/* The performer as the server holds it now, through Stash's own
   FindPerformer document, when the Edit page opens. The copy Stash's
   performer page holds can be older than the server's (a change made in
   another tab or by a plugin), and the page measures every change against
   what it opened with. The answer also refreshes Stash's cached copy. */
export async function readPerformer(id: string): Promise<PerformerRecord> {
    const d = await run<{ findPerformer?: PerformerRecord | null }>(stashDocument("FindPerformerDocument"), { id });
    if (!d.findPerformer) throw new ReadError("Stash has no performer " + id + ".");
    return d.findPerformer;
}

const LISTS_Q =
    "query RefractEditLists($id: ID!) { findPerformer(id: $id) { id name alias_list urls tags { id name } stash_ids { endpoint stash_id updated_at } } }";

/* The performer's lists as the server holds them as a save goes out
   (model.ts rebaseLists). Not written into Apollo's cache: the save's own
   answer does that. */
export async function readStoredLists(id: string): Promise<StoredLists> {
    const d = await run<{ findPerformer?: StoredLists | null }>(gqlDoc(LISTS_Q), { id }, "no-cache");
    if (!d.findPerformer) throw new ReadError("Stash no longer has this performer.");
    return d.findPerformer;
}

/* ---------- search ---------- */

const TAG_NAMES_Q = "query RefractCreateTagNames($ids: [ID!]) { findTags(ids: $ids, filter: { per_page: -1 }) { tags { id name } } }";

/* The library's names for the tags Stash matched (model.ts
   withLibraryTagNames). One read of your own library per answer; if it
   fails the records keep the scraped spelling. */
async function libraryTagNames(recs: Scraped[]): Promise<Scraped[]> {
    const ids = storedTagIds(recs);
    if (!ids.length) return recs;
    try {
        const d = await run<{ findTags?: { tags?: Array<{ id: string; name: string }> } }>(gqlDoc(TAG_NAMES_Q), { ids });
        const names: Record<string, string> = {};
        for (const t of (d.findTags && d.findTags.tags) || []) names[String(t.id)] = t.name;
        return recs.map((r) => withLibraryTagNames(r, names));
    } catch {
        return recs;
    }
}

export async function search(source: Source, query: string): Promise<Scraped[]> {
    const doc = stashDocument("ScrapeSinglePerformerDocument");
    const src =
        source.kind === "box"
            ? { stash_box_endpoint: source.endpoint }
            : source.kind === "scraper"
              ? { scraper_id: source.id }
              : null;
    if (!src) return [];
    const d = await run<{ scrapeSinglePerformer?: Scraped[] }>(doc, {
        source: src,
        input: { query },
    });
    return libraryTagNames((d.scrapeSinglePerformer || []).filter(Boolean));
}

export function looksLikeLink(text: string): boolean {
    return /^https?:\/\/\S+$/i.test(text.trim());
}

/* Whether a scraper claims the link: a scraper's URL pattern is a piece
   of the address, as Stash's own form checks before it offers to scrape
   (urlScrapable). */
export function linkScraped(url: string, patterns: Array<string | null | undefined>): boolean {
    return patterns.some((p) => !!p && url.indexOf(p) >= 0);
}

function hostOf(url: string): string {
    try {
        return new URL(url).host || url;
    } catch {
        return url;
    }
}

/* A link no scraper claims is not sent: Stash 0.32 answers it with an
   internal error ("runtime error: index out of range"). If the scrapers
   cannot be listed, Stash is asked anyway and answers for itself. */
export async function scrapeLink(url: string): Promise<Scraped[]> {
    const u = url.trim();
    let patterns: string[] | null = null;
    try {
        patterns = (await loadSources()).urlPatterns;
    } catch {
        patterns = null;
    }
    if (patterns && !linkScraped(u, patterns)) throw new ReadError("No scraper reads links from " + hostOf(u) + ".");
    const d = await run<{ scrapePerformerURL?: Scraped | null }>(stashDocument("ScrapePerformerUrlDocument"), {
        url: u,
    });
    return d.scrapePerformerURL ? libraryTagNames([d.scrapePerformerURL]) : [];
}

/* A site scraper's search returns names; the record is a second read with
   the chosen result as `performer_input`, minus the fields Stash strips
   before it asks (PerformerEditPanel.onScrapePerformer). */
export async function readRecord(source: Source, picked: Scraped): Promise<Scraped> {
    if (source.kind !== "scraper") return picked;
    const input: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(picked)) {
        if (k === "__typename" || k === "images" || k === "tags" || k === "stored_id") continue;
        if (k === "image") continue;
        input[k] = v;
    }
    const d = await run<{ scrapeSinglePerformer?: Scraped[] }>(stashDocument("ScrapeSinglePerformerDocument"), {
        source: { scraper_id: source.id },
        input: { performer_input: input },
    });
    const list = d.scrapeSinglePerformer || [];
    if (!list.length) throw new ReadError(source.name + " returned nothing for this result.");
    return (await libraryTagNames([mergeRead(source, picked, list[0])]))[0];
}

function empty(v: unknown): boolean {
    return v === null || v === undefined || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length);
}

/* A link that is only a site's front page ("https://www.pornhub.com/") says
   nothing about the performer; a scraper that could not read the record
   answers with one. */
function frontPage(u: string): boolean {
    try {
        const x = new URL(u);
        return (x.pathname === "" || x.pathname === "/") && !x.search && !x.hash;
    } catch {
        return false;
    }
}

/* The read record, with what the picked result already showed kept where
   the read lacks it (review2-create N2: Pornhub read "Kenzie Anne" back as
   `{name: null, urls: ["https://www.pornhub.com/"]}` and the page composed
   a nameless performer). Stash's own scrape flow never clears a name the
   form holds; here the chip's name stays. Front-page links are dropped from
   both, not invented into the record. A read with no name on either side
   is not a record. */
export function mergeRead(source: Source, picked: Scraped, read: Scraped): Scraped {
    const out: Record<string, unknown> = { ...(read as unknown as Record<string, unknown>) };
    const from = picked as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(from)) {
        if (k === "__typename" || k === "urls") continue;
        if (empty(out[k]) && !empty(v)) out[k] = v;
    }
    const keep = (l: unknown) => (Array.isArray(l) ? (l as unknown[]).filter((u) => typeof u === "string" && u.trim() && !frontPage(u)) : []) as string[];
    const urls = keep(read.urls);
    out.urls = urls.length ? urls : keep(picked.urls);
    if (empty(out.name)) throw new ReadError(source.name + " could not read this record.");
    return out as unknown as Scraped;
}

/* ---------- your library ---------- */

export interface LocalPerformer {
    id: string;
    name: string;
    disambiguation?: string | null;
    gender?: string | null;
    scene_count?: number | null;
    alias_list?: string[] | null;
    image_path?: string | null;
}

const DUPES_Q =
    "query RefractCreateDupes($f: PerformerFilterType) { findPerformers(performer_filter: $f, filter: { per_page: 6, sort: \"scenes_count\", direction: DESC }) { count performers { id name disambiguation gender scene_count alias_list image_path } } }";

export interface Dupes {
    count: number;
    list: LocalPerformer[];
}

export async function findDupes(name: string): Promise<Dupes> {
    const v = name.trim();
    if (!v) return { count: 0, list: [] };
    const d = await run<{ findPerformers?: { count: number; performers: LocalPerformer[] } }>(gqlDoc(DUPES_Q), {
        f: {
            name: { value: v, modifier: "EQUALS" },
            OR: { aliases: { value: v, modifier: "EQUALS" } },
        },
    });
    const r = d.findPerformers;
    return r ? { count: r.count, list: r.performers || [] } : { count: 0, list: [] };
}

/* Read a file as a data URL, the way Stash's own ImageInput does
   (ImageUtils.onImageChange), so a file goes to performerCreate exactly as
   it would from Stash's form. */
export function fileToDataURL(file: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onloadend = () => resolve(String(r.result || ""));
        r.onerror = () => reject(new Error("The file could not be read."));
        r.readAsDataURL(file);
    });
}
