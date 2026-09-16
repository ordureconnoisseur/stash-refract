# perf-scroll build log

The author, minutes after the `f2c1c60` deploy: "scrolling feels jankier on
the performer page. do you think thats right? I thought performance was
improved". The deploy before it was `15d8d6d`; the difference is two merges,
`grid-hover-fixes` (the three grid bundles) and `performer-narrow-fixes`
(`css/12_mobile.css`, entirely inside two `max-width: 900px` blocks and
therefore not in force at the width measured here, which is 1440).

Branch `perf-scroll`, worktree
`C:\Users\ethork\Projects\stash-refract-perfscroll`, based on `entity-pages`
at `f2c1c60`.

## The short answer

**No. `f2c1c60` is not measurably worse than `15d8d6d` on either route, at
either lite setting, with the pointer over the cards or off them.** On the
author's own settings, with the pointer resting on a card and the page
scrolled 3000px, the two builds read 495 frames / p95 22.2ms / 11 frames over
32ms against 485 / 25.1 / 12, which is the same reading twice; on the
lite-off tiered page `f2c1c60` is the better of the two.

**But the scroll IS spiky, and it was spiky before the deploy too.** The
cause is named below and fixed in `163ca28`: the back of a card is built when
a pointer claims it, and a page scrolling under a pointer that is not moving
claims one card per row. Seven claims, seven back queries and up to four
card-sized 2D canvas bakes each, in the middle of the gesture. With that
deferred the same scroll reads 534 frames / p95 19.4ms / 8 frames over 32ms
and **zero** back queries, which is the control reading for the same page
with the card back turned off in settings.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database, read only. Probe port 9238, `PROBE_LANE=perf-scroll`, a private
  copy of the shared `probe.js` and `stamped.sh` with 9223 changed to 9238.
  The only other change to the probe copy is a `PROBE_CHROME_FLAGS`
  pass-through, which in the end was not needed: headless Chrome here already
  answers WebGL with `ANGLE (NVIDIA, NVIDIA GeForce RTX 4090, D3D11)` rather
  than SwiftShader, checked before the first run, so the canvas grid was
  measured on the real GPU.
- **The theme's deploy directory was never written.** Read at the start and
  again at the end, `grid/dist/refract-grid.js` hashes `915c9e97ae4b` and
  `grid-scenes/dist/refract-scenegrid.js` `02250df4360d` with `\r` stripped,
  which are `f2c1c60`'s, so the build the author was looking at is the one
  this log calls "new".
- **One dev plugin, `refract-zz-perfscroll-dev`**, id sorting after `refract`
  so its `patch.instead` registers first and wins; removed at the end of the
  lane and `reloadPlugins` run after. `swap.sh old|new|fix [sg]` puts a build
  in it, so every reading comes through the same door and a "before" run is
  not a run with no plugin. Every performer grid run reported
  `dropped 1, kept 1`, `["refract-zz-perfscroll-dev KEPT", "unknown
  dropped"]`; every scene grid run the same on `SceneCardGrid`.
- **The two builds came out of git, not out of a rebuild**
  (`git show 15d8d6d:grid/dist/refract-grid.js` and the same for `f2c1c60`),
  so no toolchain difference can enter the A/B. They hash `77aacfae4e18` and
  `915c9e97ae4b`, the same two files the grid-hover lane measured. Separately,
  a clean `tsc && vite build` of `f2c1c60`'s `grid/src` in this worktree
  reproduces `915c9e97ae4b` byte for byte, so the "fix" build differs from
  the shipped one only by this lane's commit.
- Every run carried `pre-all.js` (errors, console capture, the write guard),
  `pre-clear.js`, this lane's `pre-fps.js`, the first-wins prescript, and
  locked Storage seeds for `refract.webglPerformerGrid`, `refract.liteMode`
  and, where the route needed them, `refract.ownPerformerPage`,
  `refract.webglSceneGrid` and `refract.pcHideBack`.
- `{ configuration { ui } }` read before the first run and again after the
  last: the same 53 `refract` keys, none added, none removed, no `own*`, no
  `webgl*`, `refract.liteMode` still `1` and `refract.pcHideBack` still `0`.
  The guard held.

### The author's live settings are LITE MODE ON, and that changes the question

`refract.liteMode` reads `1` in the server UI config, and the grid's own
readout on a cold probe profile agrees: `config.lite true`, `glowing 0`,
`body.refract-lite`. **In lite the whole of `grid-hover-fixes` is inert.**
`plainHoverGlowTex` returns null in lite, `bakeTierHoverGlow` is not called in
lite, `glowCount()` is 0 and the tilt does not bind, so neither the new tier
hover textures nor the new untiered hover halo nor the `Eased` fade exists on
the author's own page at all. Everything below is therefore measured at both
lite settings: lite on, which is what the author sees, and lite off, which is
where the new code actually runs.

### What the numbers mean on this rig

Headless Chrome serves `requestAnimationFrame` unthrottled: the median
interval is 2.8ms, not 16.7ms. So **the rAF interval here is not a display
cadence, it is the main thread's own per-frame cost**, and the useful
readings are:

- **frames**: how many rAF callbacks the window served. More is less work per
  frame. This is the most sensitive number the rig has.
- **p95 / max / frames over 32ms**: the same distribution read as blocking.
  A gap over 32ms is the main thread busy for at least that long, which on a
  60Hz display is a dropped frame whatever the vsync does.
- **claims**: `pointerover` on a hit element or a theme card, counted at the
  document in the capture phase, so both surfaces are counted the same way.
- **backQ**: `fetch` bodies naming `findPerformer` beside `findImages`, which
  is `flipQuery` in `grid/src/back.ts` and nothing else. Counted in the
  prescript so it works on every build without one of them carrying a counter.

`longtask` entries are supported here (`PerformanceObserver.supportedEntryTypes`
contains it) and read **0 in every run**, including runs whose worst rAF gap
was 190ms. The entry type does not fire for this work on this build of
Chrome, so it is reported as a null result rather than as a zero.

## 1. The A/B, `/performers`, 1440 x 900, dark, motion on

`/performers?sortby=name&perPage=100`, 5 columns, 20 to 30 live cards, a
scripted wheel of 100px every 50ms to 3000px, three runs per cell, medians
with the run-to-run range beside them.

### 1a. The author's gesture: the pointer already resting on a card

The pointer reaches the card and the page settles BEFORE the window opens, so
what is inside the window is the scroll and not the arrival. Lite on.

| build | frames | p95 | max | frames > 32ms | claims | back queries |
|---|---|---|---|---|---|---|
| `15d8d6d` old | 485 [472..502] | 25.1 | 63.9 | 12 [7..13] | 7 | **7** |
| `f2c1c60` new | 495 [480..496] | 22.2 | 52.8 | 11 [9..14] | 7 | **7** |
| this lane's fix | **534 [521..547]** | **19.4** | **47.2** | **8 [8..10]** | 7 | **0** |

Every old-against-new difference is inside the spread the same cell shows
across its own three runs, and new is on the better side of three of the four
columns.

### 1b. The same page with the whole gesture measured, including arrival

The window opens before the pointer moves, so the first hover claim is inside
it. Three runs each, the interleaved sweep (build alternated within each
repetition, so a machine drifting over forty minutes cannot read as a build
difference), four runs per cell.

| build | pointer | frames | p95 | max | frames > 32ms |
|---|---|---|---|---|---|
| old | over cards | 469 [453..490] | 25.0 | 151.5 [138.9..169.5] | 12.5 [9..18] |
| new | over cards | 463 [450..479] | 25.1 | 148.7 [133.3..166.7] | 16 [8..17] |
| old | off the grid | 575 [570..583] | 19.5 | 49.9 | 10 [9..11] |
| new | off the grid | 566 [562..576] | 20.9 | 54.2 | 11.5 [9..15] |

The same answer: no difference either build can be told from noise.

**The 150ms in the `max` column is the first hover claim, and it is at the
same place in every run**: the worst gap of every `over` run lands 176 to
271ms into the window, which is the pointer arriving, and reads 144, 164,
145, 181 and 203ms on `15d8d6d` and 150, 156, 169, 169, 172 and 192ms on
`f2c1c60`. The DOM grid's worst gap in the same gesture is 75 to 86ms. That
one-off arrival cost is section 4.

### 1c. Lite off, and the page where the new hover textures actually exist

`/performers?sortby=rating&sortdir=desc&perPage=100`, so every card is
tiered, `glowing 6`, the tilt bound and drawing. Warm pointer, three runs.

| build | frames | p95 | max | frames > 32ms | back queries |
|---|---|---|---|---|---|
| old | 318 [317..334] | 44.4 | 80.5 | 29 | 7 |
| new | **351 [296..385]** | **38.9** | **72.2** | 28 | 7 |
| fix | **387 [376..387]** | 38.9 | **61.1** | 28 | **0** |

Where `grid-hover-fixes` is not inert, `f2c1c60` is the FASTER of the two
builds, on every column. The six new tier hover textures and the new
`syncGlow` per-frame writer cost nothing measurable; the rewritten
`bakeShadowStack` bakes happen at mount, not during a scroll.

### 1d. Against the DOM grid, which is what the author remembers

Switch `refract.webglPerformerGrid` off, through the same dev plugin, so the
comparison is the theme's own cards rather than a run with no plugin. Lite
on, three runs, the warm gesture.

| grid | pointer | frames | p95 | max | frames > 32ms | claims |
|---|---|---|---|---|---|---|
| DOM | over cards | **208 [189..216]** | **33.5** | 52.8 | 14 [13..17] | 10 |
| canvas new | over cards | 462 [456..479] | 25.0 | 61.0 | 13 [10..14] | 8 |
| canvas fix | over cards | 532 [512..543] | 24.9 | 58.4 | 11 [9..13] | 7 |
| DOM | off the grid | 466 [371..483] | 13.9 | 44.4 | **1 [1..5]** | 0 |
| canvas new | off the grid | 531 [514..545] | 22.3 | 50.0 | 10 [7..12] | 0 |
| canvas fix | off the grid | 527 [509..532] | 25.0 | 58.4 | 13 [11..14] | 0 |

Two readings worth keeping apart:

1. **With the pointer over the cards the canvas grid is more than twice the
   DOM's throughput** (462 frames against 208) at a lower p95. Performance was
   improved, and the wider the settings the bigger the gap: at lite OFF the
   same DOM cell reads 127 frames, p95 72.2 and **40** frames over 32ms
   against the canvas's 468 / 27.7 / 14. That is the `:has()` churn
   `CLAUDE.md`'s open issue describes, and the canvas grid does not have it.
2. **With the pointer OFF the grid the DOM produces one frame over 32ms per
   3000px and the canvas produces ten to thirteen.** The canvas serves more
   frames overall and a lower `max`, but its scroll is lumpy where the DOM's
   is flat. That is section 5, and neither build nor this lane's fix moves it.

## 2. Why: the profile

Chrome `Profiler` at a 100 microsecond sampling interval, on its own port
(9239) so it never shared a browser with a sweep, over the same gesture.
Self time, milliseconds, `f2c1c60`, lite on.

| frame | pointer over cards | pointer off the grid |
|---|---|---|
| `(idle)` | 1614.0 | 1513.1 |
| `(program)` | 724.1 | 622.1 |
| **`drawImage`** | **108.3** | **21.2** |
| `(garbage collector)` | 51.1 | 28.8 |
| `scale` | 32.7 | 35.6 |
| `frame` (the grid's rAF) | 30.5 | 33.0 |
| **`measureText`** | **24.7** | 7.1 |
| **`getContext`** | **19.8** | 14.8 |
| `fillText` | 10.8 | 3.7 |
| `followFloat` | 12.2 | 6.7 |

The grid's own per-frame loop is 30ms of a 2.8 second window on both. The
difference between the two columns is entirely **2D canvas baking**:
`drawImage` goes from 21ms to 108ms, `measureText` from 7 to 25, `fillText`
from 4 to 11. Those are bakes that only happen when a card is hovered.

## 3. The cause, isolated: the back of the card is built by the scroll

`setTabShown(true)` calls `ensureBack()`, which bakes a card-sized back face
at once, fires `fetchBack`, and re-bakes when the query lands, again when the
portrait decodes, and again if `loadCategoryOrder` answers: **up to four
card-sized 2D canvases per card claimed.** The first claim in a grid also
carries `libraryHasCategories` and `loadCategoryOrder`, which is why the
arrival costs 150ms where the later claims cost 40 to 70.

A pointer resting over a scrolling grid claims one card per row that passes
under it. Measured: 7 to 8 claims and 7 back queries per 3000px.

The control is the author's own switch. `refract.pcHideBack = 1` makes
`ensureTab` return before it builds anything, so the hover still fires, the
card still lifts and nothing bakes a back. Lite on, warm pointer, three runs:

| condition | frames | p95 | max | frames > 32ms | claims |
|---|---|---|---|---|---|
| new, back on | 462 [456..479] | 25.0 | 61.0 | 13 [10..14] | 8 |
| **new, back off** | **541 [541..545]** | **19.4** | **44.5** | **9 [8..10]** | 8 |

The same gesture with the cold arrival inside the window reads 463 / 25.1 /
148.7 / 16 with the back on and 576 / 16.7 / **52.7** / 9 with it off: the
150ms arrival spike is the first back, not the tilt and not the halo.

## 4. What changed. `163ca28`

`grid/src/renderer.ts`, plus one diagnostic getter in `grid/src/grid.ts`.

**Two clocks, and the answer is which is later.**

- `GridRenderer.setScroll` stamps `canvasMovedAt`. It is already called from
  the controller's frame loop whenever the canvas actually travels, so this
  is the same signal the transform is written from rather than a second
  reader of `window.scrollY`.
- A passive `pointermove` listener on the window stamps `pointerMovedAt`.
  One number, one assignment.
- `pointerLed()` is `pointerMovedAt > canvasMovedAt`: the pointer brought the
  card, so the claim is a reader's and the back is built at once, exactly as
  before. Otherwise the card came to the pointer and the claim waits.
- `isScrolling()` is `performance.now() - canvasMovedAt < SCROLL_QUIET_MS`,
  and `tick` honours a waiting claim on the first frame that is not
  scrolling. `tick` already runs for every live card every frame; the added
  read is one boolean property, false on all but at most one card.
- `bakeBackFace` defers the same way when the face is not turned toward the
  reader, because three of a back's four bakes arrive late.

**`SCROLL_QUIET_MS` is 250 and the number is measured.** `setScroll` fires
once per wheel event rather than once per frame, so inside one continuous
gesture the canvas is briefly still between notches: instrumented, the gaps
between consecutive canvas moves in one 30-wheel run were 171, 170, 170, 150,
145, 138, 117, 109, 104, 101, 93 and less, and 166 in a second run. **120 was
tried first and let four of eight claims through mid-scroll** (`backsBuilt` 6
to 7 instead of 0). 250 clears the measured maximum with margin, and all it
costs is how soon a resting pointer's back is pre-warmed.

**`movementX` on the boundary event was the obvious answer and was rejected.**
It would have told a pointer-made claim from a scroll-made one with no
threshold at all, and it reads **0 for every claim on this rig**, including
the ones a real `Input.dispatchMouseEvent mouseMoved` caused, because CDP
does not populate it. A signal that cannot be measured cannot be shipped.

### What the fix does and does not change

`grid/dist/refract-grid.css` is byte-identical to `f2c1c60`'s. `pages-front`
imports `grid/src/grid`, so its bundle was rebuilt and checked: identical
with `\r` stripped before and after, `162c6be91afc`, because the diagnostic
getter is tree-shaken out. It is not committed.

**The hovered card is byte-identical.** A 340 x 460 screenshot of a hovered
card after a 1400ms settle, same clip, same performer, `f2c1c60` against this
build: **identical PNG bytes** at lite on (178,098 bytes) and at lite off
(185,397 bytes). The halo at +6, +12 and +18, the rim, the lift, the flip tab
and the tilt cannot have moved, which is a stronger statement than
re-sampling the three offsets the grid-hover lane sampled.

**The leave is the same curve.** The luminance of a 6 x 100 band 12px outside
the card's right edge, 105px above the card's middle (where the flip tab does
not cross), through a real pointer leave at lite off, screenshots 53 to 75ms
apart:

| frame | new | fix | delta |
|---|---|---|---|
| hovered, settled | 82.23 | 82.23 | **+0.00** |
| leave + ~50ms | 115.93 | 115.30 | -0.63 |
| + ~130ms | 108.57 | 109.13 | +0.56 |
| + ~190ms | 107.28 | 107.17 | -0.11 |
| + ~240ms | 106.60 | 106.54 | -0.06 |
| + ~300ms | 106.42 | 106.15 | -0.27 |
| + ~350ms | 106.47 | 106.27 | -0.20 |
| at rest | 91.71 | 91.71 | **+0.00** |

Both endpoints agree to the hundredth and the six frames between them agree
to within 0.63 grey levels while being sampled at slightly different phases.
`syncGlow`, `hoverFade` and `Eased` are untouched by this lane.

**The flip still works.** A real click on the flip tab of a hovered card, same
performer, both builds: 0 `.refract-grid-backlink` before, **3** after, the
route unchanged at `/performers`, zero console errors on either.
`shots/flip-fix.png` is the turned card on this build, with the name, the
tier chip, the rating panel, the category-ratings panel, the media strip and
the six footer stats all drawn.

**The deferral does what it says.** With `backsBuilt` published: the pointer
arrives on a card and one back is built at once (`pointerLed`); six wheels
later, still **one**; 700ms after the last wheel, **two**, the second being
the card the scroll left under the pointer; after the flip, still two,
because the turn used the face that was already there.

## 5. What is left

Three things, none of them this deploy's and none of them fixed here.

1. **The canvas grid's plain scroll is lumpier than the DOM's.** With the
   pointer OFF the grid entirely, lite on, 3000px: the DOM produces **1**
   frame over 32ms and the canvas 10 to 13, though the canvas serves more
   frames (531 against 466) and a lower p95 on the tiered page. The cost is
   `virtualize` mounting and unmounting `CardHandle`s as rows cross the
   buffer, and the plate and thumbnail bakes those queue
   (`PLATE_BAKES_PER_FRAME` 3, `THUMB_BAKES_PER_FRAME` 2, both spent every
   frame during a scroll). `drawImage` still reads 21ms of self time in the
   pointer-off profile with nothing hovered. Unchanged by this lane, present
   on both builds. Ledgered.
2. **The first hover claim in a grid costs 150 to 190ms where the DOM's costs
   75 to 86.** This lane took the back out of the per-row case but the
   arrival still pays for it, plus `libraryHasCategories`,
   `loadCategoryOrder`, the lazy `bakeHoverFrame` and the flip tab's two
   textures, all on one frame. Pre-warming the two library queries and the
   tab textures at grid mount, or on an idle callback, is the obvious shape
   and is more than this lane should take unreviewed. Ledgered.
3. **`longtask` never fires on this surface** even for a 190ms main-thread
   block, on Chrome 153 headless with the entry type reported as supported.
   Every long-task number in this log is therefore a null result, and any
   later lane that plans to gate on `longtask` should check this first.

## What could not be exercised

- **Light mode**: the grid falls back to the DOM there
  (`unsupportedReason` returns `light mode`), so there is no canvas scroll to
  measure and the fix cannot run.
- **Reduced motion** was not swept. The deferral does not read
  `cfg.reducedMotion` and the back is baked at every motion setting, so there
  is nothing mode-specific in it, but that is an argument rather than a
  measurement.
- **A real display.** Headless Chrome serves rAF unthrottled, so every
  reading here is per-frame main-thread cost rather than a dropped-frame
  count against a 60Hz vsync. The A/B is sound because both sides pay the
  same distortion; the absolute numbers are not a frame rate.
- **Touch.** Every gesture here is a wheel with a mouse pointer. A touch
  scroll raises no hover claims at all, so the fault this lane fixes does not
  exist there and the fix cannot change anything.

## The performer page's Scenes tab

`/performers/705/scenes?perPage=100` (2,274 scenes, 45 hit elements,
`scrollHeight` 4,218), `refract.ownPerformerPage` and `refract.webglSceneGrid`
seeded on, lite on, the scene grid bundle swapped in the same dev plugin with
`SceneCardGrid` first-wins, pointer resting on a scene card, 2000px of
scroll, three runs each.

| build | frames | p95 | max | frames > 32ms | claims |
|---|---|---|---|---|---|
| `15d8d6d` | 218 [208..233] | 30.6 | 50.0 | 10 [9..10] | 12 |
| `f2c1c60` | 214 [205..223] | 33.3 | 47.3 | 12 [12..13] | 12 |

The same reading twice, zero console errors on either. The scene card has no
back, so `backQ` is 0 on both and this lane's fix does not apply to that
bundle; `grid-scenes/dist` is untouched.
