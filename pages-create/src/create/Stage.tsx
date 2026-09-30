import React, { useEffect, useRef, useState } from "react";
import type { Dupes } from "./data";
import { birthYear, countryName, draftFromScraped, cardPerformer, plural } from "./model";
import type { Scraped, Source } from "./model";
import { Chevron, LibraryPlate, LiveCard } from "./parts";

/*
   The stage: one field, the answer as the cards the records would become,
   and the library's answer as a plate under the field.

   Searching holds the last answer at reduced opacity rather than blanking
   it to a spinner (6.22: resolving holds the slot). Nothing here commits:
   picking a card composes it, and "Back to search" from the composed stage
   comes straight back to the same answer with the same card ringed.
*/

export type SearchState =
    | { status: "idle" }
    | { status: "loading"; q: string; results: Scraped[]; source: Source | null }
    | { status: "done"; q: string; results: Scraped[]; source: Source | null }
    | { status: "error"; q: string; results: Scraped[]; source: Source | null; error: string };

export interface StageProps {
    query: string;
    setQuery: (q: string) => void;
    searchNow: () => void;
    search: SearchState;
    source: Source | null;
    boxes: Source[];
    scrapers: Source[];
    sourcesError: string | null;
    sourcesReady: boolean;
    chooseSource: (s: Source) => void;
    reloadScrapers: () => void;
    reloading: boolean;
    dupes: Dupes;
    pick: (index: number) => void;
    reading: number | null;
    readError: string | null;
    lastPicked: number | null;
    byHand: () => void;
    useStashForm: () => void;
    /* The name "Use Stash's form" carries (the typed text, unless it is a link). */
    typedName: string;
    openPerformer: (id: string) => void;
    narrow: boolean;
}

function sourceLabel(s: Source | null): string {
    return s ? s.name : "";
}

function statusLine(p: StageProps): string {
    const { search, query, source } = p;
    const src = search.status !== "idle" && search.source ? search.source : source;
    if (!query.trim()) return "";
    if (search.status === "loading") return "Searching " + (src ? src.name : "");
    if (search.status === "done") {
        if (src && src.kind === "link") return search.results.length ? "Read from the link" : "";
        return search.results.length ? plural(search.results.length, "result", "results") + " on " + sourceLabel(src) : "";
    }
    return "";
}

const SourceMenu: React.FC<{
    source: Source | null;
    boxes: Source[];
    scrapers: Source[];
    choose: (s: Source) => void;
    reload: () => void;
    reloading: boolean;
}> = ({ source, boxes, scrapers, choose, reload, reloading }) => {
    const [open, setOpen] = useState(false);
    const wrap = useRef<HTMLDivElement>(null);
    const btn = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e: MouseEvent) => {
            if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.stopPropagation();
                setOpen(false);
                if (btn.current) btn.current.focus();
            }
        };
        document.addEventListener("mousedown", onDown, true);
        document.addEventListener("keydown", onKey, true);
        const first = wrap.current && (wrap.current.querySelector(".roc-menu [aria-checked='true'], .roc-menu button") as HTMLElement | null);
        if (first) first.focus();
        return () => {
            document.removeEventListener("mousedown", onDown, true);
            document.removeEventListener("keydown", onKey, true);
        };
    }, [open]);
    const items = boxes.concat(scrapers);
    const onMenuKey = (e: React.KeyboardEvent) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const all = Array.prototype.slice.call(
            (wrap.current as HTMLElement).querySelectorAll(".roc-menu button")
        ) as HTMLElement[];
        const i = all.indexOf(document.activeElement as HTMLElement);
        const n = e.key === "ArrowDown" ? (i + 1) % all.length : (i - 1 + all.length) % all.length;
        all[n].focus();
    };
    return (
        <div className="roc-source" ref={wrap}>
            <button
                ref={btn}
                type="button"
                className="roc-source-btn"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={"Search " + sourceLabel(source) + ". Choose where to search"}
                onClick={() => setOpen(!open)}
            >
                <span>{sourceLabel(source) || "No source"}</span>
                <Chevron />
            </button>
            {open ? (
                <div className="roc-menu" role="menu" onKeyDown={onMenuKey}>
                    {boxes.length ? <div className="roc-menu-head">Stash-boxes</div> : null}
                    {boxes.map((s) => (
                        <button
                            key={"b" + (s as { endpoint: string }).endpoint}
                            type="button"
                            role="menuitemradio"
                            aria-checked={source === s}
                            className="roc-menu-item"
                            onClick={() => {
                                setOpen(false);
                                choose(s);
                            }}
                        >
                            {s.name}
                        </button>
                    ))}
                    {scrapers.length ? <div className="roc-menu-head">Scrapers</div> : null}
                    {scrapers.map((s) => (
                        <button
                            key={"s" + (s as { id: string }).id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={source === s}
                            className="roc-menu-item"
                            onClick={() => {
                                setOpen(false);
                                choose(s);
                            }}
                        >
                            {s.name}
                        </button>
                    ))}
                    {items.length ? <div className="roc-menu-rule" role="separator" /> : null}
                    <button type="button" role="menuitem" className="roc-menu-item is-quiet" onClick={reload} disabled={reloading}>
                        {reloading ? "Reloading scrapers" : "Reload scrapers"}
                    </button>
                </div>
            ) : null}
        </div>
    );
};

const Candidate: React.FC<{
    rec: Scraped;
    source: Source | null;
    index: number;
    total: number;
    width: number;
    fan: boolean;
    ringed: boolean;
    reading: boolean;
    tabbable: boolean;
    pick: (i: number) => void;
    onKey: (e: React.KeyboardEvent, i: number) => void;
}> = ({ rec, source, index, total, width, fan, ringed, reading, tabbable, pick, onKey }) => {
    const { draft } = draftFromScraped(rec, source);
    const images = (rec.images || []).filter(Boolean);
    const img = images[0] || null;
    const year = birthYear(rec.birthdate);
    const country = countryName(rec.country);
    const aliases = draft.alias_list.length;
    const facts = [year ? "b. " + year : "", country].filter(Boolean).join(", ");
    const counts = [
        images.length ? plural(images.length, "image", "images") : "no image",
        aliases ? plural(aliases, "alias", "aliases") : "",
    ]
        .filter(Boolean)
        .join(", ");
    const label =
        (rec.name || "Unnamed") +
        (rec.disambiguation ? " (" + rec.disambiguation + ")" : "") +
        (facts ? ", " + facts : "") +
        ", " +
        counts;
    const mid = (total - 1) / 2;
    const style: React.CSSProperties = fan
        ? ({ ["--roc-tilt" as string]: total > 1 ? ((index - mid) * 8) / (total - 1) + "deg" : "0deg", ["--roc-lift" as string]: total > 1 ? Math.abs(index - mid) * (20 / Math.max(1, total - 1)) + "px" : "0px" } as React.CSSProperties)
        : {};
    return (
        <li className={"roc-cand" + (ringed ? " is-ringed" : "") + (reading ? " is-reading" : "")} style={style}>
            <div className="roc-cand-frame">
                <LiveCard performer={cardPerformer(draft, img, "new-" + index)} width={width} cardKey={(img || "") + index} />
                <button
                    type="button"
                    className="roc-cand-hit"
                    tabIndex={tabbable ? 0 : -1}
                    data-index={index}
                    aria-label={"Use " + label}
                    onClick={() => pick(index)}
                    onKeyDown={(e) => onKey(e, index)}
                    disabled={reading}
                />
                {reading ? <span className="roc-cand-reading">Reading {source ? source.name : ""}</span> : null}
            </div>
            <div className="roc-cand-cap">
                {rec.disambiguation ? <span className="roc-cand-dis">{rec.disambiguation}</span> : null}
                {facts ? <span>{facts}</span> : null}
                <span className="roc-quiet">{counts}</span>
            </div>
        </li>
    );
};

export const Stage: React.FC<StageProps> = (p) => {
    const field = useRef<HTMLInputElement>(null);
    const list = useRef<HTMLUListElement>(null);
    const [focusIdx, setFocusIdx] = useState(0);

    useEffect(() => {
        /* Focus the field on arrival, except on a touch screen, where
           focusing opens the keyboard over the answer. */
        const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
        if (!coarse && field.current) field.current.focus();
    }, []);

    const results = p.search.status === "idle" ? [] : p.search.results;
    const shownSource = p.search.status === "idle" ? p.source : p.search.source;
    const loading = p.search.status === "loading";
    const zero = p.search.status === "done" && !results.length && !!p.query.trim();
    const failed = p.search.status === "error";
    const fan = !p.narrow && results.length > 0 && results.length <= 5;
    const width = p.narrow ? Math.floor((Math.min(window.innerWidth, 600) - 32 - 18) / 2) : 200;

    useEffect(() => {
        setFocusIdx(p.lastPicked !== null && p.lastPicked < results.length ? p.lastPicked : 0);
    }, [results, p.lastPicked]);

    const focusCandidate = (i: number) => {
        const el = list.current && (list.current.querySelector('.roc-cand-hit[data-index="' + i + '"]') as HTMLElement | null);
        setFocusIdx(i);
        if (el) el.focus();
    };

    const onCandKey = (e: React.KeyboardEvent, i: number) => {
        const n = results.length;
        let next = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % n;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + n) % n;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = n - 1;
        else if (e.key === "Escape") {
            e.preventDefault();
            if (field.current) field.current.focus();
            return;
        }
        if (next >= 0) {
            e.preventDefault();
            focusCandidate(next);
        }
    };

    const onFieldKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            e.preventDefault();
            p.searchNow();
        } else if (e.key === "ArrowDown" && results.length) {
            e.preventDefault();
            focusCandidate(focusIdx);
        }
    };

    const status = statusLine(p);
    const srcName = shownSource ? shownSource.name : "";
    const noSources = p.sourcesReady && !p.boxes.length && !p.scrapers.length;
    const typed = p.query.trim();

    return (
        <section className={"roc-stage" + (results.length || zero || failed ? " has-answer" : "")} aria-label="Find a performer">
            <div className="roc-field-wrap">
                <label className="roc-sr" htmlFor="roc-q">
                    Performer name or link
                </label>
                <div className={"roc-field" + (loading ? " is-loading" : "")}>
                    <input
                        id="roc-q"
                        ref={field}
                        className="roc-field-input"
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="Performer name or link"
                        value={p.query}
                        onChange={(e) => p.setQuery(e.currentTarget.value)}
                        onKeyDown={onFieldKey}
                        aria-describedby="roc-status"
                    />
                    {p.boxes.length || p.scrapers.length ? (
                        <SourceMenu
                            source={p.source}
                            boxes={p.boxes}
                            scrapers={p.scrapers}
                            choose={p.chooseSource}
                            reload={p.reloadScrapers}
                            reloading={p.reloading}
                        />
                    ) : null}
                </div>
                <p id="roc-status" className="roc-status" aria-live="polite">
                    {status ||
                        (!typed
                            ? noSources
                                ? ""
                                : "Searches " + (srcName || "your sources") + " and your library as you type. Paste a link to read it with a scraper."
                            : "")}
                </p>
            </div>

            {noSources ? (
                <div className="roc-plate is-empty" role="status">
                    <p className="roc-plate-line">No stash-box or performer scraper is set up.</p>
                    <p className="roc-plate-note">
                        Add a stash-box under Settings, Metadata providers, or fill the performer in by hand.
                    </p>
                    <p className="roc-plate-actions">
                        <button type="button" className="roc-btn is-primary" onClick={p.byHand}>
                            Fill in by hand
                        </button>
                    </p>
                </div>
            ) : null}
            {p.sourcesError ? (
                <div className="roc-plate is-error" role="alert">
                    <p className="roc-plate-line">Your stash-boxes and scrapers could not be listed.</p>
                    <p className="roc-plate-note">{p.sourcesError}</p>
                </div>
            ) : null}

            <LibraryPlate name={typed} list={p.dupes.list} count={p.dupes.count} open={p.openPerformer} />

            {failed ? (
                <div className="roc-plate is-error" role="alert">
                    <p className="roc-plate-line">{srcName || "The source"} did not answer.</p>
                    <p className="roc-plate-note">
                        {(p.search as { error: string }).error}. Try again, or fill the performer in by hand.
                    </p>
                    <p className="roc-plate-actions">
                        <button type="button" className="roc-btn is-primary" onClick={p.searchNow}>
                            Try again
                        </button>
                        <button type="button" className="roc-btn" onClick={p.byHand}>
                            Fill in by hand
                        </button>
                    </p>
                </div>
            ) : null}

            {zero ? (
                <div className="roc-plate is-empty" role="status">
                    <p className="roc-plate-line">
                        {shownSource && shownSource.kind === "link"
                            ? "No scraper could read that link."
                            : "Nobody called " + typed + " on " + srcName + "."}
                    </p>
                    <p className="roc-plate-note">
                        Add {shownSource && shownSource.kind === "link" ? "the performer" : typed} by hand and the card fills in as you type, or search another source.
                    </p>
                    <p className="roc-plate-actions">
                        <button type="button" className="roc-btn is-primary is-big" onClick={p.byHand}>
                            Add {shownSource && shownSource.kind === "link" ? "by hand" : typed + " by hand"}
                        </button>
                    </p>
                </div>
            ) : null}

            {p.readError ? (
                <div className="roc-plate is-error" role="alert">
                    <p className="roc-plate-line">That result could not be read.</p>
                    <p className="roc-plate-note">{p.readError}</p>
                </div>
            ) : null}

            {results.length ? (
                <ul
                    ref={list}
                    className={"roc-cands" + (fan ? " is-fan" : " is-grid") + (loading ? " is-stale" : "")}
                    aria-label={status || "Results"}
                    aria-busy={loading}
                >
                    {results.map((rec, i) => (
                        <Candidate
                            key={i + ":" + (rec.remote_site_id || rec.name || "")}
                            rec={rec}
                            source={shownSource}
                            index={i}
                            total={results.length}
                            width={width}
                            fan={fan}
                            ringed={i === focusIdx}
                            reading={p.reading === i}
                            tabbable={i === focusIdx}
                            pick={p.pick}
                            onKey={onCandKey}
                        />
                    ))}
                </ul>
            ) : null}

            <div className="roc-exits">
                {results.length ? <p className="roc-quiet roc-exits-copy">Pick a card to use its record. Nothing is added until you say so.</p> : null}
                {!noSources && !zero && !failed ? (
                    <button type="button" className="roc-btn" onClick={p.byHand}>
                        Fill in by hand
                    </button>
                ) : null}
                <button type="button" className="roc-link" onClick={p.useStashForm}>
                    {p.typedName ? "Use Stash's form with this name" : "Use Stash's form"}
                </button>
            </div>
        </section>
    );
};
