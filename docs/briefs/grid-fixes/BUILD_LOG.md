# grid-fixes build log

Four parity faults in the shared WebGL grid code (`grid/src`), found by two
other lanes measuring their own pages beside the DOM card, fixed here with the
dist rebuilt.

Branch `grid-fixes`, worktree `C:\Users\ethork\Projects\stash-refract-gridfix`,
based on `entity-pages` at 65e1533.

This lane wrote nothing outside `grid/src`, `grid/dist` and
`docs/briefs/grid-fixes/`. `pages-front` was type-checked against the changed
shared code and left untouched.

## Environment

- Stash v0.31.1, this box. The user's live card configuration read off the
  body: `refract-perf-layout-card` (playing card), `refract-flourish-tiers`
  (Extravagant), `refract-rating-system-stars`, `refract-purple`,
  `refract-pc-hide-score`, Ascension installed. Dark, not lite.
- The theme's deploy directory was never touched. The rebuilt bundle was
  verified through this lane's own dev plugin,
  `C:\Users\ethork\.stash\plugins\refract-gridfix-dev\`, which loads nothing
  but the grid bundle with its setting key rewritten from
  `refract.webglPerformerGrid` to `refract.gridfixDev`, a key nothing else in
  the repo or in any installed plugin writes. Removed at the end of the lane.
- Probe port 9234, `PROBE_LANE=grid-fixes`, a private copy of the harness in
  this session's scratchpad. Every run carried the write guard and seeded five
  flags explicitly (`refract.gridfixDev` on or off, and
  `refract.webglPerformerGrid`, `refract.ownFrontPage`, `refract.webglSceneGrid`
  and `refract.webglEntityGrids` all off) so a persistent probe profile could
  not carry a value between runs.
- The harness copy gained one knob, `PROBE_HOVER="x,y"`, which moves the real
  mouse before evaluating. It is needed here: a synthetic `MouseEvent` does not
  set `:hover`, so a hover-only CSS rule measures as absent without it. That
  cost one confidently wrong reading before it was noticed.
- After every run, the server UI config was read back (`{ configuration { ui } }`).
  It holds no `gridfixDev`, no `webglPerformerGrid` and no other lane's preview
  key. No performer was written to at any point.

---

## Fix 1: the favourite heart. The brief's reading was wrong, and so was the code

Commits 90713eb then 6c6790e. The first commit implemented what the brief
described; the measurement then contradicted it and the second commit corrects
it. Both are kept rather than squashed, because the reasoning is the finding.

**What the brief said.** Stash gives the heart `hide-not-favorite`, whose rule
is `opacity: 0` on the NOT-favourite heart until hover, and `03_cards.css`
beats a favourited one pink with `refractHeartbeat`. Therefore the heart should
show for favourites and on hover for the rest, and `grid/src/renderer.ts`'s
`heart.visible = !this.fav || this.hovered` is exactly backwards.

Both halves of that are true as statements about those two stylesheets. Neither
is what the page does, because a third rule loads after them:

```
16_playing_card.css
body.stash-liquid-glass.refract-perf-layout-card
  :is(.performer-card, .refract-ph-card) .favorite-button.favorite {
    opacity: 0 !important; animation: none !important; transform: none !important; }
body.stash-liquid-glass.refract-perf-layout-card
  .performer-card:hover .favorite-button.favorite { opacity: 1 !important; }
```

It loads last, carries `!important`, and is gated on exactly the layout this
grid draws. Its own comment states the intent: in playing-card mode the
floating heart particles are the favourite indicator, the heart icon itself is
hidden and its heartbeat killed, and it comes back on card hover so the
favourite can still be taken off.

**Measured** on the live grid at 1440, `/performers?perPage=40`, computed style
on `button.favorite-button`, for a favourited performer (id 5, Abella Danger)
and an unfavourited one (id 1691, 1cunningkitten):

| | favourite id 5 | not favourite id 1691 |
|---|---|---|
| opacity, nothing hovered | **0** | **0** |
| opacity, that card hovered | **1** | **1** |
| `animationName`, either state | `none` | `none` |

Enumerating every rule in every sheet that touches `favorite-button` and
`opacity` or `animation`, and asking the live button which it matches, gives
four matches: Stash's base `{ opacity: 1 }`, Stash's
`.not-favorite.hide-not-favorite { opacity: 0 }`, `03_cards.css`'s
`refractHeartbeat`, and the two `16_playing_card.css` rules above. The last two
win.

So the DOM card in this layout draws the heart **only while the card is
hovered, in both states, and never beats it**. The grid's original comment was
right about the favourite half and its code was wrong about the other half: it
drew the unfavourited heart at rest, where the DOM draws nothing.

**Shipped:** `heart.visible = this.hovered`, no heartbeat, texture still pink
for a favourite and plain otherwise.

Measured, heart box (48.39px square centred at card x + w - 35.99, card y +
36.7) on card 1691, nothing hovered:

| | mean luminance | 99th percentile |
|---|---|---|
| DOM card | 35.5 | 36.0 |
| canvas BEFORE | 59.3 | **166.1** |
| canvas AFTER | 33.1 | **33.1** |

A flat box is an empty box. `shots/heart-at-rest-dom-before-after.png` is the
same three crops side by side: nothing, a grey heart, nothing.

Rest to hover, same card, same build, mean absolute difference:

| | heart box | control box, opposite corner |
|---|---|---|
| DOM | 109.2 | 13.2 |
| canvas AFTER | 26.2 | 0.0 |

The heart appears on hover on both. `shots/heart-rest-vs-hover.png` shows the
four crops for the unfavourited card and the four for the favourited one; the
favourited card's crop also shows the twinkle vignette, which both builds draw
at rest and which is the actual favourite indicator here.

The DOM's control box moves by 13.2 because the theme lifts and scales the
whole card on hover (card 1691 goes 271.19 wide to 282.06). The canvas card
does not. That is a separate gap, not this lane's, recorded below.

## Fix 2: an empty pill is a dash, on every pill the DOM treats that way

Commit 90713eb, `grid/src/plate.ts`.

refract.js's own rule per pill, read out of `buildPerformerStats`: rating is
real only above zero, O count and scene count only when non-zero, age whenever
Stash printed one. An empty pill draws "-" and takes the dim
`stash-perf-empty` treatment. `pillsFor` applied that to the O count only. The
scene pill wrote `String(p.scene_count ?? 0)`, so a performer with no scenes
said "SCENES 0" beside a DOM card saying "SCENES -", and a rating of exactly
zero had the same fault by the same reasoning.

Measured on AIKA (id 455), a performer with no scenes, no rating and no O
count, at 1440. `shots/scenes-pill-dom-before-after.png` is the whole stat
strip from all three builds:

| pill | DOM | canvas BEFORE | canvas AFTER |
|---|---|---|---|
| Rating | `-`, dim | `-`, dim | `-`, dim |
| Age | `36` | `36` | `36` |
| O Count | `-`, dim | `-`, dim | `-`, dim |
| Scenes | **`-`, dim** | **`0`, lit** | **`-`, dim** |

The DOM side is read from the live card, not from the source: `.stash-perf-scenes`
carries `stash-perf-empty` and its text is "Scenes-". Three performers on page
one are in this state (ids 455, 2 and 691).

## Fix 3: the thumbnail is top-anchored

Commit 90713eb, `grid/src/renderer.ts`.

Stash's `ui/v2.5/src/components/Performers/styles.scss` gives the card image
`object-fit: cover; object-position: top`. Read off the live card, the computed
`object-position` is `50% 0%`. The grid nudged the cover down by 0.3 of its
vertical overflow, "cropped toward the top, where faces are", which is not the
same thing and loses the top of the frame.

The magnitude depends on how far the picture is from 2:3, so on a page of
performer portraits it is small. The worst case on page one is AIKA (id 455),
1032 by 1600 into a 273.19 by 408.80 card:

```
cover scale        max(273.19/1032, 408.80/1600) = 0.2647
scaled height      423.55
vertical overflow  14.75 px
object-position: top   first source row 0.00
the old 0.3 nudge      first source row 16.72, ie 4.43 px cut off the top
```

Measured by shift search over the card's cover band, the canvas against the DOM
card, mean absolute channel difference (best alignment wins; a shift of 0 in
both axes is the target):

| | best alignment | residual there | residual at (0, 0) |
|---|---|---|---|
| canvas BEFORE | **dx -24, dy -4** | 3.387 | 38.392 |
| canvas AFTER | **dx 0, dy 0** | 3.200 | 3.200 |

dy -4 against a predicted 4.43 is the crop. dx -24 is fix 4, below. The
residual of about 3.2 at the correct alignment is the floor and is resampling:
the canvas bakes its own cover fit through a 2D canvas rather than letting the
compositor scale an `<img>`.

Top band of the cover only (rows 3 to 12 of the visible picture, clear of the
rounded corners), mean absolute difference against the DOM card at the same
coordinates: **15.12 after, 41.59 before**. Realigning the before build by
(+24, -4) brings it to 14.99, which is the same picture in the wrong place.

`shots/aika-card-dom.png`, `aika-card-before.png`, `aika-card-after.png`.

## Fix 4: the world was never pushed back by the canvas bleed

Commit 90713eb, `grid/src/grid.ts` and `grid/src/renderer.ts`. Reported by the
scene grid lane, which hit the identical fault in its own copy and could not
touch this one.

The canvas surface is grown sideways by `CANVAS_BLEED = 24` so a tier halo
reaching past the row's edge is not clipped square, and the wrapper is pulled
left by the same 24px. Nothing pushed the Pixi world back by it, so every
sprite was drawn 24px to the left of its own hit rect. No numeric check of the
hit rects can see this, because the hit rects were always right; it takes a
screenshot beside the DOM grid.

`GridRenderer` gains `setBleed(x)` (`world.x = x`), called from `start()` and
from `relayout()` beside the existing `resizeView`.

Measured by shift search of the whole grid area against the DOM grid, same
scroll, same viewport:

| | 1440 x 1000 | 390 x 844 |
|---|---|---|
| canvas BEFORE, best alignment | **dx -24**, dy -1 | **dx -24**, dy 0 |
| canvas BEFORE, residual at (0, 0) | 53.46 | 58.21 |
| canvas AFTER, best alignment | **dx 0, dy 0** | **dx 0, dy 0** |
| canvas AFTER, residual at (0, 0) | 28.80 | 33.42 |

The shift is 0 at both widths. Per-card at 1440 the same search gives dx 0
exactly (fix 3's table). `shots/grid-390-dom-before-after.png`.

The DOM measurements that pin the geometry: at 1440 the canvas root sits at x
-3 with width 1446, its wrapper and canvas at x -27 with width 1494, so the
wrapper is exactly one bleed left of the root; at 390 the root is at x 12 and
the wrapper at x -12, the same 24.

---

## Card geometry, unchanged by any of this

| | DOM card | canvas card |
|---|---|---|
| 1440, first card x / width / height | 17.03 / 273.19 / 408.78 | 17.00 / 273.19 / 408.80 |
| 390, first card x / width / height | 20.39 / 171.11 / 255.66 | 20.39 / 171.09 / 255.64 |

## What this lane did not change, and why

- **`pages-front` draws its heart `fav || hovered`.** By the measurement above
  that is wrong on the home page too: `16_playing_card.css` is gated on the
  body class, which is set on `/` as well, and an unfavourited home card reads
  opacity 0 with `animationName: none` there. There were no favourited
  performers in the live home rows to read the other half from, so the claim
  for a favourited home card is by cascade rather than by measurement. Either
  way it is that lane's file and this lane does not edit it. Reported to the
  overseer.
- **The canvas card does not lift or scale on hover.** The DOM card grows from
  271.19 to 282.06 wide. Noticed while measuring the heart, out of scope here.
- **`refract.js` skips the whole stat strip when none of the four pills has a
  value** (`anyStat`); the grid always draws four. That is a real divergence
  from the DOM card and is deliberately left alone, because changing it changes
  the strip's geometry and the grid's phase 1 measured the four-pill strip on
  purpose. Worth a ruling.
- Everything the grid's own phase 4 list already carries: first paint, the card
  back, Ascension's badge and score, light mode, the Classic card, Stash's pill
  icons, release packaging.

## Gates

`node --check refract.js` clean and `bash tools/lint/run.sh refract.js` exit 0
before each commit (this lane does not touch `refract.js`). `tsc --noEmit`
clean in `grid/`, `vite build` clean, `dist` committed with its source.
`pages-front`'s `tsc --noEmit` exits 0 against the changed shared code, and
nothing in `pages-front` was committed.
