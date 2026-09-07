/*
   A ResizeObserver whose callback runs on the NEXT frame.

   Three places on this page observe a box and then set state that
   changes that box, or a box beside it: the alias run measures whether
   it clips and renders a disclosure, the details body measures whether
   it clips and renders one too, and the card slot measures its width
   and hands it to Stash's PerformerCard. That is the exact shape that
   makes Chrome fire "ResizeObserver loop completed with undelivered
   notifications" at window.onerror, and it did: one uncaught error on
   every load of a performer whose alias row clips, and two more across
   a sweep of the five widths. Nothing breaks, Chrome fires the event
   rather than throwing, but it is the first thing anyone debugging this
   page sees, and an error the theme prints is an error the theme owns.

   The cure is the scene lane's (pages-scene/src/scene/TagRow.tsx):
   deliver, then measure on the next frame, so the write happens outside
   the observation pass. Coalescing is part of it, not tidiness: a
   resize delivers a burst and this costs one measure per frame. Each
   caller still guards its own setter, so a measure that says nothing
   new costs no render either.
*/
export function observeDeferred(el: Element, measure: () => void): () => void {
    if (typeof ResizeObserver === "undefined") return () => undefined;

    let raf = 0;
    let alive = true;
    const ro = new ResizeObserver(() => {
        if (raf) return;
        raf = window.requestAnimationFrame(() => {
            raf = 0;
            if (!alive) return;
            measure();
        });
    });
    ro.observe(el);

    return () => {
        alive = false;
        if (raf) window.cancelAnimationFrame(raf);
        ro.disconnect();
    };
}
