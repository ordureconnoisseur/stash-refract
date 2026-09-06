/*
   GroupDataFragment, as much of it as the owned page reads.

   Hand-declared rather than generated: the bundle has no access to
   Stash's codegen. The fragment is byte-identical between v0.31.1 and
   the develop checkout (git diff on graphql/data/group.graphql is
   empty), so nothing here is version-conditional. Everything is optional
   on purpose, because a field disappearing from the fragment must
   degrade to a missing read-out, never to a throw.

   Two shapes are worth naming because they are group-specific and
   surprise people:

   - `aliases` is a single STRING, not a list. The performer fragment
     carries `alias_list: [String]`; a group carries one free-text field
     that Stash renders whole. This page does not split it on any
     punctuation, because the separator is the user's and inventing one
     changes what the field says.
   - `duration` is SECONDS, and it is the running time of the release
     rather than the sum of its scenes.
*/

export interface SlimTag {
    id: string;
    name: string;
    aliases?: string[] | null;
    image_path?: string | null;
    parents?: Array<{ id: string; name: string }> | null;
}

export interface SlimStudio {
    id: string;
    name: string;
    image_path?: string | null;
}

export interface SlimGroup {
    id: string;
    name: string;
    front_image_path?: string | null;
    date?: string | null;
}

export interface ContainingGroup {
    group: SlimGroup;
    description?: string | null;
}

export interface CustomFields {
    [key: string]: unknown;
}

export interface GroupData {
    id: string;
    name: string;
    aliases?: string | null;
    duration?: number | null;
    date?: string | null;
    rating100?: number | null;
    director?: string | null;
    studio?: SlimStudio | null;
    tags?: SlimTag[] | null;
    containing_groups?: ContainingGroup[] | null;
    synopsis?: string | null;
    urls?: string[] | null;
    front_image_path?: string | null;
    back_image_path?: string | null;
    scene_count?: number | null;
    scene_count_all?: number | null;
    performer_count?: number | null;
    performer_count_all?: number | null;
    sub_group_count?: number | null;
    sub_group_count_all?: number | null;
    o_counter?: number | null;
    scenes?: Array<{ id: string; title?: string | null }> | null;
    custom_fields?: CustomFields | null;
}

export type TabKey = "default" | "scenes" | "performers" | "subgroups";

export interface GroupPageProps {
    group: GroupData;
    tabKey?: TabKey;
}
