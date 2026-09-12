# grid-ship build log

The four items review5-grid left on the WebGL performer grid after it passed as a
default, plus two the round-5 home page review asked this lane to unblock.
Branch `grid-ship`, worktree `C:\Users\ethork\Projects\stash-refract-gridship`,
based on `entity-pages` at a03a680. Files: `grid/src/renderer.ts`,
`grid/src/grid.ts`, `grid/src/settings.ts`, `grid/src/plate.ts`,
`grid/src/back.ts` and `docs/briefs/owned-pages/LEDGER.md`. Nothing outside
`grid/` and these two docs is edited, and the one dist belonging to another
bundle (`pages-front/dist/refract-front.js`) is rebuilt because it bakes
`plate.ts`; `refract.js`, `css/`, `entity-pages`, `main` and the theme's deploy
directory were never touched.

| item | what | commit |
|---|---|---|
| N1 | The canvas gallery back honours the media-tray switch, live | `eb784ad` |
| N2 | At 390 and 600 the country band and the Scenes band each keep 44px | `ce89edd` |
| N3 | The Ascension host rides a floating tier's per-frame transform | `4a8dd80` |
| N4 | Two stale sentences: `settings.ts`'s `knownGaps` comment, the ledger's popover row | `9ffdb79` |
| N5 | `badgeRowFor`, `captionRowH`, `resetCaptionRowH` and `CHIN_GAP` exported for `pages-front` | `c433273` |
| N6 | The stat strip's height, the chin gap and both read-out fallbacks follow the theme; `cfg.ascension` removed | `bd68ecc` |

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only: every run carried the write guard.
- The theme's deploy directory was never touched. The deployed
  `grid/dist/refract-grid.js` (md5 `d7f29d57a44cb3b1a8275c10afbbf790` with `\r`
  stripped) is byte-identical to this branch's base at a03a680, so "before" is
  the shipped v1.25.0 candidate and a hash rather than a branch name. Every run
  printed the same deploy fingerprint, `17f0074e7687`.
- **One dev plugin, `refract-zzzzz-gridship-dev`**, carrying `refract-grid.js`
  only. Its id sorts after `refract` and after every other lane's dev plugin
  present on the box, so Stash loads it first and its `patch.instead` on
  `PerformerCardGrid` is the one kept. Its manifest is named after the id it
  declares (`refract-zzzzz-gridship-dev.yml`), not after the folder. This lane
  changed no stylesheet - `grid/dist/refract-grid.css` is byte-identical before
  and after (`a7cab93791fd44259ce113725bdbc456`) - so no CSS dev plugin was
  needed. `swap.sh old|new` puts either build behind that same dev plugin, so
  before and after are measured through one door and a "before" run is not a
  run with no plugin.
- **The hand-over is proved, not assumed.** Every run carried
  `pre-first-wins.js`, which keeps the FIRST registration of
  `PerformerCardGrid`, drops every later one, and reports the plugin path out
  of each registration's own call stack. Every run read
  `"PerformerCardGrid": 2, kept 1, dropped 1`, with
  `keptSrc: /plugin/refract-zzzzz-gridship-dev/` and
  `dropSrc: [/plugin/refract/]`. So the copy being measured is this lane's and
  the theme's copy stood down, rather than the sort order being taken on trust.
- Probe port 9251, `PROBE_LANE=grid-ship`, a private copy of `probe.js` and
  `stamped.sh` with 9223 changed to 9251 and nothing else. Every run carried, in
  order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js`,
  `pre-first-wins.js` and then exactly one locked grid seed plus, where the back
  is the subject, one locked card-style seed.
- **The card-style seeds are locked, not written.** `pre-gal.js` pins
  `refract.cbStyle` to `gallery` and the rest of the back's look to the user's
  own values, and SWALLOWS every write of them. `refract.cbTray` is deliberately
  NOT pinned in it, so the tray runs read **this user's own stored value,
  `"0"`**; `pre-gal-tray.js` pins it to `"1"` for the comparison.
- Clicks, hovers, scrolls and key presses are real CDP input events. Every
  pixel comparison is taken under
  `PROBE_MEDIA="prefers-reduced-motion:reduce"`, because two frames of a
  floating tiered card are not the same picture.
- `tsc --noEmit` clean in `grid/`, `pages-front/`, `grid-scenes/` and
  `grid-entities/` after every change. **Only `grid/dist/refract-grid.js`
  changed**: the three dependant bundles were rebuilt and their output is
  byte-identical to a03a680 on all six files, because none of them imports
  `grid/src/grid.ts` or `grid/src/renderer.ts` and the new exports are shaken
  out. Their dists are therefore NOT re-committed.

---

## 1. N1: the gallery back honours the media tray, live

`grid/src/renderer.ts` and `grid/src/grid.ts`.

### What was wrong, and the part the review could not see

`GridRenderer.backCfg` was a class field initialised with `readBackConfig()`,
so the back's whole preference set was read once when the renderer was
constructed. The only other call was in `setCardSize`, which a zoom change or a
resize reaches and nothing else does. Every other body class the customiser can
flip reaches the drawing through `refreshConfig`, a 250ms poll comparing
`configSignature`; the back had a signature of its own, `backSignature` in
`back.ts`, and **nothing in the bundle called it**.

The review's diagnosis was right about the cache and right about the late
class: `refract-cb-tray-off` is written by `applyBackClasses` at
`refract.js:4591`, whose only boot-time caller is the consolidated mutation
watcher's debounced `runAll()`, where the card-element classes go on at
`refractInit` through `applyCardElemClasses`. Measured on the deployed build,
with a prescript that installs a `MutationObserver` before any page script and
records when each thing appears: over three cold loads with `refract.cbTray`
absent at boot (a fresh browser profile, so the user's own `"0"` can only
arrive through the server pull), the class landed **247, 280 and 232ms after
the grid's canvas appeared**. So the renderer really is constructed before the
switch reaches the body.

What the review could not see from a single pair of captures is that on this
instance the stale read is then **repaired by luck within that window**. The
FRONT signature also changes after boot - `prefers-reduced-motion` and the
rating-system class both settle late - and any front change calls `relayout`,
which calls `setCardSize`, which re-read `backCfg`. So a cold load here came out
correct: over five repeats the canvas back with the tray off differed from the
tray-on version by **30,223 of 112,066 pixels, MAE 15.694**, against the theme's
own **29,803 / 15.777** for the same switch, and read **MAE 5.406** against the
theme's tray-off back. Those are the numbers the fix has to preserve, not
produce.

The fault is deterministic in the direction a reader actually notices, and it is
the ruling's second half: **the switch flipped while the list is on screen**.

### The fix

Two graded answers, because the two kinds of change cost differently.

`GridRenderer` keeps `backCfg` and a `backSig` read together by one private
`readBack()`, and gains `refreshBackConfig()`, which re-reads and returns
`'same'`, `'face'` or `'layout'`. `GridController.refreshConfig` - the 250ms
poll that already carries every other live preference - calls it when the front
signature has not changed:

- `'face'`: every preference the baked face carries. Each card that has actually
  baked a back bakes it again (`CardHandle.rebakeBack`), the new hit rects come
  back out of the bake, and nothing on the front is touched. A relayout here
  would drop every thumbnail and re-fetch it, which at boot is a visible
  blank-and-fill for a preference that changed nothing on the front.
- `'layout'`: `hideBack` and `hideMbTier` only. The first takes the flip control
  and its 44px target off every card, the second adds or removes a sprite in the
  back's stack, so both change what is BUILT rather than what is drawn and both
  go through the relayout that already builds it.

**One thing measured wrong first and is worth writing down.** The first version
also dropped the tier-frame and sash texture caches on a `'face'` change, on the
reasoning that a configuration change makes baked things stale. It does not:
`backFrame` and `sashOnly` bake from the tier, the card size and
`reducedMotion`, and read no back preference at all. Destroying them took out
textures that live sprites were still holding. Measured: the flipped card went
from mean luminance **127.84 to 15.53**, 111,516 of 112,066 pixels changed, and
the console carried one uncaught
`Cannot read properties of null (reading 'alphaMode')`, which is Pixi being
handed a destroyed texture. The corrected version touches no cache.

The grid's diagnostics gained `backConfig` and `backSignature`, because a canvas
face cannot be read back and "is the tray drawn because the reader asked for it"
was otherwise answerable only by a pixel comparison against the theme's card.

### Measured


---

## N1 measured

`/performers?c=(name EQUALS Elle Brooke)` at 1440, dark, reduced motion, gallery
back style pinned, the card hovered and flipped by a real click, the pointer
moved away, then the card's own 274 x 409 box (112,066 pixels) captured. Both
builds through the same dev plugin.

### The switch flipped while the list is on screen

Three stages in one run: s0 the tray off (this user's own `refract.cbTray = "0"`,
unpinned), s1 after switching it on, s2 after switching it back off. 1.5s between
each stage and the capture, which is six polls.

| comparison | before | after |
|---|---|---|
| s0 -> s1 (tray switched ON) | **0 of 112,066, MAE 0.000** | **30,223 of 112,066, MAE 15.694** |
| s1 -> s2 (switched back OFF) | 0 of 112,066, MAE 0.000 | **30,223 of 112,066, MAE 15.694** |
| s0 -> s2 (should be identical) | 0, MAE 0.000 | **0, MAE 0.000** |
| s1 against the theme's own tray-ON back | 111,285, MAE 107.6 (first attempt, broken) / n/a | **57,685, MAE 6.907** |
| s0 against the theme's own tray-OFF back | 53,235, MAE 5.406 | **53,235, MAE 5.406**, unchanged |
| s1 against a COLD canvas load with the tray pinned on | n/a | **0 of 112,066, MAE 0.000** |
| s0 against the before build's own s0 | - | **0 of 112,066, MAE 0.000** |
| uncaught errors | 0 | **0** |

The reference for "the switch is worth 30,000 pixels" is the theme's own card
under the same two seeds: **29,803 of 112,066, MAE 15.777**. The canvas now moves
by 30,223 / 15.694 where it moved by nothing, it lands on exactly the face a cold
load with that setting bakes, and the face it starts from has not changed by a
pixel.

The grid's own read-out agrees, which is the point of adding it: the back
signature goes
`g-----|...|-p2p---` to `...|tp2p---` to `...|-p2p---` and `backConfig.tray`
goes `false` to `true` to `false`, against `null` on the before build because it
had nothing to report.

**HOW THE SWITCH WAS FLIPPED, exactly, because it is not a click on the switch.**
The Refract settings section lives on `/settings?tab=interface` and the grid
lives on `/performers`, so no probe can click the control while the list it
affects is on screen. `pickTrayOn` in refract.js does four things: it writes
`refract.cbTray`, it calls `scheduleServerSync`, it calls `applyBackClasses`, and
it drops any back already built in the DOM. The run does the two that this page
can see - the same key write, into the probe's own throwaway profile with its
server mirror swallowed by the guard, and the class write, which is verbatim what
`applyBackClasses` does (`document.body.classList.toggle("refract-cb-tray-off",
!trayOnPref())`). The fourth is about the DOM card, which this page does not
draw. No reload, no navigation, no zoom change, and the canvas re-bakes inside
one 250ms poll.

**AND WHAT THE FIRST-LOAD CASE REALLY IS, because the review's number did not
reproduce.** Over five repeats plus three cold loads with `refract.cbTray` absent
at boot, the before build's back came out CORRECT every time: 30,223 / 15.694
against the tray-on version, not the review's 0 / 0.000. The class does land
247 to 280ms after the canvas appears, as the review said, but on this instance
an unrelated relayout then re-read the configuration inside that window, because
the FRONT signature also settles late (`prefers-reduced-motion` and the
rating-system class) and any front change calls `setCardSize`. So the cache was
being repaired by luck, which is why the deterministic proof above is the
mid-session switch rather than a cold load.


---

## 2. N2: the two bands are stacked, not split

`grid/src/grid.ts`, `touchBands`.

### What was wrong

grid-fixes-5 gave the country link the whole strip row, which closed round 4's
N2 and is genuinely better. The cost was that the country band and the Scenes
band now overlap horizontally, and the overlap resolution SPLIT the vertical gap
between them: the cut went to the midpoint of the clear gap between the two
drawn boxes, each band kept its own side of it, and neither had 44 left. At 390
the country band came out 153.72 x **32.28** on every card and six of ten Scenes
bands 32.30 or 36.56. 6.11's floor is 44 on both axes.

The honest reading is that two bands cannot SHARE one row's worth of floor, so
they must not share a row. They can still be stacked: the card is 255.70px tall
at 390 and 2 x 44 is 88 of it.

### The fix

One cut, four conditions, and the window they leave says whether stacking is
possible at all:

```
loCut = max(upperDrawn.bottom, lowerDrawn.bottom - 44, 44)
hiCut = min(lowerDrawn.top,    upperDrawn.top + 44,    cardH - 44)
```

The cut must clear the upper drawn box and stay inside the lower one, so neither
band is ever clipped inside its own glyph; it must leave 44 above and 44 below
inside the card; and it must be low enough that the lower band still covers its
own glyph when that glyph is taller than the floor. Clamped to the gap's
midpoint where the window allows, which keeps the pair centred on the gap the
split used to share. The upper band becomes `[cut - 44, cut]` and the lower
`[cut, cut + 44]`, both exactly 44.

Where the window is empty - two drawn boxes closer to the card's edge than 2 x
44 allows - the old split runs instead, because a band that no longer covers its
glyph is worse than a short band. At 390 and 600 on this instance the window is
never empty; the branch is there so a narrower zoom step degrades rather than
lies. Above 768 `touchFloor()` is false and the function returns the plate's own
rects before reaching any of this, so 1440 cannot change by construction.

---

## N2 measured

`/performers?sortby=name&perPage=40` at 390 x 844 and 600 x 900, where
`12_mobile.css` turns the card row into a two-column grid and the floor applies,
and at 1440 x 1000 where it does not. The reading is every `.refract-grid-sub`
rect, a pairwise overlap test over every target on the page, and an
`elementFromPoint` walk at the centre of every in-viewport target.

| | before | after |
|---|---|---|
| 390, the country band, every card | 153.72 x **32.28** | 153.72 x **44.00** |
| 390, the ten Scenes bands | 41.27x44, 36.64x44, **30.09x32.30**, 34.88x36.56, **30.47x32.30**, **33.31x32.30**, 35.94x44, 34.88x44, 35.06x36.56, **33.17x32.30** | **all ten x 44.00** |
| 390, sub bands under 44 tall | **12 of 16** | **0 of 16** |
| 390, overlapping pairs over 46 targets | 0 | **0** |
| 390, `elementFromPoint` walk | 24 of 24 | **24 of 24** |
| 600, the country band | 258.72 x **32.28** | 258.72 x **44.00** |
| 600, the Scenes bands | 44, 44, **43.84** x 6, 44, 44 | **all twelve x 44.00** |
| 600, sub bands under 44 | **8 of 12** | **0 of 12** |
| 600, overlapping pairs over 36 targets, hit walk | 0, 14 of 14 | **0, 14 of 14** |
| 1440, every sub band | 255.81 x 13.09 and 36.20 to 42.59 tall | **identical, to the hundredth** |
| 1440, targets / overlaps / hit walk | 92 / 0 / 45 of 46 | **92 / 0 / 45 of 46** |
| uncaught errors, each width | 0 | **0** |

For scale, the surface being replaced, measured in the same runs: at 390 the
theme's own country link is **153.73 x 11.20** on a card Ascension badged and
**81.38 x 10.08** on one it did not, and its Scenes links run **30.22 x 21.06** to
**41.44 x 24.84**; at 600 the country link is 258.73 x 11.20 or 81.38 x 10.08 and
the Scenes links 51.73 to 63.48 wide by 36.22 to 41.94 tall. The canvas gives both
links 44 on both axes on every card at both widths.

N6 then changed the 1440 numbers on purpose, and towards the theme: the Scenes
band IS the drawn pill's box, so its height follows the corrected pill height.
36.20 becomes **36.23** against the DOM pill's 36.22, and the tallest 42.59
becomes **41.94** against the DOM's 41.94. Targets, overlaps and the hit walk are
unchanged at 92 / 0 / 45 of 46, and 390 and 600 are unchanged at 44.00
throughout, because the two bands there are the floor's and not the pill's.

1440 is unchanged by construction: above 768 `touchFloor()` is false and the
function returns the plate's own rects before any of this runs. The one hit-walk
miss at 1440 is the sub under the sticky pager, which round 5 already recorded.

### The 0.95px, and the diagnostic that found it

The first version of the stack reached 44 on only two of the six cards that draw
a country, and the reason was not visible from the bands alone. A canvas has no
box to query, so the grid now publishes `__refractGrid.touchRows`: per live card,
the plate's own drawn boxes beside the bands the floor made of them, card-local.
Read at 390:

| card | country drawn | Scenes drawn | stacked? |
|---|---|---|---|
| 201, 873, 5, 1360 | y 206.50, h 13.10 | y 227.09, h 19.17 | **no, by 0.95px** |
| 1127, 1129 | y 202.24, h 13.10 | y 222.83, h 23.43 | yes |

Card 201: the country box ends 219.60 into a 255.65px card, the gutter below is
7.00, so two 44s measured from 219.60 need 263.60 where the next card's top edge
is at 262.65. Exactly 0.95px short, on four of six cards.

The 0.95px is in the caption's own hit box. `plate.ts` draws the caption at one
line and reports its hit 1.3 lines tall, so 0.3 of a line at the bottom of that
box has nothing drawn in it; `badgeRow` already relies on the same fact, in
prose, to put the Ascension read-out on the caption's LINE rather than on its
target. Measuring the upper band's requirement against the ink line (216.58)
instead of the box bottom (219.60) leaves a 2.07px window and both bands get
their 44, with nothing clipped: the band covers 206.50 to 218.65 of a box that
runs to 219.60, and the missing 0.95px is inside the empty leading.

`COUNTRY_HIT_LEADING` is copied into `grid.ts` rather than exported from
`plate.ts`, and the comment says why: adding a module-level export there shifts
esbuild's identifier pool and rewrites twelve bytes of
`pages-front/dist/refract-front.js` with no behavioural change at all (measured:
one minified name, `uT` to `dT`), and this lane is not committing another lane's
dist for minifier noise during a release gate.

### The narrow card too

`/tags/52/performers` at 390, where the card is 156.10 wide rather than 171.10,
was the case I expected to miss. It does not: the ink-line measurement scales
with the card, so the country band reads **138.72 x 44.00** (from 138.72 x 32.28)
and every Scenes band 44.00, with 0 overlapping pairs over 59 targets. Nothing I
measured on this instance reaches the split fallback; it is kept so a narrower
card degrades rather than lies.

The `elementFromPoint` walk on that route reports 0 of 0 on both builds, because
the theme's own bottom dock covers every target that is in the viewport at 390
there. That is round 5's finding about the dock, not a change.

---

## 3. N3: the Ascension host rides the float

`grid/src/renderer.ts` and `grid/src/grid.ts`.

### What was wrong

`CardHandle.tick` bobs and scales a Legendary or Perfect card every frame, and
`hoverTargets` wrote the host's transform once, on hover. So the drawn card
floated and the DOM host - which is a stage for another plugin's PICTURE, not a
target - stood at the resting row with Ascension's rank on it.

### The fix

`applyTransform` is already the one function that owns the drawn card's
transform, so it now also records it: `drawnDy` and `drawnScale`, identity at
rest. In the tilt branch the recorded scale is the bob times the hover lift,
because the tilt's projection IS the whole transform and a tilted rectangle is
not a rectangle - the same approximation `hoverTargets` already makes, for the
same reason.

`GridController.followFloat` runs in the frame loop beside `tick` and writes ONE
property on ONE element per card:
`transform: translateY(<dy>px) scale(<s>)`. No `transform-origin`: the host's box
IS the card's box, so the element's own centre is the card's centre. The guard is
the identity transform, so a grid at rest with nothing hovered and nothing
floating writes nothing at all, and under reduced motion the tiers do not float
so the path never runs. The host came out of `hoverTargets`'s element list
entirely; only its `z-index` is still a hover question.

This is deliberately NOT extended to the hit layer. The ruling against following
the float was about four position and size properties per card per frame; a
single composited `transform` on the one element that carries a picture is a
different cost, and the targets stay where the ruling put them.

---

## N3 measured

`/performers?sortby=name&perPage=40` at 1440, Abella Danger (performer 5,
Legendary), the pointer parked off the grid so nothing is hovered. Ascension's
own badge box sampled every frame with `requestAnimationFrame`.

**Eight seconds, not 1.8.** `refractCardFloatLegendary` is a 7s cycle
(`03_cards.css`), so a 1.8s window lands wherever the phase puts it, including a
turning point where the card barely moves: the DOM card's own badge moved 0.36px
in the 1.8s I first sampled and 1.92px over a full cycle. The 1.8s the ruling
asks for is reported out of the first 1800ms of the same samples, and the full
cycle beside it, because the full cycle is the honest amplitude.

| | canvas, before | the theme's DOM card | canvas, after |
|---|---|---|---|
| samples in 8s | 2,879 | 373 | 2,881 |
| x range | **257.09 only** | 259.71 to 261.26 | **259.68 to 261.23** |
| y range | **903.55 only** | 901.03 to 902.95 | **901.08 to 903.00**, and **901.03 to 902.95** after N6 |
| w range | **24.41 only** | 25.02 to 25.38 | **25.02 to 25.38** |
| h range | **11.20 only** | 11.48 to 11.65 | **11.48 to 11.65** |
| travel over 8s, x / y / w / h | **0 / 0 / 0 / 0** | 1.55 / 1.92 / 0.36 / 0.17 | **1.55 / 1.92 / 0.36 / 0.17** |
| travel over the first 1.8s | **0 / 0 / 0 / 0** | 0.28 / 0.36 / 0.07 / 0.03 | **0.66 / 0.81 / 0.15 / 0.07** |
| host transforms written, of 20 hosts | **0** | n/a | **1** |
| badges on the page | 7 | 14 (40 DOM cards) | 7 |
| uncaught errors | 0 | 0 | **0** |

The canvas badge's range now matches the DOM card's to **0.03px in x and 0.05px
in y**, and its width and height ranges are identical to the hundredth. Its
travel over a full float cycle is identical to the DOM's on all four axes.
Re-measured on the final build, after N6 moved the row it rides by 0.02, the y
range is **exactly** the DOM's, 901.03 to 902.95.

Before, the read-out sat at one fixed point while the card it belongs to moved
around it: 2.62 to 4.17px away in x, 0.55 to 2.52px in y, and 0.61 to 0.97px
narrower, which is 2.4 to 4.0 per cent of its own size. The review caught one
instant of that and read 3.53px, 1.72px and 3.4 per cent, which is inside this
range.

**One transform per frame, on one element.** The run reports 20 card hosts and
exactly **1** carrying a transform, `translateY(-4.25049px) scale(1.02594)` on
the Legendary card. The other nineteen are at rest and write nothing.

**Reduced motion: the host stays put.** Under
`prefers-reduced-motion: reduce` seeded before the first script, the canvas badge
reads one point for 2,878 samples, travel 0 on every axis, and **0** host
transforms written, because the tiers do not float and `followFloat`'s guard is
the identity transform. The before build reads the same, which is the point.

---

## 4. N4: two stale sentences

**`grid/src/settings.ts`.** The comment above `knownGaps()` quoted four clauses
out of refract.js's "Performer list" row as the source of truth - the card's 3D
tilt and its glare, the back of the card, the Ascension rank, and the hover lists
behind a card's counts - and then explained, at length, which of them were closed.
All four are closed, the row in refract.js names none of them either, and the
quotation was the only place left on this surface still saying the canvas card is
missing them. Replaced with what is true: the list is empty on a host that
publishes `HoverPopover`, `TagLink` and `createPortal`, one conditional clause
remains for a host that does not, and the row and this file still have to be kept
in step by hand because this file cannot import it. No code changed.

**`docs/briefs/owned-pages/LEDGER.md`**, the hover-popover row. It said the
popovers are "absent on every canvas grid" and that "on `grid/` the hit-layer
elements carry no `title` at all, only `aria-label`". Both halves are wrong on
this surface now, and the row's own premise is inverted here as well: the tag
hover list is present on the canvas card and absent on the theme's shipped DOM
card, which hides the `.card-popovers` row. Rewritten to close the clause for the
performer grid, keep it open for the scene grid and the five entity grids, and
carry the counted numbers.

---

## 5. N5: `badgeRowFor` and `captionRowH` exported

Asked for by the overseer out of review5-front's N4: `pages-front` carries a
hand-copied `CHIN_GAP`, `captionRowH`, `resetCaptionRowH` and `badgeRowFor`,
says so in its own comment ("COPIED, NOT IMPORTED, and the copy is the smaller
wrong"), and the copy has drifted - the home row's Ascension badge measured 5.7
to 6.6px from the theme's on 3 of 10 cards.

`grid/src/grid.ts` now exports all four. `badgeRow` was a private method that
used no `this`, so its body moved to a module-level `export function
badgeRowFor(hits, cardW, cardH)` and the method delegates to it; the two call
sites read as they did. No behaviour change, and none measurable: the rebuilt
`grid/dist/refract-grid.js` differs from the previous phase only where the
renamed function lands, and `pages-front`, `grid-scenes` and `grid-entities`
rebuild byte-identical because none of them imports `grid/src/grid.ts` and the
new exports are shaken out. Consuming them is a front-ship lane's change, not
this one's.

---

## 6. N6: the stat strip's height follows the theme's rule

`grid/src/plate.ts` and `grid/src/back.ts`. Asked for by the overseer out of the
front-ship lane's measurement of the home rows' Ascension residue, which is not
the copied constants: the caption line rides the stat strip's height, and the
theme draws two strip heights where the canvas drew one.

### What the theme's rule actually is

`16_playing_card.css` gives `.stash-perf-stats > *`
`padding: calc(0.4rem * s) calc(0.7rem * s) calc(0.45rem * s)`,
`row-gap: calc(0.16rem * s)`, `border: 2px solid`, and two rows of
`line-height: 1` text at `calc(0.6rem * s)` and `calc(1.1rem * s)`. The padding
and the type scale with `--pc-badge-scale`; **the 2px border does not.** So the
pill is a constant 4px plus `2.71rem * scale`, which is 41.94 at scale 1 and
36.25 at 0.85. Its `min-height: calc(2.1rem * s)` is 29.4 at scale 1 and never
binds, so it is not in the sum.

`PILL_H = 42.6` multiplied by the scale was one measurement of that, taken on a
card whose strip had stepped down to 0.85 -- which is the common case, so it
looked right. 42.6 x 0.85 = 36.21 against the real 36.22, and 42.6 x 1 = 42.60
against the real 41.94.

### Measured on the DOM card, /performers at 1440, root font 14px

The fit ladder lands on both steps on this page, which is what makes it the
right place to measure. Twenty cards, two shapes, and the relationship between
the strip element and its pills is a constant 5.89 at both:

| DOM shape | cards | `--pc-badge-scale` | pill | strip | strip top |
|---|---|---|---|---|---|
| the 42.11 strip | 1691, 1310, 201, 1127, 873, 5, 1129, 1360, 1040, 1188, 1414, 39, 346, 997, 1090 | **0.85** | 36.22 | **42.11** | 357.28 |
| the 47.83 strip | 1309, 1334, 1524, 1297, 1273 | **1** | 41.94 | **47.83** | 351.56 |

So the front-ship lane's two heights are not "pills that wrap or a taller mark":
they are the two steps of the badge ladder, and 47.83 - 42.11 = 5.72 is
37.94 x 0.15.

### Three more faults the same measurement found

Measuring the strip properly made three neighbouring errors visible, all in the
arithmetic that places the Ascension read-out, and all on the two card shapes
that are NOT the common one.

**The chin's column gap is 3.50, not 2.80.** The DOM card's caption row runs
342.58 to 353.78 and the strip element's top is at 357.28, on every card at both
ladder steps. `CHIN_GAP = 2.8` was 0.2rem, read out of `13_plugins.css` beside
the rule that removes a dead read-out rather than off the chin itself.

**The row above a strip is a gap above the STRIP, not above its PILLS.** The
strip element's top is `STRIP_RULE_H` (5.89) above its pills' top, and
`badgeRowFor` measured from the pills. Measured at 1440 on a card with a strip
and no country: the row landed at 349.16 against the DOM card's 342.58, **6.58
low**, far enough to put the read-out on the strip itself.

**A chin with nothing in it gives the read-out the strip's own place.** The chin
is an absolutely positioned flex column pinned to the card's bottom, so its one
child's bottom lands where the strip's would, `STRIP_BOTTOM` (9.39) above the
card's bottom. Measured on the sparse performer (775: no image, no rating, no
scenes, no country) at 1440: the DOM chin puts an 11.20 read-out at **388.19**
and this put it at **383.62**, 4.57 high, which is the front-ship lane's 4.63 on
its own surface.

`STRIP_INSET_X`, `STRIP_BOTTOM` and `STRIP_RULE_H` are exported from `plate.ts`
and imported by `grid.ts` rather than copied, so the two files cannot disagree
about where the strip is (6.1). `back.ts` now imports `pillHeight` as well; it
had derived the same rule independently and had recorded, correctly, that the
front's constant was 0.66 out at scale 1 and that the front was not its lane to
move.

### N6 measured, /performers at 1440, the three card shapes

| | before | the theme's DOM card | after |
|---|---|---|---|
| **shape 1**, a 42.11 strip (scale 0.85, 15 of 20 cards) | | | |
| pill height | 36.21 | 36.22 | **36.25** |
| strip top, card-local | 357.31 | 357.28 | **357.27** |
| the read-out's row, badged card | 342.61 | 342.58 | **342.56** |
| **shape 2**, a 47.83 strip (scale 1) | | | |
| pill height | **42.60** | 41.94 | **41.94** |
| strip top, card-local | **350.92** | 351.56 | **351.58** |
| the read-out's row, card with a strip and no country | **349.16** | 342.58 | **342.56** |
| **shape 3**, no strip at all (performer 775) | | | |
| the read-out's row | **383.62** | 388.19 | **388.20** |
| **a scale-1 card with no country** | | | |
| the read-out's row | 343.47 | 336.86 | **336.88** |

Every one of the three shapes is now within **0.02px**, against 0.64 on the
strip top at scale 1, 6.58 on the row above a strip, and 4.57 on a chin with
nothing in it. Zero uncaught errors on every run.


### `cfg.ascension` removed

`readCardConfig` answered `!!document.querySelector('.hon-battle-rank-badge')`:
is there a DOM performer card on this page carrying an Ascension badge. The
query asks the document for the very thing this grid removes, so on a canvas
list it read false whatever the truth was, and nothing has read it since
Ascension started drawing into the DOM host. Confirmed read nowhere in `grid/`,
`pages-front/`, `grid-scenes/`, `grid-entities/` or `pages/` before removal. The
comment that replaces the field says why, because "kept for a reader who wants
the document's answer" is the wrong reason to keep a field a bake hashes.

### Two things N6 did NOT close, both measured

**The fit ladder disagrees on 3 of 20 cards.** On 1309, 1297 and 1273 the canvas
steps the strip down to 0.85 where the DOM card keeps it at 1, so their strip top
and their read-out's row sit **5.70px** lower than the theme's. The cause is the
pill WIDTH, not the height: the formula matches the stylesheet term for term
(`max(label, icon + gap + value) + 0.7rem x 2 x scale + 4`), and what differs is
a 2D canvas `measureText` against the browser's own text layout, over four pills
against an available width of 255.81. None of the three is badged on this page,
so no read-out is actually misplaced by it here; it is the mechanism behind a
5 to 6px residue wherever one is. A text-measurement parity pass, not a
constant.

**The drawn caption's ink is 0.57 to 1.13px high, and the theme has two answers.**
The DOM card's caption row is **11.20** tall on a badged card and **10.08** on an
unbadged one, sharing a bottom edge, so the caption TEXT inside it sits at 343.14
with a badge and 343.70 without. The canvas draws it at 342.57 either way, with
`COUNTRY_BOTTOM_GAP` encoding the badged row. That is the front-ship lane's 1.13.

It is deliberately left alone. The plate cannot know whether Ascension will badge
a given card (the plugin decides by a whole-library rank), and the one constant
serves two purposes: the hit box it produces is also what `badgeRowFor` reads as
the row, which after this change lands the BADGE within 0.02px on a badged card.
Moving the constant to suit the ink would move the badge off the row it now
matches. Separating them - keep the row, drop the ink by 0.84 so it is within
0.29px of both DOM shapes - is a one-line change and a ruling about which of the
two the drawn caption should follow, which belongs with whoever owns the drawn
caption next.

A third, recorded rather than fixed: `LABEL_MID` and `VALUE_MID` are single
measurements taken at scale 0.85 and multiplied, which has the same
non-linearity the pill height had. Derived from the box they would be 11.80 and
25.94 at scale 1 against the constants' 12.14 and 26.26, so the eyebrow and the
value sit **0.34 and 0.32 low** inside a scale-1 pill and are exact at 0.85.
`back.ts` already computes its own from the box for this reason.

---

## The gate, and what did not regress

Run on the final build (`grid/dist/refract-grid.js` md5 `d75b93bb` with `
`
stripped), through the same dev plugin, with the same prescripts.

### The scroll, re-proved

Ten cycles at each width on `/performers?perPage=250`, each assigning
`scrollTop = scrollHeight`, waiting 800ms, assigning 0, waiting 800ms, then
reading the virtualiser's live count, every hit-layer kind, whether every visible
grid cell answers `elementFromPoint` with a hit-layer element, the document node
count and the running uncaught error count. This is review5-grid's own step file,
copied unchanged.

| route | width | scrollHeight | cycles | live / hits / checks / flips / hosts | cells covered | nodes | uncaught |
|---|---|---|---|---|---|---|---|
| `/performers?perPage=250` | 1440 | 21,196 | 10 | **20 / 20 / 20 / 20 / 20 every cycle** | **15 of 15 every cycle** | 916 at the bottom, 919 at the top, every cycle | **0** |
| `/performers?perPage=250` | 390 | 33,120 | 10 | **10 / 10 / 10 / 10 / 10 every cycle** | **6 of 6 every cycle** | 742 at the bottom, 712 at the top, every cycle | **0** |

Review5-grid read 916 at rest at 1440 and this reads 919, which is three nodes
of another plugin's and not this lane's: the same run reports 919 at rest before
the first cycle. The one `console.error` per load is Apollo complaining that the
write guard swallowed its request, which round 5 recorded.

`shots/scroll-10-cycles-390.png` is the viewport after the tenth cycle at 390:
**mean luminance 90.21** over the whole 390 x 844 frame, where a blank page reads
the page ground at about 20, with two columns of drawn cards, their thumbnails,
tier frames, name banners, stat strips and country captions.

### The tilt's corners

Five real pointer positions on card 1 at 1440, the drawn card's four projected
corners and its glare read on both builds through review5-grid's own reader.

| pointer | canvas tilt active | glare parts | drawn rect at that position | renders |
|---|---|---|---|---|
| (60,200) | yes | 2 | 289.18 x 429.52 | 238 |
| (240,200) | yes | 2 | 288.94 x 429.09 | 564 |
| (143,331), the card's centre | yes | 2 | **284.57 x 425.82** | 895 |
| (60,480) | yes | 2 | 288.54 x 429.57 | 1,225 |
| (240,480) | yes | 2 | 288.45 x 429.27 | 1,554 |
| off the grid | the tilt resets, still one card claimed | 2 | 288.32 x 430.18 | 1,956 |

At the card's centre the perspective contributes almost nothing and the drawn
rect is 284.57 x 425.82 against the flat `scale3d(1.04)` of 284.12 x 425.15; the
theme's own card at the same position computes `matrix3d` with `1.03996` and
`1.03998` on its two scale terms and a glare at opacity 0.0836. Zero uncaught
errors across all six positions.

**What I did NOT reproduce, and why.** Review5-grid compared the four projected
corners against the theme's to 0.07px using `pre-rv5-read.js`'s DOM-side corner
walk, which derives the untransformed origin from an `offsetParent` chain. In
this rig that walk returned `null` for every corner's y, so the corner-for-corner
figure is round 5's and not re-measured here. The argument that it still holds is
structural rather than pixel: `grid/src/tilt.ts` is **byte-identical** to
a03a680, as are `tiers.ts`, `layout.ts`, `hosts.ts`, `component.ts`, `index.ts`,
`flags.ts`, `pluginApi.ts` and `style.css`, and the only change this lane made
near the tilt is two assignments inside `applyTransform`'s existing tilt branch
that record numbers it already computed and hands to `tilt.setBase` unchanged.

### Everything else

| check | result |
|---|---|
| `tsc --noEmit` in `grid/`, `pages-front/`, `grid-scenes/`, `grid-entities/` | clean after every change |
| `node --check refract.js` | 0 |
| `bash tools/lint/run.sh refract.js` | 0 |
| `grid/dist/refract-grid.css` | byte-identical to a03a680, `a7cab937` |
| `grid-scenes/dist`, `grid-entities/dist` | byte-identical to a03a680, all four files |
| `pages-front/dist/refract-front.js` | rebuilt and committed with N6, because it bakes `plate.ts` |
| `pages-front/dist/refract-front.css` | byte-identical |
| the hit layer's `title` attributes | **20**, all "Flip card"; the host layer carries Ascension's **7**, matching the DOM card's 7 |
| em dashes, emoji, Claude attribution in anything this lane wrote | 0, checked by script over the diff and the log |

### No writes escaped

Every run carried `pre-guard.js`. After the last run `{ configuration { ui } }`
holds **52** `refract` keys, the same count round 5 read, with no `own*Page` key,
no `webgl*` key and no key this lane invented, at the top level or under
`refract`. The user's own values are intact to the character:
`refract.cbTray` still `0`, `refract.cbStyle` still `dossier`,
`refract.pcPills` still `rating,age,o,scenes`, `refract.pcCountryMode` still
`name`, `refract.accent` still `purple`, `refract.liteMode` and
`refract.lightMode` still `0`, `refract.flourish` still `extravagant`,
`refract.perfCardStyle` still `refract`, `refract.pcHideBack` still `0`,
`refract.pcHideScore` still `1`, `refract.cbPills` still
`rating,height,career,scenes`, `refract.cbRating` still `pill`,
`refract.cbFoot` still `scenes,o,measure,height,weight,career`, `refract.cbSrc`
still `scene`, `refract.cbTrayPhotos` still `1`, `refract.cbTrayRows` still `2`. Card-style seeds
were locked on `Storage.prototype` with every write of them swallowed, so the
tray runs read the user's own `refract.cbTray = "0"` and nothing reached
localStorage or the server. The one `setItem` this lane performs deliberately is
the mid-session tray switch, into the probe's own throwaway profile, with its
server mirror swallowed by the guard.


---

---

## What is still open

- **The badge ladder's step disagrees with the theme's on 3 of 20 cards** at 1440
  on `/performers`, which puts their strip top and their read-out's row 5.70px
  below the theme's. The pill-width formula matches the stylesheet term for term;
  what differs is a 2D canvas `measureText` against the browser's own text layout.
  A parity pass on the text measurement, not a constant. Logged in the ledger.
- **The drawn country caption's ink is 0.57 to 1.13px above the theme's**, and the
  theme has two answers for it depending on whether Ascension badged the card. The
  one-line change and the ruling it needs are in section 6.
- **`LABEL_MID` and `VALUE_MID`** are single measurements taken at badge scale
  0.85 and multiplied, the same non-linearity the pill height had: 0.34 and 0.32
  low inside a scale-1 pill, exact at 0.85. Logged in the ledger.
- **`pages-front` still carries its own copies** of `badgeRowFor`, `captionRowH`,
  `resetCaptionRowH` and `CHIN_GAP`, which now differ from this lane's in the
  chin gap and in both fallback branches. All four are exported from
  `grid/src/grid.ts`; importing them is a front lane's change, and until it
  happens the home rows keep the 6.58 and 4.57 residues this lane measured on
  `/performers`.
- **The hit layer still does not follow a floating tier**, by ruling. Only the
  host does now, and the ledger row is narrowed rather than closed.

## What needs the overseer

- **A ruling on the drawn caption's ink**, which of the theme's two caption rows
  the canvas should match, or the 0.29px compromise. Section 6.
- **`pages-front` importing the four exports**, which is the front-ship lane's
  change and closes the home rows' Ascension residue properly.
- Nothing else. `refract.js`, `css/`, the theme's deploy directory, `entity-pages`
  and `main` were not touched, and the switch help in `refract.js` already names
  no gaps.

## What this lane got wrong on the way, recorded so nobody repeats it

- **Dropping a texture cache on a configuration change took out textures live
  sprites were holding.** The flipped card went to mean luminance 15.53 and the
  console carried `Cannot read properties of null (reading 'alphaMode')`. A
  configuration change makes a BAKE stale, not every cache: the tier frame and
  the sash read no back preference at all.
- **Two probe runs on one port produce plausible nonsense.** A wait condition
  that used `pgrep -f "PROBE_LANE=..."` never matched, so a second batch started
  while the first was live and every "after" number from that window was
  contaminated. Those runs were discarded and the whole set re-measured on one
  build. Wait on a file the batch writes, not on a process name; and bash buffers
  a redirected `echo`, so a batch log is not a progress indicator.
- **`git checkout <commit> -- <path>` stages what it restores.** Replaying the
  lane's edits phase by phase left two files staged at the branch point, and the
  commit that followed silently reverted them. Caught by comparing every file in
  the commit against the measured snapshot by hash, which is the check worth
  keeping.

---

## The dev plugin is gone

`C:\Users\ethork\.stash\plugins\refract-zzzzz-gridship-dev\` was removed after the
last run and `mutation { reloadPlugins }` ran, so Stash is back to the theme's own
copy of this bundle. The theme's deploy directory was never written to, and
nothing this lane built is deployed: the overseer takes
`grid/dist/refract-grid.js` and `pages-front/dist/refract-front.js` from
`bd68ecc`.
