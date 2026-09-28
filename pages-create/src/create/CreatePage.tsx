import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apolloClient, pluginApi, stashDocument, stashService } from "../plugin-api";
import {
    fileToDataURL,
    findDupes,
    loadSources,
    looksLikeLink,
    readRecord,
    reloadScrapers as reloadScrapersQ,
    scrapeLink,
    search as searchQ,
} from "./data";
import type { Dupes } from "./data";
import { cardPerformer, draftFromScraped, emptyDraft, sourceKey, toCreateInput, validate } from "./model";
import type { Draft, FieldKey, Problems, Scraped, Source } from "./model";
import { Stage } from "./Stage";
import type { SearchState } from "./Stage";
import { Faces } from "./Faces";
import type { Frame } from "./Faces";
import { DetailsForm, FIELD_ORDER } from "./DetailsForm";
import { Readouts } from "./Readouts";
import { LibraryPlate, LiveCard } from "./parts";

/*
   The owned create page for /performers/new.

   Two states. The stage finds a record: a search against the author's
   stash-boxes and performer scrapers (or a pasted link), answered as the
   cards the records would become, with the library's own answer as a
   plate. The composed state is one performer on the way in: Stash's own
   card drawn live from the draft, every image the record carries to
   choose from, the record as read-outs that open the form at their field,
   and "Add to library", which is ONE performerCreate carrying the chosen
   fields and the chosen image. Then the page goes to the new performer,
   where the owned performer page takes over.

   Nothing here touches Stash's form. It is mounted, hidden by a body
   class, and never made dirty, so its unsaved-changes prompt never fires
   and its hotkeys stay idle; "Use Stash's form" drops the class and it is
   simply there.
*/

type Mutate = (opts: { variables: { input: Record<string, unknown> } }) => Promise<{ data?: Record<string, unknown> }>;
type MutationHook = () => [Mutate, unknown];

/* Resolved once, at load: a hook that exists or does not for the life of
   the page, so the hook order below never changes. */
const performerCreateHook = stashService().usePerformerCreate as MutationHook | undefined;
const tagCreateHook = stashService().useTagCreate as MutationHook | undefined;
const toastHook = (pluginApi() && pluginApi()!.hooks && pluginApi()!.hooks!.useToast) as
    | (() => { success: (m: string) => void; error: (e: unknown) => void })
    | undefined;
const routerLib = pluginApi() && pluginApi()!.libraries && pluginApi()!.libraries!.ReactRouterDOM;
const historyHook = routerLib && (routerLib.useHistory as (() => { push: (to: string) => void }) | undefined);

function rawMutate(doc: string): Mutate {
    return async ({ variables }) => {
        const c = apolloClient();
        const m = stashDocument(doc);
        if (!c || !c.mutate || !m) throw new Error("Stash's data client is not available on this page.");
        return (await c.mutate({ mutation: m, variables })) as { data?: Record<string, unknown> };
    };
}
const rawCreate = rawMutate("PerformerCreateDocument");
const rawTagCreate = rawMutate("TagCreateDocument");

function useCreateMutation(): Mutate {
    if (performerCreateHook) return performerCreateHook()[0];
    return rawCreate;
}
function useTagMutation(): Mutate {
    if (tagCreateHook) return tagCreateHook()[0];
    return rawTagCreate;
}
function useToastSafe() {
    if (toastHook) return toastHook();
    return { success: () => undefined, error: () => undefined };
}
function useHistorySafe() {
    if (historyHook) return historyHook();
    return { push: (to: string) => (window.location.href = to) };
}

function messageOf(e: unknown): string {
    const m = (e as { message?: string }).message;
    return String(m || e || "unknown error").replace(/^GraphQL error: /, "");
}

function useNarrow(): boolean {
    const q = "(max-width: 768px)";
    const [n, setN] = useState(() => !!(window.matchMedia && window.matchMedia(q).matches));
    useEffect(() => {
        if (!window.matchMedia) return undefined;
        const mq = window.matchMedia(q);
        const on = () => setN(mq.matches);
        if (mq.addEventListener) mq.addEventListener("change", on);
        else mq.addListener(on);
        return () => {
            if (mq.removeEventListener) mq.removeEventListener("change", on);
            else mq.removeListener(on);
        };
    }, []);
    return n;
}

/* The draft, settled for the card: a card that remounted on every keystroke
   would re-run the theme's card decoration twenty times a word. */
function useSettled<T>(value: T, ms: number): T {
    const [v, setV] = useState(value);
    useEffect(() => {
        const t = window.setTimeout(() => setV(value), ms);
        return () => window.clearTimeout(t);
    }, [value, ms]);
    return v;
}

interface Picked {
    rec: Scraped;
    source: Source | null;
    index: number | null;
}

export const CreatePage: React.FC<{ onUseStashForm: () => void }> = ({ onUseStashForm }) => {
    const createPerformer = useCreateMutation();
    const createTagM = useTagMutation();
    const toast = useToastSafe();
    const history = useHistorySafe();
    const narrow = useNarrow();

    const initialQ = useMemo(() => {
        try {
            return new URLSearchParams(window.location.search).get("q") || "";
        } catch {
            return "";
        }
    }, []);

    /* ---------- sources ---------- */
    const [boxes, setBoxes] = useState<Source[]>([]);
    const [scrapers, setScrapers] = useState<Source[]>([]);
    const [sourcesReady, setSourcesReady] = useState(false);
    const [sourcesError, setSourcesError] = useState<string | null>(null);
    const [source, setSource] = useState<Source | null>(null);
    const [reloading, setReloading] = useState(false);

    const readSources = useCallback(async () => {
        try {
            const s = await loadSources();
            setBoxes(s.boxes);
            setScrapers(s.scrapers);
            setSource((cur) => {
                const all = s.boxes.concat(s.scrapers);
                const same = cur ? all.find((x) => sourceKey(x) === sourceKey(cur)) : null;
                return same || all[0] || null;
            });
            setSourcesError(null);
        } catch (e) {
            setSourcesError(messageOf(e));
        }
        setSourcesReady(true);
    }, []);
    useEffect(() => {
        readSources();
    }, [readSources]);

    const reloadScrapers = useCallback(async () => {
        setReloading(true);
        try {
            await reloadScrapersQ();
            await readSources();
            toast.success("Reloaded scrapers");
        } catch (e) {
            toast.error(e);
        }
        setReloading(false);
    }, [readSources, toast]);

    /* ---------- the search ---------- */
    const [query, setQuery] = useState(initialQ);
    const [search, setSearch] = useState<SearchState>({ status: "idle" });
    const [stageDupes, setStageDupes] = useState<Dupes>({ count: 0, list: [] });
    const seq = useRef(0);
    const timer = useRef<number>(0);

    const runSearch = useCallback(
        async (q: string, src: Source | null) => {
            const text = q.trim();
            seq.current += 1;
            const mine = seq.current;
            if (!text) {
                setSearch({ status: "idle" });
                setStageDupes({ count: 0, list: [] });
                return;
            }
            const link = looksLikeLink(text);
            const effective: Source | null = link ? { kind: "link", name: "the link" } : src;
            if (!effective) {
                /* No source to search: the library check still answers. */
                setSearch({ status: "idle" });
                findDupes(text)
                    .then((d) => {
                        if (seq.current === mine) setStageDupes(d);
                    })
                    .catch(() => undefined);
                return;
            }
            setSearch((prev) => ({
                status: "loading",
                q: text,
                results: prev.status === "idle" ? [] : prev.results,
                source: prev.status === "idle" ? effective : prev.source,
            }));
            if (!link) {
                findDupes(text)
                    .then((d) => {
                        if (seq.current === mine) setStageDupes(d);
                    })
                    .catch(() => {
                        if (seq.current === mine) setStageDupes({ count: 0, list: [] });
                    });
            } else {
                setStageDupes({ count: 0, list: [] });
            }
            try {
                const results = link ? await scrapeLink(text) : await searchQ(effective, text);
                if (seq.current !== mine) return;
                setSearch({ status: "done", q: text, results, source: effective });
            } catch (e) {
                if (seq.current !== mine) return;
                setSearch((prev) => ({
                    status: "error",
                    q: text,
                    results: [],
                    source: effective,
                    error: messageOf(e),
                    ...(prev.status === "idle" ? {} : {}),
                }));
            }
        },
        []
    );

    /* Searches as you pause, like Stash's own modal (500ms), and at once on
       Enter, on arrival with a name, and on a change of source. */
    const firstRun = useRef(true);
    useEffect(() => {
        if (!sourcesReady) return undefined;
        window.clearTimeout(timer.current);
        if (firstRun.current) {
            firstRun.current = false;
            runSearch(query, source);
            return undefined;
        }
        timer.current = window.setTimeout(() => runSearch(query, source), 500);
        return () => window.clearTimeout(timer.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, sourcesReady]);

    const searchNow = useCallback(() => {
        window.clearTimeout(timer.current);
        runSearch(query, source);
    }, [query, source, runSearch]);

    const chooseSource = useCallback(
        (s: Source) => {
            setSource(s);
            window.clearTimeout(timer.current);
            runSearch(query, s);
        },
        [query, runSearch]
    );

    /* ---------- composed ---------- */
    const [phase, setPhase] = useState<"stage" | "composed">("stage");
    const [picked, setPicked] = useState<Picked | null>(null);
    const [lastPicked, setLastPicked] = useState<number | null>(null);
    const [reading, setReading] = useState<number | null>(null);
    const [readError, setReadError] = useState<string | null>(null);
    const [draft, setDraft] = useState<Draft>(emptyDraft());
    const [unmatched, setUnmatched] = useState<string[]>([]);
    const [frames, setFrames] = useState<Frame[]>([]);
    const framesRef = useRef<Frame[]>([]);
    framesRef.current = frames;
    const [chosen, setChosen] = useState(-1);
    const [broken, setBroken] = useState<Record<string, boolean>>({});
    const [back, setBack] = useState<"readouts" | "form">("readouts");
    const [focusField, setFocusField] = useState<string | null>(null);
    const [problems, setProblems] = useState<Problems>({});
    const [customError, setCustomError] = useState<string | undefined>(undefined);
    const [cardDupes, setCardDupes] = useState<Dupes>({ count: 0, list: [] });
    const [saving, setSaving] = useState<{ status: "idle" | "saving" | "error"; error?: string }>({ status: "idle" });
    const top = useRef<HTMLDivElement>(null);

    const compose = useCallback((rec: Scraped | null, src: Source | null, index: number | null, name?: string) => {
        if (rec) {
            const f = draftFromScraped(rec, src);
            setDraft(f.draft);
            setUnmatched(f.unmatchedTags);
            const imgs = (rec.images || []).filter(Boolean);
            setFrames(imgs.map((s) => ({ src: s, origin: "record" as const })));
            setChosen(imgs.length ? 0 : -1);
            setBack("readouts");
        } else {
            setDraft(emptyDraft(name || ""));
            setUnmatched([]);
            setFrames([]);
            setChosen(-1);
            setBack("form");
            setFocusField("name");
        }
        setPicked(rec ? { rec, source: src, index } : null);
        setProblems({});
        setSaving({ status: "idle" });
        setBroken({});
        /* To the top now, before the composed stage renders, so the form's
           own focus effect (by hand: the name field) gets the last word on
           where the page sits. */
        try {
            window.scrollTo(0, 0);
        } catch {
            /* ignore */
        }
        setPhase("composed");
        if (rec) {
            window.setTimeout(() => {
                if (top.current) top.current.focus({ preventScroll: true });
            }, 0);
        }
    }, []);

    const pick = useCallback(
        async (i: number) => {
            if (search.status === "idle") return;
            const rec = search.results[i];
            const src = search.source;
            if (!rec) return;
            setLastPicked(i);
            setReadError(null);
            if (src && src.kind === "scraper") {
                setReading(i);
                try {
                    const full = await readRecord(src, rec);
                    setReading(null);
                    compose(full, src, i);
                } catch (e) {
                    setReading(null);
                    setReadError(messageOf(e));
                }
                return;
            }
            compose(rec, src, i);
        },
        [search, compose]
    );

    const byHand = useCallback(() => {
        const text = query.trim();
        compose(null, null, null, looksLikeLink(text) ? "" : text);
        if (looksLikeLink(text)) setDraft((d) => ({ ...d, urls: [text] }));
    }, [query, compose]);

    const backToSearch = useCallback(() => {
        setPhase("stage");
        setSaving({ status: "idle" });
        window.setTimeout(() => {
            const el = document.getElementById("roc-q");
            if (el && lastPicked === null) el.focus();
            else {
                const hit = document.querySelector('.roc-cand-hit[data-index="' + (lastPicked || 0) + '"]') as HTMLElement | null;
                if (hit) hit.focus();
                else if (el) el.focus();
            }
        }, 0);
    }, [lastPicked]);

    const update = useCallback(<K extends FieldKey>(k: K, v: Draft[K]) => {
        setDraft((d) => ({ ...d, [k]: v }));
        setProblems((p) => {
            if (!p[k]) return p;
            const n = { ...p };
            delete n[k];
            return n;
        });
    }, []);

    const openField = useCallback((f: FieldKey) => {
        setBack("form");
        setFocusField(f);
    }, []);
    const focused = useCallback(() => setFocusField(null), []);

    const createTag = useCallback(
        async (name: string) => {
            const r = await createTagM({ variables: { input: { name } } });
            const t = r && r.data && (r.data.tagCreate as { id: string; name: string } | undefined);
            if (!t || !t.id) throw new Error("Stash did not confirm the new tag " + name + ".");
            setDraft((d) => ({ ...d, tags: d.tags.concat([{ id: String(t.id), name: t.name || name }]) }));
            setUnmatched((u) => u.filter((x) => x !== name));
        },
        [createTagM]
    );

    /* The library check follows the draft's name while composing. */
    useEffect(() => {
        if (phase !== "composed") return undefined;
        const name = draft.name.trim();
        if (!name) {
            setCardDupes({ count: 0, list: [] });
            return undefined;
        }
        let live = true;
        const t = window.setTimeout(() => {
            findDupes(name)
                .then((d) => {
                    if (live) setCardDupes(d);
                })
                .catch(() => {
                    if (live) setCardDupes({ count: 0, list: [] });
                });
        }, 350);
        return () => {
            live = false;
            window.clearTimeout(t);
        };
    }, [phase, draft.name]);

    /* Paste an image anywhere on the composed stage to add it and choose it.
       Stash's hidden form listens for the same paste on the document; this
       listener runs first (window, capture phase) and stops the event there
       while the owned page is composing, so Stash's form is never made
       dirty behind the author's back and its unsaved-changes prompt never
       fires. Text pasted into a field is left alone, as Stash does. */
    useEffect(() => {
        if (phase !== "composed") return undefined;
        const onPaste = (e: ClipboardEvent) => {
            const files = e.clipboardData && e.clipboardData.files;
            if (!files || !files.length) return;
            const file = Array.prototype.find.call(files, (f: File) => /^image\//.test(f.type)) as File | undefined;
            if (!file) return;
            if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) return;
            e.stopPropagation();
            e.preventDefault();
            fileToDataURL(file).then((data) => {
                const n = framesRef.current.length;
                setFrames((fr) => fr.concat([{ src: data, origin: "file" }]));
                setChosen(n);
            });
        };
        window.addEventListener("paste", onPaste, true);
        return () => window.removeEventListener("paste", onPaste, true);
    }, [phase]);

    const addFrame = useCallback((f: Frame) => {
        const n = framesRef.current.length;
        setFrames((fr) => fr.concat([f]));
        setChosen(n);
    }, []);

    const imageSrc = chosen >= 0 && frames[chosen] ? frames[chosen].src : null;

    const add = useCallback(
        async (andNew: boolean) => {
            const p = validate(draft);
            if (customError) {
                setBack("form");
                setFocusField("custom_fields");
                return;
            }
            if (Object.keys(p).length) {
                setProblems(p);
                const first = FIELD_ORDER.find((k) => p[k]);
                setBack("form");
                setFocusField(first || "name");
                return;
            }
            setSaving({ status: "saving" });
            const input = toCreateInput(draft, imageSrc);
            try {
                const r = await createPerformer({ variables: { input } });
                const made = r && r.data && (r.data.performerCreate as { id?: string } | undefined);
                if (!made || !made.id) {
                    setSaving({ status: "error", error: "Stash did not confirm the new performer, so nothing was added. Try again." });
                    return;
                }
                toast.success("Added " + draft.name.trim() + " to your library");
                if (andNew) {
                    setSaving({ status: "idle" });
                    setPhase("stage");
                    setPicked(null);
                    setLastPicked(null);
                    setQuery("");
                    setSearch({ status: "idle" });
                    setStageDupes({ count: 0, list: [] });
                    window.setTimeout(() => {
                        const el = document.getElementById("roc-q");
                        if (el) el.focus();
                    }, 0);
                } else {
                    history.push("/performers/" + made.id);
                }
            } catch (e) {
                const msg = messageOf(e);
                setSaving({ status: "error", error: msg });
            }
        },
        [draft, imageSrc, createPerformer, toast, history, customError]
    );

    const openPerformer = useCallback((id: string) => history.push("/performers/" + id), [history]);

    /* ---------- render ---------- */

    if (phase === "stage") {
        return (
            <div className="roc-page">
                <Stage
                    query={query}
                    setQuery={setQuery}
                    searchNow={searchNow}
                    search={search}
                    source={source}
                    boxes={boxes}
                    scrapers={scrapers}
                    sourcesError={sourcesError}
                    sourcesReady={sourcesReady}
                    chooseSource={chooseSource}
                    reloadScrapers={reloadScrapers}
                    reloading={reloading}
                    dupes={stageDupes}
                    pick={pick}
                    reading={reading}
                    readError={readError}
                    lastPicked={lastPicked}
                    byHand={byHand}
                    useStashForm={onUseStashForm}
                    openPerformer={openPerformer}
                    narrow={narrow}
                />
            </div>
        );
    }

    return (
        <Composed
            draft={draft}
            picked={picked}
            frames={frames}
            chosen={chosen}
            setChosen={setChosen}
            addFrame={addFrame}
            broken={broken}
            markBroken={(s) => setBroken((b) => (b[s] ? b : { ...b, [s]: true }))}
            imageSrc={imageSrc}
            back={back}
            setBack={setBack}
            boxes={boxes}
            unmatched={unmatched}
            openField={openField}
            update={update}
            problems={problems}
            createTag={createTag}
            focusField={focusField}
            focused={focused}
            customError={customError}
            setCustomError={setCustomError}
            dupes={cardDupes}
            openPerformer={openPerformer}
            saving={saving}
            add={add}
            backToSearch={backToSearch}
            useStashForm={onUseStashForm}
            narrow={narrow}
            topRef={top}
        />
    );
};

const Composed: React.FC<{
    draft: Draft;
    picked: Picked | null;
    frames: Frame[];
    chosen: number;
    setChosen: (i: number) => void;
    addFrame: (f: Frame) => void;
    broken: Record<string, boolean>;
    markBroken: (s: string) => void;
    imageSrc: string | null;
    back: "readouts" | "form";
    setBack: (b: "readouts" | "form") => void;
    boxes: Source[];
    unmatched: string[];
    openField: (f: FieldKey) => void;
    update: <K extends FieldKey>(k: K, v: Draft[K]) => void;
    problems: Problems;
    createTag: (n: string) => Promise<void>;
    focusField: string | null;
    focused: () => void;
    customError: string | undefined;
    setCustomError: (e?: string) => void;
    dupes: Dupes;
    openPerformer: (id: string) => void;
    saving: { status: "idle" | "saving" | "error"; error?: string };
    add: (andNew: boolean) => void;
    backToSearch: () => void;
    useStashForm: () => void;
    narrow: boolean;
    topRef: React.RefObject<HTMLDivElement>;
}> = (p) => {
    const settledDraft = useSettled(p.draft, 250);
    const perf = cardPerformer(settledDraft, p.imageSrc, "new");
    const cardKey = [perf.name, perf.disambiguation, perf.gender, perf.country, perf.birthdate, p.imageSrc ? p.imageSrc.slice(0, 120) + p.imageSrc.length : ""].join("|");
    const sourceName = p.picked && p.picked.source ? p.picked.source.name : "";
    const savingNow = p.saving.status === "saving";
    const name = p.draft.name.trim() || "this performer";

    return (
        <div className={"roc-page roc-composed" + (savingNow ? " is-saving" : "")}>
            <div className="roc-composed-grid">
                <div className="roc-left">
                    <div className="roc-card-stage">
                        <LiveCard performer={perf} width={p.narrow ? 250 : 300} cardKey={cardKey} />
                        {savingNow ? (
                            <div className="roc-card-saving" role="status">
                                Adding {name}
                            </div>
                        ) : null}
                    </div>
                    <Faces
                        frames={p.frames}
                        chosen={p.chosen}
                        choose={p.setChosen}
                        add={p.addFrame}
                        sourceName={sourceName || "the record"}
                        broken={p.broken}
                        markBroken={p.markBroken}
                        narrow={p.narrow}
                    />
                </div>

                <div className="roc-right">
                    <div className="roc-right-head" ref={p.topRef} tabIndex={-1}>
                        <h2 className="roc-title">{p.picked ? name : "New performer"}</h2>
                        <p className="roc-quiet roc-from">
                            {p.picked
                                ? "From " + (sourceName || "the record") + (p.picked.rec.disambiguation ? ", " + p.picked.rec.disambiguation : "") + ". Nothing is added until you say so."
                                : "Filled in by hand. The card follows as you type."}
                        </p>
                    </div>

                    <LibraryPlate
                        name={p.draft.name}
                        disambiguation={p.draft.disambiguation}
                        list={p.dupes.list}
                        count={p.dupes.count}
                        open={p.openPerformer}
                        onDifferent={() => p.openField("disambiguation")}
                    />

                    <div className="roc-switch" role="group" aria-label="How to show the record">
                        <button type="button" className={"roc-seg" + (p.back === "readouts" ? " is-on" : "")} aria-pressed={p.back === "readouts"} onClick={() => p.setBack("readouts")}>
                            Summary
                        </button>
                        <button type="button" className={"roc-seg" + (p.back === "form" ? " is-on" : "")} aria-pressed={p.back === "form"} onClick={() => p.setBack("form")}>
                            All fields
                        </button>
                    </div>

                    {p.back === "readouts" ? (
                        <Readouts draft={p.draft} boxes={p.boxes} unmatched={p.unmatched} open={p.openField} />
                    ) : (
                        <DetailsForm
                            draft={p.draft}
                            update={p.update}
                            problems={p.problems}
                            boxes={p.boxes}
                            unmatched={p.unmatched}
                            unmatchedSource={sourceName || "the record"}
                            createTag={p.createTag}
                            focusField={p.focusField}
                            focused={p.focused}
                            customError={p.customError}
                            setCustomError={p.setCustomError}
                        />
                    )}

                    <div className="roc-actions">
                        {p.saving.status === "error" ? (
                            <p className="roc-save-err" role="alert">
                                {p.saving.error}
                            </p>
                        ) : null}
                        <div className="roc-actions-row">
                            <button type="button" className="roc-btn is-primary is-big" onClick={() => p.add(false)} disabled={savingNow}>
                                {savingNow ? "Adding" : "Add to library"}
                            </button>
                            <button type="button" className="roc-btn" onClick={() => p.add(true)} disabled={savingNow}>
                                Add and start another
                            </button>
                            <button type="button" className="roc-link" onClick={p.backToSearch} disabled={savingNow}>
                                Back to search
                            </button>
                        </div>
                    </div>
                    <p className="roc-actions-foot">
                        <button type="button" className="roc-link is-quiet" onClick={p.useStashForm}>
                            Use Stash's form instead
                        </button>
                        <span className="roc-quiet"> (starts empty; nothing here is carried over)</span>
                    </p>
                </div>
            </div>
        </div>
    );
};
