# scenegrid-ship: the release gate's three build items on the WebGL scene grid

`docs/briefs/review5-scenegrid/REVIEW.md` passed the switch on everything except
one inventory item and two parity items. This lane closes all three:

| finding | what it was | commit |
|---|---|---|
| **N1** | the scene card's hover scrubber is not drawn, and a click on the strip opens the scene at 0:00 | `dc5bd47` |
| **N3** | under `prefers-reduced-motion` the canvas keeps the tier halo the theme's own card drops | `dc5bd47` |
| **N4** | the performer avatar's `scale(1.18)` hover pop is drawn on neither half of the card | `dc5bd47` |

The three landed in one commit because two of them share the same twenty lines
of `renderer.ts`: N1 splits the baked plate into sub-frames and N3 changes what
the tier frame in that same bake draws, and a split that staged one without the
other would not have built. Which hunk belongs to which finding is in the three
sections below.

`docs/briefs/review5-scenegrid/REVIEW.md`'s **N2** is a `refract.js` string and
this lane may not touch that file. It is for the overseer, and N1 being closed
is the branch its first sentence asked for: see "For the overseer" at the end.

---

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database, read only. Every run carried `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js` and `pre-clear.js`, this lane's `pre-mine-wins.js`, and a seed
  only where a table says so. **The primary runs carry no seed**, which is the
  stranger's first load now that the switch defaults on; the `-off` seed is the
  1.24 DOM grid for comparison.
- **One dev plugin, `refract-zzzzzz-sgship-dev`**, carrying
  `refract-scenegrid.js` and nothing else. Its id sorts after `refract` and
  after both other lane dev plugins on this box (`refract-zz-perfinv-dev`,
  `refract-zzzzz-gridship-dev`), so Stash loads it first and its
  `patch.instead` wins. No CSS dev plugin, because `grid-scenes/src/style.css`
  is not touched by any of these fixes: the scrubber's cursor is written inline
  (it is a property of where the pointer is inside the rect, which no selector
  can see) and the avatar's pop is written inline with `important`, which is
  what `hosts.ts` requires of anything that has to outrank its own
  neutralising.
- `pre-mine-wins.js` keeps the `SceneCardGrid` registration whose
  `patch.instead` call stack names this lane's dev plugin and drops the rest.
  Every canvas run printed
  `{"dropped":1,"kept":1,"sources":["refract-zzzzzz-sgship-dev KEPT","unknown dropped"]}`.
- `swap.sh old|new` puts either build behind that one door, so before and after
  go through the same plugin. `old` is `grid-scenes/dist` exactly as committed
  at `9be2c89`, verified byte-identical to the DEPLOYED copy with `\r` stripped
  from both sides (`e39e5d045717`), which is the build the review measured.
- Probe port 9256, `PROBE_LANE=scenegrid-ship`, a private copy of `probe.js`
  and `stamped.sh` with 9223 changed to 9256 and nothing else.
- The theme's deploy directory was never written. Every run printed the same
  fingerprint, `17f0074e7687`.
- **Bare `/scenes` lands on the user's saved filter, which sorts RANDOM**, so
  every comparison pins `?perPage=40&sortby=date&sortdir=asc`, as the review's
  did. Card 0 is scene 202 (Diamond, and the one card in the set with a
  watched-progress bar), card 1 is scene 419, card 2 is scene 885.

### One instrument this lane had to write, and why

`pre-rm-early.js` makes `matchMedia('(prefers-reduced-motion: reduce)')` answer
true from the first script onward. `PROBE_MEDIA` alone cannot: the probe applies
`Emulation.setEmulatedMedia` after the page has settled, so CSS answers the
feature but every piece of JS that read the query at BOOT has already read the
wrong answer and never reads it again. `refract.js`'s `initCardTilts` is one of
those: it returns early under the feature (`refract.js:11960`) but it runs once
at boot, so a CDP-only run still has the theme's 3D hover tilt bound to every
DOM card.

That matters for N1 specifically, because **Stash's scrubber divides by a
RENDERED box** (below), and a rendered box under a perspective tilt is not the
box the canvas's own targets have. Measured on the DOM card at 1440 with the
tilt live, the `.hover-scrubber-indicator`'s rendered width varies from 283.54
to 284.54 with the pointer's position and its 4px height renders 4.31 to 4.53,
which is the perspective divide. With `pre-rm-early.js` the same box reads a
flat 282.03 at every position, which is the plain 1.04 hover scale and nothing
else. So the tilt-free condition is where the scrubber's own arithmetic is
measurable, and the tilt-live condition is reported beside it with the residual
attributed.

It writes nothing. It is always paired with
`PROBE_MEDIA="prefers-reduced-motion:reduce"` so CSS and JS agree.

---

## N1. The hover scrubber, drawn

### What was missing

On the 1.24 DOM card the bottom 20px of a scene card is
`PreviewScrubber` + `HoverScrubber`: a VTT sprite frame over the whole picture,
a timestamp at the right, an accent marker along the bottom edge that rises into
view, a `col-resize` cursor, the chin faded out of the way, and a click that
opens the scene at that moment. `08_misc_mid.css` gives all of it sixty lines of
the theme's own treatment (the 20px hit area at 2246, the accent marker, and the
minimal-mode block at 4155 that lays the strip over the watched-progress bar and
fades the chin). On the canvas card none of it existed.

### What the code does now

`grid-scenes/src/preview.ts` carries the scrubber, **copied from
`pages-front/src/preview.ts` rather than imported**, because that bundle is
another lane's and the two may not reach across; the file says so at the top of
the block and names `docs/briefs/front-inventory/BUILD_LOG.md` as where the
numbers were first measured. The parts:

- the VTT is fetched on the first hover of a strip and not before, which is when
  Stash fetches it, and parsed by `parseVtt` (Stash's `getSpriteInfo`: every cue
  whose payload is `<file>#xywh=x,y,w,h`);
- the tile is drawn into the SAME card-sized canvas and texture the video frame
  already uses, so a scrub costs no second upload path;
- the marker is the one piece that is its own object, a `Graphics` clipped by
  hand to the card's rounded inner box, because `.hover-scrubber` is
  `overflow: hidden` inside a `.video-section` the theme rounds;
- the layer is re-parented between two depths, and `renderer.ts` splits the
  baked plate at the chin's own top edge (and again at the progress bar's, when
  the scene has one) into sub-frames of ONE source, so the frame covers the
  pills, the avatars and the studio logo as the DOM's does while the chin and
  the bar stay above it.

Two facts about Stash's own arithmetic had to be reproduced rather than
tidied, and both are in the source with their measurements:

1. **The index divides by the RENDERED width.** `getActiveIndex` takes
   `offsetX`, which is in the element's own untransformed coordinates, and
   divides it by `e.currentTarget.getBoundingClientRect().width`, which is the
   box after every transform on it. On a card scaled 1.04 under the pointer the
   two are different numbers, so the index is compressed by the hover scale and
   the last four per cent of a scene cannot be reached by scrubbing: measured on
   the DOM card, the pointer at 94 per cent of the strip names tile 71 of 81 and
   the marker reads 88.889 per cent. Dividing by the layout width would have
   been the tidier arithmetic and a different answer from the card beside it.
2. **The tile's scale fits the RENDERED box too.** `scaleToFit` takes
   `imageParent.getBoundingClientRect()` and the result is applied as layout
   pixels. Measured on the DOM card at 1440: the parent's layout box is
   271.19 by 157.53 and the style Stash puts on the tile is **291.258 by
   163.833**, which is 160 by 90 times **1.8204**, and 1.8204 is
   `max(282.03/160, 163.83/90)` off the rendered box. Fitting to the layout box
   gives 1.7503, four per cent small. That one factor was worth **13.2 mean
   channel levels** over the picture: the whole-card difference against the DOM
   fell from 18.70 / 12.74 / 23.53 to 7.55 / 4.83 / 7.15 on the three cards when
   it went in.

### The marker, the timestamp and the index, seven pointer positions

`/scenes?perPage=40&sortby=date&sortdir=asc`, 1440, dark, card 0, the strip
warmed first, the pointer then moved along it. Both builds at the SAME seven
viewport positions, both tilt-free (`pre-rm-early.js` +
`PROBE_MEDIA="prefers-reduced-motion:reduce"`), so `offsetX` maps identically on
the two and the scrubber is the only variable. The DOM's `offsetX` is read off
its own `.hover-scrubber-area` through a `mousemove` listener; the canvas's is
`preview.lastX` minus the 1px rim.

| pointer x | DOM `offsetX` | canvas `offsetX` | DOM marker | canvas marker | DOM timestamp | canvas `start` |
|---|---|---|---|---|---|---|
| 35 | 22 | 21.56 | **8.64198%** | **8.642%** | **6:55** | 415 s = 6:55 |
| 61 | 47 | 46.56 | **17.284%** | **17.284%** | **14:59** | 899.166 s = 14:59 |
| 86 | 71 | 70.60 | **25.9259%** | **25.9259%** | **23:03** | 1383.333 s = 23:03 |
| 120 | 103 | 103.29 | **37.037%** | **37.037%** | **33:25** | 2005 s = 33:25 |
| 169 | 150 | 150.41 | **54.321%** | **54.321%** | **49:34** | 2974.166 s = 49:34 |
| 223 | 202 | 202.33 | **71.6049%** | **71.6049%** | **1:05:42** | 3942.5 s = 1:05:42 |
| 274 | 251 | 251.37 | **88.8889%** | **88.8889%** | **1:21:50** | 4910 s = 1:21:50 |

Seven of seven, to the fifth digit of the marker fraction and to the second of
the timestamp. The divisor both builds used reads **282.03** on the DOM and
**282.04** on the canvas. Chrome rounds `offsetX` to an integer, which is the
whole of the difference in the two `offsetX` columns.

The same table on cards 1 and 2 and at 390, three positions each, the same
conditions:

| card | width | 25 per cent | 56 per cent | 94 per cent | click on the strip |
|---|---|---|---|---|---|
| 0, scene 202 | 1440 | 25.926% / 23:03 both | 54.321% / 49:34 both | 88.889% / 1:21:50 both | `...&continue=true&t=2974.166` both |
| 1, scene 419 | 1440 | 25.926% / 3:02 both | 54.321% / 6:31 both | 88.889% / 10:46 both | `...&continue=true&t=391.691` both |
| 2, scene 885 | 1440 | 25.926% / 3:04 both | 54.321% / 6:35 both | 88.889% / 10:53 both | `...&continue=true&t=395.995` both |
| 0, scene 202 | 390 | 25.926% / 23:03 both | 54.321% / 49:34 both | 88.889% / 1:21:50 both | `...&continue=true&t=2974.166` both |
| 1, scene 419 | 390 | 25.926% / 3:02 both | 54.321% / 6:31 both | 88.889% / 10:46 both | `...&continue=true&t=391.691` both |

The divisor at 390 is **175.87** on the DOM and **175.86** on the canvas.

### With the tilt live, which is the default

The same seven positions with no `pre-rm-early.js`, so the theme's 3D tilt is
bound to the DOM card: **five of the seven agree and two are one tile out**
(at `offsetX` 150 the DOM names 42 and the canvas 43; at 250 the DOM names 70
and the canvas 71). The cause is measurable and is not the scrubber: the tilt
distorts the DOM's own hit box, whose rendered width runs 283.54 to 284.54 with
the pointer's position, while the canvas's targets take the plain 1.04 scale and
read a flat 282.04. That is the ledger's existing row, "a floating tier's bob
and the tilt are not followed by the hit layer"; matching it here would mean
projecting the hit rects, which is that row's fix and not this one's. A user
sees a marker and a timestamp one tile out of 81, which is 69 seconds on a
94-minute scene.

### The third condition, which pins the divisor

In **lite** mode nothing scales: `15_lite.css` gives `.scene-card:hover` a
`transform: none !important` and the canvas follows it. So the rendered width
and the layout width are the same number and the divisor claim can be checked
against a condition where the two readings cannot be confused. Card 0, lite, at
the same viewport positions:

| pointer x | DOM `offsetX` / divisor | DOM marker / timestamp | canvas marker / `start` |
|---|---|---|---|
| 86 | 68 / **271.19** | 25.9259% / 23:03 | **25.9259%** / 1383.333 = 23:03 |
| 169 | 151 / **271.19** | 56.7901% / 51:52 | **56.7901%** / 3112.5 = 51:52 |
| 274 | 256 / **271.19** | 95.0617% / 1:27:36 | **95.0617%** / 5256.666 = 1:27:36 |

Three of three, the divisor is the layout width on both, and the click gives
`t=3112.5` on both. The index is NOT compressed here, on either build, which is
what makes the compression in the scaled case Stash's arithmetic rather than a
transcription error.

### The rise, the chin, the cursor and the depth

| | the theme | this build |
|---|---|---|
| the indicator at rest | `bottom: -20px`, nothing of the marker on the card | `rise: 0`, nothing drawn, no bar object at all |
| hovered | `bottom: 0px` | `rise: 1` |
| the travel | 20px over `0.2s ease-in-out` | 20px over 200ms, symmetric smoothstep, within 0.01 of `cubic-bezier(0.42,0,0.58,1)` across the unit interval |
| the marker's drawn pixels, 94 per cent | accent at **cols 10..253, rows 165..169, 1205 pixels** | accent at **cols 9..253, rows 165..169, 1207 pixels** |
| the chin | `.card-section` `opacity: 1` to **0**, `transition: 0.18s` | `chin: 1` to **0.001**, 180ms |
| the cursor on the strip | `col-resize` | `col-resize` |
| the cursor off the strip | the card's own | `''`, the card's own |
| the watched-progress bar | `opacity: 1` through the whole scrub, box unchanged at `[12.61, 304.63, 282.03, 4.16]` | drawn through the whole scrub: it is its own sub-frame and is not faded |

The marker's left end starts at column 9 or 10 rather than column 1 on both
builds, which is the card's rounded corner clipping it; the two differ by one
column out of 244 and by 2 accent pixels out of about 1,206.

**The rise's clock.** Sampled through the transition, the canvas reads
`rise` 0.061 at 34ms, 0.636 at 122ms, 0.997 at 197ms and 1 thereafter, which is
the smoothstep to within 0.015 of its own clock. The DOM's `bottom` reads
-13.703px, then -0.359px, then 0 at 219ms, 326ms and 409ms after the same move,
because its rise begins only after React's throttled (50ms) re-render has put an
`activeIndex` on the component. So **the canvas's marker starts rising sooner
than the DOM's and both take 200ms**; the endpoints and the curve are the same
and the lead is Stash's throttle.

### What the frame covers, in pixels

Mid-scrub at 94 per cent, the DOM card against the canvas card, band by band,
mean channel levels, cards 0 / 1 / 2:

| band | DOM against canvas | the canvas mid-scrub against the canvas AT REST |
|---|---|---|
| the picture, rows 20..110 | **1.91 / 2.26 / 4.69** | 78.2 |
| the performer avatars | **2.53 / 2.82 / 3.01** | 82.5 |
| the count pills | **6.57 / 3.21 / 7.83** | 73.8 |
| the studio logo | **3.32 / 3.79 / 6.10** | 69.6 |
| the timestamp | **6.16 / 2.63 / 7.46** | 78.2 |
| the chin and its title | **2.95 / 2.44 / 6.90** | 91.5 |
| whole card, including the gutter | **7.52 / 4.83 / 7.15** | |

The right-hand column is the point: every one of those bands changes by 70 to 91
levels on the canvas when the scrub starts, and then agrees with the DOM to
within 2 to 8. So the frame really is covering the avatars, the pills, the
studio logo and the chin, the way the DOM's last-child sprite frame covers them,
rather than being drawn under them.

The residual is the bundle's own existing picture convention plus the card's
drop shadow in the gutter, which the canvas does not paint outside its box: at
390 the interior reads **4.03** and the gutter and the two vertical edges read
34.75, 39.04 and 29.03, which is why the 390 whole-clip number is 11.60 on a
187 by 118 crop. The marker band reads 14.3 to 14.9 on every card, which is the
half-pixel row offset of the canvas surface against the page that
`grid-fixes-4` already recorded on the rim: measured at rest on card 0, the
DOM's progress bar occupies rows 163..166 of the clip and the canvas's 162..164.

`shots/scrubber.png` is the DOM card beside the canvas card at 94 per cent;
`shots/scrubber-390.png` is the same pair at 390.

### A scene with no sprites, and a scene with no preview file

`PreviewScrubber` returns null when `spriteInfo` is null, which is a vtt that
answers not-ok, and Stash renders the strip with its 81-sprite default until the
fetch resolves. This build asks the same questions in the same order. Measured
on scene 196103, whose `paths.vtt` resolves but whose file answers **404** (and
whose preview answers 404 too):

| | the DOM card | the canvas card |
|---|---|---|
| `.hover-scrubber` after the first hover | **absent** | `scrubIndex null`, `tiles 0`, `sheet false`, no bar |
| a click on the bottom 20px | `/scenes/196103?qsort=random_11&qfp=1&continue=true` | the same, **no `t`** |

And the other way round: a scene with a working vtt but no preview file keeps
its strip, because they are different files. `enter()` used to return before
`pending` was set when the preview was missing, which would have cost the strip
too; it now sets the card pending either way and only the video is skipped.

### A click anywhere else on the card

| | the DOM card | the canvas card |
|---|---|---|
| the card body | `/scenes/202?qsort=date&qsortd=asc&qfp=1&continue=true` | the same |
| the strip, 56 per cent, cold page | `...&continue=true&t=2974.166` | `...&continue=true&t=2974.166` |
| the strip, 56 per cent, warm | the same | the same |

`t` goes through `queue.makeLink` with the rest of the options rather than being
appended by hand, so its position in the query string is Stash's own: after
`continue`. The anchor's `href` is left alone, as the DOM card's is, so a middle
click and copy-link-address give the list's plain link on both builds. Stash's
`onScrubberClick` reads the pointer AGAIN at click time rather than trusting what
the last move stored, and this does the same on `pointerdown`; on a cold page
that is the difference between the 81-sprite default the first move computed
against and the real sheet.

---

## N3. The tier halo under reduced motion

`03_cards.css:1606` strips the tier animations under the media feature, and
because the whole halo and the white keyline live inside the breathe keyframes,
the rule below it hands the card back `border-color: var(--glass-border)`, the
rim every other card has. The canvas was keeping the halo at full strength and
the keyline with it. `grid-fixes-4` closed the same divergence on the performer
grid (`8f90b30`) and this is its other half, written the same way:

- no glow texture is baked at all under the mode (so a tiered card has no halo
  sprite, rather than a frozen one);
- `bakeTierFrame` takes a `still` flag and draws the resting rim,
  `rgba(255,255,255,0.12)` at 1px, in place of the tier's inner bleed and
  keyline. The light value is `rgba(var(--accent-rgb),0.18)`, which this bake
  never has to draw because light mode falls back to the DOM grid; it is in the
  comment so the next reader does not have to find it;
- the `reduced ? 0.85` branch in `tick()` is gone, because a glow sprite
  existing now means the animation is allowed. Freezing it at 0.85 is what the
  canvas used to do, and it was matching the theme's own reduced-motion block
  from before `polish-3` fixed it;
- the tier sash stays. It is a `.rating-banner`, not an animation, and the
  theme's block only takes its animation away. The float was already skipped.

**Measured** on `/scenes?perPage=40&sortby=date&sortdir=asc` at 1440, dark, the
pointer parked in the gutter, six screenshots 330ms apart. Card 0 is scene 202,
Diamond. The eleven gutter rows below its bottom edge, mean grey per row, the
maximum over the six frames:

| build | mode | the eleven rows |
|---|---|---|
| the theme's DOM card | no media feature | 247 231 192 145 136 126 118 110 104 96 115 |
| the theme's DOM card | reduced motion | **14 15 15 14 15 14 15 14 15 14** 51 |
| the canvas, before | reduced motion | 204 179 134 123 117 109 103 96 92 86 54 |
| the canvas, after | reduced motion | **18 18 18 17 18 17 18 17 18 17** 48 |
| the canvas, before | no media feature | 217 190 142 131 124 116 109 102 97 91 54 |
| the canvas, after | no media feature | 218 193 144 132 125 117 110 103 98 92 54 |

And the 8px column gap to the right of card 0, where that card's halo is the
only thing that can paint and no other card's edge intrudes:

| build | mode | the same eleven rows of the gap |
|---|---|---|
| DOM | reduced motion | 16 16 16 16 17 17 18 17 18 17 18 |
| canvas before | reduced motion | **65 63 60 57 56 54 52 50 49 47 46** |
| canvas after | reduced motion | **18 18 18 17 18 18 18 17 18 17 18** |
| DOM | no media feature | 68 66 63 60 59 56 55 52 51 49 47 |
| canvas after | no media feature | 58 55 53 51 50 48 47 45 44 42 42 |

Over the card and its halo band, the DOM against the canvas: **30.28 before,
11.71 after**. The review measured the before at 30.05 in its own window.

The 3-level floor (17 to 18 where the DOM reads 14 to 15) is not the halo and is
not new: on the UNTIERED card beside it the canvas reads 18/17 under the mode
and 21/20 without it, against the DOM's 15/14 and 18/17, the same 3 levels in
both modes. That is the canvas surface's own ground against the page behind it.

**Nothing moves.** Two settled frames of the same build under the mode are
pixel-identical, **0.00** mean difference over the whole clip, before and after.

**Default motion is untouched.** The gutter rows above differ between before and
after by 1 to 3 levels, which is the breathe phase a single frame catches: the
card-and-halo band against the DOM reads 21.91 before and 22.04 after.
`glowCount()` reports **6 glow textures at default motion and 0 under the
feature**, where before it reported 6 in both.

`shots/reduced-motion-tier.png` is the DOM card, the canvas before and the
canvas after, side by side under the feature: a bright cyan keyline and halo
against a plain hairline rim.

---

## N4. The performer avatar's hover pop

`.stash-performer-link:hover` is `transform: scale(1.18) translateY(-2px)` with
`z-index: 20` (`08_misc_mid.css:3864), and `hosts.ts` neutralises it the moment
the theme's class goes on the canvas card's anchor, because a hit rect that grew
while the drawn circle did not is the bug `scenegrid-fixes-4` exists to have
closed. `scenegrid-hosts` recorded that as handed on rather than decided, which
is why it is a numbered finding.

Both halves are now written together, in `grid.ts` beside each other: the
renderer pops the drawn circle and the anchor takes the same declaration inline
with `important`, which is the one thing in the cascade the neutralising cannot
outrank, being itself. CSS applies the functions right to left about the
element's own centre, so the circle grows 1.18 about its centre and that centre
rises by `1.18 * 2px`. The avatars moved into a container of their own so the
hovered one can be raised over the circles it overlaps without moving above the
overlay or the checkbox.

**Measured** on card 0 at 1440, dark, the preview blocked so the pixels are
comparable, the card hovered and settled, then the pointer moved onto the first
circle. The DOM's element is `.stash-performer-link` and its `img`, which have
the same box:

| | the DOM card | the canvas, before | the canvas, after |
|---|---|---|---|
| parked off the card | 26.42, 249.56, **26 x 26** | 26.39, 249.55, 26 x 26 | 26.39, 249.55, **26 x 26** |
| the card hovered | 21.33, 250.47, **27.04 x 27.04** | 21.30, 250.45, 27.04 x 27.04 | 21.30, 250.45, **27.04 x 27.04** |
| the circle hovered | 18.90, 245.58, **31.91 x 31.91** | **21.30, 250.45, 27.04 x 27.04** | **18.87, 245.57, 31.91 x 31.91** |
| back on the card body | 21.33, 250.47, 27.04 x 27.04 | 21.30, 250.45, 27.04 x 27.04 | 21.30, 250.45, 27.04 x 27.04 |
| `z-index` while hovered | **20** | `auto` | **20** |

The DRAWN circle, which is the other half, is reported in the card's own
coordinates by `__refractSceneGrid.faceBoxes(0)`: **9.40, 102.45, 26 x 26** at
rest and **7.06, 97.75, 30.68 x 30.68** hovered. The card carries its own 1.04
from a rendered origin of 11.54, 143.92, so that box lands on the viewport at
**18.88, 245.58, 31.91 x 31.91**, which is the DOM's 18.90, 245.58,
31.91 x 31.91 to within **0.02px**.

With the tilt live, which is the review's own condition, the DOM's box is
perspective-distorted and reads **17.00, 245.30, 32.92 x 32.48** where the
canvas's reads 18.87, 245.57, 31.91 x 31.91. The review's numbers were 17.06,
245.34, 32.88 x 32.46 against 21.30, 250.45, 27.04 x 27.04, so the size gap of
5.9px has become 1.0px and the remainder is the tilt not projecting the targets,
which is the ledger row named under N1.

In pixels over the first circle's own box: the difference against the DOM at the
same moment falls from **30.07 to 24.73**, and the change the pointer causes on
arriving at the circle goes from **14.40 to 26.14** against the DOM's **38.06**.

`shots/avatar-pop.png` is the DOM, the before and the after at that moment.

### What is left of N4, with its number

The DOM's rule pair also warms the ring: `.stash-performer-link:hover
.stash-performer-avatar` takes `border-color` to the full accent and the
box-shadow from `0 0 10px rgba(accent,.22)` to `0 0 16px rgba(accent,.45)`. That
is the 12 levels between the canvas's 26.14 and the DOM's 38.06 above, and it is
NOT drawn. It was left out deliberately rather than approximated: the resting
ring and its halo are baked INTO the avatar texture (`bakeAvatar` draws a 10px
0.22 shadow and a 1px 0.45 stroke), so an overlay would ADD a second halo where
the DOM REPLACES the first, and the honest fix is a second bake of the hovered
face or a parameterised one. It is a ledger row, named here with its
measurement, and it is not what the review asked for.

---

## The proofs that had to keep passing, on the final build

### Ten consecutive hovers on ten cards, a real move to the gutter between each

All ten: the preview's `src` is that card's own scene, `index` tracks the card,
a sprite is attached, and there are **0 `<video>` elements** throughout. MAD
from each card's own rest cover **8.23 to 70.08**, largest consecutive-frame MAD
**6.28 to 61.96**, `held` 1 to 2 across the whole run, `badSources` 0. The
review read 8.79 to 71.83 and 7.26 to 59.68.

### The black lead-in

26 samples per card over the first 1.6 s, four cards:

| card | samples | lowest sample | its own preview-blocked hovered cover | |
|---|---|---|---|---|
| 0 | 26 | 105.2 | 105.5 | 100% |
| 1 | 26 | 103.4 | 104.1 | 99% |
| 2 | 26 | 128.5 | 129.2 | 100% |
| 3 | 26 | 123.4 | 124.4 | 99% |

A black lead-in frame reads 0 to 0.5 on this library, so no card was ever
allowed to show one.

### The hover union

`hoveredCards [0]`, `checksDrawn [0]` and `preview.index 0 / attached true` at
the card body, the checkbox, the O pill, a performer circle, Advanced Rating's
favourite button and the tag pill; `oPillsHovered` reads `[0]` only on the O
pill; the tag pill's portal opens with its 10 chips and the card keeps its
hover; back in the gutter everything returns to empty. One swallowed write in
the run, stash-tv's own `ConfigurePlugin`. 0 errors.

### A preview file that is not there costs one card

Eleven hovers on `sortby=random_11`: cards 3 (196103) and 10 (198395) refuse,
`badSources` rises 0 to 1 to 2, and the other nine all draw and move, **6.82 to
70.81** between samples 420ms apart. The two refused hold their cover with
**0.00** change across three samples.

### Tab cycles with all three grid switches on, two full cycles

| tab | route | scene-grid hits | which canvas | nodes | cycle 2 | errors |
|---|---|---|---|---|---|---|
| Scenes | `/performers/5/scenes` | **40** | scene grid | 1455 | identical | 0 |
| Galleries | `/performers/5/galleries` | 0 | entity grid | 920 | identical | 0 |
| Images | `/performers/5/images` | 0 | entity grid | 1079 | identical | 0 |
| Groups | `/performers/5/groups` | 0 | none | 864 | identical | 0 |
| Appears With | `/performers/5/appearswith` | 0 | performer grid | 1520 | identical | 0 |

Exactly one canvas on every tab and never two, `#root` keeps the same four
children, and cycle 2 lands on cycle 1's numbers node for node. The old build
run through the same actions reads 1458 / 923 / 1523, so the three-node
difference is this build's and the nine-node difference from the review's own
table (1449 / 914 / 1514) is not: the OLD build reads the review's numbers plus
nine in this session too.

---

## Nothing at rest changed

The plate is split into two or three sprites now, which is a change to how every
card at rest is composed, so this is the measurement that had to be right.

Alternating the two builds through the same dev plugin, the pointer parked in
the gutter, whole viewport:

| | at 1440 | at 390 |
|---|---|---|
| the old build against the new | **0.085** | **0.034** |
| the SAME build against itself 700ms later | **0.396** | **0.029** |
| pixels differing by more than 2, old against new | 8,912 of 1,440,000 | 251 of 329,160 |
| pixels differing by more than 2, one build against itself | 41,170 of 1,440,000 | 41 of 329,160 |

The old-against-new difference is smaller than the breathe phase a single frame
catches, at both widths. Element counts are identical: 40 hits, 40 checkboxes,
40 tag badges, 41 performer anchors, 0 `<video>`, 1,048 nodes, 0 horizontal
overflow, the same card geometry and the same six glow textures.

### The sub-pixel trap this measurement caught

The first cut placed the chin sub-frame at the geometry's own `chinTop` and sized
it `chinEnd / R2 - chinTop`. The bake is at 2x, so a cut rounded to a source row
does not land on `chinTop`: at 390 the chin's 29.5 source-derived pixels were
drawn into 29.58, a **0.08px stretch**, and two otherwise identical frames of
the card at rest differed by **0.44** where two frames of one build differ by
0.03. Nothing was visibly wrong and the claim "nothing at rest changed" was
false. The pieces now sit on the single sprite's own linear map, `y = r * h / sh`
with the boundaries at integer source rows, which is exact by construction; the
numbers above are after that.

### Cold load and relayout, `perPage=250`

| | old | new |
|---|---|---|
| cold at 1440: hits / checks / tags / perf anchors | 45 / 45 / 45 / 46 | 45 / 45 / 45 / 46 |
| nodes, `<video>`, horizontal overflow | 1,108 / 0 / 0 | 1,108 / 0 / 0 |
| canvas CSS box and backing store | 1494 x 1120, 1494 x 1120 | 1494 x 1120, 1494 x 1120 |
| covers drawn, glow textures | 45 / 6 | 45 / 6 |
| the style-recalc-x30 probe | 447.4ms | 410.1ms |
| after `PROBE_RESIZE="390x844,1600x1000"`: cols, card | 5, 305.20 x 177.55 | 5, 305.20 x 177.55 |
| nodes, overflow, recalc after the walk | 1,048 / 0 / 372.8ms | 1,048 / 0 / 411.2ms |

The recalc probe's two readings straddle each other in both directions, which is
its own noise on this machine; nothing in the change is on a style path.

Zero uncaught errors and zero unhandled rejections in every run in this log
except the ones that opened a scene, which end with the same two
`stashUserscriptLibrary7dJx1qPFork` errors on BOTH builds
(`data.data.findScene.performers is not iterable`), as the review recorded.

---

## What the code cost

| file | what changed |
|---|---|
| `grid-scenes/src/preview.ts` | the scrubber: the sheet cache and the vtt parse, the index, the tile draw and the timestamp, the marker bar, the rise and the chin fade, the two depths, and the state a probe reads. `enter()` now makes a card pending whether or not its video can play |
| `grid-scenes/src/renderer.ts` | the plate split into top, chin and foot sub-frames of one source; `placePreview`, `insertScrubBar`, `setScrubDepth`, `setChinAlpha`; the avatar group, `setFaceHover` and `faceBox`; N3's `still` flag through `bakeAll` and `bakeTierFrame`; `paths.vtt` on `CardSubject` |
| `grid-scenes/src/grid.ts` | `pointermove` and `pointerleave` on the hit rect, the inline cursor, the re-read on `pointerdown`, the scrub start on the click, the avatar pop on the anchor, two diagnostics |
| `grid-scenes/src/plate.ts` | `rem` and `PROGRESS_H` exported, `hasProgressBar` added. Nothing it draws changed |
| `grid-scenes/src/component.ts`, `index.ts` | `start` threaded through `navigate` and `makeLink`, so `t=` is placed by `queue.makeLink` where Stash places it |
| `grid-scenes/src/style.css` | untouched |

One rect read per `pointermove` on one element was added, which is what Stash's
own `getActiveIndex` does on every throttled move of its own, and it happens
only while a pointer is on a card.

---

## For the overseer

1. **The Scene list row's help text.** The review's N2 is that "Same cards,
   same toolbar, same filters" was carrying N1. N1 is closed, so the sentence
   now stands on its own; `knownGaps()` is still an empty list and the console
   still prints no `not drawn:` line, which is correct. No change is needed and
   none was made: `refract.js` is the overseer's file.
2. **Two ledger rows can be updated.** "The canvas grids ship as PREVIEWS in
   1.25.0" is stale, as the review said. "The scene list has no hover scrubber
   while the home page's canvas scene cards do" is closed by this lane.
3. **Two rows this lane adds, both with numbers above.** The performer avatar's
   ring does not warm on hover on the canvas card (the 12 mean channel levels
   between the canvas's 26.14 and the DOM's 38.06); and the theme's 3D tilt
   distorts the DOM card's own hit boxes while the canvas's targets take a plain
   scale, which is now measurable as a one-tile scrubber disagreement at two of
   seven pointer positions as well as the avatar's 1.0px size gap. The second is
   the existing "the tilt is not followed by the hit layer" row, and the
   scrubber gives it a user-visible consequence it did not have before.
4. **A note for the next lane on this rig.** `PROBE_MEDIA` does not reach JS
   that read `matchMedia` at boot, which includes `refract.js`'s
   `initCardTilts`. A reduced-motion run that only sets the media feature is
   measuring a DOM card that still has the theme's 3D tilt bound to it. This
   lane's `pre-rm-early.js` is the cure and belongs in the shared prescripts if
   another lane needs it.
5. **And a second one, from a wrong answer this lane caught.** A `PROBE_ACTIONS`
   file names its screenshot paths INSIDE itself, so two runs of the same
   actions file under different conditions overwrite each other's shots while
   both print perfectly good numbers. Running this lane's DOM comparison once
   under reduced motion and once in lite left the lite picture in the
   reduced-motion file, and the next pixel comparison read **54.79** where the
   truth was 7.52. The tell was not in any number: it was that the two cards in
   the side-by-side showed different timestamps. Screenshot paths want the
   condition in the name, and a side-by-side is worth looking at before
   believing a MAD.

## The base, and the merge

This branch is off `entity-pages` at `9be2c89`. The branch moved to `99cf8a1`
while this lane ran (performer-inventory, scene-ship, front-ship and a template
line), and `git diff --name-only 9be2c89 entity-pages -- grid-scenes/ grid/src/`
is **empty**, so nothing this bundle owns or imports changed underneath it and
`grid-scenes/dist` needs no rebuild after a merge. The whole footprint of this
lane against its base is `grid-scenes/src`, `grid-scenes/dist` and this
directory; `grid-scenes/src/layout.ts`, `refract.js`, `css/` and `grid/src` were
not touched.

## The commits

| commit | what |
|---|---|
| `dc5bd47` | N1's hover scrubber, N3's reduced-motion tier edge, N4's avatar pop, and `grid-scenes/dist` rebuilt |
| `695f9fe` | the log and its four screenshots |
| `HEAD` | two notes for the next lane on this rig |
