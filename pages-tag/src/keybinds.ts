import { useEffect, useRef } from "react";
import { Mousetrap as MousetrapLib, mousetrap } from "./plugin-api";
import { useRatingSystemOptions } from "./stash-service";

/*
   The owned pages' keyboard shortcuts.

   Two hooks, one mechanism. `usePageKeybinds` owns the page's own keys
   (e, f, the tab keys, d d, and the scene page's dozen); `useRatingKeybinds`
   owns `r` and the rating sequence behind it. Both go through Stash's own
   Mousetrap instance (`PluginApi.libraries.Mousetrap`), never a second copy,
   so Mousetrap's stopCallback and the lightbox's global pause apply to ours
   exactly as they do to Stash's.

   THE RATING KEYS, rebuilt from Stash's `src/hooks/keybinds.ts` at the
   released tag v0.31.1, which PluginApi does not export.

   `r` arms a one-second window. In STARS mode 0 to 5 set the rating in
   whole stars and 0 clears it. In DECIMAL mode the window takes two
   digits, so `r` `8` `5` is 8.5 and `r` `0` `0` is 10, and backtick
   clears. The window closes on a timer whether or not it was used, which
   is what keeps the digits from swallowing the player's own keys. A
   second `r` inside an open window arms a second timer without cancelling
   the first, exactly as Stash's does. Star precision does not enter into
   it: Stash's keybinds are whole stars at every precision.

   NaN is Stash's clear value and is kept: it goes onto the wire as
   `rating100: null`, because JSON has no NaN. Passing null would send the
   same mutation, but keeping NaN keeps this file diffable against Stash's.

   The blur before arming is Stash's and is kept: numeric keypresses get
   caught by the player, so the focused element gives them up first.

   WHY THE PAGE KEYS ARE CLAIMED RATHER THAN JUST BOUND.

   Measured on Stash v0.31.1's OWN performer page, with every bind call
   traced and real key events dispatched: the page binds e and f early,
   and then the scene list inside the first tab binds e, f and d d over
   them (PagedList at 219ms, SceneList at 220ms, again at 232ms).
   Mousetrap keeps ONE callback per combination and the last bind wins, so
   from that moment the page's own e is dead. A real `e` on Stash's own
   performer page opens nothing. Only `Mousetrap.trigger("e")` appears to
   work, because it calls whatever is bound now and reports no error,
   which is how this went unnoticed.

   Stash's remedy is an effect with no dependency array, which re-binds on
   every render of the page. That does not reach this case: the list binds
   from ITS OWN render, which does not re-render the page above it, so the
   page never gets the key back. Reproducing Stash exactly here would mean
   shipping a page whose advertised shortcuts do nothing.

   Re-asserting on a timer was tried first and is not enough either. It
   leaves a window the length of the interval, and the window is not
   theoretical: with a 400ms tick, `e` pressed shortly after switching to
   the scene page's History tab hit the list's handler instead of the
   page's, because the panel bound the key between two ticks.

   So the keys are CLAIMED. While an owned page is mounted the module
   wraps Stash's Mousetrap bind and unbind, and any foreign bind or unbind
   of a claimed combination is immediately followed by rebinding ours. The
   wrapper is installed on the first claim and taken off on the last
   release, so a page that is not mounted leaves Mousetrap exactly as it
   found it. The cost is that a tab list's own "edit selected" e loses to
   the page's e on an owned page, which is the right way round for a
   detail page: e there means edit this performer, and Stash's own
   shortcut list says so.

   Two guards Stash does not have, both deliberate:

   - the modal check, on every key. Stash's own pages leave e, d d and r
     live under a Bootstrap modal; the owned pages open delete, merge and
     generate dialogs over themselves, and a rating or an edit fired from
     behind a confirm dialog is a surprise. Only the lightbox pauses
     Mousetrap globally in Stash, so nothing else covers this.
   - nothing else. Focus in an input, a textarea or a contenteditable is
     already Mousetrap's own stopCallback.

   Unbinding is by unmount. Every owned page hands the whole view back to
   Stash for edit mode, so the components holding these hooks unmount
   before Stash's page mounts and binds its own keys. React flushes
   unmount cleanups before new mount effects, so the order never leaves
   the page with no binding or with ours overwriting Stash's.
*/

export type KeyBinds = Record<string, () => void>;

const ARM_MS = 1000;

/*
   The claim registry.

   One map for the whole bundle, because two components on the same page
   claim disjoint keys (the route claims e, the tabs claim c, g and m) and
   each has to survive the other mounting and unmounting.
*/
const claimed: Record<string, () => void> = {};
let original:
    | {
          bind: MousetrapLib["bind"];
          unbind: MousetrapLib["unbind"];
          ourBind?: MousetrapLib["bind"];
          ourUnbind?: MousetrapLib["unbind"];
      }
    | undefined;

function install(): void {
    const mt = mousetrap();
    if (!mt || original) return;
    const origBind = mt.bind;
    const origUnbind = mt.unbind;
    original = { bind: origBind, unbind: origUnbind };
    mt.bind = function (key: string, fn: () => void) {
        const r = origBind.call(mt, key, fn);
        const mine = claimed[key];
        /* A foreign bind of a key this page owns is honoured and then
           taken straight back, so there is no window in which the key
           belongs to someone else. Rebinding through origBind, never
           through this wrapper, or it recurses. */
        if (mine && fn !== mine) origBind.call(mt, key, mine);
        return r;
    };
    mt.unbind = function (key: string) {
        const r = origUnbind.call(mt, key);
        const mine = claimed[key];
        if (mine) origBind.call(mt, key, mine);
        return r;
    };
    original.ourBind = mt.bind;
    original.ourUnbind = mt.unbind;
}

function uninstall(): void {
    const mt = mousetrap();
    if (!mt || !original) return;
    for (const k in claimed) {
        if (Object.prototype.hasOwnProperty.call(claimed, k)) return;
    }
    /* Only unwrap if ours is still the outermost wrapper. Another bundle
       that wrapped after us has to come off first, or restoring here
       would throw its wrapper away with ours. */
    if (mt.bind !== original.ourBind || mt.unbind !== original.ourUnbind) return;
    mt.bind = original.bind;
    mt.unbind = original.unbind;
    original = undefined;
}

function claim(keys: string[], handlers: Record<string, () => void>): void {
    const mt = mousetrap();
    if (!mt) return;
    install();
    for (const key of keys) {
        claimed[key] = handlers[key];
        mt.bind(key, handlers[key]);
    }
}

function release(keys: string[]): void {
    /* Out of the registry BEFORE the unbind, or the wrapper puts the
       handler straight back. */
    for (const key of keys) delete claimed[key];
    unbindAll(keys);
    uninstall();
}

const STAR_SHORTCUTS: Record<string, number> = {
    "0": NaN,
    "1": 20,
    "2": 40,
    "3": 60,
    "4": 80,
    "5": 100,
};

function modalOpen(): boolean {
    try {
        if (document.body && document.body.classList.contains("modal-open")) return true;
        return !!document.querySelector(".modal.show");
    } catch {
        return false;
    }
}

function unbindAll(keys: string[]): void {
    const mt = mousetrap();
    if (!mt) return;
    for (const key of keys) {
        try {
            mt.unbind(key);
        } catch {
            /* ignore */
        }
    }
}

/*
   The page's own keys, held for as long as the page is mounted.

   `active` is the owning flag: a route that has handed over to Stash
   passes false and holds nothing, because Stash's page is binding these
   same keys for itself a moment later.

   The key SET is read once, at mount, and must not change over the life
   of the component; the CALLBACKS are read from a ref on every keypress,
   so they are never stale.
*/
export function usePageKeybinds(binds: KeyBinds, active: boolean = true): void {
    const latest = useRef(binds);
    latest.current = binds;

    useEffect(() => {
        if (!active) return undefined;
        const mt = mousetrap();
        if (!mt) return undefined;

        const keys = Object.keys(latest.current);
        const handlers: KeyBinds = {};
        for (const key of keys) {
            handlers[key] = () => {
                if (modalOpen()) return;
                const fn = latest.current[key];
                if (fn) fn();
            };
        }

        claim(keys, handlers);
        return () => release(keys);
        /* eslint-disable-next-line react-hooks/exhaustive-deps */
    }, [active]);
}

export function useRatingKeybinds(setRating: (v: number) => void, active: boolean = true): void {
    const firstChar = useRef<string | undefined>(undefined);
    const latest = useRef(setRating);
    latest.current = setRating;
    const options = useRatingSystemOptions();
    const starsMode = options.type !== "decimal";
    const stars = useRef(starsMode);
    stars.current = starsMode;

    useEffect(() => {
        if (!active) return undefined;
        const mt = mousetrap();
        if (!mt) return undefined;

        function armStars() {
            const m = mousetrap();
            if (!m) return;
            const keys = Object.keys(STAR_SHORTCUTS);
            for (const key of keys) {
                m.bind(key, () => {
                    if (modalOpen()) return;
                    latest.current(STAR_SHORTCUTS[key]);
                });
            }
            window.setTimeout(() => unbindAll(keys), ARM_MS);
        }

        function armDecimal() {
            const m = mousetrap();
            if (!m) return;
            const keys = ["`"];
            m.bind("`", () => {
                if (modalOpen()) return;
                latest.current(NaN);
            });
            for (let i = 0; i <= 9; ++i) {
                const digit = String(i);
                keys.push(digit);
                m.bind(digit, () => {
                    if (modalOpen()) return;
                    if (firstChar.current !== undefined) {
                        let combined = parseInt(firstChar.current + digit, 10);
                        if (combined === 0) combined = 100;
                        latest.current(combined);
                        firstChar.current = undefined;
                    } else {
                        firstChar.current = digit;
                    }
                });
            }
            window.setTimeout(() => {
                firstChar.current = undefined;
                unbindAll(keys);
            }, ARM_MS);
        }

        function onR() {
            if (modalOpen()) return;
            /* numeric keypresses get caught by the player, so the focused
               element gives them up before the window opens. Stash's. */
            if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
            }
            if (stars.current) armStars();
            else armDecimal();
        }

        claim(["r"], { r: onR });
        return () => release(["r"]);
    }, [active]);
}
