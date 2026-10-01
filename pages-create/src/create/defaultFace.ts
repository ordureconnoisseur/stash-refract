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
*/
import { apolloClient, gqlDoc } from "../plugin-api";

const MAIN_BOX = 30;
const MALE_BOX = 6;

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

interface Lib {
    mode: "rule" | "one" | "none";
    any: string | null;
    bySlot: Record<string, string>;
}

const Q =
    "query RefractCreateDefaults { configuration { interface { sfwContentMode } } findPerformers(filter: { per_page: -1, sort: \"id\", direction: ASC }) { performers { id name gender } } }";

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

let pending: Promise<Lib> | null = null;

function load(): Promise<Lib> {
    if (pending) return pending;
    pending = (async (): Promise<Lib> => {
        const c = apolloClient();
        const doc = gqlDoc(Q);
        if (!c || !doc) return { mode: "none", any: null, bySlot: {} };
        const r = await c.query({ query: doc, variables: {}, fetchPolicy: "network-only" });
        const d = (r.data || {}) as {
            configuration?: { interface?: { sfwContentMode?: boolean | null } };
            findPerformers?: { performers?: Array<{ id: string; name: string; gender?: string | null }> };
        };
        const list = (d.findPerformers && d.findPerformers.performers) || [];
        if (!list.length) return { mode: "none", any: null, bySlot: {} };
        const any = String(list[0].id);
        if (d.configuration && d.configuration.interface && d.configuration.interface.sfwContentMode) {
            return { mode: "one", any, bySlot: {} };
        }
        const bySlot: Record<string, string> = {};
        const members: Record<string, string[]> = {};
        for (const p of list) {
            const k = slot(p.name, p.gender);
            if (!bySlot[k]) bySlot[k] = String(p.id);
            (members[k] = members[k] || []).push(String(p.id));
        }
        /* The check: a pair on one picture, and a pair on two. */
        const shared = Object.keys(members).find((k) => k[0] === "f" && members[k].length >= 2);
        const keys = Object.keys(bySlot).filter((k) => k[0] === "f");
        if (!shared || keys.length < 2) return { mode: "none", any, bySlot: {} };
        const other = keys.find((k) => k !== shared) as string;
        const [a, b, x] = await Promise.all([bytesOf(members[shared][0]), bytesOf(members[shared][1]), bytesOf(bySlot[other])]);
        if (a !== b) return { mode: "none", any, bySlot: {} };
        if (a === x) return { mode: "one", any, bySlot: {} };
        return { mode: "rule", any, bySlot };
    })().catch(() => ({ mode: "none" as const, any: null, bySlot: {} }));
    return pending;
}

/* The URL to show for a performer with this name and gender. Resolves to
   Stash's own silhouette when the server's choice cannot be known. */
export async function defaultFace(name: string, gender: string | null | undefined): Promise<string> {
    const lib = await load();
    if (lib.mode === "one" && lib.any) return url(lib.any);
    if (lib.mode === "rule") {
        const id = lib.bySlot[slot(name, gender)];
        if (id) return url(id);
    }
    return SILHOUETTE;
}

export const DEFAULT_SILHOUETTE = SILHOUETTE;
