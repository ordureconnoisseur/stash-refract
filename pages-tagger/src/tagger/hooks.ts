import { useCallback, useMemo } from "react";
import { errorText } from "../plugin-api";
import type { GqlResult, Services } from "../plugin-api";
import { mergeStashIDs, Rec, StashIdInput } from "./builders";

/*
   Stash's tagger hooks, on Stash's own services.

   useUpdatePerformer / useUpdateStudio / useUpdateTag are ported from
   components/Tagger/queries.ts (v0.31.1) as they are: the same generated
   mutation hook, errorPolicy "all" so a failed save comes back as
   `errors` instead of a throw, and the same cache write after it, which
   files the saved entity under the FindX query for its new stash id (so
   the next lookup by that id finds it without a request). The list the
   tagger draws reads the saved entity from Apollo's normalised cache, so
   a save shows on the page without a refetch, exactly as in Stash.
*/

type UpdateHandler = (input: Rec) => Promise<GqlResult | undefined>;

interface StoreLike {
    writeQuery: (o: { query: unknown; variables?: Rec; data: unknown }) => void;
}

export function useUpdatePerformer(svc: Services): UpdateHandler {
    const [updatePerformer] = svc.usePerformerUpdateMutation({
        onError: (errors: unknown) => errors,
        errorPolicy: "all",
    });

    return useCallback(
        (input: Rec) =>
            updatePerformer({
                variables: {
                    input,
                },
                update: (store: StoreLike, updatedPerformer: { data?: { performerUpdate?: Rec & { stash_ids: StashIdInput[] } } }) => {
                    if (!updatedPerformer.data?.performerUpdate) return;

                    updatedPerformer.data.performerUpdate.stash_ids.forEach((id) => {
                        store.writeQuery({
                            query: svc.FindPerformersDocument,
                            variables: {
                                performer_filter: {
                                    stash_id_endpoint: {
                                        stash_id: id.stash_id,
                                        endpoint: id.endpoint,
                                        modifier: svc.CriterionModifier.Equals,
                                    },
                                },
                            },
                            data: {
                                findPerformers: {
                                    count: 1,
                                    performers: [updatedPerformer.data!.performerUpdate!],
                                    __typename: "FindPerformersResultType",
                                },
                            },
                        });
                    });
                },
            }),
        [updatePerformer, svc]
    );
}

export function useUpdateStudio(svc: Services): UpdateHandler {
    const [updateStudio] = svc.useStudioUpdateMutation({
        onError: (errors: unknown) => errors,
        errorPolicy: "all",
    });

    return useCallback(
        (input: Rec) =>
            updateStudio({
                variables: {
                    input,
                },
                update: (
                    store: StoreLike,
                    updatedStudio: { data?: { studioUpdate?: Rec & { stash_ids: StashIdInput[]; parent_studio?: unknown } } }
                ) => {
                    if (!updatedStudio.data?.studioUpdate) return;

                    if (updatedStudio.data?.studioUpdate?.parent_studio) {
                        const ac = svc.getClient();
                        svc.evictQueries(ac.cache, svc.studioMutationImpactedQueries);
                    } else {
                        updatedStudio.data.studioUpdate.stash_ids.forEach((id) => {
                            store.writeQuery({
                                query: svc.FindStudiosDocument,
                                variables: {
                                    studio_filter: {
                                        stash_id_endpoint: {
                                            stash_id: id.stash_id,
                                            endpoint: id.endpoint,
                                            modifier: svc.CriterionModifier.Equals,
                                        },
                                    },
                                },
                                data: {
                                    findStudios: {
                                        count: 1,
                                        studios: [updatedStudio.data!.studioUpdate!],
                                        __typename: "FindStudiosResultType",
                                    },
                                },
                            });
                        });
                    }
                },
            }),
        [updateStudio, svc]
    );
}

export function useUpdateTag(svc: Services): UpdateHandler {
    const [updateTag] = svc.useTagUpdateMutation({
        onError: (errors: unknown) => errors,
        errorPolicy: "all",
    });

    return useCallback(
        (input: Rec) =>
            updateTag({
                variables: {
                    input,
                },
                update: (store: StoreLike, updatedTag: { data?: { tagUpdate?: Rec & { stash_ids: StashIdInput[] } } }) => {
                    if (!updatedTag.data?.tagUpdate) return;

                    updatedTag.data.tagUpdate.stash_ids.forEach((id) => {
                        store.writeQuery({
                            query: svc.FindTagsDocument,
                            variables: {
                                tag_filter: {
                                    stash_id_endpoint: {
                                        stash_id: id.stash_id,
                                        endpoint: id.endpoint,
                                        modifier: svc.CriterionModifier.Equals,
                                    },
                                },
                            },
                            data: {
                                findTags: {
                                    count: 1,
                                    tags: [updatedTag.data!.tagUpdate!],
                                    __typename: "FindTagsResultType",
                                },
                            },
                        });
                    });
                },
            }),
        [updateTag, svc]
    );
}

/* components/Tagger/utils.ts mergeEntityStashIDs and its two uses: the
   entity's stash ids are read fresh (queryFindStudio / queryFindTag), not
   taken from the list, as Stash does. */
async function mergeEntityStashIDs(
    fetchExisting: (id: string) => Promise<StashIdInput[] | undefined>,
    id: string,
    newStashIDs: StashIdInput[]
): Promise<StashIdInput[]> {
    const existing = await fetchExisting(id);
    if (existing) {
        return mergeStashIDs(existing, newStashIDs);
    }
    return newStashIDs;
}

export function mergeStudioStashIDs(svc: Services) {
    return (id: string, newStashIDs: StashIdInput[]) =>
        mergeEntityStashIDs(
            async (studioId) =>
                ((await svc.queryFindStudio(studioId))?.data as { findStudio?: { stash_ids?: StashIdInput[] } } | undefined)
                    ?.findStudio?.stash_ids,
            id,
            newStashIDs
        );
}

export function mergeTagStashIDs(svc: Services) {
    return (id: string, newStashIDs: StashIdInput[]) =>
        mergeEntityStashIDs(
            async (tagId) =>
                ((await svc.queryFindTag(tagId))?.data as { findTag?: { stash_ids?: StashIdInput[] } } | undefined)?.findTag
                    ?.stash_ids,
            id,
            newStashIDs
        );
}

/* ---------- the tagger's configuration (ui.taggerConfig) ---------- */

export interface TaggerConfig {
    selectedEndpoint?: string;
    excludedPerformerFields?: string[];
    excludedStudioFields?: string[];
    excludedTagFields?: string[];
    createParentStudios?: boolean;
    createParentTags?: boolean;
    [k: string]: unknown;
}

/* components/Tagger/constants.ts initialConfig, v0.31.1. Written back
   whole, as Stash's setConfig does, so a key this bundle does not know
   (the scene tagger's blacklist, its fingerprint queue) survives. */
export const INITIAL_CONFIG: TaggerConfig = {
    blacklist: ["\\sXXX\\s", "1080p", "720p", "2160p", "KTR", "RARBG", "\\scom\\s", "\\[", "\\]"],
    mode: "auto",
    setCoverImage: true,
    setTags: true,
    tagOperation: "merge",
    fingerprintQueue: {},
    excludedPerformerFields: ["name"],
    markSceneAsOrganizedOnSave: false,
    excludedStudioFields: ["name"],
    excludedTagFields: ["name"],
    createParentStudios: true,
    createParentTags: true,
};

export interface StashBox {
    endpoint: string;
    name: string;
}

interface ConfigData {
    configuration?: {
        ui?: { taggerConfig?: TaggerConfig };
        general?: { stashBoxes?: StashBox[] };
    };
}

const NOT_SAVED = "Stash did not save the setting";

export function useTaggerConfig(svc: Services): {
    loading: boolean;
    config: TaggerConfig;
    setConfig: (c: TaggerConfig) => Promise<string>;
    boxes: StashBox[];
} {
    const q = svc.useConfiguration();
    const [saveUISetting] = svc.useConfigureUISetting();
    const data = q.data as ConfigData | undefined;
    const config = (data?.configuration?.ui?.taggerConfig as TaggerConfig | undefined) ?? INITIAL_CONFIG;
    const boxes = useMemo(() => data?.configuration?.general?.stashBoxes ?? [], [data]);
    /* Resolves to "" once Stash has the setting, else to why not, so the
       caller can say so instead of looking saved. */
    const setConfig = useCallback(
        async (c: TaggerConfig): Promise<string> => {
            try {
                const r = await saveUISetting({ variables: { key: "taggerConfig", value: c } });
                return r && r.errors && r.errors.length ? r.errors[0].message || NOT_SAVED : "";
            } catch (e) {
                return errorText(e) || NOT_SAVED;
            }
        },
        [saveUISetting]
    );
    return { loading: !data && !!q.loading, config, setConfig, boxes };
}

/* The endpoint the tagger uses: the saved one if it is still configured,
   else the first, as Stash picks it. -1 when there is no stash-box. */
export function pickEndpoint(boxes: StashBox[], config: TaggerConfig): { index: number; box: StashBox | null } {
    const saved = boxes.findIndex((s) => s.endpoint === config.selectedEndpoint);
    const index = saved === -1 && boxes.length ? 0 : saved;
    return { index, box: index >= 0 ? boxes[index] : null };
}

export function boxName(box: StashBox, index: number): string {
    return box.name || `Stash-Box #${index + 1}`;
}

/* The stash-box site's base, for links to a record (utils/stashbox.ts
   getStashboxBase). */
export function boxBase(endpoint: string): string | undefined {
    return endpoint.match(/(https?:\/\/.*?\/)graphql/)?.[1];
}
