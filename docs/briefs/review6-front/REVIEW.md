# Owned home page: review, round 6, the second gate pass

Reviewed on the deployed 1.25.0 candidate at
`C:\Users\ethork\.stash\plugins\refract\`, served through the auth proxy on
:9998 against the user's own database. Switch `refract.ownFrontPage`, body class
`refract-owned-front`, route `/`. Probe port 9242, `PROBE_LANE=review6-front`, a
copy of the shared `tools/measure/probe.js` and `stamped.sh` with 9223 changed
to 9242 in both and `tools/measure/entity/` copied beside them (round 5's
ledger note: `stamped.sh` reads `entity/pre-light.js` out of its own directory).

**Which build I measured, and it is not the one the preamble names.** My
worktree is `entity-pages` at 49211c9, which is e2e9c0a plus one docs commit.
The live build is `entity-pages` at **f94b3a1**: `DEPLOYED_FROM.txt` ends
`FULL TREE  f94b3a1  entity-pages (overseer, v1.25.0 candidate, gate fixes +
reduced transparency)  2026-09-12 14:16`, and file by file with `\r` stripped
from both sides every deployed file is byte-identical to 49211c9 **except
`css/01_tokens.css`, which is f94b3a1's**. `refract.js` sha256 begins
`98cef280c9ce`, which is the preamble's fingerprint;
`pages-front/dist/refract-front.js` begins `2c5e64accfc6` and
`grid/dist/refract-grid.js` begins `77aacfae4e18`, both identical on 49211c9
and f94b3a1. So the bundle under review is the tree, and the one CSS file that
moved is polish-ship-2's reduced-transparency work, which section 2 measures
rather than ignores.

**The switch is on by default and my primary runs carry no seed**:
`pre-errs.js`, `pre-logs.js`, `pre-guard.js` and `pre-clear.js` only.
`pre-ownFrontPage-off.js` is the theme comparison and `pre-ownFrontPage-on.js`
proves an explicit "1" behaves like unset. Round 5:
`docs/briefs/review5-front/REVIEW.md`. Build logs verified item by item:
`docs/briefs/front-ship/BUILD_LOG.md` and
`docs/briefs/grid-ship/BUILD_LOG.md` section 6.

Fixture prescripts are round 5's own read-only rewrites of the Configuration
response, re-used unchanged (`pre-rows11.js`, `pre-rows11studio.js`,
`pre-emptyscenes.js`, `pre-classic-scene.js`, `pre-classic-perf.js`) plus
front-ship's `pre-emptystudios.js`. The server's own three-entry
`frontPageContent` is untouched in every one of them. Round 5's caveat about
the fixture holds and shows in the same place: on the eleven-row page the mount
signature read `|f|` (star precision "full") on 11 of 15 cold loads and `|t|` on
4, because the `clone().json()` round trip loses a race the real page wins. On
the real three-row page every run read `|t|`.

**Where the pictures are.** This report is the only file this lane adds, so the
screenshots it names live in the session scratchpad at
`%TEMP%\claude\C--Users-ethork\968345e0-69a4-4b11-a193-918738370372\scratchpad\r6front\shots\`:
`phone-canvas.png` and `phone-theme.png` (390 by 844, the whole page),
`pcard-canvas.png` and `pcard-theme.png` (the first performer card at 390,
clipped to its own box) and `sparse-canvas.png` and `sparse-theme.png` (the
stripless card's chin at 1440). Copy them into the repo before the scratchpad
goes if anyone wants them kept.

Nothing in the repo changed except this file, nothing was deployed, no plugin
was installed, and after the last run the server's `{ configuration { ui } }`
holds ten top-level keys and 52 under `refract`, **none of them an `own*`,
`webgl*` or `fsFront` key** and the strings `ownFrontPage` and `fsFront` do not
appear anywhere in the response; `frontPageContent` still has its three entries
(`SCENES`, `PERFORMERS`, saved filter `12`) and `ratingSystemOptions` is still
`{starPrecision: tenth, type: stars}`. Amber Loveee (1766), whose favourite
button I toggled twice, still reads `favorite: false`. Only probe processes this
run spawned were killed.

---

## 1. Verdict

**Safe to ship as the default on a desktop and on a phone.** The round-5 phone
finding is closed to the hundredth of a pixel at every width either side of
Stash's own 576px breakpoint, and on a phone a stranger's first load now has
the same performer card, the same row height, the same number of cards in view
and the same slice of the next card as the 1.24 page, with the drag, the hover
preview, the scrubber, both popovers, the card back and Ascension's badge all
still landing, 0 horizontal overflow, 0 uncaught errors and 611 document nodes
against the theme's 27,650; on a desktop it is better than 1.24 on every axis a
stranger can test and takes nothing away. What would embarrass the author first
is Ascension's rank read-out on a performer with no country recorded: it sits
**6.57px above the caption line the theme puts it on**, on 4 of the 48 badged
cards I measured across six cold loads, because `pages-front` still carries its
own copy of `badgeRowFor` instead of importing the one `grid-ship` exported for
it, and the exported version computes the theme's number to 0.02px. Then the
stripless card, whose drawn country caption sits 4.63px high and which is one
of the four cards on the user's own first performer row today; then that a
change to the switch's key while `/` is open leaves the page permanently
half-drawn, two rows on the canvas and one carousel of 120 DOM cards, with a
console line saying it fell back.

---

## 2. Re-verification: round 5's findings and every build-log item

My numbers, by each source's own steps. Round-5 numbering is `R5.n`; the build
lanes' items are named. My own number for anything still open is beside it.

### Round 5's four new findings

| R5 | Subject | State | What I measured |
|---|---|---|---|
| R5.1 | Below 600px every performer row is 84px taller than the theme's | **Closed** | Seven widths, both builds, one cold load each, reduced motion, all performer cards in all three rows measured. 390 / 480 / 540 / 575 / 576: **canvas 224 x 338.09, theme 224 x 338.09**, row 406.19 on both, cards fully in view 1 / 1 / 2 / 2 / 2 on both, next card's visible share 56.70% / 96.88% / 19.20% / 34.82% / 35.27% **identical on both**. 577 and 600: **280 x 420.41 on both**, row 490.19 on both. `matchMedia('(max-width: 576px)')` reads true at 576 and false at 577, which is Stash's `FrontPage/styles.scss` exactly. 0 overflow and 0 errors at all seven. `shots/phone-canvas.png` beside `shots/phone-theme.png`: the second performer card is the same two-thirds slice and the "fav" heading sits clear of the bottom dock on both. |
| R5.2 | The switch's help text does not say it stands down in light mode | **Closed** | `refract.js:3444` now reads "... Falls back to the theme's own rows in light mode, and one row at a time on the Classic scene card or the Classic performer layout. Takes effect the next time you open the home page." All three refusals behave as that sentence says: **light** 0 canvases, `refract-owned-front` never applied, 75 scene and 195 performer DOM cards, log `falling back to the theme front page: light mode`, 0 errors; **Classic scene card** 2 canvases on rows 1 and 2, row 0 handed back, 75 DOM scene cards, 75 videos, log `row 0: Stash's carousel, classic scene card style`; **Classic performer layout** 1 canvas on row 0, rows 1 and 2 handed back, 195 DOM performer cards, log `row 1: Stash's carousel, classic performer card layout`. |
| R5.3 | An empty row of a kind the page does not draw is reported as Stash's carousel | **Closed** | Eleven rows with Studios at index 3 and `FindStudios` answered read-only as count 0: **10 rows in the document, 11 lines in the log, 8 canvases on document rows 0 to 7**, and line 3 reads **`row 3: nothing matched, so Stash draws no row here`**. The three cases that had to stay put: the same eleven rows with Studios NOT empty still reads `row 3: Stash's carousel, studio rows are not drawn on the canvas` with 11 document rows and canvases on 0, 1, 2, 4, 5, 6, 7, 8; the user's three rows with `FindScenes` empty reads `row 0: nothing matched, so Stash draws no row here` with 2 rows and 3 lines. `{budget: 8, share: 8, foreign: 0, contentRows: 11, drawableRows: 10}` in both eleven-row cases. 0 errors in all. |
| R5.4 | Ascension's rank badge lands 5.7 to 6.6px from the theme's on about three in ten badged cards | **Still open, and one card now compounds to 12.29px. My finding 1.** | Six cold loads at 1440, 48 badged canvas cards: the read-out's row is **354.17 on 42**, **360.77 on 4** and **348.48 on 2**. The theme's badge row is 354.20 on a 42.11 strip (measured directly on 30 or more cards per run) and 348.48 on a 47.83 strip. So 42 of 48 are **0.03px** from the theme, which is R5.4's majority case closed; the 4 at 360.77 are **6.57px** out and every one of them is a performer the theme records no country for (p358, p516, p911 twice, and p43 in a seventh run), which is R5.4's own 6.60 unchanged; and the 5.72 class survives on cards Ascension did not badge in any run (p1762 and p1765 read canvas 354.17 against a theme 47.83 strip whose badge row is 348.48, **5.69px**, in all three matched runs). Finding 1 has the mechanism and the decomposition. |

### Round 5's carried items

| Item | State | What I measured |
|---|---|---|
| F11, the scene row is 6.13px taller | **Still open, documented, unchanged** | Canvas 263.19 against the theme's 257.06 at 390, 480, 540, 575, 576, 577 and 600; the slick list is 223.88 against the canvas strip's 230; the card is 320 x 192.00 against 320 x 191.95. Front-adopt's recorded decision (slick clips its scene slides six pixels shorter than the card plus its margins and the canvas does not reproduce a clip nobody chose). |
| F12, `prefers-reduced-transparency` is not read | **Half closed, and the half that closed is not this bundle's. My ledger note 4.** | With the feature emulated, `__refractFrontGates().config.reducedTransparency` reads **true**, and the page reads 3 canvases, 24 hits, 774 nodes, rows 282.80 / 509.80 / 509.80 and signature `tR--s-------------\|t\|rating,age,o,scenes`, which is the plain dark run to the node, so the canvas still cannot answer it. What changed is the DOM around it: **elements with a computed `backdrop-filter` on the owned home page go from 10 to 0** under the mode, where polish-ship-2 measured 9 to 0. So the page no longer has a blurred element the mode did not reach; the canvas's own baked translucency is untouched, and the ledger row should be narrowed to that. |

### front-ship's items, verified item by item

| Item | State | What I measured |
|---|---|---|
| N1, `8164b1c`, the phone performer card at Stash's own 16rem | **Confirmed at all six widths the log names** | The table in R5.1 above is my own run of front-ship's own sweep, both builds, one cold load per width. Every performer number is the theme's to the hundredth at 390, 480, 540, 575 and 576, and both builds go to 280 x 420.41 at 577. The root size is 14px and `matchMedia` answers the stylesheet's own question, so 16rem is 224 and the breakpoint is 576 inclusive. The strip is 373 at and below 576 and 457 above it, **on both builds**; I could not reproduce the log's "1px shorter on the canvas" and read 373 against 373 and 457 against 457 with `.refract-front-list` against `.slick-list`. |
| N1, follow-up `518f4a2`, the relayout leaves the observer's callback | **Confirmed, zero error events on six walks** | Three `PROBE_ACTIONS` walks with reduced motion applied before the resizes (390 then 1600; 1600 then 390; 390, 1600, 390, 1440) and three literal `PROBE_RESIZE` walks (390x844,1600x1000; 1600x1000,390x844; the four-step loop): **0 window `error` events and 0 `ResizeObserver` notices on every one of the six**, against the log's 2, 2 and 4 before the frame. Performer `cardW` at the end of each: 280, 224, 280, 280, 224, 280. Back at 1440 the four-step loop reads 3 canvases at **1416x230 / 1416x457 / 1416x457, 24 hits, 16 hosts, 16 favourites, 16 flip controls, rows 282.80 / 509.80 / 509.80, 0 overflow, 3 row lines**, which is the cold-load reading exactly. The eleven-row page survives the same loop: 11 rows, 8 canvases on document rows 0 to 7, 11 lines in order, 0 duplicates, 0 PixiJS warnings, 0 errors. |
| N3, `8baf335`, the empty row wins over the kind | **Confirmed** | R5.3 above is front-ship's own fixture pair run again, with its numbers. |
| The badge still lands at those widths | **Confirmed at 390, and finding 1 at 1440** | 390, both builds, badges matched by performer id: p55 and p164 badged on both, canvas row 277.55 against the theme's badge 277.58, **-0.03 each**. The canvas produces two positions at 390 (277.55 on 8 cards and 283.23 on 1) where the theme produces two (277.58 on 31 and 283.27 on 5), so the ladder agrees at the narrow card on every shared id. |
| The popovers still land at those widths | **Confirmed, byte for byte, at 390 and 577** | Real pointer, off the row, onto the scene card, onto its avatar, off, onto its tag pill, off. Performer portal at 390: canvas `[8, 239.08, 140, 211.19]` against the theme's `[8, 239.06, 140, 211.19]`, same `<img src="/performer/702/image">` and same name; at 577 `[8, 31.83, ...]` against `[8, 31.81, ...]`. **0.02px on both.** Tag portal at 390: canvas `[8, 108.38, 280, 102]` with **15 chips** against the theme's `[8, 108.86, 280, 102]` with 15, the same first four hrefs in the same order (`/tags/58 Big Dick`, `/tags/14 Big Tits`, `/tags/172 Black`, `/tags/23 Blowjob`); at 577 `150.13` against `150.61`. **0.48px on both**, which is the documented pill difference. Both close on pointer-out on both builds. |
| The preview still runs at those widths | **Confirmed at 390 and 577** | 390: on the card `active true, scene 199138, src /scene/199138/preview, drawn true, loaded true, attached true, paused false`, `time` 1.78, 2.79, 3.70, 4.41 over one hover, `frameLum` 172.13 and 184.03 against a `coverLum` of 165.57. On the scrubber strip `scrubIndex 44, scrubDrawn 44, rise 1, chin 0.001, markFrac 0.45`; 60px to the left, index 36, `markFrac 0.37`. Off the card `active false, attached false, drawn false`, `rise 0, chin 1`. 577 reads the same to the index. **Zero `<video>` elements in the document throughout, against the theme's 75.** |
| The back still turns at those widths | **Confirmed at 390, 577 and 1440** | The flip control is `button.refract-front-flip`, name and `title` "Flip card", `tabIndex` 0, **44 by 44** at card-local (179, 147.05) at 390 and (235, 188.20) at 1440. A real click hides **4 of 5 host children**, takes the card's own link and its favourite with them and keeps the flip control; a second click restores all five. Nodes constant at 611 (390) and 790 (1440) across both clicks, hosts 10 and 16, flip controls 10 and 16, 0 errors. Four cards turned in one go at 1440: 4 hosts hidden, hosts still 16, flips still 16, and on a performer with scenes the back's three media stills appear as `a.refract-front-backlink` at card-local **[12, 299, 81, 56], [99, 299, 81, 56], [187, 299, 81, 56]**, `tabIndex` 0, named "Scene 58954" and so on, 12 anchors for four cards and nodes 790 to 802. On the four recently-added performers in row 1, who have no scenes at all, the back draws no media links and appends no nodes, which is content and not a defect. |
| N4, not shipped | **Confirmed not shipped, and it is the cause of finding 1** | `pages-front/src/card-hosts.ts` still declares its own `CHIN_GAP = 2.8`, `captionRowH`, `resetCaptionRowH` and `badgeRowFor`, and `row.ts:1026` still calls the local one. `grid/src/grid.ts` now exports all four (`CHIN_GAP = 3.5` at line 209, `badgeRowFor` at line 97). The two are no longer the same computation: the exported one subtracts `STRIP_RULE_H` before the chin gap in the pills branch and uses `STRIP_BOTTOM` in the nothing-drawn branch. Finding 1 measures what the difference costs on this surface. |

### grid-ship's section 6 (N6), on the home rows

| Item | State | What I measured |
|---|---|---|
| The shared plate's stat strip now matches the theme's two strip heights | **Confirmed** | The canvas's own strip top, derived from the caption hit it hands the host, is **368.88** against the theme's `.stash-perf-stats` top of **368.91** at the 0.85 step, and the caption line that follows it is 354.17 against the theme's badge row of 354.20. At the scale-1 step the canvas lands on 348.48 and the theme on 348.48, **0.00**. So the pill height is right at both steps and the 0.66px the old `42.6 * scale` carried is gone. |
| "Ascension's badge on the home rows should land within 0.5px on the three card shapes" | **True on one of the three shapes** | **Shape 1, a 42.11 strip with a country: within 0.03px, 42 of 48 badged cards over six cold loads at 1440 and both shared cards at 390.** Shape 2, a 47.83 strip: 0.00 when the canvas's ladder agrees (p216, badged on both) and **5.69** when it does not (p1762 and p1765, unbadged in every run, all three matched runs). Shape 3, no strip at all: the canvas puts the row at **396.31** where the theme's chin puts the badged caption at **399.82**, out by **3.51**; `grid.ts`'s exported `badgeRowFor` computes 420.41 - 9.39 - 11.20 = 399.82, the theme's number exactly, and `pages-front`'s copy does not. And a fourth shape N6 does not name, a card with a strip and **no country**, is **6.57px** out, which is finding 1. |
| `cfg.ascension` removed | **Confirmed** | `'ascension' in __refractFrontGates().config` reads **false** on all fifteen eleven-row cold loads, on the three-row page, at every width, in lite, under reduced transparency and under reduced motion. The 23 keys that remain are `playingCard, tiers, light, lite, reducedMotion, reducedTransparency, ratingStars, starPrecision, countryFlag, hideName, hideCountry, hideStats, hideTier, pills, refractSceneCard, hideSceneTitle, hideSceneStudio, hideSceneDuration, hideScenePerformers, hideSceneOCount, hideSceneTagCount, hideSceneRating, hideSceneTier`. Round 5's ledger ask is closed and the ledger's "Home page" row about it is now stale. |
| N6's two open items, seen on this surface | **Both present** | The fit ladder disagrees on **2 of 12 or 13 cards shared between the builds at 1440** (p1762 and p1765, all three runs), which is a worse ratio than the 3 of 20 grid-ship measured on `/performers`, and it is 5.69px on this surface. The caption's ink is the 0.03px in the majority case above, which is grid-ship's decision to keep the row and let the ink follow it, and I agree with it: the row is what a badge rides. |

---

## 3. New findings, ranked by how often a user meets them

### 3.1. On a performer with no country recorded, Ascension's rank read-out sits 6.57px above the line the theme puts it on, and on one card that compounds with the ladder step to 12.29px. (build)

1440 by 1520, dark, reduced motion, no seed, six cold loads on the canvas and
three matched pairs against the theme, badges matched by performer id.

- **What happened.** Over six cold loads the canvas put its read-out row at
  three values across 48 badged cards:

  | canvas row | cards | the theme's row for the same shape | out by |
  |---|---|---|---|
  | 354.17 | 42 | 354.20 | **0.03** |
  | 360.77 | 4 | 354.20 | **6.57** |
  | 348.48 | 2 | 348.48 | **0.00** |

  The four at 360.77 are p358, p516 and p911 twice, and a seventh matched run
  caught p43 there as well. Every one of them is a performer the theme records
  **no country** for: on the theme's own card `.stash-perf-country` is absent
  from the chin on exactly these ids (43, 358, 911, 1087, 820), and the theme
  still puts the badge on 354.20 because `refract-chin-with-rank` makes the
  read-out the caption row whether or not there is a country to share it with.
- **The mechanism is `pages-front`'s own copy of `badgeRowFor`, and it is one
  line from being right.** The canvas plate emits a `country` hit only when
  there is a country string, so on these cards `badgeRowFor` falls through to
  the pills branch. `pages-front/src/card-hosts.ts:109` is

      return { x: left, y: Math.max(0, top - CHIN_GAP - h), ... }

  with `top` the PILLS' top and `CHIN_GAP = 2.8`, while
  `grid/src/grid.ts:230` is

      const stripTop = Math.min(...pills.map((q) => q.y)) - STRIP_RULE_H
      return { x: STRIP_INSET_X, y: Math.max(0, stripTop - CHIN_GAP - h), ... }

  with `CHIN_GAP = 3.5`. The arithmetic on the measured numbers: the canvas's
  pills top is 374.77, so the local copy gives 374.77 - 2.8 - 11.2 = **360.77**,
  which is what I read, and the exported one gives
  374.77 - 5.89 - 3.5 - 11.2 = **354.18**, which is 0.02 from the theme's
  354.20. `STRIP_RULE_H` (5.89) plus the 0.7 of chin gap is the 6.59.
- **And on p43 the two open items compound.** p43 is badged on both builds. It
  has no country AND the canvas steps its strip to 0.85 where the theme keeps it
  at 1: the theme puts the badge at **348.48** and the canvas puts the row at
  **360.77**, out by **12.29px** on a card 420.41 tall, which is more than the
  badge's own height of 11.20. 5.72 of that is the ladder (finding 3) and 6.57
  is this one.
- **How often.** 341 of the library's 1,266 performers, **27 per cent**, have no
  country recorded, and 4 of 48 badged cards over six loads of the user's own
  home page were in that class. Round 5 found the same 6.60 on p358 and grid-ship
  found the same 360.80 on p911; the number has not moved, and both build lanes
  said so honestly (front-ship: "Not shipped"; grid-ship: "Consuming them is a
  front-ship lane's change, not this one's").
- **What should happen.** `pages-front/src/card-hosts.ts` imports `CHIN_GAP`,
  `captionRowH`, `resetCaptionRowH` and `badgeRowFor` from `grid/src/grid.ts`
  and deletes its copy. One reader of one question. The export exists, it is
  correct, and nothing consumes it.
- **Rule.** 6.1, one reader of one question, which the file's own comment
  invokes and which the export was made to satisfy; and 6.20, theming a
  third-party plugin means giving its code the element it is looking for rather
  than an approximation of it.
- **Ranked first** because it is the visible half of the gate item this round was
  set, because the read-out it misplaces is another author's and lands off the
  caption it belongs to, because it is on the user's own home page today, and
  because the fix is an import both build lanes have already asked for twice.

### 3.2. A change to the switch's key while the home page is open leaves the page permanently half-drawn, and the console says it fell back. (build)

1440 by 1520, dark, no seed, `localStorage.setItem('refract.ownFrontPage','0')`
evaluated with `/` on screen.

- **What happened.** Before: `refract-owned-front` on the body, 3 canvases, 24
  hit anchors, 0 DOM cards, 760 nodes. Sampled 1.5, 3, 8 and 16 seconds after
  the write, and again after a resize to 1000x900, a resize back to 1440x1520
  and a full scroll to the bottom and back, **every reading is the same**:

  | | before | 1.5s | 3s | 8s | 16s | after two resizes | after a scroll |
  |---|---|---|---|---|---|---|---|
  | `refract-owned-front` | true | **false** | false | false | false | false | false |
  | canvases | 3 | **2** | 2 | 2 | 2 | 2 | 2 |
  | hit anchors | 24 | **16** | 16 | 16 | 16 | 16 | 16 |
  | DOM performer cards | 0 | **120** | 120 | 120 | 120 | 120 | 120 |
  | nodes | 760 | 15,887 | 15,806 | 15,806 | 15,806 | 15,887 | 15,887 |
  | uncaught errors | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

  So one home page holds two canvas rows and one carousel of 120 DOM performer
  cards, and the log reads
  `falling back to the theme front page: setting off` followed by
  `row 0: drawing on the canvas` and `row 1: drawing on the canvas`. It never
  resolves. A route change does: clicking to `/scenes` and pressing back gives a
  clean theme page (0 canvases, 0 hits, 75 and 195 DOM cards, 0 orphan
  canvases), and writing "1" and round-tripping again gives a clean canvas page
  (3 canvases, 24 hits, 0 DOM cards, 835 nodes, 0 errors).
- **What should happen.** The help text says "Takes effect the next time you
  open the home page", so the honest behaviour is to leave the mounted page
  entirely alone until it remounts: either the rows keep drawing until then, or
  the whole page hands back at once. A page that is half one build and half the
  other is neither, and the line that says it fell back is untrue of two thirds
  of what is on screen.
- **Rule.** P8 and 6.21: the theme may not claim knowledge it does not have,
  and a console line that describes a page that is not on screen is the same
  fault round 5's finding 3 was about, in the other direction.
- **Ranked second** because a user reaches it only when the key changes while
  `/` is mounted, which needs a second tab or window (the settings panel lives
  on `/settings`, so toggling there and navigating home remounts and is clean),
  but when they do reach it the page stays wrong until they navigate, and
  nothing on screen explains it. Rounds 2 to 5 could not exercise this at all
  because their seeds locked the key on `Storage.prototype`; the default makes
  it testable, and this is the first round that tested it.

### 3.3. The canvas steps a performer's stat strip down one ladder rung where the theme does not, on 2 of 12 cards, putting their caption row 5.69px below the theme's. (build)

1440 by 1520, dark, reduced motion, three matched pairs.

- **What happened.** p1762 and p1765 carry a `--pc-badge-scale` of 1 on the
  theme's card, a 47.83 strip whose top is 363.19 and a badge row at 348.48. The
  canvas steps them to 0.85, giving a strip top of 368.88 and a caption row of
  **354.17**, out by **5.69**. Both read the same in all three runs. Every other
  shared id agrees: 10 of 12 at 1440 and 6 of 6 at 390.
- Ascension badged neither on this page in any of nine runs, so no read-out is
  actually misplaced by this alone here. It is the other half of finding 1's
  12.29 on p43, and it is exactly the residue grid-ship recorded as open
  ("the fit ladder disagrees on 3 of 20 cards", cause: a 2D canvas `measureText`
  against the browser's own text layout over four pills).
- **What should happen.** The text-measurement parity pass grid-ship asked for,
  in `grid/src/plate.ts`. Not this bundle's file, and not a constant.
- **Rule.** The parity contract this surface is built on, which holds to a
  hundredth of a pixel everywhere else.
- **Ranked third** because it needs Ascension to badge one of the affected cards
  before anyone sees it, and because what is wrong is a few pixels on a small
  number inside the card either way.

### 3.4. The drawn country caption on a performer with nothing in the stat strip sits 4.63px above the theme's, and one of the four cards on the user's own first performer row is such a card. (build)

1440 by 1700, dark, reduced motion, performer 1763 (Carlee Sky), two runs on
each build.

- **What happened.** The theme's chin on 1763 is `[1, 392.55, 278, 26.86]` with
  two children, the title link and `.stash-perf-country` at
  **`[8.69, 400.94, 68.02, 10.08]`**, so the caption's bottom edge is at 411.02,
  which is `STRIP_BOTTOM` (9.39) above the card's bottom: with no strip to sit
  above, the bottom-anchored chin gives the caption the strip's own place. The
  canvas's shim is `[8.69, 396.31, 262.61, 11.19]`, **4.63px higher on the top
  edge and 3.52 higher on the bottom**, because `plate.ts` leaves
  `stripTop = h - STRIP_BOTTOM` when `drawPills` is never called and then still
  subtracts a full `COUNTRY_BOTTOM_GAP` from it, so the caption sits a gap above
  where the strip would have been with an empty band beneath it.
  `shots/sparse-canvas.png` beside `shots/sparse-theme.png` is the pair and the
  difference is visible in them.
- Ascension would follow it: `badgeRowFor` returns the country hit whenever
  there is one, so a badge on this card lands at 396.31 against the theme's
  399.82. `grid.ts`'s exported version computes 399.82 exactly, but only for a
  chin with **nothing** in it; a chin with a country and no strip takes the
  country branch in both copies, so the export does not reach this case and
  `plate.ts` is where it lives. That makes it the performer grid's too.
- **How often.** 156 of 1,266 performers have no scenes and the stripless case
  needs no rating, no birthdate, no o-count and no scenes together; one of the
  four cards visible on the user's own "Recently added performers" row at 1440
  is one today, and that row is the place such performers appear by definition.
- **What should happen.** The stripless branch in `plate.ts` gives the caption
  the strip's own place, the way grid-ship's own measurement of the empty chin
  already concluded for the read-out's row: the caption's bottom edge lands
  `STRIP_BOTTOM` above the card's bottom rather than a chin gap above where the
  strip would have been.
- **Rule.** The parity contract, and 6.22 rule 1: an empty slot carries
  information, and the information here is "this performer has nothing to show
  yet", which the theme says by closing the gap and the canvas says by leaving
  one.
- **Ranked fourth** because it is 4.6px on a caption that is legible and
  correctly placed inside the card either way, and because only a reader
  comparing the two pages would see it.

---

## 4. What passed, so the fix lane need not re-verify it

**Determinism, the eleven-row page, fifteen cold loads at 1440 by 1520.** Every
structural invariant constant over all fifteen: **11 rows, 8 canvases on
document rows 0 to 7, fallbacks 8, 9 and 10, 11 log lines reading `0` to `10` in
document order with 0 duplicates and 0 rows whose line contradicts the document,
32 hit anchors, 16 hosts, 16 flip controls, 16 favourites,
`{budget: 8, share: 8, foreign: 0, contentRows: 11, drawableRows: 11,
contentAnswered: true}`, 0 `not drawn yet` lines, 0 PixiJS warnings, 0
`could not take a WebGL context`, 0 uncaught errors, 1 `console.error` (the
rig's), 2 swallowed writes, 0 horizontal overflow**, rows
282.80 / 509.80 / 509.80 / 282.80 / 509.80 / 509.80 / 282.80 / 282.80 / 509.80 /
276.67 / 500. Nodes 18,801 to 21,280, which is three of Stash's own carousels
holding randomly ordered content.

**Determinism, the real three-row page.** 3 rows, 3 canvases on 0, 1 and 2, 24
hit anchors, 16 hosts, 16 favourites, 16 flip controls, 3 strips, 3 log lines in
order, rows 282.80 / 509.80 / 509.80, signature
`tR--s-------------|t|rating,age,o,scenes`, star precision `tenth`, 0 errors, 0
overflow, 2 swallowed writes, on every run in this report. Nodes 760 to 797,
which is the third row's unstable sort.

**The first load a stranger sees, sampled every 50ms from the first script.**

| | the owned page | the theme's |
|---|---|---|
| `refract-owned-front` on the body | **492 ms** | never |
| first canvas and first 8 hit rects | **633 ms** | first DOM performer cards at 913 ms |
| 3 canvases and 24 hits | **1,722 ms** | 75 scene and 195 performer cards at 2,015 ms |
| the theme's DOM cards at any sample | **0 of 109** | 270 |

**There is no flash**: not one of the owned load's 109 samples holds a DOM scene
or performer card. The theme's own load managed 29 samples in the same window
against the owned page's 109, which is the cost from the sampler's side.

**Resize, both directions, six walks, zero error events.** In the N1 follow-up
row above.

**Modes.** Light hands the whole page back (0 canvases, class never applied, 75
and 195 DOM cards, log `falling back to the theme front page: light mode`, 0
errors, 0 overflow). Lite draws, signature `tRl-s-------------|t|...`, body
carries `refract-lite` beside `refract-owned-front`, 3 canvases, 24 hits, **0
elements with a computed `backdrop-filter`**, 0 errors. Reduced motion draws and
the card back swaps without a turn. Reduced transparency draws unchanged (F12)
with 0 blurred DOM elements.

**An explicit "1" behaves exactly like unset**: `ls` reads "1", 3 canvases, 24
hits, 16 hosts, 16 flips, 16 favourites, rows 282.80 / 509.80 / 509.80, 3 lines
in order, 0 not-drawn lines, 0 overflow, 0 errors, 773 nodes.

**Route lifetime, five navigations out and back.** `/scenes`, `/performers`,
`/scenes`, `/studios`, `/performers`, each followed by `history.back()`: every
return reads **3 canvases, 24 hits, 16 hosts, 3 strips, 0 orphaned
`.refract-front-hit` and 0 orphaned canvases**, 18 row lines over 6 mounts which
is exactly 3 per mount, 0 uncaught errors, nodes 795 to 823. Two owned surfaces
were live at once on two of those legs: `/performers` reported 25 canvas hosts
of its own with the WebGL performer grid on by default, and coming home was
clean both times.

**Every control reaches Stash's own destination, and the same one on both
builds.** Real pointer, real click, one run per control per build: card body
`/scenes/199138?qsort=date&qfp=1&continue=true`; studio
`/studios/182/scenes?sortby=date`; avatar `/performers/702/scenes?sortby=date`;
tag pill `/scenes/199138`; the scrubber strip
`/scenes/199138?qsort=date&qfp=1&continue=true&t=754.954`, **the same string to
the microsecond on both builds**. The favourite button flips both ways
(`Add Amber Loveee to favourites` / `aria-pressed` false, then
`Remove Amber Loveee from favourites` / true, then back to false) in a 50 by 50
box, and its mutation was swallowed by the guard.

**The drag gesture, both builds, both directions, both widths, and the click
threshold.** Real pointer press, move and release.

| gesture | the canvas | the theme's carousel |
|---|---|---|
| 1440 scene row, 360 right | head **199307** | 199307, slide index 24 |
| 1440 scene row, 360 left | head **199273** | 199273, slide index 3 |
| 1440, 20px | **opens `/scenes/199318?qsort=date&qfp=1&continue=true`** | the same |
| 1440, 30px | **moves three cards, no navigation** | the same |
| 390 performer row, 360 forward | performer **1765** | 1765 |
| 390 performer row, 360 back | performer **1739** | 1739 |

`data-refract-drag` reads null on all three owned lists and "1" on all three of
the theme's, so the drag-ownership selector still holds.

**Keyboard.** The house ring `rgb(192, 132, 252) solid 2px` at 2px offset with
`:focus-visible` matching on all six control types (card rect, studio, avatar,
tag pill, favourite, flip). **Seventy real Tab presses walk the page in visual
order and land on zero zero-size stops**: the navbar, then each scene card's
heart, card rect, studio, every avatar and tag pill in turn, the two arrows,
then each performer card's rect, favourite and flip. The 23 zero-size tabbable
nodes a naive selector counts appear nowhere in the trail. The four out-of-order
stops at the end of row 0 are the Advanced Rating plugin's own buttons on
clipped cards, which front-adopt records.

**Accessible names, read from Chrome's own tree: zero empty.** Tag badges
`"Tags of Service Cums First: Part 1, 31."`, `"Tags of In Awe Of Its Size, 15."`,
`"Tags of Room Service, 35."`, `"Tags of We'll Help You Get Off if You Stop
Watching Porn! Deal?, 63."` and so on, role `link`, focusable, counts
31/15/35/63/89/2/56/10 matching the theme's inline chip counts card for card.
Sixteen favourites `Add X to favourites` / `Remove X from favourites` with
`pressed` false and true correctly split, sixteen flip controls `Flip card`.

**Advanced Rating's heart.** Card-local **(285, 7), 28 by 28** on both builds on
the first scene card at 1440, and at (316, 178) absolutely on both.

**The performer card, pixel against pixel, at the width the fix changed.**
`shots/pcard-canvas.png` and `shots/pcard-theme.png`, the same performer at 390
under reduced motion, 224 by 339 each: the same name band with the same gender
glyph, the same country caption, the same four pills with the same ellipsised
labels, the same arrow tab. The two are the same card.

**The cost.** 611 nodes at 390 against the theme's 27,650 at 1440 and 15,182 at
390; 0 `<video>` elements against 75; 0 tag anchors at rest against 2,406.

**The switch's own list.** `not drawn yet` printed **zero times** in every run
in this report. The mount log on a three-row page is seven lines: two
registrations, `drawing the owned front page`, the card signature, and one line
per row. **No `[refract-fs]` line appeared on any run**, which closes the
ledger's dev-plugin row.

---

## 5. For the ledger

1. **The "Home page" row about `__refractFrontGates().config.ascension` is
   stale and can be closed.** grid-ship removed the field; `'ascension' in
   config` reads false on all fifteen eleven-row cold loads and on every other
   run in this report, and the 23 remaining keys are listed in section 2.
2. **The `[refract-fs] registered on FrontPage` row's condition is now met and
   it can be closed.** No plugin folder under `C:\Users\ethork\.stash\plugins\`
   contains the string `refract-fs`; `refract-zzz-fship-dev` is gone, and every
   run in this report logged only the `[refract-front]` pair.
3. **`pages-front` carries a copy of four exported symbols and the copy is now
   provably behind.** The existing row says "Open on `pages-front/`"; what is
   new is the cost, measured on this surface: 6.57px on 27 per cent of the
   library's performers (finding 1), 3.51px on the nothing-drawn branch, and a
   `CHIN_GAP` that is 2.8 against the export's 3.5. The row should carry the
   numbers so the next lane does not have to re-derive them.
4. **`prefers-reduced-transparency` on the home page should be narrowed to the
   canvas's own pixels.** The DOM half is closed by polish-ship-2: elements with
   a computed `backdrop-filter` go 10 to 0 under the mode on this route. What
   remains is that the canvas bakes its translucency into pixels and reads
   identically to a plain dark run.
5. **A stripless chin that still has a country is a case `plate.ts` places 4.63px
   high, and it is not the case grid-ship fixed.** Finding 4. It belongs to
   `grid/src/plate.ts` and therefore to the performer grid as well as the home
   rows.
6. **The plate's new strip arithmetic moved the majority badge row by 0.03px,
   from 354.20 to 354.17.** Round 5 read 0.00 in the majority case and I read
   0.03. It is inside any bar anyone has set and it is recorded so the next
   reviewer does not read it as a new divergence.
7. **The round-4 and round-5 harness asks are still outstanding, sixth and
   seventh round.** `PROBE_MODS` and `PROBE_TARGETS` do not appear in
   `tools/measure/probe.js` at all, so a ctrl-click is still an ordinary click;
   `PROBE_ACTIONS`' `scroll` step still dispatches `Input.dispatchMouseEvent`
   with `type: mouseWheel` rather than `Input.synthesizeScrollGesture`; and
   `PROBE_MEDIA` is still applied after both the settle and `PROBE_RESIZE`, so a
   reduced-motion resize walk resizes at default motion unless the resizes are
   moved into `PROBE_ACTIONS`, which is what this round did.
8. **`stamped.sh` puts `probe.js`'s stderr on its own stdout, and on this
   surface that always includes a WARN.** `PROBE_WAIT` defaults to
   `.refract-ph`, which the owned front page never renders, so `probe.js`
   correctly warns on stderr; `stamped.sh` redirects with `2>&1` and echoes the
   result, so the warning lands in the JSON a caller is about to parse. Four of
   my runs died on it before I filtered. front-ship's note 7 records the
   warning; the stream it arrives on is the part that costs a run.
9. **`stamped.sh` reads `entity/pre-light.js` out of its own directory**, still
   true, and copying `tools/measure/entity/` beside the two files is still the
   whole remedy. Round 5's note held.
10. **The deploy moved during this review and the ledger line was written
    correctly.** `DEPLOYED_FROM.txt` gained `FULL TREE f94b3a1 ... 14:16` while
    the preamble named e2e9c0a; only `css/01_tokens.css` differs between them
    among deployed files. The protocol worked; the note is for the next
    reviewer, whose preamble fingerprint may likewise be one deploy behind.

---

## 6. What I could not exercise

- **A touchscreen.** No touch events were dispatched, so the phone findings are
  geometry and the drag results are mouse-only mechanisms.
- **Seven of the eight accents.** Only `refract-purple` is configured on this
  instance, so every ring and rim reading is one hue's.
- **The canvas's own colour in light mode**, because the page refuses there by
  design.
- **The wheel**, for the harness reason in ledger note 7.
- **A real nine-or-more-row front page.** Every mixed-kind and eleven-row
  reading is the read-only response rewrite rounds 1 to 5 used, with round 5's
  own caveat, which showed in the same place: `|f|` on 11 of 15 cold loads.
- **An empty row of a DRAWN kind alongside a full one**, because the two rows of
  one kind share one query name.
- **The o-count mark on a scene card**, for the sixth round running: no scene in
  row 0 has an o count.
- **A badged card of the 47.83 shape on the canvas where the theme disagrees
  about the ladder.** p1762 and p1765 are the two cards the builds disagree
  about and Ascension badged neither in nine runs, so finding 3's 5.69 is
  measured on the caption row rather than on a placed badge. p43 is the one card
  where it and finding 1 were both measured on a real badge, and it appeared on
  the canvas in one run of seven because it sits in the randomly sorted saved
  filter.
- **A badged card with nothing in its stat strip.** Performer 1763 is stripless
  on the home page in every run and Ascension badged it in none, so finding 4's
  3.51 is the row a badge would ride rather than a badge.
- **The settings toggle itself.** Finding 2 was reached by writing the key
  directly, which is what a second tab does; I did not drive the switch in
  Settings, which is the settings lane's surface.
- **Ascension on a heavy page.** On the eleven-row fixture the plugin badges the
  canvas's cards and none of Stash's, so every badge comparison in this report
  was taken on the real three-row page and matched by performer id across runs.
- **The shared plate on the WebGL performer grid**, where findings 3 and 4 also
  live.
