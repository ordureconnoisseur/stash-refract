import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { looksLikeLink, readRecord, scrapeLink, search as searchQ } from "./data";
import type { Sources } from "./data";
import { plural, sourceKey } from "./model";
import type { Scraped, Source } from "./model";
import { PickList, SourceMenu, sentence } from "./Stage";
import type { PickListApi, SearchState } from "./Stage";

/*
   Filling the Edit sheet from a stash-box or a performer scraper: the New
   performer page's search (data.ts, Stash's own ScrapeSinglePerformer and
   ScrapePerformerURL documents) and its answer, drawn with the same pieces
   (Stage.tsx): one field with the source inside it, and the records as the
   cards they would become. A stash-box answers with whole records; a site
   scraper answers with names and the chosen one is read again for its
   record (readRecord), as Stash's own scrape dialog does. A link is read
   straight off the page it points at.

   It opens already searching for the performer's name, which is what
   Stash's own "Scrape with" dialog does with a stash-box: one request. After
   that it searches on Enter and on a change of source, never on a pause in
   typing.

   Picking a result only fills the sheet. The page then says which fields
   would change, marks them, and nothing is written until Save.
*/

const GAP = 14;

export const EditFill: React.FC<{
    sources: Sources | null;
    sourcesError: string | null;
    name: string;
    /* The stash IDs the sheet holds, to say which card is already linked. */
    linked: { endpoint: string; stash_id: string }[];
    onFill: (rec: Scraped, source: Source) => void;
}> = ({ sources, sourcesError, name, linked, onFill }) => {
    const boxes = sources ? sources.boxes : [];
    const scrapers = sources ? sources.scrapers : [];
    const all: Source[] = boxes.concat(scrapers);
    const [picked, setPicked] = useState("");
    const source = all.find((s) => sourceKey(s) === picked) || all[0] || null;
    const [query, setQuery] = useState(name);
    const [search, setSearch] = useState<SearchState>({ status: "idle" });
    const [reading, setReading] = useState<number | null>(null);
    const [readError, setReadError] = useState<string | null>(null);
    const [lastPicked, setLastPicked] = useState<number | null>(null);
    const field = useRef<HTMLInputElement>(null);
    const cards = useRef<PickListApi | null>(null);
    /* Each search and each pick takes a ticket; an answer that comes back
       holding an old one, or after the sheet closed, is dropped. */
    const ticket = useRef(0);
    useEffect(
        () => () => {
            ticket.current = -1;
        },
        []
    );

    const run = useCallback(
        async (text: string, src: Source | null) => {
            const q = text.trim();
            const mine = (ticket.current += 1);
            setReading(null);
            setReadError(null);
            setLastPicked(null);
            const link = looksLikeLink(q);
            const from: Source | null = link ? { kind: "link", name: "the link" } : src;
            if (!q || !from) {
                setSearch({ status: "idle" });
                return;
            }
            setSearch((was) => ({
                status: "loading",
                q,
                results: was.status === "idle" ? [] : was.results,
                source: was.status === "idle" ? from : was.source,
            }));
            try {
                const results = link ? await scrapeLink(q) : await searchQ(from, q);
                if (ticket.current !== mine) return;
                if (link && results.length) {
                    onFill(results[0], from);
                    return;
                }
                setSearch({ status: "done", q, results, source: from });
            } catch (e) {
                if (ticket.current !== mine) return;
                setSearch({ status: "error", q, results: [], source: from, error: (e as Error).message });
            }
        },
        [onFill]
    );

    const arrived = useRef(false);
    useEffect(() => {
        if (arrived.current || !sources) return;
        arrived.current = true;
        run(query, source);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sources]);

    /* A mouse or a keyboard starts in the field; on a touch screen that
       would open the keyboard over the answer, so there the sheet does. */
    useEffect(() => {
        const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
        if (!coarse && field.current) field.current.focus();
    }, []);

    /* The cards fill the sheet's width: two across on a phone, three where
       there is room. */
    const body = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(160);
    useLayoutEffect(() => {
        const el = body.current;
        if (!el) return undefined;
        const fit = () => {
            const w = el.clientWidth;
            const cols = w >= 460 ? 3 : 2;
            if (w > 0) setWidth(Math.min(220, Math.floor((w - GAP * (cols - 1)) / cols)));
        };
        fit();
        const RO = (window as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
        const ro = RO ? new RO(fit) : null;
        if (ro) ro.observe(el);
        return () => {
            if (ro) ro.disconnect();
        };
    }, []);

    const results = search.status === "idle" ? [] : search.results;
    const shown = search.status === "idle" ? source : search.source;

    const pick = async (i: number) => {
        const rec = results[i];
        if (!rec || !shown) return;
        const mine = (ticket.current += 1);
        setLastPicked(i);
        setReadError(null);
        if (shown.kind !== "scraper") {
            onFill(rec, shown);
            return;
        }
        setReading(i);
        try {
            const full = await readRecord(shown, rec);
            if (ticket.current !== mine) return;
            setReading(null);
            onFill(full, shown);
        } catch (e) {
            if (ticket.current !== mine) return;
            setReading(null);
            setReadError((e as Error).message);
        }
    };

    const mark = (rec: Scraped): string | null => {
        if (!shown || shown.kind !== "box" || !rec.remote_site_id) return null;
        return linked.some((l) => l.endpoint === shown.endpoint && l.stash_id === rec.remote_site_id) ? "Already linked" : null;
    };

    const canLink = !!(sources && sources.urlPatterns.length);
    const none = !!sources && !all.length;
    const from = shown ? shown.name : "";
    const status =
        search.status === "loading"
            ? looksLikeLink(search.q)
                ? "Reading the link"
                : "Searching " + (source ? source.name : "") + " for " + search.q
            : search.status === "done" && results.length
            ? plural(results.length, "result", "results") + " on " + from
            : "";

    return (
        <div className="roe-fill" ref={body}>
            {sourcesError ? <p className="roc-warn">{sourcesError}</p> : null}
            {none ? (
                <p className="roc-quiet">
                    {canLink
                        ? "Stash has no stash-box and no performer scraper that searches by name. A link to the performer's page still works."
                        : "Stash has no stash-box and no performer scraper set up, so there is nothing to fill from."}
                </p>
            ) : null}
            <div className={"roc-field" + (search.status === "loading" ? " is-loading" : "")}>
                <input
                    ref={field}
                    className="roc-field-input"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="Performer name or link"
                    placeholder="Performer name or link"
                    enterKeyHint="search"
                    value={query}
                    onChange={(e) => setQuery(e.currentTarget.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            run(query, source);
                        } else if (e.key === "ArrowDown" && results.length && cards.current) {
                            e.preventDefault();
                            cards.current.focus();
                        }
                    }}
                />
                {all.length ? (
                    <SourceMenu
                        source={source}
                        boxes={boxes}
                        scrapers={scrapers}
                        choose={(s) => {
                            setPicked(sourceKey(s));
                            run(query, s);
                        }}
                    />
                ) : null}
            </div>
            <p className="roc-status roe-fill-status" aria-live="polite">
                {status}
            </p>
            {search.status === "error" ? (
                <div className="roc-plate is-error" role="alert">
                    <p className="roc-plate-line">{from === "the link" ? "The link could not be read." : from + " did not answer."}</p>
                    <p className="roc-plate-note">{sentence(search.error)}</p>
                    <p className="roc-plate-actions">
                        <button type="button" className="roc-btn" onClick={() => run(search.q, source)}>
                            Try again
                        </button>
                    </p>
                </div>
            ) : null}
            {search.status === "done" && !results.length ? (
                <div className="roc-plate is-empty" role="status">
                    <p className="roc-plate-line">
                        {from === "the link" ? "No scraper could read that link." : "Nobody called " + search.q + " on " + from + "."}
                    </p>
                    <p className="roc-plate-note">Try another spelling or an alias, or choose another source beside the name.</p>
                </div>
            ) : null}
            {readError ? (
                <div className="roc-plate is-error" role="alert">
                    <p className="roc-plate-line">That result could not be read.</p>
                    <p className="roc-plate-note">{sentence(readError)}</p>
                </div>
            ) : null}
            <PickList
                results={results}
                source={shown}
                label={status || "Results"}
                stale={search.status === "loading"}
                reading={reading}
                lastPicked={lastPicked}
                width={width}
                canFan={false}
                mark={mark}
                pick={pick}
                api={cards}
            />
        </div>
    );
};
