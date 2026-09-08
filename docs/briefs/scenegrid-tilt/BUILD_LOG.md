# scenegrid-tilt build log

The scene grid adopts the shared tilt and glare module the performer grid
built, `grid/src/tilt.ts`. The ruling behind it is the one in
`docs/briefs/grid-tilt/BUILD_LOG.md`: 1.25.0 ships the canvas grids on by
default only when everything the DOM card draws is drawn on the canvas, and
the 3D tilt under the pointer with the glare sweeping across it was the
largest single thing left.

Two further items arrived mid-lane from the front-inventory lane, both against
`grid-scenes/src/preview.ts`, and both are in section 4.

Branch `scenegrid-tilt`, worktree
`C:\Users\ethork\Projects\stash-refract-scenegridtilt`, based on `entity-pages`
at e058e20. Bundle: `grid-scenes/` only. `grid/src/tilt.ts` is imported
READ-ONLY and no file under `grid/src` was touched.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only. Every run carried `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js`, `pre-clear.js`, exactly one locked seed
  (`pre-webglSceneGrid-on.js` / `-off.js`) and this lane's `pre-mine-wins.js`.
  The only body the guard swallowed on any run of this lane is stash-tv's own
  `ConfigurePlugin`, one per load. Nothing was written.
- `{ configuration { ui } }` read after the last run: one `refract` object with
  52 keys, **no `own*` key and no `webgl*` key** at the top level or inside it,
  and the user's own values intact.
- The theme's deploy directory was never touched. Before the first
  measurement, with `\r` stripped from both sides, the deployed
  `grid-scenes/dist/refract-scenegrid.js` (`56aa008f9193`),
  `grid-scenes/dist/refract-scenegrid.css` (`73652b18a51b`) and `refract.js`
  (`e838a1ef4ecb`) were byte-identical to `entity-pages` at e058e20, so every
  "before" number describes the shipped 1.25.0 candidate. Every run printed the
  same deploy fingerprint, `9adb44f2c2e2`.
- **One dev plugin, `refract-zz-sgtilt-dev`**, carrying
  `refract-scenegrid.js` alone. `swap.sh old|new` puts either build in it, so
  before and after go through the same door. This lane changed no stylesheet,
  so no CSS dev plugin was needed.
- Probe port 9256, `PROBE_LANE=scenegrid-tilt`, a private copy of `probe.js`
  and `stamped.sh` with 9223 changed to 9256. One lane-private probe flag was
  added to that copy and is described in section 4.
- The user's live card configuration, read off the body:
  `refract-perf-layout-card`, `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-purple`, `refract-minimal-cards`,
  `refract-pc-hide-score`, `refract-performer-card-hover`,
  `refract-cb-tray-off`. Dark, not lite.

### The hand-over is verified on every run

The theme already ships this bundle, so `SceneCardGrid` carries two
registrations. `pre-mine-wins.js` keeps the one whose `patch.instead` call
stack names `refract-zz-sgtilt-dev` and drops the rest, reporting the source
of each. Every canvas run below printed

```
{"dropped":1,"kept":1,"sources":["refract-zz-sgtilt-dev KEPT","unknown dropped"]}
```

and the console's own `not drawn:` line named one gap rather than two, which
is this build's `knownGaps` and not the theme's copy of it.

---

## 1. The module and its adoption. `46edf60`

`grid-scenes/src/renderer.ts`, `grid-scenes/src/settings.ts`,
`grid-scenes/vite.config.ts`, `grid-scenes/tsconfig.json`.

The tilt is imported from `../../grid/src/tilt`, not copied. The build can
import across bundles: `pages-front` already imports five modules out of
`grid/src` the same way, and the reason to prefer the import is that a
correction to the theme's geometry then lands in every canvas grid at once.

Three touch points, the same three the performer grid has:

- `GridRenderer.init` builds the tilt with the renderer, the canvas, `world`,
  the card size, `GLOW_PAD` (150 here, not the performer grid's 120), `RADIUS`,
  and `cfg.lite` / `cfg.reducedMotion`. `setCardSize` resizes it, `pump` calls
  `frame` once per frame, `destroy` destroys it.
- `CardHandle.setHover` claims and releases. The card is brought to the front
  of `world` BEFORE the claim, so the index the tilt saves and restores is the
  one this card is meant to keep.
- `CardHandle.applyTransform` is new and is the one place that writes the
  container's transform. Two things wrote it before: the hover scale in
  `setHover` and a floating tier's bob in `tick`, and a scale set in the first
  was overwritten by the next frame of the second. While the tilt holds the
  card it owns the scale, so `applyTransform` hands it the resting centre and
  the float scale through `setBase` and writes nothing itself.
- `CardHandle.destroy` calls `forget`, because a card can scroll out of the
  grid with the pointer still on it.

### One pixi in the bundle, or the tilt draws nothing and says it is fine

`grid/src/tilt.ts` imports `pixi.js`, and `grid/node_modules` is gitignored and
does not follow a worktree, so that import resolves nowhere. Installing
`grid/node_modules` makes it resolve and is WORSE than not resolving: the
bundle then carries two copies of pixi and every `instanceof` across them is
false. Measured with the second copy present:

```
TypeError: Cannot read properties of null (reading 'uid')
    at RenderTargetSystem.getGpuRenderTarget
    at RenderTargetSystem.bind
    at RenderTargetSystem.push
    at RenderTargetSystem.renderStart
    at Renderer.render
    at Tilt.frame
    at GridRenderer.pump
```

`_initRenderTarget` answers `null` for a surface that is neither a
`RenderTarget` nor a `TextureSource` by ITS OWN copy of those classes, caches
the null, and `bind` then reads `.uid` off it. The throw leaves `frame` before
its own counter, so `__refractSceneGridTilt()` reported `active: true` with
correct corners and `renders: 0`, which is a feature that looks healthy in
every readout and draws not one pixel. The cure is `pages-front`'s: alias
`pixi.js` to this bundle's own copy in `vite.config.ts` and point tsconfig's
`paths` at it. 1297 modules and 869 kB became 655 and 549 kB, and the
alias-only build is byte-identical to the shipped one.

**LANE_TEMPLATE should carry this**: "import from another bundle read-only"
needs the alias, not an install in the other bundle's tree, and the failure
mode is silent.

### The corners, `/scenes?perPage=250` at 1440 x 1000, dark

Card 0, resting box `17.031 147.109 273.188 159.531` on the DOM and
`17.000 147.109 273.188 159.547` on the canvas; the hundredths of a difference
between those two are the layout's own and are not the tilt's. The DOM's
corners are its layout box put through its own computed `matrix3d` about the
transform origin, which is the box's centre; the canvas's are read from
`window.__refractSceneGridTilt()`. Both are client coordinates. Each position
is a FRESH single move from the gutter, because with one discrete move the
browser resolves style with the enter transition at t=0 and the rect the theme
normalises against is therefore the resting box.

| pointer | corner | DOM | canvas | difference |
|---|---|---|---|---|
| (60, 180) | TL | 9.18, 143.10 | 9.18, 143.10 | +0.00, -0.00 |
| | TR | 294.43, 143.97 | 294.43, 143.98 | +0.00, +0.01 |
| | BR | 292.66, 307.51 | 292.69, 307.57 | +0.03, +0.07 |
| | BL | 11.03, 310.83 | 11.00, 310.83 | -0.03, -0.00 |
| (250, 180) | TL | 12.90, 143.99 | 12.84, 143.99 | -0.06, +0.00 |
| | TR | 298.10, 143.09 | 298.06, 143.09 | -0.05, +0.00 |
| | BR | 296.25, 310.88 | 296.23, 310.88 | -0.02, -0.00 |
| | BL | 14.66, 307.46 | 14.58, 307.52 | -0.08, +0.06 |
| (170, 240) | TL | 12.15, 144.29 | 12.11, 144.29 | -0.04, -0.01 |
| | TR | 295.73, 143.86 | 295.72, 143.86 | -0.02, -0.00 |
| | BR | 296.25, 310.12 | 296.22, 310.14 | -0.03, +0.02 |
| | BL | 11.64, 309.81 | 11.61, 309.83 | -0.03, +0.02 |
| (60, 275) | TL | 11.05, 142.93 | 11.02, 142.95 | -0.03, +0.02 |
| | TR | 292.64, 146.28 | 292.67, 146.23 | +0.03, -0.05 |
| | BR | 294.45, 309.80 | 294.45, 309.81 | +0.00, +0.01 |
| | BL | 9.15, 310.63 | 9.15, 310.66 | +0.00, +0.02 |
| (250, 275) | TL | 14.68, 146.33 | 14.61, 146.29 | -0.07, -0.04 |
| | TR | 296.23, 142.88 | 296.21, 142.89 | -0.02, +0.02 |
| | BR | 298.13, 310.65 | 298.09, 310.67 | -0.05, +0.02 |
| | BL | 12.87, 309.79 | 12.82, 309.80 | -0.05, +0.01 |

**Worst corner 0.076px**, against the ruling's 0.1. Before, the canvas card had
no tilt at all: its four corners were the resting box scaled 1.04 at every one
of the five.

At **390 x 844**, card 0 resting `20.391 106.094 171.109 102.109`, the pointer
at (45, 125), (170, 125), (120, 170), (45, 190), (170, 190): **worst corner
0.031px**, and 0.01 or less at fifteen of the twenty corners.

A note for the next lane measuring at 390: the scene list mounts late enough
at that width that about one run in two reads an empty page. The probe's own
30-second wait does not catch it, because it exits with a WARN and the actions
then run against nothing. `retry.sh` in this lane's scratch re-runs until the
first action's readout is not null.

### The glare, same five positions

The DOM's opacity is the computed `opacity` of `.stash-tilt-glare-inner` and
its angle the rotation in its computed transform. The square's own side is read
at rest, where the layer is unrotated: **542.375 on both builds**, which is
2 x (273.188 - 2), the card less its 1px border on each side.

| pointer | DOM opacity | canvas opacity | difference | DOM angle | canvas angle | difference |
|---|---|---|---|---|---|---|
| (60, 180) | 0.0327 | 0.0336 | 0.0009 | -130.61 | -130.62 | 0.01 |
| (250, 180) | 0.0953 | 0.0952 | 0.0001 | +129.79 | +129.79 | 0.00 |
| (170, 240) | 0.1028 | 0.1026 | 0.0002 | +36.08 | +36.14 | 0.06 |
| (60, 275) | 0.0863 | 0.0864 | 0.0001 | -48.64 | -48.64 | 0.00 |
| (250, 275) | 0.1489 | 0.1481 | 0.0008 | +49.47 | +49.48 | 0.01 |

**Worst opacity 0.0009 and worst angle 0.06 degrees**, against the ruling's
0.001 and 0.5. Before, there was no glare to read.

At 390 the same five give worst opacity **0.0007** and worst angle **0.01**,
with the square 338.219 on the DOM and 338.188 on the canvas, the same
0.03 the two resting card widths differ by.

**The card's exact centre is not one of the five, deliberately.** There
`atan2(x - 0.5, y - 0.5)` is answering a question about a ten-thousandth of a
unit, and the 0.03px the two resting boxes differ by moves the answer by
degrees: measured at (154, 227), the DOM read +60.28 and the canvas +63.67
while their opacities agreed to four decimals. That figure is the instrument,
not the drawing, and a position where the reading means something was chosen
instead.

### In pixels

`shots/tilt-five.png`: the card clip (0, 130, 310 by 200) at the five pointer
positions, three rows, the theme's own card on top, this build in the middle,
the shipped build at the bottom. The preview was blocked for these, so each is
a still.

**The canvas against itself between pointer positions**, which is the round-4
review's own headline number. Card 0 is tiered, so its glow breathes and its
sheen sweeps whatever the pointer does; the last column is the same
measurement with the pointer NEVER LEAVING p1, at the same cadence, which is
what that animation is worth on its own.

| | p1 to p2 | p1 to p3 | p1 to p4 | p1 to p5 | the animation floor |
|---|---|---|---|---|---|
| canvas before | 0.06 | 4.76 | 6.22 | 5.44 | 0.05 to 6.22 |
| canvas after | **17.08** | **14.95** | **14.82** | **16.07** | 0.60 to 6.12 |
| the theme's own | 14.70 | 9.24 | 10.53 | 12.11 | 0.04 to 0.05 |

The before build's four numbers are inside its own floor: the drawn card did
not answer the pointer at all, and what moved was the tier animation. The after
build is two to three times its floor and above the theme's own response.

---

## 2. What the hit layer does, which is nothing

The ruling from the grid-tilt lane stands: the hit layer follows the untilted
rect scaled 1.04 and is not tilted. On this surface that ruling is also what
keeps the checkbox, the O pill and the performer circles working, because
scenegrid-fixes-4 built their hover union out of those rects.

**Every target box is byte-identical between the two builds**, at 1440 with the
pointer on the card body, on the checkbox, on the O counter and on a performer
circle:

| | at rest | hovered, both builds | the theme's own |
|---|---|---|---|
| host and hit | 17, 147.109, 273.188, 159.547 | 11.536, 143.918, 284.115, 165.929 | 11.03, 143.66, 285.16, 165.83 |
| checkbox | 32, 164.906, 17.5, 17.5 | 27.136, 162.427, 18.200, 18.200 | 26.80, 162.28, 18.34, 18.28 |
| O pill | 151.141, 259.344, 33.328, 15.703 | 151.042, 260.642, 34.661, 16.331 | 150.90, 260.59, 34.69, 16.26 |
| performer circle | 26.391, 249.547, 26, 26 | 21.303, 250.453, 27.040, 27.040 | not one element on the DOM card |

and at **390**, host `16.969 104.052 177.938 106.194` and checkbox
`32.569 122.560 18.200 18.200` on both builds, again to the last digit.

**The union holds through the tilt.** The renderer's own state at each of the
four positions, on the after build:

| pointer on | hovered cards | checkboxes drawn | O pills hovered | the tilt holds card 0 |
|---|---|---|---|---|
| the card body | `[0]` | `[0]` | `[]` | yes |
| the checkbox | `[0]` | `[0]` | `[]` | yes |
| the O counter | `[0]` | `[0]` | `[0]` | yes |
| a performer circle | `[0]` | `[0]` | `[]` | yes |

Pointing at a control neither ends the hover nor ends the tilt, which is the
thing scenegrid-fixes-4 fixed and this lane had to not break.

### The checkbox is drawn on the tilted card

The 28px box at the checkbox's resting viewport position (27, 159), preview
blocked, mean and standard deviation of grey. `shots/checkbox-hover.png` is
the same nine crops at 4x.

| the 28px checkbox box | before | after | the theme's own |
|---|---|---|---|
| at rest | 152.0 / 46.7 | 152.2 / 46.7 | 145.2 / 46.0 |
| card body hovered | 81.9 / 30.2 | **83.5 / 29.1** | 83.8 / 26.4 |
| pointer on the checkbox | 81.9 / 30.2 | **78.8 / 28.3** | 79.6 / 26.1 |

The before build's two hovered rows are the same number, because without a
tilt the card looks identical wherever inside it the pointer is. The after
build's two differ, by 4.7, exactly as the theme's own two differ by 4.2, and
each is within 0.8 of the theme's. The box is the RESTING position of the
checkbox, so what these read is the tilted card passing under a fixed window;
that the drawn control is still there and still dark is the claim.

---

## 3. Cost, and the modes that turn it off

### Frame cost

3-second `requestAnimationFrame` samples on `/scenes?perPage=250` at 1440,
both builds through the same dev plugin. Headless Chrome runs the loop uncapped
here, so the interval is the whole main-thread cycle rather than a display's
16.7ms, which makes it a more sensitive instrument than a capped one.

| condition | build | fps | mean interval | p95 | longtask | tilt renders | tilt ms |
|---|---|---|---|---|---|---|---|
| at rest, pointer off every card | before | 359.83 | 2.778 | 2.900 | 0 | - | - |
| | after | **359.72** | **2.778** | 2.900 | 0 | **0** | **0** |
| pointer parked on a card | before | 359.92 | 2.778 | 3.400 | 0 | - | - |
| | after | 359.78 | **2.778** | 3.600 | 0 | 1081 | 41.5 |
| pointer sweeping across a card | before | 359.78 | 2.778 | 3.500 | 0 | - | - |
| | after | 357.76 | 2.792 | 3.600 | 0 | 1075 | 43.2 |
| 2s after the pointer left | after | 358.68 | 2.788 | 2.900 | 0 | **0** | **0** |

**The frame cost at rest is unchanged**: the mean interval is 2.778ms on both
builds to three decimals, and the tilt's own counters do not move at all before
the first hover or after the reset finishes, because `frame()` returns on its
first line when nothing is claimed. **Only the hovered card animates**: the
render counter matches the frame count exactly while one card is hovered, one
card per frame however large the grid is. The tilt's own scripting is
**0.038ms per hovered frame** parked (41.5ms over 1081) and **0.040ms**
sweeping (43.2 over 1075).

The sweeping row is the only one that moves the mean interval, by 0.014ms, and
its pointer stream is dispatched from inside the page rather than by the
driver; the theme's `cardTiltBind` and this module listen for `pointermove` on
the same node, so both builds are driven identically.

### The modes

Every row a run on the final build with the pointer parked on card 0's centre.
Reduced motion was seeded before the first script (`pre-rm.js`, copied from
the grid-tilt lane) as well as through `PROBE_MEDIA`, because `initCardTilts`
asks `matchMedia` once at boot and the grid reads the feature once when it
mounts.

| condition | signature | glow textures | DOM glare nodes | host transform | host box hovered | tilt | renders | errors |
|---|---|---|---|---|---|---|---|---|
| dark | `t---s-----r------` | 6 | 0 | `matrix(1.04, 0, 0, 1.04, 0, 0)` | 11.54, 143.92, 284.11, 165.93 | **active** | 386 | 0 |
| reduced motion | `t-m-s-----r------` | 6 | 0 | `matrix(1.04, 0, 0, 1.04, 0, 0)` | 11.54, 143.92, 284.11, 165.93 | **not active** | **0** | 0 |
| lite | `tl--s-----r------` | 0 | 0 | `none` | 17, 147.11, 273.19, 159.55 | **not active** | **0** | 0 |
| light | falls back | | 250 | `matrix3d(1.04, ...)` | 11.57, 143.92, 284.12, 165.92 | | | 0 |

**Reduced motion does what `cardTiltBind` does.** `initCardTilts` returns
before it binds anything when `(prefers-reduced-motion: reduce)` matches, so
the theme's card has no tilt and no glare node, and it KEEPS its hover scale,
because that rule is not gated on motion. The canvas does the same: the tilt
refuses the claim and draws nothing, and the card still scales, hit layer and
picture together.

**Light mode has no canvas grid to tilt.** The scene grid hands the page to
Stash there, as it did, and the 250 glare nodes in that row are the theme's own
tilt on the DOM cards.

### Lite: the picture no longer overhangs its own click area. `caf3f88`

`15_lite.css` gives `body.stash-liquid-glass.refract-lite .scene-card:hover` a
`transform: none !important` that outranks the host's own hover class, so the
TARGETS already did not scale in lite. The drawn card did. Measured on the
shipped build, the hovered host's box was the resting
`17, 147.11, 273.19, 159.55` while the picture was 1.04 larger.

The hover lift is now gated on lite the way the tilt already refuses it. The
card clip, rest to hovered, mean absolute channel difference:

| lite, the card clip | rest to hovered |
|---|---|
| before | 31.72 |
| after | **7.49** |
| the theme's own | 9.49 |

and against the theme at the same moment, the hovered card improves from 25.82
to **19.16** while the resting card is unchanged at 20.96. `shots/lite.png`.

The grid-tilt lane recorded this as a gap it could not close, because on the
performer grid half the fix would desynchronise the drawn card from its own
targets. On this surface the targets are governed by CSS that already does the
right thing, so the picture was the only half left and closing it brings the
two together.

---

## 4. The hover preview. `b862cd9`

Two items relayed from the front-inventory lane (merged to `entity-pages` at
73baaf7), plus one fault found while proving them.

### A preview file that is not there killed the feature for the session

Stash reports `paths.preview` for every scene whether or not the file was ever
generated. Measured on this library, read only, with a ranged GET on each URL:
**nine of 250 random scenes answer 404**. `play()` then rejects with
`NotSupportedError: Failed to load because no supported source was found`, and
this layer treated that as permanent.

Eleven consecutive hovers on `/scenes?sortby=random_11&sortdir=asc`, whose
fourth card is scene 196103 and whose eleventh is 198395, both 404. A real move
to the gutter between each, `preview.state()` read after each:

| card | scene | drawn | attached | badSources | the error recorded |
|---|---|---|---|---|---|
| 0-2 | 175378, 39949, 69296 | true | true | 0 | - |
| **3** | **196103** | **false** | **false** | 0 | `NotSupportedError` |
| 4-10 | still **196103** | **false** | **false** | 0 | `NotSupportedError` |

Seven hovers after the bad card, the shipped build's element was still pointed
at that same scene, because `enter()` returned on `this.failed` before it could
repoint it. On the after build:

| card | scene | drawn | attached | badSources | refusals |
|---|---|---|---|---|---|
| 0-2 | 175378, 39949, 69296 | true | true | 0 | 0 |
| **3** | **196103** | false | false | **1** | **1** |
| 4-9 | 30047, 48460, 97227, 183339, 15433, 116321 | **true** | **true** | 1 | 1 |
| **10** | **198395** | false | false | **2** | **2** |

A missing file costs that card and nothing else. The source is remembered, so
the next hover on it skips the video and keeps its cover with no 200ms wait,
which is what the theme's own card shows for the same scene.

In pixels, the same eleven hovers, three clipped samples 420ms apart against
each card's own resting cover:

| card | scene | rest | the three samples | MAD from its own rest cover | largest consecutive-frame MAD |
|---|---|---|---|---|---|
| 0 | 175378 | 155.7 | 96.7 96.4 97.1 | 89.59 | 11.00 |
| 1 | 39949 | 156.0 | 157.8 146.6 150.7 | 30.96 | 28.06 |
| 2 | 69296 | 112.9 | 118.6 113.4 110.5 | 36.42 | 32.73 |
| **3** | **196103** | 110.1 | 110.1 110.1 110.1 | 12.04 | **0.00** |
| 4 | 30047 | 126.5 | 125.4 154.4 126.5 | 74.06 | 84.26 |
| 5 | 48460 | 114.5 | 102.0 97.7 101.2 | 67.00 | 65.67 |
| 6 | 97227 | 74.5 | 77.6 76.0 72.7 | 20.39 | 19.99 |
| 7 | 183339 | 72.9 | 72.7 72.6 72.1 | 33.83 | 7.10 |
| 8 | 15433 | 67.1 | 69.2 74.7 73.6 | 25.45 | 20.16 |
| 9 | 116321 | 69.9 | 71.7 71.7 72.9 | 14.16 | 8.76 |
| **10** | **198395** | 96.7 | 101.4 101.4 101.4 | 6.87 | **0.00** |

Nine of eleven draw a moving picture. The two refused hold their cover
byte-identically across their three samples, which is the honest answer for a
scene with no preview: no flicker, no black, no empty rectangle. Their MAD from
rest is the hover itself, the warmed rim and the checkbox and the tilt.

### Sound follows Stash's own setting

`interface.soundOnPreview` is **true** on this instance and `ui.previewVolume`
is unset, so Stash's own default of 25 applies. Its `ScenePreview` renders
`muted={!soundActive}` and sets `volume = soundActive ? (volume ?? 0) / 100 : 0`,
so this layer does the same. Both fields join the existing
`continuePlaylistDefault` query rather than adding a round trip.

A `NotAllowedError` is no longer permanent. It is what the autoplay policy says
to an UNMUTED preview, so it mutes THAT hover and starts it again; on an
already muted element there is nothing left to try and the cover stays.

Measured per hover across the same eleven cards, both under the browser's
default policy and with it lifted (`PROBE_AUTOPLAY=1`, a lane-private flag
added to this lane's copy of `probe.js` that passes
`--autoplay-policy=no-user-gesture-required`, because headless Chrome refuses
unmuted autoplay by default and the unmuted path would otherwise never run):

| autoplay policy | `sound` | `muted` | `mutedByPolicy` | `volume` | cards drawing |
|---|---|---|---|---|---|
| Chrome's default | true | **true** | **true** | 0 | 9 of 11 |
| lifted | true | **false** | false | **0.25** | 9 of 11 |

0.25 is `ui.previewVolume ?? 25` over 100, and it is the same nine cards in
both rows: the two refused are the 404 scenes, not the sound.

### Every play attempt goes through one handler

Found while proving the above. The first cut gave the muted retry a bare
`catch(() => {})`. On a source that is both unmuted-refused and 404, the
policy's `NotAllowedError` arrives first and the retry then swallowed the
`NotSupportedError` that says the file is not there: `badSources` stayed **0**
across both bad cards, and every hover on them paid the 200ms and the load
again. The handler is now a method and the retry uses it, which is how the
table above reads 1 and 2.

### The black lead-in proof still passes, and the tilt does not touch it

The cover interior sampled every 60ms over the first 1.6 seconds of a hover,
on four cards, against each card's own settled hovered cover. Run on both
builds, so the tilt's contribution is the difference between the two columns.

| card | build | hovered cover | lowest of 26 | against it | as a share of it |
|---|---|---|---|---|---|
| 0 | before, no tilt | 97.3 | 91.6 | -5.7 | 94% |
| 0 | after, tilted | 97.7 | 92.0 | -5.7 | **94%** |
| 1 | before, no tilt | 148.3 | 142.0 | -6.3 | 96% |
| 1 | after, tilted | 148.5 | 142.3 | -6.2 | **96%** |
| 2 | before, no tilt | 64.5 | 71.3 | +6.8 | 111% |
| 2 | after, tilted | 65.1 | 71.9 | +6.9 | **111%** |
| 3 | before, no tilt | 73.0 | 66.8 | -6.2 | 92% |
| 3 | after, tilted | 73.4 | 67.2 | -6.2 | **92%** |

The two builds agree to a tenth of a grey level on every card, so the residual
is the preview's own content moving under a fixed clip and not the tilt. A
black lead-in frame reads 0 to 0.5 on this library; the lowest of 104 samples
reads 92 per cent of its own card's hovered cover. `offset` was 0.8 and
`drawn`, `loaded` and `attached` were true on all four.

### The preview keeps playing on the tilted card

The preview sprite is inserted into the card's own container by
`handle.insertPreview`, and the tilt moves that container into its own stage
and draws it into the render texture, so the sprite tilts with everything else
and its frame textures upload in the tilt's own render. Proved rather than
reasoned about: card 0 hovered at (60, 180), the tilt settled, four samples
420ms apart, then the pointer moved to (250, 275). `shots/preview-on-tilt.png`.

| moment | drawn corner TL | glare opacity | preview drawn | attached | src | frame luminance |
|---|---|---|---|---|---|---|
| a0 | 9.21, 143.09 | 0.0347 | true | true | scene 202 | 116.5 |
| a1 | 9.21, 143.09 | 0.0347 | true | true | scene 202 | 97.2 |
| a2 | 9.21, 143.09 | 0.0347 | true | true | scene 202 | 116.3 |
| a3 | 9.21, 143.09 | 0.0347 | true | true | scene 202 | 121.3 |
| pointer moved | **14.55, 146.21** | **0.1468** | true | true | scene 202 | 120.6 |

The drawn corners are identical to the hundredth across a0 to a3, so the tilt
is settled and not moving; the clip changes by **44.76 and 41.59** mean channel
levels between consecutive samples over that same span, so the only thing
moving is the preview. Then the pointer moves and the corners move with it
while the preview keeps drawing. The tilt's own counters over the run:
`renders: 1043`, `ms: 46.0`.

---

## 5. The console line, and the one clause this lane may not edit

`knownGaps()` no longer names the tilt, so the console reads

```
[refract-scenegrid] not drawn: the hover lists behind a card's counts (the
count pills are drawn, the popover they open is not)
```

**For the overseer.** `refract.js` belongs to the overseer's deploy and this
lane touched no line of it. The Scene list row's help text at **line 3439**
still says two things are not drawn. The exact clause to remove is

> Two things are not drawn yet: the card's 3D tilt under the pointer and the
> glare that sweeps with it, and the hover lists behind a card's counts.

and the sentence that replaces it, matching what `knownGaps` now returns, is

> One thing is not drawn yet: the hover lists behind a card's counts.

The performer row at line 3447 and the entity row at line 3455 carry the same
tilt clause and are the grid-tilt and entity-grid lanes' to retire.

---

## 6. What still stands, checked on the final build

### Tab cycles with all three grid switches on

Two full cycles per page, real selector-resolved clicks on each visible tab,
with `refract.webglPerformerGrid` and `refract.webglEntityGrids` seeded on
beside this lane's scene grid.

| page | tab | route | scene-grid hits | which canvas | canvases | nodes | cycle 2 | errors |
|---|---|---|---|---|---|---|---|---|
| performer 5 | Scenes | `/performers/5/scenes` | **40** | scene grid | 1 | 1403 | identical | 0 |
| | Galleries | `/performers/5/galleries` | 0 | entity grid | 1 | 938 | identical | 0 |
| | Images | `/performers/5/images` | 0 | entity grid | 1 | 995 | identical | 0 |
| | Groups | `/performers/5/groups` | 0 | none | 0 | 888 | identical | 0 |
| | Appears With | `/performers/5/appearswith` | 0 | performer grid | 1 | 1061 | identical | 0 |
| studio 505 | Scenes | `/studios/505/scenes` | **4** | scene grid | 1 | 739 | identical | 0 |
| | Performers | `/studios/505/performers` | 0 | performer grid | 1 | 684 | identical | 0 |
| | Subsidiary Studios | `/studios/505/childstudios` | 0 | entity grid | 1 | 765 | identical | 0 |

Exactly one canvas is mounted on every tab and never two, `#root` keeps the
same four children throughout, and the second cycle lands on the first's
numbers everywhere. The studio's Galleries, Images and Groups tabs are present
at zero size and clicking them does nothing, which is what scenegrid-fixes-4
recorded; their rows are the ones that repeat the Scenes route above.

### Errors

Zero uncaught errors on every run in this log, canvas and DOM, at both widths,
in dark, reduced motion, lite and light, including the eleven-hover run, the
scripted tab cycles and the lead-in series.

---

## What this lane did not do

- **The hit layer is still not tilted**, by the standing ruling. At the full 12
  degrees a corner of the drawn card reaches outside the hit rect and a pointer
  there ends the hover. That belongs to `grid.ts`'s hover targets.
- **The count popovers** are still the one gap `knownGaps` names.
- **The floating tiers' bob is not in phase** with the theme's, which is the
  pre-existing divergence the earlier grid logs record; a tiered floating card's
  corners therefore cannot be compared the way card 0's were.
- **Card 0's tier animation is the noise floor** in every pixel table here, up
  to 6.2 mean channel levels between two shots of the same still card, against
  the DOM card's 0.05. That is the canvas's own breathing glow and sheen and it
  is not this lane's; it is why the animation-floor column exists.

## The commits

| commit | what |
|---|---|
| `46edf60` | the module adopted, the pixi alias, the tilt clause out of `knownGaps` |
| `caf3f88` | lite does not lift the hovered card either |
| `b862cd9` | the preview: a missing file costs that card, and sound follows Stash |
