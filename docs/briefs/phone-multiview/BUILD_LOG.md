# phone-multiview lane

The author's ruling of 2026-10-01, phones only (the dock widths, 900 and
down): the dock goes back to five fixed slots on every route; multiview lives
in the More sheet, expanded so it shows what is on the wall; a small bubble
along the dock says a scene was added or removed, glyph and number only. Also
closed: review-filters F5 (sort, not filter). Added mid-lane by the overseer:
round-2 review findings R1, R2, R3 and R5 (`review2-multiview`, 97ec35b).
The desktop tray is unchanged; the desktop item moved only for R2.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-phonemv` |
| Branch | `phone-multiview` from `entity-pages` at a74c620 |
| Probe port | 9241, `PROBE_LANE=pmv` |
| Rig | `scratchpad\pmv\`: the multiview-fixes rig (probe.js with `tap`, `tapSel`, `PROBE_TOUCH`; the queue fake `mvfake.js`; the `__mvA()` helper), port changed to 9241; plus `m-dock.js` (dock, sheet, bubble read-out and a MutationObserver log of every bubble on/off and every live-region text) and `m-nav.js` (the navbar utility row) |
| Prescript | the shared `pre-all.js` read only, then the queue fake, the helpers, one seed per run, chained through `PROBE_EXTRA_PRESCRIPT` (nothing appended to the shared file) |
| Before build | `git archive a74c620` served by `mvproxy.js` on :9282 |
| After build | this worktree served by `mvproxy.js` on :9281 (every file in `refract.yml`, joined the way Stash joins them) |
| Writes | none reached Stash. Every multiView `configurePlugin` landed on the in-page fake and was swallowed by the guard. Afterwards the server still holds `configuration.plugins.multiView.queue = ["202670","201947"]` and `configuration.ui.refract` has no own/preview/webgl key. No deploy, no dev plugin. |
| Commits | `8f98a81` ledger: filters F5 closed; `4255066` dock, More section, bubble, R1/R2/R3/R5; `<this>` log, frames, ledger |

Seeds: `empty` (`[]`), `three` (two scenes, one filter card), `mixed` (three
scenes, two filter cards), `full` (16: fourteen scenes, three of them gone
from the library, two filter cards), `mixedpick` (mixed with picking on).

---

## 1. The dock: five slots on every route

The Multiview slot is gone from `injectMobileDock` (its signature no longer
carries a wall mode, `--dock-count` is routes + More) and
`refractMvwDockMode` is deleted. While the tray is open (it now opens from
More), More wears its X, the pill parks on More, and tapping More closes the
tray and returns focus to it, the way More closes its own sheet.

Measured on ten route visits each (`/`, `/scenes`, `/performers`, `/studios`,
`/tags`, `/images`, a scene page, a performer Scenes tab, `/scenes/markers`,
`/`), slot left / width:

| width, wall | before (a74c620) | after |
|---|---|---|
| 390, empty | 6 x 54 on `/`, `/scenes`, scene and Scenes-tab pages; 5 x 65 elsewhere | 5 x 65 at 33, 98, 163, 227, 292 on all ten |
| 390, five items | 6 x 54 on all | 5 x 65, same x on all ten |
| 600, empty | 6 x 89 or 5 x 107 by route | 5 x 107 at 33, 140, 247, 353, 460 on all ten |
| 600, five items | 6 x 89 on all | 5 x 107 on all ten |
| 820, empty | 6 x 126 or 5 x 151 by route | 5 x 151 at 33, 184, 335, 485, 636 on all ten |
| 820, five items | 6 x 126 on all | 5 x 151 on all ten |

Frames: `shots/dock-routes-390.png` and `shots/dock-routes-600.png`
(columns: before dark, after dark, after light; rows: `/`, `/scenes`,
`/performers`, a scene page). More carries the count badge while the wall
has something on it (5, 3, 16 in the runs); its name says it ("All pages, 3
items on the wall").

## 2. The Multiview section of the More sheet

Replaces the old Plugins-band Multiview row (`data-mvwall` tile, its sheet
glyph and badge CSS, and its chip entry in `10_pills_badges.css` are
removed; there is not both). One card at the top of the sheet, under its
header and above Library, in the same place whether the wall is full or
empty. It is built inside the sheet Refract already owns; nothing of Stash's
is touched.

- **With something on the wall**: one button (the rows' 36px icon tile with
  the grid glyph, "Multiview", "2 scenes, 1 filter card", "See all" with the
  sheet glyph, and a strip of the first four items at 56 x 32 in queue order:
  scene thumbnails, a dashed "Filter" chip for a filter card, then "+12" for
  the rest), then the tray's own primary "Open the wall" at 44px. "See all"
  closes More and opens the existing phone tray sheet.
- **Empty**: one row, "Multiview" / "Turn on, then tap + on any scene" (or
  "Tap + on any scene to add it" with picking on) and the tray's own switch
  at the end ("Add buttons on cards"). The text opens the tray too, which
  keeps the filter door ("Add this list as a filter card") one step away on
  the phone.
- Thumbnails are read only while More is open, through the tray's existing
  gated `refractMvwResolve` (one read per queue).
- The tray may open from More on any route on the phone
  (`refractMvwTrayAllowed`); on desktop it still follows the navbar item's
  route rule.
- **R3 (screen readers)**: the glance button is named "Multiview, 3 items on
  the wall: 2 scenes, 1 filter card. See all"; empty, "Multiview, nothing on
  the wall. Turn on, then tap + on any scene".

| state | 390 section | 600 section | sheet height / scroll (390x844) |
|---|---|---|---|
| empty | 19,93,352,54 | 19,149,562,54 | 713, no scroll (was 653) |
| three | 19,65,352,144 | 19,65,562,144 | 741 of 801, scrolls 62px (Settings below the fold) |
| sixteen | 19,65,352,144, four thumbs loaded, "+12" | same | as three |

Contrast from pixels on the rendered sheet (lowest across 390 and 600):

| text | dark | light |
|---|---|---|
| title | 14.34 | 13.69 |
| sub | 5.55 | 5.31 |
| See all | 6.50 | 9.70 |
| Open the wall | 5.38 | 8.12 |
| Filter chip | 6.24 | 9.28 |
| +12 | 5.49 | 6.19 |

Tray opened from More (every seed, 390 and 600, both modes): tray open,
More sheet closed, More `is-open` with `aria-expanded="true"`, pill on More,
focus on the tray's first control (Open the wall, or the filter door when
empty); a tap on More closes it with focus back on More; zero page errors.
Tray rects at 390: empty 12,514,366,239; three 12,308,366,445; sixteen
12,12,366,741 (its list scrolls).

Frames: `shots/more-390-sheet.png` (empty, three, sixteen; dark then light),
`shots/more-600-dark-sheet.png`, `shots/more-600-light-sheet.png`, full
frames `shots/sheet-empty-390-dark.png`, `shots/sheet-three-390-dark.png`,
`shots/sheet-full-390-light.png`, `shots/sheet-three-600-light.png`;
`shots/before-more-390-scenes.png` (the before sheet, with the six-slot
dock); `shots/tray-from-more.png` (empty 390 dark, three 390 dark, sixteen
390 light, three 600 light).

## 3. The bubble

A glass pill above the dock's right end (where More is: multiview lives
there), right edge on the dock's, 8px above its footprint, 34px tall: the
grid glyph (accent ink for an add, muted for a removal), the change ("+1",
"−1", "+3", or "+2 −1" when a burst mixes both) and the total in the house
count pill. `pointer-events: none`, `aria-hidden`; it hides while More or the
tray is open, since those show the change themselves. Arrives on the stiff
spring (8px rise, 0.92 to 1), leaves with a short fade; under reduced motion
it only fades. Shown for 1.7 s after the last change.

When it fires: a change of the wall's total that lands within 3 s of a press
on one of multiView's own queue buttons (`.mv-add-btn`, `#mv-scene-btn`,
`#mv-filter-add-btn`, `#mv-clear-queue`, caught in the capture phase without
stopping anything; the tray presses the same buttons) or a tray action. The
queue arriving from config on load, from multiView's five-second poll or from
another tab only moves the baseline. A polite live region
(`#refract-mvw-live`, one node for the page's life, visually hidden) says
"Added to the wall, 6 on it", "Removed from the wall, 5 on it", "Added 3 to
the wall, 9 on it", "Cleared the wall, nothing on it"; it is emptied 4 s
after the bubble hides so the same sentence next time is still a change.

Measured on `/scenes?sortby=title` with picking on, real taps under touch
emulation, at 390 and 600, dark and light, and 390 under
`prefers-reduced-motion: reduce`:

| step | result (all five runs) |
|---|---|
| load | no bubble created; log empty for 9 s |
| tap + on a card | bubble on 450 ms later, "+1" and 6, live "Added to the wall, 6 on it", More badge 6, dock 5 slots; off 1.70 s after |
| tap it again | "−1" and 5, live "Removed from the wall, 5 on it", glyph muted |
| remote change (the faked config gains a scene, multiView's poll picks it up within 6.5 s) | queue and badge follow, no bubble, no live text |
| three taps 120 ms apart | one bubble that stays up: +1, +2, +3, total 9, live "Added 3 to the wall, 9 on it"; one off 1.70 s after the last |
| hit test at the bubble's centre while shown | the card underneath (`refract-scenegrid-hit`, `.scene-card`), pointer-events none |
| reduced motion | the same rect shown and hidden (no travel) |
| writes | 5 multiView configurePlugin, all swallowed |

Contrast from pixels: the change 15.55 dark, 15.60 light; the add glyph 6.87
dark, 10.65 light; the remove glyph 6.05 dark, 6.78 light. Rect at 390:
281,721,86,34 (dock top 763); at 600: 491,777,86,34.

Frames: `shots/bubble-crops-390.png` (add dark, remove dark, add light,
remove light, burst dark, at 2x), `shots/bubble-crops-600.png`, full frames
`shots/bubble-add-390-dark.png`, `shots/bubble-remove-600-light.png`,
`shots/bubble-burst-390-dark.png`.

## 4. Round-2 review findings

### R1. Duplicated filter cards (fixed)

`refractMvwCritText` reads the fields Stash 0.31 writes (`phash`,
`stash_id`, `title`, `url`) and both legacy forms (`{duplicated}` and a bare
`"true"`/`"false"`, which Stash's `setFromSavedCriterion` reads as phash).
Checked by running the function from both builds over the review's cases:

| value | before | after |
|---|---|---|
| `{phash: false}` | Duplicated: yes | Duplicated: not by PHash |
| `{phash: true}` | Duplicated: yes | Duplicated: by PHash |
| `{title: true, url: false}` | Duplicated: yes | Duplicated: by title, not by URL |
| `"true"` (legacy) | Duplicated: true | Duplicated: by PHash |
| `"false"` (legacy) | Duplicated: false | Duplicated: not by PHash |
| `{duplicated: false}` (legacy) | Duplicated: no | Duplicated: not by PHash |

### R2. The desktop item kept one place (fixed)

The item is now a member of the utility row (`.navbar-buttons`, a node of
Refract's own appended after Stash's; nothing of Stash's moves), at order 1:
right of Stash's New (order 0), left of Stats (moved from order 1 to 2 in
`02_navbar.css`). The row is anchored right, so New coming and going moves
nothing to its right. The row is also a `.navbar-nav`, whose members take
`padding: 0 !important`; the item restores its own padding at the row's
specificity plus one, and its `[hidden]` rule matches the row's
`display: inline-flex !important`.

Item left edge, seven routes in one session (`/`, `/scenes`, `/studios`,
`/tags`, `/images`, scene 198488, `/performers/705/scenes`), five-item wall:

| width | before | after |
|---|---|---|
| 1440 | 1206.4 (no New) / 1164.5 (New): 42px slide | 1203.6 on all seven |
| 968 | 734.4 / 692.5 | 731.6 on all seven |

After, at 1440: New 1161.7 to 1195.3, item 1203.6 to 1328.3 (124.7 wide, as
before), Stats 1336.7: gaps 8.3 and 8.4, the row's own. With an empty wall on
`/performers` the item hides and New sits at 1294.8, where stock Stash puts
it. The tray still slides to the 12px gutter (1128 to 1428 at 1440). Frames:
`shots/r2-nav-before-after-1440.png` (before above, after below),
`shots/r2-after-1440-scenes-tray.png`.

R4 (New reading as part of Multiview) is a design finding that R2's order
answers in part: New is now on the item's left with the row's normal gap,
not 5.6px on its right. Whether "+ Multiview" still reads as one control is
a look for the overseer; nothing else was changed.

### R3. The phone entry's name carries the count (fixed by section 2)

### R5. Filter-card wording (fixed)

| case | before | after |
|---|---|---|
| Stash ID with an id | Stash ID: is "abc-123" | Stash ID: is "abc-123" on stashdb.org |
| Stash ID, not equal, no id | Stash ID: is not "" | Stash ID: not on stashdb.org (no endpoint: "none") |
| PHash distance 8 | Phash: d1c3a5f0e2b4c6a8 | PHash: "d1c3a5f0e2b4c6a8", distance 8 |
| PHash distance 0, not equal | Phash: not d1c3... | PHash: not "d1c3..." |
| stash_id_count | Stash id count: over 1 | Stash ID count: over 1 |
| unknown `weird_url_id` | Weird url id: ... | Weird URL ID: ... (initialisms keep capitals) |
| bit rate | Bit rate: over 10000000 | Bit rate: over 10 Mbps; between 8.5 Mbps and 12.35 Mbps |
| rating, decimal system | Rating: over 80 | Rating: over 8; between 5 and 7.6 |
| rating, stars system | Rating: over 4 stars | unchanged |

The decimal reading is Stash's `convertToRatingFormat` (rating100 / 10 at
0.1); the scale is the body class Refract keeps from
`configuration.ui.ratingSystemOptions`. Stash itself writes bit rate as
"N megabits per second" in file info; "Mbps" is the short form the review
asked for.

## 5. Filters F5 (closed by ruling)

The author meant sort, not filter: no Filters row is added to the phone
"Sort and view" sheet. The ledger row moved to Closed (`8f98a81`).

## 6. Checks

`node --check refract.js` and `tools/lint/run.sh refract.js` exit 0 at each
commit; CSS braces balance in 02, 10, 12 and 13; no em dashes added. Zero
page errors from Refract in every run (the only console error is the known
swallowed stash-tv ConfigurePlugin). No horizontal overflow seen in any
frame. Nothing moved or re-parented of Stash's; the item is Refract's own
node, now appended to the utility row instead of the navbar.

## 7. Open

- The More sheet at 390 x 844 now scrolls 62px with something on the wall
  (Stats and Settings below the fold); it did not scroll before. Shorter
  phones already scrolled.
- The tray's empty text still says "press +" where the More section says
  "tap +" on the phone; the tray copy is shared with desktop and was left.
- The bubble sits 8px above the dock at its right end; when a list is
  scrolled to its very end, the in-flow pager can sit under it for the 1.7 s
  it shows. It takes no taps, so nothing is blocked.
- More's count badge stays while the wall has something on it (the ruling
  did not ask to drop it; it no longer moves any slot). Say if it should go.
- Not run: lite and reduced transparency for the new section and bubble
  (both follow the More sheet's and the tray's own lite pins, written but not
  measured); a real screen reader for the live region.
- R4 needs the overseer's eye (section 4).
- The window.multiView API rows (removes not on screen, the two side doors)
  are unchanged.
