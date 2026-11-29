import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { pluginApi, stashComponent } from "../plugin-api";
import { RouteLink } from "./RouteLink";
import { counted, num, plain } from "./format";
import type { CustomFields as CustomFieldMap, GroupData } from "./types";

/*
   The record: the names, the words, and whatever a plugin has added.

   Only fields with values. A tile reading "Director -" is a cell of
   nothing dressed as information, and a table full of them is what the
   patched page draws on a group that has three facts (DESIGN_SYSTEM
   6.22 rule 1).

   Nothing here counts columns. The plate is a wrapping flex row whose
   cells carry a 240px basis, so how many fit is the browser's answer at
   every width and a short last row is filled by its own items growing.
   The alternative, a grid with a column count computed here, draws a
   hole wherever the count and the breakpoint's columns disagree, which
   at 390 was a third of the plate.
*/

interface NavUtilsShape {
    makeDirectorGroupsUrl?: (director: string) => string;
}

function navUtils(): NavUtilsShape {
    const api = pluginApi();
    return ((api && api.utils && (api.utils as Record<string, unknown>).NavUtils) ||
        {}) as NavUtilsShape;
}

interface Tile {
    key: string;
    label: string;
    value: React.ReactNode;
}

function buildTiles(group: GroupData): Tile[] {
    const t: Tile[] = [];
    const push = (key: string, label: string, value: React.ReactNode) => {
        if (value === null || value === undefined || value === "") return;
        t.push({ key, label, value });
    };

    if (group.studio && group.studio.id) {
        push(
            "studio",
            "Studio",
            <RouteLink className="refract-gr-link" to={"/studios/" + group.studio.id}>
                {group.studio.name}
            </RouteLink>
        );
    }

    const director = plain(group.director);
    if (director) {
        const make = navUtils().makeDirectorGroupsUrl;
        let href: string | null = null;
        try {
            href = make ? make(director) : null;
        } catch {
            href = null;
        }
        push(
            "director",
            "Director",
            href && href !== "#" ? (
                <RouteLink className="refract-gr-link" to={href}>
                    {director}
                </RouteLink>
            ) : (
                director
            )
        );
    }

    /* Which release this one belongs to, and what it is called inside it.
       Stash carries a per-membership description ("Part four") that
       exists nowhere else, so it rides with the link rather than being
       dropped for tidiness. */
    const parents = (group.containing_groups || []).filter((c) => c && c.group && c.group.id);
    if (parents.length) {
        push(
            "containing_groups",
            parents.length === 1 ? "Part of" : "Part of",
            <ul className="refract-gr-parent-list">
                {parents.map((c) => (
                    <li key={c.group.id}>
                        <RouteLink className="refract-gr-link" to={"/groups/" + c.group.id}>
                            {c.group.name}
                        </RouteLink>
                        {plain(c.description) ? (
                            <span className="refract-gr-tile-tail"> {c.description}</span>
                        ) : null}
                    </li>
                ))}
            </ul>
        );
    }

    const o = counted(group.o_counter);
    if (o) push("o_counter", "O count", num(o));

    return t;
}

/* Whether the extension slot has anything in it. The grid asks this
   rather than asking whether it was HANDED a slot: a React element is
   truthy even when it renders null, and a grid that trusted the prop
   drew an empty 260 by 2 plate on a group with no record at all. */
export function hasCustomFields(values?: CustomFieldMap | null): boolean {
    return !!values && Object.keys(values).length > 0;
}

export const ReadoutGrid: React.FC<{
    group: GroupData;
    /* The extension slot rides INSIDE the plate, as the shipped band
       places it: one continuous surface from the first read-out to the
       last plugin row, with the 1px gaps carrying the dividers all the
       way down. A slot below the plate would read as a second table. */
    extension?: React.ReactNode;
}> = ({ group, extension }) => {
    const tiles = buildTiles(group);
    if (!tiles.length && !hasCustomFields(group.custom_fields)) return null;

    return (
        <div className="refract-gr-grid">
            {tiles.map((tile) => (
                <div className={"refract-gr-tile refract-gr-tile-" + tile.key} key={tile.key}>
                    <span className="refract-gr-tile-label">{tile.label}</span>
                    <span className="refract-gr-tile-value">{tile.value}</span>
                </div>
            ))}
            {extension}
        </div>
    );
};

/*
   The synopsis, at a measure.

   This is the one piece of writing on the page and the reason someone
   opens a group they have not seen. Stash gives it a 1509px row and
   Refract's patched page inherits that; measured on the fixture the ink
   ran to 545px of it and the other 964 were empty, which is a paragraph
   in a table cell rather than a paragraph.

   So it gets a budget of six lines with a disclosure past it. It also
   had a 72ch measure until 1.25.1, which put it in a column down one side
   of a wide page; users read that as crammed (forum #215), so the text
   runs the full width of its row again. The budget is DESIGN_SYSTEM 6.4 (free user text
   never sets a surface's height); the disclosure is the same rule's
   second half, "clamp with a visible affordance", which the owned
   performer page does not yet do for Details. Without it a long synopsis
   is silently truncated, which is a P6 loss rather than a budget.
*/
const Synopsis: React.FC<{ synopsis?: string | null }> = ({ synopsis }) => {
    const text = (synopsis || "").trim();
    const [open, setOpen] = useState(false);
    const [clipped, setClipped] = useState(false);
    const bodyRef = useRef<HTMLParagraphElement | null>(null);

    useLayoutEffect(() => {
        const el = bodyRef.current;
        if (!el) return undefined;
        const measure = () => {
            /* scrollHeight against clientHeight is the honest question:
               is there a seventh line inside the six-line window. Counted
               characters would be a guess, and the answer changes with
               the width. Not asked while the text is open: an open body
               never overflows, so the answer would be "not clipped", the
               control would unmount for one render on Less, and a keyboard
               user pressing it would land on nothing. The clamped answer
               stands until the text is closed again. */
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
        <div className={"refract-gr-synopsis" + (open ? " is-open" : "")}>
            <span className="refract-gr-tile-label">Synopsis</span>
            <p className="refract-gr-synopsis-body" ref={bodyRef}>
                {text}
            </p>
            {clipped || open ? (
                <button
                    type="button"
                    className="refract-gr-more"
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
   Aliases. A group's is ONE free-text string, not a list, so it is shown
   whole: the separator inside it is the user's and splitting on a guess
   would change what the field says. Same reasoning as Stash's own
   AliasList, which passes the string through as a single entry.
*/
export const AliasLine: React.FC<{ aliases?: string | null }> = ({ aliases }) => {
    const text = plain(aliases);
    if (!text) return null;
    return <div className="refract-gr-alias">{text}</div>;
};

/*
   Tags, as Stash's own TagLink so the hover popover and the
   link-to-groups behaviour are Stash's, unchanged.
*/
const TagRow: React.FC<{ group: GroupData }> = ({ group }) => {
    const TagLink = stashComponent<{
        tag: { id: string; name: string };
        linkType?: string;
    }>("TagLink");
    const tags = group.tags || [];
    if (!TagLink || !tags.length) return null;
    return (
        <div className="refract-gr-tags">
            <span className="refract-gr-tile-label">Tags</span>
            <div className="refract-gr-tag-list">
                {tags.map((tag) => (
                    <TagLink key={tag.id} tag={tag} linkType="group" />
                ))}
            </div>
        </div>
    );
};

/*
   What it is about, and what it is filed under, on one line.

   The two are separate fields and Stash stacks them, which is what
   leaves the patched page's dead zone: measured at 1600 the synopsis
   row is 1509px wide and holds 545px of ink, and the tag row under it
   holds 545 more, so a third of the band is a column of nothing to the
   right of both. That is P7 exactly, and it is the fault this whole
   entity-pages effort exists to fix.

   Paired, the synopsis takes two thirds and the tags the third beside
   it, which is the width a wrapping chip run actually wants. When only one of the two exists it takes the whole row: a
   grid with an empty first column would put the tags in the middle of
   the band for no reason.
*/
export const Notes: React.FC<{ group: GroupData }> = ({ group }) => {
    const synopsis = plain(group.synopsis);
    const hasTags = !!(group.tags && group.tags.length);
    if (!synopsis && !hasTags) return null;
    return (
        <div
            className="refract-gr-notes"
            data-refract-pair={synopsis && hasTags ? "1" : undefined}
        >
            <Synopsis synopsis={synopsis} />
            <TagRow group={group} />
        </div>
    );
};

/*
   The extension slot, and the contract that makes it one.

   Stash's own `CustomFields` is rendered, unmodified, with
   `values = group.custom_fields`, so `.custom-fields`, `.collapse`,
   `.custom-field-<key>` and `.TruncatedText` all exist exactly as they
   do on Stash's page and every plugin selector written against them
   keeps matching. It is memoised on the JSON of the map, so a re-render
   of the band does not undo a plugin's DOM edit inside it; when the data
   genuinely changes the island re-renders and the plugin re-parses,
   which is what happens on Stash's page too.

   The slot draws nothing when there is nothing in it. A section header
   over an empty box is a promise the page cannot keep.
*/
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
    return <div className="refract-gr-extension">{island}</div>;
};
