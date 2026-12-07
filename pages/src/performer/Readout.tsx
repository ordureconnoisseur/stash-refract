import React, { useLayoutEffect, useRef, useState } from "react";
import { observeDeferred } from "../deferredResize";
import { stashComponent } from "../plugin-api";
import { ageFrom, countryName, plain, weightImperial } from "./format";
import type { PerformerData, SlimTag, StashId } from "./types";

/*
   The read-out grid.

   Only fields with values. A tile that says "Eye colour -" is a cell of
   nothing dressed as information, and a fixed six-column table full of
   them is what "why does it look so empty" was describing.

   The cells are flex items, not grid cells, and that is the whole of
   what stops the plate going ragged. A grid track exists whether or not
   anything occupies it, so a run that does not divide by the column
   count leaves cells of nothing INSIDE the plate, with the 1px gaps
   drawing dividers straight across them: measured on August Ames, two
   empty cells after Breast type and four after Stash IDs, and on a
   performer with one read-out, 564px of Gender beside 564px of nothing.
   Flex items on a short line simply grow into the space, so the last
   row of a run finishes the row. The column count below is therefore an
   ideal width rather than a table, and it is the only thing the
   component has to compute.
*/

interface Tile {
    key: string;
    label: string;
    value: React.ReactNode;
    /* A tile whose value is a list rather than a line, so it takes the
       whole row and wraps instead of truncating. */
    wide?: boolean;
}

/*
   The pill names the box; the row prints the id.

   Stash's own `StashIDPill` renders the endpoint's name and then the
   UUID as the anchor's own text, and the identifier is the one string
   people copy off a performer page: into a scraper, into a bug report,
   into a search on the box itself. Both of Refract's renderings had
   stopped printing it. This band put the host in the anchor and the UUID
   in a `title`, and the 1.24 page's own rewrite puts "StashDB" in the
   anchor and the UUID in a `title` too, so on this surface the id was
   reachable only by hovering it or by reading it out of the href.

   A tooltip is not text: it cannot be selected, it is gone the moment
   the pointer moves and a touch device never shows it at all. So the
   value comes back as a sibling of the pill, selectable, the way the
   owned tag page has printed it since taggroup-fixes-3. The `title`
   goes with it, because a tooltip that repeats visible text is noise.
*/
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
                        >
                            {host}
                        </a>
                        <span className="refract-pr-sid-value">{s.stash_id}</span>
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
    /* The pound reading is the theme's own page's, kept: it hides the
       imperial height and shows the imperial weight, so the tiles do
       too. Muted and in brackets, the way the age tile carries the
       birthdate, because it is the same fact in another unit rather
       than a second fact. See format.ts. */
    if (performer.weight) {
        const lbs = weightImperial(performer.weight);
        push(
            "weight",
            "Weight",
            <>
                {performer.weight + " kg"}
                {lbs ? (
                    <span className="refract-pr-tile-tail">{" (" + lbs + ")"}</span>
                ) : null}
            </>
        );
    }

    push("measurements", "Measurements", plain(performer.measurements));
    push("fake_tits", "Breast type", plain(performer.fake_tits));

    /* Shown whenever they hold a value, whatever the gender, as Stash's own
       details panel does. This used to show them for Male only, so a value
       entered for a transgender female performer never appeared here (forum
       #224). Hiding by gender belongs on the edit form (refract.js, forum
       #218), where it removes empty inputs; here every tile already shows
       only when filled in, so a gender rule could only hide entered data. */
    if (performer.penis_length) {
        push("penis_length", "Penis length", performer.penis_length + " cm");
    }
    push("circumcised", "Circumcised", plain(performer.circumcised ? titleCase(performer.circumcised) : null));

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

/*
   How wide the plate should run, in cells.

   Not from the tile count: two read-outs (Tattoos, Piercings) take a
   whole row each and so does the extension slot, so the tiles arrive as
   RUNS of ordinary cells separated by full-width ones. August Ames is
   twelve ordinary read-outs split 10 + 2 by her two wide ones, and
   counting all fourteen together asked for six columns for a run of ten.
   The longest run is what has to look deliberate, so it is what sets the
   width: up to six read-outs are one row, more than six are two.
*/
export function columnCount(tiles: Tile[]): number {
    let longest = 0;
    let run = 0;
    for (const t of tiles) {
        if (t.wide) {
            run = 0;
            continue;
        }
        run += 1;
        if (run > longest) longest = run;
    }
    if (longest <= 1) return 1;
    if (longest <= 6) return longest;
    return Math.min(6, Math.ceil(longest / 2));
}

export const ReadoutGrid: React.FC<{
    performer: PerformerData;
    /* The extension slot rides INSIDE the plate, as the shipped band
       does: one continuous surface from Gender to the last plugin row,
       with the 1px gaps carrying the dividers all the way down. A slot
       below the plate would read as a second table.

       It is a node rather than a flag, and the caller passes null when
       there is nothing to put in it. The first build passed the element
       unconditionally and tested it for truth, and an element is always
       truthy, so a performer with no read-outs and no custom fields
       still drew the plate: 1131 x 2px of border on Alehia. */
    extension?: React.ReactNode;
}> = ({ performer, extension }) => {
    const tiles = buildTiles(performer);
    if (!tiles.length && !extension) return null;
    /* CSS cannot count children, so the width is computed here and
       handed over as an attribute the stylesheet reads. */
    const cols = columnCount(tiles);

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
   page's synopsis treatment, field for field: six lines across the full
   width (1.25.1; the 72ch measure is gone, forum #215), "More" to open in
   place and "Less" to come back. Same words and same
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
            const next = el.scrollHeight - el.clientHeight > 1;
            setClipped((prev) => (prev === next ? prev : next));
        };
        measure();
        return observeDeferred(el, measure);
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
   The criterion scores, and the tag run they were buried in.

   Advanced Rating stores each criterion as a TAG whose name ends in a
   star and a number, so eight of August Ames's seventeen chips are
   scores wearing a description's clothes. Rendered as chips they are
   strings; rendered as meters they are data, which is P3 exactly, and
   the theme's own band has drawn them as meters on this surface since
   1.22. This is that behaviour, from the tag list rather than from the
   DOM: the same split rule (refract.js refractPhCats), the same class
   names, so `08_misc_mid.css` styles them here unchanged.

   The rest stay chips rather than going behind the patched band's
   "9 tags" count. That difference is the owned page's, it was decided
   in phase 2 and it is unchanged: a count is what a band with
   thirty-one chips needs, and this one budgets its rows instead.
*/
const CRITERION = /^(.+?)\s*★\s*:\s*(\d+(?:\.\d+)?)\s*$/;

export interface Criterion {
    label: string;
    value: number;
}

export function splitTags(tags: SlimTag[]): {
    scored: Criterion[];
    plain: SlimTag[];
} {
    const scored: Criterion[] = [];
    const plain: SlimTag[] = [];
    for (const t of tags) {
        const m = CRITERION.exec(((t && t.name) || "").trim());
        if (m) scored.push({ label: m[1].trim(), value: parseFloat(m[2]) });
        else if (t) plain.push(t);
    }
    return { scored, plain };
}

export const CriterionMeters: React.FC<{ scores: Criterion[] }> = ({ scores }) => {
    if (!scores.length) return null;
    /* Advanced Rating is a five-point scale; anything above that is
       somebody else's tag that happens to end in a number, so the bar is
       drawn against the largest score present rather than against an
       assumed maximum. */
    let top = 5;
    for (const s of scores) if (s.value > top) top = s.value;
    return (
        <div className="refract-ph-cats refract-pr-cats">
            {scores.map((s) => (
                <div
                    className={
                        "refract-ph-cats__cell" + (s.value >= top ? " is-full" : "")
                    }
                    key={s.label}
                >
                    <div className="refract-ph-cats__head">
                        <span className="refract-ph-cats__label" title={s.label}>
                            {s.label}
                        </span>
                        <span className="refract-ph-cats__value">
                            {s.value + " of " + top}
                        </span>
                    </div>
                    {/* The bar repeats the figure beside it, so it is
                        decoration to a reader who cannot see it. */}
                    <div className="refract-ph-cats__track" aria-hidden="true">
                        <div
                            className="refract-ph-cats__fill"
                            style={{ width: Math.round((s.value / top) * 100) + "%" }}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
};

/*
   Tags, as Stash's own TagLink so the hover popover and the
   link-to-performers behaviour are Stash's, unchanged.
*/
export const TagRow: React.FC<{ tags: SlimTag[] }> = ({ tags }) => {
    const TagLink = stashComponent<{
        tag: { id: string; name: string };
        linkType?: string;
    }>("TagLink");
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

/*
   Stash's `.detail-container`, in name only, for Performer Tags Overhaul.

   That plugin draws its grouped tag panel into the first `.detail-container`
   on the page and hides Stash's tag row while it does. This page draws no
   `.detail-container`, so it drew nothing here (forum #233). The box is the
   shape it asks for and nothing more, the same arrangement as the plugin
   head in Band.tsx: React renders nothing into it, so the plugin's nodes
   survive every re-render of the band, and it shows nothing until the
   plugin's panel is actually inside it (pages.css). Then the panel takes
   the tag row's place and Refract's own row stands down, so the tags are
   on the page once. Without the plugin it is an empty, undisplayed div.
*/
export const PluginTagsSlot: React.FC = () => (
    <div className="detail-container refract-pr-plugin-tags" />
);
