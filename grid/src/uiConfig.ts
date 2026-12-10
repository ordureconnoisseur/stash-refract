/* Stash's `configuration { ui }`, asked for once per page.

   Several readers want this blob at load: refract.js's settings pull and
   rating-system class, the performer grid's star precision and the entity
   grids' rating options. Each used to ask for it itself, so every page
   load sent the same query three or four times (audit 2026-12, 4.7).
   refract.js now asks once, at the top of its script, and leaves a
   promise of the `ui` map (null when the answer had none) on
   `window.__refractUiConfig`. The bundles load after refract.js, so the
   promise is normally there when they look; `ask` is only used when it is
   not (refract.js failed, or a failed request was dropped so the next
   reader could try again), and its answer is left in the same place.

   Each bundle carries its own copy of this function (they are built
   separately), which is why the shared part is a window property. */

export type UiMap = Record<string, unknown>

interface UiWindow {
  __refractUiConfig?: Promise<UiMap | null> | null
}

export function sharedUiConfig(ask: () => Promise<UiMap | null>): Promise<UiMap | null> {
  const w = window as unknown as UiWindow
  const have = w.__refractUiConfig
  if (have) return have
  const p = ask()
  w.__refractUiConfig = p
  p.catch(() => {
    if (w.__refractUiConfig === p) w.__refractUiConfig = null
  })
  return p
}
