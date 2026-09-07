# taggroup-fixes-2: the owned tag and group pages after review round 2

`docs/briefs/review2-tag-group/REVIEW.md` (branch `review2-tag-group`,
commit 325761a) closes fourteen of the sixteen round-1 findings and raises
eight new ones, plus the T6 ruling the round-1 lane handed back. This lane
fixes all of them in `pages-tag/src`, `pages-group/src` and, where the rule
is the theme's, in `css/`.

## Rig

| Fact | Value |
|---|---|
| Worktree | `Projects\stash-refract-taggroupfix2`, branch `taggroup-fixes-2` off `entity-pages` at 98012d9 |
| Instances | the two development fixtures, tag on :9994 and group on :9995, both serving `stash-fork/ui/v2.5/build` |
| Why not the real Stash | `TagPage` and `GroupPage` are not patch points on v0.31.1, so neither owned page can render there |
| Build measured | this lane's COMMITTED tree copied into each fixture's own `config/plugins/refract/`, with a line appended to that directory's `DEPLOYED_FROM.txt` per deploy. Baseline fingerprint `2cf098742ada`, this lane's `eab9efc3a150`, both printed by the runner before every number below |
| Dev plugins | none on the fixtures. Both hold one plugin, `refract`, and this lane deployed its own committed tree into it rather than layering a dev plugin over the theme's copy of the same bundles. The two-dev-plugin rig cannot show a REMOVED declaration going away (the template says so itself), and three of these fixes are removals: the second `padding-right` in 03_cards, the light-mode veil restatement, the zero-count `return null`. One temporary dev plugin, `zz-refract-tgfix2-dev`, carried the two bundles on to the user's :9998 for the two stand-down runs and was deleted afterwards; see the last section |
| Probe | private copy of `probe.js` and `stamped.sh` on port 9253, `PROBE_LANE=taggroup-fixes-2`, taken from the review lane's copy (CDP bridge for real pointer moves and real key events, `PROBE_MEDIA_FEATURES`). Two additions of this lane's own: `run.sh` points `REFRACT_DEPLOY` at the fixture the URL names, and the fingerprint now hashes the two bundles as well as `refract.js` and `css/` |
| Guard | every run carried `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear` and exactly one seed (`pre-ownTagPage-on/-off`, `pre-ownGroupPage-on/-off`) |
| Afterwards | `{ configuration { ui } }` holds no `refract` key on :9994 or :9995, and on :9998 no `own*` key |

**Two things the rig cost, both recorded so the next lane does not pay
them again.** The runner's build fingerprint read
`C:\Users\ethork\.stash\plugins\refract` by default, so the first runs
printed the USER's build while measuring a fixture's: a line that looks
like provenance and is not. And `PROBE_WAIT` defaults to `.refract-ph`,
which exists on neither of these pages, so every run spent its readiness
budget timing out before it measured. Pointing both at the surface under
test took a run from about 40 seconds to about 10.

## What changed, finding by finding

Every number is measured on the fixture named, at 1600x1000 dark unless
another width or mode is given, before and after on the same probe.

### T6. The rail, and the ruling

The ruling: Stash's stock page never drops a destination, so the owned tag
page renders Stash's full rail the way the owned group page already does
and lets `18_entity_pages` decide what the theme hides; and on both pages a
destination whose count at the OTHER scope is not zero is never hidden.

`pages-tag/src/tag/TagTabs.tsx` loses `if (!count && spec.key !== tabKey)
return null;`. The tab title gains a `<span
class="refract-tr-tab-title">` carrying `data-refract-other-scope="1"`
when `countFor(tag, spec, !wide)` is not zero, and the `.tag-tabs` branch
of the zero-count hide in `css/18_entity_pages.css` gains
`:not(:has([data-refract-other-scope]))`. The count itself stays the
scope's own: a badge showing the other scope's figure would be a lie.

Measured, DOM links against links whose computed `display` is not `none`:

| Case | Stash renders | Theme's page | Owned page before | Owned page after |
|---|---|---|---|---|
| Tag 41, nothing at any scope | 7 | 7 of 7 | 1 of 1 | 7 of 7 |
| Tag 43, 7 scenes and nothing else | 7 | 1 of 7 | 1 of 1 | 1 of 7 |
| Tag 3, counts only at the descendant scope | 7 | 7 of 7 | 2 of 2 | 2 of 7 |
| Group 1, scenes and performers | 3 | 2 of 3 | 2 of 3 | 2 of 3 |
| Group 2, a name and nothing else | 3 | 3 of 3 | 3 of 3 | 3 of 3 |
| Group 3, 6 sub-groups and nothing else | 3 | 1 of 3 | 1 of 3 | 1 of 3 |

The owned tag page now renders what Stash renders in every case and shows
what the theme's own page shows. The group page needed no change and is in
the table because the ruling names both pages: it already rendered the full
rail and already matched the theme in all three cases, before and after.

The live case the review named, `/tags/3/performers` with the scope moved
to "This tag" by a real click:

| | Before | After |
|---|---|---|
| Links in the DOM | 1 | 7 |
| Visible | 1 (Performers, the tab the user is standing on) | 7 |
| Scenes reachable by click | no, with 20 scenes one scope-click away | yes |

At that scope every count on tag 3 is zero, so no tab has a badge and the
strip's own `:has(.badge)` guard keeps all seven, which is the theme's
existing "empty in every direction" branch rather than the new exception.
The fixture holds no tag that can produce the case the exception is FOR
(the three tags with wider descendant counts have zero at both scopes on
every destination), so the branch was exercised directly instead: with one
`<span class="badge">` appended to the Performers link in the page and
nothing else changed, the strip went from 7 visible to 2, and the two that
survived were Performers (badged, active) and Scenes (badgeless, not
active, carrying `data-refract-other-scope`). Images, Galleries, Groups,
Markers and Studios, badgeless and unmarked, computed `display: none`. Both
halves of the selector do what they say.

### N1. The scene number's width was reserved twice

`css/03_cards.css`: the rule named `.card-section-title` and
`.card-section-title .TruncatedText` together, and `.TruncatedText` is the
h5's only child, so the 84px came off the h5's content box and then off the
box inside it. The inner selector is gone.

Measured on all 18 cards of group 1, 1600 dark, minimal cards:

| | Before | After |
|---|---|---|
| `.card-section-title` width | 277.6 (289.0 on the two wide cards) | 277.6 (291.6) |
| its `padding-right` | 84px | 84px |
| `.TruncatedText` width | 193.6 (201.6) | 193.6 (203.6) |
| its `padding-right` | 84px | 0px |
| **title content box** | **109.6 (117.6)** | **193.6 (203.6)** |
| titles clamped to two lines | 3 of 18 | 0 of 18 |
| which | The Hall in October, Company at Supper, The West Window | none |
| card height | 174.2 (181.4) | 174.2 (183.2) |

The number pill is 65.4 to 68.8 wide, so one 84px reserve is the honest
one. No title truncates that did not truncate on Stash's page: nothing
truncates at all on this fixture now.

### N2. The 44px touch floor on the controls the two sheets did not list

The theme's floor is keyed to `.detail-header:has(.tag-head) .btn`,
`.detail-header:has(.group-head) .btn` and `#performer-page .refract-ph
.rating-stars button`. An owned band is neither a `.detail-header` nor
carries the head class, so every control the bundle's own `responsive.css`
does not name by hand keeps its desktop size. Both sheets were incomplete.

`pages-group/src/styles/responsive.css` gains the rating stars and the
reveal; `pages-tag/src/styles/responsive.css` gains the Custom Fields
disclosure and the reveals. Measured as hit bands at 390x844 and 600x900,
switch on:

| Control | Theme's page | Owned before | Owned after |
|---|---|---|---|
| Group rating star, each of five | 44 x 44 | 17.5 x 21 | 17.5 x 44 |
| Group rating control overall | 247.8 x 44 | 146.9 x 21 | 146.9 x 44 |
| Group synopsis reveal | no counterpart | 38.8 x 20.4 | 38.8 x 44 |
| Tag Custom Fields disclosure | 129.1 x 44 | 129.1 x 33.5 | 129.1 x 44 |
| Tag "Show all 6 aliases" | no counterpart | 90.3 x 20.4 | 102.3 x 44 |
| Tag description "More" | no counterpart | 26.8 x 20.4 | 38.8 x 44 |
| Tag "Show all 34 sub-tags" | no counterpart | 109 x 20.4 | 121 x 44 |

The stars take HEIGHT ONLY, which is the studio lane's own ruling and its
reason: five adjacent stars cannot each be 44 wide without overlapping, and
an overlapping star sets the wrong score, which is a data shape of failure
rather than a usability one. Measured after: zero overlap between any
adjacent pair, at 390 and at 600. The reveals gained 12px of width along
with the height, because they took the sibling page's 6px side padding so
the hover plate below has a shape.

The exemption comment that said the rating control did not need a rule is
gone with the reason it was wrong: it was true of the theme's page and
false of the owned one, which is the page it exempted.

Band heights, the cost of the floor, at the two narrow steps:

| | Before | After | Theme's page |
|---|---|---|---|
| Tag band at 390 | 703.9 | 782.1 | 1049.2 |
| Tag band at 600 | 678.8 | 712.9 | |
| Group band at 390 | 1158.2 | 1137.4 | 1154.1 |
| Group band at 600 | 1003.1 | 994.9 | |

The group band got SHORTER while gaining two floors, because N3 took 5px of
margin off each of its six tag chips in the same pass.

### N3. The group band's tag chips join the house chip recipe

The tag page's fix, one page over: `:where(#group-page.refract-gr)
.tag-item` on the read-out rule and the hover rule in
`css/10_pills_badges.css`; the exclusions in `04_filters`'s detail-pill
block and `08_misc_mid`'s blanket badge fill extended to name this band;
and the recipe's padding paid by the anchor in
`pages-group/src/styles/cascade.css`, so the whole pill navigates.

Measured on the six chips in group 1's band, against the tag band's chips
in the same build:

| | Group before | Group after | Tag band |
|---|---|---|---|
| Fill | `rgba(255,255,255,0.08)` | `rgba(255,255,255,0.05)` | `rgba(255,255,255,0.05)` |
| Padding on the pill | 2.464px 7.84px | 0 | 0 |
| Padding on the anchor | 2px 6px | 0 10px | 0 10px |
| Line-height | 15.68px | 11.2px | 11.2px |
| Height | 26.58 | 24 | 24 |
| Margin | 5px | 0 | 0 |
| Cursor on the pill | `auto` | `pointer` | `pointer` |
| Anchor's share of the pill | 55 to 61 per cent | 88.7 to 89.7 | 88.3 to 89.1 |
| Hover, real pointer | fill 0.08, rim 0.12, unchanged | fill 0.08, rim 0.22 | fill 0.08, rim 0.22 |

The two `:not()` exclusions went into ONE `:not()` with a selector list
rather than two chained ones, and that is arithmetic rather than taste: a
second `:not()` contributes its argument's weight, which would have taken
04's detail-pill block from (0,4,0) to (0,5,0) and put it above
`08_misc_mid`'s blanket badge fill inside the `!important` layer, changing
the ground of every detail-page tag pill on every page as a side effect of
excluding one band. A selector list inside one `:not()` costs nothing.

### N4. Two controls with no hover, and a focus ring that lost its own rule

The flip's `:hover` and `:focus-visible` rules were `.refract-gr-sleeve-flip`
at (0,2,0), against the chip-control recipe they joined in G5 at
`body.stash-liquid-glass :is(..., .refract-gr-sleeve-flip)`, which is
(0,2,1). Correct rules, no cascade. Both carry `#group-page` now, which is
(1,2,0), and neither needs `!important`.

| The flip, 1600 dark, real pointer move | Before | After |
|---|---|---|
| Background at rest | `rgba(249,115,22,0.12)` | `rgba(249,115,22,0.12)` |
| Background hovered | `rgba(249,115,22,0.12)` | `rgba(249,115,22,0.2)` |
| Box-shadow focused | `none` | `rgba(249,115,22,0.15) 0 0 0 2px` |
| `:focus-visible` matches | yes | yes |

The reveals are the other half, and the defect is not the one the review
described. They DO ship a hover rule; it reads `color:
var(--accent-bright)`, and in dark mode `--accent-ink` IS
`--accent-bright`, so rest and hover are the same rgb(251,146,60) and the
only thing that moved was an underline the review did not sample. In light
mode it is worse than a no-op: there `--accent-ink` is `--accent` and the
hover takes the control to `--accent-bright`, which 14_light's own note
measures at 1.39 to 2.51:1 on a pale plate, so hovering took a readable
control under the floor. The ink now stays `--accent-ink` in both modes and
the change is the house glaze underneath it, `--accent-tint`, which is
6.5's own 0.12 fill and the resting fill of every button on the same page.

| A reveal, real pointer move | Before | After |
|---|---|---|
| Background at rest | `rgba(0,0,0,0)` | `rgba(0,0,0,0)` |
| Background hovered | `rgba(0,0,0,0)` | `rgba(249,115,22,0.12)` |
| Colour at rest / hovered | `rgb(251,146,60)` / `rgb(251,146,60)` | `rgb(251,146,60)` / `rgb(251,146,60)` |
| Text decoration hovered | underline | underline |

The same two lines are in `pages/` and `pages-studio/` on their own
reveals; those are their lanes' and the ledger carries the row.

### N5. Tab into the clipped sub-tag run opens it

`pages-tag/src/tag/ChipRun.tsx`: an `onFocus` on the run list opens the run
when the list has scrolled, and puts `scrollTop` back to 0.

`scrollTop` is the test rather than the focused element's geometry, because
by the time a focus handler runs Chrome has already scrolled and the
element measures inside the clip; a non-zero `scrollTop` on a container the
user cannot scroll can only mean focus went past the budget. Opening is the
friendlier of the two answers the review named, and it is what the reveal
is for: taking the chips out of the tab order instead would tidy the run by
making 84 links unreachable by keyboard, which is P6 pointing the other
way.

Measured on tag 44 (140 sub-tags) with real Tab presses,
`PROBE_KEYS`-style through the CDP bridge, starting from the first chip:

| | Before | After |
|---|---|---|
| Tab 55, at the fourth row's end | scrollTop 0 | scrollTop 0, run closed |
| Tab 56, the first chip past the budget | scrollTop 0 to 74 | run OPENS, scrollTop 0 |
| Run height after | 112.8, unchanged | 112.8 to 290.3 |
| First chip's y | 232.3 to 159.3, above the clip | 233.3, inside the clip |
| First chip still reachable | no | yes |
| All 140 inside the run's box | no | yes |
| The control still read | "Show all 140 sub-tags" | "Show fewer" |

### N6. The tag band folds to seven size and weight pairs

`.refract-tr-scope-noun`, the word "scenes" beside each scope figure, was
the only 11.2/400 in the band and sat one weight below the 44 chips at
exactly the same size. It takes 500. The step down is `--text-muted`, which
is where a support word's demotion belongs.

| | Before | After |
|---|---|---|
| Tag band pairs | 8 | 7 |
| The list | 10.08/600, 11.2/400, 11.2/500, 12.25/400, 12.25/600, 14/400, 17.5/600, 28/600 | 10.08/600, 11.2/500, 12.25/400, 12.25/600, 14/400, 17.5/600, 28/600 |
| Group band pairs | 7 | 7, unchanged |

N7 nearly undid this by accident and the measurement is what caught it: an
intermediate build zeroed the hierarchy divider's font to hide its
character, which put an 0px/500 rung into the census and took the band back
to eight. A pair that renders nothing is still a pair to whoever counts
next, so the character is pushed out of a 1px box instead and inherits the
chip's 11.2/500.

### N7. The hierarchy glyph gets a slot

Stash builds the chip as `<a><div>Name<span class="icon-wrapper"><span
class="vertical-line">|</span><svg class="tag-icon">`. Measured at render
size inside the band's 11.2px chip, the divider drew as a 3.33 by 14 box
holding a literal pipe at 0.22 alpha and the folder-tree drew 9.45 by 7.35
against a declared 10.5 square.

Three changes. The wrapper becomes an `inline-flex` slot, so the two pieces
centre on the chip's centre line rather than on a text baseline. The
divider stops being a character and becomes the hairline it stood in for: a
1px rule at `--glass-border-bright`, with the pipe pushed out of its own
box rather than removed, because the character is Stash's markup. And the
icon takes a square 12px slot, half the chip's 24px box.

Measured on tag 3's lineage row, 1600 dark:

| | Before | After |
|---|---|---|
| `.vertical-line` box | 3.33 x 14 | 1 x 12 |
| what it draws | the character "|" at 0.22 alpha | a 1px rule at `--glass-border-bright` |
| its margins | 3.36px each side | 0 |
| `.tag-icon` declared box | 10.5 x 10.5 | 12 x 12 |
| its rendered ink | 9.45 x 7.35 | 10.5 x 8.4 |
| its ink colour | `--text-muted` under a second 0.55 opacity | `--text-muted` |
| `.icon-wrapper` | 29.55 x 14, `display: inline` | 24.3 x 12, `display: inline-flex` |
| the chip around it | 107.44 x 24 | 105.98 x 24 |

Judged at four times render size in `shots/*-lineage-zoom.png`, which is
3.2's own test for a small glyph and the reason this finding exists: the
pair now reads as a divider and a tree rather than as two stray marks. The
icon is still a small icon; what changed is that its strokes resolve.

**Two cascade facts, both measured rather than assumed.** The first attempt
pitched the three rules at `.refract-tr .tag-item ...`, which is (0,3,0),
against `04_filters`' own `body.stash-liquid-glass .tag-item .tag-icon` at
(0,3,1) with `!important`: the icon kept its 10.5px sizing and the part of
the change the finding was about did nothing, while the parts 04 does not
declare landed. They carry the page id now. And the first attempt zeroed
the pipe with `font-size: 0`, which put an 0px/500 rung into the band's
type census, undoing half of N6 by accident; the character is pushed out of
a 1px box instead and inherits the chip's own size.

### N8. The group band's veil takes a token

`pages-group` wrote the gradient's two lower stops as literals and then
restated the whole gradient in a light-mode block in `responsive.css`. It
is one per-mode variable now, `--refract-gr-veil-rgb`, which is the shape
its three siblings already take (`--refract-eh-veil` in `18_entity_pages`,
`--refract-sr-veil-rgb` in `pages-studio`, `--refract-tr-veil-rgb` in
`pages-tag`), and the light block is gone. The 46 and 100 per cent stops
moved from 0.88 and 0.72 to the family's 0.82 and 0.62 in doing so, which
is the only visible part of this change.

One token in `01_tokens.css` would say it once for all four, and that is a
foundations-lane file; the ledger carries the row.

## The sweep, before and after

Six widths, dark and light, on `/tags/3` and `/groups/1` with the switch
on, baseline 98012d9 against this lane's 3c539b2. Forty eight runs. Every
one of them: zero horizontal overflow, zero console errors, the body class
present, the band's left edge at x=27, and the two modes identical at every
width on both pages.

Band height:

| Width | Tag before | Tag after | Group before | Group after |
|---|---|---|---|---|
| 1600 | 517.4 | 517.4 | 403.0 | 403.0 |
| 1440 | 517.4 | 517.4 | 403.0 | 403.0 |
| 968 | 573.0 | 573.0 | 550.0 | 537.4 |
| 807 | 633.2 | 643.7 | 694.2 | 686.0 |
| 600 | 678.8 | 712.9 | 1003.1 | 994.9 |
| 390 | 703.9 | 782.1 | 1158.2 | 1137.4 |

Above 820 nothing moves on the tag page and the group band loses 12.6px at
968, which is N3 taking 5px of margin off each of its six chips. Below 820
the tag band pays for the touch floor (10.5px at 807, where the Custom
Fields disclosure is the only control under it; 78.2px at 390, where three
reveals are under it as well) and the group band still ends up shorter than
it started, because the chips give back more than the stars and the reveal
take.

Node counts at 1600 dark, and at 390 dark in brackets:

| | Before | After |
|---|---|---|
| Tag, own `refract-tr-*` nodes | 40 (43) | 47 (50) |
| Tag, nodes under `#tag-page` | 1,646 (1,649) | 1,658 (1,661) |
| Tag, nodes in the document | 1,966 (1,969) | 1,978 (1,981) |
| Tag, tab links visible / in the DOM | 2 / 2 | 2 / 7 |
| Group, own `refract-gr-*` nodes | 53 (54) | 53 (54) |
| Group, nodes under `#group-page` | 1,618 (1,619) | 1,618 (1,619) |
| Group, tab links visible / in the DOM | 2 / 3 | 2 / 3 |

The tag page's twelve extra nodes are the five destinations T6 restores,
each a `.nav-link` with its title wrapper. The panes are unchanged:
`mountOnEnter` and `unmountOnExit` mean only the open tab's list is
mounted, so a rail of seven costs seven links and nothing else.

**The theme's own pages, with the switch OFF, on the same build.** Three of
these fixes are in theme files, so the surfaces they also reach were
measured rather than reasoned about:

| | Baseline | This lane |
|---|---|---|
| `/tags/3`, `.tag-item.badge` count | 36 | 36 |
| its fill / padding / line-height / height | 0.08, 2.464px 7.84px, 15.68px, 26.58 | identical |
| `CSS.supports('selector(.a:not(.b *, .c *))')` | true | true |
| rules in the loaded sheets carrying the new exclusion | 0 | 5 |
| `/groups/1` Scenes tab, titles clamped of 18 | 3 | 0 |
| its `.TruncatedText` content box | 109.6 | 193.6 |

So the two `:not()` exclusions changed nothing for the pills they do not
name, the selector-list form parses in this Chrome, and the theme's own
patched group page gets N1's fix along with the owned one, which is what
the round-1 lane's own note said it should.

## What was NOT changed, and why

- **The theme's own rule about zero-count tabs.** The review says the
  ruling "match Stash exactly" actually requires `18_entity_pages` to stop
  hiding zero-count tabs at all, on every entity page and on Stash's own
  markup as well as the owned pages. That is a change to a shipped
  behaviour of the theme on five surfaces, and the ruling this lane was
  given is narrower: the owned tag page renders Stash's full rail and lets
  `18_entity_pages` decide. It does, and it now agrees with the theme's own
  page in every case measured. The wider question is the theme's to answer.
- **The studio page's scope control.** It is the other owned page with two
  scopes, so it has the same hole the tag page's `data-refract-other-scope`
  closes; the CSS branch is scoped to `.tag-tabs` and nothing changes there
  until its own lane measures it. Ledger row.
- **The reveal hover in `pages/` and `pages-studio/`.** The same two lines,
  the same no-op in dark and the same light-mode contrast regression,
  on `.refract-pr-more` and `.refract-sr-kin-more`. Other lanes' files.
  Ledger row.
- **One veil token in `01_tokens.css`.** Four surfaces now declare the same
  two values and the same three stops in the same shape; saying it once is
  a foundations-lane change. Ledger row.
- **A `--danger-tint` token and an ink counterpart to `--scrim-rgb`**, both
  carried over from the round-1 lane's list for the same reason: they are
  `01_tokens.css`.

## Contrast, from rendered pixels

Sampled the review lane's way: the modal colour of a three-pixel band under
each element's top edge across the middle 60 per cent of its width, with the
element's own computed colour composited on to it. Every text element in
each band, at 1600 dark and 1600 light.

| Band | Elements | Dark before | Dark after | Light before | Light after |
|---|---|---|---|---|---|
| Tag 3 | 59 | 5.34 to 14.99 | 5.34 to 14.99 | 6.37 to 15.01 | 6.37 to 15.01 |
| Group 1 | 30 | 6.00 to 16.00 | 6.00 to 16.00 | 6.47 to 16.47 | 6.26 to 16.37 |
| Group 3 | 17 | 6.06 to 16.26 | 6.06 to 16.26 | 6.49 to 15.72 | 6.27 to 15.41 |

The tag band does not move at all, and neither band moves in dark. The two
group figures that do move are N8's, and they are the only visible part of
that change: taking the veil's 46 and 100 per cent stops from 0.88 and 0.72
to the family's 0.82 and 0.62 lets 6 to 10 per cent more of the cover
through in light mode, which costs 0.21 at group 1's worst element and 0.22
at group 3's. The worst element in the whole set is 6.26, which is 1.8
above the floor, so the trade buys consistency with the theme's other three
veils at no legibility cost. Both group covers on this fixture are flat
gradients, which the review already recorded as a limit of the fixture:
these numbers are not a claim about detailed artwork under either band.

## Shots

`shots/` holds eight, four pairs, each pair the same page on the same
fixture at the same width in the same mode, baseline against 3c539b2:

- `before-g1-1600.png` / `after-g1-1600.png`. N1 and N3 together. Three
  card titles read "The Hall in...", "Company at..." and "The West..."
  before and read whole after; the six band tag chips run to two rows at
  the detail-pill size before and to one row at the house chip size after.
- `before-t3-390.png` / `after-t3-390.png`. N2 on the tag band at phone
  width: the three reveals and the Custom Fields disclosure at their
  desktop heights, then at 44.
- `before-g1-390.png` / `after-g1-390.png`. N2 on the group band: the
  rating row 21px tall, then 44.
- `before-lineage-zoom.png` / `after-lineage-zoom.png`. N7, the lineage
  chip at four times render size. Before: a short thick pipe character
  with air on both sides that reads as a stray mark, and a folder-tree in
  fragments. After: a full-height hairline rule and a tree glyph that
  resolves as a tree.

## Afterwards

- Both fixtures hold this lane's committed tree (3565e4e, whose code is byte-identical to the 3c539b2 every number above was taken on; the two commits between them are docs) and a
  `DEPLOYED_FROM.txt` line per deploy. Their databases are throwaway.
- `{ configuration { ui } }` holds no `refract` key at all on :9994 or
  :9995. On the user's :9998 the `refract` object holds 52 keys and none
  of them is an `own*` or a `webgl*`. Nothing was removed and nothing was
  written; every settings mutation went through the guard.
- **The stand-down on a released Stash**, which is the one thing this lane
  measured on the user's own instance. A temporary dev plugin
  (`zz-refract-tgfix2-dev`, an id that sorts after `refract` so it loads
  first and would win the override) carried this lane's two bundles on
  to :9998 for two runs and was then deleted, with `reloadPlugins`
  confirming it is gone from the plugin list. On `/tags/376`: 0 own nodes,
  no body class, Stash's own 7-tab page intact, zero console errors, and
  the stand-down line. On `/groups/1`: the same, with Stash's 3-tab page.
  The line appears TWICE on each, which is the two-copies-loaded case the
  lane template describes and not a defect: the theme ships these bundles
  and the dev plugin adds a second copy, so two instances each find the
  override point missing and each say so once.
- Nothing else was added to or removed from
  `C:\Users\ethork\.stash\plugins\`. The theme's own deploy directory was
  never written to.
