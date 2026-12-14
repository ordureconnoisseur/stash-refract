import type { Ticker } from 'pixi.js'

/* AT REST, NO FASTER THAN 60 FRAMES A SECOND. Shared by every canvas;
   each bundle compiles its own copy.

   Outside lite a canvas's ticker draws the whole stage on every display
   frame, which is what keeps the glows and sheens moving. On a 144 Hz
   screen that is 144 draws a second of a page nobody is touching, more than
   twice the work of a 60 Hz screen for a picture the eye cannot tell apart.
   So once nothing has scrolled, moved the pointer, pressed or typed for a
   second, the ticker is held to 60, and the first input of any kind lets it
   run at the screen's own rate again. A 60 Hz screen sees no change at all.

   Each ticker checks for itself at its next frame, so nothing keeps a list
   of tickers that a destroyed canvas would have to leave. */
const REST_FPS = 60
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
