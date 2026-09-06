# Regressions lane, 1.24

Branch `regressions-1.24` off `entity-pages` at 51fee29 (v1.24.2).

1.24.x was rolled back on 2026-09-06 after forum report 206: four things
Stash shows by default had stopped showing, none of them by a decision
anyone had taken. The ruling is that they are bugs. This lane fixes them
on the 1.24 line and then sweeps for the same class of fault everywhere
else.

Method throughout: measure the deployed, committed build with
`tools/measure/stamped.sh`, before and after. Probe expressions live in
`tools/measure/regress/` (gitignored with the rest of `tools/`).
Screenshots in `shots/`.

---

## 1. The O counter left the scene toolbar

**Cause.** `css/07_scene_details.css:2820` carried
`:is(.scene-tabs, .image-tabs) :is(.scene-toolbar, .image-toolbar)
.count-button { display: none !important }`, added by the 2026-08-28
commit that moved the counts to the History tab. The comment signed the
hide off against principle 6.6 on the reading that the History tab was
an equivalent, because it carries both totals, every event with a
timestamp, and Add play / Add O controls.

It is not an equivalent. The O counter is a one-click control on the
surface you are already looking at; the tab is a different surface and
several clicks away. 6.6 says a control may move behind a disclosure and
may not be lost, and this crossed the line.

**Fix.** `899652e` removes the hide and nothing else. The pill styling
for the two counters was never deleted (the block at 07:771-820 sizes
them, and 07:2475 gives them the eye and drop glyphs from the toolbar's
icon set), so they come back as two more objects in the same row rather
than as the word chips that broke it. The History badge stays: it is
additive.

**Measured** (scene 103836 and 17783, 1440x900 and 390x844, dark):

| | before | after |
|---|---|---|
| `.count-button` in the toolbar | 2 present, `display: none` | 2 visible |
| Play Count pill | not rendered | 59.39 x 26 (value 2) |
| O Count pill | not rendered | 61.91 x 26 (value 3) |
| toolbar scrollWidth / clientWidth @1440 | 356 / 356 | 356 / 356, no overflow |
| toolbar scrollWidth / clientWidth @390 | 384 / 384 | 384 / 384, no overflow |
| buttons per counter | - | 2, both `tabIndex` 0, neither disabled |
| Refract proxy in front of them | - | none; they are Stash's own buttons |
| focus ring | - | `.count-button:has(:focus-visible)` = 2px solid `var(--accent-bright)` at offset 2 |

Nothing was clicked on a real scene. Presence, geometry, focusability and
ownership are asserted from the DOM; the click reaches Stash's own
element because no proxy is injected and the native buttons are intact.

Shots: `shots/after-counters-1440.png`, `shots/after-counters-390.png`,
`shots/after-counters-values.png`.

---

## 2. The scene tag fold was different on every load

**Cause.** Two faults, both in `refract.js`.

`stTagRowBudget` returned `0` whenever it could not measure - no
scrollport, zero-height chips, a hidden tab - and `0` meant *no fold*,
so the whole tag list stayed in the lead row. The constant the code
comments describe as the fallback, `ST_TAG_LEAD_FALLBACK = 8`, was
declared and never referenced. Measured 250ms into a cold load of a
138-tag scene: 138 lead chips in a 568px scrollport, the pane scrolling,
and the performer row's `margin-top: auto` collapsed with it. That is
the report's "all tags showing screws up the spacing in the performers
section", exactly.

The budget was also a one-shot, taken at whatever moment the pass
happened to run, against a pane whose content had not finished settling.
Same scene, same viewport, two different stable answers.

Two smaller faults fell out of chasing it, both of which fed the same
symptom:

* Chip clones inherited an inline `display: none`. React reuses the tag
  nodes across a navigation, so a rebuild sees a mix of fresh nodes and
  nodes this pass already marked and hid; cloning before hiding does not
  help for the second kind. Measured after leaving a scene and returning:
  15 of 24 chips at zero width, in the DOM and invisible.
* The description's "Read more" button leaked one copy per navigation.
  It is Refract's node hung off Stash's paragraph, so a re-render gives a
  new paragraph and strands the old button. Each stray button pushed the
  tag list 41px further down the pane.

**Fix.** `6d3b135`, `f2397e0`, `b6925f6`.

The fold is no longer a one-shot. `stTagFoldSig` states its inputs (the
scrollport's distance below the lead row, the chip height, the row
width - none of which the fold itself moves) and `stTagDataSig` states
the tag-count order the sort depends on. It is re-asked whenever either
changes, or whenever the pane has started scrolling, by a 3s ticker at
8Hz plus a `ResizeObserver` on the pane for window resizes; an unchanged
signature costs one rect read and returns. An unmeasurable pane places
`ST_TAG_LEAD_FALLBACK` and records no signature, so it asks again rather
than showing everything. The verification loop now corrects the estimate
in both directions instead of only shrinking it.

**Measured.** Cold loads, 5 of each, dark:

| scene | width | lead chips | fold | pane overflows |
|---|---|---|---|---|
| 103836 (24 tags) | 1440 | 24, 24, 24, 24, 24 | no fold | no |
| 32880 (138 tags) | 1440 | 32, 32, 32, 32, 32 | +106 more | no |
| 103836 | 390 | 24, 24, 24, 24, 24 | no fold | no |
| 32880 | 390 | 138, 138, 138, 138, 138 | no fold | no |

The 390 case is the mobile layout, where the tab pane is not a scrollport
and the page scrolls instead, so the budget is the whole column and the
list is not folded. Identical on every load, which is what the fold has
to be.

SPA navigation, which is where the fault actually lived (walk
103836 -> 32880 -> 103836 -> 32880, sampling each at 250ms, 900ms and
2500ms after the route lands):

| | before | after |
|---|---|---|
| 32880 first visit | 32 lead, **pane overflowing** | 32 lead, no overflow |
| 32880 return visit | 26 lead | 32 lead |
| 32880 at 250ms | **138 lead**, pane overflowing | 8 lead (the fallback), then 32 |
| 103836 first visit | 24 lead, 11 rows | 24 lead, 11 rows |
| 103836 return visit | 24 lead, 6 rows, **15 chips invisible** | 24 lead, 11 rows, 0 invisible |
| lead-row top, first vs return | 444 vs 485 (a leaked button) | 444 vs 444 |

Three runs of the walk, identical every time.

Performer row spacing is unchanged between the folded and unfolded case:
`.scene-performers-row` sits at y=295.4 at 1440 and y=431.0 at 390 on
both scenes, folded or not, because the pane no longer overflows and the
row keeps its bottom anchor.

Opening the disclosure and closing it again, sampled at 0.4s, 1.3s and
3.7s after the click (`df18133` adds the guard this found): lead row
stays 32 chips, the pane scrolls 415px because the reader asked for
every tag, and the performer row stays at y=295.4 through all five
readings. Without the guard the settle would have read that intentional
overflow as a fold that was too big and shrunk the lead row under the
reader's hands, but only if they opened it inside the three-second
window - which is why it needed measuring rather than reasoning about.

---

## 3. The performer page's card ignored the card customiser

**Cause.** `refractPhBuildCard` (refract.js:9513) built four pills
unconditionally - Rating, Age, Scenes, O count - and read no setting at
all. The grid card reads `frontPillsPref()`, a slot list under
Settings > Interface > Refract > Performer card, and obeys it. The page
card also drew the default four in a different ORDER from the grid's
own.

**Fix.** `65679bc`. The page card reads the same slot list, in the same
order, and can carry the query-sourced stats the grid offers (height,
career, measurements, weight): those four fields ride along with the
record `REFRACT_PH_CARD_QUERY` already fetches, rather than needing the
grid's batching. An empty slot list hides the strip instead of holding an
empty one open. `writeFrontPills` drops the page card's strip signature
so a change lands in the same tick.

**Measured.** The slot list seeded the way the settings grid writes it
(`tools/measure/regress/pre-pills.js` pins `refract.pcPills` against the
server pull and swallows every `configureUISetting`, `performerUpdate`
and `sceneUpdate`, so the probe cannot write the user's config). Grid
card measured on /performers, page card on /performers/6, same seed:

| setting | grid card | page card before | page card after |
|---|---|---|---|
| defaults `rating,age,o,scenes` | rating, age, o, scenes | rating, age, **scenes, o** | rating, age, o, scenes |
| only Age `age` | age | **rating, age, scenes, o** | age |
| nothing `` | (no pills) | **rating, age, scenes, o** | (no pills) |

Element inventory matches too, in all three configurations: name banner,
tier ribbon, country caption, flag chip, flip tab and stat strip all
report the same shown/hidden state on both cards.

The one deliberate difference that remains: Ascension's rank badge is on
the grid card and is not on the page card, because the page prints the
same standing in its own voice as the RANKING cell of the standing row.
Both are gated by the same `refract-pc-hide-rank` switch.

---

## 4. The performer's details text was hidden on the page

**Cause.** `css/08_misc_mid.css:8266-8272` hid `.detail-item.details`,
`.detail-item.description` and `.detail-item.career_length` in one rule
with `.detail-item.tags`, under a comment that justified only the tag
run leaving the grid. Details is the biography the user typed. Nothing
else on the page carries it and no setting brought it back. Measured on
performer 6: 690 characters present in the DOM at `display: none`.

**Fix.** `7f0f13c` + `429fc2c`.

Details and description leave the read-out grid the way the tag run did,
but they come back rather than disappearing: full width, `order: 9` so
they land last whatever order Stash's markup puts the field in, still
inside the record's plate. The grid's `white-space: nowrap` plus
ellipsis - correct for a one-line read-out, fatal for a paragraph - is
undone for these two cells, and the column is capped so the line stays
readable. Type is `--fs-body`, the scale's own name for body copy and
detail values; `--fs-base` is the control rung and sits *below* the
`--fs-md` of the read-outs beside it.

Career keeps its hide, but only where the standing row's Active cell was
really drawn. That cell is built from a four-digit year in the same
field, so a career recorded any other way produced no cell and the hide
lost the field outright. `refract.js` now marks the page
`refract-ph-has-active` when the cell exists and the CSS gate hangs off
the mark. Verified: performer 6 and 257 carry the class and their Active
cell; performer 45 has neither.

**Measured** at 1440x1000, dark:

| performer | detail length | before | after |
|---|---|---|---|
| 6 (Lana Rhoades) | 690 chars | `display: none`, 0 x 0 | 546px column, 14px, 10 lines, 69 chars/line |
| 257 (August Ames) | 3,710 chars | `display: none` | 546px column, 51 lines, 73 chars/line |
| 45 (LoveRachelle2) | 937 chars | `display: none` | 546px column, 16 lines, 59 chars/line |

At 390 the column is 277px and 36 characters. Every case is under the 90
the cap is there to hold.

The row lands below the twelve read-outs and below the custom-fields
panel: `details@768` against the last read-out row at 364 on performer 6.

Shots: `shots/after-performer-6-1440.png`,
`shots/after-performer-257-1440.png`, `shots/after-performer-45-1440.png`,
`shots/after-performer-6-390.png`.

---

## The sweep

`HIDDEN_INVENTORY.md` beside this file carries the row-by-row verdicts.
Sixteen gaps, all fixed. The ones outside the four named regressions,
with their numbers:

- **The filter sidebar and its toggle** (`b64ac8a`, `5263bde`). Hidden
  outright, with a comment saying an opt-in restore had been tried and
  "never looked right". Lifted and measured: the panel comes up at 250px
  on the theme's own glass with the accent chevrons, and the only thing
  wrong with it was this file's own `margin-left: 0` on the pane
  content, which cancelled Stash's column reservation and laid the panel
  over the first card of every row. Scoped to the closed case; the panel
  now shifts the grid to 259 open and 17 closed at 1600, no document
  overflow either way, and the same at 390 where Stash overlays instead.
- **The scene metadata strip** (`359864b`, `f49bc21`). Created at,
  Updated at, Production date, Scene code and Director, hidden under a
  comment reading "per user preference" with no preference in existence.
  Back as one wrapped run at `--fs-xs` costing 30px on a two-row scene
  and 46px on a four-row one, out of a 568px pane, with the Director
  link intact. A switch, on by default. Fixing it exposed a second bug:
  `.col-12 > h6:last-child` was eating the strip's last row, which is
  Updated at on a scene with no code and Director on one with both.
- **Display mode, reshuffle and play on a phone** (`84ed733`,
  `1b55103`, `06bcd53`). The phone hid Stash's display-mode group AND
  Refract's dropdown mirror of it, and the sheet that catches every
  other demoted control never carried it: a phone could not leave Grid.
  Measured after the fix, the sheet reads Grid, List, Wall, Tagger with
  the active one marked, and clicking List puts a table on screen. The
  rule that was supposed to be hiding the group turned out to match
  nothing at any width, because this Stash marks the active mode with
  `.active` rather than `.btn-primary`.
- **Four counts on the performer card** (`d623cb1`). Refract hides
  Stash's whole `.card-popovers` row and redraws two of its six buttons;
  images, galleries, groups and the tag count had no pill and no switch.
  817 of 1,262 performers here carry tags, 126 images, 104 galleries, so
  this was most cards. They join the front strip's catalogue, off by
  default. Measured with the slot list seeded to
  `scenes,images,galleries,groups,tags,age`: the grid card reads
  6.1K images, 222 galleries, 2 tags off the hidden row, each keeping
  Stash's own href.
- **The country link and the disambiguation** (`b9af82d`). The card's
  country caption is Stash's country filter link again
  (`/performers?c=(...country...)`), and "Aella Aella Girl" renders as
  the name plus a 11.9px muted qualifier inside the same fitted span.

Three first-pass claims were retracted on measurement rather than on
reading, which is the whole of 10.1: the scene toolbar's five stars
(a disclosure, 356 x 31 with five live buttons behind the tier chip),
the `:has(> .btn-primary)` rule (matches nothing at any width), and the
sidebar comment above.

## A note on the performer page, 12:53

At 12:18 today another lane deployed `refract-pages-dev` into the shared
plugin directory, and at 12:53 updated it. It rebuilds the performer
page as `.refract-pr` and Stash's `.detail-header` no longer reaches the
DOM, so `.refract-ph` - the band this lane's regressions 3 and 4 land on
- does not exist while that plugin is installed.

The numbers in sections 3 and 4 above were measured before it arrived,
against `65679bc` and `429fc2c`, and the run fingerprints are in the
harness output. Re-verifying them needs `refract-pages-dev` disabled;
this lane did not touch another lane's plugin.

Worth saying: that rebuild draws a Details tile of its own
(`refract-pr-details`), so the two lanes reached the same conclusion
about regression 4 independently. Its card is still Stash's
`.performer-card` through `initPerformerCards`, so the slot-list work in
section 3 and the four count slots reach it unchanged. Which of the two
implementations ships is a reconciliation question, not a conflict.

## The final pass, on the whole build

Everything above was measured as it landed. Re-run at the end against
the finished tree, because the fixes interact: the metadata strip takes
room the tag fold was using, so the fold's answers moved, and the
question is whether they are still the SAME answer every time.

Five cold loads per cell. Three of the twenty attempts were lost to a
port-9223 collision with a probe of my own that I had left running, not
to the theme; the seventeen that reported agreed exactly within every
cell.

| scene | width | lead chips | fold | pane overflows | counters | performer row |
|---|---|---|---|---|---|---|
| 103836 (24 tags) | 1440 | 20 x4 | +4 more | no | 2 | y=357.8 |
| 32880 (138 tags) | 1440 | 26 x3 | +112 more | no | 2 | y=357.8 |
| 103836 | 390 | 24 x5 | no fold | no | 2 | y=482.9 |
| 32880 | 390 | 138 x5 | no fold | no | 2 | y=466.8 |

The 1440 counts are lower than the pre-metadata numbers (24 and 32)
because the strip now takes 46px of the pane. That is the fold doing its
job: it re-measured and gave the room back.

Other surfaces, on the same build:

- Settings > Interface renders 15 Refract settings with zero errors, and
  "Scene metadata" is present and checked with no key stored, which is
  what "unset means shown" has to look like.
- Studio 49, tag 2519 and group 1 at 1600: sidebar closed per Stash's
  own per-view state, tucked at x=-238, no overlap with the band, no
  document overflow.
- Light mode: the sidebar and its toggle take the light tokens (nothing
  in 14_light overrides them, and nothing needed to - every value in the
  new rules is a token); the metadata strip measures the same 46.3px
  over three lines with its Director link.
- Lite mode: the toolbar counters measure identically to dark, 59.39 and
  61.91, with no overflow.
- Every surface reports zero uncaught errors and zero `console.error`
  calls from the theme. The scene page reports three from
  `stashUserscriptLibrary7dJx1qPFork`, a third-party plugin monkey-
  patching `fetch`; that is the conflict class refract.js already
  documents at `gqlXhr`, and it predates this lane.

## Deploys

Every deploy is from a committed tree, verified by CR-stripped sha256 per
file, with a line appended to `DEPLOYED_FROM.txt` in the plugin
directory. `tools/deploy-regress.sh` refuses to run against a dirty tree.
