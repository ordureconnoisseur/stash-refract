import { useEffect, useState } from "react";
import { fetchPics, type PerformerPics, type Saved } from "./api";

/*
   One answer per performer, shared by the tiles and the sheet, so the tiles
   under the card and the sheet they open never disagree about what is
   stored. A save writes the server's reply straight in; nothing waits on a
   refetch to show what was just saved.

   Every answer is numbered by the fetch that produced it. The sheet asks
   for a fetch of its own when it opens and starts from nothing older: the
   performer's image can be replaced by any other route (Stash's edit
   form, another tab, another plugin) while the tiles sit on an answer from
   minutes ago, and a sheet built from that answer would cut the OLD
   picture and, with "Replace the image", write it over the new one.
*/

interface Entry {
    data: PerformerPics | null;
    /* The number of the fetch `data` came from; 0 for none. */
    dataSeq: number;
    error: string | null;
    errorSeq: number;
    loading: Promise<void> | null;
    loadingSeq: number;
    subs: Set<() => void>;
}

const entries: Record<string, Entry> = {};
let seq = 0;

function entry(id: string): Entry {
    return (entries[id] = entries[id] || {
        data: null,
        dataSeq: 0,
        error: null,
        errorSeq: 0,
        loading: null,
        loadingSeq: 0,
        subs: new Set(),
    });
}

function notify(e: Entry): void {
    e.subs.forEach((fn) => {
        try {
            fn();
        } catch {
            /* one listener does not stop the rest */
        }
    });
}

/* A fetch that starts now. An answer never replaces a newer one: two
   fetches can be on their way at once, and the later one wins whichever
   lands first. */
function fetchInto(id: string): number {
    const e = entry(id);
    const n = ++seq;
    const p = fetchPics(id)
        .then(
            (d) => {
                if (n < e.dataSeq) return;
                e.data = d;
                e.dataSeq = n;
                e.error = null;
            },
            (err) => {
                if (n < e.dataSeq) return;
                e.error = String((err && err.message) || err);
                e.errorSeq = n;
            }
        )
        .then(() => {
            if (e.loadingSeq === n) e.loading = null;
            notify(e);
        });
    e.loading = p;
    e.loadingSeq = n;
    return n;
}

export function load(id: string, force = false): Promise<void> {
    const e = entry(id);
    if (!force) {
        if (e.loading) return e.loading;
        if (e.data) return Promise.resolve();
    }
    fetchInto(id);
    return e.loading || Promise.resolve();
}

/* A fresh answer, whatever is cached or already on its way. Returns the
   fetch's number: an answer numbered this or higher began no earlier. */
export function refresh(id: string): number {
    return fetchInto(id);
}

export function current(id: string): PerformerPics | null {
    return entry(id).data;
}

export function applySaved(id: string, saved: Saved): void {
    const e = entry(id);
    if (!e.data) return;
    e.data = {
        ...e.data,
        image: saved.image || e.data.image,
        hasImage: !!(saved.image || e.data.image) && !/[?&]default=true/.test(saved.image || e.data.image || ""),
        cf: saved.cf,
    };
    /* The server's reply is the newest answer there is. */
    e.dataSeq = ++seq;
    e.error = null;
    notify(e);
}

export interface PicsState {
    data: PerformerPics | null;
    error: string | null;
    dataSeq: number;
    errorSeq: number;
}

export function usePics(id: string | null): PicsState {
    const [, tick] = useState(0);
    useEffect(() => {
        if (!id) return;
        const e = entry(id);
        const fn = () => tick((n) => n + 1);
        e.subs.add(fn);
        load(id);
        return () => {
            e.subs.delete(fn);
        };
    }, [id]);
    if (!id) return { data: null, error: null, dataSeq: 0, errorSeq: 0 };
    const e = entry(id);
    return { data: e.data, error: e.error, dataSeq: e.dataSeq, errorSeq: e.errorSeq };
}
