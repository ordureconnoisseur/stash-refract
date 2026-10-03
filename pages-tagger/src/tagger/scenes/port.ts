/*
   The scene tagger's logic, ported line by line from Stash v0.31.1.

   Like ../builders.ts this file is copied, not designed: each function is
   the body of a Stash function with React state lifted into parameters
   and nothing else changed, down to the quirks. test/parity.mjs slices
   the original text out of the v0.31.1 tag in stash-fork and runs it
   beside these on the same records.

   Sources (ui/v2.5/src at v0.31.1):
     distance                      utils/hamming.ts
     objectPath, objectTitle       core/files.ts (fileNameFromPath: utils/text.ts)
     prepareQueryString, parsePath components/Tagger/utils.ts
     compareScenesForSort and the
     scores it reads               components/Tagger/scenes/utils.ts
     matchPhashes, checksumMatch,
     durationStatus                components/Tagger/scenes/StashSearchResult.tsx
                                   (getFingerprintStatus / getDurationStatus,
                                   their numbers without their JSX)
     filterPerformers, initialTags,
     initialPerformers,
     initialStudio, sceneSaveInput,
     coverImageData, tagCreateInput,
     studioModalSequence           components/Tagger/scenes/StashSearchResult.tsx
     saveSceneInput, queue*,
     linkStashIds, after*          components/Tagger/context.tsx
     linkTagDialogInputs           components/Shared/ScrapeDialog/CreateLinkTagDialog.tsx

   Two quirks are kept because they are what Stash sends:
   - context.tsx updateExistingStudio computes the parent studio's merged
     stash ids and then sends the input it was given, not the merged copy.
     studioModalSequence calls `updateStudio` with the unmerged input too.
   - linkPerformer / linkStudio append the new stash id to the entity's
     existing list without replacing one already there for the endpoint.
*/

import { mergeStashIDs, Rec, StashIdInput, stringToGender, GENDER_ENUM } from "../builders";

/* ---------- utils/hamming.ts ---------- */

const hexToBinary = (hex: string) =>
    hex
        .split("")
        .map((i) => parseInt(i, 16).toString(2).padStart(4, "0"))
        .join("");

export const distance = (a: string, b: string | undefined | null): number => {
    if (!b || a.length !== b.length) return 32;

    const aBinary = hexToBinary(a);
    const bBinary = hexToBinary(b);

    let counter = 0;
    for (let i = 0; i < aBinary.length; i++) {
        if (aBinary[i] !== bBinary[i]) counter++;
    }

    return counter;
};

/* ---------- shapes ---------- */

export interface Fingerprint {
    type: string;
    value: string;
}

export interface VideoFile {
    path: string;
    duration: number;
    width?: number;
    height?: number;
    fingerprints: Fingerprint[];
}

export interface LocalScene {
    id: string;
    title?: string | null;
    code?: string | null;
    details?: string | null;
    director?: string | null;
    urls: string[];
    date?: string | null;
    organized?: boolean;
    files: VideoFile[];
    paths?: { screenshot?: string | null; preview?: string | null; sprite?: string | null };
    studio?: { id: string; name: string; image_path?: string | null } | null;
    tags: Array<{ id: string; name: string }>;
    performers: Array<{ id: string; name: string; disambiguation?: string | null; gender?: string | null; image_path?: string | null }>;
    stash_ids: StashIdInput[];
}

export interface StashBoxFingerprint {
    hash: string;
    algorithm: string;
    duration: number;
}

export interface SceneTag {
    stored_id?: string | null;
    name: string;
    description?: string | null;
    alias_list?: string[] | null;
    parent?: { stored_id?: string | null; name?: string | null; description?: string | null } | null;
    remote_site_id?: string | null;
}

export interface ScenePerformer extends Rec {
    stored_id?: string | null;
    name?: string | null;
    disambiguation?: string | null;
    gender?: string | null;
    remote_site_id?: string | null;
    images?: string[] | null;
}

export interface SceneStudio extends Rec {
    stored_id?: string | null;
    name: string;
    remote_site_id?: string | null;
    image?: string | null;
    parent?: (Rec & { stored_id?: string | null; name?: string | null; remote_site_id?: string | null }) | null;
}

export interface ScrapedScene {
    title?: string | null;
    code?: string | null;
    details?: string | null;
    director?: string | null;
    urls?: string[] | null;
    date?: string | null;
    image?: string | null;
    remote_site_id?: string | null;
    duration?: number | null;
    studio?: SceneStudio | null;
    tags?: SceneTag[] | null;
    performers?: ScenePerformer[] | null;
    fingerprints?: StashBoxFingerprint[] | null;
    resolved?: boolean;
}

export interface SceneTaggerConfig {
    blacklist: string[];
    performerGenders?: string[];
    mode: string;
    setCoverImage: boolean;
    setTags: boolean;
    tagOperation: string;
    selectedEndpoint?: string;
    fingerprintQueue: Record<string, string[]>;
    markSceneAsOrganizedOnSave?: boolean;
    [k: string]: unknown;
}

/* lodash uniq: first occurrence wins, order kept. */
function uniq<T>(a: T[]): T[] {
    const out: T[] = [];
    a.forEach((x) => {
        if (out.indexOf(x) === -1) out.push(x);
    });
    return out;
}

/* ---------- core/files.ts ---------- */

const fileNameFromPath = (path: string) => {
    if (!!path === false) return "No File Name";
    return path.replace(/^.*[\\/]/, "");
};

export function objectTitle(s: { title?: string | null; files?: Array<{ path: string }> }): string {
    if (s.title) {
        return s.title;
    }
    if (s.files && s.files.length > 0) {
        return fileNameFromPath(s.files[0].path);
    }
    return "";
}

export function objectPath(s: { files?: Array<{ path: string }> }): string {
    if (s.files && s.files.length > 0) {
        return s.files[0].path;
    }
    return "";
}

/* ---------- components/Tagger/utils.ts ---------- */

const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const ddmmyyRegex = /\.(\d\d)\.(\d\d)\.(\d\d)\./;
const yyyymmddRegex = /(\d{4})[-.](\d{2})[-.](\d{2})/;
const mmddyyRegex = /(\d{2})[-.](\d{2})[-.](\d{4})/;
const ddMMyyRegex = new RegExp(`(\\d{1,2}).(${months.join("|")})\\.?.(\\d{4})`, "i");
const MMddyyRegex = new RegExp(`(${months.join("|")})\\.?.(\\d{1,2}),?.(\\d{4})`, "i");
const javcodeRegex = /([a-zA-Z|tT28|tT38]+-\d+[zZeE]?)/;

const handleSpecialStrings = (input: string): string => {
    let output = input;
    const ddmmyy = output.match(ddmmyyRegex);
    if (ddmmyy) {
        output = output.replace(ddmmyy[0], ` 20${ddmmyy[1]}-${ddmmyy[2]}-${ddmmyy[3]} `);
    }
    const mmddyy = output.match(mmddyyRegex);
    if (mmddyy) {
        output = output.replace(mmddyy[0], ` ${mmddyy[1]}-${mmddyy[2]}-${mmddyy[3]} `);
    }
    const ddMMyy = output.match(ddMMyyRegex);
    if (ddMMyy) {
        const month = (months.indexOf(ddMMyy[2].toLowerCase()) + 1).toString().padStart(2, "0");
        output = output.replace(ddMMyy[0], ` ${ddMMyy[3]}-${month}-${ddMMyy[1].padStart(2, "0")} `);
    }
    const MMddyy = output.match(MMddyyRegex);
    if (MMddyy) {
        const month = (months.indexOf(MMddyy[1].toLowerCase()) + 1).toString().padStart(2, "0");
        output = output.replace(MMddyy[0], ` ${MMddyy[3]}-${month}-${MMddyy[2].padStart(2, "0")} `);
    }

    const yyyymmdd = output.search(yyyymmddRegex);
    // if we find a date, then replace hyphens with spaces outside of the date
    // replace dots with hyphens in the date
    if (yyyymmdd !== -1)
        return (
            output.slice(0, yyyymmdd).replace(/-/g, " ") +
            output.slice(yyyymmdd, yyyymmdd + 10).replace(/\./g, "-") +
            output.slice(yyyymmdd + 10).replace(/-/g, " ")
        );

    const javcodeIndex = output.search(javcodeRegex);
    // if we find a javcode, then replace hyphens with spaces outside of the javcode
    if (javcodeIndex !== -1) {
        const javcodeLength = output.match(javcodeRegex)![1].length;
        return (
            output.slice(0, javcodeIndex).replace(/-/g, " ") +
            output.slice(javcodeIndex, javcodeIndex + javcodeLength) +
            output.slice(javcodeIndex + javcodeLength).replace(/-/g, " ")
        );
    }
    // otherwise just replace hyphens with spaces
    return output.replace(/-/g, " ");
};

export function prepareQueryString(
    scene: Partial<LocalScene>,
    paths: string[],
    filename: string,
    mode: string,
    blacklist: string[]
): string {
    const regexs = blacklist
        .map((b) => {
            try {
                return new RegExp(b, "gi");
            } catch {
                // ignore
                return null;
            }
        })
        .filter((r) => r !== null) as RegExp[];

    if ((mode === "auto" && scene.date && scene.studio) || mode === "metadata") {
        let str = [
            scene.date,
            scene.studio?.name ?? "",
            (scene?.performers ?? []).map((p) => p.name).join(" "),
            scene?.title ? scene.title.replace(/[^a-zA-Z0-9 ]+/g, "") : "",
        ]
            .filter((s) => s !== "")
            .join(" ");
        regexs.forEach((re) => {
            str = str.replace(re, " ");
        });
        return str;
    }
    let s = "";

    if (mode === "auto" || mode === "filename") {
        s = filename;
    } else if (mode === "path") {
        s = [...paths, filename].join(" ");
    } else if (mode === "dir" && paths.length) {
        s = paths[paths.length - 1];
    }

    regexs.forEach((re) => {
        s = s.replace(re, " ");
    });
    s = handleSpecialStrings(s);
    return s.replace(/\./g, " ").replace(/ +/g, " ");
}

export const parsePath = (filePath: string) => {
    if (!filePath) {
        return {
            paths: [] as string[],
            file: "",
            ext: "",
        };
    }

    const path = filePath.toLowerCase();
    // Absolute paths on Windows start with a drive letter (e.g. C:\)
    // Alternatively, they may start with a UNC path (e.g. \\server\share)
    // Remove the drive letter/UNC and replace backslashes with forward slashes
    const normalizedPath = path.replace(/^[a-z]:|\\\\/, "").replace(/\\/g, "/");
    const pathComponents = normalizedPath.split("/").filter((component) => component.trim().length > 0);
    const fileName = pathComponents[pathComponents.length - 1];

    const ext = fileName.match(/\.[a-z0-9]*$/)?.[0] ?? "";
    const file = fileName.slice(0, ext.length * -1);

    // remove any .. or . paths
    const paths = (pathComponents.length >= 1 ? pathComponents.slice(0, pathComponents.length - 1) : []).filter(
        (p) => p !== ".." && p !== "."
    );

    return { paths, file, ext };
};

/* TaggerScene: the query the search box starts with. */
export function defaultQuery(scene: LocalScene, config: SceneTaggerConfig): string {
    const { paths, file: basename } = parsePath(objectPath(scene));
    return prepareQueryString(scene, paths, basename, config.mode, config.blacklist);
}

/* ---------- components/Tagger/scenes/utils.ts ---------- */

export function minDistance(hash: string, stashScene: LocalScene) {
    let ret = 9999;
    stashScene.files.forEach((cv) => {
        if (ret === 0) return;

        const stashHash = cv.fingerprints.find((fp) => fp.type === "phash");
        if (!stashHash) {
            return;
        }

        const d = distance(hash, stashHash.value);
        if (d < ret) {
            ret = d;
        }
    });

    return ret;
}

export function calculatePhashComparisonScore(stashScene: LocalScene, scrapedScene: ScrapedScene) {
    const phashFingerprints = scrapedScene.fingerprints?.filter((f) => f.algorithm === "PHASH") ?? [];
    const filteredFingerprints = phashFingerprints.filter((f) => minDistance(f.hash, stashScene) <= 8);

    if (phashFingerprints.length == 0) return [0, 0];

    return [filteredFingerprints.length, filteredFingerprints.length / phashFingerprints.length];
}

export function minDurationDiff(stashScene: LocalScene, duration: number) {
    let ret = 9999;
    stashScene.files.forEach((cv) => {
        if (ret === 0) return;

        const d = Math.abs(duration - cv.duration);
        if (d < ret) {
            ret = d;
        }
    });

    return ret;
}

export function calculateDurationComparisonScore(stashScene: LocalScene, scrapedScene: ScrapedScene) {
    if (scrapedScene.fingerprints && scrapedScene.fingerprints.length > 0) {
        const durations = scrapedScene.fingerprints.map((f) => f.duration);
        const diffs = durations.map((d) => minDurationDiff(stashScene, d));
        const filteredDurations = diffs.filter((duration) => duration <= 5);

        const minDiff = Math.min(...diffs);

        return [filteredDurations.length, filteredDurations.length / durations.length, minDiff];
    }
    return [0, 0, 0];
}

export function compareScenesForSort(stashScene: LocalScene, sceneA: ScrapedScene, sceneB: ScrapedScene) {
    // Compare sceneA and sceneB to each other for sorting based on similarity to stashScene
    // Order of priority is: nb. phash match > nb. duration match > ratio duration match > ratio phash match

    // scenes without any fingerprints should be sorted to the end
    if (!sceneA.fingerprints?.length && sceneB.fingerprints?.length) {
        return 1;
    }
    if (!sceneB.fingerprints?.length && sceneA.fingerprints?.length) {
        return -1;
    }

    const [nbPhashMatchSceneA, ratioPhashMatchSceneA] = calculatePhashComparisonScore(stashScene, sceneA);
    const [nbPhashMatchSceneB, ratioPhashMatchSceneB] = calculatePhashComparisonScore(stashScene, sceneB);

    // If only one scene has matching phash, prefer that scene
    if ((nbPhashMatchSceneA != nbPhashMatchSceneB && nbPhashMatchSceneA === 0) || nbPhashMatchSceneB === 0) {
        return nbPhashMatchSceneB - nbPhashMatchSceneA;
    }

    // Prefer scene with highest ratio of phash matches
    if (ratioPhashMatchSceneA !== ratioPhashMatchSceneB) {
        return ratioPhashMatchSceneB - ratioPhashMatchSceneA;
    }

    // Same ratio of phash matches, check duration
    const [nbDurationMatchSceneA, ratioDurationMatchSceneA, minDurationDiffSceneA] = calculateDurationComparisonScore(
        stashScene,
        sceneA
    );
    const [nbDurationMatchSceneB, ratioDurationMatchSceneB, minDurationDiffSceneB] = calculateDurationComparisonScore(
        stashScene,
        sceneB
    );

    if (nbDurationMatchSceneA != nbDurationMatchSceneB) {
        return nbDurationMatchSceneB - nbDurationMatchSceneA;
    }

    // Same number of phash & duration, check duration ratio
    if (ratioDurationMatchSceneA != ratioDurationMatchSceneB) {
        return ratioDurationMatchSceneB - ratioDurationMatchSceneA;
    }

    // fall back to duration difference - less is better
    return minDurationDiffSceneA - minDurationDiffSceneB;
}

/* SceneSearchResults' sort: a copy, ordered by the comparison above. */
export function sortResults(target: LocalScene, results: ScrapedScene[]): ScrapedScene[] {
    return results.slice().sort((a, b) => compareScenesForSort(target, a, b));
}

/* ---------- StashSearchResult: the evidence, as numbers ---------- */

export function matchPhashes(scenePhashes: Fingerprint[], fingerprints: StashBoxFingerprint[]): Array<[string, number]> {
    const phashes = fingerprints.filter((f) => f.algorithm === "PHASH");

    const matches: { [key: string]: number } = {};
    phashes.forEach((p) => {
        let bestMatch = -1;
        scenePhashes.forEach((fp) => {
            const d = distance(p.hash, fp.value);

            if (d <= 8 && (bestMatch === -1 || d < bestMatch)) {
                bestMatch = d;
            }
        });

        if (bestMatch !== -1) {
            matches[p.hash] = bestMatch;
        }
    });

    // convert to tuple and sort by distance descending
    const entries = Object.entries(matches);
    entries.sort((a, b) => {
        return a[1] - b[1];
    });

    return entries;
}

export interface FingerprintStatus {
    checksumMatch: boolean;
    phashMatches: Array<[string, number]>;
}

/* getFingerprintStatus without its markup: what it decides to show. */
export function fingerprintStatus(scene: ScrapedScene, stashScene: LocalScene): FingerprintStatus {
    const checksumMatch = scene.fingerprints?.some((f) =>
        stashScene.files.some((ff) =>
            ff.fingerprints.some((fp) => fp.value === f.hash && (fp.type === "oshash" || fp.type === "md5"))
        )
    );

    const allPhashes = stashScene.files.reduce((pv: Fingerprint[], cv) => {
        return [...pv, ...cv.fingerprints.filter((f) => f.type === "phash")];
    }, []);

    const phashMatches = matchPhashes(allPhashes, scene.fingerprints ?? []);

    return { checksumMatch: !!checksumMatch, phashMatches };
}

export type DurationStatus =
    | null
    | { kind: "matches"; matchCount: number; durationsLength: number; matchPercentage: number }
    | { kind: "match" }
    | { kind: "off"; number: number };

/* getDurationStatus without its markup. `match` is "matches" (some of
   StashDB's durations are within 5s, with the share that are), "match"
   (the record's own duration is), or "off" by the smallest difference. */
export function durationStatus(scene: ScrapedScene, stashDuration: number | undefined | null): DurationStatus {
    if (!stashDuration) return null;

    const durations = scene.fingerprints?.map((f) => f.duration).map((d) => Math.abs(d - stashDuration)) ?? [];

    if (!scene.duration && durations.length === 0) return null;

    const matchCount = durations.filter((duration) => duration <= 5).length;

    const matchPercentage = (matchCount / durations.length) * 100;

    if (matchCount > 0) return { kind: "matches", matchCount, durationsLength: durations.length, matchPercentage };
    else if (scene.duration && Math.abs(scene.duration - stashDuration) < 5) return { kind: "match" };

    let minDiff = Math.min(...durations);
    if (scene.duration) {
        minDiff = Math.min(minDiff, Math.abs(scene.duration - stashDuration));
    }

    return { kind: "off", number: Math.floor(minDiff) };
}

/* ---------- StashSearchResult: the save's starting values ---------- */

export const GENDER_LIST = (G: Record<string, string> = GENDER_ENUM) => [
    G.Female,
    G.Male,
    G.TransgenderFemale,
    G.TransgenderMale,
    G.Intersex,
    G.NonBinary,
];

/* The `performers` memo: the record's performers whose gender the config
   lets through (no gender always passes). */
export function filterPerformers(
    scene: ScrapedScene,
    config: SceneTaggerConfig,
    G: Record<string, string> = GENDER_ENUM
): ScenePerformer[] {
    const performerGenders = config.performerGenders || GENDER_LIST(G);
    return (
        scene.performers?.filter((p) => {
            const gender = p.gender ? stringToGender(p.gender, true, G) : undefined;
            return !gender || performerGenders.includes(gender);
        }) ?? []
    );
}

export function initialTags(stashScene: LocalScene, scene: ScrapedScene, config: SceneTaggerConfig): string[] {
    const stashSceneTags = stashScene.tags.map((t) => t.id);
    if (!config.setTags) {
        return stashSceneTags;
    }

    const { tagOperation } = config;

    const newTags = scene.tags?.filter((t) => t.stored_id).map((t) => t.stored_id!) ?? [];

    if (tagOperation === "overwrite") {
        return newTags;
    }
    if (tagOperation === "merge") {
        return uniq(stashSceneTags.concat(newTags));
    }

    throw new Error("unexpected tagOperation");
}

export function initialPerformers(performers: ScenePerformer[]): Array<string | undefined> {
    return performers.map((p) => p.stored_id ?? undefined);
}

export function initialStudio(stashScene: LocalScene, scene: ScrapedScene): string | undefined {
    return scene.studio?.stored_id ?? stashScene.studio?.id;
}

/* The cover handleSave reads before it builds the input: the record's
   image, fetched, kept only when it answers 200 and is over 10 KB. */
export async function coverImageData(
    scene: ScrapedScene,
    excludedFields: Record<string, boolean>,
    config: SceneTaggerConfig,
    fetchImpl: (url: string, init: Rec) => Promise<{ status: number; blob: () => Promise<Blob> }>,
    blobToBase64: (b: Blob) => Promise<string>
): Promise<string | undefined> {
    let imgData;
    if (!excludedFields.cover_image && config.setCoverImage) {
        const imgurl = scene.image;
        if (imgurl) {
            const img = await fetchImpl(imgurl, {
                mode: "cors",
                cache: "no-store",
            });
            if (img.status === 200) {
                const blob = await img.blob();
                // Sanity check on image size since bad images will fail
                if (blob.size > 10000) imgData = await blobToBase64(blob);
            }
        }
    }
    return imgData;
}

/* handleSave after the cover: the SceneUpdateInput, and whether saveScene
   queues the scene's fingerprints (it does whenever stash ids are not
   left alone, even with no endpoint or no record id). */
export function sceneSaveInput(
    stashScene: LocalScene,
    scene: ScrapedScene,
    excludedFields: Record<string, boolean>,
    imgData: string | undefined,
    performerIDs: Array<string | undefined>,
    studioID: string | undefined,
    tagIDs: string[],
    endpoint: string | undefined,
    now: string
): { input: Rec & { id: string }; queueFingerprint: boolean } {
    const excludedFieldList = Object.keys(excludedFields).filter((f) => excludedFields[f]);

    function resolveField<T>(field: string, stashField: T, remoteField: T) {
        // #2452 - don't overwrite fields that are already set if the remote field is empty
        const remoteFieldIsNull = remoteField === null || remoteField === undefined;
        if (excludedFieldList.includes(field) || remoteFieldIsNull) {
            return stashField;
        }

        return remoteField;
    }

    const filteredPerformerIDs = performerIDs.filter((id) => id !== undefined) as string[];

    const sceneCreateInput: Rec & { id: string } = {
        id: stashScene.id ?? "",
        title: resolveField("title", stashScene.title, scene.title),
        details: resolveField("details", stashScene.details, scene.details),
        date: resolveField("date", stashScene.date, scene.date),
        performer_ids: uniq(stashScene.performers.map((p) => p.id).concat(filteredPerformerIDs)),
        studio_id: studioID,
        cover_image: resolveField<string | undefined>("cover_image", undefined, imgData),
        tag_ids: tagIDs,
        stash_ids: stashScene.stash_ids ?? [],
        code: resolveField("code", stashScene.code, scene.code),
        director: resolveField("director", stashScene.director, scene.director),
    };

    const includeUrl = !excludedFieldList.includes("url");
    if (includeUrl && scene.urls) {
        sceneCreateInput.urls = uniq(stashScene.urls.concat(scene.urls));
    } else {
        sceneCreateInput.urls = stashScene.urls;
    }

    const includeStashID = !excludedFieldList.includes("stash_ids");
    if (includeStashID && endpoint && scene.remote_site_id) {
        sceneCreateInput.stash_ids = [
            ...(stashScene?.stash_ids
                .map((s) => {
                    return {
                        endpoint: s.endpoint,
                        stash_id: s.stash_id,
                        updated_at: s.updated_at,
                    };
                })
                .filter((s) => s.endpoint !== endpoint) ?? []),
            {
                endpoint: endpoint,
                stash_id: scene.remote_site_id,
                updated_at: now,
            },
        ];
    } else {
        // #2348 - don't include stash_ids if we're not setting them
        delete sceneCreateInput.stash_ids;
    }

    return { input: sceneCreateInput, queueFingerprint: includeStashID };
}

/* context.tsx saveScene: what goes to sceneUpdate. */
export function saveSceneInput(sceneCreateInput: Rec, config: SceneTaggerConfig): Rec {
    return {
        ...sceneCreateInput,
        // only set organized if it is enabled in the config
        organized: config?.markSceneAsOrganizedOnSave || undefined,
    };
}

/* context.tsx queueFingerprintSubmission / clearSubmissionQueue: the new
   config, written back whole. */
export function queueFingerprint(config: SceneTaggerConfig, endpoint: string, sceneId: string): SceneTaggerConfig {
    return {
        ...config,
        fingerprintQueue: {
            ...config.fingerprintQueue,
            [endpoint]: [...(config.fingerprintQueue[endpoint] ?? []), sceneId],
        },
    };
}

export function clearQueue(config: SceneTaggerConfig, endpoint: string): SceneTaggerConfig {
    return {
        ...config,
        fingerprintQueue: {
            ...config.fingerprintQueue,
            [endpoint]: [],
        },
    };
}

/* StashSearchResult onCreateTag: the TagCreateInput for a tag the record
   names and the library lacks. */
export function tagCreateInput(t: SceneTag, endpoint: string | undefined, createInput?: Rec): Rec {
    const toCreate: Rec = createInput ?? { name: t.name };

    // If the tag has a remote_site_id and we have an endpoint, include the stash_id
    if (!createInput && t.remote_site_id && endpoint) {
        toCreate.stash_ids = [
            {
                endpoint: endpoint,
                stash_id: t.remote_site_id,
            },
        ];
    }
    return toCreate;
}

/* CreateLinkTagDialog handleTagSave. `addAsAlias` starts as canAddAlias
   (its effect): true when linking to an existing tag, or when creating
   under a different name. */
export function linkTagCanAddAlias(tag: SceneTag, createNew: boolean, name: string): boolean {
    return (createNew && name !== tag.name) || !createNew;
}

export function linkTagDialogInputs(
    tag: SceneTag,
    endpoint: string | undefined,
    createNew: boolean,
    name: string,
    existingTag: { id: string; aliases?: string[] | null; stash_ids?: StashIdInput[] | null } | null,
    addAsAlias: boolean
): { create?: Rec; update?: Rec } | null {
    if (createNew) {
        const createInput: Rec = {
            name: name,
            aliases: addAsAlias ? [tag.name] : [],
            stash_ids: endpoint && tag.remote_site_id ? [{ endpoint: endpoint!, stash_id: tag.remote_site_id }] : undefined,
        };
        return { create: createInput };
    } else if (existingTag) {
        const updateInput: Rec = {
            id: existingTag.id,
            aliases: addAsAlias ? [...(existingTag.aliases || []), tag.name] : undefined,
            // add stash id if applicable
            stash_ids:
                endpoint && tag.remote_site_id
                    ? [...(existingTag.stash_ids || []), { endpoint: endpoint!, stash_id: tag.remote_site_id }]
                    : undefined,
        };
        return { update: updateInput };
    }
    return null;
}

/* context.tsx linkPerformer / linkStudio: the entity's stash ids, read
   fresh, with the record's id pushed on the end. */
export function linkStashIds(
    target: { stash_ids: Array<{ endpoint: string; stash_id: string; updated_at?: string }> },
    remoteSiteId: string,
    endpoint: string,
    now: string
): StashIdInput[] {
    const stashIDs: StashIdInput[] = target.stash_ids.map((e) => {
        return {
            endpoint: e.endpoint,
            stash_id: e.stash_id,
            updated_at: e.updated_at,
        };
    });

    stashIDs.push({
        stash_id: remoteSiteId,
        endpoint: endpoint,
        updated_at: now,
    });
    return stashIDs;
}

/* ---------- context.tsx: every result, after an entity is written ----------

   Stash's context keeps every scene's results and, after a create or a
   link, stamps the new id onto each result that names the same entity,
   across the whole page. These are its mapResults callbacks. */

export type ResultMap = Record<string, ScrapedScene[] | undefined>;

function mapResults(all: ResultMap, fn: (r: ScrapedScene) => ScrapedScene): ResultMap {
    const out: ResultMap = { ...all };
    Object.keys(out).forEach((k) => {
        const list = all[k];
        if (!list) return;
        out[k] = list.map(fn);
    });
    return out;
}

export function afterTagCreate(all: ResultMap, tag: SceneTag, tagID: string): ResultMap {
    return mapResults(all, (r) => {
        if (!r.tags) {
            return r;
        }

        return {
            ...r,
            tags: r.tags.map((t) => {
                if (t.name === tag.name) {
                    return {
                        ...t,
                        stored_id: tagID,
                    };
                }

                return t;
            }),
        };
    });
}

export function afterPerformerCreate(all: ResultMap, performer: ScenePerformer, performerID: string): ResultMap {
    return mapResults(all, (r) => {
        if (!r.performers) {
            return r;
        }

        return {
            ...r,
            performers: r.performers.map((p) => {
                // Match by remote_site_id if available, otherwise fall back to name
                const matches = performer.remote_site_id ? p.remote_site_id === performer.remote_site_id : p.name === performer.name;

                if (matches) {
                    return {
                        ...p,
                        stored_id: performerID,
                    };
                }

                return p;
            }),
        };
    });
}

export function afterPerformerLink(all: ResultMap, performer: ScenePerformer, performerID: string): ResultMap {
    return mapResults(all, (r) => {
        if (!r.performers) {
            return r;
        }

        return {
            ...r,
            performers: r.performers.map((p) => {
                if (p.remote_site_id === performer.remote_site_id) {
                    return {
                        ...p,
                        stored_id: performerID,
                    };
                }

                return p;
            }),
        };
    });
}

export function afterStudioCreate(all: ResultMap, studio: { name?: string | null }, studioID: string): ResultMap {
    return mapResults(all, (r) => {
        if (!r.studio) {
            return r;
        }

        let resultStudio = r.studio;
        if (resultStudio.name === studio.name) {
            resultStudio = {
                ...resultStudio,
                stored_id: studioID,
            };
        }

        // #5821 - set the stored_id of the parent studio if it matches too
        if (resultStudio.parent?.name === studio.name) {
            resultStudio = {
                ...resultStudio,
                parent: {
                    ...resultStudio.parent,
                    stored_id: studioID,
                },
            };
        }

        return {
            ...r,
            studio: resultStudio,
        };
    });
}

/* updateExistingStudio's stamp: keyed on the RESULT's remote_site_id
   (the scene's, not the studio's), as Stash writes it. */
export function afterStudioUpdate(
    all: ResultMap,
    input: Rec,
    endpoint: string | undefined,
    studioID: string | undefined
): ResultMap {
    const stashID = (input.stash_ids as StashIdInput[] | undefined)?.find((e) => {
        return e.endpoint === endpoint;
    })?.stash_id;

    if (!stashID) return all;
    return mapResults(all, (r) => {
        if (!r.studio) {
            return r;
        }

        return {
            ...r,
            studio:
                r.remote_site_id === stashID
                    ? {
                          ...r.studio,
                          stored_id: studioID,
                      }
                    : r.studio,
        };
    });
}

export function afterStudioLink(all: ResultMap, studio: SceneStudio, studioID: string): ResultMap {
    return mapResults(all, (r) => {
        if (!r.studio) {
            return r;
        }

        return {
            ...r,
            studio:
                r.studio.remote_site_id === studio.remote_site_id
                    ? {
                          ...r.studio,
                          stored_id: studioID,
                      }
                    : r.studio,
        };
    });
}

export function afterTagUpdate(all: ResultMap, tag: SceneTag, updateInput: { id: string }): ResultMap {
    const hasRemoteID = !!tag.remote_site_id;
    return mapResults(all, (r) => {
        if (!r.tags) {
            return r;
        }

        return {
            ...r,
            tags: r.tags.map((t) => {
                if ((hasRemoteID && t.remote_site_id === tag.remote_site_id) || (!hasRemoteID && t.name === tag.name)) {
                    return {
                        ...t,
                        stored_id: updateInput.id,
                    };
                }

                return t;
            }),
        };
    });
}

/* StashSearchResult studioModalCallback: the parent first (updated when
   the modal set a parent id, else created), then the studio. Each step
   goes through the context's own functions, passed in. Stash does not
   await the final create; the desk does, so it can report it. */
export async function studioModalSequence(
    studio: SceneStudio,
    toCreate: Rec | undefined,
    parentInput: Rec | undefined,
    deps: {
        updateStudio: (input: Rec) => Promise<void>;
        createNewStudio: (studio: { name?: string | null }, input: Rec) => Promise<string | undefined>;
    }
): Promise<string | undefined> {
    if (toCreate) {
        if (parentInput && studio.parent) {
            if (toCreate.parent_id) {
                const parentUpdateData: Rec = {
                    ...parentInput,
                    id: toCreate.parent_id,
                };
                await deps.updateStudio(parentUpdateData);
            } else {
                const parentID = await deps.createNewStudio(studio.parent, parentInput);
                toCreate.parent_id = parentID;
            }
        }

        return deps.createNewStudio(studio, toCreate);
    }
    return undefined;
}

export { mergeStashIDs };
