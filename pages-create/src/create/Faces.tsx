import React, { useEffect, useRef, useState } from "react";
import { fileToDataURL } from "./data";
import { PlusGlyph } from "./parts";

/*
   The faces: every image the record carries, plus any the author adds,
   in one strip under the card, and the one that will be stored ringed and
   checked. This is the heart of the page. Stash's own flow writes the
   record's FIRST image into its form the moment a record is picked, and
   choosing another meant scraping again from the new performer's page.
   Here the choice is made before anything is saved, and the image sent
   with performerCreate is the ringed one.

   The strip is one row at every width (the Mint's 58px frames, "one row"):
   as wide as the stage, centred while the frames fit, and scrolling
   sideways when they do not, with the edge that hides more frames faded so
   the overflow reads as "more this way" rather than a cut. Popular
   performers carry 17, 31 and more pictures; a wrapped strip left one frame
   and the "+" orphaned on a second row (review-create F3). The "+" sits
   outside the scroller, so adding a picture never needs a scroll to the
   end of 31 frames. "No picture" is a worded choice
   in the caption rather than a frame with a cross on it, and "+" opens a
   small panel ABOVE the strip, so adding a link or a file never happens
   below the fold.

   A record image is sent as its URL (Stash's server fetches it on create,
   which is what Stash's own flow does with the first one). A link the
   author pastes is sent the same way. A file, or an image pasted from the
   clipboard, is read to a data URL, exactly as Stash's ImageInput does.
*/

export interface Frame {
    src: string;
    origin: "record" | "link" | "file";
}

export const Faces: React.FC<{
    frames: Frame[];
    chosen: number;
    choose: (i: number) => void;
    add: (f: Frame) => void;
    sourceName: string;
    broken: Record<string, boolean>;
    markBroken: (src: string) => void;
    narrow: boolean;
}> = ({ frames, chosen, choose, add, sourceName, broken, markBroken, narrow }) => {
    const [adding, setAdding] = useState(false);
    const [url, setUrl] = useState("");
    const [err, setErr] = useState<string | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const urlInput = useRef<HTMLInputElement>(null);
    const wrap = useRef<HTMLDivElement>(null);
    const plus = useRef<HTMLButtonElement>(null);
    const row = useRef<HTMLDivElement>(null);
    const [edges, setEdges] = useState({ start: false, end: false });
    /* Pictures that have arrived. Until then a frame says it is on its way
       (6.22: resolving is its own state, not a dark tile that reads as
       broken); a picture that fails says "Did not load". StashDB pictures
       can take several seconds each on a cold cache. */
    const [loaded, setLoaded] = useState<Record<string, boolean>>({});

    /* A load event is not always seen (a picture already in the memory
       cache can finish before the frame listens), so the frames are also
       read directly: complete with pixels is loaded. Re-read while any
       frame is still waiting, then stop. */
    const waiting = frames.some((f) => !loaded[f.src] && !broken[f.src]);
    useEffect(() => {
        if (!waiting) return undefined;
        const read = () => {
            const r = row.current;
            if (!r) return;
            const done: Record<string, boolean> = {};
            r.querySelectorAll("img").forEach((im) => {
                const src = im.getAttribute("src") || "";
                if (src && im.complete && im.naturalWidth > 0) done[src] = true;
            });
            setLoaded((l) => {
                const add = Object.keys(done).filter((k) => !l[k]);
                if (!add.length) return l;
                const n = { ...l };
                add.forEach((k) => (n[k] = true));
                return n;
            });
        };
        read();
        const t = window.setInterval(read, 700);
        return () => window.clearInterval(t);
    }, [waiting, frames, broken]);

    /* Which edges hide frames: each one fades. Read on scroll and on any
       change of the row's size (a resize, a frame added). */
    useEffect(() => {
        const r = row.current;
        if (!r) return undefined;
        const read = () => {
            const max = r.scrollWidth - r.clientWidth;
            const start = max > 1 && r.scrollLeft > 1;
            const end = max > 1 && r.scrollLeft < max - 1;
            setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
        };
        read();
        r.addEventListener("scroll", read, { passive: true });
        const RO = (window as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
        const ro = RO ? new RO(read) : null;
        if (ro) ro.observe(r);
        window.addEventListener("resize", read);
        return () => {
            r.removeEventListener("scroll", read);
            if (ro) ro.disconnect();
            window.removeEventListener("resize", read);
        };
    }, [frames.length]);

    /* Where the strip scrolls sideways, keep the chosen frame in view. Only
       the row's own scrollLeft moves; the page does not. */
    useEffect(() => {
        const r = row.current;
        if (!r || r.scrollWidth <= r.clientWidth) return;
        const el = r.querySelector(".roc-face.is-chosen") as HTMLElement | null;
        if (!el) return;
        const left = el.getBoundingClientRect().left - r.getBoundingClientRect().left + r.scrollLeft;
        if (left < r.scrollLeft || left + el.offsetWidth > r.scrollLeft + r.clientWidth) {
            r.scrollLeft = Math.max(0, left - (r.clientWidth - el.offsetWidth) / 2);
        }
    }, [chosen, frames.length]);

    const recordCount = frames.filter((f) => f.origin === "record").length;
    const current = chosen >= 0 ? frames[chosen] : null;

    /* The panel closes on a click outside it and on Escape, and hands focus
       back to the "+" it came from. */
    useEffect(() => {
        if (!adding) return undefined;
        const onDown = (e: MouseEvent) => {
            if (wrap.current && !wrap.current.contains(e.target as Node)) setAdding(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            e.stopPropagation();
            setAdding(false);
            if (plus.current) plus.current.focus();
        };
        document.addEventListener("mousedown", onDown, true);
        document.addEventListener("keydown", onKey, true);
        return () => {
            document.removeEventListener("mousedown", onDown, true);
            document.removeEventListener("keydown", onKey, true);
        };
    }, [adding]);

    const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.currentTarget.files && e.currentTarget.files[0];
        e.currentTarget.value = "";
        if (!f) return;
        if (!/^image\//.test(f.type)) {
            setErr("That file is not an image.");
            return;
        }
        try {
            const data = await fileToDataURL(f);
            setErr(null);
            add({ src: data, origin: "file" });
            setAdding(false);
        } catch (x) {
            setErr((x as Error).message);
        }
    };

    const onUrl = () => {
        const v = url.trim();
        if (!/^https?:\/\/\S+$/i.test(v) && !/^data:image\//.test(v)) {
            setErr("Paste a link that starts with http:// or https://.");
            if (urlInput.current) urlInput.current.focus();
            return;
        }
        setErr(null);
        add({ src: v, origin: "link" });
        setUrl("");
        setAdding(false);
    };

    const size = narrow ? { w: 48, h: 72 } : { w: 58, h: 87 };

    let which: React.ReactNode;
    if (!current) {
        which = <span className="roc-faces-which">No picture. Stash gives the performer its default one.</span>;
    } else if (current.origin === "record") {
        which = (
            <span className="roc-faces-which">
                Picture {chosen + 1} of {recordCount}
                <span className="roc-muted">, from {sourceName}.</span>
            </span>
        );
    } else {
        which = <span className="roc-faces-which">{current.origin === "file" ? "Your file." : "Your link."}</span>;
    }

    return (
        <div className="roc-faces" ref={wrap}>
            {adding ? (
                <div className="roc-add" id="roc-add-image" role="group" aria-label="Add a picture">
                    <label className="roc-add-label" htmlFor="roc-add-url">
                        From a link
                    </label>
                    <div className="roc-add-row">
                        <input
                            id="roc-add-url"
                            ref={urlInput}
                            className="form-control"
                            type="url"
                            placeholder="https://"
                            value={url}
                            onChange={(e) => setUrl(e.currentTarget.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    onUrl();
                                }
                            }}
                        />
                        <button type="button" className="roc-btn" onClick={onUrl}>
                            Use link
                        </button>
                    </div>
                    <div className="roc-add-row is-file">
                        <button type="button" className="roc-btn" onClick={() => fileInput.current && fileInput.current.click()}>
                            Choose a file
                        </button>
                        <span className="roc-muted">or paste an image anywhere on the page</span>
                        <input
                            ref={fileInput}
                            className="roc-file"
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,.gif"
                            tabIndex={-1}
                            aria-hidden="true"
                            onChange={onFile}
                        />
                    </div>
                    {err ? (
                        <p className="roc-field-err" role="alert">
                            {err}
                        </p>
                    ) : null}
                </div>
            ) : null}

            <div className="roc-faces-strip">
                <div
                    className={"roc-faces-row" + (edges.start ? " fade-start" : "") + (edges.end ? " fade-end" : "")}
                    ref={row}
                    role="group"
                    aria-label="Choose the picture to store"
                >
                    {frames.map((f, i) => (
                        <button
                            key={i + f.src.slice(0, 80)}
                            type="button"
                            className={
                                "roc-face" +
                                (i === chosen ? " is-chosen" : "") +
                                (broken[f.src] ? " is-broken" : loaded[f.src] ? "" : " is-loading")
                            }
                            aria-busy={!broken[f.src] && !loaded[f.src]}
                            aria-pressed={i === chosen}
                            aria-label={
                                (f.origin === "record" ? "Picture " + (i + 1) + " of " + recordCount : f.origin === "file" ? "Your file" : "Your link") +
                                (broken[f.src] ? ", did not load" : "")
                            }
                            style={{ width: size.w, height: size.h }}
                            onClick={() => choose(i)}
                        >
                            <img
                                src={f.src}
                                alt=""
                                loading="lazy"
                                onLoad={() => setLoaded((l) => (l[f.src] ? l : { ...l, [f.src]: true }))}
                                onError={() => markBroken(f.src)}
                            />
                            {broken[f.src] ? <span className="roc-face-broken">Did not load</span> : null}
                        </button>
                    ))}
                </div>
                <button
                    ref={plus}
                    type="button"
                    className={"roc-face is-add" + (adding ? " is-open" : "")}
                    aria-expanded={adding}
                    aria-controls="roc-add-image"
                    aria-label="Add a picture from a link or a file"
                    title="Add a picture from a link or a file"
                    style={{ width: size.w, height: size.h }}
                    onClick={() => {
                        setAdding(!adding);
                        setErr(null);
                        window.setTimeout(() => {
                            if (urlInput.current) urlInput.current.focus();
                        }, 0);
                    }}
                >
                    <PlusGlyph />
                </button>
            </div>

            <p className="roc-faces-cap" aria-live="polite">
                {which}
                {current && broken[current.src] ? (
                    <span className="roc-warn"> It did not load here, so Stash may not be able to fetch it either.</span>
                ) : null}
                {current ? (
                    <button type="button" className="roc-link is-quiet roc-faces-none" onClick={() => choose(-1)}>
                        Use no picture
                    </button>
                ) : null}
            </p>
        </div>
    );
};
