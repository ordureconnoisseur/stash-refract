# entitygrids-tilt build log

The last two things the WebGL studio, tag, group, gallery and image grids
drew differently from the theme's own cards, so that the canvas grids can be
on by default in 1.25.0:

1. **the card's 3D tilt under the pointer and the glare that sweeps with
   it**, taken from `grid/src/tilt.ts`, the shared module the performer grid
   built (`docs/briefs/grid-tilt/BUILD_LOG.md`);
2. **the studio overlay's hover fade**, the one gap
   `docs/briefs/entitygrids-inventory/BUILD_LOG.md` found and deliberately
   left, because fixing it properly meant lifting the name out of the plate
   and that touches all five card types.

Three commits: `ee6283a` the tilt, the glare and the overlay fade,
`f037aee` a new tilt per card size rather than the module's `resize`, and
this log.

Branch `entitygrids-tilt`, worktree
`C:\Users\ethork\Projects\stash-refract-entitygridstilt`, based on
`entity-pages` at `e058e20`. Only `grid-entities/` changed, plus this log and
its shots. `layout.ts` is shared with `grid` and `grid-scenes` and was not
touched; neither was `css/`, `refract.js` or anything under `grid/src`.

## Environment

- **One dev plugin, `refract-zz-egtilt-dev`**, carrying
  `refract-entitygrids.js` alone. Its id sorts after `refract`, so Stash
  loads it first in descending id order and its `patch.instead` wins. No CSS
  dev plugin: this lane changed no stylesheet, and
  `grid-entities/dist/refract-entitygrids.css` is byte-identical to the
  committed copy at `e058e20` with `\r` stripped from both sides, checked
  rather than assumed. The dev plugin was removed at the end of the lane and
  the theme's own deploy directory was never written.
- **The hand-over is proved by SOURCE, not by order.** `pre-mine-wins.js`
  keeps the registration whose `patch.instead` stack names this lane's dev
  plugin and drops every other, and prints where each came from. Every run
  below reported

  ```
  dropped 5, kept 5
  ["refract-zz-egtilt-dev KEPT" x5, "unknown dropped" x5]
  ```

  one KEPT per patch point, so the copy under every number here is this
  lane's. ("unknown" is the theme's own copy: its URL is
  `/plugin/refract/...`, which carries no `refract-<lane>` token at all.)
- Probe port **9257**, `PROBE_LANE=entitygrids-tilt`, fresh copies of the
  CURRENT `tools/measure/probe.js` and `stamped.sh` with 9223 changed to 9257
  and nothing else, plus `tools/measure/entity/` beside them because
  `stamped.sh` reads `entity/pre-light.js` from its own directory. No private
  probe feature: the pointer walks and the timed screenshot series are the
  shared `PROBE_ACTIONS`, the single hovers the shared `PROBE_HOVER`, the
  conditions the shared `PROBE_MEDIA`, the widths the shared dimension
  argument.
- Prescripts in order: `pre-mine-wins.js`, `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js`, `pre-clear.js`, the fixture where a run needs one
  (`pre-fx.js`, with a one-line config before it), `entity/pre-light.js` on
  light runs, `pre-lite.js` on lite runs, `pre-rm.js` on reduced-motion runs,
  then exactly one seed (`pre-webglEntityGrids-on.js` or `-off.js`). Every
  prescript ends with a semicolon.
- One server: the user's library behind the auth proxy on **:9998**, read
  only, the guard on every run. The only body the guard swallowed on any run
  of this lane is stash-tv's own `ConfigurePlugin`, one per load. **Nothing
  was written**: no studio, tag, group, gallery or image, and no image or
  preview generated on the server.
- `{ configuration { ui } }` read after the last run: **52** refract keys, no
  `own*` key and no `webgl*` key at the top level or under `refract`, which
  is where entitygrids-inventory left it.
- **Before and after both measured on the live instance, through the same
  door.** `swap.sh old|new` puts either build in the one dev plugin. The
  before build is the committed dist at `e058e20`, fingerprint
  `1c45baa82cc3`, which is entitygrids-inventory's after; this lane's is
  `31da665b43c3`, and that is the hash the committed dist rebuilds to. Every
  run printed the same theme fingerprint, `9adb44f2c2e2`.

---

## What this surface needed that the performer grid did not

The module is imported, not copied: `grid-entities/vite.config.ts` aliases
`pixi.js` to this folder's own copy, the way `pages-front` already does for
the shared plate code, so there is one pixi in the bundle and one copy of the
tilt, and nothing in the grid lane's tree is touched. `tsconfig.json` carries
the matching `paths` entry so `tsc` resolves it too. Four adaptations, each
of them measured rather than reasoned about.

### 1. The tilt is synchronised at the CLAIM, not at the mount

`createCardTilt` takes one card size. On the performer grid that is one
number per page; here `box.cardH` is the **flex line's** height, and a line
whose tallest card is taller than the next line's stretches every card in
it, so two cards on one page differ by tens of pixels.

Built from the first mounted card, the drawn card at 390 on `/studios` came
out **8.615px** out at the worst corner and its hovered box read
`[16.62, 91.33, 179.95, 315.67]` against the theme's
`[16.60, 99.65, 179.97, 298.73]`: a card projected at another row's height.
At 1440 the same build was 0.03px out, because every row there happens to
match, which is exactly the shape of bug a single-width check cannot see.

`syncTilt(box)` now runs from `setHover` immediately before the claim. A
mount does nothing; `resize` is reached only when the pointer crosses to a
card of a different height, and costs one render texture.

### 2. No glare on an image card, and that is the theme's own choice

`cardTiltBind` builds the `.stash-tilt-glare` overlay only
`if (!card.classList.contains("image-card"))`, with the reason in the source:
the sheen painted over Stash's native lightbox-trigger icon and hid it. Read
off the live page, `/images` at 1440 carries **40 tilted DOM cards and zero
`.stash-tilt-glare` nodes**, while `/galleries` carries one per card. So the
canvas has to tilt an image card and sweep nothing across it.

`createCardTilt` has no flag for that and `grid/src/tilt.ts` is shared code
this lane may not edit, so the switch is the one option that already
describes the glare's box: the glare is a square `(cardW - border * 2) * 2`
across, clipped to a rounded rectangle inset by the same border, so
`border = cardW / 2` makes the square zero wide and the clip empty. Nothing
else in the module reads `border`, and the card's own tilt is untouched.
Measured: `readout().glare.size` reports **0.00** on every image-card run and
the drawn card still leans (worst corner 0.095px at 1440, 0.054 at 390).

**FOR THE OVERSEER**: the honest form of this is a `glare: boolean` option on
`createCardTilt`, a one-line change to a file this lane does not own. The
line here is `tiltBorder` in `renderer.ts` and it carries the whole reason.

### 3. The build targets es2022, and that is a cross-plugin bug not a taste

This one cost the lane an hour and is worth writing down, because it will
happen again to somebody else.

At `target: 'es2020'` esbuild lowers class fields, and Vite emits the helpers
it needs **outside** the IIFE, as plain `var`s at true global scope:

```js
var Wy = Object.defineProperty
var Vy = (o, k, v) => k in o ? Wy(o, k, {...value: v}) : o[k] = v
var C  = (o, k, v) => Vy(o, typeof k != "symbol" ? k + "" : k, v)
```

Stash loads every plugin's javascript into ONE document, so those names are
shared with every other bundle that ships the same helpers under its own
minified names. Read off the live page with this bundle's copy removed,
`window.C` is some other bundle's `__publicField` and **`window.Vy` is
`Object.defineProperty` itself**. When a later-loading bundle's `var Vy = ...`
lands on top of an earlier one's, the earlier bundle's `C` starts calling
`Object.defineProperty(this, "kind", undefined)` on its first class field.

What that looked like: **every entity grid rendered nothing**, on all five
routes, with `refract-entitygrids: drawing the WebGL grid` in the console and
a single `TypeError: Property description must be an object: undefined` from
`new GridController`, on a build whose only difference from a working one was
that the minifier had picked different two-letter names. Nothing in the
source changed the constructor. The baseline build works because the theme
ships that same file, so its helpers assign their own values back.

Three things made it findable and each is a rig lesson:

- `pre-logs.js` wraps `console.log/warn/info` and NOT `console.error`, so the
  only message the page produced was invisible. A one-line
  `pre-cerr.js` that wraps `console.error` is what surfaced it.
- an unminified build (`vite build --minify false`) rendered correctly, which
  turned "my code is wrong" into "the packaging is wrong" in one run.
- wrapping `Object.defineProperty` in a prescript and logging the calls with
  an undefined descriptor named the key (`kind`) and the argument count (3),
  which is only consistent with the helper chain being crossed.

At es2022 class fields are native, esbuild emits no helpers, and the built
file begins with `(function(){` and leaks **nothing** into the global scope.
Verified on the built file. Every browser Stash's own UI already needs has
had native class fields for years.

**FOR THE OVERSEER**: `grid/`, `grid-scenes/`, `pages-front/` and the
`pages-*` bundles all still build at es2020 and all still leak these helpers
into the shared global scope, so the same collision is one rename away in any
of them. The fix is one line per `vite.config.ts`.

### 4. A new tilt per card size, not a `resize`. `f037aee`

Once the tilt followed the card's own box, `resize` started being called
often, and `resize` is where the module leaves something behind. It drops the
mesh and the render texture and lets the next `claim` rebuild them, and
`build` ADDS a second glare sprite and a second clip mask to the same layer
rather than replacing the first. Pixi hides a mask by clearing
`includeInBuild` on it, and assigning the new mask puts that flag back on the
old one, so the discarded clip, a card-sized white rounded rectangle, starts
drawing itself.

What that looks like is a **solid white card under the pointer**, and it is
not a corner case here: `/studios` at 390 has **six distinct row heights over
its first twelve rows** (285.91, 316.12, 300.02, 302.01, 271.80, 267.01), so
a pointer moving from one row to a taller one is a resize. Measured on that
route, hovering a card in row 0 and then one in row 1, against the same card
hovered on its own:

| | mean absolute difference | max |
|---|---|---|
| crossing, before this fix | **88.320** | 236 |
| crossing, after | **0.000** | 0 |
| the same card without a crossing, against the theme | 3.662 | 208 |

`syncTilt` destroys the tilt and builds a new one instead. `destroy` clears
the mask before it destroys the layer, so nothing is left drawing, and a
fresh tilt costs one 1 x 256 gradient ramp and one card-sized render texture.
Twelve crossings between three differently sized rows and then the target
card reads **0.000** against a single fresh hover of it, with no console
errors.

**FOR THE OVERSEER**: `resize` in `grid/src/tilt.ts` should destroy the glare
layer's children, or `build` should reuse them. **The performer grid will
show the same white card** after a zoom change followed by a hover, because
`setCardSize` calls `resize` on the same instance.

---

## 1. The tilt and the glare. `ee6283a`

### The corners

Card 0's resting box put through its own computed `matrix3d` about its
transform origin (the box's centre, read from the live element as
`136.594px 142.945px`) against `window.__refractEgTilt().card.corners`, at
five pointer positions, each reached by a real pointer move with 700ms to
settle. Both in client coordinates.

`/studios?perPage=250` at **1440 x 1000**, dark. Resting box: canvas
`17.000 142.141 273.188 285.906`, DOM `17.031 142.141 273.188 285.891`, which
is where the remaining hundredths come from and is not the tilt's.

| pointer | corner | DOM | canvas | difference |
|---|---|---|---|---|
| (60, 200) | TL | 8.41, 133.67 | 8.41, 133.69 | -0.00, +0.02 |
| | TR | 295.16, 136.25 | 295.14, 136.25 | -0.01, +0.01 |
| | BR | 291.96, 429.33 | 291.98, 429.40 | +0.02, **+0.08** |
| | BL | 11.77, 434.26 | 11.73, 434.28 | -0.04, +0.02 |
| (240, 200) | TL | 11.94, 136.22 | 11.91, 136.22 | -0.03, -0.00 |
| | TR | 298.62, 133.84 | 298.60, 133.84 | -0.02, -0.00 |
| | BR | 295.47, 434.11 | 295.45, 434.13 | -0.02, +0.02 |
| | BL | 14.95, 429.74 | 14.92, 429.76 | -0.03, +0.02 |
| (154, 285) | TL | 11.56, 136.42 | 11.53, 136.42 | -0.03, -0.00 |
| | TR | 295.64, 136.47 | 295.62, 136.46 | -0.02, -0.00 |
| | BR | 295.68, 433.75 | 295.66, 433.77 | -0.02, +0.02 |
| | BL | 11.53, 433.79 | 11.50, 433.81 | -0.03, +0.02 |
| (60, 390) | TL | 12.12, 136.33 | 12.09, 136.33 | -0.03, +0.00 |
| | TR | 291.77, 141.27 | 291.75, 141.28 | -0.02, +0.00 |
| | BR | 295.56, 434.29 | 295.54, 434.31 | -0.02, +0.02 |
| | BL | 8.14, 436.55 | 8.10, 436.57 | -0.03, +0.02 |
| (240, 390) | TL | 15.29, 141.04 | 15.26, 141.04 | -0.03, +0.00 |
| | TR | 295.10, 136.46 | 295.08, 136.46 | -0.02, +0.00 |
| | BR | 298.99, 436.45 | 298.97, 436.48 | -0.02, +0.02 |
| | BL | 11.57, 434.33 | 11.54, 434.35 | -0.03, +0.02 |

The same procedure at the other three combinations, with the pointer walked
inside the card at each size:

| surface | width | worst corner | worst glare opacity | worst glare angle |
|---|---|---|---|---|
| studio card, `/studios?perPage=250` | 1440 | **0.076 px** | 0.00064 | 0.26 deg |
| studio card, `/studios?perPage=250` | 390 | **0.075 px** | 0.00067 | 0.47 deg |
| image card, `/images?perPage=40` | 1440 | **0.090 px** | no glare drawn (correct) | - |
| image card, `/images?perPage=40` | 390 | **0.059 px** | no glare drawn (correct) | - |
| studio card, light | 1440 | **0.082 px** | 0.00070 | 0.26 deg |

Every corner is inside the 0.1px ruling and every glare inside 0.001 and 0.5
degrees. Before this lane there was no tilt to compare: the drawn hovered
card was the resting box scaled 1.04 at all five positions and there was no
glare layer at all.

The 0.00064 opacity outlier is p1 at 1440, where the pointer's normalised
position differs in the fourth decimal because the two builds resolve the
transformed rect a hundredth of a pixel apart; the other four positions agree
to five decimals. The 0.47 degree outlier is the pointer at the card's own
centre, where `atan2` is answering a question about a thousandth of a unit
and neither figure means anything: the opacity there agrees to five decimals.

The glare's square is `(cardW - 2 * border) * 2`, which the canvas reports as
**542.40** on a 273.19 card at 1440 and **338.20** on a 171.09 card at 390,
against the live layer's `offsetWidth` of 542 and 338 (an integer, because
`offsetWidth` rounds).

`shots/sbs-tilt.png`: the same card at (60, 200) on the build before, the
build after, and the theme, at 2x.

### Only the hovered card animates, and the frame costs nothing at rest

Three-second `requestAnimationFrame` samples on `/studios?perPage=250` at
1440, both builds through the same dev plugin. Headless Chrome runs the loop
uncapped here, so the interval is the whole main-thread cycle rather than a
display's 16.7ms, which makes it a more sensitive instrument than a capped
one, not a less sensitive one.

| condition | build | fps | mean interval | p95 | longtask | tilt renders | tilt ms |
|---|---|---|---|---|---|---|---|
| at rest, pointer off every card | before | 359.99 | 2.778 | 2.900 | 0 | - | - |
| | after | 359.99 | **2.778** | 2.900 | 0 | tilt never built | - |
| pointer parked on a card | before | 359.99 | 2.778 | 2.900 | 0 | - | - |
| | after | 358.65 | **2.788** | 2.900 | 0 | 1077 of 1077 | 31.2 |
| pointer sweeping across a card | before | 359.99 | 2.778 | 2.900 | 0 | - | - |
| | after | 360.00 | **2.778** | 2.900 | 0 | 1081 of 1081 | 29.7 |
| 2s after the pointer left | after | 359.96 | 2.778 | 2.900 | 0 | **0** | **0** |

The interval at rest and while sweeping is the same to three decimals, and
0.010ms apart with the pointer parked. The tilt's own scripting is
**0.027ms per hovered frame** (29.7ms over 1081), and it is exactly one
card per frame: the render counter equals the frame count while a card is
hovered and **does not move at all** when none is. With the pointer off every
card and no hover yet made, `window.__refractEgTilt` does not exist: the tilt
is not built until the first claim, so a grid nobody has touched pays nothing
for the feature, not even a constructor.

### The hit layer still follows the hover, and how far the drawn card leans past it

entitygrids-fixes-4 built the hit layer to walk the hover SCALE about the
card's centre. It does not walk the tilt, by that lane's own ruling, and it
still does not: the hit rect reads the same at all five pointer positions.

The drawn card's four corners against its own hit rect,
`/studios?perPage=250` at 1440 dark:

| pointer | rotateX, rotateY | worst overhang |
|---|---|---|
| card's own centre | +0.00, -0.02 | **0.022 px** |
| near the top left corner | -5.65, +5.64 | 4.541 px |
| near the bottom right | +5.63, -5.70 | 4.557 px |
| near the bottom left | +5.52, +5.67 | 4.484 px |
| near the top right | -5.63, -5.71 | **4.559 px** |

At rest, meaning the hovered card with the pointer at its centre and the tilt
at two hundredths of a degree, the drawn card is **0.022px** outside its own
target, well inside the one-pixel ruling. `cardTiltBind`'s angles are
`(0.5 - x) * 12`, so each axis reaches +/-6 degrees at the card's edge, and
at that maximum a corner of the drawn card reaches **4.56px** outside the
rect a click is resolved against. A pointer there ends the hover, exactly as
it does on the performer grid, and for the same reason: the DOM card IS the
transformed element and its hover region is the tilted quad, while the
canvas's is not.

The targets themselves are unchanged from entitygrids-fixes-4, to the
hundredth, on `/studios?q=vixen` at 1440 dark:

| | this lane | entitygrids-fixes-4 |
|---|---|---|
| scene chip | 78.73, 386.66, 21.53, 24.96 | 78.73, 386.66, 21.53, 24.96 |
| performer chip | 107.54, 386.66, 21.53, 24.96 | 107.54, 386.66, 21.53, 24.96 |
| O chip | 136.37, 386.66, 92.07, 24.96 | 136.37, 386.66, 92.07, 24.96 |
| checkbox | 13.36, 165.92, 45.76, 45.76 | 13.36, 165.92, 45.76, 45.76 |

### Lite turns it all off, exactly as the theme does

`cardTiltBind` returns before it binds anything when `body.refract-lite` is
set, so the DOM card has no tilt, no glare node and, from `15_lite.css:69`,
no transform at all. `tilt.enabled` is false in lite and every call is a
no-op, and `applyTransform` keeps entitygrids-fixes-4's own lite gate on the
scale.

| `/studios?perPage=250` 1440 dark, lite | canvas | DOM |
|---|---|---|
| `.stash-tilt-glare` nodes | 0 | **0** |
| tilt active while hovered | **false** | - |
| tilt renders | **0** | - |
| computed transform on the hovered card | - | **none** |
| hovered card's box | **17.00 142.14 273.19 285.91** | 17.03 142.14 273.19 285.89 |

which is the resting box, on both.

### Reduced motion does what `cardTiltBind` does, which is not what "reduced" sounds like

`initCardTilts` asks `matchMedia` once at boot and returns before it binds
anything, so under reduced motion the DOM card has no tilt and no glare
node. No rule anywhere strips the transform from `.grid-card:hover`, so it
still scales 1.04. Seeded before the first script with `pre-rm.js` AND with
`PROBE_MEDIA`, because emulating the feature after the settle is far too late
for the JS half.

| `/studios?perPage=250` 1440 dark, reduced motion | canvas | DOM |
|---|---|---|
| `.stash-tilt-glare` nodes | 0 | **0** |
| tilt active while hovered | **false** | - |
| tilt renders | **0** | - |
| computed transform on the hovered card | - | `matrix3d(1.04, 0, ... 1.04 ...)`, scale only |
| hovered card's box | **11.54 136.42 284.11 297.34** | 11.57 136.42 284.11 297.33 |

The scale is kept and the tilt is not drawn, which is entitygrids-fixes-4's
finding 5 intact under a new feature.

---

## 2. The studio overlay's hover fade. `ee6283a`

**Ruled**: Stash takes `.studio-overlay` to `opacity: 0` over 0.5s while the
card is hovered and the canvas did not, in either form, because the name was
baked into the card's plate texture. Lift it out and give both forms a 0.5s
alpha ramp.

Stash's `GridCard/styles.scss`, checked against the released tag v0.31.1 and
not only the development checkout:

```scss
.studio-overlay { opacity: 0.75; transition: opacity 0.5s; z-index: 8 }
.grid-card:hover .studio-overlay { opacity: 0; transition: opacity 0.5s }
```

Nothing in `css/` overrides it, so the theme's card inherits it whole. The
name now bakes into its own texture (`bakeStudioName`, cached by the name and
the card width, so a page of galleries from one studio bakes it once) and
draws as a sprite directly above the card's picture, which is where
`z-index: 8` puts it: over the cover and over a playing preview. The logo
form's sprite already existed and takes the same ramp. A CSS transition with
no timing function named is `ease`; it also RETARGETS, so a pointer that
leaves mid-fade starts a fresh half second from the alpha it had rather than
rewinding, and `OverlayFade` does both.

### The measurement, and the two traps in it

`/images` filtered to studio 2358 with `sortby=path`, so the route has no
page header the fixture could move and the record order is stable. The clip
is the DOM's own hovered `.studio-overlay` box grown a little; the mean is
grey over that clip; the three builds are the DOM, this lane's canvas and the
canvas before it, all through the same dev plugin.

- **The route must be sorted.** Without `sortby` the DOM run and the canvas
  run were handed different first records and the same clip showed two
  different photographs, 115.43 against 132.35 over the top of card 0. That
  is not a rendering difference and it would have been read as one.
- **The clip fixture must be turned off for this comparison**
  (`__EG_FX_CLIP_N = 0`). Stash's own image card renders a `<video autoPlay>`
  from MOUNT wherever `paths.preview` is set, so a card with a fixtured clip
  shows the DOM a moving frame and the canvas its cover, and the two are
  never comparable. entitygrids-inventory's finding, met from the other side.

### The name form

| `/images` studio 2358, 1440 dark | at rest | hovered, settled | after the pointer leaves |
|---|---|---|---|
| the theme | 83.18 | **85.14** | 83.18 |
| canvas before | 82.77 | **98.29** | 82.82 |
| canvas after | 82.61 | **85.22** | 82.61 |

The hovered divergence goes from **13.15** grey levels to **0.08**. The
inventory lane's own reading of the same gap was 117.78 against 104.94 on its
own clip and its own fixture; this is the same gap measured on a clip that
isolates the overlay's own box.

### The logo form

Same route, `pre-fx.js` pointing the studio at a real 288 x 86 logo this
server already serves, clips off.

| | at rest | hovered, settled | after the pointer leaves |
|---|---|---|---|
| the theme | 102.10 | **99.36** | 102.10 |
| canvas before | 102.47 | **116.50** | 102.51 |
| canvas after | 102.47 | **99.20** | 102.47 |

From **17.14** to **0.16**. The region gets DARKER on hover here, because the
logo is brighter than the photograph under it; on the gallery card below it
gets brighter, because the halo is what goes away. Both directions are the
theme's and both are followed.

### The gallery card

`/galleries` filtered to studio 1026, card 0's overlay box:

| | at rest | hovered, settled |
|---|---|---|
| the theme | 149.58 | **222.07** |
| canvas before | 147.17 | **204.02** |
| canvas after | 146.86 | **220.78** |

From **18.05** to **1.29**.

### The ramp itself

Screenshots of the same clip at controlled offsets after a real pointer move,
each shot carrying its own timestamp from `window.__acts`:

| ms after the move (theme / canvas) | the theme | canvas after |
|---|---|---|
| rest | 83.18 | 82.61 |
| 155 / 184 | 92.60 | 93.96 |
| 324 / 311 | 88.48 | 88.74 |
| 447 / 435 | 86.02 | 86.07 |
| 571 / 560 | 85.14 | 85.22 |
| 697 / 683 | 85.14 | 85.22 |
| 1507 / 1463 | 85.14 | 85.22 |

Both are done by about half a second and both then hold, and the three
intermediate rows agree to within 0.26 of a grey level at comparable times.

`shots/strip-overlay-fade.png`: the overlay through the hover on the theme,
this build and the build before, at 4x.

### One thing the DOM does that the canvas cannot

`.studio-overlay:hover` holds the overlay at 0.75, so a pointer ON the
overlay itself keeps it visible. The canvas has no target over the overlay,
because it is drawn rather than laid out, so that branch is the DOM's alone.
Recorded rather than drawn: giving the overlay a hit rect would put a fourth
element over the card's picture for a behaviour nothing else on the card
uses.

---

## What did not regress

Everything below was measured on this build, not quoted.

- **Routes.** `/studios?perPage=250`, `/tags?perPage=250`, `/groups`,
  `/galleries` and `/images?perPage=40`, at 1440 and 390: one
  `.refract-eg-root`, one `.refract-eg-canvas`, **zero DOM cards, zero
  `<video>` elements, zero console errors and no horizontal overflow** on all
  ten. Card rects unchanged: `/studios` 1440 card 0
  `[17, 142.14, 273.19, 285.91]`, `/tags` 390 card 0
  `[20.39, 104.50, 171.09, 223.03]`, `/studios` 390 `scrollHeight` **38287**,
  all three to the hundredth of entitygrids-fixes-4's readings.
- **The resting card is byte-identical.** Row 1 of `/studios?perPage=250` at
  1440, canvas after against canvas before: **0.00 mean absolute difference
  in dark and 0.00 in light**. Against the DOM both builds read 1.48 dark and
  1.45 light, on the same shot pair.
- **Document nodes.** 630 on `/studios?perPage=250` at 1440 against
  entitygrids-inventory's 634, and 602 on `/images?perPage=40` against its
  605. The hover adds no nodes and the overlay sprite is not a node.
- **entitygrids-fixes-4 finding 2, the hand-over between two cards.** A real
  pointer walked x = 280 to 314 at y = 300 in 2px steps: canvas card 0
  through x = 294, nothing at 296 and 298, card 1 from 300; DOM card 0
  through 296, nothing at 298, card 1 from 300. Identical to that lane's
  reading, and unmoved by the tilt, because the hit layer does not follow it.
- **entitygrids-fixes-4 finding 3, a count chip during a selection.** Real
  clicks: the checkbox selects card 0 (`aria-selected` on hit 0, path
  unchanged), then card 0's scene count follows its link to `/scenes` with
  the studios filter. The chip's centre resolved at (89, 399), which is that
  lane's own after number.
- **entitygrids-inventory proof 1, the studio logo.** Isolated against a
  blank-logo control of the same build, `/images` studio 2358 at 1440 dark,
  40 records rewritten:

  | | canvas before | canvas after | DOM |
  |---|---|---|---|
  | ink box | 172, 152, 108, 32 | **172, 152, 108, 32** | 171, 152, 109, 32 |
  | ink pixels | 1830 | **1830** | 1892 |
  | mean grey inside the ink | 148.54 | **148.54** | 145.90 |
  | ground under it | 101.06 | **101.06** | 100.92 |

  identical between the two canvas builds and identical to the four numbers
  that lane recorded.
- **The name form did not move when it left the plate.** The same isolation
  with the studio dropped as the control, unfixtured route:

  | | canvas before | canvas after | DOM |
  |---|---|---|---|
  | ink box | 215, 154, 68, 19 | **215, 154, 68, 19** | 215, 154, 68, 19 |
  | ink pixels | 1038 | **1034** | 1022 |
  | mean grey with the name | 113.07 | **112.90** | 114.41 |

  The same box to the pixel, four ink pixels and 0.17 of a grey level apart.
- **entitygrids-inventory proof 2, the animated preview.** The four fixtured
  cards hovered in turn, then a card with no clip, then the pointer off:

  | | result |
  |---|---|
  | cards that played, with a frame drawn and a sprite attached | **4 of 4** |
  | `<video>` elements in the document, at every check | **0** |
  | the card with no clip | index -1, nothing attached, nothing drawn |
  | leaving | detached, stopped, index -1 |
  | console errors | **0** |

  and the tilt was active on the same card at the same moment, so the clip is
  drawn INTO the tilted card rather than beside it.
- **Crossing rows of different heights, twelve times.** A real pointer
  walked three rows of 285.91, 316.12 and 300.02 at 390 four times over, then
  settled on the middle one: the drawn card is **0.000** mean absolute
  difference against that same card hovered on its own from a fresh load, and
  the run reported no console errors. That is section 4's fix under load.
- **Robustness, one scripted run, real input throughout, zero errors.** Hover
  a card at 1440, resize to 390 under the pointer, re-hover (tilt active,
  drawn box `[16.30, 97.76, 179.04, 297.62]`, which is the 390 card's own
  hovered box), wheel-scroll 1400 with the tilt live, re-hover, wheel-scroll
  6000: one root throughout, hits virtualising 25 to 10 to 14, no horizontal
  overflow, no stale transform, no errors.
- **Safety.** No studio, tag, group, gallery or image was written on either
  build. The server config holds 52 refract keys with no `own*` and no
  `webgl*` among them.

## What is still open

- **The count row's hover popover lists**, the last item, and a shared module
  for every canvas grid rather than this bundle's to draw. The console line
  now names it and nothing else.
- Everything entitygrids-fixes-3 left open and neither fixes-4 nor inventory
  touched: thumbnail sharpness (0.79 to 1.01), a card at a fractional screen
  x having a softer rim, `--shadow-2xl` being added rather than swapped on
  hover, and `08_misc_mid.css` drawing the stripped O counter in
  `--accent-bright` at 3.92:1 on the light card.
- **New, and NOT this lane's to close.** Stash's same rule fades
  `.rating-banner` to `opacity: 0` over the same 0.5s on the same hover, and
  the canvas keeps drawing it. Measured rather than read out of the sheet: on
  `/studios?sortby=rating&sortdir=desc` at 1440 dark, the one rated studio
  card's banner reports computed `opacity` **1 at rest and 0 while hovered**,
  and nothing in `css/` overrides it. It is the same shape of gap as the
  overlay's and the same fix serves it, because the banner is a sprite
  already and needs the ramp and nothing else. Out of this lane's stated
  scope; recorded so the next round has the sentence.
- **`grid/src/tilt.ts` wants a `glare: boolean`**, and every other bundle
  wants `target: 'es2022'`. Both are above.

## The console line, and the switch help for the overseer

`index.ts`'s not-drawn line named four things and then two; the tilt clause
is gone and it now names only the popovers. Read back off the live page:

> `studio: not drawn: the count row's hover popover lists (the chips carry
> their label and their destination)`

The switch's help text is in `refract.js`, which this lane may not edit. The
entity grids row currently reads:

> Four things are not drawn yet: the card's 3D tilt under the pointer and the
> glare that sweeps with it, the hover lists behind a card's counts, a
> studio's logo on gallery and image cards, and the moving preview on image
> cards.

Three of those four are drawn now (the logo and the preview by
entitygrids-inventory, the tilt and its glare here). The exact replacement
sentence is:

> One thing is not drawn yet: the hover lists behind a card's counts.

The scene grid's and the performer grid's rows still open with the same tilt
clause; whether theirs comes out is their own lanes' to say.
