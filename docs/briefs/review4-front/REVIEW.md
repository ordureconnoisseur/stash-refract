# Owned home page: review, round 4

Reviewed on the deployed 1.25.0 candidate at
`C:\Users\ethork\.stash\plugins\refract\`. `refract.js` fingerprint
`ca92f4134aac`, the sha256 of the deployed file, and
`pages-front/dist/refract-front.js` dated 2026-09-07 06:42; `DEPLOYED_FROM.txt`
ends `FULL TREE  5ce3b53  entity-pages (overseer, v1.25.0 candidate after fix
round 3)`. `entity-pages` has since moved to `c41508d`, docs only, so the
deployed build is the tree. Served through the auth proxy on :9998. Switch
`refract.ownFrontPage`, body class `refract-owned-front`, route `/`. Probe port
9242, `PROBE_LANE=review4-front`, every run carrying `pre-errs.js`,
`pre-logs.js`, `pre-guard.js`, `pre-clear.js` and exactly one seed
(`pre-ownFrontPage-on.js` / `-off.js`, locked on `Storage.prototype`).

Round 3: `docs/briefs/review3-front/REVIEW.md`. Fix lanes:
`docs/briefs/front-fixes-3/BUILD_LOG.md` (round-3 findings 4, 1, 3 and 5) and
item 3 of `docs/briefs/grid-fixes-4/BUILD_LOG.md` (round-3 findings 2 and 6, in
the shared `grid/src/plate.ts` plate).

Nothing in the repo changed except this file, nothing was deployed, and the
server's `configuration { ui }` read after the last run holds one `refract` key
whose object has **52 entries, none of them an `own*` or `webgl*` preview key**,
with `frontPageContent` still at three entries and `ratingSystemOptions` still
`{starPrecision: tenth, type: stars}`. Nothing reached the database.

The lane dev plugins earlier rounds listed are gone from this Stash. Node
counts run 2 above round 3's on every width, uniformly, which is the box rather
than the bundle.

Nothing was added to the harness. `PROBE_ACTIONS`, `PROBE_CLICKS`,
`PROBE_HOVER`, `PROBE_DRAG`, `PROBE_MEDIA`, `PROBE_KEYS`, `PROBE_KEYBOARD`,
`PROBE_RESIZE` and `PROBE_AX_SEL` in the shared `tools/measure/probe.js` did
every input in this report. The eleven-row and mixed-kind pages are the same
read-only rewrite of the configuration response rounds 1 to 3 used; the
server's list still has three entries.

---

## 1. Verdict

**Safe to ship as the default.** All six of round 3's findings are closed on
independent measurement, and the two that mattered most are closed
convincingly: fifteen cold loads of the eleven-row page are byte-for-byte the
same page (eight canvases, fallbacks on rows 8, 9 and 10, no empty row, no
context failure, eleven log lines for eleven rows and not one contradicted by
the document), and a real pointer on a studio logo or a performer avatar now
changes 1,016 and 1,027 pixels of the card's rim where it changed zero. What
would embarrass the author first is what the page says on the console rather
than what it draws: every mount prints eight `PixiJS Warning: ImageSource`
lines around the four lines the page writes about itself, forty-eight of them
over a six-visit session; then that six of the eight row kinds Stash lets a
user put on the front page get no line at all in that log, so a Studios row
that quietly costs a canvas slot is reported nowhere; then that a backward
gesture from a row's resting position moves the owned row three cards where
the theme's moves one.

---

## 2. Re-verification of round 3

All six build findings closed. The three carried items are unchanged and still
documented. My numbers, measured by round 3's own steps and coordinates.

| R3 | Subject | State | What I measured |
|---|---|---|---|
| 3.1 | Studio logo and avatar have no hover, and reaching for one cancels the card's | **Closed** | 1440, dark, card at (17, 156.55) 320x192, clip diffed against the same run's resting frame with the 3px rim counted separately. Pointer on the studio logo (263, 191): **2,537 pixels change, 1,016 of them in the rim**, where round 3 read 0 and 0. Pointer on the avatar (39, 304): **2,389 changed, 1,027 in the rim**, where round 3 read 0 and 0. Pointer on the card body (150, 260): 1,075 changed, **1,016 in the rim**. The rim number is the finding and it is the same three times. Back to rest: **0 pixels changed**, so nothing sticks. Each sub-link also has a state of its own: with the pointer on the card body the studio logo's own box changes **0** pixels, and with the pointer on the logo it changes 1,445 of 6,400 on a bright cover (max delta 55, confined to the wordmark's own 17 rows) and 4,578 of 6,400 on a darker one (71.5 per cent, mean delta 13.8, max 164). The avatar's own 32x32 box changes 94.8 per cent, mean delta 13.5, and its halo reaches 49.8 per cent of a 50x55 box. `matches(':hover')` is true on both sub-links and both report `cursor: pointer`. |
| 3.2 | Gender glyph drawn at about two thirds of the theme's size | **Closed** | 1440, dark, reduced motion, four cards of row 1, both builds, same photographs. Ink counted as `R > 140` and `R - G > 40` inside the DOM's own 18.89px box at card-relative (11.5, 8.17). 1760 DOM **125px, bbox 13 x 19 at (3,0)** against canvas **134px, bbox 13 x 18 at (2,0)**; 1759 125 / 132; 1758 125 / 134; 1757 125 / 132, every canvas bbox 13 x 18 at (2,0). Round 3 read 67px and 9 x 13. The ink count now runs 6 to 7 per cent over the DOM's and the box is one pixel short on the vertical, which is grid-fixes-4's own stated residual. Mean R and G inside the ink agree to within 2 on all four cards. |
| 3.3 | One drag moves the row a page plus a card, and the click threshold disagrees | **Closed** | Real pointer, press on row 0 and release after the moves, head card read from the item at x = 17 on the owned page and from `.slick-slide` at x = 12 on the theme. 30px: 3 cards on both (head 199111 / 199111 at index 3). 60px: 3. 200px: **3** where round 3 read 4. 360px: **3** where round 3 read 4. 968 at 360px: **2** where round 3 read 3. 390 at 320px: **1** where round 3 read 2. 390 at 150px: 1 on both. The 20px gesture **opens `/scenes/199123` on both builds** where round 3 had the owned page do nothing at all, so the 24px threshold matches. The mechanism is verifiable from the document: `data-refract-drag` reads **null on all three owned lists and 1 on all three of the theme's**, and on a mixed eleven-row page **all eight owned lists read null and all three of Stash's own carousels read 1**, which is exactly what the fix's selector claims. |
| 3.4 | Past eight rows the canvas count varies per load and a row can render empty | **Closed** | **Fifteen cold loads of the eleven-row page at 1440x1520, identical every one**: 8 canvases on rows 0 to 7, fallbacks 8, 9 and 10, **0 empty rows**, 64 hit anchors, **0 `could not take a WebGL context`**, 3 `past the page limit of 8 canvas rows` on rows 8, 9 and 10, 11 log lines for 11 rows, 0 uncaught errors, `limits {budget: 8, share: 8, foreign: 0, contentRows: 11, contentAnswered: true}`. Round 3 read 6, 7 or 8 canvases, fallbacks on rows 7 to 10 and an empty row on four of fifteen. Nine rows, three loads: 8 canvases, fallback row 8 only, identical. Eleven rows at 390: 8 canvases, fallbacks 8, 9 and 10, no empty row. Two foreign canvases injected before mount: `{budget: 6, share: 8, foreign: 2}` and **6 canvas rows with fallbacks 6 to 10**, which is the fix lane's number to the row. A context forced lost on row 0 with `WEBGL_lose_context` takes that row from 1 canvas / 0 cards / 282.8px to **0 canvases / 75 DOM cards / 276.67px**, Stash's own carousel, with rows 1 and 2 untouched and 0 errors. |
| 3.5 | The log contradicts the screen and its indices are not document order | **Closed, with a gap of its own (new finding 3.2)** | Three-row page: **3 row lines for 3 rows, 0 lines about resolving, 0 mismatches** against the document. Eleven-row page, all fifteen loads: **11 lines, 0 rows with more than one line, 0 rows with no line, 0 mismatches**, and the indices are document order (rows 8, 9 and 10 carry the limit lines and rows 8, 9 and 10 are the last three on the page). Five client-side round trips: **18 lines over 6 mounts, exactly 3 per mount**. The one thing the log still does not report is a row of a kind the page does not draw: see new finding 3.2. |
| 3.6 | The O count mark is a fifth lighter than the card's own | **Closed** | Ink over luminance 170 inside the DOM's own mark box, four cards, DOM against canvas: 1760 **52.7% / 52.1%**, both bbox 13 x 12; 1759 57.4% / 58.0%, both 13 x 12; 1758 56.4% / 53.3%, both 15 x 14; 1757 50.9% / 50.9%, both 13 x 12. Every mark box is the DOM's and the worst gap is 3.1 points. The other three marks in the same runs agree to within 3.4 points on rating and age and 2.4 on scenes. |
| F10 | Performer card 56px wider at 390 | **Open, documented** | 390x844: owned performer row 490.19 against the theme's 406.19, and the owned card is 280 x 419 at 1440, 968, 807, 600 and 390 alike. Unchanged. A phone pass, not a parity fix, as the build log says. |
| F11 | Scene row 6.13px taller | **Open, documented** | 1440: owned 282.80 / 509.80 / 509.80 against the theme's 276.67 / 509.80 / 509.80. 390: owned 263.19 / 490.19 / 490.19 against 257.06 / 406.19 / 406.19. Unchanged. |
| F12 | `prefers-reduced-transparency` not read | **Open, documented** | Emulated: 3 canvases, 24 hits, 441 nodes, rows 282.80 / 509.80 / 509.80, signature `tR--s-------------\|t\|rating,age,o,scenes`, 0 errors, which is the plain dark run to the node. |

**Spot-check of the round-2 items round 3 closed.** N1, the sub-link
destinations: a real click on the studio logo lands on
`/studios/182/scenes?sortby=date`, title `Blacks on Blondes | Studios | Stash`,
**40 cards**; on the avatar, `/performers/702/scenes?sortby=date`, title
`Asteria Jade | Performers | Stash`; on the card body,
`/scenes/199138?qsort=date&qfp=1&continue=true`, title
`In Awe Of Its Size | Scenes | Stash`; and `history.back()` from each returns
3 canvases and 24 hits. N5, the reduced-motion favourite mark: row 2 is the
`fav` saved filter and all seven of its visible cards report
`aria-pressed="true"` while all seven of row 1's report `false`; the top-right
70x70 box of a favourited card holds **3,411 warm-ink pixels (69.6 per cent,
mean rgb 216,127,161)** and the same box on an unfavourited card holds **0**.
N7, the tag popover: the owned page has **0** `a[href^="/tags/"]` anchors and
`elementFromPoint(265, 309)` returns the card's own hit, where the theme has
**2,616** tag anchors and returns `stash-tag-count`; the not-drawn list names
it verbatim. N6, the native link drag: no drag on either build navigates, and
`data-refract-drag` proves which handler owns each list.

---

## 3. New findings, ranked by how often a user meets them

### 3.1. Eight PixiJS library warnings are printed on every mount of the home page. (build)

1440, dark, switch on, the full `[refract-front]` and Pixi console of one load.

- **What happened.** Every mount of the owned home page prints
  `PixiJS Warning:  ImageSource: Image element passed, converting to canvas.
  Use CanvasSource instead.` **eight times** on a three-row page and **fifteen
  times** on the eleven-row page with eight canvas rows. Over the five
  client-side round trips of the stability pass that is **48 lines** in one
  session. The page's own four lines about itself (the mount line, the card
  signature, the not-drawn list, and one line per row) sit inside them.
- **The theme prints none of it**, because it draws no canvas.
- **What should happen.** The warning is the library telling the code to hand
  it a `CanvasSource` rather than an `Image`, so it is addressed to the author
  and not to the user, and either the call site changes or the warning is
  silenced for a case that has been decided. 6.21's last line is that errors
  say what happened and what to do: this one says what to do, to somebody who
  cannot do it, once per texture.
- **Rule.** 6.21, and round 3's own framing of finding 5, that this log is the
  only place the page tells a user what it cost them, which it cannot be while
  two thirds of it is library noise.
- **Shared.** The same string is in `grid/dist/refract-grid.js`, so the WebGL
  performer grid and probably the other canvas grids carry it too. I measured
  it only here.
- **Ranked first** because it is on every load for every user of the switch,
  and because it is the one thing on this list that got worse in relative
  terms when the fix lane correctly cut the page's own log from twenty lines
  to eleven.

### 3.2. Six of the eight front-page row kinds get no line in the log, and one of them silently spends a canvas slot. (build)

1440x1520, dark, switch on, the front page configuration rewritten read-only
in the browser the way rounds 1 to 3 did it. Stash's front page offers eight
row kinds; the owned page draws two.

- **What happened, with every other kind on the page.** Nine rows, the user's
  own three followed by one each of Studios, Tags, Galleries, Images, Groups
  and Movies. All six render Stash's own carousel correctly with real content,
  which is right. The log says **three lines for nine rows**: `row 0`, `row 1`
  and `row 2` drawing on the canvas, and nothing at all about the other six.
- **Worse, and the reason this is not cosmetic.** Eleven rows with a single
  Studios row at index 3 and scene and performer rows below it: the page draws
  **7 canvases, on rows 0, 1, 2, 4, 5, 6 and 7**, deterministic over three
  loads, and the log carries **10 lines for 11 rows**. The missing line is row
  3's. That row cost the page a canvas slot, which is a deliberate and
  documented consequence of the deterministic budget
  (`front-fixes-3/BUILD_LOG.md`, note 3 for the overseer), and the log is
  where a user would find out. It does not say.
- **What should happen.** The same standard the log fix set: one line per row
  saying what happened to it. The vocabulary already exists next to it, in
  `past the page limit of 8 canvas rows`; a row of a kind this page does not
  draw wants the same shape of sentence.
- **Rule.** 6.22 rule 2, absent is permanent and says so; and 6.21, errors say
  what happened, specifically.
- **Ranked second** because a Studios or Galleries row is an ordinary front
  page configuration, and because the cost it carries is invisible without
  the line.

### 3.3. A backward gesture from a row's resting position moves the owned row three cards where the theme's moves one. (design, or record it)

1440, dark, row 0 at rest, head card 199138 which is item 0 of 25.

| gesture | owned | theme |
|---|---|---|
| drag rightward 360px | head **198701**, three cards back | head **199122**, slide index **24**, one card back |
| previous arrow, one click | head **198701**, three cards back | head **199122**, index **24**, one card back |
| forward 360px, then previous arrow | back to **199138** | back to **199138**, index 0 |

- **What happened.** From a row's first position the two builds wrap
  differently. The owned page goes back a full page and shows the last three
  items of the row; the theme lands on the last item alone and shows it
  followed by the first ones again. Everywhere else in the row the two agree
  exactly, including the return trip in the third line above.
- **It is not the drag handler.** The arrow and the drag give the same answer
  within each build, so this is the wrap rule rather than round 3's finding 3
  coming back. The theme's answer is slick's own `checkNavigable` clamping to
  the last navigable index; the owned page's answer is the more coherent one,
  which is why this is ranked here and phrased as a decision rather than a bug.
- **What should happen.** One of the two, chosen. If the owned answer stands,
  the row belongs in the ledger so the next reviewer does not re-find it; the
  cheaper fix, if parity is the contract, is on the theme's side and would
  change every Stash carousel.
- **Rule.** The parity contract this surface is built on, and P4 in the sense
  that the theme owns the carousel's behaviour everywhere else.
- **Ranked third** because a user meets it the first time they reach for the
  previous arrow on a freshly loaded page, but nothing is lost either way:
  both answers show the end of the row.

---

## 4. What passed, so the fix lane need not re-verify it

**Determinism, three-row page.** Five cold loads at 1440x1520, identical every
time: **439 document nodes, 3 canvases, 24 hit anchors, 17 sub-links, 16
favourite buttons, 3 strips, 0 DOM cards**, rows 282.80 / 509.80 / 509.80,
canvas boxes 1416x230 / 1416x457 / 1416x457, 0 horizontal overflow, **0
uncaught errors**. The guard swallowed 1 or 2 writes per load, the constant one
being stash-tv's `ConfigurePlugin`.

**Determinism, eleven rows.** Fifteen loads, identical, as above.

**Route lifetime, client-side.** Five real navigations out through the navbar
(`/scenes`, `/scenes`, `/performers`, `/scenes`, `/scenes`) and `history.back()`
each time: 3 canvases and 24 hits on every return, one canvas per row every
time, **0 orphaned `.refract-front-hit` and 0 orphaned canvases**, 0 errors.
Node count settles at 481 after the first visit to each new route and does not
grow with repeated home mounts. Three more round trips through the scene,
studio and performer detail pages behave the same, with only the three
environment errors the ledger already lists.

**Both switches at once.** `refract.ownFrontPage` and `refract.webglSceneGrid`
locked on together, five client-side round trips: 3 canvases and 24 hits on
home every time, 1 canvas and 40 scene cards on `/scenes`, 0 orphaned
canvases, 0 errors.

**Every control.** Card, studio logo, performer avatar, favourite button,
see-all chevron and both arrows all reach Stash's own destination:
`/scenes/199138`, `/studios/182/scenes?sortby=date` with 40 cards,
`/performers/702/scenes?sortby=date`, `/scenes?sortby=date&perPage=25` with 25
cards, three cards forward and three back. The favourite button flips both
`aria-label` and `aria-pressed` in both directions, changes 8,783 pixels in the
card's top 120px, and its `performerUpdate` mutation was swallowed by the
guard, so nothing reached the database.

**Keyboard.** The house ring `rgb(192, 132, 252) solid 2px` at 2px offset with
`:focus-visible` matching on all six control types. Two real `ArrowRight`s from
the first card put focus on `/scenes/199102` at x = 17 inside the strip; four
Rights and a Left land at x = 1007, still on screen; `Enter` opens
`/scenes/199138`. Tab stops inside row 0's strip **15, 9, 8, 6 and 5** at
1440 / 968 / 807 / 600 / 390, which is round 3's 17 / 11 / 10 / 8 / 7 with the
two arrows counted, and **0 zero-size stops inside any row**.

**Accessible names.** Read from Chrome's own tree over 66 elements: **zero
empty names**. Every card hit announces the scene or performer name, every
sub-link the studio or performer name, every favourite
`Add X to favourites` / `Remove X from favourites`, the arrows `Previous` and
`Next`, the see-all `View All`.

**Widths.** 3 canvases and **0 horizontal overflow** at 1440, 968, 807, 600 and
390. Nodes 441 / 431 / 427 / 420 / 420, hits 24 / 20 / 18 / 15 / 15, sub-links
17 / 13 / 13 / 11 / 11, favourites 16 / 14 / 12 / 10 / 10, rows 282.80 /
509.80 / 509.80 down to 807 and 263.19 / 490.19 / 490.19 at 600 and 390. All of
these are round 3's numbers.

**Resize in both directions.** `390, 1600, 390, 1440` and `1440, 390, 1600,
1440` in one document with a settle after each: back at 1440 both read 441
nodes, 3 canvases, 24 hits, 282.80 / 509.80 / 509.80, card 320 x 192 and
280 x 419, 0 overflow, 0 errors, which is the cold-load reading exactly.

**Modes.** Light falls back cleanly (0 canvases, 270 DOM cards,
`refract-owned-front` never applied, `falling back to the theme front page:
light mode` logged, 0 errors), and does the same on the eleven-row page (870
DOM cards, no empty row). Lite draws, signature `tRl-s-...|f|...`, 441 nodes.
Reduced motion draws and carries the resting heart. Reduced transparency draws
unchanged. All four report `budget: 8, foreign: 0`.

**Row placeholders below the fold are Stash's, not this lane's.** On the
eleven-row page at 390 the rows past the fold report a height of exactly 500
with empty `innerText` on **both** builds, so the 500px row is Stash's own lazy
placeholder and not a canvas row failing to size itself.

**The mixed page.** With eight canvas rows and three of Stash's own carousels
in one document, the arrows, the drag ownership and the log all behave: 8
owned lists unmarked, 3 theme lists marked, 11 log lines, 0 errors.

---

## 5. For the ledger

- **`__refractFrontGates().config.ascension` still reads `false` with the
  switch on and `true` with it off**, and `refract-has-ascension` is present on
  the theme's page and absent on the owned one. The existing row is exactly
  right, including its note that fixing the read-out means reading something
  other than the class.
- **The hover-popover row's home-page clause holds.** Row 0 carries **18**
  `title` attributes on the owned page against **223** on the theme, and all
  eighteen belong to the see-all control and the studio and avatar sub-links.
  The tag count's words are still unreachable here by any route.
- **`.refract-front-list` is still a `.slick-list`**, and the fix took the
  right shape: the exception is on the selector
  (`.slick-list:not([data-refract-drag]):not(.refract-front-list)`) rather than
  on a body class, so Stash's own carousels on a nine-row-or-more page keep the
  theme's drag. Worth keeping the row, because the next refract.js rule written
  against `.slick-list` will land on the owned page again unless its author
  reads it.
- **`View All` is Refract's own string, in title case.** `tagViewAllLinks` in
  refract.js empties Stash's link text and writes `title="View All"`, which
  becomes the accessible name on both builds. 6.21 asks for sentence case, and
  the counter-argument is P4, that it is echoing Stash's own label. Theme-wide,
  present with the switch off, so it belongs here rather than in this lane's
  backlog.
- **The wheel is still unmeasured, and now for a known reason.** The shared
  probe's `PROBE_ACTIONS` `scroll` step dispatches
  `Input.dispatchMouseEvent` with `type: mouseWheel`, and in this headless
  setup that event moves neither build's row and does not scroll the page even
  with the pointer well away from a row, at 120 or at 3 x 300. So it is not a
  wheel test. `Input.synthesizeScrollGesture` is the call that would make it
  one; it is a few lines beside the existing step, and until it exists round
  3's question about two wheel handlers on one gesture cannot be answered.
- **`PROBE_MODS` and `PROBE_TARGETS` are still not in the shared probe.**
  Round 3 asked for both, with the reasons; the shared `tools/measure/probe.js` on this
  box has neither, so a ctrl-click is still an ordinary click on the
  shared harness.
- **`PROBE_MEDIA` is still applied after the settle.** The mount signature on
  such a run reads without the mode letter while
  `__refractFrontGates().config` correctly reports the emulated feature, so a
  reader could take the signature for a defect. Unchanged from round 3.

---

## 6. What I could not exercise

- **Flipping the switch mid-session.** The seeds lock the key on
  `Storage.prototype`, so a write from the settings panel cannot take effect
  inside a seeded run, and an unseeded run is the thing the preamble forbids.
  Rounds 2 and 3 did not exercise it either.
- **The wheel**, for the harness reason in section 5.
- **A touchscreen.** No touch events were dispatched, so the drag findings are
  mouse-only mechanisms and say nothing about a phone.
- **Seven of the eight accents.** Only `refract-purple` is configured on this
  instance, so every rim and ring reading above is one hue's.
- **The canvas's own colour in light mode**, because the page deliberately
  falls back there.
- **The sparse entity.** Every scene in row 0 has a studio and performers and
  every performer in rows 1 and 2 has a photograph, so a card with nothing to
  draw was not on screen in any run. Round 1 exercised it.
- **An empty row.** No saved filter on this instance returns nothing, so 6.22's
  empty state on a row that resolves to zero items was not reached.
- **The scene card's o-count mark**, for the fourth round running: no scene in
  row 0 has an o count.
- **The shared plate on the WebGL performer grid**, where the residual of
  round-3 findings 2 and 6 also lives.
- **Nine or more rows, and the six other row kinds, as real configurations.**
  Both used the read-only response rewrite rounds 1 to 3 used; the server's
  list still has three entries and nothing was written.
