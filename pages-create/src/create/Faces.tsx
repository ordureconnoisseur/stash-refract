import React, { useRef, useState } from "react";
import { fileToDataURL } from "./data";
import { CrossGlyph, PlusGlyph } from "./parts";

/*
   The faces: every image the record carries, plus any the author adds,
   and the one that will be stored, ringed. This is the heart of the page.
   Stash's own flow writes the record's FIRST image into its form the
   moment a record is picked, and choosing another meant scraping again
   from the new performer's page. Here the choice is made before anything
   is saved, and the image sent with performerCreate is the ringed one.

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

    const recordCount = frames.filter((f) => f.origin === "record").length;
    const current = chosen >= 0 ? frames[chosen] : null;

    let caption: string;
    if (!current) caption = frames.length ? "No image. Stash gives the performer its default picture." : "No image yet. Add one, or Stash gives the performer its default picture.";
    else if (current.origin === "record") caption = chosen + 1 + " of " + recordCount + " from " + sourceName;
    else if (current.origin === "file") caption = "Your file";
    else caption = "Your link";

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

    return (
        <div className="roc-faces">
            <div className="roc-faces-row" role="group" aria-label="Choose the image to store">
                {frames.map((f, i) => (
                    <button
                        key={i + f.src.slice(0, 80)}
                        type="button"
                        className={"roc-face" + (i === chosen ? " is-chosen" : "") + (broken[f.src] ? " is-broken" : "")}
                        aria-pressed={i === chosen}
                        aria-label={
                            (f.origin === "record" ? "Image " + (i + 1) + " of " + recordCount : f.origin === "file" ? "Your file" : "Your link") +
                            (broken[f.src] ? ", did not load" : "")
                        }
                        style={{ width: size.w, height: size.h }}
                        onClick={() => choose(i)}
                    >
                        <img src={f.src} alt="" loading="lazy" onError={() => markBroken(f.src)} />
                        {broken[f.src] ? <span className="roc-face-broken">Did not load</span> : null}
                    </button>
                ))}
                {frames.length ? (
                    <button
                        type="button"
                        className={"roc-face is-none" + (chosen < 0 ? " is-chosen" : "")}
                        aria-pressed={chosen < 0}
                        aria-label="No image"
                        style={{ width: size.w, height: size.h }}
                        onClick={() => choose(-1)}
                    >
                        <CrossGlyph />
                    </button>
                ) : null}
                <button
                    type="button"
                    className={"roc-face is-add" + (adding ? " is-open" : "")}
                    aria-expanded={adding}
                    aria-controls="roc-add-image"
                    aria-label="Add an image from a link or a file"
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
                <span className="roc-faces-which">{caption}</span>
                {current && broken[current.src] ? (
                    <span className="roc-warn"> This image did not load here, so Stash may not be able to fetch it either.</span>
                ) : null}
                <span className="roc-quiet"> You can also paste an image.</span>
            </p>
            {adding ? (
                <div className="roc-add" id="roc-add-image">
                    <label className="roc-sr" htmlFor="roc-add-url">
                        Image link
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
                                } else if (e.key === "Escape") {
                                    e.preventDefault();
                                    setAdding(false);
                                }
                            }}
                        />
                        <button type="button" className="roc-btn" onClick={onUrl}>
                            Use link
                        </button>
                    </div>
                    <div className="roc-add-row">
                        <button type="button" className="roc-btn" onClick={() => fileInput.current && fileInput.current.click()}>
                            Choose a file
                        </button>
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
        </div>
    );
};
