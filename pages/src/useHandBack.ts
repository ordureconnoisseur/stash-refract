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

   The owned pages share this signal so they behave alike. On this page
   it now serves two doors rather than one: Edit, and the Merge item in
   the action row's menu, which hands the page over only to reach a
   dialog Stash does not publish.
*/

const EDIT_SELECTOR = ".detail-header.edit";

/*
   The same watcher, for a surface named by a selector.

   The edit door watches one class on one node. The Merge item hands the
   page over to open a DIALOG, which is a different surface with the same
   life: it appears, and then it goes. So the selector is lifted out and
   the two doors share the mechanism; the edit door keeps its own name
   because that is the one every sibling bundle calls.
*/
const DIALOG_SELECTOR = ".modal.show";

function present(selector: string): boolean {
    try {
        return !!document.querySelector(selector);
    } catch {
        return false;
    }
}

function useReturnWhenGone(active: boolean, selector: string, done: () => void): void {
    useEffect(() => {
        if (!active) return undefined;
        if (typeof MutationObserver === "undefined") return undefined;

        let seen = present(selector);
        let finished = false;

        const check = () => {
            if (finished) return;
            if (present(selector)) {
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
    }, [active, selector, done]);
}

export function useReturnFromEdit(active: boolean, done: () => void): void {
    useReturnWhenGone(active, EDIT_SELECTOR, done);
}

/*
   The way back from the Merge door.

   Merge is Stash's dialog and Stash does not publish it, so the item
   hands the page over and presses Stash's own Merge button. That door
   ends when the dialog ends, and nothing else on Stash's performer page
   has a `.modal.show` up while the page is merely sitting there: the
   delete confirmation and the auto-tag confirmation are both
   `<Modal show={false}>`, which react-bootstrap renders as nothing.

   Same rule as the edit door: the dialog has to APPEAR before its going
   means anything, so a hand-over whose dialog never opened stays handed
   over rather than snapping back under a user who is reading Stash's
   row. Escape still covers that case.
*/
export function useReturnFromDialog(active: boolean, done: () => void): void {
    useReturnWhenGone(active, DIALOG_SELECTOR, done);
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
                if (present(EDIT_SELECTOR)) return;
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
