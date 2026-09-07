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
quietly half this build. This lane's copy runs on `:9354` and overrides five
files: `refract.js`, `08_misc_mid.css`, `11_misc_tail.css`, `12_mobile.css`
and `15_lite.css`.

**The deploy directory was never written to.** Every file in it was byte
identical to this tree's base with carriage returns stripped, checked before
the first run: `refract.js` and all nineteen stylesheets. So "before" is the
deployed build measured directly (`BUILD=deployed`, straight to `:9998`) and
"after" is this worktree served in front of it. Same server, same session,
same expression.

### One addition to this lane's probe copy

`PROBE_AX_SEL` printed `role`, `name`, `description` and `disabled` and
stopped there, so a button with a painted on-state and no ARIA state read
exactly like one that had it: the tree's own answer to `aria-pressed` was
not on the line. This lane's copy also prints `pressed`, `selected` and
`focusable` from the node's properties. N1 and N6 are both read off it.
The shared `tools/measure/probe.js` is untouched; the addition belongs in it
and is noted for the overseer.

## Commits

| hash | what |
|---|---|
| `bed996e` | N1, N3, N4, N5, N6: `refract.js`, the accent row's ninth button, the preview's tab stops, the kind tablist and two strings |
| `2f2820d` | N2, N7: the lite sheet names the playing card's stat badges, and the accent row ends wide enough for its own hit bands |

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
