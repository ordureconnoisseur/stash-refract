import { useEffect } from "react";

/*
   The way back from a hand-over.

   Edit is Stash's, so the owned page steps aside and lets Stash's own
   page render its form. What was missing is the return: the mode stayed
   latched for the life of the mounted route, so once Stash's form closed
   the user was left on Stash's DOM-restyled header with no way back
   except a navigation nobody signposted. Measured on the review's
   fixture: `refract-owned-tag` gone, the band gone, still gone four
   seconds later and after switching tabs.

   The signal is Stash's own. `TagPage` renders `.detail-header` and adds
   `edit` to its class list exactly while its edit form is open (Cancel
   and Save both take it off), so "edit mode ended" is one class removal
   away and needs no cooperation from Stash. This watches for the class
   to APPEAR and then GO: appearing is what proves the hand-over worked,
   and only then does its disappearance mean the form closed rather than
   "it never opened".

   Nothing here is on a timer. If the form never opens, the page stays
   handed over and Stash's own Edit button is right there, which is the
   honest outcome; flipping the page back under a user who is looking at
   Stash's row would be a second surprise rather than a fix. The route
   also unmounts this on its own when the user leaves.

   The three owned pages share this signal so they behave alike: the
   performer page carries the same fault for its More actions door and
   takes the same cure.
*/

const EDIT_SELECTOR = ".detail-header.edit";

function inEditMode(): boolean {
    try {
        return !!document.querySelector(EDIT_SELECTOR);
    } catch {
        return false;
    }
}

export function useReturnFromEdit(active: boolean, done: () => void): void {
    useEffect(() => {
        if (!active) return undefined;
        if (typeof MutationObserver === "undefined") return undefined;

        let seen = inEditMode();
        let finished = false;

        const check = () => {
            if (finished) return;
            if (inEditMode()) {
                seen = true;
                return;
            }
            if (!seen) return;
            finished = true;
            observer.disconnect();
            done();
        };

        /* Attributes because the class flips in place on a node that
           stays mounted, childList because Stash re-creates the header
           on some transitions and the class then arrives with the node.
           One observer on the body: the header is not inside this
           component's tree while the hand-over is in force. */
        const observer = new MutationObserver(check);
        observer.observe(document.body, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["class"],
        });

        return () => {
            finished = true;
            observer.disconnect();
        };
    }, [active, done]);
}

/*
   Escape undoes a hand-over that opened nothing.

   The tag page's "More actions" door hands the whole page to Stash to
   reach an action the owned row does not draw, and unlike the edit door
   it has no form whose closing says "done". So the door gets the
   universal dismissal: Escape puts the owned page back. It stands aside
   for anything that owns Escape first, which is any open dialog or menu,
   Stash's edit form, and any field the user is typing in.
*/
export function useEscapeToReturn(active: boolean, done: () => void): void {
    useEffect(() => {
        if (!active) return undefined;

        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape" || e.defaultPrevented) return;
            try {
                if (document.querySelector(EDIT_SELECTOR)) return;
                if (document.querySelector(".modal.show, .dropdown-menu.show")) return;
                const t = e.target as HTMLElement | null;
                const tag = t && t.tagName ? t.tagName.toLowerCase() : "";
                if (tag === "input" || tag === "textarea" || tag === "select") return;
                if (t && t.isContentEditable) return;
            } catch {
                /* if the DOM cannot be read, take the key */
            }
            done();
        };

        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [active, done]);
}
