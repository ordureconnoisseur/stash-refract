# review3-settings

Round 3 on the Refract section of Settings > Interface, on the deployed
1.25.0 candidate. The lane that built it is `settings-regroup`; the lane
that acted on round 2 is `settings-fixes-2`
(`docs/briefs/settings-fixes-2/BUILD_LOG.md`); the round-2 review is
`docs/briefs/review2-settings/REVIEW.md`.

Rig: own copies of `probe.js` and `stamped.sh` on port 9248,
`PROBE_LANE=review3-settings`, every run carrying `pre-errs.js`,
`pre-logs.js`, `pre-guard.js`, `pre-clear.js` and one seed. Build measured
throughout: deploy dir `C:\Users\ethork\.stash\plugins\refract\`,
`refract.js` md5 `39986e38fe51f04d905c45cef64572b1`, identical to the tree
at `8596f2a` with `\r` stripped; harness fingerprint of the deploy dir
`cf42ddf8e881` on every run in this report. `entity-pages` has since moved
to `875d014`, docs-only, so the tree is ahead of the deployed build by
nothing that runs.

Two things about the rig, said out loud because numbers depend on them.

- **One extra prescript of my own**, appended after the seed:
  `pre-r3-bodycap.js`. It wraps `fetch` and `XMLHttpRequest.send` a second
  time, AFTER `pre-guard.js`, and records the full body of every
  `configureUISetting` call. The guard still swallows and still counts;
  this only records. It exists because the shared guard truncates a body at
  160 characters and the settings write measured here is 1,626 characters
  long, so the claims under test (no `refract.pcHideRating`, no drawer key)
  are not answerable from `window.__swallowedOps` alone. Nothing else in
  the shared rig was copied or changed.
- **The toggle battery ran twice, under two different seeds.** A seed pins
  one key on `Storage.prototype`, which makes that one switch look inert.
  Battery A carried `pre-ownScenePage-off.js` and is valid for fifteen
  rows; battery B carried `pre-own-off.js` and is valid for the Scene page
  row. Between them all sixteen switches are covered and every run carried
  exactly one seed.

Server state, read before the first run and again after the last: **52**
`refract.*` keys, `refract.accent` still `purple`, `refract.lightMode`
still `0`, and no `own*`, no `webgl*`, no `*Open` and no
`refract.pcHideRating` at either reading. Nothing this lane did reached the
server; every `configureUISetting` in every run was swallowed and counted.

---

## 1. Verdict

Yes, this switch shelf is safe to ship as the default: nine of the ten
round-2 findings are closed on the deployed build by my own measurements,
the two inert rows are still genuinely inert under a real pointer, all
sixteen switches now sit in one position per width in both modes, and
twenty-five loads across five widths, two modes, lite and reduced motion
reported zero uncaught errors and zero horizontal overflow of the document.
What would embarrass the author first is the very first row of the panel:
**"Accent colour: click a swatch to apply instantly. Saved per browser."**
is not true on this build. The accent is in `REFRACT_SYNC_KEYS`, every
settings write carries `refract.accent`, and the server holds it right now,
so a user who reads that line and sets a different accent on their laptop
gets it on their phone as well, which is the opposite of what they were
promised.

Second, and the thing a reviewer sees rather than reads: closing round 2's
N1 by taking the dimmer off the inert rows' help left the help and the
switch's own reason note at exactly the same ink, and their two columns
share an edge. On the Group page row at 1440 the help's last line ends
**1.0px** from the note, so "its blurred background image" and "Your Stash
cannot hand this page over yet" read as one run-on sentence.

Nothing here loses data, nothing writes without a click, every switch falls
back to what the user already has, and the two rows that cannot act say so
without naming a version number they cannot check.

---

## 2. Re-verification of round 2

Every finding re-run on the deployed build by the round-2 review's own
steps and numbers. My own figure is beside the lane's where there is one.

| # | Round-2 finding | Verdict | Evidence |
|---|---|---|---|
| N1 | Inert rows' help fails the contrast floor: 3.10:1 dark, 2.87:1 light | **Closed** | The `opacity: 0.62` rule now names `h3` only. Measured from the RENDERED PNG, ink core against the region's modal ground: inert help **5.51:1 dark** (ground `rgb(32,32,32)`, ink `rgb(150,150,150)`) and **5.96:1 light** (ground `rgb(254,254,254)`, ink `rgb(99,99,99)`), identical to a live row's help on the same screen (5.51 and 5.96). Inert heading 6.16:1 dark and 4.70:1 light, both over the floor and both visibly quieter than a live heading's 13.55 and 16.20. The opacity chain on the help computes 1 in both modes. The fix lane's own 5.86 / 6.95 are the declared alpha composited over the ground; 5.51 / 5.96 are the strokes as painted. Both clear 4.5. See R2 below: closing this made a layout problem legible |
| N2 | The Previews drawer forgets it was open | **Closed, both directions** | One session, real pointer: cold load `[customiser true, Suggestion false, Previews false]`; both opened; Performer page switched on; client-side route to `/performers`, section absent; `history.back()`, **`[true, true, true]`** with all 20 rows and the switch still on. `refract.previewsOpen` and `refract.suggestionsOpen` both `"1"` in `localStorage`. Boot is controlled too, in both directions: seeded `previewsOpen=1, suggestionsOpen=0, customiserOpen=0` a cold load renders `[false, false, true]`, and seeded `previewsOpen=0, suggestionsOpen=1` it renders `[true, true, false]`. **The write body carries no drawer key**: the settings write fired on the way is 1,626 characters and 53 to 54 `refract.*` keys, and `refract.previewsOpen`, `refract.suggestionsOpen` and `refract.customiserOpen` are all absent from it, as is `refract.pcHideRating` |
| N3 | The entity-grids row breaks the band's copy | **Half closed, and broken again after the fix by a later commit** | The opening verb and the shared reassurance are restored: all four rows of "Lists drawn in one piece" now open "Draw ..." and the three list rows all carry "Same cards, same toolbar, same filters". But the row's closing sentence is no longer the fix lane's. `592ffae` ("Entity grids switch: say what is not drawn yet"), which lands after `dc85f58`, replaced the tail, and the deployed row now ends **"The list changes as soon as you flip this."** where its three neighbours end "Takes effect the next time ... loads". R3 |
| N4 | Two inert switches at the left edge, fourteen at the right, below 968 | **Closed, both modes, both resize directions** | Track left edge from the label rect plus the `::before` box, sixteen switches, drawers open, resized up (390 to W) in dark and down (1600 to W) in light: at **1440 and 968 one offset, 20.6px from the row's right edge, all 16**; at **807, 600 and 390 one offset, 15.0px from the row's left edge, all 16**. The 197px jump the round-2 review measured at 390 between the Studio page row and the Tag page row is 0. Two distinct absolute track positions remain at every width because a top-level row and a drawer row are different widths; within each, all sixteen agree |
| N5 | No `aria-describedby`, so the reason a switch is dead is invisible | **Closed for all 17 helper-built controls** | `PROBE_AX_SEL` over every input in the section: 17 controls, **17 of 17 named**, correct roles (`checkbox`, `textbox` for Custom logo), both inert rows reporting `disabled: true`. In the DOM, **17 of 17 carry `aria-describedby`, every target id resolves and every target is rendered** with both drawers open. The two inert rows name the note first: `plugin-refract-own-tag-page-why plugin-refract-own-tag-page-help`. The shared `probe.js` prints name, role and disabled but not `description`, so the relation itself is read from the DOM and its targets, not from the AX tree; that is the one half of this I could not take straight off Chrome's tree. R7 is the gap this fix did not reach |
| N6 | Switch touch target 43 x 25, and the drift row was never filed | **Filed, and the filed range is one pixel narrow** | The row is in `docs/briefs/owned-pages/LEDGER.md` under "Inherited from Stash", dated, with the reason and the rule. Re-measured by `elementFromPoint` at every pixel around the control, four rows, two widths, two modes: 43 x 25 and 43 x 26 at 1440, **41 x 25** and 42 x 25 at 390. The filed row says "42 to 43 by 25 to 26"; 41 is outside it. One-word correction, not a finding |
| N7 | The Group page's note names a version the code does not check | **Closed** | Both notes now read "Your Stash cannot hand this page over yet", and both help tails end "until a later Stash release adds it". No version number anywhere in the section: "0.31" appears once, in the Scene page row's "On Stash 0.31, Merge opens Stash's own panel first", which is a statement about the current release rather than an instruction to upgrade |
| N8 | Two CSS rules for this panel match nothing | **Half closed** | The id list is gone: one rule on `.setting > .refract-setting-control` in `11_misc_tail.css:1017` and one in `12_mobile.css:143`, and the phone rule is now the thing that places the switches (measured: all sixteen cells compute `display: flex` with `justify-content: flex-start` at 807 and below, `flex-end` at 968 and above). But **four selectors written for this panel still match nothing**, two of them in the same two files and one of them inside a rule this fix edited. R6 |
| N9 | Nothing says a preview changes what the keyboard does | **Closed as written, and the sentence it added is stronger than the truth** | The summary now ends "Editing always uses Stash's own forms, and so do the keyboard shortcuts." The same build log, two sections later, names two deliberate divergences from Stash's keys on exactly these pages. R5 |
| N10 | The summary's last guarantee is looser than it reads | **Closed, verbatim** | Deployed: "None of them changes your settings or your library on its own; the pages keep the same rating, favourite and delete controls Stash has. Editing always uses Stash's own forms, and so do the keyboard shortcuts." |
| Ledger | `refract.pcHideRating` still in the write body | **Closed, and further than the build log claims** | Flip Lite mode through the guard and read the full body: 1,626 characters, 53 `refract.*` keys, `refract.pcHideRating` **absent**. The stale local value is purged at boot (`localStorage.getItem` returns `null` on a cold load). The build log says "the server copy still holds a stale `refract.pcHideRating: "0"`"; it does not. The server holds 52 keys and that is not one of them, so the follow-up it left for the overseer is already done |
| S2, S8, S11 | Round-1 rows the round-2 review kept open or passing | **All still hold** | S2: a real pointer press and release on the inert Tag track (`PROBE_DRAG` at the track's own centre, 1148,2762) leaves `checked false`, no key, and the swallow count at 1, which is the stash-tv write alone. The same press at the same offset on the LIVE Studio track two rows up flips it, writes `refract.ownStudioPage = "1"` and focuses it, so the null result is the control's, not the click's. S8: 14 live switches, on then off, 28 swallowed writes plus one, every checkbox back to its start, zero errors; the two inert rows fired nothing. S11: 14 of 14 live switches and all three summaries match `:focus-visible` with `outline: rgb(192,132,252) solid 2px` at offset 2px; the two disabled inputs are unfocusable. Space toggles a focused switch and writes its key, Enter does not, both under real `Input.dispatchKeyEvent` |

Tally: **9 of 10 round-2 findings closed, 1 half closed (N8), 1 of the
closed ones broken again downstream (N3), and one closed fix opened a new
problem of its own (N1 to R2).** The three round-1 rows carried into round
2 all still hold. Nothing regressed elsewhere.

---

## 3. New findings, ranked by how often a user meets them

### R1. "Saved per browser" is not true of the accent

**Steps.** `/settings?tab=interface`, any width, either mode. Read the
first row of the Refract section.

**What happened.** The row says "Click a swatch to apply instantly. Saved
per browser." The first half is true and measured: three swatches clicked
with real clicks, `--accent` and the body class change in the same tick,
purple `#a855f7` to blue `#3b82f6` to pink `#ec4899` to red `#ef4444`, no
reload. The second half is false. `refract.accent` is a synced key: every
settings write in this session carried `"refract.accent":"purple"` in its
body, and the server's `configuration.ui.refract` holds
`refract.accent = 'purple'` right now, alongside 51 other keys.

The panel has three keys that genuinely are per-browser, and this build
added two of them: `refract.customiserOpen`, `refract.suggestionsOpen` and
`refract.previewsOpen`, all deliberately outside `REFRACT_SYNC_KEYS` with a
comment saying why. So the panel knows the distinction and states it in the
one place it does not apply.

**What should happen.** Either drop the sentence, or say what is true:
the accent follows the user, not the browser. It matters because it is the
only claim in the panel about where a setting lives, and it is on the row
every user reads first.

**Rule.** 6.21, a control says what it does. P8, never claim knowledge the
theme does not have, read as its converse: never claim a property the
theme does not have.

**Fix.** Design (copy), one string in `refract.js` near line 2973.

### R2. The inert rows' reason note butts against the help text

**Steps.** `/settings?tab=interface`, 1440 or 968, either mode. Open
Previews. Read the Group page row.

**Measured**, `Range.getClientRects()` per line box of the help against the
note's own rect:

| width | row | help box right | note box left | widest help line | gutter | line level with the note |
|---|---|---|---|---|---|---|
| 1440 | Group page | 976.8 | 976.8 | 975.8 | **1.0px** | ends 1.0px from the note |
| 1440 | Tag page | 976.8 | 976.8 | 970.5 | 6.3px | 24.4px |
| 968 | Tag page | 689.8 | 689.8 | 689.1 | **0.7px** | 0.7px |
| 968 | Group page | 689.8 | 689.8 | 673.2 | 16.6px | 19.3px |

The two boxes share an edge exactly (`976.8` is both the help's right and
the note's left), so the gutter is not designed, it is whatever the last
line of a wrapped paragraph happens to leave. On two of the four readings
that is under a pixel.

**Why now.** The note has always sat there, but before N1 the help was at
0.341 effective alpha and the note at 0.550, so the two columns separated
by weight even when they did not separate by space. They are now the same
ink at the same size, 11.2px against 10.08px, and the collision reads as
one sentence: "its compact variant and its blurred background image Your
Stash cannot hand this page over yet". The report adds no files, so the
crop lives in this lane's scratch dir only
(`scratchpad\r3set\shots\n1-inert-dark.png`, and its light twin), and the
line-box numbers above are the claim.

**What should happen.** A stated gutter between the text column and the
control column on rows that carry a note, or the note moved under the
switch clear of the help's last line. The note is the sentence a user needs
before touching the control, which is the fix lane's own argument for
naming it first in `aria-describedby`; it should not read as the tail of
the paragraph beside it.

**Rule.** 3.6 layout, and P7 read the other way round: the panel has 197px
of empty column to the right of the note at 1440 and spends none of it
separating two different sentences.

**Fix.** Build, one declaration in `11_misc_tail.css` beside the
`.refract-setting-control-why` rule.

### R3. The entity-grids row breaks the band's close, after the fix that restored its opening

**Steps.** Open Previews, read the four rows of "Lists drawn in one piece"
in order.

| row | opens | closes |
|---|---|---|
| Home page rows | "Draw each row of the home page in one piece ..." | "Takes effect the next time you open the home page." |
| Scene list | "Draw the scene list in one piece ..." | "Takes effect the next time a scene list loads." |
| Performer list | "Draw the performer list in one piece ..." | "Takes effect the next time a performer list loads." |
| Studio, tag, group, gallery and image lists | "Draw those five lists in one piece ..." | **"The list changes as soon as you flip this."** |

The fix lane shipped "Takes effect the next time one of those lists loads."
`592ffae`, later, replaced the whole tail with "Three things are not drawn
yet: the hover lists behind a card's counts, a studio's logo on gallery and
image cards, and the moving preview on image cards. The list changes as
soon as you flip this."

The three-gaps sentence is an improvement and matches the console exactly
(the theme's own log on this build names the same three). The closing
sentence is the problem, on two counts.

1. **It is the only one of the nine rows that does not answer round 1's S6
   in the band's own words.** Three neighbours say when the change lands in
   one shape; the fourth says it in another.
2. **From the only place the switch exists, there is no list on screen.**
   The commit's own message says the claim is measured ("the grid swaps on
   the current route within 2.5s in both directions"), and I do not dispute
   the mechanism, but the control lives on `/settings?tab=interface`, where
   nothing the sentence refers to is visible. What a user actually
   experiences is the same as the other three rows, which I measured: flip
   it on, click through to `/studios`, and the canvas grid is drawn (1
   canvas, 0 DOM cards, `[refract-entitygrids] studio: drawing the WebGL
   grid`, zero errors).

**What should happen.** Keep the three named gaps. Close on the band's
shape, and if the no-reload behaviour is worth stating, state it as the
extra it is rather than in place of the answer the other three give.

**Rule.** 6.21 and 3.5 rule 3 applied to words, which is the argument round
2 made and the fix lane accepted.

**Fix.** Design (copy), one sentence.

### R4. At 390 the Custom logo field is the one control that does not fit its row

**Steps.** `/settings?tab=interface` at 390, either mode. Open the
Suggestion Box, scroll to Custom logo.

**Measured**, 390x844, dark and light identical:

| | value |
|---|---|
| row content box | 65.6 to 324.4, 258.8 wide |
| control cell | 228.8 wide, `display: flex` |
| input | `min-width: 252px` (18rem), border box 252 |
| input right edge | **332.6**, 8.2px past the row |
| row `scrollWidth` vs `clientWidth` | 267 vs 259 |
| document `scrollWidth - clientWidth` | 0 |

It is the **only one of the twenty rows that overflows its own box at any
width in either mode**, and the only one at 390; at 600, 807, 968 and 1440
the count is 0. The document does not scroll horizontally and there is no
scrollbar, so this is a row that sticks out to the panel's border rather
than a broken page: the field's right edge lands 8px past where every
heading and every help paragraph above it stops, and 25px from the drawer's
own border.

**Why.** `11_misc_tail.css:1074`, `.refract-logo-input { min-width: 18rem
!important }`, with the comment "Wider min-width so URLs are readable". The
phone sheet overrides `max-width` on the accent swatches and the chip grid
but nothing overrides this `min-width`. It predates `settings-fixes-2`;
the cell was already `display: flex` under the old id list, which named
`plugin-refract-custom-logo`. What is new is that round 2 reported "0 of 20
rows overflowing in all ten cells" and this row was one of the twenty.

**What should happen.** A `min-width: 0` or `min-width: 100%` arm in
`12_mobile.css`, so the field is as wide as the column it lives in.

**Rule.** 10.3, "survives at the stacked or narrow width", and the platform
note in CLAUDE.md about inset by padding on `width: 100%` border-box
containers, which is the same failure one level down.

**Fix.** Build, one declaration in `12_mobile.css`.

### R5. The summary now promises keyboard parity that the same build log says is not there

**Steps.** Open Previews, read the last clause of the intro.

Deployed: "Editing always uses Stash's own forms, and so do the keyboard
shortcuts."

`docs/briefs/settings-fixes-2/BUILD_LOG.md` section 9, under the heading
"The two divergences the last clause is not telling the user about", names
both, from `docs/briefs/rating-keybinds/BUILD_LOG.md`:

1. On an owned page `e` means edit this entity, so a tab list's own "edit
   selected" `e` is dead there.
2. No key fires while a modal is open, where Stash leaves `e`, `d d` and
   the rating sequence live under a Bootstrap modal.

Round 2's N9 was that the panel said nothing about the keyboard. Silence
was a gap. An affirmative "and so do the keyboard shortcuts" is a
statement, and on two named behaviours it is wrong. The fix traded an
omission for an inaccuracy, and the lane's own ruling was "one sentence in
the intro saying keyboard shortcuts on the owned pages follow Stash's, with
the two deliberate divergences named in the build log rather than the UI",
which is a decision to state a thing the lane knew to be qualified.

I did not re-measure the divergences. That lane built a fixture at `:9996`
precisely so a dev plugin would not be loaded by every reviewer's probe,
and the brief keeps me off dev plugins on the user's Stash. What I am
reporting is the mismatch between a sentence in my surface's copy and the
document that shipped it.

**What should happen.** Either qualify the clause ("and the keyboard
shortcuts are Stash's, except that on these pages `e` always edits the page
you are on and no shortcut fires while a dialog is open"), or drop the
clause and take a ledger row saying the divergence is accepted as unstated.
The one thing that should not stand is a flat claim of parity.

**Rule.** 6.21, and P6 read with it: a preview may change what a key does,
but the switch may not say it does not.

**Fix.** Design, or a ledger row.

### R6. Four selectors written for this panel still match nothing, one of them inside a rule the N8 fix edited

Invisible to a user; this is the 10.3 case and it will mislead the next
person in the file, which is the argument round 2 made and the fix accepted
for the id list.

Swept every rule in the document whose selector names this panel, at 1440
and at 390, both drawers open: **38 rules, 34 match, 4 do not.**

| file:line | selector | why it cannot match |
|---|---|---|
| `11_misc_tail.css:1324` | `.refract-card-elems` | the string `card-elems` does not appear anywhere in `refract.js`, 0 occurrences |
| `11_misc_tail.css:1635` | `.refract-card-elems-setting` | same |
| `12_mobile.css:162` | `#refract-settings-section .refract-card-elems` | same |
| `12_mobile.css:171` | `.refract-accent-swatches, .refract-dock-grid, .refract-card-elems` | the third selector of three; the rule lives because of the first two |

`87a9439` ("Card customiser: act on the critique") removed the class from
`refract.js`; the four CSS references stayed. `12_mobile.css:171` is inside
the block `047363b` rewrote for N4, and the commit added
`.refract-card-elems` to that list rather than dropping it. The comment
above `11_misc_tail.css:1324` still describes the element as live
("Element chips in the customiser (Scene / Performer card elements rows)").

The fifth is an **empty at-rule**: `11_misc_tail.css:1649`,
`@media (max-width: 800px) { }`, with nothing in it.

The one rule my sweep flagged that is NOT dead:
`.refract-dock-grid-item.is-blocked` matches nothing on this configuration
because no dock item is blocked, but `refract.js:511` mints the class. It
is a state rule, not a stale one.

**Fix.** Build, four selectors and one empty block.

### R7. The accent row is the one row the helper does not build, and it shows

**Steps.** Tab into the accent swatches, or read the accessibility tree.

`PROBE_AX_SEL` over the nine buttons in `.refract-accent-swatches`: nine
`role: button`, all named ("Orange", "Blue", "Pink", "Red", "Yellow",
"Purple", "Green", "Teal", "Toggle light/dark mode"), none disabled. In the
DOM:

| | value |
|---|---|
| `aria-pressed` or `aria-checked` on any swatch | **none** |
| `aria-describedby` on any swatch | **none** |
| current swatch's visual marker | `.is-active`, a 2px accent ring, present and correct |
| focus ring | correct on all nine, `outline: rgb(192,132,252) solid 2px` |
| button size, 1440 and 390 | **30 x 30** |

So a screen-reader user hears eight identically-shaped colour buttons with
no indication which one is on, and never hears the row's help at all. This
is exactly the state N5 closed for the seventeen controls
`refractSettingRow` builds; the accent row is hand-built at
`refract.js:2969` and was outside the fix. `aria-pressed` on the eight, and
the same `aria-describedby` the helper mints, is the same one-change
answer.

The 30 x 30 is separate and belongs with the ledger's touch-target row
rather than in a lane's backlog, with one difference worth stating: the
switch's 41 to 43 by 25 to 26 is Bootstrap's, shared with every Stash
setting, while `.refract-accent-swatch` is Refract's own element at
Refract's own size, 14px under 6.11's floor on both axes, at every width.

**Rule.** 10.3's focus and naming item, 6.6, and 6.11 for the size.

**Fix.** Build for the two attributes; a ruling for the size.

### R8. Three voice slips outside the nine previews

Round 1's copy pass and round 2's voice check were both scoped to the nine
preview rows, which now read cleanly. The rows around them did not get the
same pass, and three lines are the ones a user notices.

- **Lite mode help**: "Strip backdrop-blur + hover glow halos + card tilt
  (the GPU-heavy bits). Animations, shadows, and the performer carousel
  stay. Recommended if the home page feels janky on Chrome / Edge / Brave."
  The label is right, and 6.21's own worked example is this control. The
  help still names the implementation ("backdrop-blur", "GPU-heavy"),
  spells "and" as "+" three times, and uses "janky", which is the only
  piece of slang in the section.
- **Custom logo help**: "Hosted URLs and `data:image/...` URIs are both
  supported" is the only place the panel asks a user to read a MIME
  prefix.
- **Group plugins by enabled state**: "Reorders glide rather than snap"
  describes a transition rather than what the control does, and it is the
  only sentence in the section that describes an animation.

None of these is wrong, and all three predate this release. They are listed
because round 3 is the last round and the nine rows beside them now set a
noticeably higher bar.

**Fix.** Design (copy), three strings.

---

## 4. The ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that name this surface, checked
on the deployed build.

- **"Hover popovers behind a card's counts are absent on every canvas
  grid ... Listed in the settings copy and the console."** Still true, and
  now more precisely true: the settings copy names three gaps and the
  console names the same three. R3 is about the sentence after them, not
  this one.
- **"The settings switch's touch target is 42 to 43 by 25 to 26"**
  (Inherited from Stash). Still true in substance; the range is one pixel
  narrow. Re-hit-tested with `elementFromPoint` at every pixel around the
  control, four rows, two widths, two modes: 43 x 25, 43 x 26, 42 x 25 and
  **41 x 25** (Lite mode at 390). Suggest "41 to 43 by 25 to 26".
- **"The Previews drawer's 2 per cent white fill is inert in light mode"**
  (Inherited from Stash). Still true, measured at 1440 and 390 in both
  modes: `background: rgba(255, 255, 255, 0.02)` identical in light and
  dark, while `border-top-color` does flip, `rgba(255,255,255,0.12)` dark to
  `rgba(0,0,0,0.1)` light. The drawer is legible as a drawer in both.
- **`refract.pcHideRating`.** Removed from the ledger by
  `settings-fixes-2`, correctly. The one thing the build log left open, "the
  server copy still holds a stale `refract.pcHideRating: "0"` ... the next
  lane to touch the server config can drop it", is already done: 52 keys on
  the server and that is not one of them.

New rows this review would add:

- **The accent swatch is 30 x 30 at every width**, which is Refract's own
  control at Refract's own size, 14px under 6.11's floor on both axes, and
  is not the inherited Bootstrap case the switch row covers. R7.
- **The accent row is not built by `refractSettingRow`**, so it carries
  neither the `aria-describedby` N5 gave the other seventeen controls nor
  any pressed state on the eight swatches. If R7 is fixed the row goes
  away; if the hand-built row is deliberate, the exemption should be dated.
- **The entity-grids row's closing sentence is the band's one exception**
  (R3). If the ruling is that the no-reload behaviour is worth saying
  differently, that is a decision and belongs here rather than reading as
  drift.

---

## 5. What passed, so the fix lane does not re-verify it

- **Structure, five cold loads, byte-identical each time**: 20 `.setting`
  rows, 3 `<details>` (customiser open, Suggestion Box closed, Previews
  closed), 9 rows inside Previews, bands "Pages Refract draws itself" and
  "Lists drawn in one piece", 16 switches of which 2 disabled, 16 of 16
  carrying `aria-describedby`, `documentElement.scrollWidth - clientWidth`
  = 0, zero rows overflowing, zero errors, one swallowed write (stash-tv).
- **The toggle battery, all sixteen rows, on then off, across two seeds.**
  Fourteen flip, write their own key at `"1"` then `"0"`, and fire exactly
  one swallowed `configureUISetting` each: 28 plus the stash-tv one, zero
  reaching the server, zero errors, every checkbox back to its start. The
  two inert rows flip nothing, write nothing and fire nothing, under both a
  synthetic `.click()` and a real pointer press on the track.
- **Immediate effect where the copy claims it.** Body class flips in the
  same tick with no reload for Lite mode (`refract-lite`), Scene metadata
  (`refract-hide-scene-meta`), Studio banner (`refract-studio-banner`) and
  Active-filter chips (`refract-show-filter-tags`). Accent applies
  instantly, four swatches, `--accent` and the body class both changing on
  each. Hide the player's centre controls, View-mode minimiser and Group
  plugins by enabled state write their key and carry no body class, which
  matches their copy: none of the three claims to act on this page.
- **Previews take effect on the next navigation, no reload.** Entity grids
  and Performer page turned on together in one session, then a client-side
  route: `/studios` renders 1 canvas and 0 DOM cards with
  `[refract-entitygrids] studio: drawing the WebGL grid`; a performer detail
  page renders `.refract-pr` with no `.detail-header`. Zero errors on both
  legs, and the settings section rebuilds intact on the way back with all
  20 rows and the switch states held.
- **Resize**, 1440 / 968 / 807 / 600 / 390, dark resizing UP from 390 and
  light resizing DOWN from 1600, drawers open: 20 rows,
  `documentElement.scrollWidth - clientWidth` = 0 and zero console errors
  in all ten cells. One row overflows its own box at 390 in both modes and
  is R4; the other nineteen do not, at any width.
- **Keyboard.** 14 of 14 live switches and all three summaries match
  `:focus-visible` with `outline: rgb(192,132,252) solid 2px` at offset 2px,
  which is the house ring. The two disabled inputs cannot be focused at
  all, so the inert rows are unreachable from the keyboard. Real key
  events: Space on a focused switch toggles it and writes its key; Enter
  does not, which is native checkbox behaviour and matches every other
  Stash setting. 14 tabbable switches, not 16.
- **`prefers-reduced-motion: reduce` and
  `prefers-reduced-transparency: reduce`, emulated together.** Every value
  measured on the drawer, its summary, its body, the band and the inert
  track identical to the unemulated run, with two differences that are the
  point of the emulation: `document.getAnimations()` goes 31 to 0, and the
  switch track's transition goes to `none`. Nothing on this surface carries
  a backdrop-filter to strip, which is why reduced transparency changes
  nothing.
- **Lite mode**, with the class genuinely held at boot through a seed: 20
  rows, zero overflow, zero errors, `getAnimations()` 31 to 0, and every
  other measured value identical to the baseline.
- **The type ladder.** Eight size/weight pairs in the whole section
  excluding Stash's own preview cards: 11.2/400 (25), 17.5/600 (19),
  11.2/600 (15), 10.08/600 (11), 10.08/400 (7), 14/600 (3), 10.08/500 (3),
  9.8/400 (1). Same eight as round 2. Every size is a scale token except
  the single 9.8px, which is Bootstrap's `code` inside the Custom logo
  help. The band eyebrow is the 6.13 recipe exactly: 10.08px, 600,
  0.8064px tracking, uppercase, `--text-muted`, quieter than the 17.5px
  headings it introduces.
- **The capability read is still a capability read.** Both inert rows were
  inert on all five cold loads with no flash of a live state, and the
  console says where the point comes from: "GroupPage not patchable on this
  Stash ... The override point arrives upstream in 3050d900 (PR 6967)".
- **Nothing reached the server.** 52 `refract.*` keys before the first run
  and after the last, no `own*`, no `webgl*`, no `*Open`, no
  `pcHideRating`, accent still `purple`, light mode still `0`.
- **No dev plugins.** The six the round-2 lanes found are gone from
  `C:\Users\ethork\.stash\plugins\`, including the
  `refract-studio-dev/dev-seed.js` that was setting `refract.ownStudioPage`
  on every browser. The ledger's environment note for them can be closed.

---

## 6. What I could not exercise, and why

- **The description half of the accessibility tree.** The shared
  `probe.js`'s `PROBE_AX_SEL` prints `name`, `role` and `disabled` from
  `Accessibility.getPartialAXTree` but not `description`, and the brief
  says not to write a private copy. So "17 of 17 named, both inert
  `disabled: true`" is Chrome's own answer, and "17 of 17 described, every
  target resolves and renders" is the DOM's. The two together are what a
  screen reader gets, but the announced description string itself was not
  read off the tree. Adding `description` to that one printed object is a
  four-word change to the shared probe and would close the gap for every
  lane.
- **The two inert previews' actual surfaces.** No Stash exists on which the
  tag or group page override point is present, so nothing about those two
  pages was measured. Only the switch's inertness was.
- **The `rating-keybinds` divergences on the user's own Stash.** R5 is
  reported from the settings copy and from `settings-fixes-2`'s own build
  log, not from my own key presses; that lane built a fixture at `:9996`
  for the reason the brief gives.
- **The eight accent presets and the seven light presets.** Every contrast
  number here is the purple preset, which is what this box is set to. R2's
  and N1's figures are neutral ink over a neutral ground and do not move
  with the accent, but I did not sweep the presets.
- **A real touch device.** The 41 to 43 by 25 to 26 and the 30 x 30 are hit
  tests in a headless Chrome at DPR 1, not a finger.
- **The customiser in depth.** Its rows are counted, its controls are in
  the type ladder, its drawer key is verified in both directions, and its
  preview did not throw on any of the twenty-five loads. Its looks presets,
  slot editor and back-of-card flip were not walked; they are not new in
  this release and not what rounds 1 and 2 raised.
- **A full page reload in one session.** `location.reload()` and
  `location.href` both kill the CDP target mid-run, so "reload" here means
  a fresh cold load through the probe, five of them, plus two seeded boot
  reads for the drawer keys. A client-side navigation away and back was
  exercised with real link clicks and `history.back()`.

---

## 7. Environment notes, not this surface's

- Every settings-only run in this report ended with zero uncaught errors.
  The two scene-route throws from `stashUserscriptLibrary` and the one
  `ScenePlayer` null `querySelector` that the ledger records did not appear
  on any run here, including the two that routed to `/studios` and a
  performer page.
- The one swallowed write on every load is stash-tv's `ConfigurePlugin`,
  as the ledger says.
