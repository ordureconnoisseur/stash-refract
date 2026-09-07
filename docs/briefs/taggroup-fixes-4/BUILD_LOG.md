# taggroup-fixes-4: the owned tag and group pages after review round 4

`docs/briefs/review4-tag-group/REVIEW.md` closes all eight round-3 items
and raises four new ones, F1 to F4. The overseer added a fifth, F5, from
the round-4 studio review's N1. This lane fixes all five.

## Rig

| Fact | Value |
|---|---|
| Worktree | `Projects\stash-refract-taggroupfix4`, branch `taggroup-fixes-4` off `entity-pages` at `d82a1cc` |
| Instances | the two development fixtures, tag on :9994 and group on :9995, both serving `stash-fork/ui/v2.5/build` |
| Why not the real Stash | `TagPage` and `GroupPage` are not patch points on v0.31.1, so neither owned page can render there |
| Build measured | this lane's COMMITTED tree copied into each fixture's own `config/plugins/refract/`, hash-checked file by file with `\r` stripped, with a line appended to that directory's `DEPLOYED_FROM.txt` per deploy. The baseline `d82a1cc` was redeployed for every before-measurement. Before the first deploy, both fixture directories were byte-identical to the scratchpad `fixture-mirror`, which is the deployed 1.25.0 candidate, so `d82a1cc` and the deployed candidate are the same code |
| Probe | a copy of the SHARED `tools/measure/probe.js` and `stamped.sh` on port 9253, `PROBE_LANE=taggroup-fixes-4`, 9223 changed to 9253 and nothing else. `PROBE_ACTIONS`, `PROBE_KEYS`, `PROBE_AX_SEL`, `PROBE_MEDIA` and `PROBE_KEYBOARD` all came from the shared file; no private harness was written |
| Prescripts | every run carried `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear` and exactly one seed (`pre-ownTagPage-on`, `pre-ownGroupPage-on`). Some runs appended one more pinned file: this lane's own `pre-focuslog.js` (a `focusin` and `keydown` recorder, no state), `pre-f2*.js` (a selector), or `pre-lite.js` |
| `tools/` | linked as a junction into the worktree before the first commit, per the template |
| Afterwards | `{ configuration { ui } }` holds no `refract` key on :9994; on :9995 it holds a `refract` key whose value is `null` and which therefore carries no preview key of anyone's (see "One thing found and not removed"); on :9998 the `refract` object holds 52 keys and none of them is an `own*` or a `webgl*`. Nothing was written to any database |
| Fixtures at the end | both `config/plugins/refract/` directories restored from `fixture-mirror` and verified identical to it |

**Two rig notes.**

- **A route assertion can be the finding.** Three F5 baseline runs failed
  as "wrong route" and read exactly like a probe that had attached to
  another lane's window. They had not: Tab then Enter on the owned Delete
  dialog ran the delete, and `history.push("/tags")` moved the page off
  `/tags/3` before the expression could report. The measurement is the
  same run with `PROBE_EXPECT_PATH` dropped, and it is in F5 below.
- **The C: drive filled to 15MB free mid-session**, which truncated two
  of this lane's rig scripts to zero bytes with no error anywhere except
  a `cat: write error` on the next write. It cleared on its own within a
  few minutes (245GB free after), and the only casualty was two scratch
  files that were rewritten. Nothing in the repo or in either fixture was
  touched. Worth knowing because a zero-byte script fails silently: a
  sweep that suddenly prints nothing at all is a disk check, not a probe
  check. The lane's own `stage/` directory (a 146MB git archive the
  deploy script leaves behind) is deleted at the end.

---

## F1. The group cover's flip rides with the cover

Commits `b1612e6` and `5895cb6`.

**The mechanism.** `.refract-gr-band` resolves `align-items: stretch`, so
the sleeve column takes the record's height. The mount
(`.refract-gr-sleeve > .btn`) computes `flex: 1 1 0`, so it absorbs that
whole column, and the flip, as the sleeve's last flex child, is pushed to
the bottom of it. The picture does not follow: it is width-capped
(`width: auto` against `max-width: 100%`) and stops at the track's width
times its ratio. Everything between the two was the mount's own empty
box. Below 600 the existing `flex: none; min-height: 0` rung collapses
the gap to 7px, which is why the defect has a 601-to-1200 shape.

**The fix is one declaration**, `max-height: max-content` on the mount,
in the ladder's unconditional rung in `pages-group/src/styles/responsive.css`
beside the `min-height` floor it now pairs with. `max-content` is the
height the picture takes at this track width, so the mount is the shorter
of what the band offers and what the picture needs, and the free height
goes below the pair instead of between them. `flex-basis: 0` is untouched,
so the cover still contributes nothing to the row's max-content size and
the round-2 G4 ruling (the cover fits the band, it does not set it) is
intact.

**The picture does not pay for it.** The review predicted that both of
its own candidate fixes (`align-self: start` on the sleeve, `flex: none`
on the mount) would shrink the cover at 1600 and 1440. A ceiling does
not: where the band is the shorter, the ceiling sits above the mount and
nothing moves; where the picture is the shorter, the mount closes on to
a picture that is already at its width-driven size.

Group 1, ten widths, dark and light, `/groups/1`:

| Width | Picture before | Picture after | Mount before | Mount after | Picture bottom to flip top, before | after | Band before | after |
|---|---|---|---|---|---|---|---|---|
| 1600 | 224.6 x 337.0 | **224.6 x 337.0** | 337.0 | 337.0 | 7.0 | **7.0** | 403.0 | 403.0 |
| 1440 | 224.6 x 337.0 | **224.6 x 337.0** | 337.0 | 337.0 | 7.0 | **7.0** | 403.0 | 403.0 |
| 1200 | 200.0 x 300.0 | **200.0 x 300.0** | 469.3 | **300.0** | **176.3** | **7.0** | 537.4 | 537.4 |
| 968 | 200.0 x 300.0 | **200.0 x 300.0** | 469.3 | **300.0** | **176.3** | **7.0** | 537.4 | 537.4 |
| 900 | 200.0 x 300.0 | **200.0 x 300.0** | 496.7 | **300.0** | **203.7** | **7.0** | 564.8 | 564.8 |
| 807 | 168.0 x 252.0 | **168.0 x 252.0** | 597.9 | **252.0** | **352.9** | **7.0** | 686.0 | 686.0 |
| 700 | 168.0 x 252.0 | **168.0 x 252.0** | 727.6 | **252.0** | **482.6** | **7.0** | 815.7 | 815.7 |
| 601 | 168.0 x 252.0 | **168.0 x 252.0** | 740.4 | **252.0** | **495.4** | **7.0** | 828.5 | 828.5 |
| 600 | 200.0 x 300.0 | 200.0 x 300.0 | 300.0 | 300.0 | 7.0 | 7.0 | 1034.9 | 1034.9 |
| 390 | 200.0 x 300.0 | 200.0 x 300.0 | 300.0 | 300.0 | 7.0 | 7.0 | 1177.4 | 1177.4 |

Identical in dark and in light at every width. The picture box is the
same before and after at all ten. The band's height is the same at all
ten. Zero console errors and zero horizontal overflow in all 40 runs.
The flip's own hit test is 23 of 23 rows above 820 and 43 of 43 below it,
before and after. What sat in the gap before was
`.refract-gr-sleeve-plate`, a transparent box; after, the midpoint of the
7px gap is the sleeve itself at every width.

Shots: `shots/before-grp-807x900-dark.png` against
`shots/after-grp-807x900-dark.png`. The flip moves from the bottom of the
column, level with the TAGS row, to 7px under the cover; every other
pixel in the two frames is the same. Same pair at 968 in both modes and
at 1600.

**The sparse group is unchanged too.** Group 3 (front cover only, short
record), `/groups/3`, dark:

| Width | Picture before | Picture after | Mount before | Mount after | Band before | Band after |
|---|---|---|---|---|---|---|
| 1600 | 173.3 x 260.0 | 173.3 x 260.0 | 260.0 | 260.0 | 295.0 | 295.0 |
| 1200 | 165.6 x 248.3 | 165.6 x 248.3 | 248.3 | 248.3 | 285.4 | 285.4 |
| 807 | 168.0 x 252.0 | 168.0 x 252.0 | 329.3 | **252.0** | 366.4 | 366.4 |
| 600 | 200.0 x 300.0 | 200.0 x 300.0 | 300.0 | 300.0 | 664.3 | 664.3 |
| 390 | 200.0 x 300.0 | 200.0 x 300.0 | 300.0 | 300.0 | 822.6 | 822.6 |

The one number that moves is the mount at 807, where 77px of empty box
below the picture goes away. The picture and the band do not move.

**The degradation tiers**, group 1 at 807 dark: `prefers-reduced-motion:
reduce`, `prefers-reduced-transparency: reduce` and lite each read
picture 168 x 252, mount 252.0, gap **7.0**, hit 43 of 43, zero overflow,
zero errors.

**The name.** The control's accessible name was "Back", read from its own
span. It is now `aria-label`, from Chrome's accessibility tree:

| | Before | After |
|---|---|---|
| Accessible name, front showing | `Back` | **`Show back cover`** |
| Accessible name, back showing | `Front` | **`Show front cover`** |
| Accessible description | `Show the back cover` (the tooltip) | **empty** |
| Visible label | Back / Front | Back / Front, unchanged |
| Face `alt` | Front cover / Back cover | unchanged |
| `aria-pressed` | false / true | unchanged |

The name still contains the visible word, so WCAG 2.5.3 holds and a voice
control that hears "back" still finds this button. The `title` went with
it: with the name saying the same thing, Chrome reported the string twice,
once as the name and once as the description, and a screen reader says it
twice. Verified round trip: click, click, and all six values return.

---

## F2. Four controls under the touch floor take a 44px hit band

Commits `f987504`, `2a9afce` and `bcc309d`.

The floor block in each sheet named seven control families and missed
four controls: the three `.refract-gr-link` navigation links (studio,
director, containing group) at 17px, and the tag page's
`.refract-tr-sid-pill` at 20px.

**Why not `min-height`, which is what the other seven take.** Those seven
own their row. These four are inline text sharing a line with something
else: the links sit inside a read-out tile under their own label, and the
pill sits beside the identifier it stands for, which at 390 wraps to the
line 4.2px below it. A 44px box on any of them pushes that line down and
every drawn pixel below it with it, on bands that are already 1177px and
800px tall at 390. The review's own estimate was 80px on the group band.

So the floor is a hit band rather than a box: an empty `::after` that
paints nothing, positioned out of flow, anchored to the control's own
bottom edge and reaching UP. Up is the direction with nothing in it that
a finger wants: below the pill is the identifier, which R4 made selectable
text and which a band over it would make unselectable; below a link is the
next link. What each band takes is the control's own eyebrow label, which
has nothing to click.

`min(0px, calc(100% - Npx))` rather than a fixed offset, so a control that
is already tall enough keeps the box it has instead of having a shorter
one cut out of it.

**Two clips had to be dealt with, and both were found by measuring rather
than by reading.**

1. `.refract-gr-tile-value` carries `overflow: hidden; text-overflow:
   ellipsis` so a long studio name ellipsises inside its cell. A clip box
   17px tall cuts a 44px band to 17: with the pseudo in place, the studio
   and director links measured **18** rows and the containing-group link,
   whose cell is the one that already sets `overflow: visible`, measured
   **45**. That was the whole difference. Below 820 a cell is half the
   band or all of it rather than a 240px column, so the ellipsis has
   little left to do and wrapping is the better answer to a long name
   anyway: it shows the name. The rule is the one the containing-groups
   cell already carries, applied at the widths where every cell is wide.
   Nothing on the fixture wraps at 390, 600 or 807, so no drawn pixel
   moves.
2. `.refract-gr-grid` clips to its own rounded corners, which it needs
   for the 1px hairlines between tiles. A band anchored at the link's
   bottom edge is cut by the grid's top edge 39px above it, so the first
   row's links measured **40** rows and the last row's 45. There are 22px
   above a link before that edge and 10.6px below it before the grid's
   other one, and the tiles are 50px apart, so the split is 20 up and 7
   down: 44 rows, both clips cleared, and 6px between one link's band and
   the next link's. Centred would have been 13.5 each way and 3px short at
   the bottom of the grid.

**Measured with `elementFromPoint` walks**, out from each control's own
ink centre until the walk stops answering with that control, at 390, 600
and 807 in both modes:

| Control | Page | Box | Hit band before | Hit band after |
|---|---|---|---|---|
| `.refract-gr-link` "Meridian Pictures" | group | 113.1 x 17.0 | **18** | **45** |
| `.refract-gr-link` "Corin Valdes" | group | 82.4 x 17.0 | **18** | **45** |
| `.refract-gr-link` "The Meridian Collection" | group | 155.3 x 17.0 | **18** | **45** |
| `.refract-tr-sid-pill` "stashdb.org" | tag | 73.1 x 20.0 | **21** | **46** |

The same four numbers at 390, at 600 and at 807, in dark and in light.
Every box is unchanged to the tenth of a pixel.

**Nothing else moved and nothing overlaps.** The same walk over EVERY
interactive element in each band, before against after, at 390 and 600 in
both modes: 20 controls in the group band and 48 (390) or 46 (600) in the
tag band, the same count before and after, and **exactly four** of them
changed. Every other control's box and hit band is identical, and the
band's own height is identical (group 1177.4 and 1034.9, tag 800.4 and
711.3). The three group links' bands are 44 tall on a 50px pitch, so they
are 6px apart; the pill's band stops at its own bottom edge, 4.2px above
the identifier, which still reads back in full through a `Range`.

---

## F3. One ellipsis on the action row

Commit `4484574`, in `pages-tag/src/tag/ActionBar.tsx`.

| | Before | After |
|---|---|---|
| "Auto tag" ends in | `8230` | `8230` |
| "Merge" ends in | **`46, 46, 46`** | **`8230`** |
| ASCII `...` anywhere in the band | 1 | **0** |
| U+2026 in the band | 1 | **2**, both action-row buttons |
| The other two labels | `Edit`, `Delete`, no ellipsis | unchanged |

Written as `&#8230;`, the form the file already uses for `&#8217;` eleven
lines further on, so a typographic character cannot be lost to an
encoding pass. Shots: `shots/before-tagrow-390x844-dark.png` against
`shots/after-tagrow-390x844-dark.png`, which is the width where the two
buttons sit side by side.

The file's own header comment said Stash draws "Auto tag…, Merge...".
Checked against the released locale: Stash draws `Auto tag` and `Merge`
with no ellipsis at all, so the ellipsis is this page's own convention
for a button that opens a dialog. The comment now says that instead.

---

## F4. The scope control is a labelled group with an arrow-key model

Commit `4484574`, in `pages-tag/src/tag/ScopeControl.tsx`.

From Chrome's accessibility tree (`PROBE_AX_SEL`), `/tags/3`:

| | Before | After |
|---|---|---|
| The container's role | none (a bare `div`) | **`group`** |
| The container's accessible name | none | **"Which tags to include"** |
| Segment names | "THIS TAG 0 scenes", "WITH ALL 34 SUB-TAGS 20 scenes" | unchanged |
| Segment `aria-pressed` | false / true | unchanged |
| Segment `tabIndex` | 0 / 0 | 0 / 0, unchanged |
| Arrow keys | nothing | **move focus between the two** |

Not a `radiogroup`, deliberately: these are buttons that carry a count and
a noun as well as a label, and a radio group would have to take a roving
tabindex with it and drop one of the two out of the Tab order. The group
role names the pair without changing what either segment is.

**The arrow keys, with real key events.** A real pointer click on the
first segment to put focus in the control, then `PROBE_KEYS=
"ArrowRight,ArrowRight,ArrowLeft"`, recorded through a `focusin` listener:

```
BUTTON.refract-tr-scope-seg [own]   <- the click
key:ArrowRight on [own]  ->  BUTTON [all]
key:ArrowRight on [all]  ->  BUTTON [own]      (wraps)
key:ArrowLeft  on [own]  ->  BUTTON [all]      (wraps)
```

`aria-pressed` read `["true","false"]` at the end, exactly as the click
left it: the arrows MOVE, they do not choose. Choosing stays the same key
it is on every other button on the page. Zero console errors, zero
horizontal overflow.

---

## F5. A confirmation opens on Cancel, not on the irreversible half

Commit `461a072`. `pages/src/confirmFocus.ts` from `entity-pages` at
`deb2191`, copied verbatim into `pages-tag/src` and `pages-group/src`
(md5 `20c5a6f982f40a33b88dbe8f8e180157` on all three), wired to the
`AlertModal` confirmations in both action bars.

The round-4 studio review's N1 found this on the owned studio page's Auto
tag dialog and noted that Delete was at parity there because Stash's own
studio page also uses `AlertModal`. **On these two pages it is not at
parity**: Stash's own tag and group pages build Delete from
`ModalComponent`, whose footer is Cancel then Accept, so Stash's dialog
opens with Tab on Cancel and the owned one opened with Tab on Delete.

**Before**, real pointer to open the dialog, real keys after it:

| Dialog | Footer order | Focus on open | Tab lands on | Tab then Enter |
|---|---|---|---|---|
| Tag Delete | `Delete` (danger), `Cancel` | the modal `div` | **`Delete`** | **`TagDestroy {"id":"3"}` on the wire, route pushed to `/tags`** |
| Tag Auto tag | `Confirm` (danger), `Cancel` | the modal `div` | **`Confirm`** | **`MetadataAutoTag {"input":{"tags":["3"]}}` on the wire** |
| Group Delete | `Delete` (danger), `Cancel` | the modal `div` | **`Delete`** | **`GroupDestroy {"id":"1"}` on the wire, route pushed to `/groups`** |
| Tag Merge | `Cancel`, `Merge` | the modal `div` | a `react-select` input | nothing, zero mutations |

Every mutation above was swallowed by the write guard; the bodies are
what the guard recorded, and nothing reached either database.

**After**, the same twelve runs:

| Dialog | Focus on open | Enter alone | Escape | Tab then Enter |
|---|---|---|---|---|
| Tag Delete | **`Cancel`** | modal 0, **zero mutations**, focus back on the page's Delete button | modal 1, zero mutations | modal **1**, **zero mutations**, focus on `body` |
| Tag Auto tag | **`Cancel`** | modal 0, **zero mutations**, focus back on `Auto tag…` | modal 1, zero mutations | modal **1**, **zero mutations**, focus on `body` |
| Group Delete | **`Cancel`** | modal 0, **zero mutations**, focus back on the page's Delete button | modal 1, zero mutations | modal **1**, **zero mutations**, focus on `body` |
| Tag Merge | the modal `div`, unchanged | not applicable | unchanged | a `react-select` input, zero mutations, unchanged |

The only op on the wire in any of the twelve after-runs is the one
`configureUISetting` the seed itself produces, which the guard swallows,
and it is present identically in the before-runs.

**Merge is deliberately NOT wired to the helper**, and the reason is in
the code comment as well as here: that dialog is Stash's
`ModalComponent`, its footer is already Cancel then Accept, and the helper
focuses the LAST footer button, which in that component is **Accept**.
Wiring it there would have moved focus on to the Merge button. Measured
rather than assumed: its footer reads
`['BUTTON.ml-2.btn.btn-secondary "Cancel"', 'BUTTON.ml-2.btn.btn-primary "Merge"']`.

**One thing the overseer's target does not describe, and it is Stash's.**
Escape does NOT close an `AlertModal`, before or after, on either page.
`.modal.show` count stays at 1 and the focus log shows the key arriving on
the Cancel button with nothing following it. The round-4 studio review
measured the same thing on its own page and on Stash's own dialog
("Escape does not close it ... does not close it either, so that half is
Stash's"). This lane changed nothing about it and it is unchanged: the
before and after runs report the same modal count. It is a ledger row
rather than a fix, because `AlertModal` is Stash's component and it does
not take a `keyboard` prop through the registry.

Shots: `shots/before-dialog-1600x1000-dark.png` against
`shots/after-dialog-1600x1000-dark.png`, the group Delete confirmation
after one Tab. Before, the ring is on `Delete`; after, focus is already
on `Cancel` when the dialog opens.

---

## The sweep, and what else moved

Seven widths, dark and light, on `/tags/3` and `/groups/1` with the
switch on, baseline `d82a1cc` redeployed against this lane's `461a072`.
**28 of 28 combinations are identical** on the band's box, this page's own
node count, the document's node count, orphaned `refract-tr-*` or
`refract-gr-*` nodes outside the page root, the type census with and
without Stash's Custom Fields, horizontal overflow and the body class.

| Width | Tag band | Group band |
|---|---|---|
| 1600 | 515.8 | 403.0 |
| 1440 | 515.8 | 403.0 |
| 1200 | 571.4 | 537.4 |
| 968 | 571.4 | 537.4 |
| 807 | 642.1 | 686.0 |
| 600 | 711.3 | 1034.9 |
| 390 | 800.4 | 1177.4 |

Before and after, both modes. Own nodes: tag 48 above 600, 49 at 600, 51
at 390; group 53 above 600, 54 at and below it. Orphans 0 everywhere.
Zero console errors in all 56 runs, and no horizontal overflow at any
width in either mode.

**The type census did not move**, which is what R6 bought one round ago.
Tag, the band's own elements: `28.00/600 x1, 17.50/600 x2, 14.00/400 x1,
12.25/600 x1, 12.25/400 x3, 11.20/500 x47, 10.08/600 x6`, seven pairs,
eight with Stash's Custom Fields disclosure counted in. Group:
`28.00/600 x1, 21.00/600 x4, 14.00/400 x7, 12.25/600 x1, 12.25/400 x1,
11.20/500 x7, 10.08/600 x9`, seven pairs. Identical before and after at
every width.

**The sparse and container cases at 390, after**, all with zero errors and
zero overflow, and all matching the review's own figures: tag 41 band
228.6 with 28 own nodes, tag 43 303.3 with 28, tag 44 395.1 with 31,
group 2 234.0 with 17 and no sleeve at all, group 3 822.6 with 40.

---

## One thing found and not removed

`{ configuration { ui } }` on the GROUP fixture (:9995) holds a top-level
key `refract` whose value is `null`. It carries no preview key of this
lane's or of anyone else's, there is nothing in it to remove, and taking
the key itself out would need a `configureUISetting` write, which is the
one thing the guard exists to prevent. The tag fixture (:9994) holds no
`refract` key at all, and the user's own Stash on :9998 holds 52 keys of
which none is an `own*` or a `webgl*`. Recorded rather than acted on.

## What was NOT changed, and why

- **Escape does not dismiss an `AlertModal`.** Stash's component, Stash's
  behaviour, identical with the switch off, and identical on the owned
  performer and studio pages. Ledger row, not a fix. See F5.
- **The scope control is not a `radiogroup`.** Taking the ARIA pattern
  properly means a roving tabindex, which drops one of the two segments
  out of the Tab order. `role="group"` with a label and arrow-key movement
  gives the announcement and the movement without taking anything away.
  Flagged as the reviewer's own "at minimum" rather than dodged.
- **The tile value's ellipsis is kept above 820.** The cell there is a
  240px column and a long studio name genuinely needs cutting; only the
  narrow widths, where a cell is half the band or all of it, drop it for
  wrapping.
- **Stash's `.collapse-button` still carries no `aria-expanded`**, and
  Stash's tag chips still announce their `.vertical-line` divider. Both
  are Stash's markup on both pages. Inherited ledger rows from round 3.
