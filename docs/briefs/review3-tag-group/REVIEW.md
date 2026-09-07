# Owned tag and group pages: review round 3

Reviewed by the `review3-tag-group` lane, 2026-09-07, against the deployed
1.25.0 candidate after the `taggroup-fixes-2` pass. Nothing in this repo
changed except this file; nothing was deployed; nothing was written to any
database.

## Rig

| Fact | Value |
|---|---|
| Build measured | the deployed tree at `C:\Users\ethork\.stash\plugins\refract\`, `refract.js` sha256 `230306e40c49`, tree 8596f2a (`DEPLOYED_FROM.txt`: "FULL TREE 8596f2a entity-pages (overseer, v1.25.0 candidate after fix round 2) 2026-09-07 04:35"). Verified byte-identical with `\r` stripped across the deploy dir, both fixtures and the repo tip for `refract.js`, `refract.yml`, `pages-tag/dist/refract-tag.{js,css}`, `pages-group/dist/refract-group.{js,css}`, `03_cards.css`, `04_filters.css`, `08_misc_mid.css`, `10_pills_badges.css` and `18_entity_pages.css`. |
| Branch | `entity-pages` is at 875d014; the two commits past 8596f2a are docs only, so the code under review is the deployed code. |
| Tag surface | the tag fixture on :9994, tags 3, 41, 43 and 44 |
| Group surface | the group fixture on :9995, groups 1, 2 and 3 |
| Stand-down instance | the user's real Stash on :9998 behind the auth proxy, read only |
| Probe | a copy of `tools/measure/probe.js` and `stamped.sh` on port 9246, `PROBE_LANE=review3-tag-group`, with 9223 changed to 9246 and nothing else. No private harness was written this round: the shared probe now carries `PROBE_RESIZE`, `PROBE_HOVER`, `PROBE_MEDIA`, `PROBE_KEYS`, `PROBE_KEYBOARD`, `PROBE_DRAG` and `PROBE_AX_SEL`, which covered every state this review needed. `PROBE_DRAG="x,y,0,0,1"` is a real click and runs before `PROBE_KEYS`, which is how the operations menu was opened and then closed with a real Escape. |
| Prescripts | every run carried `pre-errs`, `pre-logs`, `pre-guard`, `pre-clear` and exactly one seed (`pre-ownTagPage-on/-off`, `pre-ownGroupPage-on/-off`), in that order. Two runs added one pinned key (`refract.minimalCards`, `refract.liteMode`) and one added the two WebGL seeds. |
| Contrast | from the rendered screenshot, the modal colour of the element's own box with its computed colour composited on to it. See section 5 for why the three-pixel top band the round-2 lane used is wrong on a button. |
| Afterwards | `{ configuration { ui } }` holds no `refract` key at all on :9994 or :9995. On :9998 the `refract` object holds 52 keys and none of them is an `own*` or a `webgl*`. Nothing was removed and nothing was written. |
| Not a finding | one swallowed `ConfigurePlugin` per load, which is stash-tv. The favourite click on tag 3 produced a second swallowed op (`TagUpdate`, `favorite: false`) and the control correctly did not change state, which is the guard working. |

One measurement mistake is recorded because it produced a wrong number and
was caught by re-measuring. Sampling a three-pixel band under an element's
top edge, which is the round-2 lane's method, lands inside the border on a
control that has one: the Delete button read 4.91:1 in light that way, and
its actual interior ground gives 7.23. Sampling the box's middle rows
instead lands on the ink itself and gives 4.46. Neither is the answer; the
modal colour of the whole box is, and it is what section 5 uses.

---

## 1. Verdict

Every one of the eight findings the round-2 review raised is closed on the
deployed build, verified by this lane's own numbers, and so is the T6
ruling: the owned tag page now renders Stash's full seven-link rail on tag
41, hides six of seven on tag 43 exactly as the theme does, and keeps
Scenes reachable on `/tags/3/performers` at the "This tag" scope where it
was unreachable before. Neither switch is safe as the DEFAULT yet, for one
reason on each page: at 600px and below the group cover's flip control is
75 per cent buried under the artwork with its label invisible, because
three media-query rules for the cover mount are dead in the cascade and the
round-2 touch floor grew the control into the picture rather than out from
under it; and with the default card style every one of the group's scene
card titles truncates at 390 because the scene-number reserve is a fixed
6rem whatever the card is. The flip would embarrass the author first: it is
the only way to the back cover, a phone user cannot see that it is there,
and a review round has already passed over it by measuring the box instead
of the hit.

---

## 2. Re-verification of round 2

Eight new findings plus the T6 ruling, by the review's and the fix lane's
own steps and numbers. My own number for this round is beside each.

| # | Finding | Status | My measurement |
|---|---|---|---|
| T6 | The rail drops destinations the stock page keeps | **Closed** | DOM links against links whose computed `display` is not `none`, switch on: tag 41 **7 of 7**, tag 43 **1 of 7**, tag 3 at the wide scope **2 of 7** (Scenes 20, Performers 6), tag 3 at "This tag" **7 of 7**. Groups 1, 2 and 3 read 2 of 3, 3 of 3 and 1 of 3, identical with the switch on and off. |
| T6 (live case) | `/tags/3/performers` at "This tag" left Scenes unreachable | **Closed** | Real click on the scope segment: 1 link in the DOM and 1 visible before, **7 and 7 after**, and Scenes carries `data-refract-other-scope`. |
| T6 (exception branch) | Was exercised only synthetically by the fix lane | **Closed, re-exercised independently** | On tag 3 at "This tag" I appended one `<span class="badge">` to the Performers link and changed nothing else: visible links went **7 to 2**, and the two survivors were Performers (badged, active) and Scenes (badgeless, carrying the marker). Images, Galleries, Groups, Markers and Studios computed `display: none`. The fixture still holds no tag that produces the case naturally. |
| N1 | The scene number's width is reserved twice | **Closed at 600 and above; the single reserve is still too wide below it** | All 18 cards of group 1 at 1600: `.card-section-title` 277.6 wide with `padding-right: 84px`, `.TruncatedText` 193.6 wide with `padding-right: 0px`, content box 193.6, **0 of 18 clamped**. Same at 968, 807, 700 and 600. At 500, 3 of 18 truncate; at 390, 18 of 18. See new finding **R2**. |
| N2 | The 44px touch floor on the controls the two sheets missed | **Closed** | Hit-tested with `elementFromPoint` at every pixel out from the centre, after scrolling each control into view, at 390 and 600. Group: each rating star box 17.5 x 44, hit 18-19 x 45, no overlap between adjacent pairs; whole rating control 146.9 x 44; the synopsis reveal 38.8 x 44; Edit 44.2 x 44; Delete 58.1 x 44; the name icon 44 x 44; tabs 44. Tag: Custom Fields 129.1 x 44 (`min-height: 44px`, against 33.5 and `0px` at 1600); "Show all 6 aliases" 102.3 x 44; "More" 38.8 x 44; "Show all 34 sub-tags" 121 x 44; Edit 44.2 x 44, Delete 58.1 x 44, Auto tag 77.2 x 44, Merge 66 x 44, favourite 44 x 44, scope segments 50.9, tabs 44. Every figure in the fix lane's table reproduces. **The one control whose box grew and whose hit area did not is the flip: see R1.** |
| N3 | The group band's tag chips are a second chip vocabulary | **Closed** | Six chips on group 1 against the tag band's in the same build: fill `rgba(255,255,255,0.05)` both, rim `rgba(255,255,255,0.12)` both, padding 0 on the pill and `0px 10px` on the anchor both, line-height 11.2px both, height 24 both, margin 0, cursor `pointer` on the pill, anchor covering **88.7 to 89.7** per cent of the pill (tag band 88.3 to 89.1). Real pointer move on to chip 1: fill 0.05 to **0.08**, rim 0.12 to **0.22**, and only that chip changes. |
| N4 | Two controls with no hover, and a focus ring that lost the cascade | **Closed** | Flip, real pointer move at (175, 450): matches `:hover`, background `rgba(249,115,22,0.12)` to **`rgba(249,115,22,0.2)`**. Focused after a real Tab: **`rgba(249,115,22,0.15) 0px 0px 0px 2px`** plus the 2px accent outline, where it was `none`. Reveals, real pointer move on each of the four at 390: background transparent to **`rgba(249,115,22,0.12)`** in dark and **`rgba(234,88,12,0.08)`** in light, with the ink held at `rgb(251,146,60)` in dark and at `--accent-ink` in light, so the light-mode regression the fix lane found is gone too. One declared property is still inert: see **R5**. |
| N5 | Tab into the clipped sub-tag run scrolls it with no way back | **Closed** | Real Tab presses through the shared probe's `PROBE_KEYS` on tag 44 (140 sub-tags). 76 Tabs land on chip 56, the last inside the budget: run 112.8 tall, `max-height: 112.8px`, 56 of 140 chips fully inside the box, `scrollTop` 0, control reads "Show all 140 sub-tags", `aria-expanded` false. 77 Tabs land on chip 57: run **290.3**, `max-height: none`, **140 of 140** inside, `scrollTop` **0**, first chip still at y **233.3**, control reads "Show fewer", `aria-expanded` true. Held at 78, 79, 80 and 81 Tabs. |
| N6 | Eight size and weight pairs in the tag band | **Closed** | Elements carrying their own text, excluding Stash's Custom Fields component, at 1600 dark. Tag band: **7** pairs (28/600, 17.5/600, 14/400, 12.25/600, 12.25/400, 11.2/500, 10.08/600); the scope noun is now in the 11.2/500 bucket with the 44 chips. Group band: **7** (28/600, 21/600, 14/400, 12.25/600, 12.25/400, 11.2/500, 10.08/600). Caveat in **R6**: the exclusion hides two pairs the band actually draws. |
| N7 | The hierarchy glyph reads as a rendering fault | **Closed** | `.vertical-line` is a **1 x 12** box with `background: rgba(255,255,255,0.22)`, `text-indent: 100%` and `overflow: hidden`, so the pipe character is pushed out and a hairline rule is drawn in its place; margins 0. `.tag-icon` measures 10.5 x 8.4 with 8.4 x 7.47 of ink; `.icon-wrapper` is `inline-flex` at 25.8 x 12. Judged at eight times render size from this lane's own screenshot, which is 3.2's test for a small glyph: the pair reads as a divider and a tree. Two carried consequences are in section 6. |
| N8 | The two bundles state the same veil two different ways | **Closed** | `--refract-gr-veil-rgb` resolves `10, 10, 10` in dark and `255, 255, 255` in light, matching `--refract-tr-veil-rgb` and `--refract-eh-veil` exactly. Exactly one `.refract-gr-veil` rule is present in the served sheets and there is no light-mode restatement. The gradient reads `linear-gradient(0deg, rgb(10,10,10) 1%, rgba(10,10,10,0.82) 46%, rgba(10,10,10,0.62) 100%)`, which is the family's stops. |

Round-1 findings spot-checked and still closed: T1 and G2 (three Edit and
Cancel cycles on each page, own nodes 47 and 53 restored every time,
document nodes settling at 1979 and 1932 after the first cycle), T2 and G8
(Auto tag, Merge and Delete all open Stash's own dialog in place at 500 wide
on `rgba(11,11,11,0.94)` with a 16px radius, and Cancel closes each with the
band intact), T3 and T10 (every reveal round-trips its label and its
`aria-expanded`), T7 (the group name wraps to two lines at 390), T9, T11 and
G7 (zero transitions and zero animations across all 182 and 116 elements
under the emulated query), T12 (every action button reads
`rgba(20,20,24,0.5)` with the accent layer at 0.12), G1 (no card has ink on
ink; the number pill sits 24.3px clear of the title's content edge at 1600
and 18.3px at its worst at 390), G4 and G5 and G6.

**Tally: nine of nine closed, five new findings, two ledger corrections.**
No round-2 finding regressed elsewhere. Two of the closures carry a
consequence the fix lane did not measure: N2's floor grew the flip into the
cover art (R1), and N1's remaining single reserve is still a fixed 6rem
(R2).

---

## 3. New findings, ranked by how often a user would hit them

### R1. At 600px and below the group cover's flip is buried under the artwork: 33 of its 44 rows are behind the cover, the label is invisible, and three media-query rules that would prevent it are dead in the cascade

**Steps.** `/groups/1`, 390 x 844 or 600 x 900, dark, switch on. Look at the
cover. Try to reach the "Back" control under it.

**What happened.** The flip's box is 62.3 x 44 and its top 33 rows sit under
`.refract-gr-sleeve-plate`, which is `position: relative` and therefore
paints above a `position: static` button. Hit-tested pixel by pixel down the
control's centre line: **11 of 44 rows accept a click at 390, 10 of 44 at
600**, and the rows that do are the bottom strip below the picture. The
label "Back" is centred in the box, so it falls entirely inside the buried
part and is not visible at all; in a screenshot at 390 the only thing on
screen is a thin rounded sliver of plate peeking out under the cover's
bottom edge.

The cause is a cascade order, not the flip. `pages-group/src/styles/cascade.css`
sets

```css
#group-page .refract-gr-sleeve .btn { flex: 1 1 0 !important; min-height: 260px !important; }
```

and `responsive.css` restates that mount three times, at `#group-page
.refract-gr-sleeve > .btn`: `min-height: 200px !important` under 1200,
`min-height: 168px !important` under 820, and `flex: none !important;
min-height: 0 !important` under 600. Same specificity, same `!important`,
and the bundle concatenates `cascade.css` **after** `responsive.css`, so the
unconditional rule wins at every width. Enumerated from the served sheet in
source order the four rules arrive `(max-width:1200)`, `(max-width:820)`,
`(max-width:600)`, then the unconditional one. Measured at 390: the mount
computes `min-height: 260px` and `flex: 1 1 0px`, which is the desktop
declaration, not the one for the width. **All three responsive steps are
inert.**

The visible consequence follows from that. At 600 and below the plate takes
`height: auto` and the cover takes `max-height: none`, so the picture is 200
x 300 inside a mount the dead rule has pinned to 260, the sleeve resolves to
311 where its content is 351, and the flip is laid out overlapping the
picture by exactly 33px. Proof, in the page and reverted immediately: with
`min-height: 0 !important; flex: none !important` set on the mount by hand,
the mount goes 260 to 300, the sleeve 311 to 351, and the flip's hit band
goes **11 of 44 to 44 of 44** at 390 and at 600.

The boundary is the breakpoint: at **601** the flip hits 44 of 44, at 600 it
hits 10.

**What it was before.** Worse, and that is why it survived. With the flip
back at its pre-N2 24px height the overlap swallows the whole control:
**0 of 24 rows accept a click** at 390 and at 600. So round 2's touch floor
took the control from unreachable to a quarter reachable by accident, and
its own table recorded the flip at 390 as "62.3 by 44", correct as a box and
silent about the hit.

**What should happen.** The mount's height budget is per width by design and
the responsive sheet says so in three comments; it should be what computes.
With the 600-and-below step live the sleeve is 351 tall, the picture is clear of the
control, and the whole 44px box takes a click.

**Rule.** 10.3, the computed style matching the intent rather than the rule
having shipped, three times over in one selector. 6.11 and 10.3's touch
floor: an 11px hit band on a phone is not a 44px control. P6: on a group
with two cover faces the second face is not reachable at phone width.

**Fix.** Build. Either scope the unconditional floor so the media steps can
win (`#group-page .refract-gr-sleeve > .btn` is the same weight, so the
answer is source order or an id-plus-attribute), or move the desktop floor
into its own `@media (min-width: 601px)` so the four declarations stop
competing. Then re-hit-test the flip at 390, 500 and 600. The other two dead
steps (200 at 1200, 168 at 820) have no separate visible consequence on this
fixture because `flex: 1 1 0` grows the mount past both floors, but they are
the same defect and the same fix.

### R2. With the default card style every group scene card title truncates at 390, and three of eighteen at 500, because the number's reserve is a fixed 6rem whatever the card is

**Steps.** `/groups/1`, Scenes tab, 390 x 844 (and 500 x 900), dark,
`refract-minimal-cards` on, which is the default. No interaction.

**What happened.** The reserve N1 correctly reduced to one is a constant
`padding-right: 6rem` on `.card-section-title`. Card width is computed in JS
and shrinks with the viewport; the reserve does not. Measured on all 18
cards, comparing each title's box against the natural width of the same
string in the same font:

| Width | Card | `h5` | Title box | Titles truncated |
|---|---|---|---|---|
| 1600 | 299.2 | 277.6 | 193.6 | 0 of 18 |
| 968 | 294.7 | 273.1 | 189.1 | 0 of 18 |
| 807 | 241.0 | 219.4 | 135.4 | 0 of 18 |
| 700 | 311.1 | 289.5 | 205.5 | 0 of 18 |
| 600 | 261.1 | 239.5 | 155.5 | 0 of 18 |
| 500 | 211.1 | 189.5 | 105.5 | **3 of 18** |
| 390 | 156.1 | 134.5 | **50.5** | **18 of 18** |

At 390 the title gets 50.5px of a 156.1px card while the pill it is making
room for is 59.7px wide: 84px reserved for a 59.7px object, on a card where
84px is 54 per cent of the width. "Two Doors" needs 65.2px and does not fit.

The same rule reaches the theme's own patched group page, and it measures
the same there: 18 of 18 at 390, title box 50.5. So this is not the owned
page departing from the theme; it is a rule the fix lane opened, measured at
1600 only, and closed with "nothing truncates at all on this fixture now",
which is true at 600 and above and false below it.

The fallback that works already exists. With `refract.minimalCards` pinned
off the number takes its own row under the title, the title gets the full
134.5px, and **0 of 18** truncate at 390.

**What should happen.** Below the width where a title and a "Scene #N" pill
cannot share a line, the number goes to its own row, which is what the
classic card style already does and what Stash does. Or the reserve is a
proportion of the card rather than a constant.

**Rule.** 3.6, card width is computed in JS and has no static value, so a
sibling is aligned with a one-off inset variable rather than a constant.
P7, space going to density: 54 per cent of a card's chin held for a
six-character pill. 10.3, surviving at the narrow width and not just the
design width.

**Fix.** Build, in `03_cards.css`: give the minimal-card reserve a width
floor, or drop the overlay arrangement below it and let the number take the
row it takes in the classic style.

### R3. The Custom Fields disclosure is the loudest string in the tag band, and the same Stash control is quiet on the theme's own page

**Steps.** `/tags/3`, any width, dark, switch on and then off. Look at the
bottom of the band.

**What happened.** Stash's `.collapse-button` renders at 14px / 600 in
`rgb(251, 146, 60)` on the owned page and at 14px / 600 in
`rgba(255, 255, 255, 0.92)` on the theme's page, measured on the same build
minutes apart. The rule that reaches it on the owned page is the theme's own
`body.stash-liquid-glass .btn-primary { color: var(--accent-bright)
!important }`, which the control matches because Stash gives it
`btn btn-primary`; on the theme's page something in the `.detail-header`
scope beats it.

The consequence is a hierarchy inversion at the foot of the band. The five
section labels above it are `--fs-xs` / 600, uppercase, `rgba(255,255,255,0.55)`
except the active scope's, which is accent. Custom Fields is 14px, 600,
accent, sentence-mixed, with a chevron: at 390 it is visibly the largest and
most saturated string below the title, and it introduces two values that are
themselves 14px / 400 in muted ink.

**What should happen.** A section header on this band is the eyebrow: `--fs-xs`,
600, uppercase, muted, and never brighter than the content under it. If the
control cannot be restyled because it is Stash's, it should at least read
`--text` the way it does on the theme's own page, so the owned page is not
louder than the surface it replaces.

**Rule.** 6.13, an eyebrow is always `--text-muted` or accent and never
brighter than the content it introduces. P1, chrome never out-saturating
content. 3.5 rule 2 for the pairs it adds (see R6). And the build log
documents no decision to change it, which by the template's own test makes a
difference from the theme's version a finding rather than a decision.

**Fix.** Design, then one selector. Decide whether the tag band restyles
Stash's collapse control or leaves it alone, and say which in the build log.

### R4. The tag page's Stash ID value is now only a tooltip and a link target, where the theme's page prints it

**Steps.** `/tags/3`, 1600, dark. Find the Stash ID. Try to copy it.

**What happened.** The owned page draws one chip reading "stashdb.org". The
identifier lives in the anchor's `href`
(`https://stashdb.org/tags/f0b1a2c3-4d5e-6f70-8192-a3b4c5d6e7f8`) and in its
`title`. The theme's page prints both the endpoint and the identifier as
selectable text in the `.detail-item-value`. No text node anywhere in the
owned band matches a UUID.

Shortening `https://stashdb.org/graphql` to "stashdb.org" is a good call and
the pill is the right shape for it. Putting the value itself behind a native
`title` is the part that costs something: a Stash ID is a string people copy
into a scraper or a bug report, and a native tooltip cannot be selected, is
unstyled, and arrives after the platform's delay. The ledger already carries
that exact complaint against the entity grids' count chips.

**What should happen.** The value stays readable and selectable: the chip
carries the identifier as its own text at a smaller step, or a disclosure
next to it does, or the pill copies on click and says so.

**Rule.** P6, reachable beats visible: moving a value behind a disclosure is
legitimate, losing the ability to read it is not. 6.8, injected hover cards
are the theme's own, not the platform's bubble.

**Fix.** Design, then build. Small.

### R5. One of the flip's two hover properties is inert

Measured with a real pointer move at 1600: the flip's `border-color` is
`rgba(249,115,22,0.28)` at rest and `rgba(249,115,22,0.28)` hovered. The
rule is `#group-page .refract-gr-sleeve-flip:hover { background:
rgba(var(--accent-rgb), 0.2); border-color: var(--accent-glow) }`, and
`--accent-glow` is defined in `01_tokens.css` as `rgba(var(--accent-rgb),
0.28)`, which is the resting rim. The fill does move, so the control has a
hover state; the rim declaration is a no-op that reads as an intended second
signal.

**Rule.** 10.3, the computed style matching the intent. **Fix.** Build, one
line: pick a token that differs from the rest, or drop the declaration.

### R6. Two size and weight pairs the tag band draws are outside its census

`N6` counts seven pairs by excluding Stash's Custom Fields component. That
component renders inside the band and the theme restyles its ink (R3), and
it draws 14px / 600 and 14px / 700 beside the band's own 14px / 400. On
screen, with custom fields present, the tag band shows **nine** pairs, and
two of them are a size the band already uses at a different weight, which is
3.5 rule 3's "three weights at one size is not a hierarchy".

The exclusion is defensible and both the review and the fix lane applied it
consistently, so this is a note rather than a defect on the seven-pair
result. It becomes a defect the moment the band claims to be at seven.

**Fix.** Design, and cheap: it is the same question as R3.

### R7. The two owned bands answer reduced transparency with two different numbers

With `prefers-reduced-transparency: reduce` emulated, the tag band's blur
layer drops its filter and goes to opacity **0.2**; the group band's drops
its filter and goes to **0.35**. Both are legible answers and each is
documented in its own sheet. They are one tier of one contract answered
twice, on two pages shipping in one release, which is the shape the ledger
already carries for the veil, the reveal weight and the hand-back contract.

**Fix.** None required. Ledger.

### R8. The lineage step glyph looks like a control and is not one

The mark at the end of the tag band's lineage row (`svg.refract-tr-lineage-step`,
8.4 x 8.4) reads at 390 as a dropdown chevron sitting at the right of a row
of chips. It has `cursor: auto`, `tabindex="-1"`, no `title` and no
`aria-label`; it is decoration saying "and then this tag". Nothing breaks,
but it is the only inert mark in the band that carries a control's
silhouette.

**Fix.** Design, low. A different glyph, or make the row's own affordance
obvious.

---

## 4. Ledger

Every row naming these two surfaces is still true. Two need correcting and
two lines want adding.

- **The studio page's scope control wants `data-refract-other-scope`.**
  Still true. The exception is on line 129 of `css/18_entity_pages.css` and
  is scoped to `.tag-tabs`; the `.studio-tabs` and `.group-tabs` arms of the
  same rule carry no `:not(:has([data-refract-other-scope]))`.
- **The reveal hover is a no-op in `pages/` and `pages-studio/`.** Still
  true and unchanged: `pages/src/styles/cascade.css:33` and
  `pages/src/styles/pages.css:756` and `pages-studio/src/styles/studio.css:691`
  all still take `color: var(--accent-bright)` on hover.
- **One veil token for the four bands.** Still true: four declarations of
  the same two values and the same three stops
  (`--refract-eh-veil`, `--refract-sr-veil-rgb`, `--refract-tr-veil-rgb`,
  `--refract-gr-veil-rgb`).
- **The owned pages disagree on the weight of a text disclosure.** The row
  says two answers; **there are three.** `pages/` reveal is `--fs-base` at
  600, `pages-studio/` is `--fs-sm` at 500, and the tag and group reveals
  are `--fs-sm` at 600. The tag and group pages agree with each other, which
  is the part this lane owns; the disagreement is now three ways across four
  owned pages.
- **A `--danger-tint` token.** The row counts studio's four glaze literals.
  Counted across the three owned bundles there are **thirteen**
  `rgba(var(--danger-rgb), ...)` literals: five in `pages-studio/cascade.css`,
  four in `pages-tag/cascade.css`, four in `pages-group/cascade.css`.
- **The owned pages disagree about how a hand-over ends.** Still true;
  nothing in this round changed it.
- **Rig additions from the reviewers.** Partly closed and worth saying so:
  `PROBE_HOVER`, `PROBE_MEDIA`, `PROBE_KEYS`, `PROBE_KEYBOARD`,
  `PROBE_RESIZE`, `PROBE_DRAG` and `PROBE_AX_SEL` are all in the shared
  `tools/measure/probe.js` now, and this review needed no private copy: real
  hover, real Tab presses through a 140-chip run, a real Escape on an open
  menu and accessible names all came from the shared harness. `PROBE_DRAG`
  with a zero delta is a real click and runs before `PROBE_KEYS`, which is
  how "open a menu, then press a real key" is done without a private bridge;
  that is worth a line in `tools/measure/README.md`.

New rows for the inherited section, both found on the owned pages and both
present on the theme's pages, so neither is this lane's:

- **Stash's tag chips announce the hierarchy divider.** The `.vertical-line`
  span holds a literal `|`. N7 pushes it out of a 1px box so it is no longer
  drawn, but it is still in the accessible name: Chrome's tree reports
  "Usage axis |" and "Tattooed |" on the owned page and "Usage axis|" on the
  theme's. `aria-hidden="true"` on the span would settle it; it is Stash's
  markup either way. Rule 6.12.
- **Stash's `.collapse-button` carries no `aria-expanded`.** The Custom
  Fields disclosure toggles correctly on both pages (its values render at 21
  tall when open and the control round-trips), and its accessible name and
  role are right ("Custom Fields", button), but its state is never
  announced. Identical on the theme's page.

---

## 5. What passed, so the fix lane need not re-verify it

- **Determinism.** Five cold loads of `/tags/3` returned band
  `[27, 76.8, 1546, 517.4]`, 47 own nodes, 1,658 under `#tag-page`, 1,978 in
  the document, 7 links with 2 visible, zero errors, zero horizontal
  overflow, every time. Five cold loads of `/groups/1` returned
  `[27, 76.8, 1546, 403.0]`, 53 own nodes, 1,618 and 1,929, 3 links with 2
  visible, likewise every time.
- **`PROBE_RESIZE` in both directions on both pages.** `390x844,1600x1000`
  and `1600x1000,390x844` on each. Every reading matches the direct load at
  the final size: tag band 517.4 at 1600 and 782.1 at 390, group 403.0 and
  1137.4, band left edge at x 27, zero horizontal overflow at every step,
  the controls at their desktop sizes at 1600 and at their 44px floor at
  390, the group's sleeve track `260px 1219.5px` at 1600 and one column at
  390. No fold froze on the crossing in either direction. The only console
  output a resize produces is two `ResizeObserver loop completed with
  undelivered notifications` on the tag page, which the harness's own resize
  causes and which no direct load produces.
- **Navigation.** Five leave-and-return cycles by real link click on each
  page: own nodes back to 47 and 53 every time, band height back to 517.4
  and 403.0, document nodes settling at 1,981 and 1,932 after the first
  cycle and constant after that, zero errors, and exactly one "owns" line
  in the console for the whole session rather than one per visit.
  `history.back()` and `history.forward()` both restore the right page.
- **Edit hand-off and hand-back.** Three cycles on each page. Tag: 47 own
  nodes and `refract-owned-tag` on the body, Edit gives `.detail-header.edit`
  with 16 inputs, 0 own nodes and no body class, Cancel returns all of it;
  document nodes 1978 / 764 / 1979 / 764 / 1979 / 764 / 1979. Group: 53 / 0
  with 15 inputs / 53; 1929 / 615 / 1930 repeating. No residue past the
  first cycle's +1, no errors.
- **The action rows.** Auto tag, Merge and Delete on the tag page and Delete
  on the group page each open Stash's own dialog in place at 500 wide, on
  `rgba(11, 11, 11, 0.94)` with a 16px radius, and Cancel closes each with
  the band unchanged at 47 and 53 own nodes. Nothing reached either
  database.
- **The operations menu.** Opened by a real click and closed by a real
  Escape: `aria-expanded` false to true to false, the menu is 283 x 77.6 on
  `rgba(20, 20, 24, 0.97)` at 12px, focus returns to the toggle, the band
  and the route are unchanged.
- **Every reveal.** Four across the two pages at 390: "Show all 6 aliases"
  to "Show fewer" and back, "More" to "Less" and back on both the tag
  description and the group synopsis, "Show all 34 sub-tags" to "Show fewer"
  and back, with `aria-expanded` correct at every step and the band height
  returning exactly (tag 782.1 to 820.3 / 866.1 / 930 and back to 782.1;
  group 1137.4 to 1289.2 and back).
- **The scope control and the tabs.** Switching scope on `/tags/3` takes the
  badges from `["20","6"]` to none and the pane from 20 cards to 0, and back
  again; every visible tab clicks, moves the URL and the pane, and carries
  its scope's counts (`/tags/3/performers?sortby=name`, 6 cards).
- **Focus.** Every control in both bands takes the house 2px accent outline
  after a real Tab, and the flip, the scope segments and the favourite carry
  the 2px shadow ring as well.
- **Contrast, from rendered pixels, both modes.** Tag 3, 59 text elements:
  worst **5.34** dark (the scope noun) and **6.37** light. Group 1, 30
  elements: **6.01** dark and **6.26** light (the alias in both). Group 3,
  17 elements: **6.06** dark and **6.27** light. These reproduce the fix
  lane's table to within 0.03. Delete, which the top-band method
  mis-measures, reads 8.86 and 8.91 on the tag page and comfortably above
  its floor on the group page against its own interior. Every element clears
  the 4.5 reading floor in both modes on both pages.
- **P5.** Reduced motion: **0** of 182 elements in the tag band and 0 of 116
  in the group band report a transition or an animation. Reduced
  transparency: both blur layers drop `filter` (see R7 for the two
  opacities). Lite: the blur layer is `display: none` and the fill is pinned
  to `rgb(17, 17, 17)` with the accent radial at 0.16 on both. Light: fills
  `rgb(250, 250, 250)`, veils white, no element under its floor.
- **Sparse and container cases.** Tag 41 draws a 172.0 band with 28 own
  nodes and a full 7 of 7 rail; tag 43 draws 155.7 with 28 and 1 of 7; tag
  44 draws 315.0 with 31 and 7 of 7; group 2 draws 125.0 with 17 and 3 of 3;
  group 3 draws 295.0 with 40 and 1 of 3. All render at 390 as well, with
  zero errors and zero overflow.
- **Two switches at once.** With both WebGL grids on, the tag page's Scenes
  tab draws the canvas (1624 x 1120) inside the owned page and the group
  page's scene grid stands down with a stated reason ("group scene
  numbering") and 18 DOM cards. No errors, no overflow, either way.
- **The stand-down on the user's own Stash.** `/tags/376` with
  `refract.ownTagPage = "1"`: **0** own nodes, no body class, Stash's own
  7-tab page intact under `detail-header full-width refract-eh-banded`, zero
  console errors, and exactly one line, "[refract-tag] TagPage not patchable
  on this Stash, so the theme's tag page is in use...". `/groups/1` with
  `refract.ownGroupPage = "1"`: the same, with Stash's 3-tab page and the
  matching `[refract-group]` line. One swallowed write on each, which is
  stash-tv.
- **Writes.** Nothing reached any database. The fixtures hold no `refract`
  key in `configuration.ui` at all; :9998 holds 52 and none is an `own*` or
  a `webgl*`. The favourite click was swallowed as a `TagUpdate` and the
  control correctly did not move.

---

## 6. What could not be exercised, and why

- **Save.** Unchanged from round 2: the guard's stub is not shaped like a
  real response, so Stash treats a swallowed `tagUpdate` or `groupUpdate` as
  a failed save and keeps the form open, and the hand-back correctly does
  not fire. Cancel proves the signal on both pages three times over.
- **The eight accents.** Measured in the default orange only. Every
  accent-carrying value read back as a `var(--accent-rgb)` derivation, which
  is an argument rather than a measurement. The one accent value this round
  did resolve to a literal comparison is R5, and that one is wrong.
- **Real artwork under either band.** Both fixture covers and the tag image
  are flat gradients, so the veil, the 0.55 blur ground and the
  reduced-transparency treatment are still unjudged over detailed art. R1 was seen over a flat cover; over a busy one the buried flip would be
  harder to spot, not easier.
- **The exception branch on a natural tag.** The fixture holds no tag whose
  counts differ per destination per scope, so the `data-refract-other-scope`
  branch was exercised by appending one badge in the page. That is the fix
  lane's method, run independently; it is still not a library case.
- **A Stash that can host either page.** No released Stash has the override
  point. Everything above except section 5's stand-down is the development
  build.
- **Writes on the group page**: sub-group reordering, Add and Remove, and
  the rating stars themselves. The stars' geometry and hit band are
  measured; setting a score is not.
- **The two dead responsive floors' other consequences.** R1 proves all
  three steps inert; only the 600-and-below one has a visible consequence on this
  fixture, because `flex: 1 1 0` grows the mount past 200 and 168 whenever
  the head is taller than the cover. A group with a very short record at 807
  would show the 168 floor failing, and this fixture has none.
