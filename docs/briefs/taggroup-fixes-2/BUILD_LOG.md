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
| Dev plugins | none. Both fixtures hold one plugin, `refract`, and this lane deployed its own committed tree into it rather than layering a dev plugin over the theme's copy of the same bundles. The two-dev-plugin rig cannot show a REMOVED declaration going away (the template says so itself), and three of these fixes are removals: the second `padding-right` in 03_cards, the light-mode veil restatement, the zero-count `return null`. Nothing was added to or removed from `C:\Users\ethork\.stash\plugins\` at any point, so there is nothing of this lane's to clean up there |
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

## Afterwards
