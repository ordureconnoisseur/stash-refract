# scenegrid-fixes-2 build log

Four findings against the WebGL scene grid from
`docs/briefs/review2-scenegrid/REVIEW.md` (N1 to N4) plus the half-open F11
that N3 completes. F12, the duration and count pills' backdrop blur, stays
deferred and is recorded in the ledger rather than fixed.

Branch `scenegrid-fixes-2`, worktree
`C:\Users\ethork\Projects\stash-refract-scenegridfix2`, based on `entity-pages`
at ffdd053. Bundle: `grid-scenes/` only. `grid-scenes/src/layout.ts` is shared
with `grid` and `grid-entities` and was not touched.

## Environment

- Stash v0.31.1, through the auth proxy on :9998, the user's REAL database.
- Headless Chrome on the real GPU, device pixel ratio 1, dark, 1440x1000
  unless a measurement says otherwise.
- The user's live card configuration, read off the body: `refract-purple`,
  `refract-pc-hide-score`, `refract-performer-card-hover`,
  `refract-minimal-cards`, `refract-perf-layout-card`, `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-cb-tray-off`.
- The Advanced Rating plugin IS installed and active on this machine. See N4.

## Measuring

`PROBE_LANE=scenegrid-fixes-2`, port 9256, a private copy of the harness under
this session's scratchpad. Three additions to the copy, all of which N1 needed:

- `PROBE_AUTOPLAY=1`, the `--autoplay-policy=no-user-gesture-required` flag.
  Without it headless Chrome refuses `play()` and a working preview reports as
  a broken one.
- `PROBE_ACTIONS=<file.json>`, a list of REAL input steps run between the
  settle and the expression: `Input.dispatchMouseEvent` moves and clicks,
  scrolls, timed screenshots, in-page evals recorded into `window.__acts`, and
  markers. A hover surface cannot be measured without them: a synthetic
  `mouseover` is not a pointer, and `pointerenter` and `pointerleave` fire only
  for a real move. Every hover in this log is a real pointer move to the card's
  centre, and every park between hovers is a real move to (295, 500), the
  gutter between column 0 and column 1 on row 3, which is over no card.
- `PROBE_SHOT2` / `PROBE_SHOT2_DELAY`, a second screenshot after a delay.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js`, then exactly one locked seed. Nothing relied on a default.

**Two builds on one rig.** The theme's deploy directory already ships this
bundle and this lane never touched it. `refract-sgfix2-dev` carries this lane's
rebuilt JS with its switch key rewritten to `refract.sgfix2Scene`; the seed
`pre-sgfix2-on.js` opens that key and closes `refract.webglSceneGrid`, and
`pre-sgfix2-off.js` does the reverse. Two `patch.instead` registrations are
live and they chain, so exactly one gate may be open at a time. **The hand-over
is verified on every run rather than assumed**: this lane's `preview.state()`
reports `loaded` and `attached` and the theme's shipped copy does not, so
`'attached' in __refractSceneGrid.preview` says which build drew the numbers.
Both runs of every before-and-after pair below report it.

Verified after the last run: the server's `{ configuration { ui } }` holds no
`webglSceneGrid`, no `sgfix2Scene` and no `own*` key. Swallowed writes are
listed per phase.

---

## N1. The hover preview ran once per page load

Commit `38475e6`, `grid-scenes/src/preview.ts`.

### Reproduced, with the cause instrumented rather than inferred

The reviewer's four legs, on the deployed build, real pointer moves parked on
the gutter between each: hover card 2, park, card 0, park, card 2 again, park,
card 3. Four samples 800 ms apart per leg, cover interior (the card's inner box
above the chin) measured off the screenshots:

| leg | card | scene | at rest | four samples while hovering | spread |
|---|---|---|---|---|---|
| A | 2 | 885 | 133.5 | 131.1 132.4 127.8 132.9 | **5.1** |
| B | 0 | 202 | 116.3 | 121.5 114.9 114.9 114.9 | **0.0** after the first sample |
| C | 2 | 885 | 133.5 | 130.5 130.5 130.5 130.5 | **0.0** |
| D | 3 | 2466 | 123.8 | 123.4 123.4 123.4 123.4 | **0.0** |

That is the review's finding, at the review's numbers.

**The `src` was NOT one hover behind.** The review's hand-over said the element
loads the previously hovered card's preview from the second hover on. It does
not. Hooking `setAttribute`, the `src` property setter, `play`,
`requestVideoFrameCallback` and `drawImage` before the page's first script,
rolled up per segment:

| the attribute set | frames decoded | drawImage calls | decoded from |
|---|---|---|---|
| `/scene/885/preview` | 154 | 155 | `/scene/885/preview` |
| `/scene/202/preview` | 132 | 133 | `/scene/202/preview` |
| `/scene/885/preview` | 161 | 162 | `/scene/885/preview` |
| `/scene/2466/preview` | 132 | 133 | `/scene/2466/preview` |

Every leg pointed the element at its own card's preview, before `play()`, and
every leg decoded that video's frames and drew them into the 2D canvas. What
the review saw is `currentSrc`, which is the resource the element has
*finished selecting*, and at the instant `play()` is called that is still the
previous hover's URL because resource selection is asynchronous: the log shows
`play` with `attr=/scene/202/preview` and `cur=""` in the same entry. Reading
`currentSrc` at `play()` time is one hover behind by construction, on a working
build as much as on a broken one.

**The real cause is one line further down, and it is a state question.**
`clear()` destroys the sprite layer when the pointer leaves, and deliberately
keeps the video element, the 2D canvas and the Pixi texture, which are
card-sized rather than card-specific and expensive to rebuild. `draw()` then
asked

```
if (!this.texture) { build the texture, build the sprite, insert it into the card }
else               { this.texture.source.update() }
```

so from the second hover onward it took the `else` branch: the texture was
updated with a perfectly correct frame of the correct scene, and no sprite was
attached to any card to show it. `dropTexture()` runs only when the card size
changes, which never happens between hovers on one page. One condition was
answering two different questions, "have I got a texture" and "is a sprite
attached to the card under the pointer".

### Shipped

Those two questions are asked separately. The texture is created or updated;
then, independently, a sprite is built and inserted if and only if there is no
live layer. A card unmounted between the hover and its first frame refuses the
layer and destroys it, so the insert result is checked (`layer.destroyed`)
rather than assumed.

And the ordering the review asked for is now enforced instead of incidental:
the element fires `loadeddata` when the resource it was last pointed at is
decodable, that fires under the hover generation that set the `src`, and
`draw()` refuses to run until the loaded generation matches the current one. So
a frame can never belong to the previous hover even for the one tick between
assigning `src` and the load algorithm resetting `videoWidth`. Hovering the
same card twice running loads nothing, and the guard is satisfied from
`readyState` instead.

`state()` now reports `loaded` and `attached` beside `drawn`, which is what
makes "did this hover draw its own scene" measurable from outside at all.

### Proved

The same four legs, same rig, same session, the only difference being which
gate is open:

| leg | card | scene | rest | before, spread | after, spread |
|---|---|---|---|---|---|
| A | 2 | 885 | 133.5 | 5.1 | 5.1 |
| B | 0 | 202 | 116.3 | 0.0 | **13.9** |
| C | 2 | 885 | 133.5 | 0.0 | **4.4** |
| D | 3 | 2466 | 123.8 | 0.0 | **17.1** |

`shots/n1-fourth-hover.png` is card 3 at rest, hovered before (two samples
2.4 s apart, both identical to the cover), and hovered after (two samples, two
different frames of scene 2466).

Then ten consecutive hovers on ten different cards, each a real pointer move
with a park on the gutter between, three samples 500 ms apart per card so the
spread is over one second:

| card | scene | rest | before, spread | after, spread | src matches the hovered card |
|---|---|---|---|---|---|
| 0 | 202 | 116.3 | 25.5 | 26.9 | yes / yes |
| 1 | 419 | 101.3 | **0.0** | 2.4 | yes / yes |
| 2 | 885 | 133.5 | **0.0** | 4.5 | yes / yes |
| 3 | 2466 | 123.8 | **0.0** | 20.2 | yes / yes |
| 4 | 2472 | 130.8 | **0.0** | 16.5 | yes / yes |
| 5 | 2475 | 136.6 | **0.0** | 5.3 | yes / yes |
| 6 | 2477 | 144.5 | **0.0** | 17.7 | yes / yes |
| 7 | 2479 | 96.4 | **0.0** | 6.8 | yes / yes |
| 8 | 2481 | 69.5 | **0.0** | 36.8 | yes / yes |
| 9 | 2484 | 125.8 | **0.0** | 1.4 | yes / yes |

Nine of ten cards frozen before, none after. `preview.state()` reports
`drawn: true, loaded: true, attached: true` on all thirty samples of the after
run. Zero uncaught errors and zero unhandled rejections in both runs, zero
`<video>` elements in the document throughout, one swallowed write in each
(stash-tv's `ConfigurePlugin`).

The two builds are named in their own runs: `'attached' in preview` is `false`
for every before number and `true` for every after number.

---

## N2. On a rated card the drawn checkbox was painted under the rating star

Commit `2ee866c`, `grid-scenes/src/plate.ts`, `grid-scenes/src/renderer.ts`.

### Which rules the DOM card actually obeys, measured rather than read

The review named `03_cards.css` as the rule to port. It is half of it, and the
half it names fires on a different trigger. Enumerated on the live DOM card by
walking every stylesheet and asking which opacity rules the two elements match
while the pointer is on the card's centre:

| element | the rule that takes it to 0 | where it lives |
|---|---|---|
| `.rating-banner` | `.grid-card:hover .rating-banner` | **Stash's own** `assets/index-*.css` |
| `.refract-pc-tier-label` | `body.stash-liquid-glass.refract-flourish-tiers .scene-card:hover .refract-pc-tier-label` | the theme, `16_playing_card.css` |

`03_cards.css`'s own banner rule
(`.scene-card.refract-check-hover > .rating-banner`) is a SECOND trigger, the
pointer being on the checkbox itself, and its sibling
`:has(.card-check:checked)` is a third. So the banner yields on card hover
because Stash says so, and again on checkbox hover and when checked because
the theme says so; the ribbon yields on card hover because the theme says so.

Measured on the DOM card, card 0 of `/scenes?perPage=250`, scene 202, rated
4.5, Diamond tier:

| pointer | `.rating-banner` | `.refract-pc-tier-label` | `.card-check` | marker class |
|---|---|---|---|---|
| parked off the card | 1 | 1 | 0 | none |
| on the card's centre | **0** | **0** | 1 | none |
| on the checkbox | 0 | 0 | 1 | `refract-check-hover` |

(An aside worth writing down because it cost half an hour: a stylesheet walk
that treats "the rule has a `.cssRules`" as "the rule is a grouping rule"
finds NOTHING in Chrome any more. Since CSS nesting shipped, every
`CSSStyleRule` carries an empty `cssRules`, so the walk recurses into each
style rule instead of reading it. Check `selectorText` first, or
`cssRules.length`.)

### Shipped

The banner was baked INTO the plate, which is one card-sized picture; a baked
picture cannot be faded in part. It is now its own texture and its own sprite,
sitting above the tier ribbon and below the checkbox, which is the DOM's own
order (banner z-index 6, tier label 7, card-check 10). The ribbon sprite,
which was built and forgotten, is now held too. `syncFurniture()` takes both
to alpha 0 when the card is hovered or checked, and is called from
`setHover`, from `setSelected`, and once at build so a card mounted into a
running selection starts yielded.

The banner texture is keyed by value and tier colour rather than by card, so a
250-scene page bakes a handful rather than one per rated card. With the banner
gone from the plate, the plate no longer depends on the tier at all, so
`bakePlate` loses that argument and `plateKey()` loses that term; the O count
stays in the key, which is what F7 needed.

**The canvas snaps where the DOM transitions.** Every other thing this card
does on hover already snaps here: the two-pixel lift, the warmed rim, the
checkbox appearing. An eased alpha would be the odd one out and one more thing
lite mode would have to stop. Recorded in the ledger as a deliberate
divergence.

### Measured

The 22px box around the checkbox (card-relative 13, 15.8), card 0, scene 202,
rated 4.5, Diamond:

| build | at rest | hovered |
|---|---|---|
| DOM card | 50.4 to 255.0, sd 46.8 | **43.8 to 140.5, sd 27.4** |
| canvas before | 82.6 to 255.0, sd 48.4 | **55.7 to 255.0, sd 49.7** |
| canvas after | 81.6 to 255.0, sd 49.2 | **39.1 to 155.5, sd 26.9** |

Before, the hovered canvas box was as bright and as noisy as its own at-rest
box, because the star was still there. After, it is a dark disc on a cover, at
the DOM's numbers. Card 4 on the same row, which carries no rating, is the
control and barely moves in any build: DOM 48.2 to 114.1 sd 15.3, canvas before
58.6 to 160.8 sd 22.1, canvas after 46.3 to 133.1 sd 21.1.

The banner box itself (card-relative 7.3, 7.3, 58 by 58):

| build | at rest, mean | hovered, mean |
|---|---|---|
| DOM | 133.4 | 103.2 |
| canvas before | 141.9 | **143.6** |
| canvas after | 141.8 | **89.9** |

At rest the canvas is unchanged to a tenth of a luminance unit, which is the
regression check: moving the banner out of the plate did not move or dim it.
Hovered, it goes away, as the DOM's does.

`shots/n2-checkbox-ground.png` is the DOM card at rest, the DOM card hovered,
the canvas card hovered before, and the canvas card hovered after.

Zero errors in all three runs, one swallowed write in each.

---

## N3, and the other half of F11. A clamped title could lose its ellipsis

Commit `ab9c8a6`, `grid-scenes/src/plate.ts`.

F11's fix established that the DOM heading WRAPS at word boundaries rather
than clipping characters, and that half is right and stays. What it got wrong
is what happens next: it appended the ellipsis to the whole-word line whether
or not the ellipsis fitted, and left `overflow: hidden` to tidy up. A clip can
only take the ellipsis AWAY; it cannot shorten the word in front of it. So on
a title whose first line box fills the box, the ellipsis was clipped off
entirely and the line read as a complete phrase.

The previous rule was checked against Chrome's own first LINE BOX, found with
a `Range` walk. Chrome's line box is not what Chrome paints:
`-webkit-line-clamp` lays the first line out at word boundaries, and
`text-overflow: ellipsis` then trims characters off the end of that line to
make room for the ellipsis. The line box holds "admire"; the paint reads
"...pls admi" and an ellipsis.

**Shipped.** The whole-word line is kept, then measured with the ellipsis on
it. If it does not fit, characters come off the end of that line until it
does, which is `clipChars` applied to the LINE rather than to the whole title
(re-measuring against the whole title would let a later word creep back in).

### Measured, on the six overflowing titles this library has on two pages

Both rules run against the live page's own font (700 12.88px Albert Sans at
0.15456px tracking) and its own 251.59px box, so the widths are the ones
Chrome uses:

| card | the old rule's tail | width | the new rule's tail | width |
|---|---|---|---|---|
| p1 #1 LoveRachelle2 | `e2 - I Loves Hit And Scat…` | 236.3 | unchanged | 236.3 |
| p1 #2 EllaGilbert | `la's & Josslyn's Bakery -…` | 249.1 | unchanged | 249.1 |
| p1 #5 "pls admire" | `sty toilet but pls admire…` | **259.3** | `rusty toilet but pls admi…` | **247.3** |
| p2 #9 daintywilder 05-05 | `lder-2020-05-05-37020170-…` | 245.0 | unchanged | 245.0 |
| p2 #19 daintywilder 05-15 | `er-2020-05-15-39708138-My…` | **259.6** | `lder-2020-05-15-39708138-…` | **241.3** |
| p2 #22 daintywilder 05-25 | `er-2020-05-25-42277691-So…` | **258.7** | `der-2020-05-25-42277691-S…` | **251.3** |

| | old | new |
|---|---|---|
| titles whose ellipsis lands inside the 251.59px box | **3 of 6** | **6 of 6** |
| titles whose drawn text is a prefix of the real title | 6 of 6 | 6 of 6 |

And against what Chrome actually paints, in pixels. `shots/n3-titles.png` is
the title strip of all six, DOM against canvas-before against canvas-after, at
2x:

| card | Chrome paints | canvas before | canvas after |
|---|---|---|---|
| p1 #1 | `...And Scat` + ellipsis | same | same |
| p1 #2 | `...Bakery -` + ellipsis | same | same |
| p1 #5 | `...pls admi` + ellipsis | `...pls admire`, **no ellipsis** | `...pls admi` + ellipsis |
| p2 #9 | `...37020170-` + ellipsis | same | same |
| p2 #19 | `...39708138-` + ellipsis | `...39708138-My`, **no ellipsis** | `...39708138-` + ellipsis |
| p2 #22 | `...42277691-S` + ellipsis | `...42277691-So`, **no ellipsis** | `...42277691-S` + ellipsis |

The three titles that were already right did not move at all: the mean
absolute luminance difference between the before and after title strips is
**0.00** on cards p1 #1, p1 #2 and p2 #9, and 0.76, 0.81 and 0.19 on the three
that changed. Against the DOM strip over the last 60 columns, where the
divergence lives, the three that changed go 19.90 to 17.97, 20.81 to 18.33 and
7.17 to 6.84, and the three that did not are identical to two decimal places.
On the "pls admire" card the last inked cluster's topmost ink row moves from
8.0 (a letter, filling the x-height) to 10.0, against the DOM's 11.0 (three
dots on the baseline).

---

## N4. The source still listed Advanced Rating's button as not drawn

Commit `c9ee666`, `grid-scenes/src/settings.ts`,
`docs/briefs/owned-scenegrid/BUILD_LOG.md`.

`knownGaps()` returned "the Advanced Rating plugin's favourite button"
whenever `cfg.advRating` was true, and `index.ts` logged it as a gap. It
stopped being true when `scenegrid-fixes` gave each card a real host element
carrying `scene-card`: the plugin finds the canvas cards the same way it finds
Stash's own and mounts its button on all of them.

The list is now empty and `cfg.advRating` is gone with it, because a config
field nothing reads is the same dead claim one layer down. `knownGaps()`
itself stays, so the next real gap is announced rather than found by a
reviewer.

**It could not be shown going away without forcing the detector.** On this
machine `readCardConfig()` runs before the plugin has mounted anything, so
`document.querySelector('.adv-favourite-card-btn')` reads false and the line
does not print on either build. One hidden element with that class, injected
from a prescript before the page's first script, makes the claim printable:

| | the theme's shipped build | this lane's build |
|---|---|---|
| detector left alone | no gap line | no gap line |
| detector forced true | **`not drawn: the Advanced Rating plugin's favourite button`** | **no gap line** |
| `.adv-favourite-card-btn` on live cards | 45 of 45 (plus the stub) | 45 of 45 (plus the stub) |
| hits | 45 | 45 |
| errors | 0 | 0 |

`docs/briefs/owned-scenegrid/BUILD_LOG.md` now carries a correction where the
claim was made. Two things in that paragraph were wrong and both were
load-bearing: Advanced Rating IS installed and active on this machine, which
is why the gap went unmeasured there, and it is no longer a gap at all.

---

## F12, the duration and count pills' backdrop blur. Still deferred

Not fixed, and not re-litigated. It needs the plate baked AGAINST the cover
rather than beside it, which is a phase and not a fix, and review round 2
corroborated the round-1 reading rather than finding anything new: across 20
cards the drawn pill interior correlates with the cover behind it at 0.88 on
the canvas and 0.89 on the DOM, so the transparency is there in both, and the
canvas pill's mean sits 4.4 luminance units below the DOM's. It now has its
own ledger row carrying those numbers, so the next round does not have to
rediscover that it is deferred on purpose.

## The ledger

Commit `6254b07`, `docs/briefs/owned-pages/LEDGER.md`.

**The canvas-height row is split**, because it named two grids and only one of
them still fits the description. Re-measured at a 1440 by 1000 viewport with
all three switches on, canvas CSS box and backing store identical in each:

| grid | canvas | vertical bleed |
|---|---|---|
| scene (`.refract-scenegrid-canvas`) | 1494 by **1120** | 60px each end |
| entity (`.refract-eg-canvas`) | 1526 by **1080** | 40px each end |
| performer (`.refract-grid-canvas`) | 1494 by **1000** | **none** |

So the performer grid keeps the original row, and the entity grids get one of
their own asking whether 40 is enough for the halo their cards draw, which is
a measurement nobody has taken; the scene grid's 60 came from reading the 32px
and 50px rows above the first card.

**Closed:** the row asking for the owned-scenegrid log's Advanced Rating
correction. N4 made it.

**Added:** F12 with its numbers; this lane's snap-versus-transition divergence
on the hover fades; and the environment note below.

**`ScenePlayer-*.js` throws once on a scene-page-then-back round trip**, and it
is Stash's own bundle. `/scenes?perPage=250`, a real click into scene 202 and
`history.back()`, `window.onerror` captured before the page's first script:

| | with the grid OFF | with the grid ON |
|---|---|---|
| on the scene page | 2 errors, both `stashUserscriptLibrary7dJx1qPFork` | the same 2 |
| after browser back | +1, `Cannot read properties of null (reading 'querySelector')` at `assets/ScenePlayer-2nlSzi3Q.js:25` | the same +1 |
| path after back | `/scenes` | `/scenes` |

Identical in both, which is what makes it an environment note rather than a
finding.

---

## What did not change, and was checked

Every number below is this lane's build against the theme's shipped build on
the same rig in the same session, with the hand-over verified per run.

**Five cold reloads of `/scenes?perPage=250` at 1440**, identical to the node
every time: 1,018 document nodes, 45 hits, 45 hosts, 45 checkboxes, 45
Advanced Rating buttons, 46 performer circles, 2 O buttons, canvas 1494 by
1120, 0 `<video>` elements, first card 17.00 / 147.11 / 273.19 / 159.55, page
height 8,739, no horizontal overflow, signature `t--s-----r------`, 0 errors,
1 swallowed write (stash-tv).

**Relayout** through 1440, 968, 807, 600, 390 and back to 1440. The two builds
are identical at every step:

| width | columns | card | canvas | hits = hosts = checkboxes = plugin buttons | overflow | errors |
|---|---|---|---|---|---|---|
| 1440 | 5 | 273.20 | 1494 by 1120 | 45 | none | 0 |
| 968 | 3 | 304.67 | 1022 by 1120 | 24 | none | 0 |
| 807 | 3 | 251.00 | 861 by 1120 | 30 | none | 0 |
| 600 | 2 | 276.10 | 624 by 1020 | 18 | none | 0 |
| 390 | 2 | 171.10 | 414 by 964 | 26 | none | 0 |
| 1440 | 5 | 273.20 | 1494 by 1120 | 45 | none | 0 |

The banner is positioned from `plateGeometry` at the card's own size, so it
tracks the card through all six steps and the four counts stay equal at every
one, which is the leak check.

**The tab-cycle stability check still passes.** Two full cycles per page, all
three grid switches on, real selector-resolved clicks on each visible tab,
`window.onerror` captured before the page's first script:

| page | tabs | cycle 1 hits | cycle 2 hits | errors |
|---|---|---|---|---|
| studio 505, theme build | Scenes, Performers, Subsidiary Studios | 4 / 3 / 25 | 4 / 3 / 25 | **0** |
| studio 505, this build | the same | 4 / 3 / 25 | 4 / 3 / 25 | **0** |
| performer 5, theme build | Scenes, Galleries, Images, Appears With | 40 / 1 / 15 / 20 | 40 / 1 / 15 / 20 | **0** |
| performer 5, this build | the same | 40 / 1 / 15 / 20 | 40 / 1 / 15 / 20 | **0** |

Those are the fix-round-1 counts, unchanged.

**Lite mode is still still.** Mean absolute channel difference between two
full-page screenshots one second apart, `/scenes?sortby=rating&sortdir=desc`
at 1440, this build:

| | change over 1 s | glow textures | signature |
|---|---|---|---|
| base | 14.18 | 6 | `t--s-----r------` |
| lite | **0.00** | 0 | `tl-s-----r------` |

**Performance, on the measurement this rebuild exists for.** The
style-recalculation probe CLAUDE.md's open issue specifies (a custom property
on `documentElement` plus a `body.offsetHeight` read, thirty times), median of
five passes, `/scenes?perPage=250` at 1440:

| build | 30 passes, median | document nodes | `<video>` elements |
|---|---|---|---|
| canvas, the theme's shipped copy | 267.6 ms | 1,018 | 0 |
| canvas, this build | **200.1 ms** | **1,018** | 0 |
| Stash's DOM grid | 1,659.8 ms | 18,341 | 250 |

The node count is identical: the banner is a Pixi sprite, not an element, and
nothing in this lane adds or removes a DOM node. The recalculation median did
not regress, which is the question that mattered; it reads a little cheaper
here and the two ranges overlap (203.3 to 352.6 against 196.8 to 251.4), so
that is the instrument rather than a claim. The grid is 8.3x cheaper than the
grid it replaces.

**Nothing reached the database.** After the last run the server's
`{ configuration { ui } }` holds 52 `refract` keys and none of
`webglSceneGrid`, `webglPerformerGrid`, `webglEntityGrids`, `sgfix2Scene`,
`liteMode`, `lightMode` or any `own*` key. Scene 202 still reads
`o_counter: 9` and `rating100: 90`. Every run's swallowed count is 1
(stash-tv's `ConfigurePlugin`); no run in this lane clicked an O pill.

## What this lane did not do

- **F12**, above, and everything the earlier logs already list as deferred:
  the tag and performer hover popovers, the 3D tilt and its glare, light mode,
  the Classic card, release packaging.
- **The performer and entity grids' vertical bleed.** Measured and split into
  two ledger rows; the change belongs to those bundles' lanes.
- **The performer grid's favourite vignette under reduced motion.** Still a
  ledger row, still not this bundle's.
- **`grid-scenes/src/layout.ts`.** Shared with `grid` and `grid-entities`, so
  it was read and not touched.
- **A headed browser.** Everything here is headless Chrome on the machine's
  real GPU at DPR 1, with `--autoplay-policy=no-user-gesture-required`. N1
  reproduced at the review's own numbers and its cure is measurable here, so
  the rig is the same one the review used; a headed check would still settle
  the preview beyond argument in a minute.
- **A scene with a genuinely missing cover.** Zero of this page's card images
  fail to load, and nothing this lane changed touches cover loading.

## Gates

`node --check refract.js` and `bash tools/lint/run.sh refract.js` both exit 0
before every commit (this lane does not touch `refract.js`). `tsc --noEmit`
clean and `vite build` clean in `grid-scenes` before every commit, with
`dist/` committed beside its source.
