import {
    BACK_FIELD,
    FRONT_FIELD,
    parsedField,
    type BackPicture,
    type CustomFields,
    type FrontPicture,
} from "./contract";

/*
   Everything this bundle says to the server goes through Stash's own Apollo
   client (`PluginApi.utils.StashService.getClient`), not a private fetch.
   The point is the cache: a mutation that selects `image_path` and
   `custom_fields` back is merged into Stash's `Performer:<id>` by Apollo
   itself, so the owned page, Stash's own page and anything else reading
   that performer repaint from the same answer without a reload.
*/

interface ApolloClientLike {
    query: (o: { query: unknown; variables?: Record<string, unknown>; fetchPolicy?: string }) => Promise<{
        data?: unknown;
        errors?: Array<{ message?: string }>;
    }>;
    mutate: (o: { mutation: unknown; variables?: Record<string, unknown> }) => Promise<{
        data?: unknown;
        errors?: Array<{ message?: string }>;
    }>;
}

interface PluginApiLike {
    utils?: { StashService?: { getClient?: () => ApolloClientLike } };
    libraries?: { Apollo?: { gql?: (l: TemplateStringsArray) => unknown } };
}

interface Bridge {
    narrow?: () => boolean;
}

function api(): PluginApiLike | undefined {
    return (window as unknown as { PluginApi?: PluginApiLike }).PluginApi;
}

export function bridge(): Bridge & Record<string, unknown> {
    return ((window as unknown as { __refractCardPicturesBridge?: Bridge }).__refractCardPicturesBridge ||
        {}) as Bridge & Record<string, unknown>;
}

function client(): ApolloClientLike {
    const c = api()?.utils?.StashService?.getClient?.();
    if (!c) throw new Error("Stash's data client is not available on this page");
    return c;
}

const docs: Record<string, unknown> = {};
function gql(text: string): unknown {
    if (docs[text]) return docs[text];
    const g = api()?.libraries?.Apollo?.gql;
    if (!g) throw new Error("Stash's GraphQL parser is not available on this page");
    docs[text] = g([text] as unknown as TemplateStringsArray);
    return docs[text];
}

/* The server's own words, wherever Apollo put them. */
export function errorText(err: unknown): string {
    const e = err as {
        graphQLErrors?: Array<{ message?: string }>;
        networkError?: { result?: { errors?: Array<{ message?: string }> }; message?: string };
        message?: string;
    };
    const parts: string[] = [];
    (e?.graphQLErrors || []).forEach((g) => g?.message && parts.push(g.message));
    (e?.networkError?.result?.errors || []).forEach((g) => g?.message && parts.push(g.message));
    if (!parts.length && e?.networkError?.message) parts.push(e.networkError.message);
    if (!parts.length && e?.message) parts.push(e.message);
    if (!parts.length) parts.push(String(err || "unknown error"));
    return parts.join("; ");
}

/* ── Custom fields: does this server have them? ──────────────────────
   They landed in Stash 0.28. Older servers reject any document that names
   them, so the first read asks for them and, refused for that reason,
   asks again without and remembers. refract.js keeps the same answer for
   its own reads and shares it through the bridge. */
let narrow = false;
export function hasCustomFields(): boolean {
    if (narrow) return false;
    try {
        if (bridge().narrow?.()) return false;
    } catch {
        /* the bridge is an optimisation */
    }
    return true;
}

export const NO_CUSTOM_FIELDS =
    "This Stash has no custom fields, so a card-only crop and a per-performer back cannot be saved. " +
    "Stash 0.28 or newer supports them; replacing the image works on every version.";

export interface SceneItem {
    id: string;
    title: string;
    url: string;
}
export interface PhotoItem {
    id: string;
    title: string;
    url: string;
    thumb: string;
}
export interface PerformerPics {
    id: string;
    name: string;
    image: string | null;
    hasImage: boolean;
    cf: CustomFields;
    scenes: SceneItem[];
    photos: PhotoItem[];
    narrow: boolean;
}

function queryText(full: boolean): string {
    return `query RefractCardPictures($id: ID!) {
  findPerformer(id: $id) { id name image_path${full ? " custom_fields" : ""} }
  findScenes(scene_filter: { performers: { value: [$id], modifier: INCLUDES } }, filter: { per_page: 12, sort: "rating", direction: DESC }) { scenes { id title paths { screenshot } } }
  findImages(image_filter: { performers: { value: [$id], modifier: INCLUDES } }, filter: { per_page: 12, sort: "rating", direction: DESC }) { images { id title paths { thumbnail image } } }
}`;
}

interface QueryData {
    findPerformer?: { id: string; name?: string; image_path?: string | null; custom_fields?: CustomFields } | null;
    findScenes?: { scenes?: Array<{ id: string; title?: string | null; paths?: { screenshot?: string | null } }> };
    findImages?: {
        images?: Array<{ id: string; title?: string | null; paths?: { thumbnail?: string | null; image?: string | null } }>;
    };
}

/* "no-cache", not "network-only": these scenes and images ask for one or
   two of their `paths`, and written into Stash's cache that partial object
   would replace the whole `paths` the scene cards below were drawn from
   (Apollo warns that cache data may be lost, and the cards lose their
   previews). This read is the sheet's own and nothing else wants it. */
async function runQuery(id: string): Promise<{ data: QueryData; full: boolean }> {
    const full = hasCustomFields();
    try {
        const r = await client().query({ query: gql(queryText(full)), variables: { id }, fetchPolicy: "no-cache" });
        return { data: (r.data || {}) as QueryData, full };
    } catch (err) {
        if (full && /custom_fields/.test(errorText(err))) {
            narrow = true;
            const r = await client().query({ query: gql(queryText(false)), variables: { id }, fetchPolicy: "no-cache" });
            return { data: (r.data || {}) as QueryData, full: false };
        }
        throw err;
    }
}

export async function fetchPics(id: string): Promise<PerformerPics> {
    const { data, full } = await runQuery(id);
    const p = data.findPerformer;
    if (!p) throw new Error("this performer was not found");
    const image = p.image_path || null;
    return {
        id: String(p.id),
        name: p.name || "",
        image,
        hasImage: !!image && !/[?&]default=true/.test(image),
        cf: full ? p.custom_fields || {} : null,
        scenes: (data.findScenes?.scenes || [])
            .filter((s) => s.paths && s.paths.screenshot)
            .map((s) => ({ id: String(s.id), title: s.title || "", url: String(s.paths!.screenshot) })),
        photos: (data.findImages?.images || [])
            .filter((i) => i.paths && (i.paths.image || i.paths.thumbnail))
            .map((i) => ({
                id: String(i.id),
                title: i.title || "",
                url: String(i.paths!.image || i.paths!.thumbnail),
                thumb: String(i.paths!.thumbnail || i.paths!.image),
            })),
        narrow: !full,
    };
}

/* The performer's image path as the server has it at this moment, for the
   check just before a save that cuts the performer's own picture. Stash
   puts the performer's last update time in the path (`?t=`), so a path
   that differs from the one the sheet loaded means the performer was
   saved somewhere else since, perhaps with a new image. */
export async function imageNow(id: string): Promise<string | null> {
    const r = await client().query({
        query: gql(`query RefractCardPicturesImage($id: ID!) { findPerformer(id: $id) { id image_path } }`),
        variables: { id },
        fetchPolicy: "no-cache",
    });
    const p = (r.data as { findPerformer?: { image_path?: string | null } | null } | undefined)?.findPerformer;
    if (!p) throw new Error("this performer was not found");
    return p.image_path || null;
}

/* ── Saving ───────────────────────────────────────────────────────────
   One mutation per save, so a save either happened whole or not at all:
   "Replace the image" sends the new image AND the removal of the card
   crop in the same performerUpdate. The id coming back is the only thing
   that says the row was written; a resolver that fails on this nullable
   field answers with data and errors, and that is a failure. */

export interface Saved {
    image: string | null;
    cf: CustomFields;
}

async function update(id: string, vars: { image?: string; cf?: Record<string, unknown> }): Promise<Saved> {
    const full = hasCustomFields();
    const fields = full ? "id image_path custom_fields" : "id image_path";
    const decl: string[] = ["$id: ID!"];
    const inner: string[] = ["id: $id"];
    if (vars.image !== undefined) {
        decl.push("$image: String");
        inner.push("image: $image");
    }
    if (vars.cf !== undefined) {
        decl.push("$cf: CustomFieldsInput");
        inner.push("custom_fields: $cf");
    }
    const text = `mutation RefractCardPicturesSave(${decl.join(", ")}) {
  performerUpdate(input: { ${inner.join(", ")} }) { ${fields} }
}`;
    let res;
    try {
        res = await client().mutate({ mutation: gql(text), variables: { id, ...vars } });
    } catch (err) {
        throw new Error(errorText(err));
    }
    const out = (res && (res.data as { performerUpdate?: { id?: string; image_path?: string; custom_fields?: CustomFields } }))
        ?.performerUpdate;
    if (!out || !out.id) {
        throw new Error((res && res.errors && res.errors[0] && res.errors[0].message) || "the server did not confirm the change");
    }
    return { image: out.image_path || null, cf: full ? out.custom_fields || {} : null };
}

function fieldWrite(key: string, value: unknown): Record<string, unknown> {
    return value ? { partial: { [key]: JSON.stringify(value) } } : { remove: [key] };
}

export function saveFront(id: string, value: FrontPicture | null): Promise<Saved> {
    if (!hasCustomFields()) return Promise.reject(new Error(NO_CUSTOM_FIELDS));
    return update(id, { cf: fieldWrite(FRONT_FIELD, value) });
}

export function saveBack(id: string, value: BackPicture | null): Promise<Saved> {
    if (!hasCustomFields()) return Promise.reject(new Error(NO_CUSTOM_FIELDS));
    return update(id, { cf: fieldWrite(BACK_FIELD, value) });
}

/* The new image and the end of the card crop, together. On a server with
   no custom fields there is no crop to remove and the image goes alone. */
export function replaceImage(id: string, dataUrl: string): Promise<Saved> {
    return hasCustomFields()
        ? update(id, { image: dataUrl, cf: { remove: [FRONT_FIELD] } })
        : update(id, { image: dataUrl });
}

/* ── After a save ─────────────────────────────────────────────────────
   One event, whatever was saved, carrying both sides as stored now, so a
   listener never has to ask which one changed. */
export const EVENT = "refract:card-pictures";

export function announce(id: string, cf: CustomFields): void {
    try {
        window.dispatchEvent(
            new CustomEvent(EVENT, {
                detail: {
                    id: String(id),
                    front: parsedField(cf, FRONT_FIELD),
                    back: parsedField(cf, BACK_FIELD),
                },
            })
        );
    } catch {
        /* an engine without CustomEvent has bigger problems */
    }
}
