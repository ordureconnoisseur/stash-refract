/*
   The panel's one disclosure pair.

   Three disclosures in a 328px pane shipped three vocabularies for the
   same gesture ("Read more" / "Read less", "3 more" / "Show fewer",
   "Show cards" / "Show faces"), two of which changed verb between
   states. 6.21: an action keeps the same name through the whole flow,
   and the vocabulary of an interface is its signposting. One pair, and
   it is the pair the owned performer and group pages already use.
*/
export const MORE_LABEL = "More";
export const LESS_LABEL = "Less";

/*
   ...and the half of that decision it left out.

   One vocabulary is right, and the words it replaced ("Read more",
   "Show cards") were doing a second job as a side effect: they said
   what the button opened. Nothing replaced that, so the pane offered
   three buttons whose whole accessible name was "More", and position
   was the only thing left telling them apart, which sighted users have
   and a screen reader does not.

   The subject is appended out of sight rather than written into an
   `aria-label`, and the difference matters twice. A label REPLACES the
   name, so the visible word would stop being part of it, and 2.5.3 asks
   for the opposite; and a name composed from what is rendered cannot
   drift from what is on screen the way a parallel string can. So the
   button reads "More" and is named "More of the description".

   The subject changes with the state where English needs it to: the tag
   row reads "3 more tags" collapsed, and "Less tags" is not a sentence,
   so expanded it reads "Less of the tag list".

   The span is `.refract-sp-hook`, the same 1x1 clipped box the marker
   injector's heading uses. Clipped is deliberate rather than
   `display: none`: a removed box is removed from the accessibility tree
   too, and the whole point is to be in it.
*/

/*
   SceneDataFragment, as much of it as the owned page reads.

   Hand-declared rather than generated: the bundle has no access to
   Stash's codegen. Checked against `graphql/data/scene.graphql` at the
   v0.31.1 tag (the running server) and at develop; the fragment is
   identical on both. Everything is optional on purpose, because a field
   disappearing from the fragment must degrade to a missing read-out,
   never to a throw.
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
    parent_studio?: { id: string; name: string } | null;
}

export interface ScenePerformer {
    id: string;
    name: string;
    disambiguation?: string | null;
    gender?: string | null;
    birthdate?: string | null;
    country?: string | null;
    favorite?: boolean | null;
    image_path?: string | null;
    rating100?: number | null;
    scene_count?: number | null;
    o_counter?: number | null;
    alias_list?: string[] | null;
}

export interface SceneFile {
    id: string;
    path?: string | null;
    basename?: string | null;
    size?: number | null;
    duration?: number | null;
    width?: number | null;
    height?: number | null;
    frame_rate?: number | null;
    bit_rate?: number | null;
    video_codec?: string | null;
    audio_codec?: string | null;
}

export interface SceneGroupEntry {
    group: { id: string; name: string; front_image_path?: string | null };
    scene_index?: number | null;
}

export interface SlimGallery {
    id: string;
    title?: string | null;
}

export interface SceneMarker {
    id: string;
    title?: string | null;
    seconds: number;
    end_seconds?: number | null;
    primary_tag?: { id: string; name: string } | null;
    tags?: Array<{ id: string; name: string }> | null;
}

export interface StashId {
    stash_id: string;
    endpoint: string;
    updated_at?: string | null;
}

export interface SceneData {
    id: string;
    title?: string | null;
    code?: string | null;
    details?: string | null;
    director?: string | null;
    urls?: string[] | null;
    date?: string | null;
    rating100?: number | null;
    o_counter?: number | null;
    organized?: boolean | null;
    interactive?: boolean | null;
    interactive_speed?: number | null;
    created_at?: string | null;
    updated_at?: string | null;
    resume_time?: number | null;
    last_played_at?: string | null;
    play_duration?: number | null;
    play_count?: number | null;
    files: SceneFile[];
    paths?: {
        screenshot?: string | null;
        stream?: string | null;
        preview?: string | null;
        sprite?: string | null;
        vtt?: string | null;
        funscript?: string | null;
        interactive_heatmap?: string | null;
    } | null;
    scene_markers?: SceneMarker[] | null;
    galleries: SlimGallery[];
    studio?: SlimStudio | null;
    groups: SceneGroupEntry[];
    tags: SlimTag[];
    performers: ScenePerformer[];
    stash_ids?: StashId[] | null;
    custom_fields?: Record<string, unknown> | null;
}

/* A queued scene, as SceneLoader hands them down. Stash's QueuedScene is
   a SlimScene plus nothing; only what the queue viewer draws is declared. */
export interface QueuedScene {
    id: string;
    title?: string | null;
    paths?: { screenshot?: string | null } | null;
    studio?: { id: string; name: string } | null;
    files?: Array<{ duration?: number | null }> | null;
}

/*
   Exactly the props `PatchComponent("ScenePage", ...)` is called with, at
   v0.31.1. `onRefreshScene` arrives on develop and is absent on the
   running server, so it is optional and nothing depends on it.

   Read from `Scene.tsx` IProps (v0.31.1 lines 139-157, develop 142-160).
*/
export interface ScenePageProps {
    scene: SceneData;
    setTimestamp: (num: number) => void;
    queueScenes: QueuedScene[];
    onQueueNext: () => void;
    onQueuePrevious: () => void;
    onQueueRandom: () => void;
    onQueueSceneClicked: (sceneID: string) => void;
    onDelete: () => void;
    continuePlaylist: boolean;
    queueHasMoreScenes: boolean;
    onQueueMoreScenes: () => void;
    onQueueLessScenes: () => void;
    queueStart: number;
    collapsed: boolean;
    setCollapsed: (state: boolean) => void;
    setContinuePlaylist: (value: boolean) => void;
    onRefreshScene?: () => Promise<void>;
}

/* The tab keys Stash uses, verbatim, because they are the eventKeys the
   panels and every plugin that patches ScenePage.Tabs already know. */
export const TAB_DETAILS = "scene-details-panel";
export const TAB_QUEUE = "scene-queue-panel";
export const TAB_MARKERS = "scene-markers-panel";
export const TAB_GROUP = "scene-group-panel";
export const TAB_GALLERIES = "scene-galleries-panel";
export const TAB_FILTER = "scene-video-filter-panel";
export const TAB_FILE_INFO = "scene-file-info-panel";
export const TAB_HISTORY = "scene-history-panel";
export const TAB_EDIT = "scene-edit-panel";

/* The class the route writes on `body` while this panel owns the page.
   Shared, because the strip reads it to decide whether a press on the
   theme's overlay is this panel's to answer. */
export const OWNED_BODY_CLASS = "refract-owned-scene";
