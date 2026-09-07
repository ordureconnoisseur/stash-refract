# Owned scene panel: review, round 3

Reviewed 2026-09-07 against the deployed 1.25.0 candidate
(`C:\Users\ethork\.stash\plugins\refract\`, `refract.js` sha256
`230306e40c49`, `DEPLOYED_FROM.txt` line `FULL TREE 8596f2a entity-pages
(overseer, v1.25.0 candidate after fix round 2)`), served through the auth
proxy on :9998. Stash v0.31.1. Lane `review3-scene`, probe port 9241,
`PROBE_LANE=review3-scene`, copies of `tools/measure/probe.js` and
`stamped.sh` with 9223 changed to 9241 and nothing else.

`entity-pages` is at `875d014`, three docs-only commits past the deployed
`8596f2a`. Every file this surface loads was compared to the tree with
`\r` stripped from both sides and is identical: `refract.js`
`230306e40c49`, `pages-scene/dist/refract-scene.js` `27a93b50113d`,
`pages-scene/dist/refract-scene.css` `663fdd57ff7b`,
`css/07_scene_details.css` `2c778dc4d0ee`. So the bundle measured is the
bundle in the tree, N2's `07` rule included.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
this lane's `pre-guard3.js` (widening the shared guard by operation name to
`sceneMerge`, `metadataScan`, `metadataGenerate`, `sceneDestroy`,
`scenesDestroy`, `submitStashBoxSceneDraft`, `SceneUpdate` with its capital
S, the saved-filter mutations), this lane's `pre-cap.js` (console.error
verbatim, which `pre-logs.js` filters out), `pre-clear.js`, then exactly one
seed. Three further prescripts are this lane's own and each is named where
it is used: `pre-expand.js` and `pre-expand-tags.js` open a disclosure
before `PROBE_AX_SEL` reads the tree, `pre-hidemeta.js` turns the theme's
scene-metadata switch on early, and `pre-flip.js` is the standard lock with
the pinned value on `window.__flip` so the switch can be flipped
mid-session without a write.

Scenes used: 103836 (24 tags, 2 performers, a description), 32880 (138
tags, 3 performers), 17783 (1 tag, 1 performer, rated 100), 17189
(nothing), 2149 and 10050 (sparse on two of the three axes), 63572 (4
markers), 146005 (a gallery), 186179 (7 performers), 193907 (12).

The shared `probe.js` now carries `PROBE_RESIZE`, `PROBE_HOVER`,
`PROBE_MEDIA`, `PROBE_KEYS`, `PROBE_KEYBOARD`, `PROBE_DRAG` and
`PROBE_AX_SEL`, so this round needed no private copy of any of them. It has
no `PROBE_CLICK`. Where a single real click was the whole test I used
`PROBE_DRAG` with a zero delta, which is a genuine
`Input.dispatchMouseEvent` press and release; where a sequence of clicks
was needed I drove the later ones from the expression with
`element.click()`, and each finding below says which it used.

**Nothing was written.** After every run `{ configuration { ui } }` holds
52 keys under `refract`, none of them an `own*`, a `webgl*` or a
`hideSceneMeta`; `refract.lightMode` and `refract.liteMode` both read "0",
which is what they held before. 103836 reads `title "Anal Sharing",
rating100 null, o_counter 0, play_count 0, organized false`; 17783 reads
`rating100 100, o_counter 3, play_count 2`; 32880 and 186179 are untouched.
Two `SceneUpdate` mutations fired, one from the rating keybind and one from
the guarded Save, and both were swallowed with their bodies recorded.
Nothing in the repo was changed except this file.

---

## 1. Verdict

**Safe to ship as the default for the fold, the touch floor and the card
row; not yet, because of one control that vanishes.** All seven round-2
findings close on the review's own numbers and the fix lane's tables
reproduce to the tenth of a pixel: after a breakpoint crossing in either
direction the fold's answer equals the cold answer at that width on both
scenes and all seven stimuli, the active tab's label lands at +0.59 in the
DOM and +0.30 to +1.02 in rendered ink at 390, 600 and 807 in both modes,
45 of 47 controls clear the horizontal floor at 390, and seven performers
now make one 328px row that scrolls sideways with zero pane overflow.

**The blocker is that the hand-back N5 added returns the panel without the
things other plugins put in its strip.** Entering the Edit tab or opening
Merge unmounts the owned toolbar; when the panel comes back, Advanced
Rating's favourite heart, a painted 22 by 22 control at x 119.8 that the
fix lane's own N3 table gave a 44px overlay to, is gone and stays gone
until the user navigates away. Stash's own panel keeps it through the same
gesture. Before this round the user was left on Stash's panel and so kept
the heart; the fix brought the panel back and left the heart behind.

**What would embarrass the author first is the specification line in light
mode.** The date, frame rate and resolution render at 3.35:1 on the owned
panel and at 15.02:1 on the theme's panel for the same scene, because
`14_light.css` pins `.date`, `.frame-rate` and `.resolution` to
`var(--text)` and the owned marquee renamed them to `.refract-sp-date`,
`.refract-sp-fps` and `.refract-sp-res`, which that rule does not reach.
Round 2 recorded this line as "pre-existing, measured identical on the
theme's panel"; that is true in dark and wrong in light by a factor of
four and a half.

---

## 2. Re-verification of round 2

Round-2 review: `docs/briefs/review2-scene/REVIEW.md`. Fix lane:
`docs/briefs/scene-fixes-2/BUILD_LOG.md`. Measured by the review's own
steps, scenes and widths.

| Round 2 | Status | What I measured |
|---|---|---|
| **N1** the tag fold freezes once the viewport crosses the stacking breakpoint | **Closed** | `PROBE_RESIZE`, both scenes, both directions, chips / pane overflow / credit-row bottom. 103836: cold 1600 `21, "3 more tags" / 0 / 946.5`, after 390-to-1600 **identical**; cold 390 `24, none / 0 / 1369.0`, after 1600-to-390 **identical**. 32880: cold 1600 `25, "113 more tags" / 0 / 933.3`, after the crossing identical; cold 390 `138, none / 0 / 3609.1`, after the crossing identical. Same-mode control 1600-to-1300 equals cold 1300 (`21 / 0 / 946.5`). Every figure matches the fix lane's closing table to the tenth. |
| **N1**, the seven stimuli after a crossing | **Closed** | 103836 at 1600, after a 390-to-1600 crossing: at rest 21/0/946.5, tier chip 4/0/952.1, closed 21/0/946.5, description More 15/0/933.3, Less 21/0/946.5, panel forced to 300px 14/0/933.3, released 21/0/946.5. Byte for byte the cold-1600 column, which I ran in the same session as the control. |
| **N2** the active tab's label sits 7px above its plate below 820 | **Closed, both modes** | DOM delta from the text range against the box: **+0.59** at 390, 600 and 807, +0.60 at 1600, identical in light. Rendered ink scanned row by row inside the plate with the rim inset out: 390 dark **+0.33**, 600 dark **+0.45**, 807 dark **+1.02**, and light reads 390 **+0.33**, 600 **+0.45**, 807 **+1.02**. Computed style is `display: block`, `padding: 13.6px 2px 11.6px`, `min-height: 44px`, so the centring is stated as padding and does not depend on winning a `display` fight. All six tabs read +0.59 and every box is 44 tall. Round 2's "807 and 600 in light not exercised" is closed here. |
| **N3** the touch floor on the horizontal axis | **Closed** | Quarter-pixel `elementFromPoint` scan on both axes over all focusable controls inside the panel, each scrolled to the viewport centre first. 103836 at 390: **47/47 vertical, 45/47 horizontal**, dark and light. At 600: **47/47 and 44/47**, dark and light. 32880 at 390: **162/162 and 159/162**. The misses are exactly the ones the fix lane named: the deliberately overlapping avatars (31.00 and 40.75) and, at 600 only, the credit disclosure capped at 41.50 by the bottom dock. See R3 for the band the floor does not cover. |
| **N4** "Show cards" has no height budget | **Closed** | 1600 dark, clicking "More" in the credit row. 186179 (7): one row `328 x 238.3`, card `158.8 x 238.3`, scrollWidth **1174** against a client width of 328, **pane overflow 0**, credit-row bottom **936.0** against a panel bottom of 979.8, tag fold at 9 chips. 32880 (3): 497/328, overflow 0, bottom 935.9. 103836 (2): **328/328, no invented scroll**. 17783 (1): 328/328, bottom 705.7. With real scrollbars the row is 248.3 tall and takes `scrollbar-width: thin` with an accent thumb, `scroll-snap-type: x`; scrolled to the end the seventh card is reachable and the pane overflow is still 0. Closing the disclosure returns every number. |
| **N5** cancelling Merge leaves the user on Stash's panel | **Closed, and it opened R1** | Merge with the menu opened by a real pointer click at (366, 218) and the item clicked from the expression: owned present / `.scene-tabs.refract-sp` 1 / marquee 1 at rest, absent / 0 / 0 with `.modal.show` 1 after Merge, and **present / 1 / 1** at 1.5s and again at 4.5s after Cancel. Edit: present / 1, absent / 0 with a form in the active pane, **present / 1** on leaving, unchanged 2.5s later. Guarded Save: the title was dirtied through React's own value setter from "Anal Sharing" to "Anal Sharing zzz-review3-probe", Save fired `SceneUpdate` which the guard swallowed (count 1 to 2, body recorded), and the panel came back on its own. What it does not bring back is R1. |
| **N6** three buttons whose only accessible name is "More" | **Closed, with a residue, see R4** | From Chrome's own tree through `PROBE_AX_SEL`. Collapsed: `"More of the description"`, `"3 more tags"`, `"More of the performers"`. Expanded (each opened alone by a prescript): `"Less of the description"`, `"Less of the tag list"`, `"Less of the performers"`. All `role: button`, all focusable, `expanded` correct in every state. |
| **N7** the studio eyebrow's ink is 2.15px off its box centre at 390 | **Closed** | 103836, the eyebrow reading "Tushy". Box `44.06 x 44.69` with `padding: 16.35px 3.1px 13.65px` and the matching negative margins, text range 37.88 x 13, delta **+0.50** at 390 and **+0.50** at 600, against the house value of +0.50 that 6.7 names. 1600 control unchanged at -0.85. Its horizontal hit band is still 44.5. |

**Tally: 7 of 7 closed on the review's own numbers. N6 carries a residue
(R4). N5's fix introduced R1.**

### Round-1 spot checks

Re-run because the template asks for them, not because anything suggested
they had moved.

- **F1 / F4 show cards.** Covered by N4 above: no overlap, nothing past the
  panel edge, zero document overflow at 390, 600, 807, 968, 1440, 1600.
- **F4 the metadata switch needs no navigation.** Driving what refract.js
  does (toggle `body.refract-hide-scene-meta`) on 103836 at 1600: the
  record renders at `38.5, 797, 328, 32.2` with four rows, is **absent
  500ms after hiding**, and is back at the same box 700ms after showing.
  `location.pathname` never changes. The fold re-budgets 21 chips and "3
  more tags" to 23 and "1 more tags" and back.
- **F5 the pinned credit row.** 17783: record ends 384.2, credit slot
  starts **398.2**, a 14px gap. 17189: the invitation renders at the top of
  the pane at `38.5, 301.7, 328, 42.3` reading "This scene has no
  description, tags or performers yet." with an "Edit" action, and the
  record sits below it at 358.1 rather than pinned to the foot.
- **F6 the disclosures have a hover state.** Real pointer at (57, 775) on
  the tag disclosure, 1600. Dark: hovered `color rgb(233,213,255)`,
  `background rgba(168,85,247,0.12)`, `box-shadow rgba(168,85,247,0.28) 0 0
  0 1px inset`; the two unhovered disclosures rest at `rgb(192,132,252)`,
  transparent, none. Light: the glaze and rim appear
  (`rgba(147,51,234,0.08)` and `0.18`) while the ink holds, which is the
  house answer the ledger records for the tag and group pages, not the
  no-op it records for `pages/` and `pages-studio/`.
- **F7 the singular labels.** 17783 renders `Tag` `1` and `Performer` `1`.
  One verb pair across the pane. The residue is R4.
- **F8 the marker See All keeps the title.** 63572:
  `h3.scene-header.refract-sp-hook` at `38.5, 118, 1, 1`,
  `aria-hidden="true"`, `position: absolute`, `clip-path: inset(50%)`, and
  the See All href carries
  `"label":"SweetBettyParlour.20.04.12 - This is Spooky Scat Wife Betty.mp4"`,
  character for character the same string the theme's panel produces on the
  same scene.
- **F9 / F10 the operations menu.** One click opens the Merge dialog. The
  overlay renders `Rescan`, `Generate…` (U+2026), `Generate thumbnail from
  current`, `Generate default thumbnail`, `Submit to Stash-Box`,
  `Merge...`, `Delete`, which is Stash's own list on the same server.
- **The rating keybinds, with real keys.** `PROBE_KEYS="r,3"` on 103836
  fires `SceneUpdate {"id":"103836","rating100":60}`, swallowed. The same
  keys with the switch **off** fire the byte-identical body. The tier chip
  reads `Unrated` / `rated="0"` / title "Not rated. Click to rate." in both
  runs, so the keybind reaches Stash's own state and not a copy.

---

## 3. New findings, ranked by how often a user would hit them

### R1. The Edit and Merge hand-back destroys other plugins' controls in the strip, permanently

**Steps.** 103836 at 1600 and at 390, dark, switch on. Click the Edit tab,
then click Details. Or: open the operations menu with a real pointer click,
click "Merge...", click Cancel. Reproduced at both widths and through both
doors.

**What happened.** The strip loses a control and does not get it back.
Advanced Rating injects two nodes into `.scene-toolbar-group` beside
`.rating-stars`: `#adv-rating-trigger`, which `07` hides
(`display: none`), and `#adv-favourite-trigger`, the favourite heart, which
is a painted `22 x 22` button at x 119.8 at 1600 and x 23.0 at 390. It is
the "favourite" row of the fix lane's own N3 table, the control that took
an overlay to reach a 44.5 horizontal band.

| | rating group children | favourite heart | visible strip controls |
|---|---|---|---|
| owned, at rest | 3 | `119.8, 206.3, 22, 22` | 9 |
| owned, after Edit and back | **1** | **absent** | **8** |
| owned, 2.5s later | **1** | **absent** | **8** |
| owned, after Merge and Cancel | **1** | **absent** | 8 |
| theme's panel, at rest | 3 | `119.8, 206.2, 22, 22` | 9 |
| theme's panel, after Edit and back | **3** | **`119.8, 206.2, 22, 22`** | **9** |

At 390 the same thing: heart at `23, 389.9, 22, 22` at rest, absent after
the round trip, nine visible strip controls down to eight. Switching to
Markers and back does not do it; only the two doors that unmount the panel
do. It recovers only on a real navigation: after clicking through to a
performer page and back, the group is 3 again.

**The mechanism, so the fix lane does not re-derive it.**
`advanced-rating-ui.js` injects on `onLocationChange` and polls for its
anchor 40 times at 100ms, then gives up. The owned panel's unmount and
remount is not a location change, so nothing re-runs. Refract's own strip
guests survive because they are re-created with the panel (`st-tier-chip`)
or re-injected on a body-level `MutationObserver` (multiView's
`mv-scene-page-btn`, present in every reading above).

**What should happen.** The panel that comes back is the panel that left.
P4 says Refract may move a control but the click reaches Stash's element
and Stash keeps its state; the corollary the owned panel now owns is that
whatever else was in the strip has to survive the remount. Either the strip
re-fires the signal those plugins listen for after a hand-back, or the
hand-back does not destroy the strip in the first place. This is the same
class as 10.3's "survives every third-party plugin element being absent",
read the other way round.

**Frequency.** Every user running any plugin that injects into the scene
toolbar, every time they use the Edit tab or Merge. Advanced Rating is a
merged Stash plugin and is live on this instance.

**Rule.** P4, P6, 6.20, 10.3. **Fix: build.**

### R2. In light mode the specification line is four and a half times quieter than the line it replaces

**Steps.** 103836 at 1600, light and dark, switch on and off. Read the date,
frame rate and resolution from rendered pixels against their own rendered
ground.

**What happened.** The same three facts, the same 11.2px at weight 500, in
the same place on the page:

| | dark | light |
|---|---|---|
| owned panel `.refract-sp-date` / `-fps` / `-res` | `rgba(255,255,255,0.45)`, ink 139 on ground 45, **4.04:1** | `rgba(0,0,0,0.45)`, ink 139 on ground 253, **3.35:1** |
| theme's panel `.date` / `.frame-rate` / `.resolution` | `rgba(255,255,255,0.45)`, ink 139 on ground 45, **4.04:1** | `rgba(0,0,0,0.88)`, ink 30 on ground 243, **15.02:1** |

In dark the two are the same element value and the same measurement. In
light they diverge by 4.5x, and the cause is a rename: `14_light.css:1073`
pins `:is(.date, .frame-rate, .resolution)` inside `.scene-subheader` to
`color: var(--text) !important`, and the owned marquee calls the same three
spans `.refract-sp-date`, `.refract-sp-fps` and `.refract-sp-res` inside
`.refract-sp-specs`, which that selector does not reach. The dark value
survives because it is the bundle's own `rgba(var(--fg-rgb), 0.45)`, which
happens to equal what `07` gives the theme's spans in dark.

**What should happen.** One of two things, and the choice is a ruling
rather than a preference. `scene.css:126` says in its own comment that this
line is "Secondary text, so it sits at the 3:1 floor rather than the 4.5:1
one", and 3.35 does clear 3:1. But 3.9's table puts "any text that is the
sole carrier of its information" at 4.5:1, and on the Details tab this line
is the only place the date, the frame rate and the resolution appear; the
theme's own light rule reads them at 15.02, which is the reading its author
took. Two Refract surfaces in one release showing the same three facts at
3.35 and 15.02 is the part that cannot be right either way. 3.9's own
clause applies exactly: an element that fails in one mode is fixed with a
partner rule in the other mode's scope, and the partner rule already exists
under a name this panel no longer uses.

**Rule.** 3.9, 3.1 rule 4, P1. **Fix: design ruling, then one rule.**

### R3. The touch floor stops at 820 and the stacked layout runs to 1200

**Steps.** 103836 at 968x900, dark. The same quarter-pixel scan on both
axes, every control scrolled to the viewport centre first.

**What happened.** At 968 the panel is the stacked, full-page-width layout
(`0, 767.3, 928, 666.4`, tag chips wrapping seven across, faces at 34px),
and **0 of 47 controls clear the 43.5px vertical band**; 15 miss
horizontally. The strip is back to its single 38px row because the fix
lane's second line lives inside `@media (max-width: 820px)`.

| control | box at 968 | vertical band | horizontal band |
|---|---|---|---|
| the three disclosures | 38.8 x 20.8 | **21.75** | 39.00 |
| the two faces | 34 x 34 | **34.50** | 25.00 / 34.50 |
| tag chip "69" | 29.2 x 20.7 | **21.75** | 30.25 |
| studio eyebrow | 37.9 x 14.7 | **15.75** | 38.75 |
| favourite, organised, kebab, multiview | 22 x 22 | **22.75** | 22.50 |
| tab, Details | 100.3 x 28.8 | **29.00** | 101.25 |

At 807, one pixel inside the query, the same page reads 46 of 47 vertical
and 45 of 47 horizontal. So the whole of N3's work switches off at 821
while the layout it was written for continues to 1199.98. 6.4's own rule
for this panel is that "below 1200px it stacks under the player at full
width, so every panel design must also work at 700 to 1200px wide"; the
floor is the one part of the design that does not.

**This is a gap, not a regression.** The theme's panel measures **0 of 45**
at 968 and **0 of 45** at 390, so it has no floor anywhere; the owned panel
is 47 of 47 at 390 and matches the theme at 968. Nothing got worse. What is
worth deciding is whether 820 is the right edge, given that a 1024 by 768
tablet in landscape, a 960px Surface and a half-screen desktop window all
land in the band that has no floor and is laid out for touch.

**Rule.** 6.4, 10.3 "survives at the stacked or narrow width", the
template's 44px floor. **Fix: design (which breakpoint), then build.**

### R4. The tag disclosure announces "1 more tags"

**Steps.** 103836 at 1600 with the theme's scene-metadata switch on, which
leaves the fold with exactly one tag over. Read through `PROBE_AX_SEL`.

**What happened.** Chrome's accessibility tree returns
`{"role":"button","name":"1 more tags"}`. `TagRow.tsx:396` composes the
name as `rest.length + " " + MORE_LABEL.toLowerCase()` plus a clipped hook
reading `" tags"`, with no singular arm, so any scene whose fold leaves one
tag over says it this way. The visible text is "1 more", which is fine; it
is the announced name that is not a phrase.

This is the residue of N6 rather than a fault in it. N6 made the name say
what the button opens and did the plural properly everywhere else: the
heading beside it already reads "Tag 1" and "Performer 1", from the same
component tree, which is round-1 F7's own fix.

**What should happen.** The same singular arm the heading two lines above
it already has.

**Rule.** 6.21. **Fix: build, one ternary.**

### R5. The section count is under the 3:1 floor in rendered pixels, in both modes

**Steps.** 103836 at 1600, both modes, from a screenshot: the mode pixel of
the rect is the ground, the extreme-luminance pixel occurring at least
twice on the ink's side is the ink.

**What happened.** `.refract-sp-count`, the number beside "TAGS":

| | declared | nominal ratio | rendered ink | pixel ratio |
|---|---|---|---|---|
| dark | `rgba(255,255,255,0.42)` | 3.87 | 107 grey on 39 | **2.80** |
| light | `rgba(0,0,0,0.42)` | 3.03 | 174 grey on 254 | **2.20** |

The label beside it clears (3.83 dark, 3.05 light in pixels). The count does
not, in either mode, because at 10.08px and weight 600 its anti-aliased
core never reaches the declared value. Round 2 measured the light figure
and ruled "the nominal value is the honest one; the rendering is the
warning", and filed it under pre-existing. It is not pre-existing: the
class is the owned panel's own and has no counterpart on the theme's panel,
which is why nothing has been done about it in two rounds. The dark figure
is new here.

**What should happen.** Either a decision that a count rendered at 2.20 is
acceptable, recorded in the drift ledger with its reason as 3.9 requires,
or two points of alpha. It is last because it is a duplicate signal: the
number of tags is also the number of chips on screen.

**Rule.** 3.9. **Fix: design ruling, then one value.**

---

## 4. Pre-existing, measured identical on the theme's panel

Recorded so the fix lane does not chase them into this bundle. All four
were raised in round 2 and all four are still true.

- **The operations menu does not close cleanly on Escape.** 103836 at 390,
  600 and 807: the kebab opens `.dropdown-menu.show` 1 and
  `.st-op-menu-overlay` 1 with `aria-expanded="true"`; Escape leaves
  `.dropdown-menu.show` 1 and `aria-expanded="true"` while the overlay goes
  to 0; the next kebab click sets `aria-expanded="false"` and shows
  nothing. Identical with the flag off at 1600.
- **The strip's tab order does not follow its visual order.** Tab visits x
  39, 39, 120, 215, 247, 289, 324, then 148, 355, 176. Byte-identical with
  the flag off.
- **The bottom dock has no bottom inset at 600 and 807.** `body`
  `padding-bottom` is **48.75px at 390** and **0px at 600, 807 and 1600**,
  while the dock is `position: fixed`, z 110, spanning y 823 to 872 at 600
  and 807. At 600 the last control (the credit disclosure, y 817.8 to
  861.8) is behind it for 38.8px and escapes only because the dock is inset
  to x 44. This is what caps that control's horizontal band at 41.50 and,
  at 807, its vertical band at 36.75.
- **The panel collapse control is mouse-only and has no name.**
  `.scene-divider` is a `DIV` with `tabIndex -1`, no `role` and no
  `aria-label`, `407.5, 69.8, 15, 930` at 1600 and absent below 1200. A
  real pointer click collapses correctly on both panels (panel 385 to 0,
  player 1155 to 1552, `.scene-tabs.collapsed` and
  `.scene-player-container.expanded` together) and restores. A synthetic
  `element.click()` does nothing on either, which is a probe fact rather
  than a defect, and worth knowing before someone reads a `.click()` run as
  a broken divider. It is refract.js's control, present with the flag off,
  so it belongs to the theme.

---

## 5. What passed

Verified this round, so the fix lane need not re-check.

- **Determinism.** Three cold loads of 103836 at 1600: panel `20, 89.8,
  385, 890`, pane `38.5, 295, 338, 666.2`, 21 chips, "3 more tags", credit
  bottom 946.5, zero pane and document overflow, 2 uncaught, every time.
- **No leaks.** Five round trips to a performer page and back through the
  panel's own links and `history.back()`: one panel, one marquee, three
  disclosures, four hooks, 21 chips and **471 nodes** under `.scene-tabs`
  every round. The document grows 2 nodes a round, which round 2 recorded
  as Stash's own. 22 uncaught across the five rounds in exactly three
  classes and 1 console error, the same tally round 2 measured on both
  panels.
- **Widths.** 390, 600, 807, 968, 1440, 1600 in dark: panel, strip and tab
  strip match the fix lane's closing table to the tenth at every one
  (390 `0, 229.9, 390, 1167.2` with an 86px strip; 968 `20, 767.3, 928,
  666.4` with a 38px strip; 1600 `20, 89.8, 385, 890`). Zero document
  overflow and zero pane overflow at all six. Light at 390 and 1600 is
  identical to the tenth.
- **The switch flips mid-session.** Four flips across eight navigations
  with no reload: 473 nodes owned, **734 Stash's**, 471 owned, 734, 471.
  One panel and one marquee every time it returns, no new error class.
- **Every owned switch plus both WebGL grids at once.** Scene, performer,
  tag, studio, group, front, WebGL scene and entity grids all seeded "1",
  then scene, performer, scene, scene, scene grid, scene, tag, scene,
  front, scene: one panel, one marquee, 471 nodes and 21 chips on 103836
  every visit, 494 and 25 on 32880, no new error class.
- **The panel's contract** holds live: `.scene-tabs` root with
  `.refract-sp`, `.scene-toolbar`, two `.count-button` groups with
  `.count-icon`, `.count-value` and the `Play Count` / `O Count` titles,
  `.organized-button`, `#operation-menu` inside `div.dropdown`,
  `.rating-stars`, six `.nav-link`, five `.tab-pane`, `.scene-divider`,
  `.st-tier-chip`, `h3.scene-header` and `body.refract-owned-scene`.
- **Every tab.** Details 145 nodes, Markers 10, Filters 101, File Info 62,
  History 30, Edit 430, each in a pane at `38.5, 295, 328, 638.2` with zero
  document overflow. The Gallery tab on 146005 renders 32 nodes carrying
  the gallery's title, and the tab set is character-identical to the
  theme's on the same scene. The Queue tab appears in second position with
  `?qs=`, renders the queue, and is absent without it.
- **Focus.** 45 of 45 controls inside `.scene-tabs` take focus at 1600 and
  every one shows the house ring, `outline: solid 2px rgb(192, 132, 252)`,
  under focus emulation with a real Tab press. Identical count and ring
  with the flag off.
- **Reduced motion** (`Emulation.setEmulatedMedia`): the face's transform
  transition and the disclosure's transition both go to `none`.
  **Reduced transparency**: the panel goes `rgba(36, 36, 40, 0.97)` and the
  face rim from 0.14 to 0.22. **Lite**: `rgba(20, 20, 24, 0.96)` with
  `backdrop-filter: none`, geometry unchanged to the pixel, 21 chips, zero
  overflow.
- **Light mode**, from rendered pixels on 103836 at 1600, every figure
  within 0.2 of round 2's: title 16.20, tag chip 12.09, performer name
  11.73, disclosure 11.36, record label 7.00, studio eyebrow 6.91, count
  value 6.71, description 6.19, record value 6.19, tier chip 4.70, section
  label 3.05, specification 3.35, section count 2.20. Round 2's doubt about
  its own round-1 "active tab 3.22:1" is settled: it measures **9.33**
  against its own tinted plate, which is what round 2 read.
- **The sparse cases.** 17189 (nothing) shows the invitation and no credit
  slot; 2149 (a performer only) and 10050 (a description only) do not show
  it; 17783 reads `Tag 1` / `Performer 1` with a 14px gap between the
  record and the credit slot. Zero pane overflow on all four. The sparse
  marquee degrades: 17189 has no eyebrow, the file name carries the title.
- **The expanded tag overflow is prose by design and is documented as
  such.** `.refract-sp-tag-run` renders the remainder as a comma run at
  `--fs-sm` in `--text-muted`, with `scene.css:363` explaining the choice
  and `responsive.css:198` giving its links a 44px `min-height` below 820.
  It exists only where the pane is a bounded scroller, which is 1200 and
  up, so that rule never fires for this element; it does fire for
  `.refract-sp-names`, which is why the performer names clear the floor at
  390.

---

## 6. What I could not exercise, and why

- **A real click on a menu item or a modal button.** The shared `probe.js`
  has no `PROBE_CLICK`. `PROBE_DRAG` with a zero delta gives one real press
  and release, which I used for the kebab and the divider; every later
  click in a sequence was `element.click()` from the expression. The
  hand-back logic under test is a `MutationObserver` on `.modal.show` and
  on a form in the active pane, and is indifferent to how the click
  arrived, but a `:active` or pointer-capture defect on those items would
  not show here.
- **The Groups tab.** Unchanged from rounds 1 and 2: no scene on this
  instance has a group.
- **The Delete dialog.** Not opened, to keep this session off a destructive
  path even with the widened guard up. Its menu string is verified against
  Stash's.
- **Mutations landing.** Every rating, counter, organised, generate, scan,
  merge and save write was swallowed, so optimistic and post-mutation
  rendering is unobserved. Each was confirmed to fire by the swallow count
  and the recorded body.
- **Accents other than purple.** The instance is configured to purple and
  the accent is a server-side preference, so the eight-accent sweep in 10.3
  was not run.
- **A real touch device.** Every hit-band number is `elementFromPoint` on a
  quarter-pixel grid, which is the honest proxy and not a thumb.

---

## 7. Ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that touch this surface,
re-checked.

- **Rig additions from the reviewers.** **Now largely closed.** The shared
  `tools/measure/probe.js` carries `PROBE_RESIZE`, `PROBE_HOVER`,
  `PROBE_MEDIA`, `PROBE_KEYS`, `PROBE_KEYBOARD`, `PROBE_DRAG` and
  `PROBE_AX_SEL` (which the scene-fixes-2 lane asked for as `PROBE_AX`),
  and this round needed no private copy of any of them. What is still
  missing is `PROBE_CLICK` and the `PROBE_KEYS_AFTER` the round-2 lane
  built, which is why section 6 has its first entry. `stamped.sh` reads
  `entity/pre-light.js` relative to its own directory, so a lane that
  copies only the two files gets three silent wrong-mode retries and no
  numbers; copying `entity/` with them is the fix and is worth a line in
  the lane template.
- **The owned pages disagree about how a hand-over ends.** Still true and
  now with a fourth copy: `pages-scene/src/scene/useHandBack.ts` is
  `pages-tag`'s file with one changed selector. R1 is the first cost of
  having four copies rather than one module, because the shared module is
  where "put the strip back the way you found it" would live once.
- **`refract.pcHideRating` still read in refract.js.** Not re-checked; not
  this surface.
- **Environment notes.** Both confirmed on every run:
  `stashUserscriptLibrary7dJx1qPFork` throws `findScene.performers is not
  iterable` twice on every scene route with the switch on and off, and the
  guard's "swallowed: 1" is stash-tv's `ConfigurePlugin`. Stash's own
  `ScenePlayer` chunk adds one null `querySelector` per scene-and-back
  round trip.
- **`07_scene_details.css` pins `.nav-tabs .nav-link` to `display: block
  !important`.** Still true, and N2 now works with it rather than against
  it: the narrow-width rule states the centring as padding in the same
  cascade, so nothing was escalated and the theme's own panel is untouched
  (28.8px box, +0.60, 36.4px strip with the flag off).

Worth adding to the ledger rather than to a fix:

- **The dev-plugin row is stale and the risk it named is closed, but a new
  set is live.** The ledger lists six dev plugins including
  `refract-studio-dev`, whose `dev-seed.js` turned the owned studio page on
  for every browser. None of those six is installed now. Five different
  ones are: `aa-eg3-css-dev`, `aaa-refract-gridfix4-dev-css`,
  `refract-gridfix4-dev`, `refract-zz-eg3-dev`, `refract-zz-ff3-dev`.
  Checked by grep, none of them registers a route, patches `ScenePage`,
  touches `.scene-tabs` or writes a `localStorage` key, so this round's
  numbers are the theme's own bundle. They still want removing at release.
- **A plugin that injects into the scene toolbar loses its injection when
  the owned panel remounts.** R1 is the instance; the general shape belongs
  here because the owned performer, tag, studio and group pages all replace
  a header that third-party plugins inject into, and none of them has been
  measured through a hand-back for it.
- **`14_light.css`'s scene rules are keyed to Stash's class names.** The
  block at 1073 and the rules after it name `.date`, `.frame-rate`,
  `.resolution`, `.adv-rating-btn::after` and their neighbours. Every owned
  page that renames one of those loses its light-mode partner rule
  silently, which is R2. A reviewer of the next owned surface should read
  that file against the surface's new class names before measuring
  anything.
