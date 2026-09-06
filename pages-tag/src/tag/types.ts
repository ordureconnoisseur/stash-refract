/*
   TagDataFragment, as much of it as the owned page reads.

   Hand-declared rather than generated: the bundle has no access to
   Stash's codegen, and the fragment is byte-identical between v0.31.1
   and develop (checked with git diff on graphql/data/tag.graphql).
   Everything is optional on purpose, because a field disappearing from
   the fragment must degrade to a missing read-out, never to a throw.

   The whole page comes out of this object. Every count it needs is here
   twice, once for the tag on its own and once for the tag with
   everything under it (`scene_count` beside `scene_count(depth: -1)`),
   so the scope control and the tab counters need no query of their own.
   The theme's patched page asks the server for those two numbers on
   every tag it opens; the owned page asks for nothing.
*/

/* SlimTagData, byte-identical on v0.31.1 and develop. Note what is NOT
   here: no description, no favourite, no counts of its own. A parent or
   sub-tag chip can show its name, whether it has relations of its own,
   and nothing more, which is why the chips carry Stash's own hover
   popover rather than a summary we would have to query for. */
export interface SlimTag {
    id: string;
    name: string;
    sort_name?: string | null;
    aliases?: string[] | null;
    image_path?: string | null;
    parent_count?: number | null;
    child_count?: number | null;
}

export interface StashId {
    stash_id: string;
    endpoint: string;
    updated_at?: string | null;
}

export interface CustomFieldMap {
    [key: string]: unknown;
}

export interface TagData {
    id: string;
    name: string;
    sort_name?: string | null;
    description?: string | null;
    aliases?: string[] | null;
    ignore_auto_tag?: boolean | null;
    favorite?: boolean | null;
    image_path?: string | null;
    stash_ids?: StashId[] | null;
    parents?: SlimTag[] | null;
    children?: SlimTag[] | null;
    custom_fields?: CustomFieldMap | null;

    scene_count?: number | null;
    scene_count_all?: number | null;
    scene_marker_count?: number | null;
    scene_marker_count_all?: number | null;
    image_count?: number | null;
    image_count_all?: number | null;
    gallery_count?: number | null;
    gallery_count_all?: number | null;
    performer_count?: number | null;
    performer_count_all?: number | null;
    studio_count?: number | null;
    studio_count_all?: number | null;
    group_count?: number | null;
    group_count_all?: number | null;
}

export type TabKey =
    | "default"
    | "scenes"
    | "images"
    | "galleries"
    | "groups"
    | "markers"
    | "performers"
    | "studios";

export interface TagPageProps {
    tag: TagData;
    tabKey?: TabKey;
}
