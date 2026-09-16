# filter-sidebar lane

Stash's filter sidebar and the button that opens it, designed as Refract
surfaces on every list route at every width.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-sidebar` |
| Branch | `filter-sidebar` from `entity-pages` at f2c1c60 |
| Probe port | 9239, `PROBE_LANE=sidebar` |
| Rig | `scratchpad\rig\` (probe.js + stamped.sh + entity/, 9223 changed to 9239) |
| Prescript | `scratchpad\pre-all.js` (errors, console capture, write guard) on every run |
| Dev plugin | `aa-sidebar-css-dev` (CSS only), removed at the end of the lane |
| Live Stash | `refract` f2c1c60, build fingerprint 8d353e52aa35 |

Every run carried `PROBE_SCROLLBARS=1`: the probe hides scrollbars by
default, and Stash's sidebar reserves a scrollbar gutter, so the hidden
default measures a panel 15px wider than the one on screen.

**The live instance runs lite** (`body.refract-lite`), purple accent,
playing-card performer layout, stars rating. Every number below is from
that instance unless it says otherwise, and lite is the binding condition
for this surface rather than an edge case.

---

## 1. What is there (measured, not read)

### The source

`ui/v2.5/src/components/Shared/Sidebar.tsx` (v0.31.1 checkout) and
`components/List/styles.scss`:

- `SidebarPaneContent` renders `.sidebar-toggle-button-container`
  (`position: absolute; height: 100%`) holding a `position: sticky`
  `.btn.btn-secondary.minimal` with `margin-left: -15px` and the
  `fa-sliders` glyph, then the list.
- `.sidebar` is `position: fixed; top: 0; bottom: 0; left: 0; width: 250px;
  z-index: 100; margin-top: $navbar-height; padding-left: 15px;
  overflow-y: auto; scrollbar-gutter: stable; transition: margin-left 0.1s`.
  Closed it is `margin-left: -250px`.
- At `media-breakpoint-up(md)` (768px) an open pane gives its second child
  `margin-left: calc(250px - 15px)`, which is the column reservation.
- `fixedSidebarMediaQuery` is `max-width: 767px`; below it the open sidebar
  overlays the content and `useOnOutsideClick` closes it.
- `useFilteredSidebarKeybinds` binds Mousetrap `esc` to close, **at every
  width**, whenever the sidebar is open. Escape already works; this lane
  must not break it.

### The stock inventory, and what is reachable today

Read off the live DOM with the sidebar open on `/performers` at 1440:

| Element | Selector | Stock visibility |
|---|---|---|
| Toggle | `.sidebar-toggle-button` | every width |
| Search field | `.sidebar-search-container input` | every width |
| Edit Filter | `.edit-filter-button` | **`max-width: 767px` only** (`.sidebar .edit-filter-button { display: none }` at min-width 768 is Stash's own rule) |
| Saved filters | `.sidebar-section.sidebar-saved-filters` | every width |
| Criterion sections | `.sidebar-section.sidebar-list-filter` | every width; 6 on `/performers`, 11 on `/scenes`, 8 on `/galleries` and `/images`, 4 on `/studios` and `/groups`, 2 on `/tags` |
| Show N results | `.sidebar-footer .sidebar-close-button` | **`max-width: 575.98px` only** (`display: none` above it is Stash's own rule) |
| Pagination index | `.sidebar-pane-content > .pagination-index-container` | `/scenes` only, already handled in `04_filters.css` |

`.sidebar-toolbar` does **not** render on any of the seven list routes in
this Stash; the brief's description of it is from an older build. The
sidebar's own header is `.sidebar-search-container` plus the (desktop-
hidden) Edit Filter button. Nothing in this table may be lost.

The theme has **no rule at all** for `.sidebar-search-container`,
`.edit-filter-button`, `.sidebar-footer`, `.sidebar-close-button`,
`.sidebar-saved-filters` or `.sidebar-list-filter`. Everything inside the
panel is inheriting generic form and button rules.

### The faults, measured

All at `/performers`, dark, lite, unscrolled, on the deployed f2c1c60.

**F1. The toggle is 3px off the left edge of the window at every width
above 900.** `-3, 83.8, 39.5 x 33.5` on `/performers`, `/scenes`,
`/studios`, `/tags`, `/groups`, `/galleries` and `/images` alike. Stash's
`margin-left: -15px` against a content edge of 12px is exactly -3.

**F2. Its hit box is 39.5 x 33.5.** Below the 44px floor the narrow lane
set for the list tier, and below `--nav-btn-size` (33.6) on the long axis
by a fraction.

**F3. The two square left corners the comment in `04_filters.css` claims
do not exist.** Computed corners read `12px` on all four: `09_buttons.css`
is a later file and its `.btn` radius wins the `!important` tie. The
button is a fully rounded chip with one border missing
(`border-left: 0`), which is what makes it read as torn rather than as
hugging anything.

**F4. In light mode the panel and the toggle are near-black.**
`08_misc_mid.css:2908` paints both `rgba(16, 16, 19, 0.7)`, a hand-written
dark that `14_light.css` cannot flip. Measured at 1440 light: toggle
background `rgba(16,16,19,0.7)`, ink `rgba(0,0,0,0.88)`. Composited over
the white page that is ink `(10.5,10.5,10.8)` on ground `(88,88,90)`:
**2.77:1**, failing both the 4.5:1 reading floor and the 3:1 non-text
floor. Every label in the panel fails the same way, because the panel
carries the same fill. This is the largest single defect in the surface.

**F5. Nine controls inside the closed panel stay keyboard focusable.**
The closed panel is only moved (`margin-left: -250px`), never hidden:
`visibility` reads `visible` and the panel holds nine focusable nodes, so
Tab walks into an invisible panel.

**F6. At 576 to 767 the open panel buries its own close control.** The
panel is `z-index: 100`; the narrow lane's toggle is `z-index: 91`.
Measured open at 617: toggle `29.5, 64.8, 44 x 44`, panel `0, 70,
250 x 830`. The toggle is underneath it. Below 576 Stash's "Show N
results" footer appears and saves the case; between 576 and 767 the only
ways out are Escape and an outside click, neither of which is visible.

**F7. With the panel open the grid root is 11px under it.** At 1440 open,
`.sidebar-pane-content` is at x 247 (Stash's 235px reserve plus the 12px
gutter) but `.row.justify-content-center` is at x **239** and the panel
ends at 250: Bootstrap's -8px row margin eats the clearance. The WebGL
grid reads `root.clientWidth` on that row (`grid/src/layout.ts:103`), so
the reserve has to clear the row, not the pane.

**F8. The panel keeps its desktop top offset where there is no navbar.**
`04_filters.css` pins `margin-top: calc(var(--nav-btn-size) + 2.6rem)`
with `!important`, which beats Stash's `margin-top: 0` below 576. At 390
the panel starts at y 70 while the toolbar sits at y 23 and the floating
navbar is retired: 70px of dead space at the top of a 390px-wide panel.

**F9. The panel is welded to two window edges.** `left: 0`, `bottom: 0`,
square corners, full viewport height (830px at 1440) carrying about 350px
of content, in a theme where the navbar, the toolbar pill and the
pagination capsule all float inset from the edge. It is the only surface
in Refract that touches the window.

**F10. Its motion is Stash's `0.1s` linear**, not on the theme's scale.

### What is already right, and stays

- The focus ring works: the toggle takes `outline: 2px solid` accent with
  `outline-offset: 2px`. Do not replace it.
- The narrow-width block from the `performer-narrow-fixes` lane
  (`12_mobile.css` ~2427 to 2510) puts the toggle at the head of the list
  toolbar row below 900 as a 44px `--fill-2` pill: measured 22.5, 64.8,
  44 x 44 at 617 and 807, 22.5, 23 at 390, zero overlap with the search
  field. It is kept whole and its material is reused.
- `--tag-sidebar-panel-width` in `13_plugins.css` is the TagSidebar
  **plugin's** own variable and has nothing to do with Stash's sidebar.
  No change.

---

## 2. The design

Written before building. Every value names its token.

### The toggle: where it goes, and why not the toolbar

The obvious answer is that the toggle is the toolbar's first control at
every width, the way the narrow lane already made it below 900. Below 900
that works because the toolbar is `width: calc(100% - 1.5rem)` with a
known left edge, so the button's absolute container can be aligned to it
with one margin.

**Above 900 it is not implementable without owning something.** The
toolbar is `width: fit-content` with `margin: 0 auto` (6.18: the pill
hugs its buttons), so its left edge is `(paneWidth - toolbarWidth) / 2`,
and it is a different number on every route: measured 392.6 on
`/performers`, 375.6 on `/scenes`, 454.4 on `/groups`. The toggle lives
in an absolutely positioned sibling container. CSS cannot derive a
sibling's centred offset. The three ways to get the button inside that
pill are: move the React node (forbidden, 7 and P4), make
`.sidebar-pane-content` a flex container so the toggle and the toolbar
centre as a group (a layout change to seven list routes, the WebGL grid
host and every plugin that renders into the pane, for one button), or
inject a proxy and forward clicks (sanctioned by CLAUDE.md, but it means
two DOM controls for one job and a change to the shared `refract.js`).

So the toggle joins the **floating family** (6.18) in its own right:
pill, glass, inset from the viewport edge, never touching it. It sits at
the page's 12px left gutter (3.6), which is the same gutter the floating
navbar uses, so it lines up under the navbar's brand orb. It takes
`--nav-btn-size` and `--nav-icon-size`, the theme's own size pair for a
standalone round icon button, which puts it in the same size class as the
navbar orbs directly above it and scales with the viewport for free.

It is `position: sticky` and it tracks the toolbar exactly, in both
states, at every scroll position. The derivation, from the measured
geometry:

- the toolbar's margin box starts `0.2rem` below the pane content's top
  and its controls are centred in its `2.9rem` min-height;
- so the button's resting line is
  `margin-top: calc(0.2rem + (2.9rem - var(--nav-btn-size)) / 2)` below
  the pane content's top, which centres it on the toolbar's own controls;
- the toolbar pins at `top: calc(var(--nav-btn-size) + 2.6rem)`, so the
  button's sticky `top` is that plus the same half-difference, minus its
  own margin, which cancels to
  **`top: calc(var(--nav-btn-size) + 2.4rem)`**.

Both clamp after the same 16.5px of scroll, so they never separate.

Below 900 nothing changes: the narrow lane's block keeps the toggle at
the head of the toolbar row as a 44px pill.

### The toggle: material

| State | Recipe | Source |
|---|---|---|
| rest | `--glass-bg`, `1px --glass-border`, `--radius-pill`, `--shadow-lg`, `--glass-blur-xl-sat`, ink `--text-muted` | 3.2 canonical glass, 6.18 floating family |
| hover | `--glass-bg-strong`, `--glass-border-bright`, ink `--text` | the toolbar's own `.btn-secondary:hover`, `04_filters.css:859` |
| open | `--accent-tint`, `--accent-glow` rim, ink `--accent-bright` | the toolbar's own active recipe, `04_filters.css:864`, minus its accent glow shadow (P3: a disclosure being open is a small fact, and a 250px panel already announces it) |
| focus | unchanged: the accent outline that already matches | 6.6 |

Blur on a single button is the 6.5 exception the navbar orbs already
take; it is one surface, not thirty. Lite pins it opaque (below).

### The open state, in CSS and in the accessibility tree

`.sidebar-pane` carries `hide-sidebar`, and the button is a descendant, so
`body.stash-liquid-glass .sidebar-pane:not(.hide-sidebar) .sidebar-toggle-button`
selects the open state with no JS. **The button carries no `aria-pressed`
and no `aria-expanded`** (measured: its only attributes are `title`,
`type`, `class`), so a screen reader announces "Toggle sidebar, button"
and never says whether the panel is open. CSS cannot add an attribute.
This lane ships no `refract.js` change; the gap goes to the ledger as a
choice with a recommendation.

### The panel: a floating sheet

It stops being a wall welded to the window and becomes a Refract surface.

| Property | Value | Why |
|---|---|---|
| `left` | `12px` | the page gutter, 3.6; the same inset as the floating navbar |
| `width` | `250px`, Stash's, unchanged | changing it moves the reserve for no gain |
| `margin-top` | `calc(var(--nav-btn-size) + 2.5rem)` = 68.6px | the stuck toolbar plate's own top line (`top: calc(--nav-btn-size + 2.6rem)` minus the plate's `-0.1rem`), so the panel and the toolbar start on one line |
| `bottom` | `auto`, `height: auto` | the sheet ends where its content ends instead of filling 830px with 350px of content (P7) |
| `max-height` | `calc(100vh - (var(--nav-btn-size) + 2.5rem) - 12px)` | floats 12px clear of the viewport floor; below 768 it also clears the dock with `4.8rem + env(safe-area-inset-bottom)`, the theme's own dock clearance from `12_mobile.css` |
| `background` | `rgba(var(--surface-rgb), 0.72)` | 3.2's surface family for near-opaque floating chrome, alpha per use; 0.72 is the theme's existing alpha for exactly this job (the narrow toolbar plate). It flips to white in light for free, which is what `rgba(16,16,19,0.7)` could never do |
| `backdrop-filter` | `--glass-blur-xl-sat` | a ladder rung, 3.2; one large surface is what blur is for |
| `border` | `1px solid --glass-border` all round, no right-edge seam | 3.2 |
| `border-radius` | `--radius` (16px) | 3.4: surfaces take 16 |
| `box-shadow` | `--shadow-lg` | 3.3, so light flips for free |
| `padding` | `1rem 0.75rem 0.75rem` | the top rem puts the search row's centre on the toggle's line |
| `z-index` | 100, Stash's, unchanged | |

The reserve becomes `margin-left: calc(250px + 1.5rem)` on the open
pane's second child at 768 and up. The sheet shares the content's own 12px
left inset so the two cancel; 1.5rem rather than 1rem because Bootstrap's
row carries -8px and F7 measured the grid root 8px left of the pane. The
grid's first column clears the sheet by 13px.

### Where the toggle goes when the panel is open, at every width

Into the sheet's **top-right corner**, above it (`z-index: 101`, one over
the panel's 100), with the search row inset on the right to clear it.
This is one rule for all widths and it fixes F6: at 576 to 767 the close
control stops being buried. `.sidebar-search-container` takes a
`padding-right` of `calc(var(--nav-btn-size) + 0.5rem)`.

The alternative considered and rejected: park the toggle in a gutter
column between the sheet and the grid. It needs 54px of reserve and
leaves a lone button in an empty canyon beside a 214px panel that
scrolls, which is P7's canonical failure with the parts swapped.

### Sections, rows and type

The panel's contents keep Stash's structure and take the theme's existing
recipes, nothing new: section rules `1px --glass-border`, the search field
is already the house glass input (6.6), and the disclosure buttons already
read `--accent-bright`. No new colour, no new radius, no new duration, no
new blur expression.

### Motion

`margin-left` on the panel and on the toggle: `var(--dur-enter)`
(0.22s, "panel and popover entrances", 3.7) with `--ease-glide`,
replacing Stash's `0.1s` linear. Colour and border on the toggle:
`--dur-fast`. Under `prefers-reduced-motion: reduce` every transition on
both goes to `none` (3.7 rule 3; this is the 14th place).

### Keyboard and focus

- Escape already closes at every width (Stash's Mousetrap binding).
  Verified, not added.
- Tab into the closed panel is F5. Fixed with `visibility: hidden` on the
  closed panel, delayed by `--dur-enter` on the way out so the slide
  still shows, and immediate on the way in so Stash's own
  focus-the-search-field effect still lands.
- The focus ring is already correct and is left alone.

### The five conditions (P5)

| Condition | Behaviour |
|---|---|
| dark | as above |
| light | every value is a token; `--surface-rgb` flips to white, `--glass-*` and `--shadow-lg` flip in `14_light.css`. F4 is fixed by construction |
| lite | the panel and the toggle join lite's pinned list at `rgba(var(--surface-rgb), 0.96)`, the same pin the popovers take (`15_lite.css:60`). Using the surface family rather than `rgb(35,35,35)` means light-plus-lite pins to near-opaque **white**, not a dark slab |
| reduced motion | all transitions `none` |
| reduced transparency | fill to `rgba(var(--surface-rgb), 0.97)`, blur dropped |

### Where the rules live

`04_filters.css` becomes the single home for the panel and the desktop
toggle. `08_misc_mid.css`'s sidebar block (the `rgba(16,16,19,0.7)` fill
and the section border) is deleted and its job folded into `04`.
`12_mobile.css` keeps the narrow lane's block and gains the narrow-width
partners of the new rules. `15_lite.css` gains the pin.
`02_navbar.css`'s hide of the navbar's duplicate toggle is unchanged.

Measuring a **deleted** declaration needs care: a CSS dev plugin can only
win a tie, so it cannot show the `08` block going away. The dev plugin
therefore ships a `08_misc_mid.css` whose sidebar block sets the same
properties to the same values the new `04` block sets. The computed
result is identical to the deployed result where `08` has no rule at all,
and the probe checks every property that block used to set.
