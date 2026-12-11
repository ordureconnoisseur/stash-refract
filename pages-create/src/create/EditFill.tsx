import React, { useEffect, useRef, useState } from "react";
import { looksLikeLink, readRecord, scrapeLink, search } from "./data";
import type { Sources } from "./data";
import { birthYear, countryName, sourceKey } from "./model";
import type { Scraped, Source } from "./model";

/*
   Filling the Edit sheet from a stash-box or a performer scraper: the New
   performer page's search (data.ts, Stash's own ScrapeSinglePerformer and
   ScrapePerformerURL documents), reduced to a panel inside the sheet. A
   stash-box answers with whole records; a site scraper answers with names
   and the chosen one is read again for its record (readRecord), as Stash's
   own scrape dialog does. A link is read straight off the page it points
   at.

   Picking a result only fills the sheet. The page then says which fields
   would change, marks them, and nothing is written until Save.
*/

type Phase =
    | { kind: "idle" }
    | { kind: "searching"; what: string }
    | { kind: "results"; list: Scraped[]; source: Source; what: string }
    | { kind: "reading"; name: string }
    | { kind: "error"; text: string };

function facts(r: Scraped): string {
    const out: string[] = [];
    if (r.disambiguation) out.push(r.disambiguation);
    const y = birthYear(r.birthdate);
    if (y) out.push("born " + y);
    if (r.country) out.push(countryName(r.country));
    return out.join(", ");
}

export const EditFill: React.FC<{
    sources: Sources | null;
    sourcesError: string | null;
    name: string;
    onFill: (rec: Scraped, source: Source) => void;
    onClose: () => void;
}> = ({ sources, sourcesError, name, onFill, onClose }) => {
    const all: Source[] = sources ? sources.boxes.concat(sources.scrapers) : [];
    const [pick, setPick] = useState<string>("");
    const [query, setQuery] = useState(name);
    const [phase, setPhase] = useState<Phase>({ kind: "idle" });
    const input = useRef<HTMLInputElement>(null);
    const live = useRef(true);

    useEffect(() => {
        live.current = true;
        if (input.current) input.current.focus();
        return () => {
            live.current = false;
        };
    }, []);

    const source = all.find((s) => sourceKey(s) === pick) || all[0] || null;
    const canLink = !!(sources && sources.urlPatterns.length);

    const run = async () => {
        const q = query.trim();
        if (!q) {
            setPhase({ kind: "error", text: "Type a name to search for, or paste a link." });
            return;
        }
        if (looksLikeLink(q)) {
            const link: Source = { kind: "link", name: "the link" };
            setPhase({ kind: "searching", what: "Reading the link" });
            try {
                const list = await scrapeLink(q);
                if (!live.current) return;
                if (!list.length) {
                    setPhase({ kind: "error", text: "No scraper could read that link." });
                    return;
                }
                setPhase({ kind: "idle" });
                onFill(list[0], link);
            } catch (e) {
                if (live.current) setPhase({ kind: "error", text: (e as Error).message });
            }
            return;
        }
        if (!source) {
            setPhase({ kind: "error", text: "There is no stash-box or performer scraper to search." });
            return;
        }
        setPhase({ kind: "searching", what: "Searching " + source.name + " for " + q });
        try {
            const list = await search(source, q);
            if (!live.current) return;
            setPhase({ kind: "results", list, source, what: q });
        } catch (e) {
            if (live.current) setPhase({ kind: "error", text: source.name + ": " + (e as Error).message });
        }
    };

    const choose = async (rec: Scraped, src: Source) => {
        setPhase({ kind: "reading", name: rec.name || "this result" });
        try {
            const full = await readRecord(src, rec);
            if (!live.current) return;
            setPhase({ kind: "idle" });
            onFill(full, src);
        } catch (e) {
            if (live.current) setPhase({ kind: "error", text: (e as Error).message });
        }
    };

    const busy = phase.kind === "searching" || phase.kind === "reading";

    return (
        <div className="roe-fill" role="group" aria-label="Fill from a stash-box or scraper">
            <div className="roe-fill-head">
                <strong>Fill from a stash-box or scraper</strong>
                <button type="button" className="roc-link is-quiet" onClick={onClose}>
                    Close
                </button>
            </div>
            {sourcesError ? <p className="roc-warn">{sourcesError}</p> : null}
            {sources && !all.length ? (
                <p className="roc-quiet">
                    {canLink
                        ? "Stash has no stash-box and no performer scraper that searches by name. A link to the performer's page still works."
                        : "Stash has no stash-box and no performer scraper set up, so there is nothing to fill from."}
                </p>
            ) : null}
            <div className="roe-fill-row">
                {all.length ? (
                    <select
                        className="form-control roc-select"
                        aria-label="Source"
                        value={source ? sourceKey(source) : ""}
                        onChange={(e) => setPick(e.currentTarget.value)}
                        disabled={busy}
                    >
                        {all.map((s) => (
                            <option key={sourceKey(s)} value={sourceKey(s)}>
                                {s.name}
                            </option>
                        ))}
                    </select>
                ) : null}
                <input
                    ref={input}
                    className="form-control"
                    aria-label="Search for"
                    placeholder="A name, or a link to the performer's page"
                    value={query}
                    onChange={(e) => setQuery(e.currentTarget.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            if (!busy) run();
                        }
                    }}
                />
                <button type="button" className="roc-btn" onClick={() => !busy && run()} aria-disabled={busy}>
                    Search
                </button>
            </div>
            <div className="roe-fill-out" aria-live="polite">
                {phase.kind === "searching" ? <p className="roc-quiet">{phase.what}</p> : null}
                {phase.kind === "reading" ? <p className="roc-quiet">Reading {phase.name}</p> : null}
                {phase.kind === "error" ? (
                    <p className="roc-field-err" role="alert">
                        {phase.text}
                    </p>
                ) : null}
                {phase.kind === "results" && !phase.list.length ? (
                    <p className="roc-quiet">
                        Nothing on {phase.source.name} for {phase.what}.
                    </p>
                ) : null}
                {phase.kind === "results" && phase.list.length ? (
                    <>
                        <p className="roc-quiet">Pick one to fill the sheet. Nothing is saved until you press Save.</p>
                        <ul className="roe-fill-list">
                            {phase.list.map((r, i) => (
                                <li key={i}>
                                    <button type="button" className="roe-fill-hit" onClick={() => choose(r, phase.source)}>
                                        <span className="roe-fill-name">{r.name || "No name"}</span>
                                        {facts(r) ? <span className="roc-muted"> {facts(r)}</span> : null}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </>
                ) : null}
            </div>
        </div>
    );
};
