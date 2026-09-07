# entitygrids-fixes-3 build log

Round 3's findings on the WebGL studio, tag, group, gallery and image grids
(`docs/briefs/review3-entitygrids/REVIEW.md`), R1 to R6. Branch
`entitygrids-fixes-3`, worktree
`C:\Users\ethork\Projects\stash-refract-entitygridsfix3`, based on
`entity-pages` at `cf5381b`, which carries the review's own merge. Only
`grid-entities/` changed, plus this log and the ledger rows the findings
name. `layout.ts` is shared with `grid` and `grid-scenes` and was not
touched; neither was `css/`.

## Environment

- **Two dev plugins**, the rig entitygrids-fixes-2 wrote down.
  `refract-zz-eg3-dev` holds the JS: its id sorts AFTER `refract`, so Stash
  loads it first in descending id order and its `patch.instead` wins.
  `aa-eg3-css-dev` holds the CSS: its id sorts BEFORE `refract`, so it loads
  last and wins ties. The theme's own deploy directory was never written.
  Both dev plugins were removed at the end of the lane.
- **A hand-over is invisible without proof**, so every run carried
  `pre-first-wins.js`, which keeps the FIRST registration of each of the five
  patch points and drops every later one. Every run reported **dropped 5,
  kept 5**, one per point, so the copy under every number below is this
  lane's.
- Probe port **9257**, `PROBE_LANE=entitygrids-fixes-3`, a copy of the
  CURRENT `tools/measure/probe.js` and `stamped.sh` with 9223 changed to 9257
  and nothing else. The shared copy was taken fresh rather than inherited
  from the fixes-2 scratch, whose `probe.js` predates `PROBE_RESIZE`,
  `PROBE_HOVER`, `PROBE_DRAG`, `PROBE_KEYS`, `PROBE_KEYBOARD` and
  `PROBE_AX_SEL` and carries that lane's private `PROBE_ACTIONS` instead.
  No private probe feature was written.
- Prescripts in order: `pre-first-wins.js`, `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js`, `pre-clear.js`, then exactly one seed
  (`pre-webglEntityGrids-on.js` or `-off.js`). Light runs additionally carry
  `entity/pre-light.js`, lite runs `pre-lite.js`, and two runs carried one
  prescript of this lane's own, `pre-hov-neutral.js` and `pre-hov-accent.js`,
  which split `.grid-card:hover`'s box-shadow list in two so each half could
  be read on its own. Every prescript ends with a semicolon.
- One server: the user's library behind the auth proxy on **:9998**, read
  only, the guard on every run. Nothing on the clean fixture was needed this
  round.
- **Before and after both measured on the live instance.** The before
  numbers are not quoted from the review: the committed dist at `cf5381b`
  was pushed back into the dev plugin, measured, and this lane's build pushed
  again, for the overlay, the count row, the rim, the hover glow and the page
  height.
- `{ configuration { ui } }` after the runs: **52** refract keys, no `own*`
  key and no `webgl*` key. `lightMode`, `liteMode` and `accent`, which review
  round 3 recorded as newly present, are absent again; every run of this lane
  swallowed `configureUISetting` over both transports, so this is recorded
  rather than explained.
- Nothing was written. The only body the guard caught on any run is
  stash-tv's own `ConfigurePlugin`. No studio, tag, group, gallery or image
  was written.

## R1. The studio overlay's ink. `33a7d97`

`04_filters.css` was rescoped by theme-polish-2 from `.scene-card` to
`.grid-card`, which is all three of Stash's `StudioOverlay` call sites, so
the DOM's overlay now measures `rgb(255, 255, 255)` with
`0 0 2px / 0 0 4px / 0 1px 3px / 0 0 10px` of black in **both** modes.
`plate.ts` still filled with `theme.captionLink` under Stash's single
`0 0 3px`, so in light on a dark cover it painted a black label with no halo
to stand on.

**Two things about drawing the theme's rule are not the obvious ones**, and
both were measured rather than reasoned:

- `text-shadow`'s four layers are four independent casts from the ORIGINAL
  glyph, not a chain feeding the previous layer's output, which is the
  opposite of what the rating banner's `drop-shadow` chain needed. Four
  passes of fill-with-shadow reproduce that exactly, painted back to front
  because CSS lists the topmost first.
- `.studio-overlay`'s `opacity: 0.75` is a GROUP alpha over the whole
  composite. Four passes at `globalAlpha = 0.75` stack to
  1 - (0.265)(0.29)(0.325)(0.475) = **0.988** of black at the glyph core
  where the group form is 0.75, so the halo would come out a third heavier
  than the theme's. The passes go into their own bitmap and that bitmap is
  composited once. The scratch is sized and placed on whole device pixels
  with the text moved by the remainder, so the blit back is 1:1 and not a
  resample of a 900-weight glyph.

Sixteen covers, `/studios/1026/images` and `/studios/1026/galleries` at
1440, in both modes, read from the run's own screenshot over the DOM's own
glyph box. Mean grey, and the 95th-to-5th luminance spread as a contrast
ratio (theme-polish-2's metric):

| cover | canvas before | canvas after | DOM |
|---|---|---|---|
| images dark 0 | 80.86 / 7.07 | **84.17 / 11.37** | 84.91 / 11.15 |
| images dark 1 | 207.26 / 2.04 | **185.87 / 5.14** | 187.36 / 4.84 |
| images dark 2 | 143.65 / 2.73 | **134.17 / 7.24** | 135.49 / 7.25 |
| images dark 3 | 154.68 / 4.34 | **143.70 / 9.39** | 144.88 / 8.32 |
| images light 0 | 37.01 / **1.59** | **84.88 / 11.49** | 85.87 / 11.15 |
| images light 1 | 175.85 / 10.83 | **194.86 / 5.18** | 196.74 / 4.83 |
| images light 2 | 109.17 / 5.77 | **141.16 / 7.47** | 142.96 / 7.62 |
| images light 3 | 112.67 / 8.48 | **144.11 / 9.31** | 145.26 / 8.32 |
| galleries dark, four | 15.19 / 10.62 / 11.29 / 10.19 | **15.75 / 13.90 / 15.11 / 13.74** | 15.51 / 13.29 / 15.05 / 13.82 |
| galleries light, four | 13.08 / 15.24 / 10.99 / 11.42 | **5.92 / 14.35 / 6.25 / 7.65** | 5.16 / 14.32 / 5.78 / 7.11 |

The canvas's spread floor moves **1.59 to 5.14** against the DOM's 4.83, and
it is at or above the DOM's on every one of the sixteen. Dark and light now
read the same picture the same way: image cover 0 was 80.86 dark and 37.01
light and is 84.17 and 84.88, against the DOM's 84.91 and 85.87.

At **390** on `/studios/1026/images`, four covers in each mode: canvas
83.93 / 11.26, 115.66 / 14.50, 173.93 / 6.88 and 163.36 / 7.75 in dark, and
84.55 / 11.26, 116.07 / 14.73, 174.57 / 6.79 and 163.64 / 7.73 in light,
against the DOM's 85.27 / 11.15, 115.28 / 14.27, 176.09 / 5.88 and
166.23 / 6.41. Within 2.9 grey levels and above the DOM's spread on all
eight.

`shots/sbs-overlay-light.png` and `shots/sbs-overlay-dark.png`: before,
after, DOM at 10x.

The LOGO form is still a documented gap, unchanged: every studio attached to
a gallery or an image on this library carries a `?default=true` image, so
only the name form exists to compare.

## R2. The O counter on a studio card. `33a7d97`

`08_misc_mid.css:2128` takes the pill off `.count-button.increment-only` on
studio, group, movie, performer and scene cards, and the result is not the
pill minus its skin and not the plain chip either. Measured on a studio card
at 1440, every number:

```
outer      136.84 .. 225.39   88.55 wide   (the group keeps the pill's 0 10px)
icon half  146.84 .. 181.84   35 = 10.5 + 14 + 10.5
gap                           4.19 = --gap-xs
value half 186.03 .. 215.39   29.36 = 10.5 + 8.36 + 10.5
svg        157.34, 389.02     14 x 14, centred in a 24px row
```

so `font-size: 1rem`, `font-weight: 600` and `padding: 0.375rem 0.75rem` on
each half, with the icon forced to `1em`. `plate.ts` drew a bare glyph and
number, 23.88 wide, in `theme.text`, and because the row is centred that
64px shortfall displaced every mark in it.

`/studios?q=vixen`, 1440:

| | canvas before | canvas after | DOM |
|---|---|---|---|
| O chip box, card 0 | 23.88 x 24 at (169.36, 384.03) | **88.53 x 24 at (137.03, 384.03)** | 88.55 x 24 at (136.84, 384.02) |
| count row extent, card 0 | 113.95 to 193.23 | **81.61 to 225.56** | 81.84 to 225.39 |
| count row extent, card 2 | 667.03 to 772.95 | **634.69 to 805.28** | 635.00 to 805.00 |
| row mean abs diff, dark card 0 | 10.02 | **2.52** | |
| row mean abs diff, light card 0 | 11.05 | **3.04** | |
| row mean abs diff, dark card 2 | 13.28 | **3.21** | |
| row mean abs diff, light card 2 | 15.32 | **4.02** | |
| O chip box mean grey, dark | 61.31 | **37.92** | 38.03 |
| O chip box mean grey, light | 220.85 | **245.40** | 245.39 |
| O chip ink, dark | brightest rgb(237,237,237) | **rgb(192,132,252)** | rgb(192,132,252) |
| O chip ink, light | darkest rgb(31,31,31) | **rgb(168,85,247)** | rgb(168,85,247) |

`shots/sbs-ocount.png` and `shots/sbs-ocount-light.png`: before, after, DOM
at 6x.

**The ink is `--accent-bright` and not the count row's own `countInk`**,
which is a divergence from the review's suggested remedy and is what the
theme draws. Read off the live card in both modes: the two plain chips
beside it resolve to a darkest pixel of rgb(81,28,129) in light, which is
`--accent-ink`, and the O chip is rgb(168,85,247), which is
`--accent-bright`. The two are not the same colour in the DOM and the canvas
now says so. **That leaves a theme question on the ledger and not a canvas
one**: `--accent-bright` on the light card measures 3.92:1 against its 254
ground, under the 4.5 a count owes as the sole carrier of its information,
which is the reading 3.1 rule 5 warns about and the fault F2(b) closed on
the chips either side of it. It lives in `08_misc_mid.css`, not in this
lane's files.

**The dead gallery half is gone.** `pill: kind === 'gallery' || kind ===
'image'` could never be true for a gallery: Stash's `GalleryCard` renders no
`OCounterButton` at all in v0.31.1, only a `PopoverCountButton`, so `pushO`
is never reached for a gallery. Verified against
`git show v0.31.1:ui/v2.5/src/components/Galleries/GalleryCard.tsx`. The
field is a `shape` of `pill` or `strip` now, and image is the one card here
that keeps the pill.

The image card's pill is unchanged, which was the check that the new shape
did not disturb the old one: `/images?perPage=250` at 1440, O chip
**41 x 24 at (119.23, 398.44)** against the DOM's 41 x 24 at
(119.13, 398.41), gallery chip at 167.25 against 167.13.

## The count row wraps. `d989c76`

Found by R2's own fix rather than by the review, and the pre-existing half is
bigger than the half R2 caused.

`.card-popovers` is `display: flex; flex-wrap: wrap; justify-content: center;
gap: 0.5rem`. A phone card is 171.11 wide with a 129.11 inner box, and a
studio card carrying a scene count, a performer count and an O counter needs
144.55 of it, so Stash puts the two plain chips on one line and the O counter
on a second and the card grows by a line and a gap. This bundle laid every
chip on one line whatever the box. That was invisible while the O counter was
drawn 65px too narrow (79.29 fits in 129.11) and became a row running 15px
past the card's right edge the moment it was drawn at its real width.

The row breaks greedily now and nothing shrinks, because the live chip
measures 88.55 at 390 as well as at 1440. The height model and the hit layer
walk the same break as the baker, so a target cannot land off its mark.

| `/studios?q=vixen`, 390, dark | canvas before | canvas after | DOM |
|---|---|---|---|
| card heights, rows 1 to 3 | 287.89 / 300.02 / 316.11 | **302.80 / 331.02 / 316.11** | 302.78 / 331 / 316.09 |
| the wrapped row, card 0 | one line, 41.39 to 185.33 | **(81.73, 321.48), (109.44, 321.48), (61.67, 352.48)** | (81.44, 321.47), (109.44, 321.47), (61.17, 352.47) |

Whole-page height, both builds walked one viewport at a time to the foot so
every lazy image lands: `/studios?perPage=250` at 390 **37588 before, 38287
after, against the DOM's 38284**. At 1440 nothing wraps and nothing moved:
15040 before and after, against the DOM's 15039.

`shots/sbs-row390.png`: the DOM card and the canvas card at 390, 4x.

## R3. The right rim's half-pixel smear. `33a7d97`

`makeCanvas` rounds a bitmap to whole DEVICE pixels, because a canvas has
integer dimensions: a 273.19-wide card padded twice by 34 is 341.19 CSS,
which is 682.38 device pixels and becomes 682. The sprite was then set to
341.19 CSS wide, so the texture was stretched by 682.38/682 across its whole
width: nothing at the left edge, where the stretch has travelled no distance,
and **0.17px at the right**, where it has travelled 307. That is the
asymmetry the review measured, exactly, a left edge identical to the DOM's
and a right rim displaced outward and split over two columns.

The sprite takes the texture's own extent now, so the mapping is an exact 2:1
again, and the card's border box inside the bitmap is snapped to whole device
pixels the way Chrome snaps its own when it paints a border.

`/studios?perPage=250` at 1440 light, column means over y = 200 to 400:

| | canvas before | canvas after | DOM |
|---|---|---|---|
| card 1 right rim, x=289 | 230.88 | **222.85** | 222.26 |
| card 1, x=290 | 235.04 | **239.50** | 239.50 |
| card 2 right rim, x=572 | 237.00 | **222.97** | 222.38 |
| card 2, x=573 | 231.84 | **240.14** | 240.14 |
| card 1 left rim, x=17 | 225.45 | 225.45 | 225.45 |

`shots/sbs-rim.png` at 14x.

**What is left is not the frame bake's.** Cards 3 and 4 sit at 583.41 and
866.59, so their sprites land on a fractional screen pixel and the rim is
still spread over two columns: card 3's left edge reads 228.91 / 243.57 after
(229.50 / 242.69 before) against the DOM's 224.21 / 251.63, and card 4's
233.81 / 231.50 (234.40 / 230.03 before) against 237.43 / 223.79. Chrome
snaps a border box to the device grid and a texture at a fractional position
cannot; closing it would mean rounding each card's screen position, which is
the card's real x and not this file's to round, and the vertical half of it
would be per-frame work during scroll. On the ledger with these numbers.

## R4. The hover glow. `33a7d97`

**What was wrong was the bitmap, not the blur.** `bakeHoverFrame` made a
texture exactly the size of the card, so a shadow drawn into it had nowhere
to go: every pixel of glow fell outside the bitmap and was discarded. That is
why the gutter beside a hovered card read the resting 14 whatever the blur
was set to, and why fixes-2's attempt at correcting the blur's units measured
worse rather than better. The bake is padded by 108 now, which is the
furthest the widest layer reaches.

**Spread** is the other half and a canvas has none: a box-shadow with spread
S casts from the border box inflated by S, corners included, before the blur.
Each layer casts from its own inflated rounded rect with the radius grown by
the same S. Blur maps one for one, because CSS and canvas both define their
radius as twice the Gaussian's sigma. The layers are then cut back to outside
the border box, the same shadow-only composite the frame and the neon chain
use.

**And the order was the expensive part.** A box-shadow list paints back to
front, so `var(--shadow-2xl)`, written FIRST in the rule, lands on top of all
three accent layers. Drawing the accent half alone is eleven grey levels too
bright, not right. Measured on the live card with the list split in two by a
probe stylesheet, `/studios?perPage=250` 1440 dark, real pointer at
(150, 300), greys just outside the hovered card's right edge over
y = 250 to 350:

| x | 296 | 297 | 298 | 299 |
|---|---|---|---|---|
| DOM, accent layers only | 42.02 | 35.66 | 34.91 | 34.44 |
| DOM, `--shadow-2xl` only | 11.42 | 11.97 | 11.76 | 12.18 |
| DOM, all four | **30.84** | **26.48** | **26.17** | **25.78** |
| canvas before | 14.05 | 14.29 | 14.08 | 14.38 |
| canvas, accent layers only | 41.50 | 34.84 | 34.30 | 33.34 |
| canvas after, all four | **30.38** | **25.60** | **25.36** | **25.55** |

Within 0.9 grey levels on all four columns, from 12 to 16 out. Across card
2's own fill at x = 301 to 310 the canvas reads 34.4 to 36.1 against the
DOM's 35.2 to 36.9, where before it read 29.7 to 31.1 against the same 36.

Light, same points, on a 239.50 gutter: canvas **236.53 before, 192.06
after**, against the DOM's 197.39; at x = 297 to 299, 200.49 / 201.88 /
202.87 against 205.64 / 206.70 / 207.49. The residual 5 is the one thing this
cannot do, below.

`shots/sbs-hover.png`: before, after, DOM at 8x.

**`--shadow-2xl` is ADDED rather than swapped**, and that is the whole
residual. In the DOM it replaces the resting `--shadow-md`; here the frame is
one texture shared by every card in the grid, so the hover texture can only
lay the 2xl over the md. The cost is measured and small: at these columns
`--shadow-md` moves the gutter by 0.01 grey levels in dark (14.88 plain,
14.87 under a resting card's shadow), because a 0.25 black over a page
already at 14.9 has almost nothing left to take. In light it is the 5 levels
above. On the ledger.

P5, all three conditions, with a real pointer on the same card:

| condition | canvas |
|---|---|
| lite | no glow at all (14.05 / 14.29 / 14.08 / 14.38), which is `15_lite` stripping it |
| `prefers-reduced-motion` | glow drawn, no 1.04 lift, so it sits at the unscaled edge: 25.14 / 25.39 / 25.04 / 24.61 |
| `prefers-reduced-transparency` | unchanged from normal: 30.38 / 25.60 / 25.36 / 25.55 |

## R5. The count chips are in the tab order. `33a7d97`

A chip with no destination was a `<span>`, which no keyboard can reach, where
Stash's own is a `<button>` and a tab stop on every card. It is a
`<button type="button">` now, `tabIndex` 0, and it takes the house ring on
`:focus-visible` that `.refract-eg-count` already carried. It is a real
control rather than a decorated label: Enter or Space toggles the card while
a selection is running, exactly as a click does, which the span could not do.

`/studios?q=vixen` at 1440, six cards, `PROBE_KEYBOARD=1`:

| | canvas before | canvas after | DOM |
|---|---|---|---|
| reachable targets in the grid | 28 | **30** | 46 |
| the two labelled O chips | `<span>`, `tabIndex` -1, outside the order | `<button>`, `tabIndex` 0 | two `<button>`s |
| ring on the first stop | | `rgb(192, 132, 252) solid 2px` at 2px, `:focus-visible` true | the same |

Per card the canvas is hit, checkbox, one target per drawn chip, favourite;
the DOM is a header anchor, a title anchor, a favourite button, one anchor
per linked count and TWO buttons for the O counter. The counts differ because
the canvas collapses the header and title into one hit and the O counter into
one target, which is one target for one mark. Nothing is unreachable in
either build any more.

**The popover LISTS behind the counts are still not drawn**, and that half
stays on the ledger, unchanged.

## R6. Thumbnail sharpness, re-measured. `b4cb15a`

The row reads "0.79 to 0.94" and review round 3 could not reproduce the floor
with its own metric (mean gradient magnitude, worst reading 0.902). The row's
metric is the entitygrids-fixes lane's: **mean absolute first difference over
both axes** inside the picture box, canvas over DOM. With that metric the
floor reproduces, and the cover can be named.

Twenty-four covers, page one of `/tags`, `/images` and `/galleries` at 1440
dark, the picture box inset 4px so a rounded corner and the overlay's halo
are not the subject:

| list | readings | range |
|---|---|---|
| `/tags` | `/tags/381` **0.790**, `/tags/376` **0.795**, `/tags/354` 0.847, `/tags/379` 0.859, `/tags/380` 0.880 | **0.79 to 0.88** |
| `/galleries` | `/galleries/16489` 0.870, `/galleries/16490` 0.872, `/galleries/16484` 0.875, `/galleries/16487` 0.890, `/galleries/16488` 0.902, `/galleries/16491` 0.915, `/galleries/16486` 0.921 | 0.87 to 0.92 |
| `/images` | `/images/156201` 0.932, `/images/156203` 0.948, `/images/156205` 0.954, `/images/156206` 0.965, `/images/156202` and `/images/156204` 0.968, `/images/156208` 0.973, `/images/156207` **1.009** | 0.93 to 1.01 |

Five of the twenty-four read 1.000 to 1.001: `/tags/2519`, `/tags/377`,
`/tags/378` and `/galleries/17718` are flat generated or placeholder covers
with nothing for a resample to lose, and `/images/156207` is a small source
being upscaled.

So the range is **0.79 to 1.01** and the floor is the `/tags` covers, which
take the largest downscale of the three (a 217.19 x 130.31 box). The ledger
row is rewritten with the covers named.

## What did not regress

| `/studios?perPage=250` 1440, mean abs diff over row 1 | before | after |
|---|---|---|
| light | 1.59 | **1.53** |
| dark | (review round 3: 1.60) | **1.57** |
| `/images?perPage=250` dark | (review round 3: 5.24) | **5.17** |

- **Routes.** `/studios`, `/tags`, `/groups`, `/galleries` and `/images` at
  `perPage=250`, at 1440 and 390, canvas and DOM: one `.refract-eg-root`, one
  `.refract-eg-canvas` and zero DOM cards on every canvas run, **zero errors
  on all twenty runs**, no horizontal overflow on any of them.
- **Geometry.** The first six card rects against the DOM's agree within 0.1px
  on all ten route-and-width pairs, heights included, which is the check the
  wrap change had to pass.
- **Whole-page height**, settled: `/studios` 1440 canvas 15040 against the
  DOM's 15039; 390 canvas 38287 against 38284.
- **The image card's O pill**, the rating banners, the favourite, the
  checkbox and the selection frame are untouched and measure as they did.
- **Safety.** No studio, tag, group, gallery or image was written. The server
  config holds 52 refract keys with no `own*` and no `webgl*` among them.

## What is still open

1. **Thumbnail sharpness**, now stated as 0.79 to 1.01 with the covers named.
   Unchanged otherwise: the only thing that closes it is a Catmull-Rom
   resample at about 62ms per thumbnail.
2. **The count row's popover LISTS.** The chips are all keyboard-reachable
   now and carry their label; the list of names behind them is still not
   drawn on any canvas grid.
3. **The studio overlay's LOGO form** on gallery and image cards.
4. **The animated image preview** on image cards.
5. **A card whose screen x is a fraction still has a softer rim** than the
   DOM's snapped one. R3 closed the frame bake's own asymmetry; this is the
   sprite's position, and `grid/` and `grid-scenes/` draw the same way.
6. **`--shadow-2xl` is added rather than swapped on hover**, because the
   frame texture is shared across the grid. Costs 5 grey levels in light and
   0.01 in dark.
7. **One question for the CSS lane**: `08_misc_mid.css` draws the stripped O
   counter in `--accent-bright`, which is 3.92:1 on the light card. The
   canvas now draws what the theme draws; whether the theme should draw
   `--accent-ink` there, the way the chips either side of it do, is that
   file's call.
