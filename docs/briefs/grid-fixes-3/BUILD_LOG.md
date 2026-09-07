# grid-fixes-3 build log

Seven findings from `docs/briefs/review2-grid/REVIEW.md` (branch
`review2-grid`, commit 2f73b23), fixed in `grid/src` with the dist rebuilt,
plus three findings relayed from `docs/briefs/review2-front/REVIEW.md` that
land in `grid/src/plate.ts`, which this lane owns this round.

Branch `grid-fixes-3`, worktree `C:\Users\ethork\Projects\stash-refract-gridfix3`,
based on `entity-pages` at cd322d3.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only: every run carried the write guard.
- The theme's deploy directory was never touched. `entity-pages` HEAD's
  `grid/dist/refract-grid.js` is byte-identical (CR stripped) to the deployed
  copy at `C:\Users\ethork\.stash\plugins\refract\`, md5
  `531b3a9aa9ffd47759b5cff64a98645f`, and a clean `npm ci && npm run build` of
  the unmodified source reproduces exactly that, so the baseline in every
  "before" column below is the shipped candidate.
- **Two dev plugins, because the theme now ships this bundle.** Stash loads
  plugins in DESCENDING id order, so `refract-gridfix3-dev` (JS) sorts after
  `refract` and loads first, and `aa-gridfix3-css-dev` (CSS) sorts before it
  and loads last, winning ties. The JS copy's setting key is rewritten from
  `refract.webglPerformerGrid` to `refract.gridfix3Dev`, a key nothing else in
  the repo or in any installed plugin writes, so this copy can only be
  switched on by this lane's own seed.
- **The hand-over is proved, not assumed.** A hand-over to the theme's older
  copy of the same component looks exactly like a hand-over that did not
  happen, so every run carried `pre-first-wins.js`: it wraps
  `PluginApi.patch.instead`, keeps the FIRST registration of
  `PerformerCardGrid` and drops every later one, and reports the count. Every
  run below reports `{"PerformerCardGrid":1,"kept":1}`: one registration kept
  (this lane's, because its plugin id loads first) and exactly one dropped
  (the theme's).
- Probe port 9251, `PROBE_LANE=grid-fixes-3`, a private copy of `probe.js` and
  `stamped.sh` in this session's scratchpad. Every run carried, in order, the
  error capture, the console capture, the write guard, the preview-key clear,
  and exactly ONE locked seed (`pre-gf3-on.js` / `pre-gf3-off.js`), each
  locking its keys on `Storage.prototype` (get, set and remove) so the server
  pull a beat after boot could not undo them.
- Hover is a real pointer through `Input.dispatchMouseEvent`, never a
  synthetic `MouseEvent`.
- The user's live card configuration, read off the body on every run:
  `refract-perf-layout-card` (playing card), `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-purple`. Dark, not lite.

---

## 1. N1: scrolling threw, and the grid went blank for the rest of the session

`grid/src/grid.ts`, `mount`.

### Reproduced first, exactly as the review did

Deployed theme build, `refract.webglPerformerGrid` seeded and locked on, no
dev plugin installed. Scrolls driven by assigning
`document.scrollingElement.scrollTop`, 900 ms apart, which fires the same
scroll event the virtualiser listens to.

| route, width | sequence | live cards | hit targets | uncaught errors |
|---|---|---|---|---|
| `/performers?perPage=40`, 1440 | rest | 20 | 20 | 0 |
| | 500, 0, 900, 400, 0 | 20 | 20 | **2** |
| | bottom, top, 600, 1400, 0 | **0** | **0** | **4** |
| `/performers?perPage=250`, 1440 | 900, 300, 1500, 700, 2100 | **5** | **5** | **3** |
| `/tags/52/performers`, 1440 | bottom, top, 600, 1400, 0 | **0** | **0** | **4** |
| `/performers?perPage=40`, 390 | 500, 0, 900, 400, 0 | 10 | 10 | **3** |

Every error is the same one:

```
Uncaught TypeError: Cannot read properties of null (reading 'nextSibling')
  @plugin/refract/javascript:21742
```

The per-step trail on the 40-card page shows the moment it dies and that it
never recovers: `bottom` live 20 errs 0, `top` live **0** errs 1, then 600,
1400 and 0 all live 0 with the error count climbing to 4.
`shots/n1-blank-250.png` is the 250-per-page page after `bottom, top`: navbar,
toolbar, pager, and nothing between them.

### Why

`placePlateHits` ends each anchor with

```ts
const at = lc.extra.length ? lc.extra[lc.extra.length - 1] : lc.check
this.hits.insertBefore(a, at.nextSibling)
```

`lc.check` was assigned near the END of `mount`, but
`this.renderer.createCard(...)` was called at the TOP of it with
`placePlateHits` as the plate-hits callback. `CardHandle`'s constructor calls
`r.requestPlate(this)`, and a plate already in the renderer's cache is handed
back SYNCHRONOUSLY, so on a RE-mount the callback ran before `lc.check`
existed. The throw escaped `virtualize`, so every card that scroll would have
mounted was skipped. On a card's FIRST mount the plate is baked a few frames
later, which is why five cold loads, five navigate-away-and-back rounds, four
switch flips and every measurement in the previous fix lane's log were clean.
The plate cache dies with the renderer, which is why leaving the route and
coming back repaired it.

### The fix

The three hit elements are built and appended BEFORE `renderer.createCard` is
called, so a re-mount is the same code path as a first mount. The two
alternatives the review listed were rejected in the code comment: deferring
the callback would hide the throw, and tolerating a null anchor would leave a
re-mounted card's sub-anchors in the wrong tab position. The listeners that
used to close over the local `handle` now read `lc.handle`, which is assigned
one line after the element append.

### Proved

Ten bottom-then-top cycles at both page sizes, 700 ms apart, this lane's build
through its own dev plugin. `bottomLive / topLive / topHits / topChecks /
topSubs / errors` after every cycle:

| page size | cycles 1 to 10 | uncaught errors |
|---|---|---|
| `perPage=40` | 20 / 20 / 20 / 20 / 32 every cycle | **0** |
| `perPage=250` | 20 / 20 / 20 / 20 / 32 every cycle | **0** |

20 is the visible count at 1440: five columns of the 500px-buffered viewport.
The five original reproduction sequences, re-run on the fixed build:

| route, width | sequence | live at each step | uncaught errors |
|---|---|---|---|
| `/performers?perPage=40`, 1440 | 500, 0, 900, 400, 0 | 25, 20, 30, 25, 20 | **0** |
| `/performers?perPage=250`, 1440 | 900, 300, 1500, 700, 2100 | 30, 20, 25, 25, 30 | **0** |
| `/tags/52/performers`, 1440 | bottom, top, 600, 1400, 0 | 20, 20, 20, 30, 20 | **0** |
| `/performers?perPage=40`, 390 | 500, 0, 900, 400, 0 | 14, 12, 16, 14, 12 | **0** |
| `/studios/315/performers`, 1440 | bottom, top, 600, 1400, 0 | 15, 15, 15, 15, 15 | **0** |

`shots/n1-fixed-250.png` is the 250-per-page page after the same `bottom, top`
that produced the blank one.

---

## 2. N2: a tiered card did not respond to hover, and no card lifted

`grid/src/renderer.ts`: `bakeTierHoverRim`, `bakeHoverGlow`, `CardHandle`'s
`hoverRim` and `hoverGlow` sprites, `setHover`, the new `applyTransform`, and
`tick`'s float branch routed through it.

### What was wrong

`setHover` swapped `this.overlay.texture` between `plainTex('frame')` and
`plainHoverTex()`, and on a tiered card that sprite IS the tier frame, so the
swap was skipped outright. And no card lifted: the front-fixes lane matched
the theme's CAROUSEL card, which is deliberately flat
(`.slick-slider .grid-card:hover { transform: none !important }`), and carried
that to the grid, where `.grid-card:hover { transform: scale3d(1.04, 1.04,
1.04) }` applies.

### What it draws now

- **The tiered rim is its own sprite over the overlay**, never a replacement
  for it, which is what the review asked for. It carries the pair of edges
  03_cards.css writes per tier on `:hover`: the 1px border in the tier's
  bright colour (bronze 0.85, silver 0.95, gold 1, diamond the accent's own
  bright) and the `0 0 0 1px ... inset` ring inside it (bronze 0.35, silver
  0.40, gold 0.50, diamond 0.55). Legendary and Perfect keep their
  transparent border, because their edge is the rotating conic `::after`, and
  change only the inset ring, white at 0.22 and 0.50. The outer halo half of
  the same rule is the glow sprite's alpha boost in `tick`, which was already
  there.
- **The untiered card gains the halo half of its own rule.** `.grid-card:hover`
  is a border colour AND a box-shadow, and only the border was answered, so an
  untiered card grew a rim with no atmosphere. `bakeHoverGlow` is the
  `0 0 0 1px rgba(accent,.14)`, `0 0 40px 6px rgba(accent,.22)` and
  `0 0 90px 18px rgba(accent,.09)` layers into the same GLOW_PAD-padded
  texture the tier halos already use. Lite mode drops it, as it drops every
  other halo.
- **The lift** is `scale3d(1.04)` about the card's centre. It goes through one
  `applyTransform`, because the two floating tiers write `container.scale`
  every frame in `tick` and a scale set in `setHover` would be overwritten on
  the next one. Not gated on reduced motion: the CSS is not either, and it is
  a state change rather than an animation.
- **The hovered card is NOT raised above its neighbours**, because the DOM does
  not raise it either: 03_cards.css's tier z-index hierarchy (20 to 70) is
  static and `:hover` does not touch it, so a hovered untiered card is
  overlapped by the next card in both builds.

### Measured

Real pointer through `Input.dispatchMouseEvent`, 1440 dark,
`/performers?sortby=name&perPage=40`. Rest frame captured from the SAME
document as the hover frame. Untiered card is `1cunningkitten` at x 17.03,
tiered is `Aaliyah Hadid` (Bronze) at x 583.41; both 273.19 x 408.78 at
y 142.14. Windows: left and right rim 12 x 300 straddling the card edge, top
rim 180 x 12 straddling the top edge, whole 293 x 429 around the card, heart
the DOM favourite button's own 50.39 box. Numbers are mean absolute channel
difference between the rest and hover frames.

| window | canvas before | **canvas after** | DOM |
|---|---|---|---|
| **tiered** left rim | 1.96 | **62.45** | 45.27 |
| tiered top rim | 1.66 | **41.27** | 39.55 |
| tiered right rim | 2.05 | **48.09** | 46.40 |
| tiered whole card | 0.78 | **29.62** | 22.59 |
| tiered heart box | 16.04 | **44.29** | 37.29 |
| **untiered** left rim | 1.56 | **13.52** | 12.32 |
| untiered top rim | 1.53 | **19.82** | 50.66 |
| untiered right rim | 1.00 | **11.11** | 13.05 |
| untiered whole card | 5.11 | **17.64** | 15.46 |
| untiered heart box | 102.93 | **93.99** | 91.40 |

The tiered card went from "nothing happens" to changing slightly more than
the DOM's card does in every window. The 1.96 and 1.66 it started from are
not zero because a Bronze card breathes: that is the floor a two-frame
comparison can reach on this surface, and it is what "no hover response"
measured as.

The one window still short is the untiered TOP rim, 19.82 against 50.66. That
strip is where the DOM's name banner sits, and the DOM's banner carries a
broad white bloom the canvas's does not: it is N4, measured there as p90
luminance 78.4 against 138.4, and it is closed below. Re-measured after N4:
see item 4.

`shots/cmp-unt-hover.png` is canvas rest, canvas hover, DOM rest, DOM hover on
the untiered card. `shots/cmp-tier-hover.png` is the tiered card hovered:
before, after, DOM.

### The tilt is not ported, and here is what it would cost

6.1 allows "tilt if enabled" and `refract-performer-card-hover` is on, so the
DOM card carries a per-mousemove `matrix3d` with a perspective rotation; that
is where the last 1.7px of its hovered width (285.84 against `scale3d(1.04)`'s
284.12) comes from. Pixi 8's scene graph is 2D: `Container` has no 3D
rotation and no perspective. Reproducing it means the card stops being a
stack of sprites and becomes a mesh with four vertices rewritten on every
pointer move, plus a projection matrix per hovered card, and every child
sprite (thumbnail, plate, overlay, ribbon, heart, check) has to be drawn into
one render texture first so there is a single quad to distort. That is a
per-frame vertex upload and an extra full-card render target on the hovered
card, which is not "costs nothing per frame", so it is not done. The lift and
the rim are.

---

## 3. N3: the tier halo above the first row was cut square at 24px

`grid/src/grid.ts`, `CANVAS_BLEED` and the new `CANVAS_BLEED_Y`.

Every tier halo is baked into a texture padded by `GLOW_PAD`, which is 120,
so 120px is exactly how far past a card any of them can reach and there is
nothing beyond it to show. The surface was 24px bigger than the grid box, so
the outer two thirds of that were cut off by the canvas's own edge, square,
on the first row of every page.

Both bleeds are now `GLOW_PAD`. They are two constants because they cost
differently:

- **X grows the canvas.** The surface is `boxW + 2X` wide and every pixel of
  it is drawn every frame. At 1440 that is 1464 to 1686, 15 percent more
  fill.
- **Y costs nothing.** The canvas is the viewport's height either way; Y only
  widens the clamp on the transform that positions it, so at rest the surface
  sits 120px above the grid's top instead of 24 and at the end of the list it
  may run 120px past the last row. Its bottom cannot fall short of the
  viewport, because that clamp only engages while the grid's top is more than
  Y below the viewport's top, and then the surface still reaches
  `gridTop - Y + viewportHeight`.

### Measured

`/studios/315/performers` at 1440 dark. Abella Danger is Legendary and is the
first card, top edge at y 482.89. Mean luminance of the 267px strip directly
above her card, which is her card's own width and excludes the columns beside
it.

| y (px above the card) | canvas before | **canvas after** | DOM |
|---|---|---|---|
| 402 (81) | 15.04 | 15.14 | 21.99 |
| 418 (65) | 15.44 | 15.86 | 27.49 |
| 434 (49) | 13.94 | **15.24** | 34.91 |
| 442 (41) | 13.86 | **15.98** | 41.86 |
| 450 (33) | 19.82 | **18.35** | 52.15 |
| 458 (25) | **57.86** | **24.15** | 69.18 |
| 466 (17) | 155.78 | 123.38 | 124.63 |

The 57.86 at 25px above the card, against 18 and 20 in the two rows above it,
IS the clipping: the canvas's top edge cut the halo mid-gradient and left a
bright band with page background immediately above it. That band is gone and
the ground now rises smoothly from 41px up, which is what the DOM's does.
`shots/cmp-topbleed.png` is before, after, DOM.

The canvas ground is still lower than the DOM's at every height, 15.98
against 41.86 at 41px. That is not the clip: it is the amplitude of the baked
halo itself, and it is N4, measured and fixed in item 4 below.

Checked at every width with the wider canvas: `documentElement.scrollWidth`
equals `innerWidth` at 1440, 968, 807, 600 and 390, so nothing overflows
horizontally. The wrap reads 1686 wide at 1440 and 606 at 390, the canvas top
clamp reads -120 where the page has room above the grid and the page's own
offset where it does not (-79.59 at 390, where the grid starts 79.59px down
the document). Ten bottom-then-top cycles at 250 per page: live 20 every
cycle, 0 uncaught errors. Document nodes 634 at 1440 with 40 cards.
