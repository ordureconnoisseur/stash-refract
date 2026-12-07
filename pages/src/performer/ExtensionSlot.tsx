import React, { useMemo } from "react";
import { stashComponent } from "../plugin-api";
import { ascensionHistoryHidden } from "../settings";
import type { CustomFields as CustomFieldMap } from "./types";

/*
   The extension slot, and the contract that makes it one.

   Plugins put things on this page. Ascension replaces the contents of
   `.custom-field-hotornot_stats .TruncatedText` with a grid of its own,
   Advanced Rating appends a trigger inside `.quality-group`, and both do
   it with plain DOM calls against nodes React owns. That works only if
   the owner promises not to reconcile past them, so the owned page
   promises exactly that, in three specific ways:

   1. Stash's own `CustomFields` is rendered, unmodified, with
      `values = performer.custom_fields`, so `.custom-fields`,
      `.collapse`, `.custom-field-<key>` and `.TruncatedText` all exist
      exactly as they do on Stash's page and every selector written
      against them keeps matching.
   2. It is memoised on the JSON of `custom_fields`, so a re-render of
      the band does not re-render the island and undo a plugin's edit.
      When the data genuinely changes the island re-renders and the
      plugin re-parses, which is what happens on Stash's page too.
   3. `.quality-group` holds one static React child. See StandingRow.

   The slot draws nothing when there is nothing in it. A section header
   over an empty box is a promise the page cannot keep.
*/
/* Refract's own card pictures: the front crop and the back override.
   They are storage, not something a person wrote, and 13_plugins hides
   their rows; on their own they are not a reason to draw the plate, or
   the plate is an empty box. */
const STORAGE_KEYS = ["refract_front", "refract_back"];

/* The two fields Ascension draws its Match History and Past Matchups
   into. */
const ASCENSION_KEYS = ["hotornot_stats", "performer_record"];

/*
   Whether there is anything to put in the slot, asked BEFORE the element
   is built.

   The plate that holds the slot needs the answer, and it cannot get it
   from the element: a React element is truthy whether or not it renders
   anything, so `!tiles.length && !extension` never fired and a performer
   with no read-outs and no custom fields drew an empty 1131 x 2px plate.
   The caller asks this and passes null.
*/
export function hasCustomFields(values?: CustomFieldMap | null): boolean {
    try {
        return !!values && Object.keys(values).some((key) => STORAGE_KEYS.indexOf(key) < 0);
    } catch {
        return false;
    }
}

/*
   The fields the slot is given, after the one switch that edits them.

   With Ascension's history switched off (Settings > Interface > Refract)
   its two fields are left out here rather than hidden afterwards: the
   island never renders them, Ascension finds no `.TruncatedText` of its
   own to rewrite, and the plate asks `hasCustomFields` of what is left,
   so a performer with nothing else draws no plate at all. Every other
   field passes through untouched, keys and values, so the contract above
   holds for whatever is left.
*/
export function slotFields(values?: CustomFieldMap | null): CustomFieldMap | null {
    if (!values) return null;
    if (!ascensionHistoryHidden()) return values;
    try {
        const kept: CustomFieldMap = {};
        let dropped = false;
        Object.keys(values).forEach((key) => {
            if (ASCENSION_KEYS.indexOf(key) >= 0) {
                dropped = true;
                return;
            }
            kept[key] = values[key];
        });
        return dropped ? kept : values;
    } catch {
        return values;
    }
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
    return <div className="refract-pr-extension">{island}</div>;
};
