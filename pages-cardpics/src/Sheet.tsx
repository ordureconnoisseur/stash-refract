import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    announce,
    hasCustomFields,
    imageNow,
    NO_CUSTOM_FIELDS,
    replaceImage,
    saveBack,
    saveFront,
    type PerformerPics,
} from "./api";
import { backValue, defaultBackCrop, fits, frontValue, readBack, readFront, relPath, samePicture, type Crop, type Cut } from "./contract";
import {
    anchoredFrame,
    fromCrop,
    MAX_ZOOM,
    MIN_ZOOM,
    sameFrame,
    toCrop,
    withZoom,
    zoomOf,
    type Frame,
} from "./geometry";
import { faceAnchor, frontZones, largestCardPx, pageCard, type Zone } from "./measure";
import { canvasAllows, cssUrl, cut, loadPicture, readFile, sameOrigin } from "./picture";
import { Preview } from "./Preview";
import { defaultBack } from "./sources";
import { Stage } from "./Stage";
import { applySaved, current, load, usePics } from "./store";

/*
   The one crop sheet. Both tiles open it, on both page modes, on the side
   that was pressed; a switch at the top moves between the two sides and
   each side keeps its own work while the other is showing. Save saves the
   side on screen.
*/

/* "that file is not a picture" -> "That file is not a picture." */
function sentence(t: string): string {
    const v = t.trim();
    if (!v) return v;
    return v.charAt(0).toUpperCase() + v.slice(1) + (/[.!?]$/.test(v) ? "" : ".");
}

export type Side = "front" | "back";
type Kind = "current" | "default" | "same" | "scene" | "photo" | "file" | "link" | "saved";

interface Source {
    kind: Kind;
    id?: string;
    url: string | null;
    title?: string;
}

/* What the key handler reads, from React's event or the document's. */
interface KeyLike {
    key: string;
    shiftKey: boolean;
    preventDefault(): void;
    stopPropagation(): void;
}

interface SideState {
    source: Source;
    W: number;
    H: number;
    frame: Frame | null;
    loading: boolean;
    loadError: string | null;
    /* Reset pressed and the frame not moved since. On the front this
       removes the card crop; on the back it saves the picture uncropped. */
    reset: boolean;
    /* The stored crop, applied once the picture it belongs to has loaded,
       and only if that picture still has the size it was cut from. */
    pending: Cut | null;
}

type Mode = "crop" | "replace";

const PHONE_QUERY = "(max-width: 600px)";

function usePhone(): boolean {
    const mq = useMemo(() => (window.matchMedia ? window.matchMedia(PHONE_QUERY) : null), []);
    const [phone, setPhone] = useState(() => !!(mq && mq.matches));
    useEffect(() => {
        if (!mq) return;
        const fn = () => setPhone(mq.matches);
        if (mq.addEventListener) mq.addEventListener("change", fn);
        else mq.addListener(fn);
        return () => {
            if (mq.removeEventListener) mq.removeEventListener("change", fn);
            else mq.removeListener(fn);
        };
    }, [mq]);
    return phone;
}

function initialFront(d: PerformerPics): SideState {
    const f = readFront(d.cf);
    let source: Source = { kind: "current", url: d.hasImage ? d.image : null };
    if (f && f.path) {
        const sc = d.scenes.find((s) => samePicture(s.url, f.path));
        const ph = d.photos.find((p) => samePicture(p.url, f.path) || samePicture(p.thumb, f.path));
        source = sc
            ? { kind: "scene", id: sc.id, url: sc.url, title: sc.title }
            : ph
              ? { kind: "photo", id: ph.id, url: f.path, title: ph.title }
              : { kind: "saved", url: f.path };
    }
    return blank(source, f ? { crop: f.crop, img: f.img } : null);
}

function initialBack(d: PerformerPics): SideState {
    const b = readBack(d.cf);
    if (!b) {
        /* The default borrows the front's crop where the cards do. */
        const url = defaultBack(d).url;
        return blank({ kind: "default", url }, defaultBackCrop(d.cf, url, d.image));
    }
    const sc = d.scenes.find((s) => samePicture(s.url, b.path));
    const ph = d.photos.find((p) => samePicture(p.url, b.path) || samePicture(p.thumb, b.path));
    const source: Source =
        d.image && samePicture(d.image, b.path)
            ? /* The performer's image as it is now: the stored path can
                 carry the update time of a save long ago. */
              { kind: "same", url: d.image }
            : sc
              ? { kind: "scene", id: sc.id, url: sc.url, title: sc.title }
              : ph
                ? { kind: "photo", id: ph.id, url: b.path, title: ph.title }
                : { kind: "saved", url: b.path };
    return blank(source, b.crop && b.img ? { crop: b.crop, img: b.img } : null);
}

function blank(source: Source, pending: Cut | null): SideState {
    return { source, W: 0, H: 0, frame: null, loading: !!source.url, loadError: null, reset: false, pending };
}

/* What the source list calls each source, and what the size line calls
   the thing the cut was taken from. */
function fromWhat(kind: Kind): string {
    return kind === "scene" ? "frame" : "image";
}

const ICON_CLOSE = (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
    </svg>
);

export interface SheetProps {
    pid: string;
    side: Side;
    /* The number of the fetch made when the sheet opened. Nothing older
       is used: an answer from before the sheet opened can name an image
       that has since been replaced (see store.ts). */
    since: number;
    onClose: () => void;
    /* Where focus goes back to on close; the element focused at open
       otherwise. */
    returnTo?: () => HTMLElement | null;
}

export const Sheet: React.FC<SheetProps> = ({ pid, side: firstSide, since, onClose, returnTo }) => {
    const phone = usePhone();
    const pics = usePics(pid);
    const data = pics.dataSeq >= since ? pics.data : null;
    const loadError = pics.errorSeq >= since ? pics.error : null;
    const [side, setSide] = useState<Side>(firstSide);
    const [front, setFront] = useState<SideState | null>(null);
    const [back, setBack] = useState<SideState | null>(null);
    const [mode, setMode] = useState<Mode>("crop");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [confirming, setConfirming] = useState(false);
    /* The question closes back onto the button that asked it: the
       question's own buttons are gone, and focus would fall to the page. */
    const saveRef = useRef<HTMLButtonElement | null>(null);
    const asked = useRef(false);
    useEffect(() => {
        if (confirming) {
            asked.current = true;
        } else if (asked.current) {
            asked.current = false;
            const b = saveRef.current;
            if (b && !b.disabled) b.focus();
            else dialogRef.current?.focus();
        }
    }, [confirming]);
    /* A save that failed leaves the sheet open with the server's words, and
       focus back on Save: the button was disabled while it worked, which
       drops focus to the page. */
    const refocus = useRef(false);
    useEffect(() => {
        if (saving || !refocus.current) return;
        refocus.current = false;
        const b = saveRef.current;
        if (b && !b.disabled) b.focus();
        else dialogRef.current?.focus();
    }, [saving]);
    const [linkOpen, setLinkOpen] = useState(false);
    const [linkText, setLinkText] = useState("");
    const [strip, setStrip] = useState<"scenes" | "photos" | null>(null);
    const [backZoneList, setBackZoneList] = useState<Zone[]>([]);
    const dialogRef = useRef<HTMLDivElement | null>(null);
    const fileRef = useRef<HTMLInputElement | null>(null);
    const titleId = "refract-cp-title";
    const helpId = "refract-cp-help";

    const fieldsOk = data ? !data.narrow && hasCustomFields() : true;
    const anchor = useMemo(() => faceAnchor(pageCard()), []);

    /* First answer in: both sides start from what is stored. */
    useEffect(() => {
        if (!data) return;
        setFront((s) => s || initialFront(data));
        setBack((s) => s || initialBack(data));
        if (data.narrow) setMode("replace");
    }, [data]);

    const st = side === "front" ? front : back;
    const setSt = side === "front" ? setFront : setBack;

    /* Load the picture of whichever side's source changed, and place the
       frame on it: the stored crop if this is the stored picture, else
       where the card puts it with no crop at all. */
    const loadSide = useCallback(
        (which: Side, s: SideState | null) => {
            if (!s || !s.loading || !s.source.url) return;
            const set = which === "front" ? setFront : setBack;
            const url = s.source.url;
            loadPicture(url).then(
                ({ W, H }) =>
                    set((cur) => {
                        if (!cur || cur.source.url !== url) return cur;
                        /* A crop cut from a picture of another size is
                           stale (the picture was replaced since): the
                           frame starts where the card now draws it, with
                           no crop. */
                        const frame =
                            cur.pending && fits(cur.pending, W, H)
                                ? fromCrop(cur.pending.crop, W, H)
                                : anchoredFrame(W, H, anchor[0], anchor[1]);
                        return { ...cur, W, H, frame, loading: false, loadError: null, pending: null };
                    }),
                (err) =>
                    set((cur) =>
                        cur && cur.source.url === url
                            ? { ...cur, loading: false, loadError: String((err && err.message) || err) }
                            : cur
                    )
            );
        },
        [anchor]
    );
    useEffect(() => loadSide("front", front), [front && front.source.url, front && front.loading]);
    useEffect(() => loadSide("back", back), [back && back.source.url, back && back.loading]);

    /* ── Focus: in on open, held while open, back where it was on close ── */
    useEffect(() => {
        const prev = document.activeElement as HTMLElement | null;
        const html = document.documentElement;
        html.classList.add("refract-cp-open");
        const t = window.setTimeout(() => {
            const el = dialogRef.current?.querySelector('[role="radio"][aria-checked="true"]') as HTMLElement | null;
            (el || dialogRef.current)?.focus();
        }, 0);
        return () => {
            window.clearTimeout(t);
            html.classList.remove("refract-cp-open");
            const back = (returnTo && returnTo()) || (prev && prev.isConnected ? prev : null);
            if (back) back.focus({ preventScroll: true });
        };
    }, []);

    const onKeyDown = (e: KeyLike) => {
        if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            if (confirming) setConfirming(false);
            else if (linkOpen) setLinkOpen(false);
            else if (!saving) onClose();
            return;
        }
        if (e.key !== "Tab") return;
        const root = dialogRef.current;
        if (!root) return;
        const scope = (root.querySelector(".refract-cp-confirm") as HTMLElement | null) || root;
        const items = Array.from(
            scope.querySelectorAll<HTMLElement>(
                'button:not([disabled]), [href], input:not([disabled]):not([type="file"]), select, textarea, [tabindex]:not([tabindex="-1"])'
            )
        ).filter((el) => el.tabIndex >= 0 && (el.offsetParent !== null || el === document.activeElement));
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey && (active === first || !scope.contains(active))) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && (active === last || !scope.contains(active))) {
            e.preventDefault();
            first.focus();
        }
    };

    /* Keys pressed while focus is outside the sheet: a control that was
       removed or disabled under the pointer drops focus to <body>, and a
       key there never reaches the dialog's own handler. Escape still
       closes, and Tab comes back in. Inside the sheet, the dialog's own
       handler has them (its root stops them before the document). */
    const keyRef = useRef(onKeyDown);
    keyRef.current = onKeyDown;
    useEffect(() => {
        const outside = (e: KeyboardEvent) => {
            if (e.key !== "Escape" && e.key !== "Tab") return;
            const root = dialogRef.current;
            if (root && e.target instanceof Node && root.contains(e.target)) return;
            keyRef.current(e);
        };
        document.addEventListener("keydown", outside, true);
        return () => document.removeEventListener("keydown", outside, true);
    }, []);

    /* ── Choosing a source ─────────────────────────────────────────────── */
    const choose = (src: Source) => {
        setError(null);
        setLinkOpen(false);
        if (side === "front" && src.kind === "file") setMode("replace");
        setSt((cur) => {
            if (cur && cur.source.kind === src.kind && cur.source.url === src.url) return cur;
            return blank(src, src.kind === "default" && data ? defaultBackCrop(data.cf, src.url, data.image) : null);
        });
    };

    const pickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = "";
        if (!file) return;
        readFile(file).then(
            (url) => choose({ kind: "file", url, title: file.name }),
            (err) => setError(sentence(String((err && err.message) || err)))
        );
    };

    const useLink = (e: React.FormEvent) => {
        e.preventDefault();
        const v = linkText.trim();
        if (!/^(https?:\/\/|\/)/i.test(v)) {
            setError("A link starts with http:// or https://.");
            return;
        }
        choose({ kind: "link", url: v });
    };

    /* ── The frame ─────────────────────────────────────────────────────── */
    const setFrame = (f: Frame) => setSt((cur) => (cur ? { ...cur, frame: f, reset: false } : cur));
    const zoom = st && st.frame && st.W ? zoomOf(st.frame, st.W, st.H) : 1;
    const onZoom = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!st || !st.frame) return;
        setFrame(withZoom(st.frame, Number(e.target.value) / 100, st.W, st.H));
    };
    const reset = () =>
        setSt((cur) =>
            cur && cur.W ? { ...cur, frame: anchoredFrame(cur.W, cur.H, anchor[0], anchor[1]), reset: true } : cur
        );

    const locked = !!st && st.source.kind === "default";
    const crop: Crop | null = st && st.frame && st.W ? toCrop(st.frame, st.W, st.H) : null;
    const frontZoneList = useMemo(() => (side === "front" ? frontZones(pageCard()) : []), [side, phone]);
    const zones = side === "front" ? frontZoneList : backZoneList;

    /* ── What the save will produce ────────────────────────────────────── */
    const BACK_FILE_W = 720;
    const outSize = (): [number, number] => {
        if (!st || !st.frame) return [0, 0];
        let w = st.frame.w;
        if (side === "back" && st.source.kind === "file") w = Math.min(w, BACK_FILE_W);
        if (side === "front" && mode === "replace") w = Math.min(w, 2000);
        return [Math.round(w), Math.round((w * 3) / 2)];
    };
    const [outW, outH] = outSize();
    const largest = useMemo(() => largestCardPx(), [phone]);
    const sharp = outW >= largest.device;

    const fileOnlyReplace = side === "front" && !!st && st.source.kind === "file";
    const backBlocked = side === "back" && !fieldsOk;
    const cropBlocked = !fieldsOk;
    const canSave =
        !!data && !!st && !saving && !st.loading && !st.loadError && !backBlocked &&
        (st.source.kind === "default" || !!st.frame) &&
        !(side === "front" && mode === "crop" && (cropBlocked || fileOnlyReplace));

    /* A picture from another site that is kept as a link shows on Stash's
       own cards and on the performer page, but the card grid draws on a
       canvas, which may use it only when that site allows it. Asked once
       the picture is in; the save is still allowed, and the sheet says
       where it will not show. A Replace cuts the picture here instead and
       has its own message when the site says no. */
    const foreignUrl =
        st && !st.loading && !st.loadError && st.source.url && !sameOrigin(st.source.url) &&
        !(side === "front" && mode === "replace")
            ? st.source.url
            : null;
    const [canvasAnswer, setCanvasAnswer] = useState<{ url: string; ok: boolean } | null>(null);
    useEffect(() => {
        if (!foreignUrl) return;
        let live = true;
        canvasAllows(foreignUrl).then((ok) => {
            if (live) setCanvasAnswer({ url: foreignUrl, ok });
        });
        return () => {
            live = false;
        };
    }, [foreignUrl]);
    const notInGrid = !!foreignUrl && !!canvasAnswer && canvasAnswer.url === foreignUrl && !canvasAnswer.ok;

    const finish = (saved: { image: string | null; cf: Record<string, unknown> | null | undefined }) => {
        applySaved(pid, saved);
        announce(pid, saved.cf);
        onClose();
    };

    /* The last word before a save that cuts the performer's own picture:
       the image the server holds now must still be the one on the stage.
       If the performer was saved anywhere else since the sheet opened, a
       Replace would write a crop of the old picture over the new one. */
    const stillCurrent = async (url: string | null) => {
        if (!data || !url || !data.image || !samePicture(url, data.image)) return;
        const now = await imageNow(pid);
        if (!now || relPath(now) !== relPath(url)) {
            throw new Error(
                "this performer was changed somewhere else after this sheet opened, so the picture here may be out of date. Close the sheet and open it again"
            );
        }
    };

    const doSave = async () => {
        if (!data || !st) return;
        setError(null);
        setSaving(true);
        try {
            if (side === "front") {
                if (mode === "replace") {
                    if (!st.frame || !st.source.url) throw new Error("there is no picture to cut");
                    await stillCurrent(st.source.url);
                    const dataUrl = await cut(st.source.url, st.frame, outW, outH, 0.92);
                    finish(await replaceImage(pid, dataUrl));
                } else if (st.source.kind === "current" && st.reset) {
                    finish(await saveFront(pid, null));
                } else {
                    if (!st.frame || !st.source.url) throw new Error("there is no picture to crop");
                    await stillCurrent(st.source.url);
                    const path = st.source.kind === "current" ? null : st.source.url;
                    finish(await saveFront(pid, frontValue(toCrop(st.frame, st.W, st.H), [st.W, st.H], path)));
                }
            } else {
                const prev = readBack(data.cf);
                const k = st.source.kind;
                if (k === "default") {
                    finish(await saveBack(pid, null));
                } else {
                    if (!st.frame || !st.source.url) throw new Error("there is no picture to crop");
                    const extra: Record<string, unknown> =
                        k === "scene" ? { kind: "scene", id: st.source.id } :
                        k === "photo" ? { kind: "image", id: st.source.id } :
                        k === "same" ? { kind: "portrait" } :
                        k === "file" ? { kind: "file" } :
                        k === "link" ? { kind: "url" } : {};
                    if (k === "file") {
                        /* A file is cut here and stored as the cut: the value
                           lives in a custom field, and the whole file would
                           be megabytes where the card shows a few hundred
                           pixels of it. */
                        const dataUrl = await cut(st.source.url, st.frame, outW, outH, 0.85);
                        finish(await saveBack(pid, backValue(dataUrl, [0, 0, 1, 1], [outW, outH], null, extra)));
                    } else {
                        const keep = st.reset ? null : toCrop(st.frame, st.W, st.H);
                        if (keep) await stillCurrent(st.source.url);
                        finish(await saveBack(pid, backValue(st.source.url, keep, keep ? [st.W, st.H] : null, prev, extra)));
                    }
                }
            }
        } catch (err) {
            const why = String((err && (err as Error).message) || err).trim();
            setError("Not saved: " + why + (/[.!?]$/.test(why) ? "" : "."));
            refocus.current = true;
            setSaving(false);
            /* Whatever the server holds now is what the tiles show. */
            load(pid, true);
        }
    };

    const onSave = () => {
        if (!canSave) return;
        if (side === "front" && mode === "replace") setConfirming(true);
        else doSave();
    };

    /* ── Rendering ─────────────────────────────────────────────────────── */
    const name = (data && data.name) || (current(pid) && current(pid)!.name) || "";
    const def = data ? defaultBack(data) : null;

    const sourceIs = (k: Kind, id?: string) => !!st && st.source.kind === k && (id === undefined || st.source.id === id);
    const disabledAll = side === "back" && !fieldsOk;

    const option = (k: Kind, label: string, sub: string | null, src: Source, enabled = true) => (
        <button
            type="button"
            className={"refract-cp-opt" + (sourceIs(k) ? " is-on" : "")}
            aria-pressed={sourceIs(k)}
            disabled={disabledAll || !enabled}
            onClick={() => choose(src)}
        >
            <span className="refract-cp-opt-label">{label}</span>
            {sub ? <span className="refract-cp-opt-sub">{sub}</span> : null}
        </button>
    );

    const sceneCells = data
        ? data.scenes.map((s) => (
              <button
                  key={"s" + s.id}
                  type="button"
                  className={"refract-cp-cell is-scene" + (sourceIs("scene", s.id) ? " is-on" : "")}
                  aria-pressed={sourceIs("scene", s.id)}
                  aria-label={"Scene: " + (s.title || "untitled")}
                  title={s.title || undefined}
                  disabled={disabledAll}
                  onClick={() => choose({ kind: "scene", id: s.id, url: s.url, title: s.title })}
              >
                  <span style={{ backgroundImage: cssUrl(s.url) }} />
              </button>
          ))
        : [];
    const photoCells = data
        ? data.photos.map((p) => (
              <button
                  key={"p" + p.id}
                  type="button"
                  className={"refract-cp-cell is-photo" + (sourceIs("photo", p.id) ? " is-on" : "")}
                  aria-pressed={sourceIs("photo", p.id)}
                  aria-label={"Photo: " + (p.title || "untitled")}
                  title={p.title || undefined}
                  disabled={disabledAll}
                  onClick={() => choose({ kind: "photo", id: p.id, url: p.url, title: p.title })}
              >
                  <span style={{ backgroundImage: cssUrl(p.thumb) }} />
              </button>
          ))
        : [];

    const savedOption =
        st && st.source.kind === "saved"
            ? option("saved", "Your pick", side === "front" ? "Saved for the card" : "Saved for this performer", st.source)
            : null;

    const linkForm = linkOpen ? (
        <form className="refract-cp-link" onSubmit={useLink}>
            <label className="refract-cp-eyebrow" htmlFor="refract-cp-link-input">
                Link to a picture
            </label>
            <div className="refract-cp-link-row">
                <input
                    id="refract-cp-link-input"
                    className="form-control"
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={linkText}
                    autoFocus
                    onChange={(e) => setLinkText(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                    Use
                </button>
            </div>
        </form>
    ) : null;

    const fileLink = (
        <>
            <div className="refract-cp-more">
                <button type="button" className={"btn btn-secondary refract-cp-morebtn" + (sourceIs("file") ? " is-on" : "")} disabled={disabledAll} onClick={() => fileRef.current?.click()}>
                    From a file…
                </button>
                <button
                    type="button"
                    className={"btn btn-secondary refract-cp-morebtn" + (sourceIs("link") ? " is-on" : "")}
                    aria-expanded={linkOpen}
                    disabled={disabledAll}
                    onClick={() => setLinkOpen((v) => !v)}
                >
                    From a link…
                </button>
            </div>
            {linkForm}
        </>
    );

    const pickList = (
        <div className="refract-cp-pick">
            {disabledAll ? <p className="refract-cp-note">{NO_CUSTOM_FIELDS}</p> : null}
            <h3 className="refract-cp-eyebrow">Pick a picture</h3>
            <div className="refract-cp-opts">
                {savedOption}
                {side === "back" ? (
                    <>
                        {option("default", "Your default", def ? def.label + ", set in Settings" : null, { kind: "default", url: def ? def.url : null })}
                        {option("same", "Same as the front", data && !data.hasImage ? "This performer has no image yet" : "Cropped on its own", { kind: "same", url: data ? data.image : null }, !!data && data.hasImage)}
                    </>
                ) : (
                    option(
                        "current",
                        "Current image",
                        data && !data.hasImage ? "This performer has no image yet" : "This performer's image",
                        { kind: "current", url: data && data.hasImage ? data.image : null },
                        !!data && data.hasImage
                    )
                )}
            </div>
            {sceneCells.length ? (
                <>
                    <h3 className="refract-cp-eyebrow">Scenes</h3>
                    <div className="refract-cp-grid is-scenes">{sceneCells}</div>
                </>
            ) : null}
            {photoCells.length ? (
                <>
                    <h3 className="refract-cp-eyebrow">Photos</h3>
                    <div className="refract-cp-grid is-photos">{photoCells}</div>
                </>
            ) : null}
            {fileLink}
        </div>
    );

    const chips = (
        <div className="refract-cp-phonepick">
            {disabledAll ? <p className="refract-cp-note">{NO_CUSTOM_FIELDS}</p> : null}
            <div className="refract-cp-chips" role="group" aria-label="Pick a picture">
                {side === "back" ? (
                    <>
                        <button type="button" className={"refract-cp-chip" + (sourceIs("default") ? " is-on" : "")} aria-pressed={sourceIs("default")} disabled={disabledAll} onClick={() => choose({ kind: "default", url: def ? def.url : null })}>
                            Your default
                        </button>
                        <button type="button" className={"refract-cp-chip" + (sourceIs("same") ? " is-on" : "")} aria-pressed={sourceIs("same")} disabled={disabledAll || !data || !data.hasImage} onClick={() => choose({ kind: "same", url: data ? data.image : null })}>
                            Same as the front
                        </button>
                    </>
                ) : (
                    <button type="button" className={"refract-cp-chip" + (sourceIs("current") ? " is-on" : "")} aria-pressed={sourceIs("current")} disabled={!data || !data.hasImage} onClick={() => choose({ kind: "current", url: data ? data.image : null })}>
                        Current image
                    </button>
                )}
                {st && st.source.kind === "saved" ? (
                    <button type="button" className="refract-cp-chip is-on" aria-pressed="true" disabled={disabledAll}>
                        Your pick
                    </button>
                ) : null}
                <button type="button" className={"refract-cp-chip" + (strip === "scenes" || sourceIs("scene") ? " is-on" : "")} aria-expanded={strip === "scenes"} disabled={disabledAll || !sceneCells.length} onClick={() => setStrip((v) => (v === "scenes" ? null : "scenes"))}>
                    Scenes
                </button>
                <button type="button" className={"refract-cp-chip" + (strip === "photos" || sourceIs("photo") ? " is-on" : "")} aria-expanded={strip === "photos"} disabled={disabledAll || !photoCells.length} onClick={() => setStrip((v) => (v === "photos" ? null : "photos"))}>
                    Photos
                </button>
                <button type="button" className={"refract-cp-chip" + (sourceIs("file") ? " is-on" : "")} disabled={disabledAll} onClick={() => fileRef.current?.click()}>
                    File…
                </button>
                <button type="button" className={"refract-cp-chip" + (linkOpen || sourceIs("link") ? " is-on" : "")} aria-expanded={linkOpen} disabled={disabledAll} onClick={() => setLinkOpen((v) => !v)}>
                    Link…
                </button>
            </div>
            {strip === "scenes" ? <div className="refract-cp-strip is-scenes">{sceneCells}</div> : null}
            {strip === "photos" ? <div className="refract-cp-strip is-photos">{photoCells}</div> : null}
            {linkForm}
        </div>
    );

    const whenYouSave =
        side === "front" ? (
            <fieldset className="refract-cp-when">
                <legend className="refract-cp-eyebrow">When you save</legend>
                <label className={"refract-cp-radio" + (mode === "crop" ? " is-on" : "") + (cropBlocked || fileOnlyReplace ? " is-disabled" : "")}>
                    <input type="radio" name="refract-cp-mode" value="crop" checked={mode === "crop"} disabled={cropBlocked || fileOnlyReplace} onChange={() => setMode("crop")} />
                    <span>
                        <span className="refract-cp-radio-label">Crop the card only</span>
                        <span className="refract-cp-radio-sub">
                            {cropBlocked
                                ? NO_CUSTOM_FIELDS
                                : fileOnlyReplace
                                  ? "A picture from a file can only replace the image: there is nowhere to keep it for the card alone."
                                  : "Stash keeps the whole image. Refract's card uses your crop."}
                        </span>
                    </span>
                </label>
                <label className={"refract-cp-radio" + (mode === "replace" ? " is-on" : "")}>
                    <input type="radio" name="refract-cp-mode" value="replace" checked={mode === "replace"} onChange={() => setMode("replace")} />
                    <span>
                        <span className="refract-cp-radio-label">Replace the image</span>
                        <span className="refract-cp-radio-sub">Stash stores only the cropped picture. The rest of the original is gone.</span>
                    </span>
                </label>
            </fieldset>
        ) : null;

    let status: string | null = null;
    if (loadError && !data) status = "Could not load this performer: " + loadError;
    else if (!data || !st) status = "Loading…";
    else if (st.loadError) status = "This picture could not be shown: " + st.loadError + ".";
    else if (!st.source.url) status = side === "front" ? "This performer has no image yet. Pick a picture for the card." : "There is no picture to show.";
    else if (st.loading) status = "Loading the picture…";

    let sizeText = "";
    if (st && st.W && st.frame) {
        sizeText = locked
            ? `Drawn from a ${st.W} x ${st.H} ${fromWhat(st.source.kind)}, as your default places it`
            : `${outW} x ${outH} px, cut from a ${st.W} x ${st.H} ${fromWhat(st.source.kind)}`;
    }
    const sharpTitle = `The largest card on this screen is drawn ${largest.css} px wide, ${largest.device} device pixels at this screen's ${largest.dpr}x.`;

    const sides = (
        <div className="refract-cp-sides" role="radiogroup" aria-label="Side of the card">
            {(["front", "back"] as Side[]).map((s) => (
                <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={side === s}
                    tabIndex={side === s ? 0 : -1}
                    className={"refract-segmented-btn refract-cp-side" + (side === s ? " is-active" : "")}
                    onClick={() => {
                        setSide(s);
                        setError(null);
                        setLinkOpen(false);
                        setStrip(null);
                    }}
                    onKeyDown={(e) => {
                        if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
                            e.preventDefault();
                            const next: Side = side === "front" ? "back" : "front";
                            setSide(next);
                            setError(null);
                            window.setTimeout(() => {
                                (dialogRef.current?.querySelector('[role="radio"][aria-checked="true"]') as HTMLElement | null)?.focus();
                            }, 0);
                        }
                    }}
                >
                    {s === "front" ? "Front" : "Back"}
                </button>
            ))}
        </div>
    );

    const previewUrl = st && st.source.url ? st.source.url : null;

    return (
        <div
            className={"refract-cp-backdrop" + (phone ? " is-phone" : "")}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !saving) onClose();
            }}
        >
            <div
                className={"refract-cp-sheet" + (phone ? " is-phone" : "")}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
                ref={dialogRef}
                onKeyDown={onKeyDown}
            >
                {phone ? <div className="refract-cp-grab" aria-hidden="true" /> : null}
                <header className="refract-cp-head">
                    <div className="refract-cp-titles">
                        <h2 className="refract-cp-title" id={titleId}>
                            Card pictures
                        </h2>
                        {name ? <span className="refract-cp-name">{name}</span> : null}
                    </div>
                    {phone ? null : sides}
                    <button type="button" className="refract-cp-close" aria-label="Close" onClick={onClose} disabled={saving}>
                        {ICON_CLOSE}
                    </button>
                </header>
                {phone ? sides : null}

                <div className="refract-cp-body">
                    {phone ? null : pickList}
                    <section className="refract-cp-centre" aria-label="Crop">
                        <Stage
                            url={st && !st.loading && !st.loadError ? st.source.url : null}
                            W={st ? st.W : 0}
                            H={st ? st.H : 0}
                            frame={st ? st.frame : null}
                            onFrame={setFrame}
                            zones={zones}
                            locked={locked || disabledAll}
                            status={status}
                            describedBy={helpId}
                        />
                        <div className="refract-cp-controls">
                            <label className="refract-cp-zoom">
                                <span>Zoom</span>
                                <input
                                    type="range"
                                    min={MIN_ZOOM * 100}
                                    max={MAX_ZOOM * 100}
                                    step={1}
                                    value={Math.round(zoom * 100)}
                                    disabled={!st || !st.frame || locked || disabledAll}
                                    onChange={onZoom}
                                    aria-valuetext={Math.round(zoom * 100) + "%"}
                                />
                                <output>{Math.round(zoom * 100)}%</output>
                            </label>
                            <button
                                type="button"
                                className="refract-cp-reset"
                                onClick={reset}
                                disabled={!st || !st.frame || locked || disabledAll || (st.reset && sameFrame(st.frame, anchoredFrame(st.W, st.H, anchor[0], anchor[1])))}
                            >
                                Reset
                            </button>
                        </div>
                        <p className={"refract-cp-help" + (phone ? " is-sr" : "")} id={helpId}>
                            {locked
                                ? "Your default is drawn as it comes. Pick a picture to crop it for this performer."
                                : "Drag the frame to move it, a corner to resize it. It keeps the card's 2:3 shape. Arrow keys nudge it."}
                        </p>
                        {phone ? chips : null}
                        {phone ? whenYouSave : null}
                    </section>
                    {phone ? null : (
                        <aside className="refract-cp-side-col">
                            <h3 className="refract-cp-eyebrow">On the card</h3>
                            <Preview side={side} pid={pid} url={previewUrl} crop={crop} width={240} offscreen={false} onBackZones={setBackZoneList} />
                            <p className="refract-cp-hint">Updates as you move the frame.</p>
                            {whenYouSave}
                        </aside>
                    )}
                    {phone ? <Preview side={side} pid={pid} url={previewUrl} crop={crop} width={240} offscreen onBackZones={setBackZoneList} /> : null}
                </div>

                <footer className="refract-cp-foot">
                    <div className="refract-cp-size">
                        <span>{sizeText}</span>
                        {sizeText && !locked ? (
                            <span className={"refract-cp-badge" + (sharp ? " is-good" : " is-warn")} title={sharpTitle}>
                                {sharp ? "Sharp at every card size" : "Soft on the largest cards"}
                            </span>
                        ) : null}
                    </div>
                    {error ? (
                        <p className="refract-cp-error" role="alert">
                            {error}
                        </p>
                    ) : null}
                    {notInGrid ? (
                        <p className="refract-cp-note refract-cp-gridnote" role="status">
                            This picture will show on the performer page but not in the card grid, because the site it comes from does not allow it.
                        </p>
                    ) : null}
                    <div className="refract-cp-actions">
                        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
                            Cancel
                        </button>
                        <button type="button" className="btn btn-primary" ref={saveRef} onClick={onSave} disabled={!canSave}>
                            {saving ? "Saving…" : side === "front" ? "Save the front" : "Save the back"}
                        </button>
                    </div>
                </footer>

                {confirming ? (
                    <div className="refract-cp-confirm-wrap">
                        <div className="refract-cp-confirm" role="alertdialog" aria-modal="true" aria-labelledby="refract-cp-confirm-title" aria-describedby="refract-cp-confirm-text">
                            <h3 id="refract-cp-confirm-title">Replace this performer's image?</h3>
                            <p id="refract-cp-confirm-text">
                                Stash will keep only the part inside the frame. The rest of the picture is gone for good, and this cannot be undone.
                            </p>
                            <div className="refract-cp-actions">
                                <button type="button" className="btn btn-secondary" autoFocus onClick={() => setConfirming(false)}>
                                    Keep the original
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-danger"
                                    onClick={() => {
                                        setConfirming(false);
                                        doSave();
                                    }}
                                >
                                    Replace the image
                                </button>
                            </div>
                        </div>
                    </div>
                ) : null}
                <input ref={fileRef} type="file" accept="image/*" className="refract-cp-file" tabIndex={-1} aria-hidden="true" onChange={pickFile} />
            </div>
        </div>
    );
};

