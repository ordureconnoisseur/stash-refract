import React from "react";
import { num } from "./ChipRun";

/*
   The scope control: two segments, each carrying its own count, so the
   choice states its own consequence before it is made.

   Stash asks the same question with an unlabelled switch inside the tab
   pane, and on this library the two answers differ by 1,204 scenes
   against 6,567 on one tag. The theme already replaces that switch with
   a two-count readout and forwards the click to Stash's input; the owned
   page owns the state outright, so there is no input to forward to and
   no proxy to keep in step.

   Two things it does that the theme's cannot.

   1. The counts cost nothing. `TagData` carries every count twice, once
      at depth 0 and once at depth -1, so both numbers are already in the
      props Stash handed the page. The theme's control asks the server
      for them with a `findScenes` pair on every tag opened, because a
      DOM restyle has no access to the fragment.
   2. The figure follows the tab. The theme's segments always count
      scenes, so on a tag that holds 3,800 images and no scenes both
      segments read "0 scenes", which is the case its own guard then
      suppresses entirely: the control disappears from the one page where
      widening is the only thing that helps. Here each segment counts
      whatever the open tab holds, so it is always about what is on
      screen.

   It draws only when there is something to choose between: at least one
   sub-tag, and something to find at the wider scope. A control that
   cannot do anything is worse than no control.
*/
export const ScopeControl: React.FC<{
    childCount: number;
    ownCount: number;
    allCount: number;
    /* "scenes", "images": the noun the two figures are counting, so the
       segments read as a sentence rather than as a pair of integers. */
    noun: string;
    wide: boolean;
    onChange: (wide: boolean) => void;
}> = ({ childCount, ownCount, allCount, noun, wide, onChange }) => {
    if (!childCount || !allCount) return null;

    const wideLabel =
        childCount === 1
            ? "With its 1 sub-tag"
            : "With all " + num(childCount) + " sub-tags";

    return (
        <div className="refract-tr-scope" data-scope={wide ? "all" : "own"}>
            <button
                type="button"
                className="refract-tr-scope-seg"
                data-seg="own"
                aria-pressed={!wide}
                onClick={() => onChange(false)}
            >
                <span className="refract-tr-label">This tag</span>
                <span className="refract-tr-scope-value">
                    {num(ownCount)} <span className="refract-tr-scope-noun">{noun}</span>
                </span>
            </button>
            <button
                type="button"
                className="refract-tr-scope-seg"
                data-seg="all"
                aria-pressed={wide}
                onClick={() => onChange(true)}
            >
                <span className="refract-tr-label">{wideLabel}</span>
                <span className="refract-tr-scope-value">
                    {num(allCount)} <span className="refract-tr-scope-noun">{noun}</span>
                </span>
            </button>
        </div>
    );
};
