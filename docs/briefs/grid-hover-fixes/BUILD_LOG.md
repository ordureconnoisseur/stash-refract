# grid-hover-fixes build log

Two regressions the author reported after looking at the deployed WebGL
performer grid (`/performers`, `refract.webglPerformerGrid`, on by default)
beside the theme's own DOM cards, in their words:

1. "hover effects seem a little less smooth, jump at you when hovering on
   them"
2. "the glow on the cards on unrated performer cards is a sharp outline
   rather than a radiating glow"

Both reproduced, both fixed in `grid/src/renderer.ts`, both proved with the
same measurements before and after. One commit, `4ca541e`, plus this log.

Branch `grid-hover-fixes`, worktree
`C:\Users\ethork\Projects\stash-refract-gridhover`, based on `entity-pages`
at `15d8d6d`, the 1.25.0 ship candidate.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database, read only. Every run carried `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js`, `pre-clear.js` and exactly one locked seed
  (`pre-webglPerformerGrid-on.js` or `-off.js`). `{ configuration { ui } }`
  read after the last run: 52 `refract` keys, no `own*`, no `webgl*`, no
  `gridhover*`, and the user's own values intact (`refract.accent` `purple`,
  `refract.liteMode` `0`, `refract.lightMode` `0`, `refract.flourish`
  `extravagant`, `refract.perfCardStyle` `refract`, `refract.pcPills`
  `rating,age,o,scenes`, `refract.pcCountryMode` `name`).
- The theme's deploy directory was never written. Every run printed the same
  fingerprint, `ee2b631ed985`. Before the first measurement, with `\r`
  stripped from both sides, the deployed `grid/dist/refract-grid.js` and
  `.css` were byte-identical to this worktree's copies at `15d8d6d`, and a
  clean rebuild of that source reproduced both files byte for byte, so the
  "before" numbers are the shipped candidate and the build is reproducible.
- **Three dev plugins, all removed at the end of the lane.**
  `refract-zz-gridhover-dev` carries `refract-grid.js` and is the door every
  number below came through; `swap.sh old|new` puts either build in it, so
  before and after are measured through the same door and a "before" run is
  not a run with no plugin. `refract-zz-gridhoversg-dev` and
  `refract-zz-gridhovereg-dev` carry the rebuilt `refract-scenegrid.js` and
  `refract-entitygrids.js` for their smoke tests. No CSS dev plugin: this
  lane changed no stylesheet, and all four `dist/*.css` are byte-identical
  to their committed copies with `\r` stripped from both sides.
- **The hand-over is proved by SOURCE.** The theme ships
  `grid/dist/refract-grid.js` from 1.25.0 on, so `PerformerCardGrid` carries
  two registrations. `pre-mine-wins.js` keeps the one whose `patch.instead`
  stack names this lane's dev plugin and drops every other. Every performer
  grid run reported `dropped 1, kept 1`,
  `["refract-zz-gridhover-dev KEPT", "unknown dropped"]`.
- Probe port 9236, `PROBE_LANE=grid-hover`, a private copy of the current
  shared `probe.js` and `stamped.sh` with 9223 changed to 9236 and nothing
  else. No private probe feature: the pointer work is the shared
  `PROBE_ACTIONS`, the modes are the shared `PROBE_MEDIA` and
  `tools/measure/entity/pre-light.js`.
- Cards: **1cunningkitten** (id 1691, no rating, untiered) and **Nicole
  Aniston** (id 77, rating 63, Bronze), each reached with a `?q=` that
  returns exactly one card, so the card sits at
  `583.39 167.23 273.19 x 408.80` on both surfaces at 1440. Perfect (Scarlet
  Chase, id 786) and Legendary (August Ames, id 257) were exercised for
  errors and eyeballed.

### Two things the rig needed, and both cost a wrong reading first

**The first capture after the pointer first reaches a card takes 272 ms**,
against 18 to 20 ms for the ones after it, because the canvas tilt builds a
render texture, a mesh and a gradient ramp on its first claim and the DOM
card promotes a compositor layer and rasters a 90px shadow. A burst started
cold loses the whole transition in its first frame. So every timeline hovers
the card and releases it once before it starts, and takes five throwaway
captures, and measures the second hover. Cadence after that is one frame per
17 to 20 ms.

**The flip tab crosses the sample point.** The tab is a pill centred on the
card's own `h / 2` that slides in from outside the card's right edge when the
pointer arrives (`tabTick`, `tab.x = w - 1 - TAB_W / 2 + TAB_W * (1 - e)`).
A strip taken at the card's middle reads the tab crossing and reports it as
the halo swinging: measured at `y = h/2` the lift 12px outside the card ran
15.0, 11.7, 9.2, 4.5, 3.6, 25.3, 8.3 through one enter, and reproduced to
within a grey level on the shipped build, on this lane's build, and with the
tilt disabled, which is what said it was not the halo.
`shots/flip-tab-crosses-the-sample-point.png` is the frame series that shows
the pill sliding left. Every number below is taken 105px above the card's
middle, where nothing crosses.

## What the theme actually does, read off the live card

`getComputedStyle` on the theme's own `.grid-card` every 1 to 3 ms through a
real pointer enter and a real leave, 40 samples each.

| | enter | leave |
|---|---|---|
| `border-color` | **steps** to `rgba(168,85,247,0.28)` on the first sample | **steps** back to `rgba(255,255,255,0.12)` on the first sample |
| `box-shadow` | **steps** to all four hover layers at full strength | **eases**: 0.994 of the way at 4 ms, 0.53 at 20 ms, 0.416 at 62 ms |
| `transform` | eases 1 to 1.04 over 220 ms, `cubic-bezier(0.03, 0.98, 0.52, 0.99)` | eases 1.04 to 1 over 400 ms, same curve |

**The brief expected the halo to ease in, and it does not.**
`cardTiltBind`'s `onEnter` (refract.js line 12086) writes an INLINE
`transition: transform 0.22s TILT_EASING` on the card, and a CSS transition
reads its properties from the after-change style, so 03_cards.css line 43's
`box-shadow var(--dur-enter) ease, border-color var(--dur-move) ease` is not
in force while the pointer arrives. `onLeave` (line 12111) writes
`transform 400ms TILT_EASING, box-shadow 0.22s ease`, which is why the halo
fades on the way out and the border still steps. Where the tilt does not
bind (`initCardTilts` returns early under `prefers-reduced-motion`, and lite
strips the tilt), the rule governs and the halo eases BOTH ways.

On a Bronze card the same read says the tier's own `:hover` box-shadow is
**static**: `0 8px 26px rgba(0,0,0,.5), 0 0 36px rgba(215,148,92,.55),
0 0 80px rgba(215,148,92,.28), 0 0 0 1px rgba(215,148,92,.35) inset` on all
forty samples of a 700 ms hover, with no white keyline and no 2.5px bright
ring. An important author declaration beats a running animation, so the
breathe keyframes paint nothing while the pointer is on the card, and on
leave the box-shadow snaps straight back to the animation rather than
transitioning.

## A. The enter and leave timeline

Real pointer moves through `PROBE_ACTIONS`, a screenshot of a 220 x 40 strip
every 17 to 20 ms, 1440, dark, motion on, untiered card. `edge` is the
sub-pixel peak of the card's rim; `+12` is the luminance lift 12px outside
the card's RESTING right edge against that surface's own resting frame.

**Enter**, ms from the pointer move:

| | DOM | canvas before | canvas after |
|---|---|---|---|
| +12 at 0 ms | 9.44 | 15.87 | 7.97 |
| +12 at 35 ms | 8.73 | 16.93 | 7.86 |
| +12 at 70 ms | 8.47 | 20.72 | 7.71 |
| +12 at 105 ms | 8.60 | 23.00 | 7.56 |
| +12 settled | **8.60** | **26.72** | **7.58** |
| edge settled | 860.84 | 862.71 | 861.37 |

The theme steps, and the canvas after steps with it. The canvas BEFORE ramps
from 15.87 to 26.72 over 120 ms, which is not a transition at all: it is the
1.04 scale sweeping a hard-edged stroke outward across the sample point.

**Leave**, ms from the pointer move:

| ms | DOM | canvas before | canvas after |
|---|---|---|---|
| 0 | 7.94 | **0.00** | 7.78 |
| ~20 | 5.14 | 0.00 | 7.20 |
| ~36 | 1.43 | 0.00 | 5.43 |
| ~57 | 0.28 | 0.00 | 3.81 |
| ~75 | 0.00 | 0.00 | 2.07 |
| ~94 | 0.00 | 0.00 | 1.71 |
| ~111 | 0.00 | 0.00 | 0.64 |
| ~128 | 0.00 | 0.00 | 0.37 |

**That zero on the first frame is the jump.** The canvas dropped the whole
halo between two frames where the theme takes about 100 ms over it. It now
fades, and the residual is written down under "What is left" below.

## B. The halo profile at hover rest

Sampled every 2px from the HOVERED card's right edge outward to +100, at the
same clip on both surfaces, after 600 ms of hover. `lift` is against that
surface's own resting frame; the ring test is the steepest DROP in the lift
per pixel outside the edge over a 3px smooth, because a Gaussian falls
smoothly and a stroke of finite width ends in a step.

**Untiered (1cunningkitten), lift:**

| off | DOM | canvas before | canvas after |
|---|---|---|---|
| +0 | 13.95 | **50.81** | 10.56 |
| +6 | 8.60 | **26.72** | 7.58 |
| +12 | 6.85 | **14.70** | 6.85 |
| +18 | 6.27 | **13.57** | 6.21 |
| +24 | 4.93 | 4.43 | 5.52 |
| +30 | 4.33 | 4.03 | 4.41 |
| +48 | 1.94 | 1.93 | 2.00 |
| +96 | 0.28 | 0.28 | 0.28 |
| **steepest drop** | **-0.59 / px at +24** | **-7.17 / px at +6** | **-0.63 / px at +24** |

Before: two cliffs, at +6 and at +18, which are exactly how far outside the
card the 6-spread and 18-spread strokes reached. After: no local maximum and
no cliff anywhere outside the edge, and every sample from +2 to +100 is
within **1.10** grey levels of the theme's.

**Bronze (Nicole Aniston), absolute luminance**, because the resting frame
of a breathing card is at an unrepeatable phase and a lift against it is
not:

| off | DOM | canvas before | canvas after |
|---|---|---|---|
| +0 | 51.93 | **193.80** | 42.95 |
| +6 | 48.97 | **98.59** | 48.84 |
| +12 | 45.02 | **68.39** | 44.95 |
| +18 | 39.23 | **53.65** | 39.69 |
| +24 | 33.87 | 44.80 | 34.99 |
| +30 | 29.72 | 37.88 | 29.72 |
| +48 | 20.94 | 28.62 | 21.11 |
| +96 | 16.74 | 19.88 | 16.74 |
| **steepest drop** | **-1.40 / px at +4** | **-8.31 / px at +4** | **-0.74 / px at +4** |

One pixel outside a hovered Bronze card read **193.80 against the theme's
51.93**; it now reads 42.95. Every sample from +2 outward is within **1.8**
grey levels. The remaining 9.0 at +0 is the card's own antialiased rim
column and belongs to `bakeTierHoverRim`, not the halo.

`shots/untiered-and-bronze-dom-before-after.png` is the theme, the before
and the after side by side on both cards.

## C. Light, lite and reduced motion

**Light mode: there is nothing to compare, and that is the finding.**
`unsupportedReason` in `grid/src/settings.ts` returns `light mode`, and the
run's own log line reads `[refract-grid] falling back to the DOM grid: light
mode`: `hits 0`, `domCards 1`, `__refractGrid` absent. The two columns of a
light-mode profile came out byte-identical at every one of 51 samples
because both were the theme's DOM card. The switch is inert in light mode,
so the dark `--shadow-2xl` literal in `bakeHoverGlow` can never be drawn on
a light page. Recorded rather than defended: if the grid ever supports light
mode, that layer and the tier drops need `14_light`'s values.

**Lite: no halo, on either card.** `glowing: 0`, and the profile reads
**0.00 lift at every sample from +0 to +40** on the untiered and the Bronze
card alike. `plainHoverGlowTex` returns null in lite and `tierHoverGlowTex`
is not baked there, so no sprite exists to fade.

**Reduced motion.** `Emulation.setEmulatedMedia` alone is not a
reduced-motion boot on this rig: the probe sets the feature after its
five-second settle, by which time `initCardTilts` has already asked
`matchMedia` and bound the tilt. Measured that way the theme's card still
carries the tilt's inline transition, which is the opposite of what a
reduced-motion user sees. So these runs answer the query before the page's
first script (`pre-rm.js`) AND set `PROBE_MEDIA`, so the JS side and the CSS
side agree.

| | DOM | canvas after |
|---|---|---|
| untiered, enter at +12, 0 / 38 / 65 / 116 / 176 ms | 0.00 / 1.84 / 4.88 / 7.78 / 9.56 | 0.07 / 3.36 / 4.78 / 7.01 / 7.58 |
| untiered, lift at +2 / +6 / +12 / +30 | 8.36 / 8.25 / 6.57 / 4.00 | 8.51 / 7.58 / 6.85 / 4.41 |
| Bronze, lift at +2 / +6 / +12 / +30 | 34.61 / 33.12 / 26.99 / 11.93 | 34.62 / 32.05 / 28.77 / 12.93 |
| Bronze, canvas BEFORE | | 38.01 / 25.26 / 14.70 / 4.03 |

**The theme's halo DOES ease in under reduced motion**, because there is no
tilt there to write the inline transition, and the canvas now eases with it;
"reduced motion snaps" in the brief holds for the SCALE and not for the
halo. The Bronze before row is the second half of the tiered fault: a tiered
card under reduced motion drew the untiered ACCENT halo (the same four
numbers as the untiered card, to two decimal places) where the theme draws
that tier's own hover box-shadow.

## What changed

`grid/src/renderer.ts`:

- **`bakeShadowStack(w, h, pad, radius, layers)`**, new, the one place a CSS
  box-shadow list is drawn. Four facts, all four already written down by the
  entity grids in `grid-entities/src/plate.ts` and none of them obvious: a
  layer is the border box inflated by its spread with the radius grown to
  match, blurred, then cut back to outside the border box; canvas
  `shadowBlur` equals a CSS blur radius on this engine (the fifteen-sample
  sweep beside `DROP` in `plate.ts`); the list paints back to front so the
  layers are drawn in reverse order source-over; and the proxy shape is
  drawn one bitmap-width to the right with its shadow offset back, because a
  canvas draw paints its shape as well as its shadow and the shape would
  cover the spread band, while a source entirely off the surface casts
  nothing at all.
- **`bakeHoverGlow`** rewritten onto it, all four layers of
  `.grid-card:hover` including the neutral `--shadow-2xl` in the position
  the stylesheet gives it, which is first in the list and therefore painted
  on top.
- **`bakeTierHoverGlow`**, new: each tier's own `:hover` stack, six cases,
  every number from 03_cards.css lines 1041 to 1143. Baked at every motion
  setting, unlike the breathing halo, because the fixed reduced-motion block
  stops the animation and leaves the important hover declaration standing.
- **`bakeGlow`** moved onto the same helper, so there is one answer to "how
  is a box-shadow drawn" rather than two.
- **`CardHandle.syncGlow`**, new, the single writer for every halo alpha on
  a card, called from `setHover` and from `tick`. It eases the untiered halo
  with `Eased` and `easeCss`, swaps a tiered card between its two textures,
  and owns the breath. Three separate writers is how a fade gets overwritten
  by a breath on the next frame and the fix looks like it did not take.
- The untiered accent hover halo is no longer given to tiered cards under
  reduced motion, because those now have their own.

`grid/src/tilt.ts` exports `easeCss` (plain CSS `ease`, which `easeGlare`
already was) and the `Eased` class, so a hover halo fading out under a CSS
transition uses the module that already models one.

`grid-scenes/dist` and `grid-entities/dist` are rebuilt because both bundle
`tilt.ts`. Smoke tested through their own dev plugins with a real pointer,
canvas grids seeded on, 1440 dark: `/scenes`, `/studios` and `/tags` each
draw a canvas with 21 hit elements and **zero console errors**.

### Nothing else moved

The resting tier halo is the one thing the `bakeGlow` port could have
disturbed. Sampled 100 times over 8 seconds of a Bronze card's 7-second
breathe, so the envelope rather than one frame at an unrepeatable phase:

| build | +2 min / mean / max | +12 | +30 |
|---|---|---|---|
| before | 93.51 / 137.20 / 191.07 | 40.32 / 53.88 / 70.21 | 26.53 / 31.85 / 38.37 |
| after | 94.59 / 137.84 / 192.23 | 40.44 / 54.08 / 71.11 | 26.53 / 31.77 / 38.37 |

Zero console errors on Perfect, Legendary, Silver, a single untiered card
and a 40-card rating-sorted page; `glowing` still 6; the tilt still reports
`glareParts: 2` and 337 to 483 renders per run.

## What is left

- **The fade lingers about 40 ms longer than the theme's, in the middle of
  the leave.** At +12, 57 ms in, the theme reads 0.28 and the canvas 3.81;
  both are at zero by 145 ms. The cause is not the duration, which is the
  stylesheet's own 220 ms and `ease`: a CSS box-shadow transition narrows
  every layer's BLUR RADIUS as well as dropping its alpha, so the value at a
  fixed distance falls faster than the alpha does, and faster the further out
  you sample (at +30 the theme is at 8 per cent of its start after 49 ms
  where it is at 33 per cent at +12). A baked texture can scale its alpha and
  cannot narrow its blur. Fitting an exponent to one distance would match
  that sample and be wrong at the others, so the honest model is the
  stylesheet's own duration and curve. If the author still sees it linger,
  the next step is a short ladder of textures rather than a magic number.
- **`GLOW_PAD` is 120 and Perfect's outermost hover layer is a 220px blur.**
  Measured on Scarlet Chase, absolute luminance outward from the hovered
  edge: the canvas tracks the theme within about 5 grey levels from +10 to
  +130 (at +30, 117.88 against 117.23; at +100, 49.39 against 44.80) and
  then goes to exactly **0.00 at +140 and beyond** where the theme still
  reads 11.29, and 6.50 at +160. The sprite ends. This predates the lane (the
  breathing glow's 130px layer is clipped the same way) and raising the pad
  grows every glow texture on every card, so it is left for the overseer.
  `shots/perfect-dom-before-after.png`.
- **The breathing halo's envelope is narrower on the theme than on the
  canvas**: at +2 the theme runs 141.36 to 168.14 across a breathe and the
  canvas 94.59 to 192.23. The canvas scales one baked texture's alpha from
  0.72 to 1 where the keyframes interpolate between two different stacks.
  Pre-existing, untouched, and now measurable.
- **Under reduced motion the canvas card's 1.04 lift is a step where the
  theme's eases** over 220 ms: the edge goes 856.34 to 861.34 on the first
  frame against the theme's 855.39, 857.59, 858.94, 860.47, 860.89. That is
  `applyTransform`'s non-tilt branch and predates this lane.
- **The scene grid draws no accent hover halo at all.**
  `.grid-card:hover`'s box-shadow applies to `.scene-card`, and
  `grid-scenes/src/renderer.ts`'s `bakeHoverFrame` answers it with a 1.5px
  stroke at `shadowBlur 12`. That bundle is another lane's and the fix is
  now a shared method away; not measured here, recorded in the ledger.
- **`bakeShadowStack` is not shared across bundles.** `grid-entities` has
  its own correct copy in `plate.ts` and `grid-scenes` has none; three
  renderers that each draw box-shadows want one module. A cross-bundle move
  is the overseer's call.
- **Six new textures per card size** (one hover halo per tier), about 1.3 MB
  each at zoom 1 and 2 MB at zoom 3, baked only when tiers are on and lite is
  off. Not measured against a GPU budget.
