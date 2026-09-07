# review2-settings

Round 2 on the Refract section of Settings > Interface, on the deployed
1.25.0 candidate. The lane that built it is `settings-regroup`; the
keyboard work that touches the same claim is `rating-keybinds`.

Rig: own copies of `probe.js` and `stamped.sh` on port 9248,
`PROBE_LANE=review2-settings`, every run carrying `pre-errs.js`,
`pre-logs.js`, `pre-guard.js`, `pre-clear.js` and one seed. Build measured
throughout: deploy dir `C:\Users\ethork\.stash\plugins\refract\`,
`refract.js` md5 `90cdcb881054f8005165a8f7aa10bc07`, identical to the tree
at `98ee9a7` with `\r` stripped, and every deployed CSS file identical to
the tree the same way. The harness fingerprint of that dir is
`5516a82917aa` (the `d6c1ea5fd22f` in the brief is a different digest of
the same files; the md5 and the per-file compare are what I trusted).
Stash `v0.31.1`.

Additions to my probe copy, said out loud because the numbers depend on
them: `PROBE_HOVER` and a `PROBE_SEQ` step list that drive a REAL pointer
and REAL keys through `Input.dispatchMouseEvent` and
`Input.dispatchKeyEvent`, with `dx`/`dy` offsets from an element's rect
centre; `PROBE_AX` reading `Accessibility.getPartialAXTree` per node;
`PROBE_MEDIA` setting emulated media features. The `dx`/`dy` offsets are
not optional here: Bootstrap's switch label is a 0 x 2.5 box whose visible
track is painted by `::before` 46.9px to its LEFT, so a click at the
label's rect centre lands on empty page and measures a perfectly good
control as dead. My first navigation run reported exactly that before I
added the offset.

Server state, read before the first run and again after the last: 53
`refract.*` keys, `refract.accent` still `purple`, and NO `own*` or
`webgl*` key at either reading. Nothing this lane did reached the server;
every `configureUISetting` in every run was swallowed and counted.

---

## 1. Verdict

Yes, this switch shelf is safe to offer as the default: the fix lane's
regroup landed intact, every one of the fourteen live switches writes its
own key and flips its own state in the same tick, the two switches that
cannot act are genuinely inert (disabled, untabbable, zero mutations on a
real mouse click on the track), and twenty-plus loads at five widths in
both modes reported zero uncaught errors and zero rows overflowing. What
would embarrass the author first is that the two rows the fix lane
quietened are now the least legible text in the panel: the help that
explains why the Tag page and Group page switches cannot act measures
**2.87:1 in light and 3.10:1 in dark**, against 3.9's 4.5:1 reading floor,
because a 0.62 opacity was multiplied into an already-muted ink.

Second on that list, and cheaper to fix: the Previews drawer forgets it
was open every time you leave the page and come back, while the Card
customiser two rows above it remembers. The copy on all nine rows tells
you to go and look at another page, which is the one journey that makes
you reopen the drawer by hand each time.

Nothing here loses data, nothing writes without a click, and every switch
falls back to what the user already has.

---

## 2. Re-verification of round 1

Every row re-run by the review's own steps on the deployed build. My own
number is beside the lane's where there is one.

| # | Round-1 finding | Verdict | Evidence |
|---|---|---|---|
| S1 | Nine previews shelved under "Things I'd never pick myself ... enable at your own aesthetic risk" | **Closed** | Nine rows now sit in a second `<details class="refract-suggestion-box refract-previews-box">` with its own summary; the Suggestion Box keeps the taste line and now holds six taste rows. Both drawers closed on five cold loads |
| S2 | Two of the nine cannot act on any Stash and still flip, write and sync | **Closed** | Tag and Group inputs report `disabled: true`, are absent from the tab order (7 tabbable switches in the drawer, not 9), and a real mouse click on the track produced 0 key writes and 0 mutations on both passes. The reason sits at the switch. See N1: the fix introduced a contrast failure |
| S3 | The nine split down the middle by four unrelated switches | **Closed** | Nine contiguous rows, two labelled bands, the four unrelated switches left in the Suggestion Box |
| S4 | Every label names the implementation | **Closed**, one row regressed later | No "WebGL", "canvas", "DOM nodes", "override point", "Owned" or "(preview)" in any of the nine labels or texts. "Classic scene card" is legitimate: Classic is a user-visible option in the customiser. But the entity-grids row was rewritten after the copy pass and reintroduces an internal phrase; N3 |
| S5 | "Owned home page" filed with the wrong family | **Closed** | Now "Home page rows", first row of "Lists drawn in one piece" |
| S6 | Six of nine never say when the change lands | **Closed, and the claim is true** | All nine end "Takes effect the next time ...". Measured on one session with no reload: switch on, client-side route to `/performers/6` renders `.refract-pr`; back to settings, switch off, same route renders `.refract-ph` and `.detail-header` |
| S7 | American spelling, and "Group by enabled state" does not name what it groups | **Closed** | "Hide the player's centre controls", "Group plugins by enabled state" |
| S8 | Every switch toggles its key and the write is attempted and swallowed | **Still passes** | 14 of 16 live switches, two passes each: 28 swallowed writes plus the one stash-tv write, every checkbox back to its start, zero errors. Full body read: each write carries `<key>: "1"` then `"0"`. The two inert rows wrote nothing |
| S9 | Switch touch target 43 x 26 at 390 | **Still open, unchanged** | Hit-tested every pixel of the control cell against the label: 43 x 25 at both 1440 and 390 (42 x 25 on the inert row). Round 1 said this belongs in the drift ledger; DESIGN_SYSTEM section 9 still has no such row. N6 |
| S10 | Server UI config holds `refract.ownStudioPage = "1"` | **Closed** | 53 `refract.*` keys, no `own*`/`webgl*` key, read before and after my runs |
| S11 | No switch shows keyboard focus, and none has an accessible name | **Closed, both halves** | Ring: on Tab into a switch, `:focus-visible` matches and the LABEL's `::before` computes `outline: rgb(192,132,252) solid 2px` at offset 2px; counted in the rendered PNG and seen in the crop. Names: `Accessibility.getPartialAXTree` over all 17 controls in the section returns `role: checkbox` (`textbox` for Custom logo) with the row's own label as the name, 0 of 17 unnamed, and both inert rows also report `disabled: true`. Round 1's before figure was 16 of 16 unnamed. New gap in what was NOT fixed: N5 |
| R1 | Performer biography renders as one clipped line | **Closed** | Performer 257: 3,710 chars, `pre-wrap`, 14px, `clientWidth` 546 == `scrollWidth` 546, 51 line boxes, `overflow: visible`. Performer 6: 690 chars, 10 lines. Performer 45: 937 chars, 16 lines (the lane's log says 13; both are unclipped, and `scrollWidth == clientWidth` either way, so the difference is measurement, not defect) |
| R7 | Scene metadata strip and its switch | **Re-verified after the row moved** | The row is now at top level, row 2. `/scenes/103836`, key pinned: `refract.hideSceneMeta` "0" gives `body.refract-hide-scene-meta` false, strip `display: flex`, height 46.3; "1" gives the class true, `display: none`, height 0. 46.3 is round 1's own figure |
| R2, R3, R4, R5, R6, R8, R9 | Passes in round 1 | **Not re-run** | Nothing the two fix lanes touched reaches them; R1 and R7 were the two the settings work could have moved. Listed in section 5 |

Tally: **11 of 13 closed, 1 still open (S9, unchanged and inherited from
Bootstrap), 1 still passing (S8).** Nothing regressed elsewhere, and one
fix opened a new failure of its own (S2 to N1).

---

## 3. New findings, ranked by how often a user meets them

### N1. The two inert rows' help text fails the contrast floor, in both modes

**Steps.** `/settings?tab=interface`, any width, either mode. Open
Previews. Read the Tag page or Group page row.

**Measured**, 1440x1000, the ink composited over the ground read out of the
rendered PNG (the panel is translucent, so `getComputedStyle` on the
ancestors is not the ground):

| element | mode | declared ink | opacity chain | effective alpha | ratio |
|---|---|---|---|---|---|
| live row help | dark | `rgba(255,255,255,0.55)` | 1 | 0.550 | 5.60 |
| **inert row help** | **dark** | `rgba(255,255,255,0.55)` | **0.62** | **0.341** | **3.10** |
| live row help | light | `rgba(0,0,0,0.65)` | 1 | 0.650 | 6.91 |
| **inert row help** | **light** | `rgba(0,0,0,0.65)` | **0.62** | **0.403** | **2.87** |
| inert row heading | dark | `rgba(255,255,255,0.92)` | 0.62 | 0.570 | 6.13 |
| inert row heading | light | `rgba(0,0,0,0.88)` | 0.62 | 0.546 | 4.67 |
| inert reason note | dark | `rgba(255,255,255,0.55)` | 1 | 0.550 | 5.80 |
| inert reason note | light | `rgba(0,0,0,0.65)` | 1 | 0.650 | 6.92 |

The rule is
`#refract-settings-section .setting.refract-setting-inert > div:first-child .sub-heading { opacity: 0.62 }`
in `11_misc_tail.css`. It is applied to ink that is already at 0.55 and
0.65 alpha, so the two multiply. The heading survives because it starts at
0.88 to 0.92; the help does not.

**What happened.** At 11.2px the light-mode help on those two rows is
barely there. The screenshot shows it as clearly weaker than the row above
it, which is what the number says.

**What should happen.** The row that is quietened is still the row that has
to explain itself. Quieten the heading and the switch and leave the help at
its normal ink, or dim the help to a value measured against the floor
rather than a value multiplied into one.

**Rule.** 3.9: reading text 4.5:1, secondary text 3:1, and "quieter than
the floor is possible, but only as a listed exemption in the drift ledger
with its reason". There is no such row. 10.3's light-mode item asks for a
contrast number, not a look. 6.22.2 allows this state to be quiet; it does
not allow it to be unreadable.

**Fix.** Design, one decision; build, one declaration.

### N2. The Previews drawer forgets it was open; the customiser beside it remembers

**Steps.** `/settings?tab=interface`, 1440x1000, dark. Open Previews with a
real click on its summary. Turn on Scene page and Performer page. Go to a
performer. Come back with the browser back button.

**Measured**, one session, real mouse throughout:

| step | drawers | rows | Scene page |
|---|---|---|---|
| drawer opened | customiser=true, Suggestion Box=false, **Previews=true** | 20 | off |
| Scene page on | customiser=true, Suggestion Box=false, **Previews=true** | 20 | on |
| Performer page on | customiser=true, Suggestion Box=false, **Previews=true** | 20 | on |
| on /performers | section absent | | |
| back on settings | customiser=true, Suggestion Box=false, **Previews=false** | 20 | on, `localStorage` "1" |

The drawer survives a switch being flipped inside it, which was the risk
the customiser's own comment describes; it does not survive a navigation.
`refract.customiserOpen` (`CUSTOMISER_OPEN_KEY`, local only) is why the
customiser comes back open, and the two `<details>` beside it have no
equivalent and no `open` prop.

**What happened.** Every one of the nine rows says "Takes effect the next
time you open a scene / a performer / the home page". A user following that
instruction leaves the page, and returns to a closed drawer, and has to
find and reopen it before the next switch. On a phone, where the section is
5,983px tall with the drawers open, this costs the scroll back down as well.

**What should happen.** The three drawers behave the same way. The
customiser's own comment already says why an uncontrolled `<details>` is
the wrong answer in this panel.

**Rule.** 6.6 and the consistency P-rules generally; more directly, the
panel already made this decision once and did not apply it to the two new
siblings.

**Fix.** Build. Two keys beside `refract.customiserOpen`, or one key
holding which drawers are open.

### N3. The entity-grids row breaks the band's copy after the copy pass

**Steps.** Open Previews, read the four rows of "Lists drawn in one piece"
in order.

| row | opens | shared reassurance |
|---|---|---|
| Home page rows | "**Draw** each row of the home page in one piece ..." | "every other row stays exactly as it is" |
| Scene list | "**Draw** the scene list in one piece ..." | "Same toolbar, same filters" |
| Performer list | "**Draw** the performer list in one piece ..." | "Same cards, same toolbar, same filters" |
| Studio, tag, group, gallery and image lists | "**Draws** these five lists in one piece so they scroll smoothly on a big library." | "Everything works as before except the hover lists behind a card's counts, which do not appear yet" |

Three imperatives and one third-person verb in four consecutive rows. The
fourth also drops the "Same cards, same toolbar, same filters" its
neighbour carries and replaces it with a blanket "Everything works as
before except", which is a stronger claim than any other row in the drawer
makes, and it names the missing thing as "the hover lists behind a card's
counts", which is the phrase from `docs/briefs/owned-pages/LEDGER.md`
("Hover popovers behind a card's counts"), not a phrase a user has.

**How it got here.** `d8ca926` (the copy pass) shipped "Draw those five
lists in one piece instead of a card at a time. Same cards, same toolbar,
same filters. The count row under each card is drawn but is not clickable
yet. ..." `83cabd0`, "Settings: entity grids copy from the fix lane",
replaced it with the current text. That commit changed one line of
`refract.js` and did not touch its three siblings, so the band lost its
parallel construction without anything failing.

**What should happen.** Same verb, same shape, same reassurance as the
other three, and the missing thing named as a user would ("the list of
scenes or performers that pops up when you hover a count").

**Rule.** 6.21, a control says what it does, in the user's vocabulary. The
consistency point is 3.5 rule 3 applied to words: a set of four rows that
are one idea should read as one idea.

**Fix.** Design (copy), one string.

### N4. At 807 and narrower, the two inert switches sit at the left edge and every other switch at the right

**Steps.** `/settings?tab=interface` at 807, 600 or 390, either mode. Open
Previews and scroll through the nine rows.

**Measured**, track left edge (the `::before` box, which is the thing you
see and click), against the row's own box:

| width | row | track left | row spans | |
|---|---|---|---|---|
| 390 | Studio page (live) | 262.5 | 65.6 to 324.4 | right edge |
| 390 | **Tag page (inert)** | **65.2** | 65.6 to 324.4 | **left edge** |
| 600 | Studio page | 472.5 | 209.6 to 534.4 | right edge |
| 600 | **Tag page** | **209.2** | 209.6 to 534.4 | **left edge** |
| 807 | Studio page | 679.5 | 261.3 to 741.4 | right edge |
| 807 | **Tag page** | **260.9** | 261.3 to 741.4 | **left edge** |
| 968 | Studio page | 840.5 | 301.6 to 902.4 | aligned |
| 968 | Tag page | 840.5 | 301.6 to 902.4 | aligned |

At 390 that is a 197px jump between one row and the next, in a stacked
column where every other switch is in the same place. It reads as a
different kind of control rather than a quietened one.

**Why.** `12_mobile.css` sets `align-items: flex-start !important` on
`.refract-setting-control-why` so the reason note is left-aligned with the
stacked row, which is right for the note; the switch is the note's sibling
inside that same flex column and goes with it. The fourteen rows without a
note have no flex column at all: `.refract-setting-control` computes
`display: block` for them (there is no generic rule giving it `display:
flex`, only an id list in `11_misc_tail.css`), so their switch stays where
Stash's own layout puts it, at the right.

**What should happen.** One position for every switch at a given width.
Given the mobile rule's stated intent ("Stack every row vertically,
controls under their label"), that position should be the left; today it is
the left for two rows and the right for fourteen.

**Rule.** 10.3: "The computed style matches the intent, not just that the
rule shipped." Both halves of this are that case; see N8 for the other
half.

**Fix.** Build, in `12_mobile.css`.

### N5. A row's help text is not associated with its input, so the reason a switch is dead is invisible to a screen reader

**Steps.** Tab through the Previews drawer with a screen reader, or read
the accessibility tree.

**Measured**, `Accessibility.getPartialAXTree` over all 17 controls in the
section:

| | value |
|---|---|
| controls | 17 |
| named | 17 of 17 (this is S11 closed) |
| name source | the input's own `aria-label`, which is the row's `<h3>` text |
| `aria-describedby` on any input | none |
| `aria-labelledby` on any input | none |
| inert rows' `disabled` in the tree | true, both |

So a screen-reader user hears "Tag page, checkbox, unchecked, dimmed" and
never hears "No Stash release supports this yet", nor any of the 189 to 396
characters of help that every sighted user gets. The reason note is a bare
`<span class="refract-setting-why">` with no id and no relationship to the
input, and the `.sub-heading` is the same.

This is the half of S11 the fix did not reach, and the inert rows are the
place it matters most, because for them the help is not extra context, it
is the whole explanation of why the control will not move.

**What should happen.** `refractSettingRow` already spends the label once
on the `<h3>` and once on `aria-label`; it can spend the help the same way.
An `aria-describedby` pointing at the sub-heading, and at the reason note
where there is one, is the same one-helper fix for all seventeen controls
that the name was.

**Rule.** 10.3's focus and naming item, and 6.6.

**Fix.** Build, in `refractSettingRow`.

### N6. The switch's touch target is still 43 x 25 at 390, and the drift-ledger row round 1 asked for was never filed

**Measured** by hit-testing every pixel of the control cell against the
label (the `::before` is what receives the click; the input is
`position: absolute; opacity: 0; z-index: -1` and is never hit):

| width | row | hit box |
|---|---|---|
| 1440 | Studio banner | 43 x 25 |
| 1440 | Scene page | 43 x 25 |
| 390 | Studio banner | 43 x 25 |
| 390 | Scene page | 43 x 25 |
| 390 | Tag page (inert) | 42 x 25 |

Round 1 measured 43 x 26 and wrote: "it is not new in 1.25 and not this
release's to fix; it belongs in the drift ledger rather than in a lane's
backlog." DESIGN_SYSTEM section 9 has no row for it, and neither does
`docs/briefs/owned-pages/LEDGER.md`. The finding was accepted and then
lost.

**Fix.** Housekeeping: one drift-ledger row, dated, with the reason (this
is Bootstrap's `custom-switch` as Stash ships it, shared with every Stash
setting).

### N7. The Group page's reason names a version, but the mechanism reads the component registry

**Steps.** Open Previews, read the Group page switch's note: "Needs a Stash
newer than 0.31.1".

`refractReadPagePoints` asks `PluginApi.utils.loadComponents` to pull the
Tags and Groups chunks and then reads `PluginApi.components` for `TagPage`
and `GroupPage`. That is a capability read, not a version test, and the
build log is explicit that the point is why: "The day a release ships those
points the switches come alive with nothing here to edit." The theme's own
console on this build says where the point comes from: "GroupPage not
patchable on this Stash ... The override point arrives upstream in
3050d900 (PR 6967)".

So the note promises something the code does not check. A user on a release
newer than 0.31.1 that has not landed PR 6967 reads a note telling them to
upgrade, upgrades, and finds the switch still inert. The Tag page's note
("No Stash release supports this yet") does not have this problem, because
it makes no version claim.

**What should happen.** Say what is true of the machinery: this Stash
cannot hand the group page over yet. The version number adds nothing a user
can act on, which is the same argument the copy pass used to remove "Needs
Stash 0.28 or newer" from the other rows.

**Fix.** Design (copy), one string.

### N8. Two CSS rules for this panel match nothing they were written for

Invisible today except as the cause of N4, but both are the 10.3 case and
both will mislead the next person in the file.

1. `12_mobile.css:125`,
   `#refract-settings-section .refract-setting-control { justify-content: flex-start !important }`.
   For fourteen of the sixteen switch rows the element computes
   `display: block`, so `justify-content` decides nothing. For the two it
   does reach (Studio banner, View-mode minimiser) it LOSES: measured at
   390 those two compute `justify-content: flex-end`, because
   `11_misc_tail.css`'s id-scoped rule carries `!important` at higher
   specificity inside the same cascade. So the phone rule's stated purpose
   ("Stack every row vertically, controls under their label") is achieved
   for no switch row at all.
2. `11_misc_tail.css:1008-1013`, the right-align id list, names six rows.
   Three of them (`plugin-refract-perf-card-hover`,
   `plugin-refract-perf-card-style`, `plugin-refract-flourish`) no longer
   exist as `.setting` rows in the panel; they moved into the customiser.
   Thirteen rows that do exist, including all nine previews, Lite mode and
   Scene metadata, are not in the list.

**Fix.** Build. A generic `.refract-setting-control` rule instead of an id
list is the shape the row helper already implies.

### N9. Nothing in the panel says that a preview changes what the keyboard does

The `rating-keybinds` lane shipped two deliberate divergences from Stash on
the five owned pages, both recorded in its build log:

- "The page wins its keys back from the lists ... The cost is that a tab
  list's own 'edit selected' `e` is dead on an owned page."
- "No key fires while a modal is open", where Stash leaves `e`, `d d` and
  the rating sequence live under a Bootstrap modal.

Neither appears anywhere in the settings copy, and I found no keybinding
note of any kind in the section (all 20 rows and three summaries read; the
strings are in section 5). The Previews summary's fourth guarantee is
"editing always uses Stash's own forms", which is true of the form and
silent about the shortcut that reaches it.

I did not re-measure the divergences: they were measured on that lane's own
fixture at `:9996` and the brief keeps me off dev plugins on the user's
Stash. What I am reporting is that they are user-visible behaviour changes
gated by these switches with nothing at the switch that mentions them.

**What should happen.** Either a clause in the Previews summary (one
sentence, since it is true of all five page rows) or a ledger row saying
the divergence is accepted as unstated. It is a judgement call, not a bug.

**Rule.** 6.21 (a control says what it does) and P6 (nothing Stash could do
before becomes impossible) read together.

**Fix.** Design, or a ledger row.

### N10. The Previews summary's last guarantee is looser than it reads

"None of them changes anything in your library, and editing always uses
Stash's own forms." The five owned page rows carry their own rating
control, favourite control, O counter and, on the group and tag pages, a
delete confirmation, all of which write. They write the same values through
the same mutations as Stash's own inline controls do, so the sentence's
intent holds; but read cold, next to "Each one is off until you turn it
on", it reads as "this preview never writes".

Lowest-ranked thing in this report. Worth half a sentence if the summary is
edited for N9 anyway.

---

## 4. The ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that name this surface, checked
on the deployed build.

- **"Hover popovers behind a card's counts are absent on every canvas grid
  ... Listed in the settings copy and the console."** Still true; the
  settings copy does list it. The wording it is listed in is N3.
- **"Retired `refract.pcHideRating` key still read in refract.js; remove in
  1.25.1 with its settings row."** Half stale, and worth correcting so the
  1.25.1 lane does not go looking for a row that is not there. There is no
  settings row: the `CARD_ELEMS` entry carries `noop: true` and is filtered
  out of the chip UI in three places, and I confirmed on the live panel
  that the performer card's four hover zones offer Name, Tier ribbon, Flip
  tab, Country, Stat pills, Rank badge, Ascended score and Add stat, and no
  Rating banner. What actually remains is the `CARD_ELEMS` entry, the boot
  migration that reads it, and the fact that the key is still written to
  the server on every settings write: one toggle of any switch sends the
  whole 62-key `refract` object, `refract.pcHideRating` included.

New rows this review would add:

- **The switch touch target is 43 x 25** (44px floor missed on the short
  axis), inherited from Bootstrap's `custom-switch` as Stash ships it and
  shared with every Stash setting. Round 1 accepted this as a drift row and
  it was never filed. N6.
- **The three drawers in this panel do not agree about remembering their
  open state.** If N2 is fixed the row goes away; if the asymmetry is a
  decision, it should be a dated one.
- **The Previews drawer's 2 per cent white fill is inert in light mode.**
  `.refract-suggestion-box { background: rgba(255,255,255,0.02) }` measures
  the same value in both modes, so in light the drawer is delineated by its
  border alone. This is one instance of section 9's "Light fill overrides"
  row, which says these 26 fills are deliberately retired surface by
  surface; the new drawer is now one of the surfaces. Not a finding on its
  own: the border is `var(--glass-border)` and does flip.

---

## 5. What passed, so the fix lane does not re-verify it

- **Structure, five cold loads, byte-identical each time**: 20 `.setting`
  rows, three `<details>` (customiser open, Suggestion Box closed, Previews
  closed), 9 rows inside Previews, bands "Pages Refract draws itself" and
  "Lists drawn in one piece", both inert rows with their notes, section at
  child index 0 of the Interface tab at y=112, `documentElement.scrollWidth
  - clientWidth` = 0, zero errors, one swallowed write (stash-tv).
- **The toggle battery**: all 16 switch rows, on then off. Fourteen flip,
  write their key, and fire exactly one swallowed `configureUISetting`
  each; the full body of each write carries that key at "1" then "0". The
  two inert rows flip nothing, write nothing and fire nothing. 28 swallowed
  writes plus one, zero reaching the server, zero errors.
- **Immediate effect where the copy claims it.** Body class flips in the
  same tick with no reload for Lite mode (`refract-lite`), Scene metadata
  (`refract-hide-scene-meta`), Studio banner, Active-filter chips and Hide
  the player's centre controls. Accent colour applies instantly as its help
  says: three swatches clicked, `body` class and `--accent` both changed on
  each (purple `#a855f7` to blue `#3b82f6` to yellow `#eab308` and back).
  Group plugins by enabled state and View-mode minimiser write their key
  and carry no body class, which matches their copy: neither claims to act
  on this page.
- **The nine previews take effect on the next navigation, both ways**, with
  no reload, and the settings section rebuilds itself on the return leg
  with all 20 rows and the switch states intact.
- **Keyboard.** Tab order from Lite mode runs Scene metadata, the
  customiser summary, then the customiser's own controls, and every stop
  matches `:focus-visible` with `outline: rgb(192,132,252) solid 2px`.
  Space toggles a focused switch and writes the key; Enter does not, which
  is native checkbox behaviour and matches every other Stash setting.
  Disabled inputs are not focusable, so the two inert rows cannot be
  reached or flipped from the keyboard at all. On a summary: Enter opens,
  Space closes, Escape does nothing, ring visible throughout.
- **Real hover**, exercised with a real pointer, which round 1 could not
  do: the Previews summary's wash goes `rgba(0,0,0,0)` to
  `rgba(255,255,255,0.03)` and its chevron 0.35 to 0.65 opacity. The
  customiser's zones light their chips on hover and the hint changes from
  "Hover a region of the card to change what sits there" to "Click anything
  on the card to change it"; scene card zones give Rating banner / Tier
  ribbon / Studio logo, Performers / Title, Duration / O count / Tag count,
  and performer card zones give Name, Tier ribbon, Flip tab, and Country /
  Stat pills / Rank badge / Ascended score / Add stat.
- **The card preview's fallback.** With every preview data query rejected
  (`pre-preview-fail.js`), the panel renders the mock pair ("Example Scene",
  "Jane Example") in a box of exactly the same size as the real one, 440 x
  253.4 in both cases, with the Shuffle and Plain card controls present and
  zero errors. 6.22.2's "resolving must hold the slot's dimensions" is met.
- **Clicks inside the preview do not escape.** The 13 `a[href]` in the card
  preview are tab stops, and both a real mouse click and a keyboard Enter on
  `a.scene-card-link` left the page on `/settings?tab=interface` with the
  section still mounted. The swallow is not mouse-only.
- **Resize**, 1440 / 968 / 807 / 600 / 390, dark and light, drawers open:
  `documentElement.scrollWidth - clientWidth` = 0 and 0 of 20 rows
  overflowing in all ten cells, zero errors in all ten. Rows go
  side-by-side above 968 and stacked at 807 and below. The reason note
  right-aligns under the switch at 968 and above and left-aligns with the
  stacked row below, as designed (the switch going with it is N4).
- **Lite mode**, dark and light, with the class genuinely held: 20 rows,
  zero overflow, zero errors, nothing in the drawer changes because it
  carries no blur and no animation.
- **`prefers-reduced-motion: reduce` and
  `prefers-reduced-transparency: reduce`**, both emulated together: every
  measured value on the drawer, its summary, its body, the band and the
  inert track identical to the unemulated run. The defined behaviour is
  "nothing changes", which P5 allows, because there is nothing here to
  strip.
- **Accessible names**: 17 of 17 controls named, correct roles, both inert
  ones reporting `disabled: true`.
- **The type ladder.** Eight size/weight pairs across five sizes in the
  whole section, excluding Stash's own preview cards: 11.2/400 (28),
  17.5/600 (19), 11.2/600 (15), 10.08/600 (11), 10.08/400 (7), 14/600 (3),
  10.08/500 (3), 9.8/400 (1). Every size is a scale token except the single
  9.8px, which is Bootstrap's `code` inside the Custom logo help, not a
  Refract literal. The band eyebrow is the 6.13 recipe exactly: 10.08px
  (`--fs-xs`), 600, 0.8064px (`--track-eyebrow`), uppercase, `--text-muted`,
  quieter than the 17.5px/0.92 headings it introduces (P1). The band labels
  are sentence case in the source and uppercased by CSS, which is 6.21's
  own rule rather than a violation of it.
- **The capability read is a capability read.** The two inert rows are
  inert because `PluginApi.components` has no `TagPage` or `GroupPage`
  after the lazy chunks are pulled, and they were inert on all five cold
  loads with no flash of a live state.
- **Voice, everything except N3 and N7.** The nine texts carry no
  implementation words, all nine say when the change lands, both new band
  labels are plain, and the drawer summary states the four shared
  guarantees once so the rows do not repeat them. Help text across the nine
  totals 2,312 characters against round 1's 3,437; longest row 396
  (Group page), shortest 189 (Performer page).

---

## 6. What I could not exercise, and why

- **The two inert previews' actual surfaces.** No Stash exists on which the
  tag or group page override point is present, so nothing about those two
  pages was measured. Only the switch's inertness was.
- **The `rating-keybinds` divergences on the user's own Stash.** That lane
  built its own fixture on `:9996` precisely because a dev plugin here is
  loaded by every reviewer's probe. I report N9 from its build log and from
  the absence of any keybinding copy in the panel, not from my own key
  presses.
- **The eight accent presets and the seven light presets.** Every contrast
  number in section 3 is the purple preset, which is what this box is set
  to. N1's inert-help ratio is an opacity multiplied into a neutral ink, so
  it does not move with the accent, but I did not sweep the presets.
- **R2 to R6, R8 and R9** were passes in round 1 and neither fix lane
  touched their code. Not re-run. R1 and R7 were the two the settings work
  could plausibly have moved, and both were.
- **A real touch device.** The 43 x 25 figure is a hit test in a headless
  Chrome at DPR 1, not a finger.
- **The customiser in depth.** I exercised its two card tabs, its four
  hover zones per card type, its chips' accessibility (`role="switch"`,
  `aria-checked`, `aria-label`, `aria-disabled` all present and correct),
  its Shuffle and Plain card buttons, its tab stops and its fallback. The
  looks presets, the slot editor and the back-of-card flip were not
  systematically walked; they are not new in this release and not what the
  round-1 review raised.
- **One environment note, not a finding on this surface.** Every scene
  route on this Stash throws twice from `stashUserscriptLibrary`
  (`findScene.performers is not iterable`), and `/performers/6/scenes`
  reports one benign `ResizeObserver loop completed with undelivered
  notifications`. Neither appeared on any settings-only run, and the first
  is already in the ledger's environment notes.
