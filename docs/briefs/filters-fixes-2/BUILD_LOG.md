# filters-fixes-2 lane

Fixes for the round-2 review of the filter sheet and the Filters tab
(`review-review2-filters`, commit 6573007,
`docs/briefs/review2-filters/REVIEW.md` on that branch) under the overseer's
rulings on its design calls.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-filtersfix2` |
| Branch | `filters-fixes-2` from `entity-pages` at a74c620 |
| Probe port | 9243, `PROBE_LANE=filters-fixes-2` |
| Rig | `scratchpad\ff2\`: round 2's probe copy (it carries `key`, `type`, `rate` and `drag` steps) and `stamped.sh`, 9238 changed to 9243; round 2's `pre-rv.js` read-only helpers appended after the shared prescript |
| Serving | the substituting proxy (`subproxy.js`) on :9283 over the auth proxy :9998, building `/plugin/refract/javascript` and `/plugin/refract/css` from this worktree's `refract.yml`. Nothing was deployed; every run prints this tree's HEAD, a dirty count and a hash of `refract.js` plus `css/*.css` |
| Prescript | the shared `scratchpad\pre-all.js`, unedited, on every run, then `pre-rv.js`; `pre-lite.js` and `entity/pre-light.js` where named |
| Instance | purple accent, playing-card performers, stars, not lite, WebGL grids on |
| Files | `refract.js` (the filter sheet's pane functions and the phone Sort and view sheet), `css/04_filters.css` (the sheet and tab blocks), `css/12_mobile.css` (the Sort and view sheet's shut state). Nothing in the multiview, dock or More-sheet code, nothing in `pages-create` |
| Commits | `174d734` the filter sheet and tab, `1684b12` the phone sheet's keyboard, then this log, the frames and the ledger |

Every run carried `PROBE_SCROLLBARS=1`. 390 runs are mobile emulation; 600
and up are desktop windows (`PROBE_NO_MOBILE=1` where a run resized below
600). Travel was recorded at an animation playback rate of 0.1, eight
samples 230ms apart per direction, each reading the sheet's and the tab's
live rects and every toolbar control under the tab in one evaluation.

"Before" is the live deploy at a74c620's parent build (fingerprint
`bf96766071cf`, the build round 2 measured), read through :9998.

---

## 1. What changed

### R1. The sheet's scrollbar belongs to the sheet

The open tab's 24px hit strip used to reach back over the sheet's edge,
which on a long sheet is the scrollbar track. It now reaches outward, the
same as the closed tab's. Where a toolbar control would sit within that
outward reach (901 to about 1050), the tab is not beside the toolbar at all
(the 968 row below), so the strip never lands on a control either.

Proof, `/scenes`, every section expanded (11, 2,929px of content), sheet
scrolled to the top, thumb at the top of the track, real CDP input:

| width | `elementFromPoint` x 251 to 259 at the tab's height | real drag on the thumb, down 200px | real click there |
|---|---|---|---|
| 1440 (y 105) | sheet at every x; x 261 is the tab | `scrollTop` 0 to 717, sheet open | sheet stays open |
| 968 (y 190, tab low) | sheet | 0 to 717 | stays open |
| 900 (y 50) | sheet | 0 to 725 | stays open |
| 807 (y 50) | sheet | 0 to 725 | stays open |
| 600 (y 50) | sheet | 0 to 732 | stays open |

Before (round 2): at 1440 x 252 to 260, y 100 returned the tab, the same
drag left `scrollTop` at 0 with focus on the tab, and the click closed the
sheet. Frame: `shots/r1-968.png`.

### The 968 row: the open tab drops below a crowded toolbar

Between 901 and about 1050 Stash drops the toolbar's search field while the
sheet is open and the toolbar re-centres onto the open tab's line. Measured
open at 968 before: `/performers` saved-filter dropdown 247.6 to 277.6 under
the tab's 261 to 277.7; `/scenes` Filter button from 264.6 with its badge
standing out above the tab; `/tags` and `/studios` dropdown from 270.9; the
same on performer 705's and tag 350's Scenes tabs. Width sweep of the first
toolbar control's left edge with the sheet open:

| route | 1440 | 1200 | 1100 | 1050 | 1000 | 968 | 930 | 901 | 900 and below |
|---|---|---|---|---|---|---|---|---|---|
| `/performers` | 410 | 364 | 314 | 289 | 264 | 248 | 229 | 214 | search field from 22.5, nothing at 261 to 278 |
| `/tags` | 433 | 387 | 337 | 312 | 287 | 271 | 252 | 237 | same |

`refract.js` (refractPlaceOpenTab) reads the toolbar when the sheet opens,
and again on a resize while it is open. Any visible control whose box comes
within the tab's hit strip plus 12px (x 261 to 297) marks the pane
`data-refract-tab="low"`. Low, the tab takes its closed pair moved down by
the toolbar's height plus 8px (the phone rule's recipe), so the travel is a
straight drop with the slide. The sheet gets a floor
(`--refract-sheet-floor`) that keeps the low tab 16px clear of its bottom
corner at every scroll position.

| 968, after | tab resting / stuck | toolbar resting / stuck | sheet | controls under the tab |
|---|---|---|---|---|
| `/performers` | 170.5 to 236.5 / 119 to 185 | 121.5 to 162.1 / 70 to 110.6 | 68.6 to 379.6 | 0 |
| `/scenes` | same | same | 68.6 to 587.1 | 0 |
| `/tags` | same | same | 68.6 to 252.6 (was 213.6; floor 184) | 0 |
| `/studios` | same | same | 68.6 to 296.6 | 0 |
| performer 705, Scenes tab | 119 to 185 stuck | 70 to 110.6 | 68.6 to 587.1 | 0 |

The tab clears the toolbar by 8.4px resting and stuck. `/tags` is the only
sheet short enough to need the floor: it grows by 39px of its own glass,
and the tab sits 16px above its foot. So the "too short" case never arises
and the tab is always low in the band; nothing pokes out around it on any
route. At 1050 `/performers` and `/scenes` are low and `/tags` and
`/studios` are not (their dropdown starts at 311.9); at 1100 only `/scenes`
is low (Filter button at 296.6); at 900 and below no route is. Frame:
`shots/r1-968.png` (the Filter button and its "1" clear of the tab).

### N2. An entity tab's sheet opens where it can be seen

A real click on a shut tab whose sheet would not fit where it is (its top
above the window, or its bottom past its own sticky line plus its
max-height) is held. The page scrolls so the list's toolbar sits on its
sticky line, and Stash's own toggle is clicked once the scroll has ended
(`scrollend`, with a 900ms ceiling). Under reduced motion the scroll is
instant and the open follows at once. A sheet that already fits opens
where it is.

| performer 705, Scenes tab | before | after |
|---|---|---|
| 1440 x 900, scroll 0, real click | sheet 773.5 to 1292, 126px on screen, page does not move | smooth scroll 0 to 705 over about 420ms (162, 578, 673, 704, 705), toolbar lands on 70, then the sheet slides in at 68.6 to 587.1, focus in its search field |
| 1440, scrolled to 705 (sheet fits) | | no scroll, opens in place |
| 1440, reduced motion | | first sample already open at x 12, page at 705 |
| 968, scroll 200 | page jumps about 500px when Stash focuses the search field | smooth 200 to 863, then opens at 68.6 to 587.1 |
| 600, scroll 700 | | smooth 700 to 1356, opens at 12 to 557.9 |

### N3. The dot is the badge

The dot and its spoken count are now `filter.count()` from Stash's own
toolbar badge and nothing else; the default-filter subtraction and the
UI-config read it needed are gone.

| | badge | dot | accessible name |
|---|---|---|---|
| `/scenes` (default carries one path criterion), 1440 | 1 | 1, painted | Filters, 1 active |
| `/scenes` plus Organized, 390 | 2 | 2, painted | Filters, 2 active |
| `/performers` (no criteria) | none | none | Filters |

Before: `/scenes` badge 1 with no dot; badge 2 with dot 1.

### N4. A short entity list scrolled to the bottom keeps the sheet's top

The entity sheet's bottom margin is minus its own height
(`--refract-sheet-h`, written by a ResizeObserver on the sheet), so the
sticky sheet holds its line until the end of its list reaches that line,
never past it.

| open, scrolled to the bottom | before | after |
|---|---|---|
| group 1 Scenes (empty list), 600 x 900 | sheet -39.5 to 506.4, search field rim cut | 354.5 to 900.4, page cannot scroll |
| group 1, 807 x 700 | | 181.5 to 700 |
| group 1, 1440 | | 363.3 to 881.8 |
| performer 997 (one scene), 1440 | | 381.4 to 899.9 |
| studio 2359, 600 / 807 / 1440 (long lists) | | pinned at 12 / 12 / 68.6 to the end |

### The tab leaves with its list (found here)

Stash's tab container is absolute with `height: 100%`, and on an entity page
the pane is static, so the 100% was a page-tall wrapper: 1,840px for
performer 997's 230px list at 600. Scrolled past the list's end, the open
tab stayed pinned at 28 while its sheet had gone off the top with the list
(before: sheet -1256 to -710, tab 28 to 94), against the standing ruling
that tab and sheet never visibly separate. The page-tall box also added
scroll height: performer 997 at 600 measured 3,729px tall. On entity pages
`.sidebar-pane-content` is now the containing block (its other children are
all in flow) and the container ends just past the list: by 2rem shut, by
`--refract-tab-tail` (the open tab's offset below the sheet's top plus its
height, 82px, 117 on the low line) open. Scrolling five entity lists past
their end with the sheet open, every 1/25th of the page: zero samples with
the tab outside the sheet's span.

### N5. A shut sheet no longer holds a short list's page open

With the bottom margin the shut sheet takes no room in its pane, but a
hidden box still counts toward the page's scrollable height. On an entity
page the shut sheet now steps `max-height` and `min-height` to 0 after the
slide (the `visibility` recipe) and gets them back at once on open.

| performer 997 Scenes (one card), scrolled to the bottom, sheet shut | before | after |
|---|---|---|
| 1440 x 900 | page 1,386px, list ends at 603 of a 900 window: about 300px of blank | page 1,117px, list ends at 872, 28px of page padding below |
| 600 x 900 | page 3,729px (the tab container's 1,610px and the sheet's) | page 1,890px |

Open on a short list the page still grows so the whole sheet fits. The
sheet stays mounted shut, so a typed search or an open section survives;
its own scroll position does not (it starts from the top on reopen).

### N6. The phone Sort and view sheet takes focus

Real keys at 390, `/scenes`:

| step | before | after |
|---|---|---|
| shut sheet | `opacity: 0` only, its rows in the Tab order | `visibility: hidden` after the fade |
| Enter on the sort button | focus stays on the sort button | focus on the sheet's first row (Sort by, Change) |
| Tab x14 | first card under the scrim | Direction asc, desc, Saved filters, per page 20 to 120, cards per row 2, 1, display mode x4, Reshuffle: all inside the sheet |
| Shift+Tab from the first row, twice | | the close button, then wraps to the last row (Actions) |
| Escape | closes, focus on BODY behind | closes, focus on the sort button |
| a row that re-renders the sheet (cards per row) | focus lost | focus on the same control in the new markup |
| the close button | | focus on the sort button |

---

## 2. Modes (round 2 did not run them)

`/scenes`, the sheet opened and closed by a real click:

| | closed tab fill / blur | dot | open sheet fill / blur | open tab fill | low line at 968 |
|---|---|---|---|---|---|
| dark | 0.92 / blur(24px) | painted | 0.72 / blur(24px) saturate(1.4) | 0.72 plus 0.12 accent | yes |
| lite, dark 1440 | 0.96 / none | painted | 0.96 / none | 0.96, no tint | n/a |
| lite, light 968 | white 0.96 / none | painted | white 0.96 / none | white 0.96 | yes, tab 170.5 |
| reduced transparency, dark 1440 | 0.97 / none | painted | 0.97 / none | 0.97 | n/a |
| reduced transparency, light 968 | white 0.97 / none | painted | white 0.97 / none | white 0.97 | yes |
| reduced motion, 1440 and 968 | tab transition 0s | painted | first frame after the click: sheet at x 12, tab at its destination (84.6, and 170.5 on the low line) | | yes |

Reduced motion on the entity open scroll: instant, open in the first sample
(section 1, N2).

---

## 3. Travel

Eight samples per direction at 0.1x, a real click on the tab to open and
another to close at each width. "Separation" is the sheet's right edge less
the tab's left edge in samples where the tab has left x 0 (1px is the
designed overlap). "Off span" is a sample with the tab's top above the
sheet's top or its bottom below the sheet's bottom. "Controls under" counts
samples with a toolbar button, input or select under the tab's box.

| surface | widths | mode | samples | worst separation | off span | controls under, at rest | controls under, mid-slide |
|---|---|---|---|---|---|---|---|
| `/scenes` | 1440, 968, 900, 807, 600 | dark | 90 | 1.00 | 0 | 0 | 3 open / 7 close at 900, 807, 600 |
| `/tags` | 1440, 1050, 968, 901, 807 | dark | 80 | 1.00 | 0 | 0 | 2 close at 1050; 3 / 7 at 807 |
| performer 705, Scenes tab | 1440, 968, 900, 807, 600 | dark | 75 | 1.00 | 0 | 0 | 2 / 6 at 900, 807, 600 |
| `/scenes` | 1440, 968, 807, 600 | light | 64 | 1.00 | 0 | 0 | 3 / 7 at 807, 600 |
| performer 705, Scenes tab | 1440, 968, 807 | light | 45 | 1.00 | 0 | 0 | 2 / 6 at 807 |
| `/scenes` | 390 (mobile) | dark | 16 | 1.00 | 0 | 0 | 4 / 5 |
| `/scenes` | 390 (mobile) | light | 16 | 1.00 | 0 | 0 | 4 / 5 |
| performer 705, Scenes tab | 390 (mobile) | dark | 15 | 1.00 | 0 | 0 | 3 / 4 |

At 968 and 901 every open and close is clean: the tab drops from the
toolbar's line to the low line as it slides, and no control is ever under
it. The mid-slide contacts at 900 and below (and at 390) are the tab
crossing the narrow toolbar's search field while the sheet slides over the
same field (the sheet-float coverage). The two at 1050 on `/tags` are the
first two close samples: Stash puts the search field back the moment the
sheet starts closing, and the re-centred toolbar passes under the departing
tab for about 50ms at real speed. Settled rects on `/tags`: 968 open, tab
261, 170.5 to 236.5 on a sheet 68.6 to 252.6; 1050 open, tab 261, 84.6 (up,
nothing near); 807 open, tab 261, 28 on a sheet 12 to 157.

Frames under `shots/`: `tr-<surface>-<width>-<open|close>-<3|6>.png`, a
460 x 440 clip at the third and sixth sample (mid-travel), dark and light.
Looked at: the tab is on the sheet's edge in each; at 968 it drops below
the toolbar as it slides, and the Filter button and its badge stay clear.

---

## 4. Not done, or done differently

- **N5** was asked to be fixed only if Refract's rules caused it. The blank
  under a one-card list was the page-tall tab container plus the shut sheet
  in flow. Once the sheet's own bottom margin (N4) took it out of the pane's
  height, what was left was Refract's own mechanism, so it is fixed rather
  than ledgered.
- **The tab container's height on entity pages** was not in the review. It
  is the same standing ruling (tab and sheet never apart) and the cause of
  most of N5 at 600, so it is fixed here.
- **"In view" for N2** is the sheet's whole box between the window's top
  and its own sticky line plus its max-height, which is the most of it the
  sheet can ever show. The review's 1440 case (126px of the sheet on screen)
  counts as out of view.
- **Mid-slide at 900 and below** the travelling tab crosses the narrow
  toolbar's search field for two to seven of eight samples while the
  sheet slides over the same field. The sheet covering that field is the
  sheet-float ruling; at rest nothing is under the tab at any width. At
  1050 on `/tags` the first 50ms of a close cross the re-widened toolbar
  (section 3).
- **Rig note.** One sweep was lost to a shell function named `tr` that
  shadowed the `tr` in its own pipeline and recursed; every process it
  spawned was on this lane's port or probe path and was killed by that
  filter. Nothing of another lane's was touched.
- **Server state.** Every run's only swallowed operation was Stash's boot
  `ConfigurePlugin` (and, in the N6 run, the swallowed settings sync from
  the cards-per-row row, set back). `{ configuration { ui } }` after the
  last run holds 53 `refract` keys and no `own*` or preview key.
- **The shut entity sheet's scroll position** resets on reopen (N5).
- **F5** (a filter row in the phone sheet) still waits on the author.
