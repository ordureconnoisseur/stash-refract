# grid-back-2 build log

The OTHER back. `grid-back` baked the dossier and left the gallery look
undrawn, so a library with no `Category: N` tags and a reader who chose the
gallery card style both got a canvas card with no flip tab where the DOM card
has one. This lane bakes the gallery face from the same data the DOM gallery
back shows, chooses between the two anatomies by refract.js's own rule, and
closes the last of the four clauses `knownGaps()` used to print.

Branch `grid-back-2`, worktree `C:\Users\ethork\Projects\stash-refract-gridback2`,
based on `entity-pages` at 124a3d3 and merged with `entity-pages` twice: at
`a8e5c7e` for the shared tilt and the entity grids, and again at `5ee653c` for
polish-final's ruling that an unset switch is on. Files: `grid/src/back.ts`
(the gallery face), `grid/src/plate.ts` (five things exported, no drawn pixel
changed), `grid/src/renderer.ts` (the chooser, the sash and the turn's claim on
the tilt), `grid/src/settings.ts` (`knownGaps()` and `gridEnabled()`) and
`grid/vite.config.ts` (the build target). Nothing outside `grid/` and this
folder is edited; `pages-front/dist` is rebuilt because it imports
`grid/src/plate`.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only: every run carried the write guard. It swallowed one
  operation per run on the switch-default runs, which is refract.js mirroring
  a preference it believed had changed, and nothing anywhere else: a back is a
  read. The server UI config was checked after the last run and holds no key
  this lane touched.
- The theme's deploy directory was never touched, and neither was
  `refract.js`, `css/`, `main` or `entity-pages`.
- **One dev plugin, `refract-zzzz-gridback2-dev`**, carrying
  `refract-grid.js` and `refract-grid.css`. Its id sorts after every other
  lane's and after `refract`, and Stash loads plugins in descending id order,
  so it loads first and its `patch.instead` on `PerformerCardGrid` is the one
  kept. Its manifest is named after the id it declares
  (`refract-zzzz-gridback2-dev.yml`), not after the folder, because a
  `refract.yml` inside it would declare a second plugin called `refract`,
  collide with the theme and be dropped silently. The CSS is byte-identical
  between the two builds compared below (`a7cab937` with `\r` stripped on
  both sides), so load order cannot affect a measurement here.
- Every grid run carried `pre-first-wins.js`, which keeps the FIRST
  registration of `PerformerCardGrid` and drops the rest and reports the
  count.
- `swap.sh old|new` puts either build behind that same dev plugin, so before
  and after are measured through one door.
- **WHICH "BEFORE".** `old` is `a8e5c7e:grid/dist/refract-grid.js`, md5
  `a6aedec1` with `\r` stripped: `entity-pages`'s own build at the commit this
  branch merges, and unchanged by the second merge because `entity-pages`
  touched no file under `grid/` between `a8e5c7e` and `5ee653c`. `new` is this
  branch's `grid/dist/refract-grid.js`. A rebuild
  of this branch's source reproduces its committed `dist` byte for byte, so the
  toolchain is deterministic and "before" is a hash rather than a branch name.
- Probe port 9242, `PROBE_LANE=grid-back-2`, a private copy of `probe.js` and
  `stamped.sh` with the port changed and nothing else. Every run carried, in
  order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js`,
  `pre-first-wins.js`, exactly ONE locked grid seed (`pre-grid-on.js` /
  `pre-grid-off.js`) and exactly one locked card-style seed.
- **The card-style seeds are locked, not written.** The user's own
  `refract.cbStyle` is `dossier` and their `refract.cbTray` is `0`. Each seed
  replaces `Storage.prototype.getItem` for its own keys and SWALLOWS every
  `setItem`/`removeItem` of them, so the page reads the value the run needs
  and nothing reaches localStorage or the server. Verified after the last run:
  `{ configuration { ui } }` holds no `own*Page`, no `webgl*` and no
  `gridback*` key at the top level or under `refract`, and the user's own
  values are intact (`cbStyle` `dossier`, `cbTray` `0`, `cbFoot`
  `scenes,o,measure,height,weight,career`, `cbSrc` `scene`, `cbPills`
  `rating,height,career,scenes`, `cbRating` `pill`, `accent` `purple`,
  `flourish` `extravagant`, `liteMode` and `lightMode` `0`).
- Clicks, hovers, scrolls and key presses are real CDP input events.

## Which back this is, and who chooses

The theme ships two back anatomies and `grid-back` baked only the dossier. A
card whose effective look was the gallery reported no back at all:
`drawsBack()` answered false, no flip tab was drawn and no target was laid,
which is the state `refract-pc-hide-back` puts every card in. So a reader
whose library has no category ratings, or who chose the gallery look, got a
canvas card with no flip tab where the DOM card has one.

**The chooser is refract.js's, line for line.** `refractBuildPerformerBack`
is

```js
if (backStylePref() === "dossier" && refractLibraryHasCategories()) {
    return refractBuildDossierBack(card, pid);
}
return refractBuildGalleryBack(card, pid);
```

and `effectiveBackStyle` in `back.ts` is

```ts
return b.style === 'dossier' && libraryHasCategories() ? 'dossier' : 'gallery'
```

with the same stored key (`refract.cbStyle`, anything but `gallery` or
`dossier` reading as `dossier`), the same one-shot category query

```
findTags(filter: { per_page: 1 }, tag_filter: { name: { value: ":\s*[0-5]$",
  modifier: MATCHES_REGEX } }) { tags { id name } }
```

asked once per page life, the same regex re-applied to the returned name (so a
library whose first colon tag is "Ratio: 4:3" does not answer yes), and the
same optimistic default: yes until proven otherwise, with the `false` answer
arriving as a callback. What that callback DOES changed here. It used to
decide whether there was a back at all, so a "no" took the tab and the face
away; now it decides which ANATOMY, so a "no" re-bakes the face as the gallery
and the card keeps the control the DOM card has. The re-bake asks
`effectiveBackStyle` again, which is where the settled answer lives.

**And `drawsBack()` is now `!hideBack`.** The DOM's own rule is that
`injectPerformerCardFlip` appends a tab to every `.performer-card` in
playing-card mode that has a performer link, whatever the back style, and
`refract-pc-hide-back` hides it in CSS. So the canvas draws a tab on every
card that has one on the DOM card and on no card that does not, which is the
proof in the Gates and the Tab sections below.

## The gallery face, item for item

The DOM's `refractBuildGalleryBack` emits seven things, in this order, and the
bake draws the same seven:

| the DOM's element | what the canvas draws |
|---|---|
| `.refract-mb-img` | the picture, `cover`, over `#15151a`, anchored where the front's `<img>` is anchored, through the SAME resolver the dossier uses (`refract.cbSrc`, default the top scene, the `custom_fields.refract_back` override beating it) |
| `.refract-mb-scrim-top` / `-bot` | two linear scrims, not a blur, so type reads on any photograph and lite mode loses nothing |
| the name banner, a CLONE of the front's | `plate.ts`'s own `drawName`, not a copy of it: on the DOM card the back's banner is literally the front's element cloned into `.refract-card-back`, inheriting the identical rule, so the two faces cannot be drawn by two functions here either |
| the tier sash, a CLONE of the front's | the renderer keeps the SASHED frame overlay while a gallery back is showing, rather than swapping to the sashless one the dossier wants, because on this surface the frame and the sash are one texture |
| `.refract-mb-tray` (head: "Top rated" + count; grid of cells) | the tray, its head, its title, its library count, and its cells with their scrim, their `PH`/rating tag and their rounded border; 3 cells at one row, 6 at two, photos interleaved when `cbTrayPhotos` is on |
| `.refract-mb-edge > i` | the edge meter: a 3px fill along the bottom edge, `rating10 * 10` per cent of the face's width, which is refract.js's own arithmetic off `plate.ts`'s new `ratingValue10` rather than a second quantiser reading the printed string back |
| `.stash-perf-stats.refract-mb-stats` | the stat strip, from `plate.ts`'s own pill, with the back's own slot list (`refract.cbPills`) and the back's own three-step ladder (1, 0.85, 0.7, dropping trailing pills rather than shrinking past 0.7) |

Two units, and they are not interchangeable: the tray, the scrims, the edge
meter and the strip's placement are `cqw` against `.refract-mirror-back`'s own
inline size, which is the card less its 1px border, so they follow the zoom
slider; the banner and the pills are `rem` times the badge ladder, because
they are the front's components and the front sizes them that way.

**The strip's own stylesheet asks for `gap: 2.6cqw` and loses.** Measured on
the live back, the gap between two of its pills is 5.60px at scale 1 and 3.92
at 0.7, which is the front's `0.4rem` times the badge scale in both cases: the
more specific front rule wins. So the two strips are one component and one
gap, which is `plate.ts`'s `pillGap`, and the measurement is why rather than
the source.

**What the face does NOT report: hits.** The tray's cells are SPANs on the DOM
card, not anchors, so a flipped gallery card has exactly one target, its flip
tab. The dossier's three media stills ARE anchors and do come in as real
links; a flipped gallery card reporting `backlinks: 0` is the right answer for
this face, not a missing one.

### What `plate.ts` gave up, and what it did not

Five things were exported so that one component is drawn by one function:
`ratingValue10` (the body of `ratingDisplay` before it printed), `careerLabel`,
`IconKind` with `PILL_ICON` and `Pill`, `drawName` (its parameter narrowed to
the three fields it always read), and `pillWidth` with `pillGap` (the body of
`drawPills`'s own closure, moved out and named). Nothing about the front's
drawing changes, and the front comparison below is the proof rather than the
claim.

## 1. The gallery face. `c8f6567`

### Measured, `/performers?c=(name EQUALS Elle Brooke)` at 1440 dark

Windows are the DOM's own rects in card-local coordinates, so both builds are
read inside the same boxes. Ink is the share of the box over luminance 150;
tint is mean `B - G`; MAE is the mean absolute luminance difference over the
window. The DOM is read at DEFAULT motion and the canvas under
`prefers-reduced-motion: reduce`, for the reason `grid-back` recorded: with the
tilt on the page a canvas card the pointer has left is still slightly tilted
and glared two seconds later, and a parity shot then reads the back through a
1px offset and a sweep of extra light. The bake is the same texture in either
mode.

| region | mean DOM | mean canvas | delta | ink DOM | ink canvas | MAE |
|---|---|---|---|---|---|---|
| whole back | 124.42 | **123.55** | -0.87 | 36.92% | 36.35% | 6.98 |
| picture, bare | 167.63 | **167.81** | +0.18 | 73.35% | 73.46% | 3.73 |
| name banner | 90.32 | **84.39** | -5.93 | 13.40% | 11.90% | 9.47 |
| name text | 111.89 | **107.34** | -4.55 | 25.68% | 24.65% | 10.73 |
| gender glyph | 116.37 | **115.77** | -0.60 | 6.93% | 4.43% | 6.33 |
| top scrim | 107.71 | **106.54** | -1.17 | 27.10% | 26.48% | 5.60 |
| tray | 103.04 | **102.19** | -0.86 | 25.34% | 24.04% | 7.99 |
| tray head | 69.00 | **66.87** | -2.13 | 7.66% | 5.25% | 8.62 |
| tray title | 83.87 | **80.31** | -3.57 | 13.52% | 8.66% | 12.68 |
| tray count | 79.38 | **74.28** | -5.10 | 15.00% | 12.50% | 19.47 |
| cell 1 | 134.87 | **133.69** | -1.18 | 39.00% | 38.63% | 10.46 |
| cell 3 | 108.37 | **107.10** | -1.27 | 18.03% | 17.07% | 8.41 |
| cell 5 | 156.13 | **154.68** | -1.45 | 60.71% | 59.02% | 10.03 |
| bottom scrim | 106.33 | **105.70** | -0.63 | 20.23% | 18.93% | 6.48 |
| stat strip | 139.32 | **139.50** | +0.18 | 25.60% | 27.56% | 12.27 |
| pill rating | 148.36 | **149.03** | +0.67 | 37.47% | 38.44% | 20.04 |
| pill height | 143.12 | **144.08** | +0.96 | 31.55% | 32.69% | 15.31 |
| pill career | 147.66 | **148.43** | +0.77 | 35.09% | 36.67% | 12.50 |
| pill scenes | 143.94 | **144.69** | +0.76 | 33.93% | 34.62% | 12.96 |

Nineteen windows, every one within 5.94 luminance levels and sixteen within
3.6; the whole back within 0.87 and the picture within 0.18. The tinted
regions match to 0.4 of a level of `B - G` everywhere except the gender glyph
(+24.78 against +26.54, on a 1.18rem magenta glyph drawn with no filter,
which is the dossier's own rule for the same reason: a filter loses the glyph
under the holo overlay). Screenshot: `shots/pair-1440.png`, DOM left, canvas
right, at 2x.

**Where the numbers differ, and why.** The name banner runs 5.93 levels dim
and its text 4.55. The banner is `drawName`, the front's own function, and the
front comparison below is bit-identical, so the difference is not in the
drawing: it is the same downsample the whole grid carries. The plate is baked
at 2x and the probe runs at device pixel ratio 1, so the GPU halves it, and
the DOM's text-shadow stack under a 1.05rem name survives that better than a
baked copy of it does. The tray count (-5.10, MAE 19.47) is 7.84px uppercase
type in a 29px box and carries the same thing at the same size as the
dossier's footer labels did.

### At 390 x 844, dark

The card is 171.09 x 255.64, the strip drops to its 0.7 step, and the last two
pill slots are dropped rather than shrunk further.

| region | mean DOM | mean canvas | delta | ink DOM | ink canvas | MAE |
|---|---|---|---|---|---|---|
| whole back | 133.44 | **132.41** | -1.03 | 41.58% | 40.64% | 10.16 |
| picture, bare | 171.99 | **171.11** | -0.88 | 76.21% | 75.62% | 5.60 |
| name banner | 127.97 | **126.84** | -1.13 | 29.54% | 28.87% | 15.33 |
| name text | 168.70 | **170.76** | +2.06 | 53.87% | 53.87% | 22.14 |
| tray | 107.54 | **106.07** | -1.47 | 25.92% | 22.73% | 13.81 |
| tray head | 73.47 | **68.18** | -5.29 | 7.19% | 2.65% | 11.89 |
| cell 1 | 136.15 | **135.01** | -1.14 | 39.58% | 37.86% | 20.45 |
| cell 6 | 126.06 | **125.28** | -0.78 | 31.57% | 29.13% | 16.71 |
| stat strip | 131.52 | **130.47** | -1.05 | 23.66% | 23.75% | 8.87 |
| pill rating | 153.60 | **153.07** | -0.52 | 40.42% | 41.18% | 11.80 |
| pill height | 147.23 | **146.42** | -0.81 | 33.73% | 33.53% | 12.35 |
| **dropped zone** | 83.21 | **82.35** | -0.85 | **0.00%** | **0.00%** | 2.90 |

Twelve windows, every one within 5.29 and eleven within 2.1. The "dropped
zone" is where a third pill would sit if the strip had shrunk instead of
dropping: both builds draw nothing there, to 0.00 per cent ink and 2.90 MAE,
so the two ladders agree about what to drop as well as about what to draw.
Screenshot: `shots/pair-390.png`.

**These numbers are reproducible across both merges.** All 31 windows above
were taken on the pre-merge build, again on the merged es2022 build with
`entity-pages` at `a8e5c7e` in it, and the nineteen at 1440 a third time on the
final build with `5ee653c` and the switch default in it. Every row reproduces
to the hundredth of a level. The rig is deterministic and neither merge moved
a pixel of this face.

### Light mode, lite mode and reduced transparency

The grid does not run in light mode at all: `unsupportedReason` returns
"light mode" and the page falls back to Stash's own DOM cards, which is where
the theme draws its own back. So in light mode both faces are the DOM's and
parity is exact by construction rather than by measurement, and 10.3's warning
that light mode cannot honestly be measured by toggling the body class from a
probe does not arise. Nothing in this lane touches `unsupportedReason`.

Lite mode loses nothing on this face by design: the gallery back has no blur
anywhere, only two scrims and a picture, which is the reason refract.js gives
for the scrims in the first place. Under `prefers-reduced-motion` the turn
becomes a swap (measured below) and the tier animations do not run, on both
builds. The face carries no `backdrop-filter` to strip for
`prefers-reduced-transparency`.

### The face's other states, DOM against canvas

Five more seeds, each locked the same way, each read in the same generic bands
because the layouts differ: the whole face inside its corners, the banner
strip, a middle band, a lower band and the bottom edge. All at 1440, DOM at
default motion, canvas under reduced motion, on `Elle Brooke` unless noted.

| case | what the seed sets | region | mean DOM | mean canvas | delta | MAE |
|---|---|---|---|---|---|---|
| **Mirror** | `cbTray: 0`, the tray off | face | 134.07 | **133.66** | -0.41 | 4.45 |
| | | banner strip | 92.32 | 86.91 | -5.41 | 8.98 |
| | | middle band | 162.23 | **162.43** | +0.20 | 4.27 |
| | | lower band | 114.86 | **115.14** | +0.28 | 2.75 |
| **Edge meter** | `cbRating: edge`, `cbSrc: portrait`, `cbTrayRows: 1` | face | 120.48 | **119.98** | -0.50 | 5.40 |
| | | banner strip | 99.87 | 95.03 | -4.84 | 8.63 |
| | | middle band | 128.91 | **129.22** | +0.31 | 3.34 |
| | | lower band | 110.66 | **110.48** | -0.18 | 6.19 |
| **Sparse** | `1cunningkitten`: no tier, no rating, no measurements | face | 92.78 | **92.30** | -0.48 | 5.42 |
| | | banner strip | 93.36 | 89.04 | -4.32 | 9.12 |
| | | middle band | 99.77 | **99.46** | -0.31 | 2.63 |
| | | lower band | 107.80 | **107.74** | -0.06 | 8.84 |
| **No categories** | `cbStyle: dossier` + the category query answering empty | face | 134.07 | **133.66** | -0.41 | 4.45 |
| | | banner strip | 92.32 | 86.91 | -5.41 | 8.98 |
| | | middle band | 162.23 | **162.43** | +0.20 | 4.27 |
| | | lower band | 114.86 | **115.14** | +0.28 | 2.75 |
| **Gates** | `mbHideName`, `mbHideTier`, `mbHideStats` all on | face | 116.77 | **116.29** | -0.48 | 4.46 |
| | | **banner strip** | **32.09** | **31.99** | **-0.10** | **0.80** |
| | | middle band | 153.44 | **153.23** | -0.21 | 4.32 |
| | | lower band | 108.51 | **108.21** | -0.31 | 7.80 |

Every face window within 0.50 and every middle and lower band within 0.31. The
banner strip is the one that reads consistently low, by 4.3 to 5.4, which is
the downsampled name band again and is 5.93 on the main table for the same
reason. The Gates row is the proof that the element switches are read the same
way on both faces: with the name hidden the banner strip is 32.09 against
31.99 with **0.00 per cent ink on both builds** and an MAE of 0.80, so both
draw nothing there rather than one drawing a dimmer something.

**The No categories case is the chooser's own proof.** The seed leaves
`refract.cbStyle` on its default `dossier` and stubs only the one category
query, over BOTH doors (refract.js asks through XHR and the grid bundle
through fetch), so refract.js's rule falls through to the gallery on both
sides. Both builds turn over to a gallery face, and the numbers are the Mirror
case's to the hundredth, because the user's own stored `cbTray` is `0` and
that is the same configuration.

Screenshots: `shots/pair-mirror.png`, `shots/pair-edge.png`, `shots/pair-ck.png`,
`shots/pair-nocats.png`, `shots/pair-gates.png`, DOM left, canvas right.

The bottom-edge window is the one that consistently reads low, by 4 to 7
levels in every case. Row by row it is the rim offset below plus a bottom
scrim that reaches its floor a little faster: at 1440 the DOM's last eleven
rows run 99.71 down to 55.83 and the canvas's 94.75 down to 45.18, then the
canvas's own 1px inner rim lands on row 407 (70.21 against 54.48) where the
DOM's is a row lower. Ten levels over 2.7 per cent of the face, recorded
rather than chased: the same window on the front carries the same offset.

### The halo, and why no window reaches outside the card

The parity shots show the DOM's turned card wearing a wide white glow the
canvas card has none of: 176.57 against 18.81 in a 3px band above the card, 187.38
against 15.94 to its left, plainly visible in `shots/wide.png` (DOM above,
canvas below, the same card in the same place on the same page). It is the
PROTOCOL, not a gap. Read off the live card, the DOM's box-shadow while
turned is a six-layer stack whose lengths are 11.5932, 25.1864, 58.3728
and 126.949px: sampled mid-animation, not authored. So the same card's
FRONT was captured in both builds at both motion settings:

| build | motion | halo top | halo left |
|---|---|---|---|
| DOM | default | 148.20 | 157.07 |
| canvas | default | 85.90 | 82.39 |
| **DOM** | **reduced** | **17.53** | **14.36** |
| **canvas** | **reduced** | **18.81** | **15.94** |

Under reduced motion neither glows and the two agree within 1.6 levels. At
default motion both glow, and the two numbers are single samples of a pulse
at unrelated phases, so they cannot be compared at all. The 176 against 18.8
is the DOM read at default motion beside the canvas read under reduced,
which is the protocol every table above uses and which is sound INSIDE the
card and meaningless outside it. No window in any table above reaches
outside the card's own box, for this reason. Screenshot:
`shots/halo-grid.png`, four strips top to bottom: DOM at default motion,
canvas at default motion, DOM under reduced, canvas under reduced.

### One row of rim, and it is the front's

Read row by row across the card at 1440, the canvas's outermost row is bright
where the DOM's is dark, at the top and at the bottom:

| card-local row | DOM back | canvas back | DOM front | canvas front |
|---|---|---|---|---|
| y 0 | 34.39 | **79.72** | 44.42 | **145.64** |
| y 1 | 61.01 | 47.47 | 134.43 | 138.65 |
| y 407 | 54.48 | **70.21** | 139.66 | 142.23 |
| y 408 | 29.42 | 38.53 | 39.49 | **114.99** |

The same thing on both faces and larger on the front, so it is the front
plate's 1px rim landing one device row out against the DOM card's border, not
anything this face draws. Every window in the tables above starts at
card-local y 1 for that reason, and the front is bit-identical between the two
builds compared in section 4, so this is pre-existing rather than introduced.

## 2. The flip, unchanged from grid-back, re-proved here

Nothing in this lane changes the turn, the tab, the reduced-motion branch or
the persistence. `grid-back` measured all four; they are re-run on this build
because the gallery face is a second thing the same machinery now has to carry,
and because `entity-pages` moved twice underneath it.

### The dossier face is bit-identical

`entity-pages` at `a8e5c7e` against this build, same page, same locked dossier
seed, one real click on the flip tab, pointer moved away, one screenshot each:

| | `a8e5c7e` | this build |
|---|---|---|
| changed pixels, the card and a 60px halo | - | **0** of 208,820 |
| back links | 3: `/scenes/16064`, `/16065`, `/16066` | **identical, same hrefs and names** |
| the card's own target, heart and checkbox | hidden, hidden, hidden | **hidden, hidden, hidden** |
| DOM nodes | 541 | **541** |
| console errors | 0 | **0** |

Across the whole 1440 x 1000 frame the two differ on 186 pixels, in a 16 x 16
box at x 1388..1403, y 27..42: the navbar's settings cog, caught at two phases
of its own spin. Nothing within 60px of the card changed by one level.

So neither the gallery bake, the chooser, the sash change nor the merge with
the shared tilt moves one pixel of the face `grid-back` built.

### The turn takes the transform back from the tilt, and `forget` is the word

The tilt owns `container.scale` while it holds a card, so `applyTransform`
hands it a base and returns. `grid-back`'s merge commit released the claim at
the start of the turn, and `release` is the wrong call: it starts the tilt's
own 400ms reset and KEEPS the card until that has run, so `holds()` stays true
for longer than the 485ms turn and the foreshortening never reaches the card.

Measured with one run per delay (click, sleep, capture, so the delay is the
delay rather than a series whose captures stall the same main thread the turn
is drawn from), on a 600 x 30 band across the card and its halo, normalised by
the same series' own resting frame:

| delay | `release` | `forget` | model |
|---|---|---|---|
| 40 ms | - | 0.988 | 0.997 |
| 90 ms | - | 0.912 | 0.951 |
| 140 ms | **0.967** | **0.726** | 0.786 |
| 190 ms | **0.967** | **0.336** | 0.449 |
| 240 ms | **0.967** | **0.260** | 0.053 |
| 300 ms | - | 0.650 | 0.577 |
| 360 ms | - | 0.921 | 0.880 |
| 430 ms | - | 0.998 | 0.993 |
| 500 ms | - | 1.005 | 1.000 |

`release` is a flat 0.967 through the whole turn: a swap, not a turn. `forget`
is monotone down through the edge and monotone back, tracking the model with
the 20 to 25 ms of capture latency `grid-back` measured, lagging while the card
closes and leading while it opens, which is one lag with the sign the
arithmetic gives it. `model` is `cos` of the eased angle `renderer.ts`
computes from the theme's own two curves, `cubic-bezier(0.42, 0, 1, 1)` over
0.235s then `cubic-bezier(0, 0, 0.58, 1)` over 0.25s. `forget` drops the claim
on the spot, which is what an inline transform does on the DOM, and the
pointer gets the card back at the end of the turn. Commit `126f11a`.

### Reduced motion

The theme's own branch: someone who has asked the OS for less motion gets the
face, not the turn, and the state change still happens. On the canvas that is
a swap plus two frames, one that swaps and one that presents it, because a
snap nobody can measure is a snap nobody can prove. Measured under
`prefers-reduced-motion: reduce` with four captures fired back to back straight
after a real click, on a 320 x 30 band through the card's middle:

| frame | mean luminance | lit width |
|---|---|---|
| at rest, the front | 114.22 | 297 |
| first capture after the click | **133.34** | **296** |
| second, third, fourth | 133.34 | 296 |

The face changes between the rest frame and the first capture and then holds,
and the card never narrows: no intermediate width appears in any frame, and
the one pixel between 297 and 296 is the edge's own antialiasing.

### The keyboard

The tab is a real `button`, so Enter and Space activate it with no key
handling of this bundle's own. Measured on the focused control with a real
`Input.dispatchKeyEvent`, on the gallery face:

| key | the card's own target | its heart | its checkbox | errors |
|---|---|---|---|---|
| Space | **hidden** | hidden | hidden | 0 |
| Enter | **hidden** | hidden | hidden | 0 |

Both turn the card. `backlinks` is 0 on this face by design: the gallery
tray's cells are spans on the DOM card, not anchors.

### A turned card stays turned

The turned set is kept by performer id on the controller, beside the favourite
override and for the same reason: a canvas grid virtualises, and a card that
quietly came back face-up would be a card that undid what the reader did. On a
re-mount the state is restored WITHOUT the animation, because replaying a
485ms turn on every card a scroll re-mounts is a light show rather than a state
restore.

`/performers?sortby=name&perPage=40` at 1440, one real click on card 1's tab,
then real pointer moves and two full scroll cycles. The reading is
`[the card's own target, back links]`:

| step | reading |
|---|---|
| after the flip | `hidden, 0` |
| after hovering two neighbours and coming back | `hidden, 0` |
| scrolled to the bottom, card 1 virtualised away | `visible, 0` on the card that is there now, 20 hits |
| back at the top | **`hidden, 0`** |
| after two full cycles | **`hidden, 0`** |
| flipped back with a second click | `visible, 0` |

20 hits, 20 flip controls, 920 nodes and **0 console errors** through the whole
sequence. Back links are 0 throughout because this is the gallery face, whose
tray cells are spans; `grid-back` ran the same sequence on the dossier and read
3 at every turned step.

## 3. The tab, on every card that has a back and on no card that does not

`/performers?sortby=name&perPage=40` at 1440, one seed per case, counting a tab
that is DRAWN (`display` not none, and a box with area) rather than a tab that
exists, because `refract-pc-hide-back` hides the DOM's element in CSS:

| seed | DOM cards | DOM tabs drawn | canvas cards | canvas tabs drawn | canvas errors |
|---|---|---|---|---|---|
| gallery look | 40 | **40** | 20 | **20** | 0 |
| dossier look | 40 | **40** | 20 | **20** | 0 |
| gallery + `pcHideBack` | 40 | **0** | 20 | **0** | 0 |

Twenty rather than forty on the canvas because the grid virtualises; every live
card has one. The control itself is the DOM's:

| | DOM card | canvas |
|---|---|---|
| element | `button[type=button]` | **`button[type=button]`** |
| accessible name | "Flip card" | **"Flip card"** |
| title | "Flip card" | **"Flip card"** |

And the console line in every canvas run is `drawing the WebGL grid` with
**nothing after it**: no `not drawn yet` line at all, which is the knownGaps
proof.

## 4. The front, and the cost of a grid nobody turns over

Three states of `/performers?sortby=name&perPage=40` at 1440, dark, reduced
motion, through the same dev plugin, with the gallery look seeded so the new
code path is the one on the page: `entity-pages`'s build at `a8e5c7e` against
this branch's final build, at rest, with a real pointer on card 1, and with
card 1 selected by a real click on its checkbox.

| state | changed pixels | where |
|---|---|---|
| at rest | **0** of 1,440,000 | - |
| hovered | **1,271** of 1,440,000 | x 265..295, y 325..367 |
| selected | **0** of 1,440,000 | - |

The 1,271 pixels are a 31 x 43 box, which is the 27 x 40 flip tab at the
card's own hover scale: on the old build a gallery-look card had no tab at
all, and that is the whole visible difference this lane makes to a card nobody
turns over. Nothing else on a hovered card moves by one level, and at rest and
in selection the grid is bit-identical.

**One honest subtraction.** Whole-frame, the two differ on a further 184
pixels in a 16 x 16 box at x 1388..1403, y 27..42, in all three states. That
is the navbar's settings cog, which spins, caught at two phases. The table
above excludes that box and nothing else; outside it the count is exactly 0,
1,271 and 0. The same 184 pixels appear in the dossier comparison for the same
reason.

**Frame cost at rest**, 119 consecutive animation frames with nothing touching
the page. Five runs of each build, because the first pass read one 55.5ms
frame on this build and none on `a8e5c7e`, which would have been a regression
if it had been reproducible. It is not: repeated three times each, the OLD
build threw the same outlier (55.6ms) and this one did not.

| | `a8e5c7e` | this build |
|---|---|---|
| median frame, every run | **2.80 ms** | **2.80 ms** |
| p95, every run | 2.80 to 2.90 ms | **2.90 ms** |
| mean, best run | 2.78 ms | **2.78 ms** |
| longest, over five runs | **55.6 ms** (once), else 2.9 to 5.4 | **55.5 ms** (once), else 2.9 to 3.0 |
| runs with a frame over 20 ms | 1 of 5 | **1 of 5** |
| canvases / hits | 1 / 20 | **1 / 20** |
| flip controls | 0 | **20** |
| DOM nodes | 900 | **920** |
| console errors | 0 | **0** |

The outlier is the machine, not the build: it appears once in five runs of
each, on a box that is also the Stash server. The number that says whether
this lane costs anything is the median, and it is 2.80ms on both, every run.


Twenty more nodes is one flip control per live card. Every bake this lane adds
is lazy: the gallery face's texture and its query wait for a hover, as the
dossier's do, the tab's two textures for the first hover in the grid, and the
sashless tier frame and the sash-only overlay for the first flip of a tier. A
grid nobody turns over bakes none of them, which is why the median frame is
the same to the hundredth of a millisecond.

The whole comparison was run three times on three builds of this branch (the
pre-merge build, the merged one, and the final one with `gridEnabled` changed)
and reproduces 0 / 1,271 / 0 every time.

## 5. The two merges with entity-pages. `1d81db9`, `92d2b3d`

`entity-pages` moved twice. **At `a8e5c7e`** (`1d81db9`): `entitygrids-tilt`
and `entitygrids-hosts` landed on the entity grids, `grid-tilt-2` gave the
shared `grid/src/tilt.ts` its glare option and a working `resize`,
`scenegrid-hosts` landed on the scene grid, and `front-adopt` landed the home
rows. **At `5ee653c`** (`92d2b3d`): polish-final turned every owned surface on
by default and took `grid-scenes` and every `pages-*` config to es2022. That
second merge touches no file under `grid/` at all, so this branch's grid dist
is unchanged by it and the "before" for every comparison above is still
`a8e5c7e`'s build.

**No source conflict.** The only conflict was `grid/dist/refract-grid.js`,
resolved by rebuilding from source rather than by merging minified text.

**Three of the four dists rebuild to what `entity-pages` committed**, byte for
byte with `\r` stripped from both sides: `grid-entities`, `grid-scenes` and
`pages-front`'s stylesheet. `pages-front/dist/refract-front.js` does not, and
not because of the merge: it imports `grid/src/plate`, this branch exported
what the card's two faces share from that file, and this is the first build of
`pages-front` since. `tsc --noEmit` is clean in all four folders and all four
build clean.

### The rebuilt pages-front bundle, measured

`entity-pages`'s own `pages-front` build against the one this branch rebuilt,
through the same dev plugin (the lane's plugin carried `refract-front.js` for
these runs only, and `pre-first-wins2.js` reported
`kept {PerformerCardGrid: 1, FrontPage: 1}` and
`dropped {PerformerCardGrid: 1, FrontPage: 1}`, so the theme's copy of both was
stood down):

| | `a8e5c7e` | this branch |
|---|---|---|
| canvas rows drawn | 3 | **3** |
| hit rects | 24 | **24** |
| first three hit boxes | -313, 17, 347 at y -306.453, 320 x 192 | **identical** |
| card signature | `tR--s-------------\|t\|rating,age,o,scenes` | **identical** |
| console errors | 0 | **0** |

**A pixel diff of the home page does not measure the build.** The two runs
differed on 65,355 pixels at rest and 569,440 scrolled, and every one of them
is inside ONE recommendation row: the fav row drew a different set of
performers in the two runs (Faye Reagan, SweetBettyParlour, low-keydeaaa
against Sophia Rose Marie, Riley Reid, Kaitlyn Katsaros). Everything outside
that row is bit-identical - the differing pixels are bounded at y 949..999 at
rest and y 486..904 scrolled, and nothing above or below them changed by one
level. The row's content is the page's, not the bundle's.

The stronger proof that the extraction draws nothing differently is the
performer grid's own front in section 4: 0 changed pixels of 1,440,000 at rest
and in selection, on the same `plate.ts` functions.


## 6. The card's height, and what the 1.41px actually is

The brief for this round said `cardHeightFor` gives the canvas performer card
419.00px where the DOM card is 420.41, and asked for the DOM matched. Measured
first, and the premise turns out to be two different cards.

**On every grid this function lays out, it is already exact.** Read off the
live DOM card with the canvas grid off, and off the canvas grid's own hit
rects, on `/performers?sortby=name&perPage=40`:

| | DOM card | `cardHeightFor` | canvas hit rect |
|---|---|---|---|
| 1440 x 1000 | 273.188 x **408.781** | (273.188 - 2) x 1.5 + 2 = **408.781** | 273.188 x 408.797 |
| 390 x 844 | 171.109 x **255.656** | **255.664** | 171.094 x 255.641 |

The DOM card is `border-box` with a 1px border all round and one in-flow child,
`.thumbnail-section`, whose height is its image's `aspect-ratio: 2 / 3` of the
card's content width: 271.188 wide and 406.781 tall at 1440, 2px of border on
top. Every other child is `position: absolute` or `display: none`.

**Row positions, canvas against DOM, same page and same seeds:**

| row top | DOM 1440 | canvas 1440 | delta | DOM 390 | canvas 390 | delta |
|---|---|---|---|---|---|---|
| 1 | 5.000 | 5.000 | **0.000** | 0.000 | 0.000 | **0.000** |
| 2 | 423.781 | 423.797 | +0.016 | 262.656 | 262.641 | -0.015 |
| 3 | 842.563 | 842.594 | +0.031 | 525.313 | 525.297 | -0.016 |
| 4 | 1261.344 | 1261.391 | +0.047 | 787.969 | 787.938 | -0.031 |
| 5 | - | - | - | 1050.625 | 1050.594 | -0.031 |

Pitch 418.781 against 418.797 at 1440 and 262.656 against 262.641 at 390; the
first row's left edges are 20.031 against 20.000 at 1440 and identical
(8.391, 186.500) at 390. The drift is one sixty-fourth of a pixel per row.

**So where is the 1.41?** On the HOME page, and it is Stash's own rule. The
front page's carousel card is 280.000 x **420.406** with a `.thumbnail-section`
of 417.000, which is exactly 278 x 1.5: 1.406px of the card's content box sits
below its only in-flow child. Forcing each height-ish property on the live
element in turn settles which one:

| forced on the live card | drawn height |
|---|---|
| nothing | 420.406 |
| `min-height: 0`, `max-height: none`, `aspect-ratio: auto`, `contain: none`, `content-visibility: visible`, `contain-intrinsic-size: none`, `display: block`, `flex-direction: row`, `padding: 0` | 420.406 |
| **`height: auto`** | **419.000** |

and with every child of the card set to `display: none` the card is still
420.406, so nothing inside it owns the number. The owner is
`ui/v2.5/src/components/FrontPage/styles.scss`:

```scss
.container-fluid .slick-slide { display: flex; height: auto; }
.slick-slide .card { height: 98%; }
```

The slide is `height: auto` and lands on 429 (the card plus its own 5px
margins), and then Stash takes every carousel card to 98% of it:
429 x 0.98 = 420.42, which in Chrome's sixty-fourths is 26907/64 = **420.40625**.
`cardHeightFor` is not 1.41 short; the home page's DOM card is 1.41 taller than
a performer card, because it is a carousel slide.

**So `cardHeightFor` is unchanged, deliberately.** Matching 420.41 in it would
put a 1.41px error on every row of every list grid, compounding down the page
(row 4 off by 4.2px at 1440, past the 2px gate by row 2), to fix a 1.41px
difference on one carousel. The honest place for the 98% is the home row
itself, `pages-front/src/row.ts`, which already lands the slide box on 429.0
against slick's 429.0 - and there it is not a one-liner either, because the DOM
card keeps its image at 417 and spends the 1.41 on card background below it,
where the canvas row's plate fills the card. **FOR THE OVERSEER**: this is
`pages-front`'s call and `pages-front`'s plate, one line of layout and one
decision about what the sliver shows, and front-adopt's own log already
records both numbers as within its 2px gate.

## 7. The build target: es2022, and a one-letter global

`grid/vite.config.ts` built at `target: 'es2020'`. At that target esbuild
lowers class fields and Vite emits the helpers it needs OUTSIDE the IIFE, as
plain `var`s at true global scope. This bundle's es2020 build began, verified
on the committed file:

```js
var m2=Object.defineProperty;
var g2=(Ue,Pe,qt)=>Pe in Ue?m2(Ue,Pe,{enumerable:!0,configurable:!0,writable:!0,value:qt}):Ue[Pe]=qt;
var E=(Ue,Pe,qt)=>g2(Ue,typeof Pe!="symbol"?Pe+"":Pe,qt);
(function(Ue){"use strict";...
```

`window.E` is a one-letter global. Stash loads every plugin's javascript into
one document, so any other bundle shipping the same helpers under its own
minified names can land on top of these, and then the earlier bundle's helper
starts calling `Object.defineProperty(this, "<field>", undefined)` on its first
class field. `entitygrids-tilt` lost every entity grid on all five routes to
exactly that, with one
`TypeError: Property description must be an object: undefined`, on a build whose
only difference from a working one was which two-letter names the minifier
picked; it moved to es2022 and left the same item open for this bundle,
`grid-scenes`, `pages-front` and the `pages-*` bundles.

**After, on the built file:** the IIFE starts at character 0.

| | es2020 build | es2022 build |
|---|---|---|
| characters before `(function` | **187** | **0** |
| globals declared | `m2`, `g2`, `E` | **none** |
| bundle size | 594.90 kB | 593.09 kB |

`tsc --noEmit` clean, the Vite build clean, and the grid draws and flips
exactly as before: every number in this log was taken on an es2022 build.

**FOR THE OVERSEER**: `polish-final` then swept `grid-scenes` and every
`pages-*` config, so after the second merge every bundle is at es2022 except
one. `pages-front/vite.config.ts` is still es2020 and its build still begins
`var Yv=Object.defineProperty;...var C=(me,Ct,oe)=>...`, which makes
`window.C` a one-letter global on a page that also loads this one. One line.

## 8. An unset switch is on. `ec7aa8a`

`polish-final` turned every owned surface on by default: `refract.js`'s own
reader is now `localStorage.getItem(key) !== "0"` for all nine keys, and the
seven other bundles followed it at `5ee653c`. `grid/src/settings.ts` still
answered `=== '1'`, so a cold load with no key drew the DOM grid while the
switch beside it said the surface was on.

```ts
export function gridEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLE_KEY) !== '0'
  } catch {
    return true
  }
}
```

The catch branch answers true for the same reason as the read: a browser that
refuses localStorage has not asked for the DOM grid, it has said nothing, and
saying nothing is now the same as saying yes.

Measured on `/performers?sortby=name&perPage=40` at 1440, three runs, each
with the key locked to exactly one state by a prescript that also swallows
every write of it (`pre-clear.js` removes it from the profile first, so "no
key" is the state the reader really sees):

| the key | reads | DOM cards | canvas hits | flip tabs | canvases | the console line |
|---|---|---|---|---|---|---|
| **unset** | `null` | 20 hosts | **20** | **20** | **1** | `drawing the WebGL grid` |
| **`"0"`** | `0` | **40** | **0** | **0** | **0** | `falling back to the DOM grid: setting off` |
| `"1"` | `1` | 20 hosts | 20 | 20 | 1 | `drawing the WebGL grid` |

Zero console errors in all three. The 20 DOM cards in the canvas runs are the
card hosts `hosts.ts` lays under the drawn cards, one per live card, not
Stash's own; with the grid off there are 40 of Stash's and no canvas at all.
The write guard swallowed one operation per run and the server UI config
holds no `webgl*` key at the end of the session.

**One measurement note.** The deployed theme's `refract.js` is the older one
that still reads `=== "1"`, and this lane may not deploy `refract.js`. That
does not weaken the proof: the reader under test is this bundle's own, the
grid decides for itself whether to mount, and the runs seed the key through a
locked prescript rather than relying on either copy's default. It does mean
that until the overseer deploys `refract.js`, a cold instance would draw the
canvas grid while the theme's switch UI showed it off.

## The Performer list row's own help, for the overseer

`knownGaps()` now starts empty. The only thing that can fill it is the
conditional clause for a host that does not publish `HoverPopover`, `TagLink`
or `createPortal`, and on this instance it does publish all three, so the
performer grid prints **no not-drawn line at all**. Measured on the page, from
the console of the same run:

| build | the line the console carried |
|---|---|
| `a8e5c7e` | `not drawn yet: the card's 3D tilt under the pointer and the glare that sweeps with it; the back of the card` |
| this branch, before this commit | `not drawn yet: the card's 3D tilt under the pointer and the glare that sweeps with it` |
| **this branch** | **no line** |

`refract.js` is not this lane's file, and its help string is the source of
truth for what a user reads before flipping the switch, so the two have to
change together. The row is `refract.js` line 3447 and it should now read, with
no gaps sentence:

> Draw the performer list in one piece instead of a card at a time. Same
> cards, same toolbar, same filters. Falls back to the list you have now on a
> card look it cannot draw yet. Takes effect the next time a performer list
> loads.

That is the existing sentence with "Four things are not drawn yet: the card's
3D tilt under the pointer and the glare that sweeps with it, the back of the
card, the Ascension rank, and the hover lists behind a card's counts."
removed and nothing else touched. The Scene list row (line 3439, two gaps) and
the five-list row (line 3455, four gaps) are their own lanes' and are left
alone.

## What is still open

1. **The footer and the tray count are 4 to 5 levels dimmer than the DOM's**,
   because the plate is baked at 2x and the probe runs at device pixel ratio
   1, so a 7.84px capital letter loses weight to the downsample. The front's
   own pill labels are 7.14px and carry the same thing; the bake resolution is
   a decision for `plate.ts` and the renderer, not for this face.
2. **The canvas card's 1px rim sits one device row out** at the top and the
   bottom, on both faces and larger on the front, and the bottom scrim reaches
   its floor about ten levels faster over the last eleven rows. Pre-existing:
   the front is bit-identical between the two builds.
3. **Three animations are baked at rest**: the holo sheen over 7s and the foil
   numeral's over 4 to 5s, both at their starting position, visible only on
   gold, diamond, legendary and perfect. Unchanged from `grid-back`.
4. **The tab has no backdrop blur.** `--glass-blur-sm` over whatever the card
   is showing under it; a baked texture has no backdrop. The same gap the stat
   pills already record.
5. **The card's hover lift is kept through the turn**, where the DOM's decays
   away with the matrix interpolation and eases back afterwards. Four per
   cent, no jump at either end. Unchanged from `grid-back`.
## What needs the overseer

1. **The Performer list switch's help.** `refract.js` line 3447 should lose its
   gaps sentence outright; the exact replacement is under "The Performer
   list row's own help".
   `knownGaps()` already names nothing, so until the row changes the switch
   claims four gaps the console no longer reports.
2. **`cardHeightFor` is not the home page's 1.41px** and changing it would put
   that error on every list grid instead. The 98% belongs to
   `pages-front/src/row.ts` and to a decision about what the 1.41px sliver
   below the portrait shows, both that lane's. Numbers in section 6.
3. **`pages-front/` is the last bundle still at `target: 'es2020'`**, and it
   still leaks esbuild's class-field helpers into the shared global scope. Its
   built file begins
   `var Yv=Object.defineProperty;var jv=(me,Ct,oe)=>...;var C=(me,Ct,oe)=>...`,
   so `window.C` is a one-letter global any other bundle's copy of the same
   helpers can land on top of. `grid/` is fixed here, `grid-entities/` by
   `entitygrids-tilt`, and `polish-final` swept `grid-scenes/` and every
   `pages-*` config; `pages-front` was missed. One line.
4. **`refractFitDossierCats` is called from the flip's midpoint and the
   reduced-motion branch returns before it**, so the DOM dossier never fits
   itself for a reader who has asked for less motion. `grid-back` found it, it
   is a one-line fix in `refract.js`, and it is still there.

