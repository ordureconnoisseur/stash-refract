# owned-grid build log

The performer card grid drawn on one WebGL canvas, mounted through Stash's
own `PerformerCardGrid` patch point.

Branch `owned-grid`, worktree `C:\Users\ethork\Projects\stash-refract-grid`,
based on `entity-pages` at 51fee29.

## What changed against GRID_REBUILD_PLAN.md

The plan's Phase 1 said: mount on `body.stash-route-performers`, hide Stash's
grid container, and translate the toolbar's filter state into our own
`findPerformers` query. None of that is done, and none of it should be.

Stash 0.28.1 and later wrap the grid itself in a patch point:

```
PluginApi.patch.instead("PerformerCardGrid", fn)
```

The override is handed `{ performers, selectedIds, zoomIndex, onSelectChange,
extraCriteria }` plus `next()`, and Stash keeps the toolbar, the filters, the
sort, the paging, the zoom slider and selection state. So three of the plan's
"inherited behaviour we must reimplement" items are not inherited at all:

- **Filter / sort / saved filters / pagination.** Not ours. Stash runs the
  query and hands us one page of performers.
- **Selection and bulk edit.** The plan put this OUT OF SCOPE for v1 and said
  to document it as a known gap. It is IN scope now, because Stash gives us
  both the selected set and the callback; there is no state for us to own.
- **Hiding Stash's grid.** There is nothing to hide. We are rendered in its
  place.

What remains from the plan's list is click-to-navigate and the per-card
favourite mutation.

## Environment

- Stash v0.31.1 on this box (the patch point needs 0.28.1+).
- The live theme build is a shared resource; this lane never deploys
  `refract.js`. The grid ships as its own dev plugin,
  `C:\Users\ethork\.stash\plugins\refract-grid-dev\`, which loads nothing but
  `refract-grid.js` and `refract-grid.css`.
- The user's live card configuration, read off the body class at
  2026-09-06: `refract-perf-layout-card` (playing card),
  `refract-flourish-tiers` (Extravagant), `refract-rating-system-stars`,
  `refract-purple`, `refract-pc-hide-score`, Ascension installed. Not light,
  not lite.

## Measuring

`PROBE_LANE=owned-grid`, with a private copy of the harness under this
session's scratchpad retargeted from port 9223 to **9226** so it cannot
attach to another lane's browser. The copy also adds a `PROBE_GL=swiftshader`
switch (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`)
for the case where headless Chrome comes up with no WebGL at all; numbers
taken that way are a floor, not the user's GPU, and are labelled as such.

Noted in passing: the theme build fingerprint changed between two probe runs
sixty seconds apart (`e8d09a0a1324` then `b32736bba0f5`) because another lane
deployed mid-run. It did not affect the phase 0 result, which is about our own
plugin, but it is exactly the hazard `stamped.sh`'s fingerprint line exists
for.

---

## Phase 0: scaffold, build, dev plugin, setting, mount and fallback

Commit: (see below)

### What shipped

- `grid/` with its own Vite + TypeScript build. One IIFE bundle
  `grid/dist/refract-grid.js` plus `grid/dist/refract-grid.css`, both
  committed. `grid/node_modules` gitignored, lockfile committed.
- pixi.js 8.6.6 is a dependency and will be bundled IN (the host has no
  module loader and no CDN). React is **not imported at all**: every
  component is built from `PluginApi.React.createElement`, read off the
  window after `whenReady()` confirms the API exists. That is stronger than
  declaring React external with a global: a rollup IIFE evaluates its
  globals at load, so `PluginApi.React` as an external global would throw if
  our script ever ran before Stash published the API. `react` and
  `react-dom` are still listed in `rollupOptions.external` as a tripwire, so
  an accidental import fails the build instead of shipping a second React.
- `refract.webglPerformerGrid` in `refract.js`: reader
  `isWebglPerformerGrid()`, `toggleWebglGrid()`, membership in
  `REFRACT_SYNC_KEYS` so it mirrors to the server UI config with every other
  preference, and a switch "WebGL performer grid (preview)" in The
  Suggestion Box. Default OFF. There is deliberately no body class and no
  apply step: nothing in refract.js reads this key, the grid bundle does.
- The override, with its gate.

### The hook-order trap, and why `GridSwitch` exists

`instead` functions are invoked as part of the patched component's own
render, so anything they call runs in that fiber. Calling `next(props)`
directly from the `instead` function runs **Stash's** hooks
(`useContainerDimensions`, `useCardWidth`) in that fiber. Rendering our grid
instead runs none. So the moment the gate flipped mid-session, React would
see a different number of hooks in the same fiber and throw "rendered more
hooks than during the previous render", which unmounts the tree and blanks
the page.

The cure is that the `instead` function calls no hooks and returns exactly
one element type, `GridSwitch`. `GridSwitch` decides, and renders either
`PerformerGrid` or `NativeGrid` (`(p) => p.next(p.inner)`), each its own
component type with its own fiber. Switching between them is an ordinary
unmount and mount.

### What falls back to Stash's grid, and why

Every one of these returns `next()`. The reason is logged to the console, so
a fallback is never indistinguishable from a broken registration.

| Condition | Why |
|---|---|
| setting off | default |
| Stash older than 0.28.1 | the patch point does not exist; `instead` never fires |
| another plugin holds `PerformerCardGrid` on Stash 0.26 or older | a second `instead` threw there; caught, costs the grid and nothing else |
| no WebGL context | probed once at registration |
| `PluginApi` never arrives | polled for 20s |
| Classic performer card layout (`refract-perf-layout-card` absent) | the canvas draws the playing card only |
| light mode (`refract-light`) | every baked texture in the port is the dark palette |
| `performers` prop missing or not an array | nothing to draw |

### Measured

`/performers?perPage=40` at 1440x1000, dark, via the lane's own probe:

| | setting off | setting on |
|---|---|---|
| `.refract-grid-marker` present | false | **true** |
| native `.performer-card` count | 40 | 40 (marker build still calls `next()`) |
| `refract-grid.js` script tag | true | true |
| `refract-grid.css` stylesheet | true | true |

Mount and fallback both proven on the real page.

### Customiser elements: not yet honoured

Phase 0 draws nothing, so the whole list is outstanding. Tracked in phase 2.
