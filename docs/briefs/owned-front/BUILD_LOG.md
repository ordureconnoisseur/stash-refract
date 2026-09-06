# owned-front build log

The home page's recommendation carousels drawn on one WebGL canvas per row,
mounted through Stash's own `FrontPage` and `FilteredRecommendationRow` patch
points.

Branch `owned-front`, worktree `C:\Users\ethork\Projects\stash-refract-front`,
based on `entity-pages` at 5362ca6.

This is the page CLAUDE.md's OPEN ISSUE is about: 270 cards, choppy scroll in
playing-card mode, cost measured in 2026-06 as style recalculation rather than
paint.

## Phase 0: the map, and where the page can actually be owned

### How the rows get their data

`FrontPage` reads `ui.frontPageContent` off the configuration and renders one
`Control` per entry. `Control` is where the work is:

- a **SavedFilter** entry runs `useFindSavedFilter(id)`, then builds a
  `ListFilterModel` and calls `configureFromSavedFilter`, which walks the saved
  `object_filter` and calls `setFromSavedCriterion` on a criterion object per
  key;
- a **CustomFilter** entry builds a `ListFilterModel` from a mode, a sort field
  and a direction, 25 per page.

Either way the finished model goes to a `<Type>RecommendationRow`, which runs
its OWN filtered query (`useFindScenes(filter)`, `useFindPerformers(filter)`,
and so on: each is `GQL.useFindXQuery` with `filter.makeFindFilter()` and
`filter.makeFilter()`), and hands the results to `FilteredRecommendationRow`
as finished card elements.

### The finding that set the shape

**`Control` and `ListFilterModel` are not on the plugin API.** `PluginApi`
publishes `React`, `GQL`, `StashService`, `NavUtils`, the libraries and the
component registry; `patch.tsx` registers a component in that registry only
through `PatchComponent`, and `Control` is a plain component. `ListFilterModel`
is a class in `src/models/list-filter/filter` with no export path at all.

So an override of `FrontPage` that rendered the rows itself would have to
reimplement `configureFromSavedFilter`, which means reimplementing every
criterion type's saved-JSON-to-GraphQL translation. Rule 4 of the lane template
exists to forbid exactly that, and it would be wrong the first time a criterion
changed shape upstream. **On this instance one of the three home rows is a
saved filter** (`fav`, 40 performers, a `filter_favorites` criterion with a
random sort), so it is the common case rather than a corner.

Checked and rejected on the way:

- Reading `ListFilterModel` off a live instance through a `before` patch and
  using its constructor. It works, but it needs Stash's own page to have
  rendered once first, so the owned page would depend on the page it replaces.
- Duck-typing the model: `useFindScenes` only ever calls `makeFindFilter()`
  and `makeFilter()`, so a plain object satisfies it. It does not satisfy
  `makeQueryParameters()` for the see-all link, and it does not solve the
  saved-filter translation, which is the actual problem.

### The shape

| Patch point | What it owns |
|---|---|
| `FrontPage` | the setting, the `refract-owned-front` body class, the page-level gate and its log line, the page's one query |
| `FilteredRecommendationRow` | one row: the canvas, the layout, the virtualisation, the hit layer, the arrows, the progress bar |

`FilteredRecommendationRow` is handed `{ className, isTouch, filter, heading,
count, loading, url, children }`. `children` is the array of card elements
Stash already built from the query it already ran, so the entities come out of
`child.props.scene` and `child.props.performer`, which are the props Stash
passed. **The card elements are never rendered**, so no hook inside one runs
and none of their DOM is built; that is the whole saving.

Everything else in the row stays Stash's: the heading, the see-all link, the
`count === 0` hide and the unsupported-criterion warning are rendered through
Stash's own `RecommendationRow`, which the theme's own header rules then style
exactly as they do today.

### One canvas per row, not one per page

The brief allowed either. Per row, because `08_misc_mid.css` puts
`content-visibility: auto` on `.recommendation-row`: an offscreen row collapses
to its `contain-intrinsic-size` and re-expands as it scrolls in, so **every row
below it moves, repeatedly, during a scroll.** A page-level canvas would have
to re-read each row's offset every frame to keep its cards on their rows, which
is a forced layout per frame, which is the cost this rebuild exists to remove.
The grid's build log records the same hazard from the other side: a DOM page
that grew from 13,085px to 18,093px during one scroll pass because lazily
loaded images had no intrinsic size.

A canvas inside its row is carried by the row, whatever the row does. Page
scroll costs this page nothing at all: there is no scroll listener, no anchor
cache and no per-frame transform, which is a simpler mechanism than the grid's.
The price is one WebGL context per drawn row, so `MAX_CONTEXTS` is 8 and rows
past it render Stash's own carousel.

### Environment

- Stash v0.31.1 on this box; the patch points need 0.28.1+.
- The live theme build is a shared resource and this lane never deploys
  `refract.js`. The page ships as its own dev plugin,
  `C:\Users\ethork\.stash\plugins\refract-front-dev\`, which loads nothing but
  `refract-front.js`, `refract-front.css` and a one-line seed for the flag.
- The user's live card configuration, read off the body class 2026-09-06:
  `refract-minimal-cards` (Refract scene card), `refract-perf-layout-card`
  (Refract performer card), `refract-flourish-tiers` (Extravagant),
  `refract-rating-system-stars`, `refract-purple`, `refract-pc-hide-score`,
  Ascension installed. Not light, not lite.

### Measuring

`PROBE_LANE=owned-front`, with a private copy of the harness under this
session's scratchpad retargeted from port 9223 to **9231** so it cannot attach
to another lane's browser. Every run carries the write guard as a prescript and
seeds `refract.ownFrontPage` explicitly rather than relying on a default.

**Headless Chrome's `requestAnimationFrame` is not vsync-locked.** With no
display there is no 60Hz cap, so a frames-per-second figure here is "how much
work the frame cost", not "what the screen showed". Both builds are measured
the same way through the same probe, so the RATIO is the finding. The tables
below therefore give frame COSTS in milliseconds rather than a frames-per-second
figure, because a 2.8ms frame on a headless page is not a claim that anything
renders at 357fps.

---

## Phase 1 and 2: the rows, drawn

Commit: 93f6d1f

### What ships

`pages-front/` with its own Vite and TypeScript build: one IIFE bundle
`pages-front/dist/refract-front.js` plus `refract-front.css`, both committed,
`node_modules` gitignored, lockfile committed. pixi.js 8.6.6 is bundled in.
React is never imported: every component is built from
`PluginApi.React.createElement` read off the window after the readiness poll,
with `react` and `react-dom` left in `rollupOptions.external` as a tripwire.

Shared code is imported from `../grid/src`, read-only and unedited: `plate.ts`
(the whole performer plate, the heart and the twinkles), `tiers.ts`,
`flags.ts`, `settings.ts` and `layout.ts`'s `cardHeightFor`. Vite needs one
alias for that, because the grid's own `node_modules` is gitignored and does
not follow a worktree, so `pixi.js` imported from a file over there resolves
nowhere.

Written here, because the home carousel genuinely differs from the grid:

- `frame.ts`. **The carousel's tier treatment is not the grid's.**
  `03_cards.css` takes the outer glow halo OFF slick cards deliberately (the
  HLSL shader recompile spam that commit 847600c fixed) and replaces it with
  `border-color: rgba(var(--tier-color), .75)` plus
  `box-shadow: inset 0 0 0 1px rgba(var(--tier-color-bright), .35)`. Measured
  on a live diamond card in the row: exactly those two, and no glow. So the row
  bakes six small rim textures instead of six 513x649 glow ones. The ribbon
  does survive, at the same 11rem / 1.4rem / -3rem geometry the grid measured.
- `scene-plate.ts`, the Refract scene card's furniture.
- `renderer.ts`, one Pixi application per row with two card kinds and a
  budgeted image pipeline.
- `row.ts`, the carousel itself.

### The scene card, measured

Every number came off the live home page at 1440x1000 with Refract's 14px root,
not out of the CSS.

| | measured |
|---|---|
| card | 320.00 x 191.95, radius 16, `1px rgba(255,255,255,.12)`, `--shadow-md` |
| chin (`.card-section`) | bottom-anchored, 28.69 tall, padding 5.6 / 9.8 / 7, gradient transparent to `rgba(0,0,0,.3)` at 60% to `rgba(0,0,0,.55)` |
| title | 12.88px / 700 Albert Sans, tracking 0.155px, line 16.1, `background-clip: text` at 110deg from white .92 to the accent, one line |
| band (`.stash-performer-circles`) | directly above the chin, 32.98 tall, padding 5.6 / 8.4 / 1.4 |
| avatars | 26px circles from 9.39, pitch 17 (nine pixels of overlap) |
| counts | bottom-aligned in the band, right-aligned to 8.4 in from the card, 7px apart |
| duration pill | 10.08px / 600, `rgba(20,20,24,.4)`, `1px rgba(255,255,255,.14)`, pill radius, 16.7 tall |
| tag-count pill | `rgba(accent,.12)` fill, `1px rgba(accent,.28)`, an 8px accent bloom, an 8.56px mark |
| studio logo | top right at 0.7rem, capped at 40% of the inner width, alpha 0.75 |

The card's aspect is 3/5: 320.00 by 191.953 on every card in the row, which is
`cardW * 3 / 5` to a twentieth of a pixel.

**Resolution, date and description are not drawn, and that is the theme's own
card.** `CARD_ELEMS` marks all three `classicOnly`: the Refract scene card
(`refract-minimal-cards`) does not render them at all, and its
`.scene-specs-overlay` measures 0x0 off-card. The canvas draws the theme's
card, so a row falls back to Stash's own carousel when the Classic scene card
is selected rather than drawing one three elements short.

### The performer card is the grid's, and the grid's numbers hold here

Measured on the live home carousel: `.refract-pc-name-text` 35.98 from the
card's left edge, the stat strip at `x` 8.69 and `w` 262.63 (which is
`STRIP_INSET_X` both sides), its bottom 9.39 above the card's
(`STRIP_BOTTOM`), pill height 36.22 (which is `PILL_H` 42.6 at the ladder's
0.85 step). Every one of `plate.ts`'s constants reproduces the home card, so
the plate is imported rather than re-measured. The card is `20rem` wide, fixed
by `.performer-card { width: 20rem }`, not container-derived.

### The carousel

Stash's `getSlickSliderSettings` is the specification: `variableWidth`,
`swipeToSlide`, 300ms, and `slidesToShow` / `slidesToScroll` stepping 5 / 4 /
3 / 2 / 1 at window widths 1909 / 1542 / 1170 / 801, infinite whenever the card
count exceeds the step. The row reproduces all of it: at 1440 an arrow click
moves three cards, which is 870px at a 290px pitch, and it wraps.

The row wears Stash's `slick-slider` and `slick-list` class names and the
theme's `stash-carousel-bar`, so the arrows, the hidden dots, the 14px vertical
breathing room and the progress bar are the theme's own rules rather than
copies of them. It carries `data-stash-slick="1"` so `initSlickCarousels`
stands down on it. **That marker is the right gate here, not a body-class early
return**: a page with the setting on can still hold Stash's own carousels for
row types this bundle does not draw, and those still want the theme's
enhancements. Verified live: three progress bars on the page, all ours, and
the arrows compute to the theme's 32px circle at `rgba(20,20,24,.72)`.

Wheel (horizontal, or shift plus vertical, accumulating to a 40px threshold,
a plainly vertical scroll left to the page), pointer drag with a 6px slop and a
snap to the nearest card, left and right arrow keys, and the two arrow buttons.
Reduced motion turns every animated move into a jump.

### The theme stands down without a single early return

Rule 6 of the lane template says the theme's injectors for the owned page must
early-return on the body class. Grepped: the only function in `refract.js` that
selects anything inside a recommendation row is `initSlickCarousels`, which
takes `.slick-slider:not([data-stash-slick])` and is already excluded by the
marker the row wears. `initSceneCards`, `initPerformerCards` and
`initCardTilts` all select `.scene-card` / `.performer-card`, of which a canvas
row contains none, so each one no-ops with no work and no query.

A blanket early return on `body.refract-owned-front` would have been WRONG
here, and that is worth recording: a page with the setting on can still hold
Stash's own carousels for row types this bundle does not draw, and those rows
still want the theme's arrows, its progress bar and its wheel handler.

There is a second saving in that: `initSceneCards` fires an aliased
`findScene(id:)` query per visible scene card, to fetch the o-count, the rating,
the performers and the tags its injected badges need. On the owned page it
finds no cards, so it asks for nothing, and the canvas draws all four out of
the props Stash's own `findScenes` already returned.

### What falls back to Stash's own carousel, and why

Every one returns `next()`, and the reason is logged, so a fallback is never
indistinguishable from a broken registration.

| Condition | Level | Why |
|---|---|---|
| setting off | page | default |
| Stash older than 0.28.1 | page | the patch points do not exist |
| another plugin holds `FrontPage` on Stash 0.26 or older | page | a second `instead` threw there; caught |
| no WebGL context | page | probed once at registration |
| `PluginApi` never arrives | page | polled for 20s |
| light mode | page | every colour in the shared plate bakes is the dark palette |
| the owned page is not mounted | row | so a recommendation row elsewhere in Stash is untouched |
| the row is still loading | row | Stash draws its own skeletons; no skeleton language exists yet (DESIGN_SYSTEM section 9) |
| the filter carries an unsupported criterion | row | Stash puts a warning popover in the header and nothing Stash shows may disappear |
| the children are not all scenes or all performers | row | a row type this bundle does not draw |
| Classic performer card | row | the canvas draws the playing card only |
| Classic scene card | row | the canvas draws the Refract chin only |
| more than 8 canvas rows already on the page | row | Chrome drops the oldest WebGL context past about sixteen, silently |

### The bug the harness found and the screen could not

Every row's gate decision is published on `window.__refractFrontGates()`, as
the last RENDERED reason beside the reason the gate gives RIGHT NOW. That pair
is what found this, and it is the reason the read-out is shaped that way rather
than as one value.

`RowSwitch` re-reads its gate on a 400ms poll, because the gate's inputs are
body classes the customiser flips with no React render at all. The poll read
the props through the effect's CLOSURE, which is the props of the FIRST render.
A row's first render happens while Stash's query is still in flight, so those
props carry `loading: true`, and `rowGateReason` short-circuits on that before
it ever looks at a body class. So the poll compared "still loading" with "still
loading" forever, and no customiser change could reach it.

It looked correct from the outside, and that is the point: the RENDER path uses
the current props, so the first paint always drew the right thing. Only a class
flipped mid-session showed it. Measured before the fix, with
`refract-perf-layout-card` taken off and held off for two seconds:

| | rendered | live |
|---|---|---|
| scene row | null | null |
| performer row | null | **classic performer card layout** |
| performer row | null | **classic performer card layout** |

and three canvases still on the page. After the fix (the poll reads a ref to
the current props), the same toggle gives `rendered` and `live` agreeing on
both performer rows and one canvas left, which is the scene row.

### Three things the side-by-side found that the source did not

1. **The duration read one second high.** `Math.round` against Stash's own
   truncation: a 36:30.6 scene showed 36:31 beside a DOM card saying 36:30.
2. **The heart is drawn the wrong way round in the grid.** Stash gives the
   favourite button `hide-not-favorite`, whose rule is `opacity: 0` until the
   card is hovered, and refract's own rules beat the FAVOURITED heart pink and
   run `refractHeartbeat` on it forever. So the correct behaviour is: hidden
   when not favourite, shown and beating when it is. The grid does the
   opposite, which is defensible on a list where the heart is the only
   favourite affordance and is wrong here.
3. **The performer cover was cropped 30% down.** The grid nudges a performer
   thumbnail to 0.3 of its overflow, "cropped toward the top, where faces
   are". Stash's own rule is `object-position: top`, which is 0, and side by
   side the difference is visible: the DOM card shows the top of the frame and
   the canvas card did not.

Nothing in `grid/` was edited for any of these. 1 and 3 are this page's own
code; 2 is reported below as a shared-code question for the overseer.

---

## Phase 3: measured against the theme's page

Both builds, same machine, same page, same probe, same scripted passes.
`refract.ownFrontPage` seeded explicitly on each run, nothing else changed.
Headless Chrome, device pixel ratio 1.

The page: three rows, 25 scenes plus 25 performers plus 40 performers = 90
entities, which slick's infinite mode renders as **270 cards** (each real slide
is cloned twice), and 28,016 document nodes. That is the page CLAUDE.md's OPEN
ISSUE was profiled on, grown from the 19,000 nodes recorded then.

### 1440x1000

| | theme page | owned page | |
|---|---|---|---|
| DOM nodes in the document | 28,016 | **453** | 62x fewer |
| DOM nodes in the recommendations container | 27,664 | **99** | 279x fewer |
| cards rendered | 270 | 24 live sprites, 8 per row | |
| style recalc + layout, x30, idle | 11,027 / 10,360 / 10,265 ms | **117 / 73 / 75 ms** | about 130x cheaper |
| the same pass, mid-scroll | 9,423 ms | **78 ms** | 121x |
| the same pass, after the scroll | 9,936 ms | **78 ms** | 127x |
| JS heap | 57.8 MB | **50.7 MB** | |

**Scripted full-page scroll**, 240 frames down and back over the page's whole
scrollable range (457px at this size, since the home page is barely taller than
the viewport):

| | theme page | owned page |
|---|---|---|
| mean frame | 267.07 ms | **4.20 ms** |
| median frame | 91.7 ms | **2.8 ms** |
| 95th-percentile frame | 111.2 ms | **2.9 ms** |
| worst frame | 32,093 ms | **263.9 ms** |
| frames over 33ms, of 240 | 240 | **2** |
| frames over 50ms, of 240 | 240 | **2** |

**Scripted carousel scroll**, twelve clicks of the row's own next arrow with
twenty frames between them, driven through each build's own machinery:

| performer row | theme page | owned page |
|---|---|---|
| mean frame | 106.27 ms | **4.17 ms** |
| median frame | 88.9 ms | **2.8 ms** |
| 95th-percentile frame | 402.8 ms | **8.3 ms** |
| worst frame | 533.4 ms | **39.3 ms** |
| frames over 33ms, of 240 | 240 | **2** |

| scene row | theme page | owned page |
|---|---|---|
| mean frame | 134.02 ms | **5.89 ms** |
| median frame | 94.4 ms | **2.8 ms** |
| 95th-percentile frame | 438.9 ms | **36.1 ms** |
| worst frame | 497.2 ms | **47.3 ms** |
| frames over 33ms, of 240 | 240 | **14** |

### 390x844

| | theme page | owned page |
|---|---|---|
| DOM nodes in the document | 28,078 | **430** |
| DOM nodes in the recommendations container | 27,726 | **78** |
| style recalc + layout, x30, idle | 11,283 / 11,185 / 11,194 ms | **124 / 76 / 74 ms** |
| the same pass, mid-scroll | 10,835 ms | **87 ms** |
| JS heap | 59.4 MB | **43.8 MB** |
| page scroll, mean frame | 320.87 ms | **4.26 ms** |
| page scroll, median frame | 127.8 ms | **2.8 ms** |
| page scroll, worst frame | 34,215 ms | **272.2 ms** |
| page scroll, frames over 33ms of 240 | 240 | **2** |
| performer carousel, mean frame | 154.73 ms | **3.75 ms** |
| performer carousel, worst frame | 563.9 ms | **30.7 ms** |
| performer carousel, frames over 33ms of 240 | 240 | **0** |
| scene carousel, mean frame | 163.32 ms | **4.68 ms** |
| scene carousel, worst frame | 564.0 ms | **47.3 ms** |
| scene carousel, frames over 33ms of 240 | 240 | **6** |

The owned page scrolls a taller document at this width (1,497px against 1,323)
for the reason the geometry table gives, so its pass covers more ground and is
still the cheaper one by two orders of magnitude.

The recalc probe is the one CLAUDE.md's OPEN ISSUE specifies: set a dummy
custom property on `documentElement` and read `body.offsetHeight`, thirty
times, timed. It is a direct price on one style-recalculation pass over the
document.

**Two things worth saying about the theme baseline.** First, ten seconds for
thirty passes is 340ms a pass, against the 117ms DevTools measured in 2026-06;
the page has grown from 19,000 nodes to 28,016 and this is headless Chrome, so
the absolute is not comparable to that profile, but the shape is the same one.
Second, the grid lane measured 1,798ms for the same probe on a 19,682-node
performer list. This page has 1.4 times the nodes and costs five and a half
times as much, which is the superlinearity the OPEN ISSUE points at: the home
page is where the `:has()` rules and the per-card scaffold meet 270 cards.

### Customiser parity, per row type

The row reads the BODY CLASS for everything except the page's own switch, the
same split the grid records: refract.js owns the storage-to-class mapping with
its defaults, its migrations and the server pull that lands after boot, and a
second reader of one question is how these drift apart (6.1).

| Element | Class | Scene row | Performer row |
|---|---|---|---|
| Playing-card layout | `refract-perf-layout-card` | n/a | **drawn**; absent falls back |
| Refract scene card | `refract-minimal-cards` | **drawn**; absent falls back | n/a |
| Extravagant flourish | `refract-flourish-tiers` | **drawn** (tier rim and ribbon) | **drawn** |
| Minimal flourish | class absent | **drawn**: no tier, accent furniture | **drawn** |
| Rating system | `refract-rating-system-stars` | **drawn**: star badge or decimal pill | **drawn** in the pills |
| Name | `refract-pc-hide-name` | n/a | **honoured** |
| Country | `refract-pc-hide-country` | n/a | **honoured** |
| Country as a flag | `refract-pc-country-flag` | n/a | **drawn**, via the grid's plate |
| Stat pills | `refract-pc-hide-stats` | n/a | **honoured** |
| Tier ribbon | `refract-pc-hide-tier` | n/a | **honoured**: the rim stays, the sash goes |
| Scene title | `refract-sc-hide-title` | **honoured** | n/a |
| Studio logo | `refract-sc-hide-studio` | **honoured** (and its link) | n/a |
| Duration | `refract-sc-hide-duration` | **honoured** | n/a |
| Performer circles | `refract-sc-hide-performers` | **honoured** (and their links) | n/a |
| O count | `refract-sc-hide-ocount` | **honoured** | n/a |
| Tag count | `refract-sc-hide-tagcount` | **honoured** | n/a |
| Rating banner | `refract-sc-hide-rating` | **honoured** | n/a (a performer card draws none) |
| Tier ribbon | `refract-sc-hide-tier` | **honoured** | n/a |
| Favourite heart and twinkles | n/a | n/a | **drawn** |
| Lite mode | `refract-lite` | **honoured** | **honoured** |
| `prefers-reduced-motion` | media query | **honoured** | **honoured** |
| Light mode | `refract-light` | **falls back** | **falls back** |
| Ascension rank badge and score | `refract-has-ascension` | n/a | **NOT DRAWN** |
| Card back and flip tab | `refract-pc-hide-back` | n/a | **NOT DRAWN** |
| Hover preview video and scrubber | n/a | **NOT DRAWN** | n/a |

Measured by toggling each class on the live page and reading the row's own
signature back, with the canvas count beside it so a rebake cannot be confused
with a fallback:

| toggled | signature | canvases |
|---|---|---|
| base | `tR--s-------------` | 3 |
| name hidden | `tR--s-N-----------` | 3 |
| country hidden | `tR--s--C----------` | 3 |
| stat pills hidden | `tR--s---S---------` | 3 |
| performer tier ribbon hidden | `tR--s----T--------` | 3 |
| scene title hidden | `tR--s-----i-------` | 3 |
| studio hidden | `tR--s------u------` | 3 |
| duration hidden | `tR--s-------r-----` | 3 |
| performer circles hidden | `tR--s--------p----` | 3 |
| o count hidden | `tR--s---------o---` | 3 |
| tag count hidden | `tR--s----------g--` | 3 |
| scene rating hidden | `tR--s-----------b-` | 3 |
| scene tier ribbon hidden | `tR--s------------B` | 3 |
| lite | `tRl-s-------------` | 3 |
| Minimal flourish | `-R--s-------------` | 3 |

A settings flip rebakes in place rather than recreating the application: a page
that took a new WebGL context per toggle would walk into Chrome's per-page
limit from the other direction, and the canvas count staying at 3 through
fifteen toggles is the proof it does not.

**The fallback is per ROW, and that is the point of doing it here.** Measured
by taking each card style off and holding it off for three seconds:

| | scene row | performer row | performer row |
|---|---|---|---|
| base | canvas | canvas | canvas |
| Classic performer card | canvas | **Stash's 75 cards** | **Stash's 120 cards** |
| Classic scene card | **Stash's 75 cards** | canvas | canvas |
| back to base | canvas | canvas | canvas |

with the gate read-out naming the reason on exactly the rows that took it. An
unsupported card style costs one kind of row, not the page.

**One class cannot be tested by toggling it from a probe.**
`refract-pc-country-flag` is re-applied by refract.js from its own stored
preference within a second, so a probe that flips the class watches refract put
it back; measured, the class was gone again two seconds later. The mode is
drawn (it is the grid's plate, unchanged), but the evidence for it has to come
from the real setting rather than from a class toggle.

### Geometry, at the five widths

Every row measured against the theme's own, dark mode, no horizontal overflow
at any width in either build.

| width | row | theme | owned | delta |
|---|---|---|---|---|
| 1440 | scene | 276.67 | 282.80 | +6.13 |
| 1440 | performer | 509.80 | 509.80 | **0.00** |
| 968 | scene | 276.67 | 282.80 | +6.13 |
| 968 | performer | 509.80 | 509.80 | **0.00** |
| 807 | scene | 276.67 | 282.80 | +6.13 |
| 807 | performer | 509.80 | 509.80 | **0.00** |
| 600 | scene | 257.06 | 263.19 | +6.13 |
| 600 | performer | 490.19 | 490.19 | **0.00** |
| 390 | scene | 257.06 | 263.19 | +6.13 |
| 390 | performer | 406.19 | 490.19 | +84.00 |

Cards, at 1440: scene 320.00 x 191.95 against 320.00 x 192.00; performer
280.00 x 420.41 against 280.00 x 419.00. Both within the 2px gate. The card
sizes are identical at 968, 807 and 600 in both builds, because both are fixed
in CSS rather than derived from the container.

The arrow step follows Stash's own responsive table in both builds: 3 cards at
1440, 2 at 968 and 807, 1 at 600 and 390.

**The 390 performer row is the one geometry the theme wins**, and there is no
authored number to match. Stash's `.performer-card` is `width: 20rem` with
`width: 100%` below 576px; inside slick's `variableWidth` slide, which is
shrink-to-fit, that `100%` resolves to the card's max-content width, and on
this instance it lands on 224.00. The scene card does not do this because the
FrontPage stylesheet pins `.recommendation-row .card.zoom-1 { width: 320px }`,
which outranks the media rule, so it stays 320 at every width in both builds.
The canvas row keeps the authored 20rem, which makes each performer row 84px
taller at phone width and shows a smaller slice of the next card. Reported
rather than reproduced: 224 is what slick's measurement happened to produce,
not a width anyone chose, and reproducing it would be reproducing an accident.

### Reduced motion

Forced through `matchMedia`, which is the only thing the bundle reads. The card
signature carries `m`, the favourite vignette and the heartbeat are not built
at all, and an arrow click JUMPS: measured two frames after the click, the row
offset is already 870, its full destination, instead of easing there over
300ms.

### Route enter to first cards

Six navigations away to `/scenes` and back, timed from the moment the
navigation is asked for. "Laid out" is the first card box existing; "painted"
is the first card with its picture, which for the DOM is an `img` with
`naturalWidth > 0` and for the canvas is the first thumbnail that reached a
sprite.

Two things about the method, both learned the expensive way, because either
one on its own produces a confident wrong number:

- **Not the navbar brand.** Refract's home orb does a full document
  navigation, which tears down the CDP target the probe is evaluating in:
  every run returned `Inspected target navigated or closed` rather than a
  number. `history.back()` is a router navigation, which is the thing being
  measured anyway.
- **Time from the click, not from the question.** The first working version
  timed the card wait from its own start rather than from the navigation, and
  reported 0.0ms six times in BOTH builds. That is a real measurement of the
  wrong interval.

| ms | theme laid out | theme painted | owned laid out | owned painted |
|---|---|---|---|---|
| run 1 | 342.8 | 343.0 | 366.0 | 366.1 |
| run 2 | 277.4 | 277.5 | 290.7 | 456.8 |
| run 3 | 244.3 | 244.4 | 313.3 | 313.4 |
| run 4 | 302.3 | 302.5 | 297.9 | 298.0 |
| run 5 | 283.5 | 283.7 | 290.2 | 290.3 |
| run 6 | 358.4 | 358.5 | 264.5 | 264.6 |
| mean | **301.4** | **301.6** | 303.8 | 331.5 |
| median | 302.3 | 302.5 | **297.9** | 313.4 |

**This is the one metric the theme wins, and it wins it narrowly.** To the
first card box the two are level: 2.4ms apart on the mean, and the owned page
is 4.4ms AHEAD on the median. To the first picture the owned page is 30ms
behind on the mean and 11ms on the median, and the mean is carried by a single
456.8ms run against its own 290.7ms layout, which is one thumbnail bake landing
late rather than a slower page.

The grid lane reported about 90ms of mean behind on the same measurement and
named two causes: the first mount pays WebGL context creation plus the whole
static bake set, and a relayout rebakes unconditionally. Both are smaller here.
The static set is one shadow, one base, one rim, one selection rim, two hearts,
six twinkles and six tier rims per row, and the tier rims are 280x419 textures
rather than the grid's six 513x649 glows, because the home carousel has no glow
to bake. Per the brief this is reported and NOT tuned.

### Element inventory

Against Stash's own front page and against the theme's:

| Element | Stash | theme | owned |
|---|---|---|---|
| row heading | yes | yes, uppercase eyebrow | **same node, Stash's `RecommendationRow`** |
| see-all link | "View all" text | round chevron button | **same node** |
| empty row hidden | yes | yes | **same, Stash's own** |
| unsupported-criterion warning | yes | yes | **falls back to Stash's row** |
| loading skeletons | yes | yes | **falls back to Stash's row** |
| slick dots | yes | hidden by the theme | not drawn, matching the theme |
| progress bar | no | yes | **drawn** |
| prev / next arrows | yes | restyled | **drawn, the theme's own CSS** |
| drag to scrub | yes | yes | **drawn** |
| wheel to scroll | no | yes (refract.js) | **drawn** |
| infinite wrap | yes | yes | **drawn** |
| customise button | yes | yes | **unchanged, Stash's own** |
| scene cover, title, studio, duration, tag count, performer circles | yes | yes | **drawn** |
| scene o-count pill | yes | yes | **drawn** |
| scene rating banner | yes | yes | **drawn** (untestable here: no rated scene in these rows) |
| scene date, description, resolution | yes | Classic card only | falls back on the Classic card |
| scene hover preview video and scrubber | yes | yes | **NOT drawn** |
| performer hover popup on a scene card | no | yes | **NOT drawn**; the names are on the links |
| performer name, gender glyph, country, stat pills, tier ribbon, heart, twinkles | yes | yes | **drawn** |
| performer flip tab and card back | no | yes | **NOT drawn** |
| Ascension rank badge and score | no | yes | **NOT drawn** |

The not-drawn items are logged to the console on every mount, the same way the
grid logs its own. Screenshots are in `shots/`:
`scene-card-theme-vs-owned.png` and `performer-card-theme-vs-owned.png` put one
card of each kind side by side at 2x and 1.3x, theme on the left;
`page-theme-vs-owned.png` is the whole page at both settings.

### The verdict

On the measurement this page's OPEN ISSUE is about, style recalculation across
a 270-card home page, the canvas build is 100 to 130 times cheaper, and it
turns a scripted scroll whose frames cost 267ms each, and carousel passes at
106 and 134ms a frame, into passes whose frames cost 4 to 6ms. It is level on route enter to the first card box and
about 30ms behind to the first picture. Two rows of geometry differ from the
theme's, both explained above and neither by a number anyone chose.

---

## Phase 4: what is left

1. **The performer row at phone width.** 490.19 against the theme's 406.19,
   because Stash's `width: 100%` below 576px resolves to 224px inside slick's
   shrink-to-fit slide and there is no authored number to match. Worth a
   mobile pass with an eye on the page rather than on parity: the right answer
   is probably neither 224 nor 280.
2. **The scene row is 6.1px taller than the theme's.** The strip is the card
   plus its own 5px margins inside the theme's 14px breathing room, which
   lands the performer row on 509.8px against the theme's 509.8px exactly and
   the scene row on 282.8 against 276.67. slick's own track height for the
   scene row is SIX PIXELS SHORTER than the card plus its margins: the DOM card
   is 191.95 tall with `margin: 5px` and slick's list gives its slide 195.88.
   That is slick clipping its own slides rather than a height anyone chose, so
   it is reported rather than reproduced.
3. **The scene card hover preview video.** The theme plays the preview on
   hover with a scrubber strip. Video textures in Pixi are real but solved
   territory; this is the largest remaining gap and the clearest reason the
   setting stays opt-in.
4. **The performer hover popup on a scene card.** refract injects it; the
   canvas puts each performer's name on the link's `title` and `aria-label`
   instead.
5. **The card back and its flip tab**, as on the grid.
6. **Ascension's rank badge and Ascended score**, as on the grid, and for the
   same reason recorded there.
7. **Light mode and the two Classic card styles**, which fall back.
8. **The switch is committed but not live.** `refract.js` is a shared deploy
   resource and this lane never took it, so the Suggestion Box switch exists on
   this branch and has not been deployed. Everything measured here was driven
   by seeding `refract.ownFrontPage` directly, which is exactly what the switch
   does.
9. **Release packaging.** The bundle ships as its own dev plugin,
   `refract-front-dev`. At release `refract-front.js` and `refract-front.css`
   move into `refract.yml`'s manifest and the dev plugin goes.

## For the overseer

- **The grid draws the favourite heart the wrong way round, on both pages.**
  `grid/src/renderer.ts` has `heart.visible = !this.fav || this.hovered`.
  Stash's own `hide-not-favorite` rule is `opacity: 0` on the NOT-favourite
  heart, and `03_cards.css` beats the favourited one pink and runs
  `refractHeartbeat` on it forever, so the DOM shows nothing at rest on an
  unfavourited card and a beating pink heart on a favourited one. This page
  draws it that way; the grid's is a shared-code change and this lane does not
  edit `grid/`.
- **`grid/src/plate.ts` writes "0" where the DOM card writes "-".** Measured on
  the live card: a performer with no scenes renders `.stash-perf-scenes
  .stash-perf-empty` with the text "Scenes-". The plate's `pillsFor` gives
  `String(p.scene_count ?? 0)`, so the canvas says "SCENES 0" where the DOM
  says "SCENES -". Same file, same call.
- **The grid crops a performer thumbnail 30% down.** Stash's rule is
  `object-position: top`. This page uses 0; the grid's 0.3 is worth a look on
  its own page.
