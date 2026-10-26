import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { stashComponent, warnOnce } from "../plugin-api";
import { useLoadable } from "../loadable";
import { useHistory, useStashBoxes } from "../stash-service";
import type { PerformerData } from "./types";

/*
   More actions.

   WHAT IT WAS. A button labelled "More actions" that handed the entire
   page back to Stash in view mode. One click and the layout the user was
   reading was replaced by a different one, with no menu, no explanation
   and no obvious way out. The author's words: "don't understand what
   that does, looks like it just breaks the page." The reasoning behind
   it was sound as far as it went (Merge and the draft submission are
   Stash's dialogs and P4 says do not reimplement them) but it answered
   "we do not draw these two controls" with "here is a different page",
   which is not a disclosure, it is a teleport.

   WHAT STASH ACTUALLY HAS. Measured on v0.31.1, performer 257, the real
   `.details-edit` row in view mode, left to right: Edit, an empty `div`,
   Auto tag..., Merge..., Submit to Stash-Box, Delete, then whatever
   plugins have injected. The empty `div` is `ImageInput` with
   `isEditing` false, which returns `<div />` and draws nothing: **Set
   image is not a view-mode control at all**, it lives inside the edit
   form, and the old comment on this row naming it as one of the three
   things behind the door was wrong. Edit is a peer button in our row, so
   Set image is exactly as reachable as it was.

   So the door hid two controls, and this menu is those two controls, in
   Stash's order, under Stash's words.

   HOW EACH ONE IS REACHED, in the order of preference the brief sets:

   - **Submit to Stash-Box** renders STASH'S OWN DIALOG here, with no
     hand-over. `SubmitStashBoxDraft` is not in `PluginApi.components`
     (it is not a `PatchComponent`) but it IS in
     `PluginApi.loadableComponents`, which is the same door Stash's own
     page uses, and it already takes `type: "performer"`. Nothing is
     reimplemented and nothing is replaced. The item is absent when no
     Stash-box is configured, which is what Stash does: its
     `PerformerSubmitButton` returns null on an empty `boxes`.

   - **Merge** cannot be reached that way on this Stash.
     `PerformerMergeModal` is a plain export of `PerformerMergeDialog.tsx`
     with no `PatchComponent` wrapper on v0.31.1 or on develop, and
     `loadableComponents.Performers` resolves to the route module, whose
     only export is the router. There is no door. So the item hands the
     page over AND presses Stash's own Merge button the moment its row
     exists (`PerformerRoute`, the merge intent), so what the user sees
     is the merge dialog rather than a bare page, and the page comes back
     when the dialog closes. The check for a registered
     `PerformerMergeModal` is kept and preferred: the moment a Stash
     ships one, this item stops handing over and opens it here, with no
     change to this file. It is not exercised on v0.31.1 and says so.

   Nothing here owns any state Stash owns (P4): the merge and the draft
   submission are Stash's dialogs firing Stash's mutations through
   Stash's own cache updates.
*/

export type MoreIntent = "merge";

interface MenuItem {
    key: string;
    label: string;
    run: () => void;
    /* Drawn in the danger colour, after a divider, last. */
    danger?: boolean;
}

const TRIGGER_ID = "refract-pr-more-trigger";

export const MoreActions: React.FC<{
    performer: PerformerData;
    onHandOver: (why: MoreIntent) => void;
    /* Delete lives here, last and in red (DESIGN_SYSTEM 6.5: destructive
       actions sit in a menu outside an edit context). Absent when this
       Stash cannot delete a performer. The confirmation is the action
       row's, which owns Stash's AlertModal. */
    onDelete?: () => void;
}> = ({ performer, onHandOver, onDelete }) => {
    const [open, setOpen] = useState(false);
    /* Which end of the menu takes focus when it opens. A pointer open
       takes the first item too: Chrome matches `:focus-visible` only
       after a real key, so the ring the keyboard needs is invisible to
       the mouse. */
    const [focusEnd, setFocusEnd] = useState<"first" | "last">("first");
    const [mergeOpen, setMergeOpen] = useState(false);
    const [draftOpen, setDraftOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);
    const history = useHistory();
    const boxes = useStashBoxes();

    /* Stash's own dialogs. Neither is reimplemented and neither is
       mounted before this Stash has it: the merge modal is absent on
       v0.31.1 and the draft dialog arrives on its own chunk. */
    const MergeModal = stashComponent<{
        show: boolean;
        onClose: (mergedID?: string) => void;
        performers: PerformerData[];
    }>("PerformerMergeModal");

    const SubmitDraft = useLoadable<{
        type: "scene" | "performer";
        entity: unknown;
        boxes: Array<{ name: string; endpoint: string }>;
        show: boolean;
        onHide: () => void;
    }>("SubmitStashBoxDraft");

    const closeMerge = useCallback(
        (mergedID?: string) => {
            setMergeOpen(false);
            /* The merge destination defaults to this performer and the
               user may change it, in which case the page has to follow
               the survivor. Stash's own page replaces rather than
               pushes, so Back does not return to a performer that no
               longer exists. */
            if (mergedID !== undefined && mergedID !== performer.id) {
                history.replace("/performers/" + mergedID);
            }
        },
        [history, performer.id]
    );

    const items: MenuItem[] = useMemo(() => {
        const list: MenuItem[] = [];
        /* Stash's order: Merge, then Submit. Stash's words, in the
           theme's punctuation: the ellipsis says a dialog follows, which
           is the same promise "Auto tag..." makes one button to the
           left. */
        list.push({
            key: "merge",
            label: "Merge…",
            run: MergeModal ? () => setMergeOpen(true) : () => onHandOver("merge"),
        });
        if (boxes.length > 0 && SubmitDraft) {
            list.push({
                key: "draft",
                label: "Submit to Stash-Box",
                run: () => setDraftOpen(true),
            });
        }
        if (onDelete) {
            list.push({
                key: "delete",
                label: "Delete performer…",
                run: onDelete,
                danger: true,
            });
        }
        return list;
    }, [MergeModal, SubmitDraft, boxes.length, onHandOver, onDelete]);

    /* Focus lands on the button that opened the menu, which is where the
       user's attention already is, and it lands there whether the menu
       was dismissed or used. Nothing else in the row moves. */
    const close = useCallback((restoreFocus: boolean) => {
        setOpen(false);
        if (!restoreFocus) return;
        const el = trigger.current;
        if (el) {
            try {
                el.focus();
            } catch {
                /* ignore */
            }
        }
    }, []);

    /*
       A press anywhere that is not this menu closes it.

       Capture phase and `mousedown` rather than `click`: a press that
       starts outside and ends inside should still dismiss, and a control
       elsewhere on the page that opens its own surface must not find a
       menu of ours still painted over it. The listener exists only while
       the menu is open. Focus is NOT restored here, because the user has
       already chosen where to put it.
    */
    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e: MouseEvent) => {
            const t = e.target as Node | null;
            if (t && menu.current && menu.current.contains(t)) return;
            if (t && trigger.current && trigger.current.contains(t)) return;
            close(false);
        };
        document.addEventListener("mousedown", onDown, true);
        return () => document.removeEventListener("mousedown", onDown, true);
    }, [open, close]);

    /*
       The keyboard, as a menu button is expected to answer it.

       Escape closes and gives the button its focus back. Tab closes:
       a menu is a transient surface and tabbing past it should reach the
       next control in the row, not walk the menu. The arrows roll round,
       Home and End jump, and every item carries `tabIndex -1` so the
       menu is one stop on the tab ring rather than one per item.

       Bound on the menu's own subtree rather than the document, so
       nothing here can swallow a key meant for the page. Escape is the
       one exception and it is prevented, because the same key is what
       `useEscapeToReturn` would otherwise read as "undo the hand-over"
       on a page that has not handed anything over.
    */
    const onMenuKey = useCallback(
        (e: React.KeyboardEvent) => {
            const els = menu.current
                ? (Array.prototype.slice.call(
                      menu.current.querySelectorAll<HTMLButtonElement>(".refract-pr-menu-item")
                  ) as HTMLButtonElement[])
                : [];
            const at = els.indexOf(document.activeElement as HTMLButtonElement);
            const focusAt = (i: number) => {
                if (!els.length) return;
                const n = ((i % els.length) + els.length) % els.length;
                try {
                    els[n].focus();
                } catch {
                    /* ignore */
                }
            };
            if (e.key === "Escape" || e.key === "Esc") {
                e.preventDefault();
                e.stopPropagation();
                close(true);
            } else if (e.key === "ArrowDown") {
                e.preventDefault();
                focusAt(at + 1);
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                focusAt(at - 1);
            } else if (e.key === "Home") {
                e.preventDefault();
                focusAt(0);
            } else if (e.key === "End") {
                e.preventDefault();
                focusAt(els.length - 1);
            } else if (e.key === "Tab") {
                close(false);
            }
        },
        [close]
    );

    /* The trigger answers the keys that OPEN a menu. Enter and Space are
       the button's own activation and already toggle it; the arrows open
       it at the end the user asked for. */
    const onTriggerKey = useCallback((e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setFocusEnd("first");
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            setFocusEnd("last");
        } else if (e.key === "Escape" || e.key === "Esc") {
            setOpen(false);
        }
    }, []);

    useEffect(() => {
        if (!open) return;
        const els = menu.current
            ? (Array.prototype.slice.call(
                  menu.current.querySelectorAll<HTMLButtonElement>(".refract-pr-menu-item")
              ) as HTMLButtonElement[])
            : [];
        const el = focusEnd === "last" ? els[els.length - 1] : els[0];
        if (el) {
            try {
                el.focus();
            } catch {
                /* ignore */
            }
        }
    }, [open, focusEnd]);

    const runItem = useCallback(
        (item: MenuItem) => {
            close(false);
            try {
                item.run();
            } catch (e) {
                warnOnce("could not run " + item.key, e);
            }
        },
        [close]
    );

    return (
        /* `show-carat` is Stash's own opt-in, not a class of ours:
           `_theme.scss` turns Bootstrap's caret OFF with
           `:not(.show-carat) > .dropdown-toggle::after { content: none }`
           and every toggle that wants one adds it to the parent. Measured
           without it, the trigger was 95.16 wide with `content: "none"`
           on its own `::after`, so it read as a button that acts rather
           than one that discloses, which is the whole complaint this
           lane exists to answer. With it, the caret is Stash's, sized by
           the text box and coloured by `currentColor`, which is 6.12's
           rule for free. */
        <div className="dropdown refract-pr-more-menu">
            {/* Three dots, not the words and a caret: the shared header
                keeps the row to Edit, one more action and this, and the
                dots are the menu glyph the canvas gives every entity
                (2026-10-20). The name stays on aria-label and title. */}
            <button
                type="button"
                id={TRIGGER_ID}
                ref={trigger}
                className="btn btn-secondary refract-pr-more-trigger"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label="More actions"
                title="More actions"
                onClick={() => {
                    setFocusEnd("first");
                    setOpen((o) => !o);
                }}
                onKeyDown={onTriggerKey}
            >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="refract-pr-more-dots">
                    <circle cx="5" cy="12" r="1.8" />
                    <circle cx="12" cy="12" r="1.8" />
                    <circle cx="19" cy="12" r="1.8" />
                </svg>
            </button>
            <div
                ref={menu}
                role="menu"
                aria-labelledby={TRIGGER_ID}
                className={
                    "dropdown-menu dropdown-menu-right refract-pr-menu" + (open ? " show" : "")
                }
                onKeyDown={onMenuKey}
            >
                {items.map((it) => (
                    <React.Fragment key={it.key}>
                        {it.danger ? <div className="dropdown-divider" role="separator" /> : null}
                        <button
                            type="button"
                            role="menuitem"
                            tabIndex={-1}
                            className={
                                "dropdown-item refract-pr-menu-item" + (it.danger ? " is-danger" : "")
                            }
                            onClick={() => runItem(it)}
                        >
                            {it.label}
                        </button>
                    </React.Fragment>
                ))}
            </div>
            {/* Stash's dialogs, mounted only once this Stash has them.
                The merge modal is absent on v0.31.1, so this slot is
                empty there and the item hands over instead. */}
            {MergeModal ? (
                <MergeModal
                    show={mergeOpen}
                    onClose={closeMerge}
                    performers={[performer]}
                />
            ) : null}
            {SubmitDraft ? (
                <SubmitDraft
                    type="performer"
                    boxes={boxes}
                    entity={performer}
                    show={draftOpen}
                    onHide={() => setDraftOpen(false)}
                />
            ) : null}
        </div>
    );
};
