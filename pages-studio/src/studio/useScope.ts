import { useCallback, useEffect, useState } from "react";
import type { UiConfig } from "../stash-service";

/*
   Who owns "include sub-studio content", and why it is not always us.

   Stash keeps that answer in a `useState` inside its own `StudioTabs`,
   reachable from nothing: not a prop, not context, not the URL. The only
   handle on it is the checkbox it renders, `#showSubContent`.

   Which matters because the owned page draws its own tab strip only when
   it has replaced Stash's page outright. On the Stash this theme runs
   against it has not: the page is portalled in from the details-panel
   host and Stash's own tab body is still mounted below it (mount.tsx).
   Two answers follow from that, and the second one was measured rather
   than reasoned:

   1. Two `FilteredSceneList`s with the same `view` and `alterQuery` on
      one page both own the URL query string, the saved per-view filter
      and the pager. That is a conflict whoever wins it.
   2. They cannot both mount anyway. Stash's `useLocalForage` starts one
      load per key and guards it with a module-level `Loading[key]`; a
      second consumer that mounts DURING that load initialises its own
      `loading` to `true` and then never runs the effect that would clear
      it, because the effect's guard is `if (!loading && !Cache[key])`.
      Its `loading` stays true for the life of the component.
      `FilteredSceneList` returns null while `sidebarStateLoading`, so the
      loser of that race renders an empty tab pane, permanently and
      silently. Measured: our pane came back as an empty div with Stash's
      hidden one holding 84,595 characters beside it, and no error
      anywhere.

   So on this host the owned page draws the band and leaves Stash's tab
   strip and panels exactly where they are, which is what P4 would have
   said in the first place. The scope control then has to reach Stash's
   own checkbox, the way the theme's injected one already does: the click
   is forwarded, the state stays Stash's, and the readout follows it.

   Reading one boolean off one input is the single place this page looks
   at Stash's DOM, and it is here because Stash exposes the value nowhere
   else. It is an event listener rather than a poll, so it costs nothing
   between changes.
*/

const SWITCH = "#showSubContent";

function readSwitch(): boolean | null {
    try {
        const el = document.querySelector(SWITCH) as HTMLInputElement | null;
        return el ? !!el.checked : null;
    } catch {
        return null;
    }
}

export interface Scope {
    wide: boolean;
    setWide: (v: boolean) => void;
    /* Ask for a scope the current tab cannot deliver. The caller
       navigates to a tab that can; this holds the value until Stash's
       switch appears there and then forwards it exactly as `setWide`
       would have. Only reached from the one case that needs it, which
       StudioRoute names. */
    requestWide: (v: boolean) => void;
    /* True when this page also owns the lists, so the value is ours to
       keep rather than Stash's to be told about. */
    owned: boolean;
}

export function useScope(ownTabs: boolean, ui: UiConfig): Scope {
    /* Stash initialises its own switch from the same setting, so this is
       the right opening position on both paths and is correct before the
       tab pane that carries the checkbox has mounted. */
    const [wide, setLocal] = useState(() => !!ui.showChildStudioContent);

    /* A scope the current tab cannot deliver, held until it can.
       `null` means nothing is pending, which is the ordinary state. */
    const [pending, setPending] = useState<boolean | null>(null);

    /* The checkbox arrives with the tab pane, which mounts after we do.
       A bounded retry reads it once it is there and then stops; a
       standing observer for one boolean is not worth its ticks.

       It stands aside while a forward is pending, because the two would
       race across a navigation: the read would find the new tab's
       switch at Stash's default and write that back, and the forward
       would then flip it again. One writer at a time. */
    useEffect(() => {
        if (ownTabs) return undefined;
        let tries = 0;
        const t = window.setInterval(() => {
            tries += 1;
            if (pending !== null) return;
            const v = readSwitch();
            if (v !== null) {
                window.clearInterval(t);
                setLocal((prev) => (prev === v ? prev : v));
            } else if (tries > 20) {
                window.clearInterval(t);
            }
        }, 100);
        return () => window.clearInterval(t);
    }, [ownTabs, pending]);

    /* Stash re-renders the switch in every tab pane, and a user can also
       click the native control directly when it is visible. Either way
       the readout follows rather than drifting. */
    useEffect(() => {
        if (ownTabs) return undefined;
        const onChange = (e: Event) => {
            const t = e.target as HTMLElement | null;
            if (!t || (t as HTMLInputElement).id !== "showSubContent") return;
            setLocal(!!(t as HTMLInputElement).checked);
        };
        document.addEventListener("change", onChange, true);
        return () => document.removeEventListener("change", onChange, true);
    }, [ownTabs]);

    /*
       No forward, no state change.

       This used to click Stash's input IF the element was there and then
       call `setLocal(v)` either way, so on a tab that renders no
       `#showSubContent` the segment moved, `aria-pressed` moved, and
       nothing else did: the control reported a change it had not made.
       Measured on the Subsidiary Studios tab, where Stash renders the
       switch for five of its six tabs and not for that one (`Studio.tsx`
       hands `contentSwitch` to every tab except `childstudios`), which is
       146 of this library's 221 network studios on first paint because
       that is the tab Stash opens them on.

       So the local state follows the forward rather than leading it. On
       this host the value is Stash's; if it cannot be handed over, it has
       not changed. The control is also not drawn there at all
       (`ScopeControl`), and this is the second of the two guards: the
       render decides what a user can ask for, this decides what an ask
       does.
    */
    const setWide = useCallback(
        (v: boolean) => {
            if (ownTabs) {
                setLocal(v);
                return;
            }
            try {
                const el = document.querySelector(SWITCH) as HTMLInputElement | null;
                /* The click goes to Stash's own input. It is never moved
                   and never mirrored: whatever Stash does with the state
                   is what the lists show. */
                if (!el) return;
                if (el.checked !== v) el.click();
                setLocal(v);
            } catch {
                /* ignore */
            }
        },
        [ownTabs]
    );

    /*
       The forward that has to wait for a navigation.

       The Subsidiary Studios tab renders no `#showSubContent`, so on a
       network with no own content the only statement of the wider
       numbers is the band's own scope control and the only route to
       them is a content tab. The caller navigates; this carries the
       value across. On a page that owns its tabs there is nothing to
       carry, because the value is already ours.

       Bounded, and it gives up rather than looping: four seconds is
       longer than any tab pane has taken to mount here, and a pending
       value that never lands leaves the readout where it was rather
       than claiming a change that did not happen, which is the same
       rule `setWide` follows.
    */
    const requestWide = useCallback(
        (v: boolean) => {
            if (ownTabs) {
                setLocal(v);
                return;
            }
            try {
                const el = document.querySelector(SWITCH) as HTMLInputElement | null;
                if (el) {
                    if (el.checked !== v) el.click();
                    setLocal(v);
                    return;
                }
            } catch {
                /* fall through to the pending path */
            }
            setPending(v);
        },
        [ownTabs]
    );

    useEffect(() => {
        if (ownTabs || pending === null) return undefined;
        let tries = 0;
        const t = window.setInterval(() => {
            tries += 1;
            let el: HTMLInputElement | null = null;
            try {
                el = document.querySelector(SWITCH) as HTMLInputElement | null;
            } catch {
                el = null;
            }
            if (el) {
                window.clearInterval(t);
                if (el.checked !== pending) el.click();
                setLocal(pending);
                setPending(null);
            } else if (tries > 40) {
                window.clearInterval(t);
                setPending(null);
            }
        }, 100);
        return () => window.clearInterval(t);
    }, [ownTabs, pending]);

    return { wide, setWide, requestWide, owned: ownTabs };
}
