# review4-grid: the WebGL performer grid, round 4

Surface: `refract.webglPerformerGrid`, drawn by `grid/dist/refract-grid.js`
through Stash's `PerformerCardGrid` patch point, on `/performers`,
`/performers?perPage=250`, and the Performers tab of a tag and of a studio.
Source `grid/src/`. Round 1 `docs/briefs/review-grid/REVIEW.md`, round 2
`docs/briefs/review2-grid/REVIEW.md`, round 3
`docs/briefs/review3-grid/REVIEW.md`. Fix lane under review:
`docs/briefs/grid-fixes-4/BUILD_LOG.md`.

## What was measured, and that it is what is live

The deployed candidate at `C:\Users\ethork\.stash\plugins\refract\`.
`DEPLOYED_FROM.txt` tail: `FULL TREE 5ce3b53 entity-pages (overseer, v1.25.0
candidate after fix round 3) 2026-09-07 06:42, parity 50/50`. Verified before
measuring, with `\r` stripped from both sides: the deployed `refract.js`
(sha256 prefix `ca92f4134aac`), `grid/dist/refract-grid.js` (md5
`9940325637537539ab08c3d1caed10fb`), `pages-front/dist/refract-front.js` (md5
`0083111fbbab263066f660d68658453b`) and **all nineteen files in `css/`** are
byte-identical to the same files at `5ce3b53`. All four grid-fixes-4 commits
(`b7f97da`, `04a93f1`, `9a15791`, `8f90b30`) and polish-3's reduced-motion fix
(`07d9b17`, merged at `51cda7f`) are ancestors of `5ce3b53`, so this is the
first round that measures the fixed theme and the fixed canvas together, with
no dev plugin. `entity-pages` has moved to `c41508d` since the deploy;
`git diff --stat 5ce3b53 c41508d` is one docs file, so the tree under review is
the tree that is live. Every run printed the same build fingerprint,
`c594d0baaf09`.

Served through the auth proxy on :9998. Probe port 9240,
`PROBE_LANE=review4-grid`, a copy of the shared `tools/measure/probe.js` and
`stamped.sh` in this session's scratchpad with the port changed and nothing
else (plus `entity/pre-light.js` copied in unchanged, which `stamped.sh` reads
for the light run). Every run carried, in order, `pre-errs.js`, `pre-logs.js`,
`pre-guard.js`, `pre-clear.js` and exactly one seed (`pre-grid-on.js` /
`pre-grid-off.js`, with `pre-lite.js` beside the seed for the lite run and the
three canvas seeds together for the coexistence run), each locking its key on
`Storage.prototype`. Three additional prescripts were used, all passive or
read-only, and none of them writes: `pre-rv4-body.js` records the full body of
every `/graphql` POST so a swallowed mutation can be compared byte for byte
(the guard truncates its own copy at 160 characters); `pre-rv4-focus.js`
records `focusin` so 80 real Tab presses can be read back as one walk;
`pre-rv4-favfail.js` answers `PerformerUpdate` with a GraphQL error so the
failure path can be exercised without a write. Every hover, click and key press
below is a real CDP input event. Nothing was deployed, no plugin was installed,
and nothing outside this file was changed.

Live configuration read off the body on every run: `refract-perf-layout-card`,
`refract-flourish-tiers`, `refract-rating-system-stars`, `refract-purple`,
`refract-minimal-cards`, `refract-pc-hide-score`,
`refract-performer-card-hover`, `refract-cb-tray-off`. Dark, not lite.

**No writes escaped.** After the last run `{ configuration { ui } }` holds no
`own*Page` and no `webgl*` key at the top level or under `refract`, and the
user's own values are intact: `refract.pcPills` still `rating,age,o,scenes`,
`refract.pcCountryMode` still `name`, `refract.accent` still `purple`,
`refract.liteMode` and `refract.lightMode` still `0`, `refract.flourish` still
`extravagant`, `refract.perfCardStyle` still `refract`. **Four hearts were
clicked, all on performer 1691 (1cunningkitten)**, two on each build, in runs
whose mutation was swallowed or refused. 1691 and 1310 (18yearoldsluttt), the
ids the earlier rounds clicked, both still read `favorite: false` on the
server.

---

## 1. Verdict

Every round-3 finding that was a finding is closed, and closed by numbers I
took myself rather than by the fix lane's: the reduced-motion tier divergence
is gone on both builds, the phone touch floor is met on every check and every
sub link at 390 and 600 with zero overlapping pairs, the pill interiors have
crossed from eight levels under the theme's to two and a half over, and the
favourite now sends Stash's own `PerformerUpdate`, byte for byte the same 1098
bytes the DOM card sends. It is safe to offer as a preview and it is **still
not safe as the default**, for the reason round 3 gave and the ledger ruled on:
the theme's card carries a flip control, an Ascension rank and score and four
count popovers that the canvas does not draw, and that can now be shown on one
card rather than in the abstract. What would embarrass the author first is
smaller and newer: side by side on the same page the canvas card's stat strip
reads visibly hotter than the theme's, because the label and the value are
baked much too white and lose about half the accent tint the theme's
gradient-clipped text carries, and the eyebrow is the worst of it at three to
four times the theme's bright ink.

---

## 2. Re-verification of round 3

Round-3 numbers by that review's own steps and windows. R1 to R4 are
`review3-grid` section 4; the favourite write is the item its section 5 left
standing; the next two rows are the relayed front-page findings this round
re-checked; the rest are the round-1 and round-2 spot checks the brief asks
for.

| # | Round-3 finding | Verdict | Measured now |
|---|---|---|---|
| R1 | Card back, Ascension rank and score, count popovers absent | **Unchanged, and correctly a ruling rather than a finding** | Switch off, `/performers?sortby=name&perPage=40` at 1440: 40 `refract-card-flip-btn` (27 x 40 each), 162 elements matching `[class*="hon-"], [class*="ascension"]`, 84 count elements, 37 `.card-popovers` hosts. Switch on: **0 of each**, and the hit layer holds exactly `refract-grid-hit`, `-fav`, `-check`, `-sub`. Shown on one card in section 4.4. |
| R2 | Under reduced motion the tiered card is a different card on the two builds | **Closed, both halves** | Theme half (polish-3, now live): on `/studios/315/performers` under the mode every tier including Legendary reports `animation-name: none` and `border-color: rgba(255,255,255,0.12)`, which is the untiered card's own value, and **0 of 8 rects move over 1.8 s**; the light arm gives every tier `rgba(147,51,234,0.18)`. Canvas half: the 8px gutter beside the Legendary card reads **12.70 mean / 15.50 p90** against the DOM's 10.25 / 11.00, where the fix lane's before was 164.69 / 202.04; Bronze **12.20 / 13.00** against 10.26 / 11.00, before 167.42 / 212.14. Two independently settled canvas frames of the whole 1440 x 1000 viewport are **pixel identical, 0 differing pixels of 1,440,000**. |
| R3 | Three of four canvas targets under the 44px floor on a phone | **Height closed; width left alone by a decision the build log states** | Grid mode (390 and 600): every check **44 x 44**, every sub **44 tall**, **0 overlapping pairs** over 36 / 28 / 47 / 31 targets on four route-and-width pairs, and every in-viewport target answers `elementFromPoint` with itself at its centre and at both vertical edges. Flex mode (1440) unchanged: check 31.5, sub minimum height 13.09, 52 of 72 targets under 44 as before. The breakpoint is the theme's own and there is only one of it: grid at 768, flex at 769. Widths untouched, which leaves 11 sub targets under 44 wide at 390 on `/performers` and 15 on `/tags/52/performers`, minimum **18.02**. New finding N2. |
| R4 | Untiered card's pill interiors eight levels dimmer than the DOM's | **Closed, with a small overshoot** | R4's own window, `/performers?q=1cunningkitten` at 1440 dark, median inside each of the DOM's four pill rects inset 3px: canvas **75.64 / 97.14 / 86.43 / 72.43**, median of four **81.03**, against the DOM's 73.57 / 90.49 / 83.21 / 69.64, median **78.39**. The review read 69.98 against 77.78 in the same window, so the reproduction is exact and the gap goes from **-7.80 to +2.64**. The rim (3 to 7px in) reads brighter than the core on all four pills on both builds, which was the structural half of the finding. |
| 5 | The favourite went through the bundle's own `RefractGridSetFavorite` | **Closed** | A real click at (248.6, 178.83), card 1's heart, 1440 dark, on the canvas and then on the DOM, with the full body recorded: both send `PerformerUpdate` with `{"input":{"id":"1691","favorite":true}}`, both **1098 bytes**, both md5 **`4851ae4857cf7d90ff9905cede509b4d`**. `aria-pressed` goes false to true and the accessible name goes "Add 1cunningkitten to favourites" to "Remove ...". Under a prescript that refuses the mutation the canvas reverts both and shows Stash's own danger toast, "Could not add 1cunningkitten to favourites."; Stash's own card in the same case shows nothing and leaves `rej ApolloError: refused by the probe` on the page. |
| front 3.2 | The gender glyph was 0.65 of the theme's on each axis | **Closed** | Ink counted as `R > 140` and `R - G > 40` inside the DOM's own 18.89px box, 1440 dark, reduced motion: Aaliyah Hadid **133 px, box 13 x 19** against the DOM's 121, 13 x 19; Aaliyah Yasin **129, 13 x 19** against 122, 13 x 19; Abbie Sykes **133, 13 x 19** against 125, 13 x 19. Mean R and G within 3 on all three. The ink box is the DOM's exactly; the count runs 6 to 10 per cent over, which is the glow filling a correctly sized box. (Abella Danger reads 16 x 19 / 168 against 18 x 19 / 212, but her Legendary sash paints pink into the same window on both builds, so that card is not evidence either way.) |
| front 3.6 | The pill's mark and value were drawn as one centred run | **Closed** | Ink over luminance 170 inside the DOM's own 13.08px O-count mark box, 1440 dark: 1cunningkitten **67.5%, box 12 x 13** against 65.7%, 13 x 13; 18yearoldsluttt **70.4%, 13 x 13** against 66.9%, 13 x 13; Aaliyah Hadid **70.4%, 13 x 13** against 66.9%, 12 x 13; Aaliyah Yasin **79.3%, 13 x 13** against 74.6%, 12 x 13. Where round 3 read 49 per cent against the DOM's 62, the canvas is now 3 to 5 points heavy in the right box. Interior ink centroids agree to 0.77, 1.02 and 2.40px on the Rating, Age and O count pills. |
| N1 (r2) | Scrolling throws and the grid goes blank | **Closed, re-proved after the hit layer changed** | Section 3. |
| N2 (r2) | A tiered card does not respond to hover | **Closed, and the union holds over the new bands** | At 390 under reduced motion, hovering the country band 15px above the caption produces exactly the same frame as hovering the card's own centre: mean absolute difference against rest **25.81 in both cases**, identical to the tenth of a level per rim column, and returning the pointer off the card restores the rest frame to **0.00**. So the enlarged bands neither break the card's hover nor flicker as the pointer crosses. |
| N3 (r2) | Tier halo cut at 24px above the first row | **Closed, still** | `canvasTop` is **-120** on every route measured. |
| N5 (r2) | Selection disc misplaced, no mouse route into selection | **Closed, still, at both widths** | Real click at the check's own centre: at 1440 the check is (25.00, 152.94) 31.5 x 31.5, `aria-checked` goes true and Stash's own toolbar reads **1**; at 390 the check is (22.14, 109.05) **44 x 44**, `aria-checked` true, toolbar **1**. |
| N6 (r2) | Within a card, Tab reaches Scenes before Country | **Closed, still** | 80 real Tab presses, 81 focus stops, **40 grid tabstops** walked. Per card the order is hit, favourite, check, `Performers from XX`, `Scenes with X`. Every grid tabstop reports `2px solid rgb(192, 132, 252)` at `outline-offset: 2px` with `:focus-visible` matching, one value across all 40. No positive `tabindex` on the page. |
| N7 (r2) | Reduced transparency has no defined behaviour | **Closed, still** | Signature `t--s-----\|t\|rating,age,o,scenes\|r` under the mode, 0 errors. |
| F2 | No-image performer a blazing white silhouette | **Closed, still** | `/performers?q=Alehia`, the sparse card: both builds draw the accent-purple silhouette, and **neither draws a stat strip at all** when every stat is empty, so the canvas follows the theme rather than drawing four dashes. |
| F6 | Disambiguation gone from the banner | **Closed, still** | `/tags/52/performers`: canvas banner and hit accessible name are `Aella Aella Girl`, the DOM's banner the same. |
| F7 | Country caption and Scenes pill stop being links | **Closed, still** | Every sub href on `/performers?sortby=name&perPage=40` compared against the DOM's for the same performer id: **20 of 20 Scenes links byte-identical**, query encoding included, and the canvas's four country hrefs are a subset of the DOM's eight, byte for byte. |
| F8 | No way to start a selection with the mouse | **Closed, still** | The real clicks under N5. |
| F10 | Partial row left-aligned where Stash centres it | **Closed, still** | One result: canvas card x **583.39** against the DOM's 583.41. |
| F11 | Legendary loses its colours, Perfect its rainbow | **Closed, still** | Tier sashes drawn and coloured on the canvas on `/studios/315/performers` and on the 250-per-page screenshot. |
| F14 | Focus ring right by accident | **Closed, still** | The single ring value across 40 walked tabstops, under N6. |

**Tally: 4 of 4 round-3 findings resolved (R2 and R4 closed, R3's height half
closed and its width half left open by a stated decision, R1 unchanged and
still a ruling rather than a finding), the favourite write closed, 2 of 2
relayed front-page findings closed, and 11 earlier findings spot-checked and
still closed.** Nothing regressed elsewhere. Three new findings, one of them
worth a release.

---

## 3. The scroll, re-proved

The hit layer's geometry changed this round, so N1 was measured again from
scratch rather than carried. Each cycle assigns
`document.scrollingElement.scrollTop = scrollHeight`, waits 800 ms, assigns 0,
waits 800 ms, then reads the virtualiser's live count, the hit, check, sub and
favourite counts, whether every visible grid cell answers `elementFromPoint`
with a hit-layer element, the document node count and the running uncaught
error count. The hit layout at the top is compared rect by rect against the
rest frame captured before the first cycle.

| route | width | cycles | live / hits / checks | cells covered | top layout identical to rest | nodes at end | uncaught errors |
|---|---|---|---|---|---|---|---|
| `/performers?perPage=250` | 1440 | 10 | 20 / 20 / 20 every cycle | 15 of 15 every cycle | **10 of 10** | 622, same as rest | **0** |
| `/performers?perPage=250` | 390 | 10 | 10 / 10 / 10 every cycle | 6 of 6 every cycle | **10 of 10** | 578, same as rest | **0** |

`scrollHeight` is 21,196 at 1440 and 33,120 at 390, so each cycle traverses the
whole list. `after-10-cycles.png` in this session's scratchpad under
`rv4-grid/` is the 1440 page after the tenth cycle: five columns of drawn
cards, thumbnails, tier frames and stat strips, mean luminance 100.9 over the
card band where a blank page would read the page ground at about 20.

The other stability items, all clean and all with 0 uncaught errors. Five cold
loads of `/performers?sortby=name&perPage=40` report an identical row (cardW
273.2, 5 columns, 20 live, 20 hits, 20 checks, 32 subs, 6 glow textures, 20
thumbnails, 624 nodes, 1 canvas, `swallowed: 1`). Five click-in-and-Back rounds
leave exactly one canvas, one root, one hit layer, 20 hits and 624 nodes every
time, with 3,854 nodes and no diagnostics object on the performer page in
between. A zoom relayout driven through Stash's own slider takes the grid from
1 / 273.2 / 5 columns / 20 live to 2 / 344 / 4 / 12 with the hit, check and sub
counts tracking and a full scroll cycle clean after it. The in-session search
filters to one result and leaves 516 nodes. Stash's own pager, driven by a real
click, moves the grid to `p=32` and rebuilds it with 20 live, 20 hits, 20
checks, 29 subs and one canvas, with a clean scroll cycle after.

---

## 4. New findings, ranked by how often a user hits them

### 4.1 N1. The stat strip's label and value are baked much too white, and lose about half the accent tint the theme's text carries

**Steps.** `/performers?q=1cunningkitten` and
`/performers?sortby=name&perPage=40`, 1440, dark, reduced motion, both builds.
Windows are the DOM's own `.stash-perf-label` and value-span rects, so both
builds are read inside the same boxes. Every card on every route at every width
carries this.

The theme paints both the eyebrow and the value with
`background-image: linear-gradient(135deg, rgb(255,255,255) 0%, rgb(168,85,247) 100%)`
clipped to the text, `color` and `-webkit-text-fill-color` both
`rgba(0,0,0,0)`, plus
`drop-shadow(rgba(0,0,0,.85) 0 1px 2px) drop-shadow(rgba(168,85,247,.85) 0 0 4px)`.
So each glyph run ramps from white at its top left to accent purple at its
bottom right. The bake does not carry the ramp.

**The eyebrow**, ink over luminance 150 and accent tint measured as mean
`B - G`:

| card and label | canvas mean | canvas ink | canvas tint | DOM mean | DOM ink | DOM tint |
|---|---|---|---|---|---|---|
| card 1 Rating | 113.4 | **32.5%** | 40.3 | 88.0 | **7.1%** | 68.8 |
| card 1 Scenes | 112.7 | **31.5%** | 34.7 | 86.4 | **8.9%** | 68.9 |
| card 3 Rating | 158.9 | **43.5%** | -30.4 | 134.6 | **17.7%** | -41.0 |
| card 3 Scenes | 132.8 | **30.2%** | -24.1 | 116.7 | **12.1%** | -37.1 |

**The value**, same treatment:

| card and value | canvas mean | canvas ink | canvas tint | DOM mean | DOM ink | DOM tint |
|---|---|---|---|---|---|---|
| card 1 `346` | 124.7 | 41.4% | 58.1 | 100.0 | 22.0% | 69.5 |
| card 2 `40` | 126.2 | 41.6% | 59.2 | 100.6 | 23.9% | 69.5 |
| card 3 `2.5` | 135.5 | 36.4% | -36.9 | 124.4 | 28.2% | -36.0 |
| card 3 `66` | 135.5 | 37.8% | -39.6 | 122.6 | 27.3% | -37.6 |

Read glyph by glyph across the `346` run on the isolated card, the DOM ramps
from `176/150/201` at the left to `186/118/248` at the right, ends on 14 near-
white pixels and averages 74.4 of `B - G`; the canvas stays between
`245/240/249` and `205/157/250`, ends on **59** near-white pixels and averages
**50.6**. The peak is 255 on the canvas against the DOM's 236.

**This is not the new inset light.** Subtract each pill's own interior median
and the glyph still carries far more ink on the canvas: on the Scenes pill the
value sits **55.9** levels above its own fill against the DOM's 31.5, on the O
count pill **33.1** against 19.4.

**It is specific to the strip.** In the same frames the country caption reads
127.3 mean / 19.5 per cent ink against the DOM's 132.2 / 24.2, and the name
band 77.8 / 12.5 against 82.2 / 13.7 on a dark cover and 162.3 / 67.1 against
160.4 / 64.5 on a bright one. Those two are the DOM's to within five levels.
Only the gradient-clipped text in the pills diverges.

**A second, smaller thing in the same window.** The eyebrow's baseline is one
pixel high: scanned row by row, the canvas's `Rating` label occupies rows 512
to 516 and the DOM's rows 513 to 517, and the canvas's rows are flat (148, 142,
145, 147, 140) where the DOM's decay (119, 96, 103, 101, 93), which is the
gradient again.

**What should happen.** The label and the value should carry the theme's ramp:
white at the top left of the run, accent at the bottom right, at the theme's
own weight.

**Rule.** P1, the chrome never out-saturating the content, and 6.13, an eyebrow
is never brighter than the content it introduces. Also 10.1's rule that the
comparison is against the surface being replaced: a user flipping the switch on
the same page sees the strip get hotter, and the eyebrow is where it shows.

**Fix: build**, in `grid/src/plate.ts`, which `pages-front` bakes through, so
the home rows carry it too.

### 4.2 N2. The country link's tap target is the width of its own ink, 18px on the narrowest card, where the theme gives it the whole row

**Steps.** `/performers?sortby=name&perPage=40` and `/tags/52/performers` at
390 x 844, dark, both builds. Widths of the country link's own rect.

| build | route | country target | narrowest |
|---|---|---|---|
| canvas | `/performers` 390 | 29.61 to 64.45 wide, **44 tall** | 29.61 x 44 |
| DOM | `/performers` 390 | 68.02 to 157.58 wide, 10.08 to 11.48 tall | 68.02 x 10.08 |
| canvas | `/tags/52/performers` 390 | **18.02** to 43.94 wide, 44 tall | **18.02 x 44** |
| DOM | `/tags/52/performers` 390 | up to 142.21 wide, 11.48 tall | as above |

The theme's `a.stash-perf-country` is a block that spans the strip, so it is
153.73 wide on a 171px card and 255.81 on a 273px one. The canvas's target is
the caption's drawn extent. The height half of R3 is genuinely fixed and the
canvas now beats the theme on that axis, but on a 156px-wide card in a tag's
Performers tab the only route to the country filter is **18px wide**, which is
under half the floor on the axis a thumb is least accurate on, and about a
ninth of what the theme gives.

Counted the other way the fix is a net gain, and that is worth saying:
sampling every other pixel of a card at 390, the canvas gives **81.4 to 87.5
per cent** of the card to the performer link against the theme's **77.6 to
79**, because the theme spends 11.8 to 13.6 per cent on dead pill area that the
canvas turns into real targets. So the bands did not steal card taps; they took
slack.

**Why it was left, and why it is still worth a row.** The build log's reason is
that widening a band would run it into a neighbour, and on the Scenes pill that
is exactly right: its neighbours in the strip are drawn pills that are not
links, and a wide band would turn a tap on the O count into a scenes filter.
The country caption is different, because it sits on its own row above the
strip and the canvas draws nothing else on that row. It is not free either: at
390 the country band (y 558.19 to 602.19 on card 3) and the Scenes band (578.8
to 622.8) already overlap in y by 23px and stay apart only because their x
ranges are disjoint, so widening the country band to the row would put the
pairwise splitter to work for the first time on this library. That is a piece
of work rather than a one-line change.

**Rule.** 6.11's 44px touch floor, and the ledger's own precedent of filing
target sizes rather than passing them silently.

**Fix: build, or a ledger row** if the answer is that a 44px-tall band of the
caption's own width is the settled shape for a drawn link.

### 4.3 N3. The favourite's failure toast says what happened but not what to do

**Steps.** As the favourite row in section 2, with the mutation refused.

**What happened.** Stash's own toast container shows
`Could not add 1cunningkitten to favourites.` British, sentence case, names the
performer, no jargon.

**What should happen.** 6.21 asks an error to say what happened **and what to
do**, specifically. The sentence stops at the first half.

**Rule.** 6.21. Lowest priority in this report by a distance: it is one clause
of copy on a path a user reaches only when the server refuses a write, and the
surface it replaces shows nothing at all and leaves an unhandled `ApolloError`
on the page, so this is strictly better than the thing it stands in for.

**Fix: design**, one clause.

### 4.4 R1, shown on one card

Worth recording concretely because round 3 could only describe it. On
`/performers?q=Ainara` the theme's card carries, drawn and visible, the
Ascension rank badge: `refract-ascension-icon`, `hon-rank-text` reading `113`
and `refract-ascension-score` reading `8.80`, at the right end of the country
row at (673.4, 509.8) 32.9 x 11.2. The canvas card in the same place draws
nothing there. That is a third-party plugin's data on a user who has that
plugin installed, and it is one of the three things the ledger's preview ruling
names. The ruling stands for this release; the card is the picture of what the
ruling costs.

---

## 5. What passed

The fix lane does not need to re-verify any of this.

**Geometry and layout.** Card x and width, canvas against DOM, at 1440:
`/performers` 273.2 against 273.19, one result centres at 583.39 against
583.41, `/studios/315/performers` 267.19 both. Resize down through 1440, 968,
807, 600, 390 ends at cardW 171.10, 2 columns, grid mode, 10 live, 10 hits, 578
nodes, `scrollWidth` 390; up through 390, 600, 807, 968, 1600 ends at cardW
252.67, 6 columns, flex mode, 24 live, 24 hits, 643 nodes, `scrollWidth` 1600.
`scrollWidth` equals `innerWidth` at every stop in both sweeps, one canvas
throughout, **0 errors in either direction**. The mobile breakpoint is read
from one place and matches the theme's exactly: 768 is grid mode with 44px
bands, 769 is flex mode with 31.5 and 13.09.

**Modes.** Lite honoured, signature `tl-s-----|t|rating,age,o,scenes|-`, glow
textures 6 to **0**, 20 thumbnails still drawn, 624 nodes, 0 errors. Reduced
transparency honoured in the signature, 0 errors. Reduced motion honoured,
signature `t-ms-----`. Light falls back to the DOM grid with one line,
`[refract-grid] falling back to the DOM grid: light mode`, 40 DOM cards, 3,577
nodes, no error.

**Three canvas switches at once.** With `webglPerformerGrid`,
`webglEntityGrids` and `webglSceneGrid` all seeded on, each route draws exactly
one canvas and the right owner draws it: `/performers` and
`/tags/52/performers` give `refract-grid-root` with 20 hits, `/scenes` gives
`refract-scenegrid-root`, `/tags` gives `refract-eg-root`. All nine
registration lines appear on every route and none of them fights. **0 errors on
any of the four.**

**The sparse entity.** A performer with no image, no rating, no age, no O count
and no scenes draws at the same x, y and size on both builds, with the same
accent silhouette and, on both, no stat strip at all.

**The favourite path.** Covered in section 2, including the failure path and
the toast. One divergence in the canvas's favour: the canvas heart carries
`aria-pressed`, Stash's own button carries none.

**Voice.** The accessible names are British and sentence case: "Add X to
favourites", "Remove X from favourites", "Select X", "Scenes with X",
"Performers from US". No emoji, no em dash and no jargon anywhere in the
surface's own strings.

**Console.** Zero uncaught errors in every run in this round except the two the
ledger already records: `swallowed: 1` per load is stash-tv's
`ConfigurePlugin`, and the failure-path run picked up
`Cannot read properties of undefined (reading 'findScene') @plugin/stashUserscriptLibrary...`,
which belongs to another plugin and appears with the switch off too.

---

## 6. The open ledger

Rows naming this surface, checked on this build.

- **"The canvas grids still freeze the tier halo at alpha 0.86 under reduced
  motion."** **Closed.** Both halves, with the numbers in section 2's R2 row.
  Remove the row.
- **"Performer grid drops the favourite vignette under reduced motion where
  `03_cards.css` keeps it static."** **Still true, and the row understates it
  slightly.** In the favourite button's own 50.38px box under the mode the
  canvas draws **662** heart-pink pixels and the DOM draws **39**, which is the
  ruled house answer and not a defect. But the row also says both builds
  scatter the static hearts across the card, and in the picture's middle band
  the canvas draws fewer of them than the DOM at both motion settings: **264
  against 1199** under reduced motion and **692 against 1548** at default. The
  whole-card counts are much closer (canvas 2760 against 3122 at default), so
  this is where the hearts land rather than whether they are drawn. Worth a
  clause on the row rather than a finding.
- **"Hover popovers behind a card's counts are absent on every canvas grid."**
  **Still true**, and on this grid it is one step further than the row
  describes: the row says the chips carry their label as a native `title`
  tooltip, and on the performer grid the hit-layer elements carry **no `title`
  at all**, only `aria-label`. The two sub links are real links with real names,
  so nothing is unreachable; the row should say the `title` fallback is the
  entity grids' and not this one's.
- **"Canvas shadows are DEVICE pixels, not user units."** **Unchanged and still
  correctly scoped.** `grid/src/plate.ts` carries `DROP` and redefines the three
  shadow properties in `makeCanvas`; `grid-scenes/src/plate.ts` still writes raw
  `ctx.shadowBlur` values at six call sites and `pages-front/src/frame.ts` is
  unchanged.
- **"`stash-perf-empty` has no CSS rule."** **Still true.** Nothing in `css/`
  matches the class, and both builds draw the empty pill at full strength.
- **"The canvas grids ship as PREVIEWS in 1.25.0."** **Still true**, with the
  numbers in R1 and the picture in 4.4.
- **Suggested new rows.** (1) N1, the strip's gradient-clipped text baked too
  white and too flat, which reaches `pages-front` through the same file. (2) N2,
  the country link's target width on a phone, with the reason widening it is
  not free. (3) The clause on the favourite-vignette row above.

---

## 7. What I could not exercise, and why

- **A hardware wheel or trackpad.** Scrolling was driven by assigning
  `scrollingElement.scrollTop`, which fires the event the virtualiser listens
  to, over 20 full cycles at two widths. `Input.dispatchMouseEvent` with
  `type: mouseWheel` is available through `PROBE_ACTIONS` and was used only for
  the zoom run; round 3 covered 644 intermediate positions and nothing this
  round changed the virtualiser.
- **Flipping the switch mid-session.** The seed locks the key on
  `Storage.prototype` precisely so the server pull cannot undo it, which also
  means a probe cannot flip it. The mount and unmount paths were exercised
  instead by five click-in-and-Back rounds, one zoom relayout, one in-session
  search and one pager jump.
- **The 18.02px country target's hit test.** On `/tags/52/performers` at 390
  nothing in the hit layer is inside the viewport at rest, because the tag
  header pushes the first row below the fold, so N2's narrowest target was
  measured by its rect rather than by `elementFromPoint`. Every in-viewport
  target on the other three route-and-width pairs was hit-tested and all
  answered.
- **The country flag chip (F13) and `pcCountryMode`.** Not re-seeded; nothing in
  grid-fixes-4 touched it and round 2 closed it.
- **Decimal rating mode.** The instance is on stars and changing the server's
  rating system would be a write.
- **The card customiser's element roster in Settings.** Same as every earlier
  round: the roster chips carry no matchable label. Covered instead by reading
  the drawn strip against the DOM's under the user's own `refract.pcPills`.
- **Find-in-page and GPU memory.** No harness path to either, as in rounds 1 to
  3.
- **Light mode on the canvas.** Falls back by design; the fallback itself and
  the theme's light reduced-motion arm were both verified.
