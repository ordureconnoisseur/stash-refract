# entitygrids-ship-2 build log

Review round 6 passed the studio, tag, group, gallery and image grids as
defaults and raised three items. This lane closes finding 1 of
`docs/briefs/review6-entitygrids/REVIEW.md`: on a group card the
related-group chip had no destination where Stash's has two. Branch
`entitygrids-ship-2`, worktree
`C:\Users\ethork\Projects\stash-refract-entitygridsship2`, based on
`entity-pages` at `68e4912`. Only `grid-entities/` changed, plus this log and
its shot. `layout.ts` is shared with `grid` and `grid-scenes` and was not
touched; neither was `css/`, `refract.js`, `grid/src` or
`grid-entities/src/style.css`.

## Environment

- **ONE dev plugin, and the second one was checked for rather than assumed.**
  The theme ships this bundle, so the JS needs an id that sorts AFTER
  `refract` to load first and win `patch.instead`: `refract-zzzz-eg2-dev`,
  carrying only `refract-entitygrids.js`. No CSS dev plugin, because this
  lane changes no CSS at all: `grid-entities/src/style.css` is untouched and
  the built `refract-entitygrids.css` hashes `aa2b6ab88d78` before and after
  the change, which is the same hash `docs/briefs/entitygrids-ship/BUILD_LOG.md`
  records. A CSS dev plugin can only win a tie and there is no declaration to
  tie.
- **A hand-over is invisible without proof**, so every run carries
  `pre-first-wins.js`, which keeps the FIRST registration of each of the five
  patch points and drops every later one. Every run reports **dropped 5,
  kept 5**, and the stacks name the two copies:

      kept    ... at http://127.0.0.1:9998/plugin/refract-zzzz-eg2-dev/javascript:1084
      dropped ... at http://127.0.0.1:9998/plugin/refract/javascript:29230

  so the copy under every number below is this lane's and the one stood down
  is the theme's.
- Probe port **9257**, `PROBE_LANE=entitygrids-ship-2`, fresh copies of the
  current `tools/measure/probe.js` and `stamped.sh` with 9223 changed to 9257
  and nothing else. Checked rather than claimed: `sed 's/9223/9257/g'` over
  today's `tools/measure/` copies is byte-identical to the copies the runs
  used. `tools/measure/entity/` sits beside them because `stamped.sh` reads
  `entity/pre-light.js` from its own directory. No private probe feature was
  written: the pointer work is the shared `PROBE_HOVER` and `PROBE_ACTIONS`,
  the clicks the shared `PROBE_CLICKS`-style `PROBE_ACTIONS`, the Tab walk the
  shared `PROBE_KEYS` (`Tab` is one of its named keys), the widths the shared
  dimension argument, the conditions the shared `LITE` prescript.
- Prescripts in order: `pre-first-wins.js`, `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js`, `pre-clear.js`, then the fixture, then at most one seed.
  **The canvas runs carry no seed**: the switch defaults on in 1.25.0,
  `pre-clear.js` removes the key, and every canvas run below reports
  `localStorage.getItem('refract.webglEntityGrids') === null`. The DOM control
  runs report `"0"`. Every prescript ends with a semicolon.
- The harness printed `[build measured: a52bc6fe1390]` on every run in this
  log, which is the deployed theme after the overseer's
  `f94b3a1` tokens change; `DEPLOYED_FROM.txt` holds no line this lane wrote
  and `C:\Users\ethork\.stash\plugins\refract\` was never written.
- One server: the user's library behind the auth proxy on **:9998**, read
  only, the write guard on every run. The guard swallowed exactly **one** op
  per run on both builds and it was stash-tv's own
  `ConfigurePlugin{plugin_id:"stash-tv"}` app-state write, the same one the
  previous lane recorded. Nothing of this lane's reached the server.
- `tools/` is a junction that does not follow a worktree and was linked
  before the first commit, along with the `CLAUDE.md` hard link.

### The fixtures, and why there are three

This library has ONE group ("fart") with no containing groups and no
sub-groups, so all three shapes finding 1 is about are fixtured on the READ
path, with the fixtures the review itself used:

| shape | fixture | reports |
|---|---|---|
| containing 1, sub 0 | `pre-relfx.js` | `{studios: 0, galleries: 0, groups: 1}` |
| containing 1, sub 2 | `pre-relfx.js` + `pre-n4both-cfg.js` + `pre-n4both.js` | `{groups: 1, subs: 2, dropContaining: false}` |
| containing 0, sub 2 | `pre-relfx.js` + `pre-n4subsonly-cfg.js` + `pre-n4both.js` | `{groups: 1, subs: 2, dropContaining: true}` |

Each rewrites the GraphQL response in the browser before Apollo caches it, so
Stash's DOM card and the canvas card are handed the SAME record, and each
reports how many records it touched, so a run that measured an unfixtured
page cannot be mistaken for one that measured a fixtured one. Nothing is
written, on the server or in the browser's storage.

## The finding

Stash's `RelatedGroupPopoverButton` is one `button.minimal` holding a film
mark and then TWO independent `Link`s: `ContainingGroupsCount`, a
`HoverPopover` of `GroupTag`s over `makeContainingGroupsUrl`, and
`SubGroupCount`, a tooltip over `makeSubGroupsUrl`. The canvas drew ONE chip
for the SUM with `href: null`. Measured on the old build (`ff6981aea856`,
redeployed to the dev plugin for these three readings):

| | before, canvas | the DOM |
|---|---|---|
| chip, containing 1 sub 0 | 757.55, 531.53, **20.70 x 24** | 728.67, 529.02, **78.63 x 29** |
| chip, containing 1 sub 2 | 755.97, 531.53, **23.88 x 24** | 714.02, 529.02, **107.95 x 29** |
| chip, containing 0 sub 2 | 755.97, 531.53, **23.88 x 24** | 726.78, 529.02, **82.42 x 29** |
| the tag chip beside it (cont) | 692.61 | 663.72, the review's **28.89** offset |
| card height at 390 | **333.44** | **369.44** |
| a real click, containing 0 sub 2 | route stays **`/groups?sortby=name`**, **0** popovers | the anchor's filtered list |

The 390 row is a divergence nobody had measured: the DOM's count row needs
174.61 in a 169.11 box once the related chip is its real 78.63 wide, so
Stash wraps it onto a second line and the card grows by a line and a gap.
The canvas's chip was 20.70 wide, the row fitted, and the card was **36px
short of the DOM's** in every one of the three shapes.

## What Stash draws, part by part, off the live card

Every number here is off a live group card on `/groups` at 1440, and every
one of them is identical at 390 and in light. The button is the same
Bootstrap button the tag count is (round 5's N3), because `.related-group-*`
classes appear in none of `css/*.css` and `08_misc_mid.css`'s compact
treatment targets a `.tag-count` WRAPPER:

| part | measured |
|---|---|
| `button.minimal.btn.btn-primary` | 78.63 / 82.42 / 107.95 x **29**, `inline-block`, `padding: 3px 10.5px`, `border: 1px solid rgba(0,0,0,0)`, `border-radius: 12px`, `font: 600 14px/21px "Albert Sans"`, transparent background, no shadow, no blur |
| the film `svg` | **17.5 x 14** at chip top **+6.75**, `margin: 0 7px 0 5.6px`, `viewBox 0 0 448 512`, ink 12.25 x 12.25 at +2.62, +0.87 inside its own box, colour rgb(192,132,252) dark and `color(srgb 0.317059 0.11 0.504706)` light |
| `div.containing-group-count` | the half's width x **21** at **+4**, `inline-block`, and this is what the popover hangs on |
| `a.related-group-count` | the half's width x **17** at **+6**, `display: inline`, colour rgba(255,255,255,0.85) dark and rgba(0,0,0,0.85) light |
| the count `span` | "1" **4.53** wide, "2" **8.33**, at 600 14px; baseline at **+19** (`fontBoundingBoxAscent: 13` under a span top of +6) |
| the arrow `svg` | **17.5 x 14** at **+6.75**, `margin: 0 3.5px 0 0`, `viewBox 0 0 320 512`, ink 6.57 x 11.81, colour **rgb(191,204,214) in BOTH modes** |

and the widths are that arithmetic exactly:

    1 + 10.5 + 5.6 + 17.5 + 7 + (4.53 + 17.5 + 3.5) + 10.5 + 1 = 78.63
    the same plus (8.33 + 17.5 + 3.5)                          = 107.96 (measured 107.95)
    the same with the sub half alone                           = 82.43 (measured 82.42)

Two of those numbers were traps.

**The svg box is WIDER than its viewBox's aspect.** All three marks report
17.5 x 14 on a 14px row for two different viewBox aspects (0.875 and 0.625),
which is 1.25em x 1em both times, so FontAwesome's own stylesheet is giving
the element a fixed width and the path is letterboxed inside it
(`xMidYMid meet`). `icons.ts` said in a comment that "a FontAwesome icon
keeps its own aspect, so the 448x512 box glyph is 0.875em wide"; that is the
ink, not the advance, and a film mark advanced at its ink width would put
every mark after it 5.25px left of the DOM's. `Glyph.em` now carries the
element's own width and `drawGlyph` centres the content in it.

**The arrows carry a transform and it is part of the glyph.** Stash draws
them with FontAwesome's `transform="shrink-4"`, which renders as
`path transform="translate(-160 -256)"` inside `g scale(0.75)` inside
`g translate(160 256)`, read off the live elements with `getScreenCTM`: the
path's CTM scale is 0.0205078125 against the svg's own 0.02734375, which is
that 0.75 to the digit. It composes to `0.75x + 40, 0.75y + 64` and is baked
into the Path2D once at module load.

**And the marks are not centred in the row.** A FontAwesome icon carries
`vertical-align: -0.125em` against the button's 21px line box, so its box
sits at +6.75 in a 29px chip, 0.75px ABOVE the chip's middle where the row's
own centring would put it.

**Three inks in one chip**, and only light mode separates two of them: the
film mark takes the count row's own `--accent-ink` like every other chip, the
counts take the card's caption link (`rgba(var(--fg-rgb), 0.85)`), and the
arrows take `rgb(191,204,214)`, which is not a Refract token at all. That is
Bootstrap's `$text-muted` compiled into Stash's own
`.related-group-count .fa-icon { color: $text-muted }`, and nothing in `css/`
repoints it, so it is the same value in dark and light. Measured in both.

## After: the three shapes against the DOM

The chip's own hit element is positioned from the same walk and the same
widths the plate baker draws with, so its box IS the drawn chip's box. Twelve
conditions, three shapes by two widths by two modes, canvas against the DOM
control on the same fixture:

| shape | width | mode | the DOM's chip | the canvas's | delta |
|---|---|---|---|---|---|
| cont 1, sub 0 | 1440 | dark | 728.67, 529.02, 78.63 x 29 | **728.59, 529.03, 78.61 x 29** | 0.08, 0.01, 0.02, 0.00 |
| cont 1, sub 0 | 1440 | light | 728.67, 529.02, 78.63 x 29 | **728.59, 529.03, 78.61 x 29** | 0.08, 0.01, 0.02, 0.00 |
| cont 1, sub 0 | 390 | dark | 66.63, 420.13, 78.63 x 29 | **66.63, 420.13, 78.61 x 29** | 0.00, 0.00, 0.02, 0.00 |
| cont 1, sub 0 | 390 | light | 66.63, 420.13, 78.63 x 29 | **66.63, 420.13, 78.61 x 29** | 0.00, 0.00, 0.02, 0.00 |
| cont 1, sub 2 | 1440 | dark | 714.02, 529.02, 107.95 x 29 | **713.94, 529.03, 107.94 x 29** | 0.08, 0.01, 0.01, 0.00 |
| cont 1, sub 2 | 1440 | light | 714.02, 529.02, 107.95 x 29 | **713.94, 529.03, 107.94 x 29** | 0.08, 0.01, 0.01, 0.00 |
| cont 1, sub 2 | 390 | dark | 51.97, 420.13, 107.95 x 29 | **51.97, 420.13, 107.94 x 29** | 0.00, 0.00, 0.01, 0.00 |
| cont 1, sub 2 | 390 | light | 51.97, 420.13, 107.95 x 29 | **51.97, 420.13, 107.94 x 29** | 0.00, 0.00, 0.01, 0.00 |
| cont 0, sub 2 | 1440 | dark | 726.78, 529.02, 82.42 x 29 | **726.70, 529.03, 82.41 x 29** | 0.08, 0.01, 0.01, 0.00 |
| cont 0, sub 2 | 1440 | light | 726.78, 529.02, 82.42 x 29 | **726.70, 529.03, 82.41 x 29** | 0.08, 0.01, 0.01, 0.00 |
| cont 0, sub 2 | 390 | dark | 64.73, 420.13, 82.42 x 29 | **64.73, 420.13, 82.41 x 29** | 0.00, 0.00, 0.01, 0.00 |
| cont 0, sub 2 | 390 | light | 64.73, 420.13, 82.42 x 29 | **64.73, 420.13, 82.41 x 29** | 0.00, 0.00, 0.01, 0.00 |

and the halves, which are the anchors the finding is about:

| shape | width | half | the DOM's `a.related-group-count` | the canvas's `a.refract-eg-count` | delta | href |
|---|---|---|---|---|---|---|
| cont 1, sub 0 | 1440 | containing | 770.27, 535.02, 25.53 x 17 | **770.20, 535.03, 25.52 x 17** | 0.07, 0.01, 0.01, 0.00 | identical |
| cont 1, sub 0 | 390 | containing | 108.22, 426.13, 25.53 x 17 | **108.23, 426.13, 25.52 x 17** | 0.01, 0.00, 0.01, 0.00 | identical |
| cont 1, sub 2 | 1440 | containing | 755.61, 535.02, 25.53 x 17 | **755.53, 535.03, 25.52 x 17** | 0.08, 0.01, 0.01, 0.00 | identical |
| cont 1, sub 2 | 1440 | sub-groups | 781.14, 535.02, 29.33 x 17 | **781.06, 535.03, 29.31 x 17** | 0.08, 0.01, 0.02, 0.00 | identical |
| cont 1, sub 2 | 390 | containing | 93.56, 426.13, 25.53 x 17 | **93.58, 426.13, 25.52 x 17** | 0.02, 0.00, 0.01, 0.00 | identical |
| cont 1, sub 2 | 390 | sub-groups | 119.09, 426.13, 29.33 x 17 | **119.09, 426.13, 29.31 x 17** | 0.00, 0.00, 0.02, 0.00 | identical |
| cont 0, sub 2 | 1440 | sub-groups | 768.38, 535.02, 29.33 x 17 | **768.30, 535.03, 29.31 x 17** | 0.08, 0.01, 0.02, 0.00 | identical |
| cont 0, sub 2 | 390 | sub-groups | 106.33, 426.13, 29.33 x 17 | **106.33, 426.13, 29.31 x 17** | 0.00, 0.00, 0.02, 0.00 | identical |

Light is byte-identical to dark in every one of those boxes, so the light
rows are not repeated. **The worst single delta over all twelve conditions
and every box in them is 0.08px**, under the brief's 0.1, and it is not the
chip: the WIDTHS agree to 0.02 and the 0.08 is the centred row's own
position, moved by the two plain chips beside it, which measure 23.88 and
57.94 against the DOM's 24.03 and 57.95. That is the text-metric row already
on the ledger, and at 390, where the related chip has its own line and those
two are not on it, every position agrees to 0.02.

"identical" above is a character-for-character comparison of the two builds'
`href` attributes, which is Stash's own `makeContainingGroupsUrl` and
`makeSubGroupsUrl` through `PluginApi.utils.NavUtils` on the canvas side:

    containing:  /groups?c=(%22type%22:%22sub_groups%22,%22modifier%22:%22INCLUDES%22,
                 %22value%22:(%22items%22:%5B(%22id%22:%221%22,%22label%22:%22fart%22)
                 %5D,%22excluded%22:%5B%5D,%22depth%22:0))&sortby=name
    sub-groups:  the same with %22containing_groups%22

Labels: **"1 Containing Group"** on the up-arrow half and **"2 Sub-Groups"**
on the down-arrow half, each on its own anchor's `title`, through Stash's own
catalogue. The chip's own button keeps the joined string
**"1 Containing Group, 2 Sub-Groups"** so a pointer over the film mark still
says what the chip is; Stash's button has no name there at all, which is the
one place this is more than the DOM rather than the same.

### And the card follows

| shape | width | the DOM's card | the canvas's hit rect | delta | before |
|---|---|---|---|---|---|
| all three | 1440 | 415.78 | **415.80** | 0.02 | 415.80 |
| all three | 390 | 369.44 | **369.44** | **0.00** | **333.44**, 36.00 short |

At 390 the count row now wraps where the DOM's wraps, two lines and a 7px
gap, and the card is the DOM's to the hundredth.

## The clicks, four anchors, both builds

A real pointer press and release at each anchor's own centre, the SAME point
on both builds because the boxes agree to 0.08px, then the route read back:

| shape | anchor clicked | the canvas's route | the DOM's | Stash's own filter chip after |
|---|---|---|---|---|
| cont 1, sub 0 | containing | `/groups?c=(...sub_groups INCLUDES 1 fart...)&sortby=name` | **identical** | "Sub-Groups includes fart" |
| cont 1, sub 2 | containing | the same | **identical** | "Sub-Groups includes fart" |
| cont 1, sub 2 | sub-groups | `/groups?c=(...containing_groups INCLUDES 1 fart...)&sortby=name` | **identical** | "Containing Groups includes fart" |
| cont 0, sub 2 | sub-groups | the same | **identical** | "Containing Groups includes fart" |

Zero console errors on every run, and the only swallowed op the stash-tv one.
The relationship names read backwards on purpose: `makeContainingGroupsUrl`
filters on `sub_groups INCLUDES this group`, which IS the list of groups that
contain it, and both builds send the same URL and get the same chip.

The before reading for the shape the finding named, on `ff6981aea856`: a real
click at the old chip's centre left the route at **`/groups?sortby=name`**
and opened **0** popovers.

## The pixels

Whole-frame shots, canvas against the DOM control on the same fixture, the
both shape at 1440, with two chips on the same card as controls because a
number without one says nothing:

| region | dark | light | before, dark | before, light |
|---|---|---|---|---|
| the related chip, `714, 529, 108 x 29` | **3.42** | **3.10** | 15.31 | 16.92 |
| the whole count row, `607, 525, 226 x 38` | **2.20** | **2.28** | 9.01 | 10.69 |
| the whole card, `607, 167, 226 x 416` | **0.46** | **0.25** | 1.08 | 1.02 |
| the scene chip (control, unchanged) | 6.11 | 8.71 | | |
| the tag button (control, unchanged) | 0.95 | 1.44 | | |

(mean absolute difference in grey levels, the before columns measured on
`ff6981aea856` against the same DOM control.) The new chip agrees with the
DOM better than the scene chip beside it,
which nothing has flagged, and the ink bounding box inside the chip's box is
`733, 537, 68 x 12` on the DOM against `733, 536, 69 x 13` on the canvas in
dark and `733, 536, 68 x 14` against `733, 536, 68 x 13` in light: the same
left edge, the same width to a pixel, and a top that moves one row with the
antialiasing rather than systematically. Maxima are 146 to 161, all of them
on the vertical edges of the film mark and the arrows, which is the SVG
rasteriser against Path2D.

Shot: `shots/rel-chip-sbs.png`, five strips top to bottom: canvas dark, DOM
dark, canvas light, DOM light, and the same crop on the build before this
lane, where the chip that should be in that box is 42px to the left of it.

## The tab order and the ring

95 real Tabs with every `focusin` recorded, the both shape at 1440 dark, both
builds. **21 pre-grid stops on both.** Then, per card:

| the canvas | the DOM |
|---|---|
| `A.refract-eg-hit` | `INPUT.card-check` |
| `BUTTON.refract-eg-check` | `A.group-card-header` |
| `BUTTON.refract-eg-count` "2 Scenes" | `A` (the title) |
| `BUTTON.refract-eg-count` "3 Tags" | `BUTTON.minimal.btn.btn-primary` (scenes) |
| `BUTTON.refract-eg-count` "1 Containing Group, 2 Sub-Groups" | `BUTTON.minimal.tag-count.btn` |
| **`A.refract-eg-count` "1 Containing Group"** | `BUTTON.minimal.btn.btn-primary` (related) |
| **`A.refract-eg-count` "2 Sub-Groups"** | **`A.related-group-count`** |
| `A.group-tag` (the list's own link) | **`A.related-group-count`** |

Eight stops each. Both halves are in the tab order, in the button's own
order, immediately after the chip they belong to. Every canvas stop reports
`rgb(192, 132, 252) solid 2px` with `outline-offset: 2px` and
`:focus-visible` true, which is the house ring; the two new anchors take it
at `border-radius: 6px` like every other chip target. The eighth canvas stop
is the popover's own link, reachable because a chip opens its list on focus
as well as on hover (`chips.ts`); on Stash's own card that list is
pointer-only, so this is one stop the DOM does not have and cannot lose.

## The four proofs from entitygrids-ship, re-run

### Resting-row parity

Whole-frame mean absolute difference over row 1 (`0, 120, 1440 x 340`),
canvas against DOM, 1440, no seed, no fixture. All five routes, because
`glyphWidth` and `drawGlyph` are shared by every glyph on every card and a
claim that only the group card moved has to be shown rather than argued:

| route | dark | the ship log | light | the ship log |
|---|---|---|---|---|
| `/studios?perPage=250` | **1.38** | 1.38 | **1.36** | 1.36 |
| `/tags?perPage=250` | **2.64** | 2.64 | **2.25** | 2.25 |
| `/groups` | **0.04** | 0.04 | **0.00** | 0.00 |
| `/galleries` | **2.71** | 2.71 | **3.12** | 3.12 |
| `/images` | **4.69** | 4.69 | **4.24** | 4.24 |

Unchanged to two decimal places on all five. (`/groups` unfixtured is the one
real group, which has neither relationship, so this row is a control rather
than a reading of the change; the fixtured card is in the pixels table
above.)

### Tilt

`/studios?perPage=250` at 1440 dark, a real pointer at (25, 150):

| | drawn card | hit rect | corners outside |
|---|---|---|---|
| the DOM card | 7.02, 133.10, 288.11 x 301.16, `matrix3d(1.03495, ...)`, 250 glare nodes | | |
| the canvas | **7.03, 133.11, 288.09 x 301.16**, rotateX -5.60 rotateY 5.58 | **7.03, 133.13, 288.08 x 301.14** | **0** |

Identical to the ship log.

### Popover

The list behind the containing half, a real pointer onto its centre.

| condition | the canvas | the DOM |
|---|---|---|
| under the tilt | **676, 568, 219.77 x 137.45** | 677, 572, 219.77 x 137.45 |
| under **lite**, where nothing tilts or scales | **673, 561, 219.77 x 137.45** | **673, 561, 219.77 x 137.45** |

Same class (`fade hover-popover-content show popover bs-popover-bottom`),
same background `rgba(20, 20, 24, 0.97)`, same 12px radius, same z-index
1060, portalled to `BODY` on both, same one item `fart (part one)` with the
same two hrefs character for character (`/groups/1` and the
containing-groups filter).

**The 4px under the tilt is the reference's, not the list's**, and that is
worth writing down because the first version of this change was 6px out and
the cause was mine. Popper places the list about 7px under its reference's
bottom, and Stash's reference is not the link: `ContainingGroupsCount` wraps
it in `HoverPopover`'s own trigger div, `.containing-group-count`, which is
**21 tall at +4** against the link's **17 at +6**. Anchoring the list on the
link put it 6px high. Both boxes are now drawn: the link's is the target and
the trigger's is the reference (the popover's stage element, which draws
nothing and takes no pointer, is positioned over it and joins the card's
targets so it grows with the card on hover). Under lite the two references
are 770.20, 533.03, 25.52 x 21 against 770.27, 533.02, 25.53 x 21, and the
popovers are then the same box to the pixel. Under the tilt the DOM's
projected reference is 27.43 x 22.92 at 542.02 where the canvas's scaled one
is 26.54 x 21.84 at 539.35, which is the hit-layer-against-tilt divergence
N5 already records, and the 4px follows from it.

The studio card's tag popover, as a control that nothing else moved:
**87, 414, 134 x 203.73** against the DOM's 87, 415, 134 x 203.73, three
items, hrefs identical. The ship log's own figure.

### Fade

The studio overlay's hover fade. `/images` filtered to studio 2358 at 1440
dark under **lite**, card 1's overlay, region `500, 150, 66 x 24`:

| build | at rest | hovered | mean absolute difference |
|---|---|---|---|
| DOM | bbox 502, 150, 64 x 20, **463** lit, computed `opacity: 0.75` | bbox 561, 150, 5 x 6, **16** lit, `opacity: 0` | **41.06** |
| canvas | bbox 503, 150, 63 x 20, **435** lit | bbox 560, 150, 6 x 6, **18** lit | **40.85** |

and the control, card 2's overlay, hovered on neither build: **0.00** on
both, max 0. Every figure identical to the ship log's.

## What changed in the code

- `icons.ts`: `Glyph.em`, the element's own width where the stylesheet makes
  the box wider than the viewBox's aspect, honoured by `glyphWidth` (the
  advance) and by `drawGlyph` (the letterbox). Three new glyphs, `film`,
  `arrowUp` and `arrowDown`, each path read off the live element, the arrows
  with `shrink-4` baked in through `Path2D.addPath` and a matrix.
- `spec.ts`: `ChipSegment`, `Chip.segments`, and the button form's own
  measured numbers (`BTN_FA_TOP`, `BTN_TEXT_BASE`, `ARROW_MR`, `ARROW_INK`,
  `SEG_TOP`, `SEG_H`, `SEG_WRAP_TOP`, `SEG_WRAP_H`). The group case builds
  one segment per half, in the button's order, each with its own href off
  NavUtils and its own label; the list stays on the containing half.
- `plate.ts`: `segmentWidth`, the segmented branch of `chipWidth`, the
  segmented branch of `drawChipLine` (three inks, the marks at +6.75, the
  counts on the +19 baseline), and `segmentHits`, which puts one hit per half
  after the chip's own so the halves take the pointer where they overlap it.
- `grid.ts`: one code path for a chip hit and a half hit, reading the half's
  href, label and list where there is one; the popover's stage positioned
  over Stash's own trigger box and passed as the list's reference.
- `chips.ts`: `ChipHostView.target`, the reference where it is not the
  control.
- No CSS. `a.refract-eg-count` and `.refract-eg-count:focus-visible` already
  existed for the linked chips on the other four cards.

## For the overseer and the ledger

- **The switch copy is now true again.** Review round 6's finding 3 said the
  "Same cards" sentence in `refract.js` line 3468 was one click short of true
  because of finding 1. It is not short any more: every destination Stash's
  group card reaches, the canvas card reaches, with the same URL. `refract.js`
  needs no change and this lane did not touch it.
- **The tag chip's own FontAwesome mark is 0.75px low, and it is not this
  lane's row.** Measured while measuring the film mark: the DOM's
  `button.minimal.tag-count` svg sits at chip top +6.75 exactly as the film
  mark does (680.81, 535.77 in a chip at 529.02), and `drawChipLine` centres
  it at +7.5 for every non-segmented chip. The constant that fixes it,
  `BTN_FA_TOP`, now exists; applying it would move a mark on a card round 6
  passed, so it is recorded here with the number rather than changed.
- **The count row's wrap threshold is not the DOM's.** The canvas wraps
  against `cardW - 2 x SECTION_PAD_X` (202.20 at 1440, 147.31 at 390) where
  `.card-popovers` is `cardW - 2` (224 and 169.11). The centres agree, so the
  row lands in the same place, and on all three shapes here the two
  thresholds give the SAME wrap, which is why the 390 card now agrees
  exactly. A row between 147.31 and 169.11 wide would wrap on the canvas and
  not on the DOM. Unmeasured for the other four card types.
- **`icons.ts`'s "a FontAwesome icon keeps its own aspect" comment was
  wrong**, and the organized chip (`448 x 512`, no `em`) is drawn on that
  assumption on gallery and image cards. If its live svg also measures 1.25em
  wide, that chip is 5.25px narrow and its row is centred, so every mark in
  it moves. Not measured here, because no shape on this library's gallery or
  image cards carries it in the three conditions this lane was measuring.

## The build every number above describes

| file | sha256, first 12 |
|---|---|
| `grid-entities/dist/refract-entitygrids.js` | **465e9fbd9d66** |
| `grid-entities/dist/refract-entitygrids.css` | **aa2b6ab88d78**, unchanged |

checked four ways before the measurement runs: the file in the tree, the file
in the dev plugin, the git blob with `\r` stripped, and the tree with `\r`
stripped, all `465e9fbd9d66`. Commit `6fd960c`.

## Clean-up

- Dev plugin `refract-zzzz-eg2-dev` removed and `mutation { reloadPlugins }`
  run afterwards. No CSS dev plugin was ever created.
- **The theme's own deploy directory was never written.** Every run reported
  the same harness fingerprint and `DEPLOYED_FROM.txt` carries no line of
  this lane's.
- No stray Chrome left on port 9257.
- `{ configuration { ui } }` after the runs: **52** refract keys, no `own*`
  key, no `webgl*` key, and `lightMode`, `liteMode` and `accent` all absent,
  which is where the last five lanes left it.
- Nothing was written to the library. No group was written; the three
  fixtures are on the READ path only and each reports how many records it
  touched. The write guard swallowed one op per run and it was stash-tv's.

## What the template got wrong for this lane

- **"A CSS dev plugin must ship the whole tail of the theme's stylesheet
  list."** The previous lane already narrowed this to "check for the tie
  first". Narrower still: a lane that changes no CSS needs no CSS dev plugin
  at all, and the cheap proof is the built stylesheet's hash before and after
  the change. Two dev plugins is the rule for a lane that changes both
  halves, not for every lane in a shipped bundle.
- **A hit element's box is only the drawn box while the two are computed from
  one walk.** That is the bundle's own design and it is what let twelve
  conditions be measured without reading a single pixel for the geometry, but
  it also means a lane that adds a hit whose position it computes SEPARATELY
  would be measuring its own arithmetic. The new halves are positioned by
  `plate.ts` from the same widths `drawChipLine` advances by, and the pixel
  table is there because that identity is an argument and not a measurement.
