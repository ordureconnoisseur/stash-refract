import React, { useMemo } from "react";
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
   of it, and the rest behind the page's own scroll rather than an inner
   one, which is the same failure wearing a hat.

   It is drawn at all because the theme's regression sweep found it was
   not: G4 in HIDDEN_INVENTORY, the tag page's Description hidden with
   nothing else on the page carrying it.
*/
export const Description: React.FC<{ text?: string | null }> = ({ text }) => {
    const body = (text || "").trim();
    if (!body) return null;
    return (
        <div className="refract-tr-description">
            <span className="refract-tr-label">Description</span>
            <p className="refract-tr-description-body">{body}</p>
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
            moreLabel={(n) =>
                n === 1 ? "Show the 1 sub-tag" : "All " + num(n) + " sub-tags"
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
            moreLabel={(n) => "all " + num(n)}
            fewerLabel="fewer"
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
   Stash IDs, as endpoint pills that link out to the tag on the box that
   knows it. Stash draws the same thing with a component that is not
   exported, so this is the one small piece of Stash's markup the page
   redraws rather than reuses.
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
                                title={s.stash_id}
                            >
                                {host}
                            </a>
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
