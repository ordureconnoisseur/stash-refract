import React, { useCallback, useRef } from "react";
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

   WHAT IT SAYS IT IS. Two `aria-pressed` buttons in a bare `div`
   announce as two unrelated toggles, and nothing states that they are
   one choice or what the choice is about. `role="group"` with a label
   is the minimum that fixes both: it names the pair, and the pair is
   then read as a pair. It is not a `radiogroup`, deliberately, because
   these are buttons that also carry a count and a noun, and a radio
   group would have to take a roving tabindex with it and drop one of
   the two out of the Tab order.

   The arrows move between the two segments, which is the movement a
   segmented control gets everywhere else. They MOVE rather than choose:
   both segments keep their own Tab stop, so arrowing to a segment and
   arrowing back changes nothing, and choosing stays the same key it is
   on every other button on this page.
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

    const root = useRef<HTMLDivElement | null>(null);

    /* Left and right walk the two segments. Read from the DOM rather
       than from a pair of refs because the segments are this
       component's own children in this component's own order, and one
       query cannot go out of step with the markup the way two refs
       can. */
    const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step || !root.current) return;
        const segs = Array.prototype.slice.call(
            root.current.querySelectorAll(".refract-tr-scope-seg")
        ) as HTMLElement[];
        const at = segs.indexOf(document.activeElement as HTMLElement);
        if (at < 0 || segs.length < 2) return;
        e.preventDefault();
        segs[(at + step + segs.length) % segs.length].focus();
    }, []);

    return (
        <div
            className="refract-tr-scope"
            data-scope={wide ? "all" : "own"}
            role="group"
            aria-label="Which tags to include"
            ref={root}
            onKeyDown={onKeyDown}
        >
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
