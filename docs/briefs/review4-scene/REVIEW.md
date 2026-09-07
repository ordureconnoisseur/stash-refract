# Owned scene panel: review, round 4

Reviewed 2026-09-07 against the deployed 1.25.0 candidate
(`C:\Users\ethork\.stash\plugins\refract\`, `refract.js` sha256
`e838a1ef4ecb`, `DEPLOYED_FROM.txt` line `FULL TREE 3179d2b entity-pages
(overseer, v1.25.0 candidate after fix round 4, complete)`), served through
the auth proxy on :9998. Stash v0.31.1. Lane `review4-scene`, probe port
9241, `PROBE_LANE=review4-scene`, copies of `tools/measure/probe.js`,
`stamped.sh` and `tools/measure/entity/` with 9223 changed to 9241 and
nothing else.

This branch was cut from `entity-pages` at `2dccad1`, one docs-only commit
past the deployed `3179d2b` (`docs/briefs/owned-pages/LANE_TEMPLATE.md`, 7
lines); `entity-pages` moved to `f396f39` during the session, which is the
ledger rewrite and touches no file this surface loads. Every file
this surface loads was compared with `\r` stripped from both sides and is
identical to the tree: `refract.js` `e838a1ef4ecb`,
`css/07_scene_details.css` `8f784bda30a5`, `css/12_mobile.css`
`b6e29423b18f`, `css/14_light.css` `65677f67bbd9`,
`pages-scene/dist/refract-scene.js` `8416d38c0d2a`,
`pages-scene/dist/refract-scene.css` `f609bab866da`. So the bundle measured
is the bundle in the tree.

**No dev plugin is installed.** The five the round-3 review found live
(`aa-eg3-css-dev`, `aaa-refract-gridfix4-dev-css`, `refract-gridfix4-dev`,
`refract-zz-eg3-dev`, `refract-zz-ff3-dev`) are all gone from
`C:\Users\ethork\.stash\plugins\`, and so are the two the scene-fixes-3 lane
shipped. Every number below is the theme's own bundle with no dev plugin in
the cascade, which is the first round where that is true.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
this lane's `pre-guard4.js` (widening the shared guard by operation name to
`sceneMerge`, `scenesDestroy`, `metadataScan`, `metadataGenerate`,
`submitStashBoxSceneDraft`, `SceneUpdate` with its capital S, `SceneMerge`,
`SceneDestroy`, `destroySavedFilter`, `setDefaultFilter`), `pre-clear.js`,
then exactly one seed (`pre-ownScenePage-on.js` / `-off.js`, plus
`entity/pre-light.js` or `entity/pre-lite.js` where the mode needed it, plus
the other eight `own*` and `webgl*` seeds for the all-switches run). One
further prescript is this lane's own, `pre-flip.js`, the standard
`Storage.prototype` lock with the pinned value on `window.__flip` so the
switch can be flipped mid-session without a write.

The shared `probe.js` now carries `PROBE_ACTIONS` with `clickSel`, which the
scene-fixes-3 lane added, so every click below is a real
`Input.dispatchMouseEvent` press and release at an element's own centre,
resolved in the page. Nothing in this review uses `element.click()`.

Scenes used: 103836 (24 tags, 2 performers, a description), 32880 (138
tags, 3 performers), 17783 (1 tag, 1 performer, rated 100), 17189
(nothing), 2149 and 10050 (sparse on two of the three axes), 63572 (4
markers), 146005 (a gallery), 186179 (7 performers), 193907 (12).

**Nothing was written.** After the whole matrix `{ configuration { ui } }`
on :9998 holds 52 keys under `refract`, none of them an `own*`, a `webgl*`
or a `hideSceneMeta`; `refract.lightMode` and `refract.liteMode` both read
`"0"`. 103836 reads `title "Anal Sharing", rating100 null, o_counter 0,
play_count 0, organized false` with its file path intact; 17783 reads
`rating100 100, o_counter 3, play_count 2`; 32880 reads `title "The J.O.B
Scene 7", rating100 null`. Three `SceneUpdate` mutations fired, two from the
rating keybind runs and one from the guarded Save, and all three were
swallowed with their bodies recorded. Nothing in the repo was changed
except this file.

---

## 1. Verdict

**Safe to ship as the default for the fold, the touch floor, the contrast
work and the hand-back that round 3 asked for; not yet, because the
operations menu is left in two broken states that Stash's own panel is not.**
All six round-3 findings close on the review's own numbers, and the fix
lane's tables reproduce to the tenth of a pixel: 47 of 47 controls now clear
the vertical floor at 968 where the base build cleared none, the light
specification line reads 16.20 where it read 3.35, the section count reads
3.83 and 3.05 where it read 2.80 and 2.20, the disclosure announces "1 more
tag", and the hand-back returns the strip with Advanced Rating's heart in it
over five round trips through both doors at both widths.

**What would embarrass the author first is what the panel looks like after
you cancel a Merge.** Refract's own operations-menu overlay is a direct child
of `.scene-tabs`, so the route lifts it out of the document with the stage
and puts it back with the stage: after Cancel the panel is covered by a
`rgba(0,0,0,0.6)` scrim at `21, 91, 373, 888` with all seven menu items
painted on top of it at full opacity, every control in the panel is behind it
(`document.elementFromPoint` at the Details tab, the Markers tab, the kebab
and the title all return the overlay), and the click that dismisses it is
swallowed. On Stash's own panel the same three clicks leave nothing behind.

**The one a user meets most often is smaller and just as avoidable**:
leaving the Edit tab by clicking another tab discards the click. Click
Markers from Edit and the panel comes back on Details; click Filters from
Edit and it comes back on File Info. Stash's own panel gives you the tab you
clicked, every time.

---

## 2. Re-verification of round 3

Round-3 review: `docs/briefs/review3-scene/REVIEW.md`. Fix lane:
`docs/briefs/scene-fixes-3/BUILD_LOG.md`. Measured by the review's own
steps, scenes and widths, with real clicks.

| Round 3 | Status | What I measured |
|---|---|---|
| **R1** the Edit and Merge hand-back destroys other plugins' controls in the strip | **Closed, and it opened N2** | Real clicks. **Edit at 1600**: at rest rating group 3 children, heart `119.8, 206.3, 22, 22`, 9 visible strip controls; during the hand-over 1, absent, 8 on Stash's own panel; after 3, `119.8, 206.3, 22, 22`, 9; at +2.5s the same. **Five Edit round trips**: 3 / present / 9 on every one of trips 0 to 5, one panel, one marquee, one host, 21 chips, 473 nodes cold and 471 from trip 1, `document.body` 13 children, 2 uncaught, all constant. **Edit at 390**: at rest heart `23, 389.9, 22, 22`, after the round trip present, 3 and 9. **Merge and Cancel at 1600 and at 390 (1200-tall window)**: 3 / present / 9 at 1.5s and at 4.5s after Cancel, at both widths. **Guarded Save**: title dirtied through React's own value setter, Save took a real click, `SceneUpdate {"id":"103836","custom_fields"...}` swallowed (count 1 to 2), panel back at 3 / present / 9. **During the hand-over**, both doors, both scenes: **0 nodes in our subtree, 0 painted, 0 of 2,560 pointer-grid hits**, `.refract-sp-host` present as a `0 x 0` `display: contents` marker, `body.refract-owned-scene` absent, `.scene-tabs` present and Stash's (`scene-tabs order-xl-first order-last`). Byte for byte the fix lane's tables. |
| **R2** in light mode the specification line is four and a half times quieter than the line it replaces | **Closed** | Rendered pixels on 103836 at 1600, the clip being the element's own box, the ground its modal pixel, the ink the extreme luminance occurring at least twice. Light: `.refract-sp-date` ground 253 ink 31 **16.20**, `-fps` 253 / 31 **16.20**, `-res` 253 / 34 **15.64**. Dark: 45 / 139 **4.04**, 46 / 139 **3.99**, 46 / 138 **3.93**, which is the base value to within the ground's own rounding. Computed colour is `rgba(0, 0, 0, 0.88)` in light on all three, and the theme's own `.date`, `.frame-rate` and `.resolution` inside `.scene-subheader` compute the same `rgba(0, 0, 0, 0.88)` with the flag off. The two Refract surfaces now agree. |
| **R3** the touch floor stops at 820 and the stacked layout runs to 1200 | **Closed** | Quarter-pixel `elementFromPoint` scan on both axes over every visible focusable control inside the panel, each scrolled to the viewport centre first, threshold 43.5. **968 dark 47 of 47 vertical and 45 of 47 horizontal; 968 light the same**, against the review's own 0 of 47 and 32 of 47 on the base build. 390 dark and light 47 / 45. 807 46 / 45. 600 46 / 44. **1199 reads 47 of 47 and 45 of 47; 1200 reads 45 controls, 0 and 29**, which is the desktop pointer layout taking over at the edge the layout already had. The horizontal misses at 968 and 390 are exactly the two deliberately overlapping avatars, 31.00 and 40.25 at 968, 31.00 and 40.75 at 390. The 807 and 600 vertical miss is the credit disclosure under the bottom dock (27.25 at 807, 0.00 on both axes at 600), which is the review's own pre-existing item. The theme's panel at 968 with the flag off reads **0 of 45 vertical and 31 of 45 horizontal**. |
| **R4** the tag disclosure announces "1 more tags" | **Closed** | Chrome's own accessibility tree through `PROBE_AX_SEL`, with `body.refract-hide-scene-meta` driven on so the fold holds 23 of 24 chips: `{"role":"button","name":"1 more tag"}`. Visible text `1 more`. Its two neighbours in the same run read `"More of the description"` and `"More of the performers"`, and with each disclosure opened by a real click the Less arms read `"Less of the description"` and `"Less of the tag list"`. At rest the plural is unharmed: `"3 more tags"` on 103836, `"113 more tags"` on 32880. |
| **R5** the section count is under the 3:1 floor in rendered pixels, in both modes | **Closed** | Same pixel method. `.refract-sp-count` dark ground 39 ink 129 **3.83**, light ground 254 ink 147 **3.05**, against the review's 2.80 and 2.20. The label beside it reads 3.83 and 3.05, so the count now sits exactly on its label's alpha. Computed `opacity` is `1` and the colour `rgba(255,255,255,0.42)` in dark, `rgba(0,0,0,0.42)` in light. Box `72.7, 411.2, 14.2, 12.1`, unchanged. |
| **R6** the confirmation focus fix, and why it is not wired on this panel | **Closed, the lane's ruling verified** | The Delete dialog opened with three real clicks, then real keys with focus emulation on. It is `class="fade ModalComponent modal show"` with header "Delete Scene" and a footer reading `Cancel` (btn-secondary) then `Delete` (btn-danger), which is `Modal.tsx`'s order and not `Alert.tsx`'s. Five key cases, each a separate run: **none** dialog open, focus the modal `div` `tabindex="-1"`; **Tab** dialog open, focus `INPUT.form-check-input`; **Tab then Enter** dialog **still open**, focus unchanged, route `/scenes/103836`, **no mutation** (swallow count stays at 1, the stash-tv `ConfigurePlugin`); **Enter** nothing; **Escape** nothing. **All five rows are byte-identical with the switch off**, footer order included. So Tab then Enter sends nothing on this surface with the switch on and with it off, `useCancelFocus` is correctly absent, and the panel's confirmations are Stash's own. |

**Tally: 6 of 6 closed on the review's own numbers. R1's fix carries a
residue that is N2 below.**

### Round-1 and round-2 spot checks

Re-run because the template asks for them.

- **Round 2 N1, the fold across a breakpoint crossing.** `PROBE_RESIZE`,
  both scenes, both directions. 103836: cold 1600 `panel 20, 89.8, 385, 890
  / 21 chips / "3 more tags" / credit 946.5 / overflow 0, 0`, after
  390-to-1600 **identical**; cold 390 `0, 229.9, 390, 1167.2 / 24 chips /
  credit 1369.0`, after 1600-to-390 **identical**. 32880: cold 1600 `25
  chips / "113 more tags" / credit 933.3`, after the crossing identical;
  cold 390 `panel 0, 229.9, 390, 3407.3 / 138 chips / credit 3609.1`, after
  the crossing identical.
- **Round 2 N2, the active tab's label.** DOM delta from the text range
  against the box: **+0.59** at 390, 600, 807 and 968, +0.60 at 1600, on
  every one of the six tabs. Computed `display: block`, `padding: 13.6px 2px
  11.6px`, `min-height: 44px` below 1200; `6px 2px 4px` and `min-height: 0`
  above. At 968 the plates keep their widths and gain the height: Details
  `100.3 x 44`, Edit `85.44 x 44`.
- **Round 2 N4, show cards.** Real click on the performers disclosure.
  186179 (7): row `38.5, 634.6, 328, 238.3`, card `158.8 x 238.3`,
  `scrollWidth 1174` against a client width of 328, **pane overflow 0**,
  credit bottom **936.0** against a panel bottom of 979.8, tag fold at 9
  chips, `scrollbar-width: thin`, `scroll-snap-type: x`. 193907 (12):
  `scrollWidth 2021`, still one row, overflow 0. 32880 (3): 497 / 328.
  103836 (2): **328 / 328, no invented scroll**. Closing the disclosure
  returns every number.
- **Round 2 N7, the studio eyebrow.** Box `44.06 x 44.69` with `padding:
  16.35px 3.1px 13.65px` and the matching negative margins, text range 37.88
  x 13, delta **+0.50** at 390, 600, 807 and 968; at 1600 the box is `37.88 x
  14.7` with no padding and the delta is **-0.85**. The house value.
- **Round 1 F6, the disclosures have a hover state.** Real pointer at (57,
  775) on the tag disclosure, 1600. Dark: hovered `rgb(233, 213, 255)` on
  `rgba(168, 85, 247, 0.12)` with `rgba(168, 85, 247, 0.28) 0 0 0 1px inset`;
  the two unhovered disclosures rest at `rgb(192, 132, 252)`, transparent,
  none. Light: the glaze `rgba(147, 51, 234, 0.08)` and rim `0.18` appear
  while the ink holds.
- **Round 1 F7, the singular labels.** 17783 renders `Tag` `1` and
  `Performer` `1`; 63572 renders `Tags` `3` and `Performer` `1`; 2149 and
  146005 render `Performer` `1`.
- **Round 1 F8, the marker See All keeps the title.**
  `h3.scene-header.refract-sp-hook` at `38.5, 118, 1, 1`,
  `aria-hidden="true"`, `position: absolute`, `clip-path: inset(50%)`. On
  63572 and on 146005 the See All href carries character-for-character the
  same label string the theme's panel produces on the same scene.
- **Round 1 F9 and F10, the operations menu.** One real click opens it; the
  overlay renders `Rescan`, `Generate…` (U+2026, Stash's own string), `Generate thumbnail from current`,
  `Generate default thumbnail`, `Submit to Stash-Box`, `Merge...`, `Delete`,
  which is Stash's own list on the same server. Generate and Submit to
  Stash-Box each open and cancel cleanly and leave nothing behind; Merge does
  not, which is N2.
- **The rating keybinds, with real keys.** `PROBE_KEYS="r,3"` on 103836 fires
  `SceneUpdate {"id":"103836","rating100":60}`, swallowed. The same keys with
  the switch **off** fire the byte-identical body. The tier chip reads
  `Unrated` / `rated="0"` / title "Not rated. Click to rate." and
  `.rating-stars.rating-stars-precision-tenth` in both runs.

---

## 3. New findings, ranked by how often a user would hit them

### N1. Leaving the Edit tab discards the tab you clicked

**Steps.** 103836 at 1600, dark, switch on. Real clicks. From Details, click
the Edit tab, then click Markers. Then from File Info, click Edit, then click
Filters.

**What happened.** The click that leaves Edit is spent leaving Edit and
nothing else. The panel comes back on whatever tab was active before Edit.

| | switch on | switch off |
|---|---|---|
| start | Details, pane 145 nodes | Details, pane 399 nodes |
| click Edit | Edit, 430 | Edit, 430 |
| **click Markers** | **Details, 145** | **Markers, 10** |
| 2s later | Details, 145 | Markers, 10 |
| click File Info | File Info, 62 | File Info, 62 |
| click Edit | Edit, 430 | Edit, 430 |
| **click Filters** | **File Info, 62** | **Filters, 101** |

Both columns are the same six real clicks in the same window in the same
session. The tab set is identical in both. There is no Cancel in Stash's
scene edit form, so leaving by clicking a tab is the only way out, which
makes this the exit path rather than an unusual one.

**What should happen.** The tab you clicked opens. `useReturnFromEdit`
observes the form leaving and calls `handBack`, and `handBack` restores the
owned panel with its own `activeTab` state, which was last written before the
hand-over. The click landed on Stash's tab and Stash honoured it, but the
panel that replaces Stash's an instant later does not read what Stash was
showing.

**Rule.** P4 ("the click reaches Stash's own element and Stash keeps its
state"), P6, 6.23. **Fix: build.**

### N2. Cancelling Merge puts a scrim and a ghost menu back over the whole panel

**Steps.** 103836, dark, switch on, at 1600 and at 390 (in a 1200-tall
window). Three real clicks: `#operation-menu`, then `.st-op-menu-item` nth 5
("Merge..."), then the merge dialog's Cancel.

**What happened.** The panel comes back with Refract's own operations-menu
overlay still in it, painted and taking every click.

| | at rest | menu open | during the hand-over | **after Cancel** | next kebab click | the click after that |
|---|---|---|---|---|---|---|
| `.st-op-menu-overlay` | 0 | 1 | 1 | **1** | 0 | 1 |
| painted `.st-op-menu-item` | 0 | 7 | 7 | **7** | 0 | 7 |
| `.dropdown-menu.show` | 0 | 1 | 0 | **0** | 0 | 1 |
| `#operation-menu` `aria-expanded` | false | true | false | **false** | false | true |
| nodes under `.scene-tabs` | 473 | 482 | 744 (Stash's) | **480** | 471 | 480 |

The same three clicks with the **switch off**: the overlay and its seven
items are gone the moment the dialog opens (`ov 0, items 0`), Cancel leaves
nothing, the node count is 744 before and after, and the very next kebab
click opens the menu.

Measured on the restored overlay at 1600: `position: absolute`, `z-index:
100`, `background: rgba(0, 0, 0, 0.6)`, `opacity: 1`, `visibility: visible`,
`pointer-events: auto`, box **`21, 91, 373, 888`**, which is the panel. The
seven items are painted at `54, 376` through `54, 611`, 307 x 37 each, at
full opacity. `document.elementFromPoint` at the Details tab (61, 268), the
Markers tab (123, 268), the kebab (366, 218) and the title (150, 140) all
return `DIV.st-op-menu-overlay`; at (60, 430) and (60, 560) they return
`BUTTON.st-op-menu-item`. Clicking the Markers tab through it does not switch
tab: the active tab is still Details afterwards, and all the click did was
dismiss the overlay. At 390 the same, box `0, 230, 390, 1167`, seven items.
The frame was captured; the report is the only file this lane adds, so it is not committed.

Reproduced on five consecutive Merge round trips: the node count alternates
480, 471, 480, 471, 480 rather than growing, and the 471 rows are the trips
where the kebab click was eaten by the stale overlay so no merge happened at
all. Nothing accumulates; the panel is simply wrong for one click each time.

**The mechanism, so the fix lane does not re-derive it.** The overlay is a
direct child of the panel's root, measured on the live document after Cancel:

    DIV.st-op-menu-overlay
      DIV.scene-tabs refract-sp order-xl-first order-last
        DIV.row
          DIV.main container-fluid

and the item chain is `BUTTON.st-op-menu-item` inside `DIV.st-op-menu-card`
inside that overlay. `.scene-tabs` is the stage the route lifts out of the
document for a hand-over (scene-fixes-3 R1, and it is the right stage for the
reasons that log gives). So refract.js's overlay leaves the document inside
the stage before refract.js can tear it down, and comes back inside the stage
when the panel does. Merge is the only menu item that hands the page over;
Generate, Generate thumbnail, Generate default thumbnail and Submit to
Stash-Box all render inside the stage through `SceneDialogs` and leave
nothing behind, measured.

**What should happen.** The panel that comes back is the panel that left,
which is R1's own contract read the other way: what the route lifts out has
to be put back in the state a user would recognise, and a menu the user
closed two clicks ago is not that. Either the stage sheds refract.js's
transient overlay before it leaves the document, or the hand-over closes the
menu first so there is no overlay to carry.

**Frequency.** Every Merge started from the panel's own kebab, at every
width. Merge is not a daily action, but it is the one door in this panel
whose result looks like the theme has crashed.

**Rule.** P4, P6, 6.20 rule 2, 10.3 "no React node relocated; every click
still lands on Stash's element". **Fix: build.**

### N3. Escape leaves the operations menu open to everything except the eye

**Steps.** 103836 at 1600, dark. Real click on `#operation-menu`, then a real
Escape (`PROBE_KEYS="Escape"`). Repeated twice per switch, identical both
times; the same result from a dispatched `keydown`, so the sequence can be
continued with further clicks.

**What happened.**

| after Escape | switch on | switch off |
|---|---|---|
| `.dropdown-menu.show` | **1** (box `0, 0, 0, 0`) | 0 |
| `#operation-menu` `aria-expanded` | **"true"** | "false" |
| `.st-op-menu-overlay` | 0 | 0 |
| painted menu items | 0 | 0 |
| next kebab click | **shows nothing**, sets `aria-expanded="false"` | opens the menu |
| the click after that | opens the menu | closes it |

Nothing is painted and nothing is blocked, so this is the quiet version of
N2: the toggle tells assistive technology the menu is expanded when it is
not, and the next click on it is spent on the desync rather than on opening
the menu.

**Round 3 filed this as pre-existing and identical with the flag off.** On
this build it is not: with the flag off Escape closes the menu cleanly, twice
out of twice, in the same window and the same session. Either the round-3
fixes changed it or the round-3 reading was taken with something else in the
cascade; either way it is the owned panel's now.

**What should happen.** Escape closes the menu and the toggle says so, which
is what Stash's own panel does on this server today.

**Rule.** P4, 6.14, 10.3. **Fix: build.**

---

## 4. Pre-existing, measured identical on the theme's panel

Recorded so the fix lane does not chase them into this bundle.

- **The strip's tab order does not follow its visual order.** DOM order of
  the strip's nine visible controls reads x `39, 120, 215, 247, 289, 324,
  148, 355, 176`; sorted, `39, 120, 148, 176, 215, 247, 289, 324, 355`. No
  control carries a `tabindex`, so DOM order is Tab order. **Byte-identical
  with the flag off**, where the same nine sit at the same nine x values in
  the same DOM order. It is refract.js's own injections (`not-organized` at
  148, `mv-scene-btn` at 176) arriving late in the DOM, so it belongs to the
  theme.
- **The bottom dock has no bottom inset at 600 and 807.** `body`
  `padding-bottom` is **48.75px at 390** and **0px at 600, 807 and 1600**.
  This is what caps the credit disclosure's vertical band at 27.25 at 807 and
  takes it to 0.00 on both axes at 600, and it is the whole of the 46 of 47
  reading at those two widths.
- **The panel collapse control is mouse-only and has no name.**
  `.scene-divider` is a `DIV` with no `tabindex`, no `role` and no
  `aria-label`, `407.5, 69.8, 15, 930` at 1600. A real pointer click
  collapses correctly (panel `20, 90, 385, 890` to `0, 0, 0, 0`, player `425,
  90, 1155, 890` to `28, 90, 1552, 890`, `.scene-tabs.collapsed` and
  `.scene-player-container.expanded` both 1) and a second click restores every
  number. It is refract.js's control and present with the flag off.

---

## 5. What passed

Verified this round, so the fix lane need not re-check.

- **Determinism.** Three consecutive cold loads of 103836 at 1600: panel `20,
  89.8, 385, 890`, pane `38.5, 295, 328, 638.2`, strip `28.5, 198.3, 358,
  38`, tab strip `28.5, 250.3, 358, 36.4`, 21 chips, "3 more tags", credit
  bottom 946.5, zero pane and document overflow, 473 nodes, 2 uncaught, every
  time.
- **The panel's contract** holds live: `.scene-tabs` root with `.refract-sp`,
  `.refract-sp-marquee`, `.scene-toolbar` with `.scene-toolbar-group`, two
  `.count-button` groups, `.organized-button`, `#operation-menu` inside
  `div.dropdown`, `.rating-stars`, six `.nav-link`, five `.tab-pane`,
  `.scene-divider`, `.st-tier-chip`, `h3.scene-header.refract-sp-hook` and
  `body.refract-owned-scene`.
- **The stage is the panel's own root, as the lane intended.** The row's
  children read `DIV.scene-tabs refract-sp order-xl-first order-last`,
  `DIV.refract-sp-host`, `DIV.scene-divider d-none d-xl-block`,
  `DIV.scene-player-container`, with `grid-template-columns: 385px 1155px`.
  The host is a `0 x 0` `display: contents` marker that takes no grid cell.
- **Widths.** 390, 600, 807, 968, 1440, 1600 in dark, cold: `0, 229.9, 390,
  1167.2` with an 86px strip and a 51.6 tab strip and credit 1369.0; `0,
  527.8, 600, 930.1` / 86 / 51.6 / 1429.8; `20, 676.7, 767, 919.6` / 86 /
  51.6 / 1549.8; `20, 767.3, 928, 827.6` / 38 / 51.6 / 1548.3; `20, 89.8,
  385, 890` / 38 / 36.4 / 946.5 at both 1440 and 1600. Zero document and pane
  overflow and 2 uncaught at all six. **Light at 390, 968 and 1600 is
  identical to dark to the tenth.**
- **Every tab.** Real clicks through all six: Details 145 nodes, Markers 10,
  Filters 101, File Info 62, History 30, Edit 430, each in a pane at `38.5,
  295, 328, 638.2` with zero overflow. The Gallery tab appears in third
  position on 146005 and the tab set is character-identical to the theme's on
  the same scene, on 146005 and on 63572.
- **The disclosures.** Each opened and closed with a real click:
  `aria-expanded` correct in every state, the chip budget re-flowing 21 to 15
  (description open), 21 with a tag run (tags open), 21 to 6 with a cards row
  (performers open), and returning to 21 / no run / no cards every time. Zero
  document overflow throughout.
- **Focus.** 45 of 45 controls inside `.scene-tabs` take focus at 1600 under
  focus emulation with a real Tab press, and every one shows the house ring,
  `outline: rgb(192, 132, 252) solid 2px` at `outline-offset: 2px`. 44 carry
  no shadow and one carries the accent glow. **Identical count and rings with
  the flag off.**
- **Reduced motion** (`Emulation.setEmulatedMedia`): the face's transform
  transition and the disclosure's transition both go from
  `transform 0.18s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.15s` and
  `background 0.15s, box-shadow 0.15s, color 0.15s` to `none`. **Reduced
  transparency**: the panel goes from `rgba(255, 255, 255, 0.1)` to `rgba(36,
  36, 40, 0.97)`. **Lite**: `rgba(20, 20, 24, 0.96)` with `backdrop-filter:
  none`, geometry unchanged to the pixel, 21 chips, zero overflow.
- **Light mode, from rendered pixels** on 103836 at 1600: title 16.20,
  specification line 16.20 / 16.20 / 15.64, tag chip 12.09, studio eyebrow
  6.96, tier chip 4.70, section label 3.05, section count 3.05. Dark: title
  11.81, tag chip 9.24, eyebrow 5.19, specification 4.04 / 3.99 / 3.93,
  section label 3.83, section count 3.83, tier chip 3.43. Everything clears
  its floor.
- **The sparse cases.** 17189 (nothing): the invitation at `38.5, 301.7, 328,
  42.3` reading "This scene has no description, tags or performers yet." with
  an Edit action, record at `38.5, 358.1`, no credit slot. 2149 (a performer
  only): no invitation, record 276.1, credit slot 305.2. 10050 (a description
  only): no invitation, record 368.9, no credit slot. 17783: 1 chip, 1 face,
  record 369.1, credit slot 398.2. 63572: 3 chips. 146005: 1 face. Zero pane
  and document overflow on all six, one panel, 2 uncaught.
- **No leaks, with every switch on.** All six owned page switches plus both
  WebGL grids seeded "1", then five round trips out of the panel and back
  through Stash's own navbar and `history.back()` (a performer page, the scene
  grid, the tag grid, the performer grid, the front page): one panel, one
  marquee, one host, rating group 3, heart present, 9 strip controls, 21 chips
  and **471 nodes** under `.scene-tabs` on every return. `document.body` holds
  13 children throughout. The document grows from 1646 to 1660 over the five
  and then stops. Errors arrive at 4 per round trip in exactly three classes:
  `stashUserscriptLibrary7dJx1qPFork`'s `findScene.performers is not
  iterable` (12), Stash's own `ScenePlayer` chunk's null `querySelector` (5),
  and a detail-free `Script error. @:0` (5).
- **The switch flips mid-session.** Four flips across eight navigations with
  no reload: **473** nodes owned, **734** Stash's, **471** owned, **734**,
  **471**. One panel, one marquee and one host every time it returns, the
  heart present in both states, no new error class.
- **The favourite heart's box after a hand-back at 390** reads `22.5, 389.3,
  23.1, 23.1` rather than `23, 389.9, 22, 22`. This is a rig artefact, not a
  finding: the computed transform is `matrix(1.05, 0, 0, 1.05, 0, 0)` and the
  box returns to `23, 389.9, 22, 22` with `transform: none` as soon as the
  pointer is moved off it. The pointer lands there because the panel re-lays
  out under it after the click on Stash's tab.

---

## 6. What I could not exercise, and why

- **The Queue tab.** The `?qs=` string I constructed was not a queue Stash
  would parse, so no Queue tab appeared and the run picked up two extra
  errors from the parse. Round 3 verified it against a real queue.
- **The Groups tab.** Unchanged from rounds 1 to 3: no scene on this instance
  has a group.
- **Confirming a Merge or a Delete.** The dialogs were opened and cancelled;
  Next and Delete were never pressed, to keep this session off a destructive
  path even with the widened guard up.
- **Mutations landing.** Every rating, save, scan, generate, merge and delete
  write was swallowed, so optimistic and post-mutation rendering is
  unobserved. Each was confirmed to fire by the swallow count and the
  recorded body.
- **Accents other than purple.** The instance is configured to purple and the
  accent is a server-side preference, so the eight-accent sweep in 10.3 was
  not run.
- **A real touch device.** Every hit-band number is `elementFromPoint` on a
  quarter-pixel grid, which is the honest proxy and not a thumb.
- **Tab order as keystrokes.** `probe.js` still reports only the final state
  after `PROBE_KEYS`, so the strip's Tab order was read from DOM order with
  every `tabindex` checked as absent, rather than by walking real Tab presses
  one at a time. It agrees with round 3's walked sequence to the pixel.

---

## 7. Ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that touch this surface,
re-checked.

- **"Scene panel: nothing open that belongs to this surface alone after
  scene-fixes-3."** **No longer true.** N1, N2 and N3 all belong to this
  surface alone and none of them exists on the theme's panel. The two items
  the row lists as accepted rather than filed are both still exactly as it
  describes them: the bottom dock has no bottom inset at 600 and 807 (`body`
  `padding-bottom` 0px, 48.75px only at 390), and the two horizontal touch
  misses at 968 and 390 are the deliberately overlapping avatars at 31.00 and
  40.25 / 40.75.
- **"The owned pages disagree about how a hand-over ends" and "a hand-back
  has to give a plugin its nodes back".** Both still true, and the second is
  now verified from the outside on this surface: the port works, over five
  round trips through both doors at both widths. The row's account of why the
  stage here is `.scene-tabs` rather than a `display: contents` wrapper is
  confirmed live: the row's children are `.scene-tabs.refract-sp`,
  `.refract-sp-host`, `.scene-divider`, `.scene-player-container` with
  `grid-template-columns: 385px 1155px`. **N2 is the cost the row does not
  yet name**: whatever else lives inside the stage travels with it, and on
  this page one of those things is a transient overlay refract.js paints
  there. When the module is unified, "what the stage must shed before it
  leaves the document" is a parameter beside "which element is the stage".
- **"The confirmation focus fix" / the shared confirmation module.** Still
  open and still correctly not wired here; R6 above is the measurement. The
  rule the scene-fixes-3 log proposes ("focus Cancel only where that also
  takes the accept off the Enter path") holds against what I measured: this
  panel's four dialogs put Cancel second-to-last, so focusing it would put
  Delete one Tab from Enter.
- **The dev-plugin row.** **Closed.** None of the five dev plugins the
  round-3 review listed is installed, and neither is either of the two
  scene-fixes-3 shipped. `C:\Users\ethork\.stash\plugins\` holds no `*-dev`
  entry at all.
- **Environment notes.** All confirmed on every run:
  `stashUserscriptLibrary7dJx1qPFork` throws `findScene.performers is not
  iterable` twice on every scene route with the switch on and off; the
  guard's "swallowed: 1" is stash-tv's `ConfigurePlugin`; Stash's own
  `ScenePlayer` chunk adds one null `querySelector` per scene-and-back round
  trip. A third class, `Script error. @:0`, arrives at one per navigation
  round on the all-switches run and carries no file, line or message.

Worth adding to the ledger rather than to a fix:

- **A hand-over stage carries the theme's own transient chrome, not just the
  page's.** N2 is the instance. The generalisation is that `refract.js`
  paints proxies and overlays INTO the surfaces the owned pages now own, and
  a page that lifts its root out of the document lifts those with it. The
  scene panel's operations-menu overlay is the one found here; the same shape
  exists anywhere refract.js paints a transient child of a stage, and no owned
  page has been swept for it.
- **The scene-fixes-3 build log's closing fingerprint for
  `pages-scene/dist/refract-scene.css` is wrong.** It records `f9981251fa98`;
  the file committed by that lane, at `e06ed38` and at every commit since
  including the deployed `3179d2b`, hashes to `f609bab866da` with `\r`
  stripped. The `.js` figure in the same paragraph (`8416d38c0d2a`) is
  correct. A reviewer following that log's own verification recipe would
  conclude the deploy did not match the tree when it does.
- **The shared guard does not cover `sceneMerge` or `scenesDestroy`.**
  `pre-guard.js`'s regex has `sceneDestroy`, which is not a substring of
  `scenesDestroy`, and has no merge arm at all. Three lanes in a row have now
  written their own widening beside it. It wants folding into the shared file,
  and the widening must stay to mutation names: this lane's first draft
  included a bare `SavedFilter`, which stubbed the front page's
  `FindSavedFilter` QUERY and would have been read as a write if anyone had
  looked at the swallow count alone.
