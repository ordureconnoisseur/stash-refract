# multiview-support lane

The author asked for multiView, their own plugin, to work inside Refract's UI
on both desktop and mobile. This lane checked every place multiView adds a
control, on every surface Refract draws, at 1440, 820 and 390, in dark and
light. It fixed what belongs to Refract and wrote down what only multiView
can fix.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-multiview` |
| Branch | `multiview-support` from `entity-pages` at 4187b04 |
| Probe port | 9249, `PROBE_LANE=multiview` |
| Rig | `scratchpad\mvrig\` (probe.js + stamped.sh + entity/, 9223 changed to 9249, plus the two steps below) |
| Prescript | `scratchpad\mvrig\pre-all.js`: the phone-sheet segment of `scratchpad\pre-all.js` (errors, console, write guard) with this lane's queue fake after it; plus one seed file per run |
| Before build | the deployed `refract` at 4187b04, fingerprint `1401127989af`, read through the authproxy on :9998 |
| After build | this worktree, served through a lane proxy on :9259 (below), fingerprint printed on every run |
| Commits | `2128baf` sheet row, launcher, queued state, touch reach, corner yield; `aeb76fa` home rows ribbon yield; `f028e1a` + `875003c` grid tap strands card; `7481219` light scrim; `<this>` the log |

The live instance runs purple accent, stars rating, tier flourish on
(`extravagant`, ribbon on the right, rating banner on the left), dark mode,
and has multiView, Advanced Rating, stash-tv and stashUserscriptLibrary
installed next to the theme. The library has one group, and it has no scenes,
so the group Scenes tab has no cards to test on.

---

## 1. The rig

### 1.1 What multiView reads and writes

Checked in `stash-multiview\multiView.js`; the installed copy matches the
repo file for file.

- **Picking mode is in localStorage only** (`stash-multiview-picking-mode`).
  Turning it on or off writes nothing to Stash, so every desktop run turns it
  on with a real click on multiView's own toolbar toggle. On the phone and
  tablet the toggle is hidden (section 2), so those runs start with the key
  already set in localStorage. After the fix they also turn it on through the
  new sheet row.
- **The queue is plugin config**, not UI config:
  `configuration.plugins.multiView.queue`, read with the exact query
  `{ configuration { plugins } }` and written with `configurePlugin`. The
  lane's prescript answers that read from an in-page array (starting empty)
  and records every `configurePlugin` write for multiView in
  `window.__mvWrites` before passing it to the write guard. The guard
  swallows it, and records it in `window.__swallowedOps`. So a click reaches
  `mutateConfigQueue`, its read-back check passes, the button changes state,
  and nothing reaches Stash. The real queue was `["202670"]` before the lane
  and is still `["202670"]` now.
- **`window.open` is recorded, not followed** (`window.__opens`).

### 1.2 Two steps added to the lane's probe copy

- `PROBE_TOUCH=1` calls `Emulation.setTouchEmulationEnabled`. That makes
  `(hover: none)` and `(pointer: coarse)` true, which they are not under the
  probe's mobile emulation on its own (phone-sheet section 3). Every run at
  820 and 390 sets it, and every run reports both media values.
- `tap` / `tapSel` (real `Input.dispatchTouchEvent` start and end) and
  `moveSel` (a real pointer move to an element's own centre).

### 1.3 Serving the after build: a proxy, not a dev plugin

A second copy of refract.js as a dev plugin runs the whole theme twice. The
phone-sheet lane's proxy (`scratchpad\subproxy.js`) served refract.js by
itself as `/plugin/refract/javascript`, and that response is actually every
file in the manifest joined together (3.75 MB, `serveFiles` in the fork's
`internal/api/server.go`), so that proxy dropped every bundle. This lane's
`mvproxy.js` builds both the JS and the CSS response from a tree's
`refract.yml`, each file followed by `"\n"`, which is exactly what Stash does.
To check it, the proxy was pointed at the deploy directory: its JS and CSS came out
byte-identical (`\r` stripped) to what Stash serves (`8151f8bf0e30`,
`d23b0b480474`). Then it was pointed at this worktree. Ports 9995 and 9996 already
belonged to another lane's subproxies, so this one ran on 9259 and has been
stopped. No dev plugin folder was created, so no `reloadPlugins` was needed.

### 1.4 What the audit measures

For each entry point: whether it is there, its rect, whether it can be seen
(display, visibility, opacity down the ancestor chain), whether
`elementFromPoint` at its centre returns it, and **reach**: how many of the four
points 21px from its centre (the inner edge of a 44px square) return it.
It also reports every visible element inside the same card that overlaps it,
any overlap with the dock, the Filters tab, the tag sidebar tab, the
floating pager, the navbar and the sheet, and page errors. The click steps
check that the plugin's state changed and that the guard recorded the write.
Anything drawn on a canvas (tier ribbon, banner, studio logo) cannot be seen
from the DOM, so those are checked in screenshots.

---

## 2. Audit (before, deployed 4187b04)

`r` is reach (0 to 4). Touch rows are real taps with touch emulation;
desktop rows are real pointer moves and clicks. "hover" means hidden at rest
and shown on hover, which is how multiView designed it for a mouse.

| surface | w | touch | card add | picking toggle | filter add | launcher | scene button |
|---|---|---|---|---|---|---|---|
| /scenes, WebGL grid | 1440 | n | 40/40, hover, toggles | bar 30px, click turns picking on | bar 30px, adds a slot, badge 1 | bottom-right 1267,834, clear, opens | - |
| /scenes, WebGL grid | 820 | y | 33/33, shown, toggles, r0 | **hidden, no other door** | **hidden** (sheet row only once picking is on) | **hidden** | - |
| /scenes, WebGL grid | 390 | y | 26/26, shown, toggles, r0, **card stranded after the tap** | **hidden, no other door** | **hidden** | **hidden** | - |
| /scenes, DOM grid | 1440 | n | 40/40, hover, toggles | bar 30px | bar 30px, badge 1 | clear, opens | - |
| /scenes, DOM grid | 820 / 390 | y | 40/40, shown, toggles, r0 | **hidden** | **hidden** | **hidden** | - |
| performer / studio / tag Scenes tab | 1440 | n | 40/40, 12/12, 40/40, hover, toggles | bar 30px | bar 30px, badges 1 | clear, opens | - |
| performer / studio / tag Scenes tab | 390 | y | shown, toggles, r0 | **hidden** | **hidden** | **hidden** | - |
| group Scenes tab (0 scenes) | 1440 | n | none (no cards) | bar 30px | none | clear | - |
| scene page | 1440 | n | - | - | - | clear, opens | 22px, toggles |
| scene page | 820 / 390 | y | - | - | - | **hidden** | 22px, r4 (the strip's own 44px overlay), toggles |
| home rows | 1440 | n | 8/8, hover, toggles | - | - | clear | - |
| home rows | 390 | y | 5/5, shown, toggles, r0 | - | - | **hidden** | - |
| markers | 1440 / 390 | - | none | bar 30px / hidden | none | clear / **hidden** | - |
| light, /scenes (DOM grid; light turns the canvas off) | 1440 / 390 | - | as dark | as dark | as dark | as dark | - |

Zero page errors from Refract anywhere. The scene page reports two on both
builds, `data.data.findScene.performers is not iterable` from
`stashUserscriptLibrary7dJx1qPFork/javascript:898`, which is a third-party
plugin. A console line saying `An error occurred! ... configurePlugin` also
shows up on every run of both builds. That is the write guard answering stash-tv's
own boot-time `ConfigurePlugin` (`plugin_id: "stash-tv"`, its app state)
with an empty `data`; it is not a page error.

### Faults, in order of harm

1. **A phone or tablet could not turn picking mode on or off.** At 900 and
   below the toolbar's toggle is demoted with the rest of the bar
   (`12_mobile.css`, the sheet demotion list), and the "Sort and view" sheet
   only had the filter row, which exists only once picking is already on.
   Measured at 820 and 390 with touch: `.mv-picking-toggle-btn` is
   `display: none`, and the sheet had no Multiview rows (section 4.2 "before").
2. **The launcher was hidden at 900 and below** (`12_mobile.css`, "hidden on
   mobile for now"). Only the drawer tile's badge showed the queue, and
   the tile only mirrors Open, so a phone could never clear the queue. At
   multiView's own `bottom: 24px` it would sit inside the dock, which runs
   from 23 to 81px above the bottom edge.
3. **A tap inside a canvas card left the card drawn 150px away from its slot**
   (`before-grid-tap-strands-card.png`). Tapping the add button, or the
   grid's own checkbox (a separate run tapping the checkbox gave the same result), redrew card 0 at
   +143, +149 and it stayed there for the rest of the page's life, with
   `hoveredCards [0]`. That is a scene grid bug from before this lane, but
   multiView is what makes it show: a tap on the card itself opens the scene,
   so nobody saw it until there was a control on the card that keeps you on the page.
4. **The add button sat on the tier ribbon** on every rated card at rest on
   touch, on both the canvas and the DOM card, and on a queued card on
   desktop (`before-rated-390-grid-vs-dom.png`: the "+" covers the "PERFECT" label).
5. **The queued state could not be read over artwork**: a 0.12 accent tint
   with an `--accent-bright` mark, with no dark plate behind it. Mark against
   plate from pixels: 1.15:1 (canvas), 1.56:1 (DOM), 1.40:1 (rated canvas),
   /scenes 1440 (`before-queued-tint.png`).
6. **In light mode the button's plate was lightened to 0.18 black**
   (`14_light.css`), so over pale covers the white "+" measured 1.49:1 and
   1.77:1 at 390. At (0,4,1) that rule also beat the queued state, which
   turned the checked button grey.
7. **Touch reach 0** on every card button at 820 and 390: the painted 28px
   is the whole target.
8. **The launcher's z-index was 9999**, above every modal (1050) and the
   lightbox (1100). This is taken from multiView's stylesheet, not seen on screen.

These were not faults. The WebGL grid host already carries `.scene-card` and
a `/scenes/<id>` link, so multiView puts its button on 40 of 40 mounted canvas cards.
`position: absolute !important` on the host beats multiView's inline
`position = 'relative'`. The hit layer paints above the canvas, so the button
is drawn. `isFilterAddBtnAllowedHere`'s `.scene-card` check passes with the
grid on (the filter button is in the bar at 1440 on every grid surface). The
owned scene page button and the home row buttons worked. On desktop,
Advanced Rating's heart already moves to `right: 40px` in picking mode
(`13_plugins.css`).

---

## 3. What changed, per surface

**Phone and tablet list pages (refract.js, the sort sheet).** A new
**Multiview** group sits at the end of the sheet. Its first row is **Picking**,
a segmented Off / On control. Tapping it clicks multiView's own hidden toggle
through `refractSheetProxy`, and the plugin keeps its own state (P4). Once
picking is on, the second row is the existing **Add this filter to
multiview** row, moved here from Actions. The group appears whenever the
toolbar has multiView's toggle, so it shows on scene lists and entity Scenes
tabs and nowhere else. The sheet re-renders 80ms after a tap, the same way
its other segmented rows do.

**Launcher, 900 and below (12_mobile.css).** The launcher is shown now, at
`bottom: calc(var(--refract-dock-footprint) + 10px)` and `right: 23px`: the same
10px lift above the dock that the sheet and the floating pager use, and the
dock's own resting inset, so the pill's right edge lines up with the dock's.
It hides while the sheet or the drawer is open, because both open into that
same slot.

**Launcher, every width (13_plugins.css).** The z-index is now `var(--z-pager)`
(400), the floating family's layer (6.18). On a coarse pointer, Open and
Clear are 44px (the count chips are read-outs and keep their size).

**Card add button, every card type (13_plugins.css).**
- Queued now looks like 6.19's checked checkbox: accent fill, white mark,
  `--accent-bright` rim, the same glow. After: the mark is the white check on
  `#a855f7`, 3.96:1 by the token values. The pixel reading is 2.08 to 2.16:1,
  but that number mixes in the check's anti-aliased edge pixels
  (`after-queued-light-and-dark.png`, `after-queued-light-rerun.png`).
- On a coarse pointer, a `::after` overlay at `inset: -8px` gives 44px of reach
  without making the painted button bigger. This is the owned scene strip's pattern.
- While picking is on, the tier ribbon yields the top-right corner (and so does the
  rating banner if the customiser moved it right), using the same rule as
  hover and the checked checkbox.

**WebGL scene grid (grid-scenes).** `syncFurniture` yields the ribbon (and a
right-side banner) while `body.mv-picking-mode` is set. The controller reads
the class on its existing 250ms tick; picking is not part of the config
signature, so turning it on or off does not rebake the cards. **The stranded card fix:**
`setHover(true)` no longer takes the card back into the world while the
tilt still holds it during its 400ms reset. Before, it did, and the card kept the
tilt's pivot of (-150, -150) and a zeroed position.

**Home rows (pages-front).** `hideSceneTier` is true while picking is on, so
scene rows draw the rim without the ribbon. Picking is a body class, so it
is part of the signature, and turning it on or off rebakes the row's frames once.

**Light mode (14_light.css).** The two rules that lightened the add button's
plate are removed. The button sits on artwork, which 3.1 rule 4 makes a third
ground that does not change with the mode, the same ruling the card heart already follows.

**Unchanged by design:** the owned scene page button (22px painted with a 44px
overlay, r4 at 820 and 390), the desktop toolbar controls, and the drawer's
Multiview tile.

---

## 4. Proof (after, this branch through :9259)

### 4.1 The matrix

| surface | w | touch | card add | picking toggle | filter add | launcher | scene button | errs |
|---|---|---|---|---|---|---|---|---|
| /scenes, WebGL grid | 1440 | n | 40/40, hover, add y / remove y | bar 30px, click turns picking on | bar 30px, badge 1 | 1267,834,149,42, clear, `window.open` captured | - | 0 |
| /scenes, WebGL grid | 820 | y | 33/33, shown, add y / remove y, **r0 -> r4** | sheet row (4.2) | sheet row (4.2) | **hidden -> 655,1033,142,56, 10px above the dock, Open 44px r4** | - | 0 |
| /scenes, WebGL grid | 390 | y | 26/26, shown, add y / remove y, **r0 -> r4**, card stays in its slot | sheet row | sheet row | **hidden -> 225,697,142,56, 10px above the dock, 44px r4** | - | 0 |
| /scenes, DOM grid | 1440 | n | 40/40, hover, y / y | bar 30px | bar 30px, badge 1 | clear, opened | - | 0 |
| /scenes, DOM grid | 820 | y | 40/40, shown, y / y, **r0 -> r4** | sheet row | sheet row | **hidden -> 655,1033** | - | 0 |
| /scenes, DOM grid | 390 | y | 40/40, shown, y / y, **r3** | sheet row | sheet row | **hidden -> 225,697** | - | 0 |
| performer Scenes tab | 1440 / 390 | n / y | 40/40 hover y/y / 26/26 shown y/y **r0 -> r4** | bar / sheet row | bar badge 1 / sheet row | clear / **hidden -> 225,697** | - | 0 |
| studio Scenes tab | 1440 / 390 | n / y | 12/12 hover y/y / 12/12 shown y/y **r4** | bar / sheet | bar / sheet | clear / **225,697** | - | 0 |
| tag Scenes tab | 1440 / 390 | n / y | 40/40 hover y/y / 26/26 shown y/y **r4** | bar / sheet | bar / sheet | clear / **225,697** | - | 0 |
| group Scenes tab | 1440 | n | none (0 scenes) | bar 30px | none | clear | - | 0 |
| scene page | 1440 | n | - | - | - | clear, opened | 22px, add y / remove y | 2 (third party) |
| scene page | 820 / 390 | y | - | - | - | **hidden -> 690,1033 / 260,697, 44px r4** | 22px r4, y / y | 2 (third party) |
| home rows | 1440 | n | 8/8, hover, add y | - | - | clear | - | 0 |
| home rows | 390 | y | 5/5, shown, add y, **r0 -> r2** | - | - | **hidden -> 225,697** | - | 0 |
| markers | 1440 / 390 | - | none | bar / hidden | none | clear / **260,697** | - | 0 |
| light /scenes | 1440 / 390 | n / y | hover y/y / shown y/y **r0 -> r3** | bar / sheet | bar / sheet | clear / **225,697** | - | 0 |
| light scene page | 1440 / 390 | n / y | - | - | - | clear / **260,697** | 22px, y/y | 2 (third party) |
| rated list, WebGL grid | 1440 / 390 | n / y | hover y/y / shown y/y **r0 -> r2**, ribbon yields | bar / sheet | bar, no slot (sort only, 5) / sheet | clear / **225,697** | - | 0 |
| rated list, DOM grid | 390 | y | shown y/y **r0 -> r4**, ribbon yields | sheet | sheet | **225,697** | - | 0 |

Where reach is under 4, the points that miss land on a peer control or
past the card's edge, never on nothing in particular. On home and the rated
canvas card, the point 21px left of the button's centre is 42px from the card's right edge, which is inside
Advanced Rating's heart (`right: 40px`, 28px wide), and that heart should keep its own target. The
point 21px up is at or past the card's top edge. On the DOM card the card
clips the overlay at its rounded corner.

Every click and tap that toggled the queue was recorded by the guard. None reached
Stash. No launcher overlaps the dock, the Filters tab, the tag sidebar tab,
the pager or the navbar at any width.

### 4.2 The phone path, end to end

`/scenes` at 390 and 820 with touch, `/performers/5/scenes` at 390, and `/scenes` at 390 in
light. Picking starts off, and every step is a real tap:

| step | before (:9998) | after (:9259) |
|---|---|---|
| open the sheet | no Multiview rows | `Multiview` group, `Picking [Off]` |
| tap Picking On | row not found | `mv-picking-mode` set, rows `Picking [On] \| Add this filter to multiview`, launcher hidden while the sheet is open |
| tap Add this filter | row not found | sheet closes, queue `[{type: filter, filter: {c: [...]}}]` (performer tab: `{performerId: "5"}`), write 1, launcher `225,697,142,56`, 10px above the dock, Open and Clear 44x44 and hit |
| tap a card's add button | - | queue gains the scene id, write 2, launcher widens to 177 for the second count |
| tap Open | - | `window.open('/plugin/multiView/assets/index.html?t=...', '_blank')` captured |
| tap Clear | - | queue `[]`, write 3 |
| tap Clear again (empty queue) | - | picking off, launcher gone (multiView's own behaviour) |
| reopen the sheet, Picking On, then Off | not found | on, then off |

Zero page errors on all eight runs, and the route stayed the same from the first step to the last. One
earlier after run tapped the filter row while it was scrolled below the
sheet's visible edge, so the tap landed on the dock and went to /studios.
The rig now scrolls each row into view before tapping it. On an 844 tall
phone the Multiview group is at the bottom of a sheet that scrolls, and it is
reachable (ledger).

### 4.3 The stranded card

`after-grid-tap-check-and-add.png`: the same tap on the grid's checkbox
(left) and on multiView's add button (right) at 390 with touch. Card 0 stays in its
slot. The queued button is the checked-checkbox fill, the heart has moved left,
and in picking mode no ribbon is drawn.

### 4.4 1440 without multiView interaction

Picking off, 1440, dark and light, the same seeded route on both builds:

| surface | regions (navbar, toolbar, first card, grid root, Filters tab, pager, scene panel, strip, scene button, toggle, home card, launcher) | nodes | screenshot PSNR |
|---|---|---|---|
| /scenes WebGL (sorted by title) | all within 2px | 937 / 937 | identical (inf) |
| /scenes DOM | all within 2px | 2461 / 2461 | 66.9 dB |
| /scenes light | all within 2px | 2461 / 2461 | 69.1 dB |
| scene page | all within 2px | 1155 / 1155 | identical (inf) |
| performer Scenes tab | all within 2px | 1462 / 1462 | 37.9 dB: the only difference is the hero's animated favourite hearts, which are placed at random |
| home | all within 2px | 787 / 750 | 114.0 dB |

The home node count is the carousels' lazy rows loading at different times.
Everything on screen matches to 114 dB.

### Shots

`shots/`: `before-rated-390-grid-vs-dom.png`, `after-rated-390-grid-vs-dom.png`,
`before-grid-tap-strands-card.png` (0, 1, 400 and 1900ms after the tap),
`after-grid-tap-check-and-add.png`, `before-queued-tint.png`,
`after-queued-light-and-dark.png` (light taken before the 14_light fix: the
grey plate), `after-queued-light-rerun.png` (light after it),
`after-launcher-390.png`, `after-sheet-390.png`.

---

## 5. Changes recommended in multiview

Each of these can only be fixed in `multiView.js` or `multiView.css`.
Refract already works around items 1, 3 and 4.

1. **Do not overwrite a card's positioning.** `injectCardButtons` does
   `card.style.position = 'relative'`, and that replaced the home canvas host's
   inline `position: absolute !important` (pages-front `card-hosts.ts` had to
   be restructured around it). Replace it with:
   ```js
   if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
   ```
2. **Show the picking toggle only where there is something to pick.**
   `injectPickingModeToggle` keys off any `input[type="range"]`, so the toggle
   shows up on `/scenes/markers` (measured, no scene cards) and on any list
   that has a zoom slider. After the `/scenes/<id>` early return, add:
   ```js
   const p = window.location.pathname;
   if (!/^\/scenes\/?$/.test(p) && !/^\/(performers|studios|tags|groups)\/\d+\/scenes/.test(p)) {
       document.querySelectorAll('.mv-picking-toggle-btn').forEach(b => b.remove());
       return;
   }
   ```
3. **Lower the launcher's z-index** below Bootstrap's modal layer: in
   `multiView.css`, `#mv-launcher { z-index: 1040; }` (it is 9999, above
   every modal and the lightbox).
4. **Make the filter button honest when there is no filter.** On a
   sort-only URL (`/scenes?sortby=rating&sortdir=desc`),
   `parseCurrentFilter` returns null and the "+" does nothing, silently
   (measured, badge stays empty). In `updateFilterBtn`:
   ```js
   const f = parseCurrentFilter();
   btn.disabled = !f;
   if (!f) btn.title = 'Search or filter first to add this list as a slot';
   ```
5. **State for assistive tech.** The card and scene page buttons say "Add
   to Multiview" even when the scene is queued, and none of the three toggles
   says whether it is pressed. Where each state is written (`injectCardButtons`
   click handler, `updateAllButtons`, `injectScenePageButton`,
   `applyPickingMode`):
   ```js
   btn.type = 'button';
   btn.setAttribute('aria-pressed', String(queued));
   btn.title = queued ? 'Remove from Multiview' : 'Add to Multiview';
   ```
   and on the picking toggle, `btn.setAttribute('aria-pressed', String(getPickingMode()))`.

---

## 6. Left open (ledger rows)

- The add button covers the studio logo's hit target while picking is on:
  home rows `.refract-front-studio` 25x25 entirely, the DOM card's
  `.studio-overlay` partly (24x16 at 1440). The logo is decoration that also
  shows on the scene page, the button is on top and works, and stock Stash
  collides in the same way. Not moved; it needs a ruling if the logo link should stay reachable
  during picking.
- The picking toggle on markers and other zoom-slider lists (recommendation 2).
- The Multiview group sits at the bottom of the phone sheet, so on an 844
  tall screen it needs a scroll to reach.
- The desktop launcher floats over the bottom-right cards, the way the pager
  floats over the bottom-centre ones. Nothing was measured under it except cards.
- The two scene-page errors from stashUserscriptLibrary7dJx1qPFork, on
  both builds.
- Focus rings on multiView's controls come from 09's global
  `:focus-visible` rule and were not measured by this lane.
