# scenegrid-fixes-3 build log

Three items against the WebGL scene grid: N1 and N2 from
`docs/briefs/review3-scenegrid/REVIEW.md`, plus the device-pixel shadow
correction the entity-grid lane raised in the ledger and left unchecked in
this bundle.

Branch `scenegrid-fixes-3`, worktree
`C:\Users\ethork\Projects\stash-refract-scenegridfix3`, based on `entity-pages`
at 9f316ed. Bundle: `grid-scenes/` only. `grid-scenes/src/layout.ts` is shared
with `grid` and `grid-entities` and was read, not touched.

## Environment

- Stash v0.31.1, through the auth proxy on :9998, the user's REAL database.
- Headless Chrome on the real GPU, device pixel ratio 1, dark, 1440x1000
  unless a measurement says otherwise.
- The user's live card configuration, read off the body: `refract-purple`,
  `refract-pc-hide-score`, `refract-performer-card-hover`,
  `refract-minimal-cards`, `refract-perf-layout-card`, `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-cb-tray-off`.
- The deployed theme at the start of this lane is byte-identical to
  `entity-pages` at 9f316ed for both files this lane can affect, with `\r`
  stripped from both sides: `refract.js` `230306e4`,
  `grid-scenes/dist/refract-scenegrid.js` `e67ee935`. Every "before" number
  below is that build.

## Measuring

`PROBE_LANE=scenegrid-fixes-3`, port 9256, a private copy of the harness under
this session's scratchpad, taken from the CURRENT `tools/measure/probe.js` so
it keeps `PROBE_HOVER`, `PROBE_MEDIA`, `PROBE_DRAG` and `PROBE_AX_SEL` (the
scenegrid-fixes-2 copy was forked from an older probe and had lost all four).
One addition, `PROBE_ACTIONS`, specified for the overseer at the end of this
file.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js`, then exactly one locked seed. Nothing relied on a default.

**Two builds on one rig.** The theme's deploy directory already ships this
bundle and this lane never touched it. `refract-sgfix3-dev` (an id that sorts
after `refract`, so Stash loads it first and its `patch.instead` is the one the
grid uses) carries this lane's rebuilt JS with its switch key rewritten to
`refract.sgfix3Scene`; the seed `pre-sgfix3-on.js` opens that key and closes
`refract.webglSceneGrid`, and `pre-sgfix3-off.js` does the reverse. Two
registrations are live and they chain, so exactly one gate may be open at a
time. **The hand-over is verified on every run rather than assumed**: this
lane's `preview.state()` reports `frameLum` and the theme's shipped copy does
not, so `'frameLum' in __refractSceneGrid.preview` says which build drew the
numbers. Both runs of every before-and-after pair below report it, and it reads
`false` for every before number and `true` for every after number.

---

## N1. Hovering a card blanked its cover to black for up to 0.75 s

Commit `829b206`, `grid-scenes/src/preview.ts`, `grid-scenes/src/plate.ts`,
`grid-scenes/src/renderer.ts`.

### Reproduced at 60 ms, then explained from the files rather than guessed

The review's own steps: park the pointer on the gutter at (295, 500), move it
to a card's centre, screenshot the cover interior (card-relative 10,10, 253 by
110) every 60 ms for 1.5 s with a `performance.now()` read per shot. Twenty-six
samples per card, mean sampling interval 62 to 65 ms.

Cover interior mean, ms after the pointer landed, on the deployed build:

| card | scene | at rest | the samples | black window |
|---|---|---|---|---|
| 0 | 202 | 115.8 | 0:103.2 179:103.2 **242:8.1 380:8.1 443:11.3 506:34.1** 567:85 630:105.5 ... 1622:111.2 | 242 to 506 ms |
| 1 | 419 | 102.7 | 0:102.7 184:102.7 **248:4.6 311:4.6 372:4.6 435:4.6 497:4.6 559:4.6 621:4.6 684:4.6 746:4.6 808:4.6 870:4.6 932:4.6** 1010:104.4 ... | **248 to 932 ms** |
| 13 | 3086 | 136.0 | 0:134.5 497:134.5 **558:4.4 621:10.2 683:16.3 745:28.1 806:39.8 869:45.5 930:56.7 993:62.8 1053:74.5 1116:80 1177:93.1 1238:99.7 1301:110.7** 1363:147.7 ... | a 745 ms climb out of black |
| 14 | 3087 | 127.0 | 0:128.4 197:128.4 **259:4.4 323:9.6 385:20.7 447:31.2 509:36.8 570:47.6 632:52.6 694:63.7 758:69.1 820:79.9 881:85.2 942:95.8 1005:101.1** 1066:132.5 ... | the same shape |

Largest drop below the resting cover: 107.7, 98.1, 131.6 and 122.6 grey levels.

**The cause is in the files, and the numbers are the files' own.** Each of the
first twenty scenes' previews was loaded off screen and seeked, and its frame
read at 32 by 18:

| scene | t=0 | 0.2 | 0.4 | 0.6 | 0.75 | 0.8 | 1.0 | 1.5 | duration |
|---|---|---|---|---|---|---|---|---|---|
| 202 | **0.0** | 30.6 | 113.3 | 112.8 | 113.7 | 114.9 | 115.3 | 116.5 | 9.02 |
| 419 | **0.1** | **0.1** | **0.1** | **0.1** | **2.2** | 104.0 | 104.2 | 104.1 | 9.21 |
| 3086 | **0.0** | 20.9 | 46.1 | 71.4 | 94.1 | 124.5 | 123.4 | 125.1 | 9.14 |
| 3087 | **0.0** | 20.4 | 45.3 | 71.0 | 91.0 | 123.2 | 124.2 | 124.2 | 9.14 |
| 3088 | **0.0** | 29.1 | 64.4 | 100.5 | 129.0 | 176.1 | 175.5 | 175.7 | 9.14 |

Nine of the twenty open on a fully black frame (0.0 to 0.5). At 0.2 s the range
across the twenty is 0 to 30, at 0.4 s 0 to 50, at 0.6 s 0 to 80. **All twenty
are lit at 0.8 s**, where the darkest reads 70.5 and the median 123. Every file
runs 9.02 to 9.21 seconds, which is twelve segments of 0.75, so 0.8 s is inside
the second segment of every one of them: the black is Stash's FIRST preview
segment, which is the opening of the scene.

`shots/n1-card1-strip.png` and `shots/n1-card13-strip.png` are the two shapes,
before over after, at rest and at four times through the first 1.5 s.

### Shipped

Three parts, and each does a job the others cannot.

1. **The hover starts past the lead-in.** On `loadeddata`, when the duration is
   first known, the element is seeked to `min(0.8, duration / 4)`. The cap
   exists so a short preview is never seeked past its own middle; 0.8 is the
   measured number above, not a guess.
2. **`loop` is gone and the restart is done by hand at that same offset.** A
   looping element returns to t = 0, so a hover longer than nine seconds would
   have played the black lead-in again on every lap.
3. **A frame is measured before it is uploaded.** `meanLuminance` scales the
   picture to 16 by 9 on one shared canvas and averages 144 pixels with the
   Rec. 709 weights. A frame darker than `max(3, cover * 0.25)` is not drawn,
   not uploaded and not attached, so what stays on the screen is the cover.
   The card's own cover luminance comes from the same function at cover-bake
   time and rides on the image-cache entry, so it costs one extra 144-pixel
   read per cover and nothing per frame that is not being judged.

The floor is relative because no absolute number can be right for both a bright
card and a genuinely dark scene: the fade-in frames it exists to refuse read 15
to 25 per cent of their own cover, while the darkest real content in the twenty
reads 53 per cent. It is a backstop rather than the cure, and it earns its
place in the measurement below: one frame per hover is still refused, the t = 0
frame that arrives between `loadeddata` and the seek landing.

A cross-fade was considered and NOT shipped. It cannot improve the proof: a
blend of the cover and the frame always lies between the two, so the floor of
the hover window is the frame's own value either way, and the numbers below
show that value is already at or above the cover. It would only have added a
per-frame alpha ramp and a fifth condition to answer under reduced motion.

### Proved

Same rig, same session, same actions, the only difference being which gate is
open. Two baselines are given because the cover interior box contains the
rating banner and the tier ribbon, and both fade out on hover in BOTH builds:
"at rest" is the unhovered card, "hovered cover" is the same card after that
fade and before the preview starts, which is what the preview actually
replaces.

| card | scene | at rest | hovered cover | lowest of 26 samples over the first 1.5 s, before | after | after, against the hovered cover |
|---|---|---|---|---|---|---|
| 0 | 202 | 115.8 | 103.2 | **8.1** | **103.2** | **+0.0** |
| 1 | 419 | 102.7 | 102.7 | **4.6** | **102.7** | **+0.0** |
| 13 | 3086 | 136.0 | 134.5 | **4.4** | **134.5** | **+0.0** |
| 14 | 3087 | 127.0 | 128.4 | **4.4** | **128.4** | **+0.0** |

So over 26 samples per card at 62 to 65 ms, through the whole first 1.5 s of
hover, the cover region never drops below the cover's own value at all: the
tolerance needed is zero rather than a small number. Measured against the
UNHOVERED cover the residuals are 12.6, 0.0, 1.5 and -1.4, and the 12.6 on card
0 is the banner-and-ribbon hover fade, which reads 115.8 down to 103.2
identically on the build before the fix.

The full after series, for the record:

| card | the samples, ms:luminance |
|---|---|
| 0 | 0:103.2 59:103.2 121:103.2 183:103.2 246:110.2 403:110.3 465:110.6 526:111.3 587:111.3 649:111.3 710:111.4 772:111.4 833:111.2 897:111.1 960:111 1022:110.6 1084:120.2 1148:119.3 1210:118.6 1272:117.9 1335:118.3 1397:118.6 1458:119 1519:119.8 1582:119.9 1642:121 |
| 1 | 0:102.7 57:102.7 115:102.7 180:102.7 241:102.7 304:102.7 366:102.7 428:102.7 490:102.7 552:104.4 616:104.4 677:104.4 739:104.4 803:104.3 866:104.4 928:104.4 989:104.4 1053:104.3 1114:104.4 1176:104.4 1236:104.4 1300:105.1 1361:105.1 1423:105.1 1500:105.1 1561:105.1 |
| 13 | 0:134.5 71:134.5 132:134.5 195:134.5 258:148.5 319:145.7 381:143.9 443:145 506:148 567:144.2 629:145.9 691:147.3 754:149.9 816:150.2 878:149.4 940:148.5 1002:145.7 1064:146.4 1125:146.7 1186:147.1 1250:147.1 1313:147 1374:146.8 1437:145.8 1500:144.9 1563:144.4 |
| 14 | 0:128.4 62:128.4 124:128.4 186:128.4 247:132.5 312:132.9 372:133.2 434:134.3 497:134.9 560:134.8 622:135 684:134.7 746:134.4 807:134.7 869:135 929:134.6 991:133.2 1052:133.2 1114:132.8 1175:132.5 1236:132.5 1298:132.3 1360:132.3 1424:132.2 1484:132.1 1545:132.6 |

The first preview frame after the fix, per card: 110.2 at 246 ms, 104.4 at
552 ms, 148.5 at 258 ms, 132.5 at 247 ms. Every one of them is a lit picture,
and three of the four arrive EARLIER than the black did before.

`preview.state()` at the end of each of the four hovers reports
`drawn: true, loaded: true, attached: true`, `offset: 0.8`, one further `held`
per hover (the single t = 0 frame the floor catches before the seek lands), and
`src` equal to the hovered card's own scene on all four. `coverLum` reads
111.6, 103.6, 117.1 and 114.9, so the floors in force were 27.9, 25.9, 29.3 and
28.7.

**The ten-hover proof from scenegrid-fixes-2 still passes.** Ten consecutive
hovers on ten different cards, each a real pointer move to the card's centre
with a real move to the gutter at (295, 500) between them, three clipped
screenshots 500 ms apart so the spread covers one second:

| card | scene | rest | before, spread | after, spread | after: mean absolute difference from its own rest cover | after: largest consecutive-frame difference | src |
|---|---|---|---|---|---|---|---|
| 0 | 202 | 115.8 | 7.15 | 8.99 | 65.51 | 56.96 | 202 |
| 1 | 419 | 102.7 | **99.82** | 2.41 | 16.54 | 11.50 | 419 |
| 2 | 885 | 129.4 | 3.33 | 0.76 | 33.33 | 16.87 | 885 |
| 3 | 2466 | 121.1 | 13.18 | 25.16 | 33.53 | 31.06 | 2466 |
| 4 | 2472 | 133.5 | 49.31 | 18.10 | 53.71 | 25.15 | 2472 |
| 5 | 2475 | 136.3 | 16.95 | 4.88 | 20.88 | 16.72 | 2475 |
| 6 | 2477 | 147.7 | 40.10 | 1.52 | 46.20 | 15.47 | 2477 |
| 7 | 2479 | 97.7 | 14.18 | 13.70 | 40.82 | 38.03 | 2479 |
| 8 | 2481 | 80.5 | 5.99 | 25.32 | 32.51 | 31.40 | 2481 |
| 9 | 2484 | 121.4 | 21.38 | 1.19 | 9.80 | 6.41 | 2484 |

Two of the ten (2 and 9) have a small spread in that particular second, which
is the instrument limit scenegrid-fixes-2 recorded, so the same second answer
applies: every card differs from its own rest cover by 9.80 to 65.51, and
consecutive frames within the second differ by 6.41 to 56.96, so all ten hovers
draw a moving picture and none is a still. `drawn`, `loaded` and `attached` are
true on all ten and every `src` is the hovered card's own scene. Card 1 in the
BEFORE column is N1 itself turning up in this run too: two of its three samples
read 4.6.

Card 4 is the check that the floor does not refuse real content. Scene 2472's
preview genuinely runs about 50 grey levels darker than its cover from 0.8 s
on, and it is drawn.

Zero uncaught errors and zero unhandled rejections in all four runs, zero
`<video>` elements in the document throughout, one swallowed write in each
(stash-tv's `ConfigurePlugin`).

---

## N2. The canvas revealed every card's checkbox while a selection was running

Commit `5abe3da`, `grid-scenes/src/renderer.ts`, `grid-scenes/src/grid.ts`.

### The ruling

The overseer's ruling is to follow the DOM card and 6.19 as written: while a
selection is running, only the HOVERED card's checkbox is revealed, and checked
cards keep theirs drawn. So the canvas drops the behaviour rather than the rule
gaining a selection-mode clause.

### Shipped

`renderer.setSelecting` and the `selecting` field are gone, both reads of them
(`check.visible` at mount and in `refreshCheck`) now ask only "is this card
checked or is the pointer on it", and `grid.setSelected` no longer toggles
`is-selecting` on the hit layer. That class had no rule anywhere in the repo,
so it was a marker for a behaviour that is now spelled out in the two places
that matter. The comment at the mount site records what was removed and why,
so the next reader does not reinstate it as an improvement.

### Measured

`/scenes?perPage=250` at 1440, dark. Card 0's checkbox clicked with a real
press and release at the control's own centre, resolved in the page so the
browser's hit testing decides what was hit; the pointer then parked on the
gutter at (295, 500). The box is the review's: card-relative 10,12 to 38,40.
The three builds are the theme's shipped copy, this lane's copy, and both
switches off, in three runs of the same actions.

| build | card 4, no selection | card 4, card 0 selected | card 0, selected |
|---|---|---|---|
| canvas before | mean 104.1, **sd 5.9** | mean 99.5, **sd 18.4**, a drawn circle | mean 108.4, sd 32.0 |
| canvas after | mean 104.1, **sd 5.9** | mean 104.1, **sd 5.9**, nothing drawn | mean 108.1, sd 31.8 |
| DOM | mean 103.8, **sd 6.5** | mean 103.8, **sd 6.5**, nothing drawn | mean 109.1, sd 29.6 |

Card 4 with a selection running is now identical to card 4 with no selection,
to the tenth of a grey level, which is what the DOM does. The review's own
before numbers were mean 99.9 and sd 18.4 against the DOM's 6.5, and this run
reproduces them at 99.5 and 18.4. The checked card's own checkbox is unchanged
and still matches the DOM (32.0 before, 31.8 after, DOM 29.6): the round-2 fix
that put it on a cleared ground is untouched.

`shots/n2-check-compare.png` is those nine crops.

**The hover reveal still works**, which is the thing the change could have
broken. Card 0 selected, then a real pointer move to card 4's centre, same box:

| build | card 4 hovered, card 0 selected |
|---|---|
| canvas after | mean 68.5, **sd 16.9** |
| DOM | mean 74.9, **sd 14.2** |

Against sd 5.9 and 6.5 for the same box unhovered, so both builds draw the
control on hover, and they agree with each other within 2.7 on the spread and
6.4 on the mean. One card is selected in every run of all three builds, read
back from `aria-checked` on the canvas control and `:checked` on the DOM's, so
the selection really ran.

Zero uncaught errors in all five runs, one swallowed write each (stash-tv).

---

## The two device-pixel shadows on the pills

Commit `bbd3d7a`, `grid-scenes/src/plate.ts`.

The ledger row from the entity-grid lane, `Canvas shadows are DEVICE pixels,
not user units`, says `grid/` and `grid-scenes/` bake the same way and had not
been checked. `grid-scenes/src/plate.ts` wrote a raw `shadowBlur = 8` at two
sites, both ported from a DOM `box-shadow`, both on a context scaled by R2 = 2.

Which shadows, read off the live DOM card rather than the CSS:

| element | computed `box-shadow` | what the plate wrote |
|---|---|---|
| `.stash-o-count`, `.stash-tag-count` | `rgba(168,85,247,0.2) 0 0 8px` | `shadowBlur = 8` |
| `.stash-duration-pill` | `rgba(0,0,0,0.35) 0 2px 8px` plus the inset hairline | `shadowBlur = 8`, `shadowOffsetY = 2` |

### The bench, because a shadow over a photograph is not a measurement

Seven 40 by 20 white bars on a black panel, injected before the page's first
script, all at the same viewport rows, profiled outward from the bar's right
edge (and downward for the offset pair). One screenshot. Mean of the twenty
columns, one per pixel:

| bar | the profile, 0 to 11 px out | reach | mean absolute error vs the DOM |
|---|---|---|---|
| DOM `box-shadow: 0 0 8px` | 96.4 76.1 56.9 41.2 28.2 18.1 11.3 6.7 3.4 1.8 0.9 0.8 | 12 px | reference |
| canvas scale 1, `shadowBlur = 8` | 96.4 76.1 56.9 41.2 28.2 18.1 11.3 6.7 3.4 1.8 0.9 0.8 | 12 px | **0.00** |
| canvas scale 2, `shadowBlur = 8` (what shipped) | 94.1 53.5 25.0 9.3 2.8 0.9 0 0 0 0 0 0 | **6 px** | **7.81** |
| canvas scale 2, `shadowBlur = 16` (shipped now) | 96.3 75.9 56.8 41.0 28.0 17.9 11.0 6.6 3.4 1.7 0.9 0 | 11 px | **0.12** |

And the offset, profiled downward from the bar's bottom edge:

| bar | reach | mean absolute error vs the DOM `0 2px 8px` |
|---|---|---|
| canvas scale 2, `blur 8`, `offsetY 2` (what shipped) | 7 px | **15.72** |
| canvas scale 2, `blur 16`, `offsetY 4` (shipped now) | 13 px, against the DOM's 14 | **0.15** |

So three things are settled at once on this engine: a canvas `shadowBlur` in
user units IS a CSS `box-shadow` blur at the same number (error 0.00 at scale
1, which is why nothing in the bundle's own numbers looked wrong), the
transform does not reach the shadow (a 2x bake halves both the radius and the
offset), and multiplying by the context scale restores the DOM's own falloff to
0.12 and 0.15 grey levels.

### Shipped

The two sites take `* R2`, and the duration pill's `shadowOffsetY` takes it
too, since the offset is in the same device units. A comment at the top of the
file records the trap, the entity-grid lane's own probe, and which shadows are
deliberately NOT multiplied.

**The other shadows in this file are left alone on purpose.** The banner's
six-layer neon chain, the tier ribbon, the favourite heart, the avatar's halo
and the studio logo's ink were each tuned against the DOM with the halving
already in force and measured as matching it (review3 closes F4 and F5 on
exactly those elements, and the round-2 checkbox work is on a third). Scaling
them here would move numbers that are already right on screen. They belong in
the ledger as a follow-up that ports each from the CSS number and measures it,
not in a lane that was asked for two sites.

### In situ

The same pills on card 0 of `/scenes?perPage=250`, pointer parked on the
gutter, three runs of the same actions. The accent glow is measured as
`(R + B) / 2 - G`, which isolates the purple from the cover under it, over the
seven clear pixels between the o-count and tag-count pills:

| build | the six columns | mean absolute deviation from the DOM |
|---|---|---|
| DOM | 27.59 26.81 26.03 25.31 25.06 25.78 | reference |
| canvas before | 28.56 22.25 21.47 20.56 20.69 20.97 | **4.01** |
| canvas after | 28.34 22.53 22.09 21.19 21.25 21.62 | **3.51** |

Every column moves toward the DOM and none moves away, which is the direction
the bench predicts, and the residual is not the blur radius: the bench says the
radius now matches to 0.12. The likeliest remainder is F12, the pills' missing
backdrop blur, which is still open and deferred by ruling and is a property of
these two elements specifically.

---

## Re-verified on the final build, after all three changes

N1's proof was measured on the N1-only build, so both of its runs were repeated
on the build that carries all three commits. Same actions, same rig.

The 60 ms strip, lowest of 26 samples over the first 1.5 s of hover against the
hovered cover: card 0 103.2 against 103.2, card 1 102.7 against 102.7, card 13
134.5 against 134.5, card 14 128.4 against 128.4. Zero below, again. Against
the resting cover the residuals are 12.5, 0.1, 1.5 and -1.4, which is the
banner fade to within a tenth of the N1-only run.

The ten-hover proof: `drawn`, `loaded` and `attached` true on all ten, every
`src` the hovered card's own scene, mean absolute difference from each card's
own rest cover 9.79 to 68.39, largest consecutive-frame difference within the
second 6.48 to 57.35. Zero errors, zero `<video>` elements.

## What did not change, and was checked

Cold loads of `/scenes?perPage=250` at three widths on the final build,
against the theme's shipped copy and against the DOM grid:

| | lane build, 1440 | theme's copy, 1440 | DOM grid, 1440 | lane, 390 | lane, 1600 |
|---|---|---|---|---|---|
| cards mounted | 45 | 45 | | 26 | 40 |
| columns, card width | 5, 273.2 | 5, 273.2 | | 2, 171.1 | 5, 305.2 |
| covers drawn | 45 | 45 | | 26 | 40 |
| document nodes | 1016 | 1016 | **18339** | 825 | 966 |
| `<video>` elements | 0 | 0 | **250** | 0 | 0 |
| style recalculation, 30 passes | **348.7 ms** | **350.8 ms** | **1932.8 ms** | 249.5 ms | 348.3 ms |
| horizontal overflow | 0 | 0 | 0 | 0 | 0 |
| uncaught errors | 0 | 0 | 0 | 0 | 0 |

So the layout, the mount count and the cost are identical to the build this
lane started from, and the grid is still 5.5 times cheaper to restyle than the
DOM grid it replaces.

**Nothing reached the database.** After the last run the server's
`{ configuration { ui } }` holds 52 `refract` keys and none of
`webglSceneGrid`, `webglPerformerGrid`, `webglEntityGrids`, `sgfix3Scene`,
`liteMode`, `lightMode` or any `own*` key. Scene 202 still reads
`o_counter: 9`, `rating100: 90`; scene 419 still reads `o_counter: 0`,
`rating100: null`. Every run's swallowed count is 1, stash-tv's
`ConfigurePlugin`; no run in this lane clicked an O pill.

## For the ledger

- **The remaining device-pixel shadows in `grid-scenes/src/plate.ts`.** Six
  further sites (the banner's neon chain and its number's text shadow, the
  avatar halo at `0 0 10px`, the studio logo's and studio text's `0 0 3px` ink,
  the tier ribbon's and the sparkle's) are still written as raw CSS numbers on
  a 2x context and so still draw at half. They are NOT a straight multiply,
  because each was tuned against the DOM with the halving in force and measured
  as matching. What they need is one lane that ports each from its CSS number,
  multiplies, and re-measures the element it belongs to. The bench in this file
  is the instrument: seven bars, one screenshot, 0.00 error at scale 1.
- **N2 is settled** by the ruling recorded above, and 6.19 needs no change: the
  canvas now says what the rule already said.

## What this lane did not do

- **F12**, the duration and count pills' backdrop blur, still deferred by
  ruling. It is the most likely cause of the residual 3.51 accent units in the
  in-situ pill measurement, which is a reason to keep the row rather than a
  reason to reopen it here.
- **The other shadow sites**, above.
- **`grid-scenes/src/layout.ts`**, shared with `grid` and `grid-entities`, read
  and not touched.
- **Light and lite mode, reduced motion, the resize sweep, the tab cycles and
  the scene round trip.** Review3 measured all of them on the build this lane
  started from and nothing here touches the code paths they exercise; the three
  widths above are the check that the layout did not move.
- **A headed browser.** Everything here is headless Chrome on the machine's
  real GPU at DPR 1, with no autoplay flag: the preview element is muted, so
  Chrome's muted-autoplay allowance covers it, which review3 established and
  this lane confirms across four hover runs.

## The PROBE_ACTIONS step, for `tools/measure/probe.js`

This is the sixth lane to write it privately, so here is the source and the
spec rather than another mention.

`PROBE_ACTIONS=<file.json>` names a JSON array of steps run after the settle
and before the expression. Each step is an object with ONE action key and an
optional `"sleep": ms` that runs after it:

| key | value | what it does |
|---|---|---|
| `move` | `[x, y]` | `Input.dispatchMouseEvent` `mouseMoved`. The only thing that sets `:hover`, and the only thing that fires `pointerenter` and `pointerleave`. |
| `click` | `[x, y]` | a real press and release at those viewport coordinates |
| `clickSel` | `"selector"`, with optional `nth` | the element's centre is resolved in the page and the press and release go through `Input`, so the browser's own hit testing decides what was hit. `el.click()` cannot see an occluder. |
| `resize` | `[w, h]` | `Emulation.setDeviceMetricsOverride` at the run's DPR |
| `scroll` | `[x, y, dy]` | a real wheel event |
| `shot` | `"path"`, with optional `clip: [x, y, w, h]` | `Page.captureScreenshot`. The clip is what makes a 60 ms sampling rate affordable: the strips in this file are 100 screenshots of a 253 by 110 box. |
| `eval` | `"expression"`, with optional `as` | evaluated and recorded under that key |
| `mark` | `"text"` | a marker, for grouping a series |

Every step records into `window.__acts` as `{k, v, t}` where `t` is
milliseconds since the first step, read with `performance.now()` in the page.
A `shot` takes its timestamp BEFORE the capture round trip, so it names the
moment the frame was asked for. The probe also prints the whole array as one
`ACTS [...]` line, so a run's timing is readable without the expression having
to return it.

The one design note worth carrying over: `window.__t0` and `window.__acts` are
set at the start of the sequence rather than at page load, so the times are
relative to the first action rather than to a navigation whose settle varies
between runs.

The instrumentation prescripts this lane wrote belong beside `pre-guard.js` in
the shared scratchpad set: `pre-shadowrig.js`, the seven-bar shadow bench, and
the preview scan expression that reads a Stash preview's own opening frames.
