import type { Ticker } from 'pixi.js'

/* EVERY CANVAS DRAWS FROM ITS CONTROLLER'S FRAME, NOT FROM PIXI'S OWN CLOCK.
   Shared by every canvas; each bundle compiles its own copy.

   A Pixi application starts a ticker with a requestAnimationFrame loop of its
   own, and the ticker is what draws the stage. The grid's frame, which moves
   the canvas to the scroll offset (the wrapper's transform and the world's y),
   is a second requestAnimationFrame loop. Callbacks run in the order they
   were asked for, and the ticker asks first (it starts at `app.init`, before
   the grid's first frame), so every frame drew the stage for the OLD offset
   and then moved the wrapper to the new one. The page then showed each card
   one scroll step away from where its DOM sat: measured with a touch scroll on
   a phone-size performer list (refract-notes/live-check-2026-12-15), the
   canvas was 45 to 60 px off the page in 33 of the frames that moved, on
   1.26.0, 1.29.0 and the speed branch alike, while Ascension's badge, which
   is DOM, stayed where the page put it. That is the flicker, and the badge
   "floating" over a card that does not keep up with it.

   So the ticker never runs on its own (`autoStart: false` and no `start()`),
   and the controller calls `driveTicker` as the LAST thing in its frame,
   after the scroll offset, the cards' floats and the DOM hosts that follow
   them have all been written. The ticker's listeners (the application's
   render among them) then see this frame's state, and the canvas and the DOM
   reach the screen together.

   AT REST, ABOUT 60 FRAMES A SECOND AT MOST. Outside lite the stage is drawn
   on every display frame, which is what keeps the glows and sheens moving. On
   a 144 Hz screen that is 144 draws a second of a page nobody is touching, so
   once nothing has scrolled, moved the pointer, pressed or typed for a second
   the ticker is held to 64 (Pixi skips a frame that comes sooner than
   1000 / maxFPS ms after the last; 60 Hz frames come a hair either side of
   16.67 ms, so a cap of exactly 60 dropped every other one there). A frame in
   which the canvas itself moved is never skipped: `moved` lifts the cap for
   it, or the picture would trail the page by a frame at the first touch. */
const REST_FPS = 64
const QUIET_MS = 1000

let lastActive = 0
let listening = false
const seen = new WeakSet<Ticker>()

function wake(): void {
  lastActive = performance.now()
}

function listen(): void {
  if (listening) return
  listening = true
  const o = { capture: true, passive: true }
  for (const ev of ['scroll', 'wheel', 'pointermove', 'pointerdown', 'keydown', 'touchstart']) {
    window.addEventListener(ev, wake, o)
  }
}

/** Keep a ticker off its own loop. Safe to call again. */
export function holdTicker(ticker: Ticker): void {
  ticker.autoStart = false
  if (ticker.started) ticker.stop()
}

/** Draw this frame: the last call of a controller's frame, outside lite. */
export function driveTicker(ticker: Ticker, moved: boolean): void {
  if (!seen.has(ticker)) {
    seen.add(ticker)
    listen()
    wake()
  }
  holdTicker(ticker)
  const want = moved || performance.now() - lastActive <= QUIET_MS ? 0 : REST_FPS
  if (ticker.maxFPS !== want) ticker.maxFPS = want
  ticker.update(performance.now())
}
