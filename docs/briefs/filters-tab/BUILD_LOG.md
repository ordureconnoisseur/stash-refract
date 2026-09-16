# filters-tab lane

Stash's filter-sidebar toggle becomes a vertical edge tab that reads
"Filters". No icon, minimal protrusion, flush to the window edge.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-filterstab` |
| Branch | `filters-tab` from `entity-pages` at 8ac1d04 |
| Probe port | 9242, `PROBE_LANE=filters-tab` |
| Rig | `scratchpad\ftrig\` (probe.js + stamped.sh + entity/, 9223 changed to 9242) |
| Prescript | `scratchpad\pre-all.js` (errors, console capture, write guard) on every run |
| Dev plugin | `aa-filterstab-dev` (CSS + the aria mirror), removed at the end of the lane |
| Live Stash | `refract` 8ac1d04, build fingerprint 56a21ca92ec3 |

Every run carried `PROBE_SCROLLBARS=1`: the probe hides scrollbars by
default, and Stash's sidebar reserves a scrollbar gutter, so the hidden
default measures a panel 15px wider than the one on screen.

The live instance runs purple accent, playing-card performer layout,
stars rating, and is **not** in lite mode (it was when the
`filter-sidebar` lane ran). Lite is therefore measured by class here, not
by the instance's own setting; section 6 says exactly how.

---

## 1. What this replaces, and why

The `filter-sidebar` lane turned Stash's torn 39.5 x 33.5 toggle into a
round glass icon button at the page's 12px gutter, sticky on the
toolbar's line, moving into the open sheet's top-right corner. The author
rejected it: "needs to be better than that. no icon maybe, sideways
oriented text, filters or smth, like I think I did for one of the plugin
integration tabs. minimal protrusion onto the screen."

The plugin integration tab is real and already in this theme:
`13_plugins.css` ~3399, `.tag-sidebar__toggle`, the TagSidebar plugin's
own vertical tab. This lane lifts that recipe whole rather than inventing
a second one, so the two sidebars in the theme now open the same way and
nothing new enters the vocabulary.

The sheet the previous lane built is untouched. Its rules stay in
`04_filters.css` exactly as they were, and section 4 shows the sheet and
the grid measuring identically before and after on all seven list routes
at all six widths.

---

## 2. The design, and where every number comes from

### Material, lifted from `.tag-sidebar__toggle`

| Property | Value | Source |
|---|---|---|
| orientation | `writing-mode: vertical-rl`, `text-orientation: mixed` | the tag sidebar's tab |
| type | `--fs-xs` (10.08px), weight 600, `--track-eyebrow` (0.08em), uppercase, `line-height: 1` | 3.5 and 6.13, the eyebrow treatment |
| padding | `0.7rem 0.28rem` | the tag sidebar's tab |
| fill | `rgba(var(--surface-rgb), 0.92)` | 3.2's surface family, alpha per use; flips to white in light for free |
| rim | `1px solid var(--glass-border)`, `border-left: none` | 3.2; the tab is welded to the window edge, so the edge it touches has no rim |
| radius | `0 var(--radius-sm) var(--radius-sm) 0` | 3.4, the control radius, right corners only |
| ink | `--text-muted` | 3.1 |
| blur | `var(--glass-blur-xl)` | a ladder rung, 3.2 |
| shadow | `4px 0 16px rgba(0,0,0,0.35)` | the tag sidebar's literal, plus a light partner (below) |
| hover | `--accent-tint` fill, `--accent-glow` rim, `--accent-ink` ink | this file's own toolbar `.btn-secondary:hover` |
| open | the same accent recipe | the mockup |
| focus | unchanged: the accent `outline` that already matched | 6.6 |

Two deliberate departures from a literal lift:

1. **The ink on the accent tint is `--accent-ink`, not
   `--accent-bright`.** The word is the sole carrier of its information,
   so it owes the 4.5:1 reading floor rather than the 3:1 a glyph owes,
   and 3.1 rule 4 reserves `--accent-bright` for fills, rims and marks.
   The `filter-sidebar` lane computed `--accent-bright` on this exact
   fill at 2.13 to 3.59 across the eight light presets, failing even the
   3:1 floor in seven of them. `--accent-ink` resolves to
   `--accent-bright` in dark, so dark is the recipe unchanged, and light
   gets the shade `14_light.css` defines for exactly this.
2. **The shadow gets a light-mode partner.** 3.3 says shadows come from
   tokens so light flips for free, and `14_light.css` takes `--shadow-lg`
   from 0.32 to 0.08 alpha. No token gives a shadow thrown sideways off a
   left edge, so this one is a literal; the light partner takes the same
   0.25 ratio by hand, 0.35 x 0.25 = 0.09, with a comment saying to
   recompute it if the tokens move.

### The word, and the accessible name

The DOM is Stash's: the button holds an `fa-sliders` svg and nothing
else, and CSS cannot put a text node in it. So the svg takes
`display: none` and the word comes from `::before { content: "Filters" }`.

Chrome folds generated content into the accessible name. Measured from
Chrome's accessibility tree over CDP (`PROBE_AX_SEL`):

```
{"role":"button","name":"FILTERS","description":"Toggle sidebar","focusable":true,"disabled":false}
```

The name is the rendered text, so it carries the tab's
`text-transform: uppercase`. Stash's `title` is untouched and becomes the
accessible *description*, so the full announcement is "FILTERS, button,
Toggle sidebar" - the label names the door and the description names the
action. Nothing was lost.

### Geometry, closed

`margin-left: -12px` is the page gutter (3.6). The toggle's container is
absolutely positioned at `.sidebar-pane-content`'s left edge, which on a
list route IS the gutter, so minus the gutter is x 0, flush to the
window.

`margin-top: 0.2rem` is the toolbar's own top margin, so the tab's top
edge starts on the toolbar's top edge rather than centred on it, which is
the line the mockup draws.

The sticky `top` is **the toolbar's own expression**,
`calc(var(--nav-btn-size) + 2.6rem)`, and not the
`calc(var(--nav-btn-size) + 2.4rem)` the round handle used and the brief
named. The brief's reason for naming 2.4rem is the derivation in
`04_filters.css`, which assumed a sticky offset clamps the MARGIN box, so
that the 0.2rem top margin would be part of the sum. **Chrome clamps the
border box.** Measured with 2.4rem at 1200px of scroll: the tab stuck at
y **67.2** and the toolbar at **70.0**, a 2.8px separation that does not
exist at rest and that the previous lane never saw because it computed
the clamp point rather than scrolling to it. With the toolbar's own value
both read 70.0 stuck and 86.5 resting (section 5). This is the one number
in the brief that measurement overrode, and it is overridden in the
direction the brief asked for: "so it tracks the toolbar at every scroll
position."

### Geometry, open

The sheet is at `left: 12px` and is 250px wide, so the tab's `left` is
**262px at every width**, flush to the sheet's right edge. Its `top` is
the sheet's own top plus **16px**, which clears the sheet's 16px corner
radius (`--radius`, 3.4) so the tab meets a straight edge rather than a
curve. Above 768 that is `calc(var(--nav-btn-size) + 2.5rem + 16px)` =
84.6; below 768 `12_mobile.css` restates it as 28, because the sheet
starts at the page's own 12px top padding there.

`position: fixed`, not the sticky of the closed state. The handle's
container is absolutely positioned inside `.sidebar-pane-content`, and
the pane content moves right by the whole 271px reserve when the sheet
opens, so anything measured from it lands past the sheet (the
`filter-sidebar` lane measured x 494.4 for a sheet ending at 262). The
sheet is `position: fixed`, so a fixed tab is the only thing that stays
locked to it.

**The travel does not tween, and this is the one place the design is not
delivered literally.** The rule carries
`transition: ... margin-left var(--dur-enter) var(--ease-glide), left var(--dur-enter) var(--ease-glide)`,
as asked, and the colour properties do tween at `--dur-fast`. But
`position` changes discretely from `sticky` to `fixed`, and CSS cannot
interpolate across that, so the tab arrives at the sheet's edge in one
step while the sheet's own 0.22s `margin-left` slide carries the moment.
The alternative is to keep the tab sticky when open and drive it by
`margin-left: -1.5rem` (the reserve minus the sheet's right edge cancels
to exactly that), which would tween - but a sticky tab tracks the
toolbar, and the open tab has to track the SHEET, which is fixed and does
not scroll. Measured at a 1200px scroll with the sheet open, a sticky tab
would sit 14.6px off the sheet's line. The previous lane reached the same
conclusion for the same reason. Ledgered.

### Below 900

**Decision: the tab replaces the 44px pill.** The
`performer-narrow-fixes` lane put the toggle at the head of the list
toolbar row as a 44px `--fill-2` pill because the desktop toggle's own
geometry landed it on top of the search field. The tab does not need a
place in the row, because it is not in the row: measured at 807 and 617
on a list route, the narrow toolbar's box is at x 22.5 (`width: calc(100%
- 1.5rem)` with auto margins inside a pane content at x 12) and its
`::before` plate is flush with it, so a tab occupying x 0 to 18.9 clears
the pill by **3.6px with nothing moved**. The 52px lead-in the pill
needed is reclaimed by deleting the rule that set it, and the row's
search field gains 43.6px (section 4).

Two numbers change from the desktop tab, and both are the narrow toolbar
tier's own: `top: calc(12px + env(safe-area-inset-top, 0px))` rather than
the floating navbar's expression, and `margin-top: 0.3rem` rather than
0.2rem. Measured, both the tab and the toolbar sit at y 64.8 at 807 and
617 and at y 23 at 390.

**The touch floor, honestly.** The tab measures **18.9 x 66**. Its long
axis clears the 44px touch floor this theme sets for the list tier by
22px; its short axis does not, and it is also under WCAG 2.2 AA's
24 x 24 minimum on that axis. An edge tab whose whole point is minimal
protrusion cannot be 44px wide, and widening it to clear 24 would take
the horizontal padding from 0.28rem to 0.5rem, put the tab at 25.1px, and
then overlap the narrow toolbar's pill by 2.6px, which would mean moving
the toolbar as well. The brief's own framing ("a taller tab, minimum 44px
tall, is fine; the width stays slim") licenses the slim axis, and the
only alternative is the pill the design rejected. Kept as designed and
carried to the ledger as a listed exemption with its reason (3.9).

### The five conditions (P5)

| Condition | Behaviour | Measured |
|---|---|---|
| dark | as above | section 4 |
| light | every value is a token except the shadow, which has a partner. `--surface-rgb` flips to white, `--glass-border` and `--text-muted` flip in `14_light.css` | section 4 and 5 |
| lite | the tab joins lite's pinned surfaces at `rgba(var(--surface-rgb), 0.96)` with the blur named off; **open, it now loses its accent tint too** | section 6 |
| reduced motion | every transition on the tab and the sheet goes to `none` | section 6 |
| reduced transparency | fill lifts to `rgba(var(--surface-rgb), 0.97)` in both states, blur is already nulled document-wide by `01_tokens.css` | section 6 |

The lite change is a consequence of the new geometry and is the one place
this lane touches `15_lite.css`. The round handle sat INSIDE the sheet's
top-right corner, on the sheet's own opaque fill, so a 0.12 accent tint
with no blur had nothing to read as a film over. The edge tab rides the
sheet's OUTER edge with the card grid behind it, so it does. Open, lite
and reduced transparency both pin it to the same opaque surface as the
closed tab, and the accent rim and the accent ink carry the open state.

---

## 3. What was built, and where it went

| File | Change |
|---|---|
| `css/04_filters.css` | the round handle's whole block (~892 to ~1013) replaced in place by the tab, its `::before`, the svg hide, the light shadow partner, hover and the open state. The search row's handle inset deleted. The reduced-motion partner re-worded; the reduced-transparency partner gains the tab |
| `css/12_mobile.css` | the `performer-narrow-fixes` 900px toggle block and the `filter-sidebar` narrow partners (~2445 to EOF) replaced by two rules: the tab's narrow line, and the open tab's top below 768. The sheet's own below-768 block is kept verbatim |
| `css/15_lite.css` | the open tab's pin changed from `--accent-tint` to the opaque surface, with the reason |
| `refract.js` | **one 12-line function**, `mirrorSidebarExpanded`, registered in the consolidated watcher |
| `css/13_plugins.css` | unchanged. `.tag-sidebar__toggle` is the TagSidebar plugin's own tab and is the source of the recipe, not a consumer of it |
| `grid*/`, `pages*/` | untouched |

### The aria mirror

The `filter-sidebar` lane left a ledger row: Stash's toggle carries only
`title`, `type` and `class`, so a screen reader never learns whether the
panel is open, and CSS cannot add an attribute. The row's recommendation
was about eight lines in the consolidated mutation watcher. That is what
shipped:

```js
function mirrorSidebarExpanded() {
    var panes = document.querySelectorAll(".sidebar-pane");
    for (var i = 0; i < panes.length; i++) {
        var btn = panes[i].querySelector(".sidebar-toggle-button");
        if (!btn) { continue; }
        var open = panes[i].classList.contains("hide-sidebar") ? "false" : "true";
        if (btn.getAttribute("aria-expanded") !== open) {
            btn.setAttribute("aria-expanded", open);
        }
    }
}
```

It reads a fact Stash already holds in the DOM rather than owning any
state (P4). The equality guard matters: the watcher observes the whole
body subtree, so an unguarded write would feed itself another pass
forever. Measured across all fourteen route-and-mode sweeps: `false`
closed and `true` open, at every width, tracking the real toggle in both
directions. `node --check` and `bash tools/lint/run.sh refract.js` both
exit 0.

### The dev plugin

`aa-filterstab-dev`, generated from the worktree by
`scratchpad\ftrig\devbuild.py` so it cannot drift. It carries only the
rules this lane changed, concatenated in the theme's own load order, plus
the aria mirror as a plugin script driven by its own observer (the
theme's copy is not in the deployed build).

Three things the `filter-sidebar` lane's notes made cheap, and one this
lane adds:

- The dev sheet was checked by **parsed `cssRules`, not bytes**: 14
  top-level rules, all present. That is the check that catches a slice
  starting inside a comment body, which once made Chrome silently drop
  everything after it.
- A dev sheet can win a tie but cannot remove a rule, so every
  **deletion** needed a DEV-ONLY rule restoring what the deployed-after
  build computes with no rule at all. There are five: the two inert flex
  properties the round handle set, the sheet search row's inset, the
  toolbar's 52px lead-in, the pill's `z-index: 91`, and the 44px open
  position. Each DEV-ONLY value was **read, not assumed**: the search
  row's was checked by deleting the `padding-right` declaration out of
  both live rules through `document.styleSheets` and re-reading the
  computed value, which is `0px`, so the DEV-ONLY `0px` reproduces the
  deployed-after cascade exactly. The 44px open position is the trap this
  lane adds: the old narrow open
  rule is **(0,6,1)** and the new open rule in `04_filters.css` is
  (0,5,1), so the dev sheet had to out-specify it rather than merely
  follow it. Without that the tab measured x 206 below 900 in the dev
  build and x 262 in the deployed one, and nothing in the run would have
  said which was which.
- The dev sheet loads LAST (id `aa-...` sorts before `refract`, and Stash
  loads in descending id order), which makes it beat `09_buttons.css` on
  order as well as on specificity. The shipped file does not have that
  luxury: `04_filters.css` loads BEFORE `09_buttons.css`, which is how
  the previous lane's "two square left corners" turned out never to have
  been on screen. The tab's chain is (0,4,1) against `09`'s `.btn`
  chains, so it wins on specificity regardless of order, and the computed
  radius reads `0px 12px 12px 0px` in the dev build exactly as the
  selector arithmetic says it must in the deployed one.

---

## 4. Before and after

All from the same live Stash with the dev plugin moved in and out, the
identical 30-step action script both times: resize, measure closed, real
pointer click, measure open, real pointer click to close, at six widths.

### /performers, dark

| | before (round handle) | after (edge tab) |
|---|---|---|
| tab, closed, 1440 | `12, 90, 33.6 x 33.6` | **`0, 86.5, 18.9 x 66`** |
| tab, open, 1440 | `216.4, 80.6, 33.6 x 33.6` | **`262, 84.6, 18.9 x 66`** |
| tab, closed, 1100 | `12, 90, 33.6 x 33.6` | `0, 86.5, 18.9 x 66` |
| tab, open, 1100 | `216.4, 80.6, 33.6 x 33.6` | `262, 84.6, 18.9 x 66` |
| tab, closed, 900 | `22.5, 64.8, 44 x 44` | `0, 64.9, 18.9 x 66` |
| tab, open, 900 | `206, 80.6, 44 x 44` | `262, 84.6, 18.9 x 66` |
| tab, closed, 807 | `22.5, 64.8, 44 x 44` | `0, 64.9, 18.9 x 66` |
| tab, open, 807 | `206, 80.6, 44 x 44` | `262, 84.6, 18.9 x 66` |
| tab, closed, 617 | `22.5, 64.8, 44 x 44` | **`0, 64.9, 18.9 x 66`** |
| tab, open, 617 | `206, 24, 44 x 44` | **`262, 28, 18.9 x 66`** |
| tab, closed, 390 | `22.5, 23, 44 x 44` | `0, 23.2, 18.9 x 66` |
| tab, open, 390 | `206, 24, 44 x 44` | `262, 28, 18.9 x 66` |
| protrusion | 45.6 (12 + 33.6) above 900, 66.5 below | **18.9 at every width** |
| tab corners | `--radius-pill`, four borders | `0 12px 12px 0`, three borders |
| sheet, closed, 1440 | `-250, 68.6, 250 x 311` | unchanged |
| sheet, open, 1440 | `12, 68.6, 250 x 311` | unchanged |
| sheet, closed, 617 | `-250, 12, 250 x 338.4` | unchanged |
| sheet, open, 617 | `12, 12, 250 x 338.4` | unchanged |
| grid root, open, 1440 | `275, 137.1, 1153` | unchanged |
| grid root, open, 617 | `19, 146.3, 571` | unchanged |
| toolbar, closed, 1440 | `392.6, 86.5, 639.7 x 40.6` | unchanged |
| toolbar, open, 1440 | `531.6, 86.5, 639.7 x 40.6` | unchanged |
| toolbar, closed, 617 | `22.5, 64.8, 557 x 44` | unchanged |
| toolbar search, closed, 617 | `74.5, 64.8, 360.4 x 44` | **`30.9, 64.8, 404 x 44`** |
| toolbar search, closed, 807 | `74.5, 64.8, 550.4 x 44` | `30.9, 64.8, 594 x 44` |
| toolbar search, open, 390 | `40, 23, 182.9 x 44` | `37.9, 23, 185 x 44` |
| sheet search row, open | `23.5, 83.6, 217 x 29.5`, 27.6px of it padding | `23.5, 83.6, 217 x 29.5`, no padding |
| horizontal overflow | none | none |

**The sheet, the grid and the toolbar box are byte-identical at every
width in both states.** The only things that moved are the tab itself and
the two insets the round handle needed: the narrow toolbar's 52px lead-in
(the search field gains 43.6px at 807 and 617) and the sheet search row's
right padding (the field inside gains 27.6px).

### The protrusion, derived

`--fs-xs` is 10.08px and `line-height: 1`, so the vertical line box is
10.08px wide. Plus `0.28rem` of padding each side at this theme's 14px
root (3.92 x 2 = 7.84) plus the 1px right border: **18.92px**, measured
18.9. The approved mockup reads 20.08 because its padding is written as
4.5px, which is 0.32rem rather than 0.28rem at this root; the brief named
the tag sidebar's own 0.28rem, so that is what shipped, 1.2px slimmer
than the canvas.

### Every list route, after

Tab `0, 86.5, 18.9 x 66` closed and `262, 84.6, 18.9 x 66` open at 1440
on **all seven routes in both modes**, and identically at every other
width: `0, 64.9` closed at 900, 807 and 617, `0, 23.2` at 390, `262, 28`
open at 617 and 390. Fourteen sweeps, 168 measured states, one rect per
width.

Sheet `12, 68.6, 250 x H` open at 1440, H by route: `/tags` 145,
`/studios` 228, `/groups` 229, `/performers` 311, `/galleries` 394,
`/images` 394, `/scenes` 518.5 - every one of them the number the
`filter-sidebar` lane's after-table records. Grid root `275, 1153` on six
of the seven and `275, 1168` on `/groups`, which is short enough not to
have a vertical scrollbar. Zero horizontal overflow on every route at
every width (document `scrollWidth` never exceeded `innerWidth`), zero
uncaught errors, zero console errors beyond the instance's standing
Apollo `configurePlugin` warning, which the write guard causes and which
is present before and after alike.

---

## 5. Behaviour

| check | result |
|---|---|
| open by pointer | a real press and release at the tab's own centre (x 9), resolved by the browser's own hit testing: `.sidebar-pane` loses `hide-sidebar`, the sheet lands at `12, 68.6`, the tab at `262, 84.6`. Verified at **all six widths in both modes**, 84 opens |
| close by pointer | the second click at the tab's new centre (x 271): `hide-sidebar` back, the tab returns to `0, 86.5`. Same 84 closes |
| `aria-expanded` | `false` closed, `true` open, at every width, in every sweep |
| accessible name | `FILTERS`, role `button`, description `Toggle sidebar`, focusable, not disabled |
| keyboard focus | after a real Tab has put Chrome in keyboard modality, the tab takes focus and matches `:focus-visible`; ring `outline: rgb(192,132,252) solid 2px` at `outline-offset: 2px`, which is 6.6's house ring, unchanged from before |
| the shadow under focus | `box-shadow` computes `none` while focused. That is the theme's own control-focus behaviour, not this lane's, and it is why 10.3 says the ring has to be an `outline` here. The ring is visible in the shot |
| Tab into the closed sheet | still refused: the closed sheet is `visibility: hidden` and its search input does not take focus. The `filter-sidebar` lane's fix is intact |
| Escape | Stash's own Mousetrap binding, untouched |
| sticky tracking | real wheel events. At scroll 0 the tab is at y 86.5 and the toolbar at 86.5; at 300 and at 1500 of scroll both are clamped at 70.0. They never separate. With the brief's 2.4rem the same run read tab 67.2 against toolbar 70.0 |
| open while scrolled | at 1500 of scroll, a click puts the tab at `262, 84.6`, on the fixed sheet's line rather than the toolbar's, which is what the fixed open state is for |
| WebGL performer grid, sheet open, 1440 | `.row.justify-content-center` at `275, 137.1, 1153`, `clientWidth` 1153, which is what `computeLayout` reads (`grid/src/layout.ts:103`). Canvas `refract-grid-canvas` at `155, 17.1, 1393 x 900`, its own overscan, which the grid lane owns. Console carries `[refract-grid] registered on PerformerCardGrid` and no errors. Nothing under `grid/`, `grid-scenes/` or `grid-entities/` was touched |

---

## 6. The five conditions, measured

Computed styles read off the live element, dark at 1440 unless noted.

| condition | tab fill | tab blur | tab ink | tab rim | sheet fill |
|---|---|---|---|---|---|
| base dark, closed | `rgba(20,20,24,0.92)` | `blur(24px)` | `rgba(255,255,255,0.55)` | `rgba(255,255,255,0.12)` | `rgba(20,20,24,0.72)` |
| base dark, open | `rgba(168,85,247,0.12)` | `blur(24px)` | `rgb(192,132,252)` | `rgba(168,85,247,0.28)` | `rgba(20,20,24,0.72)` |
| base light, closed | `rgba(255,255,255,0.92)` | `blur(24px)` | `rgba(0,0,0,0.65)` | `rgba(0,0,0,0.1)` | `rgba(255,255,255,0.72)` |
| base light, open | `rgba(147,51,234,0.08)` | `blur(24px)` | `color(srgb 0.317 0.11 0.505)` | `rgba(147,51,234,0.18)` | `rgba(255,255,255,0.72)` |
| lite dark, closed | **`rgba(20,20,24,0.96)`** | **`none`** | unchanged | unchanged | `rgba(20,20,24,0.96)` |
| lite dark, open | **`rgba(20,20,24,0.96)`** rather than the tint | `none` | `rgb(192,132,252)` | `rgba(168,85,247,0.28)` | `rgba(20,20,24,0.96)` |
| lite light, closed | **`rgba(255,255,255,0.96)`** | `none` | unchanged | unchanged | `rgba(255,255,255,0.96)` |
| lite light, open | **`rgba(255,255,255,0.96)`** | `none` | `color(srgb 0.317 0.11 0.505)` | `rgba(147,51,234,0.18)` | `rgba(255,255,255,0.96)` |
| reduced transparency, closed | **`rgba(20,20,24,0.97)`** | `none` | unchanged | unchanged | `rgba(20,20,24,0.97)` |
| reduced transparency, open | **`rgba(20,20,24,0.97)`** rather than the tint | `none` | accent | accent | `rgba(20,20,24,0.97)` |

Transitions: base reads
`background .15s, border-color .15s, color .15s, margin-left .22s glide, left .22s glide`
in every condition above except `prefers-reduced-motion: reduce`, where
the tab and the sheet both read **`none`**, closed and open alike, with
every colour kept.

The light shadow partner lands: `rgba(0,0,0,0.09) 4px 0px 16px` in light
against `rgba(0,0,0,0.35) 4px 0px 16px` in dark.

**The trap that cost this lane an hour, and a rule for the next one: a
transitioned property cannot be read in the tick that changed it.** The
first pass toggled `refract-lite` and read `getComputedStyle` in the same
synchronous block, and read the tab's fill back as 0.92 with the blur
correctly `none`. That looks exactly like a cascade defeat, and an hour
went into a specificity hunt that proved the lite rule matched, was
`!important`, and was (0,5,1) against the tab's (0,4,1). It was winning
the whole time: `background` is in this element's `transition` list and
`backdrop-filter` is not, so the same-tick read returned the START of the
0.15s interpolation for one property and the settled value for the other.
Injecting a synthetic `background: red !important` rule and reading it
back immediately reproduced it, which is what finally named it. Every
number in the table above is read after an 800ms settle. A computed style
that disagrees with the cascade is a timing question before it is a
specificity question, whenever the property is one the element
transitions.

Lite is applied by adding `refract-lite` to `<body>` in the probe rather
than by the instance's own setting, because this instance is not in lite
today. That is faithful for lite in a way it is NOT for light (10.3): the
lite rules are plain CSS gated on the class, with no token re-read at
boot and no server round trip, so a class toggle recomputes them
correctly. Light mode was measured the honest way throughout, with
`entity/pre-light.js` pinning the flag before boot and swallowing the
write back.

### Contrast, from rendered pixels

Clipped screenshots of the tab, ground taken as the modal colour of the
clip and ink as the mean of the 2.5% of pixels furthest from it in
luminance. The word is the sole carrier of its information, so it owes
the **4.5:1 reading floor**, not the 3:1 a glyph owes.

| clip | ground | ink | contrast | floor |
|---|---|---|---|---|
| dark, closed, 1440 | `20,20,24` | `147,147,149` | **5.99:1** | 4.5:1 |
| dark, closed, 617 | `20,20,24` | `148,148,150` | **6.07:1** | 4.5:1 |
| dark, closed, 390 | `20,20,24` | `148,148,150` | **6.07:1** | 4.5:1 |
| dark, hover, 1440 | `38,28,48` | `190,130,250` | **6.01:1** | 4.5:1 |
| dark, hover, 617 | `39,29,49` | `191,131,250` | **6.00:1** | 4.5:1 |
| dark, hover, 390 | `45,35,55` | `191,131,250` | **5.57:1** | 4.5:1 |
| dark, open, 1440 | `38,28,48` | `188,129,247` | **5.90:1** | 4.5:1 |
| dark, open, 617 | `38,28,48` | `191,131,250` | **6.07:1** | 4.5:1 |
| dark, open, 390 | `58,41,55` | `191,131,250` | **5.05:1** | 4.5:1 |
| light, closed, 1440 | `254,254,254` | `90,90,90` | **6.84:1** | 4.5:1 |
| light, closed, 617 | `254,254,254` | `90,90,90` | **6.84:1** | 4.5:1 |
| light, closed, 390 | `254,254,254` | `90,90,90` | **6.84:1** | 4.5:1 |
| light, hover, 1440 | `239,231,245` | `82,29,130` | **9.38:1** | 4.5:1 |
| light, hover, 617 | `239,231,245` | `82,29,129` | **9.41:1** | 4.5:1 |
| light, hover, 390 | `239,231,245` | `82,29,129` | **9.41:1** | 4.5:1 |
| light, open, 1440 | `234,226,240` | `82,29,130` | **8.96:1** | 4.5:1 |
| light, open, 617 | `234,226,240` | `82,29,129` | **8.98:1** | 4.5:1 |
| light, open, 390 | `229,213,212` | `82,29,129` | **7.99:1** | 4.5:1 |

Eighteen clips, every one of them from rendered pixels, lowest 5.05:1. The
open and hover grounds differ by width because the accent tint is
translucent and what sits behind it is a different card each time, which
is 3.9's point about measuring against the ACTUAL rendered ground: the
390 open clip sits over a pale thumbnail and loses a full point against
the 617 one.

The light open ink reads `color(srgb 0.317 0.11 0.505)` in the computed
style, which is `--accent-ink`'s `color-mix(in srgb, var(--accent) 55%,
#000)` resolving. `--accent-bright` in the same place would have been the
2.13 to 3.59 the previous lane computed.

---

## 7. Shots

Under `docs/briefs/filters-tab/shots/`.

Full-page, all `/performers`, from the runs that produced the numbers above:

`after-1440-dark-closed.png`, `after-1440-dark-hover.png`,
`after-1440-dark-open.png`, `after-1440-dark-focus.png`,
`after-1440-dark-scrolled.png` (the tab and the toolbar both stuck at
y 70), `after-1440-dark-lite.png`, `after-1440-dark-lite-open.png`,
`after-1440-light-closed.png`, `after-1440-light-hover.png`,
`after-1440-light-open.png`, `after-617-dark-closed.png`,
`after-617-dark-open.png`, `after-617-light-closed.png`,
`after-617-light-open.png`, `after-390-dark-closed.png`,
`after-390-dark-open.png`, `after-390-light-closed.png`,
`after-390-light-open.png`.

The eighteen `px-*.png` files are the 17 x 62 clips the contrast table was
computed from, kept beside the shots so the numbers can be recomputed.

The full-page shots are quantized to a 96-colour palette to keep the
folder under 3MB. The chrome, which is what they are evidence of, is flat
colour and survives it exactly; the thumbnails behind it posterize.

---

## 8. What was not exercised

- **Eight accents.** Measured on purple, the live instance's setting.
  The numbers that depend on the accent are the hover and open ink, and
  they ride `--accent-ink`, which `14_light.css` defines for exactly this
  and which the `filter-sidebar` lane computed at 7.70 to 10.20 across
  the eight light presets on this same fill. Every other value in the tab
  is accent-free.
- **A real touch device.** The 18.9 x 66 hit box is geometry, not a tap
  test.
- **A detail page's list tab.** The seven list routes are what the brief
  measures. On a detail page (a performer's Scenes tab, say) the pane
  content is inset further than the page gutter, so `margin-left: -12px`
  lands the tab at that inset rather than at x 0. Ledgered.
- **Chrome below 111**, where `--accent-ink` falls back to `--accent`.
- **A screen reader.** The accessible name is read from Chrome's own
  accessibility tree, which is the honest answer to what would be
  announced, but no reader was run. `FILTERS` arriving uppercase is the
  known cost of `text-transform` on a name computed from rendered text.

### Server state

`{ configuration { ui } }` was not written to at any point: every run
carried the write guard, and this lane seeded no setting flag because the
design needs none. The `aa-filterstab-dev` plugin folder was removed and
`reloadPlugins` run at the end of the lane.
