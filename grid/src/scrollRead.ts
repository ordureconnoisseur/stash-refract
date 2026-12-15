/* THE SCROLL OFFSET, READ ONLY WHEN IT CAN HAVE MOVED. Shared by the three
   canvas grids; each bundle compiles its own copy.

   `window.scrollY` and an element's `scrollTop` are not free reads: each
   brings style and layout up to date first. A frame loop that reads one
   while anything on the page is dirty (a running CSS animation is dirty on
   every frame) forces a style recalc, and a layout when one is pending,
   every frame. Measured on 1.29.0 (bb1a60d, software GL, 1600 x 1000): the
   three grids' frame reads were three of the biggest forcing sites of the
   whole round, the entity grid's alone 60 forced style recalcs, most of
   them on a performer page that was doing nothing.

   The offset only changes in a frame that also fires a `scroll` event, and
   that event reaches a listener BEFORE the same frame's
   requestAnimationFrame callbacks. Probed in Chromium and Firefox
   (refract-notes hillclimb-2026-12/lane-grid/probes/scrollorder.mjs): the
   wheel over the window and over a scrolling panel, arrow keys, PageDown,
   scrollBy from a timer and a smooth scrollTo; in every frame whose offset
   differed from the frame before, the event had already arrived. So a
   frame with no event since the last read would read the number it read
   last time, and is handed that number without asking.

   THE ONE EXCEPTION IS A CLAMP. A page that gets shorter under a scrolled
   window pulls the offset back during the layout that shrinks it, and the
   event for that arrives a frame later. Every height change the grid makes
   itself goes through its `refreshAnchor`, which measures the root (that
   layout, clamp included) and takes a fresh offset with it, so those are
   exact; a clamp caused by something else on the page is picked up by its
   event on the next frame. */
export class ScrollRead {
  /** The panels between the grid and the page that can scroll, added to the
      window's offset; empty where only the window scrolls. */
  scrollers: readonly HTMLElement[] = []
  private moved = true
  private x = 0
  private y = 0

  /** A scroll event, or anything else that may have moved the offset. */
  invalidate(): void {
    this.moved = true
  }

  /** Read the offset now. Called where a layout read has just happened
      anyway, so it costs nothing more there. */
  read(): void {
    this.moved = false
    let x = window.scrollX
    let y = window.scrollY
    for (const s of this.scrollers) {
      x += s.scrollLeft
      y += s.scrollTop
    }
    this.x = x
    this.y = y
  }

  get top(): number {
    if (this.moved) this.read()
    return this.y
  }

  get left(): number {
    if (this.moved) this.read()
    return this.x
  }
}
