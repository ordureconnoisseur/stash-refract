# Owned home page: review, round 3

Reviewed on the deployed 1.25.0 candidate at
`C:\Users\ethork\.stash\plugins\refract\` (`refract.js` fingerprint
`230306e40c49`, the sha256 of the deployed file, byte-identical to tree
`8596f2a` with `\r` stripped; `pages-front/dist/refract-front.js`
`c522d0873073` and `grid/dist/refract-grid.js` `ec5f9ce27428`, both
byte-identical to the same tree). `DEPLOYED_FROM.txt` ends
`FULL TREE  8596f2a  entity-pages (overseer, v1.25.0 candidate after fix
round 2)`. `entity-pages` has since moved to `875d014`, docs only, so the
deployed build is the tree. Served through the auth proxy on :9998. Switch
`refract.ownFrontPage`, body class `refract-owned-front`, route `/`. Probe
port 9242, `PROBE_LANE=review3-front`, every run carrying `pre-errs.js`,
`pre-logs.js`, `pre-guard.js`, `pre-clear.js` and exactly one seed
(`pre-ownFrontPage-on.js` / `-off.js`, locked on `Storage.prototype`).

Round 2: `docs/briefs/review2-front/REVIEW.md`. Fix lanes:
`docs/briefs/front-fixes-2/BUILD_LOG.md`, items 7 to 9 of
`docs/briefs/grid-fixes-3/BUILD_LOG.md`, and item 3 of
`docs/briefs/theme-polish-2/BUILD_LOG.md`.

The six lane dev plugins the round-2 environment notes list are gone from
this Stash; the only plugin directories left beside the theme are the
user's own. Nothing in the repo changed except this file, nothing was
deployed, and the server's `configuration { ui }` read after the last run
holds 52 `refract.*` keys, none of them an `own*` or `webgl*` preview key,
with `frontPageContent` still at three entries and `ratingSystemOptions`
still `{starPrecision: tenth, type: stars}`.

Two additions to my probe copy, both new rather than a re-write of
something the shared harness already has, and both belong in
`tools/measure/probe.js`: `PROBE_MODS`, CDP's modifier bitmask carried on
every event of the `PROBE_DRAG` sequence, without which a ctrl-click is an
ordinary click; and `PROBE_TARGETS`, which prints the browser target list
after the input phase, without which there is no way to say what URL a
ctrl-click's new tab opened. `PROBE_DRAG` with `dx=dy=0` and one step is a
real plain click, so no separate click variable was needed.

---

## 1. Verdict

**Safe to ship as the default for a front page of eight rows or fewer, and
not safe above that.** The five findings round 2 raised are all closed on
independent measurement, including the two that mattered most: a real plain
click on a scene card's studio logo now lands on `/studios/182/scenes` with
40 cards and a title, a ctrl-click opens the same URL in a second tab while
the measured page keeps its three canvases, and the theme's own carousel no
longer opens a scene the user did not ask for on a mouse drag. What would
embarrass the author first is the nine-row page: at nine or more rows the
build draws a different number of canvas rows on every load (six, seven or
eight over fifteen loads at eleven rows), one row in four loads renders as a
heading with nothing at all under it, and the console announces a row as
"drawing on the canvas" while the screen shows Stash's fallback carousel;
then that neither of the two links the last round made work has any hover
state, and that reaching for one cancels the card's own hover rim; then that
the gender glyph on every performer card is drawn at about two thirds of the
size the theme draws it.

---

## 2. Re-verification of round 2

All five build findings closed, the two documented items still documented,
and one round-1 item that round 2 closed is re-opened. My numbers, measured
by round 2's own steps.

| R2 | Subject | State | What I measured |
|---|---|---|---|
| N1 | Studio logo and performer avatar go to a blank page | **Closed** | Real pointer, plain left click at (264, 191) on the first fully visible studio logo: `location.pathname` `/studios/182/scenes?sortby=date`, title `Blacks on Blondes \| Studios \| Stash`, `body.innerText` 1,515 characters, **40 cards**, 4,251 nodes, 0 uncaught errors. Avatar at (39, 304): `/performers/702/scenes?sortby=date`, title `Asteria Jade \| Performers \| Stash`, innerText 4,572, **40 cards**, 0 errors. Ctrl-click (`PROBE_MODS=2`) on each: target list reads `["http://localhost:9998/studios/182/scenes?sortby=date", "http://localhost:9998/"]` and `[".../performers/702/scenes?sortby=date", ".../"]`, while the measured page stays on `/` with 439 nodes, 3 canvases and 24 hits. Both halves of the finding are gone. |
| N2 | Stat strip one badge step too large | **Closed** | Performer 1760 (badge scale 0.85 on the live DOM card) at 1440, both builds, same card, from rendered pixels. Pill rim rows: DOM 808 and 843 (**36px**, DOM rect 36.22), canvas 813 and 849 (**37px**) against a card offset of +6.08, so the canvas pill is within about a pixel of the DOM's box. Top-rim runs, card relative: DOM `(20,47) (86,117) (157,191) (231,259)`, canvas `(22,45) (88,115) (158,189) (232,258)`. Performer 1758, the card the DOM steps to scale 1: DOM rim rows 802 and 844 (**43px**), canvas 807 and 849 (**43px**). Round 2's 60 x 44 against 50.5 x 36.2 is gone. Pill interiors, median of four: DOM 129.9, canvas 129.4; strip band mean 136.42 on both. |
| N3 | Name keyline lost on a light thumbnail | **Closed** | Darkest pixel inside the DOM's own `.refract-pc-name-text` box, five cards of row 1, same photograph both builds: Calista Melissa 43.7 / 43.9, Leona Mia 32.3 / 32.4, **Carly Kiss (the light thumbnail round 2 used) 78.3 / 90.1**, Reina Flore 71.0 / 71.0, Summer Renee 40.3 / 32.4 (DOM / canvas). Round 2 read 78 against 160 on Carly Kiss; white ink to that darkest pixel is 8.32:1 on the DOM and **6.89:1** on the canvas now, where it was 2.61:1. Four of the five cards match to within 12 luminance levels and three to within 0.2. |
| N4 | Stat pill marks are hand-drawn approximations | **Closed, with the O count still short** | Ink over luminance 170 inside the DOM's own mark box, three cards, DOM against canvas: 1760 rating 13x12 63% / 12x12 64%, age 11x12 65% / 11x13 71%, scenes 6x7 15% / 6x6 16%; 1759 rating 13x13 98% / 13x13 100%, age 12x13 83% / 12x13 83%, scenes 13x11 58% / 13x13 54%; 1758 rating 15x15 70% / 14x15 71%, age 14x15 75% / 14x15 75%, scenes 7x7 16% / 8x8 17%. Side by side at 8x the four marks are the same shapes. **The O count is the one still light on all three**: 72% / 59%, 89% / 80%, 80% / 63%, which is the residual grid-fixes-3 reported for itself. |
| N5 | No favourite mark under reduced motion | **Closed** | `prefers-reduced-motion=reduce`, row 2 (the `fav` filter; every card `aria-pressed="true"`, confirmed 5 of 5). A pink heart is drawn at the top right of every favourited card, under the tier ribbon, and none of the five unfavourited cards in row 1 carries one. With motion allowed the same row shows the twinkling vignette and no resting heart, so nothing is double-marked. The mount signature on a page that mounts with the feature already on reads `tR-ms-------------\|t\|rating,age,o,scenes`, round 2's own string. |
| N6 | A mouse drag starts a native link drag | **Closed on the fault reported, and it introduced a new one (new finding 3)** | 1440, press at (700, 252), 30 moves of -12px, release: the page stays on `/`, `a.draggable` is `false`, no `dragstart` reaches a document capture listener, 0 errors. The row scrolls instead of the browser dragging the link, which is what the fix promised. What it now scrolls is four cards rather than one, because refract.js's new carousel drag runs on the same gesture: see new finding 3. |
| N7 | Tag popover absent and unlisted | **Closed as documented** | The mount log's not-drawn list reads, verbatim and in full: `Ascension's rank badge and score; the scene card hover preview video and its scrubber; the performer hover popup on a scene card; the names are on the links; the tag popover behind a scene card's tag count, whose links are on the tag pages; the performer card's flip tab`. A real pointer held on the tag pill's painted position (265, 309): owned 0 popovers and 0 tag links, theme the popover with **15** per-tag anchors (`Big Dick` to `/tags/58`, `Big Tits` to `/tags/14`, and so on). Absent and named, which is what the round asked for. |
| F10 | Performer card 56px wider at 390 | **Open, documented** | 390x844: owned card 280 x 419 and row 490.19; theme 224 x 338.09 and row 406.19. Unchanged, and the card is 280 x 419 at 1440, 968, 807, 600 and 390 alike. A phone pass, not a parity fix, as the log says. |
| F11 | Scene row 6.13px taller | **Open, documented** | 282.80 against 276.67 at 1440, 968 and 807; 263.19 against 257.06 at 600 and 390. Unchanged. Confirmed inside one document on the eleven-row page, where a canvas scene row measures 282.8 and a fallen-back one 276.67. |
| F12 | `prefers-reduced-transparency` not read | **Open, documented** | Emulated: signature `tR--s-------------\|t\|rating,age,o,scenes`, 3 canvases, 439 nodes, 24 hits, 0 errors, which is the plain dark run to the node. The documented equivalence stands. |
| F4 | Non-deterministic past eight rows, 68px stub | **RE-OPENED** | Round 2 closed this with "8 canvases, fallbacks always rows 8, 9 and 10, every load, no empty strip at any point" over eleven loads. Over fifteen loads of the same eleven-row injection I read **6, 7 or 8 canvases**, fallbacks on rows 7 to 10 rather than always 8 to 10, and **an empty row on four of the fifteen**, twice at 67.8px. New finding 4. |

**Spot-check of the round-1 items round 2 closed.** F1 and F2, the hover
rim: a real pointer on the scene card body changes 762 of the card's 61,440
pixels, 716 of them in the 3px rim ring, and the rim solves exactly. Rest
`242,243,238`, predicted hover `219.9 / 197.6 / 238.9` from
`rgba(255,255,255,.12)` to `rgba(168,85,247,.28)` over the same backdrop,
measured `220,198,239`, residual at most 0.4 per channel; the theme's own
card solves to `74.4 / 51.1 / 96.5` against a measured `74,51,96`. The
performer card the same: canvas rest `175,170,201`, predicted
`165.2 / 137.8 / 208.6`, measured `165,138,208`. Neither build lifts. F5,
arrow keys: focus the first visible card, two real `ArrowRight`s, focus
lands on `/scenes/199102`, the seventh item, at x=17 inside the strip with
`:focus-visible` matching; four Rights and a Left land at x=1007, still on
screen; `Enter` opens `/scenes/199138`. F6, tab stops: 17, 11, 10, 8 and 7
tabbables inside row 0's strip at 1440 / 968 / 807 / 600 / 390 and
**zero off the strip at every width**. F7, the tag mark: same silhouette,
same ink, at 8x. F9 and F13: the not-drawn list is complete (above) and the
card, studio link and avatar all compute `rgb(192, 132, 252) solid 2px` at
2px offset with `:focus-visible` matching. All still closed.

---

## 3. New findings, ranked by how often a user meets them

### 3.1. The studio logo and the performer avatar have no hover state, and reaching for one cancels the card's. (build)

1440, dark, switch on, row 0, first fully visible card. Move a real pointer
to (264, 191), the centre of the studio logo, and hold.

- **What happened.** **Zero** of the card's 61,440 pixels change. Not the
  rim, not the logo, not a tint, not an underline. The same at (39, 304) on
  a performer avatar: **zero**. The only signal that either is a control is
  `cursor: pointer`.
- **The card body, same card, same pointer timing.** 762 pixels change, 716
  of them in the rim ring, and the rim warms to the accent (above). So the
  card does respond to the pointer, and stops responding at the exact moment
  the pointer arrives at the thing it is being moved towards.
- **The theme, same coordinates.** Pointer on the studio logo: **2,677**
  pixels change, **1,048 in the rim ring**. The theme's studio overlay sits
  inside `.scene-card-link`, so hovering it is hovering the card and the rim
  warms exactly as it does anywhere else on the card.
- **Why.** `.refract-front-sub` (both `-studio` and `-face`) is a sibling of
  `.refract-front-hit`, not a child of it, so a pointer entering a sub-link
  leaves the hit and the canvas takes the hover off.
- **What should happen.** The card's hover survives the pointer being over
  anything inside the card, as it does in the theme, and the sub-link gets a
  hover state of its own. Refract's own vocabulary for a link on artwork is
  already in the file: the studio logo brightens, the avatar warms its ring.
- **Rule.** 6.1, "Hover does three things and only three: lift 2px, warm the
  rim, tilt if enabled", read against the parity contract this surface is
  built on: the theme warms the rim here and the owned page does not. And
  6.5's principle that a control looks like one.
- **Ranked first** because the pointer crosses these two elements on the way
  to almost anything on a scene card, so a user meets it in the first few
  seconds of the page.

### 3.2. The gender glyph on the performer card is drawn at about two thirds of the theme's size. (build)

1440, dark, row 1, all four visible cards, both builds, same photograph. Ink
counted as pixels with `R > 140` and `R - G > 40` inside the DOM's own
18.89px glyph box at card-relative (11.5, 8.2).

| card | DOM ink px | canvas ink px | DOM ink bbox | canvas ink bbox |
|---|---|---|---|---|
| 1760 | **128** | **67** | 13 x 20 | 9 x 13 |
| 1759 | **128** | **67** | 13 x 20 | 9 x 13 |
| 1758 | **128** | **67** | 13 x 20 | 9 x 13 |
| 1757 | **128** | **65** | 13 x 20 | 9 x 13 |

- **What it looks like.** At 10x the two are the same Venus symbol; the
  canvas's is about 0.65 of the DOM's on each axis, roughly 0.43 of the area,
  and it sits about 3px left of where the DOM draws it. Beside a name that
  matches the theme to the pixel, the glyph reads as a smaller, weaker mark.
- **The colour is right**, which is what makes the size the whole finding:
  mean R and G inside the ink agree to within 1.1 and 2.7 on all four cards.
- **What should happen.** 6.2 calls this glyph "the gender glyph sitting to
  its left like a type symbol", and a type symbol at two thirds scale is a
  different symbol. Draw it into the box the DOM gives it.
- **Rule.** 6.12 and the parity contract. **Shared:** the glyph is drawn by
  `grid/src/plate.ts`, so the WebGL performer grid carries it too. I did not
  measure it there.
- **Note.** Round 2's N3 said "the same four-pass structure is used for the
  gender glyph immediately above, and the glyph reads soft in the same
  crop". The softness is fixed. The size was not part of that finding and
  was not measured.

### 3.3. A mouse drag scrolls the row one card further than the same drag on the theme, because two drag handlers act on one gesture. (build)

1440, dark. Real pointer: press at (700, 252) on row 0, move, release. Row
0's item order is `199138, 199126, 199123, 199111, 198735, ...`, so the head
card names the distance.

| gesture | switch on | switch off (the theme) |
|---|---|---|
| one click of the next arrow | head 199138 to **199111**, 3 cards | (Stash's `slidesToScroll` is 3 at this width) |
| 20px drag | **nothing moves**, and no navigation | **opens `/scenes/199123`** |
| 30px drag | 3 cards | 3 cards |
| 60px drag | 3 cards | 3 cards |
| 200px drag | **4 cards** (head 198735) | 3 cards |
| 360px drag | **4 cards** (head 198735) | 3 cards |
| 360px rightward | **4 cards back** (head 198740) | 3 cards back (track -8250 to -16170) |
| 968, 360px drag | **3 cards** | 2 cards |
| 390, 320px drag | **2 cards** | 1 card |
| 390, 150px drag | 1 card | 1 card |

- **The mechanism, from a document capture listener on the live page.** On
  both builds the release produces an untrusted
  `click BUTTON.slick-arrow slick-next`, which is refract.js's
  `initSlickDragToScroll` advancing one page (theme-polish-2 item 3, "one
  page per gesture, matching the wheel"). `data-refract-drag` reads `1` on
  all three of the owned page's `.slick-list`s, because
  `.refract-front-list` **is** a `.slick-list` and refract.js's selector
  `.slick-list:not([data-refract-drag])` has no exception for it. The owned
  bundle's own drag-to-scroll then adds its own one-card advance on top,
  which is the extra card in every row of the table above.
- **What should happen.** One gesture, one distance, and the same distance
  the theme moves. Either refract.js skips a list the owned bundle owns, or
  the owned bundle stands its own drag down while refract.js's is attached.
- **The 20px row is the second half of it.** Below refract.js's
  `SLICK_DRAG_MIN` of 24px the theme treats the gesture as a click and opens
  the scene, which is what Stash does; the owned page's own suppression
  window is wider, so a slightly shaky click on the owned home page does
  nothing at all. Two builds disagreeing about where a click stops being a
  click is a small thing on its own and belongs with the same fix.
- **Rule.** P4, in the sense that matters here: two owners of one gesture is
  the shape 6.20 rule 1 forbids across plugins and the same argument applies
  inside the theme. And the parity contract.
- **Not a regression of N6.** The drag no longer starts a native link drag
  and no longer navigates, which is what N6 asked for. This is what
  theme-polish-2's own regression check did not measure: it confirmed the
  owned page still does not navigate, and not how far it moved.

### 3.4. At nine rows or more the page draws a different number of canvas rows on every load, and a row can render as a heading with nothing under it. (build)

1440x1520, dark, switch on, the front page configuration rewritten
read-only in the browser the way rounds 1 and 2 did it (nothing written;
the server's list still holds three entries). Fifteen loads at eleven rows,
three each at five, seven and nine.

| rows | canvas rows drawn | "could not take a WebGL context" | rows that fell back to the DOM | empty rows |
|---|---|---|---|---|
| 3 (the real page) | **3, 3, 3, 3, 3** | 0 every load | none | none |
| 5 | 5, 5, 5 | 0 | none | none |
| 7 | 7, 7, 7 | 0 | none | none |
| 9 | 8, 8, **7** | 2, 1, 1 | row 8; once **row 2 as well** | none |
| 11 (fifteen loads) | **6 once, 7 eight times, 8 six times** | 2 to 4 every load | rows 7 to 10, varying | **four loads** |

- **What a user sees.** On four of the fifteen eleven-row loads one row is
  neither a canvas nor Stash's carousel: row 7 rendered at **67.8px** twice,
  with `innerHTML` 175 characters and the visible text `RECENTLY ADDED
  SCENES View All` and nothing at all below the heading, and at 282.8px and
  500px on the other two, blank. Round 1 called this the 68px stub; round 2
  closed it; it is back.
- **Worse than the stub, once.** On one nine-row load and one eleven-row
  load a row inside the user's own first three, the `fav` saved filter, lost
  its canvas and fell back to Stash's DOM carousel with 120 cards, so which
  of the top rows is the owned surface changed between two loads of the same
  page.
- **The gate that fires is not the page limit.** The log always reports
  exactly three rows `past the page limit of 8 canvas rows`, on rows 7, 8
  and 9, on every eleven-row load. Alongside it, on every load, comes
  `this row could not take a WebGL context`, two to four times, on rows 6
  and 10. The count of that second message is what varies, and it is what
  the canvas count follows.
- **What should happen.** 6.22 rule 2: absent, failed and resolving are
  three different states and each says which it is. A heading over 67.8px of
  nothing says none of them. The rows past the limit already have an
  answer that works, Stash's own carousel, so a row that cannot take a
  context should take that answer too rather than rendering empty.
- **Rule.** 6.22, and P5, since "it disappears" is only a valid answer when
  it is the answer somebody chose.
- **Ranked fourth** because a front page of nine or more rows is a minority
  configuration, not because it is minor. Below eight rows I could not make
  the page misbehave in any run.

### 3.5. On the same page the console says a row is drawing on the canvas while the screen shows Stash's carousel. (build, or document)

Eleven rows, 1440, the full `[refract-front]` log of one load beside that
load's DOM.

- **What happened.** Every eleven-row load logs
  `row 10: this row could not take a WebGL context` twice, then
  `row 10: past the page limit of 8 canvas rows`, then, on four of five
  loads, `row 10: drawing on the canvas`. In the document, row 10 has no
  canvas and 75 DOM cards on every one of those loads. `row 6` does the
  same thing in the other direction: `could not take a WebGL context`
  three times and then `drawing on the canvas`, on a row that did draw.
- **What should happen.** One line per row per outcome, and the last line
  is what happened. This is the standard F9 was fixed to meet: the log is
  the only place this page tells a user what it cost them, so it cannot
  say the opposite of the screen.
- **Rule.** 6.21's last line, errors say what happened, specifically; and
  10.1, an old claim is measurable.
- **The row indices are their own trap.** They are not document order: on
  one load rows 0 to 10 are logged in the order 1, 3, 5, 7, 9, 0, 2, 4, 6,
  10, so a reader matching `row 7` in the log to the eighth row on screen
  is matching the wrong row.

### 3.6. The O count mark is a fifth lighter than the card's own. (build, carried)

Ink over luminance 170 in the DOM's own 13.08px mark box, three performer
cards at 1440: DOM 72% / 89% / 80%, canvas **59% / 80% / 63%**, and the
canvas bbox is 10x13, 13x13 and 12x14 against the DOM's 13x12, 13x13 and
15x15. Every other mark on the strip matches to within 6 percentage points.

This is grid-fixes-3's own stated residual ("the O count is the one still
short on both surfaces, by about a fifth of the box... what is left is glow
spread rather than shape"), independently confirmed on three cards rather
than one, and it is the only part of N4 still open. Listed last because a
mark that is present and the right shape but a little dim is the smallest
thing on this list.

---

## 4. What passed, so the fix lane need not re-verify it

**Determinism.** Five cold loads at 1440x1520, identical every time: **439
document nodes, 3 canvases, 24 hit anchors, 0 DOM cards**, rows 282.80 /
509.80 / 509.80, head card `/scenes/199138`, signature
`tR--s-------------|t|rating,age,o,scenes`, 8 studio links, 9 avatar links,
16 favourite buttons, 0 horizontal overflow, **0 uncaught errors**. The
guard swallowed 1 or 2 writes per load, the constant one being stash-tv's
`ConfigurePlugin` and the variable one refract.js's own settings sync.

**The real three-row page never fails.** Five loads with the full console
captured: 3 canvases, three rows drawn, **zero** `could not take a WebGL
context` and zero fallbacks. Every instability in finding 4 needs nine rows
or more.

**Route lifetime.** Five leave-and-return trips to `/scenes` and back: 468
nodes on every return, exactly one canvas per row every time, 24 hits, 0 DOM
cards, **0 orphaned `.refract-front-hit` and 0 orphaned canvases**, history
growing by two per trip, 0 errors.

**Both switches at once.** `refract.ownFrontPage` and
`refract.webglSceneGrid` locked on together, home / `/scenes` / home twice:
3 canvases and 24 front hits on home, 1 canvas and 158 to 163 grid nodes on
`/scenes`, 468 nodes on every return, no context leak, 0 errors.

**Widths.** 3 canvases and **0 horizontal overflow** at 1440, 968, 807, 600
and 390. Nodes 439 / 429 / 425 / 418 / 418, hits 24 / 20 / 18 / 15 / 15,
rows 282.8 / 509.8 / 509.8 down to 807 and 263.19 / 490.19 / 490.19 at 600
and 390.

**Resize in both directions.** `390x844, 1600x1000, 390x844, 1440x1520` in
one document with a settle after each: back at 1440 the page reads 3
canvases, 24 hits, 282.80 / 509.80 / 509.80, card 320 x 192 and 280 x 419,
0 overflow, 0 errors, which is the cold-load reading exactly. Nothing froze
on a breakpoint crossing in either direction.

**Modes.** Light falls back cleanly (0 canvases, 270 DOM cards,
`refract-owned-front` never applied, `falling back to the theme front page:
light mode` logged, 0 errors). Lite draws, `tRl-s-...`, 439 nodes. Reduced
motion draws and carries the favourite heart. Reduced transparency draws
unchanged.

**Row chrome is the theme's, to the pixel.** Heading `Recently Released
Scenes` at 11.2px / 700 / 1.12px tracking / uppercase /
`rgba(255,255,255,0.55)` in the same 190.9 x 13.4 box in both builds;
see-all chevron at the same 23.8px box with the same
`/scenes?sortby=date&perPage=25`; arrows 32 x 32 at x=16 and x=1392 in both.
The owned arrows carry `aria-label` `Previous` and `Next` where the theme's
carry none, which is an improvement, not a difference.

**Accessible names.** Read from Chrome's own tree: every one of the 24 card
hits announces as a link with the scene or performer name
(`In Awe Of Its Size`, `Calista Melissa`, and so on), and all 17 sub-links
announce as links with the studio or performer name. The favourite button
is 50.4px square, clears the 44px floor, and says
`Add Calista Melissa to favourites` / `Remove ... from favourites` in the
house voice.

**Focus.** The card, the studio link, the avatar and the favourite button
all compute `rgb(192, 132, 252) solid 2px` at 2px offset with
`:focus-visible` matching. The 33 zero-size tabbables the document reports
are all navbar and donate chrome, with the identical class list present when
the switch is off; the owned page adds none, where the theme's own page
reports 4,145.

**Writes.** Nothing reached the server. 52 `refract.*` keys after the last
run, no `own*` or `webgl*` key, `frontPageContent` still three entries.

---

## 5. For the ledger

- **The Ascension read-out row has a mechanism now.**
  `__refractFrontGates().config.ascension` reads `false` with the switch on
  and **`true` with it off**, and the difference is a body class:
  `refract-has-ascension` is present on the theme's page and absent on the
  owned one, because refract.js adds it only once it has found an Ascension
  element and the owned page draws no DOM cards for Ascension to attach to.
  The gate is honestly reporting the class; the class is the thing that
  cannot be true on this surface. Worth saying in the row, because "fix the
  read-out" is not a one-liner if it means reading something else.
- **The `stash-perf-empty` row is confirmed on this surface.** The DOM
  card's empty pills compute `opacity: 1` and `filter: none`, and side by
  side with the canvas at 8x the empty RATING, O COUNT and SCENES pills read
  at the same strength in both builds. The canvas matching an undimmed pill
  is correct until the rule the comment promises exists.
- **The reduced-motion favourite row is true on the home page**, measured
  above: the heart at rest on the canvas, the static vignette on the DOM
  card, and the ruling already recorded.
- **The hover-popover row needs one clause.** It says the chips "do carry
  their label, but as a native `title` tooltip". On the home page they do
  not: the tag count has no element at all, only paint, and the 18 `title`
  attributes in row 0 belong to the see-all control and the studio and
  avatar sub-links. The count's words are unreachable here by any route.
- **`.refract-front-list` is a `.slick-list`**, so every future refract.js
  rule or handler written against `.slick-list` lands on the owned home page
  as well. Finding 3 is the first time that has cost anything; it will not
  be the last unless the two are told apart.
- **The 26px avatar and the 32px arrows are inherited, not this lane's.**
  The owned page's `.refract-front-face` is 26 x 27 by hit test at 1440 and
  at 390, under 6.11's 44px floor. So is the theme's own
  `.stash-performer-link` circle, at exactly 26 x 26, and so are both
  builds' 32 x 32 carousel arrows and the 23.8px see-all chevron. Parity is
  exact, so this belongs in the inherited section of the ledger rather than
  in a lane's backlog.
- **The rig row gains two entries.** `PROBE_MODS` (CDP's modifier bitmask on
  the `PROBE_DRAG` sequence) and `PROBE_TARGETS` (the browser target list
  after the input phase). Without the first there is no ctrl-click; without
  the second there is no way to say what the new tab opened. Both are five
  lines. `PROBE_DRAG` with a zero delta and one step is already a real plain
  click, so no click variable is needed.
- **`PROBE_MEDIA` is applied after the settle**, so a media feature is
  emulated after the surface has mounted. The bundle re-bakes correctly when
  it changes, so nothing was missed here, but the mount log's signature on
  such a run reads without the mode letter and a reader could take that for
  a defect. Leaving the route and coming back re-mounts under the emulated
  feature and is the workaround; moving the emulation before the settle
  would be better.

---

## 6. What I could not exercise

- **Flipping the switch mid-session.** The seeds lock the key on
  `Storage.prototype`, so a write from the settings panel cannot take
  effect inside a seeded run, and an unseeded run is the thing the preamble
  forbids. Round 2 did not exercise it either.
- **The wheel.** The shared harness dispatches no wheel event, so whether
  refract.js's wheel handler and the owned bundle's also both act on one
  wheel gesture, the way they both act on one drag (finding 3), is
  unverified. It is the obvious next question and one `mouseWheel` event
  would answer it.
- **A touchscreen.** No touch events were dispatched. The drag findings are
  mouse-only mechanisms and say nothing about a phone.
- **Seven of the eight accents.** Only `refract-purple` is configured on
  this instance, so every rim solve above is one hue's.
- **The canvas's own colour in light mode**, because the page deliberately
  falls back there.
- **The sparse entity.** Every scene in row 0 has a studio and performers
  and every performer in row 1 has a photograph, so a card with nothing to
  draw was not on screen in any run. Round 1 exercised it.
- **The scene card's o-count mark**, for the third round running: no scene
  in row 0 has an o count.
- **The shared plate on the WebGL performer grid**, where finding 2 and the
  finding 6 residual also live.
- **Nine or more rows as a real configuration.** Finding 4 used the same
  read-only response rewrite rounds 1 and 2 used; the server's list still
  has three entries and nothing was written.
