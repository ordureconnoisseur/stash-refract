import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChipRun, num } from "./ChipRun";
import { stashComponent } from "../plugin-api";
import type { CustomFieldMap, SlimTag, StashId } from "./types";

/*
   Everything the tag has that is not its name.

   Four rows, each drawn only when it holds something, each labelled with
   the house eyebrow (6.13) so the surface has one label treatment rather
   than four.
*/

/*
   The description. Free user text, so the budget comes from the layout
   and not from the content (6.4): a measure it can be read at, six lines
   of it, and a way past them.

   The way past is the half that was missing, and it is the same
   disclosure the sibling group page already draws for its synopsis: the
   same six-line clamp, the same 72ch measure, the same two words. The
   review measured this block at 390 with 126px drawn against a 210px
   scroll height and no control anywhere in it, so about 40 per cent of
   the text was unreachable and the only signal was the clamp's own
   ellipsis. 6.4 is explicit that a budget comes with an affordance, and
   the block this one hides is the field HIDDEN_INVENTORY G4 exists
   because the theme had lost once already.

   It is drawn at all for that same reason: G4 is the tag page's
   Description going missing with nothing else on the page carrying it.
*/
export const Description: React.FC<{ text?: string | null }> = ({ text }) => {
    const body = (text || "").trim();
    const [open, setOpen] = useState(false);
    const [clipped, setClipped] = useState(false);
    const bodyRef = useRef<HTMLParagraphElement | null>(null);

    useLayoutEffect(() => {
        const el = bodyRef.current;
        if (!el) return undefined;
        const measure = () => {
            /* scrollHeight against clientHeight is the honest question:
               is there a seventh line inside the six-line window.
               Counted characters would be a guess and the answer changes
               with the width. Not asked while the text is open: an open
               body never overflows, so the answer would be "not
               clipped", the control would unmount for one render on
               Less, and a keyboard user pressing it would land on
               nothing. That is the group page's ecbb955, carried across
               with the pattern rather than rediscovered. The clamped
               answer stands until the text is closed again. */
            if (open) return;
            setClipped(el.scrollHeight - el.clientHeight > 1);
        };
        measure();
        if (typeof ResizeObserver === "undefined") return undefined;
        /* Deferred out of the observation cycle, for the reason
           `ChipRun.tsx` carries in full: the answer mounts or unmounts
           the reveal, which resizes this body and the two chip runs
           above it, and Chrome reports that as an undelivered
           notification on the window's `error` event. Same shape as the
           scene panel's description, same cure. */
        let pending = 0;
        const later = () => {
            if (pending) return;
            pending = window.requestAnimationFrame(() => {
                pending = 0;
                measure();
            });
        };
        const ro = new ResizeObserver(later);
        ro.observe(el);
        return () => {
            ro.disconnect();
            if (pending) window.cancelAnimationFrame(pending);
        };
    }, [body, open]);

    if (!body) return null;

    return (
        <div className={"refract-tr-description" + (open ? " is-open" : "")}>
            <span className="refract-tr-label">Description</span>
            <p className="refract-tr-description-body" ref={bodyRef}>
                {body}
            </p>
            {clipped || open ? (
                <button
                    type="button"
                    className="refract-tr-reveal"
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
   The sub-tags. Stash's own TagLink for each, so the popover, the
   hierarchy glyph and the link are Stash's; the budget and the
   disclosure are the layout's.
*/
export const SubTags: React.FC<{ tags: SlimTag[] }> = ({ tags }) => {
    const TagLink = stashComponent<{
        tag: SlimTag;
        linkType?: string;
        hoverPlacement?: string;
        showHierarchyIcon?: boolean;
        hierarchyTooltipID?: string;
    }>("TagLink");

    if (!TagLink || !tags.length) return null;

    return (
        <ChipRun
            label="Sub-tags"
            className="refract-tr-subtags"
            budget="rows"
            count={tags.length}
            /* Verb first, quantity second, and the same shape as the
               control that puts it back. "All 140 sub-tags" was a
               quantity where 6.21 asks for the plain verb, and it
               paired with "Show fewer", so the two halves of one
               control did not read as one control. */
            moreLabel={(n) =>
                n === 1 ? "Show the sub-tag" : "Show all " + num(n) + " sub-tags"
            }
        >
            {tags.map((c) => (
                <TagLink
                    key={c.id}
                    tag={c}
                    linkType="details"
                    hoverPlacement="bottom"
                    showHierarchyIcon={c.child_count !== 0}
                    hierarchyTooltipID="tag_sub_tag_tooltip"
                />
            ))}
        </ChipRun>
    );
};

/*
   Aliases. The same shape as the sub-tag row with a one-row budget,
   because six short aliases fit on one line at 1600 and do not at 807:
   the control appears when there is something clipped, measured rather
   than guessed from a count.
*/
export const AliasChips: React.FC<{ aliases: string[] }> = ({ aliases }) => {
    if (!aliases.length) return null;
    return (
        <ChipRun
            className="refract-tr-aliases"
            budget="row"
            count={aliases.length}
            /* "all 6" named nothing and was lower case. The pair is the
               sub-tag run's pair, so one band has one voice. */
            moreLabel={(n) =>
                n === 1 ? "Show the alias" : "Show all " + num(n) + " aliases"
            }
        >
            {aliases.map((a) => (
                <span className="refract-chip" key={a}>
                    {a}
                </span>
            ))}
        </ChipRun>
    );
};

/*
   Stash IDs, as an endpoint pill that links out to the tag on the box
   that knows it, with the identifier printed beside it. Stash draws the
   same thing with a component that is not exported, so this is the one
   small piece of Stash's markup the page redraws rather than reuses.

   THE VALUE IS PRINTED, and that is the round-3 review's R4. The pill
   shortened `https://stashdb.org/graphql` to `stashdb.org`, which is
   the right call, and then put the identifier itself in the anchor's
   `title` and nowhere else. A Stash ID is a string people copy into a
   scraper or a bug report; a native tooltip cannot be selected, is
   unstyled, and arrives after the platform's delay, and the theme's own
   tag page prints the value as text. P6: moving a value behind a
   disclosure is legitimate, losing the ability to read it is not. The
   `title` goes with it, because a tooltip that repeats visible text is
   noise.
*/
export const StashIds: React.FC<{ ids: StashId[] }> = ({ ids }) => {
    const live = ids.filter((s) => s && s.stash_id);
    if (!live.length) return null;
    return (
        <div className="refract-tr-sids">
            <span className="refract-tr-label">Stash IDs</span>
            <ul className="refract-tr-sid-list">
                {live.map((s) => {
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
                                className="refract-tr-sid-pill"
                                href={base + "/tags/" + s.stash_id}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {host}
                            </a>
                            <span className="refract-tr-sid-value">{s.stash_id}</span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

/*
   The extension slot, and the contract that makes it one.

   Stash's own `CustomFields` renders here, unmodified, with
   `values = tag.custom_fields`, so `.custom-fields`, `.collapse`,
   `.custom-field-<key>` and `.TruncatedText` all exist exactly as they
   do on Stash's page and every selector a plugin has written against
   them keeps matching. It is memoised on the JSON of the map, so a
   re-render of the band does not undo a plugin's DOM edit inside it;
   when the data genuinely changes the island re-renders and the plugin
   re-parses, which is what happens on Stash's page too.

   It draws nothing when there is nothing in it. A section header over an
   empty box is a promise the page cannot keep.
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
    return <div className="refract-tr-extension">{island}</div>;
};
