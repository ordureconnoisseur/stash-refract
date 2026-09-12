# taggroup-ship: the release gate's remaining items on the tag, group and studio bands

Six items in three bundles. Three come from
`docs/briefs/review5-tag-group/REVIEW.md` (N1, N2, N3), two from
`docs/briefs/review5-studio/REVIEW.md` (its findings 1 and 2, called S1
and S2 here, added by the overseer because N1's twin already had this
lane in `pages-studio`), and one is the overseer's `confirmFocus.ts`
sync across the three bundles.

## Commits

| Item | Commit | Files |
|---|---|---|
| N1, the rating stars take the 44px floor on both axes, group AND studio | `df904fd` | `pages-group/src/styles/responsive.css`, `pages-studio/src/styles/responsive.css`, both dist css |
| N2, the tag band's chip-run and description observers answer a frame later | `00ce18c` | `pages-tag/src/tag/ChipRun.tsx`, `pages-tag/src/tag/Record.tsx`, dist |
| N3, the group name joins the centred stack at 600 and under | `97e479a` | `pages-group/src/styles/responsive.css`, `pages-group/src/styles/cascade.css`, dist css |
| S1 and S2, the Stash ID is printed again and the scope halves are equal | `b847cfa` | `pages-studio/src/studio/Readout.tsx`, `pages-studio/src/styles/studio.css`, `pages-studio/src/styles/responsive.css`, dist |
| merge `entity-pages` (385be52) | `b10ffb3` | no conflicts; the merge brings `pages/`, `refract.js` settings copy and five review docs, nothing under `css/` |
| `confirmFocus.ts` with the focus trap into all three bundles | `7683665` | `pages-tag/src/confirmFocus.ts`, `pages-group/src/confirmFocus.ts`, `pages-studio/src/confirmFocus.ts`, three dist js |
| This log and its shots | the last commit | `docs/briefs/taggroup-ship/` |

`node --check refract.js` and `bash tools/lint/run.sh refract.js` both
exited 0 before every commit, `tsc --noEmit` was clean in all three
bundles on every build (it is the first half of `npm run build`), and
CSS brace balance was counted on every stylesheet touched.
**`refract.js`, `css/` and `pages/` are untouched by this lane**: every
one is byte-identical to `entity-pages` at 385be52 with `\r` stripped.

## Rig

| Fact | Value |
|---|---|
| Worktree | `Projects\stash-refract-taggroupship`, branch `taggroup-ship`, off `entity-pages`. The prompt named `df06971`; the branch had moved to `a03a680` by the time the worktree was cut, and `df06971` is an ancestor of it with one review doc in between (`review5-grid`), so the branch point carries no code that `df06971` did not. `entity-pages` later moved to `385be52` and that is merged in |
| Instances | the three development fixtures, tag on :9994, group on :9995, studio on :9992, all three serving `stash-fork/ui/v2.5/build` with disposable databases and no auth proxy, plus the user's own Stash v0.31.1 behind the auth proxy on :9998 for the studio's `StudioDetailsPanel` door |
| Why the fixtures | `TagPage`, `GroupPage` and `StudioPage` are not patch points on v0.31.1, so the owned tag and group pages cannot render on the user's Stash at all and the studio page can only render there through its details-panel door |
| Build measured | this lane's COMMITTED tree copied into each fixture's own `config/plugins/refract/`, 29 files at a time, hash-checked file by file with `\r` stripped, with a line appended to that directory's `DEPLOYED_FROM.txt` per deploy. Before the first edit all five copies agreed: `fixture-mirror`, the three fixtures, the theme's deploy dir and this worktree were identical on all 39 payload files, 39 matched and 0 mismatched each. So the branch point IS the deployed 1.25.0 candidate. The baseline was restored from `fixture-mirror` for the whole before sweep and the final tree redeployed for the after sweep |
| Door A build | two dev plugins on :9998, `refract-zzzzzzzz-tgship-dev` (script, eight `z` so it sorts after every other lane's and loads first) and `a-tgship-css-dev` (stylesheet, `a-` so it sorts before every other lane's and loads last). `pages-studio/dist/refract-studio.css` is the LAST sheet in the theme's list, so there is no tail after it to carry, and no other lane's CSS dev plugin ships it. Both removed at the end |
| Probe | a copy of the SHARED `tools/measure/probe.js` and `stamped.sh` on port 9253, `PROBE_LANE=taggroup-ship`, 9223 changed to 9253 and nothing else, plus a copy of `tools/measure/entity/` because `stamped.sh` reads `pre-light.js` from beside itself. `PROBE_RESIZE`, `PROBE_MEDIA`, `PROBE_KEYS`, `PROBE_ACTIONS` and `PROBE_EXPECT_PATH` all came from the shared file; no private harness was written |
| Prescripts | every run carried `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear`, in that order, and **no seed on the primary runs**, because the switches default on. `pre-ownGroupPage-off` / `pre-ownStudioPage-off` seeded the theme comparisons, `pre-light.js` the light runs, `pre-lite.js` the lite tier, and this lane's own `pre-onepatch.js` (no state) the door-A runs |
| `tools/` | linked as a junction into the worktree, and `CLAUDE.md` hard-linked, before the first commit, per the template |
| Entities | tag 3 (aliases, 34 sub-tags, a long description), tags 41 and 44 (sparse, and 140 sub-tags); groups 1, 2, 3 and 6; studios 1 (22 children, one Stash ID), 23, 30 and 47 on the fixture, 464 Brazzers and 171 Vixen on :9998 |
| Guard | on for every run on all four servers. On the fixtures a clean run reports `swallowed: 0`; light runs report 1, which is `pre-light.js`'s own `configureUISetting` being refused. On :9998 every load reports 1 and it is stash-tv's `ConfigurePlugin`, named in full in the body. **Nothing was written to any database**: no `tagUpdate`, `groupUpdate`, `studioUpdate` or `*Destroy` reached any server, and the Delete-dialog runs below report an empty `__swallowedOps` on the fixtures |
| Afterwards | `{ configuration { ui } }` holds no `refract` key on :9994 or :9992; on :9995 it holds a `refract` key whose value is `null`, which is the pre-existing one `taggroup-fixes-4` recorded and which carries no preview key of anyone's; on :9998 the `refract` object holds 52 keys and **not one is an `own*` or a `webgl*`**. All three fixtures' `config/plugins/refract/` were restored from `fixture-mirror` and verified identical to it, and both dev plugins were removed |

**Two rig notes, one of which cost a measurement.**

- **Door A leaves a second `.rating-stars` in the document.** The
  `StudioDetailsPanel` door keeps Stash's own header mounted, so
  `document.querySelector(".rating-stars")` finds a 0 by 0 element
  OUTSIDE the band and reports the control as `[0, 0, 0, 0]` with five
  null hit bands. That reads exactly like a control that failed to
  render. The expression now resolves the band first and queries inside
  it, falling back to the document only when there is no band. Three
  runs were lost to this before a DOM dump said so.
- **A bash assignment prefix cannot be built by expansion.**
  `env VAR=x cmd` works; `${M:+PROBE_MEDIA=$M} cmd` does not, because
  assignment prefixes are recognised before expansion. Six
  degradation-tier runs came back with no output at all and no error,
  which looks like a probe failure and is a shell one.

---

## N1. The rating stars take the 44px floor on both axes

`df904fd`. `pages-group/src/styles/responsive.css` and
`pages-studio/src/styles/responsive.css`, one declaration each.

**What the exemption said and why it does not hold.** Both sheets
carried the same HEIGHT ONLY ruling: "five adjacent stars cannot each be
44 wide without either overlapping, so a tap sets the wrong score, or
making the control 220px on a 390px screen." Measured, neither half
holds. Adjacent flex items with a 1px gap do not overlap at any width:
before and after, on both pages, at both narrow widths, the run reports
**zero rect overlaps and five separate hit bands** walked with
`elementFromPoint` along the row's own centre line. And the 220px is the
width the page this one replaces has always drawn, from
`08_misc_mid.css`'s `min-height: 44px !important; min-width: 44px
!important` pair.

**The star's own hit, at 1px steps along the row's centre line.**
`hit H` is each of the five stars' hit band in turn; `continuous` is the
longest unbroken stretch of the row that lands on a star.

Group, `/groups/1`:

| | Star box | hit H, five stars | hit V | Control | continuous | Overlaps |
|---|---|---|---|---|---|---|
| 390, before | **17.5 x 44** | 18, 19, 18, 19, 18 | 45 | **146.9 x 44** | 92 | 0 |
| 390, after | **44 x 44** | **45, 45, 45, 45, 45** | 45 | **279.4 x 44** | **224** | 0 |
| 390, theme's page, switch off | 44 x 44 | 45, 45, 45, 45, 45 | 45 | 247.8 x 44 | 224 | 0 |
| 600, before | 17.5 x 44 | 18, 19, 18, 19, 18 | 45 | 146.9 x 44 | 92 | 0 |
| 600, after | **44 x 44** | **45, 45, 45, 45, 45** | 45 | **279.4 x 44** | **224** | 0 |
| 600, theme's page | 44 x 44 | 45, 45, 45, 45, 45 | 45 | 247.8 x 44 | 224 | 0 |
| 1440, before | 17.5 x 21 | 18, 19, 18, 19, 18 | 22 | 146.9 x 21 | 92 | 0 |
| 1440, after | **17.5 x 21** | 18, 19, 18, 19, 18 | 22 | **146.9 x 21** | 92 | 0 |

Studio, `/studios/47` on the fixture:

| | Star box | hit H | hit V | Control | continuous | Overlaps |
|---|---|---|---|---|---|---|
| 390, before | **17.5 x 44** | 18 five times | 45 | **117 x 44** | 36 | 0 |
| 390, after | **44 x 44** | **44 five times** | 45 | **249.5 x 44** | **44** | 0 |
| 390, theme's page, switch off | 44 x 44 | 44 five times | 45 | 249.5, the row | 44 | 0 |
| 600, before | 17.5 x 44 | 18 five times | 45 | 117 x 44 | 36 | 0 |
| 600, after | **44 x 44** | **44 five times** | 45 | **249.5 x 44** | **44** | 0 |
| 1440, before and after | 17.5 x 21 | 18 five times | 22 | 117 x 21 | 36 | 0 |

Identical in dark and in light at all three widths on both pages: the
change is a `min-width` and no token is involved. 1440 is untouched
because both rules live inside `@media (max-width: 820px)`.

**The studio's row is now the theme's figure to the decimal**, 249.5
against 249.5. The group's control is 279.4 rather than the theme's
247.8 because the owned page draws Stash's `.star-rating-number` read-out
beside the stars and it measures 40.4 wide; the five stars themselves
come to 224 on both pages. The band's content box at 390 is 301 on the
group page and 299 on the studio page, so the control is centred with
10.8 to spare on the group and 49.5 on the studio, and `overflowX` is 0
at every width in every run.

**Nothing else moved.** The band's own height is **identical** before
and after at all three widths on both pages: group 1177.4, 1034.9,
403.0; studio 517, 517, 478.7. The stars were already 44 tall, so
widening them moves nothing vertically. Zero console errors and zero
window errors in all 24 runs.

**Door A, on the user's own Stash**, `/studios/464` and `/studios/171`
(the one rated studio on that instance), through `StudioDetailsPanel`
with both dev plugins and `pre-onepatch` reporting **2 dropped** and
`["StudioPage", "StudioDetailsPanel"]` kept, each registration named by
source (`refract-zzzzzzzz-tgship-dev` KEPT, `refract` DROPPED), so the
component on screen was this lane's and `next` was Stash's own:

| | Star box | hit H | Control | Band |
|---|---|---|---|---|
| 171, 390, before | 17.5 x 44 | 18 five times | 126.8 | 359.8 |
| 171, 390, after | **44 x 44** | **44 five times** | **259.3** | 394.8 |
| 464, 390, before | 17.5 x 44 | 18 five times | 126.8 | 610.0 |
| 464, 390, after | **44 x 44** | **44 five times** | **259.3** | 629.3 |
| 171 and 464, 1440, before and after | 17.5 x 21 | 18 five times | 126.8 | unchanged |

Same in light, same at 600. The band grows 35 on 171 and 19.3 on 464 at
390, and that growth is S1's printed identifier rather than the stars,
which were already 44 tall. See S1.

**Degradation tiers**, group 1 and studio 1 at 390 dark:
`prefers-reduced-motion: reduce`, `prefers-reduced-transparency: reduce`
and lite each read star 44 x 44, five hit bands of 45 on the group and
44 on the studio, zero overlaps, control 279.4 and 249.5, zero errors.

Shots: `shots/before-n1-grp1-390-dark.png` against
`shots/after-n1-grp1-390-dark.png`, and
`shots/after-n1-std47-390-dark.png`.

---

## N2. Every resize of the owned tag page raised two window errors

`00ce18c`. `pages-tag/src/tag/ChipRun.tsx` and the `Description` in
`pages-tag/src/tag/Record.tsx`.

**Reproduced, and the review's figure corrected in one direction.**
`PROBE_RESIZE` through 390 and 1600 and back, three cold runs each way,
in both modes:

| | window errors, before | after |
|---|---|---|
| tag 3, 390 to 1600 | **2**, three runs of three, dark and light | **0** |
| tag 3, 1600 to 390 | **1**, three runs of three, dark and light | **0** |
| tag 44, either direction | **0** | **0** |
| a direct load at 390 or 1600, either tag | 0 | 0 |
| the theme's page for tag 3, switch off, either direction | 0 | 0 |

The review recorded "two, both directions". Measured here it is two one
way and one the other, deterministically, and **tag 44 raises none at
all**. That is the review's own hypothesis confirmed: tag 44 runs one
chip run whose clipped answer is the same at both widths, so its
observer never changes state; tag 3 runs two chip runs and a description
whose answers all flip across the breakpoint, and each answer mounts or
unmounts a reveal control that resizes what the other two are watching.
Every error is
`ResizeObserver loop completed with undelivered notifications` arriving
as a window `error` event, with `console.error` at 0 throughout, before
and after.

**The cure is the scene panel's.** `requestAnimationFrame` around the
measure, one frame coalesced through a `pending` handle, cancelled on
unmount. `DetailsPanel.tsx` carries the same three lines for the same
fault and its comment is cited in both files.

**The fold and the run still answer correctly**, which is what the
deferral had to not cost. After the resize, at the size it landed on:

| | band | description | aliases run | sub-tags run |
|---|---|---|---|---|
| tag 3 at 1600 | 515.8 | 105 tall, not overflowing, no reveal | 24 tall, not clipped, no control | 54 tall, not clipped, no control |
| tag 3 at 390 | 800.4 | 126 against 210 of scroll, reveal reads "More" | 25 against 83, clipped, "Show all 6 aliases" | 113 against 261, clipped, "Show all 34 sub-tags" |
| tag 44 at 1600 | 315 | 21, not overflowing | none | 113 against 290, "Show all 140 sub-tags" |
| tag 44 at 390 | 395.1 | 21, not overflowing | none | 113 against 1977, "Show all 140 sub-tags" |

Every one of those is the before figure unchanged, and every one matches
a direct load at the same size. Own node counts are identical too: 183
at 1440, 184 at 600, 186 at 390 on tag 3; 454 at all three on tag 44.

---

## N3. The group's name joins the centred stack at 600 and under

`97e479a`. `pages-group/src/styles/responsive.css` (three declarations)
and `pages-group/src/styles/cascade.css` (two, with `!important`).

**The mechanism, which the review had right, and a second half it did
not.** `.refract-gr-title` is a flex row holding the name and the
external-link icons. The name shrinks and the icons are `flex: none`, so
when the name is longer than the room beside them the pair fills the row
exactly, `justify-content: center` has no free space to distribute, and
the name's box is left-anchored with its text ragged against that edge.
The second half is that the gap beside the name is **18.9px, not the
10.5 of `--gap-lg`**: `08_misc_mid.css` gives
`body.stash-liquid-glass .name-icons` a `margin-left: 0.6rem`, which is
8.4, and the owned span carries Stash's `name-icons` class on purpose so
plugin selectors written against it keep matching. That same rule is
`display: inline-flex !important`, which is why the first draft's
`:empty { display: none }` computed `inline-flex` and measured as if
nothing had shipped, on groups whose span has no children at all. Both
declarations moved to `cascade.css`, where the bundle keeps the handful
of rules that have a cascade to beat. This is 10.3's case exactly: the
rule was correct and the computed result was not, and only the
measurement said so.

**The fix.** `flex-wrap: wrap` and `text-align: center` on the title at
600 and under, so the icons leave the name's line when the two no longer
fit on it and the name takes the whole row and centres its text; plus
the empty icons span hidden, so a group with no URLs does not spend a
row gap on a childless 0 by 0 box and gets the whole row for its name.

**Measured at 390**, each element's left offset minus its right offset
against the band's own content box (0 means on the band's axis), and the
name box's centre against the title row's:

| | name box | off the band's axis | off the ROW's axis | its lines, off the axis |
|---|---|---|---|---|
| group 1, before | 238.1 x 58.8 | **-62.9** | -31.4 | **-63.9, -89.2** |
| group 1, after | **301 x 58.8** | **0** | **0** | **0, 0** |
| group 6, before | 282.1 x 58.8 | **-18.9** | -9.4 | -30.8, -127.4 |
| group 6, after | **293 x 29.4** | **0** | **0** | **0** |
| group 3, before | 297.6 x 29.4 | -18.9 | -9.4 | -9.4 |
| group 3, after | **297.6 x 29.4** | **0** | **0** | **0** |
| group 2, before | 159.9 x 29.4 | -18.9 | -9.4 | -9.4 |
| group 2, after | **159.9 x 29.4** | **0** | **0** | **0** |
| the alias, action and standing rows, before and after | 301 wide | 0 | 0 | 0 |
| the icons' own line, after, group 1 | 44 x 44 | **0** | | |

Identical in light: group 1 reads name box 238.1, -62.9 off the axis and
lines at -63.9 and -89.2 before, and 301, 0 and 0, 0 after. So the
wrapping name's two lines and all four blocks under them now share one
axis, which is what the sheet's own stated intent asked for and did not
get. Note that even a SHORT name was 18.9 off, half of it the flex gap
and half the theme's margin, so the finding was not only about the
wrapping case; the wrapping case is where it was 62.9 and visible.

**What it costs, stated plainly.** The band at 390:

| group | before | after | why |
|---|---|---|---|
| 1, external links AND a name too long to share the line | 1177.4 | **1233.9** | the icons take a line of their own: 44 plus a 10.5 row gap plus the span's 2px offset |
| 6, long name, no links | 685.5 | **656.1** | the hidden empty span gives the name the whole row, so it fits on one line |
| 3, long name, no links | 822.6 | **793.2** | the same |
| 2, short name, no links | 234 | **234** | nothing moves |

So the one group that pays 56.5px is the one where the name and the
icons genuinely do not fit on a line together, and two of the four get
29.4px back. Above 600 nothing moves at all: group 1 reads 1034.9 at 600
and 403.0 at 1440 before and after, and every rule is inside
`@media (max-width: 600px)`.

**What was NOT done, and why.** At 600 group 1's name still reads -27.2
off the row's axis, and that is deliberate: 303.2 of name plus 10.5 of
gap plus 44 of icons fits inside the 511px row, so the two share a line
and read as one cluster, which is what they are and what the 1.24 page
draws. The finding is about a name whose text is ragged against an edge
while the stack under it is centred, and that case is the wrapping one.
Forcing the name on to its own line at every width at or under 600 would
have cost 54.5px of band on a page where nothing was wrong.

Three candidates were tried and measured away, in case a later round
asks. `text-align: center` alone moves group 1's two lines to -31.4
each, on to the name box's own axis and still 31.4 off the stack's,
which is the review's own suggestion and is half a fix. Absolutely
positioning the icons lets a long first line run under them, since a
line centred in 301 can reach x 281 while the icons occupy 257 to 301.
And a `1fr auto 1fr` grid shrinks the name to its min-content, which
puts a 21-character name into three lines clamped to two and truncates
it, breaking round 4's G3 wrap ruling.

**Degradation tiers**, group 1 at 390 dark: reduced motion, reduced
transparency and lite each read name box 301, 0 off the axis, both lines
at 0, band 1233.9, zero overflow, zero errors.

Shots: `shots/before-n3-grp1-390-dark.png` against
`shots/after-n3-grp1-390-dark.png`, where the name centres and the link
glyph moves to its own centred line under it; and the group 6 pair,
where the name goes from two ragged lines to one centred one.

**The owned tag page has the same shape and is NOT changed here.**
`.refract-tr-title` is the same flex row with the same wrapping name and
a favourite heart that is always present, so the same offset exists
there. The ruling this lane was given names the group name, and the tag
page's version differs in one way that matters: the heart is never
absent, so the wrap would cost every long-named tag band 44px plus a row
gap with no case where it gives any back. Recorded for the ledger rather
than fixed on this lane's own authority.

---

## S1. The Stash ID is printed again, so it can be selected

`b847cfa`. `pages-studio/src/studio/Readout.tsx`,
`pages-studio/src/styles/studio.css`.

The pill printed the endpoint host and put the identifier in the
anchor's `title` and nowhere else. Measured with a `Range` over the whole
tile and `window.getSelection().toString()`:

| | selection over the tile | `title` | UUID in the selection |
|---|---|---|---|
| before, fixture studio 1 | `STASH IDS stashdb.org` | the UUID | **no** |
| after | `STASH IDS stashdb.org eec95cdd-9f58-4fc7-b7d1-e98786453d27` | **none** | **yes** |
| before, :9998 studio 464, door A | `STASH IDS stashdb.org` | the UUID | **no** |
| after, door A | carries the UUID | none | **yes** |

The shape is the owned tag page's from `taggroup-fixes-3` R4, down to
the class names and the three CSS rules, so the two pills stay one
design in two bundles: the pill links out, the value sits beside it at
`--fs-sm` and 500 with tabular figures and `word-break: break-all`, and
the `li` is a wrapping flex pair so the two sit on one line while there
is room and on two when there is not.

**Contrast, composited** rather than read off the colour spec, because
the ink is `rgba(255, 255, 255, 0.55)` over a plate that is itself 0.74
over the band. The full stack is `.refract-sr-tile 20,20,24,0.74` over
`.refract-sr-grid 20,20,24,0.74` over `.refract-sr-band 17,17,17,1`,
giving a ground of rgb(20,20,24) and an ink of rgb(149,149,151):

| | ink, composited | ground | ratio |
|---|---|---|---|
| dark | rgb(149,149,151) | rgb(20,20,24) | **6.17:1** |
| light | rgb(88,88,88) | rgb(250,250,252) | **6.87:1** |

Both above 4.5, and both are exactly the figure the tile LABELS beside
the value already carry, because the value takes `--text-muted`, the
same token: the value is on a rung the band was already signed off on
rather than a new one. The band does carry a blurred wordmark image
under the plate, so 26% of it shows through in dark; that is the same
footing every label in this grid stands on and is not changed here.

**The type census does not grow.** Studio 1's band at 1440 dark, before:
`28.00/600 x1, 17.50/600 x2, 12.88/400 x12, 12.25/600 x1, 12.25/400 x2,
11.20/500 x3, 10.08/600 x17`, seven pairs. After: identical except
`11.20/500` goes from **x3 to x4**. Still seven pairs. On the sparse
studio 23, whose band has no chips, the count goes from five pairs to
six because `11.20/500` is new to that entity, which is still inside
6.11's six or seven.

**What it costs.** One node (own nodes 127 to 128) and, at 390 only,
19.3px of band, because the 36-character identifier wraps under the pill
in a narrow tile: studio 1 reads 646 before and **665.3** after at 390,
589.6 and 589 at 600, 470.1 and 469.5 at 1440. Studio 464 on door A
reads 610 and 629.3 at 390. Studios with no Stash ID (30, 47) are
unchanged to the decimal at every width.

Shots: `shots/before-s1s2-std1-390-dark.png` against
`shots/after-s1s2-std1-390-dark.png`.

---

## S2. The scope control's halves are equal at every width

`b847cfa`. `pages-studio/src/styles/studio.css`, where the control
becomes a grid of two `1fr` tracks, and
`pages-studio/src/styles/responsive.css`, where the now-dead
`flex: 1 1 auto` goes and the `min-width: 9rem` floor stays.

`flex: 1 1 auto` is the reason the review's minor reached four widths
rather than one: growth is shared equally between flex items, so a
difference in base size survives it intact. Two `1fr` tracks are the
same number by definition, and the segments' own `min-width` rungs
(11rem above 1200, 9rem below it, 0 below 600) still set the floor.
`ScopeControl.tsx` builds exactly two segments, always, so a
two-track grid cannot be fed a third.

`/studios/464` on door A, which is the review's own surface and its own
figures:

| width | before | spread | after | spread |
|---|---|---|---|---|
| 1440 | 154 / 154 | 0 | 154 / 154 | **0** |
| 968 | 126 / **132.5** | 6.5 | **132.5 / 132.5** | **0** |
| 807 | 126 / **132.5** | 6.5 | **132.5 / 132.5** | **0** |
| 600 | 238.3 / **263.8** | 25.5 | **251 / 251** | **0** |
| 390 | 133.3 / **158.8** | 25.5 | **146 / 146** | **0** |

`/studios/1` on the fixture, whose 22-site label is longer still, so the
spread was wider:

| width | before | spread | after | spread |
|---|---|---|---|---|
| 1600 | 154 / 154 | 0 | 154 / 154 | 0 |
| 1440 | 154 / 154 | 0 | 154 / 154 | 0 |
| 968 | 126 / **135.3** | 9.3 | **135.3 / 135.3** | **0** |
| 807 | 126 / **135.3** | 9.3 | **135.3 / 135.3** | **0** |
| 600 | 234.6 / **267.4** | 32.8 | **251 / 251** | **0** |
| 390 | 129.6 / **162.4** | 32.8 | **146 / 146** | **0** |

Identical in light. **No segment is clipped** at any width
(`scrollWidth - clientWidth` is 0 on both halves in all 22 runs), the
labels and figures stay centred in their own half, and `overflowX` is 0.
The control's own box grows from 265.5 to 277.6 at 968 and 807, where
the wider half sets the track and the narrower one catches up; at 600
and 390 the control is stretched and the two halves simply split it.

**Degradation tiers**, studio 1 at 390 dark: reduced motion, reduced
transparency and lite each read 146 / 146, spread 0, the UUID
selectable, band 665.3, zero errors.

---

## confirmFocus.ts, the focus trap, into the three bundles

`7683665`, after merging `entity-pages` at `385be52` in `b10ffb3`.

`pages/src/confirmFocus.ts` grew a Tab trap on `entity-pages`. The tag,
group and studio bundles carried the older byte-identical copy
(md5 `237f61c9288a`). Copied **verbatim**, `cmp` clean against
`pages/src/confirmFocus.ts`, so all four are one file in four places at
md5 `1931419fcb36`, and all three dists were rebuilt from source.

Proved on each page's own Delete dialog, 1600 x 1000 dark, opened with a
real click (`PROBE_ACTIONS` scrolls the button into view first, because
`clickSel` resolves an element's own centre and does not scroll, then
clicks it) and then real keys through `PROBE_KEYS`. Every dialog opens
with Cancel focused, which is round 4's F5, and Cancel is the last
focusable in it:

| page | keys | `document.activeElement` | inside `.modal.show` | route | mutations sent |
|---|---|---|---|---|---|
| `/tags/3`, before | Tab | **BODY** | **no** | /tags/3/scenes | none |
| `/groups/1`, before | Tab | **BODY** | **no** | /groups/1/scenes | none |
| `/studios/47`, before | Tab | **BODY** | **no** | /studios/47/scenes | none |
| `/tags/3`, after | Tab | **the modal itself** | **yes** | /tags/3/scenes | none |
| `/groups/1`, after | Tab | **the modal itself** | **yes** | /groups/1/scenes | none |
| `/studios/47`, after | Tab | **the modal itself** | **yes** | /studios/47/scenes | none |
| `/tags/3`, after | Tab, Enter | the modal itself | yes | /tags/3/scenes, **dialog still open** | **none, `__swallowedOps` empty** |
| `/groups/1`, after | Tab, Enter | the modal itself | yes | /groups/1/scenes, dialog still open | none, empty |
| `/studios/47`, after | Tab, Enter | the modal itself | yes | /studios/47/scenes, dialog still open | none, empty |
| `/studios/464` on :9998, door A, after | Tab | the modal itself | yes | /studios/464/scenes | only stash-tv's `ConfigurePlugin` |

The modal carries react-bootstrap's own `tabindex="-1"`, its footer is
`["Delete", "Cancel"]` in that order on all three pages, and its two
focusables are those two buttons. Before, one forward Tab walked off the
end of the dialog and the keyboard was in the page behind a dialog that
still covered it, with nothing to say so; after, it stops on the modal,
where Enter does nothing. `modalsShown` is 1 in every after-run
including the Tab-then-Enter ones, and the guard recorded no
`tagDestroy`, `groupDestroy` or `studioDestroy` anywhere in this lane.

Enter on :9998 was deliberately not pressed: the fixture runs prove the
key sends nothing, and the user's Stash holds real studios.

---

## The sweep, and what else moved

Three widths, both modes, on `/tags/3`, `/groups/1` and `/studios/1`
with every switch at its default, the baseline restored from
`fixture-mirror` against this lane's `7683665`. **Eighteen of eighteen
combinations are identical** on this page's own node count, the
document's node count, orphaned `refract-tr-*`, `refract-gr-*` or
`refract-sr-*` nodes outside the page root, the number of size and
weight pairs, horizontal overflow, console errors and window errors. The
three numbers that move are the three the items were built to move.

| | Tag 3 band | Group 1 band | Studio 1 band |
|---|---|---|---|
| 1440, before / after | 515.8 / **515.8** | 403.0 / **403.0** | 470.1 / **469.5** |
| 600, before / after | 711.3 / **711.3** | 1034.9 / **1034.9** | 589.6 / **589.0** |
| 390, before / after | 800.4 / **800.4** | 1177.4 / **1233.9** | 646.0 / **665.3** |

Own nodes: tag 183, 184, 186 before and after; group 116, 117, 117
before and after; studio 127 before and **128** after at all three
widths, which is S1's one span. Orphans 0 on tag and group, 1 on studio,
before and after. Pairs 8, 7, 7 before and after. Zero console errors
and zero window errors in all 36 runs, and no horizontal overflow
anywhere.

**The sparse cases at 390 dark**, before against after:

| entity | band | own nodes | pairs |
|---|---|---|---|
| tag 41, no picture, one sub-tag | 228.6 / **228.6** | 26 / 26 | 6 / 6 |
| tag 44, 140 sub-tags | 395.1 / **395.1** | 454 / 454 | 6 / 6 |
| group 2, short name, nothing else | 234.0 / **234.0** | 53 / 53 | 5 / 5 |
| group 3, front cover only | 822.6 / **793.2** | 77 / 77 | 6 / 6 |
| group 6, long name, no links | 685.5 / **656.1** | 74 / 74 | 6 / 6 |
| studio 23, network, one Stash ID | 449.2 / **468.5** | 71 / **72** | 5 / **6** |
| studio 30, empty in every direction | 305.0 / **305.0** | 59 / 59 | 5 / 5 |
| studio 47, no Stash ID, no children | 517.0 / **517.0** | 78 / 78 | 7 / 7 |

Zero errors and zero overflow on all sixteen. Every entity that carries
none of the three things this lane touched is identical to the decimal.

---

## What this lane did not do, and why

- **The tag page's own off-axis name at 390.** The same shape as N3, not
  in this lane's ruling, and the trade is worse there because the
  favourite heart is never absent. Ledger row above.
- **The plural "Stash IDs" over exactly one pill**, which the studio
  review filed beside S1 as "the same tile telling a small untruth". It
  is Stash's own field name, and the label is a key in a read-out grid
  rather than a sentence; pluralising it by count would make it the
  grid's one label that changes with the data. Flagged rather than
  changed.
- **A copy button on the pill**, which the review offered as one of
  three candidate fixes. Printing the value is the one the tag page
  already took, and it needs no new control, no clipboard permission
  story and no confirmation toast.
- **`refract.js`, `css/`, `pages/` and `grid*/`.** Untouched, and
  verified byte-identical to `entity-pages` at 385be52.

## What the template got wrong for these pages

One addition, from the rig note at the top: **on the
`StudioDetailsPanel` door, an expression that resolves a control with a
bare `document.querySelector` can find Stash's own stood-down header
instead of the owned band.** The door keeps that header mounted, so
there are two `.rating-stars` in the document and the first one is 0 by
0. The reading that comes back is a control with no box and five null
hit bands, which is indistinguishable from a component that failed to
render. Every door-A expression should resolve `.refract-sr-band` first
and query inside it.
