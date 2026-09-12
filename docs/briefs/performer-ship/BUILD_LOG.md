# Owned performer page: the ship lane

The lane that answers `docs/briefs/review6-performer/REVIEW.md` N1, N2 and N3.
N1 and N2 are the two findings the review says hold the switch back from being
the default; N3 is a handler scope plus two documents that say the opposite of
what the build did.

Worktree `Projects\stash-refract-perfship`, branch `performer-ship`, off
`entity-pages` at `026d876`. Bundle `pages/` only. Nothing here touches
`entity-pages`, `main`, `css/`, `refract.js` or
`C:\Users\ethork\.stash\plugins\refract\`.

N4 (the flip tab's glyph in light mode) is not this lane's: the review files it
against the 1.24 page as well, so it is a theme fix and wants the `refract.js`
and `css/` owner.

---

## The rig

| Fact | Value |
|---|---|
| Stash | v0.31.1 on :9999, read through the auth proxy on :9998, the user's REAL database |
| Probe port | 9250, own copies of `probe.js` and `stamped.sh` with 9223 changed to 9250 and nothing else (verified by substituting the port back and diffing against the originals: both identical), plus a copy of `tools/measure/entity/` so `stamped.sh` finds `pre-light.js` |
| `PROBE_LANE` | `performer-ship` |
| Theme build fingerprint | `a52bc6fe1390` on every run in this log, so `refract.js` and `css/*` never changed under a measurement |
| Prescripts | `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear`, then `pre-solo`. The switch defaults on, so the primary runs carry no seed, which is the stranger's first load |
| Dev plugins | `refract-zz-perfship-dev` (JS) and `aa-perfship-css-dev` (CSS), both removed at the end of the lane |
| Theme deploy dir | never written |
| `tools/` | a junction into the main tree, and `CLAUDE.md` a hard link, both made before the first commit |

**Two dev plugins, because this lane changes both halves of the bundle.** The
theme already ships `pages/dist/*` (the deployed copies hash `22dabe778f8a` and
`4a3274abb4aa` with carriage returns stripped, which is byte for byte what this
branch's base committed). So the JS dev plugin's id sorts AFTER `refract`
(Stash serves plugin scripts in descending id order, so `refract-zz-perfship-dev`
loads first and its `patch.instead` is `fns[0]`, which wins a
first-registered-wins chain) and the CSS dev plugin's id sorts BEFORE it
(`aa-perfship-css-dev` loads last and wins ties against the theme's older copy
of this sheet). Every declaration this lane adds is new, and the one rule it
changes it changes by addition, so a tie-win serves it correctly; nothing here
deletes a declaration, which is the one thing a CSS dev plugin cannot show. A
lone CSS dev plugin carrying only this sheet is right here rather than the whole
tail: the eight sheets after it in `refract.yml` belong to other live lanes and
none of them names a `.refract-pr-*` selector (checked: zero matches for
`refract-pr-return` or `refract-pr-card` in all eight).

**`pre-solo.js` says which world it measured, and names it.** It drops every
`PerformerPage` registration after the first, so `next` is Stash's own component
rather than the theme's older copy of this bundle, and it records the call stack
of the registration it kept as well as of each one it dropped, because with
several lanes in one bundle "keep the first" is a guess about plugin ids. Every
run in this log reported `dropped: 1` with the kept registration's stack naming
`plugin/refract-zz-perfship-dev/javascript` and the dropped one's naming
`plugin/refract/javascript`. One other lane's dev plugin was present throughout
(`refract-zzzz-eg2-dev`); it registers no `PerformerPage`, and `dropped` never
moved off 1.

**Real input.** Every click is a real `Input.dispatchMouseEvent` press and
release through the shared probe's `PROBE_ACTIONS` `click` or `clickSel` step,
every key a real `Input.dispatchKeyEvent` through `PROBE_KEYS`, every resize an
`Emulation.setDeviceMetricsOverride` through `PROBE_RESIZE` or a `resize` step.
No private probe step was written. The hand-over round trip needs two clicks and
the shared probe's `clickSel` gives both, so both ends of every round trip below
are real pointer events.

**Nothing was written.** Every run carried `pre-guard.js`. The only swallowed
operation on any run that touched no destructive control is stash-tv's
`ConfigurePlugin`, which the ledger already records ("swallowed: 1" throughout).

**The theme deploy changed under this lane once, and it changed nothing this
lane measured.** `DEPLOYED_FROM.txt` records a full-tree deploy of `a61dd15` at
16:23 ("v1.25.0 candidate, round-6 fixes; performer lane pending"), between the
base readings and the fixed ones. The harness fingerprint of `refract.js` plus
every `css/*.css` read `a52bc6fe1390` before that deploy and after it, and every
run in this log printed that same value, so no measurement here straddles two
theme builds. The deployed `pages/dist/refract-pages.js` and
`refract-pages.css` also still hash `22dabe778f8a` and `4a3274abb4aa`, which is
this branch's base, so the copies the dev plugins overrode never moved either.

---

## N1. The way back was covered by the header photograph it sits over

**Commit `3cd97c2`.** `pages/src/styles/pages.css`.

### What was wrong

`.refract-pr-return`'s own comment said it is "rendered above Stash's own page"
and the rule was `padding: 0.5rem 27px 0` and nothing else: `position: static`,
`z-index: auto`, which is above nothing. During a hand-over the theme
re-patches Stash's header, and on a performer whose patched header does not
take `refract-ph-hang` the tier ladder lifts that header to z 60 for a
legendary card (`03_cards.css:824`), carrying its photo stage over the control.

Measured on the branch base, 257 at 1600 dark, a real click on More actions and
then a 420-point grid across the whole face of the control (a 1px pitch along
its width at its top, middle and bottom rows):

| | base | fixed |
|---|---|---|
| the control's box | `[39, 94.3, 140.3, 21.9]` | **`[39, 94.3, 140.3, 21.9]`** |
| points that reach the control, of 420 | **148** | **420** |
| the review's own measure, 71 points at mid-height | **7** | **71** |
| what took the other points | `DIV.refract-pp-front` 250, `DIV.detail-container [z 1]` 14, the bar's own corner 8 | none |
| `elementsFromPoint` at the centre, first entry | `DIV.refract-pp-front` | **`BUTTON.refract-pr-more [z 90]`** |
| a real click at the centre | `owned: false`, `.refract-pr-return` still 1, **`.Lightbox` 1** | **`owned: true`, return control 0, `.Lightbox` 0** |

`shots/n1-hitmap-base.png` and `shots/n1-hitmap-fixed.png` are the same grid
painted onto the page: green where the point reaches the control, red where it
does not.

### What was built

Two rules, both additive.

The control takes a stacking position of its own, `position: relative` with
`z-index: 90`, which is the foot of the floating-chrome band in DESIGN_SYSTEM
3.8 and out of reach of the tier ladder's fixed 20 to 70. The CONTROL is lifted
and not the bar around it: the bar is 1576px wide at 1600 and lifting that would
make a full-width strip of Stash's own header inert for the sake of a 140px
button. The tie with the sticky list toolbar (`04_filters.css:719`, also 90) is
wanted rather than tolerated: the toolbar comes later in the document, so it
still passes over this control as the page scrolls.

The 44px floor arrives as a band, not a box, because this is a text control and
growing its box would turn a 140 x 22 label into a 140 x 44 hover plate. A
pseudo-element carries the hit and the ink stays where it is, which is the
device the Stash ID pill and the tag chips already use on this page
(`responsive.css`). It grows UPWARD, into the page's own gutter, because the
room below the control belongs to Stash's header photograph and that picture is
a target too. Measured band: `[39, 72.2, 140.3, 44]` against a control at
`[39, 94.3, 140.3, 21.9]`, and 213 of 213 points across the band reach the
control. At 600 and under the control already takes the floor as a box
(`responsive.css:173`) and the band lies exactly on it.

### Every width and both modes, 257 (the performer whose header does not hang)

| | 1600 dark | 1600 light | 1440 dark | 1440 light | 1366 dark | 1366 light |
|---|---|---|---|---|---|---|
| control box | `[39, 94.3, 140.3, 21.9]` | same | same | same | same | same |
| band box | `[39, 72.2, 140.3, 44]` | same | same | same | same | same |
| grid points reached | **420 / 420** | 420 / 420 | 420 / 420 | 420 / 420 | 420 / 420 | 420 / 420 |
| 71-point row | **71 / 71** | 71 / 71 | 71 / 71 | 71 / 71 | 71 / 71 | 71 / 71 |
| band points reached | **213 / 213** | 213 / 213 | 213 / 213 | 213 / 213 | 213 / 213 | 213 / 213 |
| blockers | none | none | none | none | none | none |
| a real click at the centre | returns, `.Lightbox` 0 | returns, 0 | returns, 0 | returns, 0 | returns, 0 | returns, 0 |
| errors | 0 | 0 | 0 | 0 | 0 | 0 |

Every return reads `owned: true`, zero `.refract-pr-return` left behind, zero
`.detail-header`, `#perf-rating-trigger` 1, and the band back at
`[27, 76.8, 1546, 1002.6]` at 1600, which is the cold load's box to the decimal.

### And nothing moved on a performer whose header does hang

265 takes `refract-ph-hang` and was already 71 of 71 on the review's measure, so
this is the control for the change.

| 265 | base | fixed |
|---|---|---|
| control box, all three widths, both modes | `[39, 94.3, 140.3, 21.9]` | **identical** |
| the bar's box at 1600 | `[12, 83.8, 1576, 32.4]` | **identical** |
| `.detail-header-image` at 1600 | `[58.5, 155.2, 340, 510]` | **identical** |
| 71-point row | 71 / 71 | 71 / 71 |
| 420-point grid | **272 / 420** | **420 / 420** |
| hand-back after a real centre click | `owned: true`, band `[27, 76.8, 1546, 636.3]`, 498 nodes | **identical** |

The grid number is the one thing the fix changed here, and it is a finding the
review's single mid-height row could not see: on a hang performer the control's
BOTTOM row was covered too, by `.detail-container` at z 1, 140 points of it. So
the control was partly unreachable on every performer and wholly unreachable on
the ones with a lifted header. The 8 remaining points on the base reading are
the bar's own rounded corner, which is the button's `border-radius` doing what
it does to hit testing; the band covers them now.

---

## N2. A width reached by widening the window was not the width loaded cold

**Commit `29fa073`.** `pages/src/performer/PageCard.tsx`,
`pages/src/performer/AliasChips.tsx`.

### Two causes, both the same shape

The shape is a measurement taken once at one width and never revisited. The
review's 120px was the card; a residual 20px on one entity was the alias run,
and both had to go for the two directions to land on the cold numbers.

**The card, 120px.** Stash's `GridCard` applies the width it is handed only when
`ScreenUtils.isMobile()` is false, and that is
`matchMedia("only screen and (max-width: 576px)")` read at RENDER time
(`ui/v2.5/src/utils/screen.ts` and `GridCard.tsx:237` on v0.31.1). Nothing in
Stash re-renders a card when the viewport crosses it. So at 390 the card carried
no inline width and the theme's phone rule filled the 200px slot; on the way up
to 600 the query stopped matching, no render followed, the mobile branch's empty
`style` stayed, and the card fell back to its stock 280 inside a 200 slot. The
diagnostic that settled it was the inline attribute: at 390 it read nothing, at
600 arriving from 390 it still read nothing, and cold at 600 it read
`width: 200px`.

The page owns when that card renders, so `PageCard` now subscribes to the query
the card samples and hands the width across the same boundary Stash honours it
on. Below the breakpoint the card sizes itself, which is what Stash means by
ignoring the number.

**The alias run, 20px on 265.** The disclosure that un-clips the alias row
stands in that row, so showing it takes width off the list it measures. On 265
at 600 the run needs 473px and the row offers 511, so cold it fits on one line
and no control is drawn; arriving from 390 the control was already up, the list
got 511 less the control's 69 and a gap, the run still wrapped, and the control
kept itself alive. Measured, cold against widened: `.refract-pr-alias` 511 x 24
with no disclosure, against 511 x 44 with `BUTTON.refract-pr-alias-more` 69 x 44
in it.

The measure is now the run's own single-line width (the sum of the chips' boxes
plus the gaps, which is honest because a chip does not shrink: `white-space:
nowrap` and a flex item's default `min-width: auto`) against the row's content
width, and the disclosure can move neither. The observed box moved from the list
to the row for the same reason.

### The sweep, all six entities, both directions

One document per entity: 390, up through 600, 807, 968, 1440, 1600, and back
down through 1440, 968, 807, 600, 390, with a 1.6s settle at each stop. Real
viewport changes through the shared probe's `resize` step.

Card box in its slot at the two widths the finding names:

| | base up to 600 | base up to 807 | fixed up to 600 | fixed up to 807 | cold 600 | cold 807 |
|---|---|---|---|---|---|---|
| 257 | 290 x 434 in 200 x 419 | 291 x 436 in 200 x 419 | **205 x 307 in 200 x 299** | **205 x 307 in 200 x 299** | 205 x 307 in 200 x 299 | 205 x 307 in 200 x 299 |
| 265 | 280 x 419 in 200 x 419 | 280 x 419 in 200 x 419 | **200 x 299 in 200 x 299** | **200 x 299** | 200 x 299 | 200 x 299 |
| 513 | 280 x 419 | 280 x 419 | **200 x 299** | **200 x 299** | 200 x 299 | 200 x 299 |
| 775 | 280 x 419 | 240 x 359 | **200 x 299** | **240 x 359** | 200 x 299 | 240 x 359 |
| 970 | 280 x 419 | 280 x 419 | **200 x 299** | **200 x 299** | 200 x 299 | 200 x 299 |
| 1358 | 280 x 419 | 280 x 419 | **200 x 299** | **200 x 299** | 200 x 299 | 200 x 299 |

257's card is about 5px wider than its slot at every width in every build,
before and after; that is the theme's own resting card scale, and the SLOT is
the number that moved.

Band height, which is what the user sees as the page shifting down:

| | base up / down at 600 | fixed up / down at 600 | cold 600 | base up / down at 807 | fixed up / down at 807 | cold 807 |
|---|---|---|---|---|---|---|
| 257 | 2025.2 / 1905.2 | **1905.2 / 1905.2** | 1905.2 | 1604.8 / 1604.8 | 1604.8 / 1604.8 | 1604.8 |
| 265 | 1521.0 / 1381.0 | **1381.0 / 1381.0** | 1381.0 | 1100.6 / 1080.6 | **1080.6 / 1080.6** | 1080.6 |
| 513 | 818.7 / 698.7 | **698.7 / 698.7** | 698.7 | 453.3 / 398.3 | **398.3 / 398.3** | 398.3 |
| 775 | 809.6 / 689.6 | **689.6 / 689.6** | 689.6 | 393.3 / 393.3 | 393.3 / 393.3 | 393.3 |
| 970 | 1058.1 / 938.1 | **938.1 / 938.1** | 938.1 | 637.7 / 637.7 | **637.7 / 637.7** | 637.7 |
| 1358 | 1187.8 / 1067.8 | **1067.8 / 1067.8** | 1067.8 | 767.4 / 767.4 | **767.4 / 767.4** | 767.4 |

Every one of the eleven stops in the fixed sweep reads the same in both
directions on all six entities, and every one matches the cold load at that
width. The one residual is 0.5px: 265 at 1600 reads 636.3 arriving from below
and 636.8 arriving from above, against a cold 636.3. That is inside the gate's
2px and is recorded rather than chased.

No horizontal overflow at any of the 66 stops, zero errors at any of them,
`dropped: 1` at every one.

`shots/n2-card-in-slot-base.png` and `shots/n2-card-in-slot-fixed.png`: 265 at
600 reached by widening from 390, the slot outlined dashed red and Stash's card
outlined green. Base 200 x 419 slot with a 280 x 419 card in it; fixed
200 x 299 with 200 x 299.

---

## N3. Enter on the card's own link navigates again

**Commit `8bff7d5`.** `pages/src/performer/PageCard.tsx`,
`docs/briefs/performer-inventory/BUILD_LOG.md`,
`docs/briefs/owned-pages/PERFORMER_ROUTE_MAP.md`.

The capture handler took the click whenever `t.closest(".thumbnail-section")`
was truthy. Stash's `GridCard` wraps the image in the card's own self-link
(`GridCard.tsx:256-268`), so the chain from the picture reads `IMG`, the anchor,
`DIV.thumbnail-section.processed`, the card: a keyboard `Enter` on that anchor
synthesises a click whose target is the ANCHOR, which is inside the section, and
the handler took it. The test is now the picture itself: the target must be the
section or an image inside it.

257 at 1600 dark, the anchor focused and a real `Enter`, from the galleries tab
so a navigation is visible:

| | base | fixed |
|---|---|---|
| `.Lightbox` after the key | **1** (16 `[class*=Lightbox]`) | **0** (0) |
| route after the key | `/performers/257/galleries`, unchanged | **`/performers/257/scenes`** |
| the click the document saw | `BUTTON prevented=false`, the forwarded lightbox button, because our handler had stopped the anchor's own click | **`A prevented=true href=/performers/257`**, which is React Router's own `Link` taking the navigation |
| the first tab stop in the card | `A` to `/performers/257` | `A` to `/performers/257` |

And the pointer still opens the lightbox. A real click at the picture's centre
(229, 373): `.Lightbox` **1**, 16 `[class*=Lightbox]`, the master image
`/performer/257/image?t=1786727552` at natural **1600 x 1480**, route unchanged,
and a real `Escape` closes it (0 and 0) with `owned` still true and zero errors.

Both documents were corrected rather than left: the inventory build log's
sentence "Enter on it still navigates" now records that it did not on the build
that shipped and what fixed it, and the route map's `PerformerHeaderImage` row
says the handler tests the picture and why.

---

## The gate

257 and 265 at 1600 dark, five cold loads each, then five More actions round
trips driven from the page with real clicks at both ends.

| | 257, five cold loads | 257, five round trips | 265, five cold loads | 265, five round trips |
|---|---|---|---|---|
| nodes under `#performer-page` | 1107 x 5 | **1107 x 5** | 498 x 5 | **498 x 5** |
| nodes in the band | 423 x 5 | 423 x 5 | 299 x 5 | 299 x 5 |
| band box | `[27, 76.8, 1546, 1002.6]` x 5 | same | `[27, 76.8, 1546, 636.3]` x 5 | same |
| card box | `[58.5, 122.8, 340, 509]` x 5 | same | same | same |
| head box | `[425.5, 76.8, 1131, 983]` x 5 | same | `[425.5, 76.8, 1131, 616.8]` x 5 | same |
| band / host / stage | 1 / 1 / 1 | 1 / 1 / 1 each trip | 1 / 1 / 1 | 1 / 1 / 1 each trip |
| `.detail-header` / return control | 0 / 0 | 0 / 0 each trip | 0 / 0 | 0 / 0 each trip |
| `#perf-rating-trigger` | 1 | 1 each trip | 1 | 1 each trip |
| Ascension badge / performerSource | 1 / 1 | 1 / 1 each trip | 1 / 1 | 1 / 1 each trip |
| body children / tabs | 13 / 6 | 13 / 6 | 13 / 6 | 13 / 6 |
| errors | 0 | 0 | 0 | 0 |

Each hand-over inside those trips reads `owned: false`, band nodes **0**, one
`.detail-header`, one return control, `#perf-rating-trigger` 0, Ascension and
performerSource still 1, 13 body children: 1099 nodes on 257 and 482 on 265,
five times out of five each. So the standby stage still lifts the band clean out
of the document and puts it back whole.

The four behaviours the review passed, re-proved on this build:

| Proof | Reading |
|---|---|
| the photo flip | front `/performer/257/image?t=1786727552`, title "Show back photo"; a real click gives `/scene/61939/screenshot?t=1781947884` at natural 2560, title "Show front photo", class `refract-pr-card is-back has-photo-flip`; a second real click returns the portrait and the title. Tab box 374, 352, 28 x 41 |
| the lightbox | a real click at the picture's centre: 1 `.Lightbox`, 16 `[class*=Lightbox]`, `/performer/257/image?t=1786727552` at 1600 x 1480, route unchanged; a real `Escape` closes it, 0 and 0 |
| the focus trap | a real click on Delete opens the dialog with focus on `BUTTON.btn btn-secondary "Cancel"` inside a modal carrying `tabindex="-1"`; two real `Tab`s land on `BUTTON.btn btn-danger "Delete"`, still inside the modal. Zero errors, and the only swallowed operation is stash-tv's `ConfigurePlugin` |
| the hand-back | above, five trips on two entities, plus a real centre click on the return control at six width-and-mode combinations on 257 and at 1600 on 265 |

The sparse case and the other two surfaces, cold:

| | reading |
|---|---|
| 775 at 1600 dark (no picture) | 269 nodes, 106 in the band, band `[27, 76.8, 1546, 396.1]`, card `[58.5, 94.3, 240, 359]`, flip tab **0** and lightbox opener **0**, which is right: Stash answers its shared silhouette and the 1.24 page draws neither control either. Zero errors |
| 257 at 1600 light | band, card and head boxes identical to dark to the decimal, 423 band nodes, zero errors |
| 257 at 390 dark | band `[27, 12, 336, 2228]`, card `[95, 29.5, 200, 299]`, 423 band nodes, no horizontal overflow, zero errors |

**Nothing was written.** After the whole matrix, `{ configuration { ui } }` on
:9998 holds `refract` as an object of 52 subkeys with no `own*` or `webgl*`
among them, so there was nothing to remove. `findPerformer(id:257)` still reads
`August Ames`, `rating100: 95`, `favorite: true`, `updated_at
2026-08-14T18:12:32+01:00`; `findPerformer(id:265)` `hair_color: "Black"`,
`updated_at 2026-08-14T18:11:45+01:00`; `findPerformer(id:513)` `updated_at
2026-08-14T18:15:29+01:00`.

---

## What this lane did not do

- **N4, the flip tab's glyph in light mode.** The review measures it on the
  1.24 page as well, so the fix is in `css/` or `refract.js` and belongs to the
  theme's owner, not to this bundle.
- **The other four owned pages.** The N1 fault is general: any owned page whose
  return control sits over a header the tier ladder lifts has it, and the return
  bar is the same two rules in five stylesheets. The scene, studio, tag and
  group lanes should take the same pair, and that is a ledger row rather than
  four copies of this fix.
- **The card-width crossing on the other owned pages.** Every page that hands
  `cardWidth` to a Stash card across Stash's own 576px breakpoint has N2's
  first cause. The studio, tag and group pages each render a page card the same
  way.
- **The 0.5px on 265 at 1600.** Recorded above, inside the gate's tolerance,
  not chased.

## What the template got wrong for this page

- **A single row of sample points is not a hit test.** The review's 71 points
  across the control's mid-height read 71 of 71 on a performer whose header
  hangs, and a 420-point grid across the same control read 272: the bottom row
  was covered by `.detail-container` on every performer. A control's hit layer
  wants a grid, and the reading wants reporting as a fraction of the points
  sampled rather than as a pass.
- **A heredoc in this shell eats a backslash.** Two probe scripts written with
  a regex inside a JSON string arrived at the browser as a literal newline and
  as a bad escape, and both failed as harness errors rather than as findings.
  The way through is to build the JSON with a generator, or to write the
  expression without a regex.
