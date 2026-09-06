# scenegrid-fixes build log

Twelve findings against the WebGL scene grid, eleven from
`docs/briefs/review-scenegrid/REVIEW.md` and one from two other reviews that
found the same fault from their own pages. Fixed in `grid-scenes/src`, with
the shared half of the twelfth in `grid/src` and `grid-entities/src`, and
every dist rebuilt and committed with its source.

Branch `scenegrid-fixes`, worktree
`C:\Users\ethork\Projects\stash-refract-scenegridfix`, based on `entity-pages`
at 1faf456.

## Environment

- Stash v0.31.1 on this box, through the auth proxy on :9998.
- The user's live card configuration, read off the body: `refract-purple`,
  `refract-minimal-cards`, `refract-perf-layout-card`,
  `refract-flourish-tiers`, `refract-rating-system-stars`,
  `refract-pc-hide-score`. Dark, not lite, no `refract-sc-*` element hidden.
- **The Advanced Rating plugin IS installed and active on this machine**, and
  it renders its favourite button on all 40 of 40 DOM scene cards. The
  owned-scenegrid build log's statement that it is not installed is wrong and
  the review is right; F6 below depends on it.
- Headless Chrome on the real GPU, `ANGLE (NVIDIA GeForce RTX 4090,
  Direct3D11)`, device pixel ratio 1.

## Measuring

`PROBE_LANE=scenegrid-fixes`, port 9252, a private copy of the harness under
this session's scratchpad. Three additions to the copy:

- `PROBE_AUTOPLAY=1` (the owned-scenegrid lane's, without which headless
  Chrome refuses `play()` and a working preview reports as a failed one).
- `PROBE_SHOT2` / `PROBE_SHOT2_DELAY`, a SECOND screenshot after a delay.
  "Does this page still move when it is supposed to be still" cannot be asked
  from one frame, and F9 is exactly that question.
- A PNG reader and a crop-and-composite writer in the scratch dir, so a
  screenshot can be measured as numbers and the log can carry 800 kB of crops
  instead of six two-megabyte full-page captures.

Every run carried the shared write guard
(`scratchpad/pre-guard.js`, confirmed to contain `sceneAddO` before the first
counter click) plus a prescript that seeds this lane's flags and PINS them
through refract.js's boot pull by wrapping `Storage.prototype.setItem` and
`removeItem`. The prescript also installs the `window.onerror` capture before
the page's first script, which is the only instrument that can see F2 and F12
at all.

**Two dev plugins, so before and after could be measured on the same rig
without redeploying anything.** `refract-sgfix-dev` carries this lane's three
rebuilt bundles with their setting keys rewritten
(`refract.sgfixScene` / `sgfixPerf` / `sgfixEnt`), and
`refract-sgfixbefore-dev` carries the three bundles **exactly as committed at
1faf456**, extracted with `git show`, with their keys rewritten again
(`refract.sgfixBefore*`). The theme's own deploy directory already ships all
three bundles and this lane never touched it: with the theme's keys off and
one dev plugin's key on, the deployed bundle's own gate delegates through
`next` to ours. Both dev plugins were removed at the end of the lane.

After the last run the server's `{ configuration { ui } }` holds 53 `refract`
keys and none of `webglSceneGrid`, `webglPerformerGrid`, `webglEntityGrids`,
any `sgfix*` key or any `own*` key, and neither `liteMode` nor `lightMode` was
written. Scene 202 reads `o_counter: 9`, which is what it read before this
lane started.

---

## F1. The hover preview drew a black rectangle

Commit `16d9045`, `grid-scenes/src/preview.ts`.

**Reproduced first, on this rig, with the committed bundle.** Cover interior
(the card's inner box less the chin), three cards, fresh page each time:

| card | at rest | hovered 1 s | hovered 6 s |
|---|---|---|---|
| 0 | 116.1 | **26.9** | 43.7 |
| 2 | 129.3 | **5.5**\* | |
| 3 | 121.1 | **3.8**\* | |

\* the review's numbers for cards 2 and 3; card 0's 26.9 reproduced the
review's 26.9 exactly, which is what says the rig is the same one.

**The layer was healthy the whole time**, and so was the sprite. Instrumented
(temporarily, not committed) it reported `readyState 4`, `paused false`,
`videoWidth 640`, `currentTime` advancing 0.93 to 4.53, sprite 280.09 by
157.55 at -3.44, 1, scale 0.4376, texture `orig` 640 by 360, source
`isValid true`, `isReady true`, `alphaMode premultiply-alpha-on-upload`,
`uploadMethodId video`, `autoUpdate true`, a live
`requestVideoFrameCallback` handle. Every one of those is what a working
video texture looks like.

Two readings settled it, taken in the same instrumented run at the same
instant:

| | reading |
|---|---|
| `drawImage(video)` into a 2D canvas, mean luminance | **110.9 / 119.3 / 115.9** |
| the same sprite read back through Pixi's own `extract.pixels` | **lum 0, alpha 49** |

So the frames were there and Pixi's video upload was not delivering them.
This is the finding the review asked for and could not make from outside: no
screenshot can distinguish "the video is not playing" from "the video is
playing and the texture is empty".

**Shipped.** The frame goes through a 2D canvas and a canvas texture, which is
the path the covers in this bundle already use. `drawImage` with the same
cover-fit and the same rounded clip the cover bake uses, then
`texture.source.update()`; one draw per decoded frame through
`requestVideoFrameCallback` where the engine has it, the per-frame tick
otherwise. The Pixi mask and the sprite-scale arithmetic go with it, and
nothing is attached to the card until a real frame has landed, so a hover can
no longer remove information (6.22 rule 2, and the review's own "a hover must
never remove the picture").

After, same three cards, same method:

| card | at rest | hovered 1 s | hovered 6 s | after the pointer leaves |
|---|---|---|---|---|
| 0 | 116.1 | **121.7** | **134.7** | 116.1 |
| 2 | 129.3 | **130.5** | **120.0** | 129.3 |
| 3 | 121.1 | **149.5** | **125.4** | 121.1 |

The numbers move with the frame, which is what a preview looks like.
`shots/hover-before-after.png` is card 0 at rest, hovered before, hovered
after.

Headless was enough: the review's caveat was that a headed browser might
behave differently, and it might, but the fault reproduced here at the same
number and the cure is measurable here too.

## F2. One uncaught RangeError per hover

Same commit, same file, and the same change: with no `VideoSource` there is no
`_onPlayStart -> _mediaReady -> _onPlayStart` pair to recurse.

The cause, for the record: Pixi's `VideoSource` attaches `play`, `pause`,
`seeked`, `canplay` and `canplaythrough` listeners to the element and keeps
them for the life of the texture. Assigning a new `src` on the second hover
takes `videoWidth` back to 0, and `_onPlayStart` then calls `_mediaReady`
because the source is not valid, which calls `_onPlayStart` because the
source is playing. The build log's cure (waiting for `loadedmetadata` before
building the texture) covers the first hover only, exactly as the review says.

Measured, 20 cards hovered in turn for 600 ms each plus a five-card pass with
no pause:

| | before | after |
|---|---|---|
| uncaught errors | **19** | **0** |
| cards that drew a frame | not reported (no such state) | **20 of 20** |
| `<video>` elements in the document | 0 | 0 |

## F3. Selection by mouse, and on a phone

Same commit, `grid-scenes/src/grid.ts`, `renderer.ts`, `plate.ts`,
`style.css`.

**The DOM's control, measured rather than read:** 17.5px square at
card-relative 15, 17.8, `border-radius: 50%`, a 1px `rgba(255,255,255,0.35)`
rim over `rgba(0,0,0,0.3)`, `z-index: 10`, `opacity: 0` at rest and 1 on card
hover or when checked, and hit-testable throughout. **The same 15 / 17.8 /
17.5 at 390 as at 1440**, so like every other piece of this card's furniture
it is a fixed size.

Shipped: the canvas draws the circle in both states at those coordinates
(`bakeCheckbox`), visible when the card is hovered, when it is checked, or
while a selection is running (6.19); the whole-card accent rim stays as the
selected-card emphasis. A real `role="checkbox"` button sits over it at the
same place, transparent, always hit-testable, as the DOM's is.

| | before | after |
|---|---|---|
| topmost element at card-relative 15, 17.8 | the card anchor | **the checkbox button** |
| clicking there | opened `/scenes/419` | **selects; path stays `/scenes`** |
| `aria-checked` after the click | no such node | **true** |
| the drawn box, at rest to hovered | nothing drawn | **152.3 to 140.8**, control patch 163.0 to 162.3 |
| checked | rim only | **accent fill**, 172 137 210 on a purple accent |

`shots/checkbox-rest-hover-selected.png`.

**The phone path** is a long press, because the DOM grid's own touch route is
a 17.5px target that nothing on the card points at. A 700 ms touch hold
anywhere on the card enters selection with that card selected and cancels the
click the browser synthesises afterwards; a 150 ms tap does not select; a
mouse press is unaffected (the handler checks `pointerType`). Measured at
390: `aria-selected true`, `is-selecting` set, path unchanged, the following
click cancelled, and a short tap on the next card leaving it `false`.

## F4. The tier glow

Same commit, `grid-scenes/src/renderer.ts` and `grid.ts`.

Two faults, both structural:

1. **The halo was cast from a 3px stroke.** CSS casts the shadow of the whole
   card silhouette and clips it to outside the border box; a thin ring casts a
   far weaker shadow than a filled shape does. Now the shape is filled, at the
   spread the keyframe names, and the card's own rect is punched out
   afterwards, which is what `box-shadow` actually paints.
2. **The layers were added.** `globalCompositeOperation = 'lighter'`
   over-counts wherever two layers overlap, and overlapping is the whole shape
   of a halo. CSS paints a box-shadow list back to front, each layer over the
   one behind it; so does this now, outermost first.

And one more the numbers found: **the canvas surface was exactly the
viewport's height**, so a halo more than 29px above the first row was cut off
square by the canvas's own top edge. The surface now carries a 60px vertical
bleed the way it already carried a 24px horizontal one, and the scroll
transform is the plain offset rather than one bleed past each end.

Measured on the default page's first row (a Diamond card, which neither
floats nor scales, so the geometry is identical in both builds), mean channel
values over 700px of width at each distance above the card's top edge, six
samples per build so the breathe phase is visible as a range:

| distance | canvas BEFORE | canvas AFTER, min / mean / max | DOM, min / mean / max |
|---|---|---|---|
| 11 px | 30.1 | 42.5 / **45.7** / 51.0 | 36.8 / **40.9** / 46.5 |
| 14 px | 27.0 | 38.5 / **41.2** / 45.6 | 33.3 / **37.0** / 41.9 |
| 20 px | 27.3 | 37.3 / **39.3** / 42.6 | 33.0 / **35.7** / 39.6 |
| 26 px | 32.5 | 40.8 / **42.3** / 44.8 | 37.0 / **39.3** / 42.4 |
| 32 px | 28.2 | 36.3 / **37.5** / 39.4 | 33.2 / **35.0** / 37.7 |

Chroma (max minus min channel) 12px above the card: **2.42 before, 6.50 to
8.89 after, against the DOM's 5.07 to 7.55.**

Before, the DOM was 1.18x to 1.36x brighter at every distance and 2.5x more
saturated. After, the canvas's range overlaps the DOM's at every distance and
its mean sits 5 to 12 per cent above the DOM's mean, which is inside the
breathing each build does on its own. Both builds animate and neither can be
paused from outside without changing what it draws, so a residual of that
size is the instrument, not a claim that they differ.

`shots/halo-before-after-dom.png` is the band above the first row, before,
after and the DOM.

The 32px column is the clipping fix on its own: before and after the
compositing change it read 28.1 against the DOM's 32.7, identical to a
hundredth in two different builds, which is what a hard clip looks like.

## F5. The favourite vignette

Same commit, `grid-scenes/src/plate.ts` and `renderer.ts`.

Ported from `refractBuildHearts()`: 28 hearts crowding the card's edges
around a central void, sized and brightened by how close to the rim they
fall, each pulsing on its own staggered cycle, four filled to one outline.
The state comes from a tag matching `/^favou?rite/i`, which is already in the
`scenes` prop, so nothing is fetched. Six textures for the whole grid.

**The heart glyph is not usable** and this is the second lane to pay for it:
refract.js writes literal `♥` and `♡` characters, which on Windows come out
as the colour emoji and ignore `fillStyle`. FontAwesome's solid heart as a
`Path2D`, the same one the performer grid uses.

Lite and reduced motion keep the ring and stop it moving, at the peak opacity
the DOM writes inline, which is exactly what `03_cards.css` does for both.
(The performer grid's port drops the vignette entirely under reduced motion;
that is its lane's to reconcile.)

Measured on a favourited card, twinkle-coloured pixels as a percentage of the
card's outer band:

| | favourited card | a non-favourite card, control |
|---|---|---|
| canvas BEFORE | **0.15 %** | 2.04 % |
| canvas AFTER | **1.28 %** | 2.59 % |
| DOM | **1.65 %** | 2.31 % |

The control card's cover is itself pink, which is why it reads 2 per cent in
all three builds and why it is the control. `shots/favourite-vignette.png`.

## F6. Advanced Rating's favourite button

Same commit, `grid-scenes/src/grid.ts` and `style.css`.

The plugin finds its cards with `document.querySelectorAll('.scene-card')`,
reads the scene id from `a[href*='/scenes/']` inside, and appends its button
as a direct child. 6.20 rule 1 says we theme a third party's surface and never
reimplement its behaviour, and P4 says the moment we own a piece of state we
own every bug in it, so drawing a picture of that button and writing another
plugin's tag model from here is the wrong half of the choice.

Shipped: each card's hit rects now live in ONE host element per card carrying
`refract-scenegrid-card scene-card`, absolutely positioned at the card's own
rect. The plugin's own code then does what it does on a DOM card, including
its own `.scene-card:hover` reveal, which works because the host is the
element under the pointer. Any other plugin that decorates a scene card gets
the same door.

Two markers keep refract.js off the host, both of them guards refract.js
already has rather than a change to a shared file: `data-stash-sc="1"` is its
"already processed" flag, checked by `initSceneCards`, and `_stashTilt` is
`cardTiltBind`'s idempotence flag, so no glare overlay is appended and no 3D
transform is ever written to the node carrying the hit rects. The host paints
nothing, and says so with a doubled-class `!important` block.

**`position` had to be in that block and it is the whole reason the block
exists.** Stash's own `.scene-card` rule sets `position: relative`, which beat
a single-class `position: absolute`: every host became an in-flow block
offset by its own left and top, so the cards walked diagonally down the page,
one card height per index, while the canvas drew them correctly. Nothing in a
hit-rect count can see that; it took reading the second card's `y` and
finding it 159.55 below the first one's in the same row.

| | before | after |
|---|---|---|
| `.adv-favourite-card-btn` on the canvas grid | **0** | **45 of 45 live cards** |
| the same on the DOM grid | 250 of 250 | 250 of 250 |

**What it costs.** The style-recalculation probe (a custom property on
`documentElement` and a `body.offsetHeight` read, thirty times, the
measurement CLAUDE.md's open issue specifies), median of four passes on
`/scenes?perPage=250` at 1440:

| build | document nodes | 30 passes |
|---|---|---|
| canvas, before this lane | 663 | 228 ms |
| canvas, with the host and no `scene-card` class | 753 | **185 ms** |
| canvas, with the class and the plugin's 45 buttons | 1,023 | **310 ms** |
| the DOM grid | 18,346 | **1,747 ms** |

So the host itself is free and hosting the third party's 45 buttons costs
about 4 ms per style-recalculation pass. The grid stays 5.6x cheaper than the
DOM grid on the measurement this rebuild exists for, and it is the same cost
the DOM grid pays for the same buttons.

## F7. The O counter's drawn number

Same commit, `grid-scenes/src/renderer.ts`.

`CardHandle.plateKey()` was `id + '|' + tier`. The O count is baked into the
plate and was not in its key, so a click unmounted the card, remounted it with
the new count, and was handed back the plate baked with the old one. The key
now carries the count.

Measured, behind the write guard, on scene 202:

| | before the click | after |
|---|---|---|
| accessible label | "... , 9. Add one." | "... , 10. Add one." |
| hit rect | x 151.86, width 33.33 | x 148.31, width **36.88** |
| the DRAWN pill's left edge | 151.9 | **148.3** |
| after scrolling 4,000 px away and back | | unchanged |

The drawn pill moves left by 3.5px as the number widens, which is the plate
rebaking; before, the hit rect moved and the picture did not.

`sceneAddO` was swallowed by the guard on both attempts and scene 202 still
reads `o_counter: 9` on the server.

## F8. The anchor's href

Same commit, `grid-scenes/src/grid.ts`, `component.ts`, `index.ts`,
`pluginApi.ts`.

One function now builds the link for both the anchor and the router push, so
they cannot disagree. Stash's own `SceneCard` passes
`continue: configuration.interface.continuePlaylistDefault` beside the index,
so that setting is read too; because it is a server read it lands after the
first cards are mounted, and the mounted cards' hrefs are rewritten when it
arrives. Without that the grid shipped `continue=false` where the DOM card
had `continue=true`, which is the same class of bug one layer down.

| | href |
|---|---|
| canvas, before | `/scenes/202` |
| canvas, after | `/scenes/202?qsort=date&qsortd=asc&qfp=1&continue=true` |
| the DOM card | `/scenes/202?qsort=date&qsortd=asc&qfp=1&continue=true` |

Identical on all four cards checked.

## F9. Lite mode

Same commit, `grid-scenes/src/renderer.ts`.

Two things kept moving in lite. The tier FLOAT was gated on reduced motion
only, not on lite, so Legendary and Perfect cards went on bobbing; and Pixi's
application ticker rendered every frame whether or not anything had changed,
which section 5 calls the one thing a machine that cannot composite cannot
afford. Lite now folds into the same `reduced` test the rest of the tick uses,
and in lite the ticker is stopped and the frame is drawn on demand: every
mutation (scroll, mount, unmount, hover, selection, a texture or plate
arriving, a preview frame) marks the renderer dirty for two frames.

Mean absolute channel difference between two screenshots one second apart, on
`/scenes?sortby=rating&sortdir=desc`:

| | change over 1 s |
|---|---|
| canvas, base | 14.06 |
| canvas, lite, BEFORE | **15.30** |
| canvas, lite, AFTER | **0.00** |
| the DOM grid, lite | **0.00** |

And it reverses: after flipping `refract-lite` on and off live, the canvas
reads 12.57 again, with six glow textures back and the signature returned to
`t--s-----r------`.

## F10. Tab order after a scroll

Same commit, `grid-scenes/src/grid.ts`.

Virtualisation appended each remounted card to the end of the hits container.
Now each card's host is inserted before the lowest-numbered mounted card after
it, so the container is always in reading order whatever the user scrolled.
The same change fixes the O-counter click, which remounts one card.

| | cards | inversions | first four |
|---|---|---|---|
| fresh page | 45 | 0 | top 147, left 17 / 300 / 583 / 867 |
| after scrolling to the end of 250 and back | 45 | **0** | top 147, left 17 / 300 / 583 / 867 |
| after an O-counter click | 45 | **0** | top 147, left 17 / 300 / 583 / 867 |

The review's before: the same 45 rects beginning at top 853, one inversion.

## F11. Title truncation

Same commit, `grid-scenes/src/plate.ts`.

The DOM's heading is `-webkit-line-clamp: 1` with `white-space: normal`, so
the engine WRAPS at a word boundary, keeps the first line and puts the
ellipsis after it. The bake was clipping to characters, which fits more.
Everything else already matched: the box is 251.59px in both, the face is
12.88px at 0.15456px tracking in both.

Checked against **Chrome's own first line box**, found with a `Range` walked
character by character until the client rect's top changes, on every
overflowing title on a 250-scene page:

| rule | agrees with Chrome |
|---|---|
| the character clip (before) | **1 of 5** |
| whole words, then the ellipsis (after) | **5 of 5** |

The fifth is the one that decided the shape of the rule: on "Excuse my old
rusty toilet but pls admire ..." Chrome keeps "admire" and paints the
ellipsis into what is left of the box rather than dropping back a word or
trimming characters. So the ellipsis is appended to the whole-word line
whether or not it fits, and the caller draws inside a clip the width of the
DOM's own box, which is what `overflow: hidden` does.

Measured as drawn ink, rightmost lit column relative to the card:

| card | DOM | canvas before | canvas after |
|---|---|---|---|
| "LoveRachelle2 ..." | 244.8 | 244.8 | 244.8 |
| "EllaGilbert ..." | 264.6 | 264.6 | 264.6 |
| "Excuse my old rusty ..." | 264.0 | 256.0 | **260.0** |

`shots/title-clamp.png`.

## F12. The tab-mount errors

Commit `909980d`, `grid-scenes/src/layout.ts`, `grid/src/layout.ts`,
`grid-entities/src/layout.ts`. Reported by the owned-pages review (a
`createRadialGradient` non-finite throw from the scene grid on a performer's
tab cycle) and the owned-studio review (two uncaught canvas TypeErrors on a
studio's Performers and Subsidiary Studios tabs with all three grid switches
on).

**Cause.** A grid mounted inside a tab panel is laid out while the panel is
still zero-width. `contentW` is then 1, and Stash's own arithmetic does this:

```
maxUsableWidth  = 1 - 30            = -29
maxElementsOnRow = Math.ceil(-29 / 280) = -0
cardW            = -29 / -0 - 10    = -Infinity
```

Every size derived from it is non-finite from there on, and the first thing to
touch one is a canvas gradient: `createRadialGradient` in the sparkle bake,
`createLinearGradient` in the tier base. Both throw, and the mount goes down
with them. Nothing on screen says so, which is why two reviews found it and
neither could see it in a screenshot.

**Shipped.** A row that cannot be measured is treated as one card wide, in all
three bundles, plus a floor of 1 on every card width so nothing downstream can
go non-finite. The ResizeObserver relayouts the moment the panel gets its
width, which is what happens today.

Measured with all three grid switches on, two full tab cycles per page,
`window.onerror` captured before the page's first script:

| page | before | after |
|---|---|---|
| studio 505 (Scenes, Galleries, Images, Performers, Groups, Subsidiary Studios) | **4 uncaught TypeErrors** | **0** |
| performer 5 (Scenes, Galleries, Images, Groups, Appears With, Edit Tags) | **4 uncaught TypeErrors** | **0** |

The four are `createRadialGradient` and `createLinearGradient`, twice each.
Hit-rect counts are identical before and after on every tab (studio: Scenes 4,
Performers 3, Subsidiary Studios 25; performer: Scenes 40, Galleries 1,
Images 15, Appears With 20).

---

## What did not change, and was checked

Setting on and off, nothing else changed, after every fix above:

| | value |
|---|---|
| first card at 1440 | 17.00 / 147.11 / 273.19 / 159.55, the DOM's 17.03 / 147.11 / 273.19 / 159.53 |
| first card at 390 | 20.39 / 106.09 / 171.09 / 102.11, two columns, row pitch 109.11 to 109.13 |
| horizontal overflow | none at either width |
| settled page height, 250 scenes | 8,739, unchanged |
| `<video>` elements | 0 |
| console, a 250-scene page | 0 uncaught, 0 rejections |

The customiser, flipped live and returned, with the host in place: lite
(`tl-s...`, 0 glow textures), O count hidden (0 O buttons), performers hidden
(0 circle anchors), and back to `t--s-----r------` with 41 circles and 2 O
buttons every time. Seven relayouts leave 40 hosts, 40 checkboxes, 41 circles
and 40 plugin buttons: nothing leaks, which is the fault the owned lane found
the hard way and which the one-host-per-card change makes structurally
impossible.

Light mode still hands the page back to Stash's 40 DOM cards and reverses
cleanly.

## What this lane did not do

- **The performer and entity grids' own vertical bleed.** Their canvases are
  the viewport's height too, so their halos are clipped above the first row
  the same way. Only the shared layout guard was touched in those bundles;
  the bleed is a change to their scroll transform and belongs to their lanes.
- **The performer grid's favourite vignette under reduced motion.** It drops
  the vignette entirely; `03_cards.css` keeps it and stops it moving, which is
  what this lane's port does. Reported, not changed.
- **F12 in the review's list** (the duration and count pills' backdrop blur).
  It needs the plate baked against the cover rather than beside it, which is
  a phase, not a fix, and the review calls it a look question rather than a
  parity failure.
- Everything the owned-scenegrid log's phase 4 already lists: the tag and
  performer hover popovers, the 3D tilt, light mode, the Classic card, the
  studio logo in the bottom corner, release packaging.

## Gates

`node --check refract.js` clean and `bash tools/lint/run.sh refract.js` exit 0
before each commit (this lane does not touch `refract.js`). `tsc --noEmit`
clean and `vite build` clean in `grid-scenes`, `grid` and `grid-entities`,
with each dist committed beside its source.
