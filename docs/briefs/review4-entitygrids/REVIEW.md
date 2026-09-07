# Review round 4: the WebGL studio, tag, group, gallery and image grids

Reviewed on the deployed 1.25.0 candidate in
`C:\Users\ethork\.stash\plugins\refract\`, whose `DEPLOYED_FROM.txt` names
`entity-pages 5ce3b53` (the round-3 fix merge) at 06:42. Before any
measurement all 43 deployed `.js`, `.css`, `.yml` and `.woff2` files were
compared against the blobs at `entity-pages` `c41508d` with `\r` stripped from
both sides: **43 identical, 0 different, 0 not in the tree**. `c41508d`
differs from `5ce3b53` only by `docs/briefs/review3-scene/REVIEW.md`, so every
number below describes exactly the files entitygrids-fixes-3 committed. The
harness reported build fingerprint `c594d0baaf09` on every one of my runs.

Two servers. The user's own library behind the auth proxy on **:9998**, read
only. The clean fixture on mini through the tunnel on **:9997** for the rated
gallery and group (gallery 1 and group 1, both `rating100: 80`, confirmed by
query before the runs).

Probe port 9244, `PROBE_LANE=review4-entitygrids`, a copy of
`tools/measure/probe.js` and `tools/measure/stamped.sh` with 9223 changed to
9244 and nothing else, plus `tools/measure/entity/` beside them because
`stamped.sh` reads `entity/pre-light.js` from its own directory. No private
probe feature was written: the pointer work is the shared `PROBE_HOVER`, the
click-throughs the shared `PROBE_ACTIONS`, the key presses the shared
`PROBE_KEYS` and `PROBE_KEYBOARD`, and the width work the shared
`PROBE_RESIZE`. Every run carried, in order, `pre-errs.js`, `pre-logs.js`,
`pre-guard.js`, `pre-clear.js` and exactly one seed
(`pre-webglEntityGrids-on.js` / `-off.js`). Light runs additionally took
`stamped.sh`'s own light mode, lite runs `pre-lite.js`, and the two Tab walks
one prescript of this lane's own, `pre-focuslog.js`, which records every
`focusin` so a key walk can be read back after the presses land.

Library census, by query, at review time: 2,402 studios, 2,059 tags, 1 group,
6,426 galleries, 393,989 images. Rated galleries **0**, organised galleries
**0**, organised images **0**. Studio 1026 is `EYE`, whose `image_path`
carries `default=true`, so only the studio overlay's NAME form exists here.

`{ configuration { ui } }` on :9998, read before and after the runs: **52**
`refract` keys, **no `own*` key and no `webgl*` key**, and `lightMode`,
`liteMode` and `accent` absent, which is where entitygrids-fixes-3 left them
and the opposite of what review round 3 recorded. Nothing was written to
either server; the only body the guard caught on any run is stash-tv's own
`ConfigurePlugin`, one per load.

Nothing in the repo changed but this file. Nothing was deployed.

## 1. Verdict

Every one of round 3's six findings is closed on this build by its own steps
and numbers, and what is left of them is two ledger residuals that cost single
grey levels, so on parity of the resting card this is the best the surface has
measured: whole-frame mean absolute difference over row one is **1.72 dark and
1.55 light**, the count row now lands within 0.6px of the DOM's at five widths
and wraps where the DOM's wraps, and seven independent cold loads of
`/studios?perPage=250` gave the same 25 hits, 111 reachable targets, 15040
scroll height, 629 document nodes and zero errors. It is safe to offer as a
preview and it is still **not** safe as the default, for a reason no round has
recorded: the theme tilts a card in 3D under the pointer and sweeps a glare
across it, on every `.grid-card` and therefore on all five of these types, and
the canvas draws neither, so the drawn hovered card is byte-identical
(**mean absolute difference 0.000**) at two pointer positions where the DOM's
moves its top edge 6.5px and its left edge 4.9px, while the switch copy says
"Same cards" and names three gaps. What would embarrass the author first is
that hover; second is that the canvas lifts a hovered card 2px the theme does
not while its hit layer stays behind at the resting position, so the drawn
chip and the target under it separate by up to 2.9px and the drawn checkbox
sits 4.5px left and 6.7px above the centre of its own 44px square; third is
that a click on a count chip during a selection toggles the card here and
follows the link on Stash, which is the opposite of what the code's own
comment says Stash does.

## 2. Re-verification of round 3, by its own steps and numbers

My number is beside the lane's in every row. Round-3 numbers in brackets.

| # | Round-3 finding | Status | Measured here |
|---|---|---|---|
| R1 | The studio overlay flips its ink with the mode | **Closed** | `/studios/1026/images` and `/studios/1026/galleries`, 1440, both modes, read over the DOM's own glyph box on the run's own screenshot. Image cover 0 mean grey, canvas **86.19 dark and 86.94 light** [98.53 / 31.80] against the DOM's 86.95 / 87.96. Across eight image covers the canvas is within **0.5 to 2.8** grey levels of the DOM in each mode, and the 95th-to-5th spread is at or above the DOM's on fifteen of sixteen readings (the exception is image 2 light, canvas 7.49 against 7.65). Canvas spread floor **4.98**, DOM floor 4.77, both above theme-polish-2's 4.70. Four gallery covers agree the same way (dark canvas 158.14 / 116.21 / 157.85 / 139.27 against 160.00 / 117.18 / 159.03 / 139.82). The DOM's overlay anchor computes `rgb(255, 255, 255)` with `0 0 2px / 0 0 4px / 0 1px 3px / 0 0 10px` of black in **both** modes; only the container's inherited colour still flips, and the anchor wins |
| R2 | The studio card's O counter is white and 65px too narrow | **Closed** | `/studios?q=vixen`, 1440. O chip box canvas **88.53 x 24 at (137.03, 384.03)** [23.88 x 24] against the DOM's 88.55 x 24 at (136.84, 384.02). Count-row extent card 0 canvas **81.61 to 225.56** [113.95 to 193.24] against 81.84 to 225.39; card 2 canvas **634.69 to 805.28** [667.03 to 772.96] against 635.00 to 805.00. O-chip-box mean abs diff **3.71 dark, 1.95 light**; mean grey 37.34 against 37.44 dark and 244.40 against 244.38 light. Ink `rgb(192,132,252)` dark and `rgb(168,85,247)` light on **both** builds |
| R2b | The count row wraps at 390 (found by the fix lane, not the review) | **Closed** | `/studios?q=vixen`, 390, dark. Card 0's three chips, DOM `(81.44, 321.47) (109.44, 321.47) (61.17, 352.47)` against canvas `(81.73, 321.48) (109.44, 321.48) (61.67, 352.48)`: two on one line and the O counter on a second, on both. Card heights DOM 302.78 / 302.78 / 331 / 331 / 316.09 / 316.09 against canvas 302.80 / 302.80 / 331.02 / 331.02 / 316.11 / 316.11, and `scrollHeight` **1205 on both**, no overflow |
| R3 | The card's right rim is smeared half a device pixel outward | **Closed for the frame bake; the sprite-position half is open and on the ledger** | `/studios?perPage=250`, 1440, column means over y = 200 to 400. Light, card 1's right rim x=289 canvas **220.04** [228.92] against the DOM's 219.33; x=290 **239.50 on both** [234.06]; card 2's x=572 canvas 220.16 against 219.45. Dark, x=289 canvas **56.27** against 55.94, x=290 **14.91** [30] against 14.67. The left edge is identical (x=17, 222.52 on both light, 58.45 on both dark). The fractional-position cards still spread: card 2's right edge at 856.60 reads canvas 227.47 / 232.65 against the DOM's 219.51 / 237.13 in light |
| R4 | The hover glow is absent outside the card | **Closed in dark; the light residual is the ledger's own** | Real pointer at (150, 300), `/studios?perPage=250` 1440 dark, greys just outside the hovered card's right edge over y = 250 to 350: canvas **27.94 / 23.73 / 23.53 / 23.85** [14 / 14 / 14 / 14] against the DOM's 28.47 / 24.65 / 24.35 / 23.96, within 0.9 on all four. Light: canvas 188.66 / 197.81 / 199.37 / 200.40 against 193.96 / 203.04 / 204.21 / 205.06, the 5-level "`--shadow-2xl` added rather than swapped" residual the fix lane recorded and the ledger carries |
| R5 | Count chips are inert spans outside the tab order | **Closed for the keyboard; the popover lists stay open** | A 46-press Tab walk with `pre-focuslog.js` recording every `focusin`. Both builds share the same **40 pre-grid stops**, element for element and box for box; then the canvas gives, per card, `A.refract-eg-hit "Pole Vixens"`, `BUTTON.refract-eg-check "Select Pole Vixens" 44 x 44`, `A.refract-eg-count "1 Scene"`, `A.refract-eg-count "1 Performer"`, `BUTTON.refract-eg-count "O Count" 88.5 x 24`, `BUTTON.refract-eg-fav "Add Pole Vixens to favourites" 44 x 44`. Every stop takes **`rgb(192, 132, 252) solid 2px` at `2px` offset with `:focus-visible` true**, on both builds. Enter on a focused chip while a selection runs toggles the card, exactly as a click does (checked `[1]` before, `[]` after, route unchanged) |
| R6 | The sharpness floor could not be reproduced | **Reproduced, with the ledger's own metric** | Mean absolute first difference over both axes inside the picture box inset 4px, canvas over DOM, page one at 1440 dark: `/tags` **0.786, 0.795**, 0.848, 0.859, 0.882 then three flat covers at 1.000 to 1.001; `/galleries` 0.869 to 0.920 plus one flat 1.000; `/images` 0.932 to 1.010. The row's floor and its named covers hold |
| R7 | `lightMode`, `liteMode` and `accent` had appeared on the server object | **Gone again, and it was not mine** | 52 `refract` keys, no `own*`, no `webgl*`, and those three absent, read before and after my runs |

**Eight items, eight closed or confirmed.** Nothing round 3 raised regressed.

### The earlier rounds, spot-checked

| # | Finding | Status | Measured here |
|---|---|---|---|
| F1 | Mouse cannot enter selection mode | Closed | A real click on card 1's checkbox selects it (Stash's toolbar reads `1`); a real click on card 2's body adds it (`2`); a real click on card 0's count chip adds it (`3`); deselecting all three ends selection mode and the filter controls come back; a real click on a card body then navigates to `/studios/171/scenes?sortby=date`, and `history.back()` returns to one root, one canvas, six hits, zero DOM cards, zero errors |
| F4 | The last partial row is left-aligned | Closed | `/studios?q=vixen` at 1440, the sixth card alone on row 2: DOM `583.41`, canvas `583.39` |
| F7 | Page height diverges | Closed | Both builds walked one viewport at a time to the foot. `/studios?perPage=250` at 1440: the DOM climbs 13207 to **15039** as its images land; the canvas is **15040** at the first sample and 15040 at the fortieth |
| F9 | Hover under-scales | Closed for the scale, opened for the rest, see N1 and N2 | The hovered card's drawn height is 296.9 on the canvas against the DOM's 297.0, both 1.04 of the resting 285.89 |
| N8 | The 44px floor reaches two of four canvas controls | Unchanged, as stated | Checkbox 44 x 44 at (18.75, 146.69), favourite 44 x 44 at (235.70, 147.02), count chips 20.7 to 88.53 x 24. Stash's own are a 17.5 x 17.5 checkbox and a 39.2 x 30.5 favourite, so the canvas is the better of the two here |
| N9 | The favourite writes outside Apollo | Not re-exercised | I sent no favourite this round; round 3's byte-identical `StudioUpdate` and its forced-failure toast stand |
| F3 / R6 | Thumbnails softer than the DOM's | Still open, ledger row | See R6 |

## 3. New findings, ranked by how often a user would hit them

### N1. The theme tilts a card in 3D under the pointer and sweeps a glare across it. The canvas draws neither, and nothing says so. Build, and one line of copy.

**Steps.** Any of the five lists, any width, either mode, a real pointer.
`/studios?perPage=250` at 1440 dark, pointer moved to (60, 200) and then to
(265, 410), switch on and off.

**What happened.** `refract.js`'s `initCardTilts` binds `cardTiltBind` to
`.grid-card, .scene-card, .performer-card, .wall-item`, and `.grid-card` is
the class Stash's own `GridCard` puts on all five of these types, so the tilt
reaches every one of them. On hover it writes
`perspective(800px) rotateX(...) rotateY(...) scale3d(1.04, 1.04, 1.04)` from
the pointer's position inside the card, with `TILT_MAX = 12` degrees, plus a
`.stash-tilt-glare` overlay whose inner layer is a white
`linear-gradient(0deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.14) 100%)`
rotated to face the pointer and faded to `((x + y) / 2) * 0.18`. Measured on
the live page, one card, two pointer positions:

| | pointer (60, 200) | pointer (265, 410) |
|---|---|---|
| DOM card rect | `[8.41, 133.67, 286.75, 300.59]` | `[11.82, 136.22, 288.04, 300.67]` |
| DOM transform | `matrix3d(1.03733, -0.00464, -0.07439, ...)` | `matrix3d(1.03621, -0.00810, 0.08828, ...)` |
| DOM glare opacity | `0.0324` | `0.1660` |
| DOM top-edge centroid | 134.59 | **141.13** |
| DOM left-edge centroid | 10.26 | **15.15** |
| canvas top-edge centroid | 134.00 | 134.00 |
| canvas left-edge centroid | 11.64 | 11.64 |
| `.stash-tilt-glare` nodes | 250 | 250 |

The canvas's drawn card at the two positions is **byte-identical**: mean
absolute difference over the card's box, canvas against canvas, **0.000**. The
DOM's own two frames differ by **5.914**. The glare is measurable as well: the
card's top-right quadrant reads 59.82 then 63.19 on the DOM as the sheen
sweeps in, and 59.93 at both on the canvas.

**What should happen.** Either the tilt and the glare are drawn, or they are
named. 6.1 lists tilt as one of the three things hover does; the scene-grid
lane hit the same wall and wrote it down in its own build log, twice ("The 3D
tilt and its glare are not drawn ... it is the one hover affordance missing and
it is cosmetic", and again in its list of what a user loses). This lane has
never mentioned it: it is absent from
`grid-entities/`, from both build logs, from all three reviews, from the
switch's help text ("Same cards, same toolbar, same filters. Three things are
not drawn yet: the hover lists behind a card's counts, a studio's logo on
gallery and image cards, and the moving preview on image cards.") and from the
console line that repeats those three. 6.21: a control says what it does.

**Cost.** Every hover on every card of five lists, which on a browsing surface
is the most-touched interaction there is. It is also the largest single visual
difference left between the two builds and the only one a user would notice
without a screenshot pair.

### N2. The canvas lifts a hovered card 2px the theme does not, and the hit layer does not follow the hover at all. Build.

**Steps.** `/studios?perPage=250`, 1440, dark, real pointer at (150, 300),
which is close enough to card 0's centre that N1's tilt is under a degree and
the two builds are comparable.

**What happened.** Two separate things.

*The lift.* `renderer.ts`'s `setHover` does
`this.container.position.set(this.cx, this.cy - 2)`, citing 6.1's "lift 2px".
No rule in the theme lifts one of these cards:
`03_cards.css:118` is `transform: scale3d(1.04, 1.04, 1.04)` and nothing else,
and no `translateY(-2px)` in any numbered file reaches a `.grid-card`. Measured
edge centroids, weighted over the card's own width:

| edge | DOM | canvas |
|---|---|---|
| top | **136.53** | **134.07** |
| left | 11.48 | 11.66 |
| right | 294.40 | 294.34 |
| bottom (profile peak) | y = 433 | y = 431 |

Horizontally the two agree to 0.2px; vertically the canvas's card sits 2.4px
high, top and bottom together, which is the `- 2` plus half-pixel rounding. In
light the same thing reads as the card's fill starting at y = 136 on the canvas
and y = 138 on the DOM. The line has been there since the bundle's first
commit (`668a33b`), through three review rounds, and it is a lane convention
rather than this bundle's slip: `grid-scenes/src/renderer.ts:1096` writes the
same `cy + (on ? -2 : 0)` and its build log records the lift as drawn. So
whichever way this is settled, it is settled for both.

*The hit layer.* Nothing moves the hit layer on hover. Under the same pointer:

| | DOM | canvas |
|---|---|---|
| card / hit rect | `[11.21, 136.66, 284.70, 297.46]` | `[17, 142.14, 273.19, 285.91]` |
| checkbox | `[27.31, 155.11, 18.21, 18.15]` | `[18.75, 146.69, 44, 44]` |
| favourite | `[241.33, 150.13, 40.70, 31.62]` | `[235.70, 147.02, 44, 44]` |

The DOM's controls are inside the transformed element, so they move with the
drawing exactly. On `/studios?q=vixen` with a real pointer on card 0, the
DOM's three count chips go from `(81.84, 384.02, 21, 24)`,
`(109.84, 384.02, 21, 24)` and `(136.84, 384.02, 88.55, 24)` at rest to
`(79.25, 386.31, 21.84, 24.71)`, `(108.27, 386.30, 21.79, 24.71)` and
`(136.24, 386.27, 91.70, 24.73)` under hover. The canvas's three read
`(81.61, 384.03, 20.70, 24)`, `(109.31, 384.03, 20.70, 24)` and
`(137.03, 384.03, 88.53, 24)` **at rest and under hover alike**, to the
hundredth, while the picture under them moves.

Measured against its own hit rect, the drawn hovered card overhangs it by
**5.3px on the left** (drawn edge 11.66 against the rect's 17.00), **4.2px on
the right** (294.34 against 290.19) and **8.1px at the top** (134.07 against
142.14). Applying that same measured transform to the targets inside it: the O
chip's own right edge lands at 228.44 where its rect ends at 225.56, so the
right **2.9px** of the drawn chip is not the chip and a click there falls
through to the card hit and goes to the studio page instead of the count's
destination; and the drawn checkbox sits about 4.5px left and 6.7px above the
centre of its 44 x 44 target, which still contains it but no longer sits
under it.

**What should happen.** The drawn card and the theme's card agree, and the hit
layer walks the same transform the baker draws with, which is the rule the
count row's own `chipHits` already follows ("computed from the SAME walk and
the SAME widths the baker draws with, so a target cannot drift off its mark").
Hover is the one place that rule is not applied.

**Cost.** Every hovered card. The lift is visible as a 2px jump against the
neighbouring cards as the pointer travels a row; the hit shift is a missed
click at a chip's outer edge.

### N3. A count chip clicked during a selection toggles the card here and follows its link on Stash. Build.

**Steps.** `/studios?q=vixen`, 1440, dark. Real click on card 0's checkbox,
then a real click on card 0's own scene-count chip. Switch on and off, same
coordinates.

**What happened.**

| | canvas | DOM |
|---|---|---|
| after the checkbox | checked `[0]`, path `/studios?q=vixen` | checked `[0]`, path `/studios?q=vixen` |
| after the chip | checked `[]`, path **unchanged** | checked lost, path **`/scenes?c=(...studios...Pole Vixens...)&sortby=date`** |

The second run of the same pair confirms it on an unselected card: with cards
1 and 2 selected, a click on card 0's chip adds card 0 on the canvas (toolbar
`3`) and navigates away on the DOM.

`grid.ts:519` explains the behaviour with a claim about Stash: "Stash's own
chip is a Link inside the Card, so while a selection is running the Card's
onClick toggles it instead of following the link. Same here, or a bulk
selection would be lost to a stray click on a count." On this build Stash does
the opposite, and the selection is lost exactly as described.

**What should happen.** P4 and P6: Stash owns the behaviour, and nothing Stash
could do before may become impossible after. Following a count link while a
selection is running is something the DOM grid does and the canvas grid cannot.
The canvas's behaviour may well be the better one, and 10.1's own rule is the
point either way: a comment is a claim, and this one is measurably false, so
the divergence is currently undocumented and unruled. It belongs in the ledger
with a decision beside it, or the handler follows Stash.

**Cost.** Anyone who bulk-selects and then clicks a count. Small population,
but it silently discards work.

### N4. In lite mode the theme freezes a card's hover and the canvas still scales and lifts it. Build, P5.

**Steps.** `/studios?perPage=250`, 1440, dark, `pre-lite.js`, real pointer at
(150, 300).

**What happened.** `15_lite.css:69-75` sets `transform: none !important` and a
plain `0 2px 10px rgba(0, 0, 0, 0.35)` on `.card:hover, .grid-card:hover,
.scene-card:hover, .performer-card:hover`. Measured with `refract-lite` on the
body in both builds, the DOM's hovered card reports `transform: none`, rect
`[17.03, 142.14, 273.19, 285.89]`, that is the resting rect, and its top-edge
centroid is **142.00**. The canvas's is **134.13**: it still scales 1.04 and
still lifts 2px. `renderer.ts` gates the hover on `cfg.reducedMotion` only;
`cfg.lite` gates the glow texture (`hoverTex` returns null, and the gutter
confirms it at 14.05 / 14.29 / 14.08 / 14.38) and nothing else. The lite drop
shadow is not drawn either, which in dark costs nothing measurable because a
0.35 black over a 14.9 ground has almost nothing to take.

**What should happen.** P5 wants a defined behaviour per condition and section
5 makes the body class the contract; lite mode's contract here is "the card
does not move", and the canvas moves it.

**Cost.** Every hover for a lite-mode user, who is by definition on the
hardware that made them turn it on.

### N5. Under `prefers-reduced-motion` the theme still scales a hovered card and the canvas does not. Note, and a question for the CSS lane.

Same run with `PROBE_MEDIA="prefers-reduced-motion:reduce"`: the DOM's card
still grows to a 1.04 scale (top-edge centroid 136.37, the unreduced figure),
while the canvas draws the card at rest (centroid **141.86**, against a resting
142.14). Grep confirms the cause: no rule anywhere strips `.grid-card:hover`'s
`transform`, and `03_cards.css`'s only reduced-motion rules for a card are the
glare's `display: none` and the entry animation. So the canvas is the one
obeying the preference and the theme is not; unlike N4 this is not the canvas's
bug, it is the same disagreement pointing the other way, and closing N4 without
ruling this leaves the pair inconsistent.

**One caveat on the measurement.** `Emulation.setEmulatedMedia` lands after the
page has booted, so `initCardTilts`'s own reduced-motion early return has
already been skipped and the JS tilt stays bound; the DOM transform I read
still carries the tilt's rotation terms. The CSS half is unaffected by that,
which is the half this finding is about, and the JS half cannot be measured
without a probe that sets the media feature before the first document runs.

## 4. What passed, so the fix lane does not re-verify it

- **Routes.** `/studios?perPage=250`, `/tags`, `/tags?perPage=250`, `/groups`,
  `/galleries`, `/images`, `/studios/1026/galleries` and
  `/studios/1026/images`, 1440 dark: one `.refract-eg-root`, one
  `.refract-eg-canvas-wrap`, one `<canvas>`, **zero DOM cards**, zero errors,
  no horizontal overflow, and the mount line on each. A separate run with the
  console capture uncapped confirms both lines on `/studios`: "studio: drawing
  the WebGL grid" and "studio: not drawn: the count row's hover popover lists
  ...; a gallery or image card's studio overlay where the studio has its own
  logo ...; the animated image preview".
- **Determinism.** Seven independent cold loads of `/studios?perPage=250` with
  the canvas on, across dark, light, reduced motion, reduced transparency and
  lite: 25 hits, **111 reachable targets**, `scrollHeight` **15040**, **629**
  document nodes, card 0 at `[17, 142.14, 273.19, 285.91]`, zero errors, every
  time.
- **Widths.** 1440, 968, 807, 600 and 390 on `/tags?perPage=250`, and 968, 807
  and 600 on `/studios?q=vixen`, plus 390 on `/images` and `/galleries`: every
  card rect within 0.05px of the DOM's, every count chip within 0.6px, no
  overflow and zero errors at any of them. The image card's O pill is 41 x 24
  at 390 on both.
- **Resize, both directions.** `PROBE_RESIZE="390x844,1600x1000"` and
  `"1600x1000,390x844"` on `/tags?perPage=250`. At 1600 card 0 is
  `[17, 142.14, 305.19, 287.92]` against the DOM's
  `[17.03, 142.14, 305.19, 287.86]`; at 390 `[20.39, 104.50, 171.09, 223.03]`
  against `[20.39, 104.50, 171.11, 222.98]`. Zero errors, no overflow, nothing
  frozen at either crossing.
- **P5's five conditions**, canvas against DOM at the same points on
  `/studios?perPage=250` dark: under `prefers-reduced-motion` fill 38.80
  against 38.72 and gutter 14.96 on both; under
  `prefers-reduced-transparency` fill 35.07 on both and gutter 14.96 on both;
  under lite fill 38.80 against 38.72, gutter 14.96 on both, `refract-lite`
  confirmed on the body. Row-1 mean abs diff 1.72, 1.69 and 1.77 respectively.
  Light mode is drawn correctly on all five lists. The hover exceptions are
  N4 and N5.
- **Whole-frame parity.** Row 1 of `/studios?perPage=250` at 1440: mean abs
  diff **1.72 dark and 1.55 light**.
- **Lifecycle.** Ten SPA route changes between `/studios` and `/tags` through
  the page's own anchors, then back and forward: `1 / 1 / 0` root, canvas and
  DOM cards at every one of the 23 snapshots, document nodes stable at 599 and
  632, zero errors, no orphans. Flipping the switch off mid-session on the same
  route swaps to 40 DOM cards within 2.5s with zero errors and no root left
  behind. The settings copy now says "Takes effect the next time one of those
  lists loads", which is true and understated rather than false.
- **The click-through.** Selection by checkbox, by card body and by count chip;
  Stash's own toolbar reading 1, 2 and 3 in step; deselecting the last card
  ending selection mode and restoring the filter controls; navigation out and
  `history.back()` in. Details in F1 above.
- **The sparse entity.** Studio 806, no image of its own, no rating, no scene,
  performer or O count: DOM `[583.41, 167.23, 273.19, 250.89]` against canvas
  `[583.39, 167.23, 273.19, 250.91]`, no count row on either, zero errors.
- **The empty state.** `/tags?q=zzzzqqqnothing`: no grid mounted in either
  build, **481** document nodes on both.
- **Focus.** Every grid control on both builds takes
  `rgb(192, 132, 252) solid 2px` at `2px` offset with `:focus-visible` true,
  and the 40 tab stops before the grid are identical element for element. The
  canvas's accessible names are complete and in the house voice where Stash's
  own checkbox, header anchor and favourite carry none.
- **The gallery and group rating banners**, on the fixture at 1440 in both
  modes. DOM badge: `position absolute, left 6.3px, top 6.3px, transform none,
  56 x 56, visible 1.000`, class `rating-banner rating-4 refract-tier-high`,
  for the gallery and the group alike. The canvas draws it in the same place:
  badge-box mean abs diff gallery **10.37 dark / 2.08 light**, group **6.63
  dark / 1.67 light**, and mean grey within 1.2 levels on all four.
- **Safety.** No studio, tag, group, gallery or image was written on either
  server. The server config holds 52 refract keys with no `own*` and no
  `webgl*` among them, before and after.

## 5. The open ledger, row by row

- **"Entity grid thumbnails are softer than the DOM's (0.79 to 1.01)."** Still
  open, and the row's rewrite is right: with its own metric the two worst
  readings on page one of `/tags` are **0.786** and **0.795** against the row's
  0.790 and 0.795, the rest of `/tags` runs 0.848 to 0.882, `/galleries` 0.869
  to 0.920 and `/images` 0.932 to 1.010, with four flat covers reading 1.000 to
  1.001. I recorded the picture boxes rather than the tag ids, so I confirm the
  numbers and not which cover carries which. No change needed.
- **"Hover popovers behind a card's counts are absent on every canvas grid."**
  Still true, and the keyboard half is genuinely closed: see R5. The words
  still arrive as a native `title` tooltip.
- **"CLOSED (entitygrids-fixes-2 / theme-polish-2): gallery and group rating
  banners."** Confirmed on the fixture at the numbers the row quotes.
- **"CLOSED (theme-polish-2 / entitygrids-fixes-3): the studio overlay's
  ink."** Confirmed closed on both halves; see R1. The row can stay closed.
- **"The entity grids' 40px bleed is enough."** Still true: for a 1440
  viewport the root measures 1446 wide at x = -3 and the canvas wrapper 1526 at
  x = -43 on every route measured.
- **"The stripped O counter is drawn in `--accent-bright`, which is 3.92:1 on
  the light card."** Confirmed independently, and now on both builds: on
  `/studios?q=vixen` at 1440 light the O chip's darkest ink is
  `rgb(168, 85, 247)` on the DOM and on the canvas, **3.92:1** against its 254
  ground, where the two plain chips either side of it are `rgb(81, 28, 129)` at
  **11.36:1**. Three chips in two colours, one of them under the 4.5 a count
  owes as the sole carrier of its information. It is `08_misc_mid.css`'s call,
  and it now reaches five lists rather than one because the canvas draws what
  the theme draws.
- **"The entity grid's chip glyphs are the theme's own, not Stash's."** Not
  re-harvested this round; round 3's identification stands.
- **"Canvas shadows are DEVICE pixels."** Confirmed by consequence: R3 and R4
  both close at the DOM's own numbers.
- **"CLOSED (entitygrids-fixes-3): the hover glow."** Confirmed in dark; the
  light residual the row records is 5 grey levels and I measure the same.
- **"A canvas card whose screen x is a fraction still has a softer rim."**
  Still true, and the row's numbers hold: cards near an integer now match the
  DOM (220.04 against 219.33) and the fractional ones do not (227.47 / 232.65
  against 219.51 / 237.13).
- **"The canvas grids ship as PREVIEWS in 1.25.0, with three things a user can
  do on the DOM card that a canvas card does not draw."** The count is wrong
  for this surface: N1 makes it four, counting the 3D tilt and its glare as one
  affordance the way the scene-grid lane counts it. The row, the switch help and
  the console line all say three.

Two rows I would add:

- **The canvas's hover does not draw the theme's hover.** The tilt and glare
  are absent (N1), a 2px lift is present that no rule applies (N2), lite mode's
  frozen hover is ignored (N4) and reduced motion is honoured by the canvas and
  not by the CSS (N5). Four separate disagreements in one interaction, all
  measured on `/studios?perPage=250` at 1440.
- **The hit layer does not follow the hover transform on any canvas grid.**
  `grid-entities` positions its hit, checkbox, favourite and chip rects at the
  resting coordinates and never re-lays them out while a card is scaled, so a
  hovered card's targets sit up to 2.9px off their marks. `grid/` and
  `grid-scenes/` build their hit layers the same way and have not been checked.

## 6. What I could not exercise, and why

- **The favourite write.** I sent no favourite mutation this round, so round
  3's byte-identical `StudioUpdate` and its forced-failure toast are quoted
  rather than re-measured.
- **The gallery and group O counter.** The one group on either server carries
  no O count and Stash's `GalleryCard` renders no `OCounterButton` at all, so
  the strip form is only exercisable on studio cards here.
- **The "Organised" chip.** 0 organised galleries and 0 organised images by
  query on the user's library, and the fixture's one gallery is not organised.
  I did not write to either.
- **The studio overlay's logo form.** Every studio attached to a gallery or an
  image on this library is 1026, whose image is a `default=true` placeholder,
  so only the name form exists to compare. Named in the console line.
- **The animated image preview**, for the same reason round 3 gave.
- **Shift-click range selection.** No shared probe feature sends a modifier
  with a pointer event; `shiftKey` is threaded through to Stash's own handler,
  but whether the range comes out right is unmeasured.
- **Touch.** The 44px targets were measured in CSS pixels, not tapped.
- **Two switches at once.** The seeding contract is one key per run, so the
  entity grids were never measured beside the performer grid or the scene grid
  in the same session.
- **The other six accents.** Purple was measured in both modes; the yellow
  case 3.9 names as binding was measured by an earlier round and not re-run.
- **`sfwContentMode` and `showChildStudioContent`.** Still absent from this
  instance's UI config.
- **Reduced motion from before the first paint.** `PROBE_MEDIA` emulates the
  feature after the page has booted, so `initCardTilts`'s own reduced-motion
  early return is never taken and the JS tilt stays bound; N5's CSS half is
  unaffected by that, but whether the theme's tilt genuinely goes away for a
  user who has the preference set at load could not be measured with the shared
  probe. It would need the media feature set before the first document runs,
  which is a `PROBE_MEDIA_EARLY` beside the existing one.
- **The DOM's settled `scrollHeight` at every width.** Only
  `/studios?perPage=250` at 1440 was walked to the foot (13207 climbing to
  15039 against the canvas's steady 15040). The larger differences reported at
  other widths, for example 13201 against 14309 on `/tags?perPage=250`, are
  the same unsettled-DOM artefact and not a divergence: the per-card heights
  and row origins agree to 0.05px in every one of those runs.
