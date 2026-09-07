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

`PLACEHOLDER_N2`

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
