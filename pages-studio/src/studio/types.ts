/*
   StudioDataFragment, as much of it as the owned page reads.

   Hand-declared rather than generated: the bundle has no access to
   Stash's codegen. Everything is optional on purpose, because a field
   disappearing from the fragment must degrade to a missing read-out,
   never to a throw. Two fields genuinely are absent on the running
   server: `scene_marker_count` and `o_counter_all` arrive after v0.31.1
   (git diff on graphql/data/studio.graphql between the tag and develop),
   so both are read through a fallback rather than assumed.

   The `_all` counts are the load-bearing discovery of this lane. Stash's
   own fragment already carries every count twice, at depth 0 and at
   depth -1, so the scope control's two figures come out of the props
   with no query at all. The theme's patched page asks the server for
   them (`refractEpFetchCounts`, refract.js) because from the DOM there
   is no other way to know.
*/

export interface SlimTag {
    id: string;
    name: string;
    aliases?: string[] | null;
    image_path?: string | null;
    parents?: Array<{ id: string; name: string }> | null;
}

export interface StashId {
    stash_id: string;
    endpoint: string;
    updated_at?: string | null;
}

export interface CustomFields {
    [key: string]: unknown;
}

export interface StudioRef {
    id: string;
    name: string;
    url?: string | null;
    urls?: string[] | null;
    image_path?: string | null;
}

export interface StudioData {
    id: string;
    name: string;
    url?: string | null;
    urls?: string[] | null;
    parent_studio?: StudioRef | null;
    child_studios?: StudioRef[] | null;
    ignore_auto_tag?: boolean | null;
    organized?: boolean | null;
    image_path?: string | null;
    scene_count?: number | null;
    scene_count_all?: number | null;
    image_count?: number | null;
    image_count_all?: number | null;
    gallery_count?: number | null;
    gallery_count_all?: number | null;
    performer_count?: number | null;
    performer_count_all?: number | null;
    group_count?: number | null;
    group_count_all?: number | null;
    scene_marker_count?: number | null;
    stash_ids?: StashId[] | null;
    details?: string | null;
    rating100?: number | null;
    favorite?: boolean | null;
    aliases?: string[] | null;
    tags?: SlimTag[] | null;
    o_counter?: number | null;
    o_counter_all?: number | null;
    custom_fields?: CustomFields | null;
}

export type TabKey =
    | "default"
    | "scenes"
    | "galleries"
    | "images"
    | "performers"
    | "groups"
    | "childstudios";

export const VALID_TABS: readonly TabKey[] = [
    "default",
    "scenes",
    "galleries",
    "images",
    "performers",
    "groups",
    "childstudios",
];

export interface StudioPageProps {
    studio: StudioData;
    tabKey?: TabKey;
}

/* Stash's own image endpoint answers a studio with no logo with a
   placeholder and says so in the query string. 516 of the 2,401 studios
   here resolve that way, and drawing a plate around a 40px glyph reads
   as a broken box rather than an absent one (DESIGN_SYSTEM 6.22 rule 1),
   which is why the theme already refuses to draw it. */
export function hasRealLogo(studio: StudioData): boolean {
    const src = studio.image_path || "";
    return !!src && src.indexOf("default=true") < 0;
}
