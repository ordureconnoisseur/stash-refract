# Owned tag and group pages: review round 2

Reviewed by the `review2-tag-group` lane, 2026-09-07, against the 1.25.0
candidate after the `taggroup-fixes` lane's pass. Nothing in this repo
changed except this file; nothing was deployed; nothing was written to any
database.

## Rig

| Fact | Value |
|---|---|
| Build measured | the deployed tree at `C:\Users\ethork\.stash\plugins\refract\`, `refract.js` sha256 `d6c1ea5fd22f`, tree 8f08057. Verified byte-identical (with `\r` stripped) across the repo tip, the two fixtures and the deploy dir for `refract.js`, both bundles' `.js` and `.css`, and `css/03_cards.css`. |
| Stand-down instance | the user's real Stash on :9998 behind the auth proxy, v0.31.1, read only |
| Tag surface | the tag lane's development fixture on :9994, `refract 1.25.0`, tags 3, 41, 43 and 44 |
| Group surface | the group lane's development fixture on :9995, `refract 1.25.0`, groups 1, 2 and 3 |
| Why two fixtures | `TagPage` and `GroupPage` are not patch points on v0.31.1, so neither owned page renders on the user's Stash. Both fixtures serve the same deployed tree. |
| Probe | private copy of `probe.js` and `stamped.sh` on port 9246, `PROBE_LANE=review2-tag-group`. Three additions to the copy: a CDP bridge (`window.__cdp`, `__hover`, `__unhover`, `__click`, `__key`, `__wait`) so hover is a real `Input.dispatchMouseEvent` pointer move and Enter is a real key event; `PROBE_MEDIA_FEATURES` for `prefers-reduced-motion` and `prefers-reduced-transparency`; nothing else. |
| Prescripts | every run carried `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear` and exactly one seed (`pre-ownTagPage-on/-off`, `pre-ownGroupPage-on/-off`), plus a helper file of my own and, where a run needed it, one extra pinned key (`refract.minimalCards`, `refract.liteMode`, the two WebGL switches) |
| Contrast | sampled from the rendered screenshot: the modal colour of a three-pixel band under each element's top edge across the middle 60 per cent of its width, with the element's own computed colour composited on to it |
| Afterwards | `{ configuration { ui } }` holds no `refract` key at all on :9994 or :9995, and on :9998 the `refract` object holds 53 keys, none of them `own*` or `webgl*`. Nothing was removed. |
| Not a finding | the guard swallowed exactly one `ConfigurePlugin` write per load on :9998 and one `configureUISetting` on the fixtures, which is the known stash-tv and settings-sync noise |

Two harness mistakes are recorded because either would have produced a
wrong finding. First, `document.styleSheets` enumeration must test
`selectorText` BEFORE recursing into `cssRules`: Chrome gives every
`CSSStyleRule` an empty `cssRules` list for CSS nesting, so a naive
recursion returns before it ever reads a selector and reports that a rule
which is plainly in the served file does not exist. Second, a real pointer
click on a control whose position moved after the previous interaction can
land on whatever is now under the coordinate: one collapse test clicked a
sub-tag chip and navigated to `/tags/101`, which looked exactly like the
band unmounting. Both were caught by re-measuring, not by reading the
output.

---

## 1. Verdict

Fourteen of the sixteen round-1 findings are genuinely closed, verified by
this lane's own numbers rather than the fix lane's: the Edit hand-back
works on both pages and survives three cycles, Merge opens in place, the
description has its disclosure, the sub-tag budget lands on a row
boundary, the name wraps, reduced motion covers both bands completely, and
five cold loads of each page are byte-identical at every one of five
widths in both modes with zero console errors and zero horizontal
overflow. Neither switch is safe to offer as the default yet, for two
reasons that both arrived with the fixes: the group scene number's fix
reserves its width twice, so every card on every group page loses 168px of
title where it should lose 84, and both owned bands drop the theme's own
44px touch floor on the controls their responsive sheets did not
enumerate, which on a phone turns the group's rating stars from 44 by 44
into 17.5 by 21. The truncated card titles would embarrass the author
first, because they are the busiest surface on the page and the cause is a
padding declared on a parent and again on its only child.

---

## 2. Re-verification of round 1

Sixteen findings, by the reviews' own steps and numbers.

| # | Finding | Status | My measurement |
|---|---|---|---|
| T1 | Edit hands the page over and never takes it back | Closed | `/tags/3` 1600 dark: 40 `refract-tr-*` nodes, Edit gives `.detail-header.edit` with 17 inputs and 0 own nodes, Cancel returns 40 nodes with `refract-owned-tag` back. Three consecutive cycles: 1966 doc nodes, 764, 1967, 764, 1967, 764, 1967. No leak past the first cycle's +1. |
| T2 | "More actions" replaces the page | Closed | Row reads Edit / Auto tag… / Merge... / Delete. Merge opens Stash's own two-step dialog in place (`rgba(11,11,11,0.94)`, 16px radius, Source and Destination), the band stays at 21 nodes throughout, Cancel closes it, nothing reached the database. |
| T3 | Description clamps with no disclosure | Closed | `/tags/3` at 390: body 126 against scrollHeight 210, "More" present, expands to 210 and the band 703.9 to 787.9, "Less" by real Enter collapses to 126, `aria-expanded` correct both ways, the control still present while open. |
| T4 | Silent stand-down on a Stash that cannot host it | Closed | Real Stash :9998, `/tags/376`, switch on: zero own nodes, no body class, Stash's 7-tab page intact, zero errors, and exactly one line, "[refract-tag] TagPage not patchable on this Stash …". The group line is there too on `/groups/1`. |
| T5 | A URL at an empty tab leaves no active tab | Closed | `/tags/3/galleries`: 3 links in the DOM, 3 visible, the active Galleries tab among them. The same holds dynamically: switching scope while on `/tags/3/performers` keeps Performers visible and active at a zero count. |
| T6 | Zero-count destinations disappear on an empty tag | Still open, now measured | See section 3. The ruling this needs is in the ledger; the numbers are below. |
| T7 | The name truncates with no way to read it | Closed | Both names compute `white-space: normal` with a two-line clamp. At 390 "The Ashgrove Sequence" is two lines at 58.8px with scrollWidth equal to clientWidth; "Performer attribute" fits on one. |
| T8 | Two chip vocabularies in one band | Closed on the tag page, open on the group page | Tag band chips: fill 0.05, padding 0 paid by the anchor, line-height 1, height 24, cursor pointer, anchor covering 89 to 90 per cent of the pill, and a real-pointer hover taking the fill 0.05 to 0.08 and the rim 0.12 to 0.22. The group band's chips are unchanged: see N3. |
| T9 | The sub-tag budget cuts through a chip row | Closed | `/tags/44` (140 children): `max-height` 112.8px, four rows at 232.3, 261.9, 291.5 and 321.1, 56 chips fully visible, zero chips intersecting the clip edge, `mask-image: none`. |
| T10 | Voice | Closed | "Show all 140 sub-tags" pairs with "Show fewer" and round-trips; "Show all 6 aliases"; "Auto tag…" now opens Stash's own three-line warning with Confirm and Cancel and fires nothing until confirmed. |
| T11 | Reduced motion misses the action row | Closed | With the feature emulated, all 182 elements inside `.refract-tr-band` report zero transitions and zero animations. |
| T12 | Colour literals under the button tint | Closed | Every action button on both pages reads `background-color: rgba(20, 20, 24, 0.5)`, which is `--scrim-rgb`, with the accent layer at `rgba(249, 115, 22, 0.12)` filling to 0.22 on a real-pointer hover. |
| G1 | Scene number over the card title | Closed as an overlap, regressed into the title | No card has ink on ink: the number sits in a `rgba(20,20,24,0.72)` pill at the line's end, 23.9px clear of the title's content edge, and card height is back to 174.2 against a 174.2 thumbnail. But the reserve is applied twice: see N1. |
| G2 | Edit hands the group page over | Closed | 53 nodes, Edit gives 0 with the form, Cancel returns 53, three cycles, doc nodes 1929 / 615 / 1930 repeating. |
| G3 | The group name truncates | Closed | See T7. |
| G4 | A cover with a short record leaves a third of the band empty | Closed | Group 3: band 425 to 295, sleeve 390 to 260, empty ground under the record 171.2 to 57.2. Group 1: band 458 to 403, cover 260 by 390 to 224.6 by 337, empty ground 17.5. |
| G5 | The flip wears read-out material | Closed as material, and it cost the hover | 62 by 24, `rgba(249,115,22,0.12)` fill on a `rgba(249,115,22,0.28)` rim at `--text` and 500. But the control now has no hover response at all: see N4. |
| G6 | Ten size and weight pairs in the band | Closed | Group 1: seven pairs (10.08/600, 11.2/500, 12.25/400, 12.25/600, 14/400, 21/600, 28/600). Group 3: six. The tag band is at eight: see N7. |
| G7 | Reduced motion covers only the flip | Closed | All 116 elements inside `.refract-gr-band` report zero transitions and zero animations. |
| G8 | Colour literals | Closed | See T12. |

Tally: fourteen closed, one closed on one page and open on its sibling
(T8, now N3), one still open and awaiting the ruling it was handed back
for (T6). Two of the closures introduced a new defect on the same
surface (G1 into N1, G5 into N4).

---

## 3. The T6 ruling, with the number the ledger asked for

The ledger's row says the answer is to match Stash's stock page exactly,
and asks for a measurement of that page. Here it is, taken by counting
`.nav-tabs .nav-link` in the DOM (which is what Stash renders) against the
ones whose computed `display` is not `none` (which is what the user sees).

| Case | Stash renders | Theme's page shows | Owned page shows |
|---|---|---|---|
| Tag 41, nothing at any scope, one sub-tag | 7 | 7 | 1 (Scenes, no badge) |
| Tag 43, 7 scenes and nothing else | 7 | 1 (Scenes 7) | 1 (Scenes 7) |
| Tag 3, counts only at the descendant scope | 7 | 7, none badged | 2 (Scenes 20, Performers 6) |
| Tag 376 on the user's real v0.31.1 | 7 | 7 | not hostable |
| Group 2, a name and nothing else | 3 | 3 | 3 |
| Group 3, 6 sub-groups and nothing else | 3 | 1 (Sub-Groups 6) | 1 (Sub-Groups 6) |
| Group 1, scenes and performers, no sub-groups | 3 | 2 | 2 |

Three facts fall out of that table, and together they change the shape of
the question.

1. **Stash's stock page never drops a destination.** Seven tab links on
   every tag, three on every group, whatever the counts, on the fixture
   and on the user's own v0.31.1. So "match Stash exactly" means keeping
   every destination on both pages, which is a bigger change than T6 was
   framed as.
2. **The theme already drops them, and has shipped that way.** The rule at
   `css/18_entity_pages.css` hides any `.nav-link` without a badge as soon
   as one tab has a badge, so the theme's own tag page shows 1 of 7 on tag
   43 today. The owned tag page is not departing from the theme in the
   ordinary case; both depart from Stash.
3. **The two owned pages answer the question differently, and that is the
   part that is this lane's to fix.** The group page renders Stash's full
   rail and lets the theme's stylesheet decide, so it inherits the theme's
   "keep them all when nothing is badged" branch and matches the theme
   exactly in all three group cases. The tag page renders only the
   destinations that have a count, so no stylesheet rule can ever give it
   the all-empty branch: tag 41 gets one tab where the theme gives seven.

The live consequence, which is worse than the static case the review
described: on `/tags/3/performers` with the scope set to "This tag", the
rail collapses to the single tab the user is standing on, and Scenes, which
holds 20 scenes one scope-click away, is not reachable by click at all. The
same is true of `/tags/41/images`, which renders correctly by URL and shows
a one-tab rail.

The cheapest fix that also settles the inconsistency is to make the tag
page do what the group page already does: render every destination and
leave the hiding to `18_entity_pages`. That alone brings the tag page to
parity with its sibling and with the theme. Whether the theme's rule itself
should stop hiding zero-count tabs is a separate ruling about
`18_entity_pages`, and it is the one that "match Stash exactly" actually
requires.

---

## 4. New findings, ranked by how often a user would hit them

### N1. The scene number's width is reserved twice, so every group card's title loses 168px instead of 84

**Steps.** `/groups/1`, 1600 by 1000, dark, Scenes tab, default card style
(`refract-minimal-cards`, which is on by default). No interaction needed.

**What happened.** `css/03_cards.css` declares

```css
body.stash-liquid-glass.refract-minimal-cards #group-page .scene-card .card-section-title,
body.stash-liquid-glass.refract-minimal-cards #group-page .scene-card .card-section-title .TruncatedText {
    padding-right: 6rem !important;
}
```

`.TruncatedText` is the only child of `.card-section-title`, so the 84px is
taken from the title's content box and then taken again from the box inside
it. Measured on all 18 cards: the `h5` is 277.6px wide, the inner
`TruncatedText` box is 193.6px, and its own content width is 109.6px. The
number's pill needs 59.7 to 63px, so the honest reserve is one 84px, not
two.

The cost, measured by adding `padding-right: 0` to the inner selector in
the page and re-reading (a measurement only, nothing written): titles
truncate at 109.6px of text instead of 193.6px. Two of the fixture's 18
titles truncate that would not otherwise ("The Hall in October" at 117.2px
of ink renders as "The Hall in…"), and four more sit within 5.1px of the
edge. On a library with ordinary scene titles this is most cards.

**What should happen.** One reserve, on the element that lays the two
strings out beside each other. The build log's own reasoning ("the title
gives up 6rem, which is the number's own width plus a gap") describes a
single reserve and the rule ships two.

**Rule.** 10.3, the computed style matching the intent rather than the rule
having shipped: the intended 84px reserve computes as 168. Also 6.4, since
the surviving budget is now set by a padding rather than by the layout.

**Fix.** Build, one selector: drop `.card-section-title .TruncatedText` from
that rule, or move the padding to the inner element alone.

### N2. Both owned bands lose the theme's 44px touch floor on the controls their responsive sheets did not list

**Steps.** `/groups/1` and `/tags/3` at 390 by 844, dark, switch on and then
off for the comparison.

**What happened.** The theme's floor lives in `css/08_misc_mid.css` keyed to
`.detail-header:has(.tag-head) .btn`, `.detail-header:has(.group-head) .btn`
and `#performer-page .refract-ph .rating-stars button`. An owned band
replaces `.detail-header` and its head class, so none of those selectors
reach it and every control has to be restated in the bundle's own
`responsive.css`. Both restatements are incomplete. Measured at 390:

| Control | Theme's page | Owned page |
|---|---|---|
| Group rating stars (five buttons) | 44 by 44, `min-height: 44px` | 17.5 by 21, `min-height: auto` |
| Group rating control overall | 247.8 by 44 | 146.9 by 21 |
| Tag Custom Fields disclosure | 44 tall, `min-height: 44px` | 33.5 tall, `min-height: 0px` |
| "More" / "Less" on the description and synopsis | no counterpart | 26.8 by 20.4 and 38.8 by 20.4 |
| "Show all 6 aliases", "Show all 34 sub-tags" | no counterpart | 90.3 by 20.4 and 109 by 20.4 |

Everything the two sheets did list is correct: Edit 44.2 by 44, Delete 58.1
by 44, Auto tag and Merge 44 tall, the favourite 44 by 44, the flip 62.3 by
44, the scope segments 50.9, the tabs 44.

The rating case is worse than an omission, because it is a documented
decision resting on a number that does not reproduce.
`pages-group/src/styles/responsive.css` says, beside the list: "The rating
control is deliberately NOT in this list. Measured at 390 on both pages,
the theme's own mobile sheet already sizes a star button to exactly 44 by
44, so a rule here would be a second selector saying the same thing."
Measured at 390 on both pages in this build: 44 by 44 with the switch off,
17.5 by 21 with it on. The comment is true of the theme's page and false of
the owned one, which is the page it exempts.

**What should happen.** The floor the theme already keeps. This is also the
one control on the group band that writes a value, so a missed tap has a
consequence.

**Rule.** 10.3's touch floor, 6.11 (the mobile chrome's own controls are all
44), and P6: the theme's page could be rated with a thumb and the owned one
cannot.

**Fix.** Build. Add `.refract-gr-band .rating-stars button` and the tag
band's `.custom-fields` disclosure to the two 44px blocks, and decide
whether a reveal is a control (it changes what is on screen, so by 6.7's own
test it is) or an exempt read-out like a chip.

### N3. The group band's tag chips are still the defect T8 named, with the numbers to match

**Steps.** `/groups/1`, 1600 by 1000, dark, the six chips in the band's Tags
column, hover measured with a real pointer move through CDP.

**What happened.** Against the tag band's chips in the same build:

| | Group band | Tag band |
|---|---|---|
| Fill | `rgba(255,255,255,0.08)` | `rgba(255,255,255,0.05)` |
| Padding | 2.464px by 7.84px on the pill | 0 on the pill, 0 10px on the anchor |
| Line-height | 15.68px | 11.2px |
| Height | 26.58 | 24 |
| Cursor on the pill | `auto` | `pointer` |
| Anchor's share of the pill's area | 55 to 61 per cent | 89 to 90 per cent |
| Hover with a real pointer | nothing changes | fill 0.05 to 0.08, rim 0.12 to 0.22 |

So 39 to 45 per cent of each group chip looks like a link and does nothing,
and a link that navigates to a filtered group list gives no hover feedback.
That is the T8 sentence verbatim, one page over. The ledger carries this as
"Group band tag chips still take `04_filters`'s detail-pill treatment",
which reads as a treatment question; the dead hit area and the missing
hover are not in that row and are the reason it is not cosmetic.

**Rule.** 6.7, a pill that mutates something must look different from one
that reports something, and here the two owned pages disagree about which
of them a tag chip is. `10_pills_badges.css`'s own note that a chip which
needs to differ states why at its own selector.

**Fix.** Build, the same one the tag page took: add
`:where(#group-page.refract-gr) .tag-item` to the read-out branch and the
hover branch in `10_pills_badges.css`, and exclude it from `04_filters`'s
detail-pill block and `08_misc_mid`'s blanket badge fill the way
`.refract-tr *` already is.

### N4. Two controls give no hover feedback, and one of them lost its own house focus ring in the same rule

**Steps.** `/groups/1` and `/tags/44`, 1600 by 1000, dark, real pointer move
on to each control, 450ms settle.

**What happened.** The sleeve flip is `:hover` (checked with
`el.matches(':hover')`) and nothing moves: background stays
`rgba(249,115,22,0.12)`, border stays `rgba(249,115,22,0.28)`, colour and
box-shadow unchanged. The bundle does ship a rule for it,
`.refract-gr-sleeve-flip:hover { background: rgba(var(--accent-rgb), 0.2);
border-color: var(--accent-glow) }` at specificity (0,2,0). The chip-control
recipe it joined in G5 is `body.stash-liquid-glass :is(…, .refract-gr-sleeve-flip)`
at (0,2,1), so the resting background wins on specificity no matter what
the source order is, and `pages-group` loading after `10_pills_badges` does
not help. This is exactly the trap the fix lane wrote up for the tag chips
in the same pass ("the chip recipe's rule is (0,2,1) and a bare class
selector is (0,1,0)"), applied to the rule one line further down.

The same recipe sets `box-shadow: none` and its own `border-color`, so
`.refract-gr-sleeve-flip:focus-visible`'s house ring loses too: focused, the
flip shows only the theme's global 2px accent outline, no 2px shadow ring
and no rim brighten, where Edit and Delete beside it show both.

Separately, the reveal controls on both pages ("More", "Less", "Show all N
…") have no hover rule at all: measured hovered, colour, background, border
and shadow all unchanged. They are the only text-only controls in either
band, and at 20.4px tall (N2) hover is the only affordance they could have.

**Rule.** 10.3 again, a correct rule that lost the cascade. 6.5 for a
control with no hover state.

**Fix.** Build. Raise the flip's hover and focus rules to at least (0,2,1),
for example by scoping them `#group-page .refract-gr-sleeve-flip:hover`, and
give the reveals a hover.

### N5. Tabbing into the clipped sub-tag run silently scrolls it, and the first rows cannot be got back

**Steps.** `/tags/44` (140 sub-tags), 1600 by 1000, dark, collapsed run. Tab
forward past the 56th chip, or focus any chip beyond the fourth row.

**What happened.** All 140 anchors stay in the tab order while
`.refract-tr-run-list` is clipped to four rows with `overflow: hidden`.
Chrome scrolls a hidden overflow container to reveal a focused descendant:
focusing the 57th chip ("Descriptor 057") moved the list's `scrollTop` from
0 to 74, and the first visible chip moved from y 233.3 to y 159.3. There is
no scrollbar, no wheel target and no way back to rows one and two except
more tabbing, and the control underneath still reads "Show all 140
sub-tags" while the run is already showing a different four rows.

**What should happen.** Either the clipped chips leave the tab order until
the run is expanded, or the reveal expands when focus enters the hidden
part. The second is friendlier and is what the reveal is for.

**Rule.** P6 (a route into the run exists with no route back out) and 6.4's
reason for preferring a disclosure to an inner scrollbar, which this is a
hidden version of.

**Fix.** Build. `tabindex="-1"` on the chips past the budget while
collapsed, or expand on `focusin`.

### N6. The tag band carries eight size and weight pairs where the group band carries seven

**Measured**, elements with their own text inside `.refract-tr-band` at 1600
dark on tag 3, excluding Stash's own custom-fields component: 28/600 (the
name), 17.5/600 (the two scope numbers), 14/400 (the description),
12.25/600 (Edit), 12.25/400 (the three secondary buttons), 11.2/500 (44
chips), 11.2/400 (the word "scenes" twice), 10.08/600 (six labels).

Every size is a scale token, and the odd rung is a weight rather than a
size: `11.2px/400` exists only for `.refract-tr-scope-noun`, the word
"scenes" beside each scope figure, one weight below the 44 chips at the same
size. 3.5 rule 2 asks a surface for six or seven pairs; the sibling page was
brought to seven in this same pass and this one was not looked at.

**Fix.** Design. Fold the scope noun on to 11.2/500, or on to the 10.08/600
label rung it sits under.

### N7. Stash's tag-hierarchy glyph reads as a rendering fault inside a 24px chip

**Steps.** `/tags/3` or `/tags/44`, 1600, dark, the lineage row and any
sub-tag that has children of its own.

**What happened.** Stash builds those chips as
`<a><div>Name<span class="icon-wrapper"><span class="vertical-line">|</span><svg class="tag-icon">…`.
The theme sizes the pair (`04_filters` sets the icon to 0.75rem, the tag
bundle sets the divider to `--glass-border-bright` and the icon to
`--text-muted`), so it is a styled element rather than an oversight. At the
band's 11.2px chip the divider renders as a 3.3px literal pipe at 0.22 alpha
and the folder-tree icon as 9.5 by 7.4px of five separate strokes. In a
screenshot at render size the pair reads as a broken glyph rather than as
"this tag has children", which is 3.2's small-glyph corollary: the check is
an eyeball at final render size, not a geometry calculation.

**Fix.** Design. Either give the glyph a size it can resolve at, or drop it
inside the band and let the sub-tag run carry the same information, which it
already does.

### N8. The two bundles state the same veil two different ways

`pages-tag` defines `--refract-tr-veil-rgb` (10,10,10 dark, 255,255,255
light) plus `--refract-tr-plate-ground`, and the light mode flips the token.
`pages-group` writes the gradient's two stops as literals in
`.refract-gr-veil` and restates the whole gradient in a
`body.refract-light` block. Both carry the same correct reason (a film over
a picture is not a mode ground, 3.1 rule 4), and both were left out of the
T12 sweep for that reason, so neither is wrong. They are the only two
remaining colour literals in either bundle and they are the same decision
written twice in two forms, which is what a drift ledger row is for.

**Fix.** None required. Ledger.

---

## 5. What passed, so the fix lane need not re-verify it

- **Determinism.** Five cold loads of `/tags/3` returned band 517.4, x 27,
  width 1546, 40 own nodes, 1,646 nodes under the page and 1,966 in the
  document, two visible tabs, zero errors, no overflow, every time. Five
  cold loads of `/groups/1` returned band 403.0, 53 own nodes, 1,618 and
  1,929, likewise every time.
- **The width sweep**, dark at 1440 / 968 / 807 / 600 / 390 and light at
  1440 and 390. Tag band 517.4 / 573.0 / 633.2 / 678.8 / 703.9; group band
  403.0 / 550.0 / 694.2 / 1003.1 / 1158.2. Identical in both modes, zero
  horizontal overflow at every step, band left edge at x 27 throughout.
  These are the build log's own numbers, measured independently.
- **Contrast from rendered pixels.** Tag band, 59 text elements: 5.34 to
  14.99 dark, 6.37 to 15.01 light. Group band, 30 elements: 6.00 to 16.00
  dark, 6.47 to 16.47 light. The group page's scene number over artwork,
  all 18 cards: 5.79 to 14.21 dark, 5.69 to 14.21 light, which reproduces
  the fix lane's claim within a tenth. Every element clear of its floor in
  both modes.
- **Navigation.** Leave to the list and come back five times on each page:
  own nodes 40 and 53 every time, document nodes settling at 1,967 and
  1,930 after the first cycle and constant after that, zero errors, one
  `owns` log line per visit. Browser back and forward both restore the
  band.
- **Edit cycles.** Three Edit-then-Cancel rounds on each page leave no
  residue.
- **The action rows.** Delete opens Stash's own dialog on both pages and
  Cancel closes it with the band intact; Auto tag opens Stash's warning and
  fires nothing until confirmed; Merge opens in place; the scope control
  moves the counts, the pane and the rail together (badge 20, pane 20,
  toolbar "1-20 of 20"); every visible tab clicks and moves the URL;
  ArrowLeft moves the strip and the URL follows.
- **Focus.** Tabbing through the tag band with a real key event reaches 13
  controls and every one takes a visible 2px accent outline, with the house
  shadow ring on the controls that carry one. The group's Edit, Delete and
  flip are all visibly focused (with the caveat in N4 about which rule
  supplies it).
- **P5.** Lite sets the blur layer to `display: none` and pins the fill to
  `rgb(17,17,17)`; reduced transparency drops the filter and takes the
  layer to 0.2; reduced motion leaves zero transitions in either band.
- **Two switches at once.** With both WebGL grids on, the tag page's Scenes
  tab draws the canvas inside the owned page and the group page's scene
  grid stands down with a stated reason ("group scene numbering") and
  renders 18 DOM cards. No errors, no overflow, either way.
- **Classic card style.** With `refract.minimalCards` pinned off, the group
  scene number takes its own row under the title at `--text-muted`, no
  overlap on any of the 18 cards, card height 304.2.
- **The sparse and container cases.** Group 2 draws a 125px one-column band
  with 17 own nodes; group 3 draws 295 with 40; tag 41 draws 172 with 21;
  tag 43 draws 155.7 with 21. No errors on any of them.
- **Panels.** `/groups/3/subgroups` renders Stash's own panel with its
  toolbar, sort control and six cards. `/tags/41/images` renders with its
  toolbar and its own tab.
- **Writes.** Nothing reached any database. Both fixtures hold no `refract`
  key in `configuration.ui` at all and the user's server holds no `own*` or
  `webgl*` key among its 53.

---

## 6. What could not be exercised, and why

- **Save.** The guard's stub response is not shaped like a real one, so
  Stash treats a swallowed `tagUpdate` or `groupUpdate` as a failed save and
  keeps its form open, which means the hand-back correctly does not fire.
  Cancel proves the signal on both pages; Save is proven only by the fix
  lane's own run on the group page.
- **The eight accents.** Measured in the default orange only. Every
  accent-carrying value read back as a `var(--accent-rgb)` derivation, which
  is an argument rather than a measurement.
- **Real artwork under either band.** The fixtures' tag image and both
  covers are flat gradients, so the veil, the 0.55 blur ground and the
  reduced-transparency treatment could not be judged over detailed art. The
  scene number's scrim was tested over eighteen real thumbnails and is fine;
  the bands were not.
- **The switches on a Stash that can host them.** No released Stash has
  either override point, so everything above is the development build. The
  only thing measured on the user's own Stash is that both switches stand
  down, say so once, and leave the theme's pages intact.
- **Images, Galleries, Groups, Markers and Studios tabs with content**, and
  the group's sub-group reordering, Add and Remove, which all write.
