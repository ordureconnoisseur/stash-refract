# review5-grid: the WebGL performer grid, round 5, the release gate

Surface: `refract.webglPerformerGrid`, now **on by default** (key unset draws
the canvas; `"0"` draws the 1.24 DOM grid), drawn by `grid/dist/refract-grid.js`
through Stash's `PerformerCardGrid` patch point, on `/performers`,
`/performers?perPage=250`, `/tags/52/performers` and `/studios/315/performers`.
Round 4: `docs/briefs/review4-grid/REVIEW.md`. Build lanes under review:
`grid-fixes-5`, `grid-tilt`, `grid-tilt-2`, `grid-hosts`, `grid-back`,
`grid-back-2`.

## What was measured, and that it is what is live

The deployed candidate at `C:\Users\ethork\.stash\plugins\refract\`.
`DEPLOYED_FROM.txt` tail: `FULL TREE e95e56f entity-pages (overseer, v1.25.0
candidate, inventory complete, defaults on) 2026-09-12 10:33`. Verified before
measuring, with `\r` stripped from both sides: the deployed `refract.js` (md5
`98301733d6509d4fbd3d06f422d07116`, sha256 prefix `1dfcb951511c`),
`grid/dist/refract-grid.js` (md5 `d7f29d57a44cb3b1a8275c10afbbf790`),
`grid/dist/refract-grid.css` (md5 `a7cab93791fd44259ce113725bdbc456`) and **all
nineteen files in `css/`** are byte-identical to the same files at `e95e56f`.
Every run printed the same build fingerprint, `17f0074e7687`.

Served through the auth proxy on :9998. Probe port 9240,
`PROBE_LANE=review5-grid`, a copy of the shared `tools/measure/probe.js` and
`stamped.sh` in this session's scratchpad with 9223 changed to 9240 and nothing
else, plus `tools/measure/entity/pre-light.js` copied in unchanged for the light
run. Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js`, and then **no seed at all on the primary runs**, which is the
stranger's first load. The `-off` seed was used for the theme comparison and the
`-on` seed once, to prove an explicit `"1"` behaves like unset.

Five extra prescripts, all measurement-only and none of which writes:
`pre-rv5-read.js` and `pre-rv5-flip.js` are readers (tilt corners, the flip
band, the turned card's state, the hit-layer census); `pre-rm.js` makes
`matchMedia('(prefers-reduced-motion: reduce)')` answer true before the first
script, because the grid and `initCardTilts` ask once at boot and `PROBE_MEDIA`
lands after the settle; `pre-gl.js` counts `createTexture` and `deleteTexture`
on both WebGL prototypes; `pre-rv5-pop.js` strips the theme's `display: none`
from Stash's own `.card-popovers` row so the DOM card's chips can be hovered and
compared, as grid-hosts did. `pre-rv5-keys.js` is a locked key pinner: it
replaces `Storage.prototype.getItem` for a named set and **swallows every
`setItem` and `removeItem` of them**, so a run reads the value it needs and
nothing reaches localStorage or the server. Round 4's own `pre-rv4-body.js` and
`pre-rv4-favfail.js` were reused unchanged. Every hover, click, key press and
drag below is a real CDP input event.

Live configuration read off the body on every run: `refract-perf-layout-card`,
`refract-flourish-tiers`, `refract-rating-system-stars`, `refract-purple`,
`refract-minimal-cards`, `refract-pc-hide-score`,
`refract-performer-card-hover`, `refract-cb-tray-off`, `refract-has-ascension`.
Dark, not lite.

**No writes escaped.** After the last run `{ configuration { ui } }` holds 52
`refract` keys, **no `own*` key and no `webgl*` key** at the top level or under
`refract`, and the user's own values are intact: `refract.pcPills` still
`rating,age,o,scenes`, `refract.pcCountryMode` still `name`, `refract.accent`
still `purple`, `refract.liteMode` and `refract.lightMode` still `0`,
`refract.flourish` still `extravagant`, `refract.perfCardStyle` still `refract`,
`refract.cbStyle` still `dossier`, `refract.cbTray` still `0`,
`refract.pcHideBack` still `0`, `refract.pcHideScore` still `1`,
`refract.cbPills` still `rating,height,career,scenes`, `refract.cbRating` still
`pill`. **Three hearts were clicked, all on performer 1691 (1cunningkitten)**,
in runs whose mutation was swallowed or refused; 1691 and 1310 both still read
`favorite: false` on the server. Nothing was deployed, no plugin was installed,
and nothing outside this file was changed.

---

## 1. Verdict

**Yes: a stranger's first load of `/performers` is at least as good as the 1.24
DOM grid in everything they can see and do, and this switch is safe to ship as
the default.** Every gap the preview ruling named is closed on the page rather
than on paper: the flip control is on 20 of 20 live cards at the theme's own
44px band with the theme's own name, Enter and Space both turn the card, the
turn is a real turn and not a swap, the Ascension rank and score land on exactly
the seven of twenty cards the DOM badges with identical ranks, scores and
tooltips inside 0.03px, the tag hover list is Stash's own `HoverPopover` and is
identical to the DOM's item for item across all 34 items, the count tooltip is
identical to the character and the pixel, the tilt reproduces the theme's four
corners to 0.07px at the worst of five pointer positions and its glare to four
decimals of opacity, and the console prints **no not-drawn line at all** while
the switch beside it names no gaps and reads on with no key stored. What would
embarrass the author first is narrow and specific: **the canvas's gallery card
back ignores the media-tray switch**, drawing the tray on a reader who turned it
off, and it is pixel-identical with that switch on and off while the theme's
back changes by sixteen grey levels, because the renderer caches the back's
configuration at construction and the class that carries that switch is written
one debounced mutation pass later.

---

## 2. Re-verification

### 2.1 Round-4 findings and rulings, by that review's own steps

| # | Round-4 item | Verdict | Measured now |
|---|---|---|---|
| R1 | Card back, Ascension rank and score, count popovers absent. Ruled a preview gap for 1.25.0 | **CLOSED, all three, and the ruling it justified is gone** | Sections 2.2 and 2.3. `/performers?sortby=name&perPage=40` at 1440, no seed: 20 flip controls on 20 live cards, `button[type=button]`, accessible name and `title` both "Flip card"; 7 Ascension badges on the 7 of the first 20 ids the DOM badges (201, 873, 5, 39, 346, 997, 1090) with rank, Ascended score and tooltip identical string for string; the tag chip's hover list identical to the DOM's 34 of 34 items and hrefs. The switch's own help names no gaps and `knownGaps()` prints nothing. |
| R2 | Reduced motion made the tiered card a different card on the two builds | **Closed, still** | Under `prefers-reduced-motion: reduce` seeded before the first script: grid signature `t-ms-----`, `config.reducedMotion` true, tilt `active: false` with **0 renders**, and **0 `.stash-tilt-glare` nodes** on the theme's side. I did not repeat round 4's halo-alpha gutter measurement; nothing in the six lanes touched that path and round 4 closed it with two pixel-identical frames. |
| R3 | Three of four canvas targets under the 44px floor on a phone | **Width half CLOSED; height half PARTLY RE-OPENED, by a stated trade** | 390 x 844, `/performers?sortby=name&perPage=40`: every country band is now **153.72 x 32.28** against round 4's 29.61 x 44, and 138.72 on `/tags/52/performers` against 18.02. But the Scenes band gave up its 44: six of ten now read 32.30 or 36.56 tall and 29.27 to 41.27 wide. New finding N2, and it is still a net gain against the theme, whose own Scenes links read 41.44 x 24.84 down to 30.22 x 21.06 and whose country link is 81.38 x 10.08 on a card with no Ascension rank. |
| R4 | Untiered card's pill interiors eight levels dimmer than the DOM's | **Closed, still** | Read inside the DOM's own label and value rects at 1440 dark, reduced motion, section 2.4: whole-card means are canvas 53.6 / 56.8 / 147.1 against the DOM's 52.2 / 55.6 / 145.7, within 1.4 levels on all three cards. |
| 5 | The favourite went through the bundle's own mutation | **Closed, still** | A real click at (249, 179) on card 1's heart: one `PerformerUpdate`, **1098 bytes**, body `{"input":{"id":"1691","favorite":true}}`. `aria-pressed` false to true, the accessible name "Add 1cunningkitten to favourites" to "Remove 1cunningkitten from favourites". A second click toggles both back. |
| N1 (r4) | Stat strip's label and value baked much too white and too flat | **CLOSED, with the small overshoot the fix lane declared** | Section 2.4. Where round 4 read the eyebrow at 32.5 per cent ink against the DOM's 7.1 and 40.3 of tint against 68.8, card 0's Rating label now reads **11.0 per cent against 8.1** and **73.3 of tint against 69.0**; card 0's Scenes label 12.4 against 10.1 and 71.7 against 68.8. The `346` value 24.0 per cent against 22.8 and 71.8 against 69.7, where round 4 read 41.4 against 22.0. |
| N2 (r4) | Country link's tap target the width of its own ink, 18px on the narrowest card | **CLOSED** | 153.72 wide on `/performers` at 390, 138.72 on `/tags/52/performers`, 255.81 at 1440, on every card and in both country modes. 0 overlapping pairs over 46 targets at 390 and 92 at 1440. |
| N3 (r4) | The favourite's failure toast said what happened but not what to do | **CLOSED** | Under a prescript that answers `PerformerUpdate` with a GraphQL error, Stash's own toast reads `Could not add 1cunningkitten to favourites. Press the heart again to retry.` `aria-pressed` returns to false and the name to "Add". |

### 2.2 The build lanes' inventory, item by item against the DOM card

Every row measured on the deployed build, no dev plugin, canvas against the
theme's own card for the same entity.

| Lane and item | Verdict | Measured now |
|---|---|---|
| **grid-fixes-5 §1** The strip's eyebrow and value carry the theme's 135deg ramp | **Confirmed** | Section 2.4. Their own after-numbers for card 1 (ink 11.0, tint 73.3) reproduce to the decimal. |
| **grid-fixes-5 §2** `countryLinkW` gives the country link the strip row | **Confirmed, 153.72 / 138.72 / 255.81** | R3 above. |
| **grid-fixes-5 §3** The failure toast names the recovery | **Confirmed** | N3 above. |
| **grid-fixes-5 §4** No PixiJS `ImageSource` lines on `/performers` | **Confirmed** | **0** lines matching `PixiJS` or `ImageSource` in a 10-line console, canvas mounted. |
| **grid-fixes-5 §5** The hit layer walks the card's hover transform | **Confirmed** | A real pointer on card 1's centre at 1440: canvas hovered card hit `10.56, 132.59, 285.91 x 425.25` against the theme's own hovered card `10.59, 132.57, 285.93 x 425.24`. Within **0.03px** on every axis. |
| **grid-fixes-5 §6** The console names the same gaps as the switch | **Confirmed, and both now name none** | Console: `[refract-grid] registered on PerformerCardGrid`, `[refract-grid] drawing the WebGL grid`, and nothing after it. The deployed switch help reads "Draw the performer list in one piece instead of a card at a time. Same cards, same toolbar, same filters. Falls back to the 1.24 list on the Classic performer card and in light mode. Takes effect the next time a performer list loads." No gaps sentence. |
| **grid-tilt** Four corners at five pointer positions | **Confirmed, worst 0.07px** | Section 2.5. |
| **grid-tilt** The glare's opacity, angle and square | **Confirmed** | Section 2.5. Square **501.33 on the canvas against the DOM's 501.31**. |
| **grid-tilt** Reduced motion and lite turn it off | **Confirmed** | Reduced motion: tilt inactive, 0 renders, 0 DOM glare nodes. Lite: signature `tl-s-----`, tilt inactive, 0 renders. |
| **grid-tilt-2 §1** No white card after a zoom change then hover | **Confirmed** | A real click at the zoom slider's right end takes the grid from zoom 1 / 252.67 x 378 / 20 live to zoom 3 / 384 x 575 / 12 live. The card's own 384 x 575 box then reads **49.727 mean at rest, 51.793 hovered (+2.07), 0.30 per cent at or above 240**, against the fault's +190.2 levels and 99.05 per cent. The pointer leaving restores 49.731. |
| **grid-tilt-2 §2** No texture leak over repeated zoom changes | **Confirmed, flat** | `created - deleted` read at the same zoom on each cycle: zoom 3 **47, 47, 47**; zoom 0 **99, 99, 99**, over four real slider clicks. `glareParts` read **2 on every hover** and never 4, 6 or 8. |
| **grid-tilt-2 §2** The corner numbers hold at the new card size | **Confirmed** | At zoom 3 the glare square reads **764.0**, which is `(384 - 2) * 2`, the padding-box rule scaled. |
| **grid-hosts §1** The Ascension badge on the canvas card against the DOM's | **Confirmed** | Section 2.3. |
| **grid-hosts §2** The tag popover through Stash's own `HoverPopover` | **Confirmed, item for item** | Section 2.3. |
| **grid-hosts §2** The four count chips' tooltips | **Confirmed** | Section 2.3. |
| **grid-hosts §2** Focus opens the tag list and blur closes it | **Confirmed** | `focus()` on the chip: 1 `.hover-popover-content` 1.2s later; `blur()`: **0**. Focus ring `rgb(192, 132, 252) solid 2px` at offset 2px. |
| **grid-hosts §2a** The rank only where the DOM card would have a banner | **Confirmed** | 7 canvas badges on 20 live cards; the DOM's first 20 ids carry exactly those 7. `/performers` (random sort) 10 and 10; `/tags/52/performers` 11; `/studios/315/performers` 13. No unranked card carries one. |
| **grid-hosts §3** The hovered card's hit rect follows the tilted card (the grace) | **Confirmed** | Section 2.5. |
| **grid-hosts §4** Lite mode does not lift, in the picture or the targets | **Confirmed** | Under lite at 1600, a real pointer on card 0's centre: the hit rect is `17.00, 142.14, 252.66 x 378.00` **at rest and hovered, identical**, against the theme's DOM card at `17.03, 142.14, 252.66 x 377.98` with computed `transform: none`. Glow textures 6 to **0**, 24 thumbnails still drawn, 24 flip controls, 1 canvas, 0 errors. |
| **grid-back §2** The flip control's 44px band and its name | **Confirmed** | Section 2.6. |
| **grid-back §2** Enter and Space | **Confirmed** | Section 2.6. |
| **grid-back §2** The turn is a turn, not a swap | **Confirmed** | Section 2.6. |
| **grid-back §2** Reduced motion is a snap | **Confirmed** | Section 2.6. |
| **grid-back §2** A turned card stays turned through scroll | **Confirmed, to the reading** | Section 2.6. |
| **grid-back §5** The DOM host goes inert with everything else | **Confirmed** | Flipping the badged card 201 at 1440 under reduced motion: its host and its Ascension badge both go `visibility: hidden` while the other six badged cards stay `visible`, and both come back on the second click. Only the flipped card's hit goes hidden: `vvHvvvvvvvvvvvvvvvvv`. |
| **grid-back-2 §3** A flip on exactly the cards the DOM gives one | **Confirmed** | 1440, drawn tabs counted rather than tabs that exist: default seed, canvas **20 of 20 live**, DOM **40 of 40**; with `refract.pcHideBack` pinned on, canvas **0**, DOM **40 elements at `display: none`, 0 drawn**. Same visible answer on both. |
| **grid-back-2 §7** No one-letter global from the es2020 class-field helpers | **Confirmed on the deployed file** | `grid/dist/refract-grid.js` is the es2022 build. |
| **grid-back-2 §8** An unset switch is on | **Confirmed on the shipped `refract.js` as well** | Section 2.7. |
| **grid-back-2 §1** The gallery face | **Drawn, and one element switch is not honoured** | New finding N1. |

### 2.3 The three things the preview ruling named, on one card

**The Ascension rank and score.** `/performers?sortby=name&perPage=40` at 1440,
reduced motion, canvas against the theme's card for the same performer:

| performer | canvas rank, score | DOM rank, score | canvas badge box | DOM badge box |
|---|---|---|---|---|
| 201 Aaliyah Hadid | 340, 5.50 | 340, 5.50 | 808.13, 484.75, 39.77 x 11.20 | 808.14, 484.72, 39.77 x 11.20 |
| 873 Abbie Sykes | 347, 5.06 | 347, 5.06 | 1375.70, 484.75, 38.59 x 11.20 | 1375.69, 484.72, 38.59 x 11.20 |
| 39 Adriana Chechik | 91, 9.02 | 91, 9.02 | 535.56, 1741.14, 29.13 x 11.20 | 535.59, 1741.06, 29.13 x 11.20 |
| 346 Aella | 112, 8.80 | 112, 8.80 | 815.05, 1741.14, 32.84 x 11.20 | 815.06, 1741.06, 32.84 x 11.20 |
| 997 Agatha Lira | 414, 2.76 | 414, 2.76 | 1094.03, 1741.14, 37.06 x 11.20 | 1094.03, 1741.06, 37.06 x 11.20 |
| 1090 Agatha Lyra | 357, 4.62 | 357, 4.62 | 1376.19, 1741.14, 38.11 x 11.20 | 1376.17, 1741.06, 38.11 x 11.20 |
| 5 Abella Danger | 7, 10.78 | 7, 10.78 | 257.09, 903.55, 24.41 x 11.20 | 260.62, 901.83, **25.23 x 11.58** |

Six of seven agree to **0.03px in x, 0.08px in y and exactly in size**. The
seventh is Abella Danger, whose Legendary tier floats: the DOM card is caught
mid-bob at scale 1.034 and the canvas host sits at the card's resting row. That
is the ledger's own open row, confirmed still open as finding N3.

The tooltip is Ascension's own, string for string on both builds, down to the
match-stats block: `Battle Rank #347 of 492 performers (Ascended Score: 5.06)
(Rating: 46/100)\n\nMatch Stats:\n- Record: 0W - 1L - 0D...`. Both draw the
score at `display: none`, which is the user's own `refract-pc-hide-score`
honoured by the theme's own rule on the theme's own element. Computed font size
11.2px and weight 700 on both; computed filter
`drop-shadow(rgba(0,0,0,0.62) 0 1px 1px)` on both. The canvas badge carries
`pointer-events: none` against the DOM's `auto`, which is the deliberate choice
that leaves the country filter to the transparent anchor underneath.

**The hover list behind the tag count.** `/performers?q=SweetBettyParlour` at
1600, with `refract.pcPills` pinned to include the tags slot, a real pointer on
the chip, against the theme's own chip with the theme's `display: none` stripped
from Stash's popover row:

| | canvas | the theme's DOM card |
|---|---|---|
| items | **34** | 34 |
| item for item and href for href | **identical, all 34** | |
| popover class | `fade hover-popover-content show popover bs-popover-bottom` | identical |
| box | 134 x 1948.77 | 134 x 1948.77 |
| background | `rgba(20, 20, 24, 0.97)` | identical |
| border radius | 12px | identical |
| portalled to | `body` | `body` |
| closes when the pointer leaves | **0 popovers** | 0 popovers |

This is the canvas **ahead of the theme's shipped card**, not level with it: on
the theme as shipped the popover row is `display: none` and the tag pill is a
plain readout with no list at all, so the comparison above needed a prescript to
un-hide the DOM's.

**The count tooltip.** Same performer and width, a real pointer on the Scenes
chip: canvas `fade show tooltip bs-tooltip-bottom`, text `636 Scenes`, box
81.83 x 38.56; the DOM's identical in all three.

**The card back.** Section 2.6.

### 2.4 The strip, canvas against the DOM inside the DOM's own boxes

`/performers?sortby=name&perPage=40` at 1440, dark, reduced motion seeded before
the first script. Windows are the DOM's own `.stash-perf-label` and value-span
rects, so both builds are read inside the same boxes. Ink is the share of the
box over luminance 150; tint is mean `B - G`. The theme paints both runs with
`linear-gradient(135deg, rgba(255,255,255,0.85), rgba(168,85,247,0.85))` clipped
to the text under a two-pass drop-shadow chain; card 0 is untiered and card 2
carries a warm tier, so its tint is negative.

| card, box | DOM mean | DOM ink | DOM tint | canvas mean | canvas ink | canvas tint |
|---|---|---|---|---|---|---|
| 0 label Rating | 91.6 | 8.1% | 69.0 | 97.5 | **11.0%** | **73.3** |
| 0 label Age | 98.5 | 10.9% | 82.4 | 103.1 | **10.9%** | **86.0** |
| 0 label O Count | 94.7 | 6.6% | 83.6 | 99.5 | **8.5%** | **86.7** |
| 0 label Scenes | 90.1 | 10.1% | 68.8 | 97.1 | **12.4%** | **71.7** |
| 0 value `1` | 102.6 | 27.7% | 67.5 | 109.0 | **24.6%** | **68.5** |
| 0 value `346` | 101.1 | 22.8% | 69.7 | 106.7 | **24.0%** | **71.8** |
| 1 label Age | 107.3 | 11.8% | 99.8 | 111.3 | **13.4%** | **100.4** |
| 1 value `40` | 103.5 | 25.8% | 70.3 | 110.1 | **28.1%** | **72.0** |
| 2 label Rating | 134.6 | 19.5% | -40.9 | 140.2 | **26.7%** | **-43.1** |
| 2 label Scenes | 119.1 | 13.8% | -37.8 | 121.7 | **17.5%** | **-39.0** |
| 2 value `2.5` | 126.3 | 30.4% | -37.0 | 128.3 | **33.1%** | **-37.3** |
| 2 value `66` | 125.1 | 31.3% | -38.7 | 127.0 | **32.7%** | **-39.3** |

Round 4 read the eyebrow at 25 points of ink over the DOM's and half its tint.
It is now within **2.3 to 7.2 points of ink** and **1.2 to 4.3 of tint**, and
the tint now runs slightly *over* the DOM's rather than far under, which is the
ramp arriving. The remaining worst case is card 2's Rating label on a warm tier,
+7.2 points.

Nothing else on the card diverges. Card 2's country caption reads DOM 120.6 mean
/ 10.5 per cent ink / -29.6 tint against canvas 118.9 / 8.5 / -29.6; the name
banners read 97.6 / 18.3 / 15.4 against 92.8 / 16.6 / 19.2 on a dark cover and
159.3 / 62.2 / -5.6 against 158.9 / 63.8 / -4.7 on a bright one. Whole-card
means: 52.2 / 55.6 / 145.7 on the DOM against 53.6 / 56.8 / 147.1 on the canvas.

### 2.5 The tilt and the glare

`/performers?sortby=name&perPage=40` at 1600 x 1000, dark, card 0 untiered,
resting box `17.031 142.141 252.656 377.984` on the DOM and
`17.000 142.141 252.656 378.000` on the canvas. The DOM's corners are its layout
box put through its own computed `matrix3d` about the box centre, with the
perspective divide; the canvas's come from `window.__refractGridTilt()`. Both in
client coordinates. Five real pointer moves, 900ms apart, in one document.

| pointer | worst corner | DOM glare opacity | canvas | DOM angle | canvas |
|---|---|---|---|---|---|
| (60, 200) | **0.07 px** | 0.0291 | 0.0296 | -136.44 | -136.45 |
| (240, 200) | **0.03 px** | 0.0940 | 0.0940 | +131.31 | +131.31 |
| (143, 331) | **0.03 px** | 0.0899 | 0.0899 | -50.72 | -50.45 |
| (60, 480) | **0.03 px** | 0.0955 | 0.0955 | -39.95 | -39.95 |
| (240, 480) | **0.03 px** | 0.1561 | 0.1561 | +44.95 | +44.96 |

(143, 331) is the pointer at the card's own centre, where the glare's `atan2` is
answering a question about a thousandth of a unit; the opacity there agrees to
four decimals. The glare's square, read at rest where it is unrotated, is
**501.33 on the canvas against the DOM's 501.31**, and 764.0 at zoom 3, which is
`(384 - 2) * 2`.

**The grace.** A real pointer held at each of the card's four corners at 1600,
comparing the drawn card's projected extent to its hit rect:

| pointer at | rotateX, rotateY | drawn outside the rect (L, T, R, B) | corners outside |
|---|---|---|---|
| top left | -5.07, 4.86 | -0.01, **2.99**, 0.02, 0.01 | **1** |
| top right | -4.77, -5.31 | 0.00, **3.06**, 0.01, 0.01 | **1** |
| bottom left | 5.19, 4.73 | -0.01, 0.01, 0.02, **2.99** | **1** |
| bottom right | 5.00, -5.31 | -0.01, 0.00, 0.03, **3.14** | **1** |

Left and right are exact to 0.03px and the 3px left on the vertical axis is the
clamp to the 10px row gutter, which is grid-hosts' deliberate half-step. Its
table reads 0.01 / 3.2 to 3.3 / 0.02 / 0.01 with one corner outside; mine
reproduces it within 0.3px.

Walking a real pointer across the gutter between two cards at the cards' own mid
height: x 270 answers card 0's flip control, x 276 answers the grid root, x 279
answers card 1. So the hand-over is monotonic with a three-pixel gutter step
where neither card claims, and nothing visible sits under it: card 0's drawn
right edge is 276.32 while it is hovered and 269.66 once it has let go, so by
the time the pointer reaches 276 the card is no longer under it. (grid-hosts
read card 0 at 276 with a shorter dwell, before its 400ms reset had run. Same
picture, different sampling moment.)

### 2.6 The back and the flip

**The control.** Card-local, at 1440, with a real pointer on the card so both
tabs have slid out:

| | canvas | the theme's DOM card |
|---|---|---|
| element | `button[type=button]` | `button[type=button]` |
| accessible name | **Flip card** | Flip card |
| `title` | **Flip card** | Flip card |
| band, card-local, at rest | **228.20, 182.39, 44 x 44** | 228.19, 182.39, 44 x 44 |
| band right edge, hovered, card-local | **284.05** | 284.07 |
| band centre, hovered, card-local y | **213.94** | 213.94 |
| focus ring | `rgb(192, 132, 252) solid 2px` at offset 2px, `:focus-visible` matching | |

The DOM's band is its `::after`, 44 x 44 at `top: 50%; right: 0` with its own
-50% translate, resolved against the 27 x 40 tab's padding box; its used width
is reported untransformed, so the hovered comparison above is taken on the right
edge and the centre, where the units agree.

**Enter and Space.** The control focused with `focus()` and a real
`Input.dispatchKeyEvent`:

| key | card's own target | heart | checkbox | back links | page scrolled | errors |
|---|---|---|---|---|---|---|
| Enter | hidden | hidden | hidden | **3** | no | 0 |
| Space | hidden | hidden | hidden | **3** | **no** | 0 |

Focus survives the press and the ring is still the house ring.

**The turn.** Nine separate runs, one per delay, each a fresh document: hover,
click, sleep the delay, one clipped capture, so the delay is the delay rather
than a series whose captures stall the same main thread the turn is drawn from.
The reading is the card's left edge in the capture, expressed as a fraction of
its resting half-width about the card's centre.

| delay | 40 | 90 | 140 | 190 | 240 | 300 | 360 | 430 | 500 |
|---|---|---|---|---|---|---|---|---|---|
| drawn / rest | 1.000 | 0.939 | 0.681 | 0.275 | **0.261** | 0.681 | 0.912 | **1.000** | 0.993 |

Monotone down through the edge and monotone back, face-on by 430ms. My 0.261 at
240ms is grid-back-2's own 0.260. **A swap would read flat**: that lane measured
the `release` bug as a constant 0.967 through the whole turn, and nothing here
is flat.

**Reduced motion is a snap.** Four captures fired back to back straight after a
real click, on a 320 x 30 band through the card, reduced motion seeded before
the first script:

| frame | mean luminance | lit width |
|---|---|---|
| at rest, the front | 48.00 | 296 |
| first capture after the click | **37.15** | **296** |
| second, third, fourth | 37.15 | 296 |

The face changes between rest and the first capture and then holds; **the card
never narrows**, 296 in every frame.

**A turned card stays turned.** `/performers?sortby=name&perPage=40` at 1440,
one real click on card 1's tab, then real pointer moves and two full scroll
cycles. The reading is the card's own target and the number of back links:

| step | reading |
|---|---|
| after the flip | `hidden, 3` |
| after hovering two neighbours and coming back | `hidden, 3` |
| scrolled to the bottom, card 1 virtualised away | `visible, 0` on the card that is there now, 20 hits |
| back at the top | **`hidden, 3`** |
| after two full cycles | **`hidden, 3`** |
| flipped back with a second click | `visible, 0` |

20 hits, 20 flip controls, 916 nodes, one canvas and **0 uncaught errors**
through the whole sequence. The back's three media links are real anchors with
Stash's own hrefs and names, `/scenes/114257`, `/scenes/114100`, `/scenes/114101`
as "Scene 114257" and so on, and **the theme's own back gives the same three
hrefs for the same performer** when it is hovered before it is clicked.

### 2.7 An unset switch is on, and everything agrees about it

Three runs of `/performers?sortby=name&perPage=40` at 1440, `pre-clear.js`
removing the key from the profile first so "no key" is the state the reader
really sees:

| the key | reads | Stash's cards | canvas hits | flip tabs | canvases | the console line |
|---|---|---|---|---|---|---|
| **unset** | `null` | **0** | **20** | **20** | **1** | `drawing the WebGL grid` |
| `"0"` | `0` | **40** | 0 | 0 | 0 | `falling back to the DOM grid: setting off` |
| `"1"` | `1` | 0 | 20 | 20 | 1 | `drawing the WebGL grid` |

The unset and `"1"` runs are identical in **every field I recorded**, including
the seven Ascension badges, their ranks, their scores and their boxes to the
hundredth. Zero uncaught errors in all three.

On the settings page with no key stored the **Performer list toggle reads on**,
along with every other preview switch, so the switch UI, the bundle's own reader
and the console all say the same thing. The switch's help promises a fallback on
the Classic performer card, and that promise holds: with `refract.perfCardStyle`
pinned to `classic` the console reads `[refract-grid] falling back to the DOM
grid: classic performer card layout`, 40 DOM cards, no canvas, 0 errors. Light
mode falls back the same way, `[refract-grid] falling back to the DOM grid:
light mode`, 40 DOM cards, 0 errors.

---

## 3. The scroll, re-proved

Ten cycles at each width, each assigning `scrollTop = scrollHeight`, waiting
800ms, assigning 0, waiting 800ms, then reading the virtualiser's live count,
every hit-layer kind, whether every visible grid cell answers `elementFromPoint`
with a hit-layer element, the document node count and the running uncaught error
count.

| route | width | scrollHeight | cycles | live / hits / checks / flips / hosts | cells covered | nodes at top | uncaught errors |
|---|---|---|---|---|---|---|---|
| `/performers?perPage=250` | 1440 | 21,196 | 10 | **20 / 20 / 20 / 20 / 20 every cycle** | **15 of 15 every cycle** | 916, same as rest | **0** |
| `/performers?perPage=250` | 390 | 33,120 | 10 | **10 / 10 / 10 / 10 / 10 every cycle** | **6 of 6 every cycle** | 709, same as rest | **0** |

Each cycle traverses the whole list. The screenshot after the tenth cycle at
1440 reads **mean luminance 91.58** over the whole viewport, where a blank page
would read the page ground at about 20, and shows five columns of drawn cards
with their thumbnails, tier frames and sashes, stat strips, name banners, gender
glyphs, country captions and three Ascension read-outs.

The other stability items, all with 0 uncaught errors.

**Five cold loads** of `/performers?sortby=name&perPage=40` report an identical
row to the value: cardW 273.2, 5 columns, 20 live, 20 hits, 20 checks, 32 subs,
20 flip controls, 20 card hosts, 20 chip hosts, 7 badges, 6 glow textures, 20
thumbnails, 916 nodes, 1 canvas, `swallowed: 1`.

**Five click-in-and-Back rounds** leave exactly one root, one hit layer, one
host layer, one canvas, 20 live, 20 hits, 20 flip controls, 20 hosts and 916
nodes every time, with 1,207 nodes on the performer page in between.

**A zoom relayout** driven through Stash's own slider takes the grid from zoom 1
/ 252.67 x 378 / 20 live to zoom 3 / 384 x 575 / 12 live, and back to zoom 0 /
215.14, four times, with `glareParts` 2 and the texture count flat at every
stop.

**Stash's own pager**, driven by a real click on `»`, moves the grid to `p=32`
and rebuilds it with 20 live, 20 hits, 20 checks, 30 subs, 20 flip controls, 20
hosts and one canvas, with a clean scroll cycle after it and 911 nodes.

**The in-session search** filters 20 live to 9 with the right nine banners and
664 nodes.

**Three canvas switches at once**, all unset and therefore all on: `/performers`
gives `refract-grid-root` with 20 hits, `/scenes` gives
`refract-scenegrid-root`, `/tags` and `/studios` give `refract-eg-root`, one
canvas each, **0 errors on any of the four**.

**Resize, both directions.** Down through 1440, 968, 807, 600, 390 ends at cardW
171.10, 2 columns, grid mode, 10 live, 10 hits, 10 flips, 10 hosts, 709 nodes,
`scrollWidth` 390, **0 overlapping pairs over 46 targets**, hit test 24 of 24.
Up through 390, 600, 807, 968, 1600 ends at cardW 252.67, 6 columns, flex mode,
24 live, 24 hits, 24 flips, 24 hosts, 1,026 nodes, `scrollWidth` 1600, **0
overlapping pairs over 111 targets**, hit test 65 of 67. `scrollWidth` equals
`innerWidth` at every stop in both sweeps, one canvas throughout, **0 errors in
either direction**. The mobile breakpoint is read from one place and matches the
theme's: 768 is grid mode, 769 is flex.

**The sparse entity.** `/performers?q=Alehia`, a performer with no image, no
rating, no age, no O count and no scenes: 1 card, 1 flip control, 0 badges, 0
sub links, 1 canvas, 519 nodes, no stat strip drawn at all, 0 errors and no
not-drawn line.

---

## 4. New findings, ranked by how often a user would hit them

### 4.1 N1. The canvas gallery card back ignores the media-tray switch

**Steps.** Card back set to the gallery look, the media tray off (which is this
user's own stored value, `refract.cbTray = "0"`, and the body carries
`refract-cb-tray-off`). `/performers?c=(name EQUALS Elle Brooke)` at 1440, dark,
reduced motion. Hover the card, click the flip tab, move the pointer away,
capture the card's own 274 x 409 box on both builds.

**What happened.** The canvas draws the tray: a bordered panel across the lower
third with the head "TOP RATED SCENES", the library count "469 SC" and six
cells. The theme's back draws none, and its picture runs from the name banner to
the stat strip.

**The switch changes nothing at all on the canvas.** The same card captured with
the tray pinned on and pinned off:

| comparison | differing pixels (over 2 levels) | mean absolute difference |
|---|---|---|
| **canvas, tray off against tray on** | **0 of 112,066** | **0.000** |
| the theme, tray off against tray on | 29,802 of 112,066 | 15.771 |
| canvas against the theme, tray **on** | 57,680 of 112,066 | 6.884 |
| canvas against the theme, tray **off** | 72,068 of 112,066 | **20.285** |

So the canvas's back is byte-identical in both states while the theme's is a
different card, and the two builds agree three times as closely with the switch
on as with it off. The theme's own element is there to count: with the tray on
its back holds one `.refract-mb-tray` with 6 `.refract-mb-cell` children and the
head "Top rated scenes469 SC"; with it off, none.

**What should happen.** The canvas's gallery back should draw no tray when
`refract-cb-tray-off` is on the body, as the theme's does and as its own source
says it does.

**Why, and how I know it is a cache rather than a misread.** `back.ts` reads
`tray: !bodyHas('refract-cb-tray-off')` inside `readBackConfig()`, which is
correct. But `renderer.ts:701` initialises `backCfg: BackConfig =
readBackConfig()` as a class field, evaluated once when `GridRenderer` is
constructed, and the only other call is in `setCardSize`. `refract-cb-tray-off`
is written by `applyBackClasses()` at `refract.js:4591`, and that function's
only boot-time caller is the consolidated mutation watcher's debounced
`runAll()` at `refract.js:19814`, not `refractInit`. The card-element classes
(`refract-cb-hide-media`, `refract-pc-hide-back`, `refract-pc-hide-score`) go on
at `refractInit` through `applyCardElemClasses()` at `refract.js:4841`, which is
why those three are honoured and this one is not. The proof is the repair: after
a real click on the zoom slider, which calls `setCardSize` and therefore
`readBackConfig()` again, the same card's gallery back draws **no tray** and
matches the theme exactly. It is not a misreading of the class, it is a
configuration read one pass too early.

**How often a user hits it.** A library with no `Category: N` tags at all gets
the gallery back automatically, by refract.js's own chooser, so this is not only
for readers who picked the gallery look. It needs the tray switched off as well,
which is not the default. On this instance the back is the dossier, so a
stranger here never sees it; a stranger on a library with no category ratings
and this preference would. The same read also carries `hideHead`, `hideHero`,
`hideMedia`, `hideFoot`, `hideBack`, `hideMbTier`, `hideMbName` and
`hideMbStats`, and all of those come from `applyCardElemClasses` and so are
safe today; only the tray comes from the late writer. That makes the fix small
and the blast radius one switch, but the shape of the bug is one cached read
away from being eight.

**Rule.** P4, Stash and the theme own state and Refract's canvas owns
presentation: a preference the reader set must reach the drawing. CLAUDE.md's
settings architecture, where element visibility is the `CARD_ELEMS` table and
the body classes derive from it. And 10.1, because the canvas back is
pixel-identical in both states and only a comparison against the surface being
replaced finds it.

**Fix: build.** Either re-read `backCfg` when the card signature changes, as the
front's `cfg` already is, or have `refract.js` write `refract-cb-tray-off` from
`refractInit` beside the other element classes.

### 4.2 N2. At 390 the Scenes count link gave up the 44px height that round 3 closed

**Steps.** `/performers?sortby=name&perPage=40` and `/tags/52/performers` at
390 x 844, dark, both builds. The rects of the hit layer's own sub anchors.

grid-fixes-5 widened the country band to the whole strip row, which was round
4's N2 and is genuinely fixed, and split the strip row's height between the two
bands to do it. The country band went from 29.61 x 44 to **153.72 x 32.28**; the
Scenes band went the other way.

| | canvas now | canvas at round 4 | the theme |
|---|---|---|---|
| Scenes bands at 390, `/performers` | 41.27x44, 36.64x44, **30.09x32.30**, 34.88x36.56, **30.47x32.30**, **33.31x32.30**, 35.94x44, 34.88x44, 35.06x36.56, **33.17x32.30** | 41.27 x 44 | 41.44x24.84, 36.75x24.84, 30.22x21.06, 34.86x24.84, 30.59x21.06 |
| country band at 390, `/performers` | **153.72 x 32.28**, every card | 29.61 to 64.45 wide, 44 tall | 153.73 x 11.20 with an Ascension rank, **81.38 x 10.08** without |
| country band at 390, `/tags/52/performers` | **138.72 x 32.28** | **18.02** x 44 | up to 142.21 x 11.48 |

Six of ten Scenes bands are now under 44 on **both** axes where round 3 closed
the height half at 44 on all of them. The four that keep 44 are the cards with
no country, where nothing shares the row.

**What should happen.** 6.11's floor is 44 on both axes. The strip row at 390 is
about 64px tall and two stacked bands cannot both have 44 of it, so the honest
answers are either a taller strip row on a phone or a ruling that a 32px band is
the settled shape when two drawn links share a row.

**It is still a net gain and that is worth saying.** On every card at 390 the
canvas gives both links more area than the theme does on both axes: the Scenes
band is 32.3 tall against the theme's 21.06 to 24.84, and the country band is
153.72 x 32.28 against 81.38 x 10.08 on a card with no Ascension rank, which is
most of them. **0 overlapping pairs over 46 targets** at 390 on `/performers`
and over 59 on `/tags/52/performers`, and every in-viewport target answers
`elementFromPoint` with itself, 24 of 24.

**Rule.** 6.11's 44px touch floor.

**Fix: build, or a ledger row** if 32px is the settled shape. It is a row rather
than a blocker: the canvas beats the surface it replaces on this axis at every
width I measured.

### 4.3 N3. A floating tier's bob still leaves the Ascension read-out at the resting row

**Steps.** `/performers?sortby=name&perPage=40` at 1440, default motion, both
builds, performer 5 (Abella Danger, Legendary).

**What happened.** The canvas badge box reads **257.09, 903.55, 24.41 x 11.20**
against the DOM's **260.62, 901.83, 25.23 x 11.58**: 3.53px in x, 1.72px in y
and 3.4 per cent in size, because the DOM card is caught mid-bob at scale 1.034
and the canvas host sits at the card's resting row while the drawn card floats
around it. The other six badged cards on the same page agree to 0.03px.

**What should happen.** The read-out should ride the card it belongs to.

**This is already a ledger row** (opened by grid-fixes-5 §5, extended by
grid-hosts item 4) and is confirmed still open with a number rather than closed.
Under reduced motion the tiers do not float at all and the divergence is zero.
The same gap applies to the hit layer, which also does not follow the per-frame
transform, and the reason it is not built is stated: a per-frame write to four
inline styles per card is the document-wide churn this rebuild exists to remove.

**Fix: ledger row, unchanged.**

### 4.4 N4. Two stale sentences, both documentation

`grid/src/settings.ts`'s comment above `knownGaps()` still says "`refract.js`'s
Performer list row names four gaps ... and this list named one of them", quoting
the four clauses verbatim as the source of truth. The row names none now,
`knownGaps()` returns none, and the console prints no line. The comment is the
only place on the surface that still says the canvas card is missing the tilt,
the back, the rank and the hover lists.

And the ledger's popover row says "on `grid/` the hit-layer elements carry **no
`title` at all**, only `aria-label`". They carry **20**, all of them "Flip card",
which is the DOM tab's own `title` reproduced, and the card hosts carry
Ascension's 7 tooltips, exactly matching the DOM's 7. The same row's premise is
also now inverted on this surface: the tag hover list is present on the canvas
and absent on the theme's shipped card.

**Fix: design, two sentences.**

---

## 5. What passed

The fix lane does not need to re-verify any of this.

**Geometry.** Card x and width, canvas against DOM, at 1440: `/performers`
273.19 x 408.80 against 273.19 x 408.78, first row at x 17.00 against 17.03;
`/tags/52/performers` and `/studios/315/performers` 267.19 on both. A single
result centres identically. The hovered card matches the theme's hovered card to
0.03px on every axis at 1440.

**Targets.** At 1440 on `/performers`: 92 targets, **0 overlapping pairs**, hit
test 45 of 46, the one miss a sub under the sticky pager. At 1440 on
`/tags/52/performers`: 98 targets, 0 overlapping pairs, 19 of 20. At 390: 46 and
59 targets, 0 overlapping pairs, 24 of 24 and every in-viewport target hit. At
769 the six misses are the theme's own bottom dock covering the last visible
row, and the DOM grid at the same width has **seven** misses at the same
coordinates, so the canvas is strictly better there.

**Links.** Every sub link carries a real `href` and a real accessible name:
"Performers from US", "Scenes with Aaliyah Hadid". On `/studios/315/performers`
the Scenes hrefs carry the studio criterion through, so the chip goes where the
DOM card's chip goes rather than to a different list.

**Modes.** Lite honoured: signature `tl-s-----`, glow textures 6 to **0**, 24
thumbnails still drawn, 24 flip controls, 1,026 nodes, no hover lift at all, 0
errors. Reduced transparency honoured: signature carries `r`, 1 canvas, 24 flip
controls, 0 errors, and the tilt correctly still runs because transparency is
not motion. Reduced motion honoured: signature `t-ms-----`, tilt inactive with 0
renders, 0 DOM glare nodes, the flip a snap. Light falls back with one line, 40
DOM cards, 0 errors.

**The favourite path.** Covered in section 2, including the failure path and its
toast. The canvas heart carries `aria-pressed`; Stash's own button carries none.

**Voice.** The surface's own strings are British and sentence case: "Add X to
favourites", "Remove X from favourites", "Select X", "Scenes with X",
"Performers from US", "Flip card", "Scene 114257", and the failure toast's
"Could not add X to favourites. Press the heart again to retry." No emoji, no em
dash and no jargon anywhere.

**Console.** Zero uncaught errors in every run in this round except the one the
ledger already records: the failure-path run picked up
`Cannot read properties of undefined (reading 'findScene')
@plugin/stashUserscriptLibrary...`, which belongs to another plugin and appears
with the switch off too. `swallowed: 1` per load is stash-tv's
`ConfigurePlugin`, and the one `console.error` per load is Apollo complaining
that the guard swallowed it. **No `PixiJS` or `ImageSource` line on any run.**

---

## 6. The open ledger

Rows naming this surface, checked on this build.

- **"The canvas grids ship as PREVIEWS in 1.25.0, with three things a user can
  do on the DOM card that a canvas card does not draw."** **Retire the row for
  this surface.** All three are drawn and measured in sections 2.2 and 2.3, the
  switch defaults on, the switch help names no gaps and the console prints no
  not-drawn line.
- **"The canvas hover does not draw the theme's 3D tilt or its glare, on any of
  the three grids."** **Closed for this grid** (section 2.5). The row still
  covers the entity grids and the scene grid and should be narrowed rather than
  removed, and its remaining item, the entity grids' switch help in
  `refract.js`, is not this surface's.
- **"Hover popovers behind a card's counts are absent on every canvas grid."**
  **Closed for this grid, and the row's clause about this grid is now wrong
  twice over.** Finding N4.
- **"The favourite vignette under reduced motion, and where the static hearts
  land."** **Still true.** I did not re-measure the heart counts; nothing in the
  six lanes touched that path.
- **"`stash-perf-empty` has no CSS rule."** **Still true.** Nothing in `css/`
  matches the class.
- **"A floating tier's per-frame bob is not followed by the hit layer or the
  host."** **Still true, with a number.** Finding N3.
- **"Canvas shadows are DEVICE pixels, not user units."** Not re-checked; no
  lane in this round touched `plate.ts`'s shadow composer beyond the strip's own
  two-pass chain, which section 2.4 measures as correct.
- **Suggested new rows.** (1) N1, the gallery back's cached configuration and
  the late `refract-cb-tray-off` class, with the `setCardSize` repair as the
  diagnosis. (2) N2, the Scenes band's height at 390, with the reason the two
  bands cannot both have 44.

---

## 7. What I could not exercise, and why

- **Frame cost.** grid-tilt and grid-back both measured the tilt's and the
  back's per-frame cost and both read the same median to the hundredth of a
  millisecond as the build before them. I did not reproduce those numbers; the
  runs in this round each load a single build, so a before-and-after frame
  comparison was not available without a dev plugin, and this lane installs
  none.
- **A hardware wheel or trackpad.** Scrolling was driven by assigning
  `scrollingElement.scrollTop`, which fires the event the virtualiser listens
  to, over 20 full cycles at two widths, plus the real clicks on Stash's own
  zoom slider and pager.
- **Flipping the switch mid-session.** The `-on` and `-off` seeds lock the key
  on `Storage.prototype` precisely so the server pull cannot undo it, which also
  means a probe cannot flip it. The mount and unmount paths were exercised
  instead by five click-in-and-Back rounds, four zoom relayouts, one in-session
  search and one pager jump.
- **Light mode on the canvas.** Falls back by design; the fallback line, its 40
  DOM cards and its zero errors were all read, and 10.3 says light mode cannot
  honestly be measured by toggling the body class from a probe.
- **Decimal rating mode and the card customiser's element roster.** The instance
  is on stars and changing the server's rating system would be a write; the
  roster chips carry no matchable label, as in every earlier round. The drawn
  strip was compared against the DOM's under the user's own `refract.pcPills`
  instead, and the pills list was pinned once, through a swallowing prescript,
  to reach the tag slot.
- **The gallery back's own nineteen-window parity table.** grid-back-2 measured
  it; I measured the face as a whole against the theme's under the same locked
  seeds and found the tray fault, and the rest of that face agrees with the
  theme at MAE 6.88 with the tray on.
- **One capture race of my own, recorded so nobody chases it.** My first
  screenshot of the DOM grid at 390 came back blank. Two re-runs of the same
  command read 40 DOM cards and mean luminance 84.96 and 84.89 against the
  canvas's 85.64, so it was my capture landing before paint and not a fault in
  either build.
