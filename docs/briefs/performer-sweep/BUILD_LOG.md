# performer-sweep

Lane `performer-sweep`, worktree `C:\Users\ethork\Projects\stash-refract-perfsweep`,
branch from `entity-pages` at 4d9cbae. Probe port 9240, `PROBE_LANE=perf-sweep`.

The report, in the author's words, looking at the owned performer page in a
narrow window: "tab bars still broken on a performer page in narrow view ... a
lot more to fix here, look performer details panel, everything breaks on
different view ports", with a screenshot of `/performers/46` at about 570.

Four faults were found and all four are fixed. Three are in shared theme CSS
and are present on the theme's own 1.24 page as well as the owned one; the
fourth is the owned bundle's. Nothing here is an owned-page regression against
1.24 except the tag chip box, which changes because the chip recipe now owns it.

## The rig

Probe 9240. `tools/measure/probe.js` and `stamped.sh` copied into
`...\scratchpad\ps\` with 9223 changed to 9240 and nothing else. Every run
carried `scratchpad\pre-all.js` (errors, console capture, write guard) plus a
locked seed writing `refract.ownPerformerPage` explicitly, `"1"` for the owned
page and `"0"` for the theme's; no run relied on a default. Auth proxy on :9998
was already up. Build fingerprint `6ce4436f2ffe` on every run in this log, so no
number here straddles two theme builds.

**Every measurement was taken with `PROBE_SCROLLBARS=1`**, for the reason
`performer-narrow-fixes` gives: the probe hides scrollbars by default, which
both hides the thing under test and returns the 15px the page's own vertical bar
takes out of the layout width.

**No dev plugin was created, and nothing was deployed.** Three of the five CSS
edits are NARROWINGS of rules the theme already ships (a `:not()` gains a
selector; a media block loses four rules), and a later-loading dev plugin cannot
undo a rule that is still in the cascade. So the fixes were measured by editing
the theme's own rules in place in `document.styleSheets` from a prescript
(`scratchpad\ps\pre-fix.js`), which preserves source order exactly. The
prescript reports every edit it makes, so a run whose selector matched nothing
reads as an error rather than silently as "before": every after-run printed
`exclusion 04+08: 5, 10 recipe: 2, 12 stats rule: 1, pages anchor rules: 3,
820 rules moved to coarse: 4`. After the lane, the shipped source was checked to
contain each of those selectors, and the built bundle to contain the coarse
block, the anchor rules and `row-gap: 20px`, with the plain 820 block carrying
no chip band.

One thing this rig does not have: `Stash serves a plugin's whole stylesheet
list as ONE document at /plugin/<id>/css`. There is no per-file sheet to
address from a probe, and `sh.href.split("/").pop()` reads `"css"` for every
theme rule. Rules have to be found by selector.

**Nothing was written.** After the whole matrix, `{ configuration { ui } }`
holds `refract` as 53 subkeys with no `own*` or `webgl*` among them and no such
key at the top level of `ui`. `findPerformer(id:46)` still reads
`Little Puck, rating100: 82, updated_at 2026-08-14T18:15:58+01:00`. Zero page
errors on all 60 runs; exactly one console error per load, Apollo complaining
that the guard swallowed stash-tv's `ConfigurePlugin`.

## Entity used

Performer 46, Little Puck: the one in the author's screenshot (scenes 456,
appears-with 11, galleries 0, images 0, groups 0, 22 tags of which 14 render as
chips). Six tabs: Stash's five plus the "Edit Tags" tab PerformerTagsOverhaul
injects into the same `.nav-tabs`, which is the tab cut to "Ed" in the shot.
Performer 257 was swept as well at 390, 570, 900 and 1440, because 46 has no
custom fields and 257 carries Ascension's.

## The findings table

Every width, switch on and off, cold load at each width (no resize path).

| # | W | Element | What | Cause | Status |
|---|---|---|---|---|---|
| F1 | 390 to 900, both switches | the list stats line | the count prints twice: "1-40 of 456456 scenes - 2D 16h 11m - 43.5 GiB" | `12_mobile.css`'s narrow caption rule restores `font-size: var(--fs-sm)` on the whole `.paginationIndex` span at (0,8,1), beating `04_filters.css:1604`'s `font-size: 0 !important` at (0,3,2) which exists to collapse Stash's native text behind refract.js's overlay | fixed, `12_mobile.css` |
| F2 | 390 to 807, switch on | the band's tag chips | row pitch 61 to 62 on a 26.6px chip, four to six rows where three fit | `pages/src/styles/responsive.css`'s `@media (max-width: 820px)` gives every chip a 44px `::after` hit band and lifts the row gap to 25px so two bands cannot overlap. It is a TOUCH target and the block asked only for a width, so a narrow desktop window paid for it | fixed, `responsive.css`, gated on `(pointer: coarse)` |
| F3 | every width, switch on | the band's tag chips | 26.6 tall on a 0.08 fill with Stash's own `margin: 5px`, beside 24px alias chips on `--fill-3`; the chip's anchor covered 57.6% of the pill with `cursor: pointer` while the pill read `cursor: auto` | the owned performer band was the one owned band NOT in `10_pills_badges.css`'s chip recipe, so `04_filters.css`'s detail-pill block and `08_misc_mid.css`'s blanket badge fill reached it, and the margin the recipe zeroes was never zeroed. This is the exact defect the tag, group and studio bands were fixed for | fixed, `10`, `04`, `08`, `pages/src/styles/cascade.css` |
| F4 | 390 to 620, both switches | the tab strip | a real wheel over the strip left `scrollLeft` at 0 and scrolled the PAGE by 300; landing on `/performers/46/appearswith` at 390 opened the strip at `scrollLeft 0` with the active tab off the right edge | `initTabScrollChevrons` in `refract.js` was route-gated to `/scenes/<id>` and `/galleries/<id>`, so the entity strips never got the wheel handler, and nothing revealed the active tab | fixed, `refract.js` |
| N1 | 390 to 620, both switches | the tab strip scrollbar | the 6px accent bar from 81c84d9 IS present and IS the affordance (`offsetHeight - clientHeight` is 8, of which 2 is the border), but at 570 the thumb is about 90% of the track and reads as an accent underline rather than a bar | the overflow is small: 554 of content in 501 of strip | not a fault; the ledger row `performer-narrow-fixes` raised is confirmed at 570 as well as 576, and left open |
| N2 | 901 and above, both switches | the list stats line | the whole caption is `display: none`, so the totals exist below 901 and vanish above it | `09_buttons.css` hides `data-pager-row="hide"`, and `04_filters.css` re-asserts it only under `body.stash-route-scenes` | ledgered, not this lane's |
| N3 | every width, switch on | "Show back photo" / "Flip card" | the box is 27 x 40, under the 44px floor | by design: the control carries a 44 x 44 `::after`. Measured, a +-21px grid around its centre returns the control at 180 of 225 points | not a fault |
| N4 | every width, switch off | the theme's own tag row | 22 `.tag-item` are in the DOM at 0 x 0 | by design: `08_misc_mid.css:8551` puts the theme's page tag run behind a "Tags" disclosure (`display: none` until `.is-open`). So the owned band's tag row has no like-for-like counterpart on the theme's page, and the recipe comparison is against the owned tag, group and studio bands instead | not a fault; it is why F3 could not be compared against 1.24 |
| N5 | 390 to 570, both switches | `.refract-pr-blur`, and the tabs past the right edge | their rects run past the viewport (blur to 631.5 at 570, the last tab to 578.1) | the blur is `inset: -60px` plus `scale(1.14)` by design and `.main.container-fluid` is `overflow-x: clip`; the tabs are inside the horizontal scroller | not a fault. `documentElement.scrollWidth - clientWidth` is **0 at all 14 widths in both switch states, before and after** |
| N6 | 900 and above, switch on | most band controls | under 44 x 44 | by design: the 44px floor is the `@media (max-width: 820px)` touch tier, and 44px is not a desktop floor (3.9 / 6.11) | not a fault |
| N7 | 1440, switch on | standing row and rating group | boxes intersect 189 x 24 | by design: above 900 the rating sits at the right end of the standing row's box, and the standing cells are on the left. No ink overlaps | not a fault |
| N8 | every width | the details plate, custom fields | plate `display: flex`, `gap: 1px`, 12 tiles at 2-up below 900, 3-up at 900, 5-up at 1350 and 1440, no ragged row, no escape. On 257 the custom-fields island is 51 nodes at an identical rect before and after at 390, 570, 900 and 1440, `overflow-x: visible`, zero children past its right edge | | no fault found |

The author's "performer details panel" and "everything breaks on different view
ports" resolve to F2 and F3 (the panel's tag row) and F1 (the line under the
toolbar). The plate itself measured clean at all 14 widths.

## The fixes

### F1. The count, once

`css/12_mobile.css`, one rule inside the existing `@media (max-width: 900px)`
list tier, straight after the caption rule it beats:

```
body.stash-liquid-glass:not(.stash-route-scenes) .pagination-index-container[data-pager-row="hide"] .filter-container.text-muted.paginationIndex.center-text.refract-scene-stats {
    font-size: 0 !important;
}
```

refract.js stamps `refract-scene-stats` on any `.paginationIndex` carrying a
`.scenes-stats` node and appends its own one-line `.refract-stats-overlay`;
04 collapses the native text with `font-size: 0 !important` so only the overlay
reads. The caption rule put a size back on the whole span. `!important` because
the declaration it beats has it; the selector carries the same four classes as
that rule plus `.refract-scene-stats`, so it wins at (0,9,1) rather than on
source order. `/scenes` is excluded by the same `:not(.stash-route-scenes)` the
block already carries, and 04 re-asserts that route's caption itself.

This is SHARED theme CSS and it fixes every list below 901 that carries a
scenes-stats node. Measured at 570, before / after, `font-size` on the span and
the rendered width of the caption:

| surface | before | after |
|---|---|---|
| owned performer 46 | 11.2px, 242.1 wide, "1-40 of 456456 scenes - 2D 16h 11m - 43.5 GiB" | 0px, 180.9 wide, "456 scenes - 2D 16h 11m - 43.5 GiB" |
| theme's performer 46 | 11.2px, 242.1 | 0px, 180.9 |
| studio 2359 | 11.2px, 260.4 | 0px, 190.1 |
| tag 350 | 11.2px, 268.1 | 0px, 196.8 |
| `/scenes` | 0px, 213.1 (already right) | 0px, 213.1, unchanged |

The overlay keeps `--fs-sm` (11.2px) from 04's own
`> .refract-stats-overlay` rule at every width, before and after.

### F3. The chip recipe takes the owned performer band

The owned tag, group and studio bands each joined `10_pills_badges.css`'s chip
recipe in turn, each with the same measured defect. The owned performer band was
the fourth and was not on the list. Four files, all of it the pattern those
three already set:

- `css/10_pills_badges.css`: `:where(.refract-pr-tag-list) .tag-item` joins the
  base `:is()` list and the `:hover` list. The list class rather than the page
  id, because the tab panels under the same `#performer-page` are full of other
  people's `.tag-item` and the list is the only run of chips the band owns.
- `css/04_filters.css` and `css/08_misc_mid.css`: `.refract-pr-tag-list *` joins
  the existing single `:not()` in each, which is what lets the recipe reach the
  chips at all. One `:not()` rather than a second, so the exclusion costs no
  weight; all four arguments are one class, so the selector's weight is
  unchanged.
- `pages/src/styles/cascade.css`: the anchor pays the recipe's 10px side
  padding and the pill takes `padding: 0; cursor: pointer`, verbatim from the
  owned group page, because Stash puts an `<a>` inside every `.tag-item`.

Measured on 46 at 1440, before / after:

| | before | after |
|---|---|---|
| chip box | 79.7 x 26.6 | 72 x 24 |
| padding | 2.464px 7.84px (04's) | 0 (the anchor's 0 10px) |
| margin | 5px (Stash's) | 0 (the recipe's) |
| line-height | 15.68px | 11.2px |
| fill | rgba(255,255,255,0.08) (08's blanket) | rgba(255,255,255,0.05) (`--fill-3`) |
| anchor coverage of the pill | 57.6% | 89.1%, which is the whole content box inside the 1px rim |
| pill cursor | auto | pointer |
| row pitch | 42 | 29 |

Contrast, sampled from rendered pixels rather than computed colours (the darkest
and lightest 2.5% inside the chip box on the 1440 shot): dark **10.91 -> 11.84**,
light **6.63 -> 6.64**. Both were above the 4.5 floor and stay above it.

### F2. The 44px chip band is for a finger

`pages/src/styles/responsive.css`. The `@media (max-width: 820px)` block keeps
the 44px `min-height` / `min-width` on the page's buttons; the two row-gap
overrides and the `::after` hit bands move to
`@media (max-width: 820px) and (pointer: coarse)`, and the gaps are re-derived
for the recipe's 24px chip and 22px pill: 20 and 22, which is a row pitch of 44.

The buttons keep their floor at every pointer on purpose, and the log says why:
a 44px button costs 44px of its own box, while a 44px band on a 24px chip costs
20px of every row gap on the page (P7). This is the rule `12_mobile.css` already
follows one tier up for the strip's scrollbar, stated the other way round: the
layout is width-driven, the target is input-driven. `matchMedia` on the rig
reads true for `(max-width:900px) and (hover:hover) and (pointer:fine)` and
false for `(pointer:coarse)`, so the probe is the narrow desktop window the
author has, and a phone keeps every band it had.

### F4. The strip scrolls, and opens on the tab that is open

`refract.js`, `initTabScrollChevrons` plus a new `revealActiveTab`. The route
gate grows from scenes and galleries to every entity detail route, the strip
selector becomes a shared `REFRACT_TAB_STRIPS` constant covering the eight
strips `12_mobile.css` already names, and the active tab is scrolled into the
strip when the strip overflows.

`scrollLeft` is set directly rather than through `scrollIntoView`, because
`scrollIntoView` on a tab also scrolls the PAGE down to the strip and the page
is supposed to open at the top. 12px of the neighbouring tab is left showing so
the row still says there is more of it. The reveal is keyed on the active tab's
own id, so switching tabs reveals again and a user who has scrolled the row by
hand is not fought on every mutation batch. It runs on the owned pages as well
as the theme's: it adds no node and moves nothing of React's, so the owned-page
stand-down the DOM injectors take does not apply.

A real wheel of +300 over the strip's centre at 570, owned page:

| | strip `scrollLeft` | `window.scrollY` |
|---|---|---|
| before | 0 -> **0** | 1362 -> **1662** |
| after | 0 -> **53**, its whole range | 1206 -> **1206** |

A cold load of `/performers/46/appearswith`, the tab furthest right of the five:

| W | | strip `scrollLeft` | active tab box | wholly inside the strip | page `scrollY` |
|---|---|---|---|---|---|
| 390 | before | 0 | 366.4 .. 496.2 against a strip of 27 .. 348 | **no** | 0 |
| 390 | after | **184** | 182.4 .. 312.2 against 27 .. 348 | **yes** | **0** |
| 570 | before | 0 | 366.4 .. 496.2 against 27 .. 528 | yes | 0 |
| 570 | after | 0, correctly untouched | same | yes | 0 |

Cost: the reveal's own work (one `querySelectorAll`, one `scrollWidth`, two
rects) run 30 times measures **0.1 to 0.4ms in total**, about 0.01ms per
mutation batch. The style-recalc-x30 probe reads 344.4 -> 356.6 at 570 and
433.6 -> 442.7 at 1440, which is run-to-run noise, and the node count is
identical (1201 at 570, 1441 at 1440).

## The sweep, before and after

Owned page, performer 46, cold at each width. `clip` is the last tab's right
edge minus the strip's; positive means cut off. `bar` is
`offsetHeight - clientHeight`, of which 2 is the border.

| W | strip sW/cW | bar | clip | tag pitch b/a | tag rows b/a | Stash ID pitch b/a | stats font-size b/a | band height b/a |
|---|---|---|---|---|---|---|---|---|
| 390 | 554 / 321 | 8 | +230 | 62 / **30** | 6 / **5** | 64 / **46** | 11.2px / **0px** | 1846.0 / 1626.1 |
| 480 | 554 / 411 | 8 | +140 | 62 / **30** | 4 / 4 | 44 / **26** | 11.2px / **0px** | 1564.5 / 1438.2 |
| 530 | 554 / 461 | 8 | +90 | 62 / **29** | 4 / **3** | 44 / **26** | 11.2px / **0px** | 1549.4 / 1393.5 |
| 570 | 554 / 501 | 8 | +50 | 61 / **30** | 4 / **3** | 44 / **26** | 11.2px / **0px** | 1515.0 / 1359.0 |
| 620 | 554 / 551 | 8 | +0 | 61 / **30** | 6 / **4** | 64 / **46** | 11.2px / **0px** | 1545.6 / 1296.1 |
| 700 | 631 / 631 | 2 | -80 | 62 / **30** | 4 / 4 | 44 / **26** | 11.2px / **0px** | 1264.1 / 1137.8 |
| 767 | 698 / 698 | 2 | -147 | 62 / **29** | 4 / **3** | 44 / **26** | 11.2px / **0px** | 1249.0 / 1093.1 |
| 807 | 738 / 738 | 2 | -187 | 61 / **30** | 3 / 3 | 44 / **26** | 11.2px / **0px** | 1153.0 / 1058.6 |
| 900 | 831 / 831 | 2 | -280 | 43 / **30** | 3 / 3 | 26 / 26 | 11.2px / **0px** | 882.9 / 845.2 |
| 1000 | 931 / 931 | 2 | -191 | 42 / **29** | 3 / **2** | 26 / 26 | 0px / 0px | 832.8 / 765.5 |
| 1100 | 1031 / 1031 | 2 | -241 | 42 / **29** | 2 / 2 | - | 0px / 0px | 764.5 / 739.3 |
| 1200 | 1131 / 1131 | 2 | -291 | 42 / **29** | 2 / 2 | - | 0px / 0px | 764.5 / 739.3 |
| 1350 | 1281 / 1281 | 2 | -366 | 42 / **30** | 2 / 2 | - | 0px / 0px | 699.7 / 674.5 |
| 1440 | 1371 / 1371 | 2 | -411 | 42 / **29** | 2 / 2 | - | 0px / 0px | 641.4 / 616.3 |

The strip's own numbers are IDENTICAL before and after at every width: same
scrollWidth, same clientWidth, same bar, same clip, same six tab boxes to the
decimal. The strip's fix is behaviour, not geometry.

The theme's page (switch "0") at the same widths reads `strip 554/351 bar 8
clip +200` at 390 down to `clip -411` at 1440, identical before and after, and
its stats caption goes from 11.2px / 242.1 wide to 0px / 180.9 wide at 390
through 900, and is `display: none` at 1000 and above before and after. Every
other number on the theme's page is unchanged.

Shots, cropped to the chrome under test:
`shots/before-570-band.png` / `shots/after-570-band.png` (the author's framing:
tags, strip, toolbar, stats line) and
`shots/before-1440-tags.png` / `shots/after-1440-tags.png`.

## 1440, pixel for pixel

Both shots taken cold at 1440 x 900 dark under
`PROBE_MEDIA="prefers-reduced-motion:reduce"`.

**The theme's page: 0 pixels differ.** Not one, across 1,296,000.

The owned page moves, and the honest account of where:

| region | pixels changed | max channel delta |
|---|---|---|
| above the tag row, outside the page card | 224,427 | **10**, except 46 pixels at x 1428-1436 |
| the tag row, 603 to 700 | 120,381 | 228 |
| below the tag row | 154,503 | 241 |

Nothing above the tag row moves. Sampled by box on the same pair, the name row,
the alias row, the action row, plate rows 1 and 5 and the Stash ID row each
differ by **at most 2 of 255 per channel**: that is the band's translucent veil
over a backdrop re-cropped to a band 25.1px shorter. The 46 pixels at
x 1428-1436, y 357-364 are the browser's own scrollbar thumb, which moves
because the document is shorter. The tag row and everything below it move by
25.2px, which is the row-pitch saving, and that is the change.

The page card is excluded from all of the above because it is not
deterministic: two runs of the SAME build, both under reduced motion, differ by
31,703 pixels with a max delta of 217, bounded exactly by the card's box
(60,124,398,631) and nothing else. Review 6b's O4 said 257's card was animated;
this measures the same thing on 46 and says a pixel gate at 1440 must mask the
card or it will fail against itself.

## Light mode

570 and 1440, through `entity/pre-light.js` as `stamped.sh` prepends it. Same
improvements, same numbers: row gap 25px -> 5.6px and pitch 62 -> 30 at 570,
pitch 42 -> 29 at 1440, chip 26.6 -> 24 on rgba(0,0,0,0.1) -> rgba(0,0,0,0.067),
anchor coverage 57.6 -> 89.1, pill cursor auto -> pointer, stats font-size
11.2px -> 0px at 570 and already 0px at 1440, zero page errors. The chip's
pixel contrast in light is 6.63 before and 6.64 after.

The computed-colour contrast helper in this lane's audit expression returns
1.06 for every element in light mode, which is the helper failing rather than a
reading, and is exactly what 10.3 warns about. Every contrast number in this log
comes from rendered pixels.

## What changed

| file | what |
|---|---|
| `css/04_filters.css` | `.refract-pr-tag-list *` joins the detail-pill `:not()`, 8 occurrences across 4 rules, plus the comment |
| `css/08_misc_mid.css` | the same, 2 occurrences across 1 rule, plus the comment |
| `css/10_pills_badges.css` | `:where(.refract-pr-tag-list) .tag-item` joins the chip recipe and its hover |
| `css/12_mobile.css` | one new rule, the count once |
| `refract.js` | `REFRACT_TAB_STRIPS`, the route gate, `revealActiveTab` |
| `pages/src/styles/cascade.css` | the chip's anchor pays the recipe's padding |
| `pages/src/styles/responsive.css` | the chip hit bands and their row gaps move behind `(pointer: coarse)` |
| `pages/dist/refract-pages.css` | rebuilt |

Three of those are shared theme CSS and the change reaches other surfaces, by
design: F1 fixes the doubled count on every list below 901 that carries a
scenes-stats node (measured on the studio and tag pages as well), and F4's
wheel handler and active-tab reveal reach every entity and scene tab strip.
Nothing under `pages-scene/`, `grid/`, `grid-scenes/` or `grid-entities/` was
touched, and no scene-page rule was edited; the scene strip gains the wheel
handler it already had and the reveal, both from `refract.js`.

Gates: `node --check refract.js` clean, `bash tools/lint/run.sh refract.js`
exit 0, `tsc --noEmit` clean, `vite build` clean, dist committed with its
source, brace balance equal in all seven files.

## Not exercised

- **A real touch device.** The `(pointer: coarse)` branch was proved to be the
  branch the probe does NOT match, and the fine branch is what every number here
  was taken on. Nothing was run on a phone, so the claim is that the bands stay
  behind a coarse pointer, not that a finger was tried.
- **A drag of the strip's thumb.** `PROBE_DRAG` runs before `PROBE_ACTIONS` and
  cannot be aimed at an element the actions have to scroll into view first, the
  same limit `performer-narrow-fixes` hit. A real wheel was used instead, which
  is the gesture this lane added.
- **Five populated performer tabs.** Still no performer in this library has
  `group_count > 0`. All six tabs render regardless and the strip was measured
  at its real width.
- **The resize path.** Every number here is a cold load at its width. Review 6b
  closed the resize divergence (N2) on six entities and this lane changed no
  width-dependent geometry except the two row gaps.
- **Firefox.** None on this box.

## Residue

Carried into `docs/briefs/owned-pages/LEDGER.md`:

- The strip's 6px thumb still reads as an accent underline when the overflow is
  small: at 570 it is about 90% of the track. The ledger already carries this
  from `performer-narrow-fixes` at 576; this lane confirms it at 570, which is
  the width the author was looking at, and adds that the author read it as "NO
  visible scrollbar". A minimum thumb inset, or a fade driven by scroll
  position, would read as a bar. Not taken here: `6.10` says the track is
  transparent always, so changing that is a bible ruling rather than a lane fix.
- The list stats caption is `display: none` at 901 and above on every entity
  detail page, owned and theme alike, and visible below it. `09_buttons.css`
  hides `data-pager-row="hide"` and `04_filters.css` only re-asserts it under
  `body.stash-route-scenes`. So a user who widens the window loses the totals.
  Not this lane's: re-showing it at desktop is a layout decision for the entity
  pages, which have no top-right slot reserved for it the way `/scenes` does.
- The 44px `min-height` / `min-width` floor on the owned performer page's
  buttons still applies at every pointer below 820, while the chip hit bands now
  apply only to a coarse one. That asymmetry is deliberate and argued in the
  sheet's own comment, but if the floor is ever made input-driven too, review
  6b's 44px numbers at 600 and 390 will need `pointer:coarse` emulation to
  reproduce.
