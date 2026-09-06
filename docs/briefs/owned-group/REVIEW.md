# Owned group page: review

Reviewed by the `review-tag-group` lane, 2026-09-07, against the 1.25.0
candidate. Nothing in this repo changed except this file; nothing was
deployed; nothing was written to any database.

## Rig

| Fact | Value |
|---|---|
| Instance | the group lane's development fixture on :9995, a development build serving `stash-fork/ui/v2.5/build`, three seeded groups (1 full, 2 sparse, 3 container) |
| Why not :9998 | `GroupPage` is not a patch point on v0.31.1. Confirmed live: with the switch on, the real server renders the theme's page. |
| Build measured | the theme's files from `Projects\stash-refract` (entity-pages tip) copied into the fixture's own plugin dir; `{ plugins { id version } }` reads `refract 1.25.0` after `reloadPlugins` |
| The fixture's own dev plugin | `refract-group-dev` disabled for the sweep so only the theme's bundle loaded, and re-enabled afterwards |
| Probe | private copy of `probe.js` and `stamped.sh` on port 9243, `PROBE_LANE=review-tag-group`, with a CDP bridge added (`window.__cdp`, `__hover`, `__key`) so hover is a real pointer move and Enter is a real key event |
| Guard | every run carried a write guard covering `configureUISetting`, `configurePlugin`, `groupUpdate`, `groupDestroy`, `groupCreate` and the bulk forms, plus an error and console capture |
| Afterwards | `{ configuration { ui } }` on :9995 holds no `refract` key at all; on :9998 it holds no preview key |

The deployed build on the real server (commit 4cfc936) carries an older
group bundle than the tree tip. The stand-down check below was made
against the deployed build; everything else against the tip. Both carry
the same diagnostic.

---

## 1. Verdict

This is the stronger of the two pages I reviewed: the composition states
what a release is before it lists its parts, and the sleeve flip, the
lightbox, the rating, the synopsis disclosure, the tab strip and the
keyboard all work, with byte-identical numbers across five cold loads and
every measured element clear of its contrast floor in both modes. Two
defects stop it being safe to offer as it stands: Edit is a one-way door
out of the owned page, and every scene card on the page draws Stash's
scene number on top of the card title. The overlapping card text is what
would embarrass the author first, because it is on the busiest part of the
page and reads as a broken build.

---

## 2. Findings, ranked by how often a user would hit them

### G1. Every scene card's title and its scene number overlap

**Steps.** `/groups/1`, 1600x1000, dark, Scenes tab, no interaction
needed.

**What happened.** On each of the first three cards, `.card-section-title`
occupies y 887.8 to 903.9 and `.scene-group-scene-number` occupies y 889.9
to 910.9 across the same x range, both `position: static`. Measured
overlap true on all three. Visible in a crop of the chin: the "r" of
"October" sits under the "S" of "Scene". Eighteen cards on this group, and
every group page in a library shows the number.

**What should happen.** The number is Stash's own element, rendered
because `fromGroupId` is set on the list, so it appears only on a group
page and the theme's card chin has no rule for it. The chin has to give it
a row.

**Rule.** 6.1: text overlays the image or sits in a chin below it. Two
strings occupying the same 14px of chin is neither.

**Fix.** Build, and probably `css/03_cards.css` rather than
`pages-group`, since the markup is Stash's and the chin layout is the card
lane's.

**Caveat, stated because it changes who owns the fix.** The theme's own
group page could not be compared on this fixture: its Scenes tab renders
empty (measured, twice, after a 4s settle: pane height 0, zero children,
zero cards) while the owned page renders 18. So I cannot show that the
same collision happens on the patched page, only that the markup and the
stylesheet are the same on both.

### G2. Edit hands the page over and never takes it back

**Steps.** `/groups/1`, 1600x1000, dark. Click Edit. Stash's form appears
(`.detail-header.edit`, 16 inputs, toolbar reading Cancel / Front image… /
Clear front image / Back image… / Clear back image / Save, so both covers
are settable). Click Cancel.

**What happened.** `refract-owned-group` is gone, the band is gone, and
Stash's DOM-restyled header stays. Still gone after a further 4 seconds
and after switching tabs. Only leaving the route and returning restores
the owned band (measured: to `/groups`, browser back, band returns with 50
`refract-gr-*` nodes).

**What should happen.** When edit mode ends, the page the user chose comes
back. The build log records the hand-off in detail and says nothing about
the return, which is what the review template asks for by name.

**Rule.** P6 in spirit. The surface disappears and the recovery is a
navigation nobody signposted.

**Fix.** Build. The mode state must reset when `.detail-header.edit` goes
away. The tag page has the identical defect, so one fix serves both.

### G3. The name truncates with no way to read it

**Steps.** `/groups/1` at 390x1200, dark.

**What happened.** `.refract-gr-name` computes `white-space: nowrap;
overflow: hidden; text-overflow: ellipsis` and carries no `title`, on the
span or on its `h2` parent. "The Ashgrove Sequence" renders as "The
Ashgrove Se…" in a 238px box against 303px of text. Measured at 600 and
1600 it fits, so this is a narrow-width defect, which is to say a phone
defect. Stash's own `h2` at 390 computes `white-space: normal`, wraps to
two lines (77.6px) and never truncates.

**What should happen.** The name is the only field that identifies the
release. Section 8 states the principle for the performer card: a card
must always be identifiable.

**Fix.** Design or build: wrap, or carry a `title`. The tag page uses the
same recipe, so again one fix serves both.

### G4. A cover with a short record leaves a third of the band empty

**Steps.** `/groups/3` (the container: cover, studio, director, one line
of synopsis, six sub-groups), 1600x1000, dark.

**What happened.** The sleeve is 260 x 390 and ends at y 484; the record
ends at about y 313; the band is 425 tall. So roughly 170px of empty
ground sits under the head, and the whole right two-thirds below the
synopsis is nothing at all. The screenshot reads as a panel that failed to
finish loading.

**What should happen.** The build log settles this deliberately ("in a
grid the band is as tall as the taller of its two items ... the
alternative is making the artwork subordinate to how much metadata a
release happens to have"), and the reasoning is sound for a release page.
The problem is that this is the shape most groups in a real library have:
a cover, a studio, a date, one line. The full case (group 1) does not have
the hole; the ordinary case does.

**Rule.** P7 in the opposite direction from the one the lane fixed: not
density crushed against whitespace, but whitespace with nothing to give it
to. Worth a second look rather than an automatic fix.

**Fix.** Design.

### G5. The flip is the only control that changes what you see, and it wears read-out material

**Measured.** `.refract-gr-sleeve-flip` is 62 x 26, `--radius-pill`, fill
`rgba(255,255,255,0.05)` which is `--fill-3`, ink `--text-muted` at 0.55,
11.2px/600, hover to 0.08.

**What should happen.** 6.7: a pill that mutates something must look
different from a pill that reports something.
`css/10_pills_badges.css` gives control chips `.refract-chip-control`'s
accent tint and accent rim for exactly this distinction, and lists every
lane's chips by name so the list is the inventory. This control takes the
read-out box and the read-out fill at a muted ink, so it reads as a
caption under the poster rather than as the thing that turns the sleeve
over. Contrast is fine (6.26 dark, 6.87 light); the material is the point.

**Fix.** Design.

### G6. Ten size and weight pairs in one band

**Measured**, elements with their own text inside `.refract-gr-band` at
1600 dark: 10.08/600, 11.2/500, 11.2/600, 12.25/400, 12.25/600, 12.88/400,
14/400, 17.5/400, 21/600, 28/600.

Every size is a scale token, so nothing was invented, and that is worth
saying. But 3.5 rule 2 asks a surface for six or seven pairs, and the
theme's own group page for the same group uses six. The odd rung is the
alias line at `--fs-lg` 17.5px: it is the second-largest text in the band
while carrying the least important field, sitting above a 21px billing
value and a 14px synopsis.

**Fix.** Design.

### G7. `prefers-reduced-motion` covers the flip and stops there

**Measured** with the media feature emulated: `.refract-gr-sleeve-plate`
transition computes `none`, the face swaps at 40ms and `is-turning` is
never applied, so the actual motion on this page is handled correctly.
`.refract-gr-edit`, `.refract-gr-delete` and the tag chips keep their
colour transitions, which 3.7 rule 3 permits. The finding is only that the
two owned bundles draw the line in different places: the tag bundle strips
the chips and keeps the buttons, this one strips the flip and keeps both.
Low.

### G8. Family drift, not this page's alone

The action buttons paint `background-color: rgba(0, 0, 0, 0.5)` under the
accent or danger tint gradient. 6.5's recipe is `--accent-tint` over the
page, and 3.2's sanctioned dark film for something on artwork is
`--scrim-rgb`, not a literal. The performer bundle carries the same
literals, so this is a shared decision of the owned-pages family rather
than a defect of this lane; it belongs in the drift ledger. Low.

---

## 3. What passed, so the fix lane need not re-verify it

- **Determinism.** Five cold loads of `/groups/1` at 1600 dark: band 458,
  1,603 nodes under the page, 1,916 in the document, the same tabs, zero
  errors, zero overflow, every time.
- **Widths and modes.** 1440, 968, 807, 600 and 390, dark and light: no
  horizontal overflow anywhere, band heights 458 / 551.6 / 693.8 / 1042.8
  / 1133.5 exactly as the build log reports, and Edit and Delete grow from
  28px to 44px below 900.
- **Contrast from rendered pixels**, ground sampled beside each element
  and the element's own computed colour composited on to it. Eleven
  elements: dark 6.08 to 16.23, light 6.42 to 15.51. Every one clear.
- **The sleeve flip.** Two phases (`is-turning`, then `is-back`), the
  image src moving front to back, the label Back to Front, `aria-pressed`
  following, and the whole thing reversing. Works by mouse and by Enter
  from the keyboard.
- **The lightbox.** Clicking the sleeve opens Stash's own viewer (22
  lightbox nodes) and Escape closes it cleanly, with the band unchanged
  either side.
- **The rating.** The third star attempts `groupUpdate`, the guard refuses
  it, and `.quality-group .rating-stars` survives intact, so the contract
  the Advanced Rating and Ascension plugins depend on holds through a
  failed write.
- **The synopsis disclosure.** At 390: "More" to "Less" and back, body
  height 130.1 to 281.9 to 130.1, `aria-expanded` correct. This is the
  affordance the tag page's description is missing.
- **The Delete dialog.** Stash's own, "Delete The Ashgrove Sequence?",
  Delete and Cancel, Cancel closes it, band intact, nothing attempted.
- **Tabs and the rail.** Every visible tab clicks, sets the active state
  and moves the URL. Sub-Groups is hidden at zero on group 1, and the
  sparse group 2 keeps its whole rail, which is the theme's own rule (the
  zero-count hide is guarded on the strip having at least one badge) and
  matches the theme's page for the same group exactly.
- **Focus and keyboard.** All twelve band controls take a visible accent
  outline at 2px, plus the house ring where the control carries one. Tab
  order is DOM order and reads correctly: flip, external links, Edit,
  Delete, the five stars, then the three record links.
- **The sparse case.** Group 2 (a name and nothing else) draws a 125px
  one-column band with no empty cover track, an unrated star control, and
  no errors. The container case (group 3) draws "Scenes 0 of 20 including
  sub-groups", which is a number Stash fetches and never shows.
- **P5.** Lite sets the blur layer to `display: none`; reduced
  transparency drops its filter and takes it to 0.35; reduced motion
  collapses the flip to a single swap.
- **Two switches at once.** With the WebGL grids also on, the scene grid
  stands down on this page with a stated reason ("group scene numbering")
  and the entity grid stands down on the Sub-Groups tab with its own ("a
  rated subject on this page"). No errors either way, and the DOM grids
  render.
- **The stand-down on the real Stash, and it says why.** With
  `refract.ownGroupPage` on at :9998, the theme's page renders, there is no
  `refract-owned-group` class and zero `refract-gr-*` nodes, and the
  console carries one line: "[refract-group] GroupPage not patchable on
  this Stash, so the theme's group page is in use. The override point
  arrives upstream in 3050d900 (PR 6967) and is in no release up to
  v0.31.1." This is the behaviour the tag bundle lacks, and it is worth
  saying plainly that this lane got it right.
- **Writes.** Nothing reached either database. The fixture's
  `configuration.ui` carries no `refract` key at all; the real server
  carries no preview key.
- **Vocabulary.** Backdrop-filter expressions are 6px, 10px and 14px only,
  all ladder rungs. Every font size comes from the scale.

---

## 4. What could not be exercised, and why

- **The theme's own Scenes tab on the fixture.** It renders empty (pane
  height 0, no children, no cards) while the owned page renders 18, so the
  card-chin comparison behind G1 could not be made against it. That
  emptiness is Stash's page on this fixture, not anything the owned page
  does, and it is worth someone else establishing why.
- **Covers that are real artwork.** The fixture's front and back covers
  are flat gradients, so the blurred ground at 0.55, the veil and the
  reduced-transparency treatment could not be judged over detailed art.
  The build log's own reasoning for the 0.55 (cover art is designed to
  shout) is exactly the case a gradient cannot test.
- **Sub-group reordering, Add sub-groups and Remove.** Stash's own
  operations inside its own panel, and all of them write, so they were
  left alone. The panel itself renders and its toolbar and sort are
  present.
- **The eight accents.** Measured in the default orange only. Every
  accent-carrying value read back as a `var(--accent-rgb)` derivation, so
  there is no evidence of a hard-coded hue, but that is an argument rather
  than a measurement.
- **The switch on a Stash that can host it, on the real library.** No
  released Stash has the `GroupPage` override point, and the user's
  library holds one empty group in any case.
