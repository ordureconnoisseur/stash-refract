import { useEffect, useState } from "react";
import { fetchPics, type PerformerPics, type Saved } from "./api";

/*
   One answer per performer, shared by the tiles and the sheet, so the tiles
   under the card and the sheet they open never disagree about what is
   stored. A save writes the server's reply straight in; nothing waits on a
   refetch to show what was just saved.
*/

interface Entry {
    data: PerformerPics | null;
    error: string | null;
    loading: Promise<void> | null;
    subs: Set<() => void>;
}

const entries: Record<string, Entry> = {};

function entry(id: string): Entry {
    return (entries[id] = entries[id] || { data: null, error: null, loading: null, subs: new Set() });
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

export function load(id: string, force = false): Promise<void> {
    const e = entry(id);
    if (e.loading) return e.loading;
    if (e.data && !force) return Promise.resolve();
    e.loading = fetchPics(id)
        .then(
            (d) => {
                e.data = d;
                e.error = null;
            },
            (err) => {
                e.error = String((err && err.message) || err);
            }
        )
        .then(() => {
            e.loading = null;
            notify(e);
        });
    return e.loading;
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
    notify(e);
}

export function usePics(id: string | null): { data: PerformerPics | null; error: string | null } {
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
    if (!id) return { data: null, error: null };
    const e = entry(id);
    return { data: e.data, error: e.error };
}
