# tab-travel lane

The Filters tab moves with the sheet instead of teleporting to where the
sheet is about to be.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-tabtravel` |
| Branch | `tab-travel` from `entity-pages` at fc71ed7 |
| Probe port | 9244, `PROBE_LANE=tab-travel` |
| Rig | `scratchpad\ttrig\` (probe.js + stamped.sh + entity/, 9223 changed to 9244) |
| Prescript | `scratchpad\pre-all.js` (errors, console capture, write guard) on every run |
| Dev plugin | `aa-tabtravel-dev` (CSS only), removed at the end of the lane |
| Live Stash | `refract` fc71ed7, build fingerprint 9c0eb470d7f6 |

Every run carried `PROBE_SCROLLBARS=1` (Stash's sidebar reserves a
scrollbar gutter) and `PROBE_NO_MOBILE=1` (617 and 390 are narrow
DESKTOP windows here, not phones). The instance runs purple accent,
playing-card performer layout, stars rating, not lite.

---

## 1. The fault

The author, on the deployed sheet: "the tab button is disconnected and
floating in the middle of the screen."

The tab was `position: sticky` closed, so it tracked the sticky toolbar
at every scroll position, and `position: fixed` open, so it stayed
locked to the fixed sheet. `position` cannot interpolate. The `left` and
`margin-left` in the tab's transition list had nothing to tween between,
because the two states did not express the tab's place in the same
coordinate system, so the tab arrived at the sheet's settled edge on the
first frame and the sheet's own 0.22s `margin-left` slide caught up
behind it.

Measured on the build before this lane, 1440 dark on `/performers`, the
sheet's right edge and the tab's left edge sampled on every animation
frame:

| t after the flip | sheet right | tab left | difference |
|---|---|---|---|
| 0 | 0 | 250 | **250** |
| 40 | 25.91 | 251.19 | 225.28 |
| 78 | 133.30 | 256.11 | 122.81 |
| 119 | 216.06 | 259.91 | 43.85 |
| 161 | 249.56 | 261.44 | 11.88 |
| 219 | 262 | 262 | 0 |
| 700 | 262 | 262 | 0 |

Closing, the same in reverse: the tab was back at x 12 on the first
frame with the sheet's right edge still at 262, a 250px separation.

The `filters-tab` lane ledgered this as "the travel does not tween" and
recommended leaving it, on the reading that the only tweening
alternative was a sticky open tab riding the toolbar rather than the
sheet, which measured 14.6px off the sheet's line at 1200px of scroll.

Two seams in the settled state as well. The sheet's 1px `--glass-border`
showed between the two fills, and the open tab's fill was heavier than
the sheet's, so the tab read as a sticker beside the panel rather than a
tab of it.

---

## 2. What changed the answer

**The reserve is gone.** `position: fixed` was not a style choice; it
was the only way to place the tab at all. The toggle's container is
absolutely positioned inside `.sidebar-pane-content`, and an open
sidebar used to push that pane content right by the whole 271px reserve,
so anything measured from the container landed past the sheet (the
`filter-sidebar` lane measured x 494.4 for a sheet ending at 262). The
`sheet-float` lane deleted the reserve. Measured on this build, the
container's rect is `12, 83.8` open and closed alike at 1440, and
`12, 60.8` at 900, 807 and 617, and `12, 19` at 390. Nothing moves when
the sheet opens, so the tab can be placed from its container again.

**The sticky clamp does what `fixed` was wanted for.** A sticky box
renders at `max(its flow position, its own top)`. Give the open tab a
`top` on the sheet's line and, as long as its flow position is above
that line, it is pinned there at every scroll position exactly as a
fixed box would be. Measured at 600px of scroll, every width, both
modes, four routes: the open tab's top is **exactly 16 below the
sheet's top** in all forty states.

So the tab is `position: sticky` in both states and the travel is three
interpolable properties on the sheet's own `var(--dur-enter)
var(--ease-glide)`:

| property | closed | open | why |
|---|---|---|---|
| `margin-left` | `-12px` | `249px` | container content edge x 12; 12 + 249 = 261, which is the sheet's right edge minus the 1px overlap |
| `top` | `calc(var(--nav-btn-size) + 2.6rem)`, the toolbar's stuck line | `calc(var(--nav-btn-size) + 2.5rem + 16px)`, the sheet's top plus 16 | the clamp target changes with the state |
| `margin-top` | `0.2rem` (`0.3rem` below 900) | `0` above 768, `-40px` below | lifts the flow position above the clamp line where it is not already |

### Why `margin-top: 0` above 768 and `-40px` below

The clamp only binds when the flow position is above the line.

| width | container top | open line | flow position with the open margin | clamp binds |
|---|---|---|---|---|
| 1440, 1100 | 83.8 | 84.6 | 83.8 | yes, 0.8px of headroom |
| 900, 807 | 60.8 | 84.6 | 60.8 | yes, 23.8px |
| 617 | 60.8 | 28 | 20.8 with `-40px` | yes, 7.2px |
| 390 | 19 | 28 | -21 with `-40px` | yes, 49px |

Above 768 the open margin stays 0 rather than going negative, because a
negative one makes the vertical travel non-monotonic: the rendered y is
`max(flow, top)`, and if the flow position falls faster than the line
rises, the tab dips below its destination and comes back. With
`margin-top: 0` at 1440 the tab's top runs 86.55 down to 84.59 with a
0.68px undershoot at 160ms, which is the whole vertical travel. At 617,
where a negative margin is unavoidable, it runs 64.94 to 28 with a
0.77px undershoot. Neither is visible and neither touches the horizontal,
which is what the fix is about.

**The 0.8px of headroom at 1440 is the one thin number in this lane.**
It is the gap between the container's top (83.8, the page's own top
padding) and the sheet's line plus 16 (84.6, the floating navbar's
expression). They are independent numbers. If a foundations pass moves
the page's top padding down by a point, the open tab stops being pinned
and starts riding the flow position instead. Ledgered with what to do
about it.

### The seam

`margin-left: 249px` puts the tab's left edge at 261, ON the sheet's 1px
`--glass-border` rather than beside it. The tab has `border-left: none`,
so its fill covers that pixel. Read off the rendered pixels at 1440, the
tab's mid-height, x 256 to 267, as relative luminance:

| | 256 | 257 | 258 | 259 | 260 | 261 | 262 | 263 |
|---|---|---|---|---|---|---|---|---|
| dark, before | 24.1 | 24.0 | 23.1 | 23.1 | 23.0 | **47.0** | 38.1 | 38.1 |
| dark, after | 28.9 | 28.9 | 28.9 | 28.9 | 28.6 | 36.9 | 36.9 | 36.9 |
| light, before | 249.3 | 249.3 | 248.3 | 247.3 | 246.3 | **221.3** | 223.3 | 223.3 |
| light, after | 246.3 | 246.3 | 246.3 | 246.3 | 246.3 | 234.1 | 234.8 | 234.8 |

Before, x 261 is the rim: a bright line in dark and a dark line in
light, in both cases a third surface between two fills. After, the sheet
fill runs to 260 and the tab fill starts at 261 with nothing between
them.

### The fill

The open tab now takes the SHEET's recipe rather than the closed tab's:
`rgba(var(--surface-rgb), 0.72)` under `var(--glass-blur-xl-sat)`, with
`--accent-tint` composited over it as a flat gradient layer.

```css
background: linear-gradient(var(--accent-tint), var(--accent-tint)),
            rgba(var(--surface-rgb), 0.72) !important;
```

The closed tab keeps 0.92 and plain `--glass-blur-xl`, unchanged: it is
welded to the window edge with the page behind it, and it is the tag
sidebar's recipe, which this theme shares between its two sidebars. The
open tab is on the sheet. 0.92 beside 0.72 is what made it read as a
separate object.

This is the composite the `filters-tab` ledger asked for by name ("an
opaque composite of the tint over the surface would keep the hue"). Its
resolved alpha is 1 - (1 - 0.12)(1 - 0.72) = 0.754 against the sheet's
0.720, a 0.034 difference that is below what the blur's own sampling
varies by.

The shadow is the sheet's `--shadow-2xl` instead of the closed tab's
`4px 0 16px rgba(0, 0, 0, 0.35)`. That literal is thrown sideways off
the edge the tab is welded to, which is the right story for the closed
tab and the wrong one for a tab on a floating sheet: it painted a second
edge into the seam. `--shadow-2xl` has no horizontal offset, and light
quiets it through the token (0.55 to 0.12 alpha) rather than through
this block's hand-computed light partner. Measured open at 1440:
`rgba(0, 0, 0, 0.55) 0px 24px 60px` dark, `rgba(0, 0, 0, 0.12) 0px 24px
60px` light.

### The container

With the tab back in flow, the container shrink-to-fits around it AND
around its 249px left margin: 267.9px wide over a document-height
absolute box, above the grid (positioned beats in-flow) and swallowing
every click on the left third of the page. Pinned to `width: 0` when
open, which is what the container measured open on the build before this
lane, where the tab was out of flow. The tab overflows it and hit-tests
on its own box, as it already does closed, where the container is 6.9px
wide against an 18.9px tab.

Measured open at 1440 on all four routes: `elementFromPoint(150, 400)`
returns `a.refract-grid-hit` on `/performers`, `a.refract-eg-hit` on
`/studios` and `/tags`, and a control inside the sheet on `/scenes`
(where the sheet is 518.5 tall and that point is inside it). Never the
container.

---

## 3. What was built

| File | Change |
|---|---|
| `css/04_filters.css` | the closed block's transition list: `left` out, `margin-top` and `top` in. The open block rewritten: sticky, the sheet's line, the 249px margin, the composited fill, the sheet's blur and shadow. One new rule pinning the container's open width to 0 |
| `css/12_mobile.css` | the below-768 open tab gains `margin-top: -40px` beside its `top: 28px` |
| `css/15_lite.css` | unchanged. Its open-tab pin is (0,6,1) in a sheet that loads last, so it still beats the new open block |
| `refract.js` | unchanged. This lane is CSS only |
| `grid*/`, `pages*/` | untouched |

### The dev plugin

`aa-tabtravel-dev`, generated from the worktree by
`scratchpad\ttrig\devbuild.py` so it cannot drift: every top-level block
in `04_filters.css`, `12_mobile.css` and `15_lite.css` whose SELECTOR
names `sidebar-toggle-button`, in each file's own order and the files in
the theme's load order. 13 blocks taken, 244 dropped.

Two things this lane's rig adds to the recipe:

- **An at-rule is rebuilt from its matching inner rules, never taken
  whole.** A first cut took any `@media` block containing the word
  `sidebar` and pulled in the entire 900px block of `12_mobile.css`, the
  mobile dock and drawer included, which would have re-declared a
  hundred unrelated rules LAST in the cascade. The generated sheet went
  from 1,500 lines to 314.
- **Nothing needed neutralising.** A CSS dev plugin can win a tie but
  cannot show a removed declaration going away, and this change removes
  `position: fixed` and `left: 262px` from the open block. Both are
  REPLACED rather than deleted (`position: sticky`, `left: auto`), so
  the dev sheet expresses them as overrides and the measured cascade is
  the one the deployed build will compute. The before-and-after
  comparisons in this log were taken by setting `disabled = true` on the
  dev sheet in a prescript, which is the pre-lane build exactly.

---

## 4. The proof

### 4.1 The travel, sampled every frame

`requestAnimationFrame`, reading both live rects, so the travel is
measured at the browser's own frame rate rather than at whatever cadence
a CDP round trip lands on. t = 0 is the frame the `hide-sidebar` class
flips.

**1440 dark, `/performers`, opening** (384 frames sampled)

| t (ms) | sheet right | tab left | difference |
|---|---|---|---|
| 0 | 0 | 0 | 0 |
| 38 | 25.83 | 25.72 | -0.11 |
| 83 | 148.88 | 148.28 | -0.60 |
| 121 | 219.34 | 218.48 | -0.86 |
| 160 | 249.58 | 248.61 | -0.97 |
| 221 | 262 | 261 | -1.00 |
| 699 | 262 | 261 | -1.00 |

Worst separation anywhere in the travel: **1.02px, at 199ms.**

**1440 dark, `/performers`, closing** (392 frames sampled)

| t (ms) | sheet right | tab left | difference |
|---|---|---|---|
| 0 | 262 | 261 | -1.00 |
| 39 | 236.25 | 235.34 | -0.91 |
| 81 | 120.66 | 120.17 | -0.49 |
| 120 | 46.06 | 45.88 | -0.18 |
| 159 | 13.86 | 13.78 | -0.08 |
| 220 | 0.02 | 0.02 | 0 |
| 700 | 0 | 0 | 0 |

Worst separation: **1.02px, at 9ms.**

The difference is the 1px overlap plus subpixel rounding, and it scales
with the easing exactly as the arithmetic says: both edges are
`k * progress`, the sheet's k is 262 and the tab's is 261, so the
difference is `-progress` and never exceeds 1px.

**617 dark, opening** (388 frames)

| t (ms) | sheet right | tab left | difference | tab top |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 64.94 |
| 41 | 30.64 | 30.52 | -0.12 | 59.80 |
| 80 | 141.39 | 140.83 | -0.56 | 41.11 |
| 119 | 215.97 | 215.13 | -0.84 | 28.53 |
| 160 | 249.61 | 248.64 | -0.97 | 27.23 |
| 219 | 262 | 260.98 | -1.02 | 27.98 |
| 699 | 262 | 261 | -1.00 | 28 |

**617 dark, closing** (391 frames)

| t (ms) | sheet right | tab left | difference | tab top |
|---|---|---|---|---|
| 0 | 262 | 261 | -1.00 | 28 |
| 39 | 236.17 | 235.25 | -0.92 | 26.42 |
| 81 | 120.78 | 120.31 | -0.47 | 44.58 |
| 120 | 45.88 | 45.69 | -0.19 | 57.22 |
| 159 | 13.83 | 13.77 | -0.06 | 62.61 |
| 220 | 0.02 | 0.02 | 0 | 64.94 |
| 700 | 0 | 0 | 0 | 64.94 |

Worst separation at 617: **1.02px**, opening and closing.

Shots: `shots/1440d-{open,close}-t{0,40,80,120,160,220,700}.png` and
`shots/617d-...`, a 620 x 260 clip each. Their timestamps are CDP wall
clock and lag the frame table by a round trip apiece; the frame tables
above are the measurement and the shots are the picture.

### 4.2 Reduced motion

`PROBE_MEDIA="prefers-reduced-motion:reduce"`, the same sampler. Every
sampled frame of both travels reads the destination: opening, sheet
right 262 and tab left 261 at 0, 43, 80, 119, 161, 219 and 700ms;
closing, 0 and 0 at all seven. No intermediate frames exist. The
reduced-motion partner in `04_filters.css` is (0,5,1) against the closed
block's (0,4,1) and still wins, with the three new properties in the
list it nulls.

### 4.3 Settled rects, four routes, two modes, five widths

`/performers`, `/scenes`, `/studios`, `/tags`, dark and light, resized
through 1440, 900, 807, 617, 390 in one session per route and mode, with
a real click on the tab to open and another to close at every width.
Forty open states, forty closed, forty reclosed.

| width | sheet closed | sheet open | tab closed | tab open |
|---|---|---|---|---|
| 1440 | `-250, 68.6, 250 x H` | `12, 68.6, 250 x H` | `0, 86.5, 18.9 x 66` z 10 | `261, 84.6, 18.9 x 66` z 101 |
| 900 | same | same | `0, 64.9` | `261, 84.6` |
| 807 | same | same | `0, 64.9` | `261, 84.6` |
| 617 | `-250, 12, 250 x H` | `12, 12, 250 x H` | `0, 64.9` | `261, 28` |
| 390 | `-250, 12, 250 x H` | `12, 12, 250 x H` | `0, 23.2` | `261, 28` |

`H` is the sheet's own height by route, unchanged: `/tags` 145,
`/studios` 228, `/performers` 311, `/scenes` 518.5 above 768, and 27.4
or 78.4 more below it.

Every one of those numbers is the `sheet-float` lane's after-table
**except the open tab's x, 262 to 261, which is the 1px overlap**. The
closed tab's rect is byte-identical on all four routes in both modes at
all five widths, closed and reclosed. `document.scrollWidth` is
unchanged at every width (1425, 885, 792, 602, 375). `position` reads
`sticky` in both states now where it read `sticky` then `fixed` before.
Zero page errors in all eight sweeps.

### 4.4 Scrolled 600px

| width | closed tab y | stuck toolbar y | difference | open tab y | sheet y | difference |
|---|---|---|---|---|---|---|
| 1440 | 70 | 70 | **0** | 84.6 | 68.6 | 16 |
| 900 | 12 | 12 | **0** | 84.6 | 68.6 | 16 |
| 807 | 12 | 12 | **0** | 84.6 | 68.6 | 16 |
| 617 | 12 | 12 | **0** | 28 | 12 | 16 |
| 390 | 12 | 12 | **0** | 28 | 12 | 16 |

Identical in light. The closed tab is still exactly on the stuck
toolbar's line at every width, which is what keeping it sticky bought,
and the open tab is still exactly 16 below the sheet's top, which is
what the clamp bought. The open tab's gap to the sheet's right edge is
-1 in all twenty scrolled-open states.

This is the number that ruled out the shape the brief recommended.
Making the tab `fixed` in BOTH states, with the closed `top` at the
sheet's line, holds up at 1440, where the toolbar only travels 16.5px
between rest and stuck. It does not below 900: the narrow toolbar
travels from y 64.8 to y 12, so a closed tab fixed at 84.6 would sit
72.6px below the stuck toolbar, off its line entirely and below the
band. Sticky in both states is the shape that survives every width.

### 4.5 The five conditions (P5)

Open at 1440 dark on `/performers`, computed off the live element.

| condition | tab fill | tab blur | tab shadow |
|---|---|---|---|
| base | `rgba(20, 20, 24, 0.72)` + the accent-tint layer | `blur(24px) saturate(1.4)` | `rgba(0,0,0,0.55) 0 24px 60px` |
| light | `rgba(255, 255, 255, 0.72)` + the tint | same | `rgba(0,0,0,0.12) 0 24px 60px` |
| lite (`refract-lite`) | `rgba(20, 20, 24, 0.96)`, tint gone | `none` | kept |
| `prefers-reduced-motion` | as base | as base | kept; transition `none` |
| `prefers-reduced-transparency` | `rgba(20, 20, 24, 0.97)`, tint gone | `none` | kept |

Lite and reduced transparency both replace the whole `background`, so
the gradient tint layer goes with it: the documented behaviour from the
`filters-tab` lane, unchanged and now measured against the new fill.
Lite was measured by CLASS with a forced layout flush and a frame
between the toggle and the read, and toggled back off in the same run to
prove the reading was the class and not a stale cascade
(0.72 then 0.96 then 0.72).

The word's contrast in the open tab, from rendered pixels, the glyph
core against the plate:

| | before | after |
|---|---|---|
| dark | 5.78:1 | **5.69:1** |
| light | 8.55:1 | **9.49:1** |

Both clear the 4.5:1 reading floor (3.9). Dark gives up 0.09 to the
lighter plate and light gains 0.94. Measured over the backdrop that
happened to be behind the tab in each shot; the blur rung flattens the
grid underneath, so this is representative rather than a worst case, and
the tab now carries exactly the sheet's fill and blur, which the
`filter-sidebar` lane already cleared for reading text on the same
backdrop.

### 4.6 Behaviour, 1440 dark, real input

| step | result |
|---|---|
| tab click opens | `hide-sidebar` drops, sheet at `12, 68.6`, tab at x 261 |
| **real click on a card at (700, 400)** | sheet CLOSES, tab back at x 0, URL unchanged (`/performers?sortby=random_26499114&sortdir=desc` before and after). The card did not open |
| tab click reopens | sheet back, tab at 261 |
| blur, then a real Escape keypress | sheet closes, tab back at x 0, URL unchanged |
| WebGL canvas | `clientWidth` 1686 in every state, open and closed |
| console | `[refract-grid] registered on PerformerCardGrid` plus the five entity-grid and two front-page registrations; zero page errors |

The one console error in the run is the write guard: it swallows Stash's
own boot `configurePlugin` write and Apollo complains about the stubbed
response. It is the rig, not the page.

Escape and the outside-click dismissal were measured with the dev sheet
ON and again with it disabled, and behave identically; neither is this
lane's code.

---

## 5. Shots

Under `docs/briefs/tab-travel/shots/`:

- `1440d-open-t{0,40,80,120,160,220,700}.png`,
  `1440d-close-t{...}.png`, and the same pair at `617d-`. The travel.
- `seam-before.png`, `seam-after.png`, `seam-light-before.png`,
  `seam-light-after.png`. Full 1440 frames of the settled open state,
  which is what the pixel reads in 2 were taken from.

---

## 6. What this lane did not do

- **The eight accents.** Measured on purple. The composited fill is
  `--accent-tint` over `--surface-rgb`, both tokens, so the construction
  is accent-independent; the contrast numbers are not, and the
  `filters-tab` lane's own accent survey of `--accent-ink` on this fill
  family stands behind the ink choice.
- **A real touch device.** The tab's hit box is unchanged at
  18.9 x 66 and the listed exemption for its short axis stands.
- **Hovering the open tab.** The `:hover` rule is (0,5,1) and earlier in
  the file than the open block, so an open tab under the cursor keeps
  the open fill and gives no hover feedback. That was true before this
  lane too, with the two fills identical; now they differ, so the
  absence is slightly more visible. Ledgered.
- **`/galleries` and `/images`.** The brief named four routes. The two
  the `sheet-float` lane also swept are untouched by anything here that
  is route-dependent, which is an argument rather than a measurement.
- **Deploy.** Nothing was copied into
  `C:\Users\ethork\.stash\plugins\refract\`.

### Server state

Every run carried the write guard. `configurePlugin` and
`configureUISetting` writes were swallowed (Stash's own boot write, one
per run). This lane seeded no setting flag because the design needs
none. The `aa-tabtravel-dev` plugin folder was removed at the end of the
lane and `reloadPlugins` run.
