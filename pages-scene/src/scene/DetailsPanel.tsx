import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { formattedMessage, pluginApi, stashComponent } from "../plugin-api";
import { onBodyClassChange, sceneMetaHidden } from "../settings";
import { AppLink } from "./Link";
import { CreditRow } from "./CreditRow";
import { TagRow } from "./TagRow";
import { LESS_LABEL, MORE_LABEL } from "./types";
import type { SceneData } from "./types";

/*
   The Details tab, which is the panel's own.

   Every other tab is Stash's component composed unchanged. This one is
   Refract's, because it is the tab the theme redesigned and the only one
   whose content the theme was rewriting node by node on every DOM
   mutation: cloning tag chips out of Stash's list, hiding the originals
   in place, appending a name run and a chevron inside a live performer
   row, and clamping a paragraph by adding a class to it.

   Reading order, and the reason for it. What the scene IS sits in the
   marquee above. This panel answers, in order: what it is about (the
   description), what it contains (the tags), and who is in it (the
   credit row, pinned to the foot). The record of the file itself, when
   it was made and by whom, is the quietest thing here and sits last but
   one, behind its own switch.
*/
/*
   How much empty pane it takes before the pin stops earning its keep.

   The credit row is pinned to the foot so the tag fold has a known
   amount of room, and on a scene with a description and two dozen tags
   that costs nothing: the fold fills the pane and the pin absorbs the
   remainder. On a sparse scene it opens a band of nothing in the MIDDLE
   of the pane with no rule, ground or label to say the lower island is a
   foot. Measured: 445px on 17783 (one tag, one performer) and 616px on
   17189, and `findScenes(title IS_NULL, performer_count 0, tag_count 0)`
   matches 14,509 scenes on this instance.

   So the pin is conditional on there being something to pin against. The
   measured distribution is bimodal, because the fold either fills the
   pane or cannot: every scene measured came in under 12px of slack or
   over 400, so the threshold is not a delicate number. 48px is one
   collapsed credit row plus a section gap, which is the point at which a
   gap stops reading as spacing.
*/
const LOOSE_SLACK = 48;

export const DetailsPanel: React.FC<{
    scene: SceneData;
    onEdit: () => void;
}> = ({ scene, onEdit }) => {
    const CustomFields = stashComponent<{
        values?: Record<string, unknown> | null;
        fullWidth?: boolean;
    }>("CustomFields");

    const customFields = scene.custom_fields;
    const hasCustomFields = !!(
        customFields && Object.keys(customFields).length > 0
    );

    const columnRef = useRef<HTMLDivElement | null>(null);
    const loose = usePinSlack(columnRef);

    /* Nothing but the record, or not even that. 6.22 rule 3: an empty
       screen says what would fill it and offers the action. */
    const bare =
        !scene.details &&
        !scene.tags.length &&
        !scene.performers.length &&
        !hasCustomFields;

    return (
        <div
            className={"refract-sp-details" + (loose ? " is-loose" : "")}
            ref={columnRef}
        >
            {bare ? (
                <section className="refract-sp-invite">
                    <p>This scene has no description, tags or performers yet.</p>
                    <button type="button" className="refract-sp-more" onClick={onEdit}>
                        Edit
                    </button>
                </section>
            ) : null}
            <Description details={scene.details} />
            <TagRow tags={scene.tags} />
            {hasCustomFields && CustomFields ? (
                <div className="refract-sp-custom">
                    <CustomFields values={customFields} fullWidth />
                </div>
            ) : null}
            <MetaStrip scene={scene} />
            <div className="refract-sp-credit-slot">
                <CreditRow performers={scene.performers} ageFromDate={scene.date} />
            </div>
        </div>
    );
};

/*
   Is the pin opening a band of nothing?

   Measured pin-independently, which matters: with the pin on, the slot's
   auto margin absorbs the slack, so the pane's own scrollHeight says
   nothing. What is read instead is the bottom of the element BEFORE the
   slot, which the pin does not move, plus the slot's own height, which
   the pin does not change. So the answer cannot depend on itself and the
   class cannot oscillate.

   Re-measured on the same signals the tag fold watches, for the same
   reason: the pane resizes when the star rating opens, and the reserve
   changes when the metadata switch removes the record.
*/
function usePinSlack(ref: React.MutableRefObject<HTMLDivElement | null>): boolean {
    const [loose, setLoose] = useState(false);

    const rafRef = useRef<number>(0);
    const aliveRef = useRef<boolean>(true);
    useEffect(() => () => {
        aliveRef.current = false;
        if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    }, []);

    useLayoutEffect(() => {
        const column = ref.current;
        if (!column) return undefined;
        const measure = () => {
            const slot = column.querySelector(
                ".refract-sp-credit-slot"
            ) as HTMLElement | null;
            const port = scrollPortOf(column);
            if (!slot || !port || !port.clientHeight) return;
            const gap = parseFloat(window.getComputedStyle(column).rowGap || "0") || 0;
            const prev = slot.previousElementSibling as HTMLElement | null;
            const above = prev
                ? prev.getBoundingClientRect().bottom + gap
                : column.getBoundingClientRect().top;
            const natural = above + slot.offsetHeight;
            const slack = port.getBoundingClientRect().bottom - natural;
            setLoose(slack > LOOSE_SLACK);
        };
        /* Deferred out of the observation cycle for the reason the tag
           fold's is: the two answers move each other's inputs, and doing
           the work inside the delivery raised Chrome's undelivered
           notifications error twice per load. */
        const later = () => {
            if (rafRef.current) return;
            rafRef.current = window.requestAnimationFrame(() => {
                rafRef.current = 0;
                if (aliveRef.current) measure();
            });
        };

        measure();
        if (typeof ResizeObserver === "undefined") return undefined;
        const port = scrollPortOf(column);
        const ro = new ResizeObserver(later);
        if (port) ro.observe(port);
        ro.observe(column);
        /* Every child, not just the column. The column is `flex: 1 1
           auto` in a fixed-height pane, so it does not resize when the
           tag fold settles; the TAG SECTION does. Measured before this
           line went in: 103836 read 14.6px of slack and was still
           carrying the loose class it was given at 8 chips. Sizes only,
           so a change of position cannot feed this back into itself. */
        for (const child of Array.prototype.slice.call(
            column.children
        ) as Element[]) {
            ro.observe(child);
        }
        let mo: MutationObserver | null = null;
        if (typeof MutationObserver !== "undefined") {
            mo = new MutationObserver(later);
            mo.observe(column, { childList: true });
        }
        return () => {
            ro.disconnect();
            if (mo) mo.disconnect();
        };
    });

    return loose;
}

/* The nearest ancestor that actually scrolls; the same walk the tag fold
   uses, and for the same reason (6.10: ask the element, never the
   stylesheet). */
function scrollPortOf(el: HTMLElement): HTMLElement | null {
    let node: HTMLElement | null = el.parentElement;
    while (node && node !== document.body) {
        const oy = window.getComputedStyle(node).overflowY;
        if ((oy === "auto" || oy === "scroll") && node.clientHeight > 0) return node;
        node = node.parentElement;
    }
    return null;
}

/*
   The description.

   Free user text never sets a panel's height (6.4). A 1,838px
   description once pushed everything under it out of an 890px panel with
   no signal that anything was there. So it gets a budget of four lines
   and a disclosure, and the disclosure appears only when the text
   actually exceeds the budget, which is measured rather than guessed at
   from a character count: the same 300 characters are three lines or six
   depending on where they break.
*/
const Description: React.FC<{ details?: string | null }> = ({ details }) => {
    const [open, setOpen] = useState(false);
    const [clamped, setClamped] = useState(false);
    const ref = useRef<HTMLParagraphElement | null>(null);

    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) {
            setClamped(false);
            return undefined;
        }
        const read = () => setClamped(el.scrollHeight - el.clientHeight > 1);
        read();
        if (typeof ResizeObserver === "undefined") return undefined;
        /* Deferred out of the observation cycle: reading the clamp
           mounts or unmounts the disclosure, which resizes the section
           the pane's other observers watch, and Chrome reports that as
           an undelivered notification. Measured, this was the last of
           three such errors the panel was raising per load. */
        let pending = 0;
        const later = () => {
            if (pending) return;
            pending = window.requestAnimationFrame(() => {
                pending = 0;
                read();
            });
        };
        const ro = new ResizeObserver(later);
        ro.observe(el);
        return () => {
            ro.disconnect();
            if (pending) window.cancelAnimationFrame(pending);
        };
    }, [details]);

    const toggle = useCallback(() => setOpen((o) => !o), []);

    if (!details) return null;

    return (
        <section className="refract-sp-description">
            <p className={"refract-sp-desc" + (open ? " is-open" : "")} ref={ref}>
                {details}
            </p>
            {clamped || open ? (
                <button
                    type="button"
                    className="refract-sp-more"
                    aria-expanded={open}
                    onClick={toggle}
                >
                    {open ? LESS_LABEL : MORE_LABEL}
                    <span className="refract-sp-hook">
                        {" of the description"}
                    </span>
                </button>
            ) : null}
        </section>
    );
};

/*
   The record: created, updated, scene code, director.

   These four were hidden unconditionally for a long time on a comment
   claiming a user preference that did not exist, and Created at and
   Updated at appear nowhere else in the application. They are back,
   behind a real switch that defaults to shown, and the switch is the
   theme's existing `refract.hideSceneMeta`, so the owned panel and the
   patched one obey the same control.

   The director is a link, as Stash's is, built from Stash's own
   NavUtils so the filter it lands on is byte-identical to Stash's.
*/
const MetaStrip: React.FC<{ scene: SceneData }> = ({ scene }) => {
    const [shown, setShown] = useState(() => !sceneMetaHidden());

    /* The switch is a body class, and the class is what this follows.

       The first draft listened for a `refract:settings` document event.
       refract.js never dispatches one, so the strip stayed drawn until
       the next navigation while the patched panel, which is a CSS rule
       over the same class, changed at once. Measured: the record left
       the pane in the same tick as the switch. The event listener is
       kept as well, so a refract.js that grows the contract is heard
       too. */
    useEffect(() => {
        const onChange = () => setShown(!sceneMetaHidden());
        const off = onBodyClassChange(onChange);
        document.addEventListener("refract:settings", onChange);
        return () => {
            off();
            document.removeEventListener("refract:settings", onChange);
        };
    }, []);

    const directorUrl = useMemo(() => directorLink(scene.director), [scene.director]);

    if (!shown) return null;

    const rows: React.ReactNode[] = [];
    if (scene.created_at) {
        rows.push(
            <Fact key="created" label={<Label id="created_at" />} value={formatDateTime(scene.created_at)} />
        );
    }
    if (scene.updated_at) {
        rows.push(
            <Fact key="updated" label={<Label id="updated_at" />} value={formatDateTime(scene.updated_at)} />
        );
    }
    if (scene.code) {
        rows.push(<Fact key="code" label={<Label id="scene_code" />} value={scene.code} />);
    }
    if (scene.director) {
        rows.push(
            <Fact
                key="director"
                label={<Label id="director" />}
                value={
                    directorUrl ? (
                        <AppLink to={directorUrl}>{scene.director}</AppLink>
                    ) : (
                        scene.director
                    )
                }
            />
        );
    }

    if (!rows.length) return null;

    return <dl className="refract-sp-record">{rows}</dl>;
};

/*
   A record label, in Stash's words.

   All four of these lines exist in Stash's own scene panel and carry a
   message id there (`SceneDetailPanel.tsx` at v0.31.1: `created_at`,
   `updated_at`, `scene_code`, `director`), so the owned panel reads them
   out of Stash's catalogue rather than writing English of its own. That
   settles the wording question too: `scene_code` is "Studio Code", and
   `Code` on a panel whose eyebrow is the studio's name read as the
   scene's code when the field is the studio's.

   The English fallback is the same catalogue's en-GB text, for a Stash
   that does not publish react-intl.
*/
const LABEL_FALLBACK: Record<string, string> = {
    created_at: "Created At",
    updated_at: "Updated At",
    scene_code: "Studio Code",
    director: "Director",
};

const Label: React.FC<{ id: string }> = ({ id }) => {
    const FormattedMessage = formattedMessage();
    if (!FormattedMessage) return <>{LABEL_FALLBACK[id] || id}</>;
    return <FormattedMessage id={id} />;
};

const Fact: React.FC<{ label: React.ReactNode; value: React.ReactNode }> = ({ label, value }) => (
    <div className="refract-sp-fact">
        <dt>{label}</dt>
        <dd>{value}</dd>
    </div>
);

interface NavUtilsShape {
    makeDirectorScenesUrl?: (director: string) => string;
}

function directorLink(director?: string | null): string | undefined {
    if (!director) return undefined;
    const api = pluginApi();
    const nav = (api && api.utils && (api.utils as Record<string, unknown>).NavUtils) as
        | NavUtilsShape
        | undefined;
    if (!nav || typeof nav.makeDirectorScenesUrl !== "function") return undefined;
    try {
        return nav.makeDirectorScenesUrl(director);
    } catch {
        return undefined;
    }
}

function formatDateTime(value: string): string {
    try {
        const d = new Date(value);
        if (isNaN(d.getTime())) return value;
        return new Intl.DateTimeFormat(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        }).format(d);
    } catch {
        return value;
    }
}
