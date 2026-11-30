import React, { useEffect, useMemo, useRef, useState } from "react";
import type { SceneScraperRow, SceneServices } from "./deps";

/*
   Scene scrapers, through Stash's own tagger.

   The desk matches against stash-boxes only. Stash's scene tagger also
   matches with the scene scrapers that can search by name or scrape from a
   scene's details (components/Tagger/context.tsx keeps those with NAME or
   FRAGMENT support), and the desk never offered them (forum #221). The
   desk now lists them in its source picker; picking one hands this list to
   Stash's tagger with that scraper already chosen, under a bar that goes
   back to the desk.

   Stash keeps the tagger's source in TaggerContext, which a plugin cannot
   reach, so the pick goes in through the tagger's own source select: the
   same change event a click makes, once per hand-off. Stash never saves a
   scraper as the tagger's source (it saves stash-boxes only), so nothing
   here writes Stash's settings.

   The hand-off is kept here, outside React, because Stash unmounts
   SceneList on every page load (LoadedContent in List/PagedList.tsx draws
   a spinner in its place), while TaggerContext, one level up in
   FilteredSceneList, keeps its source across pages. It holds for this
   list's path until the user goes back, the list leaves Tagger mode
   (index.tsx), the path changes or the page reloads; Stash's tagger
   likewise never keeps a scraper past a reload.
*/

export interface ScraperPick {
    id: string;
    name: string;
}

let current: { path: string; pick: ScraperPick; picked: boolean } | null = null;
const listeners = new Set<() => void>();

function live(): typeof current {
    if (current && current.path !== window.location.pathname) current = null;
    return current;
}

export function handOff(pick: ScraperPick | null): void {
    current = pick ? { path: window.location.pathname, pick, picked: false } : null;
    listeners.forEach((l) => l());
}

/* Called from SceneList's patch while the list is not in Tagger mode: no
   notice, since no door is mounted to hear it. */
export function dropHandOff(): void {
    current = null;
}

export function useHandOff(): ScraperPick | null {
    const [, bump] = useState(0);
    useEffect(() => {
        const l = () => bump((n) => n + 1);
        listeners.add(l);
        return () => {
            listeners.delete(l);
        };
    }, []);
    const c = live();
    return c ? c.pick : null;
}

/* The value the desk's picker gives a scraper. Stash-box options carry
   their endpoint URL, so the two never collide. */
export const SCRAPER_VALUE = "scraper:";

/* components/Tagger/constants.ts SCRAPER_PREFIX: the value Stash's own
   source select gives a scraper. */
const STASH_SCRAPER_VALUE = "scraper:";

const noScrapers = (): { data?: { listScrapers?: SceneScraperRow[] | null } } => ({});

export function useSceneScrapers(ssvc: SceneServices): ScraperPick[] {
    /* The same function every render (sceneServices() is cached), so the
       hook count never changes. */
    const list = (ssvc.useListSceneScrapers || noScrapers)().data?.listScrapers;
    return useMemo(
        () =>
            (list || [])
                .filter((s) => (s.scene?.supported_scrapes || []).some((t) => t === "NAME" || t === "FRAGMENT"))
                .map((s) => ({ id: s.id, name: s.name || s.id })),
        [list]
    );
}

/* Stash's source select and the value that picks this scraper in it. */
function stashSourceSelect(host: HTMLElement, pick: ScraperPick): { select: HTMLSelectElement; value: string } | null {
    const selects = Array.from(host.querySelectorAll("select"));
    for (const select of selects) {
        const byValue = Array.from(select.options).find((o) => o.value === STASH_SCRAPER_VALUE + pick.id);
        if (byValue) return { select, value: byValue.value };
    }
    for (const select of selects) {
        const byName = Array.from(select.options).find((o) => (o.textContent || "").trim() === pick.name);
        if (byName) return { select, value: byName.value };
    }
    return null;
}

const SETTER = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set;
const PICK_FOR_MS = 10000;

/* The stash-box Stash's own source select shows, if it shows one:
   components/Tagger/constants.ts STASH_BOX_PREFIX. */
function stashBoxShown(host: HTMLElement | null): string | null {
    const v = host?.querySelector<HTMLSelectElement>("select#scraper")?.value || "";
    return v.startsWith("stashbox:") ? v.slice("stashbox:".length) : null;
}

export const StashTaggerHandoff: React.FC<{ pick: ScraperPick; onBack: (box: string | null) => void; children: React.ReactNode }> = ({
    pick,
    onBack,
    children,
}) => {
    const host = useRef<HTMLDivElement>(null);
    const [missed, setMissed] = useState(false);
    useEffect(() => {
        let timer = 0;
        const until = Date.now() + PICK_FOR_MS;
        /* Pick once per hand-off, then leave the select to the user: stop
           the moment it shows the scraper, and do not pick again when the
           next page mounts this bar anew. */
        const done = () => {
            const c = live();
            if (c && c.pick === pick) c.picked = true;
        };
        const step = () => {
            if (live()?.picked) return;
            const found = host.current ? stashSourceSelect(host.current, pick) : null;
            if (found && !found.select.disabled) {
                if (found.select.value !== found.value) {
                    if (SETTER) SETTER.call(found.select, found.value);
                    else found.select.value = found.value;
                    found.select.dispatchEvent(new Event("change", { bubbles: true }));
                }
                if (found.select.value === found.value) {
                    done();
                    return;
                }
            }
            if (Date.now() < until) timer = window.setTimeout(step, 100);
            else {
                done();
                setMissed(true);
            }
        };
        step();
        return () => window.clearTimeout(timer);
    }, [pick]);
    return (
        <>
            <div className="refract-tg is-handoff">
                <div className="rtg-handoff">
                    <p className="rtg-quiet">
                        {missed ? "Stash's own tagger, for matching with scrapers. Choose " + pick.name + " under Source." : "Stash's own tagger, for matching with scrapers."}
                    </p>
                    <button type="button" className="rtg-btn" onClick={() => onBack(stashBoxShown(host.current))}>
                        Back to Refract's tagger
                    </button>
                </div>
            </div>
            <div ref={host} className="refract-tg-native">
                {children}
            </div>
        </>
    );
};
