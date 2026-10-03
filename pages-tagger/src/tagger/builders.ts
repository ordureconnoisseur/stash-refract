/*
   The inputs the tagger sends, ported line by line from Stash v0.31.1.

   This is the one file in the bundle that writes to the library's shape,
   so it is not designed, it is copied: each function below is the body of
   a Stash function with React state lifted into parameters, and nothing
   else changed, down to the quirks. test/parity.mjs runs the Stash source
   text itself (sliced out of the v0.31.1 tag in stash-fork) beside these
   on the same records and compares the JSON each would send.

   Sources (ui/v2.5/src at v0.31.1):
     performerInput        components/Tagger/PerformerModal.tsx  onSaveClicked
     performerMatchSave    components/Tagger/performers/StashSearchResult.tsx  handleSave
     performerRefreshSave  components/Tagger/performers/PerformerTagger.tsx  handlePerformerUpdate
     studioInputs          components/Tagger/scenes/StudioModal.tsx  onSave
     studioSave            components/Tagger/studios/StashSearchResult.tsx  handleSave
                           (StudioTagger.tsx handleStudioUpdate is the same sequence)
     tagInputs             components/Tagger/tags/TagModal.tsx  handleSave
     tagMatchSave          components/Tagger/tags/StashSearchResult.tsx  handleSave
     tagRefreshSave        components/Tagger/tags/TagTagger.tsx  handleTagUpdate
     batch*Input           the three taggers' batchAdd / batchUpdate
     mergeStashIDs         utils/stashbox.ts
     excludeFields         utils/data.ts
     stringToGender        utils/gender.ts
     separateNamesAndStashIds  utils/stashIds.ts
     cleanAliases          components/Tagger/performers/StashSearchResult.tsx

   Two keys do not line up between Stash's field toggles and the inputs
   they guard, and the port keeps that, because it is what Stash sends:
   the PERFORMER field "height" never excludes `height_cm`, and the config
   lists' "url", "parent_studio" and "parent_tags" never match `urls`,
   `parent_id` and `parent_ids`. The desk's own toggles are named by the
   input keys (desk.ts excludedFor), so what the author unticks is what is
   left out; the builders below are not the place to fix that.
*/

export type Rec = Record<string, unknown>;

export interface StashIdInput {
    endpoint: string;
    stash_id: string;
    updated_at?: string;
}

export interface ScrapedTagLite {
    stored_id?: string | null;
    name?: string | null;
}

export interface ScrapedPerformer {
    stored_id?: string | null;
    name?: string | null;
    disambiguation?: string | null;
    gender?: string | null;
    urls?: string[] | null;
    birthdate?: string | null;
    ethnicity?: string | null;
    country?: string | null;
    eye_color?: string | null;
    height?: string | null;
    measurements?: string | null;
    fake_tits?: string | null;
    penis_length?: string | null;
    circumcised?: string | null;
    career_start?: string | number | null;
    career_end?: string | number | null;
    tattoos?: string | null;
    piercings?: string | null;
    aliases?: string | null;
    tags?: ScrapedTagLite[] | null;
    images?: string[] | null;
    details?: string | null;
    death_date?: string | null;
    hair_color?: string | null;
    weight?: string | null;
    remote_site_id?: string | null;
}

export interface ScrapedStudioParent {
    stored_id?: string | null;
    name?: string | null;
    urls?: string[] | null;
    image?: string | null;
    details?: string | null;
    aliases?: string | null;
    tags?: ScrapedTagLite[] | null;
    remote_site_id?: string | null;
}

export interface ScrapedStudio extends ScrapedStudioParent {
    parent?: ScrapedStudioParent | null;
}

export interface ScrapedTag {
    stored_id?: string | null;
    name?: string | null;
    description?: string | null;
    alias_list?: string[] | null;
    parent?: { stored_id?: string | null; name?: string | null; description?: string | null } | null;
    remote_site_id?: string | null;
}

/* ---------- utils ---------- */

// mergeStashIDs merges the src stash ID into the dest stash IDs.
// If the src stash ID is already in dest, the src stash ID overwrites the dest stash ID.
export function mergeStashIDs<T extends { endpoint: string }>(dest: T[], src: T[]): T[] {
    return dest.filter((i) => !src.find((j) => i.endpoint === j.endpoint)).concat(src);
}

// excludeFields removes fields from data that are in the excluded object
export function excludeFields(data: { [index: string]: unknown }, excluded: Record<string, boolean>): void {
    Object.keys(data).forEach((k) => {
        if (excluded[k] || !data[k]) {
            data[k] = undefined;
        }
    });
}

/* The enum's values, as Stash's generated module declares them. Read from
   PluginApi.GQL at runtime (the caller passes it); this is only the
   fallback for the parity test. */
export const GENDER_ENUM: Record<string, string> = {
    Female: "FEMALE",
    Intersex: "INTERSEX",
    Male: "MALE",
    NonBinary: "NON_BINARY",
    TransgenderFemale: "TRANSGENDER_FEMALE",
    TransgenderMale: "TRANSGENDER_MALE",
};

function stringGenderMap(G: Record<string, string>): Map<string, string> {
    return new Map<string, string>([
        ["Female", G.Female],
        ["Male", G.Male],
        ["Transgender Male", G.TransgenderMale],
        ["Transgender Female", G.TransgenderFemale],
        ["Intersex", G.Intersex],
        ["Non-Binary", G.NonBinary],
    ]);
}

export function stringToGender(
    value: string | null | undefined,
    caseInsensitive: boolean | undefined,
    G: Record<string, string> = GENDER_ENUM
): string | undefined {
    if (!value) {
        return undefined;
    }

    const existing = Object.entries(G).find((e) => e[1] === value);
    if (existing) return existing[1];

    const map = stringGenderMap(G);
    const ret = map.get(value);
    if (ret || !caseInsensitive) {
        return ret;
    }

    const asUpper = value.toUpperCase();
    const foundEntry = Array.from(map.entries()).find((e) => {
        return e[0].toUpperCase() === asUpper;
    });

    if (foundEntry) {
        return foundEntry[1];
    }
    return undefined;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUUID(input: string): boolean {
    return UUID_PATTERN.test(input.trim());
}

export function separateNamesAndStashIds(inputs: string[]): { names: string[]; stashIds: string[] } {
    const names: string[] = [];
    const stashIds: string[] = [];

    inputs.forEach((input) => {
        if (isUUID(input)) {
            stashIds.push(input);
        } else {
            names.push(input);
        }
    });

    return { names, stashIds };
}

// #4596 - remove any duplicate aliases or aliases that are the same as the performer's name
export function cleanAliases(currentName: string, aliases: string[]): string[] {
    const ret: string[] = [];
    aliases.forEach((alias) => {
        if (
            alias.toLowerCase() !== currentName.toLowerCase() &&
            !ret.find((r) => r.toLowerCase() === alias.toLowerCase())
        ) {
            ret.push(alias);
        }
    });

    return ret;
}

/* lodash uniq: first occurrence wins, order kept. */
function uniq<T>(a: T[]): T[] {
    const out: T[] = [];
    a.forEach((x) => {
        if (out.indexOf(x) === -1) out.push(x);
    });
    return out;
}

/* ---------- performers ---------- */

/* PerformerModal onSaveClicked. `excluded` is the modal's map (field
   name to true), `imageIndex` the picture chosen in it, `now` the
   updated_at stamp (new Date().toISOString() in Stash). */
export function performerInput(
    performer: ScrapedPerformer,
    imageIndex: number,
    excluded: Record<string, boolean>,
    endpoint: string | undefined,
    now: string,
    G: Record<string, string> = GENDER_ENUM
): Rec {
    if (!performer.name) {
        throw new Error("performer name must set");
    }

    const images = performer.images ?? [];

    const performerData: Rec & { [index: string]: unknown } = {
        name: performer.name ?? "",
        disambiguation: performer.disambiguation ?? "",
        alias_list: performer.aliases?.split(",").map((a) => a.trim()) ?? undefined,
        gender: stringToGender(performer.gender ?? undefined, true, G),
        birthdate: performer.birthdate,
        ethnicity: performer.ethnicity,
        eye_color: performer.eye_color,
        country: performer.country,
        height_cm: Number.parseFloat(performer.height ?? "") ?? undefined,
        measurements: performer.measurements,
        fake_tits: performer.fake_tits,
        career_start: performer.career_start,
        career_end: performer.career_end,
        tattoos: performer.tattoos,
        piercings: performer.piercings,
        urls: performer.urls,
        image: images.length > imageIndex ? images[imageIndex] : undefined,
        details: performer.details,
        death_date: performer.death_date,
        hair_color: performer.hair_color,
        weight: Number.parseFloat(performer.weight ?? "") ?? undefined,
    };

    if (Number.isNaN((performerData.weight as number | undefined) ?? 0)) {
        performerData.weight = undefined;
    }

    if (Number.isNaN((performerData.height as number | undefined) ?? 0)) {
        performerData.height = undefined;
    }

    if (performer.tags) {
        performerData.tag_ids = performer.tags.map((t) => t.stored_id).filter((t) => t) as string[];
    }

    // stashid handling code
    const remoteSiteID = performer.remote_site_id;
    if (remoteSiteID && endpoint) {
        performerData.stash_ids = [
            {
                endpoint,
                stash_id: remoteSiteID,
                updated_at: now,
            },
        ];
    }

    // handle exclusions
    Object.keys(performerData).forEach((k) => {
        if (excluded[k] || !performerData[k]) {
            performerData[k] = undefined;
        }
        // #5565 - special case aliases as the names differ
        if (k == "alias_list" && excluded.aliases) {
            performerData.alias_list = undefined;
        }
    });

    return performerData;
}

export interface UpdateOutcome {
    ok: boolean;
    message?: string;
    details?: string;
}

type UpdateFn = (input: Rec) => Promise<{ data?: Rec | null; errors?: ReadonlyArray<{ message: string }> } | undefined>;

/* performers/StashSearchResult handleSave: linking a performer to a
   search result. */
export async function performerMatchSave(
    performer: { id: string; name: string; stash_ids: StashIdInput[] },
    input: Rec,
    updatePerformer: UpdateFn
): Promise<UpdateOutcome> {
    const stashIds = input.stash_ids as StashIdInput[] | undefined;
    if (stashIds?.length) {
        input.stash_ids = mergeStashIDs(performer.stash_ids, stashIds);
    }

    if (input.alias_list) {
        input.alias_list = cleanAliases(performer.name, input.alias_list as string[]);
    }

    const updateData: Rec = {
        ...input,
        id: performer.id,
    };

    const res = await updatePerformer(updateData);

    if (!res?.data?.performerUpdate)
        return {
            ok: false,
            message: `Failed to save performer "${performer.name}"`,
            details:
                res?.errors?.[0].message === "UNIQUE constraint failed: performers.name"
                    ? "Name already exists"
                    : res?.errors?.[0].message,
        };
    return { ok: true };
}

/* PerformerTagger handlePerformerUpdate: refreshing a performer already
   linked to this endpoint. No alias clean here; Stash's refresh has none. */
export async function performerRefreshSave(
    existing: { id: string; stash_ids: StashIdInput[] },
    input: Rec,
    updatePerformer: UpdateFn
): Promise<UpdateOutcome> {
    const stashIds = input.stash_ids as StashIdInput[] | undefined;
    // handle stash ids - we want to add, not set them
    if (stashIds?.length) {
        input.stash_ids = mergeStashIDs(existing.stash_ids, stashIds);
    }

    const updateData: Rec = {
        ...input,
        id: existing.id,
    };

    const res = await updatePerformer(updateData);
    if (!res?.data?.performerUpdate)
        return {
            ok: false,
            message: "Failed to save performer",
            details:
                res?.errors?.[0]?.message === "UNIQUE constraint failed: performers.name"
                    ? "Name already exists"
                    : res?.errors?.[0]?.message ?? "",
        };
    return { ok: true };
}

/* ---------- studios ---------- */

/* StudioModal onSave. `createParentStudio` is the modal's checkbox state
   (its effect sets it to !excluded.parent_id && !!studio.parent; the
   author can untick it only when the parent already exists locally),
   `parentHasStashIds` is what its useFindStudio on the parent's stored id
   answered (sendParentStudio is its negation). */
export function studioInputs(
    studio: ScrapedStudio,
    excluded: Record<string, boolean>,
    parentExcludedIn: Record<string, boolean>,
    createParentStudio: boolean,
    parentHasStashIds: boolean,
    endpoint: string | undefined,
    now: string
): { input: Rec; parent?: Rec } {
    const sendParentStudio = !parentHasStashIds;
    const parentExcluded = { ...parentExcludedIn };

    if (!studio.name) {
        throw new Error("studio name must set");
    }

    const studioData: Rec = {
        name: studio.name,
        urls: studio.urls,
        image: studio.image,
        parent_id: studio.parent?.stored_id,
        details: studio.details,
        aliases: studio.aliases
            ?.split(",")
            .map((a) => a.trim())
            .filter((a) => a),
        tag_ids: studio.tags?.map((t) => t.stored_id).filter((id) => id) as string[] | undefined,
    };

    // stashid handling code
    const remoteSiteID = studio.remote_site_id;
    const timeNow = now;
    if (remoteSiteID && endpoint) {
        studioData.stash_ids = [
            {
                endpoint,
                stash_id: remoteSiteID,
                updated_at: timeNow,
            },
        ];
    }

    // handle exclusions
    excludeFields(studioData, excluded);

    let parentData: Rec | undefined = undefined;

    if (createParentStudio && sendParentStudio) {
        if (!studio.parent?.name) {
            throw new Error("parent studio name must set");
        }

        parentData = {
            name: studio.parent?.name,
            urls: studio.parent?.urls,
            image: studio.parent?.image,
            details: studio.parent?.details,
            aliases: studio.parent?.aliases
                ?.split(",")
                .map((a) => a.trim())
                .filter((a) => a),
            tag_ids: studio.parent?.tags?.map((t) => t.stored_id).filter((id) => id) as string[] | undefined,
        };

        // stashid handling code
        const parentRemoteSiteID = studio.parent?.remote_site_id;
        if (parentRemoteSiteID && endpoint) {
            parentData.stash_ids = [
                {
                    endpoint,
                    stash_id: parentRemoteSiteID,
                    updated_at: timeNow,
                },
            ];
        }

        // handle exclusions
        // Can't exclude parent studio name when creating a new one
        parentExcluded.name = false;
        excludeFields(parentData, parentExcluded);
    }

    return { input: studioData, parent: parentData };
}

/* The modal's checkbox, as its effect leaves it before the author touches
   it. */
export function studioCreateParentDefault(studio: ScrapedStudio, excluded: Record<string, boolean>): boolean {
    return !excluded.parent_id && !!studio.parent;
}

export interface StudioSaveDeps {
    updateStudio: UpdateFn;
    createStudio: (opts: { variables: { input: Rec } }) => Promise<{ data?: Rec | null } | undefined>;
    mergeStudioStashIDs: (id: string, newStashIDs: StashIdInput[]) => Promise<StashIdInput[]>;
    errorText: (e: unknown) => string;
}

/* studios/StashSearchResult handleSave (and StudioTagger
   handleStudioUpdate, the same sequence). A failed parent write is
   reported and the studio is still saved, as Stash does. */
export async function studioSave(
    studio: { id: string; name: string },
    input: Rec,
    parentInput: Rec | undefined,
    deps: StudioSaveDeps
): Promise<UpdateOutcome & { parentError?: string }> {
    let parentError: string | undefined;
    if (parentInput) {
        try {
            // if parent id is set, then update the existing studio
            if (input.parent_id) {
                const parentUpdateData: Rec = {
                    ...parentInput,
                    id: input.parent_id,
                };

                parentUpdateData.stash_ids = await deps.mergeStudioStashIDs(
                    input.parent_id as string,
                    (parentInput.stash_ids as StashIdInput[]) ?? []
                );

                await deps.updateStudio(parentUpdateData);
            } else {
                const parentRes = await deps.createStudio({
                    variables: { input: parentInput },
                });
                input.parent_id = (parentRes?.data?.studioCreate as { id?: string } | undefined)?.id;
            }
        } catch (e) {
            parentError = `Failed to save studio "${parentInput.name}": ${deps.errorText(e)}`;
        }
    }

    const updateData: Rec = {
        ...input,
        id: studio.id,
    };

    updateData.stash_ids = await deps.mergeStudioStashIDs(studio.id, (input.stash_ids as StashIdInput[]) ?? []);

    const res = await deps.updateStudio(updateData);

    if (!res?.data?.studioUpdate) {
        const m = res?.errors?.[0]?.message ?? "";
        return {
            ok: false,
            parentError,
            message: `Failed to save studio "${studio.name}"`,
            details: m === "UNIQUE constraint failed: studios.name" ? "Name already exists" : m,
        };
    }
    return { ok: true, parentError };
}

/* ---------- tags ---------- */

/* TagModal handleSave. `existingParentId` is what its useFindTagsQuery
   (parent name, Equals, skipped when the parent has a stored id) found;
   `createParentTag` the checkbox (effect: !excluded.parent_ids &&
   !!tag.parent). */
export function tagInputs(
    tag: ScrapedTag,
    excluded: Record<string, boolean>,
    parentExcludedIn: Record<string, boolean>,
    createParentTag: boolean,
    existingParentId: string | undefined,
    endpoint: string | undefined,
    now: string
): { input: Rec; parent?: Rec } {
    const parentExcluded = { ...parentExcludedIn };
    const sendParentTag = !existingParentId;

    if (!tag.name) {
        throw new Error("tag name must be set");
    }

    const parentId = tag.parent?.stored_id ?? existingParentId;

    const tagData: Rec = {
        name: tag.name,
        description: tag.description ?? undefined,
        aliases: tag.alias_list?.filter((a) => a) ?? undefined,
        parent_ids: parentId ? [parentId] : undefined,
    };

    // stashid handling code
    const remoteSiteID = tag.remote_site_id;
    if (remoteSiteID && endpoint) {
        tagData.stash_ids = [
            {
                endpoint,
                stash_id: remoteSiteID,
                updated_at: now,
            },
        ];
    }

    // handle exclusions
    excludeFields(tagData, excluded);

    let parentData: Rec | undefined = undefined;

    // Categories don't have stash IDs, so we only create new parent tags
    if (createParentTag && sendParentTag && tag.parent && !tag.parent.stored_id) {
        parentData = {
            name: tag.parent.name,
            description: tag.parent.description ?? undefined,
        };

        // handle exclusions
        // Can't exclude parent tag name when creating a new one
        parentExcluded.name = false;
        excludeFields(parentData, parentExcluded);
    }

    return { input: tagData, parent: parentData };
}

export function tagCreateParentDefault(tag: ScrapedTag, excluded: Record<string, boolean>): boolean {
    return !excluded.parent_ids && !!tag.parent;
}

export interface TagSaveDeps {
    updateTag: UpdateFn;
    createTag: (opts: { variables: { input: Rec } }) => Promise<{ data?: Rec | null } | undefined>;
    mergeTagStashIDs: (id: string, newStashIDs: StashIdInput[]) => Promise<StashIdInput[]>;
    errorText: (e: unknown) => string;
}

/* tags/StashSearchResult handleSave: linking a tag to a search result.
   A failed parent create stops the save, as Stash does. */
export async function tagMatchSave(
    tag: { id: string; name: string },
    input: Rec,
    parentInput: Rec | undefined,
    deps: TagSaveDeps
): Promise<UpdateOutcome> {
    if (parentInput) {
        try {
            const parentRes = await deps.createTag({
                variables: { input: parentInput },
            });
            input.parent_ids = [(parentRes?.data?.tagCreate as { id?: string } | undefined)?.id].filter(
                Boolean
            ) as string[];
        } catch (e) {
            return {
                ok: false,
                message: `Failed to save tag "${parentInput.name}"`,
                details: deps.errorText(e),
            };
        }
    }

    const updateData: Rec = {
        ...input,
        id: tag.id,
    };

    updateData.stash_ids = await deps.mergeTagStashIDs(tag.id, (input.stash_ids as StashIdInput[]) ?? []);

    const res = await deps.updateTag(updateData);

    if (!res?.data?.tagUpdate) {
        const m = res?.errors?.[0]?.message ?? "";
        return {
            ok: false,
            message: `Failed to save tag "${(input.name as string) ?? tag.name}"`,
            details: m === "UNIQUE constraint failed: tags.name" ? "Name already exists" : m,
        };
    }
    return { ok: true };
}

/* TagTagger handleTagUpdate: refreshing a tag already linked. Parent ids
   merge with the tag's existing parents; a failed parent create is
   reported and the tag is still saved. */
export async function tagRefreshSave(
    existingTag: { id: string; parents: Array<{ id: string }> },
    scrapedName: string | null | undefined,
    input: Rec,
    parentInput: Rec | undefined,
    deps: TagSaveDeps
): Promise<UpdateOutcome & { parentError?: string }> {
    const tagID = existingTag.id;
    let parentError: string | undefined;

    if (tagID) {
        if (parentInput) {
            try {
                // cannot update parent tags, since there may be many
                if ((input.parent_ids as string[] | undefined)?.length) {
                    // ignore
                } else {
                    const parentRes = await deps.createTag({
                        variables: { input: parentInput },
                    });
                    const parentID = (parentRes?.data?.tagCreate as { id?: string } | undefined)?.id;
                    if (parentID) {
                        // merge parent ids below
                        input.parent_ids = [parentID];
                    }
                }
            } catch (e) {
                parentError = `Failed to save tag "${parentInput.name}": ${deps.errorText(e)}`;
            }
        }

        // always merge parent ids if included
        if (input.parent_ids) {
            input.parent_ids = uniq(existingTag.parents.map((p) => p.id).concat(input.parent_ids as string[]));
        }

        const updateData: Rec = {
            ...input,
            id: tagID,
        };
        updateData.stash_ids = await deps.mergeTagStashIDs(tagID, (input.stash_ids as StashIdInput[]) ?? []);

        const res = await deps.updateTag(updateData);
        if (!res?.data?.tagUpdate) {
            const m = res?.errors?.[0]?.message ?? "";
            return {
                ok: false,
                parentError,
                message: `Failed to save tag "${scrapedName ?? ""}"`,
                details: m === "UNIQUE constraint failed: tags.name" ? "Name already exists" : m,
            };
        }
    }
    return { ok: true, parentError };
}

/* ---------- stash-box batch jobs ---------- */

export type Kind = "performer" | "studio" | "tag";

function splitBatch(text: string): { names: string[]; stashIds: string[] } {
    const inputs = text
        .split(",")
        .map((n) => n.trim())
        .filter((n) => n.length > 0);
    return separateNamesAndStashIds(inputs);
}

/* batchAdd, per tagger. Null when there is nothing to send (Stash sends
   nothing then either). The performer tagger sends no exclude_fields on
   add and never creates parents; the other two do both. */
export function batchAddInput(
    kind: Kind,
    text: string,
    endpointIndex: number,
    excludedFields: string[] | undefined,
    createParent: boolean
): Rec | null {
    if (!text) return null;
    const { names, stashIds } = splitBatch(text);
    if (!(names.length > 0 || stashIds.length > 0)) return null;
    if (kind === "performer") {
        return {
            names: names.length > 0 ? names : undefined,
            stash_ids: stashIds.length > 0 ? stashIds : undefined,
            endpoint: endpointIndex,
            refresh: false,
            createParent: false,
        };
    }
    if (kind === "studio") {
        return {
            names: names.length > 0 ? names : undefined,
            stash_ids: stashIds.length > 0 ? stashIds : undefined,
            endpoint: endpointIndex,
            refresh: false,
            exclude_fields: excludedFields ?? [],
            createParent: createParent,
        };
    }
    return {
        names: names.length > 0 ? names : undefined,
        stash_ids: stashIds.length > 0 ? stashIds : undefined,
        endpoint: endpointIndex,
        refresh: false,
        createParent: createParent,
        exclude_fields: excludedFields ?? [],
    };
}

/* batchUpdate, per tagger. `ids` undefined means every one in the
   library (Stash's "all" radio). */
export function batchUpdateInput(
    kind: Kind,
    ids: string[] | undefined,
    endpointIndex: number,
    refresh: boolean,
    excludedFields: string[] | undefined,
    createParent: boolean
): Rec {
    if (kind === "performer") {
        return {
            ids: ids,
            endpoint: endpointIndex,
            refresh,
            exclude_fields: excludedFields ?? [],
            createParent: false,
        };
    }
    if (kind === "studio") {
        return {
            ids: ids,
            endpoint: endpointIndex,
            refresh,
            exclude_fields: excludedFields ?? [],
            createParent: createParent,
        };
    }
    return {
        ids: ids,
        endpoint: endpointIndex,
        refresh,
        createParent: createParent,
        exclude_fields: excludedFields ?? [],
    };
}
