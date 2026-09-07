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

---

## 4. N4: the whole card read dimmer, and there were two reasons for it

`grid/src/plate.ts`: `scaleShadows`, `DROP`, `dropShadowChain`, `drawName`,
`bakeHeart`. `grid/src/renderer.ts`: `makeCanvas`, `bakeGlow`.

The review asked for "a windowed measurement that excludes neighbours'
halos". The window used here is a whole page with ONE card on it:
`/performers?q=1cunningkitten` and `/performers?q=abella+danger` each return a
single result, so the card sits alone at x 583.4 with page background on every
side and nothing to wash it. Both builds were measured on the same query.

Two independent causes, both found by measuring the engine rather than
reading the CSS.

### Cause one: a canvas shadow is in DEVICE pixels

Every plate is baked at 2x with the context scaled to match, so
`ctx.shadowBlur = 14`, written to mean a 14px CSS shadow, was drawn as 14
DEVICE pixels, which is 7 of the units the rest of the bake is written in.
Measured in the live page, a 20px square:

| | alpha at 10 logical px out | at 20 |
|---|---|---|
| `shadowBlur = 14` on a scale-1 canvas | 19 | 1 |
| the same on a scale-2 canvas | 1 | 0 |

`shadowOffsetY = 10` came out ten logical pixels at scale 1 and five at scale
2. Neither follows the transform in Chrome. That halved every glow, bloom,
rim and drop on the card at once. `makeCanvas` in both files now redefines
the three shadow properties on the context it returns so they take the units
the rest of the bake is written in; the two places that had hand-compensated
for the opposite belief (`bakeHeart` and its `blur / k`, on a path scale of
about 0.094, which was inflating each radius about elevenfold) drop that
compensation.

### Cause two: a `filter: drop-shadow` is not a `box-shadow`, at the same number

Measured on the same bar, profiled outwards from its edge at 2px intervals:

| source | 2 | 4 | 6 | 8 | 10 | 14 | 20 | 30 |
|---|---|---|---|---|---|---|---|---|
| `box-shadow: 0 0 14px` | 76.3 | 56.6 | 39.8 | 26.2 | 16.0 | 5.1 | 0.9 | 0 |
| canvas `shadowBlur = 14` | 76.3 | 56.6 | 39.8 | 26.2 | 16.0 | 5.1 | 0.9 | 0 |
| `filter: drop-shadow(0 0 14px)` | 61.7 | 54.4 | 47.0 | 40.3 | 33.8 | 22.8 | 11.1 | 2.7 |
| canvas `shadowBlur = 28` | 57.1 | 50.1 | 43.1 | 36.8 | 30.8 | 20.7 | 10.3 | 2.0 |

A box-shadow and a canvas shadow of the same number are the SAME fifteen
numbers, so every box-shadow port in the file was already in the right units.
A drop-shadow of the same number is twice as wide: sweeping the canvas blur
against it gives a mean absolute error of 2.11 at 28, against 10.59 at 14,
3.16 at 24 and 2.79 at 32. The name banner, the gender glyph, the favourite
heart and the stat pill's mark all come from `filter` chains, so those radii
carry a `DROP` factor of 2 and the box-shadow ports do not.

### And the name's four shadows are a CHAIN, not four passes

`.refract-pc-name-text` carries four `drop-shadow()` filters, and each one
filters the OUTPUT of the one before it: the 6px white halo is thrown by the
letters PLUS their 2px white cladding, and the 14px colour gas by all three
together. The bake drew the same text four times with four shadows, so every
halo came off the bare glyphs. `dropShadowChain` composes them the way the
filter composes them, on a band the height of the banner rather than the
whole card. The name and its disambiguation go into one layer, because they
are one span on the DOM card.

### And a box-shadow is the BOX blurred, not its outline blurred

`bakeGlow` cast all six tier halo layers off a 3px STROKE of the card's
rounded rect. A blurred 3px line carries a small fraction of the ink a
blurred solid box does at the same radius, and the wider the blur the worse:
at the 130px layer the peak is about 3/(sqrt(2*pi)*65) of the alpha, roughly
a thirtieth of what the CSS paints. Each layer is now cast off the FILLED
card rect inside a clip that excludes the card, which is both what a CSS
outer box-shadow does and what makes the fill invisible. The compositing went
with it: `lighter` was summing layers the browser stacks source-over, so the
passes now paint widest-first with the default operator, which is the
browser's own order reversed and the same result.

### Measured

**The name band**, box (600, 168, 220, 40) over the isolated untiered card:

| | mean luminance | median |
|---|---|---|
| canvas before | 68.98 | 34.33 |
| canvas, chain only | 72.34 | 34.33 |
| canvas, chain + shadow units | 78.96 | 42.33 |
| **canvas, all three** | **87.92** | **62.67** |
| DOM | 89.79 | 65.00 |

`shots/cmp-nameband.png` is the crop before, after and DOM.

**The whole isolated card**, (583.4, 167.2, 273.2, 408.8):

| | mean luminance | median |
|---|---|---|
| canvas before | 60.09 | 34.33 |
| **canvas after** | **61.53** | **35.00** |
| DOM | 60.09 | 33.00 |

**The tier halo**, the 267px strip directly above the first Legendary card on
`/studios/315/performers`, which is that card's own width:

| y (px above the card) | before | after N3's bleed | **after N4's glow** | DOM |
|---|---|---|---|---|
| 378 (105) | 15.86 | 15.86 | **20.00** | 19.35 |
| 394 (89) | 15.23 | 15.23 | **21.36** | 20.89 |
| 410 (73) | 17.36 | 17.65 | **27.30** | 26.39 |
| 426 (57) | 14.37 | 15.09 | **31.09** | 30.14 |
| 442 (41) | 13.86 | 15.98 | **44.78** | 41.86 |

Within 1 to 3 levels of the DOM's ground at every height out to 41px from the
card, where it was flat page background before. Closer in than that the two
builds' Legendary cards are floating on different phases and the comparison
stops meaning anything.

**Still short: the untiered pill strip**, box (588, 528, 270, 40): canvas
103.58 against the DOM's 115.78, and the pill interiors cannot be compared at
all yet, because the canvas draws the strip at scale 1 where the DOM draws it
at `--pc-badge-scale` 0.85, so the two builds' pill rectangles are different
sizes in different places. That is item 8, and the strip is re-measured there.

`shots/cmp-page-n4.png` is the first two rows of `/performers` at 1440,
canvas over DOM.

Ten bottom-then-top cycles at 250 per page after all of this: live 20 every
cycle, 0 uncaught errors, no horizontal overflow, 628 document nodes.

`pages-front/dist` is rebuilt with it, because the home page bakes its
performer cards through the same `plate.ts`; the home page loads with 0
console errors and its rows and hit layers intact.

---

## 5. N5, N6 and F4's remaining half: three things in the wrong place

### N5. The selection disc sat 8.0px left and 10.8px above the DOM's

`grid/src/renderer.ts` (`CHECK_LEFT`, `CHECK_TOP`), `grid/src/grid.ts`.

03_cards.css puts `.card-check` at `top: 0.5rem; left: 0.5rem`, which is 7
and 7, and the bake drew it there. Those 7s are measured from
`.card-controls`, Stash's own zero-size absolutely positioned wrapper, not
from the card. Read off the live card:

| | x | y |
|---|---|---|
| card | 583.41 | 167.23 |
| `.card-controls` | 591.41 | 178.03 |
| `.card-check`, computed `top`/`left` | 7px | 7px |
| `.card-check` rect | 598.41 | 185.03 |

So the DOM's disc is at the card's (15.00, 17.80) and its centre at (23.75,
26.55); the canvas drew its centre at (15.75, 15.75). The build log the review
quoted recorded "target offset from the card's own corner dx 0.00, dy 0.00,
same as DOM", which was true of the target and not of the thing the user
sees.

The target is centred on the disc, so moving the disc moved the ring with it:

| | canvas before | **canvas after** | DOM |
|---|---|---|---|
| drawn disc centre, card-relative | (15.75, 15.75) | **(23.75, 26.55)** | (23.75, 26.55) |
| check target rect at 1440 | (17.00, 142.14) 31.5 | **(25.00, 152.94) 31.5** | n/a |
| target centre | (32.75, 157.89) | **(40.75, 168.69)** | 40.78, 168.69 |
| focus ring's outer edge, x / y | 13.0 / 138.1 | **23.0 / 150.9** | n/a |
| card's own left / top edge | 17.0 / 142.14 | 17.0 / 142.14 | 17.03 / 142.14 |

The ring reached 4px outside the card's left and top edges and cut the corner
of a 16px-radius card; it is now 6px and 8.8px INSIDE them. A real click at
the new centre (40.75, 168.69) makes Stash's own toolbar read **1**, with
`aria-checked` and `aria-selected` both true.
`shots/cmp-check.png` is the corner before, after and DOM, at 3x.

### N6. Within a card, Tab reached Scenes before Country

`grid/src/plate.ts`, `bakePlate`.

The controller lays one anchor over each reported hit in the order they are
reported, and `bakePlate` reported the strip's hits before the country's,
because the strip's top edge is what the caption's baseline is derived from
and so it has to be measured first. The caption is DRAWN above the strip. The
pill hits are now collected into a local list and appended after the
country's, so the report order is the drawn order.

58 real Tab presses, 1440 dark, `/performers?sortby=name&perPage=40`. Aaliyah
Hadid is the first card with a country:

| Tab | before | **after** |
|---|---|---|
| card 3 | hit | hit |
| | favourite | favourite |
| | check | check |
| | `Scenes with Aaliyah Hadid` | **`Performers from US`** (y 484.75) |
| | `Performers from US` | **`Scenes with Aaliyah Hadid`** (y 505.33) |

Every one of the fourteen grid tabstops walked reports `2px rgb(192, 132,
252) off 2px`, the accent, unchanged.

### F4's remaining half: the favourite hit rect was the glyph's box

`grid/src/grid.ts`, `mount`.

`plate.ts` already records the measurement and `pages-front/src/row.ts`
already places its hit rect from it: the drawn heart is the 48.39px svg
centred 35.99 from the card's right edge and 36.70 down, but the thing you
aim at is `button.favorite-button`, 50.39 square with its right edge 16.39 in
and its top 11.50 down. The grid sized its target to the GLYPH.

| | rect at 1440, card 1 |
|---|---|
| canvas before | 223.44 x 154.60, 48.39 x 48.39 |
| **canvas after** | **223.41, 153.64, 50.38 x 50.38** |
| DOM `button.favorite-button` | 223.44, 153.64, 50.39 x 50.39 |

Within 0.03px on every edge, where it was 1.0px low and 2px small.

Ten bottom-then-top cycles after all three: live 20, 32 sub-links, 0 uncaught
errors.

---

## 6. N7: reduced transparency now has a behaviour, and it is the DOM card's

`grid/src/settings.ts` (`reducedTransparency`, the signature),
`grid/src/renderer.ts` (`bakePlainBase`).

The review found the config signature could not carry the mode at all, so the
canvas could not answer it even in principle: the measured difference between
transparency on and off was 0.06 on the canvas card against 2.43 on the DOM's.

The ruling taken from the brief is that the canvas matches the DOM card's own
reduced-transparency rendering rather than doing nothing. What the DOM card
does is in 01_tokens.css: `--glass-bg` swaps from `rgba(255,255,255,0.06)` to
`rgba(28,28,30,0.95)`, and `.card` and `.grid-card` lose their
`backdrop-filter`. The canvas has no backdrop to filter, so the second half
has nothing to draw and the first half is the whole answer: the untiered
plate stops being a 6 percent white wash over the page and becomes a
near-opaque plate.

`reducedTransparency` is read from `matchMedia` beside `reducedMotion` and
APPENDED to the config signature after a separator, never inserted, so the
nine leading positions three build logs and two reviews quote still read the
same. The 250ms config poll rebakes on a change, the way it does for every
other look.

### Measured

`/performers?q=1cunningkitten`, one card, 1440 dark, `PROBE_MEDIA=transparency`.
The card's own background, the 30 x 120 strip at (820, 290) that carries no
picture:

| | transparency default | **reduced transparency** |
|---|---|---|
| canvas | 34.33 | **28.33** (28, 28, 29) |
| DOM | 29.59 | **28.33** (28, 28, 29) |

Identical to the channel under the mode, which is the comparison the ruling
asks for. Over the whole card the mean absolute difference between the two
modes is 4.62 on the canvas and 1.61 on the DOM, and the canvas's is larger
only because its default-mode plate reads 4.7 levels brighter than the DOM's
in that strip; over the whole card the two builds' defaults are 61.53 and
60.09, so the composite matches and only the isolated background does not.
That 4.7 is left alone deliberately: the plate's opaque stand-in for the page
ground is what makes the composite match, and lowering it would take the
whole-card mean from 61.53 to about 57 against the DOM's 60.09.

The signature under each mode, read off the live grid:

| media | signature |
|---|---|
| none | `t--s-----|t|rating,age,o,scenes|-` |
| transparency | `t--s-----|t|rating,age,o,scenes|r` |
| reduce | `t-ms-----|t|rating,age,o,scenes|-` |
| reduce,transparency | `t-ms-----|t|rating,age,o,scenes|r` |

20 live cards and 0 errors in all four.

---

The three items below came from `docs/briefs/review2-front/REVIEW.md`, relayed
by the overseer because they live in `grid/src/plate.ts`, which this lane owns
this round. Both surfaces bake through that file, so each is measured on the
WebGL performer grid and on the home page's performer row. The home page's
"before" column is the committed `pages-front/dist` at `entity-pages`
cd322d3, deployed into this lane's own front dev plugin and captured, then
replaced by this lane's build.

## 7. Front N2: the stat strip was drawn at scale 1 where the card uses 0.85

`grid/src/plate.ts`, `drawPills` and `drawPill`.

The strip has had the ladder since it was written and it was stepping too
late, because its width model was wrong for any pill that has a mark.
`.stash-perf-stats > * > svg` is `width: calc(1.1rem * var(--pc-badge-scale))`
and the pill is a two-column grid with `column-gap: calc(0.3rem * scale)`, so
a mark costs 1.1rem PLUS 0.3rem of the pill's width. The ladder counted 0.85
of 1.1rem and no gap, which under-measured every marked pill by 6.51px at
scale 1, four of them per strip. The 2px border was also being scaled, where
the CSS's is a flat 2px.

### Measured, the grid, /performers?sortby=name&perPage=40 at 1440

Card 1's Scenes pill, which is the one both builds expose a rect for:

| | rect | badge scale |
|---|---|---|
| canvas before | 216.25, 498.94, **65.25 x 42.59** | 1 |
| **canvas after** | **219.91, 505.33, 61.59 x 36.20** | **0.85** |
| DOM | 219.73, 505.31, 61.80 x 36.22 | 0.85 |

0.21px of width, 0.02 of height, 0.18 of x. Card 3 (Aaliyah Hadid) was
already stepping to 0.85 on both builds and still is.

### Measured, the home page's performer row at 1440

Card 1 (Calista Melissa), the DOM's own four pill rects:

| | pill interiors, median of four | strip band mean |
|---|---|---|
| canvas before | 150.2 | 156.88 |
| **canvas after** | **158.0** | **157.26** |
| DOM | 153.4 | 158.75 |

`shots/cmp-home-strip.png` is the home strip before, after and DOM.

## 8. Front N3: the name's keyline was overpainted, not composed

This is the same defect as item 4's chain and is closed by it; the numbers
belong here.

`.refract-pc-name-text`'s four `drop-shadow()` filters are a chain, and the
bake drew the same text four times with four shadows. The first pass is the
keyline, `drop-shadow(0 1px 2px rgba(0,0,0,0.95))`, and drawing the three
brighter passes off the bare glyphs afterwards painted over it instead of
around it.

### Measured, the darkest pixel in the name's own box

The grid at 1440, the DOM's own `.refract-pc-name-text` rect on three cards:

| card | canvas before | **canvas after** | DOM |
|---|---|---|---|
| Aaliyah Hadid | 19.3 | **64.7** | 64.0 |
| Aaliyah Yasin | 28.7 | **64.0** | 67.0 |
| Abbie Sykes (light picture) | 46.0 | **46.7** | 37.3 |

The home page, card 1 (Calista Melissa), whose thumbnail is light:

| | darkest pixel in the name box | box mean |
|---|---|---|
| canvas before | **26.33** | 189.20 |
| **canvas after** | **48.67** | 188.31 |
| DOM | 48.33 | 190.29 |

0.34 of a level apart on the home card where it was 22 out. Abbie Sykes on
the grid is the one still short, 46.7 against the DOM's 37.3, and it is the
only one of the four where the canvas's keyline is lighter rather than
darker.

## 9. Front N4: the pill marks were approximations of refract.js's glyphs

`grid/src/plate.ts`, `drawIcon` and the new `ICONS` table.

All twelve marks were hand-drawn from a description: a ten-point polygon for
the star, one teardrop for the O count, a slab with a candle for the cake.
They are now the paths refract.js ships, taken from its own constants, in
their own viewBoxes: `STAR_SVG` (576 x 512), `CAKE_SVG` (448 x 512),
`PLAY_SVG` (512 x 512), `O_ICON_SVG` (36 x 36), the four 24-unit solids
(`HEIGHT_SVG`, `HOURGLASS_SVG`, `TAPE_SVG`, `WEIGHT_SVG`), and for images,
galleries, groups and tags the navbar's own stroke glyphs out of
`MOBILE_NAV_ICONS`, which is what `frontStatIcon` sends those four to and why
a card's count marks match the nav. The path is transformed into card
coordinates through a `DOMMatrix` on the `Path2D` rather than by transforming
the context, so the metallic gradient the caller built in card space still
lands where the caller meant it.

Two things came out of measuring them, both from the CSS:

- **The mark is filled `rgba(--badge-color-bright, 1)`**, a flat bright, not
  the metallic gradient the VALUE beside it is clipped from. Filling it with
  the value's gradient made it read a third dimmer than the theme's.
- **The mark carries its own two-layer filter**,
  `drop-shadow(0 0 2px white/.95) drop-shadow(0 0 8px badge/.95)`, and the
  bake drew it with no glow at all. It goes through the same chain the name
  does, on a band the size of the mark's box plus its widest shadow.

And one that came out of measuring the DOM: **an empty pill is not dimmed.**
The bake drew a pill with no value at `globalAlpha` 0.55, on the strength of
a comment in refract.js that says the `stash-perf-empty` class it adds is
dimmed by CSS. No stylesheet in the theme carries a rule for that class, and
the DOM card draws an empty pill's dash and mark at full strength: on card 1,
whose rating and age are both empty, the DOM's star peaks at luminance 244,
the same as its scenes triangle. An old claim is measurable (10.1) and this
one is out of date. The dim is gone. **For the overseer:** either refract.js
is missing a rule it believes it has, or the class should go; this lane
matched what the DOM renders.

### Measured, the grid, ink over luminance 170 in the DOM's own 13.08px mark box

Card 1 of `/performers`, whose strip sits on the flat card background rather
than on a photograph:

| mark | canvas before | **canvas after** | DOM |
|---|---|---|---|
| O count | 6x13, 39% | **9x13, 53%** | 13x13, 77% |
| Scenes | 10x13, 43% | **5x5, 11%** | 5x5, 12% |
| Rating (empty) | 8x8, 20% | **11x11, 51%** | 12x11, 50% |
| Age (empty) | 12x13, 53% | **12x13, 72%** | 11x13, 70% |

### Measured, the home page's performer row

| mark | canvas before | **canvas after** | DOM |
|---|---|---|---|
| Rating | 13x13, 43% | **13x13, 86%** | 13x13, 89% |
| Age | 10x8, 31% | **12x13, 78%** | 11x13, 77% |
| O count | 7x8, 26% | **11x13, 69%** | 13x12, 84% |
| Scenes | 12x8, 22% | **7x8, 27%** | 7x7, 25% |

The O count is the one still short on both surfaces, by about a fifth of the
box; it is the same cluster path in the same box, so what is left is glow
spread rather than shape. `shots/cmp-marks.png` is the four marks on a rated
card, before, after and DOM; `shots/cmp-strip3.png` is the whole strip.

### And the pill's own halo, which had the same fault as the tier glow

While measuring the strip band it became clear the three-layer tube-light
glow was cast off a 2px STROKE of the pill's outline rather than off the
pill, the same error `bakeGlow` had. It is now cast off the filled pill
inside the clip that already excluded it, painted widest first because CSS
stacks a box-shadow list with the first entry on top:

| | pill interiors, median of four | strip band mean | gap between two pills |
|---|---|---|---|
| canvas before | 107.1 | 114.41 | 72.20 |
| **canvas after** | **111.2** | **126.81** | **103.91** |
| DOM | 113.5 | 127.40 | 100.88 |

### Regression after all three

Ten bottom-then-top cycles at 250 per page: live 20, 32 sub-links, 0
uncaught errors. Width sweep at 1440, 968, 807, 600 and 390: `scrollWidth`
equals `innerWidth` at every stop, 626 / 606 / 589 / 570 / 580 document
nodes, 0 errors. The home page loads with 0 console errors on both builds.

## The device-pixel shadow fact, independently

The entity grids lane found the same thing in `grid-entities/plate.ts`
(`docs/briefs/entitygrids-fixes-2/BUILD_LOG.md`) and reported it through the
overseer while this lane was measuring it: Chrome does not apply the canvas
transform to `shadowBlur` or the shadow offsets. Two lanes measured it
independently on two bakes and got the same answer, which is worth recording
because it is a property of the ENGINE rather than of either bundle. This
lane's fix is in `makeCanvas` rather than at each call site, and it carries
the second half the entity lane did not need: a `filter: drop-shadow` is
twice as wide as a `box-shadow` at the same number, so only the drop-shadow
ports take the factor.

---

## What this cost, and what it did not change

| | review's baseline | after |
|---|---|---|
| document nodes, 1440, 40 cards | 634 | **626** |
| canvases / roots | 1 / 1 | 1 / 1 |
| card width / columns at 1440 | 273.19 / 5 | 273.19 / 5 |
| `document.scrollWidth` at 1440, 968, 807, 600, 390 | equals `innerWidth` | equals `innerWidth` |
| canvas surface at 1440 | 1464 x 1000 | **1686 x 1000** |
| `canvasTop` at rest | -24 | **-120** |
| live cards at 1440 after 10 bottom-then-top cycles | **0** | **20** |
| uncaught errors on the same gesture | **4** | **0** |
| config signature | `t--s-----\|t\|rating,age,o,scenes` | `t--s-----\|t\|rating,age,o,scenes\|-` |

Eight fewer nodes, because the hit layer is unchanged in kind and the card
count is the same; the strip's own anchors are the same anchors. The canvas
is 15 percent wider in fill and exactly as tall, which is the whole price of
N3 (the vertical bleed is a clamp on a transform, not more pixels).

The signature gained one field, the reduced-transparency flag, APPENDED after
a separator rather than inserted, so the nine leading positions and the two
fields after them that four build logs and two reviews quote still read the
same.

## Where the two builds still differ

Everything below was measured this round and left, with the number.

- **The O count mark is a fifth short of the DOM's ink**, 53 percent of its
  box against 77 on the grid and 69 against 84 on the home page, on the same
  path in the same box. What is left is glow spread, not shape.
- **The name's keyline on Abbie Sykes** reads 46.7 against the DOM's 37.3,
  the only one of four cards where the canvas's keyline is lighter rather
  than darker.
- **The untiered card's own background** reads 34.33 against the DOM's 29.59
  in a strip with no picture on it, because the plate's opaque stand-in for
  the page ground is what makes the composite match; over the whole card the
  two are 61.53 and 60.09.
- **The tilt** is not ported. Pixi 8 has no 3D transform, so a perspective
  tilt would mean every card became a mesh with per-frame vertex writes and
  a full-card render target, which is not free. Item 2 has the reasoning.
- **F15 is unchanged by design**: Ascension's rank badge and Ascended score
  are still not drawn, and the card back's flip button is still not a
  tabstop.

## For the overseer

1. **`stash-perf-empty` has no CSS rule.** refract.js adds the class and its
   own comment says "CSS dims it"; no stylesheet in the theme carries a rule
   for it, and the DOM card draws an empty pill at full strength. The canvas
   now matches what the DOM renders. Either refract.js is missing a rule it
   believes it has, or the class is vestigial. Item 9.
2. **A canvas shadow is in device pixels and a drop-shadow is twice a
   box-shadow.** Both facts are engine properties, both are now measured
   twice (this lane and the entity grids lane found the first one
   independently), and both apply to every bundle that bakes a card:
   `grid-scenes`, `grid-entities` and `pages-front`'s own scene plate. This
   lane fixed `grid/src` and rebuilt `pages-front/dist`, which bakes through
   it; the other two have their own copies and were only type-checked.
3. **`grid/src/settings.ts` still reads Ascension from a
   `.hon-battle-rank-badge` the WebGL grid does not draw**, which the
   front-fixes lane already raised. Untouched this round.
4. **The two ledger rows this round closes**: the tier halo clipped above the
   first row (N3) is fixed, with the bleed now tied to `GLOW_PAD` so the two
   cannot drift; reduced transparency now has a stated behaviour and a
   signature field (N7). The reduced-motion favourite row is unchanged and
   still wants its ruling.
5. **The hover lift** is now the theme's `scale3d(1.04)` on the grid, against
   the front-fixes lane's decision to stay flat on the CAROUSEL, which is
   correct for that surface and stays. If the ruling is that both should be
   flat, item 2's `HOVER_SCALE` is the one line.

## Isolation, at the end

Four dev plugins were installed and all four are removed:
`refract-gridfix3-dev`, `aa-gridfix3-css-dev`, `refract-gridfix3f-dev` and
`aa-gridfix3f-css-dev`. `C:\Users\ethork\.stash\plugins\refract\` was never
written to: its `grid/dist/refract-grid.js` is still md5
`531b3a9aa9ffd47759b5cff64a98645f` and its `pages-front/dist/refract-front.js`
still `211a0cff20c2295c933c34706024627c`, the values they had before this lane
started. With the dev plugins gone the page loads the theme's own DOM grid
again, 3,575 nodes, 0 errors.

**No writes escaped.** After the last run `{ configuration { ui } }` holds no
`own*Page`, no `webgl*` and no `gridfix3*` key under `refract`, and the user's
own values are intact: `refract.pcPills` is still `rating,age,o,scenes`,
`refract.pcCountryMode` still `name`, `refract.accent` still `purple`,
`refract.liteMode` and `refract.lightMode` still `0`, `refract.flourish` still
`extravagant`. No heart was clicked this round; performers 1691 and 1310, the
two earlier lanes clicked, both still read `favorite: false`.
