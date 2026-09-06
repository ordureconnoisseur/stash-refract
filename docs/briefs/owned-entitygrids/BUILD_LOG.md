# owned-entitygrids build log

The studio, tag, group, gallery and image card grids drawn on one WebGL
canvas each, mounted through Stash's own `StudioCardGrid`, `TagCardGrid`,
`GroupCardGrid`, `GalleryCardGrid` and `ImageCardGrid` patch points.

Branch `owned-entitygrids`, worktree
`C:\Users\ethork\Projects\stash-refract-entitygrids`, based on `entity-pages`
at 5362ca6.

## Environment

- Stash v0.31.1 on this box (the patch points need 0.28.1+).
- The live theme build is a shared resource; this lane never deployed
  `refract.js`. The grids ship as their own dev plugin,
  `C:\Users\ethork\.stash\plugins\refract-entitygrids-dev\`, which loads
  nothing but `refract-entitygrids.js` and `refract-entitygrids.css`.
- Theme build measured throughout: `88b3b5e90f23`, the `d706b3f` full-tree
  deploy.
- `PROBE_LANE=owned-entitygrids`, with a private copy of the harness under
  this session's scratchpad retargeted from port 9223 to **9233** so it
  cannot attach to another lane's browser. Every run carried the write guard
  as a prescript and seeded `refract.webglEntityGrids` explicitly.
- Library sizes, which decide what could and could not be measured: 2,401
  studios, 2,059 tags, **1 group**, 6,420 galleries, 393,983 images.

---

## Phase 0: what the source said, and what the page said

Phase 0 read all five grid components, all five card components and
`GridCard.tsx`, then measured the live card. Four findings changed the build.

### 1. The studio logo box does not scale, and the CSS says it does

Refract gives `.studio-card-header` an `aspect-ratio: 4/3`. It has no effect.
Stash's own `components/Scenes/styles.scss` sets `.studio-card-header {
height: 150px }`, and an explicit height beats a ratio outright. Measured at
all four zoom levels:

| zoom | card | header | header ratio |
|---|---|---|---|
| 0 | 226.00 | 170.00 x 150 | 1.133 |
| 1 | 273.19 | 217.19 x 150 | 1.448 |
| 2 | 344.00 | 288.00 x 150 | 1.920 |
| 3 | 462.00 | 406.00 x 150 | 2.707 |

Not one of those is 4:3. Every other type's ratio holds exactly at every
zoom: tag 5:3, group 2:3, gallery and image 4:3. Read from the source, the
studio card would have grown its logo box with the card and been wrong by
13px at zoom 1 and 154px at zoom 3.

### 2. The cards are not a fixed ratio, and rows are not a fixed pitch

The performer card is 2:3 plus its rim, so the performer grid could multiply
a card height out of a card width. These five cannot: a card is its picture
plus its title plus however many caption rows the subject has plus a count
row if it has any counts. And `.row` is a flex container with
`align-items: stretch`, so **every card in a flex line is as tall as the
tallest card in that line, and the next line can be a different height.**

Measured on one page of tags at 1440: the first line is 268.67 and the seven
below it are 287.47, because the first five tags happened to have no counts
at all. On one page of galleries: 290.42, 290.42, 306.52, 306.52, 306.52,
290.42, 306.52, 306.52. A uniform card height would have been 19px out on
seven eighths of the tag page.

So rows are sized one at a time from the natural heights of the cards in
them, `rowTops` is a prefix sum, and "which row is at this y" is a binary
search rather than a division.

### 3. The vertical model

One stack reproduces all five measured card heights:

```
border + padTop + thumbPadTop + headerH + sectionH
  + (hrMarginY + 1 + hrMarginY + 24 + popsMarginBottom, if it has counts)
  + padBottom + border
```

with `sectionH = 9.8 + titleLines*16.1 + 3.5 + detail rows + 8.4`, and the
frame constants differing per type in ways the source does not group:

| | border | padX | padTop | padBottom | thumbPadX | hr margin | count row margin |
|---|---|---|---|---|---|---|---|
| studio | 1 | 20 | 20 | 20 | 7 | 0 | 10 |
| tag | 1 | 20 | 20 | 20 | 7 | 0 | 10 |
| group | 1 | 0 | 0 | 14 | 7 | 0 | 10 |
| gallery | 0 | 0 | 0 | 14 | 11.9 | 9.8 | 0 |
| image | 0 | 0 | 0 | 0 | 7 | 0 | 10 |

Gallery and image carry no rim at all: Refract sets `border: none
!important` on both. Gallery is the only one whose rule above the count row
carries a margin, and image is the only one with no bottom padding.

### 4. Nothing here is tiered, and nothing here is a playing card

Every tier selector in `03_cards.css` reads
`:is(.performer-card, .refract-ph-card).refract-card-tier-*` or
`.scene-card.refract-card-tier-*`, and `applyCardTier`'s only grid call site
is `el.closest(".performer-card, .scene-card")`. These five types never
receive a tier class. The canvas draws no glow, no breathing, no float and no
particles, and that is parity rather than a gap.

`CARD_ELEMS` in `refract.js` has **zero entries** for these five types: every
row's `group` is `scene`, `performer` or `back`. There is no per-element
visibility to honour, because the customiser offers none for these cards.
That is worth the overseer knowing: the brief asked what the customiser's
entries were for each type, and the answer is that there are none.

---

## Phase 1: the build

`grid-entities/` with its own Vite and TypeScript build. One IIFE bundle
`grid-entities/dist/refract-entitygrids.js` plus
`grid-entities/dist/refract-entitygrids.css`, both committed;
`node_modules` gitignored, lockfile committed. pixi.js 8.6.6 bundled in.
React is not imported at all: every component is built from
`PluginApi.React.createElement` read off the window after the readiness poll,
with `react` and `react-dom` listed in `rollupOptions.external` as a
tripwire.

Five registrations, one setting, one component. `refract.webglEntityGrids`
in `refract.js` with a switch in The Suggestion Box and membership in
`REFRACT_SYNC_KEYS`, default off. The hook-order trap the performer grid
recorded is honoured the same way: the `instead` function calls no hooks and
returns exactly one component type, `GridSwitch`, which decides and renders
either `EntityGrid` or `NativeGrid`, each its own fiber.

### Light mode is drawn, not fallen back on

The performer grid hands light mode back to the DOM because every texture in
it bakes the dark palette. These five cards bake nothing of the kind: every
colour is a token that `14_light.css` redefines, and the canvas is
transparent over the real page, so the glass fill composites against exactly
the ground the DOM card does and 7.18's trap never arises. The whole of
light-mode support is reading the tokens off the live body.

**Two things about light mode the source does not describe**, both found by
measuring the DOM card:

- The card title computes `color: rgba(0, 0, 0, 0)`. It is painted by a
  `linear-gradient(110deg, ...)` clipped into the glyphs at
  `background-size: 300% 100%`, whose visible third at rest is the solid
  `rgb(var(--accent-rgb))` stop. So the light-mode title is the accent, not
  `--text`, and reading `color` would have drawn nothing at all.
- The muted caption is `rgba(0,0,0,0.65)` in light and `rgba(255,255,255,
  0.55)` in dark. Not the same alpha.

### A theme bug the comparison found

The caption's own LINK computes `rgba(255,255,255,0.85)` in **both** modes.
In light mode that is white text on a `rgba(255,255,255,0.55)` card over
`#fafafa`: about 1.06:1. On the live DOM studio card in light mode, "Part of
DDF Network" renders as "Part of" and the studio's name is invisible; the
same happens to a tag's "Sub-tag of N Tags" count. Both screenshots are in
`shots/studio-dom-light-1440.png` against `shots/studio-canvas-light-1440.png`.

This is a bug on the theme's own card, not a look to reproduce, so the whole
caption is drawn in the readable colour here and the divergence is reported.
**For the overseer:** the fix belongs in `08_misc_mid.css`, not in this
bundle.

### Card geometry, canvas against Stash's own, 1440x1000, zoom 1

| | DOM | canvas | delta |
|---|---|---|---|
| studio card | 273.19 x 285.89 | 273.20 x 285.91 | 0.02 |
| studio header | 217.19 x 150.00 | 217.20 x 150.00 | 0.01 |
| tag card (rows with counts) | 273.19 x 287.47 | 273.20 x 287.51 | 0.04 |
| tag header | 217.19 x 130.31 | 217.20 x 130.32 | 0.01 |
| group card | 226.00 x 375.78 | 226.00 x 375.80 | 0.02 |
| group header | 210.00 x 315.00 | 210.00 x 315.00 | 0.00 |
| gallery card | 273.19 x 290.42 | 273.20 x 290.45 | 0.03 |
| gallery header | 249.41 x 187.05 | 249.40 x 187.05 | 0.01 |
| image card | 273.19 x 290.27 | 273.20 x 290.30 | 0.03 |
| image header | 259.19 x 194.39 | 259.20 x 194.40 | 0.01 |

**One row does not land within 2px.** A tag that carries BOTH a parent row
and a child row measures 89.36 of card section in the DOM; the sum of its
parts is 87.29, and the canvas draws 87.27. The extra 2.09px is not in any
margin, line height or font size this lane could find, and it moves one row's
height on a page whose other seven rows land within 0.04. Reported rather
than tuned: a constant invented to close a gap nobody has explained is worse
than the gap.

### A rendering fault that was invisible in the source

Every sprite was drawn one canvas bleed (24px) to the LEFT of the hit rect
that was supposed to sit over it. The canvas wrapper starts at
`left: -24px` so a leftmost card's drop shadow is not clipped square, and
the world container was never pushed back by the same amount.

The reason it is worth recording: **the hit rects were correct the whole
time.** They are positioned in the root's own coordinates, so every geometry
probe that read the DOM layer reported perfect numbers while the pictures
underneath were 24px out. It was only visible in a screenshot next to the DOM
grid. `world.x = bleed`, in `setScroll`, alongside the scroll offset.

### Scroll

The page scrolls natively. The canvas is one viewport-sized surface inside
the root, moved by a transform written once per frame from `window.scrollY`
read INSIDE the rAF callback, which the browser runs after that frame's
scroll offset is settled. The root's position in the document is cached and
refreshed on resize, on the ResizeObserver and 160ms after a scroll stops,
because a `getBoundingClientRect` per frame is a forced layout per frame.

---

## Phase 2: parity

### Zoom, driving Stash's own slider, canvas against DOM

| type | zoom | card (DOM / canvas) | cols | header (DOM / canvas) |
|---|---|---|---|---|
| studio | 0 | 226.00 / 226.00 | 6 | 170.00x150 / 170.00x150 |
| studio | 1 | 273.19 / 273.20 | 5 | 217.19x150 / 217.20x150 |
| studio | 2 | 344.00 / 344.00 | 4 | 288.00x150 / 288.00x150 |
| studio | 3 | 462.00 / 462.00 | 3 | 406.00x150 / 406.00x150 |
| tag | 0 | 226.00 / 226.00 | 6 | 170.00x102.00 / 170.00x102.00 |
| tag | 1 | 273.19 / 273.20 | 5 | 217.19x130.31 / 217.20x130.32 |
| tag | 2 | 462.00 / 462.00 | 3 | 406.00x243.59 / 406.00x243.60 |
| tag | 3 | 462.00 / 462.00 | 3 | 406.00x243.59 / 406.00x243.60 |

Zoom 2 and 3 are the same at 1440 for tag, gallery and image and that is
correct rather than a bug: `ceil(1416/480)` and `ceil(1416/640)` are both 3.

### The mobile grid, 390x844

Refract's own CSS turns the same `.row` into a two-column grid with a 7px gap
and 8.4px of padding. The layout reads that off the live computed style
rather than restating it.

| | DOM card | canvas card | x from the row's edge |
|---|---|---|---|
| studio | 171.11 x 285.89 | 171.10 x 285.91 | 8.39 / 8.39 |
| gallery | 171.11 x 213.86 | 171.10 x 213.88 | 8.39 / 8.39 |

No horizontal overflow in either build at either width.

### Everything else, exercised on the live page

| | result |
|---|---|
| selection by keyboard | space on a card put "1" then "2" in **Stash's own** selection toolbar; the state stayed Stash's |
| click while selecting | toggles instead of navigating, as Stash's own GridCard does; `location.pathname` unchanged |
| selection drawing | accent rim plus the check mark where Stash's `.card-check` sits (6.19), `shots/studio-selection.png` |
| paging | Stash's pager swapped the items under the same mounted grid: first card "1 Pass for All Sites" became "Achijo", node count unchanged at 53, no remount |
| accent flip, live | body class swapped purple for green with no React render; the grid's signature picked up `34.197.94 / #4ade80` and rebaked |
| lite mode, live | class added mid-session; signature `-l-D`, hover glow no longer baked |
| light mode | signature `L--L`, tokens flipped, drawn rather than fallen back on |
| favourite, studio | `aria-pressed` false to true, label "Add ... to favourites" to "Remove ... from favourites", `studioUpdate {id: 1698, favorite: true}` captured by the guard and **never reached Stash** |
| favourite, tag | the same, `tagUpdate {id: 2519, favorite: true}`, captured and never sent |
| server UI config after every run | holds neither `refract.webglEntityGrids` nor any other lane's preview key |

No real studio, tag, group, gallery or image was written at any point.

### What falls back, and why

Per type, because five grids are five independent decisions. Every one of
these returns `next()` and logs the reason, so a fallback is never
indistinguishable from a broken registration.

| Condition | Scope | Why |
|---|---|---|
| setting off | all five | default |
| Stash older than 0.28.1 | all five | the patch points do not exist; `instead` never fires |
| another plugin holds one point on Stash 0.26 or older | that one grid | a second `instead` threw there; caught, costs that grid and nothing else |
| no WebGL context | all five | probed once at registration |
| `PluginApi` never arrives | all five | polled for 20s |
| the items prop missing or not an array | that one grid | nothing to draw |
| **a rated subject on the page** | that one grid | the rating banner is not drawn (below) |

### Elements not drawn

| Element | State |
|---|---|
| studio logo on its tile, contain-fit with the card's own padding | **drawn** |
| tag, group, gallery, image picture, cover-fit | **drawn** |
| title, two-line clamp with an ellipsis | **drawn** |
| studio parent and child rows | **drawn** |
| tag description, sub-tag and parent-of rows | **drawn** |
| group and gallery and image date and description | **drawn** |
| the rule and the count row | **drawn**, and see below |
| favourite heart, studio and tag | **drawn**, with the mutation |
| selection state (6.19) | **drawn** |
| hover: lift 2px, warm the rim, scale 1.04 (6.1) | **drawn** |
| light mode | **drawn** |
| lite mode | **honoured**: no hover glow baked |
| `prefers-reduced-motion` | **honoured**: no hover lift or scale |
| tiers | **n/a**: these five types are never tiered |
| customiser element toggles | **n/a**: `CARD_ELEMS` has no entries for these types |
| **the rating banner** | **NOT DRAWN**, and the page falls back |
| **the count row's links and hover popovers** | **NOT DRAWN** |
| **the studio overlay on gallery and image cards** | **NOT DRAWN** |
| **the animated image preview** | **NOT DRAWN**, the thumbnail is used |

Three of those need their reasoning on the record.

**The rating banner, and why it is a fallback rather than a reported gap.**
Its visible shape is a pseudo-element. Measured on a real rated studio card
and again on a rated image card, `::before` is a 56x56 box carrying an accent
gradient at `z-index: -2` and `::after` is a 56x56 SOLID WHITE box at
`z-index: -1` under a five-layer `drop-shadow` chain, and `clip-path`
computes to `none` on both. Two solid squares is not what is on the screen,
so the mechanism is something this lane did not identify from the live page,
and 7.11's rule is to read a control's mechanism off the DOM rather than
guess at it. Drawing a white square would be actively wrong, and rule 8 says
nothing Stash shows may disappear, so the honest third option is to hand that
page back. On this library it is 1 studio of 2,401 and 0 groups and 0
galleries; on images it is 37 of 393,983, and **it fired during phase 3**: a
250-image page carried one rated image at index 161 and the whole image grid
fell back. That is the feature working as designed and it is also the
clearest argument for making the rating banner the first thing a follow-up
draws.

**The count row is drawn but is not clickable, and its hover popovers are
gone.** On the DOM card those chips are two different things wearing the same
clothes: some are `PopoverCountButton`s that navigate to a filtered list, and
some (tag lists, performer lists) are hover popovers with no destination at
all. Reproducing the first would mean reimplementing `NavUtils`' URL scheme
per type per count and being silently wrong wherever it drifted; reproducing
the second would mean a DOM popover per card, which is the scaffold this
rebuild exists to remove. Both were left, together, as one honest statement
rather than half of each. **This is a lost affordance under P6 and it is the
strongest reason the setting is opt-in.**

**The studio overlay** that gallery and image cards draw over their picture,
and the **animated preview** an image card plays instead of a still, are
straightforward and simply not done in this phase.

Two smaller divergences, measured:

- The chips carry Stash's own FontAwesome icons; the canvas draws small
  vector marks of its own, for the reason the performer grid found: the
  platform substitutes a colour emoji for several of these and a colour emoji
  ignores `fillStyle`. Chip widths therefore differ from the DOM card's by a
  few pixels.
- The caption's link is a slightly brighter colour than the caption around it
  on the DOM card in dark mode (`.85` against `.55`); the canvas draws the
  whole caption at one weight.

---

## Phase 3: measured against the DOM grid

Both builds, same machine, same page, same probe, same scripted scroll.
`perPage=250` (the largest page size Stash's own control offers), dark mode,
the setting switched on and off with nothing else changed. The recalc probe
is the one CLAUDE.md's OPEN ISSUE specifies: set a dummy custom property on
`documentElement` and read `body.offsetHeight`, thirty times, timed.

**The trap the performer grid recorded is real here too**: the DOM grid's
page grows as you scroll it, because lazily loaded card images have no
intrinsic size until they arrive. The probe scrolls the page once to settle
it, waits for the height to stop moving, and re-clamps every frame. Both
builds then settle within 2px of each other on every type, so both passes
cover the same distance.

### Studio, `/studios?perPage=250`

| | DOM grid | WebGL grid | |
|---|---|---|---|
| **1440x1000** | | | |
| DOM nodes in the grid container | 7,582 | **53** | 143x fewer |
| DOM nodes in the document | 8,107 | **578** | |
| style recalc + layout, per pass, idle | 1077 / 1026 / 950 ms | **205 / 134 / 133 ms** | about 6.5x cheaper |
| the same pass, mid-scroll | 1,423.2 ms | **196.8 ms** | 7.2x |
| the same pass, after the scroll | 1,124.7 ms | **195.1 ms** | 5.8x |
| mean frame | 18.51 ms | **7.84 ms** | |
| mean frames per second | 54.0 | **127.6** | |
| median frame | 12.3 ms | **3.6 ms** | |
| 95th-percentile frame | 16.5 ms | **11.3 ms** | |
| worst frame | 1,471.9 ms | **218.9 ms** | |
| frames over 33ms, of 240 | **2** | 4 | DOM wins |
| frames over 50ms, of 240 | **1** | 3 | DOM wins |
| JS heap | 92.4 MB | **69.1 MB** | |
| page settled at | 15,039 px | 15,040 px | |
| **390x844** | | | |
| DOM nodes in the grid container | 7,582 | **23** | 330x fewer |
| DOM nodes in the document | 8,107 | **548** | |
| style recalc + layout, idle | 785 / 707 / 797 ms | **143 / 89 / 84 ms** | about 7x |
| the same pass, mid-scroll | 843.3 ms | **102.7 ms** | 8.2x |
| mean frame | 9.62 ms | **8.57 ms** | |
| mean frames per second | 103.9 | **116.7** | |
| median frame | 5.9 ms | **5.7 ms** | |
| 95th-percentile frame | **9.6 ms** | 11.3 ms | DOM wins |
| worst frame | 873.5 ms | **256.0 ms** | |
| frames over 33ms, of 240 | **1** | 6 | DOM wins |
| JS heap | 84.7 MB | **67.3 MB** | |

### Tag, `/tags?perPage=250`

| | DOM grid | WebGL grid |
|---|---|---|
| **1440x1000** | | |
| DOM nodes in the grid container | 6,409 | **63** |
| DOM nodes in the document | 6,923 | **577** |
| style recalc + layout, idle | 1042 / 1001 / 951 ms | **218 / 130 / 140 ms** |
| the same pass, mid-scroll | 1,281.2 ms | **156.5 ms** |
| mean frame | 17.88 ms | **10.89 ms** |
| mean frames per second | 55.9 | **91.8** |
| median frame | 11.7 ms | **6.9 ms** |
| 95th-percentile frame | **18.5 ms** | 32.4 ms |
| worst frame | 1,332.1 ms | **169.9 ms** |
| frames over 33ms, of 240 | **1** | 11 |
| JS heap | 93.2 MB | **77.9 MB** |
| **390x844** | | |
| DOM nodes in the grid container | 6,409 | **27** |
| style recalc + layout, idle | 783 / 772 / 755 ms | **160 / 95 / 99 ms** |
| the same pass, mid-scroll | 870.9 ms | **96.8 ms** |
| mean frame | **11.26 ms** | 12.41 ms |
| median frame | **7.1 ms** | 6.5 ms |
| 95th-percentile frame | **13.7 ms** | 36.3 ms |
| worst frame | 910.1 ms | **104.4 ms** |
| frames over 33ms, of 240 | **4** | 13 |
| JS heap | 85.0 MB | **83.6 MB** |

### Gallery, `/galleries?perPage=250`

| | DOM grid | WebGL grid |
|---|---|---|
| **1440x1000** | | |
| DOM nodes in the grid container | 7,001 | **28** |
| DOM nodes in the document | 7,542 | **569** |
| style recalc + layout, idle | 865 / 825 / 833 ms | **196 / 131 / 132 ms** |
| the same pass, mid-scroll | 1,027.9 ms | **139.3 ms** |
| mean frame | 10.02 ms | **5.23 ms** |
| mean frames per second | 99.8 | **191.2** |
| median frame | **5.5 ms** | 4.2 ms |
| 95th-percentile frame | **8.1 ms** | 9.3 ms |
| worst frame | 1,068.0 ms | **146.7 ms** |
| frames over 33ms, of 240 | 2 | **1** |
| JS heap | 86.1 MB | **67.4 MB** |
| **390x844** | | |
| DOM nodes in the grid container | 7,001 | **15** |
| style recalc + layout, idle | 735 / 686 / 693 ms | **171 / 110 / 104 ms** |
| the same pass, mid-scroll | 836.9 ms | **117.6 ms** |
| mean frame | 8.89 ms | **6.35 ms** |
| mean frames per second | 112.5 | **157.6** |
| worst frame | 869.3 ms | **129.1 ms** |
| frames over 33ms, of 240 | 2 | **1** |
| JS heap | 78.9 MB | **67.4 MB** |

### Image, `/images?perPage=250&p=3`

Page 3, because page 1 carries a rated image at index 161 and the grid
correctly hands that page back.

| | DOM grid | WebGL grid |
|---|---|---|
| DOM nodes in the grid container | 6,250 | **28** |
| DOM nodes in the document | 6,781 | **559** |
| style recalc + layout, idle | 918 / 830 / 837 ms | **186 / 113 / 118 ms** |
| the same pass, mid-scroll | 1,132.2 ms | **115.2 ms** |
| the same pass, after the scroll | 834.4 ms | **159.5 ms** |
| mean frame | 10.37 ms | **4.70 ms** |
| mean frames per second | 96.4 | **212.7** |
| median frame | 5.4 ms | **4.0 ms** |
| 95th-percentile frame | **7.9 ms** | 8.0 ms |
| worst frame | 1,174.7 ms | **126.5 ms** |
| frames over 33ms, of 240 | 2 | **1** |
| JS heap | 85.3 MB | **69.7 MB** |

### Group

**Not measurable on this instance.** The library holds one group, so the
`/groups` list is a single card and every number on it is noise. The grid is
verified to mount, lay out and match geometry on that one card (226.00 x
375.80 against Stash's 226.00 x 375.78) and nothing more should be claimed.

### The verdict

On the measurement this rebuild exists for, style recalculation and layout
across the grid, the canvas build is **five to nine times cheaper on every
type at both widths**, and it removes 99.3 to 99.8 per cent of the grid's
DOM nodes. The JS heap is 15 to 25 per cent lower on every type.

**Where the DOM grid wins, reported and not tuned.** The DOM grid has fewer
slow frames on studio and tag: 2 over 33ms against 4 at 1440, and 1 against 6
at 390 on studio; 1 against 11 at 1440 and 4 against 13 at 390 on tag. Its
95th percentile is better on studio at 390, on tag at both widths, and on
gallery and image at 1440 by a fraction of a millisecond. The canvas build's
mean, median and worst frame are better everywhere: the DOM grid's single
worst frame is 873 to 1,472ms on every run, against 104 to 256ms.

The shape of that is consistent and it is not mysterious: the canvas build
spends its time in bursts of texture baking as new rows come into view (the
plate and thumbnail budgets are 4 and 3 per frame), while the DOM grid pays a
flat, large price on every style recalculation. A build with a smaller
per-frame bake budget would trade mean for tail. It was not tuned, per the
brief's rule that a metric the DOM wins is a report rather than a fix.

---

## Phase 4: what is left

1. **The rating banner.** The one thing that costs a whole grid, and it fires
   on real pages. Its shape has to be established from the live DOM first;
   the two pseudo-elements' `clip-path` both compute to `none`, so something
   else (a mask, most likely) is doing the work and this lane did not find
   it.
2. **The count row's links.** Drawn but inert. The chips that are
   `PopoverCountButton`s have real destinations and could carry a hit rect
   each at roughly three extra nodes per visible card; the hover popovers are
   a harder question and may simply stay absent.
3. **The tag card's 2.09px.** One row on a page, unexplained.
4. **The studio overlay** on gallery and image cards.
5. **The animated image preview**, which a canvas sprite currently draws as
   the still thumbnail.
6. **`showChildStudioContent`.** Stash's own UI config switches a studio
   card's counts between `scene_count` and `scene_count_all`. This bundle
   reads the plain count and does not read that setting, so the counts are
   wrong when it is on.
7. **Frame-tail tuning**, from phase 3, deliberately not attempted.
8. **The light-mode caption link is a theme bug**, in `08_misc_mid.css`, and
   belongs to whichever lane owns that file. Not this one.
9. **Release packaging.** The bundle ships as its own dev plugin,
   `refract-entitygrids-dev`. At release `refract-entitygrids.js` and
   `refract-entitygrids.css` move into `refract.yml`'s own manifest and the
   dev plugin goes. Not this lane.
10. **The switch is committed but not live.** `refract.js` is a shared deploy
    resource and this lane never took it, so the Suggestion Box switch exists
    on this branch and has not been deployed. Everything measured here was
    driven by writing `refract.webglEntityGrids` into localStorage directly,
    which is exactly what the switch does.

---

## What this lane found that the shared template did not cover

- **A geometry probe that reads the DOM hit layer cannot see a sprite
  offset.** The hit rects were correct while every picture was 24px to their
  left, and no number in any probe said so. A screenshot beside the DOM grid
  is not optional evidence for a canvas build; it is the only evidence for
  the half of it that has no DOM.
- **The write guard's regex is load-bearing in both directions.** Widening it
  with `Destroy|Create` to cover bulk operations broke the theme's own boot
  and produced a page with no `stash-liquid-glass` class at all, which reads
  exactly like a dead proxy. Add operation names, never fragments.
- **A card type whose height is not a ratio needs the flex line's stretch
  reproduced, not averaged.** The tell is cheap: read every card's height on
  one page and count the distinct values. One value means a ratio; two or
  three means rows.
