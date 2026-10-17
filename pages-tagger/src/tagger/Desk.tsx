import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { errorText, Services, warnOnce } from "../plugin-api";
import {
    Kind,
    performerInput,
    performerMatchSave,
    performerRefreshSave,
    Rec,
    ScrapedStudio,
    ScrapedTag,
    studioCreateParentDefault,
    studioInputs,
    studioSave,
    tagCreateParentDefault,
    tagInputs,
    tagMatchSave,
    tagRefreshSave,
    UpdateOutcome,
} from "./builders";
import {
    boxBase,
    mergeStudioStashIDs,
    mergeTagStashIDs,
    pickEndpoint,
    StashBox,
    TaggerConfig,
    useTaggerConfig,
    useUpdatePerformer,
    useUpdateStudio,
    useUpdateTag,
} from "./hooks";
import { Adapter, ADAPTERS, Candidate, FieldRow, LocalItem, namePick, rank, rowStatus, RowStatus } from "./kinds";
import { ArrowGlyph, CheckGlyph, LinkGlyph, MoreGlyph, plural, SearchGlyph, useNarrow, Menu } from "./ui";
import { ArtImg, EmptyPic, SubjectFacts } from "./facts";
import { BatchJobs, JobState, SaveAllDialog, FieldsDialog } from "./Batch";

/*
   The match desk: one item at a time, yours against StashDB's.

   Left, the page's items as a queue grouped by how far each has got
   (needs a match, has candidates, ready, linked). Right, the item in hand:
   its search, StashDB's answers ranked by how many of their facts agree
   with yours, and, once one is picked, a ledger of every field the save
   would write, yours beside theirs, each marked same, new, changes or
   kept. Save writes exactly what the ledger shows, through Stash's own
   mutations (builders.ts, hooks.ts).

   On a phone the queue becomes a strip of the page's items across the
   top, the ledger shows only what changes, and Skip / Save / Next sit in
   a bar above the dock.
*/

const DRY_RUN_KEY = "refract.tagger.dryRun";

function dryRun(): boolean {
    try {
        return window.localStorage.getItem(DRY_RUN_KEY) === "1";
    } catch {
        return false;
    }
}

export type Group = "needs" | "candidates" | "ready" | "linked";

export interface ItemState {
    query?: string;
    searching?: boolean;
    results?: Candidate[];
    error?: string;
    picked?: number;
    byName?: boolean;
    imageIndex: number;
    excluded?: Record<string, boolean>;
    /* Keys the author has ticked or unticked by hand, which the guarded
       defaults below no longer touch. */
    touched?: Record<string, boolean>;
    createParent?: boolean;
    mode?: "match" | "refresh";
    refreshing?: boolean;
    saving?: boolean;
    saved?: boolean;
    saveError?: { message?: string; details?: string };
    skipped?: boolean;
}

const EMPTY: ItemState = { imageIndex: 0 };

export function defaultExcluded(A: Adapter, config: TaggerConfig): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    const names = (config[A.configKey] as string[] | undefined) ?? [];
    names.forEach((n) => A.configToKeys(n).forEach((k) => (out[k] = true)));
    return out;
}

/* The rows a save would take something away from in the library's own
   structure: a tag's parent tags, an entity's tags. Stash's match writes
   these as a set, so the record's list replaces yours (TagModal sets
   parent_ids, the modals set tag_ids). Those rows start unticked when
   yours has anything the record does not, and the ledger says so; the
   author can tick them. Everything else starts as Stash's own tagger
   starts it. The builders are untouched: this only decides the map they
   are given. */
const GUARDED = ["parent_ids", "tag_ids"];

export function ledgerRows(A: Adapter, local: LocalItem, cand: Candidate, st: ItemState): FieldRow[] {
    const r = A.rows(local, cand, st.imageIndex);
    /* A refresh adds parent tags to the tag's own (TagTagger merges);
       a new link sets them. */
    if (st.mode === "refresh" && A.kind === "tag") {
        const pr = r.find((x) => x.key === "parent_ids");
        if (pr) pr.theirs = Array.from(new Set(pr.yours.concat(pr.theirs)));
    }
    return r;
}

export function guardedRow(r: FieldRow): boolean {
    if (GUARDED.indexOf(r.key) === -1) return false;
    const theirs = r.theirs.map((x) => x.toLowerCase());
    return r.yours.some((v) => theirs.indexOf(v.toLowerCase()) === -1);
}

export function effectiveExcluded(A: Adapter, local: LocalItem, cand: Candidate, st: ItemState): Record<string, boolean> {
    const ex = { ...(st.excluded || {}) };
    const touched = st.touched || {};
    ledgerRows(A, local, cand, st).forEach((r) => {
        if (guardedRow(r) && !r.excl.some((k) => touched[k])) r.excl.forEach((k) => (ex[k] = true));
    });
    return ex;
}

export function isLinked(local: LocalItem, endpoint: string): boolean {
    return local.stashIds.some((s) => s.endpoint === endpoint);
}

export function groupOf(local: LocalItem, st: ItemState, endpoint: string): Group {
    if (st.saved || (isLinked(local, endpoint) && st.mode !== "refresh")) return "linked";
    if (st.picked !== undefined && st.results && st.results[st.picked]) return "ready";
    if (st.results && st.results.length) return "candidates";
    return "needs";
}

const GROUP_LABEL: Record<Group, string> = {
    needs: "Needs a match",
    candidates: "Has candidates",
    ready: "Ready to save",
    linked: "Linked",
};

function stateLine(A: Adapter, local: LocalItem, st: ItemState, group: Group): string {
    if (st.saving) return "Saving";
    if (st.saveError) return "Not saved";
    if (st.searching) return "Searching";
    if (st.refreshing) return "Reading StashDB";
    if (group === "linked") return st.saved ? "Saved" : "Linked";
    if (group === "ready") return st.byName ? "Picked by name" : "Picked";
    if (st.error) return "StashDB did not answer";
    if (st.results && !st.results.length) return "No results";
    if (st.results) return plural(st.results.length, "candidate", "candidates");
    if (st.skipped) return "Skipped";
    void A;
    void local;
    return "Not searched";
}

/* ---------- the save, per kind ---------- */

interface SaveDeps {
    svc: Services;
    endpoint: string;
    updatePerformer: (i: Rec) => Promise<{ data?: Rec | null; errors?: ReadonlyArray<{ message: string }> } | undefined>;
    updateStudio: (i: Rec) => Promise<{ data?: Rec | null; errors?: ReadonlyArray<{ message: string }> } | undefined>;
    updateTag: (i: Rec) => Promise<{ data?: Rec | null; errors?: ReadonlyArray<{ message: string }> } | undefined>;
    createStudio: (o: { variables: { input: Rec } }) => Promise<{ data?: Rec | null } | undefined>;
    createTag: (o: { variables: { input: Rec } }) => Promise<{ data?: Rec | null } | undefined>;
}

async function studioParentHasStashIds(svc: Services, scraped: ScrapedStudio): Promise<boolean> {
    const id = scraped.parent?.stored_id;
    if (!id) return false;
    try {
        const r = await svc.queryFindStudio(id);
        const ids = (r?.data as { findStudio?: { stash_ids?: unknown[] } } | undefined)?.findStudio?.stash_ids;
        return !!(ids && ids.length > 0);
    } catch {
        return false;
    }
}

/* TagModal's useFindTagsQuery: a local tag already carrying the parent's
   name, looked up only when the scraped parent has no stored id. */
async function tagExistingParentId(svc: Services, scraped: ScrapedTag): Promise<string | undefined> {
    if (!scraped.parent || scraped.parent.stored_id) return undefined;
    try {
        const client = svc.getClient() as unknown as {
            query: (o: Rec) => Promise<{ data?: { findTags?: { tags?: Array<{ id: string }> } } }>;
        };
        const r = await client.query({
            query: svc.FindTagsDocument,
            variables: {
                tag_filter: {
                    name: {
                        value: scraped.parent?.name ?? "",
                        modifier: svc.CriterionModifier.Equals,
                    },
                },
                filter: { per_page: 1 },
            },
        });
        return r?.data?.findTags?.tags?.[0]?.id;
    } catch {
        return undefined;
    }
}

export async function saveOne(
    kind: Kind,
    local: LocalItem,
    st: ItemState,
    deps: SaveDeps
): Promise<UpdateOutcome & { parentError?: string }> {
    const cand = st.results && st.picked !== undefined ? st.results[st.picked] : undefined;
    if (!cand) return { ok: false, message: "Nothing picked" };
    const excluded = effectiveExcluded(ADAPTERS[kind], local, cand, st);
    const now = new Date().toISOString();
    const refresh = st.mode === "refresh";
    try {
        if (kind === "performer") {
            const input = performerInput(cand.raw, st.imageIndex, excluded, deps.endpoint, now, deps.svc.GenderEnum);
            const raw = local.raw as { id: string; name: string; stash_ids: Array<{ endpoint: string; stash_id: string }> };
            return refresh
                ? await performerRefreshSave(raw, input, deps.updatePerformer)
                : await performerMatchSave(raw, input, deps.updatePerformer);
        }
        if (kind === "studio") {
            const scraped = cand.raw as ScrapedStudio;
            const has = await studioParentHasStashIds(deps.svc, scraped);
            const createParent = st.createParent ?? studioCreateParentDefault(scraped, excluded);
            const { input, parent } = studioInputs(scraped, excluded, excluded, createParent, has, deps.endpoint, now);
            return await studioSave({ id: local.id, name: local.name }, input, parent, {
                updateStudio: deps.updateStudio,
                createStudio: deps.createStudio,
                mergeStudioStashIDs: mergeStudioStashIDs(deps.svc),
                errorText,
            });
        }
        const scraped = cand.raw as ScrapedTag;
        const existingParentId = await tagExistingParentId(deps.svc, scraped);
        const createParent = tagCreateParentDefault(scraped, excluded);
        const { input, parent } = tagInputs(scraped, excluded, excluded, createParent, existingParentId, deps.endpoint, now);
        const tdeps = {
            updateTag: deps.updateTag,
            createTag: deps.createTag,
            mergeTagStashIDs: mergeTagStashIDs(deps.svc),
            errorText,
        };
        if (refresh) {
            const parents = ((local.raw.parents as Array<{ id: string }>) || []).map((p) => ({ id: p.id }));
            return await tagRefreshSave({ id: local.id, parents }, scraped.name, input, parent, tdeps);
        }
        return await tagMatchSave({ id: local.id, name: local.name }, input, parent, tdeps);
    } catch (e) {
        return { ok: false, message: "Not saved", details: errorText(e) };
    }
}

/* The mutation wrappers the desk saves through, or a recorder in dry-run
   mode that logs what would be sent and answers as a success would. */
function useSaveDeps(svc: Services, endpoint: string): SaveDeps {
    const updatePerformer = useUpdatePerformer(svc);
    const updateStudio = useUpdateStudio(svc);
    const updateTag = useUpdateTag(svc);
    const [createStudio] = svc.useStudioCreate();
    const [createTag] = svc.useTagCreate();
    return useMemo(() => {
        if (!dryRun()) {
            return {
                svc,
                endpoint,
                updatePerformer,
                updateStudio,
                updateTag,
                createStudio: createStudio as SaveDeps["createStudio"],
                createTag: createTag as SaveDeps["createTag"],
            };
        }
        const log = (what: string, input: unknown) => {
            // eslint-disable-next-line no-console
            console.info("[refract-tagger] dry run, not sent: " + what, JSON.parse(JSON.stringify(input)));
        };
        return {
            svc,
            endpoint,
            updatePerformer: async (i: Rec) => (log("performerUpdate", i), { data: { performerUpdate: { id: i.id } } }),
            updateStudio: async (i: Rec) => (log("studioUpdate", i), { data: { studioUpdate: { id: i.id } } }),
            updateTag: async (i: Rec) => (log("tagUpdate", i), { data: { tagUpdate: { id: i.id } } }),
            createStudio: async (o: { variables: { input: Rec } }) => (
                log("studioCreate", o.variables.input), { data: { studioCreate: { id: "dry-run" } } }
            ),
            createTag: async (o: { variables: { input: Rec } }) => (log("tagCreate", o.variables.input), { data: { tagCreate: { id: "dry-run" } } }),
        };
    }, [svc, endpoint, updatePerformer, updateStudio, updateTag, createStudio, createTag]);
}

/* ---------- the desk ---------- */

export const Desk: React.FC<{ kind: Kind; items: Rec[]; svc: Services }> = ({ kind, items, svc }) => {
    const A = ADAPTERS[kind];
    const { loading, config, setConfig, boxes } = useTaggerConfig(svc);
    const { index: epIndex, box } = pickEndpoint(boxes, config);

    if (loading) {
        return (
            <div className="refract-tg">
                <p className="rtg-quiet rtg-pad">Reading the tagger's settings</p>
            </div>
        );
    }
    if (!box) {
        return (
            <div className="refract-tg">
                <div className="rtg-empty">
                    <h2 className="rtg-empty-title">Add a stash-box to match {A.plural}</h2>
                    <p className="rtg-quiet">
                        The tagger links your {A.plural} to a stash-box such as StashDB and fills them in from it.
                    </p>
                    <a className="rtg-btn is-primary" href="/settings?tab=metadata-providers#stash-boxes">
                        Open Metadata Providers
                    </a>
                </div>
            </div>
        );
    }
    return (
        <DeskBody
            key={box.endpoint}
            A={A}
            items={items}
            svc={svc}
            box={box}
            epIndex={epIndex}
            boxes={boxes}
            config={config}
            setConfig={setConfig}
        />
    );
};

const DeskBody: React.FC<{
    A: Adapter;
    items: Rec[];
    svc: Services;
    box: StashBox;
    epIndex: number;
    boxes: StashBox[];
    config: TaggerConfig;
    setConfig: (c: TaggerConfig) => Promise<string>;
}> = ({ A, items, svc, box, epIndex, boxes, config, setConfig }) => {
    const [cfgErr, setCfgErr] = useState("");
    const endpoint = box.endpoint;
    const narrow = useNarrow();
    const locals = useMemo(() => items.map(A.local), [items, A]);
    const [states, setStates] = useState<Record<string, ItemState>>({});
    const statesRef = useRef(states);
    statesRef.current = states;
    const deps = useSaveDeps(svc, endpoint);
    const [showLinked, setShowLinked] = useState(false);
    const [dialog, setDialog] = useState<null | "saveAll" | "fields" | "batchAdd" | "batchUpdate">(null);
    const [sweep, setSweep] = useState<{ done: number; total: number } | null>(null);
    const sweepStop = useRef(false);
    const [job, setJob] = useState<JobState | null>(null);
    const queryRef = useRef<HTMLInputElement>(null);

    /* A batch job's progress, from Stash's job subscription, as Stash's
       tagger follows it; when the job ends, every query a performer (or
       studio, or tag) write could have changed is evicted, Stash's own
       list for each. */
    const jobs = svc.useJobsSubscribe();
    useEffect(() => {
        const ev = (jobs.data as { jobsSubscribe?: { type: string; job: { id: string; progress?: number | null; description?: string } } } | undefined)
            ?.jobsSubscribe;
        if (!ev || !job || ev.job.id !== job.id) return;
        if (ev.type !== svc.JobStatusUpdateType.Remove) {
            setJob({ id: ev.job.id, progress: ev.job.progress, description: ev.job.description });
        } else {
            setJob(null);
            /* Stash's tag tagger evicts nothing when its job ends (and does
               not export a list to evict), so neither does this. */
            if (A.kind === "tag") return;
            const impacted = A.kind === "performer" ? svc.performerMutationImpactedQueries : svc.studioMutationImpactedQueries;
            try {
                svc.evictQueries(svc.getClient().cache, impacted);
            } catch (e) {
                warnOnce("could not refresh the lists after the batch job", e);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [jobs.data]);

    const patch = useCallback((id: string, p: Partial<ItemState> | ((s: ItemState) => Partial<ItemState>)) => {
        setStates((all) => {
            const cur = all[id] || EMPTY;
            const next = typeof p === "function" ? p(cur) : p;
            return { ...all, [id]: { ...cur, ...next } };
        });
    }, []);

    const stOf = (id: string): ItemState => states[id] || EMPTY;

    /* Queue order: by group, page order inside each. */
    const grouped = useMemo(() => {
        const g: Record<Group, LocalItem[]> = { needs: [], candidates: [], ready: [], linked: [] };
        locals.forEach((l) => g[groupOf(l, states[l.id] || EMPTY, endpoint)].push(l));
        return g;
    }, [locals, states, endpoint]);

    /* The item in hand starts on the page's first item that is not
       linked, and holds when that item moves group, so a save does not
       swap the desk under the author mid-look. */
    const [activeId, setActiveId] = useState<string | null>(null);
    useEffect(() => {
        if (activeId && locals.some((l) => l.id === activeId)) return;
        const first = locals.find((l) => !isLinked(l, endpoint)) || locals[0];
        setActiveId(first ? first.id : null);
    }, [locals, activeId, endpoint]);

    const active = locals.find((l) => l.id === activeId) || null;
    const activeSt = active ? stOf(active.id) : EMPTY;

    /* Page order for J/K and the phone's arrows: what the author sees in
       the list, not the queue's grouping, so the position never jumps. */
    const step = useCallback(
        (dir: 1 | -1) => {
            if (!locals.length) return;
            const i = Math.max(0, locals.findIndex((l) => l.id === activeId));
            const n = (i + dir + locals.length) % locals.length;
            setActiveId(locals[n].id);
        },
        [locals, activeId]
    );

    /* Next unfinished: the next item in page order that is not linked, not
       saved and not skipped. */
    const nextOpen = useCallback(
        (from: string | null) => {
            if (!locals.length) return;
            const i = locals.findIndex((l) => l.id === from);
            for (let k = 1; k <= locals.length; k++) {
                const l = locals[(i + k + locals.length) % locals.length];
                const s = statesRef.current[l.id] || EMPTY;
                if (groupOf(l, s, endpoint) !== "linked" && !s.skipped && l.id !== from) {
                    setActiveId(l.id);
                    return;
                }
            }
        },
        [locals, endpoint]
    );

    /* ---------- search ---------- */

    const doSearch = useCallback(
        async (local: LocalItem, q: string) => {
            const query = q.trim();
            if (!query) return;
            patch(local.id, { searching: true, error: undefined, query });
            try {
                const raw = await A.search(svc, query, endpoint);
                const cands = rank(raw.map((r) => A.candidate(r, local)));
                const auto = namePick(cands);
                patch(local.id, (cur) => ({
                    searching: false,
                    results: cands,
                    picked: auto >= 0 ? auto : undefined,
                    byName: auto >= 0,
                    imageIndex: 0,
                    mode: "match",
                    excluded: cur.excluded || defaultExcluded(A, config),
                    saveError: undefined,
                }));
            } catch (e) {
                warnOnce("stash-box search failed", e);
                patch(local.id, { searching: false, error: errorText(e) || "No answer" });
            }
        },
        [A, svc, endpoint, patch, config]
    );

    /* A linked item, read back from StashDB by its id, as Stash's Refresh
       does: one record, picked, saved through the refresh path. */
    const doRefresh = useCallback(
        async (local: LocalItem) => {
            const sid = local.stashIds.find((s) => s.endpoint === endpoint);
            if (!sid) return;
            patch(local.id, { refreshing: true, error: undefined });
            try {
                const raw = await A.search(svc, sid.stash_id, endpoint);
                const first = raw[0];
                if (!first) {
                    patch(local.id, { refreshing: false, error: "StashDB has no record with this id any more" });
                    return;
                }
                const cand = A.candidate({ ...first, stored_id: local.id }, local);
                patch(local.id, (cur) => ({
                    refreshing: false,
                    results: [cand],
                    picked: 0,
                    byName: false,
                    imageIndex: 0,
                    mode: "refresh",
                    saved: false,
                    excluded: cur.excluded || defaultExcluded(A, config),
                    saveError: undefined,
                }));
            } catch (e) {
                patch(local.id, { refreshing: false, error: errorText(e) || "No answer" });
            }
        },
        [A, svc, endpoint, patch, config]
    );

    const searchAll = useCallback(async () => {
        const targets = locals.filter((l) => {
            const s = statesRef.current[l.id] || EMPTY;
            return !isLinked(l, endpoint) && !s.saved && !s.results && !s.searching;
        });
        if (!targets.length) return;
        sweepStop.current = false;
        let done = 0;
        setSweep({ done, total: targets.length });
        let next = 0;
        const worker = async () => {
            while (!sweepStop.current && next < targets.length) {
                const l = targets[next++];
                const s = statesRef.current[l.id] || EMPTY;
                await doSearch(l, s.query || l.name);
                done += 1;
                setSweep({ done, total: targets.length });
            }
        };
        await Promise.all([worker(), worker()]);
        setSweep(null);
    }, [locals, endpoint, doSearch]);

    /* ---------- save ---------- */

    const doSave = useCallback(
        async (local: LocalItem, advance: boolean) => {
            const st = statesRef.current[local.id] || EMPTY;
            if (st.saving || st.picked === undefined) return false;
            patch(local.id, { saving: true, saveError: undefined });
            const out = await saveOne(A.kind, local, st, deps);
            if (out.ok) {
                patch(local.id, { saving: false, saved: true, mode: "match", saveError: out.parentError ? { message: out.parentError } : undefined });
                if (advance) nextOpen(local.id);
                return true;
            }
            patch(local.id, { saving: false, saveError: { message: out.message, details: out.details } });
            return false;
        },
        [A, deps, patch, nextOpen]
    );

    const pick = useCallback(
        (local: LocalItem, i: number) => {
            const st = statesRef.current[local.id] || EMPTY;
            if (!st.results || !st.results[i]) return;
            if (st.picked === i) return;
            patch(local.id, { picked: i, byName: false, imageIndex: 0, saveError: undefined });
        },
        [patch]
    );

    const skip = useCallback(
        (local: LocalItem) => {
            patch(local.id, { skipped: true });
            nextOpen(local.id);
        },
        [patch, nextOpen]
    );

    /* ---------- keys ---------- */

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (dialog) return;
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const t = e.target as HTMLElement | null;
            const typing =
                !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
            if (typing) {
                if (e.key === "Escape" && t === queryRef.current) {
                    t.blur();
                    e.preventDefault();
                }
                return;
            }
            if (!active) return;
            let handled = true;
            const st = statesRef.current[active.id] || EMPTY;
            if (e.key === "j") step(1);
            else if (e.key === "k") step(-1);
            else if (e.key === "/") {
                const el = queryRef.current;
                if (el) {
                    el.focus();
                    el.select();
                }
            } else if (e.key === "s" || e.key === "S") skip(active);
            else if (e.key === "Enter") {
                if (st.picked !== undefined) doSave(active, true);
                else if (groupOf(active, st, endpoint) !== "linked") doSearch(active, st.query || active.name);
                else handled = false;
            } else if (/^[1-9]$/.test(e.key)) {
                pick(active, +e.key - 1);
            } else handled = false;
            if (handled) {
                /* Ahead of Stash's Mousetrap, which binds "/" to the list's
                   own search box. */
                e.preventDefault();
                e.stopPropagation();
            }
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, [active, dialog, step, skip, doSave, doSearch, pick, endpoint]);

    /* ---------- render ---------- */

    const total = locals.length;
    const linkedCount = grouped.linked.length;
    const readyCount = grouped.ready.length;
    const unsearched = locals.filter((l) => {
        const s = states[l.id] || EMPTY;
        return !isLinked(l, endpoint) && !s.saved && !s.results;
    }).length;

    const header = (
        <header className="rtg-head">
            <div className="rtg-head-title">
                <h2 className="rtg-title">Match {A.plural} to {box.name || "your stash-box"}</h2>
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
                {boxes.length > 1 ? (
                    <label className="rtg-select">
                        <span className="rtg-sr">Stash-box</span>
                        <select
                            value={box.endpoint}
                            onChange={async (e) => {
                                setCfgErr("");
                                setCfgErr(await setConfig({ ...config, selectedEndpoint: e.currentTarget.value }));
                            }}
                        >
                            {boxes.map((b, i) => (
                                <option key={b.endpoint} value={b.endpoint}>
                                    {b.name || "Stash-Box #" + (i + 1)}
                                </option>
                            ))}
                        </select>
                    </label>
                ) : null}
                {sweep ? (
                    <button type="button" className="rtg-btn" onClick={() => (sweepStop.current = true)}>
                        Searching {sweep.done} of {sweep.total}. Stop
                    </button>
                ) : (
                    <button type="button" className="rtg-btn is-ghost" disabled={!unsearched} onClick={searchAll}>
                        <SearchGlyph />
                        <span>{narrow ? "Search all" : "Search all on this page"}</span>
                    </button>
                )}
                {readyCount ? (
                    <button type="button" className="rtg-btn is-ready" onClick={() => setDialog("saveAll")}>
                        Save {readyCount} ready
                    </button>
                ) : null}
                <Menu
                    label="More"
                    glyph={<MoreGlyph />}
                    items={[
                        { label: "Add " + A.plural + " from " + (box.name || "the stash-box"), hint: "Batch add", onSelect: () => setDialog("batchAdd") },
                        { label: "Update " + A.plural + " from " + (box.name || "the stash-box"), hint: "Batch update", onSelect: () => setDialog("batchUpdate") },
                        { label: "Fields to leave alone", onSelect: () => setDialog("fields") },
                    ]}
                />
            </div>
            {job ? <JobLine job={job} /> : null}
            {dryRun() ? <p className="rtg-dry">Dry run: saves are logged to the console and nothing is written.</p> : null}
        </header>
    );

    const queue = narrow ? (
        <nav className="rtg-strip" aria-label={"This page's " + A.plural}>
            {locals.map((l) => {
                const s = states[l.id] || EMPTY;
                const g = groupOf(l, s, endpoint);
                return (
                    <button
                        key={l.id}
                        type="button"
                        className={"rtg-strip-item is-" + g + (l.id === activeId ? " is-active" : "")}
                        aria-current={l.id === activeId ? "true" : undefined}
                        aria-label={l.name + ", " + stateLine(A, l, s, g)}
                        onClick={() => setActiveId(l.id)}
                    >
                        <Thumb A={A} name={l.name} src={l.image} />
                        <i className="rtg-dot" aria-hidden="true" />
                    </button>
                );
            })}
        </nav>
    ) : (
        <nav className="rtg-queue" aria-label={"This page's " + A.plural}>
            {(["ready", "candidates", "needs", "linked"] as Group[]).map((g) => {
                const list = grouped[g];
                if (!list.length) return null;
                const folded = g === "linked" && !showLinked;
                return (
                    <section key={g} className={"rtg-qgroup is-" + g}>
                        <h3 className="rtg-qhead">
                            {g === "linked" ? (
                                <button
                                    type="button"
                                    className="rtg-qfold"
                                    aria-expanded={!folded}
                                    onClick={() => setShowLinked(!showLinked)}
                                >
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
                                                className={"rtg-qitem" + (l.id === activeId ? " is-active" : "") + (s.skipped && g !== "linked" ? " is-skipped" : "")}
                                                aria-current={l.id === activeId ? "true" : undefined}
                                                onClick={() => setActiveId(l.id)}
                                            >
                                                <Thumb A={A} name={l.name} src={l.image} />
                                                <span className="rtg-qtext">
                                                    <span className="rtg-qname">
                                                        {l.name}
                                                        {l.disambiguation ? <span className="rtg-quiet"> ({l.disambiguation})</span> : null}
                                                    </span>
                                                    <span className={"rtg-qstate" + (s.saveError || s.error ? " is-bad" : "")}>
                                                        {stateLine(A, l, s, g)}
                                                    </span>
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
                    <kbd>/</kbd>
                </dt>
                <dd>Search</dd>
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

    return (
        <div className={"refract-tg is-" + A.kind + (narrow ? " is-narrow" : "")}>
            {header}
            {cfgErr ? (
                <p className="rtg-bad" role="alert">
                    The stash-box choice was not saved: {cfgErr}
                </p>
            ) : null}
            {!locals.length ? (
                <div className="rtg-empty">
                    <h2 className="rtg-empty-title">No {A.plural} on this page</h2>
                    <p className="rtg-quiet">Change the filter, or add {A.plural} from {box.name || "the stash-box"} with More.</p>
                </div>
            ) : (
                <div className="rtg-body">
                    {queue}
                    {active ? (
                        <Item
                            key={active.id}
                            svc={svc}
                            A={A}
                            local={active}
                            st={activeSt}
                            box={box}
                            narrow={narrow}
                            queryRef={queryRef}
                            position={locals.findIndex((l) => l.id === active.id) + 1}
                            total={locals.length}
                            onQuery={(q) => patch(active.id, { query: q })}
                            onSearch={(q) => doSearch(active, q)}
                            onRefresh={() => doRefresh(active)}
                            onPick={(i) => pick(active, i)}
                            onImage={(i) => patch(active.id, { imageIndex: i })}
                            onToggle={(keys, on) =>
                                patch(active.id, (cur) => {
                                    const ex = { ...(cur.excluded || defaultExcluded(A, config)) };
                                    const touched = { ...(cur.touched || {}) };
                                    keys.forEach((k) => {
                                        if (on) delete ex[k];
                                        else ex[k] = true;
                                        touched[k] = true;
                                    });
                                    return { excluded: ex, touched };
                                })
                            }
                            onCreateParent={(v) => patch(active.id, { createParent: v })}
                            onSave={() => doSave(active, true)}
                            onSkip={() => skip(active)}
                            onStep={step}
                            onCancelRefresh={() => patch(active.id, { mode: "match", results: undefined, picked: undefined })}
                        />
                    ) : null}
                </div>
            )}
            {dialog === "saveAll" ? (
                <SaveAllDialog
                    A={A}
                    items={grouped.ready.map((l) => ({ local: l, st: states[l.id] || EMPTY }))}
                    onClose={() => setDialog(null)}
                    save={(l) => doSave(l, false)}
                />
            ) : null}
            {dialog === "fields" ? (
                <FieldsDialog A={A} config={config} setConfig={setConfig} onClose={() => setDialog(null)} />
            ) : null}
            {dialog === "batchAdd" || dialog === "batchUpdate" ? (
                <BatchJobs
                    A={A}
                    svc={svc}
                    mode={dialog === "batchAdd" ? "add" : "update"}
                    box={box}
                    epIndex={epIndex}
                    config={config}
                    pageIds={locals.map((l) => l.id)}
                    pageLinked={locals.filter((l) => isLinked(l, endpoint)).length}
                    idle={!job}
                    onClose={() => setDialog(null)}
                    onJob={setJob}
                />
            ) : null}
        </div>
    );
};

const JobLine: React.FC<{ job: JobState }> = ({ job }) => {
    const pct = job.progress !== undefined && job.progress !== null ? Math.round(job.progress * 100) : null;
    return (
        <div className="rtg-job" role="status">
            <span>{job.queued ? "Batch job queued" : job.description || "Batch job running"}</span>
            {pct !== null ? (
                <span className="rtg-progress-bar is-job">
                    <i style={{ width: pct + "%" }} />
                </span>
            ) : null}
            {pct !== null ? <span className="rtg-quiet">{pct}%</span> : null}
        </div>
    );
};

export const Thumb: React.FC<{ A: Adapter; name: string; src: string | null; big?: boolean }> = ({ A, src, big }) => (
    <span className={"rtg-thumb is-" + A.kind + (big ? " is-big" : "") + (src ? "" : " is-empty")} aria-hidden="true">
        {src ? <ArtImg kind={A.kind} src={src} /> : <EmptyPic kind={A.kind} />}
    </span>
);

/* ---------- the item in hand ---------- */

const Item: React.FC<{
    svc: Services;
    A: Adapter;
    local: LocalItem;
    st: ItemState;
    box: StashBox;
    narrow: boolean;
    queryRef: React.RefObject<HTMLInputElement>;
    position: number;
    total: number;
    onQuery: (q: string) => void;
    onSearch: (q: string) => void;
    onRefresh: () => void;
    onPick: (i: number) => void;
    onImage: (i: number) => void;
    onToggle: (keys: string[], on: boolean) => void;
    onCreateParent: (v: boolean) => void;
    onSave: () => void;
    onSkip: () => void;
    onStep: (d: 1 | -1) => void;
    onCancelRefresh: () => void;
}> = (p) => {
    const { A, local, st, box, narrow } = p;
    const linked = local.stashIds.find((s) => s.endpoint === box.endpoint);
    const refresh = st.mode === "refresh";
    const group = groupOf(local, st, box.endpoint);
    const cand = st.results && st.picked !== undefined ? st.results[st.picked] : undefined;
    const q = st.query ?? local.name;
    const base = boxBase(box.endpoint);
    const remoteLink = (id: string) => (base ? base + A.plural + "/" + id : undefined);
    const itemRef = useRef<HTMLElement>(null);
    const barRef = useRef<HTMLDivElement>(null);
    const below = useRowsUnderBar(itemRef, barRef);

    /* The item is keyed, so this runs once per item. One that opens with
       its own header scrolled away (after a save low on the last one,
       or a pick from far down the queue) is brought back to its top. */
    useEffect(() => bringToTop(itemRef.current), []);

    return (
        <section className="rtg-item" aria-label={local.name} ref={itemRef}>
            <div className="rtg-subject">
                <Thumb A={A} name={local.name} src={local.image} big />
                <div className="rtg-subject-text">
                    {narrow ? (
                        <p className="rtg-pos rtg-quiet">
                            {p.position} of {p.total}
                        </p>
                    ) : null}
                    <h3 className="rtg-name">
                        <a href={A.path + local.id}>{local.name}</a>
                        {local.disambiguation ? <span className="rtg-quiet rtg-dis"> ({local.disambiguation})</span> : null}
                    </h3>
                    <SubjectFacts kind={A.kind} raw={local.raw} cand={group !== "linked" ? cand : undefined} />
                    {linked && !st.saved ? (
                        <p className="rtg-linked">
                            <CheckGlyph />
                            <span>Linked to {box.name || "the stash-box"}</span>
                            {remoteLink(linked.stash_id) ? (
                                <a className="rtg-ext" href={remoteLink(linked.stash_id)} target="_blank" rel="noopener noreferrer">
                                    <span className="rtg-sr">Open on {box.name}</span>
                                    <LinkGlyph />
                                </a>
                            ) : null}
                        </p>
                    ) : null}
                    {st.saved ? (
                        <p className="rtg-linked is-saved">
                            <CheckGlyph />
                            <span>Saved{cand ? " from " + cand.name : ""}</span>
                        </p>
                    ) : null}
                </div>
                {narrow ? (
                    <div className="rtg-steps">
                        <button type="button" className="rtg-icon-btn" onClick={() => p.onStep(-1)} aria-label="Previous">
                            <ArrowGlyph dir="left" />
                        </button>
                        <button type="button" className="rtg-icon-btn" onClick={() => p.onStep(1)} aria-label="Next">
                            <ArrowGlyph dir="right" />
                        </button>
                    </div>
                ) : null}
            </div>

            {group === "linked" && !refresh ? (
                <div className="rtg-panel rtg-calm">
                    <p>
                        {st.saved
                            ? local.name + " is linked. The page's list shows the saved values."
                            : local.name + " already has a " + (box.name || "stash-box") + " id. Check it for anything that has changed since."}
                    </p>
                    <div className="rtg-row-actions">
                        <button type="button" className="rtg-btn" onClick={p.onRefresh} disabled={st.refreshing}>
                            {st.refreshing ? "Reading " + (box.name || "the stash-box") : "Check for updates"}
                        </button>
                    </div>
                    {st.error ? <p className="rtg-bad">{st.error}</p> : null}
                </div>
            ) : refresh ? (
                <div className="rtg-refresh-note">
                    <span>Updating from {box.name || "the stash-box"}: the ledger shows what would change.</span>
                    <button type="button" className="rtg-link" onClick={p.onCancelRefresh}>
                        Cancel
                    </button>
                </div>
            ) : (
                <form
                    className="rtg-search"
                    onSubmit={(e) => {
                        e.preventDefault();
                        p.onSearch(q);
                    }}
                >
                    <label className="rtg-sr" htmlFor="rtg-q">
                        Search {box.name}
                    </label>
                    <input
                        id="rtg-q"
                        ref={p.queryRef}
                        className="rtg-input"
                        value={q}
                        onChange={(e) => p.onQuery(e.currentTarget.value)}
                        placeholder={"Name to search on " + (box.name || "the stash-box")}
                        autoComplete="off"
                        spellCheck={false}
                    />
                    <button type="submit" className="rtg-btn" disabled={st.searching || !q.trim()}>
                        {st.searching ? "Searching" : "Search"}
                    </button>
                </form>
            )}

            {!refresh && group !== "linked" ? <Candidates p={p} /> : null}

            {cand && group !== "linked" ? (
                <Ledger
                    svc={p.svc}
                    A={A}
                    local={local}
                    st={st}
                    cand={cand}
                    narrow={narrow}
                    boxName={box.name || "StashDB"}
                    remote={cand.remoteId ? remoteLink(cand.remoteId) : undefined}
                    onImage={p.onImage}
                    onToggle={p.onToggle}
                    onCreateParent={p.onCreateParent}
                />
            ) : null}

            {st.saveError ? (
                <div className="rtg-bad rtg-panel" role="alert">
                    <strong>{st.saveError.message || "Not saved"}</strong>
                    {st.saveError.details ? <div>{st.saveError.details}</div> : null}
                </div>
            ) : null}

            {group !== "linked" || refresh ? (
                <div className="rtg-actions" ref={barRef}>
                    <button type="button" className="rtg-btn" onClick={p.onSkip}>
                        Skip
                    </button>
                    <button type="button" className="rtg-btn is-primary is-big" disabled={!cand || st.saving} onClick={p.onSave}>
                        {st.saving ? "Saving" : refresh ? "Save changes" : "Save"}
                    </button>
                    {narrow ? (
                        <button type="button" className="rtg-btn is-next" onClick={() => p.onStep(1)}>
                            Next
                        </button>
                    ) : below ? (
                        <button
                            type="button"
                            className="rtg-link rtg-hint"
                            onClick={() => scrollToLastRow(itemRef.current)}
                        >
                            {plural(below, "more row", "more rows")} under this bar
                        </button>
                    ) : (
                        <span className="rtg-quiet rtg-hint">{cand ? "Enter saves" : "Pick a result to see what saving would change"}</span>
                    )}
                </div>
            ) : narrow ? (
                <div className="rtg-actions">
                    <button type="button" className="rtg-btn" onClick={() => p.onStep(-1)}>
                        Previous
                    </button>
                    <button type="button" className="rtg-btn is-primary" onClick={() => p.onStep(1)}>
                        Next
                    </button>
                </div>
            ) : null}
        </section>
    );
};

/* How many ledger rows the sticky action bar is covering right now, so
   the bar can say so instead of hiding what a save would change. */
export function useRowsUnderBar(itemRef: React.RefObject<HTMLElement>, barRef: React.RefObject<HTMLElement>, key?: string): number {
    const [n, setN] = useState(0);
    useEffect(() => {
        let raf = 0;
        const measure = () => {
            raf = 0;
            const item = itemRef.current;
            const bar = barRef.current;
            if (!item || !bar) return setN(0);
            const top = bar.getBoundingClientRect().top;
            let c = 0;
            item.querySelectorAll(".rtg-ledger .rtg-row").forEach((r) => {
                if (r.getBoundingClientRect().bottom > top + 2) c++;
            });
            setN(c);
        };
        const later = () => {
            if (!raf) raf = requestAnimationFrame(measure);
        };
        later();
        window.addEventListener("scroll", later, { passive: true });
        window.addEventListener("resize", later);
        const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(later) : null;
        if (ro && itemRef.current) ro.observe(itemRef.current);
        return () => {
            if (raf) cancelAnimationFrame(raf);
            window.removeEventListener("scroll", later);
            window.removeEventListener("resize", later);
            if (ro) ro.disconnect();
        };
    }, [itemRef, barRef, key]);
    return n;
}

/* Scrolls an item back to its top when it opens with its header above
   the sticky line; scroll-margin-top on .rtg-item is that line. */
export function bringToTop(el: HTMLElement | null): void {
    if (!el) return;
    const stuck = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    if (el.getBoundingClientRect().top < stuck) {
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
    }
}

/* The bar's link to the rows it covers. */
export function scrollToLastRow(item: HTMLElement | null): void {
    const rows = item ? item.querySelectorAll(".rtg-ledger .rtg-row") : [];
    const last = rows[rows.length - 1];
    if (last) last.scrollIntoView({ block: "end", behavior: "smooth" });
}

const Candidates: React.FC<{ p: React.ComponentProps<typeof Item> }> = ({ p }) => {
    const { A, st, local, box } = p;
    if (st.searching && !st.results) {
        return <p className="rtg-quiet rtg-pad">Searching {box.name || "the stash-box"} for {st.query || local.name}</p>;
    }
    if (st.error && !st.results) {
        return (
            <p className="rtg-bad rtg-pad">
                {box.name || "The stash-box"} did not answer ({st.error}). Search again, or check the stash-box in Settings.
            </p>
        );
    }
    if (!st.results) {
        return (
            <p className="rtg-quiet rtg-pad">
                Not searched yet. Press <kbd>Enter</kbd> to search {box.name || "the stash-box"} for {st.query || local.name}.
            </p>
        );
    }
    if (!st.results.length) {
        return (
            <p className="rtg-quiet rtg-pad">
                No results for {st.query || local.name}. Try another spelling, an alias, or the {box.name || "stash-box"} id.
            </p>
        );
    }
    const agreeing = st.results.filter((c) => c.score > 0).length;
    return (
        <div className="rtg-cands-wrap">
            <p className="rtg-quiet rtg-cands-note">
                {plural(st.results.length, "result", "results")}
                {agreeing && agreeing < st.results.length ? ". The ones whose facts agree with yours come first." : "."}
            </p>
            <ol className="rtg-cands" role="listbox" aria-label="Results">
                {st.results.map((c, i) => {
                    const on = st.picked === i;
                    return (
                        <li key={c.remoteId || i} className={"rtg-cand" + (on ? " is-picked" : "")}>
                            <button
                                type="button"
                                className="rtg-cand-hit"
                                role="option"
                                aria-selected={on}
                                onClick={() => p.onPick(i)}
                            >
                                {A.kind !== "tag" ? (
                                    <span className={"rtg-cand-img is-" + A.kind}>
                                        {c.images[0] ? <img src={c.images[0]} alt="" loading="lazy" decoding="async" /> : <EmptyPic kind={A.kind} />}
                                    </span>
                                ) : null}
                                <span className="rtg-cand-body">
                                    <span className="rtg-cand-name">{c.name}</span>
                                    {c.disambiguation ? <span className="rtg-cand-dis">{c.disambiguation}</span> : null}
                                    {c.facts.length ? (
                                        <span className="rtg-facts">
                                            {c.facts.map((f) => (
                                                <span key={f.key} className={"rtg-fact" + (f.agrees ? " is-agree" : "")}>
                                                    <span className="rtg-fact-label">{f.label}</span>
                                                    <span className="rtg-fact-value">{f.value}</span>
                                                </span>
                                            ))}
                                        </span>
                                    ) : null}
                                    {c.agreements.length ? (
                                        <span className="rtg-agrees">
                                            <CheckGlyph />
                                            {"Same " + c.agreements.join(", ").toLowerCase()}
                                        </span>
                                    ) : null}
                                </span>
                                {i < 9 ? <kbd className="rtg-key" aria-hidden="true">{i + 1}</kbd> : null}
                                {on ? <span className="rtg-picked">{st.byName ? "Picked by name" : "Picked"}</span> : null}
                            </button>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
};

/* ---------- the ledger ---------- */

const STATUS_WORD: Record<RowStatus, string> = {
    same: "Same",
    new: "New",
    differs: "Changes",
    yours: "Kept",
};

const Ledger: React.FC<{
    svc: Services;
    A: Adapter;
    local: LocalItem;
    st: ItemState;
    cand: Candidate;
    narrow: boolean;
    boxName: string;
    remote?: string;
    onImage: (i: number) => void;
    onToggle: (keys: string[], on: boolean) => void;
    onCreateParent: (v: boolean) => void;
}> = ({ svc, A, local, st, cand, narrow, boxName, remote, onImage, onToggle, onCreateParent }) => {
    const [all, setAll] = useState(false);
    const refresh = st.mode === "refresh";
    const rows = useMemo(() => ledgerRows(A, local, cand, st), [A, local, cand, st]);
    const excluded = effectiveExcluded(A, local, cand, st);

    const withStatus = rows
        .map((r) => ({ r, s: rowStatus(r) }))
        .filter((x) => x.s !== null) as Array<{ r: FieldRow; s: RowStatus }>;
    const isOn = (r: FieldRow) => !r.excl.some((k) => excluded[k]);
    const adds = withStatus.filter((x) => x.s === "new" && isOn(x.r)).length;
    const changes = withStatus.filter((x) => x.s === "differs" && isOn(x.r)).length;
    const shown = narrow && !all ? withStatus.filter((x) => x.s === "new" || x.s === "differs") : withStatus;
    const hidden = withStatus.length - shown.length;

    const lead = refresh ? "Updates " + local.name + " from " + boxName : "Links " + local.name + " to " + boxName + " as " + cand.name;
    const tail =
        adds || changes
            ? [adds ? plural(adds, "field added", "fields added") : "", changes ? plural(changes, "field changed", "fields changed") : ""]
                  .filter(Boolean)
                  .join(", ")
            : "nothing else changes";

    return (
        <section className="rtg-ledger" aria-label="What saving changes">
            <header className="rtg-ledger-head">
                <p className="rtg-ledger-sum">
                    {lead}
                    {remote ? (
                        <a className="rtg-ext" href={remote} target="_blank" rel="noopener noreferrer">
                            <span className="rtg-sr">Open on {boxName}</span>
                            <LinkGlyph />
                        </a>
                    ) : null}
                    <span className="rtg-quiet">: {tail}.</span>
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
                {shown.map(({ r, s }) => {
                    const on = isOn(r);
                    const canToggle = r.toggle && (s === "new" || s === "differs");
                    return (
                        <li key={r.key} className={"rtg-row is-" + s + (on ? "" : " is-off") + " is-" + r.shape}>
                            <div className="rtg-row-field">
                                {canToggle ? (
                                    <label className="rtg-tick">
                                        <input type="checkbox" checked={on} onChange={(e) => onToggle(r.excl, e.currentTarget.checked)} />
                                        <span className="rtg-tick-box" aria-hidden="true">
                                            <CheckGlyph />
                                        </span>
                                        <span className="rtg-row-label">{r.label}</span>
                                    </label>
                                ) : (
                                    <span className="rtg-row-label is-plain">{r.label}</span>
                                )}
                                <span className={"rtg-status is-" + s}>{on || !canToggle ? STATUS_WORD[s] : "Left alone"}</span>
                            </div>
                            <Cell r={r} side="yours" s={s} on={on} boxName={boxName} />
                            {r.shape === "image" && cand.images.length > 1 && A.kind === "performer" ? (
                                <div className="rtg-cell is-theirs" data-side={boxName}>
                                    <div className="rtg-imgpick" role="radiogroup" aria-label="Image to store">
                                        {cand.images.map((src, i) => (
                                            <button
                                                key={src + i}
                                                type="button"
                                                role="radio"
                                                aria-checked={st.imageIndex === i}
                                                className={"rtg-imgopt" + (st.imageIndex === i ? " is-on" : "")}
                                                onClick={() => onImage(i)}
                                            >
                                                <img src={src} alt={"Image " + (i + 1) + " of " + cand.images.length} loading="lazy" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <Cell r={r} side="theirs" s={s} on={on} boxName={boxName} />
                            )}
                            {guardedRow(r) ? (
                                <p className="rtg-row-note rtg-quiet">
                                    {boxName}'s list replaces yours, so {r.yours.filter((v) => r.theirs.map((x) => x.toLowerCase()).indexOf(v.toLowerCase()) === -1).join(", ")} would be removed. Left alone unless you tick it.
                                </p>
                            ) : null}
                            {r.note ? <p className="rtg-row-note rtg-quiet">{r.note}</p> : null}
                        </li>
                    );
                })}
            </ul>
            <ParentNote svc={svc} A={A} cand={cand} st={st} local={local} boxName={boxName} onCreateParent={onCreateParent} />
            {narrow && (hidden > 0 || all) ? (
                <button type="button" className="rtg-link rtg-allrows" onClick={() => setAll(!all)}>
                    {all ? "Show only what changes" : "Show all " + withStatus.length + " fields"}
                </button>
            ) : null}
        </section>
    );
};

export const Cell: React.FC<{ r: FieldRow; side: "yours" | "theirs"; s: RowStatus; on: boolean; boxName: string }> = ({ r, side, s, on, boxName }) => {
    const vals = side === "yours" ? r.yours : r.theirs;
    const other = side === "yours" ? r.theirs : r.yours;
    const cls = "rtg-cell is-" + side;
    const label = side === "yours" ? "Yours" : boxName;
    if (!vals.length) {
        return (
            <div data-side={label} className={cls + " is-none"}>
                <span className="rtg-quiet">{side === "yours" ? "Empty" : "Not on record"}</span>
            </div>
        );
    }
    if (r.shape === "image") {
        return (
            <div data-side={label} className={cls}>
                <img className="rtg-cell-img" src={vals[0]} alt="" loading="lazy" />
            </div>
        );
    }
    /* What the save removes is struck on your side, what it adds is
       marked on theirs, only while the field is going to be written. */
    const writes = on && (s === "differs" || s === "new");
    if (r.shape === "list") {
        const otherN = other.map((x) => x.toLowerCase());
        return (
            <div data-side={label} className={cls}>
                <span className="rtg-chips">
                    {vals.map((v, i) => {
                        const unique = otherN.indexOf(v.toLowerCase()) === -1;
                        const mark = writes && unique ? (side === "yours" ? " is-gone" : " is-added") : "";
                        return (
                            <span key={v + i} className={"rtg-chip" + mark}>
                                {v}
                            </span>
                        );
                    })}
                </span>
            </div>
        );
    }
    const gone = writes && side === "yours" && s === "differs";
    return (
        <div data-side={label} className={cls + (gone ? " is-gone" : "") + (writes && side === "theirs" ? " is-added" : "")}>
            <span className={r.shape === "long" ? "rtg-long" : ""} title={r.shape === "long" ? vals[0] : undefined}>
                {vals[0]}
            </span>
        </div>
    );
};

/* What the save does about the record's parent, said before it happens:
   StudioModal's create-or-link choice and TagModal's create note, read
   the same way the save reads them (saveOne). */
const ParentNote: React.FC<{
    svc: Services;
    A: Adapter;
    cand: Candidate;
    st: ItemState;
    boxName: string;
    onCreateParent: (v: boolean) => void;
    local: LocalItem;
}> = ({ svc, A, cand, st, boxName, onCreateParent, local }) => {
    const excluded = effectiveExcluded(A, local, cand, st);
    const raw = cand.raw as ScrapedStudio & ScrapedTag;
    const parent = raw.parent as { stored_id?: string | null; name?: string | null; remote_site_id?: string | null } | null | undefined;
    const off = A.kind === "studio" ? excluded.parent_id : excluded.parent_ids;
    const [known, setKnown] = useState<{ has?: boolean; localId?: string; done: boolean }>({ done: false });
    useEffect(() => {
        let live = true;
        setKnown({ done: false });
        if (!parent || off || A.kind === "performer") return undefined;
        if (A.kind === "studio") {
            studioParentHasStashIds(svc, raw).then((has) => live && setKnown({ has, done: true }));
        } else {
            tagExistingParentId(svc, raw).then((localId) => live && setKnown({ localId, done: true }));
        }
        return () => {
            live = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cand, off]);
    if (!parent || off || A.kind === "performer" || !known.done) return null;
    const pname = parent.name || "";
    if (A.kind === "studio") {
        if (!parent.stored_id) {
            return <p className="rtg-parent">Creates the studio {pname} first and sets it as the parent{parent.remote_site_id ? ", linked to " + boxName : ""}.</p>;
        }
        if (known.has) return <p className="rtg-parent rtg-quiet">Sets your studio {pname} as the parent. It is already linked.</p>;
        const on = st.createParent ?? studioCreateParentDefault(raw, excluded);
        return (
            <label className="rtg-tick rtg-parent">
                <input type="checkbox" checked={on} onChange={(e) => onCreateParent(e.currentTarget.checked)} />
                <span className="rtg-tick-box" aria-hidden="true">
                    <CheckGlyph />
                </span>
                <span>Also link your studio {pname} to {boxName} and fill it in</span>
            </label>
        );
    }
    if (parent.stored_id || known.localId) return <p className="rtg-parent rtg-quiet">Sets your tag {pname} as the parent.</p>;
    return (
        <p className="rtg-parent">
            Creates the tag {pname} first and sets it as the parent.
            {parent.remote_site_id ? "" : " " + boxName + " gives it no id, so it is created without a link."}
        </p>
    );
};
