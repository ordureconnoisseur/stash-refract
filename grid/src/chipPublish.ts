/* THE CHIP LIST GOES TO REACT IN THE TASK THAT CHANGED IT. Shared by the
   performer grid and the entity grids; each bundle compiles its own copy.

   A card that mounts puts its chip elements in the page at once, and React
   fills them (Stash's own tooltip and hover list, by portal) when it is
   handed the new list. That hand-over used to wait for a timer, and React
   then rendered on its own scheduler, a task later still; a frame was drawn
   in between. Each of those frames is a style recalc of its own, and in
   Chromium a recalc after ANY element goes into or out of the page is close
   to the whole document, because of the theme's `:has()` rules (measured on
   1.29.0 with the test library: 680 of 780 elements on /performers for one
   empty div, 1 with the `:has()` rules taken out). Scrolling the performer
   grid paid two of those per step, one for the cards and one for their
   chips.

   Now the list is handed over in a microtask, which runs before the browser
   draws, and React renders the portals inside `flushSync`, so the cards and
   their chips reach the page in the same frame and are styled once.
   Several changes in one task still make one hand-over.

   A microtask never runs in the middle of React's own work, so `flushSync`
   is never called from inside a render or a commit. The synchronous empty
   list a grid sends from its `stop()` does not come through here: that one
   runs inside an effect cleanup, where React does not allow a flush. */
export class ChipPublish {
  private queued = false

  constructor(private readonly send: () => void) {}

  request(): void {
    if (this.queued) return
    this.queued = true
    queueMicrotask(() => {
      this.queued = false
      flushNow(this.send)
    })
  }
}

function flushNow(fn: () => void): void {
  const w = window as unknown as {
    PluginApi?: { ReactDOM?: { flushSync?: (fn: () => void) => void } }
  }
  const flush = w.PluginApi?.ReactDOM?.flushSync
  if (typeof flush === 'function') flush(fn)
  else fn()
}
