import { useEffect } from "react";
import { warnOnce } from "./plugin-api";

/*
   The userscript library's page event, said once more when Stash's page
   comes back.

   Plugins built on the 7dJx1qP userscript library (the performer and tag
   image croppers among them) set up when the library says "this is a
   performer page": `page:performer:any`, `page:tag:any`. The library
   says it when the URL changes, and only then; it polls pathname, search
   and hash every 50ms and has no other trigger. The plugins then wait for
   an element of Stash's page and draw into it once.

   On an owned page that element is not there until Edit hands the page
   to Stash, so the first Edit works. Cancel takes Stash's page away and
   everything the plugin drew goes with it; the second Edit mounts a fresh
   Stash page at the same URL, the library has nothing new to say, and the
   plugin never draws again. On Stash's own page that cannot happen,
   because its header stays mounted through Edit and Cancel.

   So when Stash's page comes up again at the same place, this repeats the
   library's event, once, on the library's own target. It is the event the
   library itself sends again for the same page whenever only the hash
   changes, so a plugin built on it already has to accept a second one
   (the croppers check for their own node first).

   What keeps it from being a double init:
   - It only REPEATS. It sends nothing unless the library's record of the
     current navigation (`lastLocationEvents`, which it replaces on every
     URL change) holds this very event, so it never says anything the
     library has not said about this page.
   - It only repeats into a page that has lost what the first one set up.
     The record is taken when Stash's page goes away, and the event is
     sent only if the library has not moved on since: same record, same
     URL. A first Edit after a navigation finds a newer record and sends
     nothing, because the library's own event is still waiting for that
     page; that is the case that already worked.
   - It goes through `dispatchEvent` and not the library's own dispatch,
     so the record is not appended to and a listener added later is not
     replayed a second copy.

   This is not the re-fired signal the performer route's STANDBY note
   turns down. That one would have spoken one plugin's private protocol
   and had to be argued again for each plugin. This repeats a shared
   library's public page event, word for word, to whoever listens to it,
   and only where the library has already said it about this page.

   Nothing else is touched. Stash's own `stash:location` is not fired,
   because Refract and other plugins act on every one of those, and the
   library's `gmMain` is not called, because it re-sends every page event
   and re-runs its tagger setup. A Stash without the library, or a
   library without the record, gets nothing.
*/

type Library = EventTarget & { lastLocationEvents?: unknown };

function userscriptLibrary(): Library | null {
    try {
        const lib = (window as unknown as { stash7dJx1qP?: { stash?: unknown } }).stash7dJx1qP;
        const target = lib ? (lib.stash as Library | undefined) : undefined;
        return target && typeof target.dispatchEvent === "function" ? target : null;
    } catch {
        return null;
    }
}

function here(): string {
    return window.location.pathname + window.location.search + window.location.hash;
}

/* What the library had said when Stash's page last went away. Module
   scope, because the route can remount without the URL changing and the
   answer belongs to the URL, not to one mount. */
let lastDown: { record: unknown; at: string } | null = null;

export function useStashPageEvent(stashPageUp: boolean, eventName: string): void {
    useEffect(() => {
        if (!stashPageUp) return undefined;
        /* The address this page came up at, kept for the cleanup. Read at
           unmount instead, a performer-to-performer step records the NEW
           address against the OLD library record (the URL changes before
           the old page unmounts and before the library's 50 ms poll), and
           a fast enough mount would then repeat an event the library is
           about to send itself. */
        const at = here();
        const lib = userscriptLibrary();
        if (lib) {
            const record = lib.lastLocationEvents;
            const said =
                Array.isArray(record) &&
                record.some((e) => !!e && (e as Event).type === eventName);
            const again =
                said && !!lastDown && lastDown.record === record && lastDown.at === at;
            if (again) {
                try {
                    lib.dispatchEvent(new Event(eventName));
                } catch (e) {
                    warnOnce("could not repeat " + eventName + " for the userscript library", e);
                }
            }
        }
        return () => {
            const gone = userscriptLibrary();
            lastDown = gone ? { record: gone.lastLocationEvents, at } : null;
        };
    }, [stashPageUp, eventName]);
}
