# phone-sheet lane

The phone's sort sheet opens what its rows name.

| | |
|---|---|
| Worktree | `C:\Users\ethork\Projects\stash-refract-phonesheet` |
| Branch | `phone-sheet` from `entity-pages` at 3fac848 |
| Probe port | 9245, `PROBE_LANE=phone-sheet` |
| Rig | `scratchpad\psrig\` (probe.js + stamped.sh + entity/, 9223 changed to 9245) |
| Prescript | `scratchpad\pre-all.js` (errors, console capture, write guard) on every run, plus `scratchpad\pre-trace.js` for the diagnosis runs |
| Before build | the deployed `refract` at 3fac848, fingerprint `ea3bde8c8dd1`, read over the authproxy on :9998 |
| After build | this worktree, served by a lane-local substituting proxy on :9997 (below) |
| Commits | `788696e` the deferral and the bypass order, `5bcc96e` the two menus that could not be seen, `<this>` the log |

The live instance runs purple accent, stars rating, dark mode, and the
multiView, advancedRating, stash-tv and stashUserscriptLibrary plugins
beside the theme.

---

## 1. The report, and what it turned out to be

> "clicking change for the filter section in the menu it just dismisses
> the menu? doesn't let you actually choose a filter"

Four faults, all on the same surface, none of them a regression: every
one has been there since the sheet landed in `90bec9c` on 2026-09-03.

1. **The Change row opened Stash's sort menu and closed it again inside
   the same tap.** The visible result is the sheet vanishing and nothing
   taking its place, which is exactly what was reported.
2. **Direction, Display mode and Reshuffle applied their change and
   dismissed the sheet**, for two independent reasons at once.
3. **Saved filters opened a menu that could not paint**, 0 x 0, behind a
   scrim over a page with nothing on it.
4. **Select, export, edit, delete opened its menu in the top left
   corner** at desktop row heights with no scrim.

### 1.1 The event trace, which is the evidence for fault 1

`/scenes`, 390 x 844, mobile emulation, real pointer press and release on
the sheet's Change row. `window.__ev` records every document-level
click, pointerdown, mousedown and mouseup in both phases;
`window.__mo` records every `.dropdown-menu` appearing, disappearing or
changing class, with the type of the event that was dispatching at the
time; `window.__la` records every document-level listener added, with
the same.

Before the fix:

| t (ms) | event | phase | target | menus shown |
|---|---|---|---|---|
| 6608 | click | capture | `SPAN.refract-sheet-label` (in the sheet) | 0 |
| 6608 | click | capture | `BUTTON.dropdown-toggle` (**the proxied click**) | 0 |
| 6618 | click | bubble | `BUTTON.dropdown-toggle` | **1** |
| 6630 | click | bubble | `SPAN.refract-sheet-label` (**the outer tap, still going**) | 1 |

and the menu, from the observer:

```
t=6618  added        "bg-secondary text-white dropdown-menu show"  30 items  during: click
t=6630  class:unshow "bg-secondary text-white dropdown-menu"       30 items  during: click
```

and the listeners added while that same click was dispatching:

```
t=6618  document  click  capture  during: click   ER -> d0 -> index-P3WhZ6Nb.js:49:48950
t=6618  document  click  bubble   during: click   ER -> d0 -> index-P3WhZ6Nb.js:49:48965
t=6618  document  keyup  bubble   during: click   ER -> d0 -> index-P3WhZ6Nb.js:49:49019
```

That triple is react-overlays' `useRootClose`: a capture mouse listener,
a bubble mouse listener and a keyup listener, registered together by the
effect that runs when the menu opens. Stash runs react-bootstrap 1.6.6
on react-overlays 5.2.1, and that hook guards against closing on the
event that opened it with exactly one line:

```js
var currentEvent = window.event;
...
if (e === currentEvent) { currentEvent = undefined; return; }
```

`window.event` at registration time was the PROXIED click, because
`refractSheetProxy` called `el.click()` synchronously from inside the
sheet row's own click handler. So the hook skipped the proxied click and
did not skip the outer one, which was still bubbling and reached the
document 12ms later. The menu opened and root-closed in one tap.

On desktop this never happens: the user clicks the toggle itself, the
effect registers with `window.event` set to THAT click, and the guard
skips it.

Measured state after the tap, at 50ms, 200ms and 600ms, all three
identical: one `.dropdown-menu` in the document, 30 items inside it,
`show` absent, `display: none`, rect 0 x 0, the scrim at
`opacity: 0 / pointer-events: none`, the sheet closed. Nothing on
screen. Shots `shots/before-scenes-390-02-change-t050.png`,
`-03-change-t200.png`, `-04-change-t600.png`.

### 1.2 Fault 2 had two causes, and both had to go

`refractBindListSheet`'s document capture handler read the bypass flag
AFTER its outside-tap close:

```js
var open = document.body.classList.contains("refract-list-sheet-open");
if (open && !t.closest(".refract-list-sheet")) { refractCloseListSheet(); ... }
if (refractListSheetBypass) { return; }
```

A proxied click lands on a toolbar control, which by construction is
never inside the sheet, so every proxy the sheet fired counted as a tap
outside it and shut the sheet.

Fixing that alone did not fix the symptom, which is why it is worth
writing down: with the bypass read first, Direction still dismissed the
sheet. The second cause is `onLocationChange` in
`refractBindBurgerGlobalHandlers`, bound to `stash:location` and
`popstate`, which closed the sheet on every location event. A sort
field, a direction, a page size, a display mode and a reshuffle all
rewrite the query string of the list the sheet belongs to, and the
sheet's own rows are what rewrite it. The tell that this was never
intended: `sort-dir`, `per-page`, `view-mode` and `reshuffle` each
schedule `setTimeout(refractRenderListSheet, 80)` to refresh the sheet
they had just closed.

Measured before, 390 on `/scenes`: Direction ascending applied
(`aria-pressed` false to true) and `refract-list-sheet-open` gone;
Display mode List applied and the class gone; Cards per row, which
proxies no click and changes no URL, left the sheet open. That split is
the two causes exactly.

### 1.3 Faults 3 and 4, measured

Saved filters, before: the menu is
`.saved-filter-list-menu.dropdown-menu.show`, a CHILD of
`.saved-filter-dropdown`, and its ancestor chain reads

```
DIV.saved-filter-list-menu.dropdown-menu.show   [flex, visible]
DIV.saved-filter-dropdown.show.dropdown         [none, visible]   <- here
DIV.btn-group                                   [flex, visible]
DIV.filtered-list-toolbar                       [flex, visible]
```

`12_mobile.css` demotes that group into the sheet with
`display: none`, which takes the whole subtree out of the box tree, so
the menu had `show`, eight filters inside it and a rect of 0 x 0. The
body carried `refract-toolbar-dropdown-open`, so the scrim came up over
a page with nothing on it. Shot
`shots/before-scenes-390-05-saved.png`.

Select, export, edit, delete, before: `ListOperationButtons` passes
`menuPortalTarget={document.body}`, so that menu is a body child and
neither the phone's modal rules (`.filtered-list-toolbar
.dropdown-menu.show`) nor the scrim observer's query reached it. It
opened at `0, 2, 159 x 254`, desktop row heights, no scrim, half over
the toolbar. Shot `shots/before-scenes-390-06-ops.png`.

---

## 2. What changed

| File | Change |
|---|---|
| `refract.js` | `refractSheetProxyLater()`, and the five rows that reach outside the sheet use it; the bypass flag is read before the outside-tap close; `onLocationChange` closes the sheet on a PATH change rather than any location change; the scrim observer's query includes the portalled operations menu |
| `css/12_mobile.css` | the phone's modal rules and the touch-row rule extended to the portalled operations menu; a demoted group whose own menu is open comes back as a zero-size out-of-flow box |
| everything else | unchanged |

### 2.1 The deferral

```js
function refractSheetProxyLater(sel) {
    setTimeout(function () { refractSheetProxy(sel); }, 0);
    return true;
}
```

One task later there is no outer click left to root-close anything, and
`window.event` inside the proxied dispatch is the proxied click itself,
which react-overlays' own guard skips. `sort-field`, `saved`, `ops`,
`play` and `mv-add` all go through it, as one rule rather than only the
two that open dropdowns: a row that hands the tap on to a control
outside the sheet waits for the tap to finish. `sort-dir`, `reshuffle`
and `view-mode` keep their synchronous proxy, because they act on a
plain button, open no menu and leave the sheet up.

### 2.2 The two menus that could not be seen

The operations menu joins the existing modal rule by the class Stash
gives it on every route (`scene-`, `performer-`, `image-`, `gallery-`,
`studio-`, `tag-`, `group-` and `scene-marker-list-operations-dropdown`,
all read from `ui/v2.5/src/components/*/`*List.tsx` in the fork), matched
as `body.stash-liquid-glass > .dropdown-menu.show[class*="list-operations-dropdown"]`.
The same selector goes into the scrim observer, so the scrim comes up
for it too.

The saved-filter group comes back into the box tree only while its own
menu is open:

```css
body.stash-liquid-glass .filtered-list-toolbar .saved-filter-dropdown:has(> .dropdown-menu.show) {
    display: block !important;
    position: absolute !important;
    left: 0 !important; top: 0 !important;
    width: 0 !important; height: 0 !important;
    ...
}
body.stash-liquid-glass .filtered-list-toolbar .saved-filter-dropdown:has(> .dropdown-menu.show) > .btn {
    display: none !important;
}
```

Out of flow and zero-size, so the toolbar row is unchanged (measured
below), and the group's own button stays hidden because the sheet is
what opens this now. The `:has()` is scoped to one element inside the
toolbar, not to the card grid, so it is not the `:has()` cost CLAUDE.md
warns about.

`node --check refract.js` and `bash tools/lint/run.sh refract.js` both
exit 0. `12_mobile.css` brace balance 270 / 270.

---

## 3. The rig, and one deviation from the template

The lane's change is inside `refract.js`'s single IIFE, so the
empty-card lane's stand-in-prescript recipe does not reach it: the
deferral needs `refractListSheetBypass`, a closure variable, to be set
around the deferred click, and without it the theme's own capture
handler intercepts the synthetic click and re-opens the sheet. A
prescript outside the IIFE cannot reproduce that.

The template's other route, a JS dev plugin with an id sorting after
`refract`, would load a SECOND copy of the whole 7,000-line theme:
`refract.js` has no "already loaded" guard, so two consolidated mutation
watchers and two sets of unguarded document handlers run, and a console
that carries their noise cannot answer "zero page errors" honestly. A
prescript cannot stand the deployed copy down either, because Stash's
plugin scripts are parser-inserted and have already executed by the time
any observer callback runs.

So this lane measured through `scratchpad\subproxy.js`: 127.0.0.1:9997
forwards to the authproxy on :9998 and substitutes exactly two
responses, `/plugin/refract/javascript` from this worktree's
`refract.js` and `/plugin/refract/css` from the files `refract.yml`
lists, concatenated in manifest order. The Host header is not rewritten,
for the reason the authproxy gives, so every plugin URL Stash builds
comes back pointing at :9997 and stays same-origin under Stash's
`script-src 'self'`. Nothing is written to
`C:\Users\ethork\.stash\plugins\refract\`, no dev plugin folder was
created, and no other lane can see any of it.

The substitution was verified rather than assumed: the served stylesheet
differs from the deployed one by exactly this lane's three CSS hunks and
nothing else (51 diff lines, `\r` stripped from both sides), and every
run asserts from inside the page that the JS it is running contains
`refractSheetProxyLater` and the bypass comment, and the CSS contains
both new selectors. Every "after" table below carries `fixLoaded: true`,
`bypassFirst: true`, `cssFix: true`; every "before" table carries all
three false.

Two things the rig got wrong first, both mine:

1. **A tap on the scrim's own centre is a tap on the menu.** The
   dismissal step used `clickSel` on `.refract-toolbar-dropdown-scrim`,
   whose centre is the viewport centre, which is where the modal menu
   is. One run applied a saved filter that way and the rest of that run
   measured a different list. Nothing was written (the menu's apply is a
   URL change and the guard swallowed nothing extra), but the numbers
   were worthless. Dismissal is now a real tap at (195, 8) / (215, 8),
   above every centred modal.
2. **A failed thumbnail is not a page error.** The error listener
   counted `error` events whose target is an `<img>`, which report no
   message and no filename, so every run ended with a phantom
   `error @?:0`. Resource failures are recorded separately now, and the
   zero-error claims below are script errors only.

`pointer: coarse` and `hover: none` both read FALSE at 390 under the
probe's mobile emulation, so `mobile: true` in
`Emulation.setDeviceMetricsOverride` is not touch emulation. It does not
matter here, because `refractDockIsMobile()` is
`matchMedia("(max-width: 900px)")` and nothing on this surface reads the
pointer media features, but the template's claim that a narrow probe is
"a coarse pointer" is wrong and the ledger carries it.

---

## 4. Proof

Real pointer presses and releases throughout, mobile emulation, from a
freshly loaded document. Six route-and-width sweeps dark, one light,
plus desktop before and after.

### 4.1 The Change row, before and after

`/scenes` 390 x 844 dark. The menu's rect, its item count, and whether
anything is on screen, sampled after the tap.

| | before (`:9998`, 3fac848) | after (`:9997`, this branch) |
|---|---|---|
| menu at ~50ms | `show` absent, `display: none`, 0 x 0 | `show`, `25, 127, 340 x 591`, `fixed`, z 1050 |
| at ~200ms | same | same rect |
| at ~600ms | same | same rect |
| items | 30, all unreachable | 30 |
| on screen | no | yes |
| clears the dock by | n/a | 46px |
| scrim | `0 / none` | `1 / auto` |
| observer | `added ... during: click`, then `class:unshow ... during: click`, 12ms apart | `added ... during: null` |

Shots: `shots/before-scenes-390-0{2,3,4}-change-t*.png` against
`shots/after-scenes-390-0{2,3,4}-change-t*.png`.

### 4.2 A real tap on a sort field

| route x width | picked | sortby before | sortby after | toolbar label after | menu after |
|---|---|---|---|---|---|
| `/scenes` 390 | Created At | `random_45932905` | `created_at` | Created At | closed, scrim `0 / none` |
| `/scenes` 430 | Created At | `random_46394202` | `created_at` | Created At | closed |
| `/performers` 390 | Created At | `random_57359398` | `created_at` | Created At | closed |
| `/performers` 430 | Created At | `random_25082846` | `created_at` | Created At | closed |
| `/images` 390 | Created At | `path` | `created_at` | Created At | closed |
| `/images` 430 | Created At | `path` | `created_at` | Created At | closed |
| `/scenes` 390 light | Created At | `random_17107818` | `created_at` | Created At | closed |

### 4.3 The menu's geometry, every sweep

| route x width | sort menu | items | saved menu | items | operations menu | items | clears dock |
|---|---|---|---|---|---|---|---|
| `/scenes` 390 | `25, 127, 340 x 591` | 30 | `25, 266, 340 x 313` | 8 | `25, 260, 340 x 325` | 7 | 46 / 185 / 179 |
| `/scenes` 430 | `45, 140, 340 x 652` | 30 | `45, 310, 340 x 313` | 8 | `45, 304, 340 x 325` | 7 | 59 / 229 / 223 |
| `/performers` 390 | `25, 127, 340 x 591` | 23 | `25, 339, 340 x 167` | 3 | `25, 302, 340 x 241` | 5 | 46 / 258 / 221 |
| `/performers` 430 | `45, 140, 340 x 652` | 23 | `45, 383, 340 x 167` | 3 | `45, 346, 340 x 241` | 5 | 59 / 302 / 265 |
| `/images` 390 | `25, 127, 340 x 591` | 14 | `25, 381, 340 x 83` | 1 | `25, 302, 340 x 241` | 5 | 46 / 300 / 221 |
| `/images` 430 | `45, 164, 340 x 604` | 14 | `45, 425, 340 x 83` | 1 | `45, 346, 340 x 241` | 5 | 83 / 344 / 265 |
| `/scenes` 390 light | `25, 127, 340 x 591` | 30 | `25, 266, 340 x 313` | 8 | `25, 260, 340 x 325` | 7 | 46 / 185 / 179 |

Every one of those 21 menus reported `onScreen: true` (the whole rect
inside the viewport), `position: fixed`, `z-index: 1050`, and the scrim
at `opacity 1 / pointer-events auto`. The "clears dock" column is the
gap in px between the menu's bottom edge and the dock's top edge, sort /
saved / operations; the smallest anywhere is 46.

Before, the same three at 390: sort 0 x 0 invisible, saved 0 x 0
invisible, operations `0, 2, 159 x 254` in the corner with no scrim.

The saved-filter menu lists real filters and none was applied: `/scenes`
shows Exclude instagram + pornclips, Hidden Gems, Recent Arrivals,
Reels, Showcase, Unsorted; `/performers` shows Performers and fav;
`/images` has none and shows only its Set as default footer. Each was
dismissed with a tap above it.

### 4.4 Dismissal, and the rows that stay

Every sweep, both widths, all three routes:

| step | result |
|---|---|
| tap above the open sort / saved / operations menu | menu closed, `show` gone, scrim `0 / none` |
| Direction ascending | applied, **sheet stays open** |
| Cards per row, one | applied, **sheet stays open** |
| Direction descending | applied, **sheet stays open** |
| Display mode List | applied, **sheet stays open** |
| the sheet's close button | sheet closed, `pointer-events: none`, `opacity: 0` |
| a tap on the sheet's own title | sheet stays open |
| a tap on the scrim, at the 5px band under the sheet | `elementFromPoint` there is `DIV.refract-burger-scrim`; sheet closed |

Before, the same three rows at 390: Direction applied and the sheet
closed; Display mode applied and the sheet closed; Cards per row applied
and the sheet stayed. Shot `shots/before-scenes-390-07-after-dir.png`.

### 4.5 Play, and Add to multiview

`/scenes` 390, run against both builds with the same script:

| step | before (`:9998`) | after (`:9997`) |
|---|---|---|
| the Play row exists | yes | yes |
| tapping it | `/scenes/91095?qsort=...`, a `<video>` on the page, sheet closed | `/scenes/176994?qsort=...`, a `<video>`, sheet closed |
| multiview picking mode, entered from the toolbar's own toggle | `body.mv-picking-mode`, `#mv-filter-add-btn` present | same |
| the sheet's rows in picking mode | 20, ending `mv-add` | 20, ending `mv-add` |
| tapping Add this filter to multiview | sheet closed, still on `/scenes`, picking mode ended | identical |

Play and Add to multiview never opened a dropdown, so neither was broken
by the root-close; they are deferred for one rule, and the run says the
deferral changed nothing about either. What multiView does with the
added filter is its own plugin's business and this lane did not assert
it beyond "picking mode ended", which is the same on both builds.

### 4.6 Desktop 1440, unchanged

`/scenes`, `PROBE_NO_MOBILE=1`, 1440 x 900 dark, the same script against
both builds. Opened by a real click on the sort toggle, closed by a real
click on it again.

| | before | after |
|---|---|---|
| sort toggle rect | `599.5, 91.8, 64.3 x 30` | `599.5, 91.8, 64.3 x 30` |
| sort menu rect | `599.5, 123.8, 221.7 x 300` | `599.5, 123.8, 221.7 x 300` |
| its style | `absolute / z1045 / block / 221.719px / max-height 300px / matrix(1,0,0,1,0,32)` | identical |
| items | 30, first eight Bit Rate, Created At, Date, Duration, File Count, File Modification Time, File Size, Frame Rate | identical |
| the sheet | never opens; `pointer-events: auto`, `opacity: 1`, `refract-list-sheet-open` absent | identical |
| operations menu rect | `840, 124, 158.6 x 189.1` | `840, 124, 158.6 x 189.1` |
| its style | `absolute / z1045 / block / 158.641px / max-height 300px` | identical |
| closing by the toggle | both close | both close |
| page errors | 0 | 0 |

One value differs, and it is inert: with the operations menu open the
body now carries `refract-toolbar-dropdown-open`, where before it did
not. Every rule that binds that class lives inside
`12_mobile.css`'s `@media (max-width: 900px)` block (three rules, all
grepped), so at 1440 it selects nothing, and the measurement is the
proof: the menu's rect, position, z-index, width, max-height and item
list are byte-identical, and the scrim element computes the same
`opacity 1 / pointer-events auto` in both runs because outside that
media query it carries no rules at all and is an empty zero-height div.

Shots `shots/desktop-1440-{before,after}-{sort,ops}-open.png`.

### 4.7 Errors and server state

Script errors across all nine "after" runs: **zero**, except the two a
foreign plugin throws on a scene page
(`stashUserscriptLibrary7dJx1qPFork`, `findScene.performers is not
iterable`) which the "before" runs throw identically, and one
`ScenePlayer.js` null dereference that is the write guard swallowing
`sceneAddPlay` and `sceneSaveActivity` rather than anything this lane
did. Resource errors (missing thumbnails) 0 to 1 per run.

Every run carried the write guard. Swallowed per run: Stash's own
`configurePlugin` boot write for `stash-tv`, and, in the runs that tap
Cards per row or Display mode, one `configureUISetting` for the theme's
settings mirror. Nothing reached the server.

`{ configuration { ui } }` after the lane: the `refract` object holds 53
keys, no `own*` or preview keys from any lane,
`refract.mobileCols` still `2`, `refract.lightMode` still `0`,
`refract.accent` still `purple`. The saved filter the bad run applied
wrote nothing: applying one is a URL change.

No dev plugin folder was created, so none needed removing and
`reloadPlugins` was not run. The deploy directory was not written to.

---

## 5. What is not covered

- **A real touch device.** Everything here is a real pointer press and
  release under mobile emulation, which is what the rig has. The
  dismissal and the proxies are click-based, so a tap should be
  identical, but that is an argument.
- **The other list routes.** `/galleries`, `/studios`, `/tags`,
  `/groups` and `/scenes/markers` were not swept. The operations-menu
  selector matches the class every one of them uses (read from the
  fork's `*List.tsx`), the saved-filter rule is route-independent, and
  the deferral is in the shared action handler, but only `/scenes`,
  `/performers` and `/images` were measured.
- **The eight accents, lite, reduced motion and reduced transparency.**
  Nothing this lane changed is accent- or material-dependent: the
  deferral is timing, the bypass order is logic, and both CSS additions
  are `display` and `position` only, with no colour, blur or shadow.
  Light mode was measured in full at 390 and matches dark to the pixel.
- **The saved-filter menu's own internal layout.** It lands on screen and
  scrolls, but its "Set as default" footer sits over the last row at
  390 (`shots/after-scenes-390-06-saved-menu.png`). That is Stash's own
  panel inside the 340 x 313 modal, not this lane's geometry. Ledger row.
- **What multiView does with an added filter.** Section 4.5.
