# front-inventory build log

The last two things the theme's DOM scene card draws that the owned home
page's rows did not: the hover preview video, and the scrubber. Both are on
the canvas now, so the line

    the scene card hover preview video and its scrubber

comes off the mount log's not-drawn list.

Branch `front-inventory`, worktree
`C:\Users\ethork\Projects\stash-refract-frontinv`, based on `entity-pages` at
3c884e2. Bundle: `pages-front/` only. Nothing under `grid/`, `pages/`, `css/`
or `refract.js` was touched, and `pages-front/dist/refract-front.css` is
byte-identical to the theme's: this lane added no CSS rule at all, so no CSS
dev plugin was needed.

| what | commit |
|---|---|
| the preview and the scrubber | `e6e4e12` |
| three measured corrections to the scrubber, and the once-per-frame tick | `be8c32b` |
| a scene with no preview file costs that card, not the feature | `0d4e31e` |
| the click re-reads the pointer, as Stash's own does | `107ecd5` |

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, the REAL
  database, read only. Dark, not lite, unless a table says otherwise.
- The user's live card configuration off the body, unchanged all lane; card
  signature `tR--s-------------|t|rating,age,o,scenes`.
- **The theme's deploy directory was never written to.** One dev plugin,
  `C:\Users\ethork\.stash\plugins\refract-zz-finv-dev\`, carrying only this
  lane's `pages-front` bundle. The theme ships this bundle from 1.25.0, so
  two copies of the component are on the page; the id sorts after `refract`
  and Stash loads plugins in descending id order, so this copy registers
  first and wins the patch point. The setting key and the diagnostic globals
  are rewritten in the dev copy: `refract.ownFrontPage` becomes
  `refract.finvFront` and `__refractFront` becomes `__refractFinv` WITHOUT a
  word boundary, so `__refractFrontGates` becomes `__refractFinvGates` as
  well. Every run reads back `__refractFinvGates` as a function AND
  `__refractFrontGates` as a function, which is the proof that the two copies
  are telling themselves apart, and every read-out carries `which: lane` or
  `which: theme` so no table below can be misattributed.
- Every seed locks BOTH keys on `Storage.prototype`: `pre-finv-on.js` opens
  the lane's and closes the theme's, `pre-finv-off.js` does the reverse (the
  BASE build, which is the deployed theme and is byte-identical to this
  lane's base commit: `refract-front.js` md5 `7fd5a931` with `\r` stripped on
  both sides), and `pre-finv-dom.js` closes both, which is the theme's own
  DOM front page. No run relied on a default.
- Probe port **9255**, `PROBE_LANE=front-inventory`, a private copy of
  `probe.js` and `stamped.sh` in this session's scratchpad. The write guard
  on every run. `PROBE_ACTIONS`, `PROBE_DRAG`, `PROBE_KEYBOARD` and
  `PROBE_MEDIA` from the shared probe did every input here; nothing was added
  to the harness.
- After the last run the server's `configuration { ui }` holds 52 `refract.*`
  keys, **none** of them an `own*`, `webgl*` or `finv*` preview key,
  `frontPageContent` still has its three entries, `ratingSystemOptions` is
  still `{starPrecision: tenth, type: stars}`. Nothing was written.

### Two rig notes

**A dev plugin's id is its YAML file's basename, not its folder's.** The
first build of this lane's dev plugin shipped `refract.yml` inside
`refract-zz-finv-dev\`, so Stash read it as a second plugin called `refract`,
refused it against the theme, and listed no such plugin at all. The symptom
is indistinguishable from a bundle that registered and stood down: one
`[refract-front] registered on FrontPage` pair in the log and
`__refractFinvGates` undefined. Name the file after the folder. Then
`mutation { reloadPlugins }`, which front-fixes-4 already records.

**The DOM home page cannot be sampled at 60 ms and the owned page can.** A
clipped `Page.captureScreenshot` costs about **62 ms** on the owned page (444
to 449 nodes, three canvases) and about **470 ms** on the theme's own home
page (27,894 nodes, 270 cards, 75 `<video>` elements), because the capture
rasterises the whole document either way. So every canvas series below is at
60 ms as the brief asks and every DOM series is at its own instrument limit,
which is said beside each one rather than smoothed over.

**Sound is a real divergence and it is deliberate.** This instance has
`interface.soundOnPreview: true` and `ui.previewVolume: 25`, so the theme's
DOM card mounts its `<video>` UNMUTED and its playback is blocked until the
document has user activation. Measured: with no click or keypress, all 75
videos on the theme's home page sit at `paused: true, readyState: 0` forever
and no hover plays anything; after one real click they play with sound. This
layer's element is always muted, because it is a decode source and never in
the document, so it plays on the first hover of a freshly loaded page with no
gesture at all. Preview sound is not drawn and is recorded below as a gap.

---

## What the theme's DOM card actually does, measured first

Read off the theme's own home page at 1440, scene card 320 by 191.95, before
a line of this was written.

**The preview.** `ScenePreview` renders one `<video loop preload="none">` per
card at `top: -9999px`, and an `IntersectionObserver` plays it as soon as it
intersects. Hover moves it to `top: 0` with `transition-delay: 0.2s`. So it
starts at **t = 0** and loops back to 0, and a home page of 75 scene cards
holds 75 `<video>` elements. Measured through one hover: box at
`(1, -9998)` at rest, `(1, 1.5)` 200 to 530 ms after the pointer landed,
`currentTime` 0 → 0.2 → 0.62 → 1.01 → 1.5, and on leaving the element goes
back to `-9999` and pauses **keeping its time**, so a second hover resumes
rather than restarting.

**The scrubber**, `PreviewScrubber` + `HoverScrubber`, in the theme's
`refract-minimal-cards` style:

| element | measured, card-relative |
|---|---|
| `.hover-scrubber` | (1, 170.95), 318 by 20, `z-index: 7`, `overflow: hidden` |
| `.hover-scrubber-area` | the same box, `cursor: col-resize` |
| `.hover-scrubber-indicator` | 318 by 4, background transparent, `bottom` -20px at rest and 0 hovered, `transition: bottom 0.2s ease-in-out` |
| `.hover-scrubber-indicator-marker` | 5px tall, bottom-aligned in the indicator, `rgb(168, 85, 247)` which is the accent, width `(activeIndex + 1) / totalSprites` |
| the sprite frame | the whole picture, a 160 by 90 VTT tile scaled by Stash's `scaleToFit` |
| `.scrubber-timestamp` | Albert Sans 400 14px, `rgb(168, 85, 247)` at opacity 0.75, `text-shadow: 0 0 3px #000`, right 9.8px, bottom 23.5px, 21px line box |
| `.card-section` | fades to `opacity: 0` over **0.18s** while the strip is hovered |
| a click on the strip | `/scenes/199138?qsort=date&qfp=1&continue=true&t=768.935` |

Two things about it are not in the stylesheet and were only found by putting
the two cards side by side:

1. **The sprite frame covers everything in the picture.** It is the LAST
   child of `.scene-card-preview`, so the studio overlay, the performer
   avatars, the count pills and the rating banner all go under it. Only the
   chin escapes, because the chin is outside `.video-section` altogether,
   which is the entire reason the theme has a rule fading the chin and no
   rule for anything else.
2. **The marker is clipped by the card's rounded corner.** The theme rounds
   `.video-section` and hides its overflow, so the bar's left end starts at
   **column 6** of the card, not column 1.

And one arithmetic fact: `i = round(offsetX / width * (totalSprites - 1))`,
clamped, with the marker's width `(i + 1) / totalSprites`. The scene used
throughout has 100 tiles in a 10 by 10 sheet; `totalSprites` is **81** until
the VTT lands, which is Stash's own default, and the index a first move names
is computed against it. That transient is visible in the theme's own numbers
and is reproduced rather than smoothed away.

---

## The preview

### The first 1.5 s of hover, four cards

Row 0 of the home page, cards 0 to 3, pointer parked in the gutter then moved
to each card's centre, the cover interior (card-relative 10,10, 300 by 130)
captured repeatedly with a `performance.now()` read per shot. **26 samples
per card at 62 to 66 ms** on the owned page; the theme's page is at its own
470 ms limit, which is 3 to 4 samples inside the same window.

| card | scene | rest | the theme's lowest in the first 1.5 s | this build's lowest in the first 1.5 s | the floor in force | frames the floor refused |
|---|---|---|---|---|---|---|
| 0 | 199138 | 167.0 | **94.4** | 95.9 | 41.4 | 0 |
| 1 | 199126 | 120.3 | **22.0** | **120.3** | 25.7 | 37 |
| 2 | 199123 | 142.0 | **13.1** | 65.3 | 35.4 | 22 |
| 3 | 199111 | 124.9 | **77.5** | 92.3 | 32.7 | 2 |

The theme's card drops to 22.0 and 13.1 grey levels, which is 18 and 9 per
cent of its own cover: that is Stash's first preview segment, the opening of
the scene, played from t = 0. This build seeks past it and floors what is
left, and card 1 never leaves its cover at all in the whole window: the floor
refused 37 frames and what stayed on screen was the picture that was already
there. Cards 0, 2 and 3 do go below their covers, and every one of those
frames is lit content well above its own floor rather than an empty frame:
65.3 against a floor of 35.4 is 46 per cent of the cover, and the preview
brightens past the cover a moment later.

The whole series, this build, ms:luminance:

```
card 0  0:167.0 66:167.0 127:167.0 193:167.0 267:167.0 328:167.0 390:167.0
        453:167.0 516:167.0 578:167.0 640:167.0 704:98.8 875:96.6 954:96.3
        1031:95.9 1095:181.4 1158:181.3 1220:181.3 1284:181.5 1346:181.5
        1413:181.9 1471:182.1 1533:182.5 1595:182.6 1658:182.9 1721:183.0
card 1  0:120.3 70:120.3 133:120.3 197:120.3 272:120.3 333:120.3 395:120.3
        456:120.3 519:130.5 580:130.7 642:130.8 705:131.3 767:132.3
        831:132.7 893:132.6 954:132.9 1016:132.8 1079:133.1 1141:133.1
        1202:133.2 1265:133.0 1327:133.1 1389:133.2 1452:133.4 1514:150.4
        1576:150.4
card 2  0:142.0 63:142.0 126:142.0 188:142.0 249:142.0 312:142.0 372:69.0
        434:65.3 496:128.5 559:128.8 622:129.4 683:129.5 745:129.9
        807:130.3 871:130.1 933:129.9 995:130.0 1057:129.8 1121:129.7
        1182:129.7 1244:129.6 1306:129.5 1368:129.5 1429:129.6 1492:124.8
        1557:124.5
card 3  0:124.9 61:124.9 138:124.9 201:124.9 265:124.9 326:124.9 387:124.9
        450:124.9 512:124.9 574:92.3 637:93.1 699:93.8 761:94.4 823:132.3
        886:132.4 949:132.4 1014:131.7 1076:130.0 1137:129.0 1200:127.8
        1262:127.3 1324:126.7 1385:128.0 1447:129.6 1509:129.3 1571:128.4
```

and the theme's, at 470 ms:

```
card 0  0:165.6 408:165.6 898:95.2 1497:94.4 2071:180.8 ...
card 1  0:119.5 351:22.0 797:26.8 1232:132.1 1709:133.8 ...
card 2  0:140.8 356:13.1 890:26.2 1361:128.2 1951:127.9 ...
card 3  0:122.7 484:122.5 953:77.5 1623:129.2 2195:123.6 ...
```

`shots/preview-strip.png` is the picture of it: each card at rest and at four
times through the first 1.5 s, the theme above this build. Cards 1, 2 and 3
show the theme playing a studio title card or plain black where this build is
still holding the cover and then goes straight to scene content.

`preview.state()` at the end of each of the four hovers reports
`drawn: true, loaded: true, attached: true`, `offset: 0.8`, and `src` equal to
the hovered card's own scene on all four. `coverLum` reads 165.57, 102.72,
141.43 and 130.88, so the floors in force were 41.39, 25.68, 35.36 and 32.72.

### Ten consecutive hovers over two rows

A second SCENES row injected at index 1 of the configuration response, in the
browser only (the server's list still has three entries), so both scene rows
are on screen at 1440x1520 and ten hovers cross the two of them with no
scroll. Each hover: a real pointer move to the gutter between the rows, a
real move to the card's centre, then three clipped captures 500 ms apart.

| hover | row | card | scene | rest | spread over the second | mean absolute difference from its own rest cover | largest consecutive-frame difference | `src` | `drawn` `loaded` `attached` |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 199138 | 167.04 | 6.34 | 16.92 | 4.92 | 199138 | true true true |
| 1 | 0 | 1 | 199126 | 120.28 | 17.35 | 18.57 | 16.85 | 199126 | true true true |
| 2 | 0 | 2 | 199123 | 142.00 | 5.47 | 14.20 | 5.47 | 199123 | true true true |
| 3 | 0 | 3 | 199111 | 124.85 | 5.87 | 2.49 | 4.52 | 199111 | true true true |
| 4 | 0 | 4 | 198735 | 209.62 | 14.09 | 17.73 | 14.09 | 198735 | true true true |
| 5 | 1 | 0 | 199184 | 145.22 | **0.00** | **0.00** | **0.00** | none | false false false |
| 6 | 1 | 1 | 199183 | 115.83 | **0.00** | **0.00** | **0.00** | none | false false false |
| 7 | 1 | 2 | 199182 | 141.14 | **0.00** | **0.00** | **0.00** | none | false false false |
| 8 | 1 | 3 | 199181 | 178.02 | 32.69 | 18.33 | 32.69 | 199181 | true true true |
| 9 | 1 | 4 | 199180 | 147.29 | 45.36 | 34.14 | 45.36 | 199180 | true true true |

Ten hovers, ten different scenes, every `src` the hovered card's own, both
rows served by the one page-level layer. **Three of the ten scenes have no
generated preview file** (199184, 199183 and 199182 all answer 404 on
`/scene/<id>/preview`), and their covers do not move by a single grey level.
The theme's own card, run through the identical ten steps at the identical
pixels, plays exactly the same seven and none of the same three:

| | this build | the theme |
|---|---|---|
| hovers that played | 7 | 7 |
| the three with no preview file | 0.00 spread, cover held | 0.00, 0.00, 0.00 spread, `playing: 0` |
| spread on the seven that played | 5.47 to 45.36 | 43.60 to **193.48** |

The theme's much larger spreads are the lead-in again: scene 198735 swings
193.5 grey levels inside one second because it opens on black.

Zero uncaught errors and zero unhandled rejections in every run above, and
**zero `<video>` elements in the document throughout**.

---

## The scrubber

### The marker and the index, seven pointer positions

Card 0, the strip warmed first so the VTT is loaded on both builds (a cold
strip is measured separately below), then the pointer moved along the strip
and the marker read off the rendered pixels.

| pointer, card-relative x | the theme's marker width | this build's | the theme's timestamp | this build's `start` |
|---|---|---|---|---|
| 20 | 7% | 7% | 1:23 | 83.883 |
| 50 | 16% | 16% | 3:29 | 209.709 |
| 80 | 26% | 26% | 5:49 | 349.516 |
| 120 | 38% | 38% | 8:37 | 517.283 |
| 177 | 56% | 56% | 12:48 | 768.935 |
| 240 | 75% | 75% | 17:14 | 1034.567 |
| 300 | 94% | 94% | 21:40 | 1300.2 |

Every timestamp matches: 83.883 s is 1:23, 768.935 s is 12:48, 1300.2 s is
21:40.

Off the rendered pixels, hunting the accent colour in the card's bottom eight
rows:

| pointer | the theme's marker, columns and rows | this build's |
|---|---|---|
| 20 | 6..22, 186..190 | 6..22, 186..190 |
| 50 | 6..51, 186..190 | 6..51, 186..190 |
| 80 | 6..83, 186..190 | 6..83, 186..190 |
| 120 | 6..121, 186..190 | 6..121, 186..190 |
| 177 | 6..178, 186..190 | 6..178, 186..190 |
| 240 | 6..239, 186..190 | 6..238, 186..190 |
| 300 | 6..299, 186..190 | 6..299, 186..190 |

The right end agreed from the first build; the left end read column 1 against
the theme's column 6 until the rounded-corner mask went in, and the pixel
counts now differ by at most 3 out of 1,456.

`shots/scrubber.png` is the two cards side by side at four of those
positions.

### Depth, and what the sprite frame covers

`shots/scrub-depth-before.png` is the finding that cost the most: the
timestamp drawn correctly and then painted over by the count pills, because
the sprite frame had been put where the video goes. Measured over the
timestamp band (card rows 140 to 170), the difference against the theme's
card fell from **9.56 to 2.47** once the layer was re-parented above the
plate for a scrub and back below it for a video frame. Over the whole card
the difference is 6.71, and 6.33 of that is the picture itself, which is the
bundle's existing cover convention rather than anything the scrubber
introduced: the same four cards' RESTING covers, canvas against DOM, already
differ by 6.42, 7.80, 9.32 and 11.33 with the best alignment at dx=0, dy=0.

### The rise, the chin and the cursor

| | the theme | this build |
|---|---|---|
| the indicator at rest | `bottom: -20px`, marker off the card at card-relative y 205.95 | `rise: 0`, nothing drawn |
| hovered | `bottom: 0`, marker at 185.95 to 190.95 | `rise: 1`, marker at 185.95 to 190.95 |
| the transition | `bottom 0.2s ease-in-out` | 200 ms, the same easing |
| the chin | `opacity: 0`, `transition: 0.18s` | `chin: 0.001`, 180 ms |
| the cursor on the strip | `col-resize` | `col-resize` |
| the cursor off the strip | the card's own | `''`, the card's own |

The chin is faded rather than hidden with everything else because the theme
fades exactly `.card-section` and not the rating badge or the count pills
beside it. On the canvas that meant splitting the plate at the chin's own top
edge into two sprites over ONE baked texture, using sub-frames of the same
source: one extra sprite per card, two extra `Texture` objects, and no extra
bake.

### A click on the strip

Cold page, no warm-up, the pointer moved onto the card and then to the strip
at card-relative x 177, then a real click there.

| | the theme | this build |
|---|---|---|
| click on the card's body | `/scenes/199138?qsort=date&qfp=1&continue=true` | the same |
| click on the strip | `...&t=768.935` | `...&t=768.935` |

The first cut read the index the last MOVE had stored and answered
`t=615.148`, because that move happened before the VTT arrived and was
computed against the 81-sprite default. Stash's own `onScrubberClick` calls
`getActiveIndex(e)` again at click time, so this reads the pointer again on
`mousedown`, and the two builds now agree to the millisecond on a cold page.

### A scene with no sprites

`PreviewScrubber` returns null when there is no `vttPath` or the fetch comes
back not-ok, so the strip does not exist at all. This build asks the same
question in the same order: no `paths.vtt` means no strip, no cursor change
and no marker; a VTT that answers not-ok is the same after the first hover.

---

## Nothing at rest changed

### The three-row page, five cold loads of each build

Alternating through the same dev plugin in one session.

| | base (theme's copy) x3 | this build x5 |
|---|---|---|
| document nodes | 449, 449, 449 | 449 x5 |
| canvases | 3 | 3 |
| hit anchors | 24 | 24 |
| favourite buttons | 16 | 16 |
| strips | 3 | 3 |
| DOM cards | 0 | 0 |
| `<video>` elements | 0 | 0 |
| row heights | 282.80 / 509.80 / 509.80 | the same |
| card signature | `tR--s-------------\|t\|rating,age,o,scenes` | the same |
| horizontal overflow | 0 | 0 |
| row log lines | 3, in document order | 3, in document order |
| uncaught errors | 0 | 0 |

449 rather than front-fixes-4's 447 is the box: other lanes' dev plugins are
on the same document. The invariant is the two builds measured back to back
through the same rig, which is what this table is, and one distinct signature
over eight loads.

### The five widths, both builds

| width | nodes base / this | canvases | hits | favourites | row heights | overflow | errors |
|---|---|---|---|---|---|---|---|
| 1440 | 447 / 448 | 3 | 24 | 16 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 968 | 437 / 437 | 3 | 20 | 14 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 807 | 433 / 433 | 3 | 18 | 12 | 282.80 / 509.80 / 509.80 | 0 | 0 |
| 600 | 426 / 426 | 3 | 15 | 10 | 263.19 / 490.19 / 490.19 | 0 | 0 |
| 390 | 426 / 426 | 3 | 15 | 10 | 263.19 / 490.19 / 490.19 | 0 | 0 |

Hits, favourites and row heights are front-fixes-4's own numbers at every
width. The one-node difference at 1440 is run-to-run jitter from another
lane's dev plugin, not this bundle: the five-load table above reads 449 on
both.

And the preview and the strip work at every one of them. Card 0 hovered and
then scrubbed at each width:

| width | scene | `drawn` | `attached` | frame luminance | strip index | marker | `rise` | `chin` |
|---|---|---|---|---|---|---|---|---|
| 390 | 199138 | true | true | 184.1 | 40 | 0.41 | 1 | 0 |
| 600 | 199138 | true | true | 184.1 | 40 | 0.41 | 1 | 0 |
| 807 | 199138 | true | true | 184.0 | 40 | 0.41 | 1 | 0 |
| 968 | 199138 | true | true | 184.0 | 40 | 0.41 | 1 | 0 |
| 1440 | 199138 | true | true | 184.1 | 40 | 0.41 | 1 | 0 |

### The eleven-row page

Three cold loads of this build and two of the base, the eight-extra-row
injection front-fixes-4 used.

| | base | this build |
|---|---|---|
| rows | 11 | 11 |
| canvases | 8, on rows 0 to 7 | 8, on rows 0 to 7 |
| hit anchors | 64 | 64 |
| log lines | 11, in document order | 11, in document order |
| `{budget, share, foreign, contentRows, drawableRows}` | 8, 8, 0, 11, 11 | the same |
| nodes | 15,436 | 15,436 / 15,436 / 15,437 |
| horizontal overflow | 0 | 0 |
| uncaught errors | 0 | 0 |

The 75 `<video>` elements on that page are Stash's own, in the three fallback
rows this page hands back, and the count is identical on both builds. On a
page where every row is drawn the document holds **zero**.

### The frame cost with nothing hovered

180 consecutive `requestAnimationFrame` intervals, plus the style-recalc-x30
probe, three loads of each build.

| | base | this build |
|---|---|---|
| median frame interval | 2.8, 2.8, 2.8 ms | 2.8, 2.8, 2.8 ms |
| mean | 2.78, 2.78, 2.78 | 2.78, 2.79, 2.78 |
| p90 | 3.0, 2.9, 2.9 | 2.9, 2.9, 2.9 |
| frames over 20 ms | 0 | 0 |
| style recalc x30 | 130.6, 125.2, 111.8 ms | 129.7, 129.5, 122.9 ms |

`tick()` is called from every drawn row's own rAF and does its work once per
frame rather than once per row: without that guard a three-row page ran the
fallback draw three times for one frame of video, and a 1.7 second hover on a
dark-opening scene refused 250 frames where the decoder had produced about
50. With it the same hover refuses 37. With nothing hovered `tick()` returns
on its first line, which is what the table above is.

### Modes

| | canvases | preview | strip |
|---|---|---|---|
| dark | 3 | draws | draws |
| lite (`refract-lite` on the body) | 3 | draws, `frameLum` 184.2 | index 40, marker 0.41, rise 1, chin 0 |
| `prefers-reduced-motion: reduce` | 3 | draws | the same |
| `prefers-reduced-transparency: reduce` | 3 | draws | the same |
| light | 0, the page hands back to the theme | not reached | not reached |

Reduced motion is **not** a gate on either the preview or the marker's rise,
and that is deliberate: the theme's own card does not gate them either (its
`prefers-reduced-motion` blocks strip animations from the settings preview
and the tier rings, and leave `.hover-scrubber-indicator`'s transition
alone), and both are motion that answers a pointer rather than decoration.
The measured behaviour under reduced motion is therefore "the same as the
theme's", which is the defined behaviour DESIGN_SYSTEM 10.3 asks for.

### A drag still scrolls and starts nothing

A real pointer press at (400, 250), 24 steps leftward over 360px, release,
with the preview layer sampled every 25 ms throughout.

| | base | this build |
|---|---|---|
| offset after the drag | 990 | 990 |
| head card | 3 | 3 |
| step | 3 | 3 |
| samples taken while `.refract-front-dragging` was on | 28 | 28 |
| of those, samples with the preview active or attached | n/a | **0** |
| of those, samples with the layer suspended | n/a | **28** |
| suspended after the release | n/a | false |

---

### The final build, after the last two commits

Every table above was taken on the build its section describes. The finished
build was swept again at the end:

| | three cold loads, three rows | the eleven-row page |
|---|---|---|
| document nodes | 448, 448, 448 | 15,436 |
| canvases | 3 | 8, on rows 0 to 7 |
| hit anchors | 24 | 64 |
| `<video>` elements | 0 | 75, all of them Stash's own in the three fallback rows |
| horizontal overflow | 0 | 0 |
| row log lines | 3, in document order | 11, in document order |
| uncaught errors | 0 | 0 |
| swallowed writes | 2 | 2 |

448 rather than the 449 of the five-load table is another lane's dev plugin
changing under this one between sessions; the base-and-candidate pair in that
table was taken back to back and read 449 for both, which is the invariant.
The two swallowed writes are stash-tv's `ConfigurePlugin` and refract.js's
own settings sync, in every run of this lane.

A hover and a scrub on the final build: `scene 199138, drawn true, attached
true`, strip index 55, marker 0.56, chin 0 while scrubbing and 1 after, and
0 `<video>` elements in the document throughout.

## The not-drawn list

Before, the whole line, captured at a 500-character cap because the shared
log prescript truncates at 160 and this line is longer:

```
[refract-front] not drawn yet: Ascension's rank badge and score; the scene
card hover preview video and its scrubber; the performer hover popup on a
scene card; the names are on the links; the tag popover behind a scene card's
tag count, whose links are on the tag pages; the performer card's flip tab
```

After:

```
[refract-front] not drawn yet: Ascension's rank badge and score; the
performer hover popup on a scene card; the names are on the links; the tag
popover behind a scene card's tag count, whose links are on the tag pages;
the performer card's flip tab
```

**The four that remain are the four the shared modules cover**, and this lane
deliberately built none of them: Ascension's badge, the performer popup, the
tag popover and the card back are being built in `grid/src` by other lanes
and will be adopted here in a later lane.

Two things are absent from the owned scene card that the list does not name,
found while putting the two cards side by side and left for the overseer
rather than fixed here (see below): the Advanced Rating plugin's favourite
heart, and preview sound.

---

## Gates

`node --check refract.js` clean and `bash tools/lint/run.sh refract.js` exit 0
before every commit. `tsc --noEmit` and `vite build` clean in `pages-front`
before every commit, `dist` committed with its source. `tools/` was linked
into this worktree as a junction before the first commit.

## For the overseer

1. **The scene grid has the same permanent-failure fault this lane fixed.**
   `grid-scenes/src/preview.ts` treats `NotSupportedError` from `play()` as
   permanent alongside `NotAllowedError` and sets `failed = true` for the
   session. Stash reports `paths.preview` for every scene whether or not the
   file exists, and three of the ten scenes in one home row on THIS instance
   answer 404 on it, so on a library with an unfinished generation sweep the
   scene grid's hover preview dies on the first such card and stays dead.
   The fix here is four lines: only `NotAllowedError` is permanent, a source
   that will not load is remembered and skipped, and the element's own
   `error` event records it too. Worth carrying across.
2. **A dev plugin's id is its YAML file's basename.** A lane that names the
   file `refract.yml` inside its own folder collides with the theme and Stash
   silently lists no such plugin; the run then reads exactly like a bundle
   that stood down. Worth a line in the lane template beside the
   `reloadPlugins` note.
3. **The DOM home page cannot be sampled at 60 ms.** A clipped screenshot
   costs 470 ms there against 62 ms on the owned page. Any brief that asks
   for a 60 ms series against the theme's page is asking for something the
   harness cannot do on a 27,894-node document; the honest form is a 60 ms
   series on the owned page beside the DOM's own limit.
4. **Preview sound is a gap and is not on the list.** This instance has
   `soundOnPreview: true` and `previewVolume: 25`, so the theme's card plays
   the preview with sound once the document has user activation. This layer's
   element is muted by construction: it is a decode source that is never in
   the document, and honouring the setting would mean an unmuted `play()`
   whose `NotAllowedError` on a page with no gesture yet is exactly the
   permanent-failure trap in item 1. If the overseer wants it, it wants a
   ruling first, and probably a second element that is only created once the
   document reports `navigator.userActivation.hasBeenActive`.
5. **The Advanced Rating plugin's favourite heart is not drawn on the owned
   scene card** and is not on the not-drawn list. It is
   `.adv-favourite-btn.adv-favourite-card-btn`, injected by a third-party
   plugin into `.scene-card`, and it is visible in `shots/scrubber.png` at
   the top right of every theme card and absent from every canvas one. It
   predates this lane; naming it is a one-line change to `knownGaps` and it
   belongs with whoever owns that inventory.
6. **The scrub tile's picture differs from the theme's by about 6 grey
   levels** because this bundle bakes card art into the full card box
   (0, 0, w, h) where the DOM's preview box is (1, 1, w-2, h-2). The same
   four cards' resting COVERS already differ by 6.4 to 11.3 for the same
   reason, so matching the cover was the right call for the preview: a
   preview drawn to the DOM's box would jump by a pixel the moment it
   started. If the overseer ever wants the two reconciled it is one change to
   `bakeCover` and one to `preview.ts`, together, never separately.
