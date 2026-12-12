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
import { cardPerformer, draftFromScraped, emptyDraft, sourceKey, statStrip, toCreateInput, validate } from "./model";
import type { Draft, FieldKey, Problems, Scraped, Source } from "./model";
import { Stage } from "./Stage";
import type { SearchState } from "./Stage";
import { Faces } from "./Faces";
import type { Frame } from "./Faces";
import { DetailsForm, FIELD_ORDER } from "./DetailsForm";
import { Readouts } from "./Readouts";
import { Ambient, LibraryPlate, LiveCard } from "./parts";
import { Drawer } from "./Drawer";
import { DEFAULT_SILHOUETTE, defaultFace, ownDefaultFace } from "./defaultFace";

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
   simply there, opened at /performers/new?q=<name> so Stash's own form
   starts with the name (index.tsx, the hand-back).

   A draft that differs from what was picked (or any draft filled in by
   hand) is guarded: react-router's Prompt for a leave through Stash's
   router, beforeunload for a reload or a closed tab. Not after a confirmed
   add and not for "Use Stash's form", whose own words say what goes across.

   "Back to search" loses nothing: the draft (corrections, the chosen
   picture, pictures added) is kept while the stage is up, and picking the
   same card again, or "Go back to them", brings it back as it was. Only
   picking a DIFFERENT card, or starting another performer by hand, would
   drop a changed draft, and the page asks before it does. A kept, changed
   draft is still guarded against leaving the page.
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
/* react-router's Prompt, the same component Stash's own edit forms use for
   their unsaved-changes question (PerformerEditPanel, `when={formik.dirty}`),
   so a leave through Stash's router (a link, the navbar, Back) asks the same
   way Stash asks: the router's own confirm, before the route changes. */
type PromptProps = { when: boolean; message: string | ((location: { pathname: string }) => string | boolean) };
export const PromptC = routerLib && (routerLib.Prompt as React.ComponentType<PromptProps> | undefined);

export function rawMutate(doc: string): Mutate {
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
export function useTagMutation(): Mutate {
    if (tagCreateHook) return tagCreateHook()[0];
    return rawTagCreate;
}
export function useToastSafe() {
    if (toastHook) return toastHook();
    return { success: () => undefined, error: () => undefined };
}
function useHistorySafe() {
    if (historyHook) return historyHook();
    return { push: (to: string) => (window.location.href = to) };
}

export function messageOf(e: unknown): string {
    const m = (e as { message?: string }).message;
    return String(m || e || "unknown error").replace(/^GraphQL error: /, "");
}

export function useNarrow(): boolean {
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
export function useSettled<T>(value: T, ms: number): T {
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

/* Everything the composed stage holds, kept when "Back to search" goes to
   the stage, so the same card picked again comes back as it was left. */
interface Kept {
    key: string;
    picked: Picked | null;
    draft: Draft;
    unmatched: string[];
    frames: Frame[];
    chosen: number;
    broken: Record<string, boolean>;
    baseline: Baseline | null;
}

/* Which record a draft belongs to: the source and the record's own id on
   it (a stash-box id, else its link, else its name and place in the
   answer). A draft by hand belongs to the name it was started with. */
function recordKey(src: Source | null, rec: Scraped, index: number | null): string {
    const id = rec.remote_site_id || (rec.urls && rec.urls[0]) || (rec.name || "") + "#" + (index === null ? "" : index);
    return sourceKey(src) + "|" + id;
}
function handKey(name: string): string {
    return "hand|" + name.trim().toLowerCase();
}

function changedFrom(b: Baseline | null, draftJson: string, image: string | null, frames: number): boolean {
    if (!b) return false;
    return draftJson !== b.draft || image !== b.image || frames !== b.frames;
}

/* What the draft started as, to tell a changed draft from an untouched one. */
interface Baseline {
    draft: string;
    image: string | null;
    frames: number;
}

/* Asked before a changed draft is dropped for another one (6.21: what
   happens, and what is lost; OK goes on, Cancel keeps the draft). */
function dropMessage(kept: Kept): string {
    const who = kept.draft.name.trim() || "this performer";
    return kept.picked
        ? "Drop your changes to " + who + "? They are not saved anywhere. Cancel keeps them, and \"Go back to them\" under the search field returns to them."
        : "Drop what you filled in for " + who + "? It is not saved anywhere. Cancel keeps it, and \"Go back to it\" under the search field returns to it.";
}

/* Asked before the hand-back to Stash's form drops a kept, changed draft
   (review2-create N3): the stage has just said the draft is kept, and
   Stash's form takes only the name. */
function handBackMessage(kept: Kept): string {
    const who = kept.draft.name.trim() || "this performer";
    return kept.picked
        ? "Drop your changes to " + who + " and open Stash's form? They are not saved anywhere and do not go across. Cancel keeps them."
        : "Drop what you filled in for " + who + " and open Stash's form? It is not saved anywhere and does not go across. Cancel keeps it.";
}

function leaveMessage(name: string, byHand: boolean): string {
    const who = name.trim() || "this performer";
    return byHand
        ? "Leave without adding " + who + "? What you filled in on this page is not saved anywhere."
        : "Leave without adding " + who + "? Your changes on this page are not saved anywhere.";
}

export const CreatePage: React.FC<{ onUseStashForm: (name: string) => void }> = ({ onUseStashForm }) => {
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

    const readSources = useCallback(async (fresh = false) => {
        try {
            const s = await loadSources(fresh);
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
        readSources(false);
    }, [readSources]);

    const reloadScrapers = useCallback(async () => {
        setReloading(true);
        try {
            await reloadScrapersQ();
            await readSources(true);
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
    /* A scraper's record is read after the pick, which can take seconds.
       The read is only wanted while nothing else has happened since: a
       new search, another pick, "Fill in by hand" or a kept draft brought
       back each take a new ticket, and a read that comes back holding an
       old one is dropped, so it never replaces a draft the author has
       moved on to (and is typing in). */
    const readTicket = useRef(0);
    const [reading, setReading] = useState<number | null>(null);
    const [readError, setReadError] = useState<string | null>(null);
    const dropRead = useCallback(() => {
        readTicket.current += 1;
        setReading(null);
    }, []);

    const runSearch = useCallback(
        async (q: string, src: Source | null) => {
            const text = q.trim();
            seq.current += 1;
            dropRead();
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
        [dropRead]
    );

    /* The source is searched on Enter, on arrival with a name, and on a
       change of source, never on a pause in typing: a stash-box such as
       StashDB is volunteer-run, and Refract sends it no more than Stash's
       own pages do. A pause only asks your own library whether the name is
       already there, which costs the stash-box nothing. */
    const firstRun = useRef(true);
    useEffect(() => {
        if (!sourcesReady) return undefined;
        window.clearTimeout(timer.current);
        if (firstRun.current) {
            firstRun.current = false;
            runSearch(query, source);
            return undefined;
        }
        const text = query.trim();
        if (!text) {
            runSearch(query, source);
            return undefined;
        }
        const mine = seq.current;
        timer.current = window.setTimeout(() => {
            if (looksLikeLink(text)) {
                setStageDupes({ count: 0, list: [] });
                return;
            }
            findDupes(text)
                .then((d) => {
                    if (seq.current === mine) setStageDupes(d);
                })
                .catch(() => undefined);
        }, 500);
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
    const [kept, setKept] = useState<Kept | null>(null);
    const draftKey = useRef<string>("");
    const [lastPicked, setLastPicked] = useState<number | null>(null);
    const [draft, setDraft] = useState<Draft>(emptyDraft());
    const [unmatched, setUnmatched] = useState<string[]>([]);
    const [frames, setFrames] = useState<Frame[]>([]);
    const framesRef = useRef<Frame[]>([]);
    framesRef.current = frames;
    const [chosen, setChosen] = useState(-1);
    const [broken, setBroken] = useState<Record<string, boolean>>({});
    const [drawer, setDrawer] = useState(false);
    const [focusField, setFocusField] = useState<string | null>(null);
    const [problems, setProblems] = useState<Problems>({});
    const [customError, setCustomError] = useState<string | undefined>(undefined);
    const [cardDupes, setCardDupes] = useState<Dupes>({ count: 0, list: [] });
    const [saving, setSaving] = useState<{ status: "idle" | "saving" | "error"; error?: string }>({ status: "idle" });
    const top = useRef<HTMLDivElement>(null);
    /* The unsaved-changes question compares against this. A picked record
       starts from what was picked (its fields and its first picture); a
       performer filled in by hand starts from nothing, so anything in it,
       the name carried over from the search included, is the author's. */
    const baseline = useRef<Baseline | null>(null);
    /* Set just before a navigation this page makes on purpose (after a
       confirmed add, or handing the page to Stash's form), so the question
       is not asked about a leave the author has already chosen. */
    const leaving = useRef(false);

    const compose = useCallback((rec: Scraped | null, src: Source | null, index: number | null, name?: string, field?: FieldKey) => {
        dropRead();
        draftKey.current = rec ? recordKey(src, rec, index) : handKey(name || "");
        setKept(null);
        if (rec) {
            const f = draftFromScraped(rec, src);
            setDraft(f.draft);
            setUnmatched(f.unmatchedTags);
            const imgs = (rec.images || []).filter(Boolean);
            setFrames(imgs.map((s) => ({ src: s, origin: "record" as const })));
            setChosen(imgs.length ? 0 : -1);
            setDrawer(false);
            baseline.current = { draft: JSON.stringify(f.draft), image: imgs.length ? imgs[0] : null, frames: imgs.length };
        } else {
            setDraft(emptyDraft(name || ""));
            setUnmatched([]);
            setFrames([]);
            setChosen(-1);
            setDrawer(true);
            setFocusField(field || "name");
            baseline.current = { draft: JSON.stringify(emptyDraft("")), image: null, frames: 0 };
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
    }, [dropRead]);

    /* The kept draft comes back exactly as it was left. */
    const restore = useCallback((k: Kept) => {
        dropRead();
        draftKey.current = k.key;
        setDraft(k.draft);
        setUnmatched(k.unmatched);
        setFrames(k.frames);
        setChosen(k.chosen);
        setBroken(k.broken);
        setPicked(k.picked);
        baseline.current = k.baseline;
        setKept(null);
        setProblems({});
        setSaving({ status: "idle" });
        setDrawer(false);
        try {
            window.scrollTo(0, 0);
        } catch {
            /* ignore */
        }
        setPhase("composed");
        window.setTimeout(() => {
            if (top.current) top.current.focus({ preventScroll: true });
        }, 0);
    }, [dropRead]);

    /* A kept draft worth asking about: a picked record with changes, or a
       by-hand draft holding more than its name (the name is still in the
       search field, so dropping it loses nothing). */
    const keptDirty =
        !!kept &&
        (kept.picked
            ? changedFrom(kept.baseline, JSON.stringify(kept.draft), kept.chosen >= 0 && kept.frames[kept.chosen] ? kept.frames[kept.chosen].src : null, kept.frames.length)
            : JSON.stringify(kept.draft) !== JSON.stringify(emptyDraft(kept.draft.name)) || kept.frames.length > 0);

    /* Before a draft is replaced: the same record comes back; a changed one
       is dropped only when the author says so. Returns false to stop. */
    const takeOver = useCallback(
        (key: string): "restored" | "go" | "stop" => {
            if (!kept) return "go";
            if (kept.key === key) {
                restore(kept);
                return "restored";
            }
            if (keptDirty && !window.confirm(dropMessage(kept))) return "stop";
            return "go";
        },
        [kept, keptDirty, restore]
    );

    const pick = useCallback(
        async (i: number) => {
            if (search.status === "idle") return;
            const rec = search.results[i];
            const src = search.source;
            if (!rec) return;
            setLastPicked(i);
            setReadError(null);
            if (takeOver(recordKey(src, rec, i)) !== "go") return;
            if (src && src.kind === "scraper") {
                readTicket.current += 1;
                const ticket = readTicket.current;
                setReading(i);
                try {
                    const full = await readRecord(src, rec);
                    if (ticket !== readTicket.current) return;
                    setReading(null);
                    compose(full, src, i);
                } catch (e) {
                    if (ticket !== readTicket.current) return;
                    setReading(null);
                    setReadError(messageOf(e));
                }
                return;
            }
            compose(rec, src, i);
        },
        [search, compose, takeOver]
    );

    /* By hand, optionally opened at a field other than Name (the library
       plate's "This is a different X" opens it at Disambiguation). */
    const startByHand = useCallback(
        (field?: FieldKey) => {
            const text = query.trim();
            const name = looksLikeLink(text) ? "" : text;
            const r = takeOver(handKey(name));
            if (r === "stop") return;
            if (r === "restored") {
                if (field) {
                    setDrawer(true);
                    setFocusField(field);
                }
                return;
            }
            compose(null, null, null, name, field);
            if (looksLikeLink(text)) setDraft((d) => ({ ...d, urls: [text] }));
        },
        [query, compose, takeOver]
    );
    const byHand = useCallback(() => startByHand(), [startByHand]);
    const differentPerson = useCallback(() => startByHand("disambiguation"), [startByHand]);

    /* Back to the line-up with the draft kept as it is. */
    const backToSearch = useCallback(() => {
        setKept({
            key: draftKey.current,
            picked,
            draft,
            unmatched,
            frames,
            chosen,
            broken,
            baseline: baseline.current,
        });
        setPhase("stage");
        setDrawer(false);
        setSaving({ status: "idle" });
        window.setTimeout(() => {
            const el = document.getElementById("roc-q");
            if (el && lastPicked === null) el.focus();
            else {
                const hit = document.querySelector('.roc-pick[data-index="' + (lastPicked || 0) + '"]') as HTMLElement | null;
                if (hit) hit.focus();
                else if (el) el.focus();
            }
        }, 0);
    }, [lastPicked, picked, draft, unmatched, frames, chosen, broken]);
    const resumeKept = useCallback(() => {
        if (kept) restore(kept);
    }, [kept, restore]);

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
        setDrawer(true);
        setFocusField(f);
    }, []);
    const closeDrawer = useCallback(() => setDrawer(false), []);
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

    /* ---------- unsaved changes ---------- */

    const draftJson = useMemo(() => JSON.stringify(draft), [draft]);
    const byHandDraft = phase === "composed" && !picked;
    const dirty =
        phase === "composed"
            ? changedFrom(baseline.current, draftJson, imageSrc, frames.length)
            : keptDirty;
    const leaveText =
        phase === "composed" ? leaveMessage(draft.name, byHandDraft) : kept ? leaveMessage(kept.draft.name, !kept.picked) : "";

    /* A reload or a closed tab. The browser words this question itself;
       returnValue is what makes it ask. */
    useEffect(() => {
        if (!dirty) return undefined;
        const onBeforeUnload = (e: BeforeUnloadEvent) => {
            if (leaving.current) return undefined;
            e.preventDefault();
            e.returnValue = leaveText;
            return leaveText;
        };
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
    }, [dirty, leaveText]);

    const promptMessage = useCallback(
        (loc: { pathname: string }) => {
            if (leaving.current) return true;
            /* The same page again (the navbar's New performer while here)
               keeps this page mounted and the draft with it. */
            if (/\/performers\/new\/?$/.test(loc.pathname || "")) return true;
            return leaveText;
        },
        [leaveText]
    );
    const prompt = PromptC ? <PromptC when={dirty} message={promptMessage} /> : null;

    /* "Use Stash's form": Stash's PerformerCreate reads a name from ?q=
       (its own supported way in), and nothing else can be carried without
       writing into its form from outside React. On the composed stage the
       link's own words say so, which is why choosing it there asks nothing
       more. From the search stage a kept, changed draft is out of sight, so
       it asks first, like every other way that would drop it. */
    const useStashForm = useCallback(() => {
        if (phase === "stage" && kept && keptDirty && !window.confirm(handBackMessage(kept))) return;
        const typed = query.trim();
        const name = phase === "composed" ? draft.name.trim() : looksLikeLink(typed) ? "" : typed;
        leaving.current = true;
        onUseStashForm(name);
    }, [phase, draft.name, query, onUseStashForm, kept, keptDirty]);

    const add = useCallback(
        async () => {
            const p = validate(draft);
            if (customError) {
                setDrawer(true);
                setFocusField("custom_fields");
                return;
            }
            if (Object.keys(p).length) {
                setProblems(p);
                const first = FIELD_ORDER.find((k) => p[k]);
                setDrawer(true);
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
                baseline.current = null;
                setKept(null);
                leaving.current = true;
                history.push("/performers/" + made.id);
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
                {prompt}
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
                    differentPerson={differentPerson}
                    kept={keptDirty && kept ? { name: kept.draft.name.trim(), byHand: !kept.picked } : null}
                    resumeKept={resumeKept}
                    useStashForm={useStashForm}
                    typedName={looksLikeLink(query.trim()) ? "" : query.trim()}
                    openPerformer={openPerformer}
                    narrow={narrow}
                />
            </div>
        );
    }

    return (
        <>
            {prompt}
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
            drawer={drawer}
            closeDrawer={closeDrawer}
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
            useStashForm={useStashForm}
            narrow={narrow}
            topRef={top}
            />
        </>
    );
};

/* Stash's default picture for this name and gender, while there is no
   chosen one. Starts as Stash's neutral silhouette and becomes the exact
   picture once the library has been read (defaultFace.ts). `own` is the
   stored performer on the Edit page: while the name and gender are still
   its own, the picture is the one Stash serves for it, with nothing read. */
export function useDefaultFace(
    name: string,
    gender: string | null,
    on: boolean,
    own?: { id: string; name: string; gender: string | null }
): string {
    const mine = own && name === own.name && (gender || null) === (own.gender || null) ? ownDefaultFace(own.id) : null;
    const [src, setSrc] = useState(DEFAULT_SILHOUETTE);
    useEffect(() => {
        if (!on || mine) return undefined;
        let live = true;
        defaultFace(name, gender).then((u) => {
            if (live) setSrc(u);
        });
        return () => {
            live = false;
        };
    }, [name, gender, on, mine]);
    return mine || src;
}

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
    drawer: boolean;
    closeDrawer: () => void;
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
    add: () => void;
    backToSearch: () => void;
    useStashForm: () => void;
    narrow: boolean;
    topRef: React.RefObject<HTMLDivElement>;
}> = (p) => {
    const settledDraft = useSettled(p.draft, 250);
    /* The card gets the chosen picture only while it has not failed: a
       failed one would print the browser's broken-image text over the
       card's name (review2-create N4). The frame and the caption say it did
       not load; the card shows what Stash would draw with no picture. */
    const cardImage = p.imageSrc && !p.broken[p.imageSrc] ? p.imageSrc : null;
    /* No picture: the card shows the one Stash will give, chosen by the
       name and gender as they stand (defaultFace.ts), not an empty ground
       (review2-create N12, the overseer's ruling). */
    const stock = useDefaultFace(settledDraft.name.trim(), settledDraft.gender || null, !cardImage);
    const perf = cardPerformer(settledDraft, cardImage || stock, "new");
    /* The values the theme's stat strip shows on this card. Stash's card
       carries the age and the tag count in its own markup; height, career,
       measurements and weight it never draws, and the theme reads them for
       a list card by the performer's id, which a draft does not have. So
       the page hands the draft's own values over (statStrip in model.ts)
       and the theme builds this card's strip from them. */
    const strip = statStrip(settledDraft);
    /* Everything the theme reads off the card when it decorates it, the
       strip's values and the tag count included: the theme builds the stat
       strip once per card, so a changed value has to draw a fresh card or
       the strip keeps the values the card was first drawn with. */
    const cardKey = [
        perf.name,
        perf.disambiguation,
        perf.gender,
        perf.country,
        perf.birthdate,
        perf.death_date,
        (perf.tags as unknown[]).length,
        strip,
        cardImage ? cardImage.slice(0, 120) + cardImage.length : stock.slice(0, 120),
    ].join("|");
    const sourceName = p.picked && p.picked.source ? p.picked.source.name : "";
    const savingNow = p.saving.status === "saving";
    const name = p.draft.name.trim() || "this performer";

    /* The page's actions, drawn once: under the back on the stage, and in
       the drawer's foot while the drawer is open (one set on screen at a
       time, the Mint's rule). One action: Add to library. */
    const actions = (where: "stage" | "drawer") => (
        <div className={"roc-actions is-" + where}>
            {p.saving.status === "error" ? (
                <p className="roc-save-err" role="alert">
                    {p.saving.error}
                </p>
            ) : null}
            <div className="roc-actions-row">
                {/* aria-disabled, not disabled, while saving: a disabled
                    button drops keyboard focus to <body>, so after a refused
                    save the author would start again from the top of the
                    document (review-create F7). Focus stays here, beside
                    the role=alert message, and Enter tries again. */}
                <button
                    type="button"
                    className="roc-btn is-primary is-big roc-add-btn"
                    onClick={() => {
                        if (!savingNow) p.add();
                    }}
                    aria-disabled={savingNow}
                >
                    {savingNow ? "Adding " + name : "Add to library"}
                </button>
            </div>
        </div>
    );

    const stageRef = p.topRef as React.RefObject<HTMLDivElement>;

    return (
        <div className={"roc-page roc-composed" + (savingNow ? " is-saving" : "") + (p.drawer ? " has-drawer" : "")}>
            <Ambient src={cardImage} />
            <div className="roc-mint" ref={stageRef} tabIndex={-1} aria-label={"New performer: " + name}>
                <p className="roc-mint-top">
                    <button type="button" className="roc-link is-quiet roc-back-to" onClick={p.backToSearch} disabled={savingNow}>
                        <span aria-hidden="true" className="roc-back-glyph" />
                        Back to search
                    </button>
                </p>
                <LibraryPlate
                    name={p.draft.name}
                    disambiguation={p.draft.disambiguation}
                    list={p.dupes.list}
                    count={p.dupes.count}
                    open={p.openPerformer}
                    onDifferent={() => p.openField("disambiguation")}
                />

                <div className="roc-pair">
                    <div className="roc-card-stage">
                        <LiveCard performer={perf} width={p.narrow ? 250 : 340} cardKey={cardKey} strip={strip} />
                        {savingNow ? (
                            <div className="roc-card-saving" role="status">
                                Adding {name}
                            </div>
                        ) : null}
                    </div>

                    <section className="roc-back" aria-label="The record">
                        <Readouts draft={p.draft} boxes={p.boxes} unmatched={p.unmatched} open={p.openField} />
                        <p className="roc-correct">
                            <button type="button" className="roc-link" onClick={() => p.openField("name")}>
                                Correct something
                            </button>
                            <span className="roc-muted">Any line opens the form at that field.</span>
                        </p>
                        {p.drawer ? null : actions("stage")}
                    </section>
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

                <p className="roc-handback">
                    <button type="button" className="roc-link is-quiet" onClick={p.useStashForm}>
                        {p.draft.name.trim() ? "Use Stash's form with the name only" : "Use Stash's form instead"}
                    </button>
                    <span className="roc-muted">
                        {p.draft.name.trim() ? " (everything else here is left behind)" : " (it starts empty; nothing here is carried over)"}
                    </span>
                </p>
            </div>

            <Drawer
                open={p.drawer}
                onClose={p.closeDrawer}
                title={p.picked ? "Correct " + name : "Fill in " + name}
                note="Changes show on the card as you type."
                stage={stageRef}
                fallback=".roc-correct .roc-link"
                foot={actions("drawer")}
            >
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
            </Drawer>
        </div>
    );
};
