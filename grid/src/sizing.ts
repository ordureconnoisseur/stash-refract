/* Shared by the three canvas grids (performers, scenes, and the entity grid
   for studios, tags, groups, galleries and images). Each bundle compiles its
   own copy, so the scrollbar width learned below is per bundle. */

/* The card is sized from a width that narrows at once and widens only past an
   allowance, because otherwise the page's scrollbar drives the grid.

   The loop, first measured on a tag page's Scenes tab in Firefox at
   1920x1116 with classic scrollbars (forum report: twenty scenes "flashing
   many times a second", Firefox on a Mac): at the row's full width the twenty
   cards stand 740.75px tall and overflow the window, so the scrollbar comes
   in. It takes 12px off the row, the cards shrink with it, the grid comes to
   736.25px and fits, so the scrollbar goes, and round again. Every turn was a
   relayout and a relayout rebakes every card, so the cards blinked out at the
   frame rate and were never all drawn. The same tag's Images tab did it at
   twice the rate. Any list whose height lands within a few pixels of the
   window does it; it needs no plugin and no particular tag.

   Stash's own grid met the same loop and answers it in `useContainerDimensions`
   (GridCard.tsx): a width change of 20px or less is not acted on. The rule is
   kept here in one direction only. Narrowing always takes effect, because a
   card sized for a row wider than the one it sits in would overhang it on the
   CSS grid path, which has no slack. Widening takes effect past the allowance,
   so the scrollbar going away cannot grow the cards that made it appear. The
   allowance is Stash's 20px, or the widest scrollbar this page has shown if
   that is wider: at a browser zoom below 100% a scrollbar is more than 20 CSS
   pixels and Stash's fixed figure would loop again. */
const GROW_ALLOWANCE = 20
let widestScrollbar = 0

function growAllowance(): number {
  try {
    const sb = window.innerWidth - document.documentElement.clientWidth
    if (sb > widestScrollbar && sb < 64) widestScrollbar = sb
  } catch {
    /* ignore */
  }
  return Math.max(GROW_ALLOWANCE, widestScrollbar + 2)
}

export function sizingWidth(prev: number | undefined, live: number): number {
  if (prev === undefined || !Number.isFinite(prev) || live <= prev) return live
  return live - prev > growAllowance() ? live : prev
}

/* The other half of the fix is the caller's: a width change that leaves the
   card size where it was only moves the cards, so it must not rebake them.
   Each grid's ResizeObserver therefore calls a reflow that re-places the
   cards and falls through to a full relayout only when the size changed. */
