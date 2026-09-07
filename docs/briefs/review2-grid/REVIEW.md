# review2-grid: the WebGL performer grid, round 2

Surface: `refract.webglPerformerGrid`, drawn by `grid/dist/refract-grid.js`
through Stash's `PerformerCardGrid` patch point, on `/performers`,
`/performers?perPage=250`, and the Performers tab of a studio and of a tag.
Source `grid/src/`. Round 1: `docs/briefs/review-grid/REVIEW.md`. Fix lanes:
`docs/briefs/grid-fixes-2/BUILD_LOG.md` and the merge section at the end of
`docs/briefs/front-fixes/BUILD_LOG.md`.

Reviewed against the deployed candidate at
`C:\Users\ethork\.stash\plugins\refract\`. `DEPLOYED_FROM.txt` tail:
`FULL TREE 8f08057 entity-pages (overseer, v1.25.0 candidate after fix round 1)
2026-09-07 01:03`. The deployed `grid/dist/refract-grid.js` is
`531b3a9aa9ffd47759b5cff64a98645f`, byte-identical to the same file at
`entity-pages` HEAD, so this review measures the merged fix-round-1 bundle.
Served through the auth proxy on :9998. Probe port 9242,
`PROBE_LANE=review2-grid`, a private copy of `probe.js` and `stamped.sh` in
this session's scratchpad. Every run carried, in order, the error capture, the
console capture, the write guard, the preview-key clear, and exactly one seed
(`pre-grid-on.js` or `pre-grid-off.js`), each locking its key on
`Storage.prototype` so the server pull could not undo it. Nothing was deployed
and nothing outside this file was changed.

The probe copy gained `PROBE_HOVER` and `PROBE_CLICK` (real
`Input.dispatchMouseEvent` pointer moves and clicks, with waypoints),
`PROBE_MEDIA` (`prefers-reduced-motion`, `prefers-reduced-transparency`),
`PROBE_SETUP`, `PROBE_SHOT_PRE` (the rest frame captured from the same
document as the hover frame), a repeat count on `PROBE_KEYBOARD`, and a
comma-separated `PROBE_PRESCRIPT` list. Every hover and click number below is
a real pointer.

Live configuration read off the body on every run: `refract-perf-layout-card`
(playing card), `refract-flourish-tiers`, `refract-rating-system-stars`,
`refract-purple`, `refract-minimal-cards`, `refract-pc-hide-score`,
`refract-performer-card-hover`, `refract-cb-tray-off`. Dark, not lite.

**No writes escaped.** After the last run `{ configuration { ui } }` holds no
`own*Page` and no `webgl*` key under `refract` (checked explicitly: the
suspect list is empty), and the user's own values are intact:
`refract.pcPills` is still `rating,age,o,scenes`, `refract.pcCountryMode`
still `name`, `refract.liteMode` and `refract.lightMode` still `0`,
`refract.accent` still `purple`, despite runs that seeded a four-slot roster,
flag mode, lite and light. **Two favourite hearts were clicked**, on performer
**1691 (1cunningkitten)** and **1310 (18yearoldsluttt)**; both
`RefractGridSetFavorite` mutations were swallowed by the guard and both
performers still read `favorite: false` on the server afterwards.

---

## 1. Verdict

Twelve of the round-1 findings are properly closed and several of them are
closed to a hundredth of a pixel, so on a page that nobody scrolls this is now
a faithful copy of the theme's own card. It is not safe to offer as the
default, and it is no longer safe to offer as a preview either, because
**scrolling the grid throws and the grid goes blank**: any card that is
unmounted and later re-mounted delivers its cached plate synchronously from
inside `createCard`, before `lc.check` exists, and `placePlateHits` dies on
`at.nextSibling`, which aborts the virtualiser for the rest of the session.
What would embarrass the author first is that screenshot: an empty page with a
toolbar and a pager on it, reached from `/performers?perPage=250` by scrolling
down and back up the way anyone browsing a library does.

---

## 2. Re-verification of round 1

Round-1 numbers by that review's own steps. My finding number is in the last
column where something is still open.

| # | Round-1 finding | Verdict | Measured now | Mine |
|---|---|---|---|---|
| F1 | Rating pill shows a value Stash does not show | **Closed** | 40 cards of `/performers?perPage=40` walked, canvas `__refractGrid.cards` against the DOM card's own rendered pill text: 152 pill comparisons, **0 mismatches** in value, label or dim state. Abella Danger reads 4.75 on both where the review had 4.75 against 4.9. Repeated with the four-slot roster seeded: another 152 comparisons, 0 mismatches. | |
| F2 | No-image performer is a blazing white silhouette | **Closed** | Same 160x200 torso of card 1 (`1cunningkitten`): canvas mean rgb **70.3, 47.5, 97.5**, max luminance **77.9**, **0** pixels over 110; DOM 70.1, 46.9, 92.8 / 80.0 / 0. Alehia's card side by side is indistinguishable except for the name glow (N4). | |
| F3 | Favourite heart disappears when you point at it | **Closed** | Real pointer, same 48.4px heart box at (230, 154.6). Rest 33.15 mean luminance. Pointer over the card body: 148.60, diff 118.12. **Pointer over the heart itself: 173.42, diff 141.88** where the review measured 0.00. | |
| F4 | The card does not respond to hover at all | **Still open, half fixed** | Untiered card 1: the rim now warms (left rim 38.8,39.8,44.8 to 41.5,36.8,52.8; mean abs diff 2.37 left, 2.04 top, against the DOM's 12.50 and 44.68). It does not lift and does not tilt; the DOM card does both. **A tiered card has no hover response at all**: left rim **0.00**, top rim **0.03**, whole card 0.60 (the heart), against the DOM's 27.26 / 36.84 / 20.21. | **N2** |
| F5 | `refract.pcPills` ignored, silently | **Closed** | `refract.pcPills = height,career,tags,galleries` seeded and locked, both builds cold: 152 pill comparisons across 40 cards, **0 mismatches**, and the drawn left-to-right order is HEIGHT CAREER TAGS GALLERIES on both. | |
| F6 | Disambiguation gone from the banner | **Closed** | Id 346 reads `Aella Aella Girl` in the canvas banner against the DOM's two spans `Aella` + `Aella Girl`, and the hit anchor's `aria-label` carries it. | |
| F7 | Country caption and Scenes pill stop being links | **Closed** | 32 `.refract-grid-sub` anchors on 20 mounted cards. 5 of 5 Scenes hrefs byte-identical to the DOM's; the three country hrefs on page 1 (US, GB, AU) byte-identical. Both reachable by Tab, beside their own card. | |
| F8 | No way to start a selection with the mouse | **Closed** | 20 `.refract-grid-check` targets on 20 mounted cards. A **real click** at (33, 158) makes Stash's own toolbar read **1**, with `aria-checked` and `aria-selected` both 1. The disc is invisible at rest and appears on hover (check box rest-to-hover 4.66 mean abs diff), filling accent with a tick when checked. | **N5** on where it sits |
| F9 | Reduced motion removes the only favourite indicator | **Closed as ruled** | `PROBE_MEDIA=reduce`, signature gains `m` (`t-ms-----`). Remi Raw (id 1072, untiered favourite): a static pink heart at rest, 1,512 heart-pink pixels in the 49px box, against 0 on the non-favourite. The ledger row about the two builds saying it differently is still true and still unanswered. | ledger |
| F10 | Partial row left-aligned where Stash centres it | **Closed** | 1 result (`alehia`) canvas **583.39** against the DOM's 583.41 (the review had 17). 3 results 300.19 / 583.39 / 866.59 against 300.22 / 583.41 / 866.59. 9 results, second row 158.59 / 441.80 / 725.00 / 1008.19 against 158.63 / 441.81 / 725.00 / 1008.19. | |
| F11 | Legendary loses its colours, Perfect its rainbow | **Closed** | Rating sort, reduced motion, aligned crops: the canvas Perfect sash is a rainbow with tinted letters and the Legendary sash a pink-to-blue gradient, both reading as the DOM's. | |
| F12 | Tiered card's pills are a dark fill | **Closed in direction** | Abella Danger, four pill interiors, median luminance: canvas **117.2**, picture below the strip **98.0**, so the pill is now lighter than its ground, which is the DOM's direction (130.8 against 131.8). The absolute gap is the card-wide glow difference, N4. | **N4** |
| F13 | Country flag is a rectangle | **Closed** | Flag mode seeded and locked, card 201: the canvas draws the round chip at the same place as the DOM's `.refract-flag-chip` (both 28x28 at x 592.1), mean absolute difference 11.97 over the 40px box around it, all of it the brighter DOM surround. The disc, ring and flag crop are indistinguishable. | |
| F14 | Focus ring is right by accident | **Closed** | 56 real Tab presses. Every grid tabstop reports `2px solid rgb(192, 132, 252)`, the purple accent, on `refract-grid-hit`, `-fav`, `-check` and `-sub` alike, with `:focus-visible` matching. | **N5** on the check's ring box |
| F15 | Ascension rank badge and Ascended score not drawn; no card back | **Unchanged, still documented** | Still absent, still logged on mount. The DOM card's `refract-card-flip-btn` is also a tabstop the canvas does not have. Not re-flagged. | |

Tally: **12 closed, 1 closed as ruled with an open ledger row, 1 still open
(F4), 1 unchanged by design (F15).**

---

## 3. New findings, ranked by how often a user hits them

### N1. Scrolling throws, and the grid goes blank for the rest of the session

**Steps.** `/performers?perPage=250`, 1440x1000, dark, switch on. Scroll to
900, back to 300, to 1500, back to 700, to 2100 (five `scrollingElement.scrollTop`
moves, 900 ms apart). Or, minimally: scroll to 500, back to 0, then to 900.
Or: scroll to the bottom and back to the top.

**What happened.** An uncaught exception, and the grid empties.

```
Uncaught TypeError: Cannot read properties of null (reading 'nextSibling')
  at lb.placePlateHits   (/plugin/refract/javascript:21742:49750)
  at K_.onPlateHits      (:46445)
  at K_.receivePlate     (:34132)
  at j_.requestPlate     (:25896)
  at new K_              (:32087)
  at j_.createCard       (:25399)
  at lb.mount            (:46416)
  at lb.virtualize       (:46196)
```

| route, width | sequence | live cards | hit targets | uncaught errors |
|---|---|---|---|---|
| `/performers?perPage=40`, 1440 | rest | 20 | 20 | 0 |
| | 500, 0, 900, 400, 0 | 20 | 20 | **2** |
| | bottom, top | **0** | **0** | 1 |
| | then 600, 1400, 0 | **0** | **0** | **4** |
| `/performers?perPage=250`, 1440 | 900, 300, 1500, 700, 2100 | **5** | **5** | **3** |
| `/tags/52/performers`, 1440 | bottom, top, 600, 1400, 0 | **0** | **0** | **4** |
| `/performers?perPage=40`, 390 | 500, 0, 900, 400, 0 | 10 | 10 | **3** |

The 250-per-page screenshot after that scroll is an empty page: navbar,
toolbar, pager, and nothing between them. It never recovers; every further
scroll throws again and mounts nothing.

**Why.** `grid/src/grid.ts:518` `placePlateHits` ends each anchor with

```ts
const at = lc.extra.length ? lc.extra[lc.extra.length - 1] : lc.check
this.hits.insertBefore(a, at.nextSibling)
```

`lc.check` is assigned near the END of `createCard` (line 485), but
`renderer.createCard(...)` is called at the TOP of it (line 368) with
`placePlateHits` as the plate-hits callback. On a card's FIRST mount the plate
is baked asynchronously, so the callback lands after `lc.check` exists and
nothing is wrong: that is why five cold loads, five navigate-away-and-back
rounds, four switch flips and every measurement in the fix lane's log are
clean. On a RE-mount the plate texture is already in the renderer's cache, so
`requestPlate` answers synchronously from inside the `CardHandle` constructor,
`lc.check` is still `null`, and the throw escapes `virtualize`, so every card
the scroll would have mounted is skipped. The plate cache dies with the
renderer, which is why leaving the route and coming back repairs it.

**What should happen.** Scrolling a virtualised grid mounts and unmounts cards
continuously; a re-mount must be the same code path as a first mount.

**Rule.** 10.1 and P9 are what found it, but the rule it breaks is simpler:
the surface has to survive the one gesture every user makes on it. It is also
`grid-fixes-2` finding 6's own code, added to close F7, so it is a regression
introduced by fix round 1 and not present in the build round 1 reviewed.

**Fix: build.** Either build the hit elements before calling
`renderer.createCard`, or defer the callback (`queueMicrotask`), or make the
insertion tolerate a null anchor (`this.hits.insertBefore(a, at ? at.nextSibling : null)`
plus a re-place once `lc.check` exists). The last one alone would leave the
sub-anchors in the wrong tab position on a re-mount, so the first is the honest
fix.

### N2. A tiered card does not respond to hover at all, and no card lifts

**Steps.** 1440, dark, `/performers?perPage=40`. Real pointer to (700, 300),
which is inside Aaliyah Hadid's card (Bronze, x 583.39). Rest frame captured
from the same document.

| region | canvas tiered | DOM tiered | canvas untiered | DOM untiered |
|---|---|---|---|---|
| left rim, mean abs diff | **0.00** | 27.26 | 2.37 | 12.50 |
| top rim | **0.03** | 36.84 | 2.04 | 44.68 |
| whole card | 0.60 | 20.21 | 3.71 | 13.00 |
| heart box | 16.16 | 35.43 | 118.12 | 106.70 |

The heart appearing proves the card knows it is hovered; the rim swap simply
cannot happen, because `CardHandle.setHover` swaps `this.overlay.texture`
between `plainTex('frame')` and `plainHoverTex()` and on a tiered card that
sprite is the tier frame, which has no hover variant. On a rating-sorted page
most cards are tiered, so on the page where hover matters most nothing
responds but a heart in the corner.

Separately, no canvas card lifts or tilts. The DOM performer GRID card does
both (`refract-performer-card-hover` is on; the hovered DOM card reports a
`matrix3d` with rotation and grows 273.19 to 285.84). The front-fixes lane
matched the theme's CAROUSEL behaviour, where the theme deliberately does not
lift, and carried the difference forward to the grid, where the theme does.

**Rule.** 6.1: "Hover does three things and only three: lift 2px, warm the
rim, tilt if enabled." Also the practical one: nothing on a tiered canvas card
says it is a link.

**Fix: build** for the tiered rim (bake a hover variant of each tier frame, or
paint the warm rim as a separate sprite over the overlay so the tier texture
is not the thing being swapped). **Design ruling first** for the lift, since
the front-fixes lane has already asked for one.

### N3. The tier halo above the first row is cut at 24px

**Steps.** `/studios/315/performers` at 1440, dark, both builds. Abella Danger
is Legendary and is the first card. Mean luminance of the 270px-wide strip
above her card, row by row.

| y | 400 | 412 | 424 | 436 | 448 | 454 | 460 | 466 | 472 |
|---|---|---|---|---|---|---|---|---|---|
| canvas | 14.9 | 15.1 | 14.2 | 14.0 | 13.8 | 21.1 | 28.3 | 47.7 | 134.0 |
| DOM | 19.7 | 22.4 | 25.6 | 31.8 | 42.2 | 50.4 | 65.4 | 92.7 | 116.9 |

The canvas is flat page background until y=450 and then climbs; the DOM's halo
is already lifting the ground 70px above the card. `canvasTop` is **-24**, so
the canvas has 24px of vertical bleed and Legendary's outer glow (`0 0 140px`
in `16_playing_card.css`) is clipped to it. The scene grid fixed the same
thing with a 60px bleed (`scenegrid-fixes` F4).

**Rule.** Section 4: the tier glow is the encoding, so clipping it is
information loss, and it is loss on the first row of every page.

**Fix: build.** This is the ledger row "Performer and entity grid canvases are
the viewport's height, so tier halos are clipped above the first row"; it is
still true, and this is the number for it.

### N4. The whole canvas card reads dimmer than the theme's

**Steps.** 1440, dark, aligned crops, both builds.

| measurement | canvas | DOM |
|---|---|---|
| untiered name band, 90th percentile luminance | **78.4** | 138.4 |
| untiered pill strip, median luminance | 61.1 | 79.7 |
| tiered pill interiors, median of four | 117.2 | 130.8 |
| strip above the first row of a tiered page | 31.4 | 55.0 |

The name glow is the most visible of these: the DOM's untiered banner carries a
broad white bloom and the canvas's is a tight one. `grid-fixes-2` finding 11
reported this honestly as "not closed" and attributed it to neighbouring
cards' halos washing each other on the DOM; the name band above is a single
card's own glow with nothing beside it, so at least part of it is the bake's
own calibration and not the neighbours.

**Rule.** P3 and section 4: the glow is the tier encoding, and a card that
glows 40 percent less says something quieter than the theme does.

**Fix: build**, and it wants its own measured window rather than a nudge.

### N5. The selection disc sits 8px up and left of the DOM's, and its focus ring hangs off the card

**Steps.** 1440, dark, card 1. `.refract-grid-check` reports a 31.5px box at
(17.00, 142.14), which is exactly the card's own top-left corner; the drawn
disc is centred in it at about (32.7, 157.9). The DOM's `.card-check` reports
(32.03, 159.94, 17.5, 17.5), centre (40.78, 168.69). So the drawn disc is
**8.0px left and 10.8px above** the DOM's, which is more than half a disc
diameter.

Tabbing to the check (Tab 44) draws the accent ring around the 31.5px target
with `outline-offset: 2px`, so its brightest pixels reach x=13 and y=138: **4px
outside the card's left edge and 4px above its top edge**, over the page
background, cutting the corner of a 16px-radius card.

The build log's own table records "target offset from the card's own corner
dx 0.00, dy 0.00, same as DOM", which is true of the target and not of the
thing the user sees: the DOM's disc is not at the card's corner.

**Rule.** 6.19 (the checkbox sits top-left inside the card) and 6.6 (the ring
is on the control, not beside it).

**Fix: build.** Put the target on the disc's geometry rather than the card's
corner, or keep the larger target and give the ring a smaller inner box.

### N6. Within a card, Tab reaches Scenes before Country

**Steps.** 56 real Tab presses, 1440 dark. Per card the order is hit,
favourite, check, `Scenes with X`, `Performers from XX`. The country caption is
drawn ABOVE the pill strip on the card, so the reading order and the tab order
disagree by one step on every card that has a country.

**Rule.** 6.6's spirit: a keyboard walk should follow the card.

**Fix: build**, one line: emit the plate hits in drawn order.

### N7. Reduced transparency has no defined behaviour

**Steps.** `PROBE_MEDIA=transparency`, 1440 dark, both builds, card 1
crop-to-crop against the same build without it.

| | mean abs diff |
|---|---|
| DOM card | 2.43 |
| canvas card | **0.06** |

The config signature does not carry the mode, so the canvas cannot answer it
at all. Neither number is a visible difference here, because the canvas card is
an opaque bake with nothing to strip, so the honest outcome is "nothing
changes, deliberately". P5 asks for that to be a stated answer rather than an
accident.

**Fix: design ruling** (write it down), then nothing, or a signature field if a
future bake grows a translucent layer.

---

## 4. What passed

The fix lane does not need to re-verify any of this.

**Geometry, again.** Card width and x at every width measured, canvas against
DOM: 1440 (273.19/273.19, x 17 / 300.19 / 583.39 / 866.59 / 1149.80 against
17.03 / 300.22 / 583.41 / 866.59 / 1149.78), 968 (226, 4 columns, identical
x), 807 (251, 3 columns, identical), 600 (276.09 against 276.11, grid mode, 2
columns), 390 (171.09 against 171.11, grid mode). `document.scrollHeight` 3607
on both at 1440.

**Stash's own controls.** Zoom driven 1 to 0 to 2 to 3 to 1 in session
(226/6 cols, 344/4, 344/4, 273.2/5), pager next (`?sortby=name&p=2`, first
card `1cunningkitten` to `Alexa Flexy`, no remount, no error), the search box
as an in-session and as a cold filter (`alehia` 1, `aika` 3, `abella` 9,
`remi raw` 1). No errors in any of them.

**Stability, with the N1 caveat that none of these scrolls backwards.** Five
cold loads returned byte-identical diagnostics (cardW 273.2, cols 5, totalH
3350.4, live 20, thumbs 20, glow 6, signature `t--s-----|t|rating,age,o,scenes`,
20 hits, 1 canvas, 1 root, 622 document nodes, scrollHeight 3607, 0 errors).
Five navigate-away-and-back rounds left exactly one canvas, one root, 20 hits
and 622 nodes every single time, with 3,852 nodes on the performer page in
between and nothing left behind. Flipping the switch four times mid-session
alternated 622 and 3,575 nodes with no orphaned canvas, no leaked
`__refractGrid` and no React error.

**Scroll restore.** Scroll to 1400, click a card, browser Back: the canvas
grid returns to **1400 of 1400**, the DOM grid to 1376. The canvas is the
better of the two, and the return remount is also what repairs N1.

**Modes.** Lite honoured (signature `tl-s-----`, glow textures 6 to 0, cards
still readable). Light falls back to the DOM grid with
`[refract-grid] falling back to the DOM grid: light mode` logged, one line, no
error. Reduced motion honoured (`t-ms-----`).

**Other routes.** `/studios/315/performers` (15 performers, 15 hits, 15 check
targets, 30 sub-links, 0 errors) and `/tags/52/performers` (499 performers,
20 mounted, 38 sub-links, 0 errors) both draw the canvas grid correctly inside
the theme's own studio and tag pages. `/performers?perPage=250` mounts 20 of
250 with a 20,940px root and 622 nodes.

**Sparse entities.** Alehia (id 775) and Alejandraherrera18 (id 1234) have no
value in any of the four default slots and NEITHER build draws a strip; the
diagnostics object reports four empty pills for them, which is `pillsFor`
before `plate.ts:427` decides not to draw, not a divergence. Verified in
pixels: the two cards are the same card on both builds.

**The favourite path.** Real clicks on two hearts: `aria-pressed` false to
true, `aria-label` "Add ..." to "Remove ...", the mutation caught by the guard,
the server unchanged.

**The reduced-motion heart on a tiered card** is struck through by the tier
sash (661 heart-pink pixels in the 49px box against 1,512 on an untiered
favourite), which looks alarming in a crop and is correct: `renderer.ts` says
in so many words that `16_playing_card.css` puts the ribbon on top of the
heart, and the heart still reads as a heart.

**No console errors** anywhere except N1's, and the two environment items the
ledger already records (`stash-tv`'s swallowed `ConfigurePlugin`, counted as
"swallowed: 1" on every load).

---

## 5. The open ledger

Rows naming this surface, checked on this build.

- **"Performer and entity grid canvases are the viewport's height, so tier
  halos are clipped above the first row."** Still true, now with a number:
  `canvasTop` is -24 and the canvas ground above the first Legendary card is
  flat until 24px from its top edge, where the DOM's halo is already lifting
  the ground 70px above it. N3.
- **"Performer grid drops the favourite vignette under reduced motion where
  `03_cards.css` keeps it static."** Still true and still two answers: with
  motion reduced the DOM draws its scattered static hearts across the card and
  the canvas draws one large heart in the corner. Both say "favourite"; they do
  not say it the same way. Unchanged, still wants the ruling.
- **"Hover popovers behind a card's counts are absent on every canvas grid."**
  Still true. The hit layer holds exactly four element kinds
  (`refract-grid-hit`, `-fav`, `-check`, `-sub`) and no popover host.
- **"Entity grid thumbnails are softer than the DOM's."** Not re-measured on
  performers this round.
- **Suggested new row:** the tiered card's hover rim (N2) and the canvas
  card's lift (N2) were both raised by the front-fixes lane in its own
  "For the overseer" list and never reached the ledger. They belong there if
  they are not going to be fixed in 1.25.0.

---

## 6. What I could not exercise, and why

- **A real wheel scroll.** N1 was reproduced by assigning
  `scrollingElement.scrollTop`, which fires the same scroll event the
  virtualiser listens to, at five widths and on three routes. A trackpad
  passes through more intermediate positions, so it will hit the same path
  more often, not less, but I did not dispatch `mouseWheel` events.
- **The card customiser's element roster in Settings.** Same as round 1: the
  roster chips carry no matchable label. Covered instead by seeding and
  locking `refract.pcPills` and `refract.pcCountryMode` and reading the drawn
  result on both builds.
- **The DOM grid's own checkbox by mouse.** A real click at the DOM
  checkbox's own centre (40.78, 168.69) navigated to the performer instead of
  selecting, so I have no rest-state pixel position for the DOM's disc and used
  its `getBoundingClientRect` for N5. That is Stash's z-order, not this
  surface, and I did not chase it.
- **Sort-direction toggle in session.** My selector for it did not match; the
  cold sorted route (`sortby=rating&sortdir=desc`) was exercised instead.
- **Find-in-page.** Still no harness path to Chrome's find. The hit anchor
  still carries the name as transparent zero-size text and only about 20 cards
  exist, so the round-1 observation stands unmeasured.
- **GPU memory.** No API, no tracing session. Unmeasured, as in round 1.
- **Light mode on the canvas.** Falls back by design.
- **Decimal rating mode.** The instance is on stars and changing the server's
  rating system would be a write.
