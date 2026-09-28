# multiview-wall lane

The author asked for a redesign of how multiView (their own plugin) shows up
in Refract, because "the launcher gets in the way sometimes" and its controls
were in four places. Three directions were mocked and the author chose **C,
the navbar item**. This lane built it: one entry point (a navbar item on
desktop, a dock slot on the phone) and one tray that lists the wall and
carries every multiView control.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-mvwall` |
| Branch | `multiview-wall` from `entity-pages` at 8f630f7 |
| Probe port | 9251, `PROBE_LANE=mv-wall` |
| Rig | `scratchpad\mvwallrig\` (the multiview-support lane's probe.js with its touch steps, 9249 changed to 9251, plus a `key` action step: Tab, Shift+Tab, Escape, Enter as real key events) |
| Prescript | `mvwallrig\pre-all.js`: a copy of `scratchpad\pre-all.js` WITHOUT its first segment, then the multiview-support lane's queue fake. The first segment is the gender-glyph lane's `patch.instead` filter, which keeps only registrations from `refract-zz-gender-dev`; that dev plugin no longer exists, so it would have dropped the theme's own FrontPage, PerformerCardGrid and FilteredRecommendationRow registrations and measured a page nobody runs. Plus one seed file per run. |
| Before build | `entity-pages` 8f630f7 (the main tree, clean), served by a substituting proxy on :9262 |
| After build | this worktree, served by the multiview-support lane's `mvproxy.js` on :9261 (every file in `refract.yml`, joined the way Stash joins them) |
| Commits | `9ee4acf` item, tray, dock slot, removals; `d419087` filter words, toolbar-aware placement, toolbar buttons hidden at their specificity; `1e27ff8` count ink, API listeners; `f4866e1` full wall; `<this>` the log |

No dev plugin, no deploy, nothing written to Stash. Every multiView write the
tray caused was answered by the queue fake and swallowed by the write guard
(`window.__swallowedOps`); `window.open` was recorded, not followed.

---

## 1. Decisions

### 1.1 The label: "Multiview", not "Wall"

The mock says "Wall". The item says **Multiview**, for three reasons, one rule
and two measurements:

- **6.21: labels name what the user controls, in their vocabulary.** The
  user installed a plugin called Multiview ("Multi-View Player" in the
  plugin list), and every string multiView itself puts on screen says
  Multiview: "Add to Multiview" on every card and on the scene page button,
  "Open Multiview" on its launcher. "Wall" appears in multiView's README only
  as a metaphor ("the grid becomes a wall of hand-picked clips").
- **Recognisability with no context.** The item shows on every page while the
  wall is not empty. On `/performers` a word "Wall" next to a 2x2 grid glyph
  reads as a view mode: Stash's own display-mode control already has a Wall
  mode with a grid glyph, on the very toolbar under the navbar.
- **It fits.** 100px wide with no count, 125px with a two-digit count; at
  1100 the library row has 887px of collapse for 459px of icons, and nothing
  in the navbar moved at 1440 (section 3.3).

"The wall" stays as the noun inside the tray, where the header already says
Multiview: "Open the wall", "On the wall", "Clear the wall", as the approved
mock has them.

### 1.2 The phone: a sixth dock slot, when it fits

Measured at 390 on the live dock (`12_mobile.css`): a 344 x 58 capsule with
9px end padding, five slots of 65 x 56 (four routes and More).

| slots | expanded pitch | contracted pitch (44px inset, 8px pad) | 44px floor |
|---|---|---|---|
| 5 (today) | 65.2 | 56.8 | yes |
| **6 (default dock + Multiview)** | **54.3 (measured 54 x 56)** | **47.3** | **yes** |
| 7 (a five-route dock + Multiview) | 46.6 | 40.6 | no |
| 8 (a six-route dock + Multiview) | 40.8 | 35.5 | no |

So the item is a **dock slot, last before More**, whenever the contracted
pitch stays at or above 44 (`refractMvwDockMode`, computed from the live
width, so a narrower phone makes the same call). A user who filled the dock
to five or six routes gets it **behind More**: a Multiview row in the More
sheet's Plugins band with its count, and the count on More itself. Measured:
five routes at 390, the dock stays at six slots, More wears "5", the More
sheet has the Multiview row at 19,515 (352 x 48) with "5", and tapping it
opens the tray from More (`after-more-390-drawer.png`).

The slot sits next to More because both open a sheet; while the tray is open
the dock's pill parks on the slot, the way it parks on More while the More
sheet is open.

### 1.3 The tray on the phone floats above the dock

The mock drew an edge-to-edge sheet covering the dock. Both phone sheets the
theme already has (More and Sort and view) float 12px from the sides and 10px
above the dock's footprint, rising from it, with the dock above the scrim so
the button that opened the sheet also closes it. The tray does the same (z
100, the More sheet's layer), so the three sheets behave as one family.

### 1.4 Where the rule book overrode the mock

- **Open the wall** is 6.5's primary recipe (accent tint, accent-glow rim,
  accent ink), not the mock's solid accent with white text. White on the
  solid accent measures 1.92 (yellow) to 3.96 (purple): under 4.5 in all
  eight presets (P2). Measured ink on the rendered tint: 6.13 dark, 10.04
  light.
- **The counts** keep the mock's solid accent pill, with **black** numerals
  in dark mode (5.3 purple to 10.9 yellow by the token values; 5.20 and 5.31
  from pixels) and, in light mode, where the accent is re-pointed to the
  deeper shade, white on blue, pink, red, yellow and purple (4.60 to 5.38)
  and black on orange, green and teal (5.61 to 6.37). Light purple from
  pixels: 5.38 on the navbar count and on the dock badge (it was 3.90 before
  the per-preset table).
- **The scene page button** keeps the strip's own 22px circle and 44px
  overlay (pages-scene): a 26px square in a row of 22px circles would be the
  one control drawn differently. It takes the mock's queued state, accent
  fill and a white check (`after-d3-scene-1440-scene.png`).

### 1.5 How the tray acts (P4)

Refract never writes the queue. The tray reads multiView's own cache
(`stash-multiview-queue`, `stash-multiview-picking-mode`) and acts by clicking
multiView's own buttons, one task after the user's click (the phone-sheet
deferral). Every path prefers a `window.multiView` function if one exists.

| control | today, through multiView | with the API |
|---|---|---|
| Open the wall | `window.open(PLAYER_URL + "?t=" + Date.now(), "_blank")`, what the launcher's open button does, called inside the user's click so no popup blocker applies | `open()` |
| Remove, scene on screen | clicks that scene's `.mv-add-btn` (only when it shows queued) or, on its own page, `#mv-scene-btn` | `removeAt(i)` |
| Remove, scene not on screen | aria-disabled, "Remove it in the player, or from a page that shows this scene." (hover title, and the status line on tap) | `removeAt(i)` |
| Remove, filter card | aria-disabled, "Remove filter cards in the player." | `removeAt(i)` |
| Add this list as a filter card | clicks `#mv-filter-add-btn`; with picking off, turns picking on with multiView's own toolbar toggle, clicks the filter button multiView just built, turns picking off, all in one task (nothing paints in between) | `addFilterSlot()` |
| Add / Remove this scene | clicks `#mv-scene-btn` | `toggleScene(id)` |
| Add buttons on cards | clicks multiView's toolbar toggle; on pages that have none (home, a scene page) it writes multiView's picking preference and body class, the two things `applyPickingMode` does that matter there, then fires the `storage` event multiView listens for so it refreshes its own buttons | `setPicking(on)` / `getPicking()` |
| Clear the wall | clicks the launcher's `#mv-clear-queue`; with picking off the launcher does not exist, so the preference is set for one task and the `storage` event makes multiView build it, it is clicked, and the preference goes back | `clear()` |

Visibility follows `isFilterAddBtnAllowedHere` for the filter door, and
`parseCurrentFilter` decides whether it is enabled ("Search or filter this
list first. A filter card needs something to match."). At 16 items (multiView's
`MAX_QUEUE`, where its own add paths raise a `window.alert`) both doors say
"The wall is full at 16. Remove something first." and are not driven.

Staying live: a sync pass on the consolidated watcher, on `stash:location` and
popstate (plus once 450ms later, after multiView's own 400ms re-inject), on the
cross-tab `storage` event, on a `multiview:change` event if multiView ever
sends one, and a one-second compare of the two localStorage strings, because a
same-tab change from multiView's five-second config poll fires no event and,
on a page with none of its buttons, no DOM mutation either.

### 1.6 The filter card in words

A queued filter item is `{ type: "filter", filter: { performerId | tagId |
studioId | groupId, q, c: [raw c-params] } }`. The tray names the entity with
one GraphQL read (`findPerformer(id) { name }` and friends, batched as
aliases), writes the search as `Search "text"`, and parses each c-param the
way multiView-player does (Stash's `( )` for `{ }` outside strings) into
`Label: value`, with the modifier in words and a rating in the user's own
scale: `Rating: over 4 stars` for rating100 > 80 in stars mode. Scenes come
from one `findScenes(ids: [...])` read (title, falling back to the file name;
duration; `paths.screenshot`). A scene the library no longer has says "Not in
the library any more"; a failed read says "Details did not load" and retries
on the next open (6.22).

---

## 2. What was removed

| what | where | now |
|---|---|---|
| `#mv-launcher` (floating pill) | multiView, shown by `13_plugins` and placed above the dock by `12_mobile` | `display: none` at every width; its placement rules in 12 are deleted |
| `.mv-filter-add-btn` (toolbar "+") | multiView | hidden at every width (the toolbar's own button rules set display with `!important` at up to (0,5,1), so the rule triples its classes; measured `flex` under a single-class rule, `none` after) |
| `.mv-picking-toggle-btn` (toolbar grid glyph) | multiView | hidden the same way, rescued clone included |
| Multiview group in the phone Sort and view sheet | refract.js (multiview-support lane) | removed with its two actions; measured before: groups `Sort by, Saved filters, View, Actions, Multiview`; after: `Sort by, Saved filters, View, Actions` |
| Multiview tile in the More sheet (a mirror of the launcher's open button, only while picking was on) | refract.js `PLUGIN_ACTION_TILES` and its badge pass | removed; the More sheet carries a Multiview row only when the dock has no room for the slot (1.2) |
| The launcher's styling (pill, open button, counters, clear) | `13_plugins` | removed with it |

Kept: the card add buttons (restyled to the mock's 26px glass square, 8px in
from the corner, concentric radius 8 from the card's 16, scrim film on
artwork, accent fill and check when queued; the 44px overlay is now
`inset: -9px` for the 26px square) and the ribbon yield; the scene page
button (1.4).

---

## 3. Proof (after build through :9261 unless marked)

### 3.1 Where the item is (dark; seed "mixed" = 3 scenes and 2 filter cards, "empty" = [])

| surface | 1440 | 1100 | 900 | 820 touch | 390 touch |
|---|---|---|---|---|---|
| /scenes, mixed | item 1164,19,125,34 "Multiview 5" | 824,19,125,34 "5" | dock slot 589,720,139,56 badge 5 | slot 536,1100,126,56 badge 5 | slot 249,764,54,56 badge 5 |
| /scenes, empty | 1189,19,100,34 no count | 849,19,100,34 | slot, no badge | slot, no badge | slot, no badge |
| performer 705 Scenes tab, mixed | 1206,19,125,34 "5" | 866,19,125,34 | slot, 5 | slot, 5 | slot, 5 |
| scene page 198488, mixed | 1206,19,125,34 "5" | 866,19,125,34 | slot, 5 | slot, 5 | slot, 5 |
| home, empty | 1231,19,100,34 no count | 891,19,100,34 | slot, no badge | slot, no badge | slot, no badge |
| /performers, empty | **hidden** | **hidden** | **no slot (5 slots)** | **no slot** | **no slot** |
| /performers, mixed | 1164,19,125,34 "5" | 824,19,125,34 | slot, 5 | slot, 5 | slot, 5 |
| /scenes, five-route dock | - | - | - | - | **behind More**: More badge 5, More sheet row 19,515,352,48 badge 5 |

Every run: launcher absent, toolbar toggle and filter "+" not visible, no
Multiview sheet group, no More-sheet mirror tile, zero page errors from Refract.
The scene page carries two errors on both builds,
`data.data.findScene.performers is not iterable` from
`stashUserscriptLibrary7dJx1qPFork/javascript:898`, a third-party plugin (the
multiview-support lane recorded the same two). Item hit test: centre true on
every desktop run.

### 3.2 Every control, through multiView

Real clicks at 1440 (`/scenes?sortby=title`, the performer tab, the scene
page, home) and real taps at 390 with touch emulation (`/scenes`, the
performer tab), all starting from the mixed queue with picking off:

| step | result | write captured |
|---|---|---|
| open (item / slot) | tray open, focus on Open the wall, `aria-expanded` true | - |
| Tab / Shift+Tab x2 | focus to the first remove, then wraps to Clear the wall (focus stays in the tray) | - |
| Escape | tray closed, focus back on the item (1440) / the dock slot (390) | - |
| Enter on the item | reopens, focus on Open the wall | - |
| remove, scene on screen (198488 on /scenes; on its own page through `#mv-scene-btn`) | queue loses it, "2 scenes, 2 filter cards", count 4 | configurePlugin 1 |
| remove, scene off screen (17783) | nothing written; status line "Remove it in the player, or from a page that shows this scene." | none |
| Add buttons on cards, on, off | `/scenes` and the tab: multiView's toggle clicked, `mv-picking-mode` on, off; home: preference and body class mirrored, on, off | none (a preference) |
| Add this list as a filter card, `/scenes?sortby=title` | disabled, "Search or filter this list first..." | none |
| Add this list as a filter card, performer tab | queue gains `{type: filter, filter: {performerId: "705"}}`, "3 filter cards", picking back to off | configurePlugin 1 |
| Add / Remove this scene (scene page) | removed, added back, removed | configurePlugin 2 |
| Open the wall | `window.open("/plugin/multiView/assets/index.html?t=1790589518701", "_blank")` captured, tray closed | - |
| Clear the wall (picking off; through the launcher's clear) | queue `[]`, empty state, count gone | configurePlugin 1 |
| outside press (desktop: page background) | closed | - |
| scrim tap (390) | closed, focus back on the slot | - |
| full wall (16) | filter door and Add this scene disabled, "The wall is full at 16. Remove something first." | none |

Every configurePlugin was multiView's own `configurePlugin(plugin_id:
"multiView")` body, recorded by the queue fake and swallowed by the guard; the
only other swallowed operations were stash-tv's boot-time `ConfigurePlugin`
and, on home, refract's own `configureUISetting` sync (both builds). The
server afterwards: `configuration.plugins.multiView.queue` is
`["202670","201947"]` (this lane never read it before starting, so it cannot
say when the second id arrived, but no write from these runs reached Stash:
every one is in `__swallowedOps`), and `configuration.ui.refract` holds no
preview keys.

### 3.3 Nothing else moved (before :9262 vs after :9261, empty queue unless marked)

| run | navbar (15 items: brand, 11 library, New, Stats, Settings) | dock |
|---|---|---|
| 1440 /scenes | all 15 identical to the pixel; item added at 1189 | - |
| 1440 /performers | all 15 identical; item hidden | - |
| 1440 /performers, mixed | all 15 identical; item at 1164 | - |
| 390 /performers | - | identical: 5 slots of 65 at 33, 98, 163, 227, 292 |
| 390 /scenes | - | capsule identical (23,763,344,58); **slots re-space for the sixth**: 54 wide at 33, 87, 141, 195, (Multiview 249), 303 |

The item sits between the library row and the utility buttons in the space
the collapse was already absorbing, so nothing in the navbar moves at 1440 or
1100. On the phone a sixth slot necessarily narrows the other five; that is
the dock's own arithmetic (`--dock-count`), and it is the price of the slot.
It also means the dock gains and loses the slot as you move between a scene
list and, say, /performers with an empty wall (ledger).

### 3.4 The tray at every width (`after-o-*-open.png`)

| width | tray rect | where | overlaps toolbar / Filters tab / dock / pager | targets |
|---|---|---|---|---|
| 1440 | 1108,67,320,545 | under the navbar, slid to the 12px gutter because hung from the item it would cross the toolbar (969 < 1020) | none | desktop sizes; Open 294 x 38 |
| 1100 | 629,135,320,545 | below the toolbar (no free column beside it) | none | desktop |
| 900 (no touch) | 12,195,876,514 | phone sheet, 10px above the dock | none | desktop sizes |
| 820 touch | 12,526,796,563 | phone sheet | none | every remove, the switch and Open reach 4 of 4 points 21px out; Open, the door, Clear 44 tall |
| 390 touch | 12,174,366,579 | phone sheet | none | as 820 |
| 1100, 16 items | 629,135,320,653 | list scrolls 328 of 698; header, Open, door, switch and Clear stay put | none | - |

Light, lite and reduced motion at 1440 and 390: same rects, focus in the
tray, zero errors. Lite pins the tray opaque; reduced motion drops the
transform (opacity only).

Contrast from pixels on the rendered tray (purple, the live accent), dark /
light, 1440: title 15.69 / 16.24, summary 6.04 / 6.66, Open the wall 6.13 /
10.04, eyebrow 6.14 / 6.88, row title 15.56 / 16.11, row duration 5.71 /
5.46, Filter chip 6.95 / 11.10, disabled door 6.50 / 7.05, reason 6.16 / 6.49,
switch label 15.00 / 15.56, helper 5.95 / 5.81, Clear 5.71 / 5.69, navbar
label 5.46 (open, accent ink) / 14.45, count 5.20 / 5.38, switch knob
(non-text) 8.10 / 7.64. 390 within 0.3 of these.

### 3.5 The card add button

`/scenes` at 1440, picking on: 26 x 26 (27 x 27 at a fractional y) at 8px
in from the card's corner (was 28 at 6), radius 8 (was 12), queued fill
`rgb(168, 85, 247)` with the check. At 390 with touch: centre hit on all four
buttons sampled; of the four points 21px out, before 2 (left, down), after
1: the left point, 42px in from the card's right edge, now lands on Advanced
Rating's round heart (`right: 40px`), which by the multiview-support lane's
own rule keeps its target; the down point lands on the grid's hit link on
both builds.

---

## 4. Changes needed in multiview

Everything the tray cannot do, or does by a side door, is one small API.
With this in `multiView.js` (after `toggleScene`), Refract picks each
function up automatically (it feature-detects them one by one) and the
disabled removes come alive:

```js
    // Public API for themes (Refract's multiview tray). Every call goes
    // through the same read-modify-write paths the plugin's own buttons use.
    window.multiView = {
        version: 1,
        getQueue: () => getQueue().slice(),
        getPicking: () => getPickingMode(),
        setPicking: on => { if (getPickingMode() !== !!on) togglePickingMode(); },
        toggleScene: id => toggleScene(id),
        // Remove the item the caller saw at `index`. Matched by value, not
        // by position alone, so a concurrent change from the player, binge
        // or multiview-ios cannot make this remove a different item.
        removeAt: index => {
            const seen = getQueue()[index];
            if (seen === undefined) return;
            const key = JSON.stringify(seen);
            mutateConfigQueue(items => {
                let k = JSON.stringify(items[index]) === key ? index
                    : items.findIndex(x => JSON.stringify(x) === key);
                if (k < 0) return null;
                items.splice(k, 1);
                return items;
            });
        },
        addFilterSlot: () => addFilterSlot(),
        canAddFilter: () => isFilterAddBtnAllowedHere() && !!parseCurrentFilter(),
        clear: () => mutateConfigQueue(() => []),
        open: () => window.open(PLAYER_URL + '?t=' + Date.now(), '_blank'),
    };
```

and one line at the end of `reflectQueue`, and in `applyPickingMode`, so a
theme never has to poll:

```js
        window.dispatchEvent(new CustomEvent('multiview:change'));
```

`clear` is not in the list the brief named; without it Refract clears through
the launcher's X, which only exists while picking is on, so today the tray
builds the launcher for one task to press it (1.5). The five faults the
multiview-support lane handed over still stand except where noted in the
ledger.

---

## 5. Left open (ledger rows)

- The dock slot comes and goes by route while the wall is empty (390: the
  other four slots re-space from 65 to 54 between /scenes and /performers).
  A ruling: keep the brief's visibility rule on the phone, or keep the slot
  whenever multiView is installed so the dock never moves.
- Removing a scene that is not on screen, and removing one filter card, wait
  on `removeAt` (section 4).
- Two side doors retire with the API: the picking mirror on pages without
  multiView's toggle, and Clear through a launcher built for one task.
- The counts' black numerals differ from the notification bell's white on
  the same accent pill; the bell fails the same measurement (3.9) and is
  the one to move.
- Advanced Rating's heart takes the left edge of the card button's 44px
  reach on touch (section 3.5).

## Shots

`shots/`: `after-o-{1440,1100,900,820,390}-open.png`, `after-o-{1440,390}-{light,lite,rm}-open.png`,
`after-d2-perf-1440-open.png` (performer tab, filter door enabled),
`after-d3-scene-1440-scene.png` (scene page: the strip button queued, Remove
this scene), `after-d1-1440-pick.png` (picking on through the tray),
`after-d4-home-1440-cleared.png` (empty state), `after-more-390-drawer.png`
(a five-route dock: the row behind More), `after-s16-1100-open.png` (a full
wall), `after-t1-390-sheet.png` (the Sort and view sheet without its
Multiview group), `after-t2-390-pick.png`, `after-picking-{390,1440}.png` (the
restyled card buttons), `before-launcher-390.png`,
`before-launcher-toolbar-1440.png`, `after-smoke-scenes-1440.png` (the item at
rest).
