# Review round 6: the WebGL studio, tag, group, gallery and image grids, the default

Reviewed on the deployed 1.25.0 candidate in
`C:\Users\ethork\.stash\plugins\refract\`. Before any measurement all 43
deployed `.js`, `.css`, `.yml` and `.woff2` files were compared against the
blobs at `entity-pages` `e2e9c0a` with `\r` stripped from both sides: **43
identical, 0 different, 0 not in the tree**. `refract.js` alone fingerprints
`98cef280c9ce`, the bundle under review
`grid-entities/dist/refract-entitygrids.js` **`ff6981aea856`** and its sheet
**`aa2b6ab88d78`**, which are the two hashes
`docs/briefs/entitygrids-ship/BUILD_LOG.md` names as the build every number in
it describes. Both are still those hashes after my runs, and
`DEPLOYED_FROM.txt` holds no line I wrote.

**One file changed under me mid-run, and it is the one the brief warned
about.** `DEPLOYED_FROM.txt` gained a line at 14:16 naming
`f94b3a1 (overseer, v1.25.0 candidate, gate fixes + reduced transparency)`, and
re-running the file comparison afterwards gives **42 identical, 1 different**:
`css/01_tokens.css`, whose deployed copy now hashes `b5fb9e7d7038`, which is
`f94b3a1`'s blob exactly. The harness fingerprint (refract.js plus every
`css/*.css`) is therefore **`31f850f74b4f` on my runs before 14:16 and
`a52bc6fe1390` after**, and I am saying so rather than claiming one build.
What the change does is bounded and I checked the bound rather than trusting
it: the whole of it sits inside
`@media (prefers-reduced-transparency: reduce)` (the blur ladder's twelve
tokens go to `none` plus one universal `backdrop-filter: none !important`
arm), so no run without that feature emulated can be affected, and nothing in
`grid-entities/` moved at all. The headline numbers measured before 14:16 were
re-run on `a52bc6fe1390` and are identical: the image card's lightbox click
(0 to **59**, header 2 / 40, carousel 156201-156203, Escape to 0), the
gallery scrubber's nine-step walk (**2, 8, 15, 22, 28, 35, 42, 48, 55**), the
image chin on the mixed row (**382.33** x4, 398.44, 698.73, **682.64** x4) and
the leaning corner (drawn 7.03, 133.11, 288.09 x 301.16 against a hit rect of
7.03, 133.13, 288.08 x 301.14, zero sides outside). See section 4 for the two
reduced-transparency readings, which did not disagree.

`entity-pages` has since moved to `49211c9`; the diff `e2e9c0a..49211c9` is
one documentation file, four inserted lines.

One server: the user's own library behind the auth proxy on **:9998**, read
only. Probe port 9244, `PROBE_LANE=review6-entitygrids`, a copy of
`tools/measure/probe.js` and `tools/measure/stamped.sh` with 9223 changed to
9244 and nothing else, plus `tools/measure/entity/` beside them because
`stamped.sh` reads `entity/pre-light.js` from its own directory. No private
probe feature was written: the pointer work is the shared `PROBE_HOVER` and
`PROBE_ACTIONS`, the clicks the shared `PROBE_CLICKS` and `PROBE_ACTIONS`, the
keys the shared `PROBE_KEYS`, the widths the shared dimension argument and
`PROBE_RESIZE`, the conditions the shared `PROBE_MEDIA`.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js`, then any condition prescript or read-path fixture, then **at
most one** seed. **The primary runs carry no seed at all**: the switch defaults
on (`refractOwnedSurfaceOn` returns true for anything but `"0"`),
`localStorage.getItem('refract.webglEntityGrids')` reads `null` on every
primary run below, and the grid draws. The `-off` seed is used only for the
DOM control.

Three read-path fixtures were needed and are reproduced from the lanes that
wrote them (`pre-fx.js` and `pre-relfx.js` from
`docs/briefs/entitygrids-inventory` and `docs/briefs/entitygrids-hosts`,
`pre-n4both.js` from `docs/briefs/entitygrids-ship`): nothing on this library
has a tagged studio, a tagged gallery, a group with tags or scenes, a studio
logo on a gallery or image, or an image preview clip. Each rewrites the GraphQL
response in the browser before Apollo caches it, so the DOM card and the canvas
card are handed the same record, and each reports how many records it touched
(`__egFixture`, `__egRelFixture`, `__egN4`), so a run that measured an
unfixtured page cannot be mistaken for one that measured a fixtured one.
Nothing was written on the server or in browser storage.

`{ configuration { ui } }` on :9998, read after the runs: 10 top-level keys,
**52** under `refract`, and **no `own*` key and no `webgl*` key** anywhere in
either. Nothing to remove.

The only body the guard swallowed on any run is stash-tv's own
`ConfigurePlugin`, one per load ("swallowed: 1"), and that swallow is also the
only `console.error` on every run (Apollo complaining that the stubbed
`{"data":{}}` reply is missing `configurePlugin`). It appears with the switch
off as well and is not a finding.

Nothing in the repo changed but this file. Nothing was deployed.

## 1. Verdict

**All five lists are safe to ship as the default, and a stranger's first load
of each is at least as good as the 1.24 DOM grid in everything they can see
and in all but one thing they can do.** The two inventory holes that failed
round 5 are closed properly rather than approximated: a real click anywhere on
an image card's picture takes the document from 0 to **58, 59 and 59**
`Lightbox` nodes on cards 0, 1 and 2, with the same page indicator and the
same carousel as the theme's own card and the route unchanged, and a real
Escape returns both builds to 0; and a real pointer along a gallery cover's
bottom 20px names the same frame as the theme at seven of nine steps, paints
its marker on the same five pixel rows to within two grey levels, and a click
at the same x lands on the same image page on both builds. Thirty cold loads
reported thirty times with every figure identical to two decimal places and
the spread of the grid area's mean exactly zero, so round 5's one-in-seventeen
blank grid did not reproduce.

What would embarrass the author first is the **group card's related-group
chip, the one click-through on this surface that Stash has and the canvas does
not**: Stash draws the two counts as two real anchors to two filtered group
lists, and the canvas draws one button whose `href` is `null`, so with
sub-groups and no containing groups a real click on it does nothing at all and
opens nothing. Second is a documentation point rather than a defect: the
scrubber parity figure the build log prints (eight of nine) is a property of
the DOM control and not of the canvas, because the theme tilts the card the
pointer is on and Stash divides by the projected box, so my canvas run
reproduced the lane's nine indices exactly while my DOM run read a different
first step. Third is that the switch help still says "Same cards", which is
now true of everything a user can see and one click short of true of what they
can do.

## 2. Re-verification

My number is beside the lane's in every row.

### The build log's items, item by item

| # | Item | Status | Measured here |
|---|---|---|---|
| N1a | The image card's picture opens Stash's lightbox on a real click, as `initImageCardLightbox` does; Escape closes it | **Closed** | `/images?perPage=40`, 1440 dark, no seed, a real pointer onto the picture then a real click then a real Escape. Canvas: card 0 **0 to 58** `Lightbox` nodes, header "1 / 40", carousel 156201, 156202; card 1 **0 to 59**, "2 / 40", 156201-156203; card 2 **0 to 59**, "3 / 40", 156202-156204; route unchanged on all three, Escape back to **0** on all three. The DOM build, the same points: **58, 59, 59**, the same headers, the same carousels, the same route, Escape to **0**. Every figure in the lane's table, including which image the carousel is centred on. Zero errors on either build, and the canvas opened it on the first attempt on every run |
| N1a | The glyph's box and its hover | **Closed** | The canvas's own readout at rest: index 0, **138.20, 251.61, 30.80 x 30.80, alpha 0**. Hovering card 1 moves it to **421.40** and takes alpha to **1**. The DOM's `.preview-button svg` at rest: card 0 **138.22, 491.61**, card 1 **421.41, 491.61**, card 2 **704.59, 491.61**, all at `opacity: 0`, going to 1 on the hovered card only. The x agrees to **0.02px** on all three and the y differs by exactly **240.00** on all three, which is the DOM's own `top: 240px` displacement that both the review and the lane recorded as a CSS lane's row. The canvas's target box is `307.19, 149.14, 259.19 x 194.39` against the DOM `.image-card-link`'s `307.22, 149.14, 259.19 x 194.39`, and `cursor: zoom-in` where the DOM inherits the link's pointer |
| N1b | The gallery cover's scrubber on the bottom 20px, with the frame index and the marker fraction | **Closed, with my own number beside the lane's** | `/galleries?perPage=40`, 1440 dark. Strip boxes, canvas against DOM: card 1 **312.09** against 312.11, card 2 **595.30** against 595.30, card 3 **878.50** against 878.48, every one **249.39 x 20** against 249.41 x 20, `cursor: col-resize` on both, **24** live strips of 25 on the canvas against the DOM's 39 of 40 (the one gallery with no images has none on either). The nine-step walk at y 326: canvas **2, 8, 15, 22, 28, 35, 42, 48, 55** with marks 4.92, 14.75, 26.23, 37.70, 47.54, 59.02, 70.49, 80.33, 91.80, which is the lane's canvas column to the digit and which reproduced again on the later build; the DOM read **1, 9**, then the same seven, so **seven of nine agree** here where the lane read eight of nine, and the step that moved is the DOM's. See new finding 2 |
| N1b | The marker's band | **Closed** | A redness scan (R minus the mean of G and B) left of the marker's edge minus right of it, row by row, card 1 mid-scrub at x 435. Canvas rows 333 to 337: **100.7, 112.5, 111.9, 110.6, 108.5**. DOM, the same five rows: **112.0, 112.5, 111.6, 110.9, 107.7**. Five rows, the same five rows, within two grey levels from row 334 down; at rest those rows read 8.8 and 7.9 |
| N1b | The click lands on the same image page | **Closed** | Canvas at x 315 gives frame 2 and lands on **`/images/156203`**; the DOM at x 315 gives frame 1 and lands on **`/images/156203`**. Canvas at x 435 gives frame 28 and **`/images/156229`**; the DOM, displaying frame 30 in that run, also lands on **`/images/156229`**. The picture really is replaced: the cover box differenced between hovered-on-the-cover and hovered-on-the-strip reads **46.98** grey levels on the canvas and **48.19** on the DOM |
| N1b | Only the bottom 20px scrubs | **Closed** | A pointer at (435, 250), the middle of card 1's cover: canvas `scrub.active` **false** and `elementFromPoint` returns `A.refract-eg-hit`; DOM indicator `bottom: -20px` and `elementFromPoint` returns `DIV.preview-scrubber`. The elements differ and the behaviour does not: neither build scrubs above the strip, and on the canvas the top of the cover is the card's own link, which is where the DOM's click goes too |
| N2 | The image chin within 0.06px on a mixed row | **Closed** | `/images` filtered to tag 2675, 1440 dark, no fixture. DOM `.card-popovers` y against canvas first chip y, the first ten cards: 382.31/**382.33** four times, 398.41/**398.44**, 698.67/**698.73**, 682.58/**682.64** four times. **All ten within 0.06px**, against eight of ten at 16.13 to 16.15 before. The cause is confirmed on the live card: every one of the ten reports `margin-top: 0px` on its `.card-section`, the four one-line ones included. The two routes that hid it still agree (`/images?perPage=40` 398.41/398.44, `/images?sortby=title` 382.31/382.33) |
| N2 | The gallery half of the same ruling | **Confirmed sound** | `/galleries?perPage=250` at 1440x1900 so rows 2 to 4 are in view without scrolling. Those three rows really are mixed and the DOM's one-line cards really do carry **`margin-top: 16.0938px`**; all five chins land on one line on both builds, DOM against canvas **1011.50/1011.58**, **1328.02/1328.14**, **1644.53/1644.69**. So `stretchAbove` is correct for `gallery`, and `spec.ts`'s comment now names the type that carries the rule, where the rule lives, and what the live image card computes instead |
| N3 | The studio and group tag chip at the DOM's 57.95 x 29, with the card height following | **Closed** | `pre-relfx.js` (250 studios, 1 group rewritten). Studio card 0 at 1440 dark: DOM **124.64, 373.03, 57.95 x 29**, canvas **124.63, 373.05, 57.94 x 29**; card height DOM **290.89**, canvas **290.91**. Card 1's chip DOM 439.05, canvas 438.88, the **0.17** the lane attributes to the centred row and the text-metric ledger row. At 390: DOM 76.97, 351.48, 57.95 x 29 and height 306.98; canvas 76.97, 351.50, 57.94 x 29 and height 307.00, all three chips still on one line on both. At 1440 light: identical numbers. Unfixtured the card is **285.89** against **285.91**, unchanged. Group card fixtured: **415.78** against **415.80**. The DOM chip's parts are the lane's: `padding: 3px 10.5px`, `font: 600 14px/21px`, radius 12px, `rgb(192, 132, 252)`, svg 14 x 14 at `margin: 0 7px 0 5.6px`, span 8.36 wide |
| N4 | The group chip labels | **Closed, all three cases** | `/groups` at 1440 dark. containing 1, sub 0: **"1 Containing Group"**, `aria-haspopup` true. containing 1, sub 2 (`pre-n4both.js`, 1 record touched): **"1 Containing Group, 2 Sub-Groups"**, haspopup true. containing 0, sub 2: **"2 Sub-Groups"**, haspopup **absent**. `title` and `aria-label` carry the same string in all three. The list behind it is still Stash's own: `fade hover-popover-content show popover bs-popover-bottom` holding `fart (part one)` with `/groups/1` and `/groups?c=(...containing_groups...)&sortby=name` |
| N5 | The tilt grace keeps the hover at a leaning corner | **Closed** | `/studios?perPage=250` at 1440 dark, a real pointer held at each corner. Drawn card against its own hit rect: (25, 150) **7.03, 133.11, 288.10 x 301.16** against **7.02, 133.13, 288.09 x 301.16**; (275, 150) 11.86, 133.18, 288.24 x 300.86 against 11.86, 133.19, 288.23 x 300.86; (25, 420) 7.03, 135.93 against 7.03, 135.94; (275, 420) 11.87, 136.14 against 11.86, 136.14. **Zero sides outside at all four**, the rect tracking the drawn card to 0.02px. The review's own pair: at (25, 150) then (9, 150) the canvas **keeps** card 0 hovered with the tilt active and the drawn card at 7.09, 133.03, 287.68 x 301.61, where the DOM card reads 7.12, 133.03, 287.66 x 301.58 with 250 glare nodes |
| N5 | The hand-over, and the clamp | **Closed** | A real pointer walked across the gutter at y 280 in 3px steps from x 282 to 309. Canvas: card 0 six times then card 1 four times, switching at **x 300**. The DOM: the same sequence, switching at the same x. No step belongs to neither card on either build. Card 0's grown rect reaches **297.63** at its furthest right and card 1's card begins at 300.19; card 1's grown rect reaches **292.77** at its furthest left and card 0's card ends at 290.19, so neither grace ever covers a pixel of the other's card |
| N5 | The conditions with no lean | **Closed** | lite: tilt **false**, hit rect at the resting **17, 142.14, 273.19 x 285.91** against the DOM's 17.03, 142.14, 273.19 x 285.89 with `transform: none`, zero glare nodes on both. Reduced motion: tilt **false**, rect **11.54, 136.42, 284.11 x 297.34** against the DOM's 11.57, 136.42, 284.11 x 297.33 with `matrix3d(1.04 ...)`, scale only, zero glare on both. 390: tilt true, **0 sides outside** (drawn 16.34, 97.82, 179.08 x 297.42 against rect 16.33, 97.83, 179.08 x 297.41). 1440 light: 0 sides outside. Reduced transparency: canvas draws, tilt active, the same box as the plain dark run, zero errors |
| N6 | Thirty cold loads | **Closed, and better than the lane's run** | Thirty cold loads of `/studios?perPage=250` at 1440 dark, each a fresh Chrome profile, no seed. **Thirty of thirty reported**, where the lane had 29 of 30 and one probe refusal. Every figure identical: 1 canvas, **25** hits, **36** counts, **0 DOM cards**, 25 live cards, 25 thumbnails, 25 plates, 1 glass texture, `totalH` **14783.476**, `PluginApi` present, key `null`, **0** uncaught errors, **0** console lines matching error / fail / exception / not drawn, 1 console error (the guard's). Grid area (`0, 130, 1440 x 870`) mean **37.16** sd **33.61** and whole frame **36.32** sd **32.07** on all thirty, the spread across loads exactly **zero**. Round 5's finding 6 did not reproduce |
| - | The element inventory table's two new rows | **Confirmed** | Live by default with no seed: `/images?perPage=40` draws **25** `.refract-eg-preview` targets on a 25-card viewport, `/galleries?perPage=40` draws **24** `.refract-eg-scrub` strips, and the three other types draw neither. The nested routes follow: `/studios/1026/images` 30 preview targets on 30 cards, `/studios/1026/galleries` 4 strips on 4 cards |
| - | Both new controls go where Stash's own go | **Closed** | With a selection running, all **25** preview anchors take the `hidden` attribute, `elementFromPoint` at a picture's centre returns `A.refract-eg-hit`, and a real click there **adds the card to the selection** (Stash's toolbar 1 to 2) on the canvas exactly as on the DOM, where React removes the 40 `.preview-button` nodes outright. The gallery strip is NOT hidden by a selection on either build, and a real click in it adds to the selection (1 to 2) on both rather than navigating |
| - | The moving preview still plays under the new target | **Closed** | `/images` filtered to studio 2358 with `pre-fx.js` (40 logos, 4 clips, reported by the fixture), a real pointer on card 0: `active true, index 0, src /scene/99308/preview, ready 4, paused false, drawn true, loaded true, attached true, frameLum 140.06 against coverLum 93.24, held 0, inDocument 0`, the lane's own figures, with the magnifier drawn at alpha 1 over the same picture at the same moment. `<video>` nodes in the document **0**, and 894 document nodes against the DOM's 2108 on the same route |

### Round 5's findings

| # | Round-5 finding | Status | Measured here |
|---|---|---|---|
| 1 | The image list loses the only way into the lightbox, and the gallery list the cover scrubber | **Closed** | N1a and N1b above, measured end to end on both builds |
| 2 | The image card's chin 16.1px low on a mixed row | **Closed** | N2 above, all ten cards within 0.06px |
| 3 | The tag chip 34px narrower and 5px shorter | **Closed** | N3 above |
| 4 | The group chip labelled "1 Sub-Group" over a list of containing groups | **Closed** | N4 above, all three cases |
| 5 | The drawn card leans outside its hit rect and a pointer there drops the hover | **Closed** | N5 above, zero sides outside at four corners and a monotonic hand-over |
| 6 | One cold load in seventeen captured the grid empty | **Not reproduced in thirty more** | N6 above, thirty of thirty identical. Nothing to carry |

### Round 5's own re-verifications, spot-checked again

| # | Finding | Status | Measured here |
|---|---|---|---|
| N1/N1b | The tilt and its glare, per card type, no glare on an image card | **Still closed** | `/studios?perPage=250` at (25, 150): drawn **7.03, 133.11, 288.10 x 301.16** against the DOM's 7.02, 133.10, 288.11 x 301.16, `rotateX -5.61 rotateY 5.59`, glare parts 2. Zero glare parts and zero `.stash-tilt-glare` nodes under lite and under reduced motion, on both builds |
| F1 | The mouse can enter selection mode, and the canvas is the easier of the two to hit | **Still closed** | `/studios?q=vixen`, a real click at (41, 194): the canvas selects card 0 and Stash's toolbar reads **1**; the DOM build **navigates to `/studios/2343/scenes`** instead, selecting nothing, exactly as round 5 measured, because the tilted card's checkbox is not under that point |
| N3 | A count chip follows its link | **Still closed** | The studio card's count chips are real anchors on the canvas carrying the DOM's own hrefs character for character: `/scenes?c=(...studios INCLUDES 2343 Pole Vixens...)&sortby=date` and `/performers?c=(...)&sortby=name` on both builds. See new finding 1 for the one card type where the DOM chip is an anchor and the canvas chip is not |
| R5 | Count chips are in the tab order and ringed | **Still closed, and the new control joins them** | A 46-press Tab walk on `/images?perPage=40`. Both builds share the same **40 pre-grid stops**. The canvas then gives, per card, `A.refract-eg-hit`, `BUTTON.refract-eg-check`, **`A.refract-eg-preview`**, then one `BUTTON.refract-eg-count` per chip, every stop at `rgb(192, 132, 252) solid 2px` with `outline-offset 2px` and `:focus-visible` true. The new preview stop's accessible name is "Open &lt;title&gt; in the lightbox"; the DOM's equivalent stop is a `BUTTON.btn.btn-primary` with **no accessible name at all**, and so is the `A.image-card-link` beside it. The gallery strip is a tab stop on neither build, which is Stash's own shape |
| R6 | Thumbnails softer than the DOM's | **Reproduced, unchanged** | Mean absolute first difference per axis inside the picture box inset 4px, canvas over DOM, page one at 1440 dark. `/tags?perPage=250`: the two photographic covers **0.853 / 0.842** and **0.817 / 0.766**, the three flat generated covers 0.999 to 1.002. `/images?perPage=40`: **0.924** to **0.992** over five covers. Identical to round 5's readings, so the ledger's floor is still at least 0.766 |
| R7 | No preview key on the server | **Still gone** | 52 `refract` keys, no `own*`, no `webgl*`, read after every run |

## 3. New findings, ranked by how often a user would hit them

### 1. On a group card the related-group chip has no destination, where Stash's has two. Build, P6.

**Steps.** `/groups` at 1440 dark with `pre-relfx.js`, and again with
`pre-n4both.js` beside it for the two cases this library cannot produce. Click
the third chip. Switch off, read the same chip's hrefs.

**What happened.** Stash renders the two related-group counts inside one
`span.related-group-popover-button` as **two real anchors**, and which are
present follows the data:

| containing | sub-groups | Stash's anchors |
|---|---|---|
| 1 | 0 | one, to `/groups?c=(%22type%22:%22sub_groups%22,...id 1 fart...)&sortby=name` |
| 0 | 2 | one, to `/groups?c=(%22type%22:%22containing_groups%22,...)&sortby=name` |
| 1 | 2 | **both** |

The canvas draws one `BUTTON.refract-eg-count` for the sum with **`href: null`**
(`spec.ts` sets it so explicitly). Measured: with containing 1 and sub 0 a real
click on the chip leaves the route at `/groups?sortby=name` and opens the
containing-groups popover; with containing 0 and sub 2 a real click leaves the
route unchanged, opens **no popover**, and `aria-haspopup` is absent, so the
chip does nothing a user can observe. The popover's own item does carry a link,
but it is a third destination (`/groups?c=(...containing_groups INCLUDES 1...)`,
that group's sub-groups), so neither of Stash's two filtered lists is reachable
from the canvas card.

This is specific to the one count Stash makes a link on this card type, and the
rest of the row matches exactly: the group card's scene count and tag count are
`DIV`s holding a hrefless `BUTTON` on the DOM too, and on a studio card every
count chip is a real anchor on both builds with identical hrefs. The O counter
is a readout on both builds here as well, and not only on the image card round
5 tested: a real click on the canvas chip and on each half of the DOM's
`.count-button.increment-only` on `/studios?q=vixen` sent no mutation on
either, the guard catching only stash-tv's `ConfigurePlugin` (Stash renders
`OCounterButton` on a studio card with no `onIncrement` and no
`onValueClicked`, so its two buttons have no handler).

**What should happen.** P6: nothing Stash could do before may become impossible
after. The honest fixes are the two the lane already named - either draw the two
counts separately, as Stash's are, which also closes the 28.89px horizontal
offset the lane recorded, or give the single chip the href of whichever half it
names, which needs two targets anyway when it names both. Failing either, the
row belongs on the ledger with the number beside it, because the switch help
says "Same cards" and this is the one thing on the surface a user could do
before and cannot now.

**Cost.** Zero on this library, which has one group with no real container and
no sub-groups. The point of the feature on a library that uses groups, and
unlike round 5's findings 3 and 4 it is a lost click rather than a wrong size
or a wrong word.

### 2. The scrubber's parity figure belongs to the DOM control, not to the canvas. Documentation.

**Steps.** `/galleries?perPage=40`, 1440, dark. A real pointer walked along card
1's strip at y 326 in nine 30px steps from x 315 to 555, reading the drawn frame
and the marker fraction at each, both builds.

**What happened.** The canvas read **2, 8, 15, 22, 28, 35, 42, 48, 55**, which
is the build log's canvas column to the digit, on two separate runs against two
different deployed fingerprints. The DOM read **1, 9, 15, 22, 28, 35, 42, 48,
55** where the build log's DOM column reads **2, 9, ...**, so my run agrees at
seven of nine steps and the lane's at eight, and the value that moved between
the two runs is the theme's, not the bundle's. The reason is in the bundle's own
comment: Stash divides `offsetX` by the **projected** width of a strip inside a
card the theme tilts in 3D, so the DOM's reading depends on where the lean
happens to be when the frame is sampled. Measured at the same pointer
positions, the DOM's strip rect slides from **305.47** to **306.89** across the
walk while the canvas's sits still at **307.11**. At x 435 in the click run the
DOM displayed frame **30** and still navigated to `/images/156229`, which is
frame 28's page, so Stash's own displayed frame and its own click target can
disagree under the tilt where the canvas's cannot.

**What should happen.** Nothing in the build. The build log's "eight of the nine
agree exactly and the ninth is one frame in 61" reads as a property of the
canvas and is a property of a control that is not deterministic; the sentence
should say which build moved, or quote the canvas's nine values as the
reproducible half. It matters because the next round will re-run this walk and
read a third number.

**Cost.** None to a user. One claim a future reviewer would otherwise file as a
regression.

### 3. The switch help says "Same cards" and one card is not the same. Design, words.

**Steps.** Read `refract.js` line 3468.

**What happened.** The help text is "Draw those five lists in one piece instead
of a card at a time. Same cards, same toolbar, same filters. Takes effect the
next time one of those lists loads." Round 5's N1 made that sentence conditional
on the two inventory holes being drawn; they are, and the lane correctly
concluded the sentence had become true. Finding 1 makes it one click short of
true on the group card, and a default a stranger never chose is exactly where
that sentence does the most work.

**What should happen.** 6.21, a control says what it does. If finding 1 is
fixed, nothing; if it is carried to the ledger, the sentence needs to stop
claiming the cards are the same, in one clause, naming the group card's
related-group count. `refract.js` is not the grid lane's file, which is why this
is its own row rather than a note inside finding 1.

**Cost.** Any user who reads the setting. It is the only place the theme could
tell them.

## 4. What passed, so the fix lane does not re-verify it

**The default.** Eight routes with NO seed, the key reading `null`, dark and
light: `/studios?perPage=250`, `/tags?perPage=250`, `/groups`,
`/galleries?perPage=40`, `/images?perPage=40`, `/studios/1026/galleries`,
`/studios/1026/images` and `/studios/505/childstudios`. One `.refract-eg-root`,
one `<canvas>`, **zero DOM cards**, **zero `<video>` elements**, zero uncaught
errors, no horizontal overflow, and exactly one console line each,
`[refract-entitygrids] <kind>: drawing the WebGL grid`, with **no not-drawn line
anywhere**. `/groups` correctly draws no favourite and `/galleries` and
`/images` correctly draw none either.

**Mouse selection.** `/studios?q=vixen` at 1440: a real click on card 0's
checkbox selects it and Stash's own toolbar reads **1**; a click on card 1's
body **2**; a click on card 2's body **3**; clicking the three back in reverse
returns the toolbar to its filter controls (2 of them, from 0 during the
selection) and ends selection mode, with the route never leaving the list.

**Resting-row parity**, row 1 (`0, 120, 1440 x 340`), mean absolute difference,
canvas against DOM, with round 5's and the lane's figures beside mine.

| route | dark, mine | round 5 | the lane | light, mine | round 5 | the lane |
|---|---|---|---|---|---|---|
| `/studios?perPage=250` | **1.379** | 1.379 | 1.38 | **1.356** | 1.356 | 1.36 |
| `/tags?perPage=250` | **2.640** | 2.640 | 2.64 | **2.254** | 2.254 | 2.25 |
| `/groups` | **0.038** | not given | 0.04 | **0.003** | not given | 0.00 |
| `/galleries?perPage=40` | **2.707** | 2.707 | 2.71 | **3.115** | 3.115 | 3.12 |
| `/images?perPage=40` | **4.694** | 4.693 | 4.69 | **4.242** | 4.243 | 4.24 |

Unchanged to three decimal places on all ten. And on the route N2 was about,
`/images` filtered to tag 2675, the review's own chin box `17, 340, 274 x 95`
reads **3.797** where round 5 read **13.12**, against a whole-row figure of
**2.464** on the same route. The chin is now the best-matching part of that card
rather than the worst.

**Widths and resize, both directions.** `PROBE_RESIZE="390x844,1600x1000"` and
`"1600x1000,390x844"`, on `/tags?perPage=250` and on `/galleries` so the new
control crosses the breakpoints too. Card 0 at 1600 after rising from 390:
canvas **17, 142.14, 305.19 x 287.92** against the DOM's 17.03, 142.14, 305.19
x 287.86 on tags, and **17, 142.14, 305.19 x 314.44** against 17.03, 142.14,
305.19 x 314.42 on galleries; at 390 after coming down from 1600, canvas
**20.39, 104.50, 171.09 x 223.03** against 20.39, 104.50, 171.11 x 222.98 on
tags. The gallery strip follows the crossing in both directions: at 1600 canvas
**344.09, 340.19, 281.39 x 20** against the DOM's 344.11, 340.19, 281.41 x 20,
at 390 canvas **210.39, 201.97, 147.30 x 20** against 210.39, 201.98, 147.33 x
20, with 11 of 12 strips live at 390. Zero errors, no not-drawn line and no
horizontal overflow at any crossing, in either order.

**Popovers.** A real pointer onto the chip's own resolved centre, both builds on
the same route. The studio card's tag list, `/studios?perPage=250` with
`pre-relfx.js`: canvas **87, 414, 134 x 203.73** against the DOM's 87, 415, 134
x 203.73, both computing `fade hover-popover-content show popover
bs-popover-bottom`, background `rgba(20, 20, 24, 0.97)`, radius 12px, z-index
1060, portalled to `BODY`, with three items whose hrefs are the studio-filtered
`/studios?c=(...tags INCLUDES_ALL...)&sortby=name` character for character on
both. The image card's tag list, `/images` filtered to tag 2675: canvas
**72, 418, 134 x 58.80** against the DOM's 72, 419, 134 x 58.80 and the same
single `Redgifs` item and href, so the 16px row offset round 5 saw there went
with the chin. The group card's containing-groups list opens `fart (part one)`
with `/groups/1` and `/groups?c=(...containing_groups...)&sortby=name` on both.
Neither build's popover opens on a click that also navigates.

**Fades.** The studio overlay, `/images` filtered to studio 2358 under lite so
nothing scales or tilts and the only thing that changes in the box is the
overlay itself. Name form, card 1's overlay region `500, 150, 66 x 24`: the
rest-to-hovered difference is **40.85** grey levels on the canvas and **41.06**
on the DOM, the two builds agree to **0.27** in the hovered state, and over card
2's overlay, hovered on neither build, both read **0.000**. The DOM's computed
`opacity` confirms the shape, 0.75 on cards 0 and 2 and **0** on card 1,
`transition: opacity 0.5s`. Logo form, with `pre-fx.js` (40 logos, 0 clips):
**42.83** on the canvas against **42.47** on the DOM, control card **0.000**
against 0.199. The rating banner,
`/studios?sortby=rating&sortdir=desc&perPage=40` under reduced motion: canvas
rest **50.06** hovered **42.02**, DOM rest **50.48** hovered **41.15**, a
hovered divergence of 0.87 of a grey level against round 5's 0.91.

**Lifecycle.** Ten SPA route changes between `/studios` and `/tags` through the
page's own navbar anchors, then `history.back()` twice and `history.forward()`
once. Thirteen snapshots: **1 root, 1 canvas, 0 DOM cards, 25 hits, 0 `<video>`
elements** at every one, document nodes stable at **630** on `/studios` and
**597** on `/tags`, no horizontal overflow, zero errors, and the back and
forward landings on the right routes with the grid rebuilt.

**The empty state and the sparse entity.** `/tags?q=zzzzqqqnothing`: no grid
mounted on either build, **479** document nodes on both. Studio 806 ("21
Bonus"), no image of its own, no rating and no counts: canvas `583.39, 167.23,
273.19 x 250.91` against the DOM's 583.41, 167.23, 273.19 x 250.89, no count
row on either, zero errors.

**P5's five conditions, and the reduced-transparency change that landed
mid-run.** Dark and light on all five lists; lite (hover frozen on both);
reduced motion (scale kept on both, no glare on either); reduced transparency
read **twice, once on each deployed fingerprint**, and the two readings agree:
`31f850f74b4f` gave drawn `7.03, 133.11, 288.10 x 301.16` with a hit rect of
`7.02, 133.13, 288.09 x 301.16` and zero sides outside, `a52bc6fe1390` gave
drawn `7.03, 133.11, 288.09 x 301.16` with `7.03, 133.13, 288.08 x 301.14` and
zero sides outside, both with the tilt active and zero errors. So there is
nothing to file. What the new CSS does on this surface, measured on
`/studios?perPage=250` at 1440 dark: elements with a computed `backdrop-filter`
that is not `none` go from **12 to 0** and the whole twelve-token ladder reads
`none`, while the canvas grid is untouched (1 canvas, 25 hits, 0 DOM cards,
zero errors) because it paints its glass into a texture rather than asking the
compositor for a blur. The grid is the one surface on the page the strip cannot
reach and does not need to.

**The bleed.** At 1440 the root measures **1446 at x = -3** and the canvas
wrapper **1526 at x = -43** with `canvasTop -40`, on `/studios` and on
`/images` alike, which is the ledger's own row, and the worst tilted corner
reaches x = 7.02.

**Safety.** No studio, tag, group, gallery or image was written on either build,
and no image, thumbnail or preview was generated. The guard swallowed only
stash-tv's `ConfigurePlugin`, once per load. The server config holds 52
`refract` keys with no `own*` and no `webgl*` among them.

**Clean-up.** No dev plugin is installed (`C:\Users\ethork\.stash\plugins\`
holds none whose name contains "dev"), the deployed `grid-entities/dist` still
fingerprints `ff6981aea856` and `aa2b6ab88d78` after my runs, and
`DEPLOYED_FROM.txt`'s last line is the overseer's 14:16 entry and not one of
mine. Only PIDs my own runs spawned were killed.

## 5. The open ledger, row by row

- **"Entity grid thumbnails are softer than the DOM's (0.79 to 1.01)."** Still
  open, unchanged. My readings are round 5's to three decimals: `/tags` worst
  **0.766**, the other two photographic covers 0.817 to 0.853, the three flat
  generated covers 0.999 to 1.002, `/images` **0.924 to 0.992**. The row's
  named floor of 0.790 is still slightly optimistic.
- **"A canvas card whose screen x is a fraction still has a softer rim."** Still
  open, with my own numbers, which are round 5's exactly: column means over
  y 200 to 400 on `/studios?perPage=250`, integer edges identical (x=17 reads
  **225.31 on both** in light, x=290 **239.50 on both**), the fractional edge at
  x=856 reading canvas **233.41** against the DOM's **237.46** in light and
  canvas **24.92** against **12.91** in dark.
- **"`--shadow-2xl` is ADDED rather than swapped on the entity grid's hover
  glow."** Not re-measured this round and no change is claimed for it.
- **"Hover popovers behind a card's counts are absent on every canvas grid."**
  **Still closed on the entity grids**, and the row should say so. Three lists
  re-checked item for item and href for href. The `title` fallback the row
  describes is still on every chip, so a chip that opens a list carries both the
  themed popover and the platform's own tooltip; worth one line in the row
  rather than a finding.
- **"The canvas hover does not draw the theme's 3D tilt or its glare."** Still
  closed for the entity grids, drawn rather than named, with the hit rect now
  following the lean (N5). The ruling and the row still bind `grid/` and
  `grid-scenes/`, which are not mine.
- **"`grid-entities/`'s hover shape has not been measured."** Measured again:
  the hand-over across a gutter is monotonic and matches the DOM step for step,
  and no card's grown rect ever covers a neighbour's card. This row can close.
- **"`prefers-reduced-transparency` is unchecked in `grid-entities/`."** Checked
  twice, on both deployed fingerprints, with the counts above (12 blurred
  elements to 0, the grid unaffected). This row can close for
  `grid-entities/`.
- **"The stripped O counter is drawn in `--accent-bright`, 3.92:1 on the light
  card."** Unchanged and still `08_misc_mid.css`'s call; the canvas draws what
  the theme draws. I can add that the counter is a **readout on both builds on
  a studio card as well as on an image card**, measured rather than inferred,
  so nothing is lost by the canvas drawing one target where Stash draws two.
- **"The entity grids' 40px bleed is enough."** Still true, with the numbers
  above.
- **"The canvas grids ship ON by default in 1.25.0."** True and now measured as
  a default end to end: eight routes, two modes, no seed, the key `null`, thirty
  identical cold loads.

Three rows I would add:

1. **The group card's related-group chip has no `href` where Stash's count has
   one, and two filtered group lists are unreachable from the canvas card**
   (new finding 1). It is the same structural divergence the lane recorded for
   the chip's width and label, and this is the half of it that costs a click.
2. **The gallery scrubber's index agreement is bounded by the DOM, not by the
   canvas** (new finding 2): the canvas is deterministic at all nine steps and
   Stash's own reading moves with the lean, so any future "n of nine" figure is
   about the control.
3. **The image card's `.preview-button` is still drawn 240px below its own card
   on the DOM**, over the row beneath, so the two builds' glyph boxes disagree
   by exactly that 240 until the CSS lane fixes it. Measured on all three of
   the first three cards. The lane and round 5 both named it; it is not on the
   ledger.

## 6. What I could not exercise, and why

- **Shift-click range selection, and the preview anchor's modified clicks.** No
  shared probe feature sends a modifier with a pointer event, so the anchor's
  deliberate "every modified click is left to the browser" divergence
  (middle-click, ctrl-click, copy link address, the status bar) is read from the
  source and from the anchor's own `href`, not demonstrated.
- **The favourite write.** No favourite mutation was sent this round.
- **Touch.** The 44px targets and the 20px strip were measured in CSS pixels,
  not tapped.
- **The other six accents.** Purple was measured in both modes; the yellow case
  3.9 names as binding was not re-run.
- **A group with a real container or real sub-groups, a tagged studio, a tagged
  gallery, a studio logo on a gallery or image, or an image preview clip.** None
  exists on this library; every such figure above is through a read-path
  fixture, named as such. Finding 1 therefore rests on a fixtured record on both
  builds, which is the same instrument the lane used to build the thing it is
  about.
- **An entity list beside a scene or performer list in one session.** Every
  primary run carried no seed, so every other switch was at its default too,
  which is a stranger's real configuration; but the routes visited are the
  entity ones and the lifecycle walk went between `/studios` and `/tags`.
- **The rating banner's and the hover glow's pixel residuals in light mode.**
  The banner fade was measured in dark under reduced motion only, and the
  `--shadow-2xl` gutter residual was not re-measured at all.
