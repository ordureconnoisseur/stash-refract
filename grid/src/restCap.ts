import type { Ticker } from 'pixi.js'

/* AT REST, ABOUT 60 FRAMES A SECOND AT MOST. Shared by every canvas;
   each bundle compiles its own copy.

   Outside lite a canvas's ticker draws the whole stage on every display
   frame, which is what keeps the glows and sheens moving. On a 144 Hz
   screen that is 144 draws a second of a page nobody is touching, more than
   twice the work of a 60 Hz screen for a picture the eye cannot tell apart.
   So once nothing has scrolled, moved the pointer, pressed or typed for a
   second, the ticker is held to 60, and the first input of any kind lets it
   run at the screen's own rate again. A 60 Hz screen sees no change at all.

   THE CAP IS 64, NOT 60. Pixi skips a frame that comes sooner than
   1000 / maxFPS ms after the last, and a 60 Hz screen's frames come a hair
   either side of 16.67 ms, so a cap of exactly 60 dropped every other one
   there and halved the glows. At 64 (15.6 ms) every 60 Hz frame is drawn,
   120 and 240 Hz rest at 60, 144 Hz at 48 and 165 Hz at 55.

   Each ticker checks for itself at its next frame, so nothing keeps a list
   of tickers that a destroyed canvas would have to leave. */
const REST_FPS = 64
const QUIET_MS = 1000

let lastActive = 0
let listening = false
const capped = new WeakSet<Ticker>()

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

export function capAtRest(ticker: Ticker): void {
  if (capped.has(ticker)) return
  capped.add(ticker)
  listen()
  wake()
  ticker.add(() => {
    const want = performance.now() - lastActive > QUIET_MS ? REST_FPS : 0
    if (ticker.maxFPS !== want) ticker.maxFPS = want
  })
}
