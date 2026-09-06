# review-scenegrid: the WebGL scene grid on the 1.25.0 candidate

Reviewed on the deployed candidate (`C:\Users\ethork\.stash\plugins\refract\`,
`DEPLOYED_FROM.txt` tail `4cfc936 entity-pages (overseer, v1.25.0 FINAL
CANDIDATE) 2026-09-06 20:09, parity 50/50`), through the auth proxy on :9998.
Switch `refract.webglSceneGrid`, seeded and pinned in a prescript on every run,
never relied on as a default. `PROBE_LANE=review-scenegrid`, port 9240, own
copy of the harness under this session's scratchpad. The deployed
`grid-scenes/dist/refract-scenegrid.js` was verified byte-identical to the
repo's committed bundle with `\r` stripped from both sides, so every number
here is attributable to a hash.

Nothing in the repo was changed except this file. Nothing was deployed. One
write reached the user's database and was repaired; it is disclosed in
section 4.

---

## 1. Verdict

The switch is not safe to offer as a preview today, and the reason is not
subtle: **hovering any card replaces its picture with a black rectangle** and
leaves it black for as long as the pointer stays, on every card, within
seconds of a user turning the setting on. Everything the rebuild exists for is
real and measured on this build (style recalculation 150 to 248 ms against the
DOM grid's 1,743 to 1,825, 0 frames over 33 ms in a scripted scroll against
25, 651 document nodes against 18,334, no video elements against 250), and the
card itself lands on the theme's card to a whole-card mean channel difference
of 5.7 to 7.1, so this is a good build with a small number of specific holes
in it rather than a shaky one.

What would embarrass the author first is the black hover, and immediately
after it the fact that the build log records three things as settled that this
review measured otherwise: the preview recursion is still throwing (one
uncaught `RangeError` per hover), the Advanced Rating plugin **is** installed
on this machine and its favourite button renders on 40 of 40 DOM scene cards,
and the Favourite heart vignette that the log says could not be checked is
visibly drawn on 6 of 40 cards in the theme's own grid on the rating-sorted
page.

---

## 2. Findings, ranked by how often a user would hit them

### F1. Hovering a card blanks its cover to black. Build.

**Steps.** `/scenes?perPage=250`, 1440x1000, dark, grid on. Move a real
pointer (`Input.dispatchMouseEvent`) to the centre of any card. Wait.

**What happened.** The cover goes black and stays black. Measured as the mean
of the cover interior, three separate cards, fresh page each time:

| card | at rest | hovered | after the pointer leaves |
|---|---|---|---|
| index 0 | 115.5 | **26.9** | 115.5 |
| index 2 | 127.3 | **5.5** | 127.3 |
| index 3 | 123.6 | **3.8** | 123.6 |

Held on one card and sampled at 250 ms, 500 ms, 1 s, 1.5 s, 2.5 s and 4 s: 4.1
at every step, 3.8 per cent of the region above luminance 20. Six seconds
changes nothing. Throughout, the layer reports itself healthy:
`{active: true, ready: 4, paused: false, videoWidth: 640, failed: false,
error: null}`, and `document.querySelectorAll('video').length` is 0 as
designed.

**Two controls, so this is not the rig.** (1) The same page with the switch
off, same scene, same 3 s hover: Stash's own `<video>` reaches
`currentTime 2.99` and the cover region reads 103.2, so this browser paints
video pixels. (2) In the same document, a detached, playing video uploaded by
hand into a WebGL2 texture and read back through a framebuffer returns
`meanUploaded 68.9` with `glErr 0`, so this browser uploads video frames to
WebGL. The renderer is
`ANGLE (NVIDIA GeForce RTX 4090, Direct3D11)`, the same one the build log
names.

**What should happen.** The preview draws the video, as Stash's card does
after its own 200 ms delay. Failing that, the cover stays visible: a hover
must never remove information.

**Which rule.** P1 (the image is the subject), 6.22 rule 2 (failed is a state
and must be handled, not painted over), and 6.1 (hover does three things and
only three; hiding the picture is not one of them).

**Where to look.** `preview.ts`. `Texture.from(v)` is created once and cached
on the layer, then every later hover only changes `src` on the same element;
the sprite is attached on `loadedmetadata`, which fires before any frame is
decoded, so the first upload is empty. If Pixi's `VideoSource` auto-update
never runs after that first upload the sprite draws an empty texture for ever,
which is exactly the observed shape. The same state machine produces F2.

**One caveat, stated honestly.** This is headless Chrome, and
`shots/phase2-hover-preview.png` in the build log appears to show a real frame
for this very scene, so the fix lane should reproduce it in a headed browser
before rewriting anything. Both controls above say the rig is capable, but a
headed check costs a minute and settles it.

### F2. One uncaught RangeError per hover. Build.

**Steps.** Same page. Hover ten cards in turn, 600 ms each, with
`window.addEventListener('error')` installed before the page's first script.

**What happened.** `window.__errs.length` goes 1, 2, 3 ... in lockstep with
the hovers: nine errors after the first ten cards (the first hover is clean,
every later one throws). A fast pointer sweep across one row without pausing
added five more. Every one is:

```
RangeError: Maximum call stack size exceeded
  at Pc._mediaReady   (.../refract/javascript:26979:69215)
  at Pc._onPlayStart  (.../refract/javascript:26979:68710)
  at Pc._mediaReady   (...:69480)
  at Pc._onPlayStart  (...:68710)   [repeating]
```

That is the exact `_onPlayStart -> _mediaReady -> _onPlayStart` loop the build
log records as cured by waiting for `loadedmetadata`. The cure covers the
first hover only, because the texture is built once and every subsequent
`src` assignment re-enters the same handler pair on a source that has no
dimensions again.

**Cost.** A `PerformanceObserver` on `longtask` across seven hovers recorded
none, so no frame over 50 ms. The damage is the uncaught exception itself, on
a page where any other plugin listening to `window.onerror` will see it.

**What should happen.** A hover cycle logs nothing. The build log's own words.

**Which rule.** 10.1's standing lesson that the only tell for this class of
fault is a run that captures `window.onerror` rather than a screenshot; this
one was found the same way and it is still there.

### F3. Selection mode cannot be entered with a mouse, and cannot be entered at all on a phone. Build.

**Steps.** `/scenes?perPage=250`, 1440, grid on, nothing selected. Hover a
card. Click where the DOM card's checkbox sits (card-relative 15, 17.8).

**What happened.** Nothing is drawn there and nothing is listening: the nodes
inside `.refract-scenegrid-hits` are only
`refract-scenegrid-hit`, `refract-scenegrid-perf`, `refract-scenegrid-o`, with
zero inputs or `role=checkbox`. `elementFromPoint` at the checkbox spot returns
the card anchor, and the click **opened the scene** (`/scenes/419`). The
toolbar with nothing selected offers `Edit Filter, Date, Play, Enable
Multiview Picking`; `Select All` and `Select None` only appear once something
is already selected. The only route in is Space on a keyboard-focused card,
which does work (`aria-selected` flips, the toolbar gains Select All, a
subsequent plain click on another card toggles rather than navigates, and
shift is forwarded).

**The control.** Switch off, same page: 250 checkboxes, each `opacity: 0` at
rest and `opacity: 1` on hover, 18 by 18 at the card's top-left, topmost at
its own centre, and clicking one selects the card and brings up the same
toolbar.

**What should happen.** 6.19 is explicit: the card checkbox is invisible until
the card is hovered or checked, and checked fills accent. The canvas draws the
checked state (an accent rim plus a tick, baked in `bakeSelectFrame`) and
draws nothing for the unchecked hovered state, and gives neither a hit target.

**Which rule.** P6 (nothing Stash could do before may become impossible) and
6.19. On a touch device there is no hover and no Tab, so bulk editing a
filtered list becomes unreachable entirely.

### F4. The tier glow is about half as bright and a third as saturated as the theme's. Design and build.

**Steps.** `/scenes?sortby=rating&sortdir=desc` (40 Perfect-tier cards), 1440,
switch on and off with nothing else changed, same scroll.

**What happened.** Sampling the halo above the first row, by distance from the
card's top edge, mean RGB across 700 px of width:

| distance | canvas | DOM | DOM / canvas |
|---|---|---|---|
| 32 px | 52.1 49.9 55.4 | 82.4 77.6 89.7 | 1.57x |
| 26 px | 46.8 44.5 50.0 | 79.3 74.2 86.0 | 1.68x |
| 20 px | 36.7 35.4 39.3 | 73.6 68.6 79.4 | 1.96x |
| 14 px | 30.8 29.8 32.7 | 69.3 64.8 73.7 | 2.19x |
| 11 px | 31.4 30.6 33.0 | 71.6 67.3 75.3 | 2.22x |

and the colour is gone with it: chroma (max minus min channel) 12 px above the
card is **2.9 on the canvas against 9.3 in the DOM**. In the gap between two
Perfect cards the DOM is 1.6x to 1.8x brighter. The same holds on a Diamond
card on the default page: the DOM's teal field reaches past 27 px while the
canvas's is a near-neutral rim (`shots/g-canvas.png` against
`shots/g-dom.png`).

**What should happen.** Section 4 defines Perfect as a white-hot core with a
rotating rainbow halo, and P3 makes the tier the one thing the theme raises
its voice for. A rating-sorted page is precisely where a user goes to see it,
and on the canvas that page reads flat and grey where the theme's reads
iridescent.

**Which rule.** Section 4, P3. The tier ladder is the theme's signature and
this is the surface it is judged on.

### F5. The Favourite heart vignette is not drawn, so favourite state is invisible. Build.

**Steps.** Same rating-sorted page, switch off, then on.

**What happened.** Switch off: `.scene-card.refract-favourite` matches **6 of
40** cards and each carries a `.refract-heart-particles` layer, plainly visible
(`shots/t-dom-lena.png`). Switch on: none of it is drawn
(`shots/t-canvas-lena.png`). The state comes from a tag matching
`/^favou?rite/i` on the scene, and `tags` is already in the `scenes` prop, so
nothing needs fetching.

**What should happen.** A card that is a favourite looks different from one
that is not. The build log defers this on the grounds that "the tag it keys on
belongs to a plugin that is not installed on this machine and there was nothing
to check the port against". Measured here, that premise does not hold (see
F6), and the vignette renders on this library today.

**Which rule.** P6, and 6.9's underlying rule that state must survive the
theming.

### F6. Advanced Rating's favourite button is on every DOM card and on none of the canvas ones. Build, or a ruling.

**What happened.** Switch off, rating-sorted page:
`document.querySelectorAll('.adv-favourite-card-btn').length` is **40 of 40**
cards, first card's classes `adv-favourite-btn adv-favourite-card-btn`. Switch
on: zero, and the grid logs `not drawn: the Advanced Rating plugin's favourite
button` on every mount. So the gate's own detector agrees the plugin is there.

**What should happen.** 7.3 permits a design to use a third-party element when
present and forbids looking broken without it, which the build log cites
correctly; what it does not permit is describing a control that renders on
every card as one that is absent. Either the button is drawn and forwarded to
the plugin's own element, or the loss is a listed gap in the switch's own copy
rather than a console line.

**Which rule.** P6 and 7.3. Correcting the build log's environment claim is
part of this: Advanced Rating is installed and active on this machine.

### F7. Clicking the O counter never changes the number on the card. Build.

**Steps.** `/scenes?perPage=250`, grid on, behind a write guard. Click the
first O pill. Wait 4 s. Scroll 4,000 px away and back. Screenshot.

**What happened.** The accessible label goes from `O counter for 9 Girl Scat
Orgy_SCAT, 9. Add one.` to `... , 10. Add one.` and the hit rect widens from
33 to 37 px to fit the wider number, so the override reached the DOM half of
the card. The **drawn pill still reads 9**, at 4 s and after a full
virtualisation round trip (`shots/s32-afterscroll-crop.png`).

**Cause, for the fix lane.** `CardHandle.plateKey()` is
`this.p.id + '|' + tier`. The O count is baked into the plate but is not in its
cache key, so `repaint()` unmounts the card, remounts it with
`o_counter: 10`, and is handed back the plate baked with 9.

**What should happen.** The DOM card's number updates on the click. This is a
readout that reports a number and reports the wrong one, which is worse than
not drawing it.

**Which rule.** 6.5 ("a counter that happens to be clickable is a readout"),
and P4's spirit: the moment Refract owns a piece of state it owns every bug in
it.

### F8. Middle-click, ctrl-click and copy-link-address lose the scene queue. Build.

**What happened.** The hit anchor's href is the bare `/scenes/3123`. The DOM
card's own anchor for the same list carries
`/scenes/202?qsort=date&qsortd=asc&qfp=1&continue=true`. A plain left click on
the canvas card is fine, because the handler calls `makeLink` and pushes
`/scenes/3148?qsort=date&qsortd=asc&qfp=2` through the router (verified); every
route that leaves the handler alone gets the bare URL.

**What should happen.** The build log's own two claims, both of which are made:
the queue is preserved, and "middle-click, ctrl-click and copy-link-address are
the browser's". They are only compatible if the href is the queue link, which
is a one-line change at mount.

**Which rule.** P6. Opening a filtered list's card in a new tab and losing the
playlist is a capability lost against the theme's own grid.

### F9. Lite mode does not quiet the grid. Ruling, then build.

**Steps.** `/scenes?sortby=rating&sortdir=desc`, `refract.liteMode` pinned on,
two screenshots one second apart, mean absolute channel difference between
them.

| | frame-to-frame change over 1 s |
|---|---|
| canvas, base | 14.49 |
| canvas, lite | **14.71** |
| DOM, base | 24.62 |
| DOM, lite | **0.00** |

The signature carries `l` and the halo textures drop to 0, so the flag is read;
what does not happen is the page going still. The theme's own grid stops dead
in lite; the canvas keeps a `requestAnimationFrame` loop and its remaining tier
motion running at the same rate as base.

**What should happen.** Section 5 says lite is "the theme on a machine that
cannot composite", and P5 requires a defined behaviour in that condition. A
permanently running render loop is the one thing such a machine cannot afford.
Reduced motion, by contrast, is perfect: 0.00 change, verified with Chrome's
own `--force-prefers-reduced-motion` so the media query genuinely matched.

### F10. Tab order stops matching visual order after a scroll. Build.

**What happened.** On a fresh page the hit rects are in exact reading order:
45 nodes, **0 inversions**, first four at `top: 5` and left 20/303/586/870.
After scrolling to the end of a 250-scene page and back to the top, the same 45
rects begin at `top: 853` (row 8) and end at `top: 683`, one inversion, because
virtualisation appends each remounted card at the end of the hits container. An
O-counter click does the same thing to one card, which is also why
`querySelector('.refract-scenegrid-o')` returns a different card's button after
a click.

**What should happen.** Tab walks the grid in reading order whatever the user
scrolled. Insert at the index position rather than appending.

**Which rule.** P6, and 10.3's focus line: the ring is correct (see section 3),
the order is not.

### F11. Title truncation differs from the theme's. Design, low.

The canvas fits more characters in the same chin: "Episode #404 - Piss and Puke
Highlig..." against the DOM's "Episode #404 - Piss and Puke...", and at 390
"Excuse my old rusty to..." against "Excuse my old rusty...". Two instances,
same direction, so the title's width budget is measured differently from the
DOM's. Cosmetic on its own, visible to anyone flipping the switch back and
forth.

### F12. The duration and count pills lack the DOM's backdrop blur. Design, low.

Recorded in the build log and confirmed by eye: the plate is baked
independently of the cover, so the pills carry the fill, the rim and the two
inset hairlines but not the blur of what is behind them. Over a bright cover
they read flatter and a shade darker. Whole-card difference stays inside the
resampling floor, so this is a look question, not a parity failure.

---

## 3. What passed, so the fix lane need not re-verify it

**Geometry and card parity.** First card at 1440: canvas `17.00 / 147.11 /
273.19 / 159.55` against the DOM's `17.03 / 147.11 / 273.19 / 159.53`. Whole
untiered cards compare at a mean absolute channel difference of 5.71 to 7.14
with a signed mean under 2, which is the resampling floor; the cover interiors
of four separate untiered cards come in at signed -1.7 to +1.3. At 390 the
grid drops to two columns at card width 171.09 and the page reads as the DOM's
does, dock included, with no horizontal overflow at any width tested.

**Values.** Title, duration, tag count, O count, studio logo, rating banner
number and tier ribbon name all match the DOM card for every scene checked.
A scene with no title shows the file's basename with the extension stripped,
identical to the DOM (`9 Girl Scat Orgy_SCAT`,
`e03316657781de3e1eb03a4e1d69d68c0a37130eb62fceda2cfff8d6b5ba83a8.mp4_1`). A
scene with twelve performers draws five avatars and a `+7` circle, the same cap
the DOM uses, and the canvas's `+7` is the more legible of the two. Resolution
is not drawn on either: the Refract minimal card's resolution node is not
visible in the DOM, so nothing is lost.

**Controls.** Zoom 0 to 3 relayouts correctly (226.00/6 cols, 273.20/5,
462.00/3, 462.00/3, the last two identical because `ceil(1416/480)` and
`ceil(1416/640)` are both 3, which is Stash's own arithmetic). Paging swaps the
scenes under the same mounted grid. Resize mid-page to 968, 807, 600, 390 and
back to 1440 relayouts each time with zero errors and the right column count
(3, 3, 2, 2, 5).

**Navigation.** A click pushes the queue link through the router
(`/scenes/3148?qsort=date&qsortd=asc&qfp=2`), the grid unmounts, and browser
back restores the list at **exactly** the scroll it left (2400 to 2400) with
the same 65 hit rects and the same document height.

**Focus.** Measured, not read: the card, the O button and the performer circles
all take `outline: 2px solid rgb(192, 132, 252)` with a 2 px offset, which is
the theme's accent ring, and `:focus-visible` matches on all three once the
page has seen a real keyboard event. The bundle's own white fallback in
`style.css` is overridden by the theme and never seen.

**The customiser.** All twelve scene elements honoured, one at a time, each
held against refract.js re-applying its own class: signatures
`t--sR----r------`, `t--s-r---r------`, `t--s--T--r------`, `t--s---l-r------`,
`t--s----Sr------`, `t--s-----l------`, `t--s-----rx-----`, `t--s-----r-D----`,
`t--s-----r--P---`, `t--s-----r---O--`, `t--s-----r----G-`, `t--s-----r-----N`,
returning to `t--s-----r------`. Hiding performers takes the 41 circle anchors
to 0 and hiding the O count takes the 2 buttons to 0; nothing leaks across
twelve flips.

**Fallbacks.** Light mode, the Classic scene card and the studio logo in the
bottom corner each hand the page back to Stash's 40 DOM cards with a named log
line, and each reverses cleanly.

**Stability.** Five cold reloads: identical to the node (643 document nodes,
40 hits, 41 performer links, 2 O buttons, 1 canvas, 0 errors) every time. Five
away-and-back trips through `/performers`: identical (659) every time. Three
mid-session switch flips: 643 nodes on, 3,421 off, reversible, React root alive
throughout, no errors. Both preview switches at once (the owned performer page
plus this grid on its Scenes tab): both draw, no errors. Scrolling to the end
of a 250-scene page and back leaves no orphans (45 / 46 / 2 before and after,
one canvas). Reduced motion is completely static.

**Failed covers.** With `*/screenshot*` blocked, both grids degrade to a dark
card carrying all its furniture; the DOM adds a broken-image glyph the canvas
does not. Neither offers the retry 6.22 rule 2 asks for, so this is a
pre-existing gap rather than a regression.

**Performance, re-measured on the merged build**, `/scenes?perPage=250` at
1440 after settling the lazy images:

| | WebGL grid | DOM grid |
|---|---|---|
| style recalc + layout, 30 passes | 150.4 to 248.4 ms | 1,742.7 to 1,825.4 ms |
| document nodes | 651 | 18,334 |
| `<video>` elements | 0 | 250 |
| mean frame, scripted scroll | 3.61 ms | 13.37 ms |
| 95th percentile | 8.6 ms | 47.9 ms |
| worst frame | 12.8 ms | 56.4 ms |
| frames over 33 ms | **0** | 25 |

**The write guard held for settings.** After every run the server's
`{ configuration { ui } }` holds 53 `refract` keys and none of
`webglSceneGrid`, `webglPerformerGrid` or any `own*` key, and neither
`liteMode` nor `lightMode` was written.

---

## 4. What I could not exercise, and one incident

**One write reached the user's database, and was repaired.** The first
O-counter run carried the scratchpad's shared `pre-guard.js`, whose regex
covers `configureUISetting`, `configureUI`, `performerUpdate`, `sceneUpdate`,
`bulkPerformerUpdate` and `configurePlugin` and **not** `sceneAddO`. One click
therefore reached Stash and took scene 202's `o_counter` from 9 to 10. It was
found within the minute by querying the scene, reverted with a single
`sceneDeleteO`, and verified back at 9. Every later run used an extended guard
of my own covering `sceneAddO`, `sceneDeleteO`, `sceneResetO`,
`sceneSaveActivity`, `sceneAddPlay`, the destroy mutations and the other entity
updates. No other scene, rating, organised flag or setting was changed. **The
shared guard the owned-page template names does not cover the O counter, and
every lane reviewing a card surface will hit this**; it should gain those
mutation names.

**Not exercised, and why.**

- **A group's scene list with real scenes.** This Stash holds exactly one
  group ("fart") with `scene_count: 0`, so `fromGroupId` never reaches the
  gate with a populated list. The fallback is verified by code path only.
- **A scene with a genuinely missing cover.** 0 of 757 card images on a
  250-scene page fail to load, so the state was produced by blocking
  `*/screenshot*` through CDP instead of found in the library.
- **The interactive heatmap and speed overlay.** No funscripts in this
  library, as the build log says.
- **Light mode drawing.** It falls back by design, so there is nothing to
  measure; the contrast checks 10.3 asks for do not apply to a surface the
  canvas refuses to draw.
- **The sort dropdown and the search field by pointer.** The toolbar scrolls
  horizontally at 1440 and my click on the sort button landed at x -123;
  synthetic text insertion into the search input did not reach React's
  handler. Both were exercised by URL instead
  (`?sortby=rating&sortdir=desc`, `?q=...`), which drives the same prop
  change, so sorting and filtering are covered and the two controls
  themselves are not.
- **A headed browser.** Everything here is headless Chrome on the machine's
  real GPU (`ANGLE (NVIDIA GeForce RTX 4090, Direct3D11)`, DPR 1). F1 is the
  one finding where that could matter and section 2 says so.
- **A real pointer for the 3D tilt.** Not drawn at all, per the build log, so
  there was no state to compare; the lift and the warmed rim are drawn and
  were confirmed.

Evidence, screenshots and probe scripts are in this session's scratchpad under
`rv-scenegrid/` (`shots/g-canvas.png` and `g-dom.png` for F4,
`t-canvas-lena.png` and `t-dom-lena.png` for F4 and F5,
`s11-hover-*.png` and `s7-t*.png` for F1, `s32-afterscroll-crop.png` for F7).
