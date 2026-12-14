/* HOW LONG ONE FRAME MAY SPEND BAKING CARDS. Shared by the three canvas grids
   and the home page rows; each bundle compiles its own copy.

   The bake loops used to stop at a fixed count, two to five cards a frame,
   however long those took, so a frame with time left over still left the
   next cards for the frame after. They now keep going past the count while
   the frame has budget: pictures on the home page were all drawn in 787 ms
   against 1,098, and on the performers list in 895 against 1,235
   (2026-12-14, 60 Hz).

   The budget follows the screen. A fixed 6 ms is a third of a 60 Hz frame
   but nearly all of a 144 Hz one, so it is 40% of the frame interval this
   renderer has actually seen, between 3 and 6 ms. The count is still always
   done, so no frame bakes less than it did. */
const SHARE = 0.4
const MIN_MS = 3
const MAX_MS = 6

export class BakeBudget {
  private last = 0
  private interval = 1000 / 60

  /** Call once at the top of each frame's pump; returns the deadline. */
  start(): number {
    const now = performance.now()
    const d = now - this.last
    /* a gap of 100 ms or more is the ticker resting, not a frame */
    if (this.last && d > 0 && d < 100) this.interval = this.interval * 0.8 + d * 0.2
    this.last = now
    return now + Math.min(MAX_MS, Math.max(MIN_MS, this.interval * SHARE))
  }
}
