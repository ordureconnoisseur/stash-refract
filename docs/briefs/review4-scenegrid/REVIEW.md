# review4-scenegrid: the WebGL scene grid after fix round 3

Reviewed on the deployed build at `C:\Users\ethork\.stash\plugins\refract\`,
through the auth proxy on :9998, on the user's real database. The deployed
`refract.js` fingerprints `ca92f4134aac` (sha256, first twelve), and every file
this switch can reach is byte-identical to `entity-pages` at `5ce3b53` with
`\r` stripped from both sides:

| file | deployed | `5ce3b53` |
|---|---|---|
| `refract.js` | `ca92f413` | `ca92f413` |
| `grid-scenes/dist/refract-scenegrid.js` | `d842e353` | `d842e353` |
| `grid-scenes/dist/refract-scenegrid.css` | `65224477` | `65224477` |

`DEPLOYED_FROM.txt` ends `FULL TREE 5ce3b53 entity-pages (overseer, v1.25.0
candidate after fix round 3) 2026-09-07 06:42`. The branch has since moved to
`c41508d`, and the one commit past `5ce3b53` adds only
`docs/briefs/review3-scene/REVIEW.md`, so every number below is attributable to
the deployed hash.

Switch `refract.webglSceneGrid`, seeded on `Storage.prototype` in a prescript on
every run, never relied on as a default. `PROBE_LANE=review4-scenegrid`, port
9243, my own copy of `tools/measure/probe.js` and `stamped.sh` with the port
changed and nothing else. Every run carried, in order, `pre-errs.js`,
`pre-logs.js`, `pre-guard.js`, `pre-clear.js`, then the seeds.

`PROBE_ACTIONS` is now in the shared `tools/measure/probe.js`, so this is the
first scene-grid round that needed no private harness addition. Two
instrumentation prescripts were written for this review and live beside the
shared set in this session's scratchpad: `pre-nocover.js` (fails every scene
cover, so the failed-cover state is reachable on both builds) and
`pre-alphabench.js` (the shadow-alpha bench behind N3).

Nothing in the repo was changed except this file. Nothing was deployed. No write
reached the database: after the last run the server's `{ configuration { ui } }`
holds 52 `refract` keys and none of `webglSceneGrid`, `webglPerformerGrid`,
`webglEntityGrids`, `sgfix3Scene` or any `own*` key; scene 202 still reads
`o_counter: 9`, `rating100: 90` and scene 419 `o_counter: 0`, `rating100: null`.
The one `sceneAddO` the O-counter test fired was swallowed.

---

## 1. Verdict

Both round-3 findings are closed on their own terms and I read the fix lane's
numbers without using its scripts: over the first 1.6 to 1.9 seconds of hover at
65 ms resolution, cards 0, 1, 13 and 14 never drop a single grey level below
their own hovered cover, the ten-hover proof passes on all ten cards, and during
a running selection an unhovered card's checkbox is now identical to itself with
no selection running, to a tenth of a grey level, exactly as the DOM behaves.
This switch is **not yet safe to ship as the DEFAULT**, and the reason is that
**the selection checkbox disappears the moment the pointer arrives on it**: at
rest the box reads 152.4 mean and 47.6 sd, hovering the card body draws the
control at 98.4 and 27.2, and moving the pointer the last twenty pixels onto the
control itself takes it back to 152.3 and 47.5, which is the resting card with
nothing drawn, while Stash's own control stays visible at 77.5 and 26.5 through
the same move.

What would embarrass the author first is that the round-3 fix is what removed
the only thing masking it. Before the fix `check.visible` was `selected ||
hovered || selecting`, so during a bulk selection every checkbox was drawn and
the one under the cursor stayed drawn; the fix correctly dropped `selecting` to
match 6.19 and the DOM, and the remaining `hovered` is switched off by the very
act of pointing at the control, because the checkbox is a DOM sibling that sits
above the hit rect and its arrival fires `pointerleave` on the hit. The same
root cause stops the hover preview and un-lifts the card whenever the pointer
crosses a performer circle, the O counter or Advanced Rating's favourite button,
so one fix closes both.

---

## 2. Re-verification

Left column is `docs/briefs/review3-scenegrid/REVIEW.md`; the status is what I
measured on this build by that review's own steps, and the last column is my
number beside the fix lane's.

| # | Round-3 finding | Status | Mine against theirs |
|---|---|---|---|
| N1 | Hovering a card blanks its cover to black for up to 0.75 s | **Closed** | lowest of 26 samples equals the hovered cover on all four cards: 103.2/103.2, 102.7/102.7, 134.5/134.5, 128.4/128.4, identical to the lane's four rows |
| N2 | The canvas draws every card's checkbox while a selection is running | **Closed**, and **regressed elsewhere**: see new N1 below | card 4 with a selection running reads 104.1 mean / 5.9 sd against the lane's 104.1 / 5.9 and the DOM's 103.8 / 6.5 |
| F12 (round 1) | Duration and count pills lack the DOM's backdrop blur | **Still open**, deferred by ruling, and **the ledger row's wording is wrong**: see new N3 | duration pill interior canvas 79.18 against DOM 88.20; count pills have `backdrop-filter: none` on the DOM |
| Device-pixel shadows on the count and duration pills (fix-lane item, not a review finding) | **Half closed**: the blur radius is right, the shadow's alpha is not | bench MAE 0.22 and 0.21 against the lane's 0.12 and 0.15; in situ the glow above the o-pill still rises 6.6 grey levels on the DOM and 0.0 to 0.8 on the canvas |

Round-2 findings, spot-checked because round 3 closed all four:

| # | Round-2 finding | Status this round |
|---|---|---|
| N1 | The hover preview runs once per page load | Closed: ten consecutive hovers, every `src` the hovered card's own scene, MAD from each card's own rest cover 9.35 to 63.56, largest consecutive-frame difference 6.26 to 54.50, 0 `<video>` elements throughout |
| N2 | The drawn checkbox is painted under the rating badge | Closed: card 0 checked reads 108.1 / 31.8 against the DOM's 109.1 / 29.5 |
| N3 | A truncated title can lose its ellipsis entirely | Closed: rightmost lit ink column, canvas against DOM, on the three overflowing titles: 245/245, 272/271, 247/242 |
| N4 | The source still lists Advanced Rating's button as not drawn | Closed: the console prints exactly `registered on SceneCardGrid` and `drawing the WebGL grid`, no `not drawn:` line; and 45 of 45 cards carry an `adv-favourite-btn` |

### N1 (round 3). The black lead-in. Closed.

The review's own steps: park the pointer on the gutter at (295, 500), move it to
the card's centre, screenshot the cover interior (card-relative 10,10, 253 by
110) with a `performance.now()` read per shot. Twenty-six samples per card over
1.6 to 1.9 s, mean interval 62 to 70 ms.

| card | scene | at rest | hovered cover | lowest of 26 over the first 1.5 s | against the hovered cover |
|---|---|---|---|---|---|
| 0 | 202 | 115.7 | 103.2 | **103.2** | **+0.0** |
| 1 | 419 | 102.8 | 102.7 | **102.7** | **+0.0** |
| 13 | 3086 | 136.0 | 134.5 | **134.5** | **+0.0** |
| 14 | 3087 | 127.0 | 128.4 | **128.4** | **+0.0** |

The full series for card 1, ms after the pointer landed:
`1:102.7 69:102.7 131:102.7 209:102.7 284:102.7 361:102.7 423:102.7 487:102.7
567:104.4 ... 1323:105.1 ... 1730:105.1`. Where round 3 read eight consecutive
samples at 4.6, there is now no sample below the cover at all.
`shots/n1-strip-4.png` is card 1 at rest and at 1, 284, 828 and 1730 ms: cover,
cover, cover, picture, picture.

A second run at 27 ms resolution over the first 700 ms, which is where the black
window lived, reads the same: card 0 nine samples at 103.2 then 110.2 upward,
card 1 nineteen samples at 102.7 then 104.4, card 13 eight at 134.5 then 147.7,
card 14 eight at 128.4 then 132.5. `preview.state()` after each hover reports
`offset: 0.8`, `drawn`, `loaded` and `attached` true, `failed: false`, `error:
null`, and `coverLum` 111.6, 103.6, 117.1 and 114.9, which are the lane's own
four numbers.

**The ten-hover proof passes.** Ten consecutive hovers on ten different cards,
a real move to the gutter between each, three clipped screenshots 500 ms apart:

| card | scene | rest | the three samples | MAD from its own rest cover | largest consecutive-frame MAD |
|---|---|---|---|---|---|
| 0 | 202 | 115.7 | 111.3 120.2 120.5 | 63.56 | 54.50 |
| 1 | 419 | 102.8 | 104.4 105.1 105.1 | 15.72 | 8.26 |
| 2 | 885 | 129.4 | 127.1 130.0 130.3 | 33.55 | 18.30 |
| 3 | 2466 | 121.1 | 148.0 130.1 130.5 | 34.65 | 23.46 |
| 4 | 2472 | 133.5 | 132.7 94.3 98.1 | 44.27 | 41.99 |
| 5 | 2475 | 136.3 | 134.2 138.5 138.4 | 23.67 | 20.14 |
| 6 | 2477 | 147.7 | 148.3 121.2 119.9 | 45.68 | 42.22 |
| 7 | 2479 | 97.7 | 97.1 83.4 86.8 | 39.91 | 37.23 |
| 8 | 2481 | 80.5 | 108.4 83.1 83.1 | 32.74 | 31.30 |
| 9 | 2484 | 121.4 | 119.8 120.9 121.0 | 9.35 | 6.26 |

All ten draw a moving picture; `held` across the whole ten-hover run rises only
from 1 to 2, so exactly two frames were refused in ten hovers. Card 4 is the
lane's own control that the floor does not refuse real content, and it is drawn
at 40 grey levels below its cover.

**Three properties the fix log did not claim and I checked anyway.**

- **A hover longer than the file.** Every preview on this page runs 9.02 to 9.21
  seconds and `loop` was removed, so a long hover crosses the manual restart. I
  held the pointer on card 0 for fourteen seconds and sampled once a second:
  `126.8 104.9 112.4 121.2 108.2 117.4 139.0 115.1 115.3 127.7 119.2 124.4
  128.6 117.4`. Never black, still moving after the restart, `paused: false` at
  the end, and `held` rose by exactly one, which is the restart's own t = 0
  frame being caught by the floor rather than drawn.
- **The floor does not refuse real content anywhere on this page.** Each of the
  first 24 scenes' previews was loaded off screen and seeked to 0.8 s and 3.0 s
  and read against its own cover and the floor the code would compute:
  **0 of 24 refused at either time**, and the tightest margin is scene 2479 at
  91.3 against a floor of 26.8, a factor of 3.4.
- **The property does not generalise, and a future reviewer should not use it
  as an acceptance test.** On performer 5's Scenes tab, card 0 (scene 103733)
  has a cover at 188.3 and a preview whose real content runs 107 to 144, so the
  hover legitimately drops 78 grey levels below the cover. Its floor is 48.3 and
  the frames are well above it, so this is content and not the defect. "Never
  dips below the cover" is true of the four cards the brief names and is not a
  law.

The fix also holds at 390: cards 0 and 1 read minima of 106.8 and 103.4 against
hovered covers of 106.8 and 103.4, `offset: 0.8` on both, zero errors.

### N2 (round 3). Every card's checkbox during a selection. Closed.

`/scenes?perPage=250` at 1440, dark, the review's own box (card-relative 10,12
to 38,40), a real press and release resolved at the control's own centre so the
browser's hit testing decides what was hit, then the pointer parked on the
gutter.

| build | card 4, no selection | card 4, card 0 selected | card 0, selected | card 4 hovered, card 0 selected |
|---|---|---|---|---|
| canvas (deployed) | 104.1 / **5.9** | 104.1 / **5.9** | 108.1 / 31.8 | 68.5 / **16.9** |
| DOM | 103.8 / **6.5** | 103.8 / **6.5** | 109.1 / 29.5 | 76.2 / **14.1** |

Card 4 with a selection running is identical to card 4 with no selection, to a
tenth of a grey level, which is what the DOM does and what 6.19 says. The
round-2 fix that put the checked card's own control on a cleared ground is
untouched (31.8 against the DOM's 29.5). The hover reveal still works. The
toolbar reads `1` and `aria-checked` is `true` on the control that was clicked,
so the selection really ran. These are the fix lane's numbers reproduced from
the live page, on a build I did not deploy.

The regression is not in this box. It is in the box you get to next: see new N1.

---

## 3. New findings, ranked by how often a user would hit them

### N1. The selection checkbox disappears the moment the pointer arrives on it. Build.

**Steps.** `/scenes?perPage=250`, 1440x1000, dark, switch on. Park the pointer
on the gutter at (295, 500). Move to card 0's centre (153, 226) and wait, then
move to the checkbox's own centre (41, 174) and wait. Screenshot the 28 px box
at viewport 27,159 after each step. Repeat approaching the checkbox directly
from the gutter without touching the card body first. Same three steps on the
DOM build, whose `.card-check` is at the identical place and size (17.5 by 17.5
at card-relative 15, 17.8, at both 1440 and 390).

**What happened.**

| step | canvas | DOM |
|---|---|---|
| at rest | mean **152.4**, sd **47.6** | mean 147.8, sd 45.4 |
| card body hovered | mean **98.4**, sd **27.2** | mean 81.1, sd 26.8 |
| pointer on the checkbox | mean **152.3**, sd **47.5** | mean **77.5**, sd **26.5** |
| pointer straight to the checkbox from the gutter | mean **152.3**, sd **47.5** | mean **77.4**, sd **26.0** |

The canvas's third row is its own first row to a tenth of a unit in both
statistics: nothing is drawn. `shots/cb-hover-grid.png` is those six crops, the
canvas above the DOM: star, checkbox, star; star, checkbox, checkbox. The
DOM's control reports `opacity: 1` in both hovered states.

It is worse during the bulk selection the control exists for. With card 0
selected, card 4's checkbox box reads 103.6 / 5.9 at rest, 68.0 / 16.8 with its
body hovered, and **103.6 / 5.9 with the pointer on the control** - so while
selecting a range, every checkbox you aim at goes out as you reach it.

The control is still hit-testable throughout (`elementFromPoint` at (41, 174)
returns `refract-scenegrid-check`, and a real click there selects the card and
takes the toolbar to `1` without navigating), so this is presentation, not
behaviour. That is what makes it a design defect rather than a broken control:
the user is asked to click a target that vanishes on approach.

**Why, from the source rather than guessed.** `renderer.ts` sets
`check.visible = this.selected || this.hovered`, and `hovered` has exactly two
sources, both on the hit rect: `hit.addEventListener('pointerenter', () =>
handle.setHover(true))` and the matching `pointerleave`. The checkbox is
appended to the card HOST, not to the hit, and `style.css` gives
`.refract-scenegrid-card > *` `pointer-events: auto`, so it is a sibling
painted above the hit. Arriving on it makes it the topmost hit-test result,
`pointerleave` fires on the hit, `setHover(false)` runs and the drawn circle
goes. Stash's own control is a CHILD of `.scene-card`, so `.scene-card:hover`
stays true and the DOM never has the problem.

The round-3 fix is what exposed it: `check.visible` used to carry a third term,
`selecting`, which was true for every card during a bulk selection and so kept
the control drawn under the pointer in exactly the case that matters. Dropping
that term was right (6.19 says the checkbox is invisible unless hovered or
checked, and the DOM agrees), and it left `hovered` as the only source.

**What should happen.** 6.19: "invisible until the card is hovered or it is
checked". Pointing at the checkbox is the most hovered a card can be. The
canvas should treat the card's own controls as part of the card for hover
purposes: bind `pointerenter`/`pointerleave` on the card host rather than the
hit, or have each control set the hover itself the way `focus`/`blur` already
do on the hit.

**Which rule.** 6.19 as written, and the template's test that every difference
from the theme's version is a documented decision or a finding. Nothing
documents this one.

**Frequency.** Every entry into selection mode by mouse, and every card in
every bulk selection. Build.

### N2. Crossing a performer circle, the O counter or Advanced Rating's button drops the card out of hover and stops the preview. Build.

**Steps.** Same page and width. Park on the gutter, then move to each of: the
card body (153, 200), the O counter (168, 267), a performer circle (39, 262),
Advanced Rating's favourite button (264, 168). After each, read
`__refractSceneGrid.preview.index` and screenshot the whole card
(viewport 12,142, 284 by 170). Same points on the DOM build.

**What happened.** Mean absolute channel difference of the whole card against
the same card at rest:

| pointer on | canvas | DOM |
|---|---|---|
| the card body | **62.93** | 36.87 |
| the checkbox | **61.65** | 36.80 |
| the O counter | **3.14** | 36.85 |
| a performer circle | **9.27** | 44.47 |

and the preview's own read-out, which is unambiguous:

| pointer on | `preview.index` / `attached` |
|---|---|
| card body | `0` / `true` |
| the checkbox | `0` / `true` |
| the O counter | `-1` / `false` |
| a performer circle | `-1` / `false` |
| Advanced Rating's favourite button | `-1` / `false` |

A horizontal sweep across card 0 at the height of the circles and pills
(y = 267), reading `index/attached` every 12 px, shows the flicker directly:

```
30:-1  42:-1  54:0  66:0  78:0/true ... 150:0/true  162:-1  174:-1  186:0/true ... 282:0/true
```

Two breaks in one straight move: the performer circle at 30 to 42 and the O
counter at 162 to 174. Each break detaches the sprite, so the picture snaps back
to the cover, the card un-lifts two pixels, the rating banner and tier ribbon
come back, the checkbox goes, and when the pointer clears the control the whole
200 ms hover delay and the lead-in seek run again.

The control the pointer is on gets no hover response of its own either. The
theme's `.stash-o-count` lights on hover (`background` 0.12 to 0.22 and
`box-shadow` 0 0 8px/0.2 to 0 0 14px/0.38), measured as the accent metric
`(R + B) / 2 - G` over the pill: DOM 29.27 at rest to **35.68** hovered, canvas
27.47 to **27.47**. The theme's performer avatar takes `border-color: accent`
and `box-shadow: 0 0 16px rgba(accent, 0.45)` on hover; the canvas circle does
not move.

**What should happen.** A pointer that is over a card is over the card. Same
root cause and same fix as N1: hover belongs on the card host, not on the hit.
The controls' own hover states are a second, smaller job once the card's is
right.

**Which rule.** 6.1's "hover does three things and only three" is not being
done at all on a third of the card's surface; 6.5, because an interactive
control with no hover response does not say it is one; and P4 in spirit, since
the DOM card never had this failure.

**Frequency.** Any horizontal mouse movement across a row at roughly two thirds
of the cover's height, which is where the circles and pills live. Build.

### N3. The two pill shadows are still drawn at 12 and 40 per cent of the DOM's, and the fix log's stated cause for its own residual cannot be right. Build, plus a ledger correction.

**Steps.** Reproduce the fix lane's own bench (its `pre-shadowrig.js`, seven
40 by 20 white bars on black, one screenshot, profiled outward), then a second
bench of my own (`pre-alphabench.js`) that varies only the fill's alpha, then
the in-situ profile on card 0.

**What happened.** The lane's bench reproduces: the fix is real and correct as
far as it goes.

| bar | the profile 0 to 11 px out | reach | MAE vs the DOM |
|---|---|---|---|
| DOM `0 0 8px` | 103.4 81.6 61.0 44.1 30.2 19.4 12.1 7.2 3.6 2.0 1.0 1.0 | 12 px | reference |
| canvas scale 1, `blur 8` | identical to the DOM | 12 px | **0.00** |
| canvas scale 2, `blur 8` (before) | 100.1 56.9 26.6 9.9 3.0 1.0 0 0 0 0 0 0 | 6 px | 14.10 |
| canvas scale 2, `blur 16` (shipped) | 103.2 81.4 60.9 43.9 30.1 19.1 11.9 7.1 3.6 1.9 1.0 0 | 11 px | **0.22** |

and the offset pair, profiled downward: `blur 8, offsetY 2` reaches 7 px against
the DOM's 14; `blur 16, offsetY 4` reaches 13 and lands at MAE **0.21**.

**But the radius was the smaller half of the error.** A canvas shadow is
painted with the SOURCE's alpha; a CSS `box-shadow` is not. Five cells, all on
black, all at the same rows, differing only in the fill:

| cell | interior | glow, 0 to 11 px out |
|---|---|---|
| DOM, fill alpha 1.00 | 255.0 | 103.4 81.6 61.0 44.1 30.2 19.4 12.1 7.2 3.6 2.0 1.0 1.0 |
| canvas, fill alpha 1.00 | 255.0 | 103.2 81.4 60.9 43.9 30.1 19.1 11.9 7.1 3.6 1.9 1.0 0 |
| DOM, fill alpha 0.12 | **31.0** | 103.4 81.6 61.0 44.1 30.2 19.4 12.1 7.2 3.6 2.0 1.0 1.0 |
| canvas, fill alpha 0.12 | **56.0** | **12.4 9.6 7.1 4.8 3.4 2.0 1.0 1.0 0 0 0 0** |
| canvas, 0.12 over an opaque underpaint | **31.0** | **103.2 81.4 60.9 43.9 30.1 19.1 11.9 7.1 3.6 1.9 1.0 0** |

`shots/alphabench-crop.png` shows it at a glance. The count pills are filled
`rgba(accent, 0.12)` under a `rgba(accent, 0.2)` shadow, so their glow is drawn
at **12 per cent** of the DOM's; the duration pill is filled `rgba(20,20,24,0.4)`
under `rgba(0,0,0,0.35)`, so its drop shadow is drawn at **40 per cent**. The
same effect also lifts the canvas pill's interior above the DOM's (56.0 against
31.0 on the bench), because the shadow is painted under the translucent fill
rather than behind an opaque one.

In situ, on card 0, profiling upward from the o-count pill's top edge over its
own 33 px of width, in accent units:

| row above the pill | 105 | 106 | 107 | 108 | 109 | 110 | 111 |
|---|---|---|---|---|---|---|---|
| DOM | 23.86 | 24.53 | 25.74 | 26.91 | 27.73 | 29.71 | **30.48** |
| canvas | 22.91 | 23.23 | 23.68 | 24.11 | 24.62 | 24.02 | **23.82** |

The DOM rises 6.6 accent units into the glow; the canvas rises 0.9 and then
falls back. The cover under both reads the same to within one unit (a control
band away from the pills is 10.33 on the DOM and 11.15 on the canvas), so this
is the glow and not the picture. Below the duration pill the DOM darkens the
cover by up to 12 grey levels more than the canvas over the first 8 px.

**The fix log's explanation for its own residual cannot be right, and neither
can the ledger row.** The log attributes the leftover 3.51 accent units to F12,
"the pills' missing backdrop blur". Read off the live DOM card,
`.stash-o-count` and `.stash-tag-count` compute `backdrop-filter: none`, and so
does every ancestor up to `.scene-card`; `08_misc_mid.css` gives them a
`box-shadow` and no filter. Only `.stash-duration-pill` has one
(`blur(10px) saturate(1.4)`). So F12 applies to one of the three pills, not to
the two the measurement was taken between, and the residual there is the shadow
alpha.

**What should happen.** Paint the shadow with an opaque pass and the fill
without one, which is the fifth bench cell: it restores the DOM's falloff
exactly (103.2 against 103.4 at the first pixel) and puts the interior back on
the DOM's own value (31.0 against 31.0). The ledger row should say "the
duration pill lacks the DOM's backdrop blur", and gain a second row for the
alpha, which applies to every canvas shadow in the family that is drawn under a
translucent fill.

**Which rule.** 10.3, "the computed style matches the intent, not just that the
rule shipped": the rule shipped, the number moved in the right direction, and
88 per cent of the effect is still missing. Build.

**Frequency.** Visible on every card that has an O count or a tag count, which
is most of them, as a slightly flatter pill. Low harm, and it is the second
round in a row that a measurement of this element has pointed at the wrong
cause.

### N4. `prefers-reduced-transparency` has no defined behaviour on this surface, where the sibling performer grid has one. Build.

**Steps.** `/scenes?perPage=250` at 1440, dark, switch on, with and without
`PROBE_MEDIA="prefers-reduced-transparency:reduce"`. Read the config signature,
then screenshot card 0 (viewport 10,140, 290 by 180) in each of the four
combinations of build and media feature and difference the pairs.

**What happened.** The signature is `t--s-----r------` with and without the
media feature, identical; `grep -c transparency grid-scenes/src/settings.ts
renderer.ts plate.ts` is `0, 0, 0`. In pixels:

| build | mean abs channel diff, base vs reduced transparency | at the card's rim rows |
|---|---|---|
| the theme's DOM card | **2.308** | **10.545** |
| the canvas card | 0.088 | 0.537 |

The canvas residual is the tier halo breathing between two runs, not a response.

The performer grid in the same bundle family already answers this condition:
`grid/src/settings.ts` carries a `reducedTransparency` field with a comment
that says a review found the signature could not carry the mode at all, and
`grid/src/renderer.ts` swaps the plain plate's wash from
`rgba(255,255,255,0.06)` to `rgba(28,28,30,0.95)` for it. `01_tokens.css` does
the same to `--glass-bg` for the DOM card. The scene grid has neither.

**What should happen.** P5 requires a defined behaviour in five conditions, and
"it disappears" is a valid answer while "nobody checked" is not. The answer is
already written down one directory across.

**Which rule.** P5, and 10.3's checklist line for the same condition.

**Frequency.** Only for users who set the OS preference, but for them it is the
whole grid. Build.

### N5. The duration pill's own text shadow is a third raw device-pixel shadow on the element the lane corrected, and it is missing from the follow-up list. Build.

`grid-scenes/src/plate.ts` line 542 writes `ctx.shadowBlur = 2` and
`ctx.shadowOffsetY = 1` for the duration pill's text, on the same R2-scaled
context as the two sites the lane multiplied twenty lines above. The live DOM
pill computes `text-shadow: rgba(0, 0, 0, 0.6) 0px 1px 2px`, so the canvas
draws it at half the radius and half the offset. The fix log's ledger entry
lists six other sites and does not list this one, and the comment it added at
the top of the file says "the two pill shadows below are ported straight from
the DOM's own `box-shadow`, so they take the factor", which is true and leaves
a reader believing the duration pill is finished.

Sub-pixel and under white text on a dark plate, so nothing is visibly wrong.
It belongs in the same ledger row as the other six rather than in a fix of its
own, and the row should name it so the lane that takes that work does not miss
it for the same reason this one did.

**Which rule.** The ledger's own accounting. Build.

**Frequency.** Not visible. Ranked last deliberately, and reported because the
follow-up list is the only record of what is left.

---

## 4. What passed, so the fix lane need not re-verify it

**Errors.** Zero uncaught errors and zero unhandled rejections in every run in
this review except the scene round trip, which produces the same three
environment errors with the switch on and with it off.

**Five cold reloads** of `/scenes?perPage=250` at 1440, identical every time:
1,011 document nodes, 45 hits, 45 checkboxes, 45 hosts, 46 performer links
(45 cards, one of which has two performers), 2 O buttons, 45
`adv-favourite-btn`, 45 `mv-add-btn`, canvas 1494 by 1120 in both CSS box and
backing store, 5 columns at 273.2, 6 glow textures, 45 covers drawn, signature
`t--s-----r------`, 0 `<video>` elements, 0 horizontal overflow, 0 errors, 1
swallowed write.

**Four mid-session gate flips**, driven by changing what `localStorage.getItem`
returns under the running 400 ms poll: 1,011 nodes with 45 hits and one canvas
on, 18,334 nodes with 250 DOM cards and 250 videos off, reversible every time,
`#root` alive with the same four children throughout, no orphan host or
checkbox left in either direction, 0 errors.

**Relayout**, 1440, 968, 807, 600, 390, 1600, 390, 1440 in one session:

| width | cols | card | canvas | hits = checkboxes | overflow | errors |
|---|---|---|---|---|---|---|
| 1440 | 5 | 273.20 | 1494 x 1120 | 45 | 0 | 0 |
| 968 | 3 | 304.67 | 1022 x 1120 | 24 | 0 | 0 |
| 807 | 3 | 251.00 | 861 x 1120 | 30 | 0 | 0 |
| 600 | 2 | 276.10 | 624 x 1120 | 18 | 0 | 0 |
| 390 | 2 | 171.10 | 414 x 964 | 26 | 0 | 0 |
| 1600 | 5 | 305.20 | 1654 x 1120 | 40 | 0 | 0 |
| 390 | 2 | 171.10 | 414 x 964 | 26 | 0 | 0 |
| 1440 | 5 | 273.20 | 1494 x 1120 | 45 | 0 | 0 |

`PROBE_RESIZE` on its own in both orders (`390x844,1600x1000` and
`1600x1000,390x844`) lands on the same numbers with 0 errors, which is the
breakpoint-crossing check the rig notes ask for.

**Tab cycles with all three grid switches on**, two full cycles per page, real
selector-resolved clicks on each visible tab:

| page | tabs | hits per tab | nodes per tab | cycle 2 | errors |
|---|---|---|---|---|---|
| performer 5 | Scenes, Galleries, Images, Groups, Appears With | 40 / 1 / 15 / 0 / 20 | 1399 / 934 / 991 / 884 / 1037 | identical | **0** |
| studio 505 | Scenes, Performers, Subsidiary Studios | 4 / 3 / 25 | 731 / 673 / 757 | identical | **0** |

Exactly one canvas is mounted on each tab and never two: scene grid on the
Scenes tabs, entity grid on Galleries, Images and Subsidiary Studios, performer
grid on Appears With and Performers. Returning to the Scenes tab restores 40
hits and 1,399 nodes. On the studio page the tab strip's nth indices are 0, 3
and 5, because Galleries, Images and Groups are present at zero size; a run
that clicks 0, 1, 2 clicks Scenes three times and reports a stable page for the
wrong reason.

**Navigation.** Away to `/performers` and back five times: the route, 45 hits,
45 covers and 1,017 nodes every time, no growth across the five. The scene
round trip: a real click at (153, 300) after a 2,400 px scroll opens
`/scenes/3148`, `history.back()` returns to `/scenes` at scroll **2400** with 65
hits and 65 covers restored, and ends with exactly the three environment errors,
which the DOM build also ends with.

**Selection and keyboard.** A real click on card 0's checkbox selects it
(`aria-checked` true, path stays `/scenes`, `.selected-items-info` reads `1`).
Space on a focused checkbox toggles it (`false` to `true`, and back with a
second press). Enter on a focused card navigates to `/scenes/2477`. Arrow keys
scroll the document 120 px for three presses on both builds, so the canvas
swallows none of them; an earlier reading of 0 was my own focus, not the grid.
Escape clears the selection on neither build, which is Stash's.

**Focus.** 45 hits, 0 reading-order inversions, every hit `tabIndex 0`, and the
house ring `rgb(192, 132, 252) solid 2px` at `outline-offset: 2px` with
`:focus-visible` matching on all four control types (hit, checkbox, O pill,
performer circle).

**The O counter.** Scene 202, behind the write guard: label "... , 9. Add one."
to "... , 10. Add one.", the hit rect grows from x 151.86 w 33.33 to x 148.31 w
36.88, the drawn number changes, and it survives a 4,000 px scroll away and
back. The swallowed body is
`mutation RefractSceneGridAddO($id: ID!) { sceneAddO(id: $id) { count } }` with
`{"id":"202"}`; the server still reads `o_counter: 9`.

**The queue href.** Ten canvas hrefs against the DOM build's ten, character for
character, on two deterministic list states: identical on `perPage=250`
(`/scenes/202?qsort=date&qsortd=asc&qfp=1&continue=true` and the nine after it)
and on `perPage=250&p=2` (`/scenes/4117?...&qfp=7&continue=true` and the nine
after it).

**Modes.** Light hands the page back to Stash's 250 DOM cards with
`[refract-scenegrid] falling back to the DOM grid: light mode`, `body` carrying
`refract-light`, 0 errors. Lite keeps the canvas, drops the glow textures to 0
and takes the signature to `tl-s-----r------`. Reduced motion keeps the glow at
6 and takes it to `t-ms-----r------`. Mean absolute channel difference between
two full-page screenshots one second apart with the pointer parked on the
gutter: base **14.180**, lite **0.000**, reduced motion **0.000**, which is
review 3's table to two decimals. With the pointer on a card the same three
read 14.36, 1.10 and 1.09, because the hover preview runs in all three; that is
the DOM's behaviour too and it is what makes the "0.000" claim fragile if the
next reviewer parks the pointer somewhere else.

**The empty result.** `/scenes?q=zzqqxxnothingmatches` renders the same 525
nodes on both builds, and the region below the toolbar differs by **0.000** mean
channel value. Stash's own blank list, unchanged by the grid. There is no empty
state at all on either build, which is section 9's open honesty and not this
switch's.

**The failed cover.** With every `/screenshot` image redirected to a 404 the
canvas mounts 45 cards and draws 0 covers, and the two builds render the same
card: an empty dark plate with the rating star, the tier ribbon, the studio
logo, the avatar, the pills and the title all intact, no broken-image glyph and
no retry on either (`shots/nocover-both.png`). 6.22's "failed deserves a retry
affordance" is unmet on both, which is a Refract-wide gap and not a divergence.

**Touch targets.** Checkbox 17.5 by 17.5, performer circle 26 by 26, O pill
33.33 by 15.7, at 1440 and at 390, and the DOM's are 17.5 by 17.5, 26 by 26 and
33.41 by 15.7 at the same widths. All below the 44 px floor, identically on both
builds, so it is the theme's card and not the canvas.

**Performance, re-measured independently.** The style-recalculation probe
CLAUDE.md's open issue specifies, median of five passes of thirty:

| | WebGL grid | DOM grid |
|---|---|---|
| median | **359.8 ms** | 2,481.7 ms |
| the five passes | 332.3 349.5 359.8 360.2 448.8 | 2350.5 2364.2 2481.7 2497.8 2623.4 |
| document nodes | 1,011 | 18,334 |
| `<video>` elements | **0** | 250 |

6.9x cheaper, in the band the last three rounds read.

**The write guard.** Every run's swallowed count is 1 (stash-tv's
`ConfigurePlugin`) except the O-counter run, which is 2.

---

## 5. The open ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that name this surface, re-checked
on this build.

- **"The performer grid canvas is the viewport's height."** Still true, and the
  split is right. At a 1440 by 1000 viewport, each measured on its own route
  with all three switches on: scene grid `.refract-scenegrid-canvas` 1494 by
  **1120** (60 px bleed each end), entity grid `.refract-eg-canvas` 1526 by
  **1080** (40 px each end), performer grid `.refract-grid-canvas` 1686 by
  **1000** (**none**). CSS box and backing store equal in all three.
- **"The scene grid's duration and count pills lack the DOM's backdrop blur."**
  Still open on the duration pill (interior 79.18 on the canvas against 88.20
  on the DOM). **The row's wording is wrong on the count pills**: `.stash-o-count`
  and `.stash-tag-count` compute `backdrop-filter: none` on the live DOM card,
  and no ancestor up to `.scene-card` has one. The row should name only the
  duration pill, and new N3 should become a second row.
- **"The scene grid snaps its hover fades where the DOM transitions them."**
  Confirmed with fresh timings. Banner box on card 0, ms after the pointer
  arrives: canvas 141.8 at rest, then **93.7 at 1 ms and flat**; DOM 133.7 at
  rest, then 116.7 at 49 ms, 94.6 at 494 ms, flat after. The canvas snaps, as
  the row says.
- **"Hover popovers behind a card's counts are absent on every canvas grid."**
  Confirmed, with a number: pointing at the theme's tag-count pill opens a
  portal listing all ten of the scene's tags as chips (11 visible popup nodes);
  the same pixels on the canvas have no hit element at all and open nothing.
  The performer circle is the exception, since the canvas link carries a native
  `title`.
- **"Canvas shadows are DEVICE pixels, not user units."** The two pill sites in
  `grid-scenes/src/plate.ts` are multiplied and correct; six further sites are
  not, as the row says, and **a seventh is missing from the list**: the duration
  pill's own text shadow at line 542 (new N5).

Rows this round adds:

- **A canvas shadow inherits the source's alpha; a CSS `box-shadow` does not.**
  Measured, with the remedy measured too (new N3). This is a property of the
  bake and not of one element, so every site in `grid-scenes/`, `grid/` and
  `grid-entities/` that draws a shadow under a translucent fill is drawing it
  weak. The lane that takes the six remaining device-pixel sites should carry
  this with it, or it will multiply the radius and leave the alpha, which is
  what happened here.
- **Hover is bound to the hit rect, not to the card**, so every control that is
  a sibling of the hit turns the card's hover off (new N1 and N2). This is
  scene-grid code; whether `grid/` and `grid-entities/` have the same shape was
  not measured by this lane.
- **`prefers-reduced-transparency` is unanswered in `grid-scenes/`** where
  `grid/` answers it (new N4).
- **The rig additions are done.** `PROBE_ACTIONS` is in the shared
  `tools/measure/probe.js` with the clipped screenshot, the selector-resolving
  click and the per-step timestamps, so the six-lane request the last three
  reviews carried can be closed. `PROBE_AUTOPLAY` is still not needed: four
  hover runs here played and drew frames with no flag.

---

## 6. Environment, so a reviewer does not re-find it

- `stashUserscriptLibrary7dJx1qPFork` throws `data.data.findScene.performers is
  not iterable` twice on every scene route.
- `ScenePlayer-*.js` throws `Cannot read properties of null (reading
  'querySelector')` once on the leaving half of a scene-page round trip. My
  round trip ends with exactly those three errors, on both builds.
- `stash-tv` writes `ConfigurePlugin` app-state on every page load; that is the
  "swallowed: 1" in every run.
- Six lanes' dev plugins are still installed beside the theme. One of them,
  `refract-studio-dev/dev-seed.js`, sets `refract.ownStudioPage` when the key is
  unset; `pre-clear.js` runs after it in my prescript order and the key read
  back as `null` on every studio run, so the owned studio page was OFF for the
  tab cycles above.
- Headless Chrome never starts Stash's own scene-card preview videos on this
  page: all 250 read `paused: true`, `readyState: 0`, `top: -9999px`. So the DOM
  grid's hover picture is not photographable here. It does not affect anything
  above: every hover number is the canvas's own drawn pixels, and every DOM
  comparison is of a still card.

---

## 7. What I could not exercise, and why

- **A headed browser.** Everything here is headless Chrome on the machine's real
  GPU at DPR 1. N1 and N2 are DOM-event behaviour rather than rendering, and
  both reproduce on two approach paths, so they are not headless artefacts, but
  a headed check would settle them in a minute.
- **Touch selection.** The long-press path was measured at 390 with touch
  emulation in rounds 1 and 2; I drove the mouse and keyboard paths only. It
  matters more than usual now: on a touch device there is no hover at all, so
  N1's checkbox is never drawn, and the long press is the only way in.
- **The bulk-edit hand-off.** With one card selected, `.selected-items-info`
  reads `1` and no edit control is visible in the toolbar on EITHER build (the
  toolbar scrolls horizontally at 1440, as both previous rounds recorded), and
  the visible button set is identical between the two, so the hand-off is
  Stash's own chrome and unchanged by the switch. I did not open the dialog.
- **The `duration / 4` lead-in cap.** Every preview in this library runs 9.02 to
  9.21 seconds, so the cap would need a preview under 3.2 s and there is none in
  the 24 I scanned. The 0.8 s branch is exercised on every hover.
- **A scene with no generated preview.** None in the first 24; the code path
  returns from `enter()` before anything is created, so the cover would stay.
- **The Classic scene-card fallback.** It needs Stash's own card-style setting
  changed, which is a write to the user's configuration. It takes the same
  `unsupportedReason` path light mode takes, and I verified light mode.
- **The interactive heatmap and speed overlay.** No funscripts in this library.
- **A group's scene list with real scenes.** The gate returns `group scene
  numbering` and this Stash still holds one group with `scene_count: 0`.
- **The zoom slider and the sort dropdown by pointer.** The toolbar scrolls
  horizontally at 1440; paging and sorting were driven by URL instead, which is
  the same prop change.

Evidence, screenshots and probe scripts are in this session's scratchpad under
`rv4-sg/` (`shots/cb-hover-grid.png` for N1, the sweep in `acts-sweep.json` for
N2, `shots/alphabench-crop.png` and `shots/bench.png` for N3,
`shots/rt/*.png` for N4, `shots/n1-strip-4.png` and `shots/n1b/` for round 3's
N1, `shots/n2on/` for round 3's N2, `shots/nocover-both.png` for the failed
cover, `shots/side-1440x1000.png` and `shots/side-390x844.png` for the two
builds side by side).
