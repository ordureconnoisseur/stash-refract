import React, { useCallback, useEffect, useRef, useState } from "react";
import { useCancelFocus } from "../confirmFocus";
import { useRatingKeybinds } from "../keybinds";
import { formattedMessage, stashComponent, warnOnce } from "../plugin-api";
import {
    canDestroyStudio,
    stashService,
    useHistory,
    useRatingSystemOptions,
    useStudioDestroy,
    useStudioUpdate,
} from "../stash-service";
import { ratingDisplay, tierFor } from "./format";
import type { StudioData } from "./types";

/*
   The action row.

   Stash's `DetailsEditNavbar` carries Edit, Auto Tag and Delete on this
   page (and nothing else: Merge and Submit draft are the performer
   page's, not the studio's, so there is no "More actions" door to build
   here). Auto tag and Delete are Stash's own mutations, reached through
   StashService so Apollo's cache stays honest. Edit is a door back to
   Stash's own form, which is the whole of the edit decision on this page
   and is described in StudioRoute.

   The row is the shared entity header's (canvas, 2026-10-20): Edit, one
   more action, and a "..." menu. Delete is the menu's one item here,
   last and in red, as it is on the performer page, and it still goes
   through Stash's own confirmation modal. It sat inline as a quiet
   danger button, which 6.5 permits; the user ruled it into the menu on
   2026-10-26 so every entity page carries the same three controls.
*/

/*
   Auto tag rewrites metadata across the library from file paths, cannot
   be undone, and can match the wrong thing. Stash therefore confirms it
   first and labels the button with an ellipsis to say so. This page fired
   the mutation straight off the click and dropped the ellipsis, so the
   label was honest about a dialog that did not exist and the safeguard
   was gone. Both are back: Stash's own three lines of warning, through
   Stash's own AlertModal, under Stash's own label. The tag page carries
   the same block for the same reason and this is a copy of it.
*/
const AUTO_TAG_MESSAGE_IDS = [
    "config.tasks.auto_tag_based_on_filenames",
    "config.tasks.auto_tag_confirm",
    "config.tasks.auto_tag_warning",
];

/* The same three lines in English, for a Stash that does not publish
   react-intl. Stash's own wording, so the two paths say one thing. */
const AUTO_TAG_FALLBACK = [
    "Auto tag content based on file paths.",
    "This will attempt to match your content against existing metadata.",
    "This process cannot be undone and may produce incorrect matches.",
];

const AutoTagWarning: React.FC = () => {
    const FormattedMessage = formattedMessage();
    if (!FormattedMessage) {
        return (
            <>
                {AUTO_TAG_FALLBACK.map((line) => (
                    <p key={line}>{line}</p>
                ))}
            </>
        );
    }
    return (
        <>
            {AUTO_TAG_MESSAGE_IDS.map((id) => (
                <p key={id}>
                    <FormattedMessage id={id} />
                </p>
            ))}
        </>
    );
};
export const ActionBar: React.FC<{
    studio: StudioData;
    onEdit: () => void;
}> = ({ studio, onEdit }) => {
    const [confirming, setConfirming] = useState(false);
    const [confirmingAutoTag, setConfirmingAutoTag] = useState(false);
    const [busy, setBusy] = useState(false);
    const svc = stashService();
    const AlertModal = stashComponent<{
        text: React.ReactNode;
        show?: boolean;
        confirmVariant?: string;
        confirmButtonText?: string;
        onConfirm: () => void;
        onCancel: () => void;
    }>("AlertModal");

    /* The keyboard lands on Cancel, not on the irreversible half.
       `AlertModal` renders its footer confirm-first and react-bootstrap
       starts the focus on the dialog itself, so before this the first
       Tab reached Confirm and Tab then Enter ran the job: measured here,
       `MetadataAutoTag {"studios":["464"]}` from the Auto tag dialog and
       `StudioDestroy {"id":"464"}` plus a push to /studios from Delete.
       The module is the performer page's, copied byte for byte, so the
       owned pages answer this one way. Both of this page's
       confirmations take it. */
    useCancelFocus(confirmingAutoTag);
    useCancelFocus(confirming);

    const autoTag = useCallback(() => {
        setConfirmingAutoTag(false);
        const fn = svc.mutateMetadataAutoTag;
        if (!fn) return;
        setBusy(true);
        fn({ studios: [studio.id] })
            .catch((e) => warnOnce("could not start auto tagging", e))
            .then(() => setBusy(false));
    }, [svc, studio.id]);

    const [destroyStudio] = useStudioDestroy(studio.id);
    const history = useHistory();

    const confirmDelete = useCallback(() => {
        setConfirming(false);
        if (!canDestroyStudio) return;
        destroyStudio({ variables: {} })
            /* The studio this page renders no longer exists, so staying
               here would show Stash's loader failing to find it. Same
               destination Stash's own delete uses. */
            .then(() => history.push("/studios"))
            .catch((e) => warnOnce("could not delete studio", e));
    }, [destroyStudio, history]);

    return (
        <div className="refract-sr-action-row details-edit">
            <button
                type="button"
                className="btn btn-primary refract-sr-edit"
                onClick={onEdit}
            >
                Edit
            </button>
            <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmingAutoTag(true)}
                disabled={
                    busy ||
                    !svc.mutateMetadataAutoTag ||
                    !!studio.ignore_auto_tag ||
                    !AlertModal
                }
                title={
                    studio.ignore_auto_tag
                        ? "Auto tagging is switched off for this studio"
                        : undefined
                }
            >
                Auto tag&#8230;
            </button>
            <MoreMenu
                items={
                    canDestroyStudio
                        ? [{ key: "delete", label: "Delete studio\u2026", danger: true, run: () => setConfirming(true) }]
                        : []
                }
            />
            {AlertModal ? (
                <AlertModal
                    show={confirming}
                    text={"Delete " + studio.name + "?"}
                    confirmVariant="danger"
                    confirmButtonText="Delete"
                    onConfirm={confirmDelete}
                    onCancel={() => setConfirming(false)}
                />
            ) : null}
            {AlertModal ? (
                <AlertModal
                    show={confirmingAutoTag}
                    text={<AutoTagWarning />}
                    confirmVariant="danger"
                    onConfirm={autoTag}
                    onCancel={() => setConfirmingAutoTag(false)}
                />
            ) : null}
        </div>
    );
};

/*
   The rating control, in a wrapper whose React children never change.

   That is a contract, not an implementation detail. Advanced Rating
   appends its trigger inside this div with `insertAdjacentElement` and
   Ascension appends its badge after it, both with plain DOM calls
   against nodes React owns; a tree that reconciled past those nodes
   would destroy them.

   Quietened while it holds nothing. Measured: 1 of 2,401 studios here is
   rated and none is favourited, so on 2,400 pages this control is five
   identical grey placeholders, which is the 6.22 failure exactly. It is
   not removed, because rating a studio has to stay possible (P6); it
   comes back to full strength on hover, on focus and the moment a rating
   exists, so emphasis follows data (P3). The theme does the same thing
   with a `:has()` on Stash's star-fill classes; here the page knows the
   rating, so it is a class.
*/
export const QualityGroup: React.FC<{ studio: StudioData }> = ({ studio }) => {
    const RatingSystem = stashComponent<{
        value: number | null | undefined;
        onSetRating?: (value: number | null) => void;
        clickToRate?: boolean;
        withoutContext?: boolean;
        disabled?: boolean;
    }>("RatingSystem");

    const setRating = useSetRating(studio.id);

    useRatingKeybinds(setRating);

    if (!RatingSystem) return null;

    return (
        <div
            className={
                "quality-group refract-sr-quality" + (studio.rating100 ? "" : " is-unrated")
            }
        >
            <RatingSystem
                value={studio.rating100}
                onSetRating={setRating}
                clickToRate
                withoutContext
            />
        </div>
    );
};

function useSetRating(id: string) {
    const [updateStudio] = useStudioUpdate();
    return useCallback(
        (value: number | null) => {
            updateStudio({ variables: { input: { id, rating100: value } } }).catch((e) =>
                warnOnce("could not set rating", e)
            );
        },
        [id, updateStudio]
    );
}

/*
   The "..." menu. The performer page's menu, cut to what a studio has:
   Stash's studio row carries no Merge and no Submit draft, so the menu
   holds Delete alone. It is still a menu rather than an inline button so
   the row is the same three controls on every entity page.

   The keyboard answers it the way it answers the performer page's: the
   arrows walk the items, Escape and Tab close it, and focus goes back to
   the button that opened it. A press anywhere else closes it.
*/
interface MenuItem {
    key: string;
    label: string;
    run: () => void;
    danger?: boolean;
}

const MoreMenu: React.FC<{ items: MenuItem[] }> = ({ items }) => {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);

    const close = useCallback((restoreFocus: boolean) => {
        setOpen(false);
        if (restoreFocus && trigger.current) {
            try {
                trigger.current.focus();
            } catch {
                /* ignore */
            }
        }
    }, []);

    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e: MouseEvent) => {
            const t = e.target as Node | null;
            if (t && menu.current && menu.current.contains(t)) return;
            if (t && trigger.current && trigger.current.contains(t)) return;
            close(false);
        };
        document.addEventListener("mousedown", onDown, true);
        const first = menu.current && menu.current.querySelector<HTMLButtonElement>(".refract-sr-menu-item");
        if (first) {
            try {
                first.focus();
            } catch {
                /* ignore */
            }
        }
        return () => document.removeEventListener("mousedown", onDown, true);
    }, [open, close]);

    const onMenuKey = useCallback(
        (e: React.KeyboardEvent) => {
            const els = menu.current
                ? (Array.prototype.slice.call(
                      menu.current.querySelectorAll<HTMLButtonElement>(".refract-sr-menu-item")
                  ) as HTMLButtonElement[])
                : [];
            const at = els.indexOf(document.activeElement as HTMLButtonElement);
            const focusAt = (i: number) => {
                if (!els.length) return;
                els[((i % els.length) + els.length) % els.length].focus();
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
            } else if (e.key === "Tab") {
                close(false);
            }
        },
        [close]
    );

    if (!items.length) return null;

    return (
        <div className="dropdown refract-sr-more-menu">
            <button
                type="button"
                ref={trigger}
                id="refract-sr-more-trigger"
                className="btn btn-secondary refract-sr-more-trigger"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label="More actions"
                title="More actions"
                onClick={() => setOpen((o) => !o)}
                onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setOpen(true);
                    }
                }}
            >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="refract-sr-more-dots">
                    <circle cx="5" cy="12" r="1.8" />
                    <circle cx="12" cy="12" r="1.8" />
                    <circle cx="19" cy="12" r="1.8" />
                </svg>
            </button>
            <div
                ref={menu}
                role="menu"
                aria-labelledby="refract-sr-more-trigger"
                className={"dropdown-menu dropdown-menu-right refract-sr-menu" + (open ? " show" : "")}
                onKeyDown={onMenuKey}
            >
                {items.map((it) => (
                    <button
                        type="button"
                        key={it.key}
                        role="menuitem"
                        tabIndex={-1}
                        className={"dropdown-item refract-sr-menu-item" + (it.danger ? " is-danger" : "")}
                        onClick={() => {
                            close(false);
                            it.run();
                        }}
                    >
                        {it.label}
                    </button>
                ))}
            </div>
        </div>
    );
};

/*
   The rating, as the scene and performer pages state it: one chip that
   names the tier and the score, and opens the stars.

   It used to be five stars on every studio page, faded to 0.4 while
   empty because 2,400 of 2,401 studios here are unrated. The chip says
   "Rate" in that case, which is the same invitation at full strength and
   a fifth of the width. `QualityGroup` is still the one static child
   plugins append to; only Stash's own control inside it hides while the
   chip is closed.

   Escape and a press outside close it. The rating keys keep working.
*/
export const RatingControl: React.FC<{ studio: StudioData }> = ({ studio }) => {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);
    const chip = useRef<HTMLButtonElement>(null);
    const opts = useRatingSystemOptions();
    const starsMode = opts.type !== "decimal";

    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e: MouseEvent) => {
            const t = e.target as Node | null;
            if (t && box.current && box.current.contains(t)) return;
            setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape" && e.key !== "Esc") return;
            const t = e.target as Node | null;
            if (!(t && box.current && box.current.contains(t))) return;
            e.preventDefault();
            e.stopPropagation();
            setOpen(false);
            try {
                if (chip.current) chip.current.focus();
            } catch {
                /* ignore */
            }
        };
        document.addEventListener("mousedown", onDown, true);
        document.addEventListener("keydown", onKey, true);
        return () => {
            document.removeEventListener("mousedown", onDown, true);
            document.removeEventListener("keydown", onKey, true);
        };
    }, [open]);

    const r = studio.rating100;
    const rated = typeof r === "number" && r > 0;
    const tier = rated ? tierFor(r) : undefined;
    const value = rated ? ratingDisplay(r as number, starsMode) : "";
    const outOf = starsMode ? " of 5" : " of 10";
    const label = rated
        ? "Rated " + value + outOf + (tier ? ", " + tier : "") + ". Change rating"
        : "Not rated. Rate this studio";

    return (
        <div className={"refract-sr-rating" + (open ? " is-open" : "")} ref={box}>
            <button
                type="button"
                ref={chip}
                className="st-tier-chip refract-sr-tier-chip"
                aria-expanded={open}
                aria-label={label}
                title={label}
                data-tier={tier || ""}
                data-rated={rated ? "1" : "0"}
                onClick={() => setOpen((o) => !o)}
            >
                <span className="st-tier-name">{rated ? tier || "Rated" : "Rate"}</span>
                <span className="st-tier-value" hidden={!value}>
                    {value}
                </span>
            </button>
            <QualityGroup studio={studio} />
        </div>
    );
};
