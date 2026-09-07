# Owned tag and group pages: review round 4

Reviewed by the `review4-tag-group` lane, 2026-09-07, against the deployed
1.25.0 candidate after the `taggroup-fixes-3` pass. Nothing in this repo
changed except this file; nothing was deployed; nothing was written to any
database.

## Rig

| Fact | Value |
|---|---|
| Build measured | tree `5ce3b53`. `refract.js` fingerprints `ca92f4134aac` with `\r` stripped, and that same value appears in the repo, in the theme's deploy dir `C:\Users\ethork\.stash\plugins\refract\`, and in BOTH fixtures' own plugin directories. Nine files checked the same way (`refract.js`, `refract.yml`, `pages-tag/dist/refract-tag.{js,css}`, `pages-group/dist/refract-group.{js,css}`, `03_cards.css`, `18_entity_pages.css`, `01_tokens.css`); all four copies agree on every one. `DEPLOYED_FROM.txt` ends "FULL TREE 5ce3b53 entity-pages (overseer, v1.25.0 candidate after fix round 3) 2026-09-07 06:42". |
| Branch | `entity-pages` is at `c41508d`; the one commit past `5ce3b53` adds `docs/briefs/review3-scene/REVIEW.md` and nothing else, so the code under review is the deployed code. |
| Tag surface | the tag fixture on :9994, tags 3, 41, 43 and 44 |
| Group surface | the group fixture on :9995, groups 1, 2 and 3 |
| Stand-down instance | the user's real Stash on :9998 behind the auth proxy, read only |
| Probe | a copy of the SHARED `tools/measure/probe.js` and `stamped.sh` on port 9246, `PROBE_LANE=review4-tag-group`, 9223 changed to 9246 and nothing else, plus a copy of `tools/measure/entity/` because `stamped.sh` reads `pre-light.js` from beside itself. No private harness was written. `PROBE_RESIZE`, `PROBE_HOVER`, `PROBE_MEDIA`, `PROBE_KEYS`, `PROBE_KEYBOARD`, `PROBE_ACTIONS`, `PROBE_AX_SEL`, `PROBE_DPR` and `PROBE_STORAGE` all came from the shared file. |
| Prescripts | every run carried `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear` and exactly one seed (`pre-ownTagPage-on/-off`, `pre-ownGroupPage-on/-off`), in that order. Three runs appended one more pinned key (`pre-lite`, the two WebGL seeds). |
| Contrast | from the rendered screenshot: the modal colour of the element's own box, with its computed colour composited on to it, which is the round-3 method. Where that method's known artefact fires (a 28px display title whose box is mostly ink) the ground is re-sampled from a strip above the element instead, and both numbers are given. |
| Afterwards | `{ configuration { ui } }` holds no `refract` key at all on :9994 or :9995. On :9998 the `refract` object holds 52 keys and none of them is an `own*` or a `webgl*`. Nothing was removed and nothing was written. |
| Not a finding | one swallowed `ConfigurePlugin` per load, which is stash-tv. The favourite click on tag 3 produced a second swallowed op and the control correctly did not move, which is the guard working. |

One measurement note, because it cost two runs. `clickSel` resolves an
element's own centre and does not scroll: at 390 the group synopsis reveal
and the Delete button resolve to y 1066 and y 500 on an 844-tall viewport,
the click lands on whatever is at that coordinate, and the step reports
success. Every action run below scrolls the target into view first. A
"the control did not respond" result from this rig is a coordinate
question until the scroll is in the script.

---

## 1. Verdict

All eight findings the round-3 review raised are closed on the deployed
build, verified by this lane's own numbers and by the review's own steps,
and no round-3 finding regressed elsewhere: the group flip now takes a
click on 44 of its 44 rows at 390, 600 and 601 with its label visible, and
0 of the 18 group scene titles truncate at 390 or 500 with the default
card style on either page. The tag page is safe to ship as the default;
so is the group page as far as function goes, because nothing on it is
unreachable and nothing Stash could do has become impossible. What would
embarrass the author first is the group cover's flip at half-screen
widths: from 601 to 1200 the cover column stretches to the record's height
while the picture does not, so the only control for the second cover face
sits 176 to 495 pixels below the picture it flips, alone at the bottom of
an empty column, level with the tags row.

---

## 2. Re-verification of round 3

Eight findings, by the review's own steps and numbers. My own number is
beside each.

| # | Finding | Status | My measurement |
|---|---|---|---|
| R1 | At 600 and below the group flip is 75 per cent buried, label invisible, three media rules dead | **Closed** | Hit test down the flip's centre line, one `elementFromPoint` per row, after scrolling it into view: **44 of 44 at 390, 44 of 44 at 600, 44 of 44 at 601**. The label reads "Back", and hit-testing its own centre returns the label's own span at all three widths, so it is visible, not buried. The mount computes `min-height: 0px` and `flex: 0 1 auto` at 390 and 600, which is the rule written for that width; the sleeve is 351 and the plate 300, so the picture is clear of the control. Zero errors and zero horizontal overflow at every width. The flip round-trips on a real click: `aria-pressed` false to true to false, the face's `alt` "Front cover" to "Back cover" and back, and the label "Back" to "Front" and back. |
| R2 | Every group scene card title truncates at 390, three of eighteen at 500 | **Closed** | All 18 cards, `refract-minimal-cards` on, which is the default. **0 of 18 truncate at 390 and 0 of 18 at 500**, with the switch on AND off. Title box 134.5 at 390 and 189.5 at 500 (against 50.5 and 105.5 before); `padding-right` 0px; the number's `position` `static`. Swept 601, 640, 700, 760, 807, 900, 968, 1200 and 1600 as well: 0 of 18 at every one. The tightest box above the breakpoint is **135.4 at 807** against a longest natural title of **118.8**, so the margin at the worst width is 16.6px on this fixture. I confirmed independently why the switch-off case matches: Stash's own group page carries `id="group-page"` as a `.row`, so the `#group-page`-scoped rules in `03_cards.css` reach the theme's page too. |
| R3 | The Custom Fields disclosure is the loudest string in the tag band | **Closed on the ink, ruled on the rest** | `.collapse-button` computes **`rgba(255, 255, 255, 0.92)`** in dark and **`rgba(0, 0, 0, 0.88)`** in light on the owned page, and the theme's page in the same build computes exactly those two values. 14px / 600 on both. Sampled from rendered pixels the control now reads far above its floor. The size, the weight and the title case are Stash's, and the build log's "What was NOT changed" states the ruling, so the residual hierarchy point is a documented decision rather than an open finding. It is carried to the ledger below. |
| R4 | The Stash ID is only a tooltip and a link target | **Closed** | Exactly **one** text node in the band matches a UUID, in `.refract-tr-sid-value`, reading `f0b1a2c3-4d5e-6f70-8192-a3b4c5d6e7f8`. It computes 11.2px / 500 in `rgba(255,255,255,0.55)` dark and `rgba(0,0,0,0.65)` light, with `word-break: break-all`. The anchor's `title` is `null` and its `href` is unchanged. No horizontal overflow at 390 in either mode. |
| R5 | One of the flip's two hover properties is inert | **Closed, and the light-mode half with it** | Real pointer move to the flip's own centre at 1600. Dark: background `rgba(249,115,22,0.12)` at rest to **`rgba(249,115,22,0.22)`** hovered; rim `rgba(249,115,22,0.28)` at rest and 0.28 hovered. Light: background `rgba(234,88,12,0.12)` to **`rgba(234,88,12,0.22)`**; rim 0.28 at rest and **0.28 hovered**, where the fix lane measured 0.18 before. `:hover` matched in every run. |
| R6 | Two size and weight pairs the tag band draws are outside its census | **Closed** | The band's own elements carrying their own text, Stash's Custom Fields component excluded: **7 pairs at 1600, 7 at 600 and 7 at 390** (28.00/600, 17.50/600, 14.00/400, 12.25/600, 12.25/400, 11.20/500, 10.08/600). With the component counted in, **8 in both of its states**; there is no 14.00/700 anywhere, so the field-name weight fold landed. All three reveal controls compute 11.2px / 500, which is the chip rung. |
| R7 | The two bands answer reduced transparency with two numbers | **Closed** | `prefers-reduced-transparency: reduce` emulated, both modes: tag blur layer `filter: none`, `opacity: 0.35`; group blur layer `filter: none`, `opacity: 0.35`. One answer. |
| R8 | The lineage step glyph looks like a control | **Closed** | 12 x 12 box, `viewBox="0 0 12 12"`, `fill: none`, `stroke: rgba(255,255,255,0.22)` dark and `rgba(0,0,0,0.18)` light at 1px, `transform: none`, `cursor: auto`, and `aria-hidden="true"`, which the build log did not claim and which settles the announcement question for this mark. Judged from a 4x crop of the lineage row: it reads as a hairline elbow turning down and left toward the title, in the same vocabulary as the hairline divider inside Stash's chips beside it. It no longer carries a chevron's silhouette. |

**Earlier rounds, spot-checked.** T6 (the rail): links in the DOM against
links whose computed `display` is not `none`, switch on. Tag 41 **7 of 7**,
tag 43 **1 of 7**, tag 44 **7 of 7**, tag 3 at the wide scope **2 of 7**
(Scenes 20, Performers 6) and at "This tag" **7 of 7**. Groups 1, 2 and 3
read 2 of 3, 3 of 3 and 1 of 3. The live case reproduces: on
`/tags/3/performers?sortby=name` a real click on the "This tag" segment
takes the rail from 2 visible to **7 visible** and back, so Scenes stays
reachable. Every tab link takes `border-radius: 12px`, which is
`--radius-sm`, so 6.23 holds. N5 (the sub-tag Tab budget) is re-measured in
full below. N2's floor holds for the seven control families the fix named,
and finding **F2** is the four it did not.

**Tally: eight of eight closed, four new findings, three ledger lines.** No
round-3 finding regressed elsewhere. R1's closure carries a consequence at
a width range the review did not look at, which is F1.

---

## 3. New findings, ranked by how often a user would hit them

### F1. From 601 to 1200 the group cover's flip sits 176 to 495px below the cover it flips, at the bottom of a column that stretched while the picture did not

**Steps.** `/groups/1`, any width from 601 to 1200, dark or light, switch
on. Look at the cover, then look for the control that turns it over.

**What happened.** The gap between the cover picture's bottom edge and the
flip's top edge, measured on group 1 at twelve widths:

| Width | Picture height | Mount height | Picture bottom to flip top |
|---|---|---|---|
| 1600 | 336.95 | 336.97 | **7.0** |
| 1440 | 336.95 | 336.97 | **7.0** |
| 1200 | 300 | 469.31 | **176.3** |
| 968 | 300 | 469.31 | **176.3** |
| 900 | 300 | 496.7 | **203.7** |
| 807 | 252 | 597.92 | **352.9** |
| 700 | 252 | 727.6 | **482.6** |
| 640 | 252 | 740.4 | **495.4** |
| 601 | 252 | 740.42 | **495.4** |
| 600 | 300 | 300 | **7.0** |
| 500 | 300 | 300 | **7.0** |
| 390 | 300 | 300 | **7.0** |

At 807 the flip's own top edge is level with the TAGS row of the record
beside it; at 968 it is level with the tags row as well. A reader scanning
that line associates the button with the tags, not with the picture 350px
above it. `elementFromPoint` at the midpoint of the gap returns
`.refract-gr-sleeve-plate`, which computes `background: rgba(0,0,0,0)` with
no border, radius or shadow, so the space reads as empty band ground rather
than as an empty frame: there is nothing on screen tying the control to the
cover except the shared column, and the column is 495px tall with a picture
in the top half of it.

**The mechanism, and why the R1 fix does not reach it.** `.refract-gr-band`
resolves `align-items: stretch`, so `.refract-gr-sleeve` takes the grid
row's full height. The sleeve is a flex column; the mount
(`.refract-gr-sleeve > .btn`) computes `flex: 1 1 0px` at every width above
600, so it absorbs the whole column, and the flip, as the sleeve's last
flex child, is pushed to the bottom of it. The plate fills the mount; the
face is `max-height: 100%` but width-capped, so its height is width-driven
(300px in the 200px column, 252px in the 168px one) and it stops well short.
The three responsive rungs R1 brought to life are `min-height` **floors**
(260, 200, 168) and a floor cannot contain a stretch, so they compute
correctly now and change nothing here. Below 600 the same fix sets
`flex: none; min-height: 0` and the gap collapses to 7px, which is the
proof: that one declaration is the whole difference between the two
behaviours.

**What it was before.** Unchanged. The fix lane's own table records the
sleeve at 500.3, 648.9 and 791.4 at 968, 807 and 601 both before and after,
so this is pre-existing and R1 neither caused it nor cured it. What R1's
write-up did do is describe the 1200 and 820 rungs as now "alive and cost
nothing here", which is true of the rungs and hides the fact that the thing
the rungs were written to prevent, an over-tall cover mount, is still on
screen at every width they cover.

**A second half of the same problem.** The control's accessible name is
"Back", with no reference to the cover, on a `aria-pressed` toggle whose
face carries the `alt` "Front cover". Under the picture, at 1600 or 390,
the position disambiguates it. Nearly 500px away it does not, and "Back"
next to a circular-arrow glyph reads as "go back".

**What should happen.** The flip sits under the picture at every width, the
way it does at 1600 and at 390. The cover column stops at its content, or
the flip leaves the sleeve's bottom, or the free height goes below the pair
rather than between them.

**Rule.** 6.1 and 6.7, a control belongs to the thing it acts on. P7, space
going to density: 495px of dead column beside a record that is wrapping its
synopsis. 3.6 and 10.3, surviving at the stacked or narrow width, which
here is the entire 601 to 1200 band. 10.3, the computed style matching the
intent: the height ladder is written per width in three comments and
`flex: 1 1 0` overrides all three.

**Fix.** Design first, then build, and it needs a measurement rather than a
one-liner. `align-self: start` on the sleeve, or `flex: none` on the mount
above 600, both stop the stretch, and both shrink the cover at 1600 and
1440 from 224.6 x 337.0 back to 200 x 300, because at those two widths the
stretch is what grows the picture past its 200px column. The picture keeps
its 1.5 ratio at every width measured (natural 500 x 750, box ratio 1.500 at
1920, 1600, 1440, 1200, 968, 600 and 390), so nothing is distorted either
way; the trade is a smaller cover at the design width against a control
that belongs to it at seven other widths. Whichever is chosen, re-measure
the picture-to-flip gap at 601, 700, 807, 968 and 1200.

### F2. The 44px touch floor stops at seven control families, and four owned controls stay at 17 and 20px on a phone

**Steps.** `/groups/1` or `/tags/3`, 390 x 844 or 600 x 900, switch on. Try
to tap the studio, the director, or the containing group. On the tag page,
try to tap the Stash ID pill.

**What happened.** Every interactive element inside each band, measured at
390 and at 600, excluding Stash's own chip markup:

| Control | Page | Box at 390 and 600 |
|---|---|---|
| `.refract-gr-link` "Meridian Pictures" | group | 113.1 x **17** |
| `.refract-gr-link` "Corin Valdes" | group | 82.4 x **17** |
| `.refract-gr-link` "The Meridian Collection" | group | 155.3 x **17** |
| `.refract-tr-sid-pill` "stashdb.org" | tag | 73.1 x **20** |

`pages-group/src/styles/responsive.css` names five selectors in its floor
block (`.refract-gr-action-row .btn`, `.refract-gr-sleeve-flip`,
`.refract-gr-name-icons .btn`, `.refract-gr-name-icons .dropdown-toggle`,
the rating stars, `.refract-gr-more`); `.refract-gr-link` is not among
them, and it is the band's only route out to the studio, the director and
the containing group. `pages-tag/src/styles/responsive.css` names four; the
Stash ID pill is not among them, and R4 has just given it a printed value
beside it without giving the pill a floor.

**Parity.** This is a gap rather than a regression. The theme's own pages
draw the same three group links at 21px and the tag page's Stash ID link at
18.5px, so the owned page is at parity within four pixels. But the owned
band is the one that had a deliberate floor pass, and a floor that names
seven families and stops is easy to read as complete.

**What should happen.** A tap target on a phone is 44px, and the ruling the
same file already carries for the rating stars covers this case: height
only, the glyph does not change, the box pads around it.

**Rule.** 6.11 and 10.3's touch floor. 3.5 rule 5 for the padding, so the
ink stays on cap-height centre when the box grows.

**Fix.** Build. Two selectors, one per sheet, height only, then re-measure
the band height at 390 because three 17px links becoming 44px lifts the
group band by roughly 80px.

### F3. One action row, two ellipses

**Steps.** `/tags/3`, any width, switch on. Read the action row.

**What happened.** The four buttons read `Edit`, `Auto tag…`, `Merge...`,
`Delete`. Read as code points, "Auto tag" ends in **8230**, one U+2026
horizontal ellipsis, and "Merge" ends in **46, 46, 46**, three ASCII full
stops. Both strings are this lane's own JSX, adjacent in
`pages-tag/src/tag/ActionBar.tsx` (lines 165 and 173), in a file that is
otherwise deliberate about typographic characters: eleven lines further on
it writes `Open Stash&#8217;s page` with a real apostrophe entity. So the
file knows the convention and one of the two buttons misses it. At 390 the
two sit side by side on one line, which is where the difference is easiest
to see.

**What should happen.** One ellipsis convention on one row. `&#8230;` in
both, matching `&#8217;` beside it.

**Rule.** 6.21: the words are part of the theme and follow the same
discipline. It is the same class of defect as a size that is off the
ladder, in the type rather than the layout.

**Fix.** Build, one character.

### F4. The scope control is two toggle buttons in an unlabelled div, with no group and no keyboard model

**Steps.** `/tags/3`, any width, switch on. Reach the scope control with
Tab, then try the arrow keys.

**What happened.** `.refract-tr-scope` is a bare `<div>` with a
`data-scope` attribute, no `role`, and no accessible label. Its two
children are `<button aria-pressed>` with accessible names "THIS TAG 0
scenes" and "WITH ALL 34 SUB-TAGS 20 scenes", read from Chrome's tree. The
two are mutually exclusive, exactly one is pressed, and both take a
separate Tab stop; the arrow keys do nothing. A segmented control that
chooses one of two is a radio group, and it is announced here as two
unrelated toggles with no statement of what they are choosing between.

Nothing is unreachable and both segments click correctly with a real
pointer, taking the pane from 20 cards to 0 and back, so this is a
semantics and keyboard-model finding, not a function one. The uppercase in
the accessible name is Chrome reporting the CSS transform; the source
strings are "This tag" and "With all 34 sub-tags", which is 6.13 done
correctly.

**What should happen.** `role="group"` with an `aria-label` naming what is
being chosen, at minimum; a radio group with roving tabindex and left and
right arrows if the pattern is taken properly.

**Rule.** 10.3's focus and keyboard line, and P6: a keyboard user can reach
it, but the control does not say what it is.

**Fix.** Build, small, in `ScopeControl.tsx`.

---

## 4. What passed, so the fix lane need not re-verify it

- **Determinism.** Five cold loads of `/tags/3`: band `[27, 77, 1546,
  515.8]`, 48 own nodes, 1,979 document nodes, zero overflow, zero errors,
  every time. Five cold loads of `/groups/1`: `[27, 77, 1546, 403.0]`, 53
  own nodes, 1,929, sleeve 368, likewise every time.
- **`PROBE_RESIZE` in both directions on both pages.** `390x844,1600x1000`
  and `1600x1000,390x844` on each, against a direct load at the final size.
  Tag: band 515.8 with 48 own nodes at 1600 and 800.4 with 51 at 390, both
  identical to the direct load. Group: 403.0 with 53 at 1600 and 1177.4
  with 54 at 390, identical. Left edge at x 27 and zero horizontal overflow
  at every step. The sleeve track reads `260px 1219.5px` at 1600 and `301px`
  at 390. The flip is 62.3 x 24 at 1600 and 62.3 x 44 at 390 in both
  directions. No fold froze on the crossing either way. The only console
  output a resize produces is two `ResizeObserver loop completed with
  undelivered notifications` on the tag page, which the harness's own
  resize causes and which no direct load produces.
- **Edit hand-off and hand-back, three cycles each.** Tag: 48 own nodes and
  `refract-owned-tag` on the body, Edit gives `.detail-header.edit` with 16
  inputs, 0 own nodes and no body class, Cancel returns all of it; document
  nodes 1979 / 764 / 1980 repeating, zero errors, zero orphans. Group: 53 /
  0 with 15 inputs / 53; 1929 / 615 / 1930 repeating. Both Cancel buttons
  read "Cancel", sentence case.
- **The action rows.** Auto tag, Merge and Delete on the tag page and
  Delete on the group page each open Stash's own dialog in place, on
  `rgba(11, 11, 11, 0.94)` at 16px radius: 500 wide at 1600 on the tag
  page, 390 wide at 390 on the group page. Cancel closes each with the band
  back at 48 and 53 own nodes and zero modals in the document. Nothing
  reached either database.
- **The URL menu.** Real click: `aria-expanded` false to true, menu 283 x
  77.6 on `rgba(20, 20, 24, 0.97)` at 12px, focus on the toggle. Its two
  items are raw URLs, and they are raw URLs identically on the theme's page
  with the switch off, so that is Stash's component, not this lane's.
- **The favourite.** `aria-pressed="true"`, `title` "Remove from
  favourites" (British English, sentence case), 26.6 x 26.6 at 1600. A real
  click was swallowed as a `TagUpdate` and the control correctly did not
  move.
- **Every reveal.** Tag at 390: "Show all 6 aliases", "More" on the
  description, "Show all 34 sub-tags", each with `aria-expanded` correct.
  Group at 390: "More" to "Less" and back with the band 1177.4 to 1329.2
  and back to 1177.4 exactly.
- **The sub-tag budget under real Tab presses, tag 44.** 76 Tabs land on
  chip 56: run list 112.8 tall with `max-height: 112.8px`, **56 of 140**
  chips fully inside, `scrollTop` 0, control reads "Show all 140 sub-tags",
  `aria-expanded` false, band 315.0. 77 Tabs land on chip 57: run
  **290.3**, `max-height: none`, **140 of 140** inside, `scrollTop` **0**,
  first chip still at y 233.3, control reads "Show fewer",
  `aria-expanded` true, band 492.5. Held at 80. Every focused chip took the
  house 2px accent outline.
- **Tab order and focus.** Recorded through a `focusin` listener under 20
  real Tab presses at 1600. The band is entered after the navbar's 14
  stops, in reading order: lineage chips, favourite, then Edit, Auto tag,
  Merge, Delete. Every stop inside the band takes
  `outline: rgb(251, 146, 60) solid 2px`, and the favourite and Edit carry
  the 2px shadow ring as well.
- **Navigation.** Five leave-and-return cycles by real chip click plus
  `history.back()` on the tag page: own nodes back to 48 every time, band
  back to 515.8, document nodes constant after the first cycle, zero
  orphaned `refract-tr-*` nodes outside the root at any point, zero errors,
  and two "owns" lines in the console for eleven navigations rather than
  one per visit. Browser forward restores the same page.
- **Contrast, from rendered pixels, both modes.** Tag 3, 60 text elements:
  worst **5.34** dark and **6.37** light, both the scope noun. Group 1, 30
  elements: **5.95** dark and **6.26** light, both the alias. These
  reproduce the fix lane's table to the hundredth. The one reading under
  the floor in each run is the 28px display title at 1.16 dark and 1.22
  light, which is the method rather than the page: its box is mostly ink so
  the modal colour reads the ink as the ground. Re-sampled against a strip
  above it the title reads **13.39** dark and **12.60** light. Every other
  element clears the 4.5 reading floor in both modes on both pages.
- **P5.** Reduced motion: **0 of 186** elements in the tag band and **0 of
  117** in the group band report a transition or an animation, at 390.
  Reduced transparency: R7 above. Lite: the blur layer is `display: none`
  on both, the fill is pinned to `rgb(17, 17, 17)`, and **no element inside
  either band computes a `backdrop-filter`**. The one surviving
  `backdrop-filter` on the page in lite is Stash's own
  `.dropdown-toggle.btn-secondary` in the filter toolbar, outside the band.
  Light: fills `rgb(250, 250, 250)`, no element under its floor.
- **Sparse and container cases at 390.** Tag 41 draws a 228.6 band with 28
  own nodes, tag 43 draws 303.3 with 28, tag 44 draws 395.1 with 31, group
  2 draws 234.0 with 17 and no sleeve at all, group 3 draws 822.6 with 40.
  Zero errors and zero horizontal overflow on all five.
- **Two switches at once.** With both WebGL grids on, the tag page's Scenes
  tab draws the canvas (1624 x 1120) inside the owned page, and the group
  page's scene grid stands down with a stated reason ("group scene
  numbering") and 18 DOM cards. No errors, no overflow, either way.
- **The stand-down on the user's own Stash.** `/tags/376` with
  `refract.ownTagPage = "1"`: **0** own nodes, no body class, Stash's own
  7-tab page under `detail-header full-width refract-eh-banded`, zero
  console errors, and one line, "[refract-tag] TagPage not patchable on
  this Stash...". `/groups/1` with `refract.ownGroupPage = "1"`: the same,
  with Stash's 3-tab page under `detail-header full-width` and the matching
  `[refract-group]` line. One swallowed write on each, which is stash-tv.
- **Writes.** Nothing reached any database. The fixtures hold no `refract`
  key in `configuration.ui` at all; :9998 holds 52 and none is an `own*` or
  a `webgl*`.
- **The cover's aspect.** `object-fit: fill` on the face is a latent hazard
  worth recording as safe: measured at 1920, 1600, 1440, 1200, 968, 600 and
  390, the box ratio is 1.500 at every one against a natural 500 x 750, so
  nothing is stretched. F1's fix changes the box, so re-check this after it.

---

## 5. What could not be exercised, and why

- **Save.** Unchanged from rounds 2 and 3: the guard's stub is not shaped
  like a real response, so Stash treats a swallowed `tagUpdate` or
  `groupUpdate` as a failed save and keeps the form open, and the hand-back
  correctly does not fire. Cancel proves the signal on both pages three
  times over.
- **Flipping the switch mid-session.** The seeds pin `Storage.prototype`,
  which is what makes them survive refract's boot pull, and that is also
  what makes the value immovable inside the run. `PROBE_STORAGE` alone does
  not survive the pull, so the flip cannot be staged without a private seed
  the rig asks me not to write. What I did verify is the contract in the
  source: `ownTagPageEnabled()` reads localStorage on every render rather
  than at load, with the comment saying the toggle takes effect on the next
  navigation, and the off seed leaves zero own nodes and zero orphans on
  both pages.
- **The eight accents.** Measured in the default orange only. Every
  accent-carrying value read back as a `var(--accent-rgb)` derivation, and
  the one value that resolved to a literal comparison last round, R5's rim,
  is fixed.
- **Real artwork under either band.** Both fixture covers and the tag image
  are flat gradients, so the veil, the 0.55 blur ground and the
  reduced-transparency treatment are still unjudged over detailed art. F1
  was seen over a flat cover; over a busy one the empty column below the
  picture would be more obvious, not less.
- **The T6 exception branch on a natural tag.** The fixture still holds no
  tag whose counts differ per destination per scope. On
  `/tags/3/performers` at "This tag" every count is zero, so the rail keeps
  all seven through the "nothing is badged" branch and the
  `data-refract-other-scope` marker is not needed; round 3 exercised the
  marker itself by appending a badge, and I did not repeat that.
- **Writes on the group page**: sub-group reordering, Add and Remove, and
  the rating stars. The stars' geometry and hit band are measured; setting
  a score is not.
- **A Stash that can host either page.** No released Stash has the override
  point. Everything except section 4's stand-down is the development build.
- **Stray browsers.** Two `refract-probe` Chrome profiles on this machine
  have no surviving node parent, and two more belong to live probes owned by
  the `scene-fixes-3` and `grid-fixes-5` lanes. None is attributable to a
  PID this run spawned, all of my own runs exited 0 with the probe's own
  kill, so nothing was killed.

---

## 6. Ledger

Every row naming these two surfaces is still true after this round. Three
lines to add or amend.

- **The reduced-transparency row can lose its tag half.** The row says the
  owned studio band answers 0.12 where every other band answers 0.35. Both
  the tag and the group bands measure 0.35 in both modes on this build, so
  the only outstanding arms are `pages-studio` at 0.12 and the theme's
  banded entity head, which removes the layer entirely. Unchanged
  otherwise.
- **The disclosure weight row is settled for these two pages.** All three
  reveals on the tag page and the group page compute `--fs-sm` at 500 at
  every width measured. `pages/`'s `.refract-pr-more` at `--fs-base` / 600
  is the last of the three answers and belongs to that lane.
- **New: the group cover's height budget has no ceiling.** Raised by this
  lane as F1. `pages-group/src/styles/responsive.css` states the mount's
  height budget as a four-rung ladder of `min-height` floors, and
  `flex: 1 1 0` above 600 means no rung can bind: the mount takes the
  record's height at every width from 601 to 1200. This is one line away
  from the R1 row the previous lane closed, and it wants a ruling on
  whether the cover's picture may grow past its column at the design width
  before the fix is written, because stopping the stretch shrinks it from
  224.6 x 337.0 to 200 x 300 at 1600 and 1440.
- **New (inherited): the tag and group bands both draw inline links under
  the touch floor.** F2. Present on the theme's own pages at 21 and 18.5px
  and on the owned pages at 17 and 20px, so it is a theme-wide question
  about inline text links inside a detail band rather than an owned-page
  defect, and it is worth settling once across the four owned pages the way
  the alias chip's weight was.
- **Still open, unchanged:** the studio page's scope control wanting
  `data-refract-other-scope`; one veil token for the four bands; the
  hand-over contract and the standby stage across five routes; the
  `--danger-tint` and `--scrim` ink tokens with their thirteen literals;
  Stash's `.vertical-line` announcing a pipe inside a chip's accessible
  name (still "Usage axis |" and "Tattooed |" on the owned page); Stash's
  `.collapse-button` carrying no `aria-expanded` (still `null` at every
  width in both modes on both pages).
- **A residual from R3, for the record rather than as a finding.** The
  Custom Fields disclosure now takes the theme's page's ink, which is the
  ruling the fix lane wrote down. It is still 14px / 600 in title case,
  which makes it the largest and boldest string in the lower half of the
  tag band, above five eyebrows at 10.08px and 46 chips at 11.2px, and it
  introduces values that are themselves 14px / 400. That is Stash's control
  at Stash's size, and it is the eighth pair in the band's census. It
  closes when someone decides whether a Stash component inside an owned
  band may be restyled into the band's own vocabulary, which is a question
  for all four owned pages and not for this one.
