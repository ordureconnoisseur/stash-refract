# Owned scene panel: review, round 2

Reviewed 2026-09-07 against the deployed 1.25.0 candidate
(`C:\Users\ethork\.stash\plugins\refract\`, `refract.js` sha256
`d6c1ea5fd22f`, `DEPLOYED_FROM.txt` line `FULL TREE 8f08057 entity-pages
(overseer, v1.25.0 candidate after fix round 1)`), served through the
auth proxy on :9998. Stash v0.31.1 / 4de2351e. Lane `review2-scene`,
probe port 9241, `PROBE_LANE=review2-scene`, private copies of
`probe.js` and `stamped.sh`. The deployed `pages-scene/dist/refract-scene.js`
matches the repo's copy at `93b70cc49db8`, so the bundle measured is the
bundle in the tree.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
this lane's `pre-guard2.js` (widening the shared guard by operation name to
`sceneMerge`, `metadataScan`, `metadataGenerate`, `sceneDestroy`,
`scenesDestroy`, `submitStashBoxSceneDraft`, the saved-filter mutations),
this lane's `pre-cap.js` (console.error verbatim, which `pre-logs.js`
filters out), `pre-clear.js`, then exactly one seed.

Additions to this lane's private `probe.js`, all worth folding into the
shared harness: `PROBE_HOVER` (a real `Input.dispatchMouseEvent` move so
`:hover` matches), `PROBE_CLICK` (real press and release at an element's
centre), `PROBE_MEDIA` (`Emulation.setEmulatedMedia`), `PROBE_KEYS_AFTER`
(real keys pressed after the click, so a control can be focused first),
and `PROBE_RESIZE`, which re-applies `setDeviceMetricsOverride` inside one
session. `PROBE_RESIZE` is the one that found N1: without it every width
is a separate cold load and the live resize path is never exercised at all.

Scenes used: 103836 (24 tags, 2 performers, a description), 32880 (138
tags, 3 performers), 17783 (1 tag, 1 performer, rated 100), 17189
(nothing), 63572 (4 markers), 146005 (a gallery, which round 1 could not
find), 186179 (7 performers), 106363 (a 1,783-character description),
2149 and 10050 (each sparse on two of the three axes).

**Nothing was written.** After every run `{ configuration { ui } }` holds
53 `refract` keys and no `own*`, no `webgl*` and no `hideSceneMeta`;
`refract.lightMode` and `refract.liteMode` both read "0", which is what
they held before. Scene 103836 reads `rating100 null, o_counter 0,
play_count 0, organized false`; 17783 reads `rating100 100, o_counter 3,
play_count 2`; 32880 and 186179 are untouched. Two `SceneUpdate` mutations
fired from the rating keybind test and both were swallowed. Nothing in the
repo was changed except this file.

---

## 1. Verdict

**Safe to keep offering as a preview; not yet safe as the default.** Nine
of the ten round-1 findings are closed on their own numbers, the fix
lane's diagnoses hold up where I could re-derive them, and the panel is
still leaner and no less stable than the surface it replaces: 468 nodes
against 734, identical geometry over three cold loads, one panel and one
marquee after five navigations away and back, and the same console tally
as the theme's panel on both counts.

**The blocker for a default is that the tag fold stops answering the
moment the viewport crosses the stacking breakpoint, and never recovers.**
A window dragged narrow and wide again, or a phone rotated, leaves the
fold frozen at the answer it gave in the other layout: on scene 32880 that
is all 138 chips in a 666px scrollport, 1,724px of pane overflow, and the
performer credit row 1,703px below the panel's bottom edge, with no
stimulus able to correct it. That is the exact failure round-1 F2 was
raised for, reachable by a route the fix lane did not test, and it is
silent.

**What would embarrass the author first is the active tab at phone
width.** The 44px floor was reached with `min-height` on an element the
theme pins to `display: block !important`, so the bundle's
`align-items: center` lost the cascade and the whole 15px of new height
landed below the word: the accent plate and its 14px glow hang 21px under
"Details", the label's ink sits 7.0px above the plate centre, and the
glyphs touch the plate rim on both sides. Every phone user sees it on
every scene, and it is the one control in the panel that is always
tinted.

---

## 2. Re-verification of round 1

Round-1 review: `docs/briefs/owned-scene/REVIEW.md`. Fix lane:
`docs/briefs/scene-fixes/BUILD_LOG.md`. Measured by the review's own
steps and scenes.

| Round 1 | Status | What I measured |
|---|---|---|
| **F1** Show cards overlaps and clips | **Closed** | 103836 at 1600: grid `158.75px 158.75px`, gap 10.5px, cards at x 41.4 and x 212.8, right edge 371.5 against a panel right of 405, overlap **-8.4px** (a gap, not an overlap). 32880 (3 performers): three 158.8x238.3 cards, no overlap, nothing past the panel edge. No document overflow at 1600, 1440, 968, 807, 600 or 390. See N4 for the axis this fix did not cover. |
| **F2** the tag fold is never re-measured | **Closed on all three round-1 stimuli; re-opened on a fourth, see N1** | 103836 at 1600, chips / pane overflow / credit-row bottom against a panel bottom of 979.8: at rest 21 / 0 / 946.5; tier chip opens the stars **4 / 0 / 952.1**; closed again 21 / 0 / 946.5; "More" on the description **15 / 0 / 933.3**; "Less" 21 / 0 / 946.5; panel forced to 300px **14 / 0 / 933.3**; released 21 / 0 / 946.5. Every stimulus refolds and every one corrects back. Matches the fix lane's table to within 0.4px. |
| **F3** the 44px touch floor is missed | **Closed on the vertical axis; the horizontal axis was never measured, see N3; the technique broke the tab label, see N2** | 103836 at 390 dark: 47 of 47 controls have a vertical hit band of 43.75 or more, measured at quarter-pixel steps by asking the document what is at each point. 47 of 47 at 390 light. 162 of 162 on 32880 at 390. At 600 the single miss is the bottom dock covering the last control, which is pre-existing on both panels (section 3). |
| **F4** Scene metadata needs a navigation | **Closed** | 103836 at 1600, driving what refract.js:5400 does (toggle `body.refract-hide-scene-meta`): record `38.5, 797, 328, 32.2` before, **absent 500ms after hiding**, back at the same box 700ms after showing, no navigation at any point. The fold re-budgets with it, 21 chips and "3 more" to 23 chips and "1 more" and back. |
| **F5** the pinned credit row opens a dead band | **Closed** | 17783: record ends 384.2, credit slot starts **398.2** (a 14px gap, not 445px). 17189: the invitation renders at the top of the pane and the empty credit slot sits directly under the record at y 387.2, not pinned to the foot. The invitation reads "This scene has no description, tags or performers yet." with an "Edit" action, and it correctly does NOT appear on a scene sparse on only two of the three axes (2149 has a performer, 10050 has a description, neither shows it). |
| **F6** the disclosures have no hover state | **Closed** | Real pointer on the tag disclosure, 103836 at 1600 dark: hovered `color rgb(233,213,255)`, `background rgba(168,85,247,0.12)`, `box-shadow rgba(168,85,247,0.28) 0 0 0 1px inset`; the two unhovered disclosures on the same page rest at `rgb(192,132,252)`, transparent, none. Box identical at `32.5, 764.2, 48.6, 20.8`. Only the hovered one responds. |
| **F7** "Tags 1" and three verb pairs | **Closed, with a residue, see N6** | 17783 reads "Tag 1" and "Performer 1". One pair across the pane: "More" / "Less", with the tag disclosure keeping its figure ("3 more" / "Less"). |
| **F8** the marker See All loses the title | **Closed** | 63572: `h3.scene-header.refract-sp-hook` renders at `38.5, 118, 1, 1`, `aria-hidden="true"`, `position: absolute`, `clip-path: inset(50%)`. The See All href now carries `"label":"SweetBettyParlour.20.04.12 - This is Spooky Scat Wife Betty.mp4"`, byte-identical to the patched panel's. `SCENE_ROUTE_MAP.md` section 5a records it. |
| **F9** Merge's first click looks like it did nothing | **Closed, with a residue, see N5** | 103836, one click on the owned menu's "Merge...": Stash's modal is open **265ms** later with 2 inputs and Cancel / Next, and the page is handed back. |
| **F10** two menu strings diverge | **Closed** | The owned menu renders `Rescan`, `Generate…` (U+2026), `Generate thumbnail from current`, `Generate default thumbnail`, `Submit to Stash-Box`, `Merge...`, `Delete`, character for character with Stash's own on the same server. |

**Tally: 10 of 10 closed as written. Two carry a residue I have raised
separately (N5, N6). F2 re-opens on a stimulus round 1 did not have
(N1) and F3's technique introduced N2 and left N3 unmeasured.**

---

## 3. New findings, ranked by how often a user would hit them

### N1. The tag fold freezes for good once the viewport crosses the stacking breakpoint

**Steps.** Load scene 103836 at 390x844 (the panel stacks below the
player). Resize the window to 1600x1000 inside the same session. Dark.
Reproduced on 32880. Both directions tested, plus a same-mode control.

**What happened.** At 390 the fold correctly shows all 24 chips with no
tag disclosure, because the pane is not a bounded scrolling box there
(`clientHeight` and `scrollHeight` are both 905, the page scrolls). After
the resize the pane is `328 x 666` with `overflow-y: auto`, exactly what a
cold 1600 load gives, and the fold still holds 24 chips:

| | after the live resize to 1600 | cold load at 1600 |
|---|---|---|
| chips | 24, no tag disclosure | 21, "3 more" |
| pane overflow | **31px** | 0 |
| credit-row bottom | **989.9**, against a panel bottom of 979.8 | 946.5 |

It does not recover. Every stimulus the fix lane proved working was tried
afterwards on the same document, and none of them re-takes the answer:

| stimulus, after the resize | chips | pane overflow | credit-row bottom |
|---|---|---|---|
| panel forced to 300px | 24 | 180 | 1138.5 |
| released | 24 | 31 | 989.9 |
| "More" on the description | 24 | 111 | 1069.7 |
| "Less" again | 24 | 31 | 989.9 |

On 32880 (138 tags) the same route gives **138 chips, 1,724px of pane
overflow and a credit-row bottom of 2,682.7 against a panel bottom of
979.8**, where a cold 1600 load gives 25 chips, "113 more" and zero
overflow. The pane scrolls, so nothing is unreachable, but the panel's
own budget is gone and nothing says so.

The reverse direction (cold 1600, resize to 390) is benign but confirms
the same freeze: 21 chips and "3 more" are held where a cold 390 load
gives 24 and no disclosure, and none of the three stimuli move it.

**It is the breakpoint, not resizing.** A same-mode resize is fine: cold
1600 resized to 1300 keeps the panel geometry unchanged, and forcing the
panel to 300px afterwards still refolds to 14 chips. So the observer
survives a viewport resize and dies when the panel moves between the
side-by-side column and the stacked layout.

**What should happen.** The fold re-takes its answer, as it does for the
tier chip, the description, the metadata switch and a scripted panel
width. The fix lane's own diagnosis names the mechanism: `scrollPortOf(row)`
is null when the pane is not a bounded scrolling box, and the stacked
layout is exactly that case for the whole of its life, so the observer is
either never attached or attached to a node that stops being the port.
The re-arm has to survive the pane becoming and un-becoming a scroller.

**Rule.** P7, 6.4 ("the budget comes from the layout"), P6. **Fix: build.**

### N2. The active tab's label sits 7px above its own plate at every width below 820

**Steps.** 103836 at 390x844, 600x900 and 807x900, dark and light. Read
the active tab's box, its text range and its rendered ink.

**What happened.** `.nav-link` computes `min-height: 44px` with
`display: block` and `padding: 6px 2px 4px`, so the text's line box sits
at the top and the extra 15px of height is all below it:

| width | link box | text box | text centre vs box centre |
|---|---|---|---|
| 1600 | 56.6 x 28.8 | 35.5 x 14 | **+0.60** |
| 390 | 41.5 x 44 | 35.5 x 14 | **-7.00** |
| 600 | 41.5 x 44 | 35.5 x 14 | -7.00 |
| 807 | 41.5 x 44 | 35.5 x 14 | -7.00 |

Confirmed off the rendered pixels at 390: the active tab's plate spans
y 390 to 434, its ink spans rows 401 to 408, ink centre 404.5, **7.5px
above the plate centre**. The plate carries the accent tint and a 14px
accent glow, so 21px of lit, empty plate hangs under the word. The link
box is text plus 6px, so the glyphs sit 3px from the rim on each side and
read as clipped.

**Diagnosis, so the fix lane does not re-derive it.** The bundle writes
the right rule. Inside `@media (max-width: 820px)`,
`pages-scene/dist/refract-scene.css` has

    .refract-sp .nav-tabs .nav-link { align-items: center; display: flex;
        justify-content: center; min-height: 44px; }

and `css/07_scene_details.css` has

    body.stash-liquid-glass :is(.scene-tabs, .image-tabs) .nav-tabs .nav-link {
        display: block !important; padding: 6px 2px 4px !important; }

`min-height` won because nothing competes for it; `display` and
`align-items` lost to the `!important`, so the centring never happened
and the box grew downward only. The theme's own comment beside that
padding explains that 6px over 4px is deliberate optical cap-centring for
a 28.8px tab, which is correct at desktop and precisely wrong once the
box is 44px.

**What should happen.** The label is centred in the plate it is given.
This is 10.3's cascade clause and 6.7's "audit a row by scanning the
rendered ink against the pill it sits in": the measured hit band passed
because the box grew, and the box growing is not the same as the target
being right.

**Rule.** 10.3 ("the computed style matches the intent, not just that the
rule shipped"), 6.7, 6.23. **Fix: build** (one declaration, plus a
padding that matches the taller box).

### N3. The 44px floor was measured on one axis; seventeen controls are under it on the other

**Steps.** 103836 at 390x844, dark. The same quarter-pixel hit-band scan
the fix lane used, run left and right as well as up and down.

**What happened.** All 47 controls clear 43.5px vertically. Seventeen do
not clear it horizontally:

| control | box | vertical band | horizontal band |
|---|---|---|---|
| favourite, organised, operations kebab, multiview | 22 x 22 | 44.75 | **22.75** |
| the two count values | 20.5 x 26 | 44.75 | **21.25** |
| Play Count icon | 28 x 26 | 44.75 | **28.75** |
| O Count icon | 31.5 x 26 | 44.75 | **32.25** |
| tab links Details / Filters / Edit | 41.5 to 26.7 wide | 44.5 | **42 / 39 / 27.75** |
| the three disclosures | 38.8 x 44 | 44.5 | **39.75** |
| studio eyebrow | 37.9 x 44.7 | 45.5 | **38.75** |
| the shortest tag, "69" | 29.2 x 20.7 | 44 | **30.25** |

The strip buttons are 22px wide with roughly 8px between them, so they
pass WCAG 2.5.8's spacing exception and fail a plain 44px floor. The two
faces measure 31px horizontally against a 40px box, but that one is
correct: the avatars deliberately overlap by 9px and the hit follows what
is painted on top.

**What should happen.** The build log's phase 4 claim, "every control this
panel owns takes a 44px floor in pixels", is true of height and not of
width, and the table that supports it reports only the vertical band. The
decision to make is which of these are real thumb targets: the six
22-to-32px strip buttons are the ones that matter, and widening them is a
visible change to the strip, which is why this is a design call before it
is a build one.

**Rule.** the review template's 44px floor; 10.3 "survives at the stacked
or narrow width". **Fix: design first, then build.**

### N4. "Show cards" has no height budget, and grows a row per two performers

**Steps.** Scene 186179 (7 performers, 28 tags), Details tab, 1600x1000,
dark, click "More" in the credit row. Also 32880 (3) and 103836 (2).

**What happened.** The grid is two 158.75px columns, so seven cards make
four rows of 238.3px. The tag fold folds all the way to its documented
floor of eight chips and still cannot pay for it:

| scene | performers | chips after | pane overflow | credit-row bottom (panel bottom 979.8) |
|---|---|---|---|---|
| 103836 | 2 | 6 | 0 | 933.3 |
| 32880 | 3 | 8 | **180** | **1138.8** |
| 186179 | 7 | 8 | **763** | **1722.3** |

**What should happen.** The theme's panel, which this replaces, expands
the same seven performers into a single horizontal row of 280x419 cards
that scrolls sideways: 320px of pane overflow and its last details child
still at 933.3, at any performer count. So the owned panel's expanded
state is a regression on the axis of "what happens when there are many",
and it is the only part of the pane whose height is a function of the
data with no budget over it. 6.4's rule about free user input setting a
panel's height applies to an unbounded list of cards as much as to
unbounded text: give the expansion a budget (a row cap with its own
disclosure, or the sideways scroll the theme already uses).

**Frequency.** 2,065 scenes here have two or more performers and are
fine; 211 have three or more and are not.

**Rule.** 6.4, P7. **Fix: design.**

### N5. Cancelling Merge leaves the user on Stash's panel with no way back

**Steps.** 103836, operations menu, "Merge...", then Cancel in the dialog
that opens. 1600x1000, dark.

**What happened.** The hand-over is correct and the dialog opens on the
first click (F9 closed). Cancelling closes the dialog and leaves
`body.refract-owned-scene` off, `.scene-tabs.refract-sp` gone, the
marquee gone and Stash's own detail panel rendered, on the same scene,
with the Details tab still active. Measured again 5.5 seconds later:
unchanged. The only way back to the panel the user chose is to navigate
away and return.

**What should happen.** Edit is a mode the user asked to enter, so ending
on the next navigation is defensible there and is documented. Merge is a
dialog the user declined; the page underneath it should be the page they
were on. The ledger already carries the shape of the answer for the
performer page's More actions door: take the `useHandBack` signal
(`pages-tag/src/useHandBack.ts`, written to be copied verbatim) so the
panel returns when Stash's own surface goes away.

**Rule.** P6, 6.14. **Fix: build.**

### N6. Three buttons whose only accessible name is "More"

**Steps.** 103836, Details tab. Read the attributes on every
`.refract-sp-more`.

**What happened.** The three disclosures carry `aria-expanded` correctly
and nothing else: `aria-label` null, `aria-controls` null, `title` null,
and their text is "More", "3 more", "More". The section headings above
them are `h2.refract-sp-label` reading "Tags 24" and "Performers 2", but
they carry no `id` and none of the four sections carries
`aria-labelledby` or a `role`, so nothing associates a button with the
region it opens. To anything reading the page linearly the pane offers
three identically named buttons.

This is the residue of F7 rather than a fault in it: round 1 asked for one
vocabulary and one vocabulary is right, but the words that used to
disambiguate ("Read more", "Show cards") were doing that work as a side
effect, and nothing replaced it. Sighted users have position; that is the
whole of the signposting now.

**What should happen.** Either `aria-label` on each button naming what it
opens, or an `id` on each section heading with `aria-controls` /
`aria-labelledby` wiring the region to the control. One line each.

**Rule.** 6.21 ("the vocabulary of an interface is the signposting"), P6.
**Fix: build.**

### N7. The studio eyebrow's ink is 2.15px off its box centre at 390

**Steps.** 103836 at 390 and 1600, dark. Read the eyebrow's box against
its text range.

**What happened.** Below 820 the eyebrow takes `padding: 18px 0px 12px`
to reach a 44.7px box, which puts its text centre at **+2.15** from the
box centre; at 1600 the same element measures -0.85. 6.7 names +0.50 as
this panel's house value and says anything else is the thing to fix. It
is small and it is at the top of the panel where there is nothing to
align against, which is why it is last.

**Rule.** 6.7. **Fix: build** (2px of the top padding moves to the
bottom).

---

## 4. Pre-existing, measured identical on the theme's panel

Recorded so the fix lane does not chase them into this bundle, and so the
next reviewer does not re-find them.

- **The specification line is still under its floor, in both modes.**
  From rendered pixels on 103836 at 1600: light 3.35:1, dark 4.04:1. It
  is the sole carrier of the date, frame rate and resolution, so 3.9 puts
  it on 4.5:1. Round 1 attributed it to `07`/`09` and the fix lane did not
  touch it; unchanged.
- **The round-1 "active tab 3.22:1 in light" does not reproduce.** I
  measure the active tab's label at **9.33:1** against its own tinted
  plate and 11.36:1 against the panel ground. Every other light-mode
  number in round 1 reproduces within 0.2 (title 16.20, studio eyebrow
  6.96, description 6.24, disclosure 11.36, tag chip 12.09, record label
  7.00, performer names 11.73), so the method agrees and this one row does
  not. Worth someone re-reading before it is carried forward as fact.
- **The section label and count clear 3:1 by a hair and no more**: both
  are `rgba(0,0,0,0.42)` on white, 3.03:1 nominal, and the count's core
  ink at 10.08px/600 renders no darker than 174 grey, which measures 2.20
  from pixels. The nominal value is the honest one; the rendering is the
  warning.
- **The operations menu still does not close cleanly on Escape.** Escape
  hides the theme's `st-op-menu-overlay` and leaves Bootstrap's
  `.dropdown-menu.show` with `aria-expanded="true"`, so the next kebab
  click closes Bootstrap's state and shows nothing. Identical with the
  flag off. (Measured with a synthetic keydown, which reaches a JS
  listener; the default-action caveat does not apply here.)
- **The strip's tab order does not follow its visual order.** Tab visits
  x 39, 120, 215, 247, 289, 324, then jumps back to 148, forward to 355
  and back to 176. The strip is reordered by CSS `order` in `07`, and the
  sequence is byte-identical with the flag off.
- **The bottom dock covers the foot of the panel at 600 and 807.**
  `body` takes `padding-bottom: 48.75px` at 390 and **0px** at 600 and
  807, while the dock is `position: fixed` at z 110 spanning y 823 to 872.
  Scrolled to the document end at 600, the panel's last control (the
  credit disclosure, y 817.8 to 861.8) is behind the dock for 38.8px of
  its height and escapes only because the dock is inset to x 44 and the
  button ends at x 44.8. At 807 it is 20 per cent covered. The theme's
  panel is worse at both widths (a performer avatar 81 per cent covered at
  600). 10.3 asks for coexistence with the dock; the missing piece is the
  bottom inset at 600 and 807.
- **In light mode the strip reads as three button families.** The
  favourite and the organised button gain dashed rings, and the eye, drop,
  multiview and kebab glyphs go accent purple while the tier chip loses
  its accent ring. In dark none of that happens. Pixel-identical with the
  flag off, so it belongs to `07`/`09`.
- **Expanding a long description overflows the pane on both panels.**
  106363 (1,783 characters) clamps to four lines at rest and expands to
  758.2px: owned 461px of pane overflow, patched 435px. Not a regression,
  and the tag fold does drop to its floor trying to pay for it.
- **The console tally is the same on both panels.** Five round trips to a
  performer page and back: 22 uncaught and 1 console error on the owned
  panel and 22 and 1 on the theme's. The classes are the two
  `stashUserscriptLibrary` `findScene.performers is not iterable` per
  scene route, one `Cannot read properties of null (reading
  'querySelector')` from Stash's own `ScenePlayer` chunk, one `Script
  error.`, and the guard's own swallowed `configurePlugin` reply.
- **The markers wall is no longer empty.** Round 1 recorded it rendering
  empty on 63572; it now renders all four markers, on both panels, with
  identical boxes and an identical 4,260-character panel. Either the
  earlier reading was taken before the settle or the data changed; either
  way there is nothing to fix.

---

## 5. What passed

Verified this round, so the fix lane need not re-check.

- **Determinism.** Three cold loads of 103836 at 1600: 21 chips, "3 more",
  panel `20, 89.8, 385, 890`, pane `38.5, 295, 338, 666.2`, credit bottom
  946.5, zero overflow, every time.
- **No leaks.** Five round trips to a performer page and back: one panel,
  one marquee, three disclosures, one `h3` hook, 21 chips and 468 nodes
  under `.scene-tabs` every round; the document grows 2 nodes a round,
  which is Stash's and matches the theme's panel exactly.
- **Widths.** 1600, 1440, 968, 807, 600, 390 in dark: panel, strip and tab
  strip match the fix lane's table (the tab strip reads 51.6 where the log
  says 52). Zero document overflow and zero pane overflow at every width.
- **The switch flips mid-session.** Four flips across four navigations with
  no reload: owned, theme's, owned, theme's, owned, and 470 nodes every
  time it returns.
- **Every owned switch plus both WebGL grids at once.** Scene, performer,
  tag, studio, group, front, WebGL scene and entity grids all seeded "1",
  then scene, performer, scene, scene grid, scene, tag, scene, front,
  scene: 468 nodes and 21 chips on 103836 both visits, 490 and 25 on
  32880, 362 and 1 on 17783, one marquee each, no new error class.
- **The panel's contract** (`SCENE_ROUTE_MAP.md` section 6) holds live:
  `.scene-tabs` root, `.scene-toolbar`, two `.count-button` groups with
  `.count-icon` and `.count-value` and the `Play Count` / `O Count`
  titles, `.organized-button`, `#operation-menu` inside `div.dropdown`,
  `.rating-stars`, `.nav-tabs` with six `.nav-link`, `.tab-content` with
  five `.tab-pane`, `.scene-divider`, `.st-tier-chip` with `.st-tier-name`,
  `.st-tier-value`, `data-tier` and `data-rated` (reading `perfect` / `1`
  on 17783 with the title "Rated 5 of 5, perfect. Click to change."),
  `h3.scene-header` and `body.refract-owned-scene`. The rating group holds
  exactly three DOM children, `div.rating-stars` plus Advanced Rating's two
  injected buttons, which is the invariant that keeps them alive.
- **Collapse.** The divider toggles `.scene-tabs.collapsed` and
  `.scene-player-container.expanded` together; the player goes 1155 to
  1552 and back, the panel 385 to 0 and back.
- **The Gallery tab**, which round 1 could not exercise. Scene 146005:
  the tab set is Details, Markers, Gallery, Filters, File Info, History,
  Edit on the owned panel and character-identical on the theme's, and the
  Gallery pane renders 32 nodes carrying the gallery's title and count.
- **The Queue tab.** `?qs=103836&qs=17783&qs=32880` adds Queue in second
  position and the pane renders; without the parameter it is absent.
- **Keyboard, with real key events through `Input.dispatchKeyEvent`.**
  `r` then `3` fires `SceneUpdate {id: "103836", rating100: 60}`,
  byte-identical to the same keys on the theme's panel (both swallowed).
  `e` hands the page to Stash's edit panel with 31 inputs and the Edit tab
  active, again identical with the flag off. `k` reaches Markers. A real
  ArrowRight then Enter on a focused tab moves the active tab from Details
  to Markers, which closes round 1's "Enter reports as inert here".
- **Focus.** 45 of 45 controls inside `.scene-tabs` at 1600 take focus and
  every one of them shows the house ring, `outline: solid 2px rgb(192,
  132, 252)`, under focus emulation with a real Tab press.
- **Type.** Seven size and weight pairs across the marquee, strip, tab
  strip and Details pane: 10.08/500, 10.08/600, 10.08/700, 11.20/500,
  11.20/600, 12.88/400, 21.00/700. 3.5 rule 2 asks for six or seven.
- **Light mode**, from rendered pixels on 103836 at 1600: title 16.20,
  tag chip label 12.09, performer name 11.73, disclosure 11.36, director
  9.59, record label 7.00, studio eyebrow 6.96, count value 6.71,
  description 6.24, record value 6.19, tier chip 4.70, tag count 3.78.
  No white on white anywhere.
- **Lite mode.** Panel goes `rgba(20,20,24,0.96)` with
  `backdrop-filter: none`, geometry unchanged to the pixel, 21 chips, zero
  overflow. No low-alpha surface left over an unpinned ground.
- **Reduced motion** (`Emulation.setEmulatedMedia`): the face's transform
  transition and the disclosure's transition both go to `none`.
  **Reduced transparency**: the panel goes `rgba(36,36,40,0.97)` and the
  face rim from 0.14 to 0.22, as `responsive.css` intends.
- **The invitation's condition is right.** It appears only when
  description, tags and performers are all absent: 17189 shows it, 2149
  (one performer, no tags, no description) does not, 10050 (a description
  only) does not. So the copy never claims something that is present.
- **The sparse marquee degrades.** 17189 has no title, studio, date or
  rating: the eyebrow is absent, the file name carries the title, and the
  specification line drops to "23.98 fps 1080p" with no orphan separator.

---

## 6. What I could not exercise, and why

- **The Groups tab.** `findGroups` still returns one group with
  `scene_count 0`, and `SceneFilterType` on v0.31.1 exposes no
  `group_count` to search by, so no scene on this instance has a group.
  Unchanged from round 1. The Galleries path IS now verified (146005).
- **Mutations landing.** Every rating, counter, organised, marker,
  generate, scan, delete and merge write was swallowed by the guard, so
  optimistic and post-mutation rendering is unobserved. Each control was
  confirmed to fire by the swallow count and the recorded body.
- **The Delete dialog.** Not opened, to keep this session off a
  destructive path even with the guard up. The menu item's string is
  verified against Stash's.
- **Accents other than purple.** The instance is configured to purple and
  the accent is a server-side preference; the eight-accent sweep in 10.3
  was not run.
- **A real touch device.** Every hit-band number is `elementFromPoint` at
  a quarter-pixel grid, which is the honest proxy and not a thumb.
- **The 807 and 600 tab strip in light.** N2 is a computed-style and
  rendered-ink fact measured in dark at 390, 600 and 807 and confirmed in
  light at 390 only; the rule that causes it carries no mode scope.

---

## 7. Ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that name this surface,
re-checked:

- **Rig additions from the reviewers.** Still true and now longer.
  `tools/measure/probe.js` has `PROBE_KEYS` and `PROBE_KEYBOARD` and none
  of `PROBE_HOVER`, `PROBE_MEDIA`, `PROBE_RESIZE`, `PROBE_CLICK` or
  `PROBE_KEYS_AFTER`, so this lane rebuilt all five. `PROBE_RESIZE` is the
  one that earns its place first: the shared probe sets device metrics
  once, so no lane has ever exercised a live resize, and N1 has been sitting
  behind that for two rounds.
- **`refract.pcHideRating` still read in refract.js.** Still true, three
  occurrences.
- **Environment notes.** Both confirmed on every run:
  `stashUserscriptLibrary7dJx1qPFork` throws
  `findScene.performers is not iterable` twice on every scene route with
  the switch on and off, and `stash-tv` writes `ConfigurePlugin` app-state
  on every load, which is the "swallowed: 1".

Worth adding to the ledger rather than to a fix:

- **`07_scene_details.css` pins `.nav-tabs .nav-link` to
  `display: block !important` with `padding: 6px 2px 4px !important`.**
  Any owned page that wants to change a tab's box model has to say
  `!important` or lose silently, which is what happened in N2.
  `SCENE_ROUTE_MAP.md` section 6 lists the class names the panel keeps;
  this is the matching note about what the theme does to one of them.
- **The bottom dock has no bottom inset at 600 and 807** (`body`
  `padding-bottom` is 48.75px at 390 and 0px at both of those), so the
  last 49px of any page is behind it. Both panels, every route presumably.
- **The strip's tab order does not follow its visual order**, on both
  panels, from `order` in `07`.
