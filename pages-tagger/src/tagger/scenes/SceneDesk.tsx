import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { errorText, Rec, SceneServices, Services, warnOnce } from "./deps";
import { performerInput, studioInputs } from "../builders";
import { boxBase, pickEndpoint, StashBox, TaggerConfig, useTaggerConfig } from "../hooks";
import { FieldRow, rowStatus, RowStatus } from "../kinds";
import { bringToTop, Cell, scrollToLastRow, useRowsUnderBar } from "../Desk";
import { ArrowGlyph, CheckGlyph, Dialog, LinkGlyph, Menu, MoreGlyph, plural, SearchGlyph, useNarrow } from "../ui";
import {
    afterPerformerCreate,
    afterPerformerLink,
    afterStudioCreate,
    afterStudioLink,
    afterStudioUpdate,
    afterTagCreate,
    afterTagUpdate,
    clearQueue,
    coverImageData,
    defaultQuery,
    filterPerformers,
    initialPerformers,
    initialStudio,
    initialTags,
    linkStashIds,
    linkTagDialogInputs,
    LocalScene,
    objectTitle,
    queueFingerprint,
    ResultMap,
    saveSceneInput,
    SceneTag,
    SceneTaggerConfig,
    ScenePerformer,
    sceneSaveInput,
    SceneStudio,
    ScrapedScene,
    sortResults,
    studioModalSequence,
    tagCreateInput,
} from "./port";
import { EmptyPic } from "../facts";
import { SCRAPER_VALUE, ScraperPick, useSceneScrapers } from "./handoff";
import { clock, CreatePerformerDialog, CreateStudioDialog, EntityRow, Evidence, evidenceOf, LocalPicker, Meter, readEntity } from "./parts";

/*
   The scene desk: the match desk for scenes.

   Same shape as the other three (queue left, the scene in hand right),
   with the scene tagger's own evidence: each StashDB result carries a
   meter of the three fingerprints Stash compares (file hash, perceptual
   hash, length), and the results are ordered by Stash's own comparison.
   A result is picked by itself only when its fingerprints agree with the
   file; nothing is ever saved without the author.

   Every write is Stash's scene tagger's, built by port.ts (and
   ../builders.ts for the performer and studio creates), sent through
   Stash's own hooks:
     save            sceneUpdate, then the fingerprint queue in ui.taggerConfig
     record entities performerCreate / studioCreate / tagCreate, and the
                     link and update writes Stash's rows make
     Send fingerprints  submitStashBoxFingerprints, then the queue cleared
   With refract.tagger.dryRun=1 every one of them is logged and not sent.

   Where the desk differs from Stash's tagger on purpose: the studio,
   performer and tag choices follow Stash's starting values until the
   author changes one, per row (Stash freezes the whole list at the first
   change, so a performer created after another was changed was left
   off); and a whole page's fingerprint queue is kept in step locally
   between saves, so Save matched cannot drop an entry by writing the
   queue from a stale copy.
*/

const DRY_RUN_KEY = "refract.tagger.dryRun";
function dryRun(): boolean {
    try {
        return window.localStorage.getItem(DRY_RUN_KEY) === "1";
    } catch {
        return false;
    }
}
function dryLog(what: string, input: unknown): void {
    // eslint-disable-next-line no-console
    console.info("[refract-tagger] dry run, not sent: " + what, JSON.parse(JSON.stringify(input ?? null)));
}

/* The stash-box this desk matches against is the desk's own choice, kept
   per browser. Stash's scene list keeps its own tagger's state mounted in
   every display mode (FilteredSceneList wraps the whole list in
   TaggerContext), and that state writes taggerConfig.selectedEndpoint
   back to the source it picked when the list opened whenever the saved
   one differs. A pick the desk wrote there was undone within a frame, so
   the picker always snapped back (forum #221). Stash's saved endpoint is
   only where the desk starts. */
const SCENE_BOX_KEY = "refract.tagger.sceneBox";
const NO_SCRAPERS: ScraperPick[] = [];
function storedSceneBox(): string | null {
    try {
        return window.localStorage.getItem(SCENE_BOX_KEY);
    } catch {
        return null;
    }
}
export function storeSceneBox(endpoint: string): void {
    try {
        window.localStorage.setItem(SCENE_BOX_KEY, endpoint);
    } catch {
        /* the pick still holds until the list closes */
    }
}

type Group = "matched" | "candidates" | "needs" | "linked";

const GROUP_LABEL: Record<Group, string> = {
    matched: "Ready to save",
    candidates: "Has results",
    needs: "Needs a match",
    linked: "Linked",
};

interface Choice {
    excluded: Record<string, boolean>;
    /* Per row: the author's pick (null = skip) where it differs from
       Stash's starting value; absent rows follow it. */
    performers: Record<number, string | null>;
    studio?: { id: string | undefined };
    tags?: string[];
}

interface SceneState {
    query?: string;
    searching?: "query" | "fingerprint";
    error?: string;
    searched?: boolean;
    picked?: number;
    pickedBy?: "fingerprint" | "hand";
    choices: Record<number, Choice>;
    saving?: boolean;
    saved?: boolean;
    saveError?: string;
    skipped?: boolean;
    removed?: boolean;
}

const EMPTY: SceneState = { choices: {} };
const NO_CHOICE: Choice = { excluded: {}, performers: {} };

function isLinked(l: LocalScene, endpoint: string): boolean {
    return l.stash_ids.some((s) => s.endpoint === endpoint);
}

/* The scene's save, decided: the values every row of the desk shows and
   the save sends. */
interface Resolved {
    r: ScrapedScene;
    choice: Choice;
    performers: ScenePerformer[];
    performerIDs: Array<string | undefined>;
    studioID: string | undefined;
    tagIDs: string[];
}

function resolve(local: LocalScene, r: ScrapedScene, choice: Choice, config: SceneTaggerConfig, G: Record<string, string>): Resolved {
    const performers = filterPerformers(r, config, G);
    const start = initialPerformers(performers);
    const performerIDs = start.map((id, i) => (i in choice.performers ? choice.performers[i] ?? undefined : id));
    const studioID = choice.studio ? choice.studio.id : initialStudio(local, r);
    let tagIDs: string[];
    try {
        tagIDs = choice.tags ?? initialTags(local, r, config);
    } catch {
        tagIDs = local.tags.map((t) => t.id);
    }
    return { r, choice, performers, performerIDs, studioID, tagIDs };
}

/* ---------- the desk ---------- */

export const SceneDesk: React.FC<{ items: Rec[]; svc: Services; ssvc: SceneServices; onUseScraper?: (s: ScraperPick) => void }> = ({
    items,
    svc,
    ssvc,
    onUseScraper,
}) => {
    const { loading, config, setConfig, boxes } = useTaggerConfig(svc);
    const listed = useSceneScrapers(ssvc);
    const scrapers = onUseScraper ? listed : NO_SCRAPERS;
    const [chosen, setChosen] = useState<string | null>(storedSceneBox);
    const chooseBox = useCallback((endpoint: string) => {
        storeSceneBox(endpoint);
        setChosen(endpoint);
    }, []);
    const { box } = pickEndpoint(boxes, chosen && boxes.some((b) => b.endpoint === chosen) ? { ...config, selectedEndpoint: chosen } : config);
    if (loading) {
        return (
            <div className="refract-tg is-scene">
                <p className="rtg-quiet rtg-pad">Reading the tagger's settings</p>
            </div>
        );
    }
    if (!box) {
        return (
            <div className="refract-tg is-scene">
                <div className="rtg-empty">
                    <h2 className="rtg-empty-title">Add a stash-box to match scenes</h2>
                    <p className="rtg-quiet">The tagger matches your scenes to a stash-box such as StashDB by their fingerprints and fills them in from it.</p>
                    <a className="rtg-btn is-primary" href="/settings?tab=metadata-providers#stash-boxes">
                        Open Metadata Providers
                    </a>
                    {scrapers.length && onUseScraper ? (
                        <>
                            <p className="rtg-quiet">Or match with one of your scene scrapers, in Stash's own tagger.</p>
                            <label className="rtg-select">
                                <span className="rtg-sr">Scraper</span>
                                <select
                                    value=""
                                    onChange={(e) => {
                                        const s = scrapers.find((x) => SCRAPER_VALUE + x.id === e.currentTarget.value);
                                        if (s) onUseScraper(s);
                                    }}
                                >
                                    <option value="" disabled>
                                        Choose a scraper
                                    </option>
                                    {scrapers.map((s) => (
                                        <option key={s.id} value={SCRAPER_VALUE + s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </>
                    ) : null}
                </div>
            </div>
        );
    }
    return (
        <SceneDeskBody
            key={box.endpoint}
            items={items}
            ssvc={ssvc}
            box={box}
            boxes={boxes}
            onChooseBox={chooseBox}
            scrapers={scrapers}
            onUseScraper={onUseScraper}
            config={config as unknown as SceneTaggerConfig}
            setConfig={setConfig as unknown as (c: SceneTaggerConfig) => Promise<string>}
        />
    );
};

const SceneDeskBody: React.FC<{
    items: Rec[];
    ssvc: SceneServices;
    box: StashBox;
    boxes: StashBox[];
    onChooseBox: (endpoint: string) => void;
    scrapers: ScraperPick[];
    onUseScraper?: (s: ScraperPick) => void;
    config: SceneTaggerConfig;
    setConfig: (c: SceneTaggerConfig) => Promise<string>;
}> = ({ items, ssvc, box, boxes, onChooseBox, scrapers, onUseScraper, config, setConfig }) => {
    const [cfgErr, setCfgErr] = useState("");
    const itemRef = useRef<HTMLElement>(null);
    const barRef = useRef<HTMLDivElement>(null);
    const endpoint = box.endpoint;
    const boxName = box.name || "StashDB";
    const narrow = useNarrow();
    const G = ssvc.GenderEnum;
    const locals = useMemo(() => items as unknown as LocalScene[], [items]);
    const [states, setStates] = useState<Record<string, SceneState>>({});
    const statesRef = useRef(states);
    statesRef.current = states;
    const [results, setResults] = useState<ResultMap>({});
    const resultsRef = useRef(results);
    resultsRef.current = results;
    const [bump, setBump] = useState(0);
    const [busyEntity, setBusyEntity] = useState<string | null>(null);
    const [entityError, setEntityError] = useState<string | null>(null);
    const [dialog, setDialog] = useState<
        null | { kind: "saveAll" } | { kind: "submit" } | { kind: "settings" } | { kind: "performer"; p: ScenePerformer; idx: number } | { kind: "studio"; s: SceneStudio }
    >(null);
    const [sweep, setSweep] = useState<{ done: number; total: number; what: string } | null>(null);
    const sweepStop = useRef(false);
    const [showLinked, setShowLinked] = useState(false);
    const [showRemoved, setShowRemoved] = useState(false);
    const queryRef = useRef<HTMLInputElement>(null);

    /* The config the next write starts from: Stash's, until a write of
       ours lands before the configuration query has caught up. */
    const configRef = useRef(config);
    useEffect(() => {
        configRef.current = config;
    }, [config]);
    /* Resolves to "" once Stash has it, else to why not; a refusal also
       shows under the header, since the fingerprint queue writes here
       with no dialog open to say so. */
    const writeConfig = useCallback(
        async (c: SceneTaggerConfig): Promise<string> => {
            configRef.current = c;
            if (dryRun()) {
                dryLog("configureUISetting taggerConfig", c);
                return "";
            }
            const why = await setConfig(c);
            setCfgErr(why);
            return why;
        },
        [setConfig]
    );

    /* ---------- Stash's hooks ---------- */
    const [updateScene] = ssvc.useSceneUpdate();
    const [createPerformer] = ssvc.usePerformerCreate();
    const [updatePerformer] = ssvc.usePerformerUpdate();
    const [createStudio] = ssvc.useStudioCreate();
    const [updateStudio] = ssvc.useStudioUpdate();
    const [createTag] = ssvc.useTagCreate();
    const [updateTag] = ssvc.useTagUpdate();
    const [submitFingerprints] = ssvc.useSubmitStashBoxFingerprintsMutation();

    const send = useCallback(async (what: string, fn: (o: Rec) => Promise<unknown>, input: Rec, fake: Rec): Promise<Rec | undefined> => {
        if (dryRun()) {
            dryLog(what, input);
            return fake;
        }
        const r = (await fn({ variables: { input } })) as { data?: Rec };
        return r?.data ?? undefined;
    }, []);

    const patch = useCallback((id: string, p: Partial<SceneState> | ((s: SceneState) => Partial<SceneState>)) => {
        setStates((all) => {
            const cur = all[id] || EMPTY;
            const next = typeof p === "function" ? p(cur) : p;
            return { ...all, [id]: { ...cur, ...next } };
        });
    }, []);
    const setChoice = useCallback(
        (id: string, idx: number, f: (c: Choice) => Choice) =>
            patch(id, (cur) => ({ choices: { ...cur.choices, [idx]: f(cur.choices[idx] || NO_CHOICE) } })),
        [patch]
    );

    const groupOf = useCallback(
        (l: LocalScene, st: SceneState): Group => {
            if (st.saved) return "linked";
            const res = results[l.id];
            if (st.picked !== undefined && res && res[st.picked]) return "matched";
            if (res && res.length) return "candidates";
            if (isLinked(l, endpoint)) return "linked";
            return "needs";
        },
        [results, endpoint]
    );

    const visible = useMemo(() => locals.filter((l) => !(states[l.id] || EMPTY).removed || showRemoved), [locals, states, showRemoved]);
    const removedCount = locals.filter((l) => (states[l.id] || EMPTY).removed).length;

    const grouped = useMemo(() => {
        const g: Record<Group, LocalScene[]> = { matched: [], candidates: [], needs: [], linked: [] };
        visible.forEach((l) => g[groupOf(l, states[l.id] || EMPTY)].push(l));
        return g;
    }, [visible, states, groupOf]);

    const [activeId, setActiveId] = useState<string | null>(null);
    useEffect(() => {
        if (activeId && visible.some((l) => l.id === activeId)) return;
        const first = visible.find((l) => !isLinked(l, endpoint)) || visible[0];
        setActiveId(first ? first.id : null);
    }, [visible, activeId, endpoint]);
    const active = visible.find((l) => l.id === activeId) || null;
    const activeKey = active ? active.id : "";
    const below = useRowsUnderBar(itemRef, barRef, activeKey);
    useEffect(() => bringToTop(itemRef.current), [activeKey]);

    const step = useCallback(
        (dir: 1 | -1) => {
            if (!visible.length) return;
            const i = Math.max(0, visible.findIndex((l) => l.id === activeId));
            setActiveId(visible[(i + dir + visible.length) % visible.length].id);
        },
        [visible, activeId]
    );
    const nextOpen = useCallback(
        (from: string) => {
            const i = visible.findIndex((l) => l.id === from);
            for (let k = 1; k <= visible.length; k++) {
                const l = visible[(i + k + visible.length) % visible.length];
                const s = statesRef.current[l.id] || EMPTY;
                if (!s.saved && !s.skipped && !isLinked(l, endpoint) && l.id !== from) {
                    setActiveId(l.id);
                    return;
                }
            }
        },
        [visible, endpoint]
    );

    /* ---------- search ---------- */

    const land = useCallback(
        (l: LocalScene, list: ScrapedScene[] | undefined, error?: string) => {
            const sorted = list ? sortResults(l, list) : undefined;
            const first = sorted && sorted[0];
            const printed = !!first && evidenceOf(first, l).printed;
            setResults((all) => ({ ...all, [l.id]: sorted }));
            patch(l.id, {
                searching: undefined,
                searched: true,
                error,
                picked: printed ? 0 : undefined,
                pickedBy: printed ? "fingerprint" : undefined,
                choices: {},
                saved: false,
                saveError: undefined,
            });
        },
        [patch]
    );

    const source = useMemo(() => ({ stash_box_endpoint: endpoint }), [endpoint]);

    const doQuery = useCallback(
        async (l: LocalScene, q: string) => {
            const query = q.trim();
            if (!query) return;
            patch(l.id, { searching: "query", error: undefined, query });
            try {
                const r = await ssvc.queryScrapeSceneQuery(source, query);
                if (r.error) return land(l, undefined, r.error.message);
                if (r.errors && r.errors.length) return land(l, undefined, String(r.errors.map((e) => e.message)));
                land(l, ((r.data as Rec | undefined)?.scrapeSingleScene as ScrapedScene[]) || []);
            } catch (e) {
                land(l, undefined, errorText(e) || "No answer");
            }
        },
        [ssvc, source, patch, land]
    );

    const doPrint = useCallback(
        async (l: LocalScene) => {
            patch(l.id, { searching: "fingerprint", error: undefined });
            try {
                const r = await ssvc.queryScrapeScene(source, l.id);
                if (r.error) return land(l, undefined, r.error.message);
                if (r.errors && r.errors.length) return land(l, undefined, String(r.errors.map((e) => e.message)));
                land(l, ((r.data as Rec | undefined)?.scrapeSingleScene as ScrapedScene[]) || []);
            } catch (e) {
                land(l, undefined, errorText(e) || "No answer");
            }
        },
        [ssvc, source, patch, land]
    );

    /* Search all: every unlinked, unsearched scene on the page by its
       fingerprints in one batch (Stash's Scrape All), then the ones that
       found nothing by their query, two at a time. */
    const searchAll = useCallback(async () => {
        const targets = visible.filter((l) => {
            const s = statesRef.current[l.id] || EMPTY;
            return !isLinked(l, endpoint) && !s.saved && !s.searched && !s.searching;
        });
        if (!targets.length) return;
        sweepStop.current = false;
        setSweep({ done: 0, total: targets.length, what: "fingerprints" });
        targets.forEach((l) => patch(l.id, { searching: "fingerprint" }));
        const empty: LocalScene[] = [];
        try {
            const r = await ssvc.stashBoxSceneBatchQuery(
                targets.map((l) => l.id),
                endpoint
            );
            const lists = ((r.data as Rec | undefined)?.scrapeMultiScenes as ScrapedScene[][] | undefined) || [];
            if (r.error || !lists.length) {
                targets.forEach((l) => land(l, undefined, r.error ? r.error.message : "No answer"));
                setSweep(null);
                return;
            }
            targets.forEach((l, i) => {
                const list = lists[i] || [];
                if (list.length) land(l, list);
                else {
                    patch(l.id, { searching: undefined });
                    empty.push(l);
                }
            });
        } catch (e) {
            targets.forEach((l) => land(l, undefined, errorText(e) || "No answer"));
            setSweep(null);
            return;
        }
        if (!empty.length || sweepStop.current) {
            setSweep(null);
            return;
        }
        let done = 0;
        let next = 0;
        setSweep({ done, total: empty.length, what: "titles" });
        const worker = async () => {
            while (!sweepStop.current && next < empty.length) {
                const l = empty[next++];
                const s = statesRef.current[l.id] || EMPTY;
                await doQuery(l, s.query || defaultQuery(l, configRef.current));
                done += 1;
                setSweep({ done, total: empty.length, what: "titles" });
            }
        };
        await Promise.all([worker(), worker()]);
        setSweep(null);
    }, [visible, endpoint, ssvc, patch, land, doQuery]);

    /* ---------- the record's entities ---------- */

    const entityBusy = (key: string) => (busyEntity && busyEntity.startsWith(key) ? busyEntity.slice(key.length + 1) : undefined);

    const createPerformerFor = useCallback(
        async (l: LocalScene, p: ScenePerformer, idx: number, imageIndex: number): Promise<string | undefined> => {
            const input = performerInput(p as never, imageIndex, {}, endpoint, new Date().toISOString(), G);
            const data = await send("performerCreate", createPerformer, input, { performerCreate: { id: "dry-run-performer" } });
            const id = (data?.performerCreate as { id?: string } | undefined)?.id;
            if (id === undefined) return undefined;
            setResults((all) => afterPerformerCreate(all, p, id));
            /* Stash's row follows the new stored id unless the author has
               changed it; the desk's does too. */
            patch(l.id, (cur) => {
                const st = cur.picked;
                if (st === undefined) return {};
                const c = cur.choices[st] || NO_CHOICE;
                if (!(idx in c.performers)) return {};
                const performers = { ...c.performers };
                delete performers[idx];
                return { choices: { ...cur.choices, [st]: { ...c, performers } } };
            });
            return id;
        },
        [endpoint, G, send, createPerformer, patch]
    );

    const linkPerformer = useCallback(
        async (p: ScenePerformer, performerID: string) => {
            if (!p.remote_site_id || !endpoint) return;
            setBusyEntity("p:" + p.remote_site_id + ":link");
            setEntityError(null);
            try {
                const target = await readEntity(ssvc, "performer", performerID, true);
                if (target) {
                    const stash_ids = linkStashIds(target, String(p.remote_site_id), endpoint, new Date().toISOString());
                    await send("performerUpdate", updatePerformer, { id: performerID, stash_ids }, { performerUpdate: { id: performerID } });
                    setResults((all) => afterPerformerLink(all, p, performerID));
                    setBump((b) => b + 1);
                }
            } catch (e) {
                setEntityError(errorText(e));
            } finally {
                setBusyEntity(null);
            }
        },
        [endpoint, ssvc, send, updatePerformer]
    );

    const createNewStudio = useCallback(
        async (studio: { name?: string | null }, input: Rec): Promise<string | undefined> => {
            const data = await send("studioCreate", createStudio, input, { studioCreate: { id: "dry-run-studio-" + studio.name } });
            const id = (data?.studioCreate as { id?: string } | undefined)?.id;
            if (id === undefined) return undefined;
            setResults((all) => afterStudioCreate(all, studio, id));
            return id;
        },
        [send, createStudio]
    );

    const createStudioFor = useCallback(
        async (l: LocalScene, studio: SceneStudio, createParent: boolean, parentHas: boolean): Promise<string | undefined> => {
            const { input, parent } = studioInputs(studio as never, {}, {}, createParent, parentHas, endpoint, new Date().toISOString());
            const id = await studioModalSequence(studio, input, parent, {
                /* context.tsx updateExistingStudio: sends the input as given. */
                updateStudio: async (u: Rec) => {
                    const data = await send("studioUpdate", updateStudio, u, { studioUpdate: { id: u.id } });
                    const sid = (data?.studioUpdate as { id?: string } | undefined)?.id;
                    setResults((all) => afterStudioUpdate(all, u, endpoint, sid));
                },
                createNewStudio,
            });
            if (id !== undefined) {
                patch(l.id, (cur) => {
                    const st = cur.picked;
                    if (st === undefined) return {};
                    const c = cur.choices[st] || NO_CHOICE;
                    return { choices: { ...cur.choices, [st]: { ...c, studio: undefined } } };
                });
            }
            return id;
        },
        [endpoint, send, updateStudio, createNewStudio, patch]
    );

    const linkStudio = useCallback(
        async (s: SceneStudio, studioID: string) => {
            if (!s.remote_site_id || !endpoint) return;
            setBusyEntity("s:" + s.remote_site_id + ":link");
            setEntityError(null);
            try {
                const target = await readEntity(ssvc, "studio", studioID, true);
                if (target) {
                    const stash_ids = linkStashIds(target, String(s.remote_site_id), endpoint, new Date().toISOString());
                    await send("studioUpdate", updateStudio, { id: studioID, stash_ids }, { studioUpdate: { id: studioID } });
                    setResults((all) => afterStudioLink(all, s, studioID));
                    setBump((b) => b + 1);
                }
            } catch (e) {
                setEntityError(errorText(e));
            } finally {
                setBusyEntity(null);
            }
        },
        [endpoint, ssvc, send, updateStudio]
    );

    /* StashSearchResult onCreateTag: the tag created, stamped on every
       result, and added to this scene's tags. */
    const createTagFor = useCallback(
        async (l: LocalScene, idx: number, t: SceneTag, tagIDs: string[]) => {
            const input = tagCreateInput(t, endpoint);
            const data = await send("tagCreate", createTag, input, { tagCreate: { id: "dry-run-tag-" + t.name } });
            const id = (data?.tagCreate as { id?: string } | undefined)?.id;
            if (id === undefined) return;
            setResults((all) => afterTagCreate(all, t, id));
            setChoice(l.id, idx, (c) => ({ ...c, tags: [...tagIDs, id] }));
        },
        [endpoint, send, createTag, setChoice]
    );

    /* CreateLinkTagDialog, linking to one of yours: its name added as an
       alias and the record's id added to its stash ids. */
    const linkTagFor = useCallback(
        async (l: LocalScene, idx: number, t: SceneTag, existingId: string, tagIDs: string[]) => {
            const existing = await readEntity(ssvc, "tag", existingId, true);
            if (!existing) return;
            const out = linkTagDialogInputs(t, endpoint, false, t.name, { id: existing.id, aliases: existing.aliases, stash_ids: existing.stash_ids }, true);
            if (!out || !out.update) return;
            await send("tagUpdate", updateTag, out.update, { tagUpdate: { id: existing.id } });
            setResults((all) => afterTagUpdate(all, t, { id: existing.id }));
            const next = tagIDs.indexOf(existing.id) === -1 ? [...tagIDs, existing.id] : tagIDs;
            setChoice(l.id, idx, (c) => ({ ...c, tags: next }));
        },
        [ssvc, endpoint, send, updateTag, setChoice]
    );

    /* ---------- save ---------- */

    const doSave = useCallback(
        async (l: LocalScene, advance: boolean): Promise<boolean> => {
            const st = statesRef.current[l.id] || EMPTY;
            const list = resultsRef.current[l.id];
            if (st.saving || st.picked === undefined || !list || !list[st.picked]) return false;
            const cfg = configRef.current;
            const res = resolve(l, list[st.picked], st.choices[st.picked] || NO_CHOICE, cfg, G);
            patch(l.id, { saving: true, saveError: undefined });
            try {
                const img = await coverImageData(res.r, res.choice.excluded, cfg, fetch as never, blobToDataUrl);
                const { input, queueFingerprint: queue } = sceneSaveInput(
                    l,
                    res.r,
                    res.choice.excluded,
                    img,
                    res.performerIDs,
                    res.studioID,
                    res.tagIDs,
                    endpoint,
                    new Date().toISOString()
                );
                await send("sceneUpdate", updateScene, saveSceneInput(input, cfg), { sceneUpdate: { id: input.id } });
                if (queue && endpoint) writeConfig(queueFingerprint(configRef.current, endpoint, input.id));
                setResults((all) => ({ ...all, [l.id]: undefined }));
                patch(l.id, { saving: false, saved: true, picked: undefined });
                if (advance) nextOpen(l.id);
                return true;
            } catch (e) {
                patch(l.id, { saving: false, saveError: errorText(e) || "Stash did not save the scene." });
                return false;
            }
        },
        [G, patch, endpoint, send, updateScene, writeConfig, nextOpen]
    );

    const pending = (config.fingerprintQueue && config.fingerprintQueue[endpoint]) || [];
    const doSubmit = useCallback(async () => {
        const ids = (configRef.current.fingerprintQueue || {})[endpoint] || [];
        const input = { stash_box_endpoint: endpoint, scene_ids: ids };
        if (dryRun()) dryLog("submitStashBoxFingerprints", input);
        else await submitFingerprints({ variables: { input } });
        writeConfig(clearQueue(configRef.current, endpoint));
    }, [endpoint, submitFingerprints, writeConfig]);

    const pick = useCallback(
        (l: LocalScene, i: number) => {
            const list = resultsRef.current[l.id];
            if (!list || !list[i]) return;
            patch(l.id, { picked: i, pickedBy: "hand", saveError: undefined });
        },
        [patch]
    );
    const skip = useCallback(
        (l: LocalScene) => {
            patch(l.id, { skipped: true });
            nextOpen(l.id);
        },
        [patch, nextOpen]
    );
    const remove = useCallback(
        (l: LocalScene) => {
            patch(l.id, { removed: true });
            nextOpen(l.id);
        },
        [patch, nextOpen]
    );

    /* ---------- keys ---------- */

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (dialog) return;
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const t = e.target as HTMLElement | null;
            const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
            if (typing) {
                if (e.key === "Escape" && t === queryRef.current) {
                    t.blur();
                    e.preventDefault();
                }
                return;
            }
            if (!active) return;
            const st = statesRef.current[active.id] || EMPTY;
            let handled = true;
            if (e.key === "j") step(1);
            else if (e.key === "k") step(-1);
            else if (e.key === "/") {
                const el = queryRef.current;
                if (el) {
                    el.focus();
                    el.select();
                }
            } else if (e.key === "s" || e.key === "S") skip(active);
            else if (e.key === "f" || e.key === "F") doPrint(active);
            else if (e.key === "Enter") {
                if (st.picked !== undefined) doSave(active, true);
                else doQuery(active, st.query ?? defaultQuery(active, configRef.current));
            } else if (/^[1-9]$/.test(e.key)) pick(active, +e.key - 1);
            else handled = false;
            if (handled) {
                e.preventDefault();
                e.stopPropagation();
            }
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, [active, dialog, step, skip, doPrint, doSave, doQuery, pick]);

    /* ---------- render ---------- */

    const total = visible.length;
    const linkedCount = grouped.linked.length;
    const ready = grouped.matched;
    const unsearched = visible.filter((l) => {
        const s = states[l.id] || EMPTY;
        return !isLinked(l, endpoint) && !s.saved && !s.searched;
    }).length;

    const boxOptions = boxes.map((b, i) => (
        <option key={b.endpoint} value={b.endpoint}>
            {b.name || "Stash-Box #" + (i + 1)}
        </option>
    ));
    /* A stash-box stays on this desk; a scraper hands the list to Stash's
       own tagger (handoff.tsx). */
    const pickSource = (value: string) => {
        if (value.startsWith(SCRAPER_VALUE)) {
            const s = scrapers.find((x) => SCRAPER_VALUE + x.id === value);
            if (s && onUseScraper) onUseScraper(s);
            return;
        }
        onChooseBox(value);
    };

    const header = (
        <header className="rtg-head">
            <div className="rtg-head-title">
                <h2 className="rtg-title">Match scenes to {boxName}</h2>
                <div className="rtg-progress" aria-label={linkedCount + " of " + total + " linked on this page"}>
                    <span className="rtg-progress-bar">
                        <i style={{ width: total ? (100 * linkedCount) / total + "%" : "0%" }} />
                    </span>
                    <span className="rtg-quiet">
                        {linkedCount} of {total} on this page linked
                    </span>
                </div>
            </div>
            <div className="rtg-head-actions">
                {boxes.length > 1 || scrapers.length ? (
                    <label className="rtg-select">
                        <span className="rtg-sr">Match with</span>
                        <select value={endpoint} onChange={(e) => pickSource(e.currentTarget.value)}>
                            {scrapers.length ? (
                                <>
                                    <optgroup label="Stash-boxes">{boxOptions}</optgroup>
                                    <optgroup label="Scrapers, in Stash's tagger">
                                        {scrapers.map((s) => (
                                            <option key={s.id} value={SCRAPER_VALUE + s.id}>
                                                {s.name}
                                            </option>
                                        ))}
                                    </optgroup>
                                </>
                            ) : (
                                boxOptions
                            )}
                        </select>
                    </label>
                ) : null}
                {pending.length ? (
                    <button
                        type="button"
                        className="rtg-chip-btn"
                        aria-label={plural(pending.length, "fingerprint", "fingerprints") + " to send"}
                        onClick={() => setDialog({ kind: "submit" })}
                    >
                        {narrow ? pending.length + " to send" : plural(pending.length, "fingerprint", "fingerprints") + " to send"}
                    </button>
                ) : null}
                {sweep ? (
                    <button type="button" className="rtg-btn" onClick={() => (sweepStop.current = true)}>
                        {sweep.what === "fingerprints" ? "Matching fingerprints" : "Searching " + sweep.done + " of " + sweep.total}. Stop
                    </button>
                ) : (
                    <button type="button" className="rtg-btn is-ghost" disabled={!unsearched} onClick={searchAll}>
                        <SearchGlyph />
                        <span>{narrow ? "Search all" : "Search all on this page"}</span>
                    </button>
                )}
                {ready.length ? (
                    <button type="button" className="rtg-btn is-ready" onClick={() => setDialog({ kind: "saveAll" })}>
                        Save {ready.length} ready
                    </button>
                ) : null}
                <Menu
                    label="More"
                    glyph={<MoreGlyph />}
                    items={[
                        { label: "Tagger settings", hint: "Query, tags, cover", onSelect: () => setDialog({ kind: "settings" }) },
                        {
                            label: showRemoved ? "Hide removed scenes" : "Show " + plural(removedCount, "removed scene", "removed scenes"),
                            disabled: !removedCount,
                            onSelect: () => setShowRemoved(!showRemoved),
                        },
                    ]}
                />
            </div>
            {dryRun() ? <p className="rtg-dry">Dry run: saves are logged to the console and nothing is written.</p> : null}
        </header>
    );

    const queue = narrow ? (
        <nav className="rtg-strip is-scenes" aria-label="This page's scenes">
            {visible.map((l) => {
                const s = states[l.id] || EMPTY;
                const g = groupOf(l, s);
                return (
                    <button
                        key={l.id}
                        type="button"
                        className={"rtg-strip-item is-" + g + (l.id === activeId ? " is-active" : "")}
                        aria-current={l.id === activeId ? "true" : undefined}
                        aria-label={objectTitle(l) + ", " + stateLine(l, s, g, results[l.id])}
                        onClick={() => setActiveId(l.id)}
                    >
                        <Shot l={l} />
                        <i className="rtg-dot" aria-hidden="true" />
                    </button>
                );
            })}
        </nav>
    ) : (
        <nav className="rtg-queue" aria-label="This page's scenes">
            {(["matched", "candidates", "needs", "linked"] as Group[]).map((g) => {
                const list = grouped[g];
                if (!list.length) return null;
                const folded = g === "linked" && !showLinked;
                return (
                    <section key={g} className={"rtg-qgroup is-" + (g === "matched" ? "ready" : g)}>
                        <h3 className="rtg-qhead">
                            {g === "linked" ? (
                                <button type="button" className="rtg-qfold" aria-expanded={!folded} onClick={() => setShowLinked(!showLinked)}>
                                    <span>{GROUP_LABEL[g]}</span>
                                    <span className="rtg-count">{list.length}</span>
                                    <span className={"rtg-chev" + (folded ? "" : " is-open")} aria-hidden="true" />
                                </button>
                            ) : (
                                <>
                                    <span>{GROUP_LABEL[g]}</span>
                                    <span className="rtg-count">{list.length}</span>
                                </>
                            )}
                        </h3>
                        {folded ? null : (
                            <ul className="rtg-qlist">
                                {list.map((l) => {
                                    const s = states[l.id] || EMPTY;
                                    return (
                                        <li key={l.id}>
                                            <button
                                                type="button"
                                                className={
                                                    "rtg-qitem is-scene" + (l.id === activeId ? " is-active" : "") + (s.skipped && g !== "linked" ? " is-skipped" : "")
                                                }
                                                aria-current={l.id === activeId ? "true" : undefined}
                                                onClick={() => setActiveId(l.id)}
                                            >
                                                <Shot l={l} />
                                                <span className="rtg-qtext">
                                                    <span className="rtg-qname">{objectTitle(l)}</span>
                                                    <span className={"rtg-qstate" + (s.saveError || s.error ? " is-bad" : "")}>{stateLine(l, s, g, results[l.id])}</span>
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>
                );
            })}
            <dl className="rtg-keys rtg-quiet">
                <dt>
                    <kbd>J</kbd> <kbd>K</kbd>
                </dt>
                <dd>Next, previous</dd>
                <dt>
                    <kbd>F</kbd>
                </dt>
                <dd>Match by fingerprint</dd>
                <dt>
                    <kbd>/</kbd>
                </dt>
                <dd>Search by title</dd>
                <dt>
                    <kbd>1</kbd> to <kbd>9</kbd>
                </dt>
                <dd>Pick a result</dd>
                <dt>
                    <kbd>Enter</kbd>
                </dt>
                <dd>Search, or save the pick</dd>
                <dt>
                    <kbd>S</kbd>
                </dt>
                <dd>Skip</dd>
            </dl>
        </nav>
    );

    const st = active ? states[active.id] || EMPTY : EMPTY;
    const list = active ? results[active.id] : undefined;
    const picked = active && list && st.picked !== undefined ? list[st.picked] : undefined;
    const res = active && picked ? resolve(active, picked, st.choices[st.picked!] || NO_CHOICE, config, G) : null;

    return (
        <div className={"refract-tg is-scene" + (narrow ? " is-narrow" : "")}>
            {header}
            {cfgErr ? (
                <p className="rtg-bad" role="alert">
                    A tagger setting was not saved: {cfgErr}
                </p>
            ) : null}
            {!visible.length ? (
                <div className="rtg-empty">
                    <h2 className="rtg-empty-title">No scenes on this page</h2>
                    <p className="rtg-quiet">{removedCount ? "Every scene here was removed from the view. Show them again from More." : "Change the filter to bring scenes here."}</p>
                </div>
            ) : (
                <div className="rtg-body">
                    {queue}
                    {active ? (
                        <section className="rtg-item" aria-label={objectTitle(active)} key={active.id} ref={itemRef}>
                            <Subject l={active} st={st} narrow={narrow} box={box} position={visible.indexOf(active) + 1} total={visible.length} onStep={step} />
                            <form
                                className="rtg-search is-scene"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    doQuery(active, st.query ?? defaultQuery(active, config));
                                }}
                            >
                                <label className="rtg-sr" htmlFor="rtg-sq">
                                    Search {boxName} by title
                                </label>
                                <input
                                    id="rtg-sq"
                                    ref={queryRef}
                                    className="rtg-input"
                                    value={st.query ?? defaultQuery(active, config)}
                                    onChange={(e) => patch(active.id, { query: e.currentTarget.value })}
                                    placeholder={"Title, studio or date to search " + boxName}
                                    autoComplete="off"
                                    spellCheck={false}
                                />
                                <button type="submit" className="rtg-btn" disabled={!!st.searching}>
                                    {st.searching === "query" ? "Searching" : "Search"}
                                </button>
                                <button type="button" className="rtg-btn is-print" disabled={!!st.searching} onClick={() => doPrint(active)}>
                                    {st.searching === "fingerprint" ? "Matching" : narrow ? "Fingerprint" : "Match by fingerprint"}
                                </button>
                            </form>

                            <Results l={active} st={st} list={list} boxName={boxName} onPick={(i) => pick(active, i)} />

                            {res ? (
                                <>
                                    <SceneLedger
                                        l={active}
                                        res={res}
                                        config={config}
                                        narrow={narrow}
                                        boxName={boxName}
                                        remote={picked && picked.remote_site_id && boxBase(endpoint) ? boxBase(endpoint) + "scenes/" + picked.remote_site_id : undefined}
                                        onToggle={(key, on) =>
                                            setChoice(active.id, st.picked!, (c) => ({ ...c, excluded: { ...c.excluded, [key]: !on } }))
                                        }
                                    />
                                    <section className="rtg-entities" aria-label="Studio and performers">
                                        <ul className="rtg-erows">
                                            {res.r.studio ? (
                                                <EntityRow
                                                    svc={ssvc}
                                                    kind="studio"
                                                    scraped={res.r.studio}
                                                    chosen={res.studioID}
                                                    endpoint={endpoint}
                                                    boxName={boxName}
                                                    remoteLink={res.r.studio.remote_site_id && boxBase(endpoint) ? boxBase(endpoint) + "studios/" + res.r.studio.remote_site_id : undefined}
                                                    bump={bump}
                                                    busy={entityBusy("s:" + res.r.studio.remote_site_id)}
                                                    onChoose={(id) => setChoice(active.id, st.picked!, (c) => ({ ...c, studio: { id } }))}
                                                    onCreate={() => setDialog({ kind: "studio", s: res.r.studio! })}
                                                    onLink={() => res.studioID && linkStudio(res.r.studio!, res.studioID)}
                                                />
                                            ) : null}
                                            {res.performers.map((p, i) => (
                                                <EntityRow
                                                    key={(p.remote_site_id || p.name || "") + i}
                                                    svc={ssvc}
                                                    kind="performer"
                                                    scraped={p}
                                                    chosen={res.performerIDs[i]}
                                                    endpoint={endpoint}
                                                    boxName={boxName}
                                                    remoteLink={p.remote_site_id && boxBase(endpoint) ? boxBase(endpoint) + "performers/" + p.remote_site_id : undefined}
                                                    bump={bump}
                                                    busy={entityBusy("p:" + p.remote_site_id)}
                                                    onChoose={(id) =>
                                                        setChoice(active.id, st.picked!, (c) => ({ ...c, performers: { ...c.performers, [i]: id ?? null } }))
                                                    }
                                                    onCreate={() => setDialog({ kind: "performer", p, idx: i })}
                                                    onLink={() => res.performerIDs[i] && linkPerformer(p, res.performerIDs[i]!)}
                                                />
                                            ))}
                                        </ul>
                                        {active.performers.length ? (
                                            <p className="rtg-quiet rtg-entities-note">
                                                {"Keeps " + active.performers.map((p) => p.name).join(", ") + ": the tagger adds performers and never removes them."}
                                            </p>
                                        ) : null}
                                        {entityError ? <p className="rtg-bad">{entityError}</p> : null}
                                    </section>
                                    <TagsPanel
                                        svc={ssvc}
                                        l={active}
                                        res={res}
                                        config={config}
                                        boxName={boxName}
                                        onRemove={(id) => setChoice(active.id, st.picked!, (c) => ({ ...c, tags: res.tagIDs.filter((x) => x !== id) }))}
                                        onCreate={(t) => createTagFor(active, st.picked!, t, res.tagIDs)}
                                        onLink={(t, id) => linkTagFor(active, st.picked!, t, id, res.tagIDs)}
                                    />
                                </>
                            ) : null}

                            {st.saveError ? (
                                <div className="rtg-bad rtg-panel" role="alert">
                                    <strong>Not saved</strong>
                                    <div>{st.saveError}</div>
                                </div>
                            ) : null}

                            <div className="rtg-actions" ref={barRef}>
                                <button type="button" className="rtg-btn" onClick={() => skip(active)}>
                                    Skip
                                </button>
                                <button type="button" className="rtg-btn is-primary is-big" disabled={!res || !!st.saving} onClick={() => doSave(active, true)}>
                                    {st.saving ? "Saving" : "Save"}
                                </button>
                                {narrow ? (
                                    <button type="button" className="rtg-btn is-next" onClick={() => step(1)}>
                                        Next
                                    </button>
                                ) : (
                                    <>
                                        <button type="button" className="rtg-link rtg-remove" onClick={() => remove(active)}>
                                            Remove from view
                                        </button>
                                        {below ? (
                                            <button type="button" className="rtg-link rtg-hint" onClick={() => scrollToLastRow(itemRef.current)}>
                                                {plural(below, "more row", "more rows")} under this bar
                                            </button>
                                        ) : (
                                            <span className="rtg-quiet rtg-hint">{res ? "Enter saves" : "Pick a result to see what saving would change"}</span>
                                        )}
                                    </>
                                )}
                            </div>
                        </section>
                    ) : null}
                </div>
            )}

            {dialog && dialog.kind === "performer" && active ? (
                <CreatePerformerDialog
                    performer={dialog.p}
                    boxName={boxName}
                    onClose={() => setDialog(null)}
                    onCreate={(img) => createPerformerFor(active, dialog.p, dialog.idx, img)}
                />
            ) : null}
            {dialog && dialog.kind === "studio" && active ? (
                <CreateStudioDialog
                    svc={ssvc}
                    studio={dialog.s}
                    boxName={boxName}
                    onClose={() => setDialog(null)}
                    onCreate={(cp, has) => createStudioFor(active, dialog.s, cp, has)}
                />
            ) : null}
            {dialog && dialog.kind === "saveAll" ? (
                <SaveReadyDialog
                    items={ready.map((l) => {
                        const s = states[l.id] || EMPTY;
                        const r = (results[l.id] || [])[s.picked!];
                        return { l, r, by: s.pickedBy, ev: r ? evidenceOf(r, l) : null };
                    })}
                    onClose={() => setDialog(null)}
                    save={(l) => doSave(l, false)}
                />
            ) : null}
            {dialog && dialog.kind === "submit" ? (
                <SubmitDialog count={pending.length} boxName={boxName} onClose={() => setDialog(null)} submit={doSubmit} />
            ) : null}
            {dialog && dialog.kind === "settings" ? (
                <SettingsDialog config={config} G={G} onClose={() => setDialog(null)} save={writeConfig} />
            ) : null}
        </div>
    );
};

function stateLine(l: LocalScene, s: SceneState, g: Group, list: ScrapedScene[] | undefined): string {
    if (s.saving) return "Saving";
    if (s.saveError) return "Not saved";
    if (s.searching) return s.searching === "fingerprint" ? "Matching fingerprints" : "Searching";
    if (s.saved) return "Saved";
    if (s.removed) return "Removed from view";
    if (g === "matched") return s.pickedBy === "fingerprint" ? "Picked by fingerprint" : "Picked";
    if (s.error) return "StashDB did not answer";
    if (list && list.length) return plural(list.length, "result", "results");
    if (s.searched) return "No results";
    if (g === "linked") return "Linked";
    if (s.skipped) return "Skipped";
    void l;
    return "Not searched";
}

/* ---------- pieces ---------- */

const Shot: React.FC<{ l: LocalScene; big?: boolean }> = ({ l, big }) => {
    const src = l.paths && l.paths.screenshot;
    return (
        <span className={"rtg-shot" + (big ? " is-big" : "")} aria-hidden="true">
            {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : <EmptyPic kind="scene" />}
        </span>
    );
};

const Subject: React.FC<{
    l: LocalScene;
    st: SceneState;
    narrow: boolean;
    box: StashBox;
    position: number;
    total: number;
    onStep: (d: 1 | -1) => void;
}> = ({ l, st, narrow, box, position, total, onStep }) => {
    const file = l.files[0];
    const linked = l.stash_ids.find((s) => s.endpoint === box.endpoint);
    const base = boxBase(box.endpoint);
    const fileName = file ? file.path.replace(/^.*[\\/]/, "") : "";
    const title = objectTitle(l);
    /* The scene's own facts in the pills the performer, studio and tag
       desks use, so the four desks read alike. */
    const facts: Array<[string, string]> = (
        [
            ["Length", file && file.duration ? clock(file.duration) : ""],
            ["Size", file && file.height ? file.height + "p" : ""],
            ["Studio", l.studio ? l.studio.name : ""],
            ["Date", l.date || ""],
            ["Performers", l.performers.length ? String(l.performers.length) : ""],
            ["Tags", l.tags.length ? String(l.tags.length) : ""],
        ] as Array<[string, string]>
    ).filter((f) => !!f[1]);
    return (
        <div className="rtg-subject is-scene">
            <a className="rtg-shot-link" href={"/scenes/" + l.id} target="_blank" rel="noopener noreferrer">
                <Shot l={l} big />
                <span className="rtg-sr">Open the scene</span>
            </a>
            <div className="rtg-subject-text">
                {narrow ? (
                    <p className="rtg-pos rtg-quiet">
                        {position} of {total}
                    </p>
                ) : null}
                <h3 className="rtg-name">
                    <a href={"/scenes/" + l.id}>{title}</a>
                </h3>
                {fileName && fileName !== title ? <p className="rtg-file rtg-quiet">{fileName}</p> : null}
                {facts.length ? (
                    <span className="rtg-facts">
                        {facts.map(([k, v]) => (
                            <span key={k} className="rtg-fact">
                                <span className="rtg-fact-label">{k}</span>
                                <span className="rtg-fact-value">{v}</span>
                            </span>
                        ))}
                    </span>
                ) : null}
                {linked && !st.saved ? (
                    <p className="rtg-linked">
                        <CheckGlyph />
                        <span>Linked to {box.name || "the stash-box"}</span>
                        {base ? (
                            <a className="rtg-ext" href={base + "scenes/" + linked.stash_id} target="_blank" rel="noopener noreferrer">
                                <span className="rtg-sr">Open on {box.name}</span>
                                <LinkGlyph />
                            </a>
                        ) : null}
                    </p>
                ) : null}
                {st.saved ? (
                    <p className="rtg-linked is-saved">
                        <CheckGlyph />
                        <span>Saved</span>
                    </p>
                ) : null}
            </div>
            {narrow ? (
                <div className="rtg-steps">
                    <button type="button" className="rtg-icon-btn" onClick={() => onStep(-1)} aria-label="Previous">
                        <ArrowGlyph dir="left" />
                    </button>
                    <button type="button" className="rtg-icon-btn" onClick={() => onStep(1)} aria-label="Next">
                        <ArrowGlyph dir="right" />
                    </button>
                </div>
            ) : null}
        </div>
    );
};

const Results: React.FC<{
    l: LocalScene;
    st: SceneState;
    list: ScrapedScene[] | undefined;
    boxName: string;
    onPick: (i: number) => void;
}> = ({ l, st, list, boxName, onPick }) => {
    if (st.searching && !list) {
        return <p className="rtg-quiet rtg-pad">{st.searching === "fingerprint" ? "Looking for this file's fingerprints on " + boxName : "Searching " + boxName}</p>;
    }
    if (st.error && !list) {
        return <p className="rtg-bad rtg-pad">{boxName} did not answer ({st.error}). Try again, or check the stash-box in Settings.</p>;
    }
    if (!list) {
        if (st.saved) return null;
        return (
            <p className="rtg-quiet rtg-pad">
                Not searched yet. Press <kbd>F</kbd> to look this file's fingerprints up on {boxName}, or <kbd>Enter</kbd> to search by the title above.
            </p>
        );
    }
    if (!list.length) {
        return (
            <p className="rtg-quiet rtg-pad">
                {boxName} has nothing for this {st.query !== undefined ? "search" : "file"}. Try the title, the studio and date, or a performer's name.
            </p>
        );
    }
    return (
        <div className="rtg-cands-wrap">
            <p className="rtg-quiet rtg-cands-note">
                {plural(list.length, "result", "results")}
                {list.length > 1 ? ", the closest fingerprints first." : "."}
            </p>
            <ol className="rtg-cands is-scenes" role="listbox" aria-label="Results">
                {list.map((r, i) => {
                    const on = st.picked === i;
                    const ev: Evidence = evidenceOf(r, l);
                    const where = [r.studio ? r.studio.name : "", r.date || ""].filter(Boolean).join(", ");
                    const who = (r.performers || []).map((p) => p.name).filter(Boolean);
                    return (
                        <li key={(r.remote_site_id || "") + i} className={"rtg-cand is-scene" + (on ? " is-picked" : "")}>
                            <button type="button" className="rtg-cand-hit" role="option" aria-selected={on} onClick={() => onPick(i)}>
                                <span className="rtg-cand-img is-scene">{r.image ? <img src={r.image} alt="" loading="lazy" decoding="async" /> : null}</span>
                                <span className="rtg-cand-body">
                                    <span className="rtg-cand-name">{r.title || "Untitled"}</span>
                                    {where ? <span className="rtg-cand-dis">{where}</span> : null}
                                    {who.length ? <span className="rtg-cand-who">{who.join(", ")}</span> : null}
                                    <Meter ev={ev} />
                                </span>
                                {i < 9 ? (
                                    <kbd className="rtg-key" aria-hidden="true">
                                        {i + 1}
                                    </kbd>
                                ) : null}
                                {on ? <span className="rtg-picked">{st.pickedBy === "fingerprint" ? "Picked by fingerprint" : "Picked"}</span> : null}
                            </button>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
};

/* ---------- the ledger ----------

   The fields handleSave writes, keyed by the names its exclusions use
   (title, date, code, director, url, details, cover_image, stash_ids).
   What each row says is what resolveField does: an empty record value
   keeps yours ("Kept"), urls are merged (yours stay, the record's are
   added), stash ids replace this stash-box's own entry. */

const STATUS_WORD: Record<RowStatus, string> = { same: "Same", new: "New", differs: "Changes", yours: "Kept" };

const SceneLedger: React.FC<{
    l: LocalScene;
    res: Resolved;
    config: SceneTaggerConfig;
    narrow: boolean;
    boxName: string;
    remote?: string;
    onToggle: (key: string, on: boolean) => void;
}> = ({ l, res, config, narrow, boxName, remote, onToggle }) => {
    const [all, setAll] = useState(false);
    const r = res.r;
    const ex = res.choice.excluded;
    const t = (v: unknown) => (v === null || v === undefined || v === "" ? [] : [String(v)]);
    const urlsTheirs = Array.from(new Set((l.urls || []).concat(r.urls || [])));
    const rows: Array<FieldRow & { lock?: string }> = [
        { key: "title", label: "Title", shape: "text", excl: ["title"], yours: t(l.title), theirs: t(r.title), toggle: true },
        { key: "date", label: "Date", shape: "text", excl: ["date"], yours: t(l.date), theirs: t(r.date), toggle: true },
        { key: "code", label: "Studio code", shape: "text", excl: ["code"], yours: t(l.code), theirs: t(r.code), toggle: true },
        { key: "director", label: "Director", shape: "text", excl: ["director"], yours: t(l.director), theirs: t(r.director), toggle: true },
        { key: "url", label: "Links", shape: "list", excl: ["url"], yours: l.urls || [], theirs: r.urls ? urlsTheirs : [], toggle: true },
        { key: "details", label: "Details", shape: "long", excl: ["details"], yours: t(l.details), theirs: t(r.details), toggle: true },
        {
            key: "cover_image",
            label: "Cover",
            shape: "image",
            excl: ["cover_image"],
            yours: l.paths && l.paths.screenshot ? [l.paths.screenshot] : [],
            theirs: t(r.image),
            toggle: config.setCoverImage,
            lock: config.setCoverImage ? undefined : "The tagger's settings leave covers alone.",
        },
        {
            key: "stash_ids",
            label: boxName + " link",
            shape: "text",
            excl: ["stash_ids"],
            yours: t((l.stash_ids.find((s) => s.endpoint && r.remote_site_id && s.stash_id === r.remote_site_id) || {}).stash_id),
            theirs: t(r.remote_site_id),
            toggle: true,
        },
    ];
    const withStatus = rows.map((x) => ({ r: x, s: rowStatus(x) })).filter((x) => x.s !== null) as Array<{ r: FieldRow & { lock?: string }; s: RowStatus }>;
    const isOn = (x: FieldRow & { lock?: string }) => !x.lock && !x.excl.some((k) => ex[k]);
    const writes = withStatus.filter((x) => (x.s === "new" || x.s === "differs") && isOn(x.r)).length;
    const shown = narrow && !all ? withStatus.filter((x) => x.s === "new" || x.s === "differs") : withStatus;
    const hidden = withStatus.length - shown.length;
    return (
        <section className="rtg-ledger" aria-label="What saving changes">
            <header className="rtg-ledger-head">
                <p className="rtg-ledger-sum">
                    {"Links this scene to " + boxName + "'s " + (r.title ? r.title : "record")}
                    {remote ? (
                        <a className="rtg-ext" href={remote} target="_blank" rel="noopener noreferrer">
                            <span className="rtg-sr">Open on {boxName}</span>
                            <LinkGlyph />
                        </a>
                    ) : null}
                    <span className="rtg-quiet">: {writes ? plural(writes, "field written", "fields written") : "no field changes"}.</span>
                </p>
                {!narrow ? (
                    <div className="rtg-ledger-cols" aria-hidden="true">
                        <span />
                        <span>Yours</span>
                        <span>{boxName}</span>
                    </div>
                ) : null}
            </header>
            <ul className="rtg-rows">
                {shown.map(({ r: row, s }) => {
                    const on = isOn(row);
                    const canToggle = row.toggle && !row.lock && (s === "new" || s === "differs");
                    return (
                        <li key={row.key} className={"rtg-row is-" + s + (on ? "" : " is-off") + " is-" + row.shape}>
                            <div className="rtg-row-field">
                                {canToggle ? (
                                    <label className="rtg-tick">
                                        <input type="checkbox" checked={on} onChange={(e) => onToggle(row.key, e.currentTarget.checked)} />
                                        <span className="rtg-tick-box" aria-hidden="true">
                                            <CheckGlyph />
                                        </span>
                                        <span className="rtg-row-label">{row.label}</span>
                                    </label>
                                ) : (
                                    <span className="rtg-row-label is-plain">{row.label}</span>
                                )}
                                <span className={"rtg-status is-" + s}>{row.lock ? "Left alone" : on || !canToggle ? STATUS_WORD[s] : "Left alone"}</span>
                            </div>
                            <Cell r={row} side="yours" s={s} on={on && row.key !== "url"} boxName={boxName} />
                            <Cell r={row} side="theirs" s={s} on={on} boxName={boxName} />
                            {row.lock ? <p className="rtg-row-note rtg-quiet">{row.lock}</p> : null}
                            {row.key === "url" && on && s === "differs" ? <p className="rtg-row-note rtg-quiet">Yours stay; the record's are added.</p> : null}
                        </li>
                    );
                })}
            </ul>
            {narrow && (hidden > 0 || all) ? (
                <button type="button" className="rtg-link rtg-allrows" onClick={() => setAll(!all)}>
                    {all ? "Show only what changes" : "Show all " + withStatus.length + " fields"}
                </button>
            ) : null}
        </section>
    );
};

/* ---------- tags ---------- */

const TagsPanel: React.FC<{
    svc: SceneServices;
    l: LocalScene;
    res: Resolved;
    config: SceneTaggerConfig;
    boxName: string;
    onRemove: (id: string) => void;
    onCreate: (t: SceneTag) => Promise<void>;
    onLink: (t: SceneTag, id: string) => Promise<void>;
}> = ({ svc, l, res, config, boxName, onRemove, onCreate, onLink }) => {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState<string | null>(null);
    const [linking, setLinking] = useState<SceneTag | null>(null);
    const [err, setErr] = useState<string | null>(null);
    if (!config.setTags) {
        return (
            <section className="rtg-tags">
                <p className="rtg-quiet">Tags are left alone: the tagger's settings do not set them.</p>
            </section>
        );
    }
    const mine = new Set(l.tags.map((t) => t.id));
    const names: Record<string, string> = {};
    l.tags.forEach((t) => (names[t.id] = t.name));
    (res.r.tags || []).forEach((t) => {
        if (t.stored_id) names[t.stored_id] = t.name;
    });
    const after = new Set(res.tagIDs);
    const added = res.tagIDs.filter((id) => !mine.has(id));
    const kept = res.tagIDs.filter((id) => mine.has(id));
    const dropped = l.tags.filter((t) => !after.has(t.id));
    const missing = (res.r.tags || []).filter((t) => !t.stored_id);
    const run = async (key: string, f: () => Promise<void>) => {
        setBusy(key);
        setErr(null);
        try {
            await f();
        } catch (e) {
            setErr(errorText(e));
        } finally {
            setBusy(null);
        }
    };
    const line = [
        added.length ? "+" + added.length + " new" : "",
        kept.length ? kept.length + " already on the scene" : "",
        dropped.length ? dropped.length + " removed" : "",
        missing.length ? missing.length + " not in your library" : "",
    ]
        .filter(Boolean)
        .join(", ");
    return (
        <section className="rtg-tags" aria-label="Tags">
            <button type="button" className="rtg-tags-head" aria-expanded={open} onClick={() => setOpen(!open)}>
                <span className="rtg-row-label">Tags</span>
                <span className="rtg-tags-line">{line || "No tags"}</span>
                <span className={"rtg-chev" + (open ? " is-open" : "")} aria-hidden="true" />
            </button>
            {config.tagOperation === "overwrite" && dropped.length ? (
                <p className="rtg-row-note rtg-bad">
                    The tagger is set to replace tags, so {dropped.map((t) => t.name).join(", ")} would come off this scene.
                </p>
            ) : null}
            {open ? (
                <div className="rtg-tags-body">
                    <span className="rtg-chips">
                        {res.tagIDs.map((id) => (
                            <span key={id} className={"rtg-chip" + (mine.has(id) ? "" : " is-added")}>
                                {names[id] || "Tag " + id}
                                <button type="button" className="rtg-chip-x" aria-label={"Leave " + (names[id] || id) + " off"} onClick={() => onRemove(id)}>
                                    <span aria-hidden="true">x</span>
                                </button>
                            </span>
                        ))}
                        {dropped.map((t) => (
                            <span key={t.id} className="rtg-chip is-gone">
                                {t.name}
                            </span>
                        ))}
                    </span>
                    {missing.length ? (
                        <div className="rtg-missing">
                            <p className="rtg-quiet">
                                {boxName} has {plural(missing.length, "tag", "tags")} your library lacks. Create one, or link it to one of yours.
                            </p>
                            <ul className="rtg-missing-list">
                                {missing.map((t) => (
                                    <li key={t.name}>
                                        <span>{t.name}</span>
                                        <button type="button" className="rtg-btn is-small" disabled={!!busy} onClick={() => run("c:" + t.name, () => onCreate(t))}>
                                            {busy === "c:" + t.name ? "Creating" : "Create"}
                                        </button>
                                        <button type="button" className="rtg-link" onClick={() => setLinking(t)}>
                                            Link to one of yours
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            {missing.length > 1 ? (
                                <button
                                    type="button"
                                    className="rtg-btn is-small"
                                    disabled={!!busy}
                                    onClick={() =>
                                        run("all", async () => {
                                            for (const t of missing) await onCreate(t);
                                        })
                                    }
                                >
                                    {busy === "all" ? "Creating" : "Create all " + missing.length}
                                </button>
                            ) : null}
                            {linking ? (
                                <div className="rtg-linking">
                                    <p>
                                        Link {linking.name} to one of your tags: it becomes an alias of yours{linking.remote_site_id ? " and yours is linked to " + boxName : ""}.
                                    </p>
                                    <LocalPicker
                                        svc={svc}
                                        kind="tag"
                                        initial={linking.name}
                                        onPick={(e) => {
                                            const t = linking;
                                            setLinking(null);
                                            run("l:" + t.name, () => onLink(t, e.id));
                                        }}
                                        onCancel={() => setLinking(null)}
                                    />
                                </div>
                            ) : null}
                        </div>
                    ) : null}
                    {err ? <p className="rtg-bad">{err}</p> : null}
                </div>
            ) : null}
        </section>
    );
};

/* ---------- dialogs ---------- */

const SaveReadyDialog: React.FC<{
    items: Array<{ l: LocalScene; r: ScrapedScene | undefined; by?: "fingerprint" | "hand"; ev: Evidence | null }>;
    onClose: () => void;
    save: (l: LocalScene) => Promise<boolean>;
}> = ({ items, onClose, save }) => {
    const [off, setOff] = useState<Record<string, boolean>>({});
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState<Record<string, boolean | undefined>>({});
    const [finished, setFinished] = useState(false);
    const chosen = items.filter((x) => !off[x.l.id]);
    const ok = Object.values(done).filter((v) => v === true).length;
    const bad = Object.values(done).filter((v) => v === false).length;
    const run = async () => {
        setBusy(true);
        for (const x of chosen) {
            const r = await save(x.l);
            setDone((d) => ({ ...d, [x.l.id]: r }));
        }
        setBusy(false);
        setFinished(true);
    };
    return (
        <Dialog
            title={finished ? "Saved" : "Save " + plural(chosen.length, "scene", "scenes")}
            onClose={onClose}
            busy={busy}
            wide
            actions={
                finished ? (
                    <button type="button" className="rtg-btn is-primary" onClick={onClose}>
                        Done
                    </button>
                ) : (
                    <>
                        <button type="button" className="rtg-btn" onClick={onClose} disabled={busy}>
                            Cancel
                        </button>
                        <button type="button" className="rtg-btn is-primary" onClick={run} disabled={busy || !chosen.length}>
                            {busy ? "Saving " + (ok + bad + 1) + " of " + chosen.length : "Save " + chosen.length}
                        </button>
                    </>
                )
            }
        >
            <p className="rtg-quiet">
                {finished
                    ? plural(ok, "scene saved", "scenes saved") + (bad ? ", " + bad + " not saved. The desk shows why on each one." : ".")
                    : "A scene is picked by fingerprint when the record has the same file hash, or a perceptual hash within 8 bits of the file's (Stash's own threshold) and a length within 5 seconds. Each saves exactly what its ledger shows. Untick any you have not checked."}
            </p>
            <ul className="rtg-savelist">
                {items.map(({ l, r, by, ev }) => {
                    const res = done[l.id];
                    return (
                        <li key={l.id} className={"rtg-saverow" + (off[l.id] ? " is-off" : "")}>
                            <label className="rtg-tick">
                                <input
                                    type="checkbox"
                                    checked={!off[l.id]}
                                    disabled={busy || finished}
                                    onChange={(e) => {
                                        const v = e.currentTarget.checked;
                                        setOff((o) => ({ ...o, [l.id]: !v }));
                                    }}
                                />
                                <span className="rtg-tick-box" aria-hidden="true">
                                    <CheckGlyph />
                                </span>
                                <span className="rtg-saverow-text has-meter">
                                    <span className="rtg-saverow-line">
                                        <span className="rtg-saverow-name">{objectTitle(l)}</span>
                                        <span className="rtg-quiet">{" as " + (r ? r.title || "an untitled record" : "?")}</span>
                                        <span className="rtg-tag">{by === "fingerprint" ? "Picked by fingerprint" : "Picked by hand"}</span>
                                    </span>
                                    {ev ? <Meter ev={ev} compact /> : <span />}
                                </span>
                            </label>
                            {res === true ? <span className="rtg-status is-same">Saved</span> : null}
                            {res === false ? <span className="rtg-status is-bad">Not saved</span> : null}
                        </li>
                    );
                })}
            </ul>
        </Dialog>
    );
};

const SubmitDialog: React.FC<{ count: number; boxName: string; onClose: () => void; submit: () => Promise<void> }> = ({ count, boxName, onClose, submit }) => {
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState<string | null>(null);
    return (
        <Dialog
            title={"Send " + plural(count, "fingerprint", "fingerprints")}
            onClose={onClose}
            busy={busy}
            actions={
                <>
                    <button type="button" className="rtg-btn" onClick={onClose} disabled={busy}>
                        Not now
                    </button>
                    <button
                        type="button"
                        className="rtg-btn is-primary"
                        disabled={busy}
                        onClick={async () => {
                            setBusy(true);
                            setErr(null);
                            try {
                                await submit();
                                onClose();
                            } catch (e) {
                                setErr(errorText(e));
                            } finally {
                                setBusy(false);
                            }
                        }}
                    >
                        {busy ? "Sending" : "Send to " + boxName}
                    </button>
                </>
            }
        >
            <p>
                Sends the fingerprints of the {plural(count, "scene", "scenes")} you saved to {boxName}, with the record each was linked to. Others with the same files then find
                these records by fingerprint.
            </p>
            {err ? <p className="rtg-bad">{err}</p> : null}
        </Dialog>
    );
};

/* Stash's scene tagger Config panel: the same keys of ui.taggerConfig. */
const SettingsDialog: React.FC<{
    config: SceneTaggerConfig;
    G: Record<string, string>;
    onClose: () => void;
    save: (c: SceneTaggerConfig) => Promise<string>;
}> = ({ config, G, onClose, save }) => {
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const [c, setC] = useState<SceneTaggerConfig>({ ...config });
    const [black, setBlack] = useState((config.blacklist || []).join("\n"));
    const genders: Array<[string, string]> = [
        [G.Female, "Female"],
        [G.Male, "Male"],
        [G.TransgenderFemale, "Transgender female"],
        [G.TransgenderMale, "Transgender male"],
        [G.Intersex, "Intersex"],
        [G.NonBinary, "Non-binary"],
    ];
    const allG = genders.map((g) => g[0]);
    const chosen = c.performerGenders || allG;
    const tick = (on: boolean, label: string, set: (v: boolean) => void) => (
        <label className="rtg-tick">
            <input type="checkbox" checked={on} onChange={(e) => set(e.currentTarget.checked)} />
            <span className="rtg-tick-box" aria-hidden="true">
                <CheckGlyph />
            </span>
            <span>{label}</span>
        </label>
    );
    return (
        <Dialog
            title="Tagger settings"
            onClose={onClose}
            wide
            busy={busy}
            actions={
                <>
                    <button type="button" className="rtg-btn" onClick={onClose} disabled={busy}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="rtg-btn is-primary"
                        disabled={busy}
                        onClick={async () => {
                            setBusy(true);
                            setErr("");
                            const why = await save({
                                ...c,
                                blacklist: black
                                    .split("\n")
                                    .map((x) => x.trim())
                                    .filter(Boolean),
                            });
                            if (!why) {
                                onClose();
                                return;
                            }
                            setErr(why);
                            setBusy(false);
                        }}
                    >
                        {busy ? "Saving" : "Save settings"}
                    </button>
                </>
            }
        >
            <p className="rtg-quiet">These are Stash's own scene tagger settings; its tagger reads the same ones.</p>
            <div className="rtg-fieldgrid">
                <label className="rtg-field">
                    <span>Search by</span>
                    <select value={c.mode} onChange={(e) => setC({ ...c, mode: e.currentTarget.value })}>
                        <option value="auto">Date and studio when the scene has them, else the file name</option>
                        <option value="filename">File name</option>
                        <option value="dir">Folder name</option>
                        <option value="path">Whole path</option>
                        <option value="metadata">Date, studio, performers and title</option>
                    </select>
                </label>
                <label className="rtg-field">
                    <span>Tags</span>
                    <select value={c.tagOperation} onChange={(e) => setC({ ...c, tagOperation: e.currentTarget.value })}>
                        <option value="merge">Add the record's tags to yours</option>
                        <option value="overwrite">Replace yours with the record's</option>
                    </select>
                </label>
            </div>
            {tick(c.setTags, "Set tags", (v) => setC({ ...c, setTags: v }))}
            {tick(c.setCoverImage, "Set the cover from the record", (v) => setC({ ...c, setCoverImage: v }))}
            {tick(!!c.markSceneAsOrganizedOnSave, "Mark scenes organized when saved", (v) => setC({ ...c, markSceneAsOrganizedOnSave: v }))}
            <fieldset className="rtg-genders">
                <legend>Performers to match</legend>
                {genders.map(([v, label]) =>
                    tick(chosen.includes(v), label, (on) =>
                        setC({ ...c, performerGenders: on ? Array.from(new Set(chosen.concat([v]))) : chosen.filter((x) => x !== v) })
                    )
                )}
            </fieldset>
            <label className="rtg-field">
                <span>Words left out of the search, one pattern per line</span>
                <textarea className="rtg-input" rows={5} value={black} onChange={(e) => setBlack(e.currentTarget.value)} spellCheck={false} />
            </label>
            {err ? (
                <p className="rtg-bad" role="alert">
                    Not saved: {err}
                </p>
            ) : null}
        </Dialog>
    );
};

/* base64-blob's blobToBase64, which Stash's handleSave uses: the blob as
   a data URL. */
function blobToDataUrl(b: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(r.error);
        r.readAsDataURL(b);
    });
}

export function sceneConfig(c: TaggerConfig): SceneTaggerConfig {
    return c as unknown as SceneTaggerConfig;
}

void warnOnce;
