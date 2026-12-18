/* Can this browser draw with WebGL at all?

   The performer grid, the entity grids, the scene grid and the front page
   each need the answer at boot. Each used to find out for itself by
   making a context and throwing it away, so every page load made four
   throwaway contexts (audit 2026-12, 4.5). The answer is now kept on the
   window: the first bundle to ask makes the one context, the others read
   what it found. A machine does not gain or lose a GPU mid-session, so
   the answer is good for the life of the page.

   Each bundle carries its own copy of this function (they are built
   separately), which is why the shared part is a window property rather
   than a module variable. */

interface WebglWindow {
  __refractWebgl?: boolean
}

export function webglAvailable(): boolean {
  const w = window as unknown as WebglWindow
  if (typeof w.__refractWebgl === 'boolean') return w.__refractWebgl
  let ok = false
  try {
    const c = document.createElement('canvas')
    const gl =
      c.getContext('webgl2') ?? c.getContext('webgl') ?? c.getContext('experimental-webgl')
    if (gl) {
      ok = true
      const lose = (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')
      if (lose) lose.loseContext()
    }
  } catch {
    ok = false
  }
  w.__refractWebgl = ok
  return ok
}

/* A CANVAS THAT LOSES ITS CONTEXT SHOWS STASH'S OWN GRID, NEVER A BLACK BAND.

   The probe above is right at boot and can be wrong later. A browser takes a
   live context away when the GPU process goes or when the page holds more
   than it allows (Chrome on Android keeps eight, desktop sixteen), and for a
   while after a GPU crash it refuses new ones altogether. Measured in
   Chrome 133 on an Android 16 emulator (refract-notes/pageblank,
   2026-12-18), after its GPU process crashed: every canvas
   on the page lost its context, `getContext` then answered null for about a
   minute, and each list in that minute mounted a grid whose `app.init`
   threw. What was left on screen was the grid's empty box over the page's
   near-black background: luminance 14 out of 255 across the whole band, on
   every list the dock opened. After the first crash the browser gave the
   lost contexts back 1.3 to 1.6 s later; after the next ones it did not.

   So a grid whose context goes waits a moment for the browser to give it
   back, and redraws if it does (each renderer's takeRestored, as before).
   If it does not, or a new grid cannot get a context at all, the grid says
   so and its switch renders Stash's own grid in its place (each package's
   index.ts), and every grid mounted shortly after that starts on Stash's
   grid without asking, since the answer would be the same refusal. The
   fallback lasts for the page visit: a list that fell back stays on
   Stash's grid until it is left, so a context that comes back later does
   not swap the cards under the reader's thumb. */

interface DownWindow {
  __refractWebglDown?: number
}

/* How long after a lost or refused context a new grid starts on Stash's
   grid without trying. Chrome's refusal after a GPU crash lasted about a
   minute on the emulator; a grid that tries again too soon costs one failed
   `app.init` and falls back the same way, so this only saves the attempt. */
const DOWN_MS = 30000

/** A grid's context was lost, or a new one refused. */
export function markWebglDown(): void {
  try {
    ;(window as unknown as DownWindow).__refractWebglDown = Date.now()
  } catch {
    /* nothing to remember it on: each grid still falls back by itself */
  }
}

/** Whether a context went or was refused a moment ago. */
export function webglDown(): boolean {
  const t = (window as unknown as DownWindow).__refractWebglDown
  return typeof t === 'number' && Date.now() - t < DOWN_MS
}

/* How long a lost context has to come back before the grid gives its place
   to Stash's. The emulator's came back in 1.3 to 1.6 s when they came back
   at all. Until then the band shows the page's own background, as it does
   while any list loads. */
export const RESTORE_WAIT_MS = 2000

/* Calls `fn` once if a canvas inside `root` loses its context and does not
   get it back within RESTORE_WAIT_MS. Listened for in the capture phase on
   the root (neither event bubbles), so a canvas that a renderer is still
   setting up, and one taken over from the last visit, is covered from the
   moment it goes in. Refract never drops a mounted canvas's context itself:
   the probe above uses a canvas of its own, and a renderer is only destroyed
   after its grid has gone, by which time this is no longer listening. */
export function watchContextLoss(root: HTMLElement, fn: () => void): () => void {
  let fired = false
  let wait = 0
  const lost = (): void => {
    if (fired || wait) return
    wait = window.setTimeout(() => {
      wait = 0
      fired = true
      markWebglDown()
      fn()
    }, RESTORE_WAIT_MS)
  }
  const restored = (): void => {
    window.clearTimeout(wait)
    wait = 0
  }
  root.addEventListener('webglcontextlost', lost, true)
  root.addEventListener('webglcontextrestored', restored, true)
  return () => {
    window.clearTimeout(wait)
    wait = 0
    root.removeEventListener('webglcontextlost', lost, true)
    root.removeEventListener('webglcontextrestored', restored, true)
  }
}
