# Review round 3: the WebGL studio, tag, group, gallery and image grids

Reviewed on the deployed 1.25.0 candidate at
`C:\Users\ethork\.stash\plugins\refract\`, `entity-pages` `8596f2a` per
`DEPLOYED_FROM.txt`, the harness reporting build fingerprint `cf42ddf8e881`
(`refract.js` plus every css) on every run. Before any measurement, all 43
deployed files under `css/`, `fonts/`, `grid*`, `pages*`, `refract.js` and
`refract.yml` were compared against the blobs at `8596f2a` with `\r` stripped
from both sides: **0 differences**, so `refract-entitygrids.js`,
`refract-entitygrids.css`, `refract.js`, `03_cards.css`, `04_filters.css`,
`08_misc_mid.css` and `10_pills_badges.css` under every number below are the
files the two fix lanes committed. `entity-pages` has since moved to `875d014`,
whose only commit past the deployed tree touches
`docs/briefs/owned-pages/LANE_TEMPLATE.md`.

Two servers. The user's library behind the auth proxy on **:9998**, read only.
The clean fixture on mini through the tunnel on **:9997** for the rated gallery
and group; its `refract.js`, `grid-entities/dist/*` and the four CSS files
above were fetched over HTTP and hash-compared against `8596f2a`, all
identical, so the fixture is the same build and not an older mirror.

Probe port 9244, `PROBE_LANE=review3-entitygrids`, a copy of
`tools/measure/probe.js` and `stamped.sh` with 9223 changed to 9244 and
nothing else, plus `tools/measure/entity/` beside it because `stamped.sh`
reads `entity/pre-light.js` from its own directory. No private probe feature
was written: the real pointer work is the shared `PROBE_DRAG` with a zero
delta, which is a genuine press, move and release. Every run carried, in
order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js` and
exactly one seed (`pre-webglEntityGrids-on.js` / `-off.js`). Light runs
additionally carried `entity/pre-light.js`; lite runs `pre-lite.js`; the
forced-failure run one prescript of this lane's own, which wraps the guard so
nothing can reach the network.

Library: 2,402 studios, 2,059 tags, 1 group, 6,426 galleries, 393,989 images.
Rated: 1 studio, 37 images, 0 galleries, 0 groups. Organised: 0 galleries,
0 images.

Nothing in the repo changed but this file. Nothing was deployed. No studio,
tag, group, gallery or image was written on either server.

## 1. Verdict

Every one of round 2's ten findings plus the gallery and group rating banners
is closed on this build, and the two theme-polish items behind them are closed
too: the rated gallery and group badge now sits at `6.3px / 6.3px`, no
rotation, 56 x 56, fully visible on the fixture, and the studio overlay's DOM
ink no longer flips with the mode. It is safe to offer as a preview and it is
**not yet safe as the default**, because the two round-2 fix lanes landed in
the same merge without meeting: `04_filters.css` stopped the studio overlay
flipping and `plate.ts` still flips it, so on `/studios/1026/images` in light
mode the canvas draws the studio label at rgb(8,8,8) to rgb(74,74,74) inside a
box where the theme's own card draws rgb(15,15,15) to rgb(213,213,213), and
the label is gone. What would embarrass the author first is exactly that, a
label the theme spent a whole fix lane making readable and the canvas paints
out; second is the O counter on a studio card, which the canvas draws white
and 23.88px wide beside two accent-coloured siblings where the theme draws it
accent and 88.55px wide, shifting the whole centred count row 32px and hitting
28 of the 250 cards on page one of `/studios`.

## 2. Re-verification of round 2, by its own steps and numbers

My number is beside the lane's in every row. Round-2 numbers in brackets.

| # | Round 2 finding | Status | Measured here |
|---|---|---|---|
| N1 | O chip shows a raw message id, loses its pill, shifts the count row | **Closed** on gallery and image cards; the same fault survives on studio cards, see R2 | `/images?perPage=250`, 1440, dark, card 1: title **"O Count"** [was "1 o_counter"]; O chip **41 x 24 at (119.23, 398.44)** against the DOM's 41 x 24 at (119.13, 398.41) [was 20.7 x 24 at (129.39, 398.44)]; gallery chip x **167.25** against 167.13 [was 157.09]; count row mean abs diff **4.69** [16.38]; pill fill rgb(45,35,55) and row ink bbox (130, 405, 56, 11) byte-identical on both |
| N2 | Count-row icons are hand-drawn approximations | **Closed**, and the premise was right to challenge | Harvested the DOM's own glyphs: the image card's O icon is FontAwesome `SweatDrops` on a `0 0 36 36` viewBox, filled; its gallery icon is the theme's `0 0 24 24` two-rect stroke glyph at `stroke-width: 2`, not FontAwesome. The canvas draws both. Ink bboxes, canvas against DOM: O (130, 405, 12, 11) against (130, 405, 11, 11); gallery (169, 407, 8, 8) against (169, 408, 8, 7). Studio row (scene + performer + digits) mean abs diff **4.25** [8.30], ink bbox 52 x 10 on both. An 8x luminance map of the O glyph shows three drops on both, one pixel apart |
| N3 | Studio overlay missing on gallery and image cards | **Closed for the shape, regressed for the ink**, see R1 | `/studios/1026/galleries` and `/studios/1026/images`, 1440. The overlay is drawn: gallery card 1 ink bbox (396, 453, 32, 25) canvas against (396, 453, 32, 25) DOM in dark. But the canvas's ink still flips with the mode. Same box, mean grey, canvas dark then light against DOM dark then light: image card 0 **98.53 / 31.80** against 106.42 / 106.57; card 1 **200.90 / 146.63** against 180.13 / 186.99; card 2 **148.35 / 91.63** against 141.50 / 147.28; card 3 **165.28 / 100.01** against 156.07 / 156.25. The DOM reads the same picture the same way in both modes to within 0.2 grey levels; the canvas does not |
| N4 | Switch copy names one gap where the build has four | **Closed** | `refract.js:3350-3351`. Label "Studio, tag, group, gallery and image lists". Help: "Draw those five lists in one piece instead of a card at a time. Same cards, same toolbar, same filters. Three things are not drawn yet: the hover lists behind a card's counts, a studio's logo on gallery and image cards, and the moving preview on image cards. The list changes as soon as you flip this." The console line (`index.ts:152-158`) names the same three. British, sentence case, no em dashes, no emoji. The last sentence is now true: flipped mid-session on `/studios?perPage=250` without leaving the route, canvas to 250 DOM cards in **406 ms** and back in **238 ms**, zero errors, one canvas before and after, none left behind. "Same cards" is the sentence R1 and R2 now make false |
| N5 | Light-mode grey fringe on the card's outer edge | **Closed** | `/studios?perPage=250`, 1440, light, x across card 1's right edge, canvas against DOM: x=289 rgb(236,224,246) against rgb(230,212,245); x=290 **rgb(237,231,242)** against rgb(238,238,238) [was **rgb(203,197,208)**]; x=291 to 294 238 against 237 to 238. Windowed over y=200 to 400 (200 samples per column): x=290 canvas mean 234.06 min 233.07 max 236.07 against DOM 239.50 / 238 / 242. No dark fringe on any of cards 1 to 4 (card 2 x=573 canvas 229.21 against 239 gutter; card 3 x=856 canvas 224.21). Dark: x=290 canvas 30 against the DOM's 16, the last of the halo. Residual, and it is a new one: the rim is smeared half a device pixel outward, so the rim column reads **228.92 canvas against 219.33 DOM** windowed, see R3 |
| N6 | Gutter lighter than the DOM's | **Closed** | 5x5 at (293, 298) between cards 1 and 2: light **239.40 against 239.40** [243.2 against 239.4]; dark **14.88 against 14.88** [15.88 against 14.88]. Windowed, three gutter columns over y=200 to 400: light 239.70 / 239.77 / 239.69 identical on both; dark 15.14 / 15.21 / 15.13 against 15.14 / 15.09 / 15.13 |
| N7 | Rating banner's neon chain heavier than the DOM's | **Closed** | The rated studio (Vixen, banner 56 x 56 at (590.7, 174.53), inset 7.3 / 7.3, `transform: none`). Dark, pixels above 200 in the 58 x 58 banner box: **349 canvas against 339 DOM** [701 against 597]. Light, banner box mean abs diff **2.26** [5.46], and the ink bbox is (585, 170, 68, 68) on both. Dark box mean abs diff 10.72, which a 4x map shows is the ring sitting one pixel right and up rather than a heavier glow; the canvas's outer falloff is one pixel harder than the DOM's |
| N8 | 44px floor applied to two of four canvas controls | **Unchanged, as stated** | Checks 44 x 44 at (18.75, 146.69), favourites 44 x 44 at (235.70, 147.02), count chips 20.7 to 27.67 x 24 against Stash's own 21 x 24 |
| N9 | Favourite writes outside Apollo and reverts in silence | **Closed** | Real pointer press, move and release at (257, 169) on `/studios?perPage=250`, guard on. Canvas and DOM both send `{"operationName":"StudioUpdate","variables":{"input":{"id":"1698","favorite":true}}}`, byte-identical including the operation name; route unchanged; `swallowed: 2` on both, one of which is stash-tv's. With `StudioUpdate` forced to fail: `aria-pressed` back to `false`, label back to "Add 1 Pass for All Sites to favourites", and Stash's own toast reads **"Could not add 1 Pass for All Sites to favourites."** The canvas's favourite also carries an `aria-label` where Stash's own button carries none |
| N10 | "Organized" hard-coded English literal | **Closed in source, not exercisable here** | `spec.ts:601,724,750` now push `ctx.msg('organized', 'Organised')`, and `component.ts:341-348` returns the FALLBACK rather than the id on a catalogue miss, which is the class of fault `o_counter` was. Cannot be seen on this library: **0 organised galleries of 6,426 and 0 organised images of 393,989**, by query, and studio, tag and group cards never push the chip |
| B | Gallery and group rating banners drawn | **Closed** | Fixture, 1440. DOM badge: gallery `absolute, left 6.3px, top 6.3px, transform none, 56 x 56`, visible **1.000**, inset from the card 18.19 / 13.3; group the same with inset 14.3 / 14.3. Both identical in light and both identical to the rated studio card's 6.3 / 6.3 / none / 56 x 56 / 1.000. The canvas draws the badge in the same place: banner-box mean abs diff gallery **9.63** dark and **1.85** light, group **6.12** dark and **1.48** light; a map of the group banner shows the same star, one pixel right |

**Eleven items, eleven closed.** Two of them opened something else in closing:
N3's overlay is drawn but its ink is now wrong (R1), and N1's pill fix reached
gallery and image cards only, leaving the studio card's O counter as far from
the DOM as it was (R2).

### The round-1 findings, spot-checked

| # | Round 1 finding | Status | Measured here |
|---|---|---|---|
| F1 | Mouse cannot enter selection mode | Closed | Real click at (324, 169): `aria-checked` on card 2, Stash's toolbar reads `1`, path stays `/studios`. Click at (437, 260) navigates to `/studios/756/scenes?sortby=date`. Then card 3's body adds it (toolbar `2`), the "8 Scenes" chip on card 2 toggles card 2 off (toolbar `1`), and deselecting the last card ends selection mode and returns the filter bar |
| F2(b) | Count row under the reading floor in light | Closed | Darkest ink in the first studio chip, light: canvas **rgb(84,32,131)** on a 253 ground, **10.6:1**, against the DOM's rgb(81,28,129) |
| F3 | Thumbnails visibly soft | Still open | Gradient-magnitude ratio, canvas over DOM, over the picture box: four `/tags` covers 1.018, 0.938, 0.902, 1.012; four `/images` covers 0.955, 0.981, 0.963, 0.980; four `/galleries` covers 0.982, 0.946, 0.940, 0.933. Studio wordmarks 2.47 against 2.46, ratio 1.004. I could not reproduce anything at the ledger's 0.79 floor on page one of any of the three lists; my worst is **0.902** |
| F4 | Last partial row left-aligned | Closed | `/tags?q=creampie&perPage=250`, last row of 2: canvas **441.80**, DOM **441.81**, and rows 1 to 3 agree at 17.00 against 17.03. `/groups`, the one card: **607.00 against 607.00** |
| F5 | Count row inert and unlabelled | Closed for the link and the label, still open for the lists | Chips are real `<a>` with `title` and `href` where a destination exists and labelled `<span>`s where it does not. Count-row extents match the DOM to 0.6px on every card that carries no O counter: `/studios` rows 55.10/61.63/54.76/62.22/55.40 against 55.44/62.18/55.06/62.60/55.71; `/galleries` 51.57/27.50/34.92 against 52.07/27.86/35.36; `/tags` 20.70/23.88/24.16/30.11 against 21.00/24.03/24.34/30.27 |
| F6 | Rating fallback flips a whole page | Closed | `/studios?q=vixen` and `/images?perPage=250` both draw the canvas with the banner and zero errors |
| F7 | Page height diverges | Closed | Both builds walked one viewport at a time to the foot so every lazy image landed: 1440 canvas `scrollHeight` **14309** against **14312**, last row top 13918.36 against 13921.73; 390 canvas **28616** against **28618**, last row top 28205.80 against 28207.56. Both builds end on the same four tags (`/tags/2021`, `/tags/2043`, `/tags/2270`, `/tags/1362`), so every card in a 250-item page is reachable. A fast jump-to-foot gives 13445 and 31109 on the DOM instead, which is the unsettled state and not a finding; it cost me two runs to establish |
| F9 | Hover under-scales | Closed | Real pointer at (150, 300). Wordmark ink bbox at rest **(58, 230, 192, 30) on both**; under hover both grow, canvas (40, 165, 230, 93) against DOM (43, 165, 227, 95) |
| F12 | Favourite under the touch floor | Closed | 44 x 44 computed and measured |

## 3. New findings, ranked by how often a user would hit them

### R1. The studio overlay still flips its ink with the mode, and the theme it copies no longer does. Build.

**Steps.** `/studios/1026/images` (4,307 images carry this studio) or
`/studios/1026/galleries`, 1440, **light**, switch on and off. Read the studio
label over the top right of the picture.

**What happened.** `04_filters.css` was rescoped by theme-polish-2 from
`.scene-card` to `.grid-card`, so all three of Stash's `StudioOverlay` call
sites now take an opaque white ink and a four-layer halo, and the DOM's
overlay measures `rgb(255, 255, 255)` with
`0 0 2px / 0 0 4px / 0 1px 3px / 0 0 10px` of black in **both** modes.
`plate.ts`'s `drawStudioOverlay` still fills with `theme.captionLink` and
`setShadow(ctx, 'rgba(0,0,0,1)', 3)`, and its own comment records the flip as
deliberate: "the canvas's job is to draw the card the theme draws, so it flips
too and the fault is written up where the rule lives". It was written up, and
fixed, in the same merge.

Mean grey over the DOM's own overlay box, canvas then DOM, dark then light:

| card | canvas dark | canvas light | DOM dark | DOM light |
|---|---|---|---|---|
| image 0 | 98.53 | **31.80** | 106.42 | 106.57 |
| image 1 | 200.90 | 146.63 | 180.13 | 186.99 |
| image 2 | 148.35 | 91.63 | 141.50 | 147.28 |
| image 3 | 165.28 | 100.01 | 156.07 | 156.25 |

On image card 0 in light the canvas's whole glyph box runs rgb(8,8,8) to
rgb(74,74,74): black text on a dark cover, with no halo to stand on. A 36 x 24
luminance map of the gallery overlay makes it plainer still: in light the DOM
draws the letters as the brightest thing in the box and the canvas draws them
as the darkest.

The 95th-to-5th luminance spread inside the glyph box, the metric
theme-polish-2 used to set a floor of 4.70, over eight covers in both modes:
the DOM's floor is **5.10** and the canvas's is **1.66** (image card 0 light)
with **2.08** beside it (image card 1 dark). The dark half is not clean either:
the canvas keeps Stash's single `0 0 3px` shadow where the theme now draws
four layers, so the canvas is below the DOM on all four image covers in dark as
well.

**What should happen.** 3.1 rule 4, third ground: text on artwork keeps its own
light ink and a dark shadow and is never swept onto the flipping token. The
theme obeys it now; the canvas should draw the same white ink and the same
four-layer halo, in both modes.

**Cost.** Four galleries and 4,307 images carry a studio on this library, so it
bites inside a studio's own tabs here. On a library that files everything under
a studio it is every gallery and image card. It is a legibility failure, not a
mismatch: in light on a dark cover the label is simply not there.

### R2. The O counter on a studio card is white and 65px too narrow, and moves the whole count row 32px. Build.

**Steps.** `/studios?q=vixen` or any `/studios` page, 1440, dark and light,
switch on and off. Compare the count row on a card that carries an O count.

**What happened.** `08_misc_mid.css:2128-2169` strips the glass pill from
`.count-button.increment-only` on studio, group, movie, performer and scene
cards and then re-dresses it: `color: var(--accent-bright)`,
`font-size: 1rem`, `padding: 0.375rem 0.75rem` on both the icon and the value,
and a 1em icon. Measured, the result is **88.55 x 24** drawn in
**rgb(192, 132, 252)**. `spec.ts:503` sets `pill` for gallery and image only,
and `plate.ts:775` draws the O chip in `theme.text` unconditionally, so the
canvas lays it out as a bare glyph plus number, **23.88 x 24**, in white.

| `/studios?q=vixen`, 1440 | canvas | DOM |
|---|---|---|
| card 0 count row, x0 to x1 | 113.95 to 193.24 (**79.29** wide) | 81.84 to 225.39 (**143.55** wide) |
| card 2 count row, x0 to x1 | 667.03 to 772.96 (**105.93**) | 635.00 to 805.00 (**170.00**) |
| O chip box, card 0 | 23.88 x 24 | 88.55 x 24 |
| O chip ink, dark | brightest **rgb(237,237,237)** | brightest **rgb(192,132,252)** |
| O chip ink, light | darkest **rgb(31,31,31)** | darkest **rgb(168,85,247)** |
| the scene chip beside it, dark | brightest rgb(192,132,252) | brightest rgb(192,132,252) |

Because the row is centred, the 64px shortfall displaces every mark in it by
**32.11px** on card 0 and 32.03px on card 2. The white ink is the more visible
half: on a studio card the canvas draws one white counter between two accent
ones, and in light it draws a near-black counter between two purple ones.

Two smaller things fall out of the same code. `pill: kind === 'gallery' ||
kind === 'image'` has a dead half, because `describe` pushes an O chip for
studio, group and image and never for gallery. And the DOM's O counter is two
`tabindex="0"` buttons where the canvas's is a `tabindex="-1"` span; nothing is
lost, because Stash renders `<OCounterButton value={...} />` with no handlers
on both `ImageCard` and `StudioCard` (verified in the fork, and a real click on
the DOM's button sends no mutation through the guard), but the count differs
if anyone counts tab stops.

**What should happen.** 6.7 and 6.12: the chip is the material and the ink the
surrounding context uses. The canvas should carry the stripped-pill metrics
(the 0.75rem padding on each half) and `countInk` rather than `text` whenever
`pill` is false. Whether the theme's own 88.55px chip should instead be pulled
back to its 21px siblings, which `08_misc_mid.css`'s own comment says it wanted
("Match sibling `.btn.minimal.btn-primary` - same font-size, weight, padding"),
is a question for the CSS lane; either way the canvas does not draw what the
theme draws.

**Cost.** **28 of the 250 studio cards on page one of `/studios`** carry an O
counter, and every one of them has a displaced row and a white chip. The same
path serves group cards; the single group on this library has no O count, so
that half is unverified.

### R3. The card's right rim is smeared half a device pixel outward. Build, small.

The fix for N5 removed the dark fringe and left the rim wider and weaker on the
same fractional edges. `/studios?perPage=250` at 1440 light, column means over
y=200 to 400:

| column | canvas | DOM |
|---|---|---|
| x=288 (fill) | 250.47 | 250.47 |
| x=289 (the rim) | **228.92** | **219.33** |
| x=290 | **234.06** | 239.50 |
| x=291 | 239.75 | 238.75 |

Cards 2 and 3 show the same, at 235.71 + 229.21 against 219.21, and
242.43 + 224.21 against 219.28; card 4, whose right edge lands near an integer,
matches (229.14 against 228.43). The card's LEFT edge is byte-identical
(222.21 against 222.21 at x=17). Dark shows the tail of it: x=289 48 against
57, x=290 30 against the gutter's 16. So the rim carries about the same total
ink, spread over two columns instead of one and displaced outward. Visible as a
slightly softer edge on three cards in four, in both modes.

### R4. The hover glow is still absent outside the card. Build, and already the ledger's own row.

Re-measured independently with a real pointer at (150, 300),
`/studios?perPage=250` 1440 dark, greys just outside the hovered card's right
edge at y=300:

```
x        296   297   298   299
canvas    14    14    14    14
DOM     28.93 24.85 24.64 23.85
```

The ledger row says "the DOM lifts the gutter to 26 to 31 and the canvas reads
14"; mine is 24 to 29 against 14, same conclusion. The wordmark scale itself is
right: rest bbox (58, 230, 192, 30) on both.

### R5. The count row's popover lists are still absent, and the labels still arrive as OS tooltips. Ledger row, re-confirmed.

Unchanged from round 2 and named in both the settings copy and the console
line. Worth adding one measurement to the row: the DOM's popover chips are
`<button tabindex="0">` and the canvas's labelled chips are
`<span tabindex="-1">`, so where the DOM has a keyboard-reachable trigger the
canvas has an unreachable label. The trigger only opens a popover the canvas
does not draw, so nothing is lost twice, but the two halves should close
together.

### R6. Thumbnail sharpness, re-measured. Ledger row, floor unconfirmed.

The row reads "0.79 to 0.94". Over twelve covers on page one of `/tags`,
`/images` and `/galleries` my worst reading is **0.902** and the spread is
0.902 to 1.018, with studio wordmarks at 1.004. My metric is mean gradient
magnitude over the picture box and may not be the review-2 lane's exactly, so I
am not proposing the row be re-numbered on my figure alone; I am recording that
an independent pass on the same three lists could not find the 0.79 cover, and
the row should name which cover it was.

### R7. Three keys appeared on the server object between the rounds. Note, not a finding.

Round 2 recorded `lightMode`, `liteMode` and `accent` as absent from
`{ configuration { ui } }`. They are present now, inside the `refract` object
(52 keys, exactly the fix lane's count), holding `'0'`, `'0'` and `'purple'`,
which is what the live body classes show. There is **no `own*` key and no
`webgl*` key**, so no preview key was left behind and nothing was removed.
Every run of mine reported the guard swallowing `configureUISetting` over both
transports and none of my runs could have written them; recorded so the next
round does not read their appearance as a leak.

## 4. What passed, so the fix lane does not re-verify it

- **Routes.** `/studios`, `/tags`, `/tags?perPage=250`, `/groups`,
  `/galleries`, `/images`, `/studios/1026/galleries` and studio 505's
  Subsidiary Studios tab (`/studios/505/childstudios`): one `.refract-eg-root`,
  one `.refract-eg-canvas-wrap` and one `<canvas>` on each, zero DOM cards,
  zero errors, no horizontal overflow, and the gap console line on each. The
  tab mounts inside the tab, grid root at (12, 588.8).
- **Resize, both directions.** `PROBE_RESIZE="390x844,1600x1000"` and
  `"1600x1000,390x844"` on `/tags?perPage=250`. At 1600 card 305.19 x 287.92
  against 305.19 x 287.86 and row origins 17.00 against 17.03; at 390 card
  171.09 x 223.03 against 171.11 x 222.98 and row origins 20.39 on both. Zero
  errors, no overflow, nothing frozen at either crossing. Per-row tops for the
  first twelve rows agree within 1px at both widths.
- **Determinism.** Five cold loads of `/tags?perPage=250`: 25 hits, 25
  favourites, 25 checks, 13 count chips, 91 root nodes, 593 document nodes,
  `scrollHeight` 14309, zero errors, identical every time.
- **Lifecycle.** Ten SPA route changes between `/studios` and `/tags` through
  Stash's own nav anchors, then back, forward and back: `1/1/1` root, wrap and
  canvas at every one of the thirteen snapshots, zero DOM cards throughout,
  document nodes stable at 630 and 597, zero errors, no orphans.
- **The switch mid-session.** Off in 406 ms, on again in 238 ms, on the same
  route, both directions clean.
- **P5's five conditions**, canvas against DOM at the same points on
  `/studios?perPage=250`: card fill and gutter identical to two decimals under
  `prefers-reduced-transparency` (dark 28.07 / 14.88, light 248.14 / 239.40),
  under lite (dark 28 / 14.88, light 254 / 239.40, `refract-lite` confirmed on
  the body) and under `prefers-reduced-motion` (same). Light mode is drawn
  correctly on every one of the five lists.
- **Whole-frame parity**, mean abs diff over row 1 at 1440: studios dark
  **1.60**, studios light **1.59**, galleries dark 2.85, galleries light 2.81,
  tags dark 3.03, images dark 5.24. The residual is F3's resampling.
- **Focus.** Hit, checkbox, favourite and every linked count chip take
  `rgb(192, 132, 252) solid 2px` at `2px` offset and match `:focus-visible`
  with keyboard modality armed. Accessible names are complete and in the house
  voice ("Select Pole Vixens", "Add Pole Vixens to favourites", "1 Performer").
- **Selection.** Real click selects; a second card's body adds; a chip toggles
  rather than navigating; deselecting the last card ends selection mode; Stash's
  own toolbar follows every step; the route never moves.
- **Empty state.** `/tags?q=zzzzqqqnothing`: no grid mounted in either build,
  482 document nodes on both.
- **Safety.** No studio, tag, group, gallery or image was written on either
  server. The two favourite clicks and the forced-failure run were caught by
  the guard and their bodies read out of it. The server config holds 52 refract
  keys with no `own*` and no `webgl*` among them.

## 5. The open ledger, row by row

- **"Entity grid thumbnails are softer than the DOM's (0.79 to 0.94)."**
  Still open; see R6. The floor could not be reproduced and the row should name
  the cover it came from.
- **"Hover popovers behind a card's counts are absent on every canvas grid."**
  Still true; see R5. Add the tab-stop half.
- **"CLOSED (entitygrids-fixes-2): gallery and group rating banners"** and
  **"CLOSED (theme-polish-2)"** for the badge position. **Both confirmed** on
  the fixture at the numbers the rows quote: 6.3 / 6.3, no rotation, 56 x 56,
  visible 1.000, in both modes, and the canvas draws it at 1.85 and 1.48 mean
  abs diff in light.
- **"CLOSED (theme-polish-2): a gallery or image card's studio overlay flipped
  its ink with the mode."** **Confirmed closed in the DOM** and it needs a
  second half: the CANVAS overlay still flips, so the row should be reopened
  against `grid-entities/plate.ts` rather than left closed. See R1. The
  measured consequence is a glyph-box spread floor of 1.66 on the canvas
  against the DOM's 5.10.
- **"The entity grids' 40px bleed is enough."** Still true: wrapper
  1526 x 1080 for a 1440 x 1000 viewport on every route measured.
- **"The entity grid's chip glyphs are the theme's own, not Stash's."**
  Confirmed independently by harvesting the live card's SVG: the gallery chip
  is the theme's `0 0 24 24` stroke glyph and the O chip is FontAwesome's
  `0 0 36 36` `SweatDrops`, and `icons.ts` draws each accordingly.
- **"Canvas shadows are DEVICE pixels."** Confirmed by its consequences: N5,
  N6 and N7 all closed and the left-margin shadow profile now tracks the DOM.
  The row's last clause, that `grid/` and `grid-scenes/` bake the same way and
  have not been checked, is still open and is not mine.
- **"The entity grid's hover glow is one blur where the CSS is two shadows
  with spread."** Still true; see R4.

One row I would add:

- **The O counter's stripped-pill form is not modelled.** `plate.ts` draws the
  O chip in `theme.text` and at bare-glyph width whatever the card type, while
  `08_misc_mid.css` re-dresses that chip on studio, group, movie, performer and
  scene cards to `--accent-bright` at 88.55px. The performer and scene grids
  draw the same chip and have not been checked against it.

## 6. What I could not exercise, and why

- **The gallery and group O counter.** The one group on either server carries
  no O count, so R2's group half is inferred from the shared code path rather
  than measured. Galleries never push the chip at all.
- **The "Organised" chip.** 0 organised galleries and 0 organised images, by
  query, on the user's library; the fixture's one gallery is not organised and
  I did not write to it.
- **The studio overlay's logo form.** Every studio attached to a gallery or an
  image here is studio 1026, whose `image_path` carries `default=true`, so only
  the name form exists to compare. Named in the console line and the switch
  copy.
- **The animated image preview.** `/images?perPage=250` renders 250
  `.image-card-preview` divs and zero `<video>` elements on the DOM grid.
- **`sfwContentMode` and `showChildStudioContent`.** Both absent from this
  instance's UI config, so the SFW relabel and thumbs-up, and the
  `scene_count_all` branch, could only be read from source.
- **Shift-click range selection.** The shared probe sends no modifier with a
  pointer event. `shiftKey` is threaded through `props.onSelectChange`, so
  Stash's own handler receives it; whether the range comes out right is
  unmeasured.
- **Touch.** The 44px targets were measured in CSS pixels, not tapped.
- **The other six accents.** Purple was measured in both modes; yellow, which
  3.9 names as the binding light case, was measured by the round-2 lane and not
  re-run here.
