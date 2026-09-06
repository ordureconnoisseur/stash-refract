# Owned scene panel: review

Reviewed 2026-09-06 against the deployed 1.25.0 candidate
(`C:\Users\ethork\.stash\plugins\refract\`, build fingerprint
`af8f76128f0d`, `DEPLOYED_FROM.txt` line `4cfc936 entity-pages
(overseer, v1.25.0 FINAL CANDIDATE)`), served through the auth proxy on
:9998. Stash v0.31.1 / 4de2351e. Lane `review-scene`, probe port 9237,
private copies of `probe.js` and `stamped.sh`. Every run carried the
write guard, the error capture and the console capture, and seeded
`refract.ownScenePage` explicitly in a prescript.

Scenes used: 103836 (24 tags, 2 performers, a description), 32880 (138
tags, 3 performers, no description), 17783 (1 tag, 1 performer, rated,
play 2 / O 3), 17189 (no title, studio, date, rating, tags, performers or
description; 14,509 scenes here match that filter), 63572 (4 markers),
419 (2 files, play count 13).

Nothing in the repo was changed except this file. The server's
`{ configuration { ui } }` holds no `refract.own*` or `refract.webgl*`
key at the end of the review.

**One thing was written and was put back.** The shared `pre-guard.js`
regex covers `sceneUpdate` and the settings mutations but not
`sceneAddO` / `sceneAddPlay`, so the first two counter clicks landed:
scene 103836 went from 0/0 to 2/2 with two play and two O history rows.
Restored with `sceneResetO` and `sceneResetPlayCount`; verified back at
`o_counter 0, play_count 0, play_history [], o_history []`, which is what
the database held before this review. Every run after that used a widened
guard that also swallows the increment, reset, delete, merge, marker,
metadata and screenshot mutations, and the guard was verified blocking: a
counter click leaves the value unchanged and raises the swallow count.
**The shared guard should be widened before the next lane exercises a
counter.**

---

## 1. Verdict

**Safe to offer as a preview, with one reservation: two of the panel's
own one-click disclosures are visibly broken on ordinary scenes, and both
are things a curious user will hit in the first minute.** The
architecture is sound and the stability is better than the surface it
replaces: five cold loads and five navigations away and back produce
identical geometry and node counts, the player is untouched to the pixel
across all 23 controls, the panel introduces no console error, and every
owned-page switch plus both WebGL grids can be on at once without the
panel noticing.

**What would embarrass the author first is "Show cards".** On any scene
with two or more performers it renders 280px performer cards into 160.5px
grid tracks, so the cards overlap each other and are clipped by the panel
edge; the patched panel it replaces sizes the same cards to 157px and
fits two per row cleanly. Second is the tag fold: it is measured once and
never re-measured, so opening the star rating from the tier chip (the
panel's most prominent control) pushes the record, the performers and the
"Show cards" button 236px below the panel's bottom edge with no visible
affordance, while the patched panel refolds 24 chips to 6 and keeps
everything inside.

---

## 2. Findings, ranked by how often a user would hit them

### F1. "Show cards" renders overlapping, clipped performer cards

**Steps.** Any scene with two or more performers, Details tab, click
"Show cards" in the credit row. Measured on 32880 (3 performers) and
reproducible on 103836 (2), 1600x1000, dark, and unchanged at 390.

**What happened.** `.refract-sp-cards` computes
`grid-template-columns: 160.5px 160.5px` (from
`repeat(auto-fill, minmax(170px, 1fr))` in a 328px column) but
`.performer-card` computes `width: 280px`. Card 1 occupies x 43.5 to
323.5 and card 2 starts at x 211, so they overlap by 112px, and card 2
runs to x 491 against a panel right edge of 405 and is clipped. The
screenshot shows the second performer as a sliver behind the first, name
banner and stat pills half covered.

**What should happen.** Two cards side by side inside the column, or one
per row. The patched panel does exactly that: its expanded cards measure
157px and land at x 40.5 and x 207.5 with zero overlap.

**Not the playing-card layout.** Removing `refract-perf-layout-card` from
the body leaves the card at 280px, so the mismatch is between the
bundle's grid and the theme's general `.performer-card` width, not
between the grid and one card style.

**Rule.** 6.1 (a card in a grid never scrolls internally, and by
extension never overlaps its neighbour); 10.3 "the computed style matches
the intent". **Fix: build** (size the track to the card, or the card to
the track, in `.refract-sp-cards`).

### F2. The tag fold is never re-measured, so the panel overflows

**Steps.** 103836, 1600x1000, dark, Details tab. Click the tier chip to
open the rating.

**What happened.** The rating disclosure inserts the star row and
Advanced Rating's criteria panel above the tab strip, shrinking the
scrollport from 666px to 397px. The tag row stays at 21 chips and "3
more". The pane overflows by 282px; the record, the "Performers" label,
the names run and "Show cards" all sit below the panel, the credit row's
bottom at y 1215.6 against a panel bottom of 979.8, 236px out of sight.
The same happens on "Read more" (93px of overflow, credit row 47px below
the edge) and on a width change (panel forced to 300px: 162px of
overflow).

**What should happen.** The patched panel, same scene, same click,
refolds 24 chips to 6 with "+18 more", ends with zero overflow and keeps
its performer row at y 933.3, inside the panel. The build log states "the
answer is re-taken when the pane resizes"; measured, it is not re-taken
for any of the three stimuli above.

**Diagnosis, so the fix lane does not re-derive it.** The port is
observable: an identical `ResizeObserver` attached to the same
`.tab-content` from the probe fires twice on the stars and once on the
width change, while the component's chip count never moves through 25
polls over 5 seconds. So the platform is fine and the defect is in
`TagRow`'s own observer or in the re-measure it triggers.

**Rule.** P7, 6.4 ("the budget comes from the layout"), P6 (the content
is reachable by scrolling but nothing says it is there). **Fix: build.**

### F3. The 44px touch floor is missed by almost every target on a phone

**Steps.** 103836 at 390x844 and 600x900, dark. Measure the rendered
height of every focusable element inside `.scene-tabs`.

**What happened.** 45 of 47 controls are under 43.5px. The panel's own:
tag links 20.7px (the anchor inside a 34.7px chip, so the touch padding
added at 820 sits around the target rather than in it), performer name
links 15px, the director link 13px, the studio eyebrow 14.7px, the tier
chip 24px, the counters and organised 22 to 26px, the tab links 28.8px.
Only the three `.refract-sp-more` disclosures (44px, correct) and the
faces (40px) are close.

The patched panel is not good here either, but it is better on the one
element that matters most: its tag chips measure 24px against the owned
panel's 20.7px anchor.

**What should happen.** The build log's phase 4 says "at 820 and below
every control this panel owns takes a 44px floor in pixels". The sheet
actually applies the floor only to `.refract-sp-more`, gives the face
40px and adds `padding: 5px 10px` to the chip WRAPPER, which is not the
hit target. Either the claim or the sheet is wrong; the sheet is what
ships.

**Rule.** the review template's 44px floor; 10.3 "survives at the stacked
or narrow width". **Fix: design first** (decide which of these are real
targets on a phone), **then build**.

### F4. "Scene metadata" does not take effect until the next navigation

**Steps.** Settings > Interface > Refract, turn "Scene metadata" off (or,
as measured, set `refract.hideSceneMeta` to "1" and add
`body.refract-hide-scene-meta`, which is exactly what refract.js:5460
does). Stay on the scene.

**What happened.** The owned record stays drawn at 38.5, 797.4, 328, 32.2
indefinitely. It disappears only after leaving the scene route and coming
back. On the patched panel the same toggle applies at once, because the
theme's control is a body class over a CSS rule.

**Why.** `DetailsPanel`'s `MetaStrip` reads the value at mount and
listens for a `refract:settings` document event. `refract.js` never
dispatches that event; grepping the deployed build for `refract:settings`
returns nothing. The build log's own comment anticipates this ("on a
refract.js that does not, the value is simply read at mount"), so the
behaviour is known, but the switch is shared with the patched panel and
now behaves differently depending on which panel you are looking at.

**Rule.** P6 and the settings contract. **Fix: build** (observe the body
class, or dispatch the event from refract.js in the same commit).

### F5. The pinned credit row opens a dead band in the middle of the pane

**Steps.** 17783 (1 tag, 1 performer) or 17189 (nothing at all),
1600x1000, dark, Details tab.

**What happened.** On 17783 the record ends at y 384.8 and the credit
slot starts at y 830: 445px of empty panel between two islands of
content, with no rule, ground or label to say the lower one is a foot.
On 17189 the Details tab is two date lines in a 631px pane and an empty
`div.refract-sp-credit-slot` of height 0 pinned at the bottom, so 616px
of void with nothing offered.

The patched panel on 17783 runs its content together and leaves the empty
space in one contiguous run at the bottom, which reads as "that is all
there is" rather than as a layout fault.

**What should happen.** 6.22 rule 3: an empty screen is an invitation to
act, saying what would fill it and offering the action. Neither the
sparse Details tab nor the mid-pane band does either. The pin itself is a
defensible decision (the build log explains it, and on 103836 and 32880
it earns its keep), but it needs either a foot treatment that reads as
one, or to be dropped when the content above does not reach it.

**Frequency.** `findScenes(title IS_NULL, performer_count 0, tag_count
0)` matches 14,509 scenes on this instance, and any scene with a short
tag list and no description shows the band.

**Rule.** 6.22 rules 1 and 3; P7 in spirit. **Fix: design.**

### F6. The three disclosures have no hover state

**Steps.** Real pointer move (CDP `Input.dispatchMouseEvent`) onto "Read
more", "N more" or "Show cards", 1600x1000, dark.

**What happened.** Hovered and unhovered are identical on every property:
`color rgb(192, 132, 252)`, `text-decoration-line none`, `background
rgba(0,0,0,0)`, `opacity 1`, no border. `cursor: pointer` is the only
signal. Every other control in the panel does respond: the tag chip fills
to accent-tint with an accent-glow rim, the face lifts 2px and warms its
rim, the tier chip swaps its accent tint for a white one.

**Rule.** 6.5 and 6.7 (a control that mutates must look like one), and
the panel's own internal consistency. **Fix: design plus a one-rule
build.**

### F7. "Tags 1" does not singularise, and one pane uses three verb pairs

**Steps.** 17783, Details tab.

**What happened.** The tag section header reads "TAGS 1" for a single
tag. The credit row on the same pane reads "PERFORMER 1", and the Group
and Gallery tab labels singularise too (both forms are in the bundle's
strings). Stash's own header reads "TAG" there. `TagRow` hardcodes the
plural.

Separately, one 328px pane offers "Read more" / "Read less", "3 more" /
"Show fewer", and "Show cards" / "Show faces": three vocabularies for the
same gesture, two of which change verb between states.

**Rule.** 6.21 ("an action keeps the same name through the whole flow";
"the vocabulary of an interface is the signposting"). **Fix: design (pick
one pair) plus build.**

### F8. The theme's marker "See All" link loses the scene title

**Steps.** 63572, Markers tab, read the "See All" href.

**What happened.** Owned: `..."label":"Scene 63572"...`. Patched:
`..."label":"SweetBettyParlour.20.04.12 - This is Spooky Scat Wife
Betty.mp4"...`. `injectMarkerSeeAllButton` (refract.js:7484) reads
`.scene-header-container h3.scene-header` for the filter-chip label; the
owned panel renders `h1.refract-sp-title` instead, so the injector falls
back to "Scene <id>". Filtering is by id, so nothing is lost but the
label on the destination page.

The route map's section 6 lists the class names the panel keeps as a
contract; `h3.scene-header` is not on it, and one of the theme's own
un-gated injectors depends on it. **Fix: build** (either keep the class
on the title or extend the injector's lookup, in one commit).

### F9. Merge's first click looks like it did nothing

**Steps.** 103836, operations menu, "Merge...".

**What happened, confirming the known item.** `SceneMergeModal` is not
registered on v0.31.1, so the panel hands the page back: the body class
drops, the marquee goes, Stash's panel renders, and **no dialog opens**.
The Details tab stays active. Clicking the kebab again on Stash's own
menu and choosing "Merge..." a second time opens the modal titled
"Merge", so the path works. It is not only "one click further": the first
click produces no dialog and only a silent change of panel appearance.

**Fix: design** (say so in the item, or reach for the loadable module, or
leave it documented as the known cost of a version without the patch
point).

### F10. Two menu strings diverge from Stash's

The owned operations menu renders "Generate..." (three periods) and
"Delete Scene"; Stash's own menu on the same server renders "Generate…"
(U+2026) and "Delete". **Fix: build**, one line each.

---

## 3. Pre-existing, measured identical on the patched panel

Recorded so the fix lane does not chase them into this bundle.

- **Light-mode contrast below floor on two rows the build log did not
  attribute.** The active tab measures 3.22:1 and the specification line
  3.35:1 from rendered pixels in light mode. Both measure exactly the
  same on the patched panel (3.22 and 3.35), so both belong to `07` and
  `09`. The specification line is the sole carrier of the date, frame
  rate and resolution, so 3.9 puts it on the 4.5:1 floor, not 3:1; dark
  is 4.04, also short. The section label and count sit at 3.05:1 in
  light, clearing the 3:1 secondary floor by 0.05.
- **The operations menu does not close cleanly on Escape.** Escape hides
  the theme's overlay card but leaves Bootstrap's dropdown open
  (`aria-expanded="true"`, `.dropdown-menu.show`), so the next kebab
  click closes Bootstrap's state and shows nothing, and a second click is
  needed to reopen. Measured identically with the flag off.
- **Console errors on every scene navigation**: two
  `data.data.findScene.performers is not iterable` from
  `stashUserscriptLibrary`, one `Cannot read properties of null (reading
  'querySelector')` from Stash's own `ScenePlayer` chunk, one `Script
  error.`. Three navigations produce exactly three of each on both
  panels. The owned panel introduces none.
- **The markers wall renders empty** on 63572 (4 markers) on both panels.
  Stash's `SceneMarkersPanel` is composed unchanged and behaves the same
  patched.
- **The patched panel's own tag toggle reads "+0 more"** on a scene where
  everything fits, and its performer row bottom lands 11px below its pane
  on 32880. Both are the surface this lane replaces.

---

## 4. What passed

Verified, so the fix lane need not re-check.

- **Geometry.** Panel, player, divider, title, strip, tab strip and pane
  match the patched panel within 0.1px at 1600, 1440, 968, 807, 600 and
  390. No horizontal overflow at any width in either mode.
- **Determinism.** Five cold loads of 103836: 21 chips, "3 more", 470
  nodes, identical boxes, every time. Three cold loads of 32880: 25
  chips, "113 more", 492 nodes, identical. The patched panel's old
  cold-versus-warm split is gone.
- **No leaks.** Five rounds of /scenes and back: one panel, one marquee,
  one "Read more" button, 468 nodes each round; the document grows 2
  nodes per round, which is Stash's. Browser back and forward both land
  correctly.
- **The switch flips mid-session.** Setting the key to "0" and navigating
  gives the patched panel; back to "1" gives the owned one, no reload.
- **Every owned switch plus both WebGL grids on at once.** Scene,
  performer, tag, studio, group, front, WebGL scene and entity grids all
  set to "1", then scene, performer, scene grid, scene, tag, scene,
  front, scene: the panel renders identically at every visit, one
  marquee, no new errors.
- **Every tab.** Details, Markers, Filters, File Info, History and Edit
  all render their pane; the tab set matches Stash's for each scene,
  Queue appears with `?qs=` and not without, and the File Info badge
  reads "2" on a two-file scene.
- **Edit hand-off and return.** Edit gives Stash's panel with 31 inputs;
  staying on the scene keeps it; a queue skip and any navigation to
  another scene bring the owned panel back, as documented.
- **Queue.** The Queue pane lists all three scenes with the Continue
  checkbox; the player's next and previous buttons navigate and the panel
  fully resets (title, tag count, description presence, chip count).
- **Keyboard.** `i`, `k`, `h`, `a` reach their tabs; `e` hands off to
  Edit; `q` with no queue is inert; `,` collapses and restores the panel
  and the player container together; `o` fires the increment (blocked by
  the guard); `r` then a digit fires the rating mutation, identically to
  the patched panel; arrow keys move the tab selection.
- **Counters.** Before the guard was widened, Play Count and O Count both
  incremented correctly (0 to 1 to 2) and the value re-rendered from
  Apollo. Restored afterwards.
- **Collapse.** The divider button toggles `.scene-tabs.collapsed` and
  `.scene-player-container.expanded` together and back; the player
  expands to 1552px and returns to 1155px.
- **Player untouched.** All 23 `.vjs-control-bar` children, the scrubber,
  the marker scrubber-wrapper and the fullscreen control are at identical
  boxes with the flag on and off.
- **Focus.** 56 of 56 interactive controls in the panel show a ring under
  focus emulation with a real Tab press. Focus is retained on the
  description and tag disclosures across a toggle; the credit disclosure
  replaces its node but focus stays on the replacement.
- **Type.** Seven size and weight pairs across the marquee, tab strip and
  Details pane, every one on the scale (10.08/600, 10.08/700, 10.08/500,
  11.2/600, 11.2/500, 12.88/400, 21/700). 3.5 rule 2 asks for six or
  seven.
- **Light mode.** No white on white anywhere; every token flips. Title
  16.39, studio eyebrow 6.89, description 6.14, disclosure 11.36, tag
  chip 12.09, record label 7.00, performer names 11.73, all from rendered
  pixels.
- **Lite mode.** Panel goes opaque, `backdrop-filter: none`, geometry
  unchanged, no overflow.
- **Reduced motion** (emulated media): the face's transform transition
  and the disclosure's transition go to `none`; colour transitions are
  kept, which is the right reading of the query.
  **Reduced transparency**: the face rim goes from 0.14 to 0.22 as
  `responsive.css` intends.
- **Inventory.** Everything Stash's `SceneDetailPanel` renders
  (created_at, updated_at, code, director, details, tags, performers,
  custom fields) and everything `ScenePage` renders outside the tabs
  (studio, title, date, frame rate, resolution, rating, counters,
  organised, operations, collapse) is present. Stash renders no URL list
  on this route, so nothing is missing. The operations menu carries all
  seven of Stash's v0.31.1 items.
- **Plugin coexistence.** Advanced Rating's trigger and favourite heart
  and multiview's button are all in the strip and stable; the theme's
  centred operations overlay, its O-counter long-press hook, its wheel
  scroll on the tab strip and its History activity badge all still find
  their anchors.
- **The metadata switch's two states.** With `hideSceneMeta` seeded to
  "1" the record is absent and the fold correctly re-budgets to 24 chips
  with no "N more", which is the reserve being summed from the siblings
  rather than assumed.
- **The known duplication, confirmed.** The History tab badge and the eye
  pill both show the play count and only the play count (13 and 13 on
  scene 419, 2 and 2 on 17783); the badge is refract.js's and is not
  gated.

---

## 5. What could not be exercised, and why

- **Mutations landing.** After the guard was widened, no rating,
  organised, counter, marker, delete or merge write reached the server,
  so the panel's optimistic and post-mutation rendering could not be
  observed except for the two counter increments recorded above. Each
  control was confirmed to fire (the swallow count rises per click or
  keypress).
- **The Groups and Galleries tabs.** No scene on this instance has a
  group (`findGroups` returns one group with `scene_count 0`) or a
  gallery attached, and `SceneFilterType` here exposes no `group_count`
  or `gallery_count` to search by. Their conditional rendering and the
  single-gallery `GalleryViewer` path are unverified.
- **Enter to activate a tab link.** A synthetic `KeyboardEvent` does not
  trigger an anchor's default activation, so Enter on a `.nav-link`
  reports as inert here; arrow keys do move the selection, which shows
  the strip's keyboard model is alive. This needs a real key press
  through `Input.dispatchKeyEvent` with the element focused.
- **A real viewport resize inside one session.** `probe.js` sets device
  metrics once. Each width was measured on its own cold load, and the
  live resize path was exercised by forcing the panel's width and by the
  tier chip's own reflow, which is what exposed F2.
- **Accents other than purple.** This instance is configured to purple
  and the accent is a server-side preference; the eight-accent sweep in
  10.3 was not run.
- **The delete dialog.** `DeleteScenesDialog` was not opened, to keep the
  session away from a destructive path even with the guard up.

Hover states WERE exercised with a real pointer: this lane added
`PROBE_HOVER=<selector>` to its private `probe.js`, which resolves the
element's centre and dispatches a genuine `Input.dispatchMouseEvent`
move, and `PROBE_MEDIA` for the reduced-motion and reduced-transparency
queries. Both are worth folding into the shared harness.
