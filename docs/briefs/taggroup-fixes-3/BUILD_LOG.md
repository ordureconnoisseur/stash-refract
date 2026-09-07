# taggroup-fixes-3: the owned tag and group pages after review round 3

`docs/briefs/review3-tag-group/REVIEW.md` (branch `review3-tag-group`,
commit f95f6b4) closes all nine of the round-2 items and raises eight new
ones, R1 to R8, plus two corrections and two new rows for the ledger.
This lane fixes all eight and files the ledger work.

## Rig

| Fact | Value |
|---|---|
| Worktree | `Projects\stash-refract-taggroupfix3`, branch `taggroup-fixes-3` off `entity-pages` at f89ed60 |
| Instances | the two development fixtures, tag on :9994 and group on :9995, both serving `stash-fork/ui/v2.5/build` |
| Why not the real Stash | `TagPage` and `GroupPage` are not patch points on v0.31.1, so neither owned page can render there |
| Build measured | this lane's COMMITTED tree copied into each fixture's own `config/plugins/refract/`, the taggroup-fixes-2 rig, with a line appended to that directory's `DEPLOYED_FROM.txt` per deploy and a hash check on every file before any number is taken. Baseline f89ed60 redeployed for every before-measurement |
| Probe | a copy of the SHARED `tools/measure/probe.js` and `stamped.sh` on port 9253, `PROBE_LANE=taggroup-fixes-3`, 9223 changed to 9253 and nothing else. `PROBE_HOVER` and `PROBE_MEDIA` came from the shared file this round; no private harness was written |
| Prescripts | every run carried `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear` and exactly one seed (`pre-ownTagPage-on/-off`, `pre-ownGroupPage-on/-off`) |
| Afterwards | `{ configuration { ui } }` holds no `refract` key on :9994 or :9995; on :9998 the `refract` object holds no `own*` or `webgl*` key |

**Two rig notes.** The hit test counts the rows a control's centre line
actually accepts, from `ceil(top)` to `floor(bottom)`, which is 43 rows
on a 44px box and 23 on a 24px one; the review's "11 of 44" and this
log's "10 of 43" are the same reading of the same defect. And a hover
run does not scroll, so the group runs report the flip's centre at
`scrollTop` 0 and the hover sweep uses that coordinate; using the
post-`scrollIntoView` centre puts the pointer somewhere else entirely.

## R1. The group sleeve's height ladder goes in one file

Commit `1868ab1`, alone, on its own.

`pages-group/src/styles/cascade.css` carried
`#group-page .refract-gr-sleeve .btn { flex: 1 1 0 !important;
min-height: 260px !important }` and `responsive.css` restated the same
mount three times at `#group-page .refract-gr-sleeve > .btn`. Same
specificity, same importance, and `index.ts` imports `group.css`,
`responsive.css`, `cascade.css` in that order, so the unconditional rung
won at every width. Enumerated from the served sheet in source order the
four rules arrived `(max-width:1200)`, `(max-width:820)`,
`(max-width:600)`, then the unconditional one.

The two declarations moved to `responsive.css` as the ladder's first
rung, above its three media steps, and all four lost their `!important`:
nothing else in the document declares `flex` or `min-height` on this
mount, which is why the height budget only ever beat itself. `cascade.css`
keeps every declaration that exists to beat the theme's `.btn` recipe and
says in place why the budget is no longer among them.

**The hit test.** `/groups/1`, the flip's centre line, one
`elementFromPoint` per row, after scrolling the control into view.

| Width | Before | After | Label visible before / after | Mount `min-height` before / after |
|---|---|---|---|---|
| 1600 | 23 of 23 | 23 of 23 | yes / yes | 260px / 260px |
| 1440 | 23 of 23 | 23 of 23 | yes / yes | 260px / 260px |
| 968 | 23 of 23 | 23 of 23 | yes / yes | 260px / **200px** |
| 807 | 43 of 43 | 43 of 43 | yes / yes | 260px / **168px** |
| 601 | 43 of 43 | 43 of 43 | yes / yes | 260px / **168px** |
| **600** | **10 of 43** | **43 of 43** | **no / yes** | 260px / **0px** |
| **390** | **10 of 43** | **43 of 43** | **no / yes** | 260px / **0px** |

Identical in dark and in light at every width, zero console errors and
zero horizontal overflow in all 28 runs. The flip works both ways at
every one of them: a real click takes `aria-pressed` false to true with
the face's alt text going "Front cover" to "Back cover" and the label
"Back" to "Front", and a second click returns all three.

**What moved and what did not.** At 600 and 390 the mount goes 260 to
300 and the sleeve 311 to 351, which is the picture coming out from over
the control. At 968, 807 and 601 the mount's computed `min-height` is
finally the one written for that width, and the sleeve's height does not
move at all (500.3, 648.9 and 791.4 before and after), because
`flex: 1 1 0` grows the mount past both floors whenever the record is
taller than the cover. That is the review's own prediction: the 1200 and
820 rungs were equally dead and had no separate visible consequence on
this fixture. They are alive now and cost nothing here.

## R2. The group scene number takes its own row on a narrow card

Commit `c188a31`.

`css/03_cards.css` reserved a constant `padding-right: 6rem` on
`.card-section-title` for a pill measured at 59.7 to 69.3 wide, on a card
whose width is computed in JS and shrinks with the viewport. One new
`@media (max-width: 600px)` block at the end of the file, no existing
rule touched: the number leaves the title's line, the reserve goes to 0
and the chin lifts by the number's own row, written as
`calc(1.3 * var(--fs-xs) + 0.5rem)` so the lift and the row cannot drift
apart. Measured at 390, the chin's bottom edge and the thumbnail's bottom
edge both land at y 1481.3.

**All 18 cards of group 1, dark and light, switch on and off.** "Truncated"
is the title's own scroll box against its content box, and the natural
width of the same string in the same font is measured off screen: the
longest of the 18 needs 121.1.

| Width | Title box before | Title box after | Truncated before | Truncated after | Card height before / after |
|---|---|---|---|---|---|
| 1600 | 193.6 | 193.6 | 0 of 18 | 0 of 18 | 174.2 / 174.2 |
| 1440 | 161.6 | 161.6 | 0 of 18 | 0 of 18 | 156.2 / 156.2 |
| 968 | 189.1 | 189.1 | 0 of 18 | 0 of 18 | 171.6 / 171.6 |
| 807 | 135.4 | 135.4 | 0 of 18 | 0 of 18 | 141.4 / 141.4 |
| 600 | 155.5 | **239.5** | 0 of 18 | 0 of 18 | 152.7 / 172.8 |
| **500** | 105.5 | **189.5** | **5 of 18** | **0 of 18** | 124.6 / 144.7 |
| **390** | 50.5 | **134.5** | **18 of 18** | **0 of 18** | 93.7 / 113.8 |

The four widths above 600 are byte-identical before and after, in both
modes, with the switch on and off. Below it the number's `position` goes
`absolute` to `static`, the title's `padding-right` 84px to 0px, and the
number stops sharing the title's line on every one of the 18 cards. Zero
errors and zero horizontal overflow in all 56 runs.

**The theme's own page gets the same fix**, which is the point of putting
it in `03_cards.css`: with the switch OFF the numbers are identical to
the owned page's at every width, 18 of 18 truncating at 390 before and 0
of 18 after.

**Why 600 rather than 500.** The reserve stops fitting where the card
crosses 224.7 and the title's box crosses 121.1, which the card-width
curve puts at about 527px of viewport. A breakpoint at 500 would leave
501 to 527 still truncating. 600 is the step at which the group band
itself stops being two columns, so it is a rung the product already has
rather than a number invented for one rule. Nothing truncated at 600
before the change and nothing does after; what changes there is the
arrangement.

## R3. The Custom Fields disclosure takes the ink it has on the theme's page

Commit `75daec1`, in `pages-tag/src/styles/cascade.css`.

Stash builds the disclosure as `btn btn-primary`, so the theme's own
`body.stash-liquid-glass .btn-primary { color: var(--accent-bright)
!important }` reaches it inside the owned band, where on the theme's page
something in the `.detail-header` scope beats it. Only the ink changed.
The size and the weight are Stash's and stay Stash's, which is the
ruling: the control matches the theme's page rather than being restyled
into the band's eyebrow.

**Measured on `/tags/3`, six widths, both modes.** `.collapse-button`'s
computed colour, on the owned page and, in the same build, on the
theme's page with the switch off:

| | Owned page before | Owned page after | Theme's page |
|---|---|---|---|
| Dark | `rgb(251, 146, 60)` | **`rgba(255, 255, 255, 0.92)`** | `rgba(255, 255, 255, 0.92)` |
| Light | `color(srgb 0.505 0.190 0.026)` | **`rgba(0, 0, 0, 0.88)`** | `rgba(0, 0, 0, 0.88)` |

Identical at 1600, 1440, 968, 807, 600 and 390. The size and weight are
14.00 / 600 before and after and on the theme's page. Sampled from the
rendered pixels as the modal colour of the control's whole box, the
disclosure reads 8.34:1 dark and 8.52:1 light before, and it stays above
its floor after.

## R4. The tag page's Stash ID is printed

Commit `75daec1`, in `pages-tag/src/tag/Record.tsx` and `tag.css`.

The pill kept `stashdb.org` and its link; the identifier now sits beside
it as its own text node, at the `--fs-sm` / 500 rung the band's chips
already use, in `--text-muted`, with `word-break: break-all` so a
36-character string cannot push a 390px band sideways. The anchor's
`title` is gone, because a tooltip that repeats visible text is noise.

| | Before | After |
|---|---|---|
| Text nodes in the band matching a UUID | **0** | **1**, in `.refract-tr-sid-value` |
| Anchor `title` | the identifier | `null` |
| Anchor `href` | unchanged | unchanged |
| A `Range` over the value reads back | nothing to select | the full identifier |
| Value's size and weight | n/a | 11.20 / 500, a rung the band already had |

True at all six widths in both modes, with no horizontal overflow at any
of them. The cost is the band's height at the narrow steps, where the
value takes a line of its own: 782.1 to **800.4** at 390 and 712.9 to
711.3 at 600 (the reveal's weight, R6, gives some of it back). At 1600
the band goes 517.4 to 515.8.

## R5. The flip's hover moves the glaze

Commit `78a3480`, in `pages-group/src/styles/group.css`. Measured with a
real pointer move at the flip's own centre, at each width's own
coordinate.

| Dark | Before | After |
|---|---|---|
| Background at rest | `rgba(249, 115, 22, 0.12)` | `rgba(249, 115, 22, 0.12)` |
| Background hovered | `rgba(249, 115, 22, 0.2)` | **`rgba(249, 115, 22, 0.22)`** |
| Rim at rest | `rgba(249, 115, 22, 0.28)` | `rgba(249, 115, 22, 0.28)` |
| Rim hovered | `rgba(249, 115, 22, 0.28)`, declared and inert | `rgba(249, 115, 22, 0.28)`, no longer declared |

0.22 is 6.5's own hover glaze and the value the action row's buttons on
the same page already fill to; 0.2 was that pattern rounded off.

**In LIGHT mode the declaration was not inert, it was backwards**, and
that is this lane's own finding rather than the review's, which measured
dark only. `--accent-glow` resolves to 0.28 in dark and to **0.18** in
light, and the resting rim in both modes is 0.28:

| Light | Before | After |
|---|---|---|
| Rim at rest | `rgba(234, 88, 12, 0.28)` | `rgba(234, 88, 12, 0.28)` |
| Rim hovered | **`rgba(234, 88, 12, 0.18)`** | **`rgba(234, 88, 12, 0.28)`** |
| Background hovered | `rgba(234, 88, 12, 0.2)` | `rgba(234, 88, 12, 0.22)` |

So in light mode hovering the control made its rim RECEDE while its fill
came forward, which is the same class of defect as the reveal's light
hover one round earlier and the same cause: a token that flips reused as
though it did not. Removing the declaration fixes both modes at once.

**A second proof of R1 fell out of this sweep.** The hover runs put a
real pointer at the flip's own centre at each width. At 600 and 390
before the fix, `:hover` did not match at all: the pointer landed on the
cover art, because 33 of the control's 44 rows were behind it. After the
fix `:hover` matches at every one of the six widths in both modes.

## R6. The type census, recounted at every width

Commits `75daec1`, `f38c9fa` and `afa7034`.

The round-3 census counted seven pairs by excluding Stash's Custom
Fields. Recounting with the component counted in, and at all six widths
rather than at the design width, found **three** missed pairs, not two.

| | Before | After |
|---|---|---|
| The band's own pairs at 1600 | 7 | 7 |
| The band's own pairs at 600 and 390 | **8** | **7** |
| The extra one below 820 | `11.20 / 600`, the three reveal controls, beside 46 chips at `11.20 / 500` | folded into `11.20 / 500` |
| With Custom Fields, collapsed | 8 (the disclosure at 14 / 600) | 8 |
| With Custom Fields, open | 9 (plus the field names at 14 / 700) | 8 |
| Field name weight | 700 | **600**, which `.detail-header .detail-item-title` already gives it everywhere else |

The eighth pair is Stash's own control at Stash's own size and weight,
and it stays: R3's ruling is that the disclosure matches the theme's page
rather than being restyled into the band's eyebrow. What the fold buys is
that the band draws the same eight in both of the component's states and
the same seven of its own at every width, where before it drew seven at
1600, eight at 390, and nine with the fields open.

## R7. One reduced-transparency answer for both bands

Commit `75daec1`, in `pages-tag/src/styles/responsive.css`. Measured with
`prefers-reduced-transparency: reduce` emulated, at 1600 and 390 in both
modes.

| Band | Before | After |
|---|---|---|
| Tag | filter none, opacity **0.2** | filter none, opacity **0.35** |
| Group | filter none, opacity 0.35 | filter none, opacity 0.35 |

0.35 is what the theme's own performer band and the owned performer page
already answer, so this is three surfaces against one rather than a coin
toss. The owned studio page still answers 0.12 and the theme's banded
entity head removes the layer entirely; both are ledger rows.

## R8. The lineage mark is a hairline elbow

Commit `75daec1`, in `pages-tag/src/tag/icons.tsx` and `tag.css`.

| | Before | After |
|---|---|---|
| Box | 8.4 x 8.4 | **12 x 12** |
| `viewBox` | `0 0 320 512` (a filled chevron) | `0 0 12 12` |
| Fill / stroke | `--text-muted` / none | **none / `--glass-border-bright`** at 1px |
| Transform | `rotate(90deg)` | **none**, the path is drawn the way it reads |
| Colour, dark / light | `rgba(255,255,255,0.55)` / `rgba(0,0,0,0.65)` | `rgba(255,255,255,0.22)` / `rgba(0,0,0,0.18)` |
| Rendered ink | 7.3 x 4.2 | 7 x 7 |
| `cursor` | `auto` | `auto` |

A stroked mark carries far less ink than a filled one, which is why it
grows from 8.4 to 12 and still reads quieter. The colour is the hairline
token the divider inside Stash's own tag chips took one round earlier
(N7), so the two marks in this row belong to one vocabulary. Judged at
four times render size in `shots/`.

## The ledger

`docs/briefs/owned-pages/LEDGER.md` takes the reviewer's two corrections,
one correction of this lane's own, one new build row and the two
inherited rows.

- **The reveal weight is three answers, not two.** Re-counted in the
  source: `pages/`'s `.refract-pr-more` is `--fs-base` at 600,
  `pages-studio/`'s two are `--fs-sm` at 500, and the tag page's
  `.refract-tr-reveal` and the group page's `.refract-gr-more` were
  `--fs-sm` at 600. This lane took its two to 500 (R6 above), so the row
  is down to two answers and `pages/` is the odd one.
- **Thirteen danger-glaze literals, not four.** Counted with
  `grep -c 'rgba(var(--danger-rgb)'`: five in
  `pages-studio/src/styles/cascade.css`, four in `pages-tag/`'s and four
  in `pages-group/`'s. The row said four, which was the studio file's
  count alone.
- **The owned studio band answers reduced transparency at 0.12** where
  the other three owned bands and the theme's performer band now all
  answer 0.35. New row, raised by this lane in doing R7.
- **Stash's tag chips announce the hierarchy divider.** The
  `.vertical-line` span holds a literal pipe that N7 pushed out of a 1px
  box; it is still in the accessible name on both the owned page and the
  theme's. Inherited.
- **Stash's `.collapse-button` carries no `aria-expanded`.** Measured
  again this round on both pages: the attribute is `null` at every width
  in both modes. Inherited.

## The sweep, and what else moved

Six widths, dark and light, on `/tags/3` and `/groups/1` with the switch
on, baseline f89ed60 against this lane's afa7034. Every run: zero
horizontal overflow, zero console errors, the body class present, the
band's left edge at x 27, and the two modes identical at every width on
both pages.

Band height and own-node count:

| Width | Tag before | Tag after | Group before | Group after |
|---|---|---|---|---|
| 1600 | 517.4 | 515.8 | 403.0 | 403.0 |
| 1440 | 517.4 | 515.8 | 403.0 | 403.0 |
| 968 | 573.0 | 571.4 | 537.4 | 537.4 |
| 807 | 643.7 | 642.1 | 686.0 | 686.0 |
| 600 | 712.9 | 711.3 | 994.9 | **1034.9** |
| 390 | 782.1 | **800.4** | 1137.4 | **1177.4** |

The tag band loses 1.6px at every width above 600 (the reveal's weight)
and gains 18.3px at 390, which is the printed Stash ID taking a line of
its own. The group band gains 40px at 600 and 390, which is R1's cover
coming out from over the flip.

Own nodes: tag 47 to 48 at 1600 (the value's span), 50 to 51 at 390;
group 53 and 54 unchanged, because R1 and R5 add no markup.

**Contrast, from rendered pixels, as the modal colour of each element's
own box.** The new and changed strings:

| | Before | After |
|---|---|---|
| Custom Fields disclosure, dark | 8.34 | **15.98** |
| Custom Fields disclosure, light | 8.52 | **15.97** |
| The printed Stash ID, dark / light | did not exist | **6.22 / 6.87** |
| `stashdb.org` pill, dark / light | 7.69 / 7.53 | 7.69 / 7.53 |
| "Stash IDs" label, dark / light | 6.22 / 6.87 | 6.22 / 6.87 |

Every element in both bands still clears the 4.5 floor in both modes.
The tag band's text elements read a worst of **5.34** dark (the scope
noun) and 6.26 light; the group band's 30 read 5.95 and 6.26. The tag
band went from 59 elements to 60, which is the printed identifier, and
its worst reading did not move.

Two readings in every one of those runs are the method rather than the
page, and both are in the baseline as well: a 28px display title's own
box is mostly ink, so the modal-colour method reads the ink as the
ground and scores the title at 1.16 to 1.22; and a minimal card's title
is painted with `background-clip: text` and computes
`color: transparent`, which any composite-the-ink method scores as 1.0.
Neither is a contrast defect and neither changed.

## Two proofs that fell out of the rig

- **R5's sweep re-proves R1.** The hover runs put a real pointer at the
  flip's own centre. At 600 and 390 on the baseline, `:hover` did not
  match at all: the pointer landed on the cover art. After R1 it matches
  at all six widths in both modes.
- **R5 was worse in light mode than the review recorded.** See R5 above:
  `--accent-glow` is 0.28 in dark and 0.18 in light, so the declaration
  the review found inert was actually taking the rim backwards in light.

## The stand-down on a released Stash

Both bundles were carried on to the user's own Stash on :9998 by a
temporary dev plugin (`zz-refract-tgfix3-dev`), which was deleted and the
plugins reloaded immediately afterwards. Nothing was written and the
theme's own deploy directory was not touched.

| | `/tags/376` | `/groups/1` |
|---|---|---|
| Own `refract-tr-*` / `refract-gr-*` nodes | 0 | 0 |
| Body class | none | none |
| Stash's own tabs | 7 | 3 |
| `.detail-header` present | yes | yes |
| Console errors | 0 | 0 |
| The stated reason logged | yes | yes |

`{ configuration { ui } }` afterwards: the fixtures hold no `refract`
key at all, and :9998 holds 52 keys of which none is an `own*` or a
`webgl*`.

## What was NOT changed, and why

- **The disclosure is not restyled into the band's eyebrow.** R3's
  ruling is that it matches the theme's page, which draws it at 14 / 600
  in `--text`. That leaves one size and weight pair beyond the band's own
  seven, and folding it would need a decision that this is Refract's
  control rather than Stash's. Flagged rather than taken.
- **`--danger-tint` and a `--scrim` ink counterpart** are still ledger
  rows for the foundations lane; this lane added none of the thirteen
  literals and removed none.
- **`aria-hidden` on Stash's `.vertical-line`** and `aria-expanded` on
  its `.collapse-button` are Stash's markup on both pages. Ledger rows.
- **The `pages/` reveal at `--fs-base` / 600** is the last of the three
  disclosure weights and belongs to that lane.
