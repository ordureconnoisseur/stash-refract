import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { stashService, warnOnce } from "../plugin-api";
import {
    PromptC,
    messageOf,
    rawMutate,
    useDefaultFace,
    useNarrow,
    useSettled,
    useTagMutation,
    useToastSafe,
} from "./CreatePage";
import { fileToDataURL, loadSources, readPerformer, readStoredLists } from "./data";
import type { Sources } from "./data";
import {
    CIRCUMCISED,
    GENDERS,
    LIST_INPUT,
    cardPerformer,
    changedFields,
    countryName,
    customDiff,
    draftFromPerformer,
    enumLabel,
    fillFromScraped,
    isCardPictureField,
    plural,
    rebaseLists,
    statStrip,
    toUpdateInput,
    unfill,
    validate,
} from "./model";
import type { Draft, FieldKey, ImageChange, PerformerRecord, Problems, Scraped, Source } from "./model";
import { Faces } from "./Faces";
import type { Frame } from "./Faces";
import { DetailsForm, FIELD_ORDER } from "./DetailsForm";
import { Drawer } from "./Drawer";
import { EditFill } from "./EditFill";
import { LiveCard } from "./parts";

/*
   Refract's own Edit page for a performer already in the library: the New
   performer page's twin. The same draft (model.ts), the same form
   (DetailsForm, its "edit" grouping), the same live card and the same
   picture strip; Stash's own components where the create page borrows
   them (DateInput, CountrySelect, TagSelect, CustomFieldsInput), so a
   plugin that patches one of those patches it here too.

   What it writes is ONE performerUpdate through Stash's own Apollo client
   (Stash's usePerformerUpdate hook, which also clears the cached lists the
   change touches), holding the id and ONLY the fields that differ from the
   performer as this page opened it (model.ts toUpdateInput), the
   performer as read from the server when the page opened. A list it
   changed (aliases, links, tags, stash IDs) goes as the author's own
   additions, removals and renames laid over that list as the server holds
   it when the save goes out (model.ts rebaseLists), so an alias or a tag
   added elsewhere while the page is open stays. Custom fields
   go as `partial` for keys added or changed and `remove` for keys deleted,
   never `full`, so a key another plugin keeps, or writes while this page
   is open, is never replaced; the card pictures' two keys are not in the
   editor and never in the write.

   Cancel sends nothing and goes back to the profile. Leaving any other way
   with changes asks first: react-router's Prompt for a leave through
   Stash's router, beforeunload for a reload or a closed tab, a confirm for
   "Back to" and for "Use Stash's form instead".

   Rendered by the pages bundle's PerformerRoute (window.RefractPerformerEdit,
   index.tsx), which owns the route, the mode and the way back.
*/

type Mutate = (opts: { variables: { input: Record<string, unknown> } }) => Promise<{ data?: Record<string, unknown> }>;
type MutationHook = () => [Mutate, unknown];

const performerUpdateHook = stashService().usePerformerUpdate as MutationHook | undefined;
const rawUpdate = rawMutate("PerformerUpdateDocument");

function useUpdateMutation(): Mutate {
    if (performerUpdateHook) return performerUpdateHook()[0];
    return rawUpdate;
}

/* Stash's image_path for a performer with no picture of its own carries
   `default=true`: that is Stash's stock picture, not one to keep. */
function ownImage(path: string | null | undefined): string | null {
    if (!path) return null;
    return /[?&]default=true\b/.test(path) ? null : path;
}

export const FIELD_LABELS: Record<FieldKey, string> = {
    name: "Name",
    disambiguation: "Disambiguation",
    alias_list: "Aliases",
    gender: "Gender",
    birthdate: "Birthdate",
    death_date: "Death date",
    country: "Country",
    ethnicity: "Ethnicity",
    hair_color: "Hair colour",
    eye_color: "Eye colour",
    height_cm: "Height (cm)",
    weight: "Weight (kg)",
    penis_length: "Penis length (cm)",
    circumcised: "Circumcised",
    measurements: "Measurements",
    fake_tits: "Fake tits",
    tattoos: "Tattoos",
    piercings: "Piercings",
    career_start: "Career start",
    career_end: "Career end",
    urls: "URLs",
    details: "Details",
    tags: "Tags",
    stash_ids: "Stash IDs",
    ignore_auto_tag: "Ignore auto tag",
    custom_fields: "Custom fields",
};

/* A field as the change list prints it. */
function shownValue(d: Draft, k: FieldKey, boxes: Source[]): string {
    let v = "";
    switch (k) {
        case "alias_list":
        case "urls":
            v = d[k].map((x) => x.trim()).filter(Boolean).join(", ");
            break;
        case "tags":
            v = d.tags.map((t) => t.name).join(", ");
            break;
        case "stash_ids":
            v = d.stash_ids
                .filter((x) => x.stash_id.trim())
                .map((x) => {
                    const b = boxes.find((s) => s.kind === "box" && s.endpoint === x.endpoint);
                    return (b ? b.name : x.endpoint) + " " + x.stash_id.trim();
                })
                .join(", ");
            break;
        case "gender":
            v = d.gender ? enumLabel(d.gender, GENDERS) : "";
            break;
        case "circumcised":
            v = d.circumcised ? enumLabel(d.circumcised, CIRCUMCISED) : "";
            break;
        case "country":
            v = d.country ? countryName(d.country) : "";
            break;
        case "ignore_auto_tag":
            v = d.ignore_auto_tag ? "Yes" : "No";
            break;
        case "custom_fields":
            v = "";
            break;
        default:
            v = String(d[k] || "").trim();
    }
    return v.length > 90 ? v.slice(0, 88) + "..." : v;
}

const RESERVED_TEXT =
    "refract_front and refract_back belong to the card pictures, and this sheet never writes them. Give the field another name; the tiles under the card edit those two.";

interface Filled {
    source: string;
    before: Draft;
    /* The sheet as the fill left it, so its undo can tell the fill's
       values from the author's later edits (unfill). */
    after: Draft;
    framesBefore: number;
    chosenBefore: number;
    unmatchedBefore: string[];
    lines: Array<{ k: FieldKey; label: string; from: string; to: string }>;
    pictures: number;
}

export interface EditPageProps {
    /* The performer as Stash's page holds it (the PerformerData fragment).
       What the page compares against is fixed when it opens; later copies
       only refresh the card's counts and its card pictures. */
    performer: PerformerRecord;
    /* Back to the profile: after a save, Cancel, or "Back to". */
    onClose: () => void;
    /* Stash's own edit form, the way Edit opened it before this page. */
    onUseStashForm: () => void;
    /* The card pictures tiles (the pages bundle's CardPicturesSlot). */
    tiles?: React.ReactNode;
}

/* The page reads the performer from the server before the sheet opens, so
   that what it measures changes against is the performer as stored now,
   not the copy Stash's performer page loaded earlier (a change made since
   in another tab, or by a plugin, would otherwise show the old value and
   be written back over at save). If the read fails the sheet opens with
   the page's copy; the save still lays its list changes over the lists as
   stored then (rebaseLists). */
export const EditPage: React.FC<EditPageProps> = (props) => {
    const id = String(props.performer.id);
    const [opened, setOpened] = useState<PerformerRecord | null>(null);
    const fallback = useRef(props.performer);
    useEffect(() => {
        let live = true;
        readPerformer(id)
            .then((p) => {
                if (live) setOpened(p);
            })
            .catch((e) => {
                warnOnce("Could not read performer " + id + " from Stash; the Edit page opened with the copy on the page", e);
                if (live) setOpened(fallback.current);
            });
        return () => {
            live = false;
        };
    }, [id]);
    if (!opened) return <div className="refract-oc-host refract-oe is-loading" data-refract-edit={id} aria-busy="true" />;
    return <EditSheet {...props} opened={opened} />;
};

const EditSheet: React.FC<EditPageProps & { opened: PerformerRecord }> = ({ performer, opened, onClose, onUseStashForm, tiles }) => {
    const id = String(performer.id);
    const updatePerformer = useUpdateMutation();
    const createTagM = useTagMutation();
    const toast = useToastSafe();
    const narrow = useNarrow();

    /* The performer as this page opened it: what every change is measured
       against and what the save leaves alone. */
    const [start] = useState(() => {
        const image = ownImage(opened.image_path);
        return {
            draft: draftFromPerformer(opened),
            stored: (opened.custom_fields || {}) as Record<string, unknown>,
            image,
            frames: image ? ([{ src: image, origin: "current" }] as Frame[]) : ([] as Frame[]),
        };
    });

    const [draft, setDraft] = useState<Draft>(start.draft);
    const [problems, setProblems] = useState<Problems>({});
    const [customError, setCustomError] = useState<string | undefined>(undefined);
    const [unmatched, setUnmatched] = useState<string[]>([]);
    const [unmatchedSource, setUnmatchedSource] = useState("the record");
    const [frames, setFrames] = useState<Frame[]>(start.frames);
    const [chosen, setChosen] = useState(start.frames.length ? 0 : -1);
    const [broken, setBroken] = useState<Record<string, boolean>>({});
    const [focusField, setFocusField] = useState<string | null>(null);
    const [saving, setSaving] = useState<{ status: "idle" | "saving" | "error"; error?: string }>({ status: "idle" });
    const [fillOpen, setFillOpen] = useState(false);
    const [filled, setFilled] = useState<Filled | null>(null);
    const [sources, setSources] = useState<Sources | null>(null);
    const [sourcesError, setSourcesError] = useState<string | null>(null);
    const leaving = useRef(false);
    /* Whether this page is still the one on screen. A save can end after
       the page was left (the browser's Back, a link): its close would then
       land on whatever Edit page is open by then, and drop its typing. */
    const mounted = useRef(true);
    useEffect(
        () => () => {
            mounted.current = false;
        },
        []
    );
    const framesRef = useRef(frames);
    framesRef.current = frames;
    /* The sheet as it is now, for a fill. The fill panel calls onFill when
       a scraper answers, which can be seconds after the pick; the render
       that made its callback is stale by then, and filling that would
       drop whatever was typed while the scraper read. */
    const latest = useRef({ draft, chosen, unmatched });
    latest.current = { draft, chosen, unmatched };
    const head = useRef<HTMLHeadingElement>(null);
    const leftCol = useRef<HTMLDivElement>(null);
    const grid = useRef<HTMLDivElement>(null);
    const closeFill = useCallback(() => setFillOpen(false), []);
    /* A pick closes the sheet over a page scrolled anywhere, so the list of
       what would change is brought into view: it is the answer to the pick. */
    const filledBox = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = filled ? filledBox.current : null;
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.top < 80 || r.top > window.innerHeight * 0.4) el.scrollIntoView({ block: "start" });
    }, [filled]);

    /* The stash-boxes (for the Stash IDs rows) and the scrapers (for a
       fill), read once. */
    useEffect(() => {
        let live = true;
        loadSources()
            .then((s) => {
                if (live) setSources(s);
            })
            .catch((e) => {
                if (live) setSourcesError("Could not read the stash-boxes and scrapers: " + messageOf(e));
            });
        return () => {
            live = false;
        };
    }, []);
    const boxes = sources ? sources.boxes : [];

    /* Arrive at the top, with the page's heading in focus for a reader. */
    useEffect(() => {
        try {
            window.scrollTo(0, 0);
        } catch {
            /* ignore */
        }
        if (head.current) head.current.focus({ preventScroll: true });
    }, []);

    const update = useCallback(<K extends FieldKey>(k: K, v: Draft[K]) => {
        setDraft((d) => ({ ...d, [k]: v }));
        setProblems((p) => {
            if (!p[k]) return p;
            const n = { ...p };
            delete n[k];
            return n;
        });
    }, []);

    /* ---------- what differs from the stored performer ---------- */

    const changedList = useMemo(() => changedFields(start.draft, draft), [start, draft]);
    const cf = useMemo(
        () => customDiff(start.draft.custom_fields, draft.custom_fields, start.stored),
        [start, draft.custom_fields]
    );
    const reserved = Object.keys(draft.custom_fields).some(isCardPictureField);
    const chosenFrame = chosen >= 0 && frames[chosen] ? frames[chosen] : null;
    const imageChange: ImageChange = chosenFrame
        ? chosenFrame.origin === "current"
            ? { kind: "keep" }
            : { kind: "set", src: chosenFrame.src }
        : start.image
          ? { kind: "remove" }
          : { kind: "keep" };
    const count = changedList.length + cf.keys.length + (imageChange.kind === "keep" ? 0 : 1);
    const dirty = count > 0;
    const changed = useMemo(() => {
        const m: Partial<Record<FieldKey, boolean>> = {};
        changedList.forEach((k) => (m[k] = true));
        if (cf.keys.length) m.custom_fields = true;
        return m;
    }, [changedList, cf]);
    const shownProblems: Problems = reserved ? { ...problems, custom_fields: RESERVED_TEXT } : problems;

    const storedName = String(performer.name || start.draft.name || "this performer");
    const name = draft.name.trim() || storedName;

    /* ---------- leaving ---------- */

    const leaveText = "Leave without saving your changes to " + storedName + "? They are not saved anywhere.";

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

    const promptMessage = useCallback(() => (leaving.current ? true : leaveText), [leaveText]);
    const prompt = PromptC ? <PromptC when={dirty} message={promptMessage} /> : null;

    const cancel = useCallback(() => {
        leaving.current = true;
        onClose();
    }, [onClose]);

    const back = useCallback(() => {
        if (dirty && !window.confirm(leaveText)) return;
        leaving.current = true;
        onClose();
    }, [dirty, leaveText, onClose]);

    const useStashForm = useCallback(() => {
        if (
            dirty &&
            !window.confirm(
                "Drop your changes to " + storedName + " and open Stash's form? They are not saved anywhere and do not go across. Cancel keeps them."
            )
        ) {
            return;
        }
        leaving.current = true;
        onUseStashForm();
    }, [dirty, storedName, onUseStashForm]);

    /* ---------- the picture ---------- */

    const addFrame = useCallback((f: Frame) => {
        const n = framesRef.current.length;
        setFrames((fr) => fr.concat([f]));
        setChosen(n);
    }, []);

    /* "or paste an image anywhere on the page", as the strip's panel says. */
    useEffect(() => {
        const onPaste = (e: ClipboardEvent) => {
            const items = e.clipboardData ? Array.from(e.clipboardData.items) : [];
            const item = items.find((i) => i.kind === "file" && /^image\//.test(i.type));
            const file = item ? item.getAsFile() : null;
            if (!file) return;
            if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) return;
            e.stopPropagation();
            e.preventDefault();
            fileToDataURL(file).then((data) => addFrame({ src: data, origin: "file" }));
        };
        window.addEventListener("paste", onPaste, true);
        return () => window.removeEventListener("paste", onPaste, true);
    }, [addFrame]);

    /* ---------- tags the record named that the library does not have ---------- */

    const createTag = useCallback(
        async (tagName: string) => {
            const r = await createTagM({ variables: { input: { name: tagName } } });
            const t = r && r.data && (r.data.tagCreate as { id: string; name: string } | undefined);
            if (!t || !t.id) throw new Error("Stash did not confirm the new tag " + tagName + ".");
            setDraft((d) => ({ ...d, tags: d.tags.concat([{ id: String(t.id), name: t.name || tagName }]) }));
            setUnmatched((u) => u.filter((x) => x !== tagName));
        },
        [createTagM]
    );

    /* ---------- filling from a stash-box or scraper ---------- */

    const onFill = useCallback(
        (rec: Scraped, source: Source) => {
            const { draft: now, chosen: chosenNow, unmatched: unmatchedNow } = latest.current;
            const framesNow = framesRef.current;
            const got = fillFromScraped(now, rec, source);
            const lines = changedFields(now, got.draft).map((k) => ({
                k,
                label: FIELD_LABELS[k],
                from: shownValue(now, k, boxes),
                to: shownValue(got.draft, k, boxes),
            }));
            const have: Record<string, boolean> = {};
            framesNow.forEach((f) => (have[f.src] = true));
            const pics: Frame[] = [];
            for (const src of rec.images || []) {
                if (!src || have[src]) continue;
                have[src] = true;
                pics.push({ src, origin: "record" });
            }
            setFilled({
                source: source.name,
                before: now,
                after: got.draft,
                framesBefore: framesNow.length,
                chosenBefore: chosenNow,
                unmatchedBefore: unmatchedNow,
                lines,
                pictures: pics.length,
            });
            setDraft(got.draft);
            setProblems({});
            setUnmatched(got.unmatchedTags);
            setUnmatchedSource(source.name);
            if (pics.length) setFrames((fr) => fr.concat(pics));
            setFillOpen(false);
        },
        [boxes]
    );

    /* Takes back the fill's values and pictures only: a field edited
       since and a picture added since stay (unfill). */
    const undoFill = useCallback(() => {
        if (!filled) return;
        const from = filled.framesBefore;
        const to = from + filled.pictures;
        setDraft((d) => unfill(filled.before, filled.after, d));
        setFrames((fr) => fr.slice(0, from).concat(fr.slice(to)));
        setChosen((c) => (c >= to ? c - filled.pictures : c >= from ? filled.chosenBefore : c));
        setUnmatched(filled.unmatchedBefore);
        setFilled(null);
    }, [filled]);

    /* ---------- save ---------- */

    const save = useCallback(async () => {
        if (saving.status === "saving" || !dirty) return;
        if (customError) {
            setFocusField("custom_fields");
            return;
        }
        /* Only a field this page changed can be refused: one it leaves
           alone is not sent, whatever Stash holds in it. */
        const all = validate(draft);
        const p: Problems = {};
        for (const k of changedList) if (all[k]) p[k] = all[k];
        if (all.custom_fields) p.custom_fields = all.custom_fields;
        if (reserved) p.custom_fields = RESERVED_TEXT;
        if (Object.keys(p).length) {
            setProblems(p);
            setFocusField(FIELD_ORDER.find((k) => p[k]) || "name");
            return;
        }
        let input = toUpdateInput(id, start.draft, draft, imageChange, start.stored);
        /* On the page while it is open; once it was left, the page that
           would show it is gone, so the message goes in a toast. */
        const failed = (error: string) => {
            if (mounted.current) setSaving({ status: "error", error });
            else toast.error(storedName + ": " + error);
        };
        setSaving({ status: "saving" });
        try {
            /* A list the author changed goes as the author's own additions,
               removals and renames laid over the list as stored now, so
               what was added elsewhere while the page was open stays. */
            if (LIST_INPUT.some(([, k]) => k in input)) {
                input = rebaseLists(input, start.draft, draft, await readStoredLists(id));
                if (Object.keys(input).length === 1) {
                    /* Stash already holds every change. */
                    toast.success("Saved " + (draft.name.trim() || storedName));
                    if (!mounted.current) return;
                    leaving.current = true;
                    onClose();
                    return;
                }
            }
            const r = await updatePerformer({ variables: { input } });
            const got = r && r.data && (r.data.performerUpdate as { id?: string } | undefined);
            if (!got || !got.id) {
                failed("Stash did not confirm the save, so it may not have happened. Try again.");
                return;
            }
            toast.success("Saved " + (draft.name.trim() || storedName));
            if (!mounted.current) return;
            leaving.current = true;
            onClose();
        } catch (e) {
            failed("Not saved: " + messageOf(e));
        }
    }, [saving.status, dirty, customError, draft, changedList, reserved, id, start, imageChange, updatePerformer, toast, storedName, onClose]);

    /* ---------- the card ---------- */

    const [colWidth, setColWidth] = useState(342);
    useLayoutEffect(() => {
        const el = leftCol.current;
        if (!el) return undefined;
        const read = () => {
            const w = Math.floor(el.clientWidth);
            if (w > 0) setColWidth((c) => (c === w ? c : w));
        };
        read();
        const RO = (window as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
        const ro = RO ? new RO(read) : null;
        if (ro) ro.observe(el);
        window.addEventListener("resize", read);
        return () => {
            if (ro) ro.disconnect();
            window.removeEventListener("resize", read);
        };
    }, []);
    const cardWidth = Math.max(200, Math.min(342, colWidth));

    /* Where the sticky card column stops: just under the navbar, or, for a
       column taller than the window, where its foot meets the window's
       foot (a negative top), so the tiles at its end stay reachable. */
    useLayoutEffect(() => {
        const el = leftCol.current;
        if (!el) return undefined;
        const place = () => {
            const nav = document.querySelector(".top-nav") as HTMLElement | null;
            let under = 0;
            if (nav) {
                const pos = getComputedStyle(nav).position;
                if (pos === "fixed" || pos === "sticky") under = Math.max(0, nav.getBoundingClientRect().bottom);
            }
            const dock = el.parentElement ? parseFloat(getComputedStyle(el).getPropertyValue("--refract-dock-footprint")) || 0 : 0;
            const want = Math.round(under + 16);
            const room = Math.round(window.innerHeight - dock - 16 - el.offsetHeight);
            el.style.setProperty("--roe-top", Math.min(want, room) + "px");
        };
        place();
        const RO = (window as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
        const ro = RO ? new RO(place) : null;
        if (ro) ro.observe(el);
        window.addEventListener("resize", place);
        return () => {
            if (ro) ro.disconnect();
            window.removeEventListener("resize", place);
        };
    }, []);

    const settled = useSettled(draft, 250);
    /* The performer as stored, whose own default picture Stash serves. */
    const own = useMemo(
        () => ({ id, name: String(performer.name || ""), gender: performer.gender ? String(performer.gender) : null }),
        [id, performer.name, performer.gender]
    );
    const cardImage = chosenFrame && !broken[chosenFrame.src] ? chosenFrame.src : null;
    const stock = useDefaultFace(settled.name.trim(), settled.gender || null, !cardImage, own);
    const liveCustom = (performer.custom_fields || {}) as Record<string, unknown>;
    const num = (v: unknown) => (typeof v === "number" ? v : 0);
    const perf: Record<string, unknown> = {
        ...cardPerformer(settled, cardImage || stock, id),
        name: settled.name.trim() || storedName,
        favorite: !!performer.favorite,
        rating100: typeof performer.rating100 === "number" ? performer.rating100 : null,
        o_counter: num(performer.o_counter),
        scene_count: num(performer.scene_count),
        image_count: num(performer.image_count),
        gallery_count: num(performer.gallery_count),
        group_count: num(performer.group_count),
        performer_count: num(performer.performer_count),
        /* The live record's, so a crop saved from the tiles shows here at
           once. */
        custom_fields: liveCustom,
    };
    /* The author's list slots, with the record pills read from the sheet
       (LiveCard says how). */
    const strip = statStrip(settled) || "{}";
    const cardKey = [
        perf.name,
        perf.disambiguation,
        perf.gender,
        perf.country,
        perf.birthdate,
        perf.death_date,
        (perf.tags as unknown[]).length,
        strip,
        cardWidth,
        JSON.stringify([liveCustom.refract_front || null, liveCustom.refract_back || null]),
        cardImage ? cardImage.slice(0, 120) + cardImage.length : stock.slice(0, 120),
    ].join("|");

    const savingNow = saving.status === "saving";
    const status = count === 0 ? "No changes yet" : count === 1 ? "1 change" : count + " changes";

    return (
        <div className="refract-oc-host refract-oe" data-refract-edit={id}>
        <div className={"roc-page roe-page" + (savingNow ? " is-saving" : "")}>
            {prompt}
            <div className="roe-grid" ref={grid}>
                <div className="roe-left" ref={leftCol}>
                    <button type="button" className="roc-link is-quiet roe-back" onClick={back} disabled={savingNow}>
                        <span aria-hidden="true" className="roc-back-glyph" />
                        Back to {storedName}
                    </button>
                    <div className="roe-card">
                        <LiveCard performer={perf} width={cardWidth} cardKey={cardKey} editStats={strip} />
                        {savingNow ? (
                            <div className="roc-card-saving" role="status">
                                Saving {name}
                            </div>
                        ) : null}
                    </div>
                    <section className="roe-pic" aria-labelledby="roe-pic-h">
                        <h2 className="roc-eyebrow roe-h" id="roe-pic-h">
                            Picture
                        </h2>
                        <Faces
                            frames={frames}
                            chosen={chosen}
                            choose={setChosen}
                            add={addFrame}
                            sourceName={filled ? filled.source : "the record"}
                            broken={broken}
                            markBroken={(s) => setBroken((b) => (b[s] ? b : { ...b, [s]: true }))}
                            narrow={narrow}
                        />
                    </section>
                    {tiles ? (
                        <section className="roe-cp" aria-labelledby="roe-cp-h">
                            <h2 className="roc-eyebrow roe-h" id="roe-cp-h">
                                Card pictures
                            </h2>
                            {tiles}
                            <p className="roc-quiet roe-cp-note">
                                Front crops how the picture sits on the card; Back picks what is on the other side.
                            </p>
                        </section>
                    ) : null}
                </div>

                <form
                    className="roe-sheet"
                    aria-labelledby="roe-sheet-h"
                    onSubmit={(e) => {
                        e.preventDefault();
                    }}
                >
                    <div className="roe-sheet-head">
                        <h1 className="roe-title" id="roe-sheet-h" ref={head} tabIndex={-1}>
                            Editing {storedName}
                        </h1>
                        <span className="roc-quiet roe-sub">Changes show on the card as you type. Nothing is saved until you press Save.</span>
                        <button
                            type="button"
                            className="roc-btn is-small roe-fill-btn"
                            aria-expanded={fillOpen}
                            aria-haspopup="dialog"
                            onClick={() => setFillOpen(true)}
                        >
                            Fill from a stash-box or scraper
                        </button>
                        {/* On a phone the link lives here instead of in the
                            foot, which then stays one row high over the
                            page (create.css). */}
                        <button type="button" className="roc-link roe-stash roe-stash-head" onClick={useStashForm} disabled={savingNow}>
                            Use Stash's form instead
                        </button>
                    </div>
                    {filled ? (
                        <div className="roe-filled" role="status" ref={filledBox}>
                            <p className="roe-filled-head">
                                <strong>Filled from {filled.source}.</strong>{" "}
                                {filled.lines.length
                                    ? plural(filled.lines.length, "field would change", "fields would change") + " when you save:"
                                    : filled.source + " has nothing the sheet did not already hold."}
                            </p>
                            {filled.lines.length ? (
                                <ul className="roe-filled-list">
                                    {filled.lines.map((l) => (
                                        <li key={l.k} data-field={l.k}>
                                            <span className="roe-filled-k">{l.label}</span>
                                            <span className="roe-from">{l.from || "empty"}</span>
                                            <span className="roe-arrow" aria-hidden="true">
                                                {"→"}
                                            </span>
                                            <span className="roc-sr"> becomes </span>
                                            <span className="roe-to">{l.to || "empty"}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : null}
                            {filled.pictures ? (
                                <p className="roc-quiet">
                                    {plural(filled.pictures, "picture", "pictures")} from {filled.source} to choose from under the
                                    card; the current one stays until you pick another.
                                </p>
                            ) : null}
                            <p className="roe-filled-actions">
                                <button type="button" className="roc-link" onClick={undoFill}>
                                    Undo the fill
                                </button>
                                <button type="button" className="roc-link is-quiet" onClick={() => setFilled(null)}>
                                    Keep it
                                </button>
                            </p>
                        </div>
                    ) : null}
                    <div className="roe-sheet-body">
                        <DetailsForm
                            variant="edit"
                            changed={changed}
                            draft={draft}
                            update={update}
                            problems={shownProblems}
                            boxes={boxes}
                            unmatched={unmatched}
                            unmatchedSource={unmatchedSource}
                            createTag={createTag}
                            focusField={focusField}
                            focused={() => setFocusField(null)}
                            customError={customError}
                            setCustomError={setCustomError}
                        />
                    </div>
                    <div className="roe-foot">
                        {saving.status === "error" ? (
                            <p className="roc-save-err roe-foot-err" role="alert">
                                {saving.error}
                            </p>
                        ) : null}
                        {/* aria-disabled while saving, so focus stays on the
                            button (the create page's rule); disabled while
                            there is nothing to save, as the mockup has it. */}
                        <button
                            type="button"
                            className="roc-btn is-primary roe-save"
                            disabled={!dirty}
                            aria-disabled={savingNow}
                            onClick={() => {
                                if (!savingNow) save();
                            }}
                        >
                            {savingNow ? "Saving" : "Save"}
                        </button>
                        <button type="button" className="roc-btn roe-cancel" onClick={cancel} disabled={savingNow}>
                            Cancel
                        </button>
                        <span className="roe-status" aria-live="polite">
                            {status}
                        </span>
                        <button type="button" className="roc-link roe-stash roe-stash-foot" onClick={useStashForm} disabled={savingNow}>
                            Use Stash's form instead
                        </button>
                    </div>
                </form>
            </div>
            <Drawer
                open={fillOpen}
                onClose={closeFill}
                title={"Find " + (draft.name.trim() || storedName)}
                back="Back to editing"
                note="Pick a card. Nothing is saved yet."
                stage={grid}
                fallback=".refract-oe .roe-fill-btn"
            >
                <EditFill
                    sources={sources}
                    sourcesError={sourcesError}
                    name={draft.name.trim() || storedName}
                    linked={draft.stash_ids}
                    onFill={onFill}
                />
            </Drawer>
        </div>
        </div>
    );
};
