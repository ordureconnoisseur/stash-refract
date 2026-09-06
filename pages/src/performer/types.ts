/*
   PerformerDataFragment, as much of it as the owned page reads.

   Hand-declared rather than generated: the bundle has no access to
   Stash's codegen, and the fragment is identical between v0.31.1 and
   develop (checked with git diff on graphql/data/performer.graphql).
   Everything is optional on purpose, because a field disappearing from
   the fragment must degrade to a missing read-out, never to a throw.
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

export interface PerformerData {
    id: string;
    name: string;
    disambiguation?: string | null;
    urls?: string[] | null;
    gender?: string | null;
    birthdate?: string | null;
    death_date?: string | null;
    ethnicity?: string | null;
    country?: string | null;
    eye_color?: string | null;
    hair_color?: string | null;
    height_cm?: number | null;
    weight?: number | null;
    measurements?: string | null;
    fake_tits?: string | null;
    penis_length?: number | null;
    circumcised?: string | null;
    career_length?: string | null;
    career_start?: number | null;
    career_end?: number | null;
    tattoos?: string | null;
    piercings?: string | null;
    alias_list?: string[] | null;
    favorite?: boolean | null;
    ignore_auto_tag?: boolean | null;
    image_path?: string | null;
    scene_count?: number | null;
    image_count?: number | null;
    gallery_count?: number | null;
    group_count?: number | null;
    performer_count?: number | null;
    o_counter?: number | null;
    rating100?: number | null;
    details?: string | null;
    tags?: SlimTag[] | null;
    stash_ids?: StashId[] | null;
    custom_fields?: CustomFields | null;
}

export type TabKey =
    | "default"
    | "scenes"
    | "galleries"
    | "images"
    | "groups"
    | "appearswith";

export interface PerformerPageProps {
    performer: PerformerData;
    tabKey?: TabKey;
}
