# review3-grid: the WebGL performer grid, round 3

Surface: `refract.webglPerformerGrid`, drawn by `grid/dist/refract-grid.js`
through Stash's `PerformerCardGrid` patch point, on `/performers`,
`/performers?perPage=250`, and the Performers tab of a tag and of a studio.
Source `grid/src/`. Round 1: `docs/briefs/review-grid/REVIEW.md`. Round 2:
`docs/briefs/review2-grid/REVIEW.md`. Fix lane under review:
`docs/briefs/grid-fixes-3/BUILD_LOG.md`.

Reviewed against the deployed candidate at
`C:\Users\ethork\.stash\plugins\refract\`. `DEPLOYED_FROM.txt` tail:
`FULL TREE 8596f2a entity-pages (overseer, v1.25.0 candidate after fix round 2)
2026-09-07 04:35, parity 50/50`. Verified before measuring, with `\r` stripped
from both sides: the deployed `refract.js`, `grid/dist/refract-grid.js` and
`pages-front/dist/refract-front.js` are byte-identical to the same three files
at `8596f2a`. Deployed `refract.js` sha256 prefix `230306e40c49`; deployed
`grid/dist/refract-grid.js` md5 `bc1b2067932a64e4ef781ce630db8b80`, which is
NOT the `531b3a9a...` the fix lane's log ends on, so this review measures the
merged bundle rather than the one that lane left behind. `entity-pages` has
moved to `875d014` since the deploy; `git diff --stat 8596f2a 875d014` is one
docs file, so the tree under review is the tree that is live.

Served through the auth proxy on :9998. Probe port 9240,
`PROBE_LANE=review3-grid`, a copy of the shared `tools/measure/probe.js` and
`stamped.sh` in this session's scratchpad with the port changed and nothing
else. Every run carried, in order, `pre-errs.js`, `pre-logs.js`,
`pre-guard.js`, `pre-clear.js` and exactly one seed (`pre-grid-on.js` /
`pre-grid-off.js`, and `pre-ownFrontPage-on.js` / `-off.js` for the home page,
`pre-lite.js` beside the grid seed for the lite run), each locking its key on
`Storage.prototype`. One additional prescript was used for one run only, a
passive `focusin` recorder (`pre-rv3-focus.js`), so that 72 real Tab presses
could be read back as a single walk; it adds a listener and writes nothing.
Every hover, click and key press below is a real CDP input event. Nothing was
deployed, no dev plugin was installed, and nothing outside this file was
changed.

Live configuration read off the body on every run: `refract-perf-layout-card`
(playing card), `refract-flourish-tiers`, `refract-rating-system-stars`,
`refract-purple`, `refract-minimal-cards`, `refract-pc-hide-score`,
`refract-performer-card-hover`, `refract-cb-tray-off`. Dark, not lite.

**No writes escaped.** After the last run `{ configuration { ui } }` holds no
`own*Page`, no `webgl*` and no `gridfix*` key, and the user's own values are
intact: `refract.pcPills` is still `rating,age,o,scenes`,
`refract.pcCountryMode` still `name`, `refract.accent` still `purple`,
`refract.liteMode` and `refract.lightMode` still `0`, `refract.flourish` still
`extravagant`, `refract.perfCardStyle` still `refract`. **One heart was
clicked, on performer 1691 (1cunningkitten)**: `aria-pressed` went false to
true, the `RefractGridSetFavorite` mutation was caught by the guard, and the
server still reads `favorite: false` for **1691** and for **1310**
(18yearoldsluttt), the two ids earlier rounds clicked.

---

## 1. Verdict

All seven round-2 findings and all three home-page findings relayed into this
lane are closed on the deployed build, and N1 is closed hard: forty
bottom-then-top cycles across four routes and two widths, plus 644 intermediate
scroll positions, leave the live-card count, the hit count, the check count and
the drawn hit layout identical to the rest frame every single time, with zero
uncaught errors. It is safe to offer as a preview and it is **not yet safe as
the default**, because a canvas card still has no back, no Ascension rank or
score and no count popovers, so three things a user can do on this page today
stop being possible the moment the switch flips from opt-in to shipped. What
would embarrass the author first is the reduced-motion page: a Bronze card
there is a plain card with a fully transparent border on the theme's build and
a fully lit tiered card on the canvas, while the theme's own Legendary and
Perfect cards go on breathing and floating for the user who asked for no
motion.

---

## 2. Re-verification of round 2

Round-2 numbers by that review's own steps and windows. Findings N1 to N7 are
`review2-grid`; F2 to F15 are the round-1 spot checks the brief asks for. The
last three rows are the front-page findings the overseer relayed into this
lane because they live in `grid/src/plate.ts`.

| # | Round-2 finding | Verdict | Measured now |
|---|---|---|---|
| N1 | Scrolling throws and the grid goes blank for the rest of the session | **Closed** | Section 3 below has the full table. Ten bottom-then-top cycles at `perPage=40`, at `perPage=250`, on `/tags/52/performers` and on `/studios/315/performers` at 1440, and ten more at 390: live cards, hit anchors and check targets equal on every one of the 40 cycles, every visible grid cell answered by `elementFromPoint`, and the hit layout at the top byte-identical to the rest frame after all 40. **0 uncaught errors.** The five original reproduction sequences all clean. |
| N2 | A tiered card does not respond to hover at all, and no card lifts | **Closed** | Both rims respond and both builds lift the same 6px. Tables below. |
| N3 | The tier halo above the first row is cut at 24px | **Closed** | `canvasTop` is **-120** (was -24); the canvas surface starts 125px above the first card. The 267px strip above the first Legendary card on `/studios/315/performers` tracks the DOM to between 0.6 and 5.6 grey levels from 120px out to 24px, with no bright band anywhere. Table below. |
| N4 | The whole canvas card reads dimmer than the theme's | **Closed** | Isolated untiered card: name band p90 **161.58** against the DOM's 171.66 (was 78.4 against 138.4); pill strip mean **97.63** against 96.86 (was 61.1 against 79.7 median); whole card mean 53.48 against 51.28. Isolated Legendary card, pill interiors median of four **130.63** against 131.41 (was 117.2 against 130.8). One residue, finding R4. |
| N5 | The selection disc sits 8px up and left, and its ring hangs off the card | **Closed** | Check target **(25.00, 152.94) 31.5**, centre **(40.75, 168.69)** against the DOM `.card-check` centre (40.78, 168.69), 0.03px. The DRAWN ring, thresholded out of the hover frame, occupies x 27 to 46 and y 152 to 170 on **both** builds, the same pixels. The focus ring's outer edge is 6.0px inside the card's left edge and 8.8px inside its top edge, where it was 4px outside both. A real click at (40.75, 168.69) makes Stash's own toolbar read **1** with `aria-checked` true. |
| N6 | Within a card, Tab reaches Scenes before Country | **Closed** | 72 real Tab presses, 32 grid tabstops walked. Per card the order is hit, favourite, check, `Performers from XX` (y 484.75), `Scenes with X` (y 505.33): the country caption now comes first, which is where it is drawn. No positive `tabindex` anywhere on the page. |
| N7 | Reduced transparency has no defined behaviour | **Closed** | Signature gains the field: `t--s-----\|t\|rating,age,o,scenes\|r`. The card's own background strip reads **(28, 28, 29)** on the canvas and **(28, 28, 29)** on the DOM under the mode, from 33.15 and 29.35 without it. |
| F2 | No-image performer is a blazing white silhouette | **Closed, still** | The four no-image cards on the 250-per-page screenshot are the accent-purple silhouette, indistinguishable from the theme's. |
| F6 | Disambiguation gone from the banner | **Closed, still** | `/tags/52/performers`: the canvas hit's accessible name is `Aella Aella Girl` where the DOM card's two spans read `Aella` + `Aella Girl`. |
| F7 | Country caption and Scenes pill stop being links | **Closed, still** | Canvas hrefs compared against the DOM's for the same cards: the three Scenes links (ids 1691, 1310, 201) and the `US` country link are byte-identical strings, query encoding included. |
| F8 | No way to start a selection with the mouse | **Closed, still** | The real click under N5. |
| F10 | Partial row left-aligned where Stash centres it | **Closed, still** | One result (`/performers?q=1cunningkitten`): canvas card x **583.39** against the DOM's 583.41. |
| F11 | Legendary loses its colours, Perfect its rainbow | **Closed, still** | `/studios/315/performers` side by side: the canvas Legendary sash is the same pink-to-blue gradient and the Diamond sash the same icy teal as the DOM's, and the favourite heart vignette scatters across both cards alike. |
| F14 | Focus ring is right by accident | **Closed, still** | Every walked grid tabstop reports `2px solid rgb(192, 132, 252)` at `outline-offset: 2px` with `:focus-visible` matching, on `-hit`, `-fav`, `-check` and `-sub` alike. |
| F15 | Rank badge, Ascended score and card back not drawn | **Unchanged, and now a finding** | Still absent, and the question has changed. Finding R1. |
| front N2 | The stat strip was drawn at scale 1 where the card uses 0.85 | **Closed** | Grid, card 1's Scenes pill: canvas **219.91, 505.33, 61.59 x 36.20** against the DOM's 219.73, 505.31, 61.80 x 36.22, so 0.18 / 0.02 / 0.21 / 0.02. Home page card 1 (badge scale 0.85): strip band mean **142.04** against 142.11, pill interiors median **138.04** against 135.99. |
| front N3 | The name's keyline was overpainted, not composed | **Closed** | Darkest pixel in the DOM's own name box. Home page, light thumbnail (Calista Melissa): canvas **43.92** against the DOM's 43.71, 0.21 of a level apart. Isolated grid card: canvas **32.15** against 31.00. |
| front N4 | The pill marks were approximations of refract.js's glyphs | **Closed except the O count, as the lane said** | Ink over luminance 170 inside the DOM's own 13.08px mark box. Grid, isolated card: Rating (empty) 47% against 46%, Age (empty) 61% against 60%, Scenes 12% against 12%, **O count 49% against 62%**. Home: Rating 64% against 63%, Age 71% against 65%, Scenes 16% against 15%, **O count 59% against 72%**. The empty pill is drawn at full strength on both builds, so the `stash-perf-empty` dim is correctly gone. |

**Tally: 7 of 7 round-2 findings closed, 3 of 3 relayed home-page findings
closed (one with the documented O-count remainder), 7 round-1 findings
spot-checked and still closed, F15 unchanged and re-raised as R1.** No round-2
finding is still open and none regressed elsewhere.

### N2, measured

Real pointer through `Input.dispatchMouseEvent` to the card's own centre,
1440 dark, `/performers?sortby=name&perPage=40`, rest frame captured with the
pointer parked at (1435, 700), which is outside every hit element (the
`:hover` chain ends at `.refract-grid-root`). Under
`prefers-reduced-motion: reduce`, so neither build's card is breathing and the
rest and hover frames are directly comparable. Untiered card is
`1cunningkitten` at x 17.03, tiered is `Aaliyah Hadid` (Bronze) at x 583.41,
both 273.19 x 408.78 at y 142.14. Numbers are mean absolute channel difference
between rest and hover.

| window | canvas untiered | DOM untiered | canvas tiered | DOM tiered |
|---|---|---|---|---|
| left rim | 20.06 | 14.07 | 55.17 | 75.44 |
| top rim | 39.13 | 41.23 | 31.95 | 79.09 |
| right rim | 15.85 | 14.69 | 42.66 | 82.40 |
| whole card | 15.45 | 13.14 | 24.52 | 27.11 |
| heart box | 92.94 | 93.76 | 43.25 | 36.39 |

The same windows with motion NOT reduced, tiered card only: canvas 55.94 /
31.04 / 42.22 / 24.52 / 43.25 against the DOM's 44.70 / 42.58 / 46.89 / 22.06 /
36.34. The tiered card responds on both builds and in every window. The
reduced-motion column reads much larger on the DOM only because the theme's
tiered card has no halo at rest under that mode at all, which is finding R2,
not a hover defect.

**The lift is real and it is the theme's own.** Measured on the feature that
moves furthest for a scale about the card's centre: the stat strip's leading
edge, x 25 to 280, scanned row by row.

| | rest | hover | shift |
|---|---|---|---|
| canvas | 504 | 510 | **+6** |
| DOM | 499 | 505 | **+6** |

`scale3d(1.04)` about a 408.78px card centred at y 346.5 predicts +6.35 at the
strip. Both builds move the same six pixels, and the untiered card's right edge
moves from x 290 to about x 296 on the canvas, which is the same 5.5px the
scale asks for.

### N3, measured

`/studios/315/performers` at 1440 dark, default motion. Abella Danger is
Legendary and is the first card, top edge y 482.89. Mean luminance of the 267px
strip directly above her card, which is that card's own width.

| y (px above the card) | canvas | DOM |
|---|---|---|
| 362 (120) | 22.94 | 23.52 |
| 378 (104) | 18.19 | 18.80 |
| 394 (88) | 18.50 | 19.44 |
| 410 (72) | 23.76 | 25.08 |
| 426 (56) | 24.08 | 26.27 |
| 442 (40) | 31.52 | 35.70 |
| 450 (32) | 38.21 | 43.77 |
| 458 (24) | 51.36 | 56.84 |
| 466 (16) | 138.09 | 84.86 |

The round-2 reading was flat page background until 24px from the card and then
a hard bright band at the canvas's own edge; there is no band now, the ground
rises from 120px out, and the canvas surface's top sits 125px above the first
card (`canvasTop` -120 plus the page's own 5px offset). The last row is the two
Legendary cards on different float phases, which the fix lane already said
stops meaning anything closer in than about 40px.

---

## 3. N1, the scroll, in full

This was the review's first item and it is the reason round 2 called the switch
unsafe even as a preview, so it was measured harder than anything else here.

Each cycle assigns `document.scrollingElement.scrollTop = scrollHeight`, waits
800 ms, assigns 0, waits 800 ms, and then reads: the virtualiser's own live
count, the number of `.refract-grid-hit` anchors, the check-target and
sub-link counts, the number of favourite anchors, whether every grid cell the
viewport shows answers `elementFromPoint` with a hit element, and the running
uncaught-error count. The hit layout at the top of the page is compared, rect
by rect, against the rest frame captured before the first cycle.

| route | width | cycles | live / hits / checks at top | cells covered | top layout identical to rest | uncaught errors |
|---|---|---|---|---|---|---|
| `/performers?sortby=name&perPage=40` | 1440 | 10 | 20 / 20 / 20 every cycle | 15 of 15 every cycle | 10 of 10 | **0** |
| `/performers?sortby=name&perPage=250` | 1440 | 10 | 20 / 20 / 20 every cycle | 15 of 15 every cycle | 10 of 10 | **0** |
| `/tags/52/performers` | 1440 | 10 | 20 / 20 / 20 every cycle | 5 of 5 at the top, 15 of 15 at the bottom | 10 of 10 | **0** |
| `/studios/315/performers` | 1440 | 10 | 15 / 15 / 15 every cycle | 10 of 10 at the top, 15 of 15 at the bottom | 10 of 10 | **0** |
| `/performers?sortby=name&perPage=40` | 390 | 10 | 10 / 10 / 10 every cycle | 6 of 6 every cycle | 10 of 10 | **0** |

At the bottom of each cycle the same equality holds: 20 / 20 / 20 at 1440 and
10 / 10 / 10 at 390, with every visible cell covered. The 250-per-page page's
`scrollHeight` is 21,196 and the bottom sits at 20,196, so each cycle really
does traverse the whole list. Document nodes are 622 at the end of the
40-per-page run, the same as at rest.

`n1-250-after.png` in this session's scratchpad, under the session
directory's `scratchpad/rv3-grid/`, is the 250-per-page page
after the tenth bottom-then-top cycle: five columns of drawn cards, thumbnails,
tier frames and stat strips, where round 2's equivalent screenshot was a
navbar, a toolbar, a pager and nothing between them.

**The review's own unexercised item, closed.** Round 2 could not dispatch a
wheel and noted that a trackpad passes through more intermediate positions. So:
80 steps down and 80 back up, 60 ms apart, at both page sizes, which is 322
distinct scroll positions per size and 644 in total. The hit count equalled the
live count at **every one** of them, the live count never fell below 20, and
there were no errors. The five original jump sequences were then re-run in the
same documents (900, 300, 1500, 700, 2100 and back to 0) and are also clean.

The remount path was exercised a third way, because that is the path that
broke: five rounds of clicking into a performer and pressing Back, then a full
scroll cycle. Every return reads 622 nodes, 1 canvas, 1 grid root, 1 hit layer,
20 hits, 20 live and the diagnostics object present; every away reads 3,852
nodes, 0 canvases and no diagnostics. Nothing is left behind and the scroll
cycle after the fifth return is clean.

---

## 4. New findings, ranked by how often a user hits them

### R1. The card's back, the Ascension rank and score, and the count popovers are still absent, and that was a preview answer

**Steps.** `/performers?sortby=name&perPage=40`, 1440, dark. Switch off, read
the third card's own elements; switch on, read the hit layer's element kinds.

**What happened.** The theme's card carries, in its own DOM, a
`refract-card-flip-btn` (14 x 15, hanging off the card's right edge at
card-relative x 279.2, a tabstop, the control that turns the card over),
`hon-rank-text` reading `340` with `refract-ascension-score` reading `5.50` and
a `hon-asc-separator` between them, and Stash's own count row
(`scene-count`, `gallery-count`, `tag-count`, `count-icon`, `count-value`),
each of which opens a themed popover. The canvas hit layer holds exactly four
element kinds, `refract-grid-hit`, `-fav`, `-check` and `-sub`, and the
document holds zero elements matching `[class*="flip"]` and zero matching
`[class*="hon-"], [class*="ascension"]`.

**What should happen.** Nothing Stash or Refract could do on this page before
the switch may become impossible after it.

**Rule.** P6 verbatim, and 10.3's "Nothing Stash could do before has become
impossible". As a preview this was correctly logged and correctly accepted, and
`grid/src/settings.ts` still reads Ascension out of a `.hon-battle-rank-badge`
the canvas never draws, which is the same gap seen from the other side. As the
DEFAULT it is three removals: a Refract feature (the card back), a third-party
plugin's data on a user who has that plugin installed, and four count
affordances. The ledger's own row for the popovers says the chips do carry
their label as a native `title` tooltip, which arrives after the platform delay
in an unstyled OS bubble; the card back and the rank have no substitute at all.

**Fix: design ruling first, then build.** Either the rank, the score and a
flip affordance get drawn and the popovers get a host, or the switch ships as a
preview for another release. This is not a fix-lane item to be sized; it is the
question the default decision turns on.

### R2. Under reduced motion the tiered card is a different card on the two builds, and the theme's own answer is broken in both directions

**Steps.** `/performers?sortby=name&perPage=40`, 1440, dark,
`PROBE_MEDIA=prefers-reduced-motion:reduce`, both builds, pointer parked off
every card. Mean luminance of the 10px gutters between cards, band y 250 to
450. Card 3 is Bronze; cards 1, 2, 4 and 5 are untiered.

| gutter | canvas | DOM |
|---|---|---|
| left page margin | 15.95 | 15.62 |
| between two untiered cards | 16.48 | 14.40 |
| **immediately left of the Bronze card** | **111.48** | **13.26** |
| **immediately right of the Bronze card** | **113.36** | **13.10** |
| between two untiered cards, far side | 16.80 | 13.99 |

The same gutters with motion NOT reduced: canvas 121.11 and 123.11, DOM 114.02
and 94.57. So the two builds agree in the default mode, to within breathing
phase, and disagree by a factor of eight under reduced motion.

**Why, read off the live page rather than the source.** `getComputedStyle` on
the DOM cards under the mode:

| card | `animation-name` | `box-shadow` | `border-color` |
|---|---|---|---|
| untiered | `none` | `rgba(0,0,0,0.25) 0 4px 24px` | `rgba(255,255,255,0.12)` |
| **Bronze** | `none` | `rgba(0,0,0,0.25) 0 4px 24px` | **`rgba(0,0,0,0)`** |
| **Legendary** | **`refractCardBreatheLegendary, refractCardFloatLegendary`** | the full six-layer halo | `rgba(0,0,0,0)` |

Two separate defects fall out of that table, both in the theme rather than in
the canvas.

**One: a rated card reads flatter than an unrated one.** The whole tier halo
AND the white keyline live only inside the `refractCardBreathe` keyframes
(`03_cards.css:890`), and `03_cards.css:1606` sets `animation: none !important`
under the mode. So Bronze, Silver, Gold and Diamond lose the entire encoding
and are left with a transparent border, where the untiered card beside them
keeps `rgba(255,255,255,0.12)`. P3 says emphasis is a function of data; here
the 6.4-rated card is the one with no edge.

**Two: the two loudest cards ignore the mode.** Legendary's and Perfect's
`animation` is declared `!important` at
`body.stash-liquid-glass.refract-flourish-tiers :is(.performer-card, .refract-ph-card).refract-card-tier-legendary`
(`03_cards.css:1106`), specificity (0,4,1), and the reduced-motion block's
selector is (0,3,1), so the later, less specific `animation: none !important`
loses. Measured, not inferred: the Legendary card's computed `animation-name`
is still the breathe-plus-float pair under the mode, and its rect reads 275.04
wide against a computed `width` of 267.188px, so it is mid-float while the user
has asked for no motion. Only its `::after` border rotation stops.

**And the canvas does a third thing.** `renderer.ts` freezes the breathe at
alpha 0.86 and returns before the float, so all six tiers keep a static halo
and none of them floats. That is the most defensible of the three answers, and
it is still a silent disagreement with the surface it is replacing.

**Rule.** P5 ("every effect must have a defined behaviour in five conditions;
'it disappears' is a valid answer, 'nobody checked' is not"), 10.3's
reduced-motion checklist item, and P3 for the encoding.

**Fix: build for the theme** (the Legendary and Perfect override has to lose to
the mode, and the four lower tiers want a static halo rather than nothing),
then **a ruling** on whether the canvas follows the fixed theme or keeps 0.86.
This is the companion to the ledger's existing row about the favourite vignette
under reduced motion, and it should be filed beside it rather than fixed in
isolation.

### R3. Three of the four canvas targets are under the 44px floor on a phone, and the hit layer is the one place that could fix it for free

**Steps.** `/performers?sortby=name&perPage=40` at 390x844, dark, both builds.

| target | canvas | DOM |
|---|---|---|
| card | 171.09 x 255.7 | 171.11 x 255.66 |
| favourite | 50.38 x 50.38 | 50.39 x 50.39 |
| selection check | **31.50 x 31.50** | 17.50 x 17.50 |
| Scenes pill | **41.27 x 23.42** | 41.44 x 24.84 |
| country caption | **43.94 x 13.09** | same caption, same height |

Every one of these matches or beats the theme's own, so nothing regressed and
the drift is inherited. It is worth a row anyway, because this is the one
surface where it is nearly free: the hit layer is generated HTML laid over a
canvas, its rects are not tied to anything Stash renders, and the check target
has already been enlarged once (17.5 to 31.5) on exactly that reasoning. A
13.09px-tall country link is the only route to the country filter on a phone.

**Rule.** 6.11's 44px touch floor, and the ledger's own precedent of filing
Stash-inherited target sizes rather than silently passing them.

**Fix: build**, small, or a ledger row if the answer is that the canvas must
mirror the theme's geometry exactly.

### R4. The untiered card's pill interiors are eight luminance levels dimmer than the DOM's

**Steps.** `/performers?q=1cunningkitten`, one card on the page at x 583.4 with
page background on every side, 1440 dark. Median luminance inside each of the
DOM's own four pill rects, inset 3px.

| | Rating | Age | O count | Scenes | median of four |
|---|---|---|---|---|---|
| canvas | 67.71 | 85.89 | 72.25 | 67.00 | **69.98** |
| DOM | 73.21 | 89.95 | 82.35 | 69.35 | **77.78** |

The strip as a whole matches (band mean 97.63 against 96.86, p90 221.37 against
218.52) and the tiered card's interiors match (130.63 against 131.41), so this
is the untiered pill's fill specifically, not the strip's glow, and it is
smaller than any of the gaps round 2 raised. Listed so the next round does not
rediscover it, not because it needs a release.

**Fix: build**, lowest priority, or record it in "where the two builds still
differ" and leave it.

---

## 5. What passed

The fix lane does not need to re-verify any of this.

**Geometry, on every route.** Card width and x, canvas against DOM, at 1440:
`/performers` 273.19 both (x 17.00 / 300.19 / 583.39 / 866.59 / 1149.80 against
17.03 / 300.22 / 583.41 / 866.59 / 1149.78), `/studios/315/performers` 267.19
both, `/tags/52/performers` 267.19 both. The DOM's Legendary card reads wider
than its neighbours on two of those routes only because it is mid-float; its
computed `width` is the same 267.188px. One result centres at 583.39 against
583.41.

**Resize, both directions.** Down through 1440, 968, 807, 600, 390: ends at
cardW 171.10, 2 columns, grid mode, 10 live, 10 hits, 576 nodes,
`scrollWidth` 390. Up through 390, 600, 807, 968, 1600: ends at cardW 252.67,
6 columns, flex mode, 24 live, 24 hits, 641 nodes, `scrollWidth` 1600.
`scrollWidth` equals `innerWidth` at every stop in both sweeps, one canvas
throughout, **0 errors in either direction**.

**Stash's own controls, in session.** Zoom driven 1, 0, 2, 3, 1 through the
toolbar's own slider: 273.2/5/20 live, 226/6/24, 344/4/12, 344/4/12,
273.2/5/20, with the hit, check and sub counts tracking every relayout and 0
errors; a full scroll cycle after the four relayouts is clean. The search box
as an in-session filter (`alehia`, 1 result) works and leaves 514 nodes and 0
errors.

**Stability.** Five navigate-away-and-back rounds leave exactly one canvas, one
root, one hit layer, 20 hits and 622 document nodes every single time, with
3,852 nodes on the performer page in between and no orphan after.

**Modes.** Lite honoured: signature `tl-s-----|t|rating,age,o,scenes|-`, glow
textures 6 to **0**, thumbnails still 20, cards still readable, 622 nodes, 0
errors. Light falls back to the DOM grid with one line,
`[refract-grid] falling back to the DOM grid: light mode`, 40 DOM cards, 3,575
nodes, no error. Reduced motion honoured in the signature (`t-ms-----`).
Reduced transparency honoured in the signature (`|r`) and in the pixels.

**The keyboard.** 32 grid tabstops walked with real Tab presses, every one of
them reachable, in drawn order within each card, every one ringed with the
purple accent at `outline-offset: 2px`, `:focus-visible` matching, and no
positive `tabindex` on the page.

**The favourite path.** A real click on card 1's heart flips `aria-pressed` and
the accessible name from "Add ... to favourites" to "Remove ... from
favourites", the mutation is caught, the server is unchanged.

**Sub-link correctness.** 32 sub anchors on 20 mounted cards, hrefs byte-identical
to the DOM's for both the Scenes filter and the country filter.

**No console errors** anywhere in this round except the environment items the
ledger already records: `swallowed: 1` per load is `stash-tv`'s
`ConfigurePlugin`.

---

## 6. The open ledger

Rows naming this surface, checked on this build.

- **"The performer grid canvas is the viewport's height, so tier halos are
  clipped above its first row."** **Closed.** `canvasTop` is -120, the surface
  starts 125px above the first card, and the ground above a Legendary card
  tracks the DOM within 0.6 to 5.6 grey levels from 120px out to 24px. The
  bleed is now tied to `GLOW_PAD` in `grid/src/grid.ts`, so the two cannot
  drift. Remove the row.
- **"Performer grid drops the favourite vignette under reduced motion where
  `03_cards.css` keeps it static."** **Still true and still two answers.** In
  the favourite button's own 50.38px box under the mode, the canvas draws 654
  heart-pink pixels and the DOM draws 0. Both builds scatter the static hearts
  across the card. Unchanged, still wants the ruling, and R2 is its companion:
  file the two together, because they are the same question about the same mode
  pointing in opposite directions.
- **"Hover popovers behind a card's counts are absent on every canvas grid."**
  **Still true.** The hit layer holds exactly four element kinds and no popover
  host. Now part of R1.
- **"Canvas shadows are DEVICE pixels, not user units. Fixed in
  `grid-entities/plate.ts`; `grid/` and `grid-scenes/` bake the same way and
  have not been checked."** **Half closed.** `grid/src/plate.ts` and
  `grid/src/renderer.ts` now redefine the three shadow properties in
  `makeCanvas` and carry the `DROP` factor, and this round's numbers are the
  proof. `grid-scenes/src/plate.ts` still writes raw `ctx.shadowBlur = 8` at
  two call sites with no compensation, and `pages-front/src/frame.ts` still
  writes raw `24` and `12`. Update the row to name those two rather than
  `grid/`.
- **"Entity grid thumbnails are softer than the DOM's."** Not re-measured on
  performers this round.
- **Suggested new rows.** (1) R2, the reduced-motion tier divergence, including
  the two theme defects it exposes. (2) `stash-perf-empty` has no CSS rule:
  confirmed independently here, `refract.js` writes the class at seven call
  sites and its own comment at line 12508 says "CSS dims it", and no stylesheet
  in `css/` carries a rule for it; the canvas now matches what the DOM renders,
  so the class is either vestigial or missing its rule. (3) R3, the phone
  target sizes on a generated hit layer.

---

## 7. What I could not exercise, and why

- **A hardware wheel or trackpad.** Scrolling was driven by assigning
  `scrollingElement.scrollTop`, which fires the same event the virtualiser
  listens to, at 644 distinct positions plus 40 full cycles across four routes
  and two widths. `Input.dispatchMouseEvent` with `type: mouseWheel` was not
  used; the shared probe has no switch for it and the position coverage above
  is denser than a wheel would produce.
- **Flipping the switch mid-session.** The seed locks the key on
  `Storage.prototype` precisely so the server pull cannot undo it, which also
  means a probe cannot flip it. Round 2 covered four flips and found nothing;
  the mount and unmount paths were instead exercised by five
  navigate-away-and-back rounds and by four in-session zoom relayouts, which is
  the same teardown.
- **The pager, in session.** My selector for Stash's Next control matched
  nothing after the zoom relayout dropped `perPage` from the URL, so the pager
  was exercised only as a cold route. Round 2 measured the in-session case.
- **The country flag chip (F13).** Not re-seeded this round; round 2 closed it
  to 11.97 mean absolute difference and nothing in `grid-fixes-3` touched
  `pcCountryMode`.
- **The card customiser's element roster in Settings.** Same as rounds 1 and 2:
  the roster chips carry no matchable label. Covered instead by reading the
  drawn strip against the DOM's on both builds under the user's own
  `refract.pcPills`.
- **The DOM grid's own checkbox by mouse.** Unchanged from round 2: a real
  click at the DOM disc's centre navigates instead of selecting, which is
  Stash's z-order, so the DOM's disc position came from its
  `getBoundingClientRect` and from the drawn ring in the hover frame rather
  than from a click.
- **Find-in-page.** Still no harness path to Chrome's find.
- **GPU memory.** No API, no tracing session. Unmeasured, as in rounds 1 and 2.
- **Light mode on the canvas.** Falls back by design; the fallback itself was
  verified.
- **Decimal rating mode.** The instance is on stars and changing the server's
  rating system would be a write.
