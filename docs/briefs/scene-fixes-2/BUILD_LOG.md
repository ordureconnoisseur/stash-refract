# Owned scene panel: fix round 2

The seven findings in `docs/briefs/review2-scene/REVIEW.md` (lane
`review2-scene`), fixed and measured. Worktree
`Projects\stash-refract-scenefix2`, branch `scene-fixes-2`, off
`entity-pages` at `ed8d39f`.

Everything is in `pages-scene/src` with `pages-scene/dist` rebuilt and
committed beside it. `refract.js` is not touched.

## Environment

| Fact | Value |
|---|---|
| Stash | v0.31.1, through the auth proxy on :9998, the real database |
| Bundle measured before any change | `pages-scene/dist/refract-scene.js` sha256 `93b70cc49db8`, which is the copy the review measured |
| Probe port | 9254, `PROBE_LANE=scene-fixes-2`, private copies of `probe.js` and `stamped.sh` |
| Write guard | the shared `pre-guard.js` plus this lane's `pre-guard-wide.js` (merge, scan, generate, destroy), on every run |
| Flag seeding | `refract.ownScenePage` pinned through `Storage.prototype`; every run asserts `body.refract-owned-scene` |
| Scenes | 103836 (24 tags, 2 performers, a description), 32880 (138 tags, 3 performers), 17783 (1 tag, 1 performer), 17189 (sparse), 63572 (4 markers), 186179 (7 performers) |

**Two dev plugins**, per the plugin-order note in
`docs/briefs/owned-pages/LANE_TEMPLATE.md`, because the theme's manifest
already ships this bundle. `refract-scenefix2-dev` sorts after `refract`
and so loads FIRST, and its `dev-seed.js` drops any LATER registration of
`ScenePage`; every run asserts it dropped exactly one, which is how a run
proves it measured this lane's copy and not the theme's.
`aa-scenefix2-css-dev` sorts before `refract` and so loads LAST, so this
lane's copy of a duplicated rule wins the tie. The pair still cannot show
a REMOVED declaration going away.

`C:\Users\ethork\.stash\plugins\refract\` was never written.

Every run goes through `stamped.sh`, which asserts the lane stamp, the
mode and the route and kills an attempt that hangs. Two probes cannot
share port 9254 and the loser hangs rather than failing; that cost this
lane three dead runs before the harness went in.

---

## N1. The tag fold freezes once the viewport crosses the stacking breakpoint

`ef98ba6`

### The reproduction

Measured with `PROBE_RESIZE`, which re-applies `setDeviceMetricsOverride`
inside one session, so the live resize path is exercised rather than a
second cold load. Dark, scenes 103836 and 32880, both directions.

| run | chips | pane overflow | credit-row bottom | panel bottom |
|---|---|---|---|---|
| 103836 cold 1600 | 21, "3 more" | 0 | 946.5 | 979.8 |
| 103836 cold 390 then 1600 | **24, no disclosure** | **31** | **989.9** | 979.8 |
| 103836 cold 390 | 24, no disclosure | 0 | 1321.0 | 1349.0 |
| 103836 cold 1600 then 390 | **21, "3 more"** | 0 | **1322.6** | 1350.6 |
| 32880 cold 1600 | 25, "113 more" | 0 | 933.3 | 979.8 |
| 32880 cold 390 then 1600 | **138, no disclosure** | **1724** | **2682.7** | 979.8 |
| 32880 cold 390 | 138, no disclosure | 0 | 3385.1 | 3413.1 |

Every one of those matches the review's own table, so the fault is this
build's and not the review's rig.

### The mechanism, read from the component rather than inferred

`TagRow`'s hook state was read off the React fiber on the live page. On a
cold 390 load, after the full settle:

    leadCount null   measuredFor ""   geometryFor ""   retries 2

So the stacked layout spends its whole life in the state that means "no
answer has been recorded". Two things follow from that, and together they
are the freeze.

1. **`.tab-content` is not a scrolling box below the breakpoint.**
   Measured at 390: `overflow-y: visible`, `clientHeight` and
   `scrollHeight` both 903, and `scrollPortOf(row)` returns null. So the
   observer set never contained the pane, and the pane becoming a
   scroller again was unwatched.
2. **A re-ask from that state was a no-op.** `reask()` set `leadCount` to
   `null`, and `leadCount` was already `null`, so React bailed out, no
   render happened and the layout effect never re-ran. That is the
   390-to-1600 direction: the observers on the siblings DO fire, the
   handler DOES decide the geometry changed, and the re-ask it asks for
   never arrives.

   The reverse direction failed at the other end: `geometrySignature`
   returned `""` for an unmeasurable pane and the handler bails on
   `!now`, so going from 1600 to 390 the fold never even asked.

### The fix

Three changes, all in `TagRow.tsx`, and the first is the one that matters.

1. **The stacked layout is an ANSWER, not a failure to measure.** A
   `Budget` is now one of `bounded` (a real scrolling box with a bottom
   edge), `free` (the sheet has taken the pane out of the scrolling
   business and the page scrolls instead, so there is no edge to fold
   against and every chip shows) and `unknown` (the pane means to scroll
   but is not laid out yet). `free` records `geometryFor = "free"` and a
   real `measuredFor`, so the fold now knows what it answered and can
   tell when that stops being true. The three states are told apart by
   the pane's own computed `overflow-y`, read at measure time, so no
   breakpoint constant is load-bearing.
2. **A re-ask always arrives.** An `askToken` counter is bumped beside
   `setLeadCount(null)` and joins the layout effect's dependencies, so a
   re-ask from the null state cannot be swallowed by React's bail-out.
   The retry counter is deliberately NOT reset by `reask`, only by
   `reaskFresh`, which is what the observers and the media listener call:
   `reask` resetting it would turn the bounded retry into an unbounded
   loop, since every retry goes through `reask`.
3. **The pane is observed either way**, whether or not it is currently
   the scrollport, plus a `matchMedia("(max-width: 1199.98px)")` listener
   for a crossing that changes the overflow without resizing anything.
   The media query is the second signal; the computed `overflow-y` and
   the pane observer are the first.

### The proof

The ruling's test: after a crossing, the fold's answer equals the cold
answer at that width. Same runs, same scenes, after the fix.

| run | chips | pane overflow | credit-row bottom |
|---|---|---|---|
| 103836 cold 1600 | 21, "3 more" | 0 | 946.5 |
| 103836 cold 390 then 1600 | **21, "3 more"** | **0** | **946.5** |
| 103836 cold 390 | 24, no disclosure | 0 | 1321.0 |
| 103836 cold 1600 then 390 | **24, no disclosure** | **0** | **1321.0** |
| 32880 cold 1600 | 25, "113 more" | 0 | 933.3 |
| 32880 cold 390 then 1600 | **25, "113 more"** | **0** | **933.3** |
| 32880 cold 390 | 138, no disclosure | 0 | 3385.1 |
| 32880 cold 1600 then 390 | **138, no disclosure** | **0** | **3385.1** |

Identical to the tenth of a pixel in all four crossings.

`geometryFor` reads `"free"` at 390 and `328x666@141+163` at 1600, in
both directions, so the answer is recorded in both layouts rather than
left blank in one of them.

The three round-1 stimuli still work, and now work AFTER a crossing too.
103836 at 1600, chips / pane overflow / credit-row bottom:

| stimulus | cold 1600 | after a 390-to-1600 crossing |
|---|---|---|
| at rest | 21 / 0 / 946.5 | 21 / 0 / 946.5 |
| tier chip opens the stars | 4 / 0 / 952.1 | 4 / 0 / 952.1 |
| stars closed | 21 / 0 / 946.5 | 21 / 0 / 946.5 |
| "More" on the description | 15 / 0 / 933.3 | 15 / 0 / 933.3 |
| "Less" | 21 / 0 / 946.5 | 21 / 0 / 946.5 |
| panel forced to 300px | 14 / 0 / 933.3 | 14 / 0 / 933.3 |
| released | 21 / 0 / 946.5 | 21 / 0 / 946.5 |

Before the fix, every one of those read 24 chips and 31px of overflow
after the crossing, whatever the stimulus.

No new console error, and no `ResizeObserver loop` error from the extra
observer: 103836 at 1600 reports 2 uncaught (both the pre-existing
`stashUserscriptLibrary` `findScene.performers is not iterable`) and 0
console errors, cold, after a 390-to-1600 crossing, and after a same-mode
1600-to-1300 control. Panel 470 nodes, one panel, one marquee, zero
document overflow in every one of those runs.

Shots: `shots/n1-32880-cross-before.png`, `shots/n1-32880-cross-after.png`.

---

## N2. The active tab's label is centred in the plate it is given

`dcbe5b2`

The bundle asked for `display: flex; align-items: center` inside its
`@media (max-width: 820px)` block and `07_scene_details.css` pins the
same element to `display: block !important`, so the centring never
happened and the whole of the 15px the touch floor added landed under
the word. Computed `display` measured `block` at every width, which is
10.3's cascade clause: the rule shipped and did nothing.

**The centring is stated as padding, in the rule that owns the padding.**
07's own comment explains that its `6px 2px 4px` is optical cap-centring
for a 28.8px tab, which is right there and precisely wrong once the box
is 44px. So a narrow-width rule beside it restates the two vertical
values for the taller box: `13.6px` over `11.6px`, which with the 16.8px
line box and the 1px rims sums to exactly 44, keeping the same 1px
optical bias the 28.8px box uses. Nothing is fighting anything: no
declaration was escalated, and the three flex declarations in the bundle
that never applied are gone, with a note saying they never did.

Measured on 103836, the active tab, from `getBoundingClientRect` and
from the rendered pixels of its own accent-tinted plate. The DOM figure
is the text range's centre against the box centre; the pixel figure is
the ink band's centre against the plate centre, scanned row by row with
the rim and the glow inset out.

| width | box | text | DOM delta before | DOM delta after | ink before | ink after |
|---|---|---|---|---|---|---|
| 1600 (control) | 56.6 x 28.8 | 35.5 x 14 | +0.60 | +0.60 | n/a | n/a |
| 390 | 41.5 x 44 | 35.5 x 14 | **-7.00** | **+0.59** | rows 401-408, **-6.70** | rows 408-415, **+0.30** |
| 600 | 41.5 x 44 | 35.5 x 14 | **-7.00** | **+0.59** | rows 699-706, **-6.50** | rows 706-713, **+0.50** |
| 807 | 41.5 x 44 | 35.5 x 14 | **-7.00** | **+0.59** | rows 852-859, **-7.00** | rows 860-867, **+1.00** |

+0.59 is the panel's house value: the desktop tab measures +0.60 and
6.7 names +0.50 as what every correctly-set chip in this panel lands on.
The pixel figures spread over +0.30 to +1.00 because the box origin
lands on a different subpixel at each width (389.7, 687.5, 841.0) and
Chrome rounds the ink to whole rows; the DOM figure is the constant one.

Light mode measures identically at all three widths, DOM and pixels,
which is what the rule's lack of a mode scope predicts.

Nothing else in the strip moved. All six tabs read +0.59 at 390, every
box keeps its width and its 44px height, and the strip stays 51.6px:

    Details 41.5x44   Markers 47.7x44   Filters 38.3x44
    File Info 47.2x44   History 43.4x44   Edit 26.7x44

**807 has to be measured in a 1200px-tall window.** At 807x900 the
bottom dock covers the tab strip outright and the pixel scan finds no
ink at all: `max` luminance 56 across the whole plate where ink reads
150. That is the review's pre-existing "no bottom inset at 600 and 807"
finding seen from the other side, and it is not this lane's to fix, but
it does mean a pixel measurement at 807 needs the taller window.

---

## N3. The touch floor on the horizontal axis

`7aa4da6`

Round 1's floor was measured up and down only. Asked left and right with
the same quarter-pixel `elementFromPoint` scan, 18 of the same 47
controls on 103836 at 390 were under 43.5px, down to a 21px band on the
two counter numbers.

**Everything here obeys the law the vertical work already used: the
painted control keeps its size, and the room around it grows by the
difference.** Every control in the tables below is identical in width
and height before and after, at every width. What changed is spacing,
and one line break.

Three things had to be measured rather than reasoned about.

- **The overlays have to tile, not just be 44 wide.** An absolutely
  positioned pseudo-element on a later sibling paints above an earlier
  one, so a 44px overlay centred on a 22px button at a 28px pitch does
  not merely fail to help: it covers 16px of its neighbour's glyph.
  Every rule is therefore a pair, the room and an overlay that fits
  inside the room it was given.
- **The two halves of a counter share one 74.7px pill**, whose fill, rim
  and radius are the panel's look. Two centred 44px overlays inside that
  would overlap by 15.6px and the number's would take 7.6px of the
  icon's glyph. So they are anchored rather than centred: the icon's
  grows leftwards from its own right edge, the number's rightwards from
  its own left edge, and they meet at the 4.2px gutter between them. The
  room the pill needs is therefore asymmetric, 5px left and 13px right,
  and the pill is not redrawn.
- **The overlay inset is 12px and not 11px on a 22px button.** The
  button carries a 1px transparent rim with `box-sizing: border-box`, so
  the pseudo-element's containing block is a 20px padding box, and -11
  on each side measured 42.5. Read from the measurement, not from the 22
  in the source.

### The strip takes a second line, because the arithmetic leaves nothing else

Eight targets sit in that strip once the counters are counted as the two
buttons they are, and eight 44px targets need 352px. The tier chip is
75px wide. The row is 368px at a 390 viewport. There is no single-line
answer: either a control stays under the floor, or a control goes behind
a scroll, or the strip takes a second line, and only the third loses
nothing. At this width the page scrolls anyway.

The break is the theme's own idiom, brought back for one width band: a
zero-height flex item with a 100% basis, ordered between the tier chip
and the button cluster. `07:2689` cancels that pseudo-element with a
comment saying the two-row layout went with the controls that needed it;
below 820 it is needed again. No node is injected. The rating leads the
strip, the eight controls share the second line with 7.6px to spare, and
07's `margin-left: auto` spacer on the favourite is handed back, because
an auto margin on a wrapping row eats the free space of whichever line
the item lands on and would right-align one line against the other.

`10_pills_badges.css` gives every control chip `margin: 0` as part of the
control-material recipe, and a shorthand resets the side the recipe never
meant to talk about: the favourite ended up 11px from the tier chip and
0px from the organised button, band 32.75. Both of its margins are stated
in `cascade.css` for that reason.

### Before and after

103836, quarter-pixel hit bands on both axes, all 47 focusable controls
inside the panel.

| | vertical pass | horizontal pass |
|---|---|---|
| 390 dark, before | 47 / 47 | **29 / 47** |
| 390 dark, after | 47 / 47 | **45 / 47** |
| 390 light, before | 47 / 47 | **29 / 47** |
| 390 light, after | 47 / 47 | **45 / 47** |
| 600 dark, before | 47 / 47 | **29 / 47** |
| 600 dark, after | 47 / 47 | **44 / 47** |
| 600 light, before | 47 / 47 | **29 / 47** |
| 600 light, after | 47 / 47 | **44 / 47** |
| 32880 at 390 dark, before | 162 / 162 | **138 / 162** |
| 32880 at 390 dark, after | 162 / 162 | **159 / 162** |

Per control, 103836 at 390 dark, horizontal band:

| control | box | before | after |
|---|---|---|---|
| favourite | 22 x 22 | 22.5 | **44.5** |
| organised | 22 x 22 | 22.5 | **44.5** |
| operations kebab | 22 x 22 | 22.5 | **44.5** |
| multiview | 22 x 22 | 22.5 | **44.5** |
| Play Count icon | 28 x 26 | 28.5 | **44.5** |
| Play Count value | 20.5 x 26 | 21 | **44.5** |
| O Count icon | 31.5 x 26 | 32 | **44.5** |
| O Count value | 20.5 x 26 | 21 | **44.5** |
| tab, Details | 41.5 x 44 | 41.75 | **44.5** |
| tab, Filters | 38.3 x 44 | 38.75 | **44.5** |
| tab, Edit | 26.7 x 44 | 27.5 | **44.5** |
| the three disclosures | 38.8 x 44 | 39.5 | **44.5** |
| the shortest tag, "69" | 29.2 x 20.7 | 30 | **44.25** |
| studio eyebrow | 37.9 x 44.7 | 38.5 | **44.5** |

**The two faces stay short and that is correct**, which is the round-2
review's own reading: they measure 30.75 and 40.5 against a 40px box
because the avatars deliberately overlap by 9px, and the hit follows what
is painted on top. They are not in this fix.

**One control is capped by something outside this panel.** At 600 and 807
the bottom dock covers the foot of the pane, which the review records as
pre-existing on both panels, and the credit disclosure is the last
control there: its horizontal band reads 41.25 at 600 with the dock over
it. That is also why the disclosures take an overlay rather than
`min-width`. Measured with `min-width`, the box grew from 38.8 to 44 and
its CENTRE moved from x 25.4 to x 28, past the dock's own inset at x 26:
the floor would have been bought by pushing the control's middle under
the dock. The overlay leaves the box and the centre where they were.

### Nothing visible moved except the strip

Every painted control, measured at every width, before and after:

    tier chip 75.3 x 24    round buttons 22 x 22    counter pill 74.7 x 26
    counter icon 28 x 26   counter value 20.5 x 26  active tab 41.5 x 44
    Edit tab 26.7 x 44     tag chip 34.7 tall       face 40 x 40
    credit disclosure 38.8 x 44

The studio eyebrow goes 37.9 x 44.7 to 44.1 x 44.7, taking its 6.2px the
way it took its vertical growth, padding out and margin back, so the ink
does not move.

The strip itself goes from 38px to 86px at 820 and below, and the panel
at 390 from 1119.6 to 1167.2. Above 820 nothing changed at all:

| width | panel | strip | tab strip |
|---|---|---|---|
| 390 | 0, 229.9, 390, **1167.2** | 2, 333.9, 386, **86** | 2, 433.9, 386, 51.6 |
| 600 | 0, 527.8, 600, **930.1** | 2, 631.8, 596, **86** | 2, 731.8, 596, 51.6 |
| 807 | 20, 676.7, 767, **919.6** | 28.5, 785.2, 750, **86** | 28.5, 885.2, 620, 51.6 |
| 968 | 20, 767.3, 928, 666.4 | 28.5, 875.8, 911, 38 | 28.5, 927.8, 620, 36.4 |
| 1440 | 20, 89.8, 385, 890 | 28.5, 198.3, 358, 38 | 28.5, 250.3, 358, 36.4 |
| 1600 | 20, 89.8, 385, 890 | 28.5, 198.3, 358, 38 | 28.5, 250.3, 358, 36.4 |

Zero document overflow and zero pane overflow at every width in both
modes, and the same two pre-existing uncaught errors and no console error
at every one.

Shot: `shots/n3-strip-390-after.png`.

---

## N4. "Show cards" is one row that scrolls, with a height budget

`eab5808`

The expanded credit row was the only part of the pane whose height was a
function of the data with nothing over it. As a two-up grid, seven
performers made four rows of 238.3px, and the tag fold went all the way
to its documented floor of eight chips trying to pay for it and still
could not.

6.4's rule is that free user input does not set a panel's height and the
budget comes from the layout. An unbounded list of cards is that rule's
case as much as unbounded text is, and the theme's own panel already
answers it the same way: it expands the same cast into ONE horizontal row
that scrolls, 320px of pane overflow at any performer count.

So the row is one card tall whatever the cast, and the cast is reached
sideways. The track is half the visible width less the gap, which is
exactly the width the two-up grid gave a card, so no card is redrawn and
two are visible at rest.

Measured at 1600 in dark, Details tab, clicking "More" in the credit row.
The panel's bottom edge is 979.8 throughout.

| scene | performers | chips after | pane overflow before | pane overflow after | credit-row bottom before | credit-row bottom after |
|---|---|---|---|---|---|---|
| 17783 | 1 | 1 | 0 | 0 | 715.7 | 705.7 |
| 103836 | 2 | 6 | 0 | 0 | 933.3 | 933.3 |
| 32880 | 3 | 13 | **180** | **0** | **1138.8** | **935.9** |
| 186179 | 7 | 9 | **763** | **0** | **1722.3** | **936.0** |
| 193907 | 12 | 3 | not measured | **0** | not measured | **823.5** |

Zero pane overflow at every cast size, and the credit row is inside the
panel at all of them, where before seven performers put it 742px below
the panel's own bottom edge. The tag fold no longer has to spend itself
either: it holds 9 chips on 186179 where it used to be pinned at its
floor of 8.

The row itself, measured with real scrollbars on:

| scene | row | card | scroll width / visible |
|---|---|---|---|
| 17783 (1) | 328 x 238.3 | 158.8 x 238.3 | 328 / 328 |
| 103836 (2) | 328 x 238.3 | 158.8 x 246.4 | 328 / 328 |
| 32880 (3) | 328 x 248.3 | 158.8 x 238.3 | 497 / 328 |
| 186179 (7) | 328 x 248.3 | 158.8 x 238.3 | 1174 / 328 |

158.75 is the track the two-up grid computed, so the card is the size it
was. The 10px of extra row height on a scrolling row is the scrollbar,
and the tag fold re-budgets for it like anything else.

Every width, 186179, dark unless noted:

| width | row | card | scroll width / visible | pane overflow | credit-row bottom |
|---|---|---|---|---|---|
| 390 | 366 x 202 | 177.8 x 202 | 1307 / 366 | 0 | 1598.1 (panel 1626.1) |
| 600 | 576 x 202 | 282.8 x 202 | 2042 / 576 | 0 | 1586.4 (panel 1614.4) |
| 807 | 730 x 202 | 359.8 x 202 | 2581 / 730 | 0 | 1662.4 (panel 1708.9) |
| 1440 | 328 x 238.3 | 158.8 x 238.3 | 1174 / 328 | 0 | 936.0 (panel 979.8) |
| 1600 light | 328 x 238.3 | 158.8 x 238.3 | 1174 / 328 | 0 | 936.0 (panel 979.8) |

Zero document overflow at every one, and closing the disclosure returns
every number to what it was before opening it.

Three things came out of the measurements rather than the design.

- **The row draws the house scrollbar and it is the affordance.** Two
  cards fit the row exactly, so nothing is cut at the edge to say there
  is more; the 8px accent bar under the row is what says it, on the same
  recipe `07` already gives `.tab-content` (6.10). Without a rule the
  row drew the 15px browser default, which would have been the one
  unthemed thing on the surface and the only place a card could be
  clipped by its own scrollbar.
- **Deliberately no `scrollbar-gutter: stable`**, which the tab content
  does take. Measured with real scrollbars: the gutter is reserved on
  the inline axis, so on a row that only scrolls sideways it cost 10px
  of WIDTH and took the card from 158.75 down to 153.75, to avoid an 8px
  change of height that the fold re-budgets for anyway.
- **A cast that already fits must not invent a scroll.** The flex basis
  is resolved against the row before the pane's own scrollbar comes out
  of it, so a pair came to 338.7px inside a 328px row: 20px of sideways
  scroll and a second card cut by the row's edge, both saying there is
  more when there is not. A pair shares the row instead. Stash's own
  5px card margin had to go with it, because it was a second source of
  spacing beside the gap and it was what made the two-up arithmetic
  disagree with the track; the card's painted box is untouched, a margin
  being outside it.

Shots: `shots/n4-cards-1600-after.png`,
`shots/n4-cards-1600-scrollbar.png`.

---

## N5. Cancelling Merge returns the owned panel

`2bd76b4`

`pages-tag/src/tag/useHandBack.ts` is copied into
`pages-scene/src/scene/useHandBack.ts` and both of its hooks are used,
for both doors. **One line differs, and it has to.** The tag page's
signal is `.detail-header.edit`, a class `TagPage` puts on its own header
while its edit form is open; Stash's scene page has no `.detail-header`
at all. Measured live on `/scenes/103836`, that selector matches zero
nodes in every state, handed-over included, so copying the constant along
with the file would have shipped a hook that never fires, which is the
same defect N2 was.

The scene page has two doors, and the selector is the union of what each
puts on screen, measured:

| door | what appears | measured |
|---|---|---|
| Merge | Stash's merge dialog, a Bootstrap modal | `.modal.show` goes 0, 1, 0 across open and Cancel |
| Edit | Stash's scene edit panel, a form in the active tab pane | `.scene-tabs .tab-pane.active form` goes 0, 1, 0 across entering and leaving Edit |

One selector, one observer, the file's appear-then-go contract unchanged,
and the Escape guard right for free: Escape inside the dialog or the form
belongs to Stash, and both are in the selector.

### The proof

103836 at 1600, dark. Every run carried the write guard.

**Merge, and Cancel.**

| | `refract-owned-scene` | `.scene-tabs.refract-sp` | marquee | `.modal.show` |
|---|---|---|---|---|
| at rest | **present** | 1 | 1 | 0 |
| one click on Merge | absent | 0 | 0 | **1** |
| 1.5s after Cancel | **present** | 1 | 1 | 0 |
| 4.5s after Cancel | **present** | 1 | 1 | 0 |

Before the fix, the same three runs read absent, absent, absent: the
panel was gone from the moment the dialog opened and did not come back.

**Edit, and leaving it.**

| | owned | `.scene-tabs.refract-sp` | active tab | form in the active pane |
|---|---|---|---|---|
| at rest | **present** | 1 | Details | 0 |
| after Edit | absent | 0 | Edit | 1 |
| after leaving Edit | **present** | 1 | Details | 0 |
| 2.5s later | **present** | 1 | Details | 0 |

**A guarded Save.** The title field was dirtied through React's own value
setter so the form really changed, then Save was clicked. `SceneUpdate`
fired and the guard swallowed it, the swallow count going 1 to 2 with the
body recorded, and the panel came back on its own:

| | owned | `.scene-tabs.refract-sp` | active tab | form | swallowed |
|---|---|---|---|---|---|
| at rest | **present** | 1 | Details | 0 | 1 |
| after Edit | absent | 0 | Edit | 1 | 1 |
| after the guarded Save | **present** | 1 | Details | 0 | **2** |

Nothing was written: the swallowed body reads
`{"operationName":"SceneUpdate","variables":{"input":{"id":"103836",...`.

Stash's scene edit panel has no Cancel button, which is why leaving the
tab is the equivalent gesture and why it is measured here in its place.
F9 still holds: one click on Merge still opens the dialog, and the panel
comes back to one panel, one marquee and the same 13 inputs it started
with.

---

## N6. Each disclosure is named for what it opens

`8f8a978`

Round 1 asked for one vocabulary and one vocabulary is right, but the
words it replaced ("Read more", "Show cards") were doing a second job as
a side effect: they said what the button opened. Nothing replaced that,
so the pane offered three buttons whose whole accessible name was "More",
and position was the only thing left telling them apart.

**The subject is appended out of sight rather than written into an
`aria-label`, and the difference matters twice.** A label REPLACES the
name, so the visible word would stop being part of it, and 2.5.3 asks
for the opposite; and a name composed from what is rendered cannot drift
from what is on screen the way a parallel string can. The span is
`.refract-sp-hook`, the same 1x1 clipped box the marker injector's
heading already uses, and clipped rather than `display: none` on purpose,
because a removed box is removed from the accessibility tree too and
being in it is the whole point.

The subject changes with the state where English needs it to: "3 more
tags" is right collapsed, and "Less tags" is not a sentence.

### Read from the accessibility tree

Not from the DOM. `probe.js` gained `PROBE_AX`, which resolves a selector
through `DOM.querySelectorAll` and reads `Accessibility.getPartialAXTree`
for each match, so the name is the one Chrome's own name algorithm
computes rather than one this lane reimplemented. 103836 at 1600, dark:

| button | role | name before | name after |
|---|---|---|---|
| description, collapsed | button | **"More"** | **"More of the description"** |
| tags, collapsed | button | **"3 more"** | **"3 more tags"** |
| performers, collapsed | button | **"More"** | **"More of the performers"** |
| description, expanded | button | "Less" | **"Less of the description"** |
| tags, expanded | button | "Less" | **"Less of the tag list"** |
| performers, expanded | button | "Less" | **"Less of the performers"** |

`expanded` reads correctly in the tree in every state, and every button
is `focusable`, both before and after.

Nothing on screen moved: the disclosure box measures 38.8 x 20.8 at 1600
and 38.8 x 44 at 390 exactly as before, the panel is `20, 89.8, 385, 890`
at 1600 and the fold still holds 21 chips and "3 more", with zero
document overflow, zero pane overflow and the same two pre-existing
uncaught errors.

---

## N7. The studio eyebrow's ink lands on the house value

`3f95f8a`

Below 820 the eyebrow grows from a 14.7px box to a 44.7px one for the
touch floor, with a negative margin cancelling each padding so the ink
does not move. The ink therefore sits at `(padding-top - padding-bottom)
/ 2` from the box centre, plus the -0.85 this element measures at desktop
where it has no padding at all. 18 over 12 put it at +2.15 against the
+0.50 that 6.7 names as this panel's house value.

16.35 over 13.65 is the same 30px of growth, split to land the ink on
+0.50 instead, so the box, the touch floor and the upward weighting are
all unchanged and only the ink moves.

103836, the eyebrow reading "Tushy":

| width | box | text range | delta before | delta after |
|---|---|---|---|---|
| 390 | 44.1 x 44.7 | 37.9 x 13 | **+2.15** | **+0.50** |
| 600 | 44.1 x 44.7 | 37.9 x 13 | **+2.15** | **+0.50** |
| 1600 (control) | 37.9 x 14.7 | 37.9 x 13 | -0.85 | -0.85 |

From the rendered pixels at 390, scanning the ink rows against the box
rather than against a plate, since this element paints none: the ink
stays on rows 246 to 253 and the box moves down 1.6px under it, so the
ink centre against the box centre goes from **+1.75 to +0.15**.

The touch floor is untouched: 47 of 47 controls still clear the vertical
band at 390 and 600, and the eyebrow's own horizontal band is unchanged
at 44.5.

---

## After all seven

Everything below was measured on the final build, with all seven fixes
in, so nothing here is a claim carried forward from the phase that made
it.

### N1 still holds with N3's taller strip and N4's card row in

`PROBE_RESIZE`, both scenes, both directions:

| run | chips | pane overflow | credit-row bottom | panel bottom | `geometryFor` |
|---|---|---|---|---|---|
| 103836 cold 1600 | 21, "3 more" | 0 | 946.5 | 979.8 | `328x666@141+163` |
| 103836 390 then 1600 | 21, "3 more" | 0 | 946.5 | 979.8 | `328x666@141+163` |
| 103836 cold 390 | 24, none | 0 | 1369.0 | 1397.0 | `free` |
| 103836 1600 then 390 | 24, none | 0 | 1369.0 | 1397.0 | `free` |
| 32880 cold 1600 | 25, "113 more" | 0 | 933.3 | 979.8 | `328x666@25+163` |
| 32880 390 then 1600 | 25, "113 more" | 0 | 933.3 | 979.8 | `328x666@25+163` |
| 32880 cold 390 | 138, none | 0 | 3609.1 | 3637.1 | `free` |
| 32880 1600 then 390 | 138, none | 0 | 3609.1 | 3637.1 | `free` |

The 390 figures moved from the N1 phase's own table because the strip is
48px taller there now; the point of the test is unchanged and still
passes, because after a crossing the answer equals the cold answer at
that width to the tenth of a pixel.

### Widths and modes

103836, dark; light measured at 390 and 1600 and identical to the tenth.

| width | panel | strip | tab strip | chips | doc overflow | pane overflow | uncaught |
|---|---|---|---|---|---|---|---|
| 390 | 0, 229.9, 390, 1167.2 | 2, 333.9, 386, 86 | 2, 433.9, 386, 51.6 | 24 | 0 | 0 | 2 |
| 600 | 0, 527.8, 600, 930.1 | 2, 631.8, 596, 86 | 2, 731.8, 596, 51.6 | 24 | 0 | 0 | 2 |
| 807 | 20, 676.7, 767, 919.6 | 28.5, 785.2, 750, 86 | 28.5, 885.2, 620, 51.6 | 24 | 0 | 0 | 2 |
| 968 | 20, 767.3, 928, 666.4 | 28.5, 875.8, 911, 38 | 28.5, 927.8, 620, 36.4 | 24 | 0 | 0 | 2 |
| 1440 | 20, 89.8, 385, 890 | 28.5, 198.3, 358, 38 | 28.5, 250.3, 358, 36.4 | 21 | 0 | 0 | 2 |
| 1600 | 20, 89.8, 385, 890 | 28.5, 198.3, 358, 38 | 28.5, 250.3, 358, 36.4 | 21 | 0 | 0 | 2 |

Above 820 every number is the one the round-2 review recorded, to the
tenth. Below it the strip is 48px taller and the panel with it, which is
N3's second line and the only intended change to the panel's own
geometry in this round.

### The theme's own panel is untouched

The 07 rule N2 adds is scoped to `.scene-tabs.refract-sp`, and measured
with the flag OFF that scoping holds: Stash's patched panel keeps
`padding: 6px 2px 4px`, a 28.8px tab box, a +0.60 label and a 36.4px
strip at 390 and at 1600, which is what it read before this lane
existed.

### No leaks, and no new error

Three round trips to a performer page and back on 103836 at 1600, through
the panel's own links and `history.back()`:

| round | panels | marquees | disclosures | hooks | chips | nodes under `.scene-tabs` | document nodes |
|---|---|---|---|---|---|---|---|
| 1 | 1 | 1 | 3 | 1 | 21 | 471 | 1651 |
| 2 | 1 | 1 | 3 | 1 | 21 | 471 | 1653 |
| 3 | 1 | 1 | 3 | 1 | 21 | 471 | 1655 |

The document grows 2 nodes a round, which the review recorded as Stash's
own. 14 uncaught across the three round trips, in exactly the three
classes the review lists (`findScene.performers is not iterable`,
`Cannot read properties of null` from Stash's own `ScenePlayer` chunk,
and `Script error.`), and 0 console errors. A single cold load reports 2
uncaught and 0 console errors at every width in both modes.

### The sparse cases

| scene | invitation | chips | faces | record | credit slot | pane overflow |
|---|---|---|---|---|---|---|
| 17189 (nothing) | **shown** | 0 | 0 | 38.5, 358.1 | absent | 0 |
| 2149 (a performer only) | absent | 0 | 1 | 38.5, 276.1 | 38.5, 305.2 | 0 |
| 10050 (a description only) | absent | 0 | 0 | 38.5, 368.9 | absent | 0 |
| 17783 (1 tag, 1 performer) | absent | 1 | 1 | 38.5, 369.1 | 38.5, 398.2 | 0 |
| 63572 (4 markers) | absent | 3 | 1 | 38.5, 369.1 | 38.5, 398.2 | 0 |

The invitation's condition is unchanged: it appears only when
description, tags and performers are all absent.

### Nothing was written

After every run, `{ configuration { ui } }` holds 52 `refract` keys and
none of them is an `own*`, a `webgl*` or `hideSceneMeta`;
`refract.lightMode` and `refract.liteMode` both read "0", which is what
they held before. 103836 reads `title "Anal Sharing", rating100 null,
o_counter 0, play_count 0, organized false`; 17783 reads `rating100 100,
o_counter 3, play_count 2`; 32880 and 186179 are untouched. The one
`SceneUpdate` this lane fired, from N5's guarded-Save proof, was
swallowed with its body recorded.

`C:\Users\ethork\.stash\plugins\refract\` was never written, and both dev
plugins were removed at the end of the lane.

## What the overseer should know

1. **`css/07_scene_details.css` is touched by this lane**, once, by N2:
   a `@media (max-width: 820px)` block beside the rule that owns the tab
   padding, scoped to `.scene-tabs.refract-sp`. It has to deploy with
   this bundle or the active tab's label sits 7px high at phone width
   again. It is an addition, so deploying it early is harmless.
2. **`probe.js` gained `PROBE_AX`** in this lane's private copy, which
   reads Chrome's own accessibility tree for a selector rather than
   asking the page. N6 could not have been verified without it, and the
   round-2 review's list of rig additions worth folding into the shared
   harness should gain it beside `PROBE_RESIZE`.
3. **`useHandBack.ts` now has three copies** and one of them had to
   change a line: the tag page's `.detail-header.edit` matches nothing on
   Stash's scene page. When they are unified, the selector wants to be a
   parameter.
4. **The bottom dock still has no bottom inset at 600 and 807**, which is
   the review's own pre-existing finding, and it is what caps the credit
   disclosure's horizontal band at 41.25 rather than 44 at those two
   widths. It is not this panel's to fix and this lane deliberately did
   not buy the floor by pushing the control's centre under the dock.
5. **The two overlapping avatars stay under the horizontal floor**, at
   30.75 and 40.5, which is the review's own reading of them: the overlap
   is deliberate and the hit follows what is painted on top.
