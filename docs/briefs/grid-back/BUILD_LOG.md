# grid-back build log

The back of the performer card, on the canvas, and the flip that reaches it.
1.25.0 ships the canvas grids on by default only when everything the theme's
DOM card draws is drawn on the canvas, and `knownGaps()` names the back as one
of four things it did not draw.

Branch `grid-back`, worktree `C:\Users\ethork\Projects\stash-refract-gridback`,
based on `entity-pages` at 3c884e2. Files: `grid/src/back.ts` (new),
`grid/src/plate.ts` (four helpers exported, no drawn pixel changed),
`grid/src/renderer.ts` (the flip section), `grid/src/grid.ts` (the flip control
in the hit layer) and `grid/src/style.css` (one rule for it).

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only: every run carried the write guard, and no run touched a
  mutation path at all -- the back is a read.
- The theme's deploy directory was never touched.
- **One dev plugin, `refract-zzzz-gridback-dev`**, carrying `refract-grid.js`
  and `refract-grid.css`. Its id sorts after every other lane's, and Stash
  loads plugins in descending id order, so it loads first and its
  `patch.instead` on `PerformerCardGrid` is the one kept. Every grid run
  carried `pre-first-wins.js`, which keeps the FIRST registration of that point
  and drops the rest, and every run reported the count:
  `{"PerformerCardGrid":4,"kept":1,"dropped":3}` -- the theme's copy plus the
  grid-tilt and grid-hosts lanes' dev plugins, all three stood down. The first
  `[refract-grid] registered on PerformerCardGrid` line in every log is this
  lane's; `[refract-gridhosts]` names the other one.
- `swap.sh old|new` puts either build behind that same plugin, so before and
  after are measured through one door.
- **WHICH "BEFORE".** `old` is `3c884e2:grid/dist/refract-grid.js`, this
  branch's own base, md5 `0f972cf1` with `\r` stripped, which is also exactly
  what the theme's deploy directory holds. The first capture of it was taken
  with `git show entity-pages:grid/dist/...`, and **`entity-pages` had already
  moved**: the grid-tilt lane's hover path had landed on it, so that "before"
  carried a hover this branch does not have and the front comparison read
  193,035 changed pixels on a hovered card, all of them edges. Two controls
  settled it rather than an argument -- the same build measured twice is 0
  changed pixels in all three states, so the rig is deterministic, and a
  rebuild of `entity-pages`'s own source reproduces its committed `dist` byte
  for byte, so the toolchain is too. Re-measured against 3c884e2 the same
  comparison is 1,198 pixels, all of them inside the flip tab. A branch name
  is not a baseline.
- Probe port 9242, `PROBE_LANE=grid-back`, a private copy of `probe.js` and
  `stamped.sh` with the port changed and nothing else. Every run carried, in
  order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js` and
  exactly ONE locked seed (`pre-grid-on.js` / `pre-grid-off.js`).
- Clicks and hovers are real CDP input events; the keyboard proof is a real
  `Input.dispatchKeyEvent`.
- The user's live card configuration, read off the body:
  `refract-perf-layout-card`, `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-purple`, `refract-minimal-cards`,
  `refract-pc-hide-score`, `refract-performer-card-hover`,
  `refract-cb-tray-off`, `refract-has-ascension`. Dark, not lite. The back's own
  keys: `refract.cbStyle=dossier`,
  `refract.cbFoot=scenes,o,measure,height,weight,career`, no `refract.cbSrc`
  (so the default, which is the top scene), `refract.cardBackExplicit` unset
  and disabled in the theme anyway.

## Which back this is

The theme ships two back anatomies. The DOSSIER is the default
(`backStylePref()` returns "dossier" when nothing is stored) and is what a
library with `Category: N` tags gets. The GALLERY look is the front's own shell
around a media tray, and it is chosen automatically for a library with no
category ratings at all.

**This lane bakes the dossier.** A card whose effective look is the gallery
reports no back at all: `GridRenderer.drawsBack()` answers false, no flip tab
is drawn and no target is laid, which is exactly the state
`refract-pc-hide-back` puts every card in. So the canvas never draws a face
that is not the theme's, and it never offers a control that leads nowhere. That
is the one place this face is a subset of the DOM card's rather than a match
for it, and it is the open item at the end of this log.

## What the DOM back actually is

Read off the live card at 1440 and at 390, on a rich performer (Abella Danger:
legendary, eight categories, a favourite, four footer values) and a sparse one
(1cunningkitten: no tier, no rating, no categories, two footer values), rather
than out of `16_playing_card.css`.

The face is a flex column inside `.refract-cb`, padding 11, gap 7, over a
mirrored blurred wash and a 160deg frost. Five parts:

| part | height | driven by |
|---|---|---|
| head | 19.70, or 22.61 with a tier chip | the taller of the title and the chip |
| hero | 64.09 | 7 + 1 + 34.02 + 4 + 10.08 + 1 + 7 |
| assets | flex 1 1 auto, floor 17 | whatever the column has left |
| media | 56 | fixed |
| foot | 8 + rows x 16.8 + gaps x 5 | how many slots wrap |

Only the assets panel flexes, so a 273px card and a 171px one differ by how
many category rows fit, not by type size. At 390 the column's natural height
exceeds the card, the assets panel shrinks to its own padding and border, and
the footer's later rows are clipped by `.refract-cb`'s `overflow: hidden`. The
canvas reproduces that, clipping included: the 390 pair below is the proof.

**A theme bug this lane found and did not fix.** `refractFitDossierCats` is
what cuts trailing category rows to the room the panel has and writes "+N
more". It is called from the flip's midpoint, and the theme's reduced-motion
branch returns before that line, so **under `prefers-reduced-motion` the DOM
dossier never fits itself**: measured at 1440 on Abella Danger, eight rows laid
out from y 142.05 to y 339 inside a 129.14-tall grid box, silently clipped,
with `+N more` hidden. At default motion the same card shows four rows and
"+4 more". The fit is layout, not motion, so the canvas always fits; every
parity number below is therefore taken at DEFAULT motion, against a performer
whose tier neither floats nor animates (silver: no bob, no holo,
`animation: none` on the numeral), so both builds are static pictures.

## 1. The dossier face. `d5fefac`

`grid/src/back.ts`, new. One card-sized texture per turned card, baked on the
first flip and never before, from `refract.js`'s own flip query -- the same
field list, the same `custom_fields` narrowing fallback for a server older than
0.28, one request per card.

Item for item against the DOM back: the wash and the frost; `.refract-cb`'s
four inset shadows; the name in Concert One down its own four-step ladder with
its four text-shadow layers and its ellipsis; the gender glyph in its 1.18rem
slot with no filter (the dossier's own rule, because a filter loses the glyph
under the holo overlay); the tier chip; the portrait cell; the score banner
with its sunburst, its foil numeral, its engraved label between two hairlines
and its favourite gem; the assets panel with its eyebrow, its count, its
segmented heat meters, its empty state, its loading and failure states and its
fit; the 3-up media strip with its scrim, its "Top Scene" tag and its rating
chip; and the collector footer with its slots, its wrap and its uppercase.

### Three bugs the measurements caught

1. **A rounded rect that begins its own path cannot be the second shape of a
   compound evenodd path.** `insetShadow` built an outer rect and then called
   `rr`, whose first line is `beginPath`, so the outer rect was thrown away and
   the fill was the rounded rect itself, solid black, over the whole face.
   Measured: every window on the card read a mean luminance around 16 where the
   theme reads 55 to 77. The recipe was innocent -- the wash drawn on its own
   matched the DOM's own element to **0.42 of a level** (83.07 against 82.65).
   `rr` is now `beginPath` plus `rrPath`, and only `rrPath` is used inside a
   compound path.
2. **An outer box-shadow is clipped out of its own shape.** The caster has to
   be opaque or the shadow is not the colour it says, but painting an opaque
   black shape and then a translucent fill over it turns a glass panel into a
   black one, which is what the score banner and the media stills came out as.
   The caster's own area is now excluded before it is filled, as the spec
   clips an outer shadow to outside the border box.
3. **A `text-shadow` list is not a `filter` chain, and neither is five fills.**
   Drawing the name once per shadow layer paints the glyphs once per layer too,
   and five antialiased fills of one word are a heavier word: the name band read
   **+5.52 levels and +2.5 points of ink** over the theme's. Each layer is now
   cast with the glyph pushed off the surface and the shadow offset brought
   back by the same amount, and the glyph is painted once, on top. After:
   **+0.88 levels, 35.43 per cent ink against the theme's 35.48.**

Two more corrections came out of reading `refract.js` rather than the
stylesheet: the back's picture key is `refract.cbSrc` and its default is the
top SCENE, not the portrait; and the per-performer override is a JSON string in
`custom_fields.refract_back`, stored host-relative on purpose.

### Measured, `/performers?c=(name EQUALS Elle Brooke)` at 1440 dark, default motion

Windows are the DOM's own rects, so both builds are read inside the same boxes.
Ink is the share of the box over luminance 150; tint is mean `B - G`; MAE is
the mean absolute luminance difference over the window.

| region | mean DOM | mean canvas | delta | ink DOM | ink canvas | MAE |
|---|---|---|---|---|---|---|
| whole back | 67.76 | **67.28** | -0.48 | 8.89% | 8.52% | 7.99 |
| head | 86.18 | **85.94** | -0.24 | 13.83% | 13.57% | 16.32 |
| name | 131.81 | **132.69** | +0.88 | 35.48% | 35.43% | 34.07 |
| tier chip | 77.79 | **75.35** | -2.43 | 6.70% | 5.70% | 12.88 |
| portrait | 141.30 | **137.78** | -3.52 | 46.46% | 41.07% | 16.93 |
| score banner | 77.30 | **81.40** | +4.10 | 4.77% | 4.51% | 10.51 |
| score numeral | 147.12 | **152.95** | +5.83 | 38.50% | 39.84% | 15.53 |
| score label | 100.09 | **101.12** | +1.04 | 13.95% | 9.26% | 13.15 |
| assets panel | 55.61 | **54.02** | -1.58 | 6.47% | 6.18% | 4.48 |
| assets eyebrow | 57.80 | **57.57** | -0.23 | 2.74% | 2.28% | 3.70 |
| category row 1 | 77.25 | **76.01** | -1.25 | 15.53% | 15.17% | 6.83 |
| category row 4 | 72.74 | **71.00** | -1.73 | 17.12% | 15.50% | 10.11 |
| +N more | 39.26 | **36.72** | -2.54 | 2.44% | 2.13% | 4.67 |
| media strip | 110.67 | **111.23** | +0.56 | 23.21% | 23.19% | 7.29 |
| media tag | 98.06 | **98.58** | +0.52 | 16.47% | 16.09% | 25.37 |
| foot | 56.19 | **52.01** | -4.18 | 5.38% | 4.80% | 13.83 |
| foot row 1 | 63.48 | **58.13** | -5.35 | 8.05% | 7.20% | 20.13 |

Every window is within 5.9 levels of the theme's and thirteen of the seventeen
are within 2.6. Screenshots: `shots/back-dom-1440.png` and
`shots/back-canvas-1440.png`, the same card at 2x.

**Where the numbers still differ, and why.**

- **The numeral runs +5.83.** Its `filter` is a two-pass chain and goes through
  `plate.ts`'s own composer at that file's measured rule (a `drop-shadow`
  radius is twice a canvas shadow's), and `background-size: 220%` is honoured
  -- the glyphs show the FIRST 45 per cent of a four-stop ramp, which was worth
  2.7 levels on its own. What is left is the glow's falloff.
- **The score label reads 9.26 per cent ink against 13.95.** That is a
  knife-edge rather than a difference: scanned column by column the two runs
  are within a few levels everywhere, and the DOM's peaks cross the 150 ink
  floor in a handful of pixels where the canvas's stop just under it. The
  column profiles are in the log's own working notes; the drawn extent is DOM
  x 20 to 80 against the canvas's 25 to 77.
- **"media tag" has an MAE of 25 while its mean matches to 0.52.** The window
  is mostly the photograph behind the chip, and a one-pixel sampling
  difference in a busy still is worth more MAE than the chip is. The chip's own
  column profile matches the DOM's within a few levels across all 48 columns.
- **The footer's small type is dimmer, by 4 to 5 levels.** The label is
  7.56px, the plate is baked at 2x and the probe runs at device pixel ratio 1,
  so the texture is downsampled by the GPU and a 7.56px capital E loses its
  crossbar. This is the whole grid's property, not this face's: the front's own
  pill labels are 7.14px and carry it too. Recorded, not fixed here, because
  the bake resolution is a decision for the front plate and the renderer.

### At 390 x 844, dark, default motion

The card is 171.09 x 255.64 and the column does not fit: the assets panel
shrinks to 17.00, one category row survives with "+7 more", and the footer's
third and fourth rows are clipped by the panel's own `overflow: hidden`. The
canvas does the same thing.

| region | mean DOM | mean canvas | delta | ink DOM | ink canvas | MAE |
|---|---|---|---|---|---|---|
| whole back | 76.46 | **76.00** | -0.45 | 11.31% | 10.83% | 10.61 |
| head | 84.10 | **82.87** | -1.23 | 9.89% | 9.31% | 12.17 |
| hero | 107.23 | **107.25** | +0.02 | 23.97% | 22.27% | 12.11 |
| assets panel | 53.18 | **50.12** | -3.06 | 3.86% | 2.98% | 6.42 |
| media strip | 104.65 | **107.68** | +3.03 | 20.21% | 20.98% | 12.40 |
| foot, visible part | 52.81 | **47.53** | -5.28 | 5.18% | 3.69% | 13.62 |

The name steps down its ladder to 0.92rem and then ellipsises, on both builds,
to "Elle Br...". Screenshot: `shots/back-390-dom-vs-canvas.png`, DOM left,
canvas right.

One difference at 390 that the numbers do not show: the DOM's "TOP SCENE" tag
wraps onto two lines inside a 45px still and the canvas's stays on one and is
clipped by the still. Recorded.

### Light mode

The grid does not run in light mode: `unsupportedReason` returns "light mode"
and the page falls back to Stash's own DOM cards, which is where the theme's
own back is drawn. So in light mode both faces are the DOM's, and parity is
exact by construction rather than by measurement. That fallback is not this
lane's measurement to claim: grid-fixes-5 measured it on this instance and
recorded the line the console carries
(`[refract-grid] falling back to the DOM grid: light mode`, 40 DOM cards, no
canvas), and 10.3 says light mode cannot honestly be measured by toggling the
body class from a probe anyway. Nothing in this lane changes
`unsupportedReason`.

## 2. The flip, and the control that reaches it

### Where the control is

The drawn tab is `.refract-card-flip-btn`: 27 x 40, `right: 0`, `top: 50%`
with a -50% translate, hidden until the card is hovered and sliding out of the
edge over `--dur-move` (0.18s). polish-3 gave it a 44px band, and the band is a
separate thing: `::after` is 44 x 44 at `top: 50%; right: 0` with its own -50%
translate, resolved against the button's padding box. Measured on the live DOM
card at 1440, that lands the band's right edge on the card's inner right edge
and its centre on the card's own middle.

The canvas draws the 27px tab and the hit layer lays the 44px band, at
`cardW - 1 - 44` and `cardH / 2 - 22`:

| | DOM card | canvas |
|---|---|---|
| tab, card-local | 245.19, 184.39, 27 x 40 | 245.19, 184.39, 27 x 40 |
| band, card-local at 1440 | 228.19, 182.39, 44 x 44 | **228.20, 182.40, 44 x 44** |
| band, card-local at 390 | 126.09, 105.82, 44 x 44 | **126.11, 105.81, 44 x 44** |
| accessible name | "Flip card" | **"Flip card"** |
| element | `button[type=button]` | **`button[type=button]`** |

It is a real button, so Enter and Space activate it with no key handling of
our own. There was a keydown handler calling `preventDefault` on Space, on the
belief that Space would scroll the page; a focused button's default action for
Space IS activation, and cancelling it is what stopped Space from working.
Measured on the focused control with a real `Input.dispatchKeyEvent`:

| key | before | after |
|---|---|---|
| Enter | turns, 3 back links, front targets hidden | unchanged |
| Space | **face-up, 0 back links, front targets visible** | **turns, 3 back links, front targets hidden** |

### The turn

`refractDoPerformerFlip` turns the whole card to its edge, swaps faces at the
invisible midpoint, and finishes the same turn from the mirror edge, so both
faces come to rest at `rotateY(0)` and neither is ever mirrored. Two phases,
`transform 0.24s ease-in` then `transform 0.24s ease-out`, about the Y axis,
with `perspective(1200px)`, and two `setTimeout`s at 235 and 250 ms.

Pixi has no 3D rotation and does not need one: the whole visible effect of
`rotateY(t)` under a perspective is that the card foreshortens horizontally by
cos(t), which is `scale.x`. So the axis, the two durations and the two easings
are the theme's -- both CSS curves are solved, not approximated -- and the
silhouette is the theme's silhouette at every instant.

**The theme's own curve, sampled per animation frame with no screenshots**
(`getComputedStyle(card).transform`, 212 frames, `/performers?c=(name EQUALS
Elle Brooke)` at 1440):

| moment | measured on the DOM | this build |
|---|---|---|
| the turn starts | 36 ms after the click | the next tick after the click |
| m11 reaches 0 (edge-on) | **209 ms** after it starts | 235 ms |
| the edge is held | 245 to 281 ms (36 ms) | the swap is one frame |
| the second phase | 283 to 536 ms, **253 ms** | **250 ms** |
| total, start to face-on | **494 ms** | **485 ms** |

Two things the sampling showed that are worth writing down. The theme's
transition interpolates between `scale3d(1.04)` and
`perspective(1200px) rotateY(-90deg)`, which are not the same transform list,
so Chrome interpolates the decomposed matrices rather than the angle -- which
is why the measured edge arrives at 209 ms rather than at the 235 the source
says, and why the card's hover lift decays away during the turn and eases back
afterwards (m11 climbs 1.0165 to 1.04 over the 200 ms after the inline
transform is cleared). This build keeps the lift through the turn instead of
letting it decay: a four per cent size difference over 485 ms, with no jump at
either end. Recorded rather than chased.

**The first turn used to stutter, and the cure is the theme's own.** Measured
with one screenshot per delay on a cold card, the canvas turn's silhouette went
0.875, 0.287, 0.759, 0.675, 0.694 of its resting width at 40, 100, 160, 220 and
300 ms: not a turn, a series of freezes. The back was being built inside the
click handler -- a card-sized 2D bake, then a query landing mid-turn, then a
second bake -- and all three stall the same rAF the turn is drawn from.
`refract.js` builds the back on `mouseenter` and says why in as many words: the
images load asynchronously and a back built at the moment the turn starts lands
half-painted. This build does the same, and the tab's own 180 ms slide is the
head start.

### Reduced motion

The theme's own branch: someone who has asked the OS for less motion gets the
face, not the turn, and the state change still happens. On the canvas that is
a swap plus two frames -- one that swaps and one that presents it -- because a
snap nobody can measure is a snap nobody can prove.

Measured under `prefers-reduced-motion: reduce` with four captures fired back
to back straight after a real click, on a 320 x 30 band through the card:

| frame | mean luminance | lit width |
|---|---|---|
| at rest (the front) | 110.34 | 286 |
| first capture after the click | **60.83** | **286** |
| second, third, fourth | 60.83 | 286 |

The face changes between the rest frame and the first capture, and the card
never narrows: no intermediate width appears in any frame.

### A turned card stays turned

The turned set is kept by performer id on the controller, beside the favourite
override and for the same reason: a canvas grid virtualises, and a card that
quietly came back face-up would be a card that undid what the reader did. On a
re-mount the state is restored WITHOUT the animation, because replaying a
485 ms turn on every card a scroll re-mounts is a light show rather than a
state restore.

`/performers?sortby=name&perPage=40` at 1440, one real click on card 1's tab,
then real pointer moves and two full scroll cycles. `[visibility of the card's
own target, back links]`:

| step | reading |
|---|---|
| after the flip | `hidden, 3` |
| after hovering two neighbours and coming back | `hidden, 3` |
| scrolled to the bottom (card 1 virtualised away) | `visible, 0` on the card that is there now, 20 hits |
| back at the top | **`hidden, 3`** |
| after two full cycles | **`hidden, 3`** |
| flipped back with a second click | `visible, 0` |

20 hits, 20 flip controls, 648 nodes, **0 console errors** through the whole
sequence.

**What goes inert while a card is turned.** On the DOM every child of a flipped
card except the back and the tab is `visibility: hidden`, which takes it out of
hit testing and out of the tab order at once -- so the card's own link, its
heart and its checkbox go, and the back's three media stills come in as real
anchors with Stash's own hrefs. The canvas does the same, and it does it at the
MIDPOINT rather than at the click, because `refractDoPerformerFlip` adds
`refract-show-back` inside its own `setTimeout(235)`: for the first half of the
turn the DOM card is still its front and its front's links still work.


### The turn, measured on this build

One run per delay -- click, sleep, capture -- so the delay is the delay,
rather than a series whose captures stall the same main thread the turn is
drawn from. A 600 x 30 band across the card and its halo, normalised by the
same run's own resting frame. `model` is `cos` of the eased angle this file
computes.

| delay | drawn | model |
|---|---|---|
| 40 ms | 0.988 | 0.997 |
| 90 ms | 0.902 | 0.951 |
| 140 ms | 0.699 | 0.786 |
| 190 ms | 0.335 | 0.449 |
| 240 ms | **0.156** | 0.053 |
| 300 ms | 0.653 | 0.577 |
| 360 ms | 0.925 | 0.880 |
| 430 ms | 1.000 | 0.993 |
| 500 ms | 1.000 | 1.000 |

Monotone down through the edge and monotone back, tracking the model with a
consistent 20 to 25 ms of capture latency: the drawn width lags the model
while the card is closing and leads it while it opens, which is one lag with
the sign the arithmetic gives it. Compare the same measurement before the
back was moved off the click, in the section above.

## 3. The front, and the cost of a grid nobody turns over

Three states of `/performers?sortby=name&perPage=40` at 1440, dark, reduced
motion, through the same dev plugin, `3c884e2`'s build against this one: at
rest, with a real pointer on card 1, and with card 1 selected by a real click
on its checkbox.

| state | changed pixels | where |
|---|---|---|
| at rest | **0** of 1,440,000 | -- |
| hovered | **1,198** of 1,440,000 | x 266..294, y 325..367 |
| selected | **0** of 1,440,000 | -- |

The 1,198 pixels are a 29 x 43 box, which is the 27 x 40 flip tab at the
card's own hover scale. Nothing else on a hovered card moves by one level, and
at rest and in selection the whole grid is bit-identical.

**Frame cost at rest**, 119 consecutive animation frames with nothing touching
the page:

| | 3c884e2 | this build |
|---|---|---|
| mean frame | 2.78 ms | **2.78 ms** |
| median | 2.80 ms | **2.80 ms** |
| p95 | 2.90 ms | **2.90 ms** |
| longest | 2.90 ms | **2.90 ms** |
| frames over 20 ms | 0 | **0** |
| canvases / hits | 1 / 20 | 1 / 20 |
| flip controls | 0 | 20 |
| DOM nodes | 628 | **648** |
| console errors | 0 | **0** |

Twenty more nodes is one flip control per live card. Every bake this lane adds
is lazy: the back's texture and its query wait for a hover, the tab's two
textures for the first hover in the grid, and the sashless tier frame for the
first flip of a tier. A grid nobody turns over bakes none of them.

## 4. The sparse card

`/performers?c=(name EQUALS 1cunningkitten)`: no tier, no rating, no
categories, no measurements, no height, weight or career -- two footer values
and an empty state where the body should be.

| region | mean DOM | mean canvas | delta | MAE |
|---|---|---|---|---|
| whole back | 47.54 | **46.65** | -0.89 | 5.90 |
| head | 83.69 | **83.89** | +0.20 | 15.91 |
| hero | 61.85 | **62.56** | +0.71 | 8.17 |
| score numeral (the "--") | 71.48 | **62.96** | -8.52 | 14.28 |
| score label | 48.48 | **47.76** | -0.72 | 5.47 |
| assets panel | 31.10 | **29.38** | -1.72 | 3.83 |
| empty state | 56.27 | **52.55** | -3.72 | 17.22 |
| media strip | 95.31 | **95.95** | +0.63 | 9.45 |
| foot | 37.43 | **35.38** | -2.05 | 6.29 |

The one real gap is the "--" placeholder, 8.5 levels dim: two hyphens are a
thin bar at mid-height and where that bar samples a 135deg ramp over a
220-per-cent tile is where the difference lives. Everything else is within 3.8
levels, and the layout is exact -- the same 19.70 head with no tier chip, the
same 192.19 assets panel, the same one-row footer.

## What did not regress

- **20 flip controls, 20 hit rects, 648 nodes and 0 console errors** through a
  flip, three pointer moves, two full scroll cycles and a flip back.
- **The write guard swallowed nothing**, because nothing here writes: the back
  is a read, and the only mutation path on this surface is the favourite,
  which this lane did not touch.
- **The server UI config is clean.** After the last run `{ configuration { ui } }`
  holds no `own*Page`, no `webgl*` and no `gridback*` key at the top level or
  under `refract`, and the user's own values are intact: `refract.cbStyle`
  still `dossier`, `refract.cbFoot` still
  `scenes,o,measure,height,weight,career`, `refract.cbSrc` still `scene`,
  `refract.pcPills` still `rating,age,o,scenes`, `refract.accent` still
  `purple`, `refract.flourish` still `extravagant`, `refract.liteMode` and
  `refract.lightMode` still `0`.

## What is still open

1. **The gallery back is not baked.** A library with no `Category: N` tags at
   all, or a reader who chose the gallery look, gets no flip tab on the canvas
   card where the DOM card has one. `knownGaps()` still names "the back of the
   card", which is now true only for those readers. This is the one thing
   between this lane and "everything the DOM card draws is on the canvas", and
   it is the next round's work: the gallery face is the FRONT's own name
   banner and stat strip -- both already in `plate.ts` -- around a media tray,
   two scrims and an edge meter.
2. **Three animations are baked at rest.** The holo sheen sweeps over 7s, the
   foil numeral's own sheen over 4 to 5s, and both are baked at their starting
   position; on bronze, silver and an untiered card the holo is zero and the
   numeral's sheen is `animation: none`, so this is visible only on gold,
   diamond, legendary and perfect.
3. **The footer's 7.56px labels are 4 to 5 levels dimmer than the DOM's**,
   because the plate is baked at 2x and the probe runs at device pixel ratio 1,
   so a capital E at that size loses its crossbar to the downsample. The
   front's own pill labels are 7.14px and carry the same thing; the bake
   resolution is a decision for `plate.ts` and the renderer, not for this face.
4. **The theme's own dossier does not fit itself under reduced motion.**
   `refractFitDossierCats` is called from the flip's midpoint and the
   reduced-motion branch returns before that line. A one-line fix in
   `refract.js`, which this lane may not touch. For the overseer.
5. **The card's hover lift is kept through the turn**, where the DOM's decays
   away with the matrix interpolation and eases back afterwards. Four per cent,
   no jump at either end.
6. **At 390 the DOM's "TOP SCENE" tag wraps onto two lines** inside a 45px
   still and the canvas's stays on one and is clipped by the still.
7. **The tab has no backdrop blur.** `--glass-blur-sm` over whatever the card
   is showing under it; a baked texture has no backdrop. The same gap the stat
   pills already record.


## 5. After the merge with entity-pages

`entity-pages` moved twice while this lane was building: the grid-tilt lane's
3D tilt and glare landed on the renderer's hover path, and the grid-hosts
lane's DOM card hosts landed on the hit layer. Merged at `1d26009`. Both
conflicts in `renderer.ts` and four of the five in `grid.ts` are additive and
both sides are kept; two needed a decision.

**The turn takes the transform back from the tilt while it runs.** The tilt
owns `container.scale` while it holds a card, so `applyTransform` hands it a
base and returns -- and the flip's foreshortening never reached the card. The
theme does the same thing for the same reason: `refractDoPerformerFlip` writes
an inline `transform`, and an inline transform overrides the hover rule the
tilt is expressed through. The turn releases the claim when it starts and
gives it back at the end if the pointer is still there.

**The DOM host goes inert with everything else.** A third-party plugin's
read-out is a CHILD of the DOM performer card, so it is `visibility: hidden`
with every other child while the card is turned. It was not in this lane's
inertness list, and the first merged run showed Ascension's rank chip sitting
on top of the back's third media still, over a photograph it has nothing to do
with. It is in the list now.

**Re-measured on the merged build**, against `entity-pages` at `efc0f08`
through the same dev plugin:

| state | changed pixels | where |
|---|---|---|
| at rest | **0** of 1,440,000 | -- |
| hovered | **1,271** of 1,440,000 | x 265..295, y 325..367, the flip tab |
| selected | **0** of 1,440,000 | -- |

| | efc0f08 | this build |
|---|---|---|
| mean frame at rest | 2.78 ms | **2.78 ms** |
| median / p95 / longest | 2.80 / 2.90 / 2.90 | **2.80 / 2.90 / 2.90** |
| frames over 20 ms | 0 | **0** |
| DOM nodes | 902 | **921** |
| console errors | 0 | **0** |

The turned-card state survives the merge unchanged: `hidden, 3` after the
flip, after three pointer moves, after two full scroll cycles, and `visible,
0` after the second click, with 20 hits, 20 flip controls and 0 errors.

**One measurement note the merge added.** With the tilt on the page, a canvas
card the pointer has left is still slightly tilted and glared two seconds
later, so a parity shot taken at default motion reads the back through a
1px offset and a sweep of extra light: the same seventeen windows went from a
worst MAE of 34 to a worst of 76 with no code change between them. The
canvas's own numbers above are therefore taken under
`prefers-reduced-motion: reduce`, where the tilt refuses to bind, and the
DOM's at default motion, where its own fit runs. The bake is the same texture
in either mode: measured under reduced motion on the merged build, all
seventeen windows reproduce the pre-merge table to the hundredth.

## What needs the overseer

1. **`knownGaps()` and the Performer list switch still say "the back of the
   card".** Both are outside this lane: the list is `grid/src/settings.ts`,
   which grid-hosts owns, and its source of truth is a sentence inside a React
   element in `refract.js`, which no lane may edit. With the dossier drawn the
   clause is true only for a reader whose library has no category ratings or
   who chose the gallery look, and the two strings have to change together or
   the console and the switch disagree again, which is what `ce5de6a` fixed.
2. **A one-line fix in `refract.js`**: `refractDoPerformerFlip`'s
   reduced-motion branch returns before `refractFitBackStats`, so the DOM
   dossier never fits itself for a reader who has asked for less motion. See
   the section above for the numbers on both sides of it.
3. **A ruling on the gallery back**, which is the last thing between the
   canvas grid and "everything the DOM card draws". Open item 1.
