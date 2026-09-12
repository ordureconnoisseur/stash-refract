import { useEffect } from "react";

/*
   Which half of a confirmation the keyboard lands on first.

   Stash's `AlertModal` renders its footer confirm-first: `<Button
   variant=danger>Delete</Button>` then `<Button
   variant=secondary>Cancel</Button>`. react-bootstrap gives the initial
   focus to the modal `div` itself (`tabindex="-1"`), so sequential
   navigation starts above both buttons and the FIRST tab stop inside the
   dialog is the destructive one. Measured on the owned performer page,
   real keys through the probe: open Delete, press Tab, press Enter, and
   `PerformerDestroy {"id":"257"}` goes on the wire and the route pushes
   to `/performers`. The whole reason the dialog exists is to put a
   deliberate step in front of that, and two of the most reflexive keys
   on the keyboard walked straight through it.

   Stash's own dialogs are not all built this way. `ModalComponent`, the
   one behind Stash's Auto tag confirmation, renders Cancel before
   Accept, so on Stash's page the same two keys dismiss. `AlertModal` has
   no prop for order or for focus, and it is Stash's component, so this
   does not touch its markup: it moves the initial focus onto Cancel
   instead, which is the review's own prescription
   (`docs/briefs/review4-studio/REVIEW.md` N1) and is stricter than
   ordering the footer, because it takes the destructive button off the
   Enter path entirely rather than moving it one stop along.

   Reordering the footer in the DOM is the alternative and it is not
   available: `AlertModal` owns that markup, `ModalComponent` is not in
   `PluginApi.components` on v0.31.1 (measured: the registry publishes
   `AlertModal`, `SettingModal` and `ModalSetting` and nothing else that
   is a modal), and taking the confirm button out of the tab sequence
   with `tabindex="-1"` would make it unreachable by keyboard, which
   trades one P6 failure for a worse one.

   The retry loop is not decoration. react-bootstrap focuses the dialog
   itself when the modal enters, and the enter is a transition, so a
   single focus call on the render that opens it is overwritten a frame
   later and reads exactly like a call that never happened. This asks
   until the answer sticks, and stops the moment it does.

   AND THE FOCUS HAS TO STAY INSIDE, which the first version of this did
   not do. Measured on the owned performer page, 257 at 1600 dark, a real
   click on Delete and one real Tab: `document.activeElement` was `BODY`
   while `.modal.show` was still 1. Cancel is the LAST focusable in the
   dialog, so a forward Tab walks off the end of it and the keyboard is
   in the page behind a dialog that still covers it, with nothing to say
   so. react-bootstrap's own `enforceFocus` is supposed to answer this
   and does not here: it pulls focus back when something outside the
   modal RECEIVES focus, and walking off the end gives focus to nothing.

   So Tab wraps, and it wraps to the MODAL ITSELF rather than round to
   the first focusable. react-bootstrap gives the modal `tabindex="-1"`
   for exactly this, and it is the stop that keeps the safety the initial
   focus bought: the footer is confirm-first, so wrapping round to the
   first focusable would put Delete one blind Tab from the dialog
   opening, which is the defect the initial focus was moved to fix. From
   the modal, Tab carries on into the footer natively (Delete, then
   Cancel) so the destructive button stays reachable by keyboard without
   ever being the first thing the keyboard lands on, and Enter on the
   modal itself does nothing at all.
*/
const TRIES = 30;
const EVERY = 50;

const FOCUSABLE =
    'a[href],area[href],input:not([disabled]),select:not([disabled]),' +
    'textarea:not([disabled]),button:not([disabled]),iframe,object,embed,' +
    '[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';

function topModal(): HTMLElement | null {
    const modals = document.querySelectorAll(".modal.show");
    return (modals[modals.length - 1] as HTMLElement | undefined) || null;
}

function focusables(modal: HTMLElement): HTMLElement[] {
    const all = Array.prototype.slice.call(
        modal.querySelectorAll(FOCUSABLE)
    ) as HTMLElement[];
    /* A control that is there but not showing is not a tab stop. */
    return all.filter((el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length));
}

export function useCancelFocus(open: boolean): void {
    useEffect(() => {
        if (!open) return undefined;

        let tries = 0;
        const t = window.setInterval(() => {
            tries += 1;
            if (tries > TRIES) {
                window.clearInterval(t);
                return;
            }
            try {
                /* The topmost open modal, and the last button in its
                   footer. Stash's AlertModal always ends its footer with
                   Cancel; taking the last one rather than matching on a
                   variant class keeps this working if the confirm button
                   is ever given a different variant. */
                const modal = topModal();
                if (!modal) return;
                const buttons = modal.querySelectorAll(".modal-footer button");
                const cancel = buttons[buttons.length - 1] as HTMLElement | undefined;
                if (!cancel) return;
                cancel.focus();
                if (document.activeElement === cancel) window.clearInterval(t);
            } catch {
                window.clearInterval(t);
            }
        }, EVERY);

        /* The trap. Capture, on the document, so it answers before
           anything in the dialog can and before the browser moves the
           focus itself. */
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== "Tab" || e.altKey || e.ctrlKey || e.metaKey) return;
            let modal: HTMLElement | null = null;
            let stops: HTMLElement[] = [];
            try {
                modal = topModal();
                if (!modal) return;
                stops = focusables(modal);
            } catch {
                return;
            }
            if (!stops.length) return;
            const active = document.activeElement as HTMLElement | null;
            const inside = !!(active && modal.contains(active));
            const at = active ? stops.indexOf(active) : -1;

            /* Off the end, either end, or adrift outside the dialog
               entirely: the modal takes the focus. */
            if (!inside) {
                e.preventDefault();
                modal.focus();
                return;
            }
            if (active === modal) {
                /* Backwards from the modal would leave it, so it wraps
                   to the last stop; forwards is the browser's own walk
                   into the footer and is left alone. */
                if (e.shiftKey) {
                    e.preventDefault();
                    stops[stops.length - 1].focus();
                }
                return;
            }
            if (!e.shiftKey && at === stops.length - 1) {
                e.preventDefault();
                modal.focus();
                return;
            }
            if (e.shiftKey && at === 0) {
                e.preventDefault();
                modal.focus();
            }
        };

        document.addEventListener("keydown", onKeyDown, true);

        return () => {
            window.clearInterval(t);
            document.removeEventListener("keydown", onKeyDown, true);
        };
    }, [open]);
}
