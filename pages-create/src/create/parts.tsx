import React, { useEffect, useRef } from "react";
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
*/
export const LiveCard: React.FC<{
    performer: Record<string, unknown>;
    width: number;
    cardKey: string;
}> = ({ performer, width, cardKey }) => {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.setAttribute("inert", "");
    }, []);
    const PerformerCard = stashComponent<{ performer: unknown; cardWidth?: number }>("PerformerCard");
    return (
        <div className="roc-card" ref={ref} aria-hidden="true" style={{ width }}>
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
        <div className={"roc-plate" + (clash ? " is-clash" : "")} role="status">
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
