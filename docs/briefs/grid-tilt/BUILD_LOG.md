# grid-tilt build log

Finding 1 of `docs/briefs/review4-entitygrids/REVIEW.md`: the theme tilts a
card in 3D under the pointer and sweeps a glare across it, on every
`.grid-card`, and the canvas grids draw neither, so the drawn hovered card is
byte-identical at two pointer positions where the theme's own card moves its
top edge 6.5px. The ruling is that 1.25.0 ships the canvas grids on by
default only when everything the DOM card draws is drawn on the canvas, and
this is the largest single thing left.

This lane builds the tilt and the glare as ONE SHARED MODULE,
`grid/src/tilt.ts`, and adopts it in the performer grid's hover path. The
scene grid (`grid-scenes/`) and the entity grids (`grid-entities/`) take the
same module afterwards; the exported API is at the top of the file and is
repeated at the end of this log.

Branch `grid-tilt`, worktree `C:\Users\ethork\Projects\stash-refract-gridtilt`,
based on `entity-pages` at 3c884e2.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only. Every run carried
  `pre-errs.js`, `pre-logs.js`, `pre-guard.js`, `pre-clear.js` and exactly one
  locked seed (`pre-grid-on.js` / `pre-grid-off.js`). The only body the guard
  swallowed on any run of this lane is stash-tv's own `ConfigurePlugin`, one
  per load. Nothing was written.
- `{ configuration { ui } }` read after the last run: 52 `refract` keys, **no
  `own*` key and no `webgl*` key** at the top level or under `refract`, and
  the user's own values intact: `refract.pcPills` `rating,age,o,scenes`,
  `refract.pcCountryMode` `name`, `refract.accent` `purple`,
  `refract.liteMode` `0`, `refract.lightMode` `0`, `refract.flourish`
  `extravagant`, `refract.perfCardStyle` `refract`.
- The theme's deploy directory was never touched. Before the first
  measurement, with `\r` stripped from both sides, the deployed
  `grid/dist/refract-grid.js`, `grid/dist/refract-grid.css` and
  `pages-front/dist/refract-front.js` were byte-identical to this worktree's
  copies at 3c884e2, so every "before" number describes the shipped
  candidate. Every run printed the same deploy fingerprint, `9adb44f2c2e2`.
- **One dev plugin, `refract-zz-gridtilt-dev`**, carrying `refract-grid.js`
  alone. `swap.sh old|new` puts either build in it, so before and after go
  through the same door. This lane changed no stylesheet, so no CSS dev
  plugin was needed.
- Probe port 9251, `PROBE_LANE=grid-tilt`, a private copy of `probe.js` and
  `stamped.sh` with 9223 changed to 9251 and nothing else. No private probe
  feature: the pointer work is the shared `PROBE_ACTIONS` and `PROBE_HOVER`,
  the widths the shared size argument, the reduced-motion emulation the
  shared `PROBE_MEDIA`.
- The user's live card configuration, read off the body:
  `refract-perf-layout-card`, `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-purple`, `refract-minimal-cards`,
  `refract-pc-hide-score`, `refract-performer-card-hover`,
  `refract-cb-tray-off`. Dark, not lite.

### The dev plugin name is the plugin id, not the folder

`refract-zz-gridtilt-dev/refract.yml` made the plugin invisible: Stash keys a
plugin on its YAML FILE NAME, so that file declared a second plugin with the
id `refract`, which collides with the theme and is dropped without a word
anywhere. The first run read as a clean hand-over with one registration and
was measuring the theme. The manifest has to be named after the folder:
`refract-zz-gridtilt-dev.yml`.

### "Keep the first registration" no longer names a lane

`pre-first-wins.js` keeps the FIRST registration of the patch point, on the
reasoning that this lane's dev plugin id sorts after `refract` and so loads
first. Three lanes are now in `grid/src` at once and two of them picked ids
that sort after this one: `refract-zzz-gridhosts-dev` and
`refract-zzzz-gridback-dev` both load BEFORE it. Keeping the first therefore
measured **grid-hosts' build** and reported it as this lane's, and the only
tell was a run where the canvas did not mount at all.

The cure is `pre-mine-wins.js` (this lane's scratch): choose the registration
by WHERE IT CAME FROM. `register()` runs out of a promise so
`document.currentScript` is null by then, but the stack of the
`patch.instead` call still names the bundle that made it, so the prescript
keeps the one whose stack names `refract-zz-gridtilt-dev`, drops the rest,
and reports the source of each. Every canvas run below printed

```
["refract-zzzz-gridback-dev dropped",
 "refract-zzz-gridhosts-dev dropped",
 "refract-zz-gridtilt-dev KEPT",
 "unknown dropped"]
```

**LANE_TEMPLATE should carry this**: with more than two copies of a bundle
loaded, "first wins" is a guess about ids, and ids are picked by whoever
started last.

---

## 1. The module and the adoption. `fc98f4d`

`grid/src/tilt.ts` (new) and the hover path of `grid/src/renderer.ts`. No
other file changed; `grid/dist/refract-grid.css` is untouched and
`pages-front/dist` does not rebuild, because `pages-front` imports
`grid/src/plate`, `layout`, `tiers` and `settings` and none of them moved.

### What the theme actually does, read off the source and confirmed on the page

`initCardTilts` binds `cardTiltBind` to `.grid-card, .scene-card,
.performer-card, .wall-item`, and on every pointer move writes

```
transform: perspective(800px) rotateX(Ydeg) rotateY(Xdeg) scale3d(1.04,1.04,1.04)
```

with `X = (0.5 - x) * 12` and `Y = (y - 0.5) * 12` rounded to two decimals,
where x and y are the pointer's position inside `card.getBoundingClientRect()`
clamped to 0..1. `.stash-tilt-glare-inner` is a square twice the width of the
card's PADDING box, pinned by its centre to that box's left edge at half its
height, `rotate(atan2(x - 0.5, y - 0.5))`, carrying
`linear-gradient(0deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.14) 100%)`,
at opacity `((x + y) / 2) * 0.18` under `transition: opacity 0.22s ease`. The
card's own transform eases over 0.22s with `cubic-bezier(.03,.98,.52,.99)`
until 220ms after the pointer entered, when `transition` is set to `none`;
the reset on leave is 400ms.

**The rect it normalises against is the TRANSFORMED one**, which makes the
tilt read its own output. That is not a detail: with a single discrete
pointer move the browser resolves style with the enter transition at t=0, so
the rect is the resting box, and computing the corners that way reproduces
the theme's `matrix3d` exactly, to the last measured decimal, on the first
try. Computing it against the settled rect does not.

### How it is drawn

A perspective projection of a plane is a homography, so the drawn card is a
Pixi 8.6.6 `PerspectiveMesh` whose four corners are the projected corners of
the card's PADDED box (the card plus `GLOW_PAD`, so the halo follows the card
the way a transformed `box-shadow` follows its element; projecting the padded
corners gives the same homography as projecting the card's). Its texture is
the card rendered once per frame into one `RenderTexture`. The card container
is moved out of `world` into a container of the tilt's own for the duration,
which is what keeps the normal pass drawing the mesh and nothing else, puts
the tilted card over its neighbours the way the theme's `z-index: 1000` does,
and needs no visibility juggling per child. Its index in `world` is restored
when the tilt lets go.

The glare is a sprite of a 1 x 256 gradient ramp, stretched to the square,
inside a container masked by a rounded rectangle, added to the card container
so it is drawn INTO the render texture and tilts with everything else.

Three things were measured rather than assumed:

- **The render texture is at the renderer's own resolution, not the 2x the
  card textures are baked at.** 2x looks like the way to keep the second
  sample; on a 1x display the mesh then minifies by two with bilinear
  filtering and no mipmap, which aliases. Whole-clip mean absolute difference
  against the theme's card at the five positions: **7.86 / 7.89 / 7.98 / 8.17
  / 7.98** at the renderer's resolution against **8.02 / 8.06 / 8.11 / 8.37 /
  8.15** at twice it.
- **The glare's box is the card's PADDING box.** `.stash-tilt-glare` is
  `inset: 0` inside the card, so `width: 200%` is twice the inside of the
  card's 1px border: the live square is **501.31** across on a 252.66 card,
  not 505.31. Taking the card's box made the sheen 4px too wide and pinned it
  a pixel left of where the theme pins it.
- **A leave followed at once by a re-entry is the hit layer, not a hover
  ending.** The DOM card is one element, so moving between its children fires
  nothing; the canvas card's hit layer is a dozen sibling elements, and moving
  from one count chip to the next fires `pointerleave` before `pointerenter`,
  which empties `lc.hover` and ends the hover for an instant. The first build
  refused the re-claim, and the card silently reset itself mid-hover and
  ignored every later move: p5 of the first after-run reported no tilt at all.
  A re-entry within one frame now simply undoes the reset, with no new
  transition and no new 220ms window; a longer gap does what the theme's
  `onEnter` does.

### The corners, `/performers?sortby=name&perPage=40` at 1600 x 1000, dark

Card 0 (untiered), resting box `17.031 142.141 252.656 377.984`. The DOM's
corners are its layout box put through its own computed `matrix3d` about the
transform origin, which is the box's centre. The canvas's are read from
`window.__refractGridTilt()`. Both are client coordinates. The canvas card's
own resting box is `17.000 142.141 252.656 378.000`, which is where the
remaining hundredths come from and is not the tilt's.

| pointer | corner | DOM | canvas | difference |
|---|---|---|---|---|
| (60, 200) | TL | 8.36, 129.89 | 8.35, 129.92 | -0.01, +0.03 |
| | TR | 275.29, 133.15 | 275.26, 133.16 | -0.02, +0.01 |
| | BR | 270.72, 520.98 | 270.73, 521.05 | +0.01, +0.07 |
| | BL | 13.14, 526.55 | 13.10, 526.57 | -0.04, +0.02 |
| (240, 200) | TL | 11.84, 133.55 | 11.81, 133.55 | -0.03, -0.00 |
| | TR | 278.29, 129.83 | 278.27, 129.83 | -0.02, -0.00 |
| | BR | 273.83, 527.13 | 273.81, 527.14 | -0.02, +0.02 |
| | BL | 16.09, 521.00 | 16.06, 521.02 | -0.03, +0.01 |
| (143, 331) | TL | 11.99, 134.60 | 11.96, 134.60 | -0.03, -0.00 |
| | TR | 274.66, 134.70 | 274.64, 134.70 | -0.02, -0.00 |
| | BR | 274.75, 527.70 | 274.73, 527.72 | -0.02, +0.02 |
| | BL | 11.90, 527.80 | 11.87, 527.82 | -0.03, +0.02 |
| (60, 480) | TL | 13.38, 136.18 | 13.35, 136.18 | -0.03, +0.00 |
| | TR | 270.60, 141.63 | 270.58, 141.63 | -0.02, +0.00 |
| | BR | 275.59, 529.46 | 275.57, 529.48 | -0.02, +0.02 |
| | BL | 8.17, 532.48 | 8.14, 532.50 | -0.03, +0.02 |
| (240, 480) | TL | 16.36, 141.89 | 16.33, 141.89 | -0.03, -0.00 |
| | TR | 273.53, 135.63 | 273.51, 135.63 | -0.02, -0.00 |
| | BR | 278.61, 532.67 | 278.59, 532.68 | -0.02, +0.02 |
| | BL | 11.53, 529.13 | 11.50, 529.15 | -0.03, +0.02 |

**Worst corner 0.07px, and 0.03px at four of the five positions.** Before, the
canvas card had no tilt at all: its four corners were the resting box scaled
1.04 at every one of the five.

The same at **390 x 844**, where the card is `20.391 104.500 171.109 255.656`
and the pointer walks (50, 140), (160, 140), (50, 320), (160, 320): worst
corner **0.02, 0.01, 0.01, 0.01** px.

### The glare, same five positions

The DOM's opacity is the computed `opacity` of `.stash-tilt-glare-inner` and
its angle the rotation in its computed transform. The square is the layer's
own side, read at rest where it is unrotated: **501.31 on both builds**
(the hovered `getBoundingClientRect` width is the rotated box's, so it is not
the number to compare).

| pointer | DOM opacity | canvas opacity | DOM angle | canvas angle |
|---|---|---|---|---|
| (60, 200) | 0.0291 | 0.0295 | -136.44 | -136.45 |
| (240, 200) | 0.0940 | 0.0940 | +131.31 | +131.31 |
| (143, 331) | 0.0899 | 0.0899 | -50.72 | -50.45 |
| (60, 480) | 0.0955 | 0.0955 | -39.95 | -39.95 |
| (240, 480) | 0.1561 | 0.1561 | +44.95 | +44.96 |

Before, there was no glare to read. The (143, 331) angle is the pointer at the
card's own centre, where `atan2` is answering a question about a thousandth of
a unit and neither figure means anything; the opacity there agrees to four
decimals.

At 390 the same four positions give DOM 0.0281 / 0.0867 / 0.0916 / 0.1466
against canvas 0.0285 / 0.0867 / 0.0916 / 0.1466, and angles -137.84 /
+138.24 / -43.42 / +43.25 against -137.84 / +138.24 / -43.43 / +43.25.

### In pixels

Screenshots clipped to (0, 120, 300, 430), which is card 0 and its
surroundings. `shots/`.

**The canvas against itself, between pointer positions.** This is the review's
own headline number and it was 0.000:

| | p1 to p2 | p1 to p3 | p1 to p4 | p1 to p5 |
|---|---|---|---|---|
| canvas before | 0.000 | 0.000 | 0.000 | 0.000 |
| canvas after | **6.52** | **6.40** | **9.92** | **10.51** |
| the DOM's own | 6.03 | 6.39 | 9.73 | 10.35 |

**The canvas against the DOM at the same pointer position**, whole clip:

| | rest | p1 | p2 | p3 | p4 | p5 |
|---|---|---|---|---|---|---|
| before | 4.246 | 10.148 | 9.693 | 7.297 | 10.268 | 10.520 |
| after | 4.246 | **7.860** | **7.894** | **7.979** | **8.174** | **7.982** |

Four of the five improve by 1.8 to 2.5 grey levels. p3 rises 0.68, and that is
the position where the pointer is at the card's centre and the tilt is 0.08
degrees: what is being compared there is a card scaled 1.04 and nothing else,
and it costs the render texture's own resample. Quantified with the review's
sharpness metric (mean absolute first difference over both axes inside the
picture box, canvas over DOM), that resample is worth **0.767 to 0.715** of
the DOM at p3, and at rest it is **0.709 on both builds**, unchanged: the
hovered card is never softer than the resting card already is, and at p5 the
ratio is 0.731 before against 0.732 after.

**The sheen itself**, mean grey of each quadrant of the card's resting box:

| | p1 | p2 | p3 | p4 | p5 | spread |
|---|---|---|---|---|---|---|
| DOM, top right | 67.16 | 69.35 | 67.28 | 65.95 | 69.02 | 3.40 |
| canvas after, top right | 66.30 | 68.78 | 66.75 | 65.60 | 68.40 | 3.18 |
| canvas before, top right | 66.08 | 66.08 | 66.08 | 66.08 | 66.08 | **0.00** |
| DOM, top left | 58.73 | 59.80 | 59.81 | 59.64 | 60.74 | 2.01 |
| canvas after, top left | 58.13 | 59.42 | 59.41 | 59.35 | 60.71 | 2.58 |
| canvas before, top left | 58.03 | 58.03 | 58.03 | 58.03 | 58.03 | **0.00** |

### Frame cost

3-second `requestAnimationFrame` samples on the same page and the same
browser, both builds through the same dev plugin. Headless Chrome runs the
loop uncapped here, so the frame interval is the whole main-thread cycle
rather than a display's 16.7ms, which makes it a more sensitive instrument
than a capped one, not a less sensitive one.

| condition | build | fps | mean interval | p95 | longtask | tilt renders | tilt ms |
|---|---|---|---|---|---|---|---|
| at rest, pointer off every card | before | 359.31 | 2.783 | 2.900 | 0 | - | - |
| | after | **359.64** | **2.781** | 2.900 | 0 | **0** | **0** |
| pointer parked on a card | before | 358.64 | 2.788 | 2.900 | 0 | - | - |
| | after | **358.64** | **2.788** | 2.900 | 0 | 1077 | 30.3 |
| pointer sweeping across a card | before | 359.98 | 2.778 | 2.900 | 0 | - | - |
| | after | **359.98** | **2.778** | 2.900 | 0 | 1081 | 30.7 |
| 2s after the pointer left | after | 357.98 | 2.793 | 2.900 | 0 | **0** | **0** |

The frame interval is the same to three decimals in the two hovered
conditions and within 0.002ms at rest. The tilt's own scripting is
**0.028ms per hovered frame** (30.3ms over 1077 frames), and it is exactly one
card per frame: the render counter matches the frame count while a card is
hovered and **does not move at all** when none is, before the first hover or
after the reset finishes. `frame()` returns on its first line when nothing is
claimed, so at rest the grid pays one function call for the whole feature.

### The two modes that turn it off

Both are the theme's own gates, and both were measured rather than reasoned
about. Reduced motion had to be seeded before the first script
(`pre-rm.js`): `initCardTilts` asks `matchMedia` ONCE at boot and the grid
reads the feature once when it mounts, so `PROBE_MEDIA` alone, which lands
after the settle, measures the ordinary build with reduced-motion
stylesheets over it. The runs carried both.

| | DOM `.stash-tilt-glare` nodes | DOM transform while hovered | canvas tilt | canvas renders |
|---|---|---|---|---|
| normal | 40 | `matrix3d(...)`, tilted | active | one per frame |
| reduced motion | **0** | `matrix3d(1.04, 0, ... 1.04 ...)`, scale only | **not active** | **0** |
| lite | **0** | `none` | **not active** | **0** |

Under reduced motion the theme's card keeps its `:hover` scale, because that
rule is not gated on motion, and so does the canvas: DOM rect
`11.98 134.58 262.76 393.10` against the canvas hit rect
`11.95 134.58 262.76 393.12`.

**Light mode has no canvas grid to tilt.** `unsupportedReason` returns
`light mode`, so the performer grid hands over to the DOM there and the
theme's own tilt is what runs. Confirmed on a light run: canvas 0, 40 DOM
cards.

### Robustness

One scripted run, real input throughout, zero console errors:

- a tiered floating card hovered off centre: tilt active, glare opacity
  0.1440 against the DOM's 0.1437, rotations 4.29 and -2.91 degrees against
  the DOM's 4.5 and -2.94. The corners do not match on a floating card and
  cannot: the bob is a free-running animation and the two builds are not in
  phase, which is the pre-existing divergence the earlier grid logs record.
- scrolled 600px and then 4000px with the pointer held still, so cards were
  mounted and unmounted under a live tilt: no errors, canvas alive, hit count
  moved 24, 36, 22 as the grid virtualised.
- a real click on a hovered card: navigates to `/performers/1691/scenes`,
  canvas destroyed, `window.__refractGridTilt()` reports no card, no error.
- the pointer moved from card 0 to another card: the first card's reset ends
  at once rather than easing out beside the new one. That is the price of the
  single-card budget and it is stated in the module's own header.

---

## What this lane did not do

- **The hit layer is not tilted**, by the ruling. It follows the untilted
  rect scaled 1.04, exactly as the DOM's hit testing does not: the DOM card IS
  the transformed element, so its hover region is the tilted quad, and the
  canvas's is not. At the full 12 degrees a corner of the drawn card reaches
  about 11px outside the hit rect, and a pointer there ends the hover. That
  belongs to `grid.ts`, which grid-hosts owns.
- **Lite mode still lifts the canvas card 1.04 where the theme does not.**
  `15_lite.css` has `transform: none !important` on `.grid-card:hover` and the
  canvas ignores it: with the pointer on card 0 in lite, the DOM card's
  computed transform is `none` at its resting box `17.03 142.14 252.66 377.98`
  and the canvas's hit box is `11.95 134.58 262.76 393.12`. Measured
  IDENTICALLY on the build before this lane, so it is pre-existing, and the
  fix spans `grid.ts`'s `hoverTargets` as well as `renderer.ts`'s
  `applyTransform`; half of it would desynchronise the drawn card from its own
  targets, which is worse than the lift. Recorded for grid-hosts or a later
  round.
- **The floating tiers' z rotation** is still not drawn, as before.
- The switch help still says the tilt is not drawn. `refract.js` belongs to
  the overseer's deploy and this lane touched no line of it; the three help
  strings at lines 3439, 3447 and 3455 each name "the card's 3D tilt under the
  pointer and the glare that sweeps with it" as a gap, and each needs that
  clause removed once the scene and entity grids have taken the module too.

## The exported API

```ts
import { createCardTilt, type CardTilt } from './tilt'

const tilt = createCardTilt({
  renderer,        // Pixi Renderer that draws the grid (app.renderer)
  canvas,          // its canvas element, for client coordinates
  world,           // the Container the card containers are children of
  cardW, cardH,    // one card's drawn size in CSS pixels
  pad,             // how far a card's halo reaches outside its box
  radius,          // the card's corner radius, for clipping the glare
  border,          // the card's border; the glare's box sits inside it. Default 1
  lite,            // body.refract-lite
  reducedMotion,   // prefers-reduced-motion: reduce
})
```

```ts
tilt.enabled                                  // false in lite and reduced motion
tilt.active                                   // a card is being drawn tilted
tilt.holds(card)                              // THIS card is; its scale is the tilt's
tilt.claim(card)                              // the pointer entered it
tilt.setBase(card, cx, cy, floatScale)        // where it rests, per frame
tilt.release(card)                            // the pointer left; the reset runs itself
tilt.forget(card)                             // it is being destroyed
tilt.frame(performance.now())                 // once per frame; returns at once when idle
tilt.resize(cardW, cardH)
tilt.destroy()
tilt.readout()                                // corners, rect, angles, glare, or null
tilt.stats()                                  // { active, renders, ms }
```

Three calls in the caller and nothing else, which is all the performer grid
needed:

1. `setHover(on)` calls `claim` or `release`.
2. The caller's own transform function asks `holds(container)` first and, if
   the tilt has the card, passes the resting centre and the float scale to
   `setBase` instead of writing a position and a scale. **The tilt owns the
   1.04 hover scale while it holds a card**: its projection is the whole CSS
   transform, and the perspective divide happens after that scale rather than
   before, so applying 1.04 outside it as well would be neither doubled nor
   right.
3. The per-frame loop calls `frame`, and the card's `destroy` calls `forget`.

`enabled` is false in lite mode and under reduced motion and every other call
is then a no-op, so a caller needs no mode branch of its own.
