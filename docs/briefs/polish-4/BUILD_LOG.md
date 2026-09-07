# polish-4

The lane that acted on `docs/briefs/review4-settings/REVIEW.md` (N1 to N7),
plus two items handed over mid-lane by the overseer: `review4-performer`'s
N1 (item 8) and `review4-studio`'s theme-wide ledger row on the edit form's
light-mode button ink (item 9).

Worktree `C:\Users\ethork\Projects\stash-refract-polish4`, branch `polish-4`
off `entity-pages` at `4b5d73b`. Probe port 9252, `PROBE_LANE=polish-4`, the
write guard on every run.

## The rig

This lane has no bundle. Its whole surface is `refract.js` and the
stylesheets, which are exactly the files the shared deploy directory holds,
and that directory belongs to the overseer. So the candidate reached the
browser through `settings-fixes-2`'s swap proxy the way `polish-3` did: pass
everything through to the authproxy on `:9998`, and on the two concatenated
endpoints (`/plugin/refract/javascript`, `/plugin/refract/css`) replace each
changed file's deployed bytes with this worktree's. A match count that is
not 1 fails the request with a 500 rather than serving a bundle that is
quietly half this build. This lane's copy runs on `:9354` and overrides six
files: `refract.js`, `08_misc_mid.css`, `11_misc_tail.css`, `12_mobile.css`,
`14_light.css` and `15_lite.css`.

**The deploy directory was never written to.** Every file in it was byte
identical to this tree's base with carriage returns stripped, checked before
the first run: `refract.js` and all nineteen stylesheets. So "before" is the
deployed build measured directly (`BUILD=deployed`, straight to `:9998`) and
"after" is this worktree served in front of it. Same server, same session,
same expression.

### Three additions to this lane's probe copy

All three are in the private copy only; the shared `tools/measure/probe.js`
is untouched, and all three belong in it.

- **`PROBE_AX_SEL` prints `pressed`, `selected` and `focusable`.** It printed
  `role`, `name`, `description` and `disabled` and stopped there, so a button
  with a painted on-state and no ARIA state read exactly like one that had
  it: the tree's own answer to `aria-pressed` was not on the line. N1 and N6
  are both read off it.
- **A `moveSel` action**, which is `clickSel` with the click taken off. A
  hover state on a control whose coordinates are only known in the page
  cannot be reached any other way, and `clickSel` would ACTIVATE it, which on
  an edit form means running Auto tag or saving a record.
- **A `type` action**, real characters into whatever is focused, mid-script.
  `PROBE_KEYS` runs only after the whole action list, so a run that has to
  make a form dirty BEFORE it screenshots the result cannot use it. Item 9's
  Save button is disabled until Stash's form is dirty.

One trap worth writing down, because it cost a wrong conclusion: the swap
proxy serves from a mirror directory, so **every edit needs a re-sync before
the next run**. The runner's "build measured" line is a fingerprint of the
WORKTREE, not of what the proxy is serving, so after an edit and no sync it
prints a new hash while the browser still runs the old bytes.

## Commits

| hash | what |
|---|---|
| `bed996e` | N1, N3, N4, N5, N6: `refract.js`, the accent row's ninth button, the preview's tab stops, the kind tablist and two strings |
| `2f2820d` | N2, N7: the lite sheet names the playing card's stat badges, and the accent row ends wide enough for its own hit bands |
| `ed9cb17` | the build log so far, and the ledger's switch-target range corrected to 41 to 43 |
| `e994bcd` | item 10: the three grid switches name the card tilt and its glare |
| `b6509fc` | items 8 and 9: the Ascension pill follows the owned band, and the edit form's action row gets a light arm |
| `bf19e33` | items 8, 9 and 10 in the build log, and four closed ledger rows |
| `d283bf7` | the ten-cell gate |
| `42a829a` | item 9's three surfaces and the owned studio row confirmation |
| `315d105` | the Save button numbers, the server read, and the probe-profile disk note |

---

## 1. N1. The light/dark toggle is the one control in the panel with a visible state and no ARIA state

**Fix.** Two attributes on one `createElement` in `refract.js`. The ninth
button in the accent row now carries `aria-pressed={lightOn}` and the same
`aria-describedby` the eight colour swatches beside it took in round 3.

Read from Chrome's accessibility tree, drawers open, one run per cell. The
shared `PROBE_AX_SEL` prints role, name, description and disabled, so the
tree's own answer to `aria-pressed` was not on the line at all; this lane's
probe copy prints `pressed`, `selected` and `focusable` as well, and the
numbers below are that read rather than a DOM attribute read.

| run | `pressed` | accessible description |
|---|---|---|
| before, dark (light off) | **absent** | "Switch to light mode", from its `title` |
| after, dark (light off) | **`false`** | "Click a swatch to apply instantly. Saved with your Stash settings, so every browser you open Stash in gets the same accent." |
| before, light (light on) | **absent** | "Switch to dark mode" |
| after, light (light on) | **`true`** | the row's help, verbatim |

So the tree now reports the state the button paints, and it tracks
`.is-active` in both directions: false where the class is absent, true where
the CSSOM sweep in the review reports it matching. The name is unchanged
("Toggle light/dark mode") and the `title` still carries the action, which is
what a pointer user reads.

## 2. N3. The Scene list row's shared reassurance

**Fix.** One clause, and it is the "name what is different" half rather than
the "promise the same cards" half alone, because the canvas scene grid does
drop two things the DOM grid draws.

**Measured before writing the words**, `/scenes` at 1440 dark, a real pointer
moved onto the fourth card's own centre (1003, 227), one run with
`refract.webglSceneGrid` seeded on and one seeded off, same expression:

| | canvas grid on | DOM grid |
|---|---|---|
| `.scene-card` elements | 40 | 40 |
| computed `transform` on the hovered card | **`none`** | `matrix3d(1.04, ...)` |
| `.stash-tilt-glare` nodes | **0** | 40 |
| `.stash-performer-popup` nodes | **0** | 34 |
| tag popup nodes | **0** | 257 |
| `.stash-performer-circles` rows | 0, baked into the plate with their own hit rects | 40 |
| Advanced Rating's favourite button | present on all 40 hosts | present |

The performer circles are drawn and remain links, so a card's cast stays
reachable; what is gone is the hover lists that hang off the counts, and the
tilt. Both are in `docs/briefs/owned-scenegrid/BUILD_LOG.md` as deferred and
neither is in `knownGaps()`, so the console does not say so either.

| | text |
|---|---|
| before | "... Same toolbar, same filters. Falls back to the list you have now on the Classic scene card and in light mode. ..." |
| after | "... Same cards, same toolbar, same filters. Two things are not drawn yet: the hover lists behind a card's counts, and the card tilt. Falls back to the list you have now on the Classic scene card and in light mode. ..." |

Same shape as the row one line below it, which names three, and the same
promise as the two list rows beside it.

## 3. N4. The View-mode minimiser row

**Fix.** One string. The row is the last "+" for "and" in the section and the
last instruction about the control rather than a statement of the two states.
Its default is ON (`isViewMinimiserEnabled` returns true unless the key is
"0"), so it takes "Off is ..." rather than the drawer's "Off (default) ..."
shape.

| | text |
|---|---|
| before | "Collapse the row of view-mode buttons into a single icon + expand chevron. Disable to use Stash's original button group." |
| after | "Collapse the row of view-mode buttons into one icon with a chevron that opens the rest. Off is Stash's own row of buttons." |

## 4. N5. Tabbing through the panel walked into the preview card's own links

**Fix.** `refractDefusePreviewFocus` in `refract.js` sets `tabindex="-1"` on
every focusable inside `.refract-preview-cards`, driven by an effect in the
preview component and a `MutationObserver` on the stage. The observer is
`childList` and `subtree` only, so writing the attribute cannot feed it, and
the pass has to be repeated rather than one-shot: Stash's cards mount their
own subtrees, `initSceneCards` injects the performer circles afterwards, and
the Advanced Rating plugin appends its button later still, so the focusables
arrive over several ticks.

**No `aria-hidden`.** The ruling allowed it "if the card is decorative". It is
not: the scene title and the performer name inside those cards are how a
screen-reader user knows what the preview is showing, and hiding the subtree
would take the preview's whole point away to solve a problem `tabindex="-1"`
already solves. The links stay focusable to script and stop being stops.

**Measured with real Tab presses**, not a static scan: a prescript records
every `focusin` and puts focus on the first accent swatch once the panel has
rendered, then 30 real `Tab` presses through `PROBE_KEYS`. One cold load each,
1440 dark, Card customiser drawer open by default.

| | before | after |
|---|---|---|
| focus stops recorded (31 including the seeded one) | 31 | 31 |
| stops inside the preview cards | **6** | **0** |
| of those, links out of Settings | **5** | **0** |
| where they sat in the walk | stops **16 to 21** | none |
| what they pointed at | `/scenes/121082`, `/studios/1170`, `/scenes/121082`, `/performers/786`, `/scenes/121082`, and the Advanced Rating favourite button | none |
| kind tablist stops | 2 (both tabs) | 1 (N6's roving tabindex) |
| slot editor hit zones still reached | 3 | 3 |
| element chips, elem hits, presets, segmented buttons | all present | all present |

The static count over the same section agrees: tabbables inside
`.refract-preview-cards` go 5 to 0 and links 4 to 0 (the static and the walked
figures differ by one because the walk also counts the plugin's button, which
the static filter sees as a `button` inside the same subtree). Nothing outside
the cards lost a stop; the walk after the fix reaches the corner layer three
zones earlier and carries on into the slot editor exactly as before.

The Advanced Rating favourite button inside the preview is worth naming: it
was a tab stop on a control that writes a real scene's tags. Clicks on it were
already swallowed by the preview's capture-phase handler, and a keyboard
activation dispatches a click, so it could not fire either way; it is out of
the tab order now for the same reason as the links.

## 5. N6. The customiser's kind tablist is now the whole pattern

**Fix.** `aria-controls` on both tabs pointing at the stage, `role="tabpanel"`
and `aria-labelledby` on the stage, roving `tabIndex`, and an `onKeyDown` that
moves selection and focus together on ArrowLeft and ArrowRight, wrapping at
both ends. The two labels moved into one named list, `REFRACT_CC_KINDS`, so
the tabs, the roving tabindex and the arrow keys read the same array.

| | before | after |
|---|---|---|
| `role` on the container | `tablist` | `tablist` |
| `aria-controls` on either tab | **absent** | `plugin-refract-card-preview` on both |
| `role="tabpanel"` in the section | **0** | **1**, the stage, labelled by the selected tab |
| `tabIndex` | **0 and 0** | **0 on the selected, -1 on the other** |
| tab stops the group costs in a real Tab walk | 2 | 1 |

**Real keys**, `Input.dispatchKeyEvent`, focus seeded on the selected tab:

| keys | selection after | focus after | stage class after |
|---|---|---|---|
| before: ArrowRight | unchanged | unchanged | unchanged |
| before: ArrowRight, ArrowRight | unchanged | unchanged | unchanged |
| after: ArrowRight | Performer card | Performer card | `refract-preview-kind-performer` |
| after: ArrowRight, ArrowRight | back to Scene card | Scene card | `refract-preview-kind-scene` |
| after: ArrowLeft | Performer card (wraps) | Performer card | `refract-preview-kind-performer` |

Zero console errors on every one. Enter and Space still activate, which round
4 measured and this change does not touch. From the tree, both tabs report
`role: tab` with `selected` true and false, correctly.

## 7. N7. Two filed numbers narrower than the control

**The accent row's own overflow.** The band each swatch draws for its hit
target is 44px against a 30px disc, so it hangs 7px past the disc on each
side. The row is `justify-content: flex-end` and ended on the last disc's own
edge, so the last band was outside the row's box and the row reported an
overflow it did not have on screen (`overflow: visible`, the band is
transparent, and it landed inside the `.setting`'s own 15px right padding).

The fix ends the row 7px wider and pulls the extra straight back with an
equal negative margin, so the discs do not move. Nulled in the stacked layout
below 900px, where the row is left aligned, nothing hangs off its right edge
and the desktop inset would only push the border box past the column it is
capped to.

| | before | after |
|---|---|---|
| `.refract-accent-swatches` `scrollWidth` | 389 | 389 |
| `.refract-accent-swatches` `clientWidth` | **382** | **389** |
| difference | **7** | **0** |
| computed `padding-right` / `margin-right` | 0px / 0px | 7px / -7px |
| the nine discs' right edges | 849.41, 893.41, 937.41, 981.41, 1025.41, 1069.41, 1113.41, 1157.41, 1201.41 | **identical, all nine** |
| `#plugin-refract-accent` row `scrollWidth` / `clientWidth` | 757 / 757 | 757 / 757 |
| rows overflowing their own box, 20 rows | 0 | 0 |
| `documentElement.scrollWidth - clientWidth` | 0 | 0 |

So the number the review corrected is now zero, and nothing on screen moved:
every disc's right edge is the same to the hundredth of a pixel.

**The ledger's switch-target row** said "42 to 43 by 25 to 26". Round 3 and
round 4 both hit-tested 41 on the short side of the row. The row now reads
"41 to 43 by 25 to 26", with round 4's readings named beside round 3's.

## 6. N2. Lite mode did not turn off four of the frosted backgrounds inside its own panel

**Ruling followed.** The fix is in the lite sheet, and it names the rule that
beat it rather than adding weight to the universal one.
`15_lite.css:24` strips every blur at specificity (0,2,1);
`16_playing_card.css:536` sets `backdrop-filter: var(--glass-blur-xs)` at
(0,4,1). Both are `!important`, so specificity decides and load order is
irrelevant. The new rule repeats the card rule's own chain with
`.refract-lite` added, which is (0,5,1) and settles it once, in the sheet
whose promise was being broken. The comment beside it says not to answer a
future loss by growing the universal rule.

**Measured** with `refract.liteMode` pinned on `Storage.prototype` so the
class is genuinely held at boot, not toggled after paint. Every element and
pseudo-element whose computed `backdrop-filter` is not `none`:

| run | before | after |
|---|---|---|
| `#refract-settings-section`, 1440 dark, lite | **4** | **0** |
| `#refract-settings-section`, 1440 light, lite | (see below) | (see below) |
| `.performer-card` elements on `/performers`, 1440 dark, lite | **156** over 40 cards | (see below) |

The four in the settings panel were `span.stash-perf-rating`,
`span.stash-perf-age`, `span.stash-perf-ocount` and `a.stash-perf-scenes`,
all `blur(6px)`, all with `background-color: rgba(0, 0, 0, 0)`, so the blur
was the whole effect.

**It was theme-wide, not a settings-panel bug.** On `/performers` in
playing-card mode with lite held at boot, the same four badges carried
`blur(6px)` on 39 of the 40 cards on screen (the fortieth card has no stats
row), which is 156 blurred elements on one list. The settings preview was
where the review could see it, because the customiser draws a real performer
card eleven rows under the switch that promises to turn the frosted
backgrounds off.

---

## 8. Ascension's rank pill on the owned performer band (review4-performer N1)

Handed over by the overseer. `08_misc_mid.css` hides the pill on the theme's
patched band and the owned band inherited none of it, so the owned page drew
"Unranked" on exactly the performers whose Ranking cell it decided to omit.

**Fix.** One selector, no new weight: the rule's arm for the owned band added
beside the arm for the patched one, both at (1,4,1).

**The shape of the two arms is not the same, and that is the whole finding.**
The obvious edit, `#performer-page .refract-pr`, matches nothing: on the
patched page `#performer-page` is an ancestor of `.refract-ph`, and on the
owned page one element carries both, `div#performer-page.refract-pr`. The
first attempt shipped the descendant form and measured no change at all,
with the rule present in the CSSOM and `element.matches()` returning false
while `closest()` returned an element for each of `#performer-page`,
`.refract-pr` and `.quality-group`. The ancestor chain settles it:

```
body > div#root > div.main.container-fluid > div.refract-pr-host
  > div.refract-pr-stage > div#performer-page.refract-pr
  > div.refract-pr-band > div.refract-pr-head > div.quality-group
  > div#hon-battle-rank-badge.hon-battle-rank-badge.refract-ascension-unranked
```

That is 10.3's "a correct rule that lost the cascade is indistinguishable
from no rule" arriving as a selector that never matched rather than one that
lost, and the only thing that caught it was measuring the computed style
rather than reading the sheet.

---

## 9. Stash's own edit form in light (review4-studio's theme-wide ledger row)

Handed over by the overseer. `studio-fixes-3` scoped its fix to the owned
studio row and left the theme-wide block, which is shared by every entity's
edit form, and the review's note about the Save button's ink beside it.

**Measured first, on the deployed build**, `/performers/257` at 1600 with the
owned performer page switched off, Edit opened by a real pointer click on the
band's Edit button, and the hover reached by a real pointer move onto the
"Set image..." button's own centre. Three accents, both modes, one run per
cell, twelve runs, zero console errors and one swallowed write on every one
(stash-tv's, the same one every load fires).

| cell | secondary hover ink | its own ground | contrast |
|---|---|---|---|
| light, purple | `rgb(255, 255, 255)` | `rgb(255, 255, 255)` | **1.00:1** |
| light, yellow | `rgb(255, 255, 255)` | `rgb(255, 255, 255)` | **1.00:1** |
| light, blue | `rgb(255, 255, 255)` | `rgb(255, 255, 255)` | **1.00:1** |
| dark, purple | `rgb(255, 255, 255)` | `rgb(43, 43, 48)` | 14.08:1 |
| dark, yellow | `rgb(255, 255, 255)` | `rgb(43, 43, 48)` | 14.08:1 |
| dark, blue | `rgb(255, 255, 255)` | `rgb(43, 43, 48)` | 14.08:1 |

Ground is the modal pixel of the button's own rendered box, ink the computed
colour composited over it. The failure does not move with the accent, which
is what a hard-coded `#fff` predicts, and it is invisible rather than merely
dim: on hover the label is gone.

**The Save button needed the form to be dirty before it could be measured.**
Stash disables Save until `formik.dirty`, so the resting reading is of a
disabled control, which is exempt from the reading floor. The probe copy
grew a `type` action (real characters into whatever is focused, mid-script,
because `PROBE_KEYS` only runs after the whole action list) so a run could
click into the first text field, type one character and then read an enabled
Save. Nothing was ever submitted and the guard swallowed every write.

**Fix.** Two rules in `14_light.css`, both scoped to the block that owns every
entity's edit row rather than to one page.

- `.details-edit .btn.btn-secondary:hover:not(:disabled)` takes `var(--text)`,
  at (0,7,1) against `08_misc_mid.css:1363`'s (0,6,1). `--text` is 6.5's own
  hover step and the value the resting arm already carries, which is the
  ruling `studio-fixes-3` took for the one button it was scoped to.
- `.details-edit .btn.btn-success:not(:disabled)` and its hover and focus take
  `#22c55e` mixed 55 per cent into black, the recipe `--accent-ink` and
  `--danger-ink` already use for accent and danger as text, baked as a literal
  first because `color-mix` in a value is dropped before Chrome 111.

The row's primary and danger buttons needed nothing: section 24 of the light
sheet already names `.btn-primary` and `.btn-danger` without a surface, at
(0,6,1) against the block's (0,5,1), so both already take `--accent-ink` and
`--danger-ink` in light. The measured Cancel and Clear Image inks on the open
form are `rgba(0, 0, 0, 0.65)`, which is that arm working.

**Disabled Save is deliberately left where it is.** With the form clean it
computes `rgba(0, 0, 0, 0.3)` in light and `rgba(255, 255, 255, 0.3)` in dark,
which is a mode-aware pair already and an inactive control, exempt from the
reading floor. Painting it the new ink would make a control that does nothing
look live.

**Measured after**, same rig, same cells, ground the modal pixel of the
button's own rendered box and ink the computed colour composited over it:

| cell | before | after |
|---|---|---|
| secondary hover, light, purple | **1.00:1** (`rgb(255,255,255)` on `rgb(255,255,255)`) | **16.48:1** (`rgb(31,31,31)` on `rgb(255,255,255)`) |
| secondary hover, light, yellow | **1.00:1** | **16.48:1** |
| secondary hover, light, blue | **1.00:1** | **16.48:1** |
| secondary hover, dark, purple | 14.08:1 | **14.08:1**, unchanged |
| secondary hover, dark, yellow | 14.08:1 | **14.08:1**, unchanged |
| secondary hover, dark, blue | 14.08:1 | **14.08:1**, unchanged |

The button's box is identical before and after in all six, and the computed
hover ink goes `rgb(255, 255, 255)` to `rgba(0, 0, 0, 0.88)` in light while
dark keeps `rgb(255, 255, 255)`. Zero console errors and one swallowed write
per run, the same one every load fires.

---

## 10. The three grid switches name the tilt (round-4 grid reviews)

Handed over by the overseer. None of the three switches said that the canvas
grids do not draw the card's 3D tilt or the glare that sweeps with it, which
this lane had already measured for N3 on the scene grid and is true of all
three bundles.

| row | before | after |
|---|---|---|
| Scene list | "Same toolbar, same filters." and no gaps | "Same cards, same toolbar, same filters. Two things are not drawn yet: the card's 3D tilt under the pointer and the glare that sweeps with it, and the hover lists behind a card's counts." |
| Performer list | "Same cards, same toolbar, same filters." and no gaps | the same opening, then "Four things are not drawn yet: the card's 3D tilt under the pointer and the glare that sweeps with it, the back of the card, the Ascension rank, and the hover lists behind a card's counts." |
| Studio, tag, group, gallery and image lists | "Three things are not drawn yet: the hover lists behind a card's counts, a studio's logo on gallery and image cards, and the moving preview on image cards." | "Four things are not drawn yet: the card's 3D tilt under the pointer and the glare that sweeps with it, the hover lists behind a card's counts, a studio's logo on gallery and image cards, and the moving preview on image cards." |

Each row keeps its own opening clause and its own "Takes effect the next time
... loads." close.

**Read back from the live panel after the change**, all three plus the N4 row,
at 1440 in dark on the private build, 20 rows and zero errors in the same run:

- Scene list: "... Same cards, same toolbar, same filters. Two things are not
  drawn yet: the card's 3D tilt under the pointer and the glare that sweeps
  with it, and the hover lists behind a card's counts. Falls back to the list
  you have now on the Classic scene card and in light mode. Takes effect the
  next time a scene list loads."
- Performer list: "... Same cards, same toolbar, same filters. Four things are
  not drawn yet: the card's 3D tilt under the pointer and the glare that
  sweeps with it, the back of the card, the Ascension rank, and the hover
  lists behind a card's counts. Falls back to the list you have now on a card
  look it cannot draw yet. Takes effect the next time a performer list loads."
- Studio, tag, group, gallery and image lists: "... Same cards, same toolbar,
  same filters. Four things are not drawn yet: the card's 3D tilt under the
  pointer and the glare that sweeps with it, the hover lists behind a card's
  counts, a studio's logo on gallery and image cards, and the moving preview
  on image cards. Takes effect the next time one of those lists loads."
- View-mode minimiser: "Collapse the row of view-mode buttons into one icon
  with a chevron that opens the rest. Off is Stash's own row of buttons."

---

## What this lane did not do, and why

- **The scene grid's `knownGaps()` still returns an empty list**, so the two
  things the Scene list row now names are in the settings copy and not in the
  console line the grid prints on every mount. The three copies agreed before
  this change and they no longer do. That is `grid-scenes`' file and its
  lane's call; the same is true of the performer grid, whose `knownGaps` names
  only Ascension's badge. Handed to the overseer as a cross-lane row.
- **The shared probe's `PROBE_AX_SEL` still prints role, name, description
  and disabled only.** This lane's copy also prints `pressed`, `selected` and
  `focusable`, which is what made N1 and N6 readable off the tree rather than
  off the DOM. Two more additions live only in this copy: a `moveSel` action
  (a `clickSel` with the click taken off, because hovering a control whose
  coordinates are only known in the page would otherwise mean CLICKING it,
  and on an edit form that means running Auto tag or saving a record), and a
  `type` action (real characters mid-script, because `PROBE_KEYS` runs only
  after the whole action list). All three belong in
  `tools/measure/probe.js`; the shared file was left untouched.
- **The disabled Save button's light ink.** Left where it is, with the reason
  in section 9.
- **A headed browser and a real touch device.** Everything here is headless
  Chrome at DPR 1.

---

## The gate

`/settings?tab=interface`, ten cells, one cold load each, the write guard on
every one, the owned performer page seeded off.

| cell | rows | rows overflowing | document overflow | swatch row overflow | light toggle `aria-pressed` | kind tab `tabIndex` | tabpanels | tab stops inside the preview cards | errors |
|---|---|---|---|---|---|---|---|---|---|
| 1440 dark | 20 | 0 | 0 | 0 | false | [0, -1] | 1 | 0 | 0 |
| 968 dark | 20 | 0 | 0 | 0 | false | [0, -1] | 1 | 0 | 0 |
| 807 dark | 20 | 0 | 0 | 0 | false | [0, -1] | 1 | 0 | 0 |
| 600 dark | 20 | 0 | 0 | 0 | false | [0, -1] | 1 | 0 | 0 |
| 390 dark | 20 | 0 | 0 | 0 | false | [0, -1] | 1 | 0 | 0 |
| 1440 light | 20 | 0 | 0 | 0 | **true** | [0, -1] | 1 | 0 | 0 |
| 968 light | 20 | 0 | 0 | 0 | **true** | [0, -1] | 1 | 0 | 0 |
| 807 light | 20 | 0 | 0 | 0 | **true** | [0, -1] | 1 | 0 | 0 |
| 600 light | 20 | 0 | 0 | 0 | **true** | [0, -1] | 1 | 0 | 0 |
| 390 light | 20 | 0 | 0 | 0 | **true** | [0, -1] | 1 | 0 | 0 |

Twenty rows, zero errors and zero overflow at five widths in both modes, with
every one of this lane's five settings-panel changes still holding in the same
run: the toggle's pressed state tracks the mode, the accent row's own overflow
is 0 at every width including the stacked ones where the desktop inset is
nulled, the kind tablist is one tab stop with one panel, and no focusable
inside the preview cards is a tab stop anywhere.

One swallowed write per load, the stash-tv `ConfigurePlugin` every load fires.
Nothing this lane did reached the server.

### Item 9: which surface the Save button's number was on

The review's "Save button 1.29:1 at rest" is not the performer page. Measured
across three surfaces, with the form made dirty so Save is enabled:

| surface | the row | Save's class | its ink in light | its ink in dark |
|---|---|---|---|---|
| `/performers/257`, Edit open, switch off | `.details-edit` inside the theme's band | `btn btn-success` | `--accent-ink` (purple `srgb 0.317 0.11 0.505`, yellow and blue their own) | `--accent-bright` |
| `/scenes/202`, Edit tab | **`.edit-buttons`**, no `.details-edit` at all | `edit-button btn btn-primary` | `--accent-ink` | `--accent-bright` |
| `/studios/464`, Edit open, switch off | `.details-edit`, no band rule over it | `save btn btn-success` | **`rgb(74, 222, 128)`**, the dark fill shade, on `rgba(34, 197, 94, 0.12)` over a near-white panel | `rgb(74, 222, 128)` on the dark panel |

So the performer band overrides the block's success ink with the accent at
(1,4,1) and never showed the failure; the scene Edit tab is a different block
the `.details-edit` rules do not reach at all, and its Save is a
`.btn-primary` that section 24 of the light sheet already takes to
`--accent-ink`. The studio, tag and group edit forms are the surfaces where
the block's own green ink lands unmodified, and that is where the review's
number came from.

**The owned studio action row is unchanged**, which is what the hand-over
asked to confirm. `/studios/464` at 1600 in light with the owned studio page
on, a real pointer on Auto tag's own centre, both accents `studio-fixes-3`
reported:

| accent | ground | ink | contrast | `studio-fixes-3` reported |
|---|---|---|---|---|
| purple | `rgb(231, 210, 250)` | `rgba(0, 0, 0, 0.88)` | **12.42:1** | 12.42 |
| yellow | `rgb(234, 220, 200)` | `rgba(0, 0, 0, 0.88)` | **12.86:1** | 12.86 |

The same numbers on the same grounds. The row carries no `.details-edit`
inside it (measured: one `.refract-sr-action-row`, zero `.details-edit`
within), so this lane's rules cannot reach it, and both rules set the same
value anyway.

**The Save button, on the surface where the block's own ink lands.**
`/studios/464` at 1600 in light, owned studio page off, Edit opened by a real
click, the form made dirty by one typed character so Save is enabled, and the
row scrolled into the viewport before the capture (the action row sits at
y 1227 on a 1000px viewport, so the first pass photographed empty page and
read a black ground, which is what a contrast number from an off-screen box
looks like).

| | ink | ground | contrast |
|---|---|---|---|
| before | `rgb(74, 222, 128)` | `rgb(228, 248, 234)` | **1.57:1** |
| after | `rgb(19, 108, 52)` | `rgb(228, 248, 234)` | **5.87:1** |

Same box (`[1124.9, 882.8, 52.4, 30.2]`), same ground, same run shape. In dark
the button is untouched: `rgb(74, 222, 128)` before and after, because the
rule is inside `.refract-light`.

Screenshots under `shots/`: the secondary hover in light before and after
(`i9-before-light-purple-hover.png`, `i9-after-light-purple-hover.png`) and
the studio Save before and after (`i9-save-before-light-purple.png`,
`i9-save-after-light-purple.png`).

---

## Server state

Read after the last run: **52** `refract.*` keys in `configuration.ui`,
`refract.accent` still `purple`, `refract.lightMode` still `0`,
`refract.liteMode` still `0`, and no `own*`, no `webgl*`, no `*Open` and no
`refract.pcHideRating`. Nothing this lane did reached the server. Every run
carried the write guard, and the only swallowed write per load is stash-tv's
`ConfigurePlugin`.

**One environment note, not this surface's.** Partway through the measurement
runs `C:` reached zero bytes free and runs started failing with `ENOSPC`,
which reads as a probe bug rather than a full disk. The cause was **4,788
leftover `refract-probe-<pid>` Chrome profile directories** in `%TEMP%`, one
per probe run per lane since the harness was written; `probe.js` never
removes them. Profiles whose launching pid is no longer alive were deleted,
which returned 95 GB. The harness should delete its own profile on exit, or
sweep dead ones on start; until it does, every lane's runs are filling the
system drive. Handed to the overseer.
