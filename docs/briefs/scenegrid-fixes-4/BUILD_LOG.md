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

Commit `6714de1`, `grid-scenes/src/grid.ts`,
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

---

## N3 and N5. The pill shadows were drawn at 12 and 40 per cent, and a third one was still in device pixels

Commit `c8413e4`, `grid-scenes/src/plate.ts`.

Two findings in one commit because they are one file, one trap in two halves,
and one comment at the top of that file that has to say both.

### The bench, because a shadow over a photograph is not a measurement

Five 40 by 20 white bars on one black panel, injected before the page's first
script, all at the same rows, profiled outward from each bar's right edge, one
screenshot. `pre-alphabench.js` in this session's scratchpad.

| cell | interior | the profile 0 to 11px out | MAE vs the DOM |
|---|---|---|---|
| DOM, fill alpha 1.00 | 255.0 | 103.4 81.6 61.0 44.1 30.2 19.4 12.1 7.2 3.6 2.0 1.0 1.0 | reference |
| DOM, fill alpha 0.12 | **31.0** | 103.4 81.6 61.0 44.1 30.2 19.4 12.1 7.2 3.6 2.0 1.0 1.0 | **0.00** |
| canvas scale 2, blur 16, fill alpha 1.00 | 255.0 | 99.8 77.9 58.1 41.1 28.0 17.9 10.9 5.8 3.1 1.6 0.9 0.0 | 1.81 |
| canvas scale 2, blur 16, fill alpha 0.12 (what shipped) | **55.1** | **11.8 9.1 6.8 4.5 2.9 1.9 1.0 0.8 0 0 0 0** | **27.34** |
| canvas, shadow cast off an opaque shape inside an even-odd clip | **31.0** | 99.8 77.9 58.1 41.1 28.0 17.9 10.9 5.8 3.1 1.6 0.9 0.0 | **1.81** |

Three things are settled by those five rows. A CSS `box-shadow` is painted off
the border BOX and is byte-identical at alpha 1.00 and at 0.12; a canvas shadow
is painted off the INK and at 0.12 is an eighth of it; and the remedy is
byte-identical to the opaque-fill canvas cell while putting the interior back
on the DOM's own 31.0, which the translucent-source version had at 55.1. The
residual 1.81 is the canvas's own falloff shape, which the opaque cell carries
too, and it is round 3's result (the radius is right) restated in this window.

### Shipped

One helper, `shadowOff`, used by both pills: an even-odd clip of everything
except the pill, an opaque fill of the pill inside it so only the shadow
survives, then the translucent fill painted on top with no shadow at all. This
is the performer grid's technique from grid-fixes-2 finding 11, which reached
the same sentence from the other end of the card.

**N5 rides in the same commit.** `drawDurationPill` also wrote
`shadowBlur = 2` and `shadowOffsetY = 1` for the pill's own TEXT, on the same
R2-scaled context as the two box-shadows twenty lines above, so it drew at half
the radius and half the offset. It takes the factor now, and the note at the
top of the file names it, so a reader does not come away believing the duration
pill is finished. Its source is the opaque white text, so it needs no opaque
pass.

The text shadow on its own bench, three cells, the DOM's
`text-shadow: rgba(0,0,0,0.6) 0 1px 2px` against the canvas at both values, on
white so the dark halo reads, each profile aligned on its own glyph's darkest
row (the first attempt assumed the DOM div's baseline and read the shipped
value as the closer of the two, which was the instrument and not the shadow):

| cell | total darkness | rows of shadow below the glyph | the profile |
|---|---|---|---|
| DOM `0 1px 2px` | **7576** | **2** | 22.1 19.9 17.1 10.8 47.1 18.9 4.3 0.0 |
| canvas blur 2, offset 1 (what shipped) | 4620 | **1** | 12.3 14.6 10.2 10.9 31.1 1.3 0.0 |
| canvas blur 4, offset 2 (times R2) | **6621** | **2** | 17.1 20.0 20.2 10.9 30.5 18.1 5.2 0.2 |

The correction restores the DOM's reach and takes the shadow from 61 per cent
of the DOM's total darkness to 87. The review's own judgement stands: it is
sub-pixel under white ink on a dark plate and nothing was visibly wrong.

### In situ, on card 0, under reduced motion so the tier halo holds still

The O pill's glow, accent units `(R + B) / 2 - G` over the eight rows
immediately above the pill's own top edge, each build read against its own
measured pill rect:

| | DOM | canvas before | canvas after |
|---|---|---|---|
| at rest | 31.24 30.30 28.43 27.52 26.24 24.78 23.76 23.98 | 23.85 24.04 24.87 24.46 23.91 23.37 22.89 22.91 | **31.02 29.26 28.39 26.61 25.89 24.56 23.33 23.85** |
| mean absolute difference from the DOM | reference | **3.24** | **0.42** |
| hovered | 52.55 38.16 36.26 34.22 32.40 30.98 29.81 27.98 | unchanged from its own rest row | **43.24 36.88 35.22 33.67 32.12 30.72 29.59 27.91** |
| mean absolute difference from the DOM | reference | **11.51** | **1.63** |

The O pill's interior, same units, same rects:

| | DOM | before | after |
|---|---|---|---|
| at rest | 25.31 | 26.94 | **25.52** |
| hovered | 32.48 | 26.94 | **32.41** |

which is the review's own prediction met from both sides: the fifth bench cell
said the interior would come back to the DOM's value, and it did. On the build
that carried N1 and N2 but not N3 the same two cells read 26.71 and 35.34, so
the shadow being painted under the fill was worth about 1.2 accent units at
rest and 2.9 hovered.

**Round 3's own in-situ box**, the clear columns between the o-count and
tag-count pills, which that lane left at a residual of 3.51 accent units and
attributed to F12:

| build | the columns | mean absolute difference from the DOM |
|---|---|---|
| DOM | 27.95 26.90 25.80 25.85 25.90 | reference |
| canvas before | 22.30 21.40 21.10 21.30 21.30 | **5.00** |
| canvas after | 27.80 26.35 25.30 25.15 25.40 | **0.48** |

**The duration pill**, luminance rather than accent because its shadow is
black:

| build | interior | the drop shadow 1 to 8px below the pill | MAD |
|---|---|---|---|
| DOM | 94.04 | 71.58 75.12 77.94 80.88 82.03 83.69 86.28 87.78 | reference |
| canvas before | 85.32 | 79.27 81.53 83.42 84.16 84.55 86.60 88.25 90.21 | **4.09** |
| canvas after | 87.36 | **71.13 75.06 78.11 80.15 81.97 84.97 87.39 89.67** | **0.72** |

The shadow is closed. The INTERIOR is not, and that is F12 and correctly so:
`.stash-duration-pill` is the one pill in the row that computes a real
`backdrop-filter: blur(10px) saturate(1.4)`, which a texture drawn over the
cover cannot reproduce, and the canvas is still 6.68 levels below the DOM
there.

---

## N4. `prefers-reduced-transparency` had no defined behaviour, and now it has the performer grid's

Commit `22e87ae`, `grid-scenes/src/settings.ts`,
`grid-scenes/src/renderer.ts`.

P5 asks for a defined behaviour in five conditions and this was the one nobody
had answered here. The config signature could not carry the mode, so the canvas
could not respond to it even in principle: `grep -c transparency` over
`grid-scenes/src` was zero.

The answer is already written down one directory across. `grid/src/settings.ts`
has carried a `reducedTransparency` field since grid-fixes-2 and
`grid/src/renderer.ts` swaps the plain plate's wash from
`rgba(255,255,255,0.06)` to `rgba(28,28,30,0.95)` for it, because that is what
`01_tokens.css` does to `--glass-bg` under the media feature. It also drops
`backdrop-filter` from `.card`, which a scene card is, and the canvas has no
backdrop to filter, so only the first half has anything to draw. Shipped as
that, one line each in three places.

### Measured

`/scenes?perPage=250` at 1440, dark, with and without
`PROBE_MEDIA="prefers-reduced-transparency:reduce"`, and with
`prefers-reduced-motion:reduce` on both sides of every pair so the tier halo
holds still. Without that second flag the measurement is worthless: the halo's
breathing moves a resting card by about two mean channel levels between any two
screenshots, on the canvas AND on the DOM, which is the same order as the effect
being measured.

The signature, which is the read-out that says the mode reached the canvas at
all:

| build | base | reduced transparency |
|---|---|---|
| before | `t-ms-----r------` | `t-ms-----r------` |
| after | `t-m-s-----r------` | **`t-mrs-----r------`** |

`--glass-bg` on the body reads `rgba(255,255,255,0.06)` and
`rgba(28,28,30,0.95)` in the two runs on every build, so the theme's own token
flipped in all six.

**The card this reaches is an UNTIERED one**, and that is worth saying plainly:
with `refract-flourish-tiers` on, a rated card draws `bakeBase` and never
touches the plain plate, so card 0 (scene 202, Diamond) is the wrong card to
measure and reads 0.045. Card 1 is scene 419, `rating100: null`, untiered:

| build | whole card, base against reduced transparency | its 3px rim ring |
|---|---|---|
| the theme's DOM card | 0.179 | **1.318** |
| canvas before | **0.000** | **0.000** |
| canvas after | 0.136 | **2.150** |

and the rim itself, which is where an untiered plate is visible at all (the
cover is drawn inset by one pixel over it):

| build | base | reduced transparency |
|---|---|---|
| DOM | 56.2, 56.2, 56.2 | **50.7, 50.7, 51.6** |
| canvas before | 53.1, 54.1, 58.5 | 53.1, 54.1, 58.5, unchanged |
| canvas after | 53.1, 54.1, 58.5 | **50.7, 50.7, 50.7** |

The canvas rim was 7.8 blue units off the DOM's and did not move; it now lands
within 0.9 of the DOM's on every channel. The before column's 0.000 is the
finding: not a small response, no response.

**A note on the review's own numbers for this finding.** The round-4 review read
2.308 over the card and 10.545 at the rim for the DOM, against 0.088 for the
canvas. Measured here on card 0's own box with the halo pinned, the DOM moves
0.162 and the canvas 0.045; over the whole viewport all three builds move about
1.1, which is the navbar and the rest of the theme's chrome answering the media
feature and not the cards. The review's larger card figure is card 0, which is
tiered, and taken without the motion flag, so most of it is
`refractCardBreathe`. The finding was right; its magnitude was the animation.

---

## The switch names two gaps and the console named none

Commit `PLACEHOLDER_GAPS`, `grid-scenes/src/settings.ts`.

Relayed from the overseer after polish-4 rewrote the Scene list switch's help
text. The switch says "Two things are not drawn yet: the card's 3D tilt under
the pointer and the glare that sweeps with it, and the hover lists behind a
card's counts"; `knownGaps()` returned an empty list, so `index.ts` printed no
`not drawn:` line at all, and a user who reads one and then the other was told
two different things. The list is the switch's own two now, in the switch's own
words, with a parenthesis on each saying what IS drawn, which is the shape the
entity grid's line already uses.

Read back off a live mount rather than off the source, because the shared
`pre-logs.js` caps an entry at 160 characters and the line is 240
(`pre-logsfull.js`, which does not cap, is beside it in this session's
scratchpad):

```
[refract-scenegrid] not drawn: the 3D tilt under the pointer and the glare that
sweeps with it (the card still scales and warms its rim on hover); the hover
lists behind a card's counts (the count pills are drawn, the popover they open
is not)
```

Printed exactly once per mount, after `drawing the WebGL grid`, with 45 hits on
the page and zero errors.
