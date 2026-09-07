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
*/
const TRIES = 30;
const EVERY = 50;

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
                const modals = document.querySelectorAll(".modal.show");
                const modal = modals[modals.length - 1] as HTMLElement | undefined;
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

        return () => window.clearInterval(t);
    }, [open]);
}
