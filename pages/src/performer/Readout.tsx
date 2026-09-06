import React, { useLayoutEffect, useRef, useState } from "react";
import { stashComponent } from "../plugin-api";
import { ageFrom, countryName, plain } from "./format";
import type { PerformerData, StashId } from "./types";

/*
   The read-out grid.

   Only fields with values. A tile that says "Eye colour -" is a cell of
   nothing dressed as information, and a fixed six-column table full of
   them is what "why does it look so empty" was describing. The column
   count is ceil(n / 2), capped at six, so nine read-outs make two even
   rows instead of six and then three.
*/

interface Tile {
    key: string;
    label: string;
    value: React.ReactNode;
    /* A tile whose value is a list rather than a line, so it takes the
       whole row and wraps instead of truncating. */
    wide?: boolean;
}

function stashIdTiles(ids: StashId[]): React.ReactNode {
    return (
        <ul className="refract-pr-sid-list">
            {ids.map((s) => {
                let host = s.endpoint;
                try {
                    host = new URL(s.endpoint).hostname.replace(/^www\./, "");
                } catch {
                    /* keep the raw endpoint */
                }
                const base = s.endpoint.replace(/\/graphql\/?$/, "");
                return (
                    <li key={s.endpoint + s.stash_id}>
                        <a
                            className="refract-pr-sid-pill"
                            href={base + "/performers/" + s.stash_id}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={s.stash_id}
                        >
                            {host}
                        </a>
                    </li>
                );
            })}
        </ul>
    );
}

export function buildTiles(performer: PerformerData): Tile[] {
    const t: Tile[] = [];
    const push = (key: string, label: string, value: React.ReactNode, wide?: boolean) => {
        if (value === null || value === undefined || value === "") return;
        t.push({ key, label, value, wide });
    };

    push("gender", "Gender", plain(performer.gender ? titleCase(performer.gender) : null));

    const age = ageFrom(performer.birthdate, performer.death_date);
    if (age != null || performer.birthdate) {
        push(
            "age",
            performer.death_date ? "Age at death" : "Age",
            <>
                {age != null ? age : null}
                {performer.birthdate ? (
                    <span className="refract-pr-tile-tail">
                        {age != null ? " " : ""}
                        {"(" + performer.birthdate + ")"}
                    </span>
                ) : null}
            </>
        );
    }

    if (performer.country) {
        push(
            "country",
            "Country",
            <>
                <span
                    className={"refract-pr-flag fi fi-" + performer.country.toLowerCase()}
                    aria-hidden="true"
                />
                {countryName(performer.country)}
            </>
        );
    }

    push("ethnicity", "Ethnicity", plain(performer.ethnicity));
    push("hair", "Hair colour", plain(performer.hair_color));
    push("eyes", "Eye colour", plain(performer.eye_color));

    if (performer.height_cm) push("height", "Height", performer.height_cm + " cm");
    if (performer.weight) push("weight", "Weight", performer.weight + " kg");

    push("measurements", "Measurements", plain(performer.measurements));
    push("fake_tits", "Breast type", plain(performer.fake_tits));

    /* Only where the field means anything: Stash stores both for every
       performer and shows them for men. */
    if ((performer.gender || "").toUpperCase() === "MALE") {
        if (performer.penis_length) {
            push("penis_length", "Penis length", performer.penis_length + " cm");
        }
        push("circumcised", "Circumcised", plain(performer.circumcised ? titleCase(performer.circumcised) : null));
    }

    push("tattoos", "Tattoos", plain(performer.tattoos), true);
    push("piercings", "Piercings", plain(performer.piercings), true);
    push("death_date", "Died", plain(performer.death_date));

    const ids = (performer.stash_ids || []).filter((s) => s && s.stash_id);
    if (ids.length) push("stash_ids", "Stash IDs", stashIdTiles(ids));

    return t;
}

function titleCase(v: string): string {
    return v.charAt(0).toUpperCase() + v.slice(1).toLowerCase().replace(/_/g, " ");
}

export const ReadoutGrid: React.FC<{
    performer: PerformerData;
    /* The extension slot rides INSIDE the plate, as the shipped band
       does: one continuous surface from Gender to the last plugin row,
       with the 1px gaps carrying the dividers all the way down. A slot
       below the plate would read as a second table. */
    extension?: React.ReactNode;
}> = ({ performer, extension }) => {
    const tiles = buildTiles(performer);
    if (!tiles.length && !extension) return null;
    /* CSS cannot count children, so the balance is computed here and
       handed over as an attribute the stylesheet reads. */
    const cols = Math.min(6, Math.max(2, Math.ceil(tiles.length / 2)));

    return (
        <div className="refract-pr-grid" data-refract-cols={cols}>
            {tiles.map((tile) => (
                <div
                    className={
                        "refract-pr-tile refract-pr-tile-" +
                        tile.key +
                        (tile.wide ? " is-wide" : "")
                    }
                    key={tile.key}
                >
                    <span className="refract-pr-tile-label">{tile.label}</span>
                    <span className="refract-pr-tile-value">{tile.value}</span>
                </div>
            ))}
            {extension}
        </div>
    );
};

/*
   Details: free user text, so the layout gives it a budget and a way out
   rather than letting it set the band's height (DESIGN_SYSTEM 6.4). A
   full-width row of its own, because a paragraph in a 187px tile is a
   column of single words.

   The budget was here from the first build; the way out was not, and a
   clamp without one is not a budget, it is a silent truncation. 6.4's
   second half asks for a visible affordance, so this is the owned group
   page's synopsis treatment, field for field: six lines, a 72ch measure,
   "More" to open in place and "Less" to come back. Same words and same
   numbers on both pages, because two disclosures that behave alike and
   read differently are two things to learn instead of one.
*/
export const DetailsRow: React.FC<{ details?: string | null }> = ({ details }) => {
    const text = (details || "").trim();
    const [open, setOpen] = useState(false);
    const [clipped, setClipped] = useState(false);
    const bodyRef = useRef<HTMLParagraphElement | null>(null);

    useLayoutEffect(() => {
        const el = bodyRef.current;
        if (!el) return undefined;
        const measure = () => {
            /* scrollHeight against clientHeight is the honest question:
               is there a seventh line inside the six-line window.
               Counted characters would be a guess, and the answer
               changes with the width.

               Only asked while the text is clamped. Open, the two are
               equal by construction, so measuring would set clipped
               false, and then the click that closes it would unmount the
               control for the one render before this effect re-measured
               and brought it back. A remounted button is a new node, so
               the keyboard user who pressed Less would be standing on
               nothing. Measured: focus survived More and was lost on
               Less until this line. The group page's synopsis has the
               same shape and the same fault, one lane over. */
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
        <div className={"refract-pr-details" + (open ? " is-open" : "")}>
            <span className="refract-pr-tile-label">Details</span>
            <p className="refract-pr-details-body" ref={bodyRef}>
                {text}
            </p>
            {clipped || open ? (
                <button
                    type="button"
                    className="refract-pr-more"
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
   Tags, as Stash's own TagLink so the hover popover and the
   link-to-performers behaviour are Stash's, unchanged.
*/
export const TagRow: React.FC<{ performer: PerformerData }> = ({ performer }) => {
    const TagLink = stashComponent<{
        tag: { id: string; name: string };
        linkType?: string;
    }>("TagLink");
    const tags = performer.tags || [];
    if (!TagLink || !tags.length) return null;
    return (
        <div className="refract-pr-tags">
            <span className="refract-pr-tile-label">Tags</span>
            <div className="refract-pr-tag-list">
                {tags.map((tag) => (
                    <TagLink key={tag.id} tag={tag} linkType="performer" />
                ))}
            </div>
        </div>
    );
};
