# sheet-float lane

The filter sheet stops reserving a column and floats over the list.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-sheetfloat` |
| Branch | `sheet-float` from `entity-pages` at 3db37e6 |
| Probe port | 9243, `PROBE_LANE=sheet-float` |
| Rig | `scratchpad\sfrig\` (probe.js + stamped.sh + entity/, 9223 changed to 9243) |
| Prescript | `scratchpad\pre-all.js` (errors, console capture, write guard) on every run |
| Dev plugin | `aa-sheetfloat-dev` (CSS + the outside-click handler), removed at the end of the lane |
| Live Stash | `refract` 3db37e6, build fingerprint 54c767a999f5 |
| Commits | `f977c11` the change; this log follows |

Every run carried `PROBE_SCROLLBARS=1` (Stash's sidebar reserves a
scrollbar gutter, and the probe's hidden default measures a panel 15px
wider than the one on screen) and `PROBE_NO_MOBILE=1` (617 and 390 are
narrow DESKTOP windows here, not phones).

The live instance runs purple accent, playing-card performer layout,
stars rating, and is not in lite mode.

---

## 1. The ask, and what it was measuring against

The author looked at the filter sidebar on the performer list: "I think
the filter panel should just float above everything else."

It did not. The open sheet reserved a column, in two places, both on
`.sidebar-pane`'s second child:

- `margin-left: calc($sidebar-width - 15px)` at 768 and up
  (`Shared/styles.scss:946`), which `04_filters.css` raised to
  `calc(250px + 1.5rem)` so the reserve cleared Bootstrap's -8px row
  margin;
- `padding-left: 0.5rem` when open (`styles.scss:932`, zeroed again by
  Stash's own `.hide-sidebar` rule at 937). 0.5rem is 7px at this
  theme's 14px root.

Measured on the deployed 3db37e6, `/performers`, dark, opening the
sheet moved the grid and re-laid out the WebGL canvas at every width:

| width | grid root closed | grid root open | canvas closed | canvas open |
|---|---|---|---|---|
| 1440 | `-3, 137.1, 1431` (cw 1431) | `275, 137.1, 1153` (cw 1153) | 1686 | 1393 |
| 1100 | `-3, 137.1, 1091` (cw 1091) | `275, 137.1, 813` (cw 813) | 1331 | 1053 |
| 900 | `-3, 146.3, 891` | `275, 146.3, 613` | 1131 | 853 |
| 807 | `-3, 146.3, 798` | `275, 146.3, 520` | 1038 | 760 |
| 617 | `12, 146.3, 578` | `19, 146.3, 571` | 818 | 811 |
| 390 | `12, 104.5, 351` | `19, 104.5, 344` | 591 | 584 |

`grid/src/layout.ts` reads `clientWidth` off that row, so 1440 open was
a full re-layout of the canvas. 617 and 390 are below Stash's 768
breakpoint and the margin reserve never applied there, which is why the
earlier lanes read them as already overlaying: the 7px they still moved
is the `padding-left`, and a 7px shift is still a shift.

---

## 2. What was built

| File | Change |
|---|---|
| `css/04_filters.css` | the reserve rule DELETED; the closed-only margin reset widened to both states at every width and given `padding-left: 0`; the comment that explained the reserve rewritten to explain why there is nothing to reserve, with the toolbar-coverage ruling; the sheet's shadow raised to `--shadow-2xl` and its `z-index: 100` restated with the measured ladder |
| `refract.js` | `setupSidebarOutsideClose()`, registered in the consolidated watcher beside `mirrorSidebarExpanded()` |
| `css/12_mobile.css` | unchanged |
| `css/15_lite.css` | unchanged |
| everything from the `filter-sidebar` and `filters-tab` lanes | unchanged: the sheet's 250px width, `--radius`, the 0.72 surface fill, the blur rung, the top line, the tab's rect and behaviour, the lite and reduced-transparency and reduced-motion partners, light mode |

### 2.1 The reserve

One rule now cancels both reservations, at every width, in both states:

```css
body.stash-liquid-glass .sidebar-pane > .sidebar-pane-content,
body.stash-liquid-glass .sidebar-pane > :nth-child(2),
body.stash-liquid-glass .hide-sidebar > .sidebar-pane-content {
    margin-left: 0 !important;
    padding-left: 0 !important;
}
```

`> :nth-child(2)` is Stash's own target and `> .sidebar-pane-content` is
what that child is on every list route, so a pane whose second child is
something else still gets the reset. The theme's own
`@media (min-width: 768px)` reserve block is gone rather than overridden.

### 2.2 Elevation

`z-index` stays Stash's 100, restated in the theme's block because the
design now depends on the value rather than inheriting it. The ladder,
read off the live page at 1440 rather than from the source:

| element | position | z-index |
|---|---|---|
| tier ranks, bronze to perfect (`03_cards.css`) | relative | 20 to 70 |
| sticky toolbar pill (`04_filters.css`) | sticky | 90 |
| **the sheet** | fixed | **100** |
| the open Filters tab | fixed | 101 |
| floating pagination (`--z-pager`) | | 400 |
| `nav.top-nav.navbar` | fixed | 1030 |

`.sidebar-pane` is `position: static`, `z-index: auto`, so it is not a
stacking context and the sheet's 100 competes at the root, where the
navbar's 1030 is safely above it. The performer grid's canvas is
`position: static` and paints in flow order, under everything
positioned. 100 is the only rung that is above every card, every hover
halo and every tier ribbon and still under the navbar.

The shadow is `--shadow-2xl`, not the `--shadow-lg` this sheet shipped
with. Measured at 1440 on `/performers`: the same 100px band beside the
sheet's right edge, captured with `box-shadow: none` and with each rung,
differenced per column so only the shadow is being read.

| token | dark, deepest drop | dark ratio vs the card | dark reach | light reach |
|---|---|---|---|---|
| `--shadow-lg` | 0.158 | 1.30:1 | 37px | 24px |
| `--shadow-xl` | 0.313 | 1.86:1 | 46px | 39px |
| `--shadow-2xl` | 0.428 | **2.72:1** | **73px** | **60px** |

Dark ground was a card at luminance 0.627. 1.30:1 over a bright card
reads as a line ON the card; 2.72:1 reads as a plane above it, which is
the fact the sheet now has to carry. All three are tokens and
`14_light.css` redefines `--shadow-2xl` at 0.12 alpha, so light quiets
it by the same construction (3.3).

### 2.3 The toolbar

Above 900 the toolbar pill is `width: fit-content` with auto margins and
its own left edge is past the sheet, so there is no overlap. At 900 and
below the toolbar row starts at the page gutter and the open sheet lies
over it: measured 239.5px wide by 40.2 (900, 807) or 44 (617, 390), and
`elementFromPoint` at the toolbar's own left edge returns a node inside
the SHEET at all four.

It covers rather than dropping below, and the reasons are in the file:
the toolbar's own y is 64.8 at 900 and 807 and 23 at 617 and 390, so no
single expression clears it and the sheet would need a third top line;
the sheet would lose 40px of height on the screens that have the least;
P6 is satisfied because the covered search field's twin is the sheet's
own search field, the Filters tab rides the sheet's outer edge at every
width, and everything past x 262 in the toolbar is still hit-testable;
and the `filter-sidebar` lane already settled the same question below
768, where Stash itself overlays. One design at every width.

### 2.4 Outside-click close

`setupSidebarOutsideClose()` binds one capture-phase `pointerdown` on
the document and closes the sheet by clicking Stash's own toggle, so
Stash computes the close exactly as it does for a real click on the tab
and owns the state (P4, and CLAUDE.md's proxy rule). It is off below
768, where Stash's own `useOnOutsideClick` is wired
(`Sidebar.tsx`, `fixedSidebarMediaQuery`).

What it will not close on, as one selector list:

```
.sidebar, .ignore-sidebar-outside-click, .modal, .modal-dialog,
.popover, .tooltip, .dropdown-menu, .react-select__menu,
.react-select__menu-portal, .saved-filter-list-menu, [role="dialog"]
```

`.sidebar` is the sheet and `.ignore-sidebar-outside-click` is the class
Stash puts on the toggle itself and honours in its own handler. The rest
is what the sheet opens OUTSIDE itself: Stash passes
`menuPortalTarget={document.body}` in `CriterionEditor`,
`LabeledIdFilter` and `HierarchicalLabelValueFilter`, and
`SavedFilterList` portals its own menu, so a click on a tag option would
otherwise be an outside click and dismiss the sheet mid-edit. A press on
the document scrollbar is excluded by comparing the press against
`documentElement.clientWidth/Height`, so dragging the page does not shut
the sheet.

The gesture is cancelled at `pointerdown` in the capture phase, before
the target sees it, and the `mousedown`, `mouseup` and `click` that
follow are swallowed once each, with a 700ms timer as the escape hatch
for a press that produces no click. That is what stops a dismissing
click on a card from also opening the card. The cost is the standard
light-dismiss trade: with the sheet open, the first click on a toolbar
button dismisses and does not activate, so that button needs a second
click. Ledger row below.

Escape is untouched. Stash binds Mousetrap `esc` at every width, and the
ledger already carries the stock behaviour that it does nothing while
focus is in an INPUT.

`node --check refract.js` and `bash tools/lint/run.sh refract.js` both
exit 0. CSS brace balance 204/204.

---

## 3. Before and after, measured

All `/performers`, dark, `PROBE_SCROLLBARS=1`, `PROBE_NO_MOBILE=1`, real
clicks on the tab to open and close, from a freshly loaded document.

The dev plugin can only win a tie, so the deleted reserve was removed
from the theme's own rule in `document.styleSheets` before each run.
**Only the theme's rule was stripped**: Stash's own 235px reserve was
left in place, so the run still proves the new rule beats it. Every
run printed what it stripped and how many rules it walked (10,770
across 18 sheets).

### Grid root, open versus closed, after this lane

| width | closed | open | reclosed | canvas closed / open |
|---|---|---|---|---|
| 1440 | `-3, 137.1, 1431` cw 1431 | `-3, 137.1, 1431` cw 1431 | same | 1686 / 1686 |
| 1100 | `-3, 137.1, 1091` cw 1091 | `-3, 137.1, 1091` cw 1091 | same | 1331 / 1331 |
| 900 | `-3, 146.3, 891` cw 891 | `-3, 146.3, 891` cw 891 | same | 1131 / 1131 |
| 807 | `-3, 146.3, 798` cw 798 | `-3, 146.3, 798` cw 798 | same | 1038 / 1038 |
| 617 | `12, 146.3, 578` cw 578 | `12, 146.3, 578` cw 578 | same | 818 / 818 |
| 390 | `12, 104.5, 351` cw 351 | `12, 104.5, 351` cw 351 | same | 591 / 591 |

`margin-left` and `padding-left` on the pane's second child read `0px`
and `0px` in every one of those eighteen states. Zero page errors, zero
horizontal overflow change.

### The sheet and the tab, unchanged by this lane

| width | sheet closed | sheet open | tab closed | tab open |
|---|---|---|---|---|
| 1440 | `-250, 68.6, 250 x 311` | `12, 68.6, 250 x 311` | `0, 86.5, 18.9 x 66` z 10 | `262, 84.6, 18.9 x 66` z 101 |
| 1100 | same | same | same | same |
| 900 | same | same | `0, 64.9` | `262, 84.6` |
| 807 | same | same | `0, 64.9` | `262, 84.6` |
| 617 | `-250, 12, 250 x 338.4` | `12, 12, 250 x 338.4` | `0, 64.9` | `262, 28` |
| 390 | `-250, 12, 250 x 389.4` | `12, 12, 250 x 389.4` | `0, 23.2` | `262, 28` |

`position: fixed`, `z-index: 100`, `visibility: visible` open and
`hidden` closed, fill `rgba(20, 20, 24, 0.72)`, blur
`blur(24px) saturate(1.4)`, transition `0.22s`, all as the
`filter-sidebar` lane left them.

### z-order, from the browser's own hit testing

`elementFromPoint` at the sheet's own horizontal centre, 8px above its
bottom edge, with the sheet open:

| width | topmost | directly underneath |
|---|---|---|
| 1440 | `div.sidebar` | `a.refract-grid-hit`, `div.row.justify-content-center.refract-grid-root` |
| 1100 | `div.sidebar` | same |
| 900 | `div.sidebar` | same |
| 807 | `div.sidebar` | same |
| 617 | `div.sidebar` | same |
| 390 | `div.sidebar` | `button.refract-grid-fav`, `a.refract-grid-hit` |

That is the whole change in one reading: before this lane the same point
returned `div.sidebar` over `div.sidebar-pane` with no card beneath it
at all, because the column was reserved. Now a real card's hit target is
directly under the sheet at every width and the sheet is still on top.

### The toolbar while the sheet is open

| width | toolbar closed | toolbar open | overlap with the sheet | at the toolbar's left edge |
|---|---|---|---|---|
| 1440 | `392.6, 86.5, 639.7 x 40.6` | `392.6, 86.5, 639.7 x 40.6` | `0 x 40.6` | a toolbar input, not in the sheet |
| 1100 | `222.6, 86.5, 639.7 x 40.6` | `296.1, 86.5, 492.7 x 40.6` | `0 x 40.6` | a toolbar icon, not in the sheet |
| 900 | `22.5, 64.8, 840 x 44` | `22.5, 64.8, 840 x 44` | `239.5 x 40.2` | the SHEET's search field |
| 807 | `22.5, 64.8, 747 x 44` | `22.5, 64.8, 747 x 44` | `239.5 x 40.2` | the SHEET's search field |
| 617 | `22.5, 64.8, 557 x 44` | `22.5, 64.8, 557 x 44` | `239.5 x 44` | the SHEET's Edit Filter button |
| 390 | `22.5, 23, 330 x 44` | `22.5, 23, 330 x 44` | `239.5 x 44` | the SHEET's search field |

The toolbar no longer moves when the sheet opens at 1440, 900, 807, 617
and 390 (before: 392.6 to 531.6 at 1440, 22.5 to 300.5 at 900 and 807,
22.5 to 29.5 at 617 and 390). At 1100 its x still changes, and that one
is Stash's, not this lane's: the toolbar is `width: fit-content` and
Stash drops 147px of controls out of it when the sidebar is open at that
width, so a pill that is 492.7 wide re-centres in the same 1085px pane.
Before this lane it centred in the reserved 814px pane instead, at
435.1; now it centres in the full one, at 296.1.

### Behaviour, 1440 dark, real input only

| step | result |
|---|---|
| tab click opens | `hide-sidebar` drops, sheet at `12, 68.6`, focus lands in the sheet's search field (Stash's own effect) |
| **real click on a card at (700, 400)** | sheet CLOSES and the URL is **unchanged**: `/performers?sortby=random_30938310&sortdir=desc` before and after. The card did not open |
| tab click reopens | sheet back at `12, 68.6` |
| click on a criterion disclosure INSIDE the sheet | stays open; the sheet grows 311 to 659 as Tags expands |
| click on a row of the open criterion editor | stays open (height 398) and the filter APPLIES: the URL gains `c=("type":"tags","modifier":"NOT_NULL")` |
| the KEEP list, checked against live nodes | sheet child `true`, Filters tab `true`, a card `false`, a toolbar button `false`, `<html>` `false`, an option inside a `react-select__menu-portal` `true` |
| blur, then a real Escape keypress | sheet closes. Stash's own Mousetrap binding, not this lane |
| console | zero page errors across the whole sequence |

---

## 4. Two things the rig got wrong first

1. **The stylesheet walk found 161 rules where there are 10,770.** The
   neutraliser walked `document.styleSheets` with
   `if (r.cssRules) { recurse; continue; }`. Since CSS nesting, Chrome
   gives EVERY `CSSStyleRule` a (usually empty) `cssRules`, so that
   branch skips every style rule in the document. It reported 18 sheets
   walked, stripped nothing, and looked like a clean pass; the tell was
   that the reserve was still 271px in the numbers. Test `selectorText`
   BEFORE recursing. This is the same class as 10.1's "a probe that
   returns nothing is broken until proven otherwise", with a new cause.
2. **The first neutraliser stripped Stash's rule as well as the
   theme's.** Matching on `.sidebar-pane:not(.hide-sidebar) > :nth-child(2)`
   hit Stash's own 235px reserve and a `.detail-body` rule too, which
   would have made the run prove nothing about whether the new rule beats
   Stash's. The target is now anchored on `body.stash-liquid-glass`.

A third thing, not the rig's fault: the scratchpad was deleted mid-lane
by another process's startup sweep, taking the rig and the first set of
screenshots with it. Shots are now written straight into
`docs/briefs/sheet-float/shots/` and committed.

---

## 5. Shots

Under `docs/briefs/sheet-float/shots/`:
`after-performers-dark-{1440,1100,900,807,617,390}-{closed,open}.png`,
`beh-1440-dark-afterOutsideClick.png`,
`beh-1440-dark-criteria.png`,
`beh-617-dark-afterOutsideClick.png`,
`beh-617-dark-criteria.png`.

---

## 6. PENDING

The local Stash on :9999 went down partway through the proof. These are
not measured yet and nothing below should be read as passing:

- **PENDING** light mode at all six widths, `/performers`.
- **PENDING** the other five routes: `/scenes`, `/studios`, `/tags`,
  `/galleries`, `/images`, dark and light, all six widths.
- **PENDING** the 617 behaviour numbers. The shots exist on disk from a
  run whose output was lost with the scratchpad; the numbers are not
  recorded, so the outside-click close at 617 counts as unmeasured.
- **PENDING** keyboard focus into the open sheet (`PROBE_KEYBOARD=1`).
- **PENDING** lite mode (`refract-lite`) with the sheet open over cards.
- **PENDING** `prefers-reduced-motion: reduce` (`PROBE_MEDIA`).
- **PENDING** `prefers-reduced-transparency: reduce`, which the
  `filter-sidebar` lane also reasoned rather than emulated.
- **PENDING** the eight accents. Nothing in this lane's change is
  accent-dependent, but that is an argument, not a measurement.
- **NOT EXERCISABLE HERE** the react-select portal guard. The sidebar on
  `/performers` renders 6 sections with 0 `react-select` controls and 0
  portals, and `/scenes` renders 11 sections with the same 0; Stash's
  portalled selects live in the criteria MODAL, which the KEEP list
  covers as `.modal`. The guard was verified by matching the KEEP list
  against a real portal container appended to the live document
  (`portalOption: true`), not by clicking a live menu.
