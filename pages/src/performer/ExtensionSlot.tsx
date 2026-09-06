import React, { useMemo } from "react";
import { stashComponent } from "../plugin-api";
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
