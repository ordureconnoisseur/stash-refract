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
