# review3-scenegrid: the WebGL scene grid after fix round 2

Reviewed on the deployed build at `C:\Users\ethork\.stash\plugins\refract\`,
through the auth proxy on :9998, on the user's real database. The deployed
`refract.js` fingerprints `230306e40c49` (sha256, first twelve) and is
byte-identical to `entity-pages` at `8596f2a`; so are all six grid bundle
files, checked with `\r` stripped from both sides:

| file | deployed | `8596f2a` |
|---|---|---|
| `refract.js` | `39986e38` | `39986e38` |
| `grid-scenes/dist/refract-scenegrid.js` | `798c40fb` | `798c40fb` |
| `grid-scenes/dist/refract-scenegrid.css` | `d31627c1` | `d31627c1` |
| `grid/dist/refract-grid.js` | `bc1b2067` | `bc1b2067` |
| `grid-entities/dist/refract-entitygrids.js` | `892bb3a1` | `892bb3a1` |
| the two remaining CSS bundles | `3dc98649`, `cb0bf011` | the same |

`DEPLOYED_FROM.txt` ends `FULL TREE 8596f2a entity-pages (overseer, v1.25.0
candidate after fix round 2) 2026-09-07 04:35`. The branch has since moved to
`875d014`, but the two commits past `8596f2a` touch only docs, so every number
below is attributable to the deployed hash.

Switch `refract.webglSceneGrid`, seeded on `Storage.prototype` in a prescript
on every run, never relied on as a default. `PROBE_LANE=review3-scenegrid`,
port 9243, my own copy of `tools/measure/probe.js` and `stamped.sh` with the
port changed. Every run carried, in order, `pre-errs.js`, `pre-logs.js`,
`pre-guard.js`, `pre-clear.js`, then the seeds.

Two additions to my probe copy, both of which the ledger already asks be folded
into the shared harness (this is the fifth lane to write the first one):
`PROBE_ACTIONS`, a list of real input steps run between the settle and the
expression (pointer moves, clicks with modifiers, a selector-resolving real
click, wheel scrolls, resizes, key presses, clipped screenshots and in-page
evals, each recording into one `ACTS` line); and `PROBE_FLAGS` / `PROBE_AUTOPLAY`
for Chrome flags. `PROBE_AUTOPLAY` turned out not to be needed: the preview
element is muted, so headless Chrome plays it under the default policy, and
every hover measurement below was taken without the flag.

Nothing in the repo was changed except this file. Nothing was deployed. No
write reached the database: after the last run the server's
`{ configuration { ui } }` holds 52 `refract` keys and none of
`webglSceneGrid`, `webglPerformerGrid`, `webglEntityGrids`, any `own*` key,
`liteMode` or `lightMode`; scene 202 still reads `o_counter: 9`,
`rating100: 90`, and scene 419 `o_counter: 0`. The one `sceneAddO` the
O-counter test fired was swallowed and its body is quoted below.

---

## 1. Verdict

All four round-2 findings are closed and I read the fix lane's numbers without
using its scripts: ten consecutive hovers on ten cards each draw their own
scene's frames, the checkbox on a rated card now sits on a cleared ground at
the DOM's own contrast, all six overflowing titles keep their ellipsis inside
the clip, and `knownGaps()` is empty. Everything else I could drive is right:
selection and the toolbar count, the queue href character for character, the O
pill, the tab order and the house focus ring on every control, lite mode,
reduced motion, five cold reloads, four mid-session flips, a seven-step resize
through 390 and 1600 in both directions, two full tab cycles on performer 5 and
studio 505 with all three grid switches on, and a scene round trip with browser
back, all at zero errors, zero `<video>` elements and 6.8x cheaper style
recalculation than the grid it replaces. It is not yet safe as the DEFAULT, and
the single reason is that **hovering a card whose preview opens on black paints
a black rectangle over the cover for up to 0.75 seconds**: 9 of the first 20
scenes on this page have such a preview, so about half of all hovers blank the
card before the picture arrives.

What would embarrass the author first is that black rectangle, because it is
the same thing a user saw in round 1 (F1, "hovering blanks the cover to
black"), arriving now for a different reason and for a shorter time, and
because `preview.ts`'s own comment promises the opposite in writing: "Nothing
is drawn until a real frame has landed, so a hover can no longer replace the
picture with an empty rectangle." A black lead-in frame is a real frame, so the
guard passes and the picture still goes away.

---

## 2. Re-verification

Left column is `docs/briefs/review2-scenegrid/REVIEW.md`; the status is what I
measured on this build by that review's own steps.

| # | Round-2 finding | Status | Mine |
|---|---|---|---|
| N1 | The hover preview runs once per page load | **Closed** | |
| N2 | The drawn checkbox is painted under the rating badge | **Closed** | |
| N3 | A truncated title can lose its ellipsis entirely | **Closed** | |
| N4 | The source still lists Advanced Rating's button as not drawn | **Closed** | |
| F12 (round 1) | Duration and count pills lack the DOM's backdrop blur | **Still open**, deferred by ruling, ledger row carries the numbers | |

Round-1 findings spot-checked, since round 2 closed eleven of twelve:

| # | Round-1 finding | Status this round |
|---|---|---|
| F1 | Hovering blanks the cover to black | Closed as written, and **a shorter version of the same symptom is back**: see N1 below |
| F2 | One uncaught RangeError per hover | Closed: 0 errors across 10 hovers, 4 further hover runs and a 6-card fine-grained sweep |
| F3 | Selection impossible by mouse | Closed: hit-mapped the control pixel by pixel, 1 then 4 selected, toolbar reads `1` then `4` |
| F4 | Tier glow half as bright | Closed: canvas and DOM ranges overlap at all seven distances above the first row |
| F5 | Favourite heart vignette not drawn | Closed: drawn, same place, same colour |
| F6 | Advanced Rating's button on none of the canvas cards | Closed: 45 of 45 at every width in the resize sweep |
| F7 | O counter's drawn number never changes | Closed: 9 to 10, drawn and announced, survives a scroll away and back |
| F8 | Middle-click and copy-link lose the queue | Closed: hrefs identical to the DOM's on two deterministic list states |
| F9 | Lite mode does not quiet the grid | Closed: 0.00 change over one second, 0 glow textures |
| F10 | Tab order stops matching visual order after a scroll | Closed: 0 inversions fresh, after a 6,000 px scroll round trip and after an O click |
| F11 | Title truncation differs from the theme's | Closed with N3 |

### N1 (round 2). The hover preview runs once per page load. Closed.

Ten consecutive hovers on ten different cards, each a real pointer move to the
card's centre with a real move to the gutter at (295, 500) between them, three
clipped screenshots per card 500 ms apart so the spread covers one second,
`/scenes?perPage=250` at 1440x1000, dark.

Cover interior means, from the screenshots (card-relative box 60,58 to 180,96,
which clears the rating star, the tier ribbon, the studio logo and the pills):

| card | scene | rest | three samples over 1 s | spread within the second | spread including rest | src the element was pointed at |
|---|---|---|---|---|---|---|
| 0 | 202 | 116.7 | 121.7 123.8 116.7 | 7.12 | 7.13 | 202 |
| 1 | 419 | 96.9 | 101.8 104.5 87.1 | 17.34 | 17.34 | 419 |
| 2 | 885 | 106.4 | 111.4 113.1 113.9 | 2.43 | 7.47 | 885 |
| 3 | 2466 | 128.2 | 156.0 155.3 144.1 | 11.87 | 27.77 | 2466 |
| 4 | 2472 | 133.6 | 102.2 109.9 103.5 | 7.72 | 31.42 | 2472 |
| 5 | 2475 | 154.5 | 135.2 139.3 159.2 | 23.96 | 23.96 | 2475 |
| 6 | 2477 | 186.4 | 156.9 155.7 155.9 | 1.18 | 30.67 | 2477 |
| 7 | 2479 | 66.0 | 70.9 71.1 60.8 | 10.34 | 10.34 | 2479 |
| 8 | 2481 | 55.7 | 94.7 55.7 51.8 | 42.88 | 42.88 | 2481 |
| 9 | 2484 | 118.2 | 117.6 117.5 119.9 | 2.40 | 2.40 | 2484 |

Every card moves. Two of the ten (2 and 9) have a small spread in that
particular second, so the same frames were compared over the whole cover
instead, as mean absolute luminance difference over the card's inner box:
every card differs from its own rest cover by 6.51 to 60.83, and consecutive
frames inside the one-second window differ by up to 55.60, with a floor of
6.38 on card 9 and 28.77 on card 7. So all ten hovers draw a moving picture,
not a still.

`preview.state()` read after each hover reports `drawn: true, loaded: true,
attached: true` on all ten, with `ready: 4`, `paused: false`, `vw: 640`,
`failed: false`, `error: null` and the `src` attribute equal to the hovered
card's own scene on all ten. `document.querySelectorAll('video').length` is
**0** before, during and after; `window.__errs.length` is **0**; one swallowed
write (stash-tv's `ConfigurePlugin`).

Two further properties the fix log did not claim and I checked anyway: hovering
a card and then scrolling 600 px re-targets the preview to the card now under
the pointer (index 2, scene 885, becomes index 22, scene 3095, still
`attached: true`), and parking the pointer clears it (`index -1`,
`attached: false`). No stale sprite is left glued to a card that moved.

### N2 (round 2). The checkbox under the rating badge. Closed.

`/scenes?perPage=250` at 1440, dark, card 0, scene 202, rated 4.5, Diamond
tier. Real pointer moves; the 22 px box around the checkbox is card-relative
13,16 to 35,38 and the banner box is card-relative 7,7, 58 by 58.

| state | checkbox box, min to max | sd | banner box mean | ribbon box mean |
|---|---|---|---|---|
| canvas, at rest | 84.0 to 255.0 | 48.5 | 142.1 | 133.1 |
| canvas, card hovered | **43.0 to 156.0** | **27.4** | **103.6** | 100.4 |
| canvas, pointer on the checkbox | 44.0 to 200.0 | 37.1 | 112.0 | 94.4 |
| canvas, pointer parked again | 84.0 to 255.0 | 48.5 | 142.1 | 145.1 |
| DOM, card hovered (the fix lane's control) | 43.8 to 140.5 | 27.4 | 103.2 | |

The hovered canvas box is now a dark disc on a cover at the DOM's own standard
deviation to a tenth of a unit (27.4 against 27.4), where round 2 read 49.7
against 27.4. At rest the banner is unchanged to a tenth of a unit, which is
the regression check the fix lane named. The unrated control card 4 barely
moves in either build. `shots/n2-strip.png` and `shots/n2-cb-compare.png`.

Two things I measured that the review did not ask for, both correct: the
checkbox is hit-testable at rest as well as hovered (a 2 px hit map over the
control's box returns `refract-scenegrid-check` on a circle 15 to 32.5 by 17.8
to 35.3 card-relative, in both states), and it is the DOM's geometry exactly.
The DOM's `.card-check` reads `left: 7px`, `top: 7px`, `width: 17.5px`,
`border-radius: 50%`, offset parent `.card-controls`, giving card-relative
**15, 17.8, 17.5 by 17.5** at 1440 and the identical numbers at 390. The canvas
bakes at `CHECK_X 15`, `CHECK_Y 17.8`, `CHECK_SIZE 17.5`. A first reading of
mine said otherwise and was wrong: measuring the DOM control while the card is
hovered reads its 1.04 hover scale, which turns 17.5 into 18.21 and moves the
origin by about 5 px. Recorded here because the next reviewer will make the
same mistake.

The checked state matches too: both builds fill accent, draw Stash's own
`M2 6l3 3 5-5` tick and carry the glow (`shots/cbsel-both.png`).

### N3 (round 2), and F11's other half. The ellipsis. Closed.

Every card on the page whose title overflows its 251.59 px box, measured with
the live page's own font (700 12.88 px Albert Sans at 0.15456 px tracking) by
running both the old rule and the shipped rule against it:

| page, card | title | full width | old rule's tail, width | shipped rule's tail, width |
|---|---|---|---|---|
| p1 #1 | LoveRachelle2 ... | 353.0 | `...Hit And Scat…` 236.3 | unchanged 236.3 |
| p1 #2 | EllaGilbert ... | 407.7 | `...Bakery -…` 249.1 | unchanged 249.1 |
| p1 #5 | Excuse my old rusty ... | 455.0 | `...pls admire…` **259.3** | `...pls admi…` **247.3** |
| p2 #9 | daintywilder 05-05 ... | | `...37020170-…` 245.0 | unchanged 245.0 |
| p2 #19 | daintywilder 05-15 ... | | `...39708138-My…` **259.6** | `...39708138-…` **241.3** |
| p2 #22 | daintywilder 05-25 ... | | `...42277691-So…` **258.7** | `...42277691-S…` **251.3** |

Six of six now land inside the box; three of six did before. Those are the fix
lane's own numbers, reproduced from the live page rather than from its script.

In pixels, against what Chrome paints: `shots/n3-titles.png` is the title strip
of p1 #1, #2 and #5, DOM above canvas at 2x. All three read the same words and
all three end in an ellipsis, including "Excuse my old rusty toilet but pls
admi…", which round 2 photographed with no ellipsis at all. Rightmost lit ink
column relative to the card: 245 against 245, 271 against 272, and 242 against
247.

### N4 (round 2). The dead Advanced Rating claim. Closed.

`grid-scenes/src/settings.ts` `knownGaps()` returns `[]` and takes no
configuration; `grep -rn advRating grid-scenes/src` is empty, so the config
field went with it. On the live page the console prints exactly two
`[refract-scenegrid]` lines, `registered on SceneCardGrid` and `drawing the
WebGL grid`, and no `not drawn:` line. `docs/briefs/owned-scenegrid/BUILD_LOG.md`
now carries the correction at the paragraph that made the wrong claim.

### F12 (round 1). The pills' backdrop blur. Still open.

Not re-litigated. It is deferred by ruling, it needs the plate baked against
the cover rather than beside it, and the ledger row carries round 2's numbers
(0.88 against 0.89 correlation with the cover, canvas pill 4.4 luminance units
below the DOM's).

---

## 3. New findings, ranked by how often a user would hit them

### N1. Hovering a card blanks its cover to black for up to 0.75 s. Build.

**Steps.** `/scenes?perPage=250`, 1440x1000, dark, switch on. Park the pointer
on the gutter at (295, 500). Move it to a card's centre and hold. Screenshot
the card every 60 ms plus one `performance.now()` read per shot, so the
timings are wall clock from the moment the pointer arrives.

**What happened.** Cover interior mean (card-relative 10,10 to 263,120),
milliseconds after the pointer landed:

| card | scene | the samples, `ms:luminance` | black window |
|---|---|---|---|
| 0 | 202 | 40:105 139:105 232:105 **366:8 455:8** 555:34 648:106 741:107 ... | 366 to 555 ms |
| 1 | 419 | 37:104 141:104 235:104 340:104 434:104 525:104 **610:5 701:5 796:5 890:5 985:5 1078:5 1166:5 1260:5** 1363:105 | **610 to 1260 ms** |
| 13 | 3086 | 34:137 138:137 235:137 **319:10 414:22 509:34 606:52 701:64 795:76 890:95** 983:107 1074:150 | a 750 ms climb out of black |
| 14 | 3087 | 40:132 140:132 235:132 **318:10 411:21 510:32 601:49 695:60 791:71 885:87** 981:98 1071:135 | the same shape |

`shots/n1-black-strip.png` is card 1 at 37 ms, at 701 ms, at 1260 ms and at
1476 ms: cover, black, black, picture.

**Why, instrumented rather than guessed.** The cause is Stash's own generated
previews, and the grid's decision to start one at hover. Hooking the preview
element's draws records the first frame of card 1's hover at
`currentTime 0.940`, `readyState 4`, drawn luminance **0.1**: a genuine,
decodable, entirely black frame. Loading each preview separately and seeking
it confirms the file:

| scene | lum at t=0 | 0.4 | 0.8 | 1.2 |
|---|---|---|---|---|
| 202 | **0** | 113.3 | 116.2 | 117.2 |
| 419 | **0.5** | **0.5** | 103.7 | 103.5 |
| 3086 | **0** | 45.8 | 124.4 | 121.3 |
| 2472 | 113.6 | 111.2 | 93.4 | 103.2 |

Over the first 20 scenes on this page, **9 of 20 previews open on a fully black
frame** and one is still black at 0.4 s; all are lit by 0.8 s. So this is not a
rare scene, it is close to half of them.

Stash's own card does not show it, because it never starts a video at hover:
the card mounts its `<video>` at `top: -9999px`, an IntersectionObserver plays
it as soon as the card is on screen, and hover only slides it in after
`transition-delay: 0.2s`. By the time anyone points at a card, the element is
seconds past the lead-in. The canvas layer's whole point is that a grid at rest
decodes nothing, which is right, and the cost of that is that every hover
starts at `t = 0` where the black lives.

**What should happen.** A hover shows the scene, or it shows the cover. It
must not show a black rectangle, which is what round-1 F1 filed and what
`preview.ts`'s own comment says can no longer happen. The layer already refuses
to attach a sprite until a frame has landed; it needs the same refusal for a
frame that carries no picture, or a start offset past the lead-in, or a
cross-fade so the cover is what shows until the video has something to show.
Any of the three is cheap: the frame is already in a 2D canvas this code owns,
so "is this frame empty" is one `getImageData` on a small scaled copy, once
per hover rather than per frame.

**Which rule.** P5, because "it goes black" is not one of the five defined
behaviours; 6.22, because a resolving state should read as resolving and not as
a broken image; and P4 in spirit, since the DOM card never had this failure and
the canvas owns the state that introduced it.

**Frequency.** Roughly every second hover on this library, within seconds of
arriving on a scene list. Build.

### N2. The canvas draws every card's checkbox while a selection is running; the DOM draws only the hovered one's, and 6.19 as written agrees with the DOM. Design ruling.

**Steps.** `/scenes?perPage=250` at 1440, dark. Select card 0 by clicking its
checkbox, park the pointer on the gutter, look at card 4, which is neither
hovered nor checked.

**What happened.** Checkbox box (card-relative 10,12 to 38,40) on card 4:

| build | before any selection | with card 0 selected |
|---|---|---|
| canvas | mean 104.5, sd 6.0 | mean 99.9, **sd 18.4**, a drawn circle |
| DOM | mean 104.2, sd 6.5 | mean 104.2, **sd 6.5**, nothing drawn |

`shots/selmode-strip.png` is those four crops. The canvas reveals every
mounted card's checkbox the moment the selection is non-empty
(`hits.classList.toggle('is-selecting', selected.size > 0)` plus
`renderer.setSelecting`); Stash's own control stays at `opacity: 0` unless the
card is hovered or checked, and Refract's `03_cards.css` does not change that.

**What should happen.** One answer, in one place. `scenegrid-fixes`'
build log documents the divergence and cites 6.19 for it, but 6.19 says the
opposite in its first sentence: "invisible until the card is hovered or it is
checked". So either the rule gains a selection-mode clause and the DOM card
follows the canvas, or the canvas drops the behaviour. On its own it is
arguably the better affordance, which is exactly why it should be decided
rather than diverge; today the same library shows two different selection
modes depending on one switch.

**Which rule.** 6.19, and the template's own test that every difference from
the theme's version is a documented decision or a finding. This one is
documented as a decision and the document it cites does not support it, which
is the third state. Design ruling, then a one-line build change either way;
best carried as a ledger row rather than a fix lane's guess.

**Frequency.** Every bulk selection. Low harm, and the direction is defensible.

---

## 4. What passed, so the fix lane need not re-verify it

**Errors.** Zero uncaught errors and zero unhandled rejections in every run in
this review except the scene round trip, which produces the same three
environment errors with the switch on and with it off (below).

**Stability.** Five cold reloads of `/scenes?perPage=250` at 1440, identical to
the node every time: 1,009 document nodes, 45 hits, 45 checkboxes, 45 Advanced
Rating buttons, 45 hosts carrying `scene-card`, 2 O buttons, canvas 1494 by
1120 in both CSS box and backing store, 6 glow textures, 45 covers drawn,
signature `t--s-----r------`, 0 `<video>` elements, 0 errors, 1 swallowed write.

**Mid-session flips.** Four off-and-on cycles of the gate with a live relayout
after each: 1,009 nodes with 45 hits and 45 hosts on, 18,332 nodes with 250
Stash cards and 250 videos off, reversible every time, `#root` alive with the
same four children throughout, 0 errors, and no orphan host or checkbox left in
either direction.

**Relayout.** 1440, 968, 807, 600, 390, 1600, 390, 1440 in one session:

| width | cols | card | canvas | hits = checkboxes = plugin buttons | overflow | errors |
|---|---|---|---|---|---|---|
| 1440 | 5 | 273.20 | 1494 x 1120 | 45 | 0 | 0 |
| 968 | 3 | 304.67 | 1022 x 1120 | 24 | 0 | 0 |
| 807 | 3 | 251.00 | 861 x 1120 | 30 | 0 | 0 |
| 600 | 2 | 276.10 | 624 x 1120 | 18 | 0 | 0 |
| 390 | 2 | 171.10 | 414 x 964 | 26 | 0 | 0 |
| 1600 | 5 | 305.20 | 1654 x 1120 | 40 | 0 | 0 |
| 390 | 2 | 171.10 | 414 x 964 | 26 | 0 | 0 |
| 1440 | 5 | 273.20 | 1494 x 1120 | 45 | 0 | 0 |

`PROBE_RESIZE` was also run on its own in both orders (`390x844,1600x1000` and
`1600x1000,390x844`) and lands on the same numbers with 0 errors, which is the
breakpoint-crossing check the rig notes ask for.

**Selection and the toolbar count.** A real click on card 0's checkbox selects
it: `aria-checked` true, path stays `/scenes`, Stash's `.selected-items-info`
reads **1**. A shift-click on card 3's checkbox takes it to **4** and the
readout to **4**. Space on a focused checkbox toggles it on and off again
(`aria-checked` false to true to false); Enter on it does nothing, which is
native checkbox behaviour; Enter on a focused card navigates to
`/scenes/2477?qsort=date&qsortd=asc&qfp=1&continue=true`, identical to the DOM
card's Enter. Escape clears the selection on neither build, which is Stash's.

**The O counter.** Scene 202 on `/scenes?perPage=250`, behind the write guard:

| | before | after the click | after a 4,000 px scroll away and back |
|---|---|---|---|
| accessible label | "... , 9. Add one." | "... , 10. Add one." | "... , 10. Add one." |
| hit rect | x 151.86, w 33.33 | x 148.31, w 36.88 | x 148.31, w 36.88 |
| the drawn pill | **9** | **10** | **10** |

`shots/o-pill-3.png`. The swallowed body is the whole mutation:

```
{"query":"\n mutation RefractSceneGridAddO($id: ID!) {\n sceneAddO(id: $id) { count }\n }\n","variables":{"id":"202"}}
```

The server still reads `o_counter: 9`.

**The queue href.** Ten canvas hrefs against the DOM build's ten, character for
character, on two deterministic list states: `perPage=250` gives
`/scenes/202?qsort=date&qsortd=asc&qfp=1&continue=true` and the nine after it
on both, and `perPage=250&p=2` gives `/scenes/4117?...&qfp=7&continue=true` and
the nine after it on both. On the default `/scenes`, whose sort is randomised
per load so the two builds cannot be compared directly, the canvas href carries
the full filter term (`qfc=(%22type%22:%22path%22,...)`) as well as the sort and
the page.

**Tab order and focus.** Hit hosts in DOM order against reading order, counting
inversions: **0** on a fresh page, **0** after a 6,000 px scroll to the end of
the page and back, **0** after an O-counter click, 45 hits every time, every
one `tabIndex 0`, first four at top 147 and left 17 / 300 / 583 / 867 in all
three states. A real Tab walk inside the grid runs card, checkbox, O pill,
performer circle, Advanced Rating's button, next card, and every one of those
six carries `outline: 2px solid rgb(192, 132, 252)` at `outline-offset: 2px`
with `:focus-visible` matching.

**Tab cycles with all three grid switches on.** Two full cycles per page, real
selector-resolved clicks on each visible tab:

| page | tabs | cycle 1 | cycle 2 | errors |
|---|---|---|---|---|
| performer 5 | Scenes, Galleries, Images, Groups, Appears With | 40 / 1 / 15 / 0 / 20 | the same | **0** |
| studio 505 | Scenes, Performers, Subsidiary Studios | 4 / 3 / 25 | the same | **0** |

Node counts are identical between cycles too (1397 / 932 / 989 / 882 / 1035 and
729 / 671 / 755). Performer 5's Groups tab is visible with no count and mounts
no canvas, which is an empty list and not a gap.

**Lite mode and reduced motion.** Mean absolute channel difference between two
full-page screenshots one second apart, `/scenes?sortby=rating&sortdir=desc` at
1440:

| | change over 1 s | glow textures | signature |
|---|---|---|---|
| base | 14.32 | 6 | `t--s-----r------` |
| lite | **0.00** | 0 | `tl-s-----r------` |
| `prefers-reduced-motion: reduce` | **0.00** | 6 | `t-ms-----r------` |

A hover preview still runs in both, which is right: 5's own definition of lite
keeps animations and transitions, and no rule in `css/` stops the DOM card's
preview video under reduced motion either, so the two builds agree.

**Light mode.** Hands the page back to Stash's 250 DOM cards with
`[refract-scenegrid] falling back to the DOM grid: light mode`, `body` carrying
`refract-light`, 0 errors.

**The empty result.** `/scenes?q=zzqqxxnothingmatches` renders a blank list
under the toolbar, with the switch on and with it off, to a mean of 16.97 and a
max of 17 grey levels over the same 1440 by 760 region in both. Stash's own
empty state, unchanged by the grid.

**The scene round trip.** A real click on a card at (153.6, 300) after a 2,400
px scroll opens `/scenes/3148`; `history.back()` returns to `/scenes` at scroll
**2400** with 65 hits and 65 hosts restored. The DOM build does the same to the
pixel, and both end with exactly the same three errors, all environment (below).

**The tier halo.** Six frames per build 320 ms apart, mean channel value over
700 px of width at each distance above the first row's top edge:

| distance | canvas min / mean / max | DOM min / mean / max |
|---|---|---|
| 11 px | 42.1 / **43.3** / 45.5 | 41.8 / **46.7** / 49.0 |
| 14 px | 38.5 / **39.5** / 41.3 | 37.8 / **42.7** / 45.0 |
| 20 px | 37.3 / **38.1** / 39.4 | 36.0 / **40.2** / 42.2 |
| 26 px | 43.3 / **43.9** / 44.9 | 42.4 / **45.7** / 47.4 |
| 32 px | 36.4 / **36.9** / 37.7 | 35.4 / **38.1** / 39.6 |
| 40 px | 45.2 / **45.4** / 45.9 | 44.3 / **46.2** / 47.4 |
| 50 px | 31.8 / **32.0** / 32.3 | 31.1 / **32.6** / 33.7 |

The ranges overlap at every distance and both breathe. The direction has
flipped since round 2, which read the canvas 4 to 10 per cent hotter and this
round reads it 1 to 7 per cent cooler; both are inside what two independently
phased breathe cycles do, and the 50 px row still carries halo rather than a
hard edge, which is the 60 px bleed still working.

**The favourite vignette.** Scene 129340 on `/scenes?sortby=rating&sortdir=desc`,
five frames 400 ms apart, twinkle-coloured pixels as a percentage of the card:
canvas 6.3 / 6.5 / 6.4 / 6.5 / 6.8, DOM 8.1 / 7.8 / 8.9 / 7.4 / 6.5. Drawn, in
the same place and the same colour (`shots/fav-both.png`); the ranges overlap
and the canvas mean sits about 16 per cent below the DOM's, where round 2 read
it above. Same conclusion, opposite sign, so it is the sampling instant and not
a divergence.

**Performance, re-measured independently.** The style-recalculation probe
CLAUDE.md's open issue specifies (a custom property on `documentElement` plus a
`body.offsetHeight` read, thirty times), median of five passes,
`/scenes?perPage=250` at 1440:

| | WebGL grid | DOM grid |
|---|---|---|
| 30 passes, median | **271.4 ms** | 1,857.7 ms |
| the five passes | 264.3 270.3 271.4 288.2 362.4 | 1736.1 1759.9 1857.7 1884.5 2016.3 |
| document nodes | 1,011 | 18,334 |
| `<video>` elements | **0** | 250 |

6.8x cheaper, in the range the last two rounds read.

**The write guard.** Every run's swallowed count is 1 (stash-tv's
`ConfigurePlugin`) except the O-counter run, which is 2.

**The deferred tilt, measured because nothing had put a number on it.** The
theme's DOM card takes `matrix3d` with a 1.04 scale on hover, growing from
273.19 x 159.53 to 284.15 x 165.93 and shifting up and left; the canvas card
lifts 2 px and does not grow (`shots/scale-grid.png`, and the top-edge profile
moves two rows). That is the 3D tilt, which every scenegrid log lists as
deliberately not ported, and the host sets `_stashTilt` so refract.js binds
none. Not a finding; recorded so the next round does not measure it again.

---

## 5. The open ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that name this surface, re-checked
on this build:

- **"The performer grid canvas is the viewport's height."** Still true, and the
  split the fix lane made is correct. At a 1440 by 1000 viewport with all three
  switches on: scene grid `.refract-scenegrid-canvas` 1494 by **1120** (60 px
  bleed each end), entity grid `.refract-eg-canvas` 1526 by **1080** (40 px
  each end), performer grid `.refract-grid-canvas` 1686 by **1000**
  (**none**). CSS box and backing store are equal in all three. The width in
  the ledger row for the performer grid (1494) is the scene grid's; on
  `/performers` it is 1686, which is that page's own card width and not a
  change.
- **"The entity grids' 40 px bleed is enough."** Confirmed as a number
  (1526 by 1080 at a 1000 px viewport); not re-measured in pixels, since it is
  the entity lane's row and round 2 measured it.
- **"The scene grid's duration and count pills lack the DOM's backdrop blur."**
  Still open, still deferred, not re-litigated.
- **"The scene grid snaps its hover fades where the DOM transitions them."**
  Confirmed, with the timings the row lacked. Banner box mean on card 0 after
  the pointer arrives: canvas 142.0 at rest, **96.1 at the first sample and
  flat after it**; DOM 133.4 at rest, then 113.8, 99.1, 96.7, 96.7, so it eases
  over roughly 180 ms. The canvas snaps, as the row says.
- **"Hover popovers behind a card's counts are absent on every canvas grid."**
  Unchanged; the performer circles carry a native `title` and no themed
  popover.
- **"`docs/briefs/owned-scenegrid/BUILD_LOG.md` says Advanced Rating is not
  installed here."** **Closed.** The correction is in the file at the paragraph
  that made the claim.

Rows this round adds:

- **N2 above**: 6.19's wording and the canvas's selection-mode reveal disagree,
  and the disagreement is documented as a decision citing the rule that
  contradicts it. One ruling closes it.
- **The rig additions, for the fifth time.** `PROBE_ACTIONS` (real pointer
  moves, modifier clicks, a selector-resolving real click, wheel scrolls,
  resizes, keys, clipped screenshots and in-page evals) has now been written
  privately by review2-scenegrid, scenegrid-fixes-2, studio-fixes-2 and this
  lane. A hover surface cannot be reviewed without it and neither can a
  selection surface. The clipped screenshot in particular is what made the
  black-flash timing in N1 measurable at 60 ms resolution. It belongs in
  `tools/measure/probe.js`, and the instrumentation prescripts (a media-element
  draw hook, a preview-file scanner) belong beside `pre-guard.js` in the shared
  scratchpad set.
- **`PROBE_AUTOPLAY` is not needed on this rig.** Two lanes have now added
  `--autoplay-policy=no-user-gesture-required` to a private probe copy for the
  scene grid. The preview element is `muted`, and Chrome's muted-autoplay
  allowance covers it: ten hovers played and drew frames with the flag absent.
  Worth writing down so the third lane does not add it again.

---

## 6. Environment, so a reviewer does not re-find it

Confirmed again this round, with the switch off as well as on:

- `stashUserscriptLibrary7dJx1qPFork` throws `data.data.findScene.performers is
  not iterable` twice on every scene route.
- `ScenePlayer-*.js` throws `Cannot read properties of null (reading
  'querySelector')` once on the leaving half of a scene-page round trip. My
  round trip ends with exactly those three errors on both builds.
- `stash-tv` writes `ConfigurePlugin` app-state on every page load; that is the
  "swallowed: 1" in every run.
- Six lanes' dev plugins are still installed beside the theme.

New for this list: **headless Chrome never starts Stash's own scene-card
preview videos on this page.** All 250 read `paused: true`, `readyState: 0`,
`currentTime: 0`, `top: -9999px`, and stay there over 1.2 s. So the DOM grid's
hover picture is not photographable here, and any "the theme's grid plays a
video on every card" claim made on this rig should be read carefully. It does
not affect N1: N1's evidence is the canvas's own drawn pixels, the preview
element's `currentTime` at the first draw, and the preview files themselves.

---

## 7. What I could not exercise, and why

- **A headed browser.** Everything here is headless Chrome on the machine's
  real GPU at DPR 1. N1 reproduces on four cards across three independent runs
  and its cause is in the files rather than in the renderer, so it is not a
  headless artefact, but a headed check would settle it in a minute.
- **The theme's own hover picture.** Per the environment note above, Stash's
  250 DOM preview videos never start on this rig, so the DOM control for N1 is
  argued from Stash's mount-time start rather than photographed.
- **A scene with a genuinely missing cover.** Nothing this round touched cover
  loading and round 1 already produced the state by blocking `*/screenshot*`.
- **The interactive heatmap and speed overlay.** No funscripts in this library.
- **A group's scene list with real scenes.** The gate returns
  `group scene numbering` and this Stash still holds one group with
  `scene_count: 0`.
- **The Classic scene card fallback.** It needs Stash's own card-style setting
  changed, which is a write to the user's configuration; round 2 verified it
  and the gate is the same `unsupportedReason` path light mode takes, which I
  did verify.
- **The zoom slider and the sort dropdown by pointer.** The toolbar scrolls
  horizontally at 1440, as both previous rounds recorded; paging and sorting
  were driven by URL instead, which is the same prop change.
- **Touch selection.** The long-press path was measured in round 1 and round 2
  at 390 with touch emulation; I drove the mouse and keyboard paths only.

Evidence, screenshots and probe scripts are in this session's scratchpad under
`rv3-sg/` (`shots/n1-black-strip.png` and `shots/tb-*.png` for the new N1,
`shots/n2-strip.png`, `shots/n2-cb-compare.png` and `shots/cbsel-both.png` for
round 2's N2, `shots/n3-titles.png` for N3, `shots/selmode-strip.png` for the
new N2, `shots/o-pill-3.png` for F7, `shots/fav-both.png` for F5,
`shots/scale-grid.png` for the deferred tilt).
