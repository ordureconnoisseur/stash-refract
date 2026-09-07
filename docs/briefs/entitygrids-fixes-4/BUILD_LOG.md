# entitygrids-fixes-4 build log

Round 4's findings on the WebGL studio, tag, group, gallery and image grids
(`docs/briefs/review4-entitygrids/REVIEW.md`), N1 to N5, taken as findings 1
to 5 with the overseer's rulings beside them. Branch `entitygrids-fixes-4`,
worktree `C:\Users\ethork\Projects\stash-refract-entitygridsfix4`, based on
`entity-pages` at `0aa5c5c`, which carries the review's own merge. Only
`grid-entities/` changed, plus this log, its shots and the two ledger rows
the rulings name. `layout.ts` is shared with `grid` and `grid-scenes` and was
not touched; neither was `css/` or `refract.js`.

All five findings are about one interaction, the hover, so they were built
and measured together and committed in two: the four geometry ones, then the
count chip.

## Environment

- **Two dev plugins**, the rig entitygrids-fixes-2 wrote down and
  entitygrids-fixes-3 reused. `refract-zz-eg4-dev` holds the JS: its id
  sorts AFTER `refract`, so Stash loads it first in descending id order and
  its `patch.instead` wins. `aa-eg4-css-dev` holds the CSS: its id sorts
  BEFORE `refract`, so it loads last and wins ties. This lane's only CSS
  change is two NEW selectors, which a tie-win serves correctly; nothing in
  it removes a declaration, so the caveat about a deleted rule does not bind
  here. The theme's own deploy directory was never written. Both dev plugins
  were removed at the end of the lane.
- **A hand-over is invisible without proof**, so every run carried
  `pre-first-wins.js`, which keeps the FIRST registration of each of the
  five patch points and drops every later one. Every run reported
  **dropped 5, kept 5**, one per point, so the copy under every number below
  is this lane's.
- Probe port **9257**, `PROBE_LANE=entitygrids-fixes-4`, a fresh copy of the
  CURRENT `tools/measure/probe.js` and `stamped.sh` with 9223 changed to
  9257 and nothing else, plus `tools/measure/entity/` beside them because
  `stamped.sh` reads `entity/pre-light.js` from its own directory. No
  private probe feature was written: the pointer work is the shared
  `PROBE_HOVER`, the clicks and the pointer walks the shared
  `PROBE_ACTIONS`, the conditions the shared `PROBE_MEDIA`, and the widths
  the shared dimension argument.
- Prescripts in order: `pre-first-wins.js`, `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js`, `pre-clear.js`, `pre-selread.js`, then exactly one seed
  (`pre-webglEntityGrids-on.js` or `-off.js`). Light runs additionally carry
  `entity/pre-light.js`, lite runs `pre-lite.js`. `pre-selread.js` is this
  lane's own and reads nothing but the DOM: it answers "which cards are
  selected" the same way on both builds, off the canvas hit layer's
  `aria-selected` and off Stash's own checked inputs, so a click's effect is
  a list of card indexes rather than a screenshot. Every prescript ends with
  a semicolon.
- One server: the user's library behind the auth proxy on **:9998**, read
  only, the guard on every run.
- **Before and after both measured on the live instance.** The before
  numbers are not quoted from the review: the committed dist at `0aa5c5c`
  was pushed back into the dev plugin, measured, this lane's build pushed,
  measured, and the baseline pushed once more for the two readings the first
  round had missed. The build fingerprints are `eb03027c4ad7` (before) and
  `d832a081b1ae` (after); the after fingerprint is the hash the committed
  dist rebuilds to.
- `{ configuration { ui } }` after the runs: **52** refract keys, no `own*`
  key and no `webgl*` key, and `lightMode`, `liteMode` and `accent` absent,
  which is where the last two lanes left it.
- Nothing was written. The only body the guard caught on any run is
  stash-tv's own `ConfigurePlugin`, one per load. No studio, tag, group,
  gallery or image was written.

## The measurement, and why an edge centroid

Three of the five findings are a card sitting a couple of pixels off, and
`getBoundingClientRect` cannot see a canvas. So the drawn card's edges were
read off the run's own screenshot: for each line across an edge, the
absolute first difference of the grey profile inside a tight window, then
the intensity-weighted centroid of that profile, averaged over 231 columns
of the card's own width, or 201 rows of its height. The window is kept tight
deliberately, because the hover glow's smooth ramp outside the card will
drag a wide window's centroid outward. `centroid.py` in the lane scratch;
the same window is used for every reading in a table.

## Finding 1. The 3D tilt and the glare are not drawn, and now they are named. `b440c60`

**Ruled**: not drawn in 1.25.0, the same ruling the performer grid's tilt
took. So the work is to make the record true rather than to draw it.

`initCardTilts` binds `cardTiltBind` to
`.grid-card, .scene-card, .performer-card, .wall-item`, and `.grid-card` is
what Stash's `GridCard` puts on all five of these types, so the tilt reaches
every card on all five lists. Measured here on the live page: at (150, 300)
on `/studios?perPage=250` the DOM card reports
`matrix3d(1.04, 3.19e-05, -0.00290, ...)`, a glare inner layer at opacity
0.0935, and 250 `.stash-tilt-glare` nodes; the canvas draws none of it.

Three places said "three things are not drawn". One of them is this lane's:

- **The console line** (`index.ts`), now four things with the tilt first,
  because it is the one a user meets without a screenshot pair. Read back
  off the live page: `studio: not drawn: the 3D tilt under the pointer and
  the glare that sweeps with it (the card still scales and warms its rim on
  hover); the count row's hover popover lists ...`.
- **The ledger**, a new row, with the review's own numbers and the ruling.
- **The switch's help text** is in `refract.js`, which this lane may not
  edit. The sentence for the overseer is at the foot of this log.

## Finding 2. No 2px lift, and the hit layer follows the hover. `b440c60`

Two things, one commit, because they are one transform.

**The lift was never a rule.** `renderer.ts`'s `setHover` did
`this.container.position.set(this.cx, this.cy - 2)`, citing 6.1's "lift
2px". 6.1 describes the card family; the rule that reaches these five types
is `03_cards.css:118`, `transform: scale3d(1.04, 1.04, 1.04)` and nothing
else. Measured rather than read: the DOM card's centre is (153.60, 285.09)
at rest and (153.56, 285.39) hovered, so it does not move, the third of a
pixel being the tilt's perspective. The minus two is gone; the container's
position is set once in the constructor and never again.

**The hit layer walks the same transform now.** `GridController.hoverTargets`
scales the hit rect, the checkbox, the favourite and every count chip by
`HOVER_SCALE` about the card's centre, expressed as a `transform-origin` in
each element's own box, so one constant in `spec.ts` drives the picture and
the targets. A transform rather than four rewritten position and size
properties: it costs no layout, and a rest position that is never recomputed
can never drift from the one the baker used. The hovered card's targets also
take a `z-index` over a resting neighbour's chips, which is what the DOM
does with its own `z-index: 1000` on a hovered `.grid-card`.

Edge centroids, `/studios?perPage=250` at 1440, real pointer at (150, 300):

| | canvas before | canvas after | DOM |
|---|---|---|---|
| top, dark | 135.34 | **136.84** | 137.54 |
| bottom, dark | 432.97 | **434.36** | 434.62 |
| left, dark | 11.56 | 11.56 | 11.21 |
| right, dark | 296.36 | 296.36 | 297.29 |
| top, light | 135.09 | **136.56** | 137.26 |
| bottom, light | 433.56 | **434.82** | 434.75 |

At **390** on `/studios?q=vixen`, pointer at (95, 200), where the pointer is
well off the card's centre and the DOM's tilt is at its largest:

| | canvas before | canvas after | DOM |
|---|---|---|---|
| top, dark | 99.71 | **100.65** | 100.73 |
| top, light | 99.13 | **100.35** | 99.80 |
| left, dark | 16.81 | 16.81 | 16.23 |
| left, light | 16.50 | 16.50 | 15.85 |

The drawn card against ITS OWN hit rect, 1440 dark, which is the thing a
click depends on:

| | left | top | right | bottom | worst |
|---|---|---|---|---|---|
| before | 5.44 | 6.80 | 6.17 | 4.92 | **6.80** |
| after | -0.02 | -0.42 | 0.71 | 0.60 | **0.71** |

The targets themselves, `/studios?q=vixen` at 1440 dark under the same
pointer. The canvas's three chips used to read the same numbers hovered as
at rest, to the hundredth, while the picture under them moved:

| | canvas before | canvas after | DOM |
|---|---|---|---|
| card 0 hit | 17, 142.14, 273.19, 285.91 | **11.54, 136.42, 284.11, 297.34** | 11.21, 136.66, 284.70, 297.46 |
| scene chip | 81.61, 384.03, 20.70, 24 | **78.73, 386.66, 21.53, 24.96** | 79.03, 386.58, 21.85, 24.91 |
| performer chip | 109.31, 384.03, 20.70, 24 | **107.54, 386.66, 21.53, 24.96** | 108.13, 386.57, 21.83, 24.90 |
| O chip | 137.03, 384.03, 88.53, 24 | **136.37, 386.66, 92.07, 24.96** | 136.19, 386.55, 91.97, 24.92 |
| checkbox | 18.75, 171.78, 44, 44 | **13.36, 165.92, 45.76, 45.76** | 26.84, 179.36, 18.29, 18.29 |

The O chip is the one the review priced. Its drawn right edge under hover is
at 228.44; its target's right edge was at 225.56, so the right **2.88px** of
the drawn chip was not the chip and a click there fell through to the card
hit and went to the studio page. The target's right edge is now 228.44 and
the gap is **0.00**. Against the DOM the whole chip is within 0.18px in x,
0.11 in y, 0.10 in width and 0.04 in height. The checkbox row is not a
regression: the canvas's 44px target over Stash's 17.5px mark is the 10.3
floor entitygrids-fixes-2 chose deliberately, and it now scales with the
mark instead of standing still under it.

**The hand-over between two cards is clean and it matches the DOM's.** A
real pointer walked x = 280 to 314 at y = 300 in 2px steps across the gutter
between card 0 and card 1, reporting which cards carried the hover class at
each step. Canvas: card 0 through x = 294, nothing at 296 and 298, card 1
from 300. DOM: card 0 through x = 296, nothing at 298, card 1 from 300. One
pointer step apart, and the difference is the tilt's own widening of the DOM
card. No step ever had two cards hovered, and no step oscillated.

Whole-frame parity over the hovered card's box, canvas against the DOM at
the same pointer:

| | before | after |
|---|---|---|
| 1440 dark | 5.74 | **3.03** |
| 1440 light | 3.96 | **2.47** |
| 390 dark | 4.16 | **3.17** |
| 390 light | 4.88 | **3.90** |

The residual is finding 1: the DOM frame carries a 3D tilt and a glare the
canvas does not draw, by ruling.

`shots/sbs-hover-top.png`: the card's top edge at 1440 dark, before, after
and the DOM, at 8x.

## Finding 4. Lite freezes the hover. `b440c60`

`15_lite.css:69` sets `transform: none !important` on `.card:hover,
.grid-card:hover, .scene-card:hover, .performer-card:hover`. Measured with
`refract-lite` on the body: the DOM's hovered card reports
`transform: none` and the rect `[17.03, 142.14, 273.19, 285.89]`, which is
its resting rect exactly. The canvas gated its hover on `cfg.reducedMotion`
only; it gates the scale on `cfg.lite` now, and `hoverTargets` leaves the
targets alone under the same condition, so neither the drawing nor the click
moves.

| `/studios?perPage=250` 1440 dark, lite | canvas before | canvas after | DOM |
|---|---|---|---|
| top-edge centroid | 135.58 | **141.59** | 141.67 |
| hovered card box, mean abs diff | 8.34 | **1.23** | |

**What lite does NOT freeze is the picture's own zoom.** `15_lite.css`'s
selector names the card, not the image inside it, so
`.studio-card:hover .studio-card-image` still reports `matrix(1.04)` under
`refract-lite` on the live page. The canvas keeps drawing it for that
reason. The lite drop shadow is still not drawn, unchanged and on the ledger
from round 3; in dark it costs nothing measurable.

`shots/sbs-lite-top.png`: before, after, DOM at 8x.

## Finding 5. Reduced motion does NOT freeze the hover. `b440c60`

**Ruled**: under reduced motion the canvas keeps the hover scale, as the CSS
does.

No rule anywhere strips the transform from `.grid-card:hover`;
`03_cards.css`'s only reduced-motion rules for a card are the glare's
`display: none` and the entry animation. Measured under
`PROBE_MEDIA="prefers-reduced-motion:reduce"` the DOM's hovered card still
reports a 1.04 scale and its inner image still reports `matrix(1.04)`. The
canvas was the only half honouring a preference the CSS ignores, which left
the pair inconsistent in the opposite direction from finding 4. The
`reducedMotion` gate is gone from the hover and from the picture zoom, so
the canvas draws what the theme draws:

| `/studios?perPage=250` 1440 dark, reduced motion | canvas before | canvas after | DOM |
|---|---|---|---|
| top-edge centroid | 141.52 | **136.84** | 137.56 |
| left-edge centroid | 16.60 | **11.56** | 11.20 |
| hovered card box, mean abs diff | 7.36 | **1.96** | |

The disagreement itself is real and is the theme's to settle: whether a
hovered `.grid-card` should scale for a user who asked for less motion is
`03_cards.css`'s call, not this bundle's. It is on the ledger. Drawing
something the CSS does not is not the way to raise it.

`shots/sbs-rm-left.png`: the card's left edge, before, after, DOM at 8x.

**One caveat the review already recorded and this lane inherits.**
`Emulation.setEmulatedMedia` lands after the page has booted, so
`initCardTilts`'s own reduced-motion early return has already been skipped
and the JS tilt stays bound. The CSS half is unaffected, which is the half
these numbers are about.

## Finding 3. A count chip follows its link during a selection. `bb080b9`

**Ruled**: it follows its link, as Stash's does, and the comment at
`grid.ts:519` that asserts the opposite is wrong.

The comment claimed that Stash's own chip is a Link inside the Card, so
while a selection is running the Card's onClick toggles it instead of
following the link. Stash does the opposite. Proved with a real click on
both builds, same route, same control: select card 0 by its checkbox, then
click card 0's own scene count.

| | canvas before | canvas after | DOM |
|---|---|---|---|
| after the checkbox | selected `[0]`, path unchanged | selected `[0]`, path unchanged | selected `[0]`, path unchanged |
| after the chip | selected `[]`, path **unchanged** | **the scenes list for Pole Vixens** | the scenes list for Pole Vixens |

The two URLs are identical character for character, percent-encoding
included:
`/scenes?c=(%22type%22:%22studios%22,%22modifier%22:%22INCLUDES%22,%22value%22:(%22items%22:%5B(%22id%22:%222343%22,%22label%22:%22Pole%20Vixens%22)%5D,%22excluded%22:%5B%5D,%22depth%22:0))&sortby=date`.
P4 and P6: Stash owns the behaviour, and something the DOM grid can do may
not become impossible here.

The chips with NO destination are unchanged. Stash's own are popover
triggers rather than links and have nowhere to follow to, so a click or an
Enter on one still toggles the card while a selection is running, which is
what entitygrids-fixes-3's R5 built and what review round 4 verified.

Both clicks in the run above were resolved by the browser's own hit testing
at the element's centre, which is itself part of finding 2's proof: the
chip's centre was at (92, 396) before, (89, 399) after, and the DOM's at
(90, 399).

## What did not regress

- **Routes.** `/studios?perPage=250`, `/tags?perPage=250`, `/groups`,
  `/galleries` and `/images`, at 1440 and 390, canvas: one
  `.refract-eg-root`, one `.refract-eg-canvas`, **zero DOM cards**, zero
  errors and no horizontal overflow on all ten. Card rects unchanged from
  the review's own readings, to the hundredth: `/studios` 1440 card 0
  `[17, 142.14, 273.19, 285.91]`, `/tags` 390 card 0
  `[20.39, 104.50, 171.09, 223.03]`, `/studios` 390 `scrollHeight` 38287.
- **Resting parity.** `/studios?perPage=250` at 1440, mean absolute
  difference over row 1, canvas against DOM: **1.36 dark and 1.34 light**,
  against the review's 1.72 and 1.55 on the same box. Nothing about the
  resting card changed; the difference is which lazy images had landed.
- **Document nodes.** 638 before and 636 after on `/studios?perPage=250` at
  1440. The hover adds no nodes: it is a class and two inline properties on
  elements that already existed.
- **A resize while a card is hovered.** Hover card 0 at 1440, resize to 390,
  read, move the pointer, read again: 25 hits then 10, the hovered card
  still carrying `matrix(1.04, 0, 0, 1.04, 0, 0)` and reading
  `[16.97, 98.78, 177.94, 297.34]`, which is the 390 card's resting rect
  scaled 1.04 exactly. Then a real wheel scroll of 900: 14 hits, one root,
  one card's worth of hovered targets, zero errors, no overflow. Nothing
  froze and nothing leaked a stale transform.
- **Safety.** No studio, tag, group, gallery or image was written on either
  build. The server config holds 52 refract keys with no `own*` and no
  `webgl*` among them.

## What is still open

Everything entitygrids-fixes-3 left open is untouched by this lane:
thumbnail sharpness (0.79 to 1.01), the count row's popover LISTS, the
studio overlay's LOGO form, the animated image preview, a card at a
fractional screen x having a softer rim, `--shadow-2xl` being added rather
than swapped on hover, and `08_misc_mid.css` drawing the stripped O counter
in `--accent-bright` at 3.92:1 on the light card.

New, and both on the ledger:

1. **The 3D tilt and its glare are not drawn on any canvas grid.** Named
   here in the entity grids' console line and in the ledger. The performer
   grid and the scene grid do not name it in a console line, and none of the
   three switches names it in its help text. The sentence for that is below.
2. **The hit layer follows the hover on `grid-entities` only.** `grid/` and
   `grid-scenes/` position every rect once at mount and have no hover path
   that touches them, checked by grep: neither writes `style.transform` on
   anything but its canvas wrapper. Both draw a hovered card larger than its
   resting box, so both have the same drift; neither has been measured for
   it.

## For the overseer: the switch help text

The entity grids' switch in `refract.js` currently says "Three things are not
drawn yet: the hover lists behind a card's counts, a studio's logo on gallery
and image cards, and the moving preview on image cards." The tilt makes it
four, and it belongs first because it is the one a user meets without a
screenshot pair. This lane may not edit `refract.js`, so the exact
replacement sentence is:

> Four things are not drawn yet: the card's 3D tilt under the pointer and the
> glare that sweeps with it, the hover lists behind a card's counts, a
> studio's logo on gallery and image cards, and the moving preview on image
> cards.

The performer grid's and the scene grid's switches carry the same gap and
neither names it; the wording above transfers to both, with their own
remaining items after the first clause.
