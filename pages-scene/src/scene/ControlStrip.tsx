import React, { useCallback, useEffect, useMemo, useState } from "react";
import { stashComponent } from "../plugin-api";
import { useLoadablePanel } from "../loadable";
import { useStashConfiguration } from "../stash-service";
import { faBox, faEllipsisV, faEye, faThumbsUp } from "./icons";
import { ratingDisplay, tierFor } from "./format";
import { getPlayerPosition } from "./player";
import type { SceneOps } from "./operations";
import type { HandOverIntent } from "./SceneRoute";
import {
    removeThemeChrome,
    THEME_OP_MENU_ITEM,
    THEME_TRANSIENT_CHROME,
} from "./themeChrome";
import { OWNED_BODY_CLASS } from "./types";
import type { SceneData } from "./types";

/*
   One control strip.

   The theme's 1.24 panel puts every control of the scene into a single
   pill: the tier chip, the rating it discloses, the two counters, the
   organised toggle and the operations menu, in that order, with the
   right-hand group pushed to the edge. That composition is the theme's
   and is reproduced here exactly, because it is what ships.

   What is deliberately NOT reinvented: the class names of the controls
   Stash owns. `.scene-toolbar`, `.count-button` with its `.count-icon`
   and `.count-value`, `.organized-button`, `#operation-menu` inside a
   Bootstrap `.dropdown`, and `RatingSystem`'s own `.rating-stars` are
   kept verbatim, and that is load-bearing three times over:

   1. The theme's control-strip design is written against them, so the
      strip looks like the panel it replaces without a second stylesheet
      restating 300 lines.
   2. `setupOCounterLongPress` in refract.js gives `.count-button` a
      hold-to-decrement gesture that exists nowhere else. Renaming the
      class would silently remove a capability (P6).
   3. `initOperationMenuOverlay` replaces the Bootstrap dropdown with the
      theme's centred menu, and `initRatingInputSelectAll` fixes the
      decimal rating field. Both key on the same names.

   The tier chip is rendered here rather than injected, and it keeps its
   `.st-tier-chip` class for the same reason. refract.js's own builder
   finds the chip already present and updates nothing, because it derives
   the same label and value from the same rating; ours is computed from
   `rating100` in props rather than summed off star-fill classes, which
   is the arithmetic that read every tier one or two rungs low until it
   was corrected.
*/

const OPERATION_MENU_ID = "operation-menu";

export const ControlStrip: React.FC<{
    scene: SceneData;
    ops: SceneOps;
    onHandOver: (why?: HandOverIntent) => void;
}> = ({ scene, ops, onHandOver }) => {
    const { ui, sfwContentMode } = useStashConfiguration();
    const starsMode = (ui.ratingSystemOptions && ui.ratingSystemOptions.type) !== "decimal";
    const [ratingOpen, setRatingOpen] = useState(false);

    const RatingSystem = stashComponent<{
        value?: number | null;
        onSetRating: (v: number | null) => void;
        clickToRate?: boolean;
        withoutContext?: boolean;
    }>("RatingSystem");

    const ExternalPlayer = useLoadablePanel<{ scene: SceneData }>("ExternalPlayerButton");

    /*
       One control, one drawer. Advanced Rating ships its own inline
       panel as the strip's next sibling, so before the chip existed
       there were two disclosures for one subject. The chip drives both:
       clicking it opens the theme's star row and clicks the plugin's own
       trigger, which keeps the plugin's state the plugin's (P4).
    */
    const toggleRating = useCallback(() => {
        setRatingOpen((was) => {
            const next = !was;
            try {
                const trigger = document.querySelector(
                    ".scene-toolbar .adv-rating-btn"
                ) as HTMLElement | null;
                if (trigger) {
                    const panel = document.querySelector(".adv-rating-inline-panel");
                    const panelOpen = !!(panel && panel.classList.contains("open"));
                    if (panelOpen !== next) trigger.click();
                }
            } catch {
                /* ignore */
            }
            return next;
        });
    }, []);

    return (
        <div
            className={"scene-toolbar refract-sp-strip" + (ratingOpen ? " st-rating-open" : "")}
        >
            <TierChip
                rating100={scene.rating100}
                starsMode={starsMode}
                open={ratingOpen}
                onToggle={toggleRating}
            />
            <span className="scene-toolbar-group">
                {RatingSystem ? (
                    <RatingSystem
                        value={scene.rating100}
                        onSetRating={ops.setRating}
                        clickToRate
                        withoutContext
                    />
                ) : null}
            </span>
            <span className="scene-toolbar-group">
                {/* Stash renders this on phones and tablets only. The class is
                    how the strip finds it to give it the set's glyph. */}
                <span className="refract-sp-ext">
                    {ExternalPlayer ? <ExternalPlayer scene={scene} /> : null}
                </span>
                <span>
                    <CountButton
                        value={scene.play_count || 0}
                        title="Play Count"
                        icon={faEye}
                        onIncrement={ops.incrementPlay}
                    />
                </span>
                <span>
                    <CountButton
                        value={scene.o_counter || 0}
                        title="O Count"
                        icon={sfwContentMode ? faThumbsUp : undefined}
                        sweatDrops={!sfwContentMode}
                        dataAction="o-counter"
                        onIncrement={ops.incrementO}
                    />
                </span>
                <span>
                    <OrganizedButton
                        organized={!!scene.organized}
                        loading={ops.organizedLoading}
                        onClick={ops.toggleOrganized}
                    />
                </span>
                <span>
                    <OperationsMenu scene={scene} ops={ops} onHandOver={onHandOver} />
                </span>
            </span>
        </div>
    );
};

/*
   The tier chip: the rating's name and its number, and the disclosure
   that opens the stars. A rating high enough to have earned it is the
   one circumstance in which this theme raises its voice (P3, section 4),
   so the chip states the tier and the tier alone drives the colour;
   below 5.0 there is no tier and the chip is plain glass, which is
   deliberate and settled.
*/
const TierChip: React.FC<{
    rating100?: number | null;
    starsMode: boolean;
    open: boolean;
    onToggle: () => void;
}> = ({ rating100, starsMode, open, onToggle }) => {
    const rated = typeof rating100 === "number" && rating100 > 0;
    const tier = rated ? tierFor(rating100) : undefined;
    /* The exact strings refract.js writes, so that on a build whose
       theme JS is not yet gated the injector finds the label already
       right and writes nothing at all. */
    const label = rated ? tier || "Rated" : "Unrated";
    const value = rated ? ratingDisplay(rating100 as number, starsMode) : "";
    const outOf = starsMode ? " of 5" : " of 10";
    const title = rated
        ? "Rated " + value + outOf + (tier ? ", " + tier : "") + ". Click to change."
        : "Not rated. Click to rate.";

    return (
        <button
            type="button"
            className="st-tier-chip"
            aria-expanded={open}
            data-tier={tier || ""}
            data-rated={rated ? "1" : "0"}
            title={title}
            onClick={onToggle}
        >
            <span className="st-tier-name">{label}</span>
            <span className="st-tier-value" hidden={!value}>
                {value}
            </span>
        </button>
    );
};

/*
   Stash's CountButton, rebuilt from its own parts.

   `OCounterButton` and `ViewCountButton` are plain function components
   in `components/Shared/CountButton.tsx`: no `PatchComponent`, so no
   registry entry and nothing to compose. What IS registered is `Icon`
   and `SweatDrops`, the two glyphs they draw, so the rebuild is the
   markup only, kept identical down to the `title` attributes, which the
   theme's icon masks select on.

   A counter that happens to be clickable is a readout, not a button
   (6.5). The value and the glyph both increment, as Stash's do, and
   neither dresses as a primary control.
*/
const CountButton: React.FC<{
    value: number;
    title: string;
    icon?: unknown;
    sweatDrops?: boolean;
    dataAction?: string;
    onIncrement: () => void;
}> = ({ value, title, icon, sweatDrops, dataAction, onIncrement }) => {
    const Icon = stashComponent<{ icon: unknown; className?: string }>("Icon");
    const SweatDrops = stashComponent<Record<string, never>>("SweatDrops");

    const glyph = sweatDrops && SweatDrops ? (
        <SweatDrops />
    ) : Icon && icon ? (
        <Icon icon={icon} />
    ) : null;

    return (
        <div className="btn-group count-button increment-only" data-action={dataAction}>
            <button
                type="button"
                className="btn btn-secondary minimal count-icon"
                onClick={onIncrement}
                title={title}
            >
                {glyph}
            </button>
            <button
                type="button"
                className="btn btn-secondary minimal count-value"
                onClick={onIncrement}
            >
                <span>{value}</span>
            </button>
        </div>
    );
};

/* Stash's OrganizedButton, same markup and the same classes, because the
   theme styles the two states through them. */
const OrganizedButton: React.FC<{
    organized: boolean;
    loading: boolean;
    onClick: () => void;
}> = ({ organized, loading, onClick }) => {
    const Icon = stashComponent<{ icon: unknown; className?: string }>("Icon");
    if (loading) {
        return (
            <span
                className="spinner-border spinner-border-sm"
                role="status"
                aria-label="Saving"
            />
        );
    }
    return (
        <button
            type="button"
            title="Organized"
            aria-pressed={organized}
            className={
                "btn btn-secondary minimal organized-button " +
                (organized ? "organized" : "not-organized")
            }
            onClick={onClick}
        >
            {Icon && faBox ? <Icon icon={faBox} /> : null}
        </button>
    );
};

/*
   The operations menu.

   Every item Stash's own menu carries at v0.31.1, in Stash's own order:
   rescan (only with files), generate, generate thumbnail from the
   current frame, generate default thumbnail, submit to a Stash-box (only
   with one configured), merge, delete. The two thumbnail items moved
   into the edit panel on develop; the running server has them here, and
   dropping them would be the exact regression the hidden-inventory sweep
   exists to catch.

   Bootstrap's own Dropdown is used, so the markup is
   `div.dropdown > #operation-menu`, which is what refract.js's centred
   menu overlay keys on and what the strip's ordering rule selects.
*/
const OperationsMenu: React.FC<{
    scene: SceneData;
    ops: SceneOps;
    onHandOver: (why?: HandOverIntent) => void;
}> = ({ ops, onHandOver }) => {
    const Icon = stashComponent<{ icon: unknown; className?: string }>("Icon");
    const [open, setOpen] = useState(false);

    /* `SceneMergeModal` became a registered component after v0.31.1. On
       a server that has it the menu opens it here; on one that does not,
       the item hands the panel back to Stash's own AND opens Stash's own
       Merge from there, so the click still ends in a dialog rather than
       in a silent change of panel. Neither answer reimplements the
       dialog (P4). */
    const canMerge = !!stashComponent("SceneMergeModal");

    /*
       Escape closes the menu's STATE as well as its paint.

       `refract.js` replaces this dropdown with its own centred overlay
       and binds Escape to removing that overlay, so pressing Escape took
       the menu off the screen and left this component still holding
       `open`. Measured on 103836 at 1600 with a real key press:
       `.dropdown-menu.show` stayed at 1 (a `0, 0, 0, 0` box, because the
       theme hides the native menu) and `#operation-menu` still reported
       `aria-expanded="true"`, so assistive technology was told the menu
       was expanded when nothing was on screen, and the next click on the
       toggle was spent closing a menu that was already gone rather than
       opening one. On Stash's own panel the same key leaves 0 and
       "false", because React-Bootstrap's Dropdown owns the key there.
       This bundle draws the dropdown itself, so the key is this
       component's to answer.

       The key is not consumed: nothing is prevented and nothing is
       stopped, so Escape still reaches whatever else wants it, and the
       listener exists only while the menu is open.
    */
    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open]);

    /*
       A press that is not on an item dismisses the theme's overlay.

       `refract.js` replaces this dropdown with a scrim that fills the
       whole panel and a card centred in it, and it dismisses that scrim
       only when the press lands on the scrim ITSELF
       (`if (e.target === overlay)`). The card's own face dismisses
       nothing, and the card covers the kebab whenever the panel is short
       enough for the two to meet.

       Measured on 103836 at 390 x 844, dark, six real taps on the kebab,
       on the Markers tab: the card is drawn at `35, 305.3, 320, 285.8`,
       the kebab's centre is `354.8, 401.1`, and
       `document.elementFromPoint` there returns `DIV.st-op-menu-card`. So
       tap 2 landed on the card, nothing dismissed it, the blur closed
       THIS component, and taps 3 to 6 read `ov 1, items 7, ddShow 0,
       aria false` every time: seven menu items painted over a panel whose
       menu is closed, with no gesture left that clears them. On the
       Details tab the same panel is tall, the card is drawn at
       `35, 647.7` and the kebab's point is scrim, so the same six taps
       alternate 1, 0, 1, 0, 1, 0. It is the geometry that decides, which
       is why the answer is not a geometric one.

       So the panel answers the press the theme does not claim. The
       listener runs in the CAPTURE phase, before the theme's own, and
       leaves two presses alone: an item, which is an operation and
       belongs to the theme's own handler; and the kebab itself, which is
       the theme's trigger and which the theme's delegate already
       dismisses (pressing it while the overlay is up is how the overlay
       is meant to close). Everything else closes the overlay and this
       component together, so the paint and the state agree.

       Bound for the life of the strip rather than only while `open`: the
       blur that closes this component fires on the mousedown, so on a tap
       held longer than 150ms the component is already closed by the time
       the click arrives, and a listener bound to `open` would have been
       removed half way through the gesture that needs it.
    */
    useEffect(() => {
        const onPress = (e: MouseEvent) => {
            const body = document.body;
            if (!body || !body.classList.contains(OWNED_BODY_CLASS)) return;
            if (!document.querySelector(THEME_TRANSIENT_CHROME)) return;
            const t = e.target as Element | null;
            if (t && t.closest) {
                if (t.closest(THEME_OP_MENU_ITEM)) return;
                if (t.closest("#" + OPERATION_MENU_ID)) return;
            }
            removeThemeChrome(document);
            setOpen(false);
        };
        document.addEventListener("click", onPress, true);
        return () => document.removeEventListener("click", onPress, true);
    }, []);

    const items = useMemo(() => {
        const list: Array<{ key: string; label: string; run: () => void }> = [];
        if (ops.hasFiles) {
            list.push({ key: "rescan", label: "Rescan", run: ops.rescan });
        }
        list.push({ key: "generate", label: "Generate…", run: ops.openGenerate });
        list.push({
            key: "generate-screenshot",
            label: "Generate thumbnail from current",
            run: () => ops.generateScreenshot(getPlayerPosition()),
        });
        list.push({
            key: "generate-default",
            label: "Generate default thumbnail",
            run: () => ops.generateScreenshot(),
        });
        if (ops.hasStashBoxes) {
            list.push({
                key: "submit",
                label: "Submit to Stash-Box",
                run: ops.openDraft,
            });
        }
        list.push({
            key: "merge-scene",
            label: "Merge...",
            run: canMerge ? ops.openMerge : () => onHandOver("merge"),
        });
        list.push({ key: "delete-scene", label: "Delete", run: ops.openDelete });
        return list;
    }, [ops, canMerge, onHandOver]);

    return (
        <div className={"dropdown" + (open ? " show" : "")}>
            <button
                type="button"
                id={OPERATION_MENU_ID}
                className="btn btn-secondary minimal dropdown-toggle"
                title="Operations"
                aria-haspopup="true"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                onBlur={() => window.setTimeout(() => setOpen(false), 150)}
            >
                {Icon && faEllipsisV ? <Icon icon={faEllipsisV} /> : null}
            </button>
            <div
                className={"dropdown-menu bg-secondary text-white" + (open ? " show" : "")}
                aria-labelledby={OPERATION_MENU_ID}
            >
                {items.map((it) => (
                    <button
                        type="button"
                        key={it.key}
                        className="dropdown-item bg-secondary text-white"
                        onClick={() => {
                            setOpen(false);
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
