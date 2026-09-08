# grid-tilt-2 build log

Two faults in `grid/src/tilt.ts`, the shared tilt module the performer grid
built (`docs/briefs/grid-tilt/BUILD_LOG.md`), both found by the entity grids
lane while adopting it and both left FOR THE OVERSEER in
`docs/briefs/entitygrids-tilt/BUILD_LOG.md`:

1. **`resize` leaks the old glare**, so a claim after a card size change adds
   a second sprite and a second clip mask to the same layer and the discarded
   clip draws itself. The entity lane measured 88.320 mean absolute
   difference on `/studios` when a pointer crossed between two row heights,
   and predicted the performer grid would show the same white card after a
   zoom change because `setCardSize` calls `resize` on the same instance. It
   does.
2. **No `glare: boolean` option**, so a caller whose card the theme sweeps
   nothing across (the image card) had to say it by passing
   `border: cardW / 2`, which makes the glare's square zero wide and its clip
   empty. That is a real switch wearing another switch's name.

One commit for both, `4f3b102`, plus this log. Only `grid/src/tilt.ts`
changed in source; `grid/`, `grid-scenes/` and `grid-entities/` dists were
rebuilt because all three bundle the module.

Branch `grid-tilt-2`, worktree `C:\Users\ethork\Projects\stash-refract-gridtilt2`,
based on `entity-pages` at `bf47c93`.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database, read only. Every run carried `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js`, `pre-clear.js` and exactly one locked seed
  (`pre-grid-on.js`, `pre-grid-off.js`, `pre-webglEntityGrids-on.js` or
  `pre-webglSceneGrid-on.js`). Nothing was written. `{ configuration { ui } }`
  read after the last run: **52 `refract` keys, no `own*` and no `webgl*` key
  anywhere**, and the user's own values intact (`refract.accent` `purple`,
  `refract.liteMode` `0`, `refract.lightMode` `0`, `refract.flourish`
  `extravagant`, `refract.perfCardStyle` `refract`, `refract.pcPills`
  `rating,age,o,scenes`, `refract.pcCountryMode` `name`).
- The theme's deploy directory was never written. Every run printed the same
  deploy fingerprint, `9adb44f2c2e2`.
- **Three dev plugins, all removed at the end of the lane.**
  `refract-zz-gridtilt2-dev` carries `refract-grid.js` and is the one every
  number below was measured through; `swap.sh old|new` puts either build in
  it, so before and after go through the same door.
  `refract-zz-gridtilt2eg-dev` and `refract-zz-gridtilt2sg-dev` carry the
  rebuilt `refract-entitygrids.js` and `refract-scenegrid.js` for their smoke
  tests. No CSS dev plugin: this lane changed no stylesheet, and all four
  `dist/*.css` are byte-identical to their committed copies with `\r`
  stripped from both sides.
- **The hand-over is proved by SOURCE.** `pre-mine-wins.js` keeps the
  registration whose `patch.instead` stack names this lane's dev plugin and
  drops every other. Every performer-grid run reported

  ```
  dropped 2, kept 1
  ["refract-zzzz-gridback2-dev dropped",
   "refract-zz-gridtilt2-dev KEPT",
   "unknown dropped"]
  ```

  and the scene-grid smoke reported `refract-zzz-sghosts-dev dropped,
  refract-zz-gridtilt2sg-dev KEPT`.
- Probe port 9251, `PROBE_LANE=grid-tilt-2`, a private copy of the CURRENT
  shared `probe.js` and `stamped.sh` with 9223 changed to 9251 and nothing
  else (diffed against `tools/measure/` to be sure they were not a stale
  copy). No private probe feature: the pointer work is the shared
  `PROBE_ACTIONS`, and the zoom change is a real `click` step on Stash's own
  slider.

### Stash's zoom slider is a real range input and a real click drives it

`input.zoom-slider`, `min 0 max 3`, 60px wide, in the list toolbar. A
`PROBE_ACTIONS` click at its right end moves the value to 3 and the grid
follows: zoom index 1 to 3, card **252.67 x 378 to 384 x 575**, read back off
`window.__refractGrid`. `?z=3` in the URL is the same state without the
click, which is what the "fresh at this size" control below uses.

---

## 1. The white card, reproduced

`/performers?sortby=name&perPage=40` at 1600 x 1000, dark, canvas grid on.
Card 0, resting box `17 142.141 384 575` after the zoom change. Screenshots
clipped to exactly that box, so a mean is the card and nothing else.
`shots/`.

| | mean grey | at or above 240 |
|---|---|---|
| zoom 1, resting | 72.416 | 9.35% |
| zoom 1, hovered (no zoom change) | 74.327 | 9.04% |
| zoom 3 after the slider click, resting | 62.510 | 6.28% |
| **zoom 3, hovered** | **252.744** | **99.05%** |
| zoom 3, pointer left again | 62.381 | 6.19% |

The hovered card is **190.234 grey levels** brighter than its own resting
value and 99.05 per cent of it is at or above 240. It is a white rectangle.
Hovering without a zoom change moves the same card 1.911 levels, which is
the sheen. The entity lane's 88.320 was a mean absolute difference against a
clean hover over a smaller crossing; measured as the card's own luminance the
fault is larger still, because a zoom from 1 to 3 rebuilds at a much bigger
size.

Nothing else about the card is wrong: the reset on leave restores it (62.381
against 62.510), so a run that only sampled the resting card would see
nothing.

## 2. The fix

`resize` now destroys the glare with the mesh, and `build` cannot double
anything even if somebody calls it twice:

- `buildGlare()` and `destroyGlare()` are a pair. `buildGlare` destroys
  whatever is there before it makes anything, so the layer can hold one
  sprite and one clip or none.
- `resize` destroys the mesh, the render texture AND the glare, and the next
  claim builds all five at the new size. `layoutGlare` alone was not enough:
  it resizes a sprite and redraws a mask, and the fault was a SECOND sprite
  and a second mask, which nothing was laying out.
- `resize` returns at once when the card size has not moved. Most relayouts
  do not move it (a window resize, a look changed under the customiser) and
  rebuilding for one throws a render texture away to draw the same thing.
  Cards are cleared and rebuilt by `relayout` before `setCardSize` is
  reached, so the tilt has already been told to `forget` them.
- `destroy()` goes through the same `destroyGlare`, so the ramp texture it
  used to leave behind on every build but the last goes with it.

### Nothing leaks, over ten zoom changes

`pre-gl.js` wraps `createTexture` and `deleteTexture` on both WebGL
prototypes before the page's first script, so `created - deleted` is how many
textures the page holds. Ten real slider clicks alternating between zoom 0
and zoom 3, each followed by a real hover on card 0 and a move off it. The
count has to be read AT THE SAME ZOOM to mean anything, because each zoom
level bakes a different number of card thumbnails.

| after change | 1 | 3 | 5 | 7 | 9 |
|---|---|---|---|---|---|
| zoom 0, before | 100 | 102 | 104 | 106 | 108 |
| zoom 0, **after** | **100** | **100** | **100** | **100** | **100** |

| after change | 2 | 4 | 6 | 8 | 10 |
|---|---|---|---|---|---|
| zoom 3, before | 48 | 50 | 52 | 53 | 56 |
| zoom 3, **after** | **47** | **46** | **47** | **47** | **46** |

Two textures per cycle before, which is one per zoom change: the gradient
ramp `build` baked fresh and never dropped. Flat after, at both zoom levels,
with the residual one at zoom 3 being Pixi's own thumbnail churn as the grid
virtualises. Zero console errors across the run.

`stats().glareParts` is new and is how many children the glare layer holds.
It read **2 on all ten hovers** and never 4, 6 or 8. It is 0 when a caller
asks for no glare, and it is never anything else, so a future doubling is one
number rather than a screenshot.

### The hovered card reads its picture again

Same reproduction, fixed build:

| | mean grey | at or above 240 |
|---|---|---|
| zoom 3 after the slider click, resting | 62.525 | 6.27% |
| **zoom 3, hovered** | **64.240** | **6.03%** |
| zoom 3, pointer left again | 62.335 | 6.20% |

**+1.715 grey levels**, against +1.911 for the hover that never crossed a
resize. The zoom-1 hover is byte-identical between the two builds (74.327 on
both), so nothing on the unresized path moved.

Against a card at the same size that was never resized (`?z=3` in the URL,
no slider click), whole-clip mean absolute difference over a 440 x 640 box
holding card 0 and a sliver of card 1:

| | rest | p1 | p2 | p3 | p4 | p5 | off |
|---|---|---|---|---|---|---|---|
| zoomed against fresh | 0.333 | 0.190 | 0.239 | 0.211 | 0.104 | 0.140 | 0.296 |

The hovered frames agree at least as closely as the two frames where nothing
is hovered at all (0.333 at rest, 0.296 after the pointer left), so what is
left is the tiered card's free-running bob, which is not in phase between two
runs: within a single run two unhovered frames 7 seconds apart differ by
0.013 and 0.144. There is no hover-shaped residue.

### The grid-tilt corner numbers still hold, at the new size

The same five-position sweep the performer grid was built against, run at
zoom 3 after a real slider click, canvas against the theme's own DOM card at
the same pointer position. The DOM corners are its layout box put through its
computed `matrix3d` about the box centre; the canvas's come from
`window.__refractGridTilt()`. Both are client coordinates. Resting box
`17.000 142.141 384.000 575.000` on both.

| pointer | worst corner | DOM glare opacity | canvas | DOM angle | canvas |
|---|---|---|---|---|---|
| (100, 250) | **0.11 px** | 0.0363 | 0.0367 | -137.74 | -137.74 |
| (330, 250) | **0.02 px** | 0.0916 | 0.0916 | +133.22 | +133.23 |
| (209, 429) | **0.00 px** | 0.0901 | 0.0901 | -41.93 | -41.84 |
| (100, 620) | **0.00 px** | 0.0941 | 0.0941 | -40.61 | -40.61 |
| (330, 620) | **0.00 px** | 0.1446 | 0.1446 | +45.02 | +45.02 |

Worst corner 0.11px at one position and 0.02 or better at the other four, so
the 0.1px ruling holds at a card half again as large as the one the module
was built on. The glare's square reads 764.0 on the canvas and 764.00 on the
DOM at rest, which is `(384 - 2) * 2`: the padding-box rule the performer
grid measured scales. (The DOM's `getBoundingClientRect` while hovered
reports the ROTATED square's box, 1088 to 1155 depending on the angle, which
is why the resting read is the one to compare.)

(209, 429) is the pointer at the card's own centre, where `atan2` is
answering a question about a thousandth of a unit and the 0.09 degree
disagreement means nothing; the opacity there agrees to four decimals.

## 3. `glare: boolean`, default true

`createCardTilt({ ..., glare: false })` bakes no ramp, builds no sprite and
no clip, adds nothing to the card and reports zero throughout. It is
documented at the top of `tilt.ts` with the reason the theme itself has for
it: `cardTiltBind` builds `.stash-tilt-glare` only
`if (!card.classList.contains("image-card"))`, because the sheen painted over
Stash's native lightbox-trigger icon and hid it.

Measured with three throwaway builds of `grid/dist/refract-grid.js` through
the same dev plugin, on `/performers?z=3`, so the only difference between
them is the option. A is the shipped call, B passes `glare: false`, C passes
`border: cardW / 2` the way `grid-entities/src/renderer.ts` does today.

| pointer | A, glare default | B, `glare: false` | C, `border: cardW / 2` |
|---|---|---|---|
| p1 | op 0.0367 size 764.0 parts 2 | op 0.0000 size 0.0 **parts 0** | op 0.0367 size 0.0 parts 2 |
| p2 | op 0.0916 size 764.0 parts 2 | op 0.0000 size 0.0 **parts 0** | op 0.0916 size 0.0 parts 2 |
| p3 | op 0.0901 size 764.0 parts 2 | op 0.0000 size 0.0 **parts 0** | op 0.0901 size 0.0 parts 2 |
| p4 | op 0.0941 size 764.0 parts 2 | op 0.0000 size 0.0 **parts 0** | op 0.0941 size 0.0 parts 2 |
| p5 | op 0.1446 size 764.0 parts 2 | op 0.0000 size 0.0 **parts 0** | op 0.1446 size 0.0 parts 2 |

The card's own lean is untouched by either: **B and C both agree with A to
0.0000 px** at every corner at p1, p3 and p5.

In pixels, over the same 440 x 640 clip:

| | rest | p1 | p2 | p3 | p4 | p5 |
|---|---|---|---|---|---|---|
| `glare: false` against `border: cardW / 2` | 0.126 | 0.080 | 0.043 | 0.080 | 0.066 | **0.034** |
| `glare: false` against the default glare | 0.120 | 0.307 | 1.554 | 0.823 | 0.835 | **2.214** |

The option and the workaround draw the same card, at the same level as the
run-to-run bob (0.126 with nothing hovered), over about 1,500 changed pixels.
The sheen is worth 2.214 mean over 204,873 changed pixels at p5. So the
option removes exactly what the workaround removes, and **the entity grids'
current call is unaffected**: `border` still describes the glare's box, still
sets the square's width and still insets the clip, and nothing else in the
module reads it.

## 4. The other two bundles that carry the module

`grid-scenes/` and `grid-entities/` import `../../grid/src/tilt`, so their
dists were rebuilt and are committed with the source. `pages-front/`
imports `plate`, `layout`, `tiers` and `settings` and NOT the tilt: its
output is byte-identical with `\r` stripped, so it is not in the commit. All
four `dist/*.css` are unchanged for the same reason.

Both rebuilt bundles were smoke tested through their own dev plugin, real
pointer, canvas grids seeded on, at 1600 x 1000 dark:

| route | grid | tilt while hovered | `glareParts` | glare size | console errors |
|---|---|---|---|---|---|
| `/studios` | studio | active, 319 renders | 2 | drawn | **0** |
| `/images` | image | active, 320 renders | 2 | **0.0** | **0** |
| `/galleries` | gallery | active, 323 renders | 2 | 610.4 | **0** |
| `/scenes` | scene | active, 287 renders | 2 | drawn | **0** |

`/images` still draws no sheen, which is the `border: cardW / 2` workaround
still doing its job on a build where `resize` now destroys the glare.

## What this lane did not do

- **The entity grids still pass `border: cardW / 2`.** The option now exists
  and the honest line is `glare: false`, but `grid-entities/src/renderer.ts`
  belongs to another lane and the workaround is proven unaffected. That
  bundle is one line and one comment from adopting it, and its
  `tiltBorder` comment carries the whole reason already.
- **The entity grids still rebuild a tilt per card size** rather than calling
  `resize`. With `resize` fixed they no longer have to, but that is their
  call to make and their build to measure; a tilt per size costs one gradient
  ramp and one render texture more than a `resize` does, and nothing else.
- **The hit layer is still not tilted**, and lite mode still lifts the canvas
  card 1.04 where the theme does not. Both are `grid.ts` and both are already
  recorded in `docs/briefs/grid-tilt/BUILD_LOG.md`.

## For the overseer

- The two FOR THE OVERSEER items in `docs/briefs/entitygrids-tilt/BUILD_LOG.md`
  are both closed by `4f3b102`.
- The third one there, that `grid/`, `grid-scenes/`, `pages-front/` and the
  `pages-*` bundles still build at `target: 'es2020'` and leak esbuild's
  class-field helpers into the shared global scope, is NOT closed. It is one
  line per `vite.config.ts` and it is a cross-plugin collision waiting on a
  minifier rename.
