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

---

## Phase 1: the POC ported, fed by the prop

Commit: (see below)

### What shipped

`grid/src/`: `layout.ts`, `plate.ts`, `renderer.ts`, `flags.ts`, `grid.ts`
(the imperative controller), `component.ts` (the React half). The grid draws
the whole page of performers from the `performers` prop; there is no GraphQL
query for the data at all, only the favourite mutation.

### What the POC got wrong, measured

The POC scaled every piece of card furniture by `cardW / 220`, on the
assumption that a bigger card carries bigger type. Measured on the live
playing card at three card widths (273.19, 259.00 and 248.66, obtained by
running the same zoom at three viewport widths):

| | 273.19 card | 259.00 card | 248.66 card |
|---|---|---|---|
| name font | 17.50px | 17.50px | 17.50px |
| pill value font | 13.09px | 13.09px | 13.09px |
| pill label font | 7.14px | 7.14px | 7.14px |
| country font | 10.08px | 10.08px | 10.08px |
| name left edge | 35.98px | 35.98px | 35.98px |
| heart, from the right | 66.78px | 66.78px | 66.78px |
| pill height | 36.22px | 36.22px | 36.22px |
| name banner width | 203.39px | 192.75px | 185.00px |

Everything is fixed except the widths that depend on the card. So the POC's
scale factor is 1, always. Other corrections, all from the same measurements:

- **The stat strip has FOUR pills always**, including the ones the performer
  does not have, drawn dim with a dash. The POC dropped absent chips.
- **Its own fit ladders.** refract.js steps `--pc-badge-scale` through
  `[1, 0.85, 0.7, 0.55, 0.45]` and the name font through
  `[1.25, 1.1, 0.95, 0.85, 0.75, 0.7]rem`. The POC invented a continuous
  shrink and then dropped trailing chips, which no card in the theme does.
- **The card is 2:3 plus its rim**, not the POC's 340/220: a 273.19px card is
  408.78px tall, and `(cardW - 2) * 1.5 + 2` reproduces every measured height
  to the hundredth.
- **The tier glow reaches 117px**, not the POC's 64px pad. Baked at 1x
  instead of 2x to pay for the larger texture, which costs nothing because
  the glow is entirely blur.
- **The inner bleed is `inset 0 0 15.5px 1.6px rgba(bright, .455)`**, a
  lit-from-within wash. The POC drew a 1.5px rim with a 10px shadow, which is
  why its cards read cooler than the theme's.
- **The name carries no text-shadow and no background strip.** The glow is
  four `drop-shadow()` layers on a filter, which the POC had right; its sizes
  (2px white, 6px bright, 14px colour) are now the measured ones.

### A rendering fault the source could not show

Screenshotted next to the DOM card, every canvas card carried a faint dotted
diagonal from corner to corner. It is the shared edge of the two triangles a
sprite quad is made of, drawn because the Pixi application was created with
`antialias: true` and the thumbnail was rounded with a tessellated Graphics
mask. Nothing in the code says "draw a line".

Fixed twice over: `antialias: false` (every texture is pre-baked at 2x with
the 2D canvas, so MSAA bought nothing), and the whole thumbnail bake moved
off Pixi. It is now a plain `Image`, a 2D canvas, a `roundRect` clip and one
`drawImage`. That also retires the POC's hardest-won gotcha: `Assets.load`
needed `loadParser: 'loadTextures'` because Stash's image URLs have no
extension, and loading the image ourselves means there is no parser to name.

### Scroll

The page scrolls natively. The canvas is one viewport-sized surface inside
the root, moved by a transform written once per frame from `window.scrollY`
read INSIDE the rAF callback, which the browser runs after that frame's
scroll offset is settled. Canvas and page land together; nothing chases
anything. The root's position in the document is cached and refreshed on
resize, on the ResizeObserver and 160ms after a scroll stops, because a
`getBoundingClientRect` per frame is a forced layout per frame, which is the
cost the rebuild exists to remove.

The POC owned the page scroll outright, with its own wheel handler, lerp and
scrollbar. That cannot survive inside Stash and is not needed: the POC needed
it because its DOM layer carried the text, and text drifting by a frame is
visible. Ours carries nothing visible at all.

### Measured, `/performers?perPage=40` at 1440x1000

| | DOM grid | WebGL grid |
|---|---|---|
| DOM nodes inside the grid container | 3,048 | **43** |
| DOM nodes in the whole document | 3,569 | **564** |
| first card x / width / height | 20.02 / 273.19 / 408.78 | 20.00 / 273.19 / 408.80 |
| live cards while scrolling | 40 | 20 to 30 |
| nodes in the grid while scrolling | 3,048 | 43 to 63 |

Card geometry matches Stash's own to a fiftieth of a pixel at 1440, which is
what `calculateCardWidth` reproduced from the container width and the zoom
index.

Scroll, virtualisation, click-to-navigate through the router, the favourite
mutation and selection by keyboard all verified on the live page. Pressing
space on a card put "1" in Stash's own selection toolbar, which is the proof
that selection state stayed Stash's.
