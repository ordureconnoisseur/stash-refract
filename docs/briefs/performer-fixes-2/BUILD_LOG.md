# Owned performer page: the second round of fixes

The lane that answers `docs/briefs/review2-performer/REVIEW.md`. Worktree
`Projects\stash-refract-perffix2`, branch `performer-fixes-2`, off
`entity-pages` at d6221bb.

Eight new findings, N1 to N8, all built. Of the three round-1 leftovers
the review carried forward, two are N5 (lite mode) and N7 (the Stash ID
pill's hover) and are built here; the third, a 0 x 0 focus stop inside
Stash's own `GridCard`, is Stash's markup and went to the ledger. The
ledger also took the three edits the review asked for, and
`docs/briefs/rating-keybinds/BUILD_LOG.md` took the correction about the
dead `g` key.

---

## The rig

| Fact | Value |
|---|---|
| Stash | v0.31.1 on :9999, read through the auth proxy on :9998, the user's REAL database |
| Probe port | 9250, own copies of `probe.js` and `stamped.sh` |
| `PROBE_LANE` | `performer-fixes-2` |
| Write guard | on every run, fetch and XHR, mutations counted and refused |
| Prescripts | `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear`, then exactly one seed (`pre-own-on` / `pre-own-off`, locked on `Storage.prototype`), then `pre-solo` |
| Dev plugins | `refract-perffix2-dev` (JS) and `aa-perffix2-css-dev` (CSS) |
| Theme deploy dir | never written |

**The two-dev-plugin rig, reused from the performer-fixes lane.** Stash
serves plugin scripts in DESCENDING id order, so `refract-perffix2-dev`
loads BEFORE `refract` and wins `patch.instead`, which is
first-registered-wins; `aa-perffix2-css-dev` loads after it and wins CSS
ties by source order. `pre-solo.js` drops every `PerformerPage`
registration after the first, so `next` is Stash's own component rather
than the theme's older copy of this bundle. Every run in this log
reported `dropped: 1`, which is the rig saying which world it measured.

**And a third piece this lane needed.** N3's fix is in the theme's
`css/08_misc_mid.css`, and it REMOVES a declaration. A dev CSS plugin can
only win a tie; it cannot show a removed declaration going away. So the
CSS dev plugin carries a second sheet, `theme-overrides.css`, which
restates the edit's effect (`margin-left: 0` on the meter value, and the
strip's new column gap). The repo is the source of truth; that sheet
exists only so the change could be measured before the overseer deploys.

Nothing was written. The one mutation any run fired was the guarded save
in N2, refused by the guard: `findPerformer(id:265)` still reads
`hair_color: "Black"` with `updated_at 2026-08-14T18:11:45+01:00`. The
only other swallowed write on any run is stash-tv's `ConfigurePlugin`,
which the ledger already records. After the whole matrix,
`{ configuration { ui } }` holds no `own*` or `webgl*` key.

---

## N1. The name clipped at phone width

**Commit `9c3ddc5`.** `pages/src/styles/pages.css`,
`pages/src/performer/Band.tsx`.

Three declarations decide who yields on the title row, and none of them
is a width.

`.refract-pr-name` was `min-width: 0` inside a `nowrap` flex row, which
is a flex item that shrinks to nothing before its neighbours give up a
pixel. Its neighbours are four icon buttons that never shrink, and at 390
they carry the 44px touch floor, so 197px of the name's room went to the
favourite and three external links. It is now `flex: none`, so the name
stops shrinking and the ROW wraps instead. `max-width: 100%` is the floor
under that: a name longer than the whole row is capped at the row rather
than pushing the band sideways, and only then does the ellipsis fire.
`min-width: 0` has to stay, because a flex item's automatic minimum is
its own content and would beat that cap.

No breakpoint and no measured constant. The first attempt used one, a
14ch floor on the name's box, and it was wrong in a way worth recording:
at 1440 the title row is content-sized at 295 and the icons are 116.9
rather than 186.5, so name plus icons fit exactly; a floor wider than the
name's own ink pushed the icons onto a second line at a width where there
was no contest at all. A floor on the ink and not on the box has no such
failure.

The backstop is `title`, set from `Band.tsx` exactly when the element is
clipped and removed when it is not. It is an attribute write rather than
state, so the measure cannot feed itself the way the alias row's did
(N4), and it listens for `resize` rather than observing a box, for the
same reason.

August Ames on 257, dark:

| Width | Before | After |
|---|---|---|
| 1600 | name 167.6, sw 168, not truncated, row 295 x 29.4 | identical |
| 1440 | name 167.6, sw 168, not truncated, row 295 x 29.4 | identical |
| 968 | name 167.6, sw 168, not truncated, row 621.5 x 29.4 | identical |
| 807 | name 167.6, sw 168, not truncated, row 500.5 x 44 | identical |
| 600 | name 167.6, sw 168, not truncated, row 511 x 44 | identical |
| **390** | name **104**, sw **168**, **truncated**, no `title`, row 301 x 44, icons on the name's line at y 346 | name **167.6**, sw 168, **not truncated**, row 301 x **83.9**, icons on their own line at y 385.9 |

At 390 the name now centres on the row's own centre (box centre 195.0
against a row centre of 195.0), which is what the 600 step's "the
identity centres" rule already asks for and could not deliver while the
name filled the row. Cherry Kiss on 1358 at 390: 143.7, sw 144, not
truncated. Same numbers in light (name 167.6, row 301 x 83.9, no
horizontal overflow).

**The backstop, proved rather than asserted.** Nothing in this library
has a name wide enough to clip after the fix, so it was measured at a
width narrow enough to force it. Performer 970, "Miss Lith Toilet Clips",
at 320:

| | Before | After |
|---|---|---|
| Name box | 129 x 29.4 | **231 x 29.4**, the whole row |
| scrollWidth | 257 | 257 |
| `title` | absent | **"Miss Lith Toilet Clips"** |
| Horizontal overflow | none | none |

Shots: `shots/before-257-390-dark.png` reads "Augus..." against
`shots/after-257-390-dark.png`, and the same pair in light.

---

## N2. Edit then Cancel stranded the user

**Commit `9c3ddc5`.** `pages/src/useHandBack.ts` (new, copied
byte-for-byte from `pages-tag/src/tag/useHandBack.ts`),
`pages/src/performer/PerformerRoute.tsx`.

`useReturnFromEdit(mode === "edit", takeBack)`. The signal is Stash's
own: it adds `edit` to `.detail-header`'s class list exactly while its
form is open and takes it off on Cancel and on Save, so "the form closed"
needs no cooperation from Stash. The hook waits for the class to APPEAR
before it will act on its going, so a hand-over that never opened a form
is not mistaken for one that closed.

The old reasoning, that the form holds unsaved input and snapping back
would discard it, is sound while the form is up and says nothing about
afterwards. The route's own comment says that now.

The More actions door is unchanged, deliberately: it has no form whose
closing says "done", so it keeps its explicit return control and its end
on the next navigation. `useEscapeToReturn` was not taken, and that
divergence from the tag and group pages is a ledger row rather than a
silent difference.

Driven with real `Input.dispatchMouseEvent` clicks on 265 at 1600, with
`pre-solo` in force so `next` is Stash's own page:

| Step | Before | After |
|---|---|---|
| Owned page | `owned: true`, band present | same |
| Click Edit | `owned: false`, `detail-header edit full-width refract-pe`, 33 inputs | same |
| Then click Cancel | `owned: false`, header back in view mode as `refract-ph`, **no band, no return control** | **`owned: true`, band present**, no `.detail-header` at all |
| Then click a tab | still `owned: false` | not reached, the page is already back |

**And the same for Save**, which needed the form dirtied first because
Stash disables Save until it is (measured: `disabled: true` on a clean
form). One character typed into `hair_color` with `Input.insertText`,
then Save clicked:

| | Before | After |
|---|---|---|
| Mutation | `PerformerUpdate` fired, swallowed by the guard | same, swallowed |
| After | `owned: false`, Stash's header | **`owned: true`, band present** |
| Database | untouched | untouched: `hair_color` still `Black`, `updated_at` still 2026-08-14T18:11:45+01:00 |

The More actions door, re-measured after the change: click it and
`owned: false` with a return control present; click the return control
and `owned: true` with the band and all six action labels back. Both
unchanged from the performer-fixes lane's numbers.

---

## N3. The criterion meters put every value nearer the next label

**Commits `e6fe04a` and `77e761f`.** `css/08_misc_mid.css`, the theme's
shared recipe, so the patched band takes the fix too.

`.refract-ph-cats__value` carried `margin-left: auto`, which pushed the
figure to the far edge of its own cell. The distance from a label to its
own figure was therefore a function of how long the label happened to be,
and the distance to the NEXT label was a constant 10.5. The value lost
the proximity contest on six of the eight cells.

Three declarations answer it, and the third only exists because the first
two were measured on the rendered ink rather than on the boxes.

1. The `margin-left: auto` is gone.
2. The strip's columns take `--gap-xl` while its rows keep `--gap-lg`, so
   the space between two cells is always wider than the space inside one.
3. The head is a block and its two spans are inline, so the figure
   follows the label's last WORD rather than the label's box. Without
   this, a label that WRAPS still fills its flex item, and
   "ENERGY & PRESENCE 5 of 5" left 37px of empty box between the ink and
   the figure while the next cell's label was 14 away: the original fault
   at a smaller scale, invisible in a box measurement because the box
   gap read 5.6. The head's font-size comes down to the label's step with
   it, because a block's strut sets the height of every line box in it
   and it was inheriting the band's 14px: each line of a wrapped label
   measured 21 tall against the 15.12 the label asks for, which put
   10.8px on the strip at 1600 and 23.4 at 390 for nothing.

August Ames at 1600, owned page. Gap from a label's ink to its own value
against gap from that value to the next cell's ink:

| Cell | Before, own / next | After, own / next |
|---|---|---|
| Ass 5 of 5 | **80** / 10.5 | **5.6** / 85.3 |
| Body Overall 5 of 5 | 14.5 / 10.5 | 5.6 / 19.8 |
| Breasts 5 of 5 | **51.1** / 10.5 | 5.6 / 56.4 |
| Energy & Presence 5 of 5 | 5.6 box, **37 ink** / 10.5 | 5.6 / on its own line, then the next cell |
| Face 5 of 5 | **72.1** / 10.5 | 5.6 / 77.4 |
| Genitals 4 of 5 | **46.8** / 10.5 | 5.6 / 52.2 |
| Sluttiness 5 of 5 | **34.7** / 10.5 | 5.6 / 40 |
| Technique 4 of 5 | **35.5** / last | 5.6 / last |

Every cell at every width, after: 5.6 inside, and the smallest gap to the
next cell is 19.8 at 1600, 20 at 1440, 14 at 968, 15.6 at 807, 18.2 at
600 and 54.4 at 390.

The theme's own performer page, same performer, switch off, is the same
recipe and reads the same way: before, own gaps of 5.6 to 64.1 against a
constant 10.5 between; after, a constant 5.6 inside against 14.2 to 69.4
between, nine tracks in both.

**The change costs no tracks and almost no height.** On 257:

| Width | 1600 | 1440 | 968 | 807 | 600 | 390 |
|---|---|---|---|---|---|---|
| Tracks before | 9 | 8 | 5 | 4 | 4 | 2 |
| Tracks after | 9 | 8 | 5 | 4 | 4 | 2 |
| Strip height before | 38.4 | 38.4 | 72.9 | 72.9 | 72.9 | 141.9 |
| Strip height after | 39.1 | 40.8 | 75.3 | 75.3 | 75.3 | 144.2 |

Shots: `shots/crop-before-257-meters-dark.png` reads
"ASS ......... 5 of 5 BODY OVERALL" against
`shots/crop-after-257-meters-dark.png`.

---

## N4. An uncaught ResizeObserver error the owned page produced

**Commit `9c3ddc5`.** `pages/src/deferredResize.ts` (new),
`AliasChips.tsx`, `Readout.tsx`, `PageCard.tsx`.

The review named `AliasChips` and was right about the load-time case.
Fixing only that closed the load and left the resize sweep at 2, so the
same cure went to the other two components with the same shape: the
details body, which measures whether it clips and renders a disclosure,
and the card slot, which measures its width and hands it to Stash's
`PerformerCard`. All three observe a box and then set state that changes
that box or one beside it.

`observeDeferred(el, measure)` delivers, then measures on the NEXT frame,
coalescing a burst into one measure per frame and cancelling on unmount.
It is the scene lane's pattern (`pages-scene/src/scene/TagRow.tsx`), and
each caller also guards its own setter with the functional form, so a
measure that says nothing new costs no render either.

Uncaught errors reaching `window.onerror`:

| Run | Before | After |
|---|---|---|
| 1358, plain load, dark | **1**, `ResizeObserver loop completed with undelivered notifications.` | **0** |
| 257, sweep through 1440, 968, 807, 600, 390 | **2** | **0** |
| 1358, same sweep | not measured | 0 |
| 265, 513, 775, same sweep | not measured | 0 each |
| All five, plain load, dark and light | | 0 each |
| Theme's page, switch off, same sweep | 0 | 0 |

Node counts under `#performer-page` are unchanged from the review's:
257 4,027, 513 3,245, 1358 898, 265 629, 775 269, in both modes.

---

## N5. Lite mode left the band's blur in place

**Commit `9c3ddc5`.** `pages/src/styles/responsive.css`, one rule.

`body.refract-lite .refract-pr-blur` takes the value
`prefers-reduced-transparency` already uses, which is the point: the
degraded answer was in the sheet and lite was not reaching for it.
Measured on 257 at 1600 with `refract.liteMode` seeded and locked on
`Storage.prototype`:

| | Before | After |
|---|---|---|
| `filter` | `blur(52px) saturate(1.18)` | **`none`** |
| `opacity` | 1 | **0.35** |
| `transform` | `matrix(1.14, 0, 0, 1.14, 0, 0)` | **`none`** |
| Element | 1899 x 1279 | 1666 x 1122, the -60px inset no longer scaled |
| `backdrop-filter` expressions under the page | 6 | 6 |

Lite off, same page, before and after: `blur(52px) saturate(1.18)`,
opacity 1, 146 backdrop-filter expressions. Same result in light. Nothing
else about lite moved.

---

## N6. Two page-owned controls outside the page's own 44px floor

**Commit `9c3ddc5`.** `pages/src/styles/responsive.css`.

The Stash ID pill and each tag chip are links, so both are tapped, and
both sat outside the floor list the rest of the page keeps. They take the
floor as a HIT BAND rather than as a box: an absolutely positioned
`::after` on the link, 44px tall and at least 44px wide, centred on the
link's own box. The ink stays where it is, which is what 6.7 asks of a
chip, and the finger gets the room. A pseudo-element belongs to its
originating element, so the hit it takes is the link's.

The row gaps go up with it, because a band is only a target while it is
the only thing under the finger. At the sheet's own 4.2 and 5.6, two rows
of bands would have overlapped by about 9 and 12 pixels.

Measured as bands, not boxes: the control is scrolled to the middle of
the viewport and the pointer is probed outward from its box until
`elementFromPoint` stops answering with the control. On 257:

| Control | Box | Band before | Band after |
|---|---|---|---|
| `.refract-pr-sid-pill`, 807 / 600 / 390 | 78.8 x 22 | 22 tall | **44 tall, 79.8 wide** |
| widest tag chip, 807 / 600 / 390 | 51.8 x 19.7 | 19.7 tall | **45.7 tall, 52.8 wide** |
| narrowest tag chip, same | 43.1 x 19.7 | 19.7 tall | **45.7 tall, 45.1 wide** |
| all three at 1600 | unchanged | 22 / 19.7 | **22 / 19.7**, the floor is a narrow-window rule |

The declared band is 44px in every case; 45.7 is the whole-pixel probe
reading a 19.7px box, and 45.1 is `min-width: 44px` doing its job on a
43.1px chip. Row pitch after: 44 for the Stash ID list (22 plus a 22px
row gap) and 44.7 for the tag list (19.7 plus 25), so no two bands
overlap.

The cost is the tag row's height, and it is the honest cost of a touch
target: 78.8 to 98.2 at 807 and 600, two rows; 120.9 to 159.7 at 390,
three rows. No horizontal overflow at any width.

---

## N7. The Stash ID pill had no hover state

**Commit `9c3ddc5`.** `pages/src/styles/pages.css`.

It takes `10_pills_badges`'s own chip hover, which is what the alias run
and the tag chips beside it take. The resting fill moves with it, from
`--fill-2` to the recipe's `--fill-3`, so the hover is the house step
rather than a doubling.

Real pointer, `Input.dispatchMouseEvent` mouseMoved onto the pill, on
257 at 1600:

| | Before rest | Before hover | After rest | After hover |
|---|---|---|---|---|
| Dark fill | rgba(255,255,255,0.04) | **identical** | rgba(255,255,255,0.05) | **rgba(255,255,255,0.08)** |
| Dark rim | rgba(255,255,255,0.12) | **identical** | rgba(255,255,255,0.12) | **rgba(255,255,255,0.22)** |
| Light fill | | | rgba(0,0,0,0.067) | **rgba(0,0,0,0.1)** |
| Light rim | | | rgba(0,0,0,0.1) | **rgba(0,0,0,0.18)** |
| Ink, both modes | accent-ink | same | accent-ink | same |
| Underline | none | none | none | none |

The resting fill change costs 0.21 of contrast: the pill measures 6.13:1
dark against the review's 6.34, and 9.79:1 light.

---

## N8. The switch's help text

**Commit `451f943`.** `refract.js`.

One sentence, in the 6.21 voice, sentence case, no jargon, no em dash:
"Edit hands the page over to Stash's own form and takes it back when the
form closes." `node --check refract.js` and
`bash tools/lint/run.sh refract.js` both exit 0.

---

## What else was checked

**Every width, every entity, no overflow.** 257, 265, 513, 775 and 1358
at 1600, 1440, 968, 807, 600 and 390, dark, after the change: no
horizontal overflow at any of the thirty steps, no read-out row short at
any of them (every row reports the same constant offset from the plate's
inner width, so no row is short), zero uncaught errors at every step.

**Band heights, and where the two that moved went.** 257:

| Width | Before | After | The difference |
|---|---|---|---|
| 1600 | 1001.9 | 1002.6 | +0.7, the meter strip (N3) |
| 807 | 1563.1 | 1584.9 | +21.8: one tag row gap going 5.6 to 25 (N6), plus the strip |
| 600 | 1863.5 | 1885.3 | +21.8, the same |
| 390 | 2111.3 | 2192.4 | +81.1: two tag row gaps at 19.4 each, 39.9 for the title's second line (N1), and 2.3 for the strip |

1358, which has aliases but no tag run, is unchanged at every width:
574.6, 767.4, 1067.8, 1206.9. 775 the sparse performer is unchanged at
396.1 / 396.1 / 393.3 / 393.3 / 689.6, its card and empty-state line
untouched. 513, whose plate holds one tile, is unchanged at 574.6.

**The sparse case.** 775 after the change: band 396.1, no read-out plate,
no `data-shot`, the empty-state line present, 269 nodes, zero errors,
dark and light, at every width. Every number the performer-fixes lane
recorded for it still holds.

**Contrast from rendered pixels**, 257 at 1600, the element's own colour
composited on the modal ground inside its own box:

| Element | Dark | Light |
|---|---|---|
| Name | 13.03, or 8.2 (see below) | 12.17 (see below) |
| Standing label | **4.98** | 6.28 |
| Standing value | 11.04 | 13.12 |
| Standing tail | 5.80 | **6.48** |
| Alias chip | 9.52 | 12.46 |
| Edit | 6.02 | 10.84 |
| Delete | 8.12 | 9.10 |
| Tile label | 6.16 | 6.90 |
| Tile value | 15.55 | 16.16 |
| Stash ID pill | 6.13 | 9.79 |
| Details | 16.36 | 15.71 |
| Details control | 7.35 | 11.22 |
| Meter label | 6.20 | 6.70 |
| Meter value | 7.15 | 10.27 |

Worst dark 4.98 and worst light 6.28, both the standing label, both above
the floor and both within 0.1 of the review's own numbers. Repeated four
times, the standing label reads 4.98, 4.56, 6.43 and 6.28: the ground is
a photograph under a blur under a scrim, so it moves a little with where
the sample lands, and the spread is the review's own 0.99-wide band
rather than anything this lane changed.

**The name needs its ground read beside it rather than inside it.** The
method takes the MODAL colour inside an element's box, which assumes the
ink is the minority of the pixels there. At 28px and weight 600 the name
is close to half its own box, and the mode flips: three of four runs
picked the ink and reported 1.26. Sampling the band's ground from the
6px column immediately left of the name and compositing the name's own
`rgba(255,255,255,0.92)` on it gives **8.2:1 dark** and **12.17:1
light**. Both above the floor. This is a limit of the measurement rather
than of the design, and it is worth writing into the harness.

The only two readings that moved against the review's are the two this
lane touched: the Stash ID pill 6.34 to 6.13 (N7's resting fill) and the
meter value 7.25 to 7.15 (N3 moving the figure onto a slightly different
part of the same ground).

**The theme's own performer page.** N3's fix is in a shared recipe, so
the patched band was measured with the switch off before and after. Nine
tracks in both; the strip goes 1131 x 38.4 to 1131 x 40.8; the gaps go
from 5.6-to-64.1 inside against a constant 10.5 between, to a constant
5.6 inside against 14.2-to-69.4 between. Nothing else on that page
moved: it draws no `.refract-pr-*` markup, so N1, N2, N4, N5, N6 and N7
cannot reach it. Shot: `shots/after-257-theme-page-dark.png`.

**Nothing Stash shows disappeared.** No element was removed by any of the
eight fixes. N1 moves two existing rows; N2 adds a way back; N3, N5, N6
and N7 change only geometry and material; N4 changes only when a measure
runs. The tab count, the action row's six controls, the read-out
inventory and the plugin extension slot are all as the review found them.

---

## What this lane did not do

- **The 0 x 0 focus stop inside Stash's `GridCard`** is Stash's own
  markup and went to the ledger's environment notes, as the prompt
  directed.
- **`useEscapeToReturn` on the More actions door.** The performer page
  now shares the edit contract with the tag and group pages and still
  differs on the other door. That is the new ledger row, and it wants one
  decision across five surfaces rather than a fourth verbatim copy of the
  same file.
- **The ledger's other open rows** (the card's dashes, the T6 ruling, the
  tokens, the grid items) are other lanes' or wait on a ruling.

## What the lane template got wrong, or did not say

1. **A dev CSS plugin cannot show a REMOVED declaration going away.** The
   template says so; what it does not say is what to do instead. A second
   sheet in the same dev plugin that RESTATES the edit's effect
   (`margin-left: 0` where the repo deletes `margin-left: auto`) is
   enough, provided the repo stays the source of truth and the log says
   the two are being kept in step by hand.
2. **`elementFromPoint` only answers inside the viewport**, so a touch
   target below the fold measures as its own box and the band looks
   absent. Scroll the control to the middle of the screen first. This
   cost one wrong reading of N6 that said the fix had not applied while
   the computed style said it had.
3. **A resize sweep needs a real viewport change.** `probe.js` sizes the
   window once at launch, and a ResizeObserver fault only shows on a
   resize. This lane's copy took a `{"resize": "968x900"}` step
   (`Emulation.setDeviceMetricsOverride` plus a settle), a
   `{"hover": "<selector>"}` step for a pointer move that is not a click,
   and a `{"type": {"sel": ..., "text": ...}}` step for a form that
   disables its own Save until it is dirty. All three belong in
   `tools/measure/probe.js` with the rig additions the ledger already
   lists.
4. **A floor expressed as a width is a breakpoint in disguise.** The
   first attempt at N1 put a `14ch` floor on the name's BOX and pushed
   the icons onto a second line at 1440, where they fit exactly. The
   working answer put the floor on the ink instead (`flex: none` plus
   `max-width: 100%`), which has no width in it at all.
