# scenegrid-fixes-4 build log

Five items against the WebGL scene grid: N1 to N5 from
`docs/briefs/review4-scenegrid/REVIEW.md`, plus one item relayed from the
entity-grid lane after this lane started (the hit layer following the hover
transform), which belongs with N1 and N2 because the hover union is built out
of the rects it moves.

Branch `scenegrid-fixes-4`, worktree
`C:\Users\ethork\Projects\stash-refract-scenegridfix4`, based on `entity-pages`
at 8739c6c. Bundle: `grid-scenes/` only. `grid-scenes/src/layout.ts` is shared
with `grid` and `grid-entities` and was read, not touched.

## Environment

- Stash v0.31.1, through the auth proxy on :9998, the user's REAL database.
- Headless Chrome on the real GPU, device pixel ratio 1, dark, 1440x1000
  unless a measurement says otherwise.
- The user's live card configuration, read off the body: `refract-purple`,
  `refract-pc-hide-score`, `refract-performer-card-hover`,
  `refract-minimal-cards`, `refract-perf-layout-card`, `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-cb-tray-off`.
- The deployed theme at the start of this lane is byte-identical to
  `entity-pages` at 8739c6c for every file this switch can reach, with `\r`
  stripped from both sides: `refract.js` `ca92f4134aac`,
  `grid-scenes/dist/refract-scenegrid.js` `d842e3532298`,
  `grid-scenes/dist/refract-scenegrid.css` `652244776a27`. Those are the
  round-4 review's own three fingerprints, so every "before" number below is
  the build that review measured.

## Measuring

`PROBE_LANE=scenegrid-fixes-4`, port 9256, a private copy of
`tools/measure/probe.js` and `stamped.sh` with the port changed and nothing
else. Every run carried, in order, `pre-errs.js`, `pre-logs.js`,
`pre-guard.js`, `pre-clear.js`, then exactly one locked seed. Nothing relied on
a default.

**Three builds on one rig.** The theme's deploy directory already ships this
bundle and this lane never touched it. `refract-zz-sg4-dev` (an id that sorts
after `refract`, so Stash loads it first and its `patch.instead` is the one the
grid uses) carries this lane's rebuilt JS with its switch key rewritten to
`refract.sgfix4Scene`, and its CSS. Three seeds, exactly one gate open at a
time: `pre-sgfix4-on.js` (this lane), `pre-sgfix4-off.js` (the theme's shipped
copy, the "before"), `pre-sgfix4-dom.js` (both closed: Stash's DOM cards under
the theme's own scene card).

**The hand-over is verified on every run rather than assumed.** This lane's
diagnostics object carries `hoverIndex` and the theme's shipped copy does not,
so `'hoverIndex' in __refractSceneGrid` says which build drew the numbers. It
reads `false` on every before run below, `true` on every after run, and `null`
on every DOM run.

**One instrumentation prescript**, `pre-nopreview.js`, points every scene
preview at `about:blank` (both the `src` property and `setAttribute`, because
this bundle sets the attribute). It exists because the hover preview repaints
the cover continuously, and a 28px checkbox box read over a moving picture is
not a measurement: the first attempt at N1's proof read 150.1 on a build whose
checkbox was demonstrably drawn. Where a number below is a still, this
prescript was carried and the run reports `blocked: 1`.

**A second instrument was needed for the tier halo.** `refractCardBreathe` runs
on every tiered card, so two screenshots of the same resting card differ by
about 10 mean channel levels for that reason alone. Every accent number in the
O-pill tables was taken under `PROBE_MEDIA="prefers-reduced-motion:reduce"`,
which pins the halo, and the whole-card tables say where the residual comes
from.

---

## N1 and N2. The card's hover is the union of its parts, and the targets walk the transform the picture does

Commit `PLACEHOLDER_N12`, `grid-scenes/src/grid.ts`,
`grid-scenes/src/renderer.ts`, `grid-scenes/src/plate.ts`,
`grid-scenes/src/style.css`.

### Reproduced first, from the review's own steps

`/scenes?perPage=250` at 1440, dark. The pointer parked on the gutter at
(295, 500), then moved to card 0's centre, then the last twenty pixels onto the
checkbox at (40.8, 173.7); and separately straight from the gutter to the
checkbox. The 28px box at viewport 27,159 after each step. Card 0's geometry
read off the live page and identical on all three builds: host 17, 147.11,
273.19 by 159.55; checkbox 32, 164.91, 17.5 square; O pill 151.86, 259.34,
33.33 by 15.70; first performer circle 26.39, 249.55, 26 square; Advanced
Rating's button 256.19, 153.11, 28 square.

| step | canvas before | DOM |
|---|---|---|
| at rest | 152.4 / 47.6 | 144.9 / 46.9 |
| card body hovered | 87.4 / 31.7 | 80.6 / 26.7 |
| pointer on the checkbox | **152.3 / 47.5** | **77.4 / 26.2** |
| pointer straight to the checkbox | **152.3 / 47.5** | **77.4 / 26.5** |

The canvas's third and fourth rows are its own first row to a tenth of a unit
in both statistics, which is the review's finding reproduced to the decimal (it
read 152.4 / 47.6, 98.4 / 27.2, 152.3 / 47.5, 152.3 / 47.5).

The whole card, mean absolute channel difference against the same card at rest,
with the preview blocked so the comparison is of two still frames:

| pointer on | canvas before | DOM |
|---|---|---|
| the card body | **34.00** | 37.83 |
| the checkbox | 10.93 | 38.09 |
| the O counter | 10.32 | 37.98 |
| a performer circle | 9.39 | 46.17 |
| Advanced Rating's button | 1.64 | 36.12 |

**The before build's residual of about 10 is not a partial hover**, and it is
worth naming because a reader will otherwise take it for one. Masking the
Advanced Rating button out of the frame leaves 9.29 spread evenly over the
whole picture, and it is the tier halo: `refractCardBreathe` animates the glow
sprite's alpha and `tick()` pins it to at least 0.98 only while the card is
hovered, so an unhovered tiered card is a different brightness every frame. The
1.64 on Advanced Rating's row is that button appearing, which it does because
CSS `:hover` on the host is a union by nature: **the DOM half of the card
responded to the pointer and the canvas half did not**, which is the defect
stated in pixels.

`preview.index` / `attached` after each move, with the preview left running:

| pointer on | before | after |
|---|---|---|
| card body | `0` / `true` | `0` / `true` |
| the checkbox | `-1` / `false` | `0` / `true` |
| the O counter | `-1` / `false` | `0` / `true` |
| a performer circle | `-1` / `false` | `0` / `true` |
| Advanced Rating's button | `-1` / `false` | `0` / `true` |

and the horizontal sweep across card 0 at the height of the circles and pills
(y = 267), `index/attached` every 12px from x = 30 to 282:

```
before  30:-1 42:-1 54:0 66:0/true ... 150:0/true 162:-1 174:-1 186:0 198:0/true ... 282:0/true
after   30:0  42:0/true 54:0/true ... 282:0/true
```

Two breaks in one straight move before, none after. The single `0/false` at
x = 30 on the after build is the 200ms hover delay not yet elapsed, 130ms into
the step.

### Shipped

Four parts, and each does a job the others cannot.

1. **Hover is bound to the card HOST, not to the hit rect.** Every control on
   this card is a SIBLING of the hit anchor rather than a child of it, for a
   reason recorded in the source (a button inside an anchor is invalid HTML and
   gives assistive technology two interactive elements on one node), and it is
   painted above it, so arriving on one made it the topmost hit-test result and
   fired `pointerleave` on the hit. `pointerenter` fires once when the pointer
   arrives anywhere in the host's subtree and `pointerleave` only when it
   leaves that subtree entirely, so the browser computes the union and crossing
   from the cover onto a performer circle fires neither. The host's own
   `pointer-events: none` does not matter, because boundary events are
   dispatched along the hit-test target's ANCESTOR chain.

   This is the performer grid's answer (grid-fixes-2 finding 3) with the Set
   left to the browser, and the reason to prefer the host here rather than an
   explicit Set of the parts is the third control the review measured: the
   Advanced Rating plugin appends its favourite button to the host after the
   fact, on all 45 cards of this page, and a Set built at mount cannot know
   about it. 6.20 rule 1 is that we theme a third party's surface; a hover that
   its button switches off is not that.

2. **`focusin` and `focusout` on the host** in place of the hit's own `focus`
   and `blur`, for the same reason: tabbing to the checkbox or the O pill is
   the card being focused. They bubble, so one pair serves every control
   including one added later. The preview is deliberately NOT in that path: it
   follows the pointer only, so a keyboard-focused card lifts and shows its
   checkbox and does not start playing, which is what it did before.

3. **The O pill has a hover state of its own.** `08_misc_mid.css` gives
   `.stash-o-count:hover` `background: rgba(accent, 0.22)` over its resting 0.12
   and `box-shadow: 0 0 14px rgba(accent, 0.38)` over its resting
   `0 0 8px rgba(accent, 0.2)`. The canvas pill could not carry it, because it
   was baked into the plate and a plate is a content-keyed texture shared
   between cards: it cannot hold a per-pointer state without a rebake per
   pointer move. So the O pill left the plate and became its own sprite with
   two textures, the way the checkbox already is, cached on the count rather
   than on the card (a page whose scenes read 1 to 9 pays for eighteen small
   textures). `bakePlate` still counts its slot, so the pills after it do not
   move.

   That extraction paid for itself twice: **the pill's rectangle is now
   computed once**, in `oPillMetrics`, and read by all three of the bake, the
   sprite and the hit target. It had been written out twice, and the
   controller's copy built a throwaway canvas per card to measure two numbers.
   The two copies had drifted: the pill's resting x was 151.86 from the
   controller's copy and is 151.14 from the shared one, against the DOM's
   151.00.

4. **The card scales 1.04 on hover and no longer lifts two pixels, and the hit
   layer walks the same transform.** This is the entity-grid lane's finding 2
   applied here, and it belongs in this commit because the union in part 1 is
   built out of rects that a scaled picture was overhanging. Its own section is
   below.

### Proved

**The renderer's own state**, which is what decides the pixels and which no
amount of photography can be as certain about. Read out of three new
diagnostics (`hoveredCards`, `checksDrawn`, `oPillsHovered`), with the preview
blocked:

| pointer on | hovered cards | checkboxes drawn | O pills hovered |
|---|---|---|---|
| the gutter | `[]` | `[]` | `[]` |
| the card body | `[0]` | `[0]` | `[]` |
| the checkbox | `[0]` | `[0]` | `[]` |
| the checkbox, straight from the gutter | `[0]` | `[0]` | `[]` |
| the O counter | `[0]` | `[0]` | `[0]` |
| a performer circle | `[0]` | `[0]` | `[]` |
| Advanced Rating's button | `[0]` | `[0]` | `[]` |
| the gutter again | `[]` | `[]` | `[]` |

**The pixels**, same rig, same actions, the only difference being which gate is
open:

| the 28px checkbox box | before | after | DOM |
|---|---|---|---|
| at rest | 152.4 / 47.6 | 152.2 / 47.6 | 144.9 / 46.9 |
| card body hovered | 87.4 / 31.7 | **79.6 / 30.8** | 80.6 / 26.7 |
| pointer on the checkbox | **152.3 / 47.5** | **79.6 / 30.8** | 77.4 / 26.2 |
| straight from the gutter | **152.3 / 47.5** | **79.6 / 30.8** | 77.4 / 26.5 |

The three hovered rows are now identical to each other to a tenth of a unit in
both statistics, which is what "pointing at the checkbox is the most hovered a
card can be" means in pixels, and all three are within 2.2 of the DOM's mean.

| the whole card, against itself at rest | before | after | DOM |
|---|---|---|---|
| the card body | 34.00 | 38.73 | 37.83 |
| the checkbox | 10.93 | **38.72** | 38.09 |
| the O counter | 10.32 | **38.66** | 37.98 |
| a performer circle | 9.39 | **40.56** | 46.17 |
| Advanced Rating's button | 1.64 | **41.14** | 36.12 |

**The O pill's own hover**, under reduced motion so the tier halo holds still,
measured over each build's own pill rect (inset 3px) and over the eight rows
immediately above its top edge, in accent units `(R + B) / 2 - G`:

| build | interior, rest to hovered | the glow above it, rest to hovered |
|---|---|---|
| DOM | 25.31 to **32.50** (+7.19) | 27.03 to **35.29** (+8.26) |
| canvas before | 26.94 to **26.94** (+0.00) | 23.79 to **23.79** (+0.00) |
| canvas after | 26.71 to **35.34** (+8.63) | 23.80 to 26.78 (**+2.98**) |

The before column is byte-identical between the two states, which is the
review's "the canvas circle does not move" with the card's own hover taken out
of the reading. The interior now moves, and by slightly more than the DOM. The
GLOW still moves by only 2.98 against the DOM's 8.26, and that is N3 and not
this fix: the hovered shadow is `rgba(accent, 0.38)` cast off a fill of alpha
0.22, so it is painted at 22 per cent of the DOM's. N3's own section re-reads
this table.

### The hit layer, and the two-pixel lift that was never a rule

`renderer.ts` moved the card up two pixels on hover, citing 6.1. The rule that
actually reaches a scene card is `03_cards.css:118`,
`body.stash-liquid-glass .grid-card:hover { transform: scale3d(1.04, 1.04, 1.04) }`,
and Stash's `GridCard` puts `.grid-card` on the scene card. Measured rather
than read, on the live DOM card at 1440: the host is 17.03, 147.11, 273.19 by
159.53 at rest and 11.03, 143.66, 285.16 by 165.83 hovered, so its centre moves
0.30px in y (the JS tilt's perspective) and its box is 1.0438 wider. It scales;
it does not translate. The lift is gone and the container scales instead, by
one constant, `HOVER_SCALE`, that the host's own class reads as well.

A floating tier is the exception at both ends, in the picture and on the
targets, exactly as in CSS: a running keyframe animation's transform beats a
plain `:hover` declaration, so Legendary and Perfect keep their float.

**The targets**, 1440 dark, card 0, pointer at its centre:

| | canvas before | canvas after | DOM |
|---|---|---|---|
| host and hit, hovered | 17, 147.11, 273.19, 159.55 | **11.54, 143.92, 284.11, 165.93** | 11.03, 143.66, 285.16, 165.83 |
| checkbox, hovered | 32, 164.91, 17.5, 17.5 | **27.14, 162.43, 18.2, 18.2** | 26.80, 162.28, 18.34, 18.28 |
| O pill, hovered | 151.86, 259.34, 33.33, 15.7 | **151.04, 260.64, 34.66, 16.33** | 150.90, 260.59, 34.69, 16.26 |
| performer circle, hovered | 26.39, 249.55, 26, 26 | **21.30, 250.45, 27.04, 27.04** | not one element on the DOM card |
| computed transform | `none` | `matrix(1.04, 0, 0, 1.04, 0, 0)` | `matrix3d(1.04, ..., -0.0366583, ...)` |

Every target is within 1.05px of the DOM's in x, 0.26 in y, 1.05 in width and
0.10 in height. The residual is the DOM's 3D tilt, which the canvas does not
draw by ruling.

At **390**, pointer at (60, 125):

| | canvas before | canvas after | DOM |
|---|---|---|---|
| host, hovered | 20.39, 106.09, 171.09, 102.11 | **16.97, 104.05, 177.94, 106.19** | 16.16, 103.93, 178.46, 106.63 |
| checkbox, hovered | 35.39, 123.89, 17.5, 17.5 | **32.57, 122.56, 18.2, 18.2** | 32.09, 122.61, 18.47, 18.35 |

A note for the next lane that measures at 390 on the DOM build: the theme's tag
popup portal covers the middle of card 0 at that width, so a pointer at
(95, 150) lands on `.refract-tag-popup-portal` and the card never hovers at
all. The first run here read "the DOM does not scale at 390" for that reason
and it was the instrument, not the theme.

**The drawn card against its own hit rect**, which is what a click depends on.
Edge centroids read off each run's own screenshot: for each line across an
edge, the absolute first difference of the grey profile in a tight window, then
the intensity-weighted centroid, averaged over the card's own span less 30px at
each end. The window is kept tight on purpose, because the hover glow's smooth
ramp outside the card drags a wide window's centroid outward. Positive means
the drawing is INSIDE the target.

| 1440 dark | left | right | top | bottom | worst |
|---|---|---|---|---|---|
| before, at rest | -0.49 | 0.28 | -0.97 | 1.37 | 1.37 |
| before, hovered | -0.93 | 0.42 | **-2.09** | 0.91 | **2.09** |
| after, at rest | -0.50 | 0.27 | -0.98 | 1.36 | 1.36 |
| after, hovered | -0.68 | 0.30 | -0.76 | 1.18 | **1.18** |
| DOM, at rest | -1.22 | 0.47 | -0.82 | 0.50 | 1.22 |
| DOM, hovered | 0.64 | 1.20 | 0.49 | 2.57 | 2.57 |

| 390 dark | left | right | top | bottom | worst |
|---|---|---|---|---|---|
| before, hovered | -0.65 | 0.53 | **-2.03** | 1.16 | **2.03** |
| after, hovered | -0.43 | 0.43 | -0.71 | 1.10 | **1.10** |
| DOM, hovered | 0.09 | 0.68 | 0.40 | -0.44 | 0.68 |

The overhang the lift caused is gone at both widths, and the worst residual is
inside the DOM's own, which carries about a pixel of instrument floor (the
DOM's own rest row reads 1.22). This grid's overhang was smaller than the
entity grids' 6.8px because the defect was different: there the card scaled and
the targets did not, here the card lifted two pixels and the targets did not,
so only the top edge was ever out.

**The hand-over between two cards is clean and closer to the DOM's than it
was.** A real pointer walked x = 276 to 320 at y = 226 in 2px steps across the
gutter between card 0 and card 1, reporting which card carried the hover at
each step:

| build | card 0 through | nothing | card 1 from |
|---|---|---|---|
| DOM | x = 296 | 298 | 300 |
| canvas before | x = 290 | 292 to 298 | 300 |
| canvas after | x = 294 | 296 to 298 | 300 |

No step ever had two cards hovered and no step oscillated, and on the after
build the renderer's own `hoveredCards` agreed with the DOM's `:hover` at every
one of the 23 steps.

Zero uncaught errors and zero unhandled rejections in every run above, one
swallowed write in each (stash-tv's `ConfigurePlugin`).
