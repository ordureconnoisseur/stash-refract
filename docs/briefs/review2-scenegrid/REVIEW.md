# review2-scenegrid: the WebGL scene grid after fix round 1

Reviewed on the deployed build at `C:\Users\ethork\.stash\plugins\refract\`,
through the auth proxy on :9998. `DEPLOYED_FROM.txt` tail is
`FULL TREE 8f08057 entity-pages (overseer, v1.25.0 candidate after fix round 1)
2026-09-07 01:03`. The deployed `refract.js` fingerprints `d6c1ea5fd22f` and all
three grid bundles (`grid-scenes`, `grid`, `grid-entities`) were verified
byte-identical to the repo's committed dists with `\r` stripped from both
sides, so every number here is attributable to a hash.

Switch `refract.webglSceneGrid`, seeded and pinned on `Storage.prototype` in a
prescript on every run, never relied on as a default. `PROBE_LANE=review2-scenegrid`,
port 9243, my own copy of the harness. Every run carried, in order,
`pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js`, then the seeds.

Additions to my probe copy, since the review of a hover surface cannot be done
without them: `PROBE_ACTIONS`, a list of real input steps run after the settle
(`Input.dispatchMouseEvent` moves and clicks with modifiers,
`Input.dispatchTouchEvent` holds, a selector-resolving real click, scroll,
resize, keys, timed screenshots, in-page evals); `PROBE_AUTOPLAY`;
`PROBE_TOUCH` (device metrics plus touch emulation); `PROBE_MEDIA`
(`Emulation.setEmulatedMedia`); `PROBE_CHROME_FLAGS`; `PROBE_SHOT2`.

Nothing in the repo was changed except this file. Nothing was deployed. No
write reached the user's database: after the last run the server's
`{ configuration { ui } }` holds 53 `refract` keys and none of `webglSceneGrid`,
`webglPerformerGrid`, `webglEntityGrids` or any `own*` key, `liteMode` and
`lightMode` are absent, and scene 202 still reads `o_counter: 9`. The one
`sceneAddO` the O-counter test fired was swallowed, and its recorded body is
quoted under F7 below.

---

## 1. Verdict

Eleven of the twelve round-1 findings are closed and I read the same numbers
the fix lane did without using its scripts, the grid is still 6.5x cheaper than
the DOM grid on the measurement this rebuild exists for (style recalculation
median 289.6 ms against 1,891.9 ms, 1,015 document nodes against 18,338, zero
`<video>` elements against 250), and the whole selection path, the queue link,
the tier halo, the favourite vignette and the third-party favourite button now
match the theme's own grid. It is not safe as the default, and the single
reason is that **the hover preview runs exactly once per page load**: from the
second hover onward the grid loads the previously hovered scene's preview URL
and draws no frame at all, so every card after the first shows a still cover
for as long as you hold the pointer on it.

What would embarrass the author first is that defect sitting directly under the
switch's own settings copy, which promises "one hover preview at a time instead
of a video for every card on screen"; second is that on a rated card the newly
drawn selection checkbox is painted underneath the rating star badge, because
the canvas does not fade the badge on hover the way `03_cards.css` does, so the
control the fix lane added is invisible on exactly the pages where every card is
rated.

---

## 2. Re-verification of round 1

The numbers in the left column are `docs/briefs/review-scenegrid/REVIEW.md`;
the right column is what I measured on this build by that review's own steps.
My own numbering for anything left open is in the last column.

| # | Round-1 finding | Status | Mine |
|---|---|---|---|
| F1 | Hovering blanks the cover to black | **Closed**, and one new defect behind it | N1 |
| F2 | One uncaught RangeError per hover | **Closed** | |
| F3 | Selection impossible by mouse or touch | **Closed**, with the drawn box occluded on rated cards | N2 |
| F4 | Tier glow half as bright, a third as saturated | **Closed** | |
| F5 | Favourite heart vignette not drawn | **Closed** | |
| F6 | Advanced Rating's button on none of the canvas cards | **Closed**, one dead claim left in the source | N4 |
| F7 | O counter's drawn number never changes | **Closed** | |
| F8 | Middle-click and copy-link lose the queue | **Closed** | |
| F9 | Lite mode does not quiet the grid | **Closed** | |
| F10 | Tab order stops matching visual order after a scroll | **Closed** | |
| F11 | Title truncation differs from the theme's | **Half closed**: the width matches, the ellipsis does not | N3 |
| F12 | Duration and count pills lack the DOM's backdrop blur | **Still open**, deliberately deferred by the fix lane | |

Plus the fix lane's own twelfth item, the tab-mount `createRadialGradient` and
`createLinearGradient` throws reported by the owned-pages and owned-studio
reviews: **closed**, measured below.

### F1. The black hover cover. Closed.

Held a real pointer on card 0 of `/scenes?perPage=250` at 1440x1000, dark, and
sampled the cover interior every 500 ms for six seconds, with card 1 in the same
frames as a control:

| | rest | 0.5 s | 1 s | 1.5 s | 2 s | 2.5 s | 3 s | 4 s | 5 s | 6 s |
|---|---|---|---|---|---|---|---|---|---|---|
| hovered card | 116.4 | 49.1 | 120.9 | 105.5 | 131.7 | 136.5 | 135.5 | 118.5 | 120.5 | 127.1 |
| control card | 102.9 | 102.9 | 102.9 | 102.9 | 102.9 | 102.9 | 102.9 | 102.9 | 102.9 | 102.9 |

Luminance moves over a 87-unit range while the control does not move at all,
which is what a preview looks like; the 49.1 at 0.5 s is a genuine darker frame
of that scene, not a blank (`shots/cmp-500.png`). The cover is restored when the
pointer leaves, and nothing on the card is removed during the preview: the
rating star, the tier ribbon, the counts, the duration and the title are all
still drawn. `document.querySelectorAll('video').length` is 0 before, during and
after.

The round-1 finding as written is closed. What the fix lane's own table claims
beside it, "20 of 20 cards drew a frame", is not what this build does; see N1.

### F2. The RangeError. Closed.

Twenty cards hovered in turn for 700 ms each, then a twenty-step pointer sweep
across one row with no pause, with `window.addEventListener('error')` installed
before the page's first script. `window.__errs.length` is **0** after every one
of the twenty hovers and 0 at the end. Run twice, same result. Zero
`<video>` elements throughout.

### F3. Selection. Closed for both routes.

Mouse, `/scenes?perPage=250` at 1440:

| | before (round 1) | now |
|---|---|---|
| topmost element at card-relative 15, 17.8 | the card anchor | `refract-scenegrid-check`, `BUTTON`, `role="checkbox"` |
| clicking there | opened `/scenes/419` | selects; `location.pathname` stays `/scenes` |
| `aria-checked` after the click | no such node | `true` |
| Stash's `.selected-items-info` | absent | **`1`**, with Select None and Select All |

The checkbox is 17.5 by 17.5 at card-relative 15, 17.8, the DOM's own geometry
to the pixel, on all three cards sampled. Select All takes it to **250** and the
readout to `250`, Select None clears it, and a shift-click three cards along
gives **4** selected. The theme's own grid, same steps, same page, gives
`1`, `250`, cleared, `4`. Escape does not clear a selection in either build, so
that is Stash's behaviour and not a gap.

Touch, 390x844 with touch emulation and `mobile: true`: a 900 ms hold on a card
selects it (`aria-selected` 1, `is-selecting` set, path unchanged) and a 150 ms
tap on the next card toggles that one (2 selected) while selection is running.

### F4. The tier glow. Closed.

Default page's first row, the Diamond card, six frames per build 320 ms apart so
the breathe phase is visible as a range. Mean channel value over 700 px of width
at each distance above the card's top edge:

| distance | canvas min / mean / max | DOM min / mean / max |
|---|---|---|
| 11 px | 42.6 / **47.7** / 51.7 | 37.7 / **42.8** / 49.0 |
| 14 px | 38.9 / **43.1** / 46.4 | 34.4 / **39.0** / 45.0 |
| 20 px | 37.6 / **40.7** / 43.1 | 33.5 / **37.2** / 42.2 |
| 26 px | 43.5 / **45.9** / 47.7 | 40.1 / **43.1** / 47.4 |
| 32 px | 36.6 / **38.4** / 39.9 | 33.5 / **36.1** / 39.6 |
| 40 px | 45.3 / **46.4** / 47.4 | 42.6 / **44.7** / 47.4 |
| 50 px | 31.8 / **32.8** / 33.6 | 29.9 / **31.4** / 33.7 |

Chroma 12 px above the card, six frames: canvas 6.64 to 9.39, DOM 5.54 to 8.94.
Round 1 read 2.9 against 9.3. The canvas's range overlaps the DOM's at every
distance and its mean sits 4 to 10 per cent above, which is inside what two
independently breathing builds do; the direction has reversed from 1.6x to 2.2x
darker, which is the finding.

The vertical clip is gone with it: the canvas surface is 1494 by **1120** at a
1440 by 1000 viewport, a 60 px bleed at each end, and the 32 px and 50 px rows
above now read 38.4 and 32.8 against the DOM's 36.1 and 31.4 rather than the
identical-to-a-hundredth pair that a hard clip produced.

### F5. The favourite vignette. Closed.

Scene 129340 on `/scenes?sortby=rating&sortdir=desc`, which the theme's grid
marks `.refract-favourite` with a `.refract-heart-particles` layer. Twinkle
coloured pixels as a percentage of the card's outer band, with the neighbouring
card as a control because its own cover is pink:

| | favourited card | control card |
|---|---|---|
| canvas | **17.4 %** | 14.7 % |
| DOM | **12.0 %** | 7.7 % |

The vignette is drawn, in the same place and the same colour
(`shots/fav-c-129340.png` against `shots/fav-d-129340.png`); the canvas reads a
little hotter than the DOM, in the same direction as the halo.

### F6. Advanced Rating's favourite button. Closed.

`document.querySelectorAll('.adv-favourite-card-btn').length` is **45 of 45**
live cards on the canvas grid, 250 of 250 on the DOM grid. The button sits at
card-relative 239.2, 6, 28 by 28, `opacity: 0` at rest and drawn on hover, which
is the plugin's own `.scene-card:hover` reveal working because the host is the
element under the pointer; `elementFromPoint` at its centre returns a `path`
inside its own SVG, so it is hit-testable. Multiview's `mv-add-btn` is in the
same host and correctly `display: none` until picking mode.

The host itself is clean and I checked the things the fix lane said would break
if it were not: `position: absolute`, transparent background, no box-shadow, no
transform, `pointer-events: none` with the children re-enabling, `data-stash-sc="1"`
and `_stashTilt` both set so refract.js appends no glare overlay and binds no
tilt, zero `.stash-performer-circles` inside it, and the first ten hosts at x
17 / 300.2 / 583.4 / 866.6 / 1149.8 on two rows, so nothing walks diagonally.

The console line the round-1 review objected to is gone. One dead claim remains
in the source; see N4.

### F7. The O counter's drawn number. Closed.

`/scenes?perPage=250`, behind the write guard, scene 202:

| | before the click | after | after a 4,000 px scroll away and back |
|---|---|---|---|
| accessible label | "... , 9. Add one." | "... , 10. Add one." | "... , 10. Add one." |
| hit rect | x 151.86, width 33.33 | x 148.31, width 36.88 | x 148.31, width 36.88 |
| the DRAWN pill | **9** | **10** | **10** |

`shots/o-pill-3.png` is the three crops side by side. The guard swallowed the
write and recorded its body, which is the whole mutation:

```
{"query":"\n mutation RefractSceneGridAddO($id: ID!) {\n sceneAddO(id: $id) { count }\n }\n","variables":{"id":"202"}}
```

The server still reads `o_counter: 9` for scene 202.

### F8. The anchor's href. Closed.

Ten cards compared one by one against the DOM card for the same scene, on three
different list states. Identical in every case, `continue=true` included:

| page | canvas | DOM |
|---|---|---|
| `perPage=250` cards 1 to 10 | `/scenes/202?qsort=date&qsortd=asc&qfp=1&continue=true` and the nine after it | the same ten |
| `perPage=250&p=2` | `/scenes/4117?...&qfp=7&continue=true` | the same |
| `perPage=20&p=3` | `/scenes/3113?...&qfp=2&continue=true` and the nine after it | the same ten |

A real left click still pushes the queue link through the router
(`/scenes/3155?qsort=date&qsortd=asc&qfp=3&continue=true`) and browser back
restores the list at exactly the scroll it left (2400 to 2400) with the same 65
hit rects.

### F9. Lite mode. Closed.

Mean absolute channel difference between two full-page screenshots one second
apart, on `/scenes?sortby=rating&sortdir=desc` at 1440:

| | change over 1 s |
|---|---|
| canvas, base | 15.92 |
| canvas, lite | **0.00** |
| DOM, lite | **0.00** |
| canvas, `prefers-reduced-motion` forced | **0.00** |

The float is stopped and the ticker is stopped with it.

### F10. Tab order. Closed.

Hit hosts in DOM order against reading order, counting inversions:

| state | cards | inversions | first four |
|---|---|---|---|
| fresh page | 45 | **0** | top 147, left 17 / 300 / 583 / 867 |
| after scrolling to the end of 250 scenes and back | 45 | **0** | top 147, left 17 / 300 / 583 / 867 |
| after an O-counter click | 45 | **0** | top 147, left 17 / 300 / 583 / 867 |

Round 1's after-scroll state was 45 rects beginning at top 853 with one
inversion. Every hit carries `tabIndex 0`, and the focus ring on the card, the O
button and the performer circles is `outline: 2px solid rgb(192, 132, 252)` at a
2 px offset with `:focus-visible` matching, once the page has seen a real Tab.

### F11. Title truncation. Half closed. See N3.

Rightmost lit ink column relative to the card, on the three titles out of 45 on
this page that overflow their 252 px box:

| card | DOM | canvas |
|---|---|---|
| "LoveRachelle2 ..." | 254.8 | 255.8 |
| "EllaGilbert ..." | 270.6 | 254.6 |
| "Excuse my old rusty ..." | 255.0 | 256.0 |

The width budget now agrees. What the title says does not, on one of the three;
that is N3.

### F12 (the round-1 numbering). The pills' backdrop blur. Still open.

The fix lane lists it under "What this lane did not do" and says it needs the
plate baked against the cover. Corroborated rather than re-litigated: across 20
cards the drawn pill interior correlates with the cover behind it at 0.88 on the
canvas and 0.89 on the DOM, so the transparency is there in both, and the
canvas pill's mean sits 4.4 luminance units below the DOM's. That is the "flatter
and a shade darker" the round-1 review described, unchanged.

### The fix lane's F12: tab-mount throws. Closed.

Two full tab cycles per page, all three grid switches on
(`webglSceneGrid`, `webglPerformerGrid`, `webglEntityGrids`), `window.onerror`
captured before the page's first script:

| page | tabs exercised | errors, cycle 1 | errors, cycle 2 | hit counts |
|---|---|---|---|---|
| studio 505 | Scenes, Performers, Subsidiary Studios | **0** | **0** | 4 / 3 / 25, identical both cycles |
| performer 5 | Scenes, Galleries, Images, Appears With | **0** | **0** | 40 / 1 / 15 / 20, identical both cycles |

Those are the fix lane's own hit counts. Studio 505's Galleries, Images and
Groups tabs are `display: none` with a zero count, which is Stash's own
behaviour and not something the grid can reach.

---

## 3. New findings, ranked by how often a user would hit them

### N1. The hover preview runs once per page load, then never again. Build.

**Steps.** `/scenes?perPage=250`, 1440x1000, dark, grid on, `PROBE_AUTOPLAY`.
Park the pointer in the right gutter at (1433, 500), which is over no card.
Hover card 2 for 3 s, park, hover card 0 for 3 s, park, hover card 2 again for
3 s, park, hover card 3 for 3 s. Screenshot every 800 ms and measure each card's
cover interior.

**What happened.** Only the first hover of the page draws anything.

| leg | card hovered | scene | rest | four samples while hovering | spread |
|---|---|---|---|---|---|
| A | card 2 | 885 | 130.6 | 133.9 130.8 127.0 130.9 | **6.9** |
| B | card 0 | 202 | 116.4 | 115.1 115.1 115.1 115.1 | **0.0** |
| C | card 2 | 885 | 130.6 | 128.2 128.2 128.2 128.2 | **0.0** |
| D | card 3 | 2466 | 123.9 | 123.4 123.4 123.4 123.4 | **0.0** |

It does not recover with time: a second hover held on an untiered card for
**14 seconds** reads 123.4 at every one of twelve samples 1.2 s apart. It is not
the card, because card 2 previews in leg A and is dead in leg C. It is not the
rig, because the theme's own grid on the same page, same rig, plays a video on
**every one of ten** cards hovered in turn (`playing: 1` on each, cover
luminance moving by 9.3, 2.4, 1.4, 26.8, 50.5, 2.2, 24.3, 12.8, 29.9 and 1.2 at
0.9 s).

**The cause, handed over rather than guessed at.** I hooked
`HTMLMediaElement.prototype.src`, `play`, `pause` and
`requestVideoFrameCallback` in a prescript before the page's first script. The
element plays and decodes frames on every leg; what is wrong is which video it
loads. The `src` is one hover behind, from the second hover onward:

```
MARK A  (hover card 2, scene 885)   play +1853  /scene/885/preview    frames 1..161   picture moves
MARK B  (hover card 0, scene 202)   play +9567  /scene/885/preview    frames 181..301 picture frozen
MARK C  (hover card 2, scene 885)   play +17270 /scene/202/preview    frames 321..381 picture frozen
MARK D  (hover card 3, scene 2466)  play +24984 /scene/885/preview    no frames       picture frozen
```

Every leg after the first loads the *previously* hovered card's preview URL, and
in legs B, C and D no card on the page changes by more than the tier float. So
frames arrive and are drawn nowhere. The first hover is correct because there is
no previous hover for the state to be stale from.

**What should happen.** Hovering any card draws that card's preview, every time,
which is what the theme's grid does and what the switch's own settings copy
sells: "with one hover preview at a time instead of a video for every card on
screen". Today it is one hover preview per page load.

**Which rule.** P4 (Refract owns presentation, and a preview that shows the
wrong scene's video is Refract owning the state and owning the bug), P6
(nothing Stash could do before may become impossible: browsing a list by
hovering is the main thing a scene list is for), and 6.21's rule that the words
say what the control does.

**Where to look.** `grid-scenes/src/preview.ts`. The fix for round-1 F1 replaced
Pixi's `VideoSource` with a 2D-canvas texture and cured both the black frame and
the recursion, but the element and its texture are still built once and reused,
and the `src` assignment now reads from a scene reference that is updated after
it rather than before. The frozen picture is the second half: once the wrong
video is loaded, whatever guard decides "is this frame for the card I am drawing"
never passes again.

**Frequency.** Every user, within seconds. A scene list is browsed by hovering,
and the second card you point at is already broken.

### N2. On a rated card the drawn checkbox is painted under the rating badge. Design and build.

**Steps.** `/scenes?perPage=250` at 1440, dark, grid on. Hover card 0, which is
rated 4.5. Look at card-relative 15, 17.8.

**What happened.** The theme's own card fades the rating banner out on hover so
the checkbox has a clear ground. Measured on the DOM card, same scene, same
pointer move:

| element | at rest | card hovered |
|---|---|---|
| `.rating-banner` (the 58 by 58 star at card-relative 7, 7) | opacity **1** | opacity **0** |
| `.refract-pc-tier-label` | opacity 1 | opacity 0 |
| `.card-check` | opacity 0 | opacity 1 |

The canvas keeps both drawn at full strength and draws its 17.5 px circle on top
of the star's white body. In the 22 px box around the checkbox, the hovered DOM
card reads 45 to 141 with a standard deviation of 20.3, a dark disc on a cover;
the hovered canvas card reads 59 to 255 with a standard deviation of 48.4,
because half of what is in that box is the rating star
(`shots/zz-cb-hover.png` against `shots/zz-dom-hover.png`). Four cards along the
same row that are unrated draw a perfectly legible circle
(`shots/cb-row1.png`), so the control is right and its ground is not.

**What should happen.** 6.19 says the checkbox is invisible until the card is
hovered or checked, which is only a design if it is visible when it is hovered.
`03_cards.css` already carries the answer for the DOM card, in the block whose
own comment explains it: the `.refract-check-hover` marker fades
`.scene-card > .rating-banner` to zero, precisely so a checkbox drawn at
15, 17.8 has somewhere to be seen. The canvas needs the same, and it also needs
to decide whether the rating badge and tier ribbon come off during a preview at
all, because the theme's card removes both and the canvas keeps both.

**Which rule.** 6.19, and 10.3's "the computed style matches the intent": the
box is drawn, at the right coordinates, and cannot be read.

**Frequency.** Every rated card. One of the first 45 cards on this library's
default page is rated, but every card on a rating-sorted or rating-filtered page
is, and that is where a user selects things in bulk.

### N3. A truncated title can lose its ellipsis entirely. Design, low.

**Steps.** `/scenes?perPage=250` at 1440, card 5, title "Excuse my old rusty
toilet but pls admire my fat ass and fat sushi leftovers" (455 px of text in a
252 px box).

**What happened.** Chrome paints `...toilet but pls admi` and an ellipsis. The
canvas paints `...toilet but pls admire` with the ellipsis outside its own clip,
so there is no ellipsis at all and the line reads as a complete phrase
(`shots/t5-canvas.png` against `shots/t5-dom.png`). The rightmost ink lands at
256.0 against the DOM's 255.0, so the width fix is correct and the character
count is not.

**What should happen.** A clamped title says it is clamped. The fix lane's rule
was checked against Chrome's own first line box, found with a `Range` walk, and
Chrome's line box is not what Chrome paints: with `-webkit-line-clamp: 1` the
engine trims characters off the last word to make room for the ellipsis. The
rule needs to be "fit the ellipsis inside the box, trimming characters if the
whole-word line does not leave room", which is the one case the current rule
sends outside the clip.

**Which rule.** P6 in its small form: the DOM card told the user there was more
title and this one does not. One title in 45 on this page, three of which
overflow at all, so this is low.

### N4. The source still lists Advanced Rating's button as not drawn. Build, cosmetic.

`grid-scenes/src/settings.ts`, `knownGaps()`, still returns
`"the Advanced Rating plugin's favourite button"` when `cfg.advRating` is true,
and `index.ts` logs it as a gap. On this machine the gate now reads
`cfg.advRating` false and the line does not appear, so nothing user-visible is
wrong today; the entry is a claim that contradicts what F6 shipped and would
print again on any install where the detector reads true. Delete it with F6, or
say what it means now.

---

## 4. What passed, so the fix lane need not re-verify it

**Stability.** Five cold reloads of `/scenes?perPage=250` at 1440 are identical
to the node every time: 1,009 document nodes, 45 hits, 45 hosts, 45 checkboxes,
45 Advanced Rating buttons, 46 performer circles, 2 O buttons, 1 canvas, page
height 8,739, 0 errors, 1 swallowed write (stash-tv's `ConfigurePlugin`).

**Mid-session flips.** Four flips of the key with a live relayout after each:
1,009 nodes and 45 hosts on, 18,332 nodes and 250 Stash cards off, reversible
every time, React root alive throughout, 0 errors, no orphan hosts left behind
in either direction.

**Relayout.** Resize 1440, 968, 807, 600, 390 and back to 1440: card widths
273.19 / 304.66 / 251.00 / 276.09 / 171.09 / 273.19 at 5 / 3 / 3 / 2 / 2 / 5
columns, no horizontal overflow at any width, hosts and checkboxes tracking the
hit count exactly at every step, 0 errors. Zoom 0, 2, 3, 1 relayouts to
226.00 / 6 columns, 462.00 / 3, 462.00 / 3, 273.19 / 5 with hosts, checkboxes
and third-party buttons all equal to the hit count at every level, so the
one-host-per-card change leaks nothing across seven relayouts. Paging swaps the
scenes under the same mounted grid and rewrites every href.

**Fallbacks.** Light mode hands the page back to Stash's 250 DOM cards with
`falling back to the DOM grid: light mode`; the Classic scene card does the same
with `classic scene card layout`. Both reverse cleanly, no errors.

**Performance, re-measured independently on this build**, `/scenes?perPage=250`
at 1440, the style-recalculation probe CLAUDE.md's open issue specifies (a
custom property on `documentElement` plus a `body.offsetHeight` read, thirty
times), median of five passes:

| | WebGL grid | DOM grid |
|---|---|---|
| 30 passes | **289.6 ms** | 1,891.9 ms |
| document nodes | 1,015 | 18,338 |
| `<video>` elements | 0 | 250 |

The host and its 45 third-party buttons have cost about 60 ms per pass against
round 1's 150 to 248 ms, which is the price the fix lane quoted, and the grid is
still 6.5x cheaper than the grid it replaces.

**Reduced transparency.** The bundle honours `prefers-reduced-motion` and reads
only `--accent-bright`, `--accent-rgb` and `--text-muted` from CSS, so it cannot
respond to `prefers-reduced-transparency`. Measured with the media feature
emulated: the canvas card's pills do not change, and neither do the DOM card's,
so there is no divergence at this surface. P5's "it does not change" is a valid
answer here and it is now a checked one.

**The write guard.** Every run's swallowed count is 1 (stash-tv) except the
O-counter run, which is 2, the second being the `sceneAddO` quoted above.

---

## 5. The open ledger

Rows in `docs/briefs/owned-pages/LEDGER.md` that name this surface, re-checked:

- **"Performer and entity grid canvases are the viewport's height ... mirror the
  bleed."** Still true for the performer grid, no longer accurate for the entity
  grids. At a 1440 by 1000 viewport the three canvases now measure: scene grid
  1494 by **1120** (60 px bleed each end, the F4 fix), entity grids 1526 by
  **1080** (40 px each end), performer grid 1494 by **1000** (**none**). The row
  should name the performer grid only, with those numbers.
- **"Performer grid drops the favourite vignette under reduced motion."** Still
  true. `grid/dist`'s `syncHeart` shows a static heart glyph when
  `fav && cfg.reducedMotion` and the particle layer is dropped, where the scene
  grid's port keeps the ring at its inline peak opacity and stops it moving,
  which is what `03_cards.css` does. Checked in the source, not in pixels: I did
  not find a favourited performer on this library to photograph.
- **"`docs/briefs/owned-scenegrid/BUILD_LOG.md` says Advanced Rating is not
  installed here."** Still uncorrected, line 383. The scenegrid-fixes log states
  the correction; the owned log still carries the wrong claim.

Rows this round adds:

- **The rig additions this review needed** (`PROBE_ACTIONS` with real pointer,
  touch, modifier-clicks and a selector-resolving click; `PROBE_AUTOPLAY`;
  `PROBE_TOUCH`; `PROBE_MEDIA`; `PROBE_CHROME_FLAGS`; `PROBE_SHOT2`) belong in
  `tools/measure/probe.js`. The existing rig row names some of these; N1 could
  not have been found without the media-element hook either, so a shared
  instrumentation prescript is worth keeping with it.
- **`knownGaps()`'s Advanced Rating entry** is a claim the build has outgrown.
  N4 above.

## 6. Environment, so a reviewer does not re-find it

Two things throw on this Stash and are not Refract's, both confirmed with the
switch off:

- `stashUserscriptLibrary7dJx1qPFork` throws `data.data.findScene.performers is
  not iterable` twice on every scene route. Already in the ledger.
- `ScenePlayer-2nlSzi3Q.js:25`, `Cannot read properties of null (reading
  'querySelector')`, once, on the leaving half of a scene-page round trip
  (open a card, browser back). Reproduced on the theme's own grid with the
  switch off, so it is Stash's own bundle. Worth a ledger line beside the first.

A cold deep link to `/performers/5/scenes` renders an empty list with the switch
on **and** with it off, watched for 16 seconds in both. That is Stash, not the
grid; clicking through to the tab from the performer page mounts 40 cards
normally.

## 7. What I could not exercise, and why

- **A headed browser.** Everything here is headless Chrome on the machine's real
  GPU at DPR 1. N1 reproduces four times across independent runs and has an
  instrumented cause, so it is not a headless artefact, but a headed check costs
  a minute and would settle it beyond argument.
- **A scene with a genuinely missing cover.** Zero of 757 card images fail to
  load on this page. Round 1 produced the state by blocking `*/screenshot*`; the
  fixes did not touch cover loading, so I did not repeat it.
- **The interactive heatmap and speed overlay.** No funscripts in this library.
- **A group's scene list with real scenes.** This Stash still holds one group
  with `scene_count: 0`.
- **The favourite vignette on the performer grid under reduced motion.** No
  favourited performer found on this library, so that ledger row is confirmed
  from the bundle rather than from pixels.
- **The sort dropdown and the search field by pointer.** As in round 1, the
  toolbar scrolls horizontally at 1440; both were driven by URL instead, which
  is the same prop change.
- **A real middle-click into a new tab.** The href is now the queue link and was
  compared character by character against the DOM's on three list states, which
  is the property that makes middle-click, ctrl-click and copy-link-address
  correct; opening the tab itself is the browser's.

Evidence, screenshots and probe scripts are in this session's scratchpad under
`rv2-sg/` (`shots/cmp-*.png` for F1, `shots/o2-*.png` and `shots/l2-*.png` for
N1, `shots/zz-*.png` and `shots/cb-row1.png` for N2, `shots/t5-*.png` for N3,
`shots/fav-*.png` for F5, `shots/o-pill-3.png` for F7).
