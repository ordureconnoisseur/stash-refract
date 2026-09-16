# performer-narrow-fixes

Lane `performer-narrow-fixes`, worktree `C:\Users\ethork\Projects\stash-refract-perfnarrow`,
from `entity-pages` at 15d8d6d. Probe port 9237, `PROBE_LANE=perf-narrow`.

The report, in the author's words, looking at the owned performer page in a
narrow window: "narrow view port - with the tab buttons. messed up. and the
side bar button to open that filter thing, just hangs about, I thought we
fixed it and made it look refract appropriate."

Two faults, both in shared theme CSS, both present on the theme's own 1.24
page as well as the owned one, and both present on the studio, tag and group
pages and on the plain `/scenes` and `/performers` lists. Nothing here is an
owned-page regression.

## The rig

Probe 9237 (another lane held 9236). `tools/measure/probe.js` and
`stamped.sh` copied into
`...\scratchpad\pn\` with 9223 and 9247 changed to 9237. Every run carried
`pre-errs.js`, `pre-logs.js`, `pre-guard.js` and a locked seed
(`pre-own-on.js` / `pre-own-off.js`) that writes `refract.ownPerformerPage`
explicitly. Auth proxy on :9998 was already up. Zero console errors on every
run. After the lane, `{ configuration { ui } }` holds none of the preview
keys (`own*`: NONE), so nothing was written to the server or the database.

One dev plugin, CSS only: `C:\Users\ethork\.stash\plugins\perfnarrow-css-dev\`
carrying this lane's `12_mobile.css` alone, id `perfnarrow-css-dev` which
sorts before `refract` so it loads last and wins ties. The whole-tail rule did
not apply: `12_mobile.css` was the only sheet this lane changed, and other
lanes (`refract-zz-gridhover-dev`) were live, so shipping the tail would have
put stale copies of their sheets last in the cascade. Before numbers were
taken with the folder moved aside and `reloadPlugins` run, after numbers with
it back; every pair below is from the two states of the same live Stash.

**All measurements below were taken with `PROBE_SCROLLBARS=1`.** The probe
launches Chrome with `--hide-scrollbars` by default, which is fine for
geometry and useless here: it hides the very thing under test, and it also
removes the 15px the page's own vertical bar takes out of the layout width. A
sweep without it reads the strip as 563 wide at 617 instead of 548, and the
strip then appears to fit at 600 when in the real browser it does not. The
hidden-scrollbar numbers were taken first and differ from these only by that
15px.

## Entity used

Performer 864, Vanessa Marie: scenes 64, appears-with 1, galleries 0, images
0, groups 0. **No performer in this library has all five tabs populated** (a
scan of 2,000 performers found none with `group_count > 0`), so "five
populated tabs" could not be exercised. It does not matter for this fault:
Stash and the owned page both render all five tabs whatever the counts, and a
sixth, "Edit Tags", is injected into the same `.nav-tabs` by the
PerformerTagsOverhaul plugin. Six tabs is what the author's screenshot shows
and what is measured here. The last tab cut to "E" in the screenshot is that
plugin's tab.

## A. The tab strip

### What the source does

`css/12_mobile.css:86` (`@media (max-width: 900px)`) lets every `.nav-tabs`
wrap; `css/12_mobile.css:1674`, in a second `@media (max-width: 900px)` block,
overrides it for the entity and scene strips with `flex-wrap: nowrap`,
`overflow-x: auto`, `scrollbar-width: none` and
`::-webkit-scrollbar { display: none }`. **Both breakpoints are 900**, the
second is later and more specific ((0,3,1) against (0,2,1)), so at 617 the
strip is a hidden-scrollbar horizontal scroller. That was the 2026-09-03
ruling ("ONE scrolling row, never two"), and its stated affordance is the peek
of the clipped tab.

The 44px tab box is not this lane's business either: the
`@media (max-width: 820px)` block that opens at `css/08_misc_mid.css:8816`
gives every entity tab `min-height: 44px` at line 8880, which is why a tab is
29 tall at 1440 and 44 below 820.

**Ruling on the boxed active tab.** It is the recipe, not a fault.
`css/09_buttons.css:126-190` paints `.nav-link` as a transparent rounded
rectangle and `.nav-link.active` as an accent-tint fill with an accent rim, at
`--radius-sm`; 6.23 says a tab is a rectangular door and the active one is
the one that is open. Measured at 617: active `bg rgba(168,85,247,0.12)`,
border `rgba(168,85,247,0.28)`, radius 12px, padding 5px 14px; inactive
identical but transparent. The only reason it reads heavier at narrow widths
than at 1440 is the 820px touch floor turning a 29px box into a 44px one, and
that floor was measured and ruled in 08_misc_mid with its own note. Left
alone.

### The actual fault

The strip cannot be scrolled with a pointer and says nothing about being
scrollable. Measured on the owned page at 390, before:

| step | result |
|---|---|
| strip | `scrollWidth 543`, `clientWidth 321`, `offsetHeight - clientHeight = 2` (border only, no bar) |
| a real wheel of +300 over the strip centre | strip `scrollLeft` 0 -> **0**; `window.scrollY` 0 -> **1400** (the page scrolled instead) |
| a real pointer drag of -200 over the strip | `scrollLeft` 0 -> **0** |

Two of six tabs were off the right edge with nothing on screen able to reach
them: the wheel went to the page rather than to the row, there is no
drag-to-scroll without touch, and with the bar hidden there was nothing to
drag. The wheel behaves the same way after the fix, which is why the bar and
not the wheel is the answer.

### The fix

`css/12_mobile.css`, a new
`@media (max-width: 900px) and (hover: hover) and (pointer: fine)` block right
after the scrolling-row block: `scrollbar-width: auto`, `scrollbar-color:
auto` and a 6px `::-webkit-scrollbar` with the accent thumb
(`rgba(var(--accent-rgb), 0.35)`, hover `0.60`, pill radius, transparent
track), plus `overscroll-behavior-x: contain`.

Why this shape:

- It is the rule this file already follows a few hundred lines up for the home
  carousels' slick arrows: "the layout is width-driven, the arrows are
  input-driven". Touch keeps the peek and gets nothing new; a narrow desktop
  window gets the control it has no other way to reach.
- 6.10 is the recipe: thin, track-less, accent-thumbed, accent because it is
  interactive. 6px rather than the global 10px because this is a strip of
  doors, and `.scene-performers` already runs a 4px horizontal bar for the
  same kind of row.
- `scrollbar-width` / `scrollbar-color` are reset to `auto` rather than
  dropped, per 6.10's own note that Chrome discards every
  `::-webkit-scrollbar` rule while a standard scrollbar property is in effect,
  and that both are inherited.
- Every declaration is `!important` only because the rule it must beat
  (`12_mobile.css:1674`, `scrollbar-width: none !important` and
  `::-webkit-scrollbar { display: none !important }`) is.

No mask or fade was added. A permanent right-edge fade lies once the row is
scrolled to its end, and the bar is both the hint and the control.

### A, owned performer page 864, before and after

`clip` is the last tab's right edge minus the strip's; positive means cut off.
`bar` is `offsetHeight - clientHeight` minus the 2px border, so the scrollbar
in pixels.

| W | strip rect | scrollW/clientW | clip | bar before | bar after | every tab reachable, before | after |
|---|---|---|---|---|---|---|---|
| 1440 | 27,686.3 1371x36.6 | 1371 / 1371 | -416.6 | 0 | 0 | yes (no overflow) | yes |
| 807 | 27,956.3 738x51.6 | 738 / 738 | -197.4 | 0 | 0 | yes (no overflow) | yes |
| 617 | 27,1265.7 548x51.6 | 548 / 548 | -7.4 | 0 | 0 | yes (fits by 7.4px) | yes |
| 600 | 27,1256.7 531x51.6 -> 57.6 | 543 / 531 | **+9.6** | 0 | **6** | **no** | yes, bar |
| 576 | 27,1318.2 507x51.6 -> 57.6 | 543 / 507 | **+33.6** | 0 | **6** | **no** | yes, bar |
| 390 | 27,1524.4 321x51.6 -> 57.6 | 543 / 321 | **+219.6** | 0 | **6** | **no** | yes, bar |

Tab rects are unchanged by the fix at every width (the strip grows 6px
downward; the tabs do not move). At 617, before and after:

| tab | rect | active | bg | radius | padding |
|---|---|---|---|---|---|
| Scenes 64 | 29.8,1268.5 102.7x44 | yes | rgba(168,85,247,0.12) | 12px | 5px 14px |
| Galleries | 136.7,1268.5 75.3x44 | no | transparent | 12px | 5px 14px |
| Images | 216.1,1268.5 67.3x44 | no | transparent | 12px | 5px 14px |
| Groups | 287.6,1268.5 67.6x44 | no | transparent | 12px | 5px 14px |
| Appears With 1 | 359.4,1268.5 126.3x44 | no | transparent | 12px | 5px 14px |
| Edit Tags | 489.9,1268.5 77.7x44 | no | transparent | 12px | 5px 14px |

The theme's own page (switch "0") at the same widths reads the same fault, one
step later because its strip is a few pixels wider: clip -7.4 at 617, -2.8 at
600, **+3.6 at 576**, **+189.6 at 390**; bar 0 before, 6 after at 576 and 390.

### Proof the bar is a working control

At 390, after, strip scrolled into view at y 421, bar at y 471-477:

| step | result |
|---|---|
| a real click at (330, 474), in the track right of the thumb | strip `scrollLeft` 0 -> **222** |
| the last tab, "Edit Tags", then | x 268, right 346, strip right 348, **fully on screen** |
| `.focus()` on the last tab | scrolls it into view as well |

Shots: `shots/before-strip-390.png` / `shots/after-strip-390.png`,
`shots/before-strip-576.png` / `shots/after-strip-576.png`.

## B. The list toolbar and the sidebar toggle

### What the source does

Stash's `SidebarPaneContent` (`ui/v2.5/src/components/Shared/Sidebar.tsx:78` in the `stash-fork` checkout)
renders a `.sidebar-toggle-button-container` before the list. The container is
`position: absolute; height: 100%`; the button inside is `position: sticky`
with `margin-left: -15px` and `top: 0.5rem` below `sm`
(`Shared/styles.scss:958` and `:1035`). Refract restyles it in
`css/04_filters.css:797` as a glass button with two square left corners
because on the desktop it hugs the sidebar's edge, and again in
`css/08_misc_mid.css:2910`.

The 900px list tier (`css/12_mobile.css:1781`, the 2026-09-03 list-page
ruling) rebuilt the toolbar as one 44px row of search plus the filter/sort
group. It never gave the toggle a place, so the toggle kept its desktop
geometry and landed on top of the search field.

`css/12_mobile.css:88` also sets `.detail-body .sidebar-pane { position:
unset }` at 900, which is why the pane reads `static` at 617 and the toggle's
absolute container resolves its static position against the pane content box.
That rule is not the fault and is untouched.

### B, before and after, owned performer page 864

| W | | toggle | search | filter | sort | overlap toggle/search | toggle hit |
|---|---|---|---|---|---|---|---|
| 1440 | before | 12,749.8 39.5x33.5 | 401.8,757.9 142x30 | 582.8 30x30 | 617.8 80.6x30 | none | 39.5x33.5 |
| 1440 | after | 12,749.8 39.5x33.5 | 401.8,757.9 142x30 | 582.8 30x30 | 617.8 80.6x30 | none | 39.5x33.5 |
| 807 | before | 12,1034.7 39.5x33.5 | 37.5,1038.7 592.3x44 | 637.8 44x44 | 681.8 72.7x44 | **14 x 29.5** | 39.5x33.5 |
| 807 | after | 37.5,1038.7 44x44 | 89.5,1038.7 540.3x44 | 637.8 44x44 | 681.8 72.7x44 | none | 44x44 |
| 617 | before | 12,1344.2 39.5x33.5 | 37.5,1348.2 402.3x44 | 447.8 44x44 | 491.8 72.7x44 | **14 x 29.5** | 39.5x33.5 |
| 617 | after | 37.5,1348.2 44x44 | 89.5,1348.2 350.3x44 | 447.8 44x44 | 491.8 72.7x44 | none | 44x44 |
| 600 | before | 12,1335.1 39.5x33.5 | 37.5,1339.1 385.3x44 | 430.8 44x44 | 474.8 72.7x44 | **14 x 29.5** | 39.5x33.5 |
| 600 | after | 37.5,1345.1 44x44 | 89.5,1345.1 333.3x44 | 430.8 44x44 | 474.8 72.7x44 | none | 44x44 |
| 576 | before | 12,1396.7 39.5x33.5 | 37.5,1400.7 361.3x44 | 406.8 44x44 | 450.8 72.7x44 | **14 x 29.5** | 39.5x33.5 |
| 576 | after | 37.5,1406.7 44x44 | 89.5,1406.7 309.3x44 | 406.8 44x44 | 450.8 72.7x44 | none | 44x44 |
| 390 | before | 12,1602.9 39.5x33.5 | 37.5,1606.9 175.3x44 | 220.8 44x44 | 264.8 72.7x44 | **14 x 29.5** | 39.5x33.5 |
| 390 | after | 37.5,1612.9 44x44 | 89.5,1612.9 123.3x44 | 220.8 44x44 | 264.8 72.7x44 | none | 44x44 |

The toolbar's own rect never moves (`37.5,1348.2 527x44` at 617 before and
after; `401.8,752.6 621.4x40.6` at 1440 before and after). The 6px the toolbar
row drops at 600, 576 and 390 in the after column is the tab strip above it
growing by its new scrollbar, not the row moving.

The theme's own page reads the same before and after at every width.

### The same fault everywhere else, at 617, before / after

| surface | toggle before | toggle after | overlap before | overlap after |
|---|---|---|---|---|
| owned studio 2359 | 12,393.1 39.5x33.5 | 37.5,397.1 44x44 | 14 x 29.5 | none |
| tag 350 | 12,537.6 39.5x33.5 | 37.5,541.6 44x44 | 14 x 29.5 | none |
| group 1 | 12,354.1 39.5x33.5 | 37.5,358.1 44x44 | 14 x 29.5 | none |
| /scenes | **-3**,60.8 39.5x33.5 | 22.5,64.8 44x44 | 14 x 29.5 | none |
| /performers | **-3**,60.8 39.5x33.5 | 22.5,64.8 44x44 | 14 x 29.5 | none |

On the two list pages the toggle was half off the left edge of the window.
The owned scene page (`/scenes/419`, `refract.ownScenePage`) has no filtered
list at its top level and so no toggle; its tab strip is covered by fix A and
does not overflow at 617 or 390 (six tabs, scrollWidth 369 against clientWidth
369 at 390).

### The fix

`css/12_mobile.css`, a new `@media (max-width: 900px)` block at the end of the
file:

- `.sidebar-pane-content .filtered-list-toolbar { padding-left: 52px }`: 44 for
  the control plus the tier's own 8px gap, the same gap the search field
  carries on its right. The toolbar's outer box does not move, so the stuck
  plate (`::before`, inset -6px) grows to cover the toggle as part of the row
  rather than behind it.
- The toggle button takes `margin: 4px 0 0 0.75rem`. Both numbers are the
  toolbar's own: the tier sets `margin: 4px auto 0` and
  `width: calc(100% - 1.5rem)`, so its left inset is exactly 0.75rem from the
  same content box the toggle's absolute container measures its static
  position from. That is why one value lands the toggle on the toolbar's left
  edge on a detail page (27 + 10.5 = 37.5) and on a list page (12 + 10.5 =
  22.5) without a per-page number.
- 44 x 44, `--fill-2` with a `--glass-border` rim, `--radius-pill`, no blur, no
  shadow, `--text` ink, 18px glyph: the tier's material, not the sidebar's. The
  two square left corners in `04_filters.css` exist because the desktop toggle
  hugs the sidebar's edge; in the row it is one of the row's controls.
- `top: calc(12px + env(safe-area-inset-top, 0px))`, copied from the tier, so
  the two stay on one line stuck as well as unstuck (before, the toggle stuck
  at 7px and the toolbar at 12px).
- `z-index: 91` against the toolbar's 90: the stuck plate paints inside the
  toolbar's stacking context and would otherwise cover the button the moment
  the row stuck.
- Every declaration is `!important` because the rules it must beat are:
  `04_filters.css:797`, `08_misc_mid.css:2910` and the tier's own
  `padding: 0 !important`.

Shots: `shots/before-toolbar-617.png` / `shots/after-toolbar-617.png`.

### The toggle still works

At 617, owned page, after, a real click on the button:

| step | before | after |
|---|---|---|
| button before the click | 12,116 39.5x33.5 | 38,120 44x44 |
| click 1 | `.sidebar-pane` loses `hide-sidebar`, sidebar 27,186 250x789 | same |
| click 2 | `hide-sidebar` back | `hide-sidebar` back |

At 807 the second click landed at x 317, because above Stash's `md` (768) the
open sidebar reserves its column and the whole row moves right with it; the
toggle follows the toolbar, which is the point of deriving its offset from the
toolbar's own.

Below 768 the open sidebar is an overlay lying over the left column of cards.
That is Stash's own design, not the theme's: `Sidebar.tsx:23` sets
`fixedSidebarMediaQuery` to `max-width: 767px` and closes the panel on an
outside click only at that width. Measured identically before and after. Also
measured, and identical before and after: with the sidebar open at 617 the
toolbar's search field is `0 x 0`, because Stash moves search into the sidebar
(the panel's first control is its own "Search..." field). Not a regression;
the toolbar keeps toggle, filter and sort. Before the fix the toggle at x 27
overlapped the filter button at x 45 in that state by 22px; after, toggle
45-89 and filter 97-141, clean.

Light mode at 617, after: toggle 37.5,428.2 44x44, search 89.5,428.2, no
overlap, and the pill reads as the same material as the search field
(`--fill-2` and `--glass-border` both flip with the mode). 1440 light is
identical to 1440 dark and to both before.

## What changed

`css/12_mobile.css` only, +144 lines, two blocks, no `!important` that is not
beating an existing one, no JS, no bundle rebuild, nothing under `grid/`,
`grid-scenes/` or `grid-entities/`. Brace balance checked (266 / 266).

Commit: `81c84d9` on `performer-narrow-fixes`.

## Not exercised

- **Five populated performer tabs.** No performer in this library has
  `group_count > 0`. All five tabs render regardless, and the sixth is a
  plugin's, so the strip was measured at its real width with six tabs.
- **A real touch device.** The `(hover: hover) and (pointer: fine)` branch was
  proved to match in the probe (`matchMedia` true for both) and the base
  hidden-bar rules were left untouched for coarse pointers, but nothing here
  was run on a phone.
- **A drag of the new thumb.** `PROBE_DRAG` runs before `PROBE_ACTIONS`, so it
  cannot be aimed at an element the actions have to scroll into view first. A
  track click was used instead, which exercises the same scroller.
- **Firefox.** `::-webkit-scrollbar` does nothing there; `scrollbar-width:
  auto` restores its platform bar, which is the same intent at a different
  thickness. Untested, no Firefox on this box.

## Residue

Carried into `docs/briefs/owned-pages/LEDGER.md`:

- The strip does not scroll the active tab into view on load. Land on
  `/performers/864/appearswith` at 390 and the strip starts at `scrollLeft 0`
  with the active tab off the right edge. The bar now says so, which it did
  not before, but the row should open on the tab that is open. That is a JS
  change (a `scrollIntoView` on the active `.nav-link` when the strip
  overflows) in refract.js, which this lane did not take.
- The 6px bar spans nearly the whole track when the overflow is small: at 576
  the thumb is about 96% of the width and reads as an accent underline rather
  than a scrollbar. Honest, and it disappears entirely at 617 where the row
  fits, but a minimum thumb inset would read better.
