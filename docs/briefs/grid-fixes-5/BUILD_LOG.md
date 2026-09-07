# grid-fixes-5 build log

Findings N1 to N3 of `docs/briefs/review4-grid/REVIEW.md` and its three
ledger corrections, plus three items relayed mid-round by the overseer:
finding 1 of `docs/briefs/review4-front/REVIEW.md` (the PixiJS ImageSource
warnings), finding 2 of `docs/briefs/entitygrids-fixes-4/BUILD_LOG.md`
carried to this grid (the hit layer does not follow the hover, and the 2px
lift), and polish-4's rewritten switch help against `knownGaps()`.

R1 stays a ruling: the canvas grids ship as previews with documented gaps,
and the card's back, the Ascension rank and score and the count popovers are
not built this round. This lane touched no file in `css/`.

Branch `grid-fixes-5`, worktree `C:\Users\ethork\Projects\stash-refract-gridfix5`,
based on `entity-pages` at 0aa5c5c.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only: every run carried the write guard, and the one write
  path this lane touched was exercised entirely inside a prescript that
  refuses the mutation.
- The theme's deploy directory was never touched. Before the first
  measurement, with `\r` stripped from both sides, the deployed
  `grid/dist/refract-grid.js` (md5 `9940325637537539ab08c3d1caed10fb`) and
  `pages-front/dist/refract-front.js` (md5 `0083111fbbab263066f660d68658453b`)
  are byte-identical to this worktree's copies at 0aa5c5c, so every "before"
  number is the shipped candidate. Every run printed the same deploy
  fingerprint, `c594d0baaf09`, which is review4-grid's.
- **One dev plugin, `refract-gridfix5-dev`**, whose id sorts after `refract`
  so Stash loads it first and its registration is the one kept. It carries
  `refract-grid.js` and `refract-front.js`. `swap.sh old|new` puts either
  build in it, so before and after are measured through the same door and a
  "before" run is not a run with no plugin. This lane changed no stylesheet,
  so no CSS dev plugin was needed. `mutation { reloadPlugins }` makes Stash
  notice the directory and writes nothing.
- **The hand-over is proved, not assumed**, on the grid: every grid run
  carried `pre-first-wins.js`, which keeps the FIRST registration of
  `PerformerCardGrid` and drops every later one, and every run reported
  `{"PerformerCardGrid":2,"kept":...,"dropped":...}`. The home page carries
  no first-wins prescript, for the reason grid-fixes-4 wrote down (with it,
  the surviving `FrontPage` registration reads the seeded key as off and the
  canvas never mounts); the home runs are told apart by their numbers
  instead, and the eyebrow's ink is a 30-point discriminator between the two
  copies.
- Probe port 9251, `PROBE_LANE=grid-fixes-5`, a private copy of `probe.js`
  and `stamped.sh` with the port changed and nothing else. Every run carried,
  in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js` and
  exactly ONE locked seed (`pre-grid-on.js` / `pre-grid-off.js`, or
  `pre-ownFrontPage-on.js` / `-off.js` for the home page).
- Clicks and hovers are real CDP input events. Every pixel comparison is
  taken under `PROBE_MEDIA="prefers-reduced-motion:reduce"`, because two
  frames of a floating tiered card are not the same picture.
- The user's live card configuration, read off the body: `refract-perf-layout-card`,
  `refract-flourish-tiers`, `refract-rating-system-stars`, `refract-purple`,
  `refract-minimal-cards`, `refract-pc-hide-score`,
  `refract-performer-card-hover`, `refract-cb-tray-off`. Dark, not lite.
- **No writes escaped.** After the last run `{ configuration { ui } }` holds
  no `own*Page`, no `webgl*` and no `gridfix*` key at the top level or under
  `refract`, and the user's own values are intact: `refract.pcPills` still
  `rating,age,o,scenes`, `refract.pcCountryMode` still `name`,
  `refract.accent` still `purple`, `refract.liteMode` and
  `refract.lightMode` still `0`, `refract.flourish` still `extravagant`,
  `refract.perfCardStyle` still `refract`. **One heart was clicked**, on
  performer 1691 (1cunningkitten), in the run whose mutation was refused;
  1691 and 1310 both still read `favorite: false` on the server.
- **A note for the next lane: the machine ran out of disk mid-round.** The
  shared TMPDIR held 4,824 `refract-probe-<pid>` Chrome profiles from every
  lane's runs and `C:` reached 100 per cent with 45 MB free, which shows up
  as a probe that reports "the app shell loaded but the Refract plugin did
  not". Removing the profile directories older than thirty minutes (never by
  pid, and never by killing Chrome) returned 87 GB. `probe.js` does not
  clean its own profile up.

---

## 1. N1: the stat strip's eyebrow and value are baked much too white. `0951218`

`grid/src/plate.ts`, which `pages-front` bakes through, so `pages-front/dist`
is rebuilt with `grid/dist`.

### What the theme actually does

Read off the live DOM card at 1440, not from the source:

```
.stash-perf-label      background-image
  linear-gradient(135deg, rgba(255,255,255,0.85) 0%, rgba(168,85,247,0.85) 100%)
.stash-perf-stats > * > span (the value)
  linear-gradient(135deg, rgb(255,255,255) 0%, rgb(168,85,247) 100%)
both                   filter
  drop-shadow(rgba(0,0,0,0.85) 0 1px 2px) drop-shadow(rgba(168,85,247,0.85) 0 0 4px)
```

`--badge-color-bright` on an untiered card is the literal white and
`--badge-color` is the accent, so each run ramps from white at its top left
to accent purple at its bottom right. Two facts decide the fix and both are
measurable: the alphas differ (0.85 for the label, 1 for the value), and
**`background-clip: text` paints the background over the ELEMENT'S own box**.
The label's box is its own text, centred in the pill (`Scenes` is 31.08 x
7.14 in a 61.80-wide pill), and the value's box is its own number (`346` is
24.50 x 13.09). So each run carries the whole ramp rather than a slice of a
pill-wide one.

### What the bake did

The label was filled `bright / white(0.95) / bright` across the PILL's box,
which on an untiered card is white at all three stops: a flat white eyebrow
with no accent in it at all. The value ran `white / bright / colour` across
the pill's box too, so its glyphs sampled the pale half of a ramp two pills
wide. Both carried one black shadow at canvas blur 2 and no accent glow at
the DOM's radius.

### The fix

`css135(ctx, x, y, w, h)` builds a CSS `linear-gradient(135deg, ...)` over an
arbitrary box: the gradient line is `(w + h) / sqrt(2)` long, centred on the
box, so the endpoints are `(w + h) / 4` out from the centre on each axis.
Each run is then drawn through `dropShadowChain` with the DOM's own two-pass
filter, `[black 0.85 at 2 * DROP offset 1, colour 0.85 at 4 * DROP]`, `DROP`
being this file's measured fact that a `filter: drop-shadow` radius is twice
a canvas shadow's on this engine.

**And both runs sat a pixel high**, which the same rewrite fixes for free:
`textBaseline: 'middle'` centres the em square where `line-height: 1` centres
the line box. `baselineFor` is the half-leading arithmetic every other run on
this plate already uses.

### Measured, `/performers?sortby=name&perPage=40` at 1440 dark, reduced motion

Windows are the DOM's own `.stash-perf-label` and value-span rects, so all
three builds are read inside the same boxes. Ink is the share of the box over
luminance 150; tint is mean `B - G`.

Card 1 (untiered), the four labels:

| | Rating | Age | O Count | Scenes |
|---|---|---|---|---|
| canvas before, ink | 37.1% | 40.2% | 30.5% | 35.9% |
| canvas after, ink | **11.0%** | **11.6%** | **8.3%** | **12.4%** |
| DOM, ink | 8.1% | 10.9% | 6.4% | 10.1% |
| canvas before, tint | 37.1 | 52.6 | 55.2 | 31.4 |
| canvas after, tint | **73.3** | **87.2** | **86.0** | **71.7** |
| DOM, tint | 69.0 | 82.4 | 82.9 | 68.8 |

Card 2, the two labels the review did not quote, because they are the
brightest tints on the page and the worst case for an overshoot: O Count ink
33.1 to **8.6** against 8.6, tint 72.9 to **102.6** against 101.4; Age ink
36.1 to **13.4** against 11.8, tint 67.2 to **100.4** against 99.8.

Card 3 (a warm tier, so the tint is negative):

| | Rating | Age | O Count | Scenes |
|---|---|---|---|---|
| canvas before, ink | 45.3% | 38.7% | 30.9% | 34.6% |
| canvas after, ink | **27.6%** | **18.5%** | **12.4%** | **17.5%** |
| DOM, ink | 20.2% | 16.8% | 9.7% | 13.8% |
| canvas before, tint | -28.7 | -24.6 | -27.3 | -23.0 |
| canvas after, tint | **-43.6** | **-40.4** | **-39.9** | **-39.0** |
| DOM, tint | -41.2 | -39.9 | -39.7 | -37.8 |

The values, same run: card 1's `346` ink 44.6 to **25.0** against 23.7 and
tint 58.6 to **72.3** against 70.3; card 2's `40` ink 44.8 to **28.1**
against 25.8, tint 59.8 to **72.0** against 70.3; card 3's four values ink
39.2 / 40.7 / 39.4 / 40.7 to **33.1 / 30.3 / 32.7 / 30.8** against 30.4 /
29.4 / 28.8 / 29.4.

The review's own window, `/performers?q=1cunningkitten` at 1440, reproduces
it: labels ink 34.3 / 35.3 / 30.1 / 34.4 to **11.0 / 10.9 / 8.9 / 12.5**
against the DOM's 8.1 / 10.9 / 6.6 / 9.8, tint 37.1 / 53.8 / 54.8 / 32.2 to
**73.3 / 86.9 / 86.5 / 71.5** against 69.0 / 82.4 / 83.3 / 68.4. The
review's ruling asked for the ink to cross from 30-to-43 per cent into the
theme's 7-to-18 and the tint from 34-to-58 into 68-to-83; the ink lands
inside it on every box, and the tint lands inside it on six of the eight
boxes measured, the two exceptions being 86.9 and 86.5 where the DOM's own
figures are 82.4 and 83.3. Every box is within 4.6 of the DOM and the worst
gap before was 51.

**It is not the pill's own fill.** Subtracting each pill's interior median,
the label's ink over its own fill goes +44.94 / +29.88 / +34.13 / +45.55 to
**+21.34 / +8.15 / +12.01 / +22.17** against the DOM's +17.99 / +8.09 /
+10.88 / +19.45, and the Scenes value's +55.91 to **+32.99** against +31.51.

**The baseline.** Scanned row by row inside the DOM's own boxes, the
eyebrow's ink filled rows 0 to 4 of a 7-row box where the DOM's fills 1 to 5,
and the value's rows 1 to 9 of a 13-row box where the DOM's fills 2 to 10.
Both now fill the DOM's rows exactly, and the row profile has the DOM's
shape: `[0, 15, 11, 9, 10, 8, 0]` against `[0, 15, 9, 9, 12, 7, 0]` on the
Rating label, where before it was `[18, 15, 19, 18, 15, 0, 0]`.

**Nothing else on the card moved.** The before and after frames of
`/performers?sortby=name&perPage=40` at 1440 differ in 35,460 of 1,440,000
pixels, and on all four cards every one of them is between card-relative y
362 and 398, which is the pill strip: **0 changed pixels above the strip's
top edge** on any card. So the name band, the gender glyph, the tier sash,
the thumbnail, the heart and the country caption are byte-identical. The
country caption reads 118.1 mean / 7.5 per cent ink / -26.2 tint on both
builds against the DOM's 120.6 / 10.5 / -29.6.

**The home rows carry it**, through the same file. DOM label boxes on the
home performer row at 1440, ink and tint, before to after against the DOM:
Calista Melissa 40.5 / 38.7 / 33.6 / 46.1 to **14.8 / 14.3 / 11.6 / 19.8**
against 12.9 / 16.8 / 11.2 / 18.4, tint 34.9 / 28.6 / 33.8 / 38.8 to **69.9
/ 63.0 / 66.1 / 74.8** against 68.5 / 62.9 / 64.0 / 72.1; Reina Flore ink
41.4 / 37.0 / 33.2 / 39.6 to **17.1 / 14.3 / 9.7 / 16.6** against 15.2 /
16.8 / 11.2 / 16.1, tint 22.3 / 22.3 / 26.1 / 18.3 to **58.3 / 57.4 / 58.9
/ 56.2** against 55.7 / 57.5 / 55.8 / 54.3. The two cards on bright covers
(Leona Mia, Carly Kiss) run over the DOM's ink, which is the pill-interior
residual grid-fixes-4 recorded, not this text.

Screenshots: `shots/strip-dom.png`, `shots/strip-before.png`,
`shots/strip-after.png`, the isolated card's strip at 3x.

---

## 2. N2: the country link's band is the strip row, not the caption's ink. `0951218`

`grid/src/plate.ts`, same commit, because it is the same file and the same
measurement pass.

### What the theme gives

`a.stash-perf-country` is a block in the chin's flex column and spans the
row: **153.73 wide on a 171px card and 255.81 on a 273px one**, which is the
card less `STRIP_INSET_X` on each side. One thing the review's sentence does
not say and this instance shows: the anchor reaches that width through
`refract-country-with-rank`, which sets `display: flex; align-self: stretch`
on a card carrying an Ascension badge; a card without one keeps
`align-self: flex-start` and shrinks to its caption (81.38 wide for "United
Kingdom" at 1440). The ruling is the row, so the row is what the canvas
takes, on every card and in both country modes (the flag chip lives inside
the same anchor).

### The fix

`countryLinkW(cardW)` returns `cardW - STRIP_INSET_X * 2` and both country
hits report it. The band is a target, not a drawn thing: no plate pixel
moves. Once it spans the row it overlaps the Scenes pill's band, which is
what the pairwise splitter in `grid.ts` has existed for since grid-fixes-4
and had never fired on this library.

### Measured at 390 x 844, dark, reduced motion

| route | country target, before | after | the theme |
|---|---|---|---|
| `/performers?sortby=name&perPage=40` | 29.61 to 64.45 wide, 44 tall | **153.72 wide, 32.28 tall** | 153.73 wide (with-rank), 11.20 tall |
| `/tags/52/performers` | **18.02** to 43.94 wide, 44 tall | **138.72 wide, 32.28 tall** | 138.71 on a 156.09 card |

The two bands now share the strip's height instead of overlapping it. Before,
the country band ran y 558.19 to 602.19 and the Scenes band 578.80 to 622.80,
a 23.4px overlap in y that stayed harmless only because their x ranges were
disjoint; after, the country band ends at 590.47 and the Scenes band starts
at 590.48. Both are shorter than 44 and that is the trade the ruling asked
for: the country target's area goes from 29.61 x 44 (1,303) to 153.72 x
32.28 (**4,962**), on the axis a thumb is least accurate on.

**Nothing steals anything.** Overlapping pairs over every favourite, check
and sub anchor: **0 of 46** targets on `/performers` at 390 and **0 of 59**
on `/tags/52/performers`, and every in-viewport target answers
`elementFromPoint` with itself at its centre and at both vertical edges, 54
of 54 on `/performers` (the tag tab's first row is below the fold, as the
review found).

**The card link's share is back at the theme's.** Sampling every other pixel
of a card at 390 with `elementFromPoint`:

| card | canvas before | canvas after | the theme |
|---|---|---|---|
| Aaliyah Hadid (has a country) | 83.86% | **77.53%** | 77.73% |
| Aaliyah Yasin (has a country) | 81.51% | **76.94%** | 77.33% |
| 1cunningkitten (no country) | 87.25% | 87.25% | 77.59% |

A card with no country is unchanged and still over the theme's, because the
canvas has almost no dead area (0.35 per cent against the theme's 11 to 12)
rather than because it takes taps from anything.

**1440 did not regress.** On `/performers?perPage=250` at 1440 the country
target goes 35.23-to-99.61 wide to a flat 255.81, which is the theme's own
number, with 0 overlapping pairs over 92 targets and the hit test 106 of 108
both before and after (the two are targets the sticky toolbar covers, and
they read the same on the build before this one).

---

## 3. N3: the favourite's failure toast says what to do. `8cedaba`

`grid/src/grid.ts`. 6.21 asks an error for what happened **and** what to do;
the sentence stopped at the first half. One clause, naming the control the
reader is looking at, because the heart is already back where it started and
pressing it again is the whole of the recovery.

Exercised with a real click at (248.6, 178.83) on card 1's heart, 1440 dark,
under a prescript that answers `PerformerUpdate` with a GraphQL error, so
nothing reached the database. Stash's own toast container reads:

```
Could not add 1cunningkitten to favourites. Press the heart again to retry.
```

`aria-pressed` goes back to `false` and the accessible name back to "Add
1cunningkitten to favourites". The guard's swallowed list holds one entry and
it is stash-tv's `ConfigurePlugin`. The one console error in that run belongs
to another plugin and the ledger already records it.

The same string exists in `grid-entities/src/grid.ts`; it was left alone,
because the entity grids are another lane's surface and their own review
raised it as N9 there.

---

## 4. The PixiJS ImageSource warnings. `ed32946`

`pages-front/src/frame.ts` and `pages-front/src/renderer.ts`. Relayed from
review4-front finding 1.

**Where the eight lines come from.** `requestLogo` called `Texture.from(img)`
on an `HTMLImageElement`, which makes an `ImageSource`. Read out of the
bundle, Pixi 8.6.6's `ImageSource` constructor does not upload an image
element at all:

```js
if (e.resource instanceof HTMLImageElement) {
  const t = createCanvas(e.resource.width, e.resource.height)
  t.getContext("2d").drawImage(e.resource, 0, 0, ...)
  e.resource = t
  warn("ImageSource: Image element passed, converting to canvas. Use CanvasSource instead.")
}
```

So the library was already doing the work and printing a note about it once
per texture, and the note is addressed to this file. `bakeLogo` builds the
same canvas at the image's natural size and scale 1 and hands that over, so
the uploaded pixels are unchanged and `Texture.from` picks `CanvasSource`,
the class the message asks for. The logger is not touched.

Measured at 1440 x 1520 on a three-row home page with `refract.ownFrontPage`
seeded on:

| | before | after |
|---|---|---|
| `PixiJS Warning` lines | **8** | **0** |
| `ImageSource` lines | **8** | **0** |
| canvases | 3 | 3 |
| uncaught errors | 0 | 0 |

The page's own lines all survive: the mount line, the card signature
(`tR--s-------------|t|rating,age,o,scenes`), the not-drawn list, and one
row line each for rows 0, 1 and 2. (The first three appear twice in the log,
because the rig loads two copies of `pages-front`; the row lines appear once
each, which is the count that comes from the page rather than from the rig.)

**On `/performers` there were none before and none after.** The review's note
that "the same string is in `grid/dist/refract-grid.js`" is true and is not a
symptom: the string is in that bundle because Pixi is bundled into it.
Measured with the grid switch on, one canvas and 20 hits: `PixiJS` lines
**0**, `ImageSource` lines **0**, before and after.

---

## 5. The hit layer walks the card's hover transform. `487a79d`

`grid/src/grid.ts` and `grid/src/renderer.ts`. Relayed from
entitygrids-fixes-4 finding 2.

**There was no 2px lift to drop.** `applyTransform` already sets
`position.set(this.cx, this.cy + dy)` with `dy` zero except for the two
floating tiers, so this grid never carried the entity grids' minus two.
Confirmed against the theme rather than read: the DOM card's centre is
(720.01, 371.62) at rest and (719.98, 371.61) hovered at 1440, and (105.95,
232.52) against (105.93, 232.51) at 390, so it scales and does not move; the
canvas card's hovered centre is (719.99, 371.64) and (105.94, 232.51).

**The targets did not follow.** Every rect in the hit layer was positioned
once at mount and never touched again, so the drawn card grew 1.04 under
anchors that stood still. `hoverTargets` now scales the hit rect, the
favourite, the checkbox and every sub anchor by `HOVER_SCALE` about the
card's own centre, written as a `transform-origin` in each element's own box,
and gives them a `z-index` over a resting neighbour's the way `03_cards.css`
gives a hovered `.grid-card` `z-index: 1000`. `HOVER_SCALE` is exported from
`renderer.ts` so one constant drives the picture and the targets. A transform
rather than four rewritten position and size properties: it costs no layout,
and a rest position that is never recomputed cannot drift from the one the
baker used. `setCardHover` is the single place that says a card is hovered,
so the drawn card and its targets cannot disagree; a plate that lands while
the pointer is already on the card re-applies it.

**Measured with a real pointer on the card's centre**, `/performers?q=1cunningkitten`,
dark, reduced motion, against the theme's own hovered card in the same place:

1440:

| | canvas before | canvas after | the theme |
|---|---|---|---|
| card hit | 583.39, 167.23, 273.19 x 408.80 | **577.93, 159.06, 284.11 x 425.15** | 577.91, 159.01, 284.14 x 425.19 |
| favourite | 789.81, 178.73, 50.38 x 50.38 | **792.61, 171.02, 52.39 x 52.39** | 792.61, 171.01, 52.40 x 52.42 |
| Scenes link | 786.30, 530.42, 61.59 x 36.20 | **788.95, 536.77, 64.06 x 37.65** | 788.74, 536.73, 64.25 x 37.67 |
| checkbox | 591.39, 178.03, 31.50 x 31.50 | **586.25, 170.29, 32.76 x 32.76** | Stash draws 17.5 |

390:

| | canvas before | canvas after | the theme |
|---|---|---|---|
| card hit | 20.39, 104.69, 171.09 x 255.64 | **16.97, 99.57, 177.94 x 265.87** | 16.95, 99.55, 177.96 x 265.92 |
| favourite | 124.72, 116.19, 50.38 x 50.38 | **125.47, 111.53, 52.39 x 52.39** | 125.47, 111.53, 52.40 x 52.41 |
| Scenes link | 141.53, 316.33, 41.27 x 44 | **142.95, 319.68, 42.92 x 45.76** | 142.79, 329.84, 43.09 x 25.84 |

Every target is within 0.21px of the theme's in x, y and size, except the
checkbox (the canvas's own larger target over Stash's 17.5px mark, a
deliberate floor) and the Scenes link's height at 390 (the touch floor, also
deliberate).

**The drawn card against its own target**, read off the run's own
screenshots. Each edge is the intensity-weighted centroid of the absolute
first difference of the luminance profile across it, over the middle 40 per
cent of the card's own width or height:

| | left | right |
|---|---|---|
| 1440, at rest | 0.44 | -0.47 |
| 1440, hovered, before | **5.71** | **4.90** |
| 1440, hovered, after | **0.25** | **-0.56** |
| 390, at rest | 0.42 | -1.20 |
| 390, hovered, before | **3.74** | **2.88** |
| 390, hovered, after | **0.32** | **-0.55** |

**The top and bottom edges of a hovered canvas card are not resolvable on
this route, and the honest thing is to say so** rather than to quote a
number the method did not produce. The card's chin is dark, the page ground
under it is dark, the hover glow softens what is left, and on a list page the
next row's card sits 1.8px below a hovered card's bottom edge: three
different windows put the peak on the strip, on the shadow or on the next
card. The left and right edges are unambiguous in every frame, and the
target-against-the-theme table above covers all four sides exactly, since
the drawn card matches the theme's card at rest to 0.02px.

**A gap this leaves, recorded rather than fixed.** The two floating tiers bob
and scale every frame in `tick`, and the hit layer does not follow that. A
per-frame write to four inline styles per card is the document-wide churn
this rebuild exists to remove; under reduced motion the tiers do not float at
all, and at default motion the theme's own floating card drifts against its
own hit box by the same amount. Added to the ledger as a row rather than
built.

---

## 6. The console names the same four gaps as the switch. `ce5de6a`

`grid/src/settings.ts`. polish-4 (`a1bc154`) rewrote the Performer list
switch's help to name four things the grid does not draw; `knownGaps()` named
one of them, so a user who read the switch and then the console got two
different answers about the same card.

The four strings are now the row's own words, with a comment in each
direction saying the row is the source of truth. They are copied rather than
imported, and the comment says why: `refract.js` is not a module, and the
row's text exists only inside a React element that is built when the settings
panel is open, so there is nothing for this bundle to read at mount.

**The Ascension clause is unconditional now, for a measured reason.**
`cfg.ascension` asks the document for `.hon-battle-rank-badge`, which only
ever exists on a DOM performer card, which is the thing this grid replaces:
with the switch on the probe read false on every list, `knownGaps` returned
an empty array and **the line was not printed at all**, on an instance where
Ascension is installed and the theme's card draws its badge. `pages-front`
hit the same wall and answers it with a plugin-list query; here the switch's
own sentence is the answer, because a settings row cannot know either and
saying the same four things as the switch is the point of the list. The
`ascension` field stays on `CardConfig` for a reader who wants the DOM's
answer; nothing reads it.

Read back on a live mount of `/performers?sortby=name&perPage=40` at 1440
with the switch on, one canvas, 20 hits, 0 uncaught errors:

```
[refract-grid] not drawn yet: the card's 3D tilt under the pointer and the
glare that sweeps with it; the back of the card; the Ascension rank; the
hover lists behind a card's counts
```

---

## 7. The ledger's three corrections

`docs/briefs/owned-pages/LEDGER.md`.

1. **The reduced-motion tier halo row is gone.** review4-grid's R2 closed both
   halves with its own numbers.
2. **The favourite-vignette row gains a clause**: where both builds do scatter
   the static hearts, the canvas puts 264 in the picture's middle band
   against the DOM's 1199 under reduced motion and 692 against 1548 at
   default, while the whole-card counts stay close (2760 against 3122), so
   that half is where the hearts land rather than whether they are drawn.
3. **The popover row now says whose the `title` fallback is**: the entity
   grids', not this one's. On `grid/` the hit-layer elements carry no `title`
   at all, only `aria-label`, and the two sub links are real links with real
   names.

The review's other two suggested rows (N1's baked-white text, N2's country
target) are not added, because both are fixed above.

---

## What did not regress

All on the final build, through the dev plugin, with the first-wins
prescript.

**Ten scroll cycles**, each assigning `scrollTop = scrollHeight`, waiting
800ms, assigning 0, waiting 800ms, on `/performers?perPage=250`:

| width | scrollHeight | live / hits / checks | cells covered | nodes | errors |
|---|---|---|---|---|---|
| 1440 | 21,196 | 20 / 20 / 20 every cycle | 10 of 10 every cycle | 630, same as rest | **0** |
| 390 | 33,120 | 10 / 10 / 10 every cycle | 4 of 4 every cycle | 584, same as rest | **0** |

The build before this one reads 630 nodes at 1440 too, so the eight-node
difference from review4-grid's 622 is the rig loading a second bundle copy,
not this lane.

**A resize sweep** through 1440, 968, 807, 600, 390 and back to 1600 in one
document, with a settle at each stop: 111 targets, **0 overlapping pairs**,
hit test 160 of 165, `scrollWidth` 1600 with no horizontal overflow, **0
errors**. The build before this one reads 111 / 0 / 160 of 165 as well, so
the five are pre-existing (targets under the sticky toolbar).

**Modes**, `/performers?sortby=name&perPage=40` at 1440: reduced motion 1
canvas, 20 hits, 32 subs, 630 nodes, 0 errors; reduced transparency the same
to the node; lite 1 canvas, 20 hits, 32 subs, 630 nodes, 0 errors; light
falls back with one line, `[refract-grid] falling back to the DOM grid: light
mode`, 40 DOM cards, 3,581 nodes, 0 errors.

## What is still open

1. **The hit layer does not follow a floating tier's per-frame transform.**
   Section 5.
2. **The pill interiors still read 2 to 6 levels over the theme's on a bright
   picture**, which is the `backdrop-filter: blur(6px)` this bake cannot
   reproduce. Unchanged by this round, and it is why the two home cards on
   bright covers run over the DOM's ink in section 1.
3. **The label's tint runs 3 to 4 over the theme's on the two highest-tint
   pills** (86.9 and 86.5 against 82.4 and 83.3). Every other box is within
   4.6 and most within 2.
4. **The top and bottom edges of a hovered canvas card cannot be read off a
   screenshot on a list page.** Section 5 says why; the target-against-theme
   comparison covers the same question exactly.
