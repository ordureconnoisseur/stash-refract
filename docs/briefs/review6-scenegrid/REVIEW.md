# review6-scenegrid: the second gate pass on the WebGL scene grid as the DEFAULT

The release gate for `refract.webglSceneGrid`, which is ON when the key is
unset. Reviewed on the deployed build at
`C:\Users\ethork\.stash\plugins\refract\`, through the auth proxy on :9998, on
the user's real database, read only.

## What was measured

The deployed `refract.js` fingerprints `98cef280c9ce` (sha256, first twelve),
and every file this switch can reach is byte-identical to `entity-pages` at
`49211c9` with `\r` stripped from both sides:

| file | deployed | `49211c9` | `e2e9c0a` |
|---|---|---|---|
| `refract.js` | `98cef280c9ce` | `98cef280c9ce` | `98cef280c9ce` |
| `grid-scenes/dist/refract-scenegrid.js` | `5c7ed93af96a` | `5c7ed93af96a` | `5c7ed93af96a` |
| `grid-scenes/dist/refract-scenegrid.css` | `256f42a157ea` | `256f42a157ea` | `256f42a157ea` |

**The deploy directory moved under this lane, once, and it is worth writing
down because the rig caught it.** My first run stamped the build
`31f850f74b4f` (`refract.js` plus `css/*.css`); every run after it stamped
`a52bc6fe1390`. `DEPLOYED_FROM.txt` gained a line at 14:16,
`FULL TREE f94b3a1 entity-pages (overseer, v1.25.0 candidate, gate fixes +
reduced transparency)`, and `git diff --name-only 49211c9 f94b3a1` is
`css/01_tokens.css`, `docs/briefs/owned-pages/LEDGER.md` and
`docs/briefs/polish-ship-2/BUILD_LOG.md`. The token change is entirely inside
`@media (prefers-reduced-transparency: reduce)`, where it takes the whole blur
ladder to `none`. Nothing this switch owns or imports changed. **Every number
below except the first smoke count carries the single fingerprint
`a52bc6fe1390`.**

`PROBE_LANE=review6-scenegrid`, port 9243, my own copy of
`tools/measure/probe.js` and `stamped.sh` with the port changed and nothing
else. Every run carried, in order, `pre-errs.js`, `pre-logs.js`,
`pre-guard.js`, `pre-clear.js`, then a seed only where a table says so. **The
primary runs carry no seed**, which is the stranger's first load; the `-off`
seed is the 1.24 DOM grid and the `-on` seed proves an explicit `"1"` behaves
like unset. Three instruments written by other lanes were reused rather than
re-written: `sgship/pre-rm-early.js` (reduced motion before the first script,
which `PROBE_MEDIA` alone cannot give), `sgfix4/pre-nopreview.js` and
`rv5-sg/px.js`. None writes anything.

Nothing in the repo was changed except this file. Nothing was deployed. No
write reached the database: after the last run `{ configuration { ui } }` holds
10 top level keys and one `refract` object with 52 keys, **no `own*` and no
`webgl*` key at either level**; scene 202 still reads `o_counter: 9`,
`rating100: 90`, `organized: false` and its same ten tags, and scene 419
`o_counter: 0`, `rating100: null`. Every run's swallowed count is 1, stash-tv's
own `ConfigurePlugin`. There are no lane dev plugins in
`C:\Users\ethork\.stash\plugins\`; the only Refract directory there is
`refract`.

---

## 1. Verdict

**Yes: a stranger's first load of `/scenes` is at least as good as the 1.24 DOM
grid in everything they can see and do, and this switch is safe to ship as the
default.** All three build items close on my own numbers without using the fix
lane's scripts: the hover scrubber matches the theme's marker fraction to the
fifth digit and its timestamp to the second at seven pointer positions on card
0 at 1440, at three positions each on cards 1 and 2 and on two cards at 390,
with the same `col-resize` cursor, the same 20ms-per-percent rise, the same
chin at zero, the frame covering the pills, the avatars, the studio logo and
the chin exactly as the DOM's sprite does, and the same `t=2974.166` on a click
at 56 per cent; the tier halo now disappears under `prefers-reduced-motion`
(the eleven gutter rows read `18 18 18 17 18 17 18 17 18 17` against the DOM's
`14 15 15 14 15 14 15 14 15 14`, and `glowCount()` is 0 under the feature and 6
without it); and the avatar's hover pop lands within **0.03px** of the DOM's in
x and 0.01 in y with the size identical to the hundredth.

What would embarrass the author first is the one thing the seven chosen
positions could not show: **the canvas and the 1.24 card do not always name the
same sprite tile at the same pointer position.** Tilt-free they disagree at 3
of 24 positions at 1440 and 5 of 24 at 390, and in the default condition, with
the theme's 3D tilt live on the DOM card, at **10 of 24** at 1440, always by
exactly one tile of 81, which is 69 seconds on a 94-minute scene. It is not a
capability loss and the canvas is the steadier of the two (its divisor is a flat
282.04 where the DOM's wobbles 283.29 to 284.50 with the pointer), but "seven of
seven" in the build log reads as a general claim and it is a claim about seven
positions.

Nothing else new is above cosmetic. The second item is that closing the avatar
pop moved the performer read-out 4.86px, and moved it the right way: the canvas
keeps `refractShowPerfTip`'s intended 6px gap above the popped circle (5.82
measured) where the theme's own card ends up at 0.70, because refract.js reads
the rect before its CSS transform lands.

---

## 2. Re-verification

Left column is `docs/briefs/review5-scenegrid/REVIEW.md` and
`docs/briefs/scenegrid-ship/BUILD_LOG.md`. Status is what I measured on the
deployed build by those documents' own steps; the last column is my number
beside theirs.

### 2.1 The round-5 findings

| # | Round-5 finding | Status | Mine against theirs |
|---|---|---|---|
| N1 | The scene card's hover scrubber is gone, and a click on the strip opens the scene at 0:00 | **Closed** | see 2.2 for the whole table. The element under the strip is now `A.refract-scenegrid-hit` with `cursor: col-resize` at all seven positions; a real click at 56 per cent gives `/scenes/202?qsort=date&qsortd=asc&qfp=1&continue=true&t=2974.166` on **both** builds, character for character, and a body click gives the same URL **without** `t` on both |
| N2 | The switch's help text says "Same cards", which is the one sentence that is not true | **Closed by N1** | the row at `refract.js:3449` is unchanged and now stands on its own. `knownGaps()` is still empty: the console prints exactly `[refract-scenegrid] registered on SceneCardGrid` and `[refract-scenegrid] drawing the WebGL grid`, and no `not drawn:` line, on five consecutive cold loads of `/scenes?perPage=250` and on `/scenes`, `/performers/5/scenes` and `/studios/505/scenes`. The residual differences I can still measure (the duration pill's blur, the avatar ring, the snapped hover fades) are cosmetic and are ledger rows, not things a user can do |
| N3 | Under `prefers-reduced-motion` the canvas keeps the tier halo the theme's card drops | **Closed** | the eleven gutter rows below card 0, max over six frames: canvas **18 18 18 17 18 17 18 17 18 17** against the DOM's **14 15 15 14 15 14 15 14 15 14** (the lane read the same ten numbers). The 8px column gap: canvas **18 18 18 17 18 18 18 17 18 17 18** against the DOM's 16 16 17 16 17 17 17 17 18 17 18 (the lane read 16 16 16 16 17 17 18 17 18 17 18). `glowCount()` **0** under the feature and **6** without it. Card and halo band, DOM against canvas, **9.61** under the feature (the lane read 11.71 after and 30.28 before; round 5 read 30.05 before). Two settled frames of the canvas under the feature differ by **0.00** over the whole clip. The canvas's own base-against-reduced delta is **51.24** where round 5 measured it at essentially zero, against the DOM's own 57.82 |
| N4 | The performer avatar does not pop on hover, in the picture or on the target | **Closed** | tilt-free, card 0 at 1440: parked off, canvas **26.39, 249.55, 26 x 26** against the DOM's 26.42, 249.56, 26 x 26; card hovered, **21.30, 250.45, 27.04 x 27.04** against 21.33, 250.47, 27.04 x 27.04; **circle hovered, 18.87, 245.57, 31.91 x 31.91 against the DOM's 18.90, 245.58, 31.91 x 31.91**, which is 0.03px in x, 0.01 in y and identical in size. `z-index` 20 on both while hovered, `auto` and 1 at rest. The drawn circle, `faceBoxes(0)`: **9.40, 102.45, 26 x 26** at rest and **7.06, 97.75, 30.68 x 30.68** hovered, the lane's numbers exactly. With the tilt live the DOM's box is **17.01, 245.31, 32.91 x 32.48** against the canvas's flat 18.87, 245.57, 31.91 x 31.91, so the size gap round 5 read at 5.9px is **1.0px** and the remainder is the tilt |

### 2.2 The build log's items, one at a time

**The marker fraction and the timestamp at seven pointer positions, card 0,
1440, dark, tilt-free** (`pre-rm-early.js` plus
`PROBE_MEDIA="prefers-reduced-motion:reduce"`, so `offsetX` maps identically on
the two builds). The DOM's marker is
`.hover-scrubber-indicator-marker`'s inline `width`; the canvas's is
`preview.markFrac`. Both builds at the same viewport positions, strip warmed
first:

| pointer x | DOM marker | canvas marker | DOM timestamp | canvas `start` | cursor |
|---|---|---|---|---|---|
| 35 | 8.64198% | **8.64198%** | 6:55 | 415 s = **6:55** | `col-resize` both |
| 61 | 17.284% | **17.284%** | 14:59 | 899.166 s = **14:59** | `col-resize` both |
| 86 | 25.9259% | **25.9259%** | 23:03 | 1383.333 s = **23:03** | `col-resize` both |
| 120 | 37.037% | **37.037%** | 33:25 | 2005.833 s = **33:25** | `col-resize` both |
| 169 | 54.321% | **54.321%** | 49:34 | 2974.166 s = **49:34** | `col-resize` both |
| 223 | 71.6049% | **71.6049%** | 1:05:42 | 3942.5 s = **1:05:42** | `col-resize` both |
| 274 | 88.8889% | **88.8889%** | 1:21:50 | 4910.833 s = **1:21:50** | `col-resize` both |

Seven of seven, to the fifth digit and to the second, at the lane's own
positions. The DOM's divisor reads a flat **282.03** and its `offsetX` 22, 47,
71, 103, 150, 202, 251 where the canvas's `lastX` reads 22.56, 47.56, 71.60,
104.29, 151.41, 203.33, 252.37, which is one rim pixel plus the fraction Chrome
does not give a `MouseEvent`. That fraction is finding N1 below.

The DOM's sprite tile is styled **291.258 by 163.833** with
`background-size: 2621.32px 1474.49px`, which is the `scaleToFit` off the
RENDERED box the lane reproduced; 291.258 / 160 is 1.8204.

**Three cards at 1440 and two at 390**, same conditions, the same three
relative positions per card:

| card | width | 25 per cent | 54 per cent | 89 per cent |
|---|---|---|---|---|
| 1, scene 419 | 1440 | 25.9259% / 3:02 both | 54.321% / 6:31 both | 88.8889% / 10:46 both |
| 2, scene 885 | 1440 | 25.9259% / 3:04 both | 54.321% / 6:35 both | 88.8889% / 10:53 both |
| 0, scene 202 | 390 | agree at 2 of 3 | agree | see N1 |
| 1, scene 419 | 390 | agree at 1 of 3 | agree | see N1 |

Cards 1 and 2 at 1440 are exact on all three, index for index and second for
second. **At 390 the two builds disagree by one tile at 3 of the 6 positions I
chose**, which is N1; the lane's own 390 table reports agreement because the
positions it chose were the ones that agree. The DOM's divisor at 390 is
**175.87**.

| the rest of the build log's scrubber items | mine |
|---|---|
| the `col-resize` cursor on the strip | `col-resize` on both builds at all seven positions; **`''`** inline off the strip on the canvas, so the card's own `pointer` computes there |
| the chin fade | DOM `.card-section` `opacity` **0** mid-scrub, canvas `chin` **0.001**. Through the transition the canvas reads 1 → 0.866 → 0.512 → 0.185 → 0.016 → 0.001 |
| the marker rise | canvas `rise` 0 → 0.111 → 0.415 → 0.722 → 0.924 → 0.999 → 1, complete at **+196ms**, which is smoothstep to within 0.01 of its own clock; the DOM's `bottom` goes -20px → -8.56 → -1.77 → **0px** over the same **about 200ms**. Same endpoints, same duration. I could not reproduce the lane's claim that the canvas starts SOONER, because my first DOM sample already had `activeIndex` resolved (the marker read 88.8889% while `bottom` was still -20px), so my window measures the CSS transition and not Stash's 50ms throttle in front of it |
| no bar object at rest | canvas `barOn` **false** back in the gutter, `rise` 0, `chin` 1, `scrubIndex` null |
| the frame above the plate | mid-scrub at 89 per cent, DOM against canvas, mean channel levels: picture **2.37**, avatars **4.24**, count pills **3.32**, timestamp **9.03**, chin **5.87**, whole card **5.05**. And the canvas mid-scrub against the canvas AT REST in the same bands: **68.7 / 82.3 / 81.3 / 68.4 / 84.4 / 72.4**. So every band moves 68 to 84 levels when the scrub starts and then agrees with the DOM to within 2 to 9. `shots/band-dom.png` beside `shots/band-cv.png` is the same card at the same pointer position on the two builds and they are the same picture |
| the marker's drawn pixels | accent ink over the marker band occupies the same rows on both (full strength on rows 161 to 165 on the canvas and 161 to 164 with a softer tail on the DOM, the half-row offset `grid-fixes-4` recorded). I could not reproduce the lane's one-column precision: the theme's minimal-mode block lays the strip OVER the watched-progress bar, which is accent too and co-located at `[12.61, 304.63, 282.03, 4.16]` on both builds, so no window in my instrument separates the marker from the bar. The band MAD is **8.37** |
| the click carrying the same `t` | `t=2974.166` on both builds at 56 per cent; the body click carries no `t` on either. Query strings identical, `t` after `continue` on both |
| the tier halo under reduced motion | closed, 2.1 N3 |
| the avatar's hover pop within 0.02px | closed at **0.03px** in x, 0.01 in y, size identical, 2.1 N4 |

**The rest of the build log, re-measured:**

| item | status | mine against theirs |
|---|---|---|
| ten consecutive hovers on ten cards | **True** | every `src` is that card's own scene, `index` tracks the card, sprite attached, `paused false`, `badSources` 0, **0 `<video>` elements throughout**, `held` 1 to 2 across the whole run. MAD from each card's own rest cover **14.63 to 70.33** (the lane read 8.23 to 70.08, round 5 8.79 to 71.83); largest consecutive-frame MAD **5.32 to 61.55** (the lane 6.28 to 61.96) |
| the black lead-in | **True** | 26 samples per card over the first 1.6 s, four cards: lowest sample **109.4 / 101.3 / 123.3 / 121.6** against each card's own preview-blocked hovered cover of 109.5 / 101.9 / 124.4 / 122.7, which is **100 / 99 / 99 / 99 per cent**. A black lead-in frame reads 0 to 0.5 on this library |
| the hover union | **True** | `hoveredCards [0]`, `checksDrawn [0]`, `preview.index 0`, `attached`, `drawn`, `paused false` at the card body, the checkbox, the O pill, a performer circle, Advanced Rating's favourite button AND the tag pill. `oPillsHovered` reads `[0]` only on the O pill; `faceHover.face` 0 only on the circle. Back in the gutter every one returns to empty. 1 swallowed write, 0 errors |
| the hover held on an open list | **True, and ahead of the DOM** | pointer inside the open tag list: canvas `hoveredCards [0]`, `popoverHold {held: true, open: true}`, preview attached and playing; the DOM's `.scene-card:hover` goes **1 to 0** at the same point |
| tab cycles with all three grid switches on, two full cycles | **True** | see 4 |
| nothing at rest changed | not re-testable | that measurement is old build against new through one dev plugin and this lane has neither build available. What I can say is that card 0 at rest has no structural shift from the plate split: title, pills, progress bar and tier ribbon are in the same places on both builds (`shots/rest-cv.png`, `shots/rest-dom.png`), and the whole-card difference against the DOM is **17.34**, in the cover-resampling band the ledger carries |
| the node counts | **reproducible, three above the lane's** | performer 5's five tabs read **1458 / 923 / 1082 / 867 / 1523** in both cycles where the lane's final build read 1455 / 920 / 1079 / 864 / 1520 and its OLD build read 1458 / 923 / 1523. The lane measured through `refract-zzzzzz-sgship-dev`, an extra plugin Stash loads; I measured the plain deploy. The numbers are identical across two cycles in my session, which is what the claim is for |

### 2.3 Rounds 2 to 4, spot-checked

| # | Finding | Status this round |
|---|---|---|
| N1 (r4) | The selection checkbox disappears the moment the pointer arrives on it | **Closed**, behaviourally: `checksDrawn [0]` with the pointer ON the control, and `hoveredCards [0]` with it. Not re-measured in pixels |
| N2 (r4) | Crossing a circle, the O counter or the favourite button drops the card out of hover | **Closed**, 2.2 |
| N5 (r4) | The duration pill's own text shadow is a third raw device-pixel shadow | **Closed.** `grid-scenes/src/plate.ts:767` still writes `shadowBlur = 2 * R2` and `:768` `shadowOffsetY = 1 * R2`. The raw device-pixel sites I can count are five: the banner's neon chain (877), the avatar halo (1051), the studio logo's and the studio text's ink (1096, 1116) and the checkbox glow (1215). The star sparkle (854) and the tier ribbon (1167) divide by the local scale |
| F12 (r1) | The duration pill lacks the DOM's backdrop blur | **Still open by ruling**, correctly scoped. Pill interior **99.64 against the DOM's 110.5** in my window, a gap of 10.9 grey levels (round 5 read 90.73 against 97.81, the lane 87.36 against 94.04). The DOM's `.stash-duration-pill` computes `backdrop-filter: blur(10px) saturate(1.4)` over `rgba(20,20,24,0.4)`; `.stash-o-count` and `.stash-tag-count` compute `none` |
| N1 (r3) | Hovering a card blanks its cover to black | **Closed**, 2.2 |
| N2 (r3) | The canvas draws every card's checkbox while a selection is running | **Closed.** With two cards checked and the pointer on card 2's control, `checksDrawn` is exactly `[0, 2]`; no other card draws one |
| N3 (r2) | A truncated title can lose its ellipsis | **Closed**, eyeballed: card 1's title truncates to "LoveRachelle2 - I Loves Hit And Scat..." on both builds in `shots/first-on-1440.png` and `shots/first-off-1440.png` |
| N4 (r2) | Advanced Rating's button is not drawn | **Closed.** 40 of 40 at `perPage=40`, **45 of 45** at `perPage=250`, 26 of 26 at 390 |

### 2.4 The default

| what | result |
|---|---|
| key unset, `/scenes` cold | canvas mounts, signature `t---s-----r------`, 5 cols, card 273.20, 40 hits, 1,039 nodes, 0 `<video>`, two console lines and no gap line |
| key `"1"` | **identical to unset** on every one of those |
| key `"0"` | `falling back to the DOM grid: setting off`, 40 DOM cards, 40 videos, 3,417 nodes |
| light mode, key unset | `falling back to the DOM grid: light mode`, 40 DOM cards, 40 videos, 3,417 nodes, 0 errors, as the help text says |

---

## 3. New findings, ranked by how often a user would hit them

### N1. The canvas and the 1.24 card do not always name the same sprite tile at the same pointer position, and in the default condition they disagree at 10 of 24 positions. Build, or a ledger row with this number in it.

**Steps.** `/scenes?perPage=40&sortby=date&sortdir=asc`, 1440x1000, dark, no
seed. Park the pointer off the card, hover card 0's body, warm the strip, then
walk the pointer along the strip at 24 positions 11.6px apart from x=20 to
x=287 at y=296, reading `preview.scrubIndex` after each. Same 24 positions with
the `-off` seed, reading `.hover-scrubber-indicator-marker`'s inline `width`
and converting it back to Stash's `activeIndex`. Then the same two runs at 390
at y=198, and the same two at 1440 with `pre-rm-early.js` plus
`PROBE_MEDIA="prefers-reduced-motion:reduce"` so neither card has the tilt.

**What happened.**

| condition | positions agreeing | disagreeing | by how much |
|---|---|---|---|
| 1440, tilt-free | **21 of 24** | 3 | one tile of 81, both directions |
| 390, tilt-free | **19 of 24** | 5 | one tile of 81, both directions |
| **1440, default (tilt live)** | **14 of 24** | **10** | one tile of 81, both directions |

The tilt-free disagreements, with the effective pointer coordinate each build
used:

| x | canvas tile | DOM tile | canvas `lastX` | DOM `offsetX` |
|---|---|---|---|---|
| 66 | 15 | 14 | 52.37 | 51 |
| 113 | 27 | 28 | 97.56 | 97 |
| 183 | 46 | 47 | 164.87 | 164 |

**Two separate causes, and the split is measurable.** Tilt-free, the residual is
that **Chrome gives a `PointerEvent` a fractional `offsetX` and a `MouseEvent`
an integer one**. `grid.ts:511` reads `e.offsetX` on a `pointermove`; Stash's
`HoverScrubber` reads `e.nativeEvent.offsetX` on React's `onMouseMove`. At 1440
a tile is 3.53px wide and at 390 it is 2.20px, so a sub-pixel difference in the
numerator crosses `Math.round`'s boundary at 3 of 24 positions and 5 of 24
respectively. The canvas is the more precise of the two here, not the less: it
is Stash that is throwing away the fraction.

In the **default** condition the rest of the disagreement is the DOM card's
own hit box under the theme's 3D tilt. Its divisor is not a constant:
`getBoundingClientRect().width` on `.hover-scrubber-area` reads **283.29,
283.52, 283.53, 283.71, 283.88, 284.27, 284.36, 284.44, 284.50** across my
walk, against the canvas's flat **282.04**, and its `offsetX` drifts up to 3px
from the canvas's (`domOx` 262 where `cvX` is 264.87 at x=287). That is the
ledger's existing row, "a floating tier's bob and the tilt are not followed by
the hit layer"; the scrubber gives it a user-visible consequence it did not
have before, and the build log asked the overseer to record exactly that.

**What should happen.** One of three. Either `preview.move` floors the x it
receives, which makes the canvas bit-identical to Stash at every position and
costs one `Math.floor`; or the ledger row gains this number, because the
canvas's answer is the better arithmetic and matching Stash's rounding error
for its own sake is not obviously right; or the build log's "seven of seven"
sentence gains the scope it actually has. What should not stand is a build log
whose scrubber section reads as a general parity claim when the parity is 14 of
24 in the condition the switch defaults to.

**Why this ranks first and why it is still low harm.** It is every scrub on
every card, so the frequency is the highest of anything I found. But a user
sees one build: the canvas's marker, its drawn frame, its timestamp and the `t`
its click carries all come from the same index, so nothing on screen
contradicts anything else, and the mapping it uses is the steadier one. The
cost is that the moment you land on is up to one tile from the moment the 1.24
card would have given you: 69 seconds on a 94-minute scene, 8 seconds on a
ten-minute one.

**Which rule.** 10.1 ("a comment is a claim, and an old claim is measurable":
a build log's table is a claim about the positions in it), and the template's
test that every difference from the theme's version is a documented decision or
a finding. Build, or a ruling plus a ledger row.

### N2. Closing the avatar pop moved the performer read-out 4.86px, and the theme's own card is the one now placing it wrong. Design, and the fix is not on this surface.

**Steps.** Same page and width, no seed, default condition. Hover card 0's
body, let it settle, then move onto the first performer circle and read
`.refract-performer-name-tooltip-portal`'s box, the hovered link's box and the
gap between them. Repeat the move once more in the same run. Same steps with
the `-off` seed.

**What happened**, twice on each build, identical both times:

| | the canvas card | the 1.24 DOM card |
|---|---|---|
| the read-out's box | **8, 28.56, 140 x 211.19** | 8, 33.42, 140 x 211.19 |
| the hovered circle's box | 18.87, 245.57, 31.91 x 31.91 | 17.01, 245.31, 32.91 x 32.48 |
| the gap between them | **5.82px** | **0.70px** |

`refractShowPerfTip` (`refract.js:15496`) computes `top = r.top - tipH - 6`,
reading `link.getBoundingClientRect()` inside the `mouseenter` handler. On the
canvas card the pop is an inline `transform` with `important` that `grid.ts`
applies in its own pointer handler, so it is already on the element when
refract.js reads the rect, and the read-out lands 6px above the POPPED circle.
On the theme's own card the pop is a CSS `:hover` transform with a transition,
so refract.js reads the PRE-pop rect and the read-out ends up 0.70px off the
grown circle, nearly touching it.

Round 5 measured this pair at 0.02px, because round 5's canvas did not pop the
avatar at all and both builds were reading the same unpopped rect. So the
divergence is new with the N4 fix, and it is the canvas honouring the
function's own intent.

**What should happen.** Nothing on this surface. Either the row is recorded and
the 4.86px accepted as the canvas being right, or `refractShowPerfTip` is given
the popped geometry on the DOM card too, which is `refract.js` and the
overseer's file.

**Which rule.** 3.4 and 6's general rule that a gap is a computed number: a 6px
constant in the source and 0.70px on screen is the 10.3 line "the computed
style matches the intent, not just that the rule shipped", failing on the
theme's card rather than the canvas's.

**Frequency.** Every pointer that crosses a performer circle on either build.
No harm: the read-out opens, reads and closes correctly on both. Design.

---

## 4. What passed, so the fix lane need not re-verify it

**Errors.** Zero uncaught errors and zero unhandled rejections in every run in
this review, including the ones that clicked. `window.__consoleErrors` holds one
entry on every run, Apollo complaining about the write guard's stubbed
`ConfigurePlugin` response, which is the guard and not the build. `swallowed` is
1 on every run, stash-tv's own write.

**Five cold reloads** of `/scenes?perPage=250` at 1440, byte-identical every
time: 45 cards, 45 hits, 45 checkboxes, 45 tag badges, 46 performer anchors, 45
favourite buttons, 45 covers drawn, 6 glow textures, canvas 1494 x 1120 in both
CSS box and backing store, signature `t---s-----r------`, 0 `<video>`, 1,099
nodes, 0 horizontal overflow, 0 errors, 1 swallowed write, two console lines and
no gap line.

**The relayout walk**, 1440, 968, 807, 600, 390, 1600, 390, 1440 in one
session:

| width | cols | card | canvas | hits = checks = tags | nodes | overflow | errors |
|---|---|---|---|---|---|---|---|
| 1440 | 5 | 273.20 | 1494 x 1120 | 45 | 1099 | 0 | 0 |
| 968 | 3 | 304.67 | 1022 x 1120 | 24 | 846 | 0 | 0 |
| 807 | 3 | 251.00 | 861 x 1120 | 30 | 918 | 0 | 0 |
| 600 | 2 | 276.10 | 624 x 1120 | 18 | 774 | 0 | 0 |
| 390 | 2 | 171.10 | 414 x 964 | 26 | 870 | 0 | 0 |
| 1600 | 5 | 305.20 | 1654 x 1120 | 40 | 1039 | 0 | 0 |
| 390 | 2 | 171.10 | 414 x 964 | 26 | 870 | 0 | 0 |
| 1440 | 5 | 273.20 | 1494 x 1120 | 45 | 1099 | 0 | 0 |

CSS box and backing store equal at every width, and the return to 1440 lands on
the opening row node for node. Round 5's table to the decimal.
**`PROBE_RESIZE` in both directions**: `390x844,1600x1000` ends at 5 cols /
305.20 / 1654 x 1120 / 40 hits = checks = tags / 1,039 nodes / 0 overflow / 0
errors, and `1600x1000,390x844` at 2 cols / 171.10 / 414 x 964 / 26 / 870 / 0 /
0.

**Tab cycles with all three grid switches on**, which is the default, two full
cycles per page with real selector-resolved clicks on `.nav-tabs .nav-link`:

| page | tab | route | scene-grid hits | which canvas | nodes | cycle 2 | errors |
|---|---|---|---|---|---|---|---|
| performer 5 | Scenes | `/performers/5/scenes` | **40** | scene grid | 1458 | identical | 0 |
| | Galleries | `/performers/5/galleries` | 0 | entity grid | 923 | identical | 0 |
| | Images | `/performers/5/images` | 0 | entity grid | 1082 | identical | 0 |
| | Groups | `/performers/5/groups` | 0 | none | 867 | identical | 0 |
| | Appears With | `/performers/5/appearswith` | 0 | performer grid | 1523 | identical | 0 |
| studio 505 | Scenes | `/studios/505/scenes` | **4** | scene grid | 789 | identical | 0 |
| | Performers | `/studios/505/performers` | 0 | performer grid | 770 | identical | 0 |
| | Subsidiary Studios | `/studios/505/childstudios` | 0 | entity grid | 772 | identical | 0 |

Exactly one canvas on every tab and never two, `#root` keeps the same four
children throughout, no orphan `.refract-scenegrid-card` on any non-scene tab,
0 `<video>` anywhere, and cycle 2 lands on cycle 1's numbers node for node. The
studio's Galleries, Images and Groups tabs are present at zero size, as the
previous rounds recorded. **The warning from round 5 stands and I did not test
it**: the performer strip's sixth `.nav-link` is a third party's "Edit Tags"
tab and it is not this switch's.

A second cross-route cycle from the main navbar, twice: `/scenes` (scene grid,
40 hits) → `/images` → `/groups` → `/scenes/markers` (no canvas, 24 videos,
which is Stash's own marker wall) → `/galleries`, one canvas per route, `#root`
at four children, 0 errors, and cycle 2 within 30 nodes of cycle 1 on every
route.

**The popovers, against the DOM's.** Hovering the tag badge opens
`.refract-tag-popup-portal--show` as a child of `BODY`:

| | the canvas card | the DOM card |
|---|---|---|
| the portal's box | **8, 174.64, 280 x 79.5** | 8, 174.58, 280 x 79.5 |
| background, border, radius, padding | `rgba(12,12,14,0.96)`, `rgba(255,255,255,0.12)`, 8px, 7px 7.7px | identical |
| chips | **10**, `/tags/23 161 162 6 85 341 150 10 5 2678` | identical, same order |
| the first chip's box and size | 16.69, 182.64, 51.78 x 18.5, 10.08px | 16.69, 182.58, 51.78 x 18.5, 10.08px |
| the hover while the list is open | `hoveredCards [0]`, `hold {held: true}`, preview playing | `.scene-card:hover` **1 to 0** |
| closing on the gutter | `--show` removed, opacity 0 | identical |

And the performer read-out opens `.refract-performer-name-tooltip-portal--card
--show` on both, 140 x 211.19 on both, image `/performer/308/image` and text
"Kaitlyn Katsaros" on both, closing on the gutter on both. The only difference
is the 4.86px of N2.

**Keyboard and focus.** 40 hits, every one `tabIndex 0`; every checkbox
`tabIndex 0`. Focusing the checkbox gives the house ring
**`rgb(192, 132, 252) solid 2px` at `outline-offset: 2px`** with
`:focus-visible` matching, and so does the tag badge. **`focus()` on the tag
badge opens the portal with all ten chips and `blur()` closes it**, which the
DOM card does not do. Accessible names off Chrome's tree are the good ones:
`link "9 Girl Scat Orgy_SCAT"`, `checkbox "Select 9 Girl Scat Orgy_SCAT"`,
`button "O counter for 9 Girl Scat Orgy_SCAT, 9. Add one."` with description
"9 O", `link "Tags of 9 Girl Scat Orgy_SCAT, 10."`, `link "Kaitlyn Katsaros"`.

**Selection.** Real clicks on two checkboxes take the count to 1 then 2,
`aria-checked` follows, `checksDrawn` is exactly `[0, 2]`, 40 cards stay live,
and the toolbar gains Select None, Select All, Play, edit-existing and delete.
1 swallowed write in the run, stash-tv's, so nothing was written.

**Navigation.** A real click at (153, 300) after a 2,400px wheel opens
`/scenes/3093?qsort=date&qsortd=asc&qfp=1&continue=true`; `history.back()`
returns to `/scenes` with 40 hits, 40 covers, `#root` at four children and the
scroll restored to 604 of the page's 618px range. Page height is 1,618 and
stable across the whole trip. Away to `/performers` and back returns the same.

**Modes.** Light hands the page back to Stash's 40 DOM cards with
`falling back to the DOM grid: light mode`, 0 errors. Lite keeps the canvas,
drops the glow textures to 0, signature `tl--s-----r------`, host transform
`none` at rest and hovered. Reduced motion keeps the canvas, signature
`t-m-s-----r------`, and now drops the glow to 0 (N3). Reduced transparency
keeps the canvas, signature `t--rs-----r------`, glow 6, 0 errors, on the token
file that changed under this lane.

**The tier halo at default motion, sampled over a whole breathe cycle**, which
is worth writing down because it settles a disagreement between three rounds.
The cycle is 5 to 7 seconds (`03_cards.css:1039` and its neighbours), and six
frames 330ms apart sample a quarter of it, so every previous round's halo peak
is phase-dependent: round 5 read 224 in the first gutter row, the build log 218,
and my own six-frame window read **186**. Over 26 frames 300ms apart the peaks
are DOM **246 229 190 144 135 125 117 109 104 97** against canvas **235 206 152
140 133 124 117 109 103 97**. So the canvas's halo agrees from the fourth row
out and is 11 to 38 levels tighter in the three rows nearest the card. That is
pre-existing, it is in the same direction every round has measured, and it is
not a regression from this build.

**Performance, re-measured independently.** The style-recalculation probe
CLAUDE.md's open issue specifies, median of five passes of thirty, on
`/scenes?perPage=250` at 1440:

| | WebGL grid | DOM grid |
|---|---|---|
| median | **318.6 ms** | 1,661.3 ms |
| the five passes | 292.6 302.5 318.6 319.0 408.4 | 1509.7 1656.0 1661.3 1692.4 1799.0 |
| document nodes | **1,099** | 18,332 |
| `<video>` elements | **0** | 250 |

**5.2x cheaper**, in the band the last five rounds read; my DOM figure is faster
than round 5's 2,131ms, which moves the ratio and not the conclusion.

**The first load, eyeballed.** `shots/first-on-1440.png` beside
`shots/first-off-1440.png` at 1440 and the same pair at 390: the same grid, the
same toolbar and stats line, the same tier halo on card 0, the same star, tier
ribbon, studio logo, avatars, count pills, duration and title on every card,
the same pager. Whole-viewport difference 5.45 at 1440 and 7.72 at 390, most of
which is that the DOM build's 40 videos are playing while the canvas is at
rest.

---

## 5. The open ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that name this surface, re-checked
on this build. Note that the ledger itself moved to `f94b3a1` while I ran; I
read the `49211c9` copy.

- **"The DURATION pill lacks the DOM's backdrop blur."** Still open and still
  correctly scoped: **99.64 against 110.5** in my window, and only
  `.stash-duration-pill` computes a `backdrop-filter` on the live DOM card.
- **"The scene grid snaps its hover fades where the DOM transitions them."**
  Not re-measured this round; no reason to think it moved.
- **"Hover popovers behind a card's counts are absent on the scene grid and the
  five entity grids."** **Still stale for the scene grid**, exactly as round 5
  said. The row's sentence "the same pixels on the canvas have no hit element at
  all and open nothing" is the opposite of what I measured: both lists open,
  item for item and box for box against the DOM's, and they open from the
  keyboard where the DOM's do not. The row's own next clause already inverts the
  clause for this surface, so what it needs is the old sentence struck rather
  than a new fact.
- **"Canvas shadows are DEVICE pixels, not user units."** Still five raw sites
  in `grid-scenes/src/plate.ts`, with the line numbers moved by the scrubber
  commit: the banner's neon chain at 877, the avatar halo at 1051, the studio
  logo's and the studio text's ink at 1096 and 1116, and the checkbox glow at
  1215. The duration pill's text shadow at 767 carries the factor.
- **"A canvas shadow inherits the source's alpha."** Closed for this bundle's
  two pills by round 5; not re-measured.
- **"The canvas grids ship ON by default in 1.25.0."** Round 5 flagged this row
  as stale and dangerous when it still said PREVIEWS; it has been rewritten and
  is now correct.
- **"The canvas hover does not draw the theme's 3D tilt or its glare."** Still
  no longer true of the scene grid. Not re-measured this round.
- **"The scene list has no hover scrubber while the home page's canvas scene
  cards do."** **Closed**, section 2.2.
- **"`prefers-reduced-motion` disagrees about the tier halo."** **Closed**,
  2.1 N3.
- **"The performer avatar's 1.18 hover pop is drawn on neither half of the
  canvas card."** **Closed**, 2.1 N4.
- **"The canvas card holds its hover under an open popover and the DOM card
  does not."** Still true and still the canvas ahead: `hold {held: true}` with
  the preview playing against the DOM's `.scene-card:hover` going 1 to 0.

Rows this round adds:

- **The canvas reads a fractional pointer x where Stash reads an integer one,
  so the two builds name adjacent sprite tiles at some pointer positions**
  (new N1): 3 of 24 at 1440 and 5 of 24 at 390 tilt-free, one `Math.floor` from
  parity, and the canvas is the more precise of the two.
- **The tilt's consequence on the scrubber, with a number.** The existing
  "the tilt is not followed by the hit layer" row now costs 10 of 24 pointer
  positions at 1440 in the default condition, because the DOM card's own
  divisor wobbles 283.29 to 284.50 under the perspective while the canvas's is
  a flat 282.04.
- **The performer read-out is placed 4.86px differently on the two cards, and
  the theme's own card is the one that misses its intended 6px gap** (new N2).
- **A tier halo measured over six frames 330ms apart is a quarter of a breathe
  cycle, and every round's halo number has been phase-dependent.** Three rounds
  read 224, 218 and 186 for the same row of the same card on builds whose halo
  did not change. Over 26 frames the peak is 235 against the DOM's 246. A rig
  note more than a defect, but it has cost three rounds a number nobody could
  reconcile.
- **The deploy directory can move mid-review and `stamped.sh`'s fingerprint is
  what catches it.** Mine moved from `31f850f74b4f` to `a52bc6fe1390` between
  my first run and my second, which was `f94b3a1`'s `01_tokens.css` landing. The
  fingerprint line is the only thing in any output that said so.

---

## 6. Environment, so a reviewer does not re-find it

- **Bare `/scenes` lands on the user's saved default filter, which sorts
  RANDOM.** Every comparison here pins `?perPage=N&sortby=date&sortdir=asc`.
  Card 0 is scene 202 (Diamond, and the one card in the set with a
  watched-progress bar), card 1 is 419, card 2 is 885.
- `perPage=40` is Stash's own default for this filter, so the URL normalises to
  `/scenes?sortby=date&sortdir=asc` and the reported path loses it. The card
  count is the thing to check, not the query string.
- **`stamped.sh` needs `entity/pre-light.js` NEXT TO ITSELF.** It reads
  `$HERE/entity/pre-light.js` for a light run, and `tools/` is gitignored so it
  does not follow a worktree or a scratch copy. A light run without it fails
  three attempts with `__wrongmode` and says nothing about the missing file
  except one `cat:` line on stderr before the fingerprint.
- **The performer and studio tab strips are `.nav-tabs .nav-link`, not
  `.nav-link`.** The bare selector matches the main navbar, and a run that uses
  it walks `/scenes`, `/images`, `/groups`, `/scenes/markers`, `/galleries`
  while printing perfectly plausible per-tab numbers. Mine did, for one run.
- The canvas card's host carries `scene-card`, so `.scene-card` counts 40 with
  the switch ON. Use `.scene-card:not(.refract-scenegrid-card)` for the DOM's.
- The canvas O pill is `.refract-scenegrid-o` and carries no `.stash-o-count`;
  the tag badge is `.refract-scenegrid-tag stash-tag-count`, because that one
  needs the theme's delegated hover list.
- The tag list's visible element is `.refract-tag-popup-portal--show` at body
  level, not the `.stash-tag-popup` template that sits inside every badge at
  zero size; the performer read-out is
  `.refract-performer-name-tooltip-portal--card --show`. A selector list built
  from `.stash-tag-popup` alone finds 40 hidden templates and reports every box
  as zero.
- `stashUserscriptLibrary7dJx1qPFork` throws `findScene.performers is not
  iterable` twice on every scene route on both builds; `ScenePlayer-*.js` throws
  one null `querySelector` on the leaving half of a scene-page round trip.
  Neither reached `window.__errors` in any run of mine.
- Headless Chrome's autoplay policy mutes every preview here.

---

## 7. What I could not exercise, and why

- **Touch selection.** `grid.ts` gates the long press on `e.pointerType !==
  'mouse'` and the shared probe dispatches mouse pointers only. Rounds 1 and 2
  measured it with touch emulation. It matters because on a touch device the
  drawn checkbox is never shown and the long press is the only way in.
- **The build log's "nothing at rest changed" measurement.** It compares the old
  `grid-scenes/dist` against the new through one dev plugin, and this lane has
  only the deployed build. I substituted an eyeball plus a DOM comparison, which
  is a weaker instrument for the same claim.
- **The marker's one-column pixel claim.** The theme lays the strip over the
  watched-progress bar, which is accent and co-located, so I have no window that
  isolates the marker. The rows and the band MAD are what I can offer.
- **The lane's DOM rise clock.** My first DOM sample already had `activeIndex`
  resolved, so I measured the CSS transition and not Stash's 50ms throttle in
  front of it. The endpoints and the 200ms both agree.
- **The unmuted sound branch, zoom level 3, the Classic scene-card fallback, a
  group's scene list, the interactive heatmap.** All five for the reasons round
  5 gives, unchanged.
- **The edit hand-off dialog and the pixel re-measurement of rounds 2 to 4's
  pill shadows and checkbox layering.** Round 5 passed all of them on numbers
  and my brief named a different set of essentials; I verified the behavioural
  half of the checkbox items and left the pixels.
- **The sparse entity, the empty result and the failed cover.** Round 5 passed
  all three; not in this round's essentials and not re-run.
- **A headed browser.** Everything here is headless Chrome on the machine's real
  GPU at DPR 1. N1 reproduces on three instruments (the canvas's own
  `scrubIndex`, Stash's inline marker width, and the two `offsetX` readings), so
  it is not a headless artefact.

Evidence, screenshots and probe scripts are in this session's scratchpad under
`rv6-sg/` (`shots/band-dom.png` and `shots/band-cv.png` for the scrub frame,
`shots/tier-*` for the halo, `shots/rest-*.png` for the card at rest,
`shots/first-*.png` for the first load at both widths, `acts-sweep-*.json` and
`acts-sweepD-*.json` for N1's twenty-four positions, and the `out-*.txt` run
logs for everything quoted above).
