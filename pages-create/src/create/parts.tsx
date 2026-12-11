import React, { useEffect, useRef } from "react";
import { sizedPicture } from "../../../grid/src/svgSize";
import { stashComponent } from "../plugin-api";
import type { LocalPerformer } from "./data";

/*
   Stash's own PerformerCard, fed a synthetic performer, so the card on the
   stage is the card the list will draw, in whichever card style the author
   has on (the theme decorates it the way it decorates every card).

   It is made inert. The card is a picture of the outcome, not a control:
   its links point at `/performers/<id>` for an id that does not exist yet,
   and its favourite heart would send a performerUpdate for that id. The
   `inert` attribute takes the whole subtree out of hit testing and out of
   the tab order, so nothing inside it can be reached by a pointer or a
   key. Where the card is also a choice (a search result), a button of our
   own sits over it and carries the name.

   React 17 does not know `inert`, so it is set on the node from an effect.

   `strip` is the draft's values for the theme's stat strip (model.ts
   statStrip, possibly empty). Its presence is what tells the theme this
   card is a performer being created: the theme then draws the pills the
   form can fill and that have a value, instead of the author's list slots
   (Rating, O count and Scenes can only be dashes on a performer not yet
   saved). The preview passes the form's values; each search result passes
   its scraped record's, so the results show the age, height, career,
   measurements and weight that tell two candidates apart. `fit="row"`
   (the search results) keeps their strip to one row, dropping from the
   end what does not fit; the preview wraps to two rows instead.

   `editStats` is the Edit page's: the same record values, for a performer
   that exists. The theme then draws the author's list slots as on any list
   card (rating, O count, scenes and the rest are real), and fills the pills
   it would ask the server for (height, career, measurements, weight) from
   these instead, so they follow the sheet.
*/
export const LiveCard: React.FC<{
    performer: Record<string, unknown>;
    width: number;
    cardKey: string;
    strip?: string;
    editStats?: string;
    fit?: "row";
}> = ({ performer, width, cardKey, strip, editStats, fit }) => {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.setAttribute("inert", "");
    }, []);
    const PerformerCard = stashComponent<{ performer: unknown; cardWidth?: number }>("PerformerCard");
    return (
        <div
            className="roc-card"
            ref={ref}
            aria-hidden="true"
            style={{ width }}
            data-refract-draft-stats={strip}
            data-refract-edit-stats={editStats}
            data-refract-draft-fit={fit}
        >
            {PerformerCard ? (
                <PerformerCard key={cardKey} performer={performer} cardWidth={width} />
            ) : (
                <div className="roc-card-fallback">{String(performer.name || "")}</div>
            )}
        </div>
    );
};

export function pronoun(gender: string | null | undefined): string {
    if (gender === "FEMALE" || gender === "TRANSGENDER_FEMALE") return "her";
    if (gender === "MALE" || gender === "TRANSGENDER_MALE") return "his";
    return "their";
}

function sameName(a: string | null | undefined, b: string | null | undefined): boolean {
    return (a || "").trim().toLowerCase() === (b || "").trim().toLowerCase();
}

/*
   "Already in your library", as a plate rather than a card: a local
   performer is not something to take, it is a fact about the name. The
   plate says how it matched, because the two matches mean different
   things to Stash: a performer with the same name and no disambiguation
   cannot be saved twice (pkg/performer/validate.go), while an alias match
   saves fine under a different name.
*/
export const LibraryPlate: React.FC<{
    name: string;
    disambiguation?: string;
    list: LocalPerformer[];
    count: number;
    onDifferent?: () => void;
    open: (id: string) => void;
}> = ({ name, disambiguation, list, count, onDifferent, open }) => {
    if (!list.length) return null;
    const exact = list.find((p) => sameName(p.name, name));
    const first = exact || list[0];
    const scenes = first.scene_count || 0;
    const more = count - 1;
    const label = first.name + (first.disambiguation ? " (" + first.disambiguation + ")" : "");
    const clash =
        !!exact && sameName(exact.disambiguation || "", disambiguation || "");
    const openLink = (
        <a
            className="roc-link"
            href={"/performers/" + first.id}
            onClick={(e) => {
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                open(first.id);
            }}
        >
            Open {pronoun(first.gender)} page
        </a>
    );
    return (
        <div className={"roc-plate is-library" + (clash ? " is-clash" : "")} role="status">
            <p className="roc-plate-line">
                {exact ? (
                    <>
                        {clash ? label + " is already in your library" : "There is another " + label + " in your library"}
                        {", " + scenes + (scenes === 1 ? " scene." : " scenes.")}
                    </>
                ) : (
                    <>
                        {name.trim()} is an alias of {label} in your library, {scenes}
                        {scenes === 1 ? " scene." : " scenes."}
                    </>
                )}
            </p>
            <p className="roc-plate-actions">
                {openLink}
                {clash && onDifferent ? (
                    <button type="button" className="roc-link" onClick={onDifferent}>
                        This is a different {first.name}
                    </button>
                ) : null}
                {more > 0 ? <span className="roc-quiet">{more} more with this name</span> : null}
            </p>
            {clash ? (
                <p className="roc-plate-note">
                    Stash saves a second performer with the same name only when it has a disambiguation.
                </p>
            ) : !exact ? (
                <p className="roc-plate-note">Matched by alias. A different name saves as it is.</p>
            ) : null}
        </div>
    );
};

export const Chevron: React.FC = () => (
    <svg className="roc-chev" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
        <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export const PlusGlyph: React.FC = () => (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
);

export const CrossGlyph: React.FC = () => (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
);

/* ---------- the room takes her colour ---------- */

/* The Mint's ambient wash: the chosen picture averaged on a 12 x 12 canvas,
   its saturation and lightness held inside a band so a pale or vivid photo
   cannot stain the page, painted as a 22 percent radial behind the card.
   Two layers crossfade (300ms) so choosing among fifteen faces is a drift,
   not fifteen jumps. A picture from a host that refuses CORS taints the
   canvas; the read throws and the wash simply stays as it was. The CSS
   turns it off in lite and drops the fade under reduced motion. */
function sampleColour(src: string): Promise<string | null> {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.decoding = "async";
        /* An SVG with only a viewBox is averaged from a sized copy, or
           Firefox averages it squeezed: grid/src/svgSize.ts. */
        img.onload = () => sizedPicture(img, src, (pic) => {
            try {
                const c = document.createElement("canvas");
                c.width = 12;
                c.height = 12;
                const x = c.getContext("2d");
                if (!x) return resolve(null);
                x.drawImage(pic, 0, 0, 12, 12);
                const d = x.getImageData(0, 0, 12, 12).data;
                let r = 0;
                let g = 0;
                let b = 0;
                const n = d.length / 4;
                for (let i = 0; i < d.length; i += 4) {
                    r += d[i];
                    g += d[i + 1];
                    b += d[i + 2];
                }
                resolve(capped(r / n, g / n, b / n));
            } catch {
                resolve(null);
            }
        });
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

function capped(r: number, g: number, b: number): string {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    let l = (max + min) / 2;
    if (max !== min) {
        const dd = max - min;
        s = l > 0.5 ? dd / (2 - max - min) : dd / (max + min);
        if (max === r) h = (g - b) / dd + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / dd + 2;
        else h = (r - g) / dd + 4;
        h /= 6;
    }
    s = Math.min(s, 0.6);
    l = Math.min(Math.max(l, 0.35), 0.5);
    const hue = (p: number, q: number, t: number) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
    };
    let R = l;
    let G = l;
    let B = l;
    if (s) {
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        R = hue(p, q, h + 1 / 3);
        G = hue(p, q, h);
        B = hue(p, q, h - 1 / 3);
    }
    return Math.round(R * 255) + "," + Math.round(G * 255) + "," + Math.round(B * 255);
}

export const Ambient: React.FC<{ src: string | null }> = ({ src }) => {
    const [layers, setLayers] = React.useState<[string | null, string | null]>([null, null]);
    const [top, setTop] = React.useState(0);
    const topRef = useRef(0);
    topRef.current = top;
    useEffect(() => {
        let live = true;
        if (!src) return undefined;
        sampleColour(src).then((c) => {
            if (!live || !c) return;
            const next = 1 - topRef.current;
            setLayers((l) => {
                const n: [string | null, string | null] = [l[0], l[1]];
                n[next] = c;
                return n;
            });
            setTop(next);
        });
        return () => {
            live = false;
        };
    }, [src]);
    return (
        <div className="roc-ambient" aria-hidden="true">
            {layers.map((c, i) => (
                <i
                    key={i}
                    className={i === top && c ? "is-on" : ""}
                    data-colour={c || ""}
                    style={c ? ({ ["--roc-amb" as string]: c } as React.CSSProperties) : undefined}
                />
            ))}
        </div>
    );
};
