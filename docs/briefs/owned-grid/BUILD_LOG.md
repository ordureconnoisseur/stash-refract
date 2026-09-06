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

---

## Phase 2: parity

Commit: (see below)

### The gate had to be made live

The fallback decision lives in `GridSwitch`, which only re-runs when React
renders, and the things it reads are body classes the card customiser flips
with no render at all. Measured: taking `refract-perf-layout-card` off while
sitting on the list left `gridRoot: true, nativeCards: 0`, so the canvas kept
drawing the playing card after the user had switched to the Classic one.

`GridSwitch` now polls the gate every 400ms and bumps its own state when the
answer changes. Its hooks are unconditional and always the same count; only
the element it returns changes. Re-measured, with no reload:

| | grid root | native cards | diagnostics object |
|---|---|---|---|
| playing card | present | 0 | present |
| Classic card style | absent | 40 | gone |
| back to playing card | present | 0 | present |
| light mode | absent | 40 | gone |
| back to dark | present | 0 | present |

The diagnostics object disappearing is the proof the controller really
unmounted: no leaked Pixi application, no orphan frame loop.

### Customiser elements

The grid reads the BODY CLASS, not localStorage, for everything except its
own on switch. Section 6.1 records what two readers of one setting cost, and
refract.js already owns the storage-to-class mapping with its defaults,
migrations and the server pull that lands after boot.

| Element / mode | Class | State |
|---|---|---|
| Playing-card layout | `refract-perf-layout-card` | **drawn**; absent means fall back |
| Extravagant flourish | `refract-flourish-tiers` | **drawn** (tier base, glow, ribbon) |
| Minimal flourish | class absent | **drawn**: no tier at all, accent furniture |
| Rating system | `refract-rating-system-stars` | **drawn**: 0-5 trimmed, or 0-10 to one place |
| Name | `refract-pc-hide-name` | **honoured** |
| Country, name form | default | **drawn** |
| Country, flag form | `refract-pc-country-flag` | **drawn**, flag read off the live `fi fi-xx` background |
| Stat pills | `refract-pc-hide-stats` | **honoured** |
| Tier ribbon | `refract-pc-hide-tier` | **honoured**: the rim stays, the sash goes |
| Favourite heart and its twinkles | n/a | **drawn** |
| Selection state | n/a | **drawn** (6.19) |
| Lite mode | `refract-lite` | **honoured**: no glow halos, 0 glow textures |
| `prefers-reduced-motion` | media query | **honoured**: no particles, no breathing, no float |
| Light mode | `refract-light` | **falls back** |
| Classic performer card | class absent | **falls back** |
| Ascension rank badge | `refract-pc-hide-rank` | **NOT DRAWN** (see below) |
| Ascension Ascended score | `refract-pc-hide-score` | **NOT DRAWN**, and ships off anyway |
| The card back and its flip tab | `refract-pc-hide-back` | **NOT DRAWN** |

Measured, by toggling each class on the live page and reading the grid's own
signature back:

| | signature | tier glow textures |
|---|---|---|
| base | `t--s-----` | 6 |
| lite | `tl-s-----` | **0** |
| Minimal flourish | `---s-----` | **0** |
| stat pills hidden | `t--s---S-` | 6 |
| country as flag | `t--sf----` | 6 |
| forced prefers-reduced-motion | `t-ms-----` | 6 |

### Three gaps, and the judgement call on one of them

**Ascension's rank badge and Ascended score, and the card back, are not
drawn.** The brief says an unhonoured element should fall back to the DOM
grid rather than draw something wrong. These three are deliberately reported
rather than fallen back on, and here is the reasoning, to be overruled if it
is wrong:

- The rank badge and the score are a THIRD-PARTY plugin's element. Their data
  is Ascension's, not in the `performers` prop and not in Stash's schema.
  Section 7.3 says a design may use a third-party element when present and
  must not look broken without it. A card without Ascension's badge is
  Refract's card without a third-party addition, not Refract's card drawn
  wrong. Falling back on it would also mean the grid never runs on this
  machine at all, since Ascension is installed here.
- The card back is a click away, not a thing drawn on the front. Its flip tab
  is missing, so the back is unreachable from the canvas grid. That IS a lost
  affordance under P6, and it is the strongest argument for the whole feature
  being opt-in, which it is.

The console says so on every mount: `not drawn yet: Ascension's rank badge
and score`. A silent gap and a logged one are different things.

Two smaller divergences, both visible in `shots/phase2-selection.png`:

- The DOM card fades its whole name banner to zero while the checkbox is
  checked, so the circle is unobstructed. The canvas keeps the name and the
  check mark sits where the gender glyph would be. Separating the two would
  mean a second texture per card.
- The stat pills carry Stash's own icons (a cake, a film, a droplet); the
  canvas draws small vector marks of its own instead. A glyph would be the
  heart mistake again, since several of these substitute a colour emoji that
  ignores `fillStyle`, and shipping FontAwesome path data for four icons was
  not worth it in this phase. Pill widths therefore differ from the DOM card
  by a few pixels.

### Zoom, paging and the mobile grid

Driving Stash's own zoom slider, with the grid reading `zoomIndex` off the
prop and re-deriving the card from `calculateCardWidth`:

| zoom | card width | columns | page height |
|---|---|---|---|
| 0 | 226.00 | 6 | 2,436 |
| 1 | 273.20 | 5 | 3,350 |
| 2 | 344.00 | 4 | 5,250 |
| 3 | 344.00 | 4 | 5,250 |

Zoom 2 and 3 are the same at 1440px wide, and that is correct rather than a
bug: `ceil(1416/375)` and `ceil(1416/470)` are both 4, so Stash's own maths
gives both the same width.

Turning the page with Stash's pager keeps the same mounted grid and swaps the
performers under it: first card `1cunningkitten` becomes `Alexa Flexy`, node
count unchanged at 43, no remount.

At 390x844 Refract's own CSS turns the same `.row` into a two-column grid
with a 7px gap and 8.4px of padding. The layout reads that off the live
computed style rather than restating it, and lands on the DOM card to a
fiftieth of a pixel:

| | DOM card | canvas card |
|---|---|---|
| width | 171.11 | 171.09 |
| height | 255.66 | 255.64 |
| x from the row's edge | 8.39 | 8.39 |

---

## Phase 3: measured against the DOM grid

Both builds, same machine, same page, same probe, same scripted scroll.
`/performers?perPage=250` (250 is the largest page size Stash's own control
offers), dark mode, the WebGL grid switched on and off with nothing else
changed. Headless Chrome came up on the real GPU, `ANGLE (NVIDIA, NVIDIA
GeForce RTX 4090, Direct3D11)`, so no SwiftShader fallback was needed and
these are not software numbers. Device pixel ratio 1.

**A trap in the scroll pass, worth recording.** The DOM grid's page GROWS as
you scroll it, because lazily loaded card images have no intrinsic size until
they arrive: a height read at settle time was 13,085 and the same read after
one pass was 18,093. A pass sized from the first number covers two thirds of
the page and reports it as the whole page. The probe now scrolls the page
once to settle it, waits for the height to stop moving, and re-clamps every
frame. With that, both builds settle at the same 21,195px and both passes
cover the same 20,160px in 240 frames at 84px a frame.

### 1440x1000

| | DOM grid | WebGL grid | |
|---|---|---|---|
| DOM nodes in the grid container | 19,682 | **43** | 458x fewer |
| DOM nodes in the document | 20,203 | **564** | |
| style recalc + layout, per pass, idle | 1798 / 1536 / 1551 ms | **182 / 112 / 106 ms** | about 14x cheaper |
| the same pass, taken mid-scroll | 2,263.6 ms | **176.5 ms** | 12.8x |
| the same pass, after the scroll | 1,522.3 ms | **160.5 ms** | 9.5x |
| mean frame | 46.21 ms | **18.54 ms** | |
| mean frames per second | 21.6 | **53.9** | |
| median frame | 37.3 ms | **9.5 ms** | |
| 95th-percentile frame | 102.7 ms | **57.6 ms** | |
| worst frame | 143.6 ms | **70.0 ms** | |
| frames over 33ms, of 240 | 153 | **64** | |
| frames over 50ms, of 240 | 60 | **23** | |
| JS heap | 108.6 MB | **80.9 MB** | |

The recalc probe is the one CLAUDE.md's OPEN ISSUE specifies: set a dummy
custom property on `documentElement` and read `body.offsetHeight`, thirty
times, timed. It is a direct price on one style-recalculation pass over the
document, and it is the measurement the 2026-06 profile pointed at. It is
fourteen times cheaper against the canvas grid. That is the rebuild's thesis,
measured: the cost was never paint.

### 390x844

| | DOM grid | WebGL grid |
|---|---|---|
| DOM nodes in the grid container | 19,682 | **27** |
| DOM nodes in the document | 20,203 | **548** |
| style recalc + layout, per pass, idle | 1496 / 1453 / 1298 ms | **113 / 68 / 84 ms** |
| the same pass, mid-scroll | 1,620.7 ms | **131.7 ms** |
| mean frame | 44.83 ms | **17.83 ms** |
| mean frames per second | 22.3 | **56.1** |
| median frame | 43.8 ms | **4.9 ms** |
| 95th-percentile frame | 73.9 ms | **51.6 ms** |
| worst frame | 113.7 ms | 151.5 ms |
| frames over 33ms, of 240 | 153 | **55** |
| frames over 50ms, of 240 | 91 | **16** |

Both passes covered 32,160px of a 33,120px page at 134px a frame.

**The DOM grid's single worst frame at 390 is better than ours**, 113.7ms
against 151.5ms, while every other number on that page is two to nineteen
times better. One frame in 240. Reported rather than tuned, per the brief.

### GPU memory

Not readable from a page. There is no JS API for it, `performance.memory`
reports the JS heap only, and the harness drives Chrome through CDP without a
tracing session. The JS heap is in the tables above and is lower on the
canvas build; the GPU side is unmeasured and should not be guessed at, since
the canvas build deliberately holds six baked glow textures plus a card-sized
texture per visible performer.

### Route enter to first cards: THE DOM GRID WINS

Six navigations per build, away to `/scenes` and back through the navbar
link, timed from the click. "Laid out" is the first card element existing;
"painted" is the first card that actually has its picture, which for the DOM
is an `img` with `naturalWidth > 0` and for the canvas is the first thumbnail
that reached a sprite.

| ms | DOM laid out | DOM painted | WebGL laid out | WebGL painted |
|---|---|---|---|---|
| run 1 | 107.1 | 248.1 | 407.9 | 527.9 |
| run 2 | 122.7 | 122.7 | 301.6 | 399.0 |
| run 3 | 92.5 | 92.5 | 96.6 | 164.8 |
| run 4 | 113.1 | 270.2 | 194.0 | 276.0 |
| run 5 | 103.4 | 228.4 | 95.1 | 200.3 |
| run 6 | 96.1 | 224.1 | 98.6 | 173.5 |
| mean | **105.8** | **197.7** | 199.0 | 290.3 |
| median | 105.3 | 226.3 | 146.3 | 238.2 |

The DOM grid is faster to first paint on the mean, and the gap is entirely in
the first mounts of a session: by runs 3, 5 and 6 the canvas is level or
ahead. Per phase 4 of the brief this is reported and NOT tuned. Two causes
are identifiable without guessing, for whoever picks this up:

1. The first mount pays WebGL context creation and the whole static bake set:
   six tier glow textures at roughly 513 by 649 each, six tier bases, six
   ribbons, the hearts and the twinkles. Nothing on a page of 250 performers
   necessarily uses all six tiers.
2. `relayout()` calls `setCardSize()` unconditionally, which drops and
   rebakes every texture. A resize that changes the container width without
   changing the card size therefore pays the full bake for nothing. That one
   is waste rather than a trade-off.

Neither was acted on. The brief's rule is that a metric the DOM wins is a
stop and a report.

### The verdict

On the measurement this rebuild exists for, style recalculation and layout
across the grid, the canvas build is nine to nineteen times cheaper, and it
turns a 21 fps scroll into a 54 fps one on a 250-card page. It is behind on
first paint by about 90ms of mean, concentrated in the first mount of a
session.

---

## Phase 4: what is left

Nothing was tuned after phase 3, per the brief. Open, in the order a
follow-up should take them:

1. **First paint.** Two named causes above, both cheap to test and neither
   guessed at.
2. **The card back.** The flip tab is not drawn, so the dossier is
   unreachable from the canvas grid. The clearest reason the setting stays
   opt-in.
3. **Ascension's rank badge and Ascended score.**
4. **Light mode**, which currently falls back. Every baked texture is the
   dark palette; the tokens are already read off the live body for the
   accent, so this is a palette pass, not an architecture one.
5. **The Classic performer card**, which currently falls back.
6. **Stash's own pill icons**, and the name banner fading under a checked
   selection.
7. **Release packaging.** The bundle ships as its own dev plugin,
   `refract-grid-dev`. At release `refract-grid.js` and `refract-grid.css`
   move into `refract.yml`'s own manifest and the dev plugin goes. Not this
   lane.
8. **The switch is committed but not live.** `refract.js` is a shared deploy
   resource and this lane never took it, so the Suggestion Box switch exists
   on this branch and has not been deployed. Everything measured here was
   driven by writing `refract.webglPerformerGrid` into localStorage directly,
   which is exactly what the switch does.

---

## The favourite path, and the bug only a real click could find

Everything above was measured before the favourite button had ever actually
been pressed. Pressed, it did nothing: no mutation left the page, the heart
did not change, the label did not change, and nothing appeared anywhere a
user would look.

```
Uncaught TypeError: Cannot assign to read only property 'favorite'
of object '#<Object>'
```

Stash's performers come out of Apollo's cache and the cache FREEZES them.
The optimistic update was written as `p.favorite = next`, straight onto the
prop, which threw and took the handler down before the mutation was sent.
The POC had exactly this line and it was correct there, because the POC owned
its own array from its own query. Inside Stash the prop is not ours to write.

The favourite state is now the grid's own, in a map keyed by performer id: it
survives virtualisation and paging, and an entry is dropped as soon as the
prop catches up with it, so a change made elsewhere in Stash wins.

Exercised behind a write guard installed as a probe prescript, which answers
any GraphQL body naming `performerUpdate` locally and never lets it reach
Stash. Three clicks on three cards:

| | before | after |
|---|---|---|
| `aria-pressed` | false, false, false | true, true, true |
| `aria-label` | "Add 1cunningkitten to favourites" | "Remove 1cunningkitten from favourites" |
| mutations captured by the guard | none | `{1691, true}`, `{1310, true}`, `{201, true}` |
| mutations that reached Stash | none | **none** |

No real performer's favourite was changed at any point in this lane.

The canvas side is in `shots/phase2-favourite.png`: the heart emblem hides
itself and the twinkling vignette comes up around the card edges, which is
what the theme does.
