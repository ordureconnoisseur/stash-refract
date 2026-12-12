/*
   The picture Stash will give a performer created without one, shown on
   the preview card before it exists.

   How Stash picks it (v0.31.1, internal/api/images.go,
   getDefaultPerformerImage, served by /performer/<id>/image?default=true):
   - SFW content mode: one silhouette for everyone (performer_sfw).
   - A custom performer image folder with files in it: a file chosen by the
     name alone, out of however many the folder holds.
   - Otherwise one of Stash's own pictures, chosen by
     FNV-64a(name) mod the size of a box: male and transgender male get the
     male box (6 pictures), everyone else, unset included, the main box
     (30 pictures).

   The picture is only served for a stored performer, by that performer's
   OWN name and gender. So the page borrows: it finds a performer already in
   the library whose name and gender land on the same picture, and uses
   that performer's `?default=true` URL. The bytes are then exactly the ones
   Stash will serve for the new performer, and the URL carries
   `default=true`, so the theme treats it as the placeholder it is (the
   accent recolour, no crop guide), as on every library card.

   The page cannot see the custom folder's contents, and Stash's boxes may
   change between releases, so the rule is checked against the server
   once, on two pairs of library performers: two the rule puts on the same
   picture must be served the same bytes, and two it puts on different
   pictures must not. Same everywhere means one picture for everyone (any
   library performer will do); a failed check, an empty library or no
   performer on our picture fall back to Stash's own neutral silhouette
   (the SFW one), which the caption already explains.

   What it reads, and what it leaves alone: the SFW setting comes from
   Stash's own cached configuration (readConfig), never from a query that
   would write part of the configuration over Stash's copy. The library is
   read a page of PAGE performers at a time (ids and names only), and only
   until a performer on the picture asked for turns up, MAX_PAGES pages at
   most; the male box is read through a gender filter. Nothing it reads
   goes into Apollo's cache. On the Edit page a performer whose name and
   gender are still the stored ones needs none of this: Stash serves that
   performer's own default picture (ownDefaultFace).
*/
import { apolloClient, gqlDoc, readConfig } from "../plugin-api";

const MAIN_BOX = 30;
const MALE_BOX = 6;
const PAGE = 100;
const MAX_PAGES = 5;

/* Stash's own neutral silhouette (internal/static/performer_sfw/performer.svg,
   Font Awesome Free "user", CC BY 4.0), white like Stash's. The fragment
   carries `default=true` so the theme's placeholder rules match it too. */
const SILHOUETTE =
    "data:image/svg+xml," +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-136 -284 720 1080"><path d="M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-45.7 48C79.8 304 0 383.8 0 482.3C0 498.7 13.3 512 29.7 512l388.6 0c16.4 0 29.7-13.3 29.7-29.7C448 383.8 368.2 304 269.7 304l-91.4 0z" fill="#fff"/></svg>'
    ) +
    "#default=true";

export function fnv64a(s: string): bigint {
    const bytes = new TextEncoder().encode(s);
    let h = BigInt("0xcbf29ce484222325");
    const prime = BigInt("0x100000001b3");
    const mask = BigInt("0xffffffffffffffff");
    for (let i = 0; i < bytes.length; i++) {
        h ^= BigInt(bytes[i]);
        h = (h * prime) & mask;
    }
    return h;
}

function isMale(gender: string | null | undefined): boolean {
    return gender === "MALE" || gender === "TRANSGENDER_MALE";
}

/* Which picture the rule gives a name and gender: "m3", "f17". */
export function slot(name: string, gender: string | null | undefined): string {
    const male = isMale(gender);
    const n = male ? MALE_BOX : MAIN_BOX;
    return (male ? "m" : "f") + String(fnv64a(name) % BigInt(n));
}

type Box = "main" | "male";

interface Table {
    bySlot: Record<string, string>;
    members: Record<string, string[]>;
    pages: number;
    ended: boolean;
}

const SFW_Q = "query RefractSfwMode { configuration { interface { sfwContentMode } } }";
const PAGE_Q: Record<Box, string> =
    {
        main: "query RefractDefaultFaces($page: Int!) { findPerformers(filter: { per_page: " + PAGE + ", page: $page, sort: \"id\", direction: ASC }) { performers { id name gender } } }",
        male: "query RefractDefaultFacesMale($page: Int!) { findPerformers(filter: { per_page: " + PAGE + ", page: $page, sort: \"id\", direction: ASC }, performer_filter: { gender: { value_list: [MALE, TRANSGENDER_MALE], modifier: INCLUDES } }) { performers { id name gender } } }",
    };

function url(id: string): string {
    return "/performer/" + encodeURIComponent(id) + "/image?default=true";
}

async function bytesOf(id: string): Promise<string> {
    const r = await fetch(url(id), { credentials: "same-origin" });
    if (!r.ok) throw new Error("status " + r.status);
    const b = new Uint8Array(await r.arrayBuffer());
    /* A cheap fingerprint is enough to tell two pictures apart. */
    let h = 0;
    for (let i = 0; i < b.length; i++) h = (h * 31 + b[i]) | 0;
    return b.length + ":" + h;
}

const tables: Record<Box, Table> = {
    main: { bySlot: {}, members: {}, pages: 0, ended: false },
    male: { bySlot: {}, members: {}, pages: 0, ended: false },
};
let anyId: string | null = null;

/* One read at a time, so two lookups never fetch the same page. */
let chain: Promise<unknown> = Promise.resolve();
function serial<T>(f: () => Promise<T>): Promise<T> {
    const r = chain.then(f, f);
    chain = r.catch(() => undefined);
    return r;
}

/* The next page of a box into its table. False when there is no more to
   read, or no more this page will read. */
async function readPage(box: Box): Promise<boolean> {
    const t = tables[box];
    if (t.ended || t.pages >= MAX_PAGES) return false;
    const c = apolloClient();
    const doc = gqlDoc(PAGE_Q[box]);
    if (!c || !doc) {
        t.ended = true;
        return false;
    }
    const r = await c.query({ query: doc, variables: { page: t.pages + 1 }, fetchPolicy: "no-cache" });
    t.pages++;
    const d = (r.data || {}) as { findPerformers?: { performers?: Array<{ id: string; name: string; gender?: string | null }> } };
    const list = (d.findPerformers && d.findPerformers.performers) || [];
    if (list.length < PAGE) t.ended = true;
    for (const p of list) {
        const id = String(p.id);
        if (!anyId) anyId = id;
        if (isMale(p.gender) !== (box === "male")) continue;
        const k = slot(p.name, p.gender);
        if (!t.bySlot[k]) t.bySlot[k] = id;
        (t.members[k] = t.members[k] || []).push(id);
    }
    return true;
}

type Mode = "rule" | "one" | "none";
let pending: Promise<Mode> | null = null;

/* Whether the rule holds on this server, read once a page. */
function mode(): Promise<Mode> {
    if (pending) return pending;
    pending = (async (): Promise<Mode> => {
        const cfg = await readConfig<{ configuration?: { interface?: { sfwContentMode?: boolean | null } } }>(SFW_Q).catch(() => null);
        const sfw = !!(cfg && cfg.configuration && cfg.configuration.interface && cfg.configuration.interface.sfwContentMode);
        const main = tables.main;
        /* The check: a pair on one picture, and one on another. */
        const pair = () => {
            const shared = Object.keys(main.members).find((k) => main.members[k].length >= 2);
            const other = shared ? Object.keys(main.bySlot).find((k) => k !== shared) : undefined;
            return shared && other ? { shared, other } : null;
        };
        await serial(async () => {
            if (!main.pages) await readPage("main");
            if (sfw) return;
            while (!pair() && (await readPage("main"))) {
                /* read on */
            }
        });
        if (!anyId) return "none";
        if (sfw) return "one";
        const p = pair();
        if (!p) return "none";
        const [a, b, x] = await Promise.all([bytesOf(main.members[p.shared][0]), bytesOf(main.members[p.shared][1]), bytesOf(main.bySlot[p.other])]);
        if (a !== b) return "none";
        if (a === x) return "one";
        return "rule";
    })().catch(() => "none" as const);
    return pending;
}

/* A library performer on this picture: from what has been read, or by
   reading on, a page at a time, until one turns up. */
function find(k: string): Promise<string | null> {
    const box: Box = k[0] === "m" ? "male" : "main";
    return serial(async () => {
        const t = tables[box];
        while (!t.bySlot[k] && (await readPage(box))) {
            /* read on */
        }
        return t.bySlot[k] || null;
    });
}

/* The URL to show for a performer with this name and gender. Resolves to
   Stash's own silhouette when the server's choice cannot be known. */
export async function defaultFace(name: string, gender: string | null | undefined): Promise<string> {
    try {
        const m = await mode();
        if (m === "one" && anyId) return url(anyId);
        if (m === "rule") {
            const id = await find(slot(name, gender));
            if (id) return url(id);
        }
    } catch {
        /* the silhouette */
    }
    return SILHOUETTE;
}

/* A stored performer's own default picture, which Stash serves for its
   stored name and gender: exact, whatever the server's setup, and free. */
export function ownDefaultFace(id: string): string {
    return url(id);
}

export const DEFAULT_SILHOUETTE = SILHOUETTE;
