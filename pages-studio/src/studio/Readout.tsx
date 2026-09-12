import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { stashComponent } from "../plugin-api";
import { endpointBase, endpointHost, num, plain } from "./format";
import { RouteLink } from "./RouteLink";
import type { CustomFields as CustomFieldMap, StashId, StudioData } from "./types";

/*
   The record, such as it is.

   A studio carries almost nothing. Measured on this library: of 2,401
   studios, 1 has a rating and 1 has details, and the fragment's other
   text fields are a parent, some aliases, some tags and some Stash IDs.
   So the grid draws only what a studio actually has, balanced to
   `ceil(n / 2)` columns capped at six, exactly as the performer band
   does. A tile reading "Parent -" is a cell of nothing dressed as
   information, and a fixed table of them is what "why does it look so
   empty" was describing.

   The URL row Stash draws is deliberately absent, and it is the one
   subtraction on this page that needs saying out loud. Stash prints
   every external URL twice: once as an icon dropdown beside the name,
   and again as a full-width list of raw hrefs, which on Brazzers is
   236.59px of a 436.28px header, ten links deep. The theme hides the
   list; this page does not build one. The dropdowns carry all ten, so
   nothing is unreachable (P6, HIDDEN_INVENTORY REPLACED).
*/

interface Tile {
    key: string;
    label: string;
    value: React.ReactNode;
    wide?: boolean;
}

/*
   THE VALUE IS PRINTED, and that is round 5's first finding. The pill
   shortened `https://stashdb.org/graphql` to `stashdb.org`, which is the
   right call, and then put the identifier itself in the anchor's `title`
   and nowhere else. A Stash ID is a string people copy into a scraper, a
   bug report or a sibling instance's search box; a native tooltip cannot
   be selected, is unstyled, and arrives after the platform's delay, and
   the theme's own studio page prints the value as text. P6: moving a
   value behind a disclosure is legitimate, losing the ability to read it
   is not. The `title` goes with it, because a tooltip that repeats
   visible text is noise.

   The owned tag page took this exact shape at taggroup-fixes-3 R4, down
   to the class names, so the two pills stay one component in two
   bundles rather than two designs.
*/
function stashIdList(ids: StashId[]): React.ReactNode {
    return (
        <ul className="refract-sr-sid-list">
            {ids.map((s) => (
                <li key={s.endpoint + s.stash_id}>
                    <a
                        className="refract-sr-sid-pill"
                        href={endpointBase(s.endpoint) + "/studios/" + s.stash_id}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        {endpointHost(s.endpoint)}
                    </a>
                    <span className="refract-sr-sid-value">{s.stash_id}</span>
                </li>
            ))}
        </ul>
    );
}

export function buildTiles(studio: StudioData, wide: boolean): Tile[] {
    const t: Tile[] = [];
    const push = (key: string, label: string, value: React.ReactNode, wide?: boolean) => {
        if (value === null || value === undefined || value === "") return;
        t.push({ key, label, value, wide });
    };

    if (studio.parent_studio && studio.parent_studio.id) {
        push(
            "parent",
            "Part of",
            <RouteLink
                className="refract-sr-parent-link"
                to={"/studios/" + studio.parent_studio.id}
            >
                {studio.parent_studio.name}
            </RouteLink>
        );
    }

    /* No "Sites" tile. The band already says how many there are three
       times over: the scope segment reads "With all 21 sites", the
       network grid's disclosure reads "All 21 sites", and the tab strip
       carries the count. A fourth statement of one number is what 6.22
       rule 1 is about, and it was measured on the page before it came
       out. */

    /* The o count is a resolver over the studio's scenes, never written
       at studio level, so it is a read-out and must not dress as a
       button (6.5). Stash renders it as one, and on v0.31.1 often does
       not render it at all: its condition reads `showAllCounts &&
       o_counter_all`, and `o_counter_all` is not in that tag's fragment,
       so with "include sub-studio content" on the figure disappears
       entirely. Measured on OnlyFans, which has 55 and showed none.

       It follows the scope, like every other count in the band. */
    const o = wide ? studio.o_counter_all ?? studio.o_counter : studio.o_counter;
    if (o) push("o_counter", "O count", num(o));

    if (studio.scene_marker_count) {
        push("markers", "Markers", num(studio.scene_marker_count));
    }

    const ids = (studio.stash_ids || []).filter((s) => s && s.stash_id);
    if (ids.length) push("stash_ids", "Stash IDs", stashIdList(ids));

    return t;
}

export const ReadoutGrid: React.FC<{
    studio: StudioData;
    wide: boolean;
    /* The extension slot rides INSIDE the plate, as the shipped band
       does: one continuous surface, with the 1px gaps carrying the
       dividers all the way down. A slot below the plate would read as a
       second table. */
    extension?: React.ReactNode;
}> = ({ studio, wide, extension }) => {
    const tiles = buildTiles(studio, wide);
    /* `extension` is a React ELEMENT, and an element that renders null is
       still truthy. So `!extension` was never false and the plate drew
       itself over zero children: measured on 50 (SG-Video) and 49 (Lez
       Poo) as a 224 by 2 hairline at the band's content edge, a stray
       rule a quarter of the way across the band between the stars and
       whatever came next. 64 of this library's 2,401 studios have neither
       a parent nor a Stash ID and can reach it.

       The caller now passes nothing when the slot has nothing in it
       (`extensionHasContent`), so this test is about content rather than
       about whether a component was constructed. 6.22 rule 1: an empty
       slot carries information and a placeholder destroys it, and an
       empty plate is a placeholder for a table that does not exist. */
    if (!tiles.length && !extension) return null;
    /* CSS cannot count children, so the balance is computed here and
       handed over as an attribute the stylesheet reads. */
    /* A single read-out takes the row rather than half of it: two
       columns for one tile leaves a labelled cell beside a blank one,
       which is the empty-slot failure with extra steps. */
    const cols =
        tiles.length <= 1 ? 1 : Math.min(6, Math.max(2, Math.ceil(tiles.length / 2)));

    return (
        <div className="refract-sr-grid" data-refract-cols={cols}>
            {tiles.map((tile) => (
                <div
                    className={
                        "refract-sr-tile refract-sr-tile-" +
                        tile.key +
                        (tile.wide ? " is-wide" : "")
                    }
                    key={tile.key}
                >
                    <span className="refract-sr-tile-label">{tile.label}</span>
                    <span className="refract-sr-tile-value">{tile.value}</span>
                </div>
            ))}
            {extension}
        </div>
    );
};

/*
   Aliases, as chips.

   Stash draws them as a comma run and the theme already replaced that
   with chips on the performer page for the same reason: a run of names
   is a sentence, and these are a set. No budget here, unlike the
   performer band's: measured across this library the longest studio
   alias list is short enough that a one-row clamp would cost a control
   and hide nothing.
*/
export const AliasChips: React.FC<{ aliases?: string[] | null }> = ({ aliases }) => {
    const list = (aliases || []).filter(Boolean);
    if (!list.length) return null;
    return (
        <div className="refract-sr-alias">
            {list.map((a) => (
                <span className="refract-sr-alias-chip" key={a}>
                    {a}
                </span>
            ))}
        </div>
    );
};

/*
   Details: free user text, so the layout gives it a budget and a way out
   rather than letting it set the band's height (DESIGN_SYSTEM 6.4). A
   full-width row of its own, because a paragraph in a 187px tile is a
   column of single words. This is also HIDDEN_INVENTORY G4: the theme
   used to hide this field entirely and nothing else on the page carried
   it.

   The way out was missing until now, and it is the half of 6.4 that
   matters: the clamp shipped and the disclosure did not, so anything
   past six lines was gone with no scroll, no title and no control, on
   the one page of the five owned ones that had no way past its own
   budget. This is `pages-group/src/group/Record.tsx`'s Synopsis
   disclosure with the class prefix changed, so the two pages answer a
   long paragraph the same way.
*/
export const DetailsRow: React.FC<{ details?: string | null }> = ({ details }) => {
    const text = plain(details);
    const [open, setOpen] = useState(false);
    const [clipped, setClipped] = useState(false);
    const bodyRef = useRef<HTMLParagraphElement | null>(null);

    useLayoutEffect(() => {
        const el = bodyRef.current;
        if (!el) return undefined;
        const measure = () => {
            /* scrollHeight against clientHeight is the honest question:
               is there a seventh line inside the six-line window.
               Counting characters would be a guess, and the answer
               changes with the width - measured on the develop fixture,
               589 characters fit exactly at 1600, 968 and 807 and lose
               four lines at 600 and ten at 390, where the clamp is 4.
               Not asked while the text is open: an open body never
               overflows, so the answer would be "not clipped", the
               control would unmount for one render on Less, and a
               keyboard user pressing it would land on nothing. The
               clamped answer stands until the text is closed again. */
            if (open) return;
            setClipped(el.scrollHeight - el.clientHeight > 1);
        };
        measure();
        if (typeof ResizeObserver === "undefined") return undefined;
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, [text, open]);

    if (!text) return null;

    return (
        <div className={"refract-sr-details" + (open ? " is-open" : "")}>
            <span className="refract-sr-tile-label">Description</span>
            <p className="refract-sr-details-body" ref={bodyRef}>
                {text}
            </p>
            {clipped || open ? (
                <button
                    type="button"
                    className="refract-sr-more"
                    onClick={() => setOpen(!open)}
                    aria-expanded={open}
                >
                    {open ? "Less" : "More"}
                </button>
            ) : null}
        </div>
    );
};

/*
   Tags, as Stash's own TagLink, so the hover popover and the
   link-to-studios behaviour are Stash's, unchanged, and a third party's
   patch on that component still fires here.
*/
export const TagRow: React.FC<{ studio: StudioData }> = ({ studio }) => {
    const TagLink = stashComponent<{
        tag: { id: string; name: string };
        linkType?: string;
    }>("TagLink");
    const tags = studio.tags || [];
    if (!TagLink || !tags.length) return null;
    return (
        <div className="refract-sr-tags">
            <span className="refract-sr-tile-label">Tags</span>
            <div className="refract-sr-tag-list">
                {tags.map((tag) => (
                    <TagLink key={tag.id} tag={tag} linkType="studio" />
                ))}
            </div>
        </div>
    );
};

/*
   The extension slot, and the contract that makes it one.

   Stash's own `CustomFields` is rendered, unmodified, with
   `values = studio.custom_fields`, so `.custom-fields`, `.collapse`,
   `.custom-field-<key>` and `.TruncatedText` all exist exactly as they
   do on Stash's page and every selector written against them keeps
   matching. It is memoised on the JSON of the values, so a re-render of
   the band does not undo a plugin's edit inside it; when the data
   genuinely changes the island re-renders and the plugin re-parses,
   which is what happens on Stash's page too.

   The slot draws nothing when there is nothing in it. A section header
   over an empty box is a promise the page cannot keep.
*/
/* Whether the slot would draw anything, asked before it is constructed.

   The plate is drawn for its contents, so the contents have to be
   countable before the decision. Both halves are the slot's own
   conditions, in the same order it applies them: Stash's component has to
   exist, and there has to be at least one field. */
export function extensionHasContent(customFields?: CustomFieldMap | null): boolean {
    if (!Object.keys(customFields || {}).length) return false;
    return !!stashComponent("CustomFields");
}

export const ExtensionSlot: React.FC<{ customFields?: CustomFieldMap | null }> = ({
    customFields,
}) => {
    const values = customFields || {};
    const signature = useMemo(() => {
        try {
            return JSON.stringify(values);
        } catch {
            return "";
        }
    }, [values]);

    const CustomFields = stashComponent<{
        values: CustomFieldMap;
        fullWidth?: boolean;
    }>("CustomFields");

    const island = useMemo(() => {
        if (!CustomFields) return null;
        if (!Object.keys(values).length) return null;
        return <CustomFields values={values} fullWidth />;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [signature, CustomFields]);

    if (!island) return null;
    return <div className="refract-sr-extension">{island}</div>;
};
