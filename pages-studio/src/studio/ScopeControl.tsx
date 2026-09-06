import React, { useEffect } from "react";
import { num } from "./format";

/*
   The scope control: the one question a studio page hangs on.

   Are you looking at this label, or at everything under it? On Brazzers
   the two answers differ by 12 scenes against 963. Stash asks it with an
   unlabelled switch floating between the tab strip and the filter
   toolbar; the theme replaced that with a two-segment readout carrying
   BOTH counts, so the choice states its own consequence before it is
   made, and this page keeps that design unchanged.

   What changes is where the numbers come from. The theme has to ask the
   server for them: from the DOM there is no other way to know what the
   other scope would show, so `refractEpFetchCounts` fires a query per
   entity and caches it for the session. Stash's own fragment already
   carries every count twice, at depth 0 and at depth -1, and hands the
   page both. So the owned control is one round trip cheaper than the
   patched one and correct on first paint rather than after a fetch.

   **It is drawn only when it can do something.** No children, or nothing
   at either scope, and there is no control: a switch between two views
   of nothing is worse than no switch, and it was measured on a clean
   0.31.1 as the widest thing on the page. That is the same rule the
   theme's injector applies (`injectEntityScope` bails on
   `!counts.kids || !counts.all`), stated here as a prop rather than
   discovered from the DOM.

   **The Subsidiary Studios tab is the same rule again**, and it took a
   review to find because the control looked alive: the segment moved and
   the counts did not. That tab lists the direct children and nothing
   else. Stash gives it no `#showSubContent` (`Studio.tsx` hands
   `contentSwitch` to the other five tabs only), and there is no depth to
   drive instead: the list is built from a `ParentStudiosCriterion`,
   which is an `ILabeledIdCriterion` and carries no depth, unlike the
   hierarchical `StudiosCriterion` the content tabs use. So on that tab
   the question has no answer to switch between, and the honest thing is
   the theme's: draw nothing. The frequency is the reason it matters,
   not the severity: 146 of this library's 221 network studios have no
   own content, so Stash opens them on that tab and the control was dead
   on first paint.

   The state is ours, because on this page there is no Stash control left
   to forward a click to: the theme's proxy exists to avoid owning state
   Stash owns (P4), and here the whole page including the tab panels is
   ours, so the scope is one `useState` feeding the filter hooks and the
   tab counts. Stash's own default position (`ui.showChildStudioContent`)
   is honoured as the opening value.
*/

export interface ScopeCounts {
    own: number;
    all: number;
    children: number;
}

export const ScopeControl: React.FC<{
    counts: ScopeCounts;
    wide: boolean;
    onChange: (wide: boolean) => void;
    /* False on a tab whose list cannot answer the question. The caller
       owns this because it is the one that knows which tab is open. */
    actionable: boolean;
}> = ({ counts, wide, onChange, actionable }) => {
    const drawn = actionable && !!counts.children && !!counts.all;

    /* Stash's own switch stands down only while this control is actually
       up, so any failure here leaves that control on screen rather than
       leaving the page with no way to change scope at all (P6). The class
       goes on from an effect, never during render: a render can be thrown
       away and a class written during one cannot be taken back. */
    useEffect(() => {
        if (!drawn) return undefined;
        try {
            if (document.body) document.body.classList.add("refract-sr-has-scope");
        } catch {
            /* ignore */
        }
        return () => {
            try {
                if (document.body) {
                    document.body.classList.remove("refract-sr-has-scope");
                }
            } catch {
                /* ignore */
            }
        };
    }, [drawn]);

    if (!drawn) return null;

    const sites =
        counts.children === 1
            ? "With its 1 site"
            : "With all " + num(counts.children) + " sites";

    const segments: Array<{ seg: "own" | "all"; label: string; value: number }> = [
        { seg: "own", label: "This studio", value: counts.own },
        { seg: "all", label: sites, value: counts.all },
    ];

    return (
        <div className="refract-sr-scope" data-scope={wide ? "all" : "own"} role="group">
            {segments.map((s) => {
                const on = (s.seg === "all") === wide;
                return (
                    <button
                        key={s.seg}
                        type="button"
                        className="refract-sr-scope-seg"
                        data-seg={s.seg}
                        aria-pressed={on}
                        onClick={() => onChange(s.seg === "all")}
                    >
                        <span className="refract-sr-scope-label">{s.label}</span>
                        <span className="refract-sr-scope-value">{num(s.value)} scenes</span>
                    </button>
                );
            })}
        </div>
    );
};
