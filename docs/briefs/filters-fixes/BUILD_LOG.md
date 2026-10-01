# filters-fixes lane

Fixes for the independent review of the filter sheet and the Filters tab
(`review-filters`, commit 53130e2, `docs/briefs/review-filters/REVIEW.md` on
that branch). Findings 1 to 4 and 6 to 10 are built here. Finding 5 (a
filter row in the phone "Sort and view" sheet) waits on the author and is in
the ledger, not built.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-filtersfix` |
| Branch | `filters-fixes` from `entity-pages` at d6ca0ae |
| Probe port | 9236, `PROBE_LANE=filters-fixes` |
| Rig | `scratchpad\ffx\`: the reviewer's probe copy (it adds `key`, `type` and `rate` steps) and `stamped.sh`, 9231 changed to 9236 |
| Serving | a substituting proxy (`subproxy.js`, the create lanes' recipe) on :9277 over the auth proxy :9998, building `/plugin/refract/javascript` and `/plugin/refract/css` from this worktree's `refract.yml` manifest. Nothing was deployed; every run prints the tree's HEAD and a hash of `refract.js` plus `css/*.css` |
| Prescript | the shared `scratchpad\pre-all.js`, unedited, on every run; `entity/pre-lite.js` and `entity/pre-light.js` appended where named |
| Instance | purple accent, playing-card performers, stars, not lite; WebGL grids on |
| Files | `refract.js`, `css/04_filters.css`, `css/12_mobile.css`. No bundle was touched, so no dist was rebuilt |
| Commits | `c4c3c45` the fixes, `f6576eb` the open tab's hit zone, then this log and the ledger |

Every run carried `PROBE_SCROLLBARS=1`. Travel was recorded at an animation
playback rate of 0.1, so the 0.22s slide lasts 2.2s and ten samples 230ms
apart land inside it. Each sample reads the sheet's and the tab's live rects
in one evaluation. 390 runs are mobile emulation; 600 and up are desktop
windows.

"Before" is the deployed d6ca0ae (parity with this lane's base), measured by
the reviewer and re-read by this lane's first runs on the same tree.

---

## 1. What changed

### F1. Navigation acts on the first click

`setupSidebarOutsideClose` cancelled every press outside its KEEP list. It
now cancels only presses on the list the sheet lies over (inside the open
`.sidebar-pane`), except a pager. A press anywhere else (navbar, dock,
detail-page tabs and header, any pager) closes the sheet by Stash's own
toggle and goes through. The toolbar stays on the cancelled side, as the
sheet-float ledger chose, and so do cards.

| step | before | after |
|---|---|---|
| 1440 `/performers`, sheet open, click Scenes in the navbar | sheet closes, URL stays `/performers`; a second click navigates | sheet closes and URL is `/scenes` after one click |
| 390 `/scenes`, sheet open, tap Performers in the dock at (110, 792) | sheet closes, URL stays | `/performers` after one tap |
| 1440, sheet open, click the floating pager's next | sheet closes, page unchanged | `&p=2`, sheet closed |
| 1440, sheet open, click a card at (700, 450) | closes, card not opened | unchanged: closes, URL unchanged |
| 1440, sheet open, click the sort toggle | closes, no menu | unchanged (ledgered trade) |

A pointer dismissal also lets go of focus that was in the sheet, so the
focused search field is not left behind a `visibility: hidden` sheet.

### F2. Entity-page lists: the sheet floats and the tab rides it

`.detail-body .sidebar` is Stash's `position: sticky`, in flow, so the
sheet was a 250px column. It stays sticky (it rides its list, which starts
under the entity header rather than at the window top), but its margins now
cancel its width in both states (`-15 + 250 - 235` open, `-277 + 250 + 27`
shut, transitioned together), `left: auto` so the shared `left: 12px` stops
acting as a horizontal sticky offset, `margin-top: 0.1rem` so it sits on the
toolbar's plate line where the list begins, and `top` on the list routes'
lines (68.6 above 900, 12 at 900 and below). The pane is at x 27 at every
width on all four entity pages (Bootstrap's 15px `.detail-body` margin in a
12px gutter), so the tab's margins are the list route's less 15: -27 shut,
234 open, and its open flow position is the sheet's plus 16.

| `/performers/705/scenes`, 1440, list scrolled to y 250 | before | after |
|---|---|---|
| sheet | in flow, appears at x 27 with no slide, grid reflows right | slides from x -250 to 12, grid does not move |
| open tab | x 526, 249px right of the sheet, 69px above its top | x 261 (1px overlap), 16px below the sheet's top |
| worst horizontal separation during travel | 249px | 1.00px |
| ResizeObserver loop errors per toggle | 3 | 0 |

Measured on performer 705, studio 2359, tag 350 and group 1 at all five
widths, list in view and scrolled to the bottom: worst separation 1.00px,
tab inside the sheet's vertical span in every frame, zero new page errors.

### F3. 769 to 900: one top line for the narrow tier

The navbar is retired at 900 and below, but the sheet's narrow block started
at 768, so between 769 and 900 the sheet kept the desktop line (68.6) while
the closed tab rode the narrow toolbar's line (12 stuck). The `12_mobile.css`
block now starts at 900: sheet at 12 with the dock-clearing max-height, open
tab at 28.

| 807 `/performers`, scrolled to the bottom, opening | tab top / bottom | sheet top |
|---|---|---|
| before, frame 1 | 15.8 / 81.8 | 68.6 |
| before, frame 3 | 56.2 / 122.2 | 68.6 |
| after, every frame | 12 to 28 / 78 to 94 | 12 |

At the top of the page at 807 the tab now travels 64.9 to 28 against a sheet
top of 12, so it never sits above the sheet's top (before: 63.5 against 68.6
for two frames). This also closes the sheet-float ledger's "3.8px below the
toolbar's line at 768 to 900" row.

### F4. Dismissing the sort picker no longer reopens Sort and view

`injectToolbarDropdownScrim` closed a menu by clicking its toggle, and the
list sheet's capture handler turned that click on the sort toggle into "open
the sheet". The scrim's proxied click now runs under `refractListSheetBypass`,
the same flag the sheet's own rows use.

| 390 `/scenes`: Sort and view, Change, then tap (195, 8) | before | after |
|---|---|---|
| sort picker | closes | closes |
| Sort and view sheet | slides back up, `refract-list-sheet-open` true | stays shut, false |

### F6. Keyboard

- `aria-expanded`: a narrow observer on each `.sidebar-pane`'s `class`
  (found through the live `getElementsByClassName` collection) mirrors the
  state. The consolidated watcher observes `childList` only and never ran on
  a toggle. Before: `false` with the sheet open at 150 and 1650ms. After:
  `true` open, `false` shut, in every step of every run below.
- Escape closes the sheet from anywhere inside it or from the tab, including
  the search field, and focus lands on the tab. Closing never loses typed
  input because the sheet stays mounted (`visibility: hidden`); measured:
  text typed into the search field and then Escape gave `q=abc` in the URL
  and the sheet closed. A react-select list, a dropdown menu or a modal
  still takes Escape first.
- On any close with focus inside the sheet (Escape, a section button, the
  "Show N results" footer), focus returns to the tab.
- Tab from the open tab moves into the sheet; Tab from the sheet's last
  control goes to what followed the tab; Shift+Tab mirrors both. The order
  is read as if the sheet followed the tab and only the four boundary moves
  are redirected; nothing moves in the DOM.

| 1440 `/performers`, real keys | before | after |
|---|---|---|
| Escape with focus in the search field | blurs, sheet stays open | sheet closes, focus on the tab, `aria-expanded` false |
| Escape on a section button | closes, focus to BODY | closes, focus on the tab |
| Tab from the open tab | toolbar search field | the sheet's search field |
| Shift+Tab from the sheet's search field | before the sheet | the tab |
| Tab again | | the next control in the sheet (a section button) |

The closed tab also keeps its own shadow while focused now (tab-travel
ledger row): one `.btn` more than `09_buttons.css`'s `.btn.minimal:focus`
null, for the closed tab, its light partner and the open tab. The ring is
an outline and is untouched.

### F7. Hit area and collisions

- The visible tab is 16.7px across (padding 0.28rem to 0.2rem), which clears
  the first card column at x 17 at 1440 and 968 on `/performers` and
  `/galleries` (before: 18.9, 1.9px over the column).
- A transparent `::after` makes the hit area 24px: closed it reaches 7.3px
  right of the tab; open it reaches back over the sheet's 10.5px right
  padding instead, because at 968 the toolbar's Filter button starts at
  x 265 to 282 (measured, `elementFromPoint` at 280 returns that button).
  Closed at 1440 and 968: x 10, 18 and 23 hit the tab, 25 hits the card.
  At 390 the toolbar (z 90) keeps its own hits from x 22.5, so the zone is
  22.5 wide beside the toolbar's 44px and 24 below it. 44px at 390 was not
  built: it would take 21.5px of the search field's hits.
- At 575.98 and below the open tab drops 8px under the toolbar band (flow
  `0.3rem + 44 + 8`, line `12 + 44 + 8`, the closed pair moved down by 52,
  so the travel is a straight drop, never a dip). 390 at rest: tab 75.2 to
  141 against toolbar 23 to 67; stuck: 64 against 12 to 56. Before: 28 to 94,
  over the Filter button (216 to 260) and the sort button (from 260).
  Measured at 576, 600, 807 and 900: no toolbar control under the open tab
  at the old line, so those keep it.

### F8. Hover on the open tab

The primary button's hover step: tint 0.12 to 0.22 over the same 0.72 sheet
surface, ink to `--text`. Measured at 1440: dark rest
`rgba(168,85,247,0.12)` over `rgba(20,20,24,0.72)`, ink `rgb(192,132,252)`;
hover 0.22, ink `rgba(255,255,255,0.92)`. Light hover 0.22 over white 0.72,
ink `rgba(0,0,0,0.88)`. Lite keeps its opaque pin and changes only the ink;
reduced transparency keeps 0.97 opaque. Shots `hover-dark-open-rest.png`,
`hover-dark-open-hover.png`, `hover-light-open-hover.png`.

### F9. Arriving at a list: closed

A `.sidebar-pane` that is inserted already open is Stash's per-view restore,
never a click. It is shut by Stash's own toggle in the observer's microtask,
before first paint, focus the restore put in the sheet is released, and a
two-frame body class holds the slide off.

| 1440: open on `/scenes`, navigate away without closing, Back | before | after |
|---|---|---|
| `/scenes` on return | sheet OPEN, focus in its search field | sheet shut, `visibility: hidden`, focus BODY |

Applying a filter or paging with the sheet open does not remount the pane,
so neither closes it.

### F10. The hold, the name, the indicator

- Name: `content: "Filters" / "Filters"`. The alt text is not transformed,
  so Chrome's accessibility tree reads `Filters` (before `FILTERS`).
- Indicator: a 5px `--accent-bright` dot on the closed tab's axis, in 8px of
  extra bottom padding, drawn on the hit-zone pseudo-element so hover, lite
  and reduced-transparency fills cannot erase it. The count is read from
  Stash's own toolbar Filter badge (`filter.count()`), minus criteria that
  match the view's stored default filter by type and modifier, so a view
  whose default carries a criterion shows no dot until the user adds one.
  The default is read with the theme's existing UI-config query, at most
  every 30s when a list arrives. With one criterion the name is
  `Filters, 1 active`. Measured: `/scenes` (default carries one criterion)
  no dot; `/performers` with Favorite no dot before, dot after, dark, light
  and lite. Shots `dot-1440-dark.png`, `dot-1440-light.png`,
  `lite-closed-dot.png`.
- The hold: the 0.8px headroom row. On list routes above 900 the tab still
  pins at 84.6 by the clamp; at 968 the container sits lower (the stats row)
  and the open tab rides its flow position at 118.8, which is still on the
  sheet (68.6 to 379.6) in every frame. On entity pages and below 576 the
  vertical position is the closed pair moved by a constant, with no clamp
  dependency. The list-route clamp is unchanged; the travel tables below
  show the tab inside the sheet's span in every frame at every width.

---

## 2. The sweep

Every list route and four entity tabs, one browser session per route and
scroll position, resized through 1440, 968, 807, 600 and 390, a real click on
the tab to open and another to close at each width, ten samples per travel.
Raw lines are in `sweep2.txt` and `sweep-light.txt` next to this log.

| surface | scroll | worst separation | frames with the tab off the sheet's span | new page errors |
|---|---|---|---|---|
| `/performers`, `/scenes`, `/studios`, `/tags`, `/groups`, `/galleries`, `/images`, `/scenes/markers` | top | 1.02 at every width | 0 | 0 |
| the same eight | bottom | 1.02 (1.01 on `/groups` at 600) | 0 | 0 |
| performer 705, studio 2359, tag 350, group 1, Scenes tab | list at y 250 | 1.00 | 0 | 0 |
| the same four | bottom | 1.00 | 0 | 0 |
| `/performers` light | bottom | 1.02 | 0 | 0 |
| performer 705 light | list | 1.00 | 0 | 0 |

That includes the four cells the reviewer lost: 968 `/performers` (top and
bottom), 968 `/studios` top, 807 `/scenes` bottom and 807 `/images` bottom.

Settled rects, list routes:

| width | tab shut (top / scrolled) | tab open (top / scrolled) | sheet top |
|---|---|---|---|
| 1440 | 0, 86.5 / 0, 70 | 261, 84.6 / 261, 84.6 | 68.6 |
| 968 | 0, 121.5 / 0, 70 | 261, 118.8 / 261, 84.6 | 68.6 |
| 807 | 0, 64.9 / 0, 12 | 261, 28 / 261, 28 | 12 (was 68.6) |
| 600 | 0, 64.9 / 0, 12 | 261, 28 / 261, 28 | 12 |
| 390 | 0, 23.2 / 0, 12 | 261, 75.2 / 261, 64 | 12 |

On a short entity list scrolled to the bottom (group 1 at 600 and 807,
studio 2359 at 807) the sticky sheet is pushed up by its own list's end (top
-15.5 to -9) while the tab stays at 28; the tab is still inside the sheet's
span in every frame.

Reduced motion (`prefers-reduced-motion: reduce`): every sample of both
travels reads the destination, list route and entity tab (the entity sheet's
new `margin-right` transition joined the partner).

Lite (`entity/pre-lite.js`, class measured on): sheet and tab
`rgba(20,20,24,0.96)`, blur none, open tint gone as designed, dot drawn.

### Travel frames

Under `shots/`, a 460 x 420 clip at frames 1, 3, 5 and 9 of each travel,
taken in the same sessions: `travel-list-<w>-<dir>-<n>.png` from
`/performers` scrolled to the bottom and `travel-det-<w>-<dir>-<n>.png` from
performer 705's Scenes tab. All 80 frames were captured; the 14 committed
are the mid-travel ones. Looked at: the tab is on the sheet's edge in each,
at 390 below the toolbar with the sort pill uncovered, and on the entity tab
the grid does not move.

---

## 3. Stability

- **Five cold reloads** each of `/performers`, `/scenes` and
  `/performers/705/scenes` at 1440 (each run is a fresh profile): sheet shut
  and `visibility: hidden`, `aria-expanded` false, tab at `0, 86.5,
  16.7 x 66` (entity: `0, 775`) on all fifteen, one pane, focus BODY, and the
  only console entry the known swallowed `configurePlugin` Apollo error.
- **Away and back five times**: on `/scenes`, open the sheet, click
  Performers in the navbar (one click), Back. Each cycle: one pane, sheet
  shut on return, focus BODY, element count 1,022 on every return, no new
  errors.
- **Two surfaces at once**: the entity tabs run with the WebGL scene grid on;
  the sweep reads zero errors across them.
- Server state: every run's only swallowed op was Stash's boot
  `configurePlugin`. This lane writes no setting. The arrival close and every
  other close click Stash's own toggle, which records `showSidebar` in the
  browser's interface store (IndexedDB), never the server.

---

## 4. Not done, or done differently from the brief

- **F5** waits on the author (ledger).
- **44px at 390**: not possible without taking the search field's hits.
- **968 and the open tab over the toolbar**: between 901 and about 1100
  Stash drops the toolbar's search field while the sheet is open, and the
  open tab's 16.7px lies over the last 16px of the saved-filters dropdown
  (248 to 278) and, on `/scenes`, the first 12.7px of the Filter button
  (265 to 295). The sheet itself already covers the dropdown's left end
  (sheet-float's accepted coverage); both controls have twins in the sheet
  (Saved filters, Edit Filter). Dropping the tab below the toolbar there
  would hang it 22px past `/tags`' short sheet at the top of the page,
  which is the separation the author ruled out. Ledgered.
- **Default-filter matching** compares type and modifier, not value.
- **Entity-tab views whose default filter carries criteria that are not in
  the URL** would show the dot; none on this instance.
- **A real touch device** was not used; 390 is mobile emulation.
