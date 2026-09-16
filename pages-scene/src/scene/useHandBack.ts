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
   takes the same cure, and the scene panel carries it for Merge. On the
   scene panel, measured before this went in: one click on Merge, then
   Cancel, and `refract-owned-scene` was gone, `.scene-tabs.refract-sp`
   gone and the marquee gone, on the same scene, still gone 4.5 seconds
   later. The user declined a dialog and lost the page underneath it.
*/

/*
   COPIED FROM `pages-tag/src/tag/useHandBack.ts`, which was written to
   be copied. One line differs, and it has to.

   The tag page's signal is `.detail-header.edit`, a class `TagPage` adds
   to its own header exactly while its edit form is open. Stash's SCENE
   page has no `.detail-header` at all: measured live, that selector
   matches zero nodes on `/scenes/103836` in every state, including the
   handed-over one, so copying the constant along with the file would
   have shipped a hook that never fires. That is the same defect N2 was,
   a correct rule that matches nothing.

   The scene page has two doors rather than one, and this is the union of
   what each of them puts on screen:

   - Merge hands the page back and opens Stash's own merge dialog, which
     is a Bootstrap modal. Measured: `.modal.show` goes 0, 1, 0 across
     open and Cancel.
   - Edit hands the page back and fires the key Stash binds to its edit
     tab, and Stash's scene edit panel is a form inside the active tab
     pane. There is no Cancel button in it; leaving the tab is what
     closes it. Measured: `.scene-tabs .tab-pane.active form` goes 0, 1,
     0 across entering and leaving Edit.

   One selector for both, so one observer answers "Stash's own surface is
   on screen" whichever door was used, and the appear-then-go contract in
   the hook below is unchanged. It also makes the Escape guard right for
   free: Escape inside the merge dialog or the edit form belongs to
   Stash, and both are in this selector.

   When the overseer unifies the three copies, this wants to be a
   parameter rather than a constant.
*/
/*
   THE THIRD STATE, which cost the Edit tab every scrape it had.

   The two doors above are the whole story only while Stash's edit panel
   is showing its form. It has a third state and the selector did not
   name it: `SceneEditPanel.tsx:620` at v0.31.1 is

       if (isLoading) return <LoadingIndicator />;

   and `setIsLoading(true)` opens SIX paths, every one of which is a
   control on the row the user is looking at: `onScrapeClicked` (Scrape
   with...), `onScrapeSceneURL` (the scrape button on each URL row),
   `scrapeFromQuery` (picking a scene in the search dialog),
   `onReloadScrapers` (the refresh button inside the scraper menu),
   `onSave` and `onSaveAndNewClick` (SceneEditPanel.tsx:297, 330, 351,
   384, 576). In every one of them the form UNMOUNTS for the duration of
   the request, so ".scene-tabs .tab-pane.active form" matched zero, the
   appear-then-go contract read it as "Stash's surface closed", and the
   owned panel took the page back and destroyed the very component that
   was mid-request.

   Measured on Stash's OWN page (switch off, scene 120480, 1440, a 16ms
   sampler), picking StashDB from the scrape menu: t=0 the form, t=19 the
   form gone with `div.LoadingIndicator` the active pane's only child,
   t=472 the form back, t=520 `.ModalComponent.modal.show`, the scrape
   dialog. On the OWNED page the same click read: t=1208 form 1 and
   `refract-owned-scene` absent, t=1323 form 0 and `refract-owned-scene`
   BACK. 115ms, and no dialog ever appeared. That is what the author saw
   as "scrape with does not do anything and does not bring up any modal":
   the menu did open and the scraper did run, and the page ate the answer.

   So the loading state joins the selector. It is scoped to the active
   pane's DIRECT child because that is exactly what SceneEditPanel
   returns while loading, and because no other panel on this route can
   produce it: of the panes this strip mounts, only `SceneEditPanel`
   renders a `LoadingIndicator` at all (grepped across
   `components/Scenes/SceneDetails/` at v0.31.1, and `GalleryViewer`'s is
   nested inside its own wrapper, never a pane's direct child). A
   markers or history panel loading its query therefore still reads as
   "gone" and still hands back at once.

   No timer is added with it. The swap is atomic in the measurement
   above, the form and the indicator changing places in one commit
   (t=19 reads form 0 AND LoadingIndicator 1 in the same 16ms sample),
   and the form is back 48ms BEFORE the dialog opens, so there is no
   window for a settle to cover and a settle would only delay the honest
   return.
*/
const EDIT_SELECTOR =
    ".modal.show, .scene-tabs .tab-pane.active form," +
    " .scene-tabs .tab-pane.active > .LoadingIndicator";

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
