# front-back build log

Three small corrections to the owned home page, and then the back of the
performer card on its rows.

Branch `front-back`, worktree `C:\Users\ethork\Projects\stash-refract-frontback`,
based on `entity-pages` at 5ee653c. Bundle: `pages-front/` only. Nothing under
`grid/`, `pages/`, `css/` or `refract.js` was touched.

| what | commit |
|---|---|
| an unset switch reads as on | `3d3f62f` |
| the tag chips are built on the first crossing | `d59611b` |
| the tag badge is named the way the scene grid's is | `ad97461` |
| es2022, so the bundle stops leaking globals | `ad9ce5e` |

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only: every run carried the write guard (`pre-guard.js`), and
  the only operations any run swallowed were stash-tv's own `ConfigurePlugin`
  and refract.js's own settings sync.
- **The theme's deploy directory was never written to by this lane, and it
  MOVED UNDER IT.** The overseer deployed `entity-pages` at f40134e at 09:40,
  between part one and part two, and the fingerprint every run prints says so:
  `9adb44f2c2e2` on every run in part one and `17f0074e7687` on every run in
  part two. That matters because the harness measures what is deployed rather
  than what is in the tree, and the theme's own page is the other half of every
  comparison here. **Every before-and-after pair in this log was taken within
  ONE deploy**, back to back through the same dev plugin: part one's
  determinism and gesture runs at 09:27 to 09:39, its node-count and cost pairs
  at 09:47 to 09:55, and all of part two from 10:17 on.
- **One dev plugin**, `C:\Users\ethork\.stash\plugins\refract-zzz-fback-dev\`,
  carrying only this lane's `pages-front` bundle. The theme ships this bundle
  from 1.25.0, so two copies of the component are on the page; the id sorts
  after `refract`, Stash loads plugins in descending id order, and this copy
  registers first and wins the patch point. The manifest inside the folder is
  named after the plugin id it declares, `refract-zzz-fback-dev.yml`, not after
  the folder. The key and the globals are rewritten in the dev copy:
  `refract.ownFrontPage` becomes `refract.fbFront`, `__refractFront` becomes
  `__refractFb` and `[refract-front] ` becomes `[refract-fb] `. The global
  pattern carries NO word boundary, so `__refractFrontGates` becomes
  `__refractFbGates` too and the theme's copy cannot overwrite the read-out a
  run is about to read. Every run's log carries both prefixes, which is the two
  copies telling themselves apart:

  ```
  [refract-fb] drawing the owned front page
  [refract-front] falling back to the theme front page: setting off
  ```

- **No CSS rule was added, changed or deleted**, so
  `pages-front/dist/refract-front.css` is byte-identical to the theme's and no
  CSS dev plugin was needed. Everything this bundle neutralises is written
  inline with `important` on its own elements, which is the pattern front-adopt
  and front-inventory both established here.
- Probe port **9255**, `PROBE_LANE=front-back`, a private copy of `probe.js`
  and `stamped.sh`. `PROBE_ACTIONS`, `PROBE_DRAG`, `PROBE_AX_SEL` and
  `PROBE_MEDIA` from the shared probe did every input; nothing was added to the
  harness. The `tools/` junction and `pages-front/node_modules` are links to the
  main tree's, because both are gitignored and do not follow a worktree.
- **Three locked seeds, not two.** `pre-fb-on.js` pins this copy's key "1" and
  the theme's "0"; `pre-fb-off.js` pins both "0"; and `pre-fb-unset.js` pins
  this copy's key ABSENT, which is the state item 1 is about. A seed that pinned
  a value could not have measured the cold load at all, so the unset seed makes
  `getItem` answer null however often it is asked, refuses every write to the
  key and records the attempt in `window.__seedBlockedWrites`. That list is
  empty on every run in this log, which is the bundle saying from its own side
  that it never writes the key.
- **The user's own front page is not a fixture.** Its third row is a saved
  filter whose order is not stable between loads, so the node count moves
  between runs with nothing changed (748, 716, 778 on three cold loads of the
  same build). Numbers that compare two builds are taken on a read-only rewrite
  of the configuration response instead: three rows, newest scenes plus
  performers by rating descending plus performers by name ascending, the same
  shape the user's own page has. The server's own three-entry list is untouched.
  Determinism and gesture proofs are taken on the user's own rows.

---

## 1. An unset switch reads as on. `3d3f62f`

`polish-final` ruling 1 made `refract.js` read all nine owned-surface switches
through one reader, `refractOwnedSurfaceOn(key)`, which is
`localStorage.getItem(key) !== "0"` with `true` on a throwing accessor. This
bundle still tested `=== '1'`, and the two halves of one switch answering
differently is not a cosmetic disagreement: the theme steps out of the way on
the body class this component sets, so a cold load gave the reader the theme's
rows with the owned page's absence rather than either page.

    - return localStorage.getItem(ENABLE_KEY) === '1'   // catch: false
    + return localStorage.getItem(ENABLE_KEY) !== '0'   // catch: true

The catch branch returns `true` for the reason the theme's does: a reader whose
browser blocks site data cannot have expressed a preference, so they get the
default rather than a stand-down they never asked for.

### Measured, cold load, 1440 dark, guard on, three states

| | key absent | key `"1"` | key `"0"` |
|---|---|---|---|
| what the page read back | **null** | "1" | "0" |
| `body.refract-owned-front` | **true** | true | **false** |
| strips / canvases | **3 / 3** | 3 / 3 | **0 / 0** |
| card rects | **24** | 24 | **0** |
| rows Stash rendered | 3 | 3 | 3 |
| the theme's own DOM scene cards | **0** | 0 | **75** |
| the theme's own DOM performer cards | **0** | 0 | **195** |
| document nodes | 1,055 | 1,035 | **27,966** |
| the log's verdict | `drawing the owned front page` | the same | `falling back to the theme front page: setting off` |
| uncaught errors / `console.error` | 0 / 0 | 0 / 0 | 0 / 0 |
| horizontal overflow | 0 | 0 | 0 |

**Nothing is written, from both ends.** `window.__seedBlockedWrites` is empty in
all three runs, so no code path in the bundle asked to write the key. The write
guard swallowed two operations per run; the only one naming either key is
refract.js's own `configureUISetting(key: "refract", ...)` sync, whose body
carries `refract.ownFrontPage: "0"` because the seed had put that value in
localStorage and refract.js snapshots keys localStorage already holds. It never
carries `fbFront` at all. After the last run the server's
`{ configuration { ui } }` holds no `own*Page`, no `webgl*` and no `fbFront`.

---

## 2. The tag chips are built on the first crossing. `d59611b`

`scenegrid-hosts` measured this on its own surface and left the divergence for a
ruling: the home rows built every chip at mount and the scene grid builds them
when a pointer or a keyboard first reaches the badge. The scene grid's half is
the better one, and the reason is the surface's whole reason for existing.

`mouseover` on the anchor is what fills it, because refract.js's
`initTagCountPopover` is delegated on `document.body` in the bubble phase: the
target phase on this element always runs first, whatever the pointer did to get
there, so the list is complete before the theme's listener reads it. The focus
route fills it itself, and its `fill` listener is registered BEFORE
`openOnFocus`'s, so the list exists before the crossing `openOnFocus`
dispatches.

### The node count of the three-row page at mount, the same content both builds

Run back to back through the same dev plugin, `entity-pages`' committed
`pages-front/dist` against this one:

| | document nodes | chips at mount | chips per popup | tag triggers |
|---|---|---|---|---|
| before | **972** | **162** | 29, 30, 5, 21, 51, 26 | 6 |
| after | **810** | **0** | 0, 0, 0, 0, 0, 0 | 6 |

162 nodes, which is exactly the chips: nothing else moved. An earlier pair on
slightly older content read 943 against 810 with 133 chips, the same arithmetic.

### The lists still open, and they are still the theme's own

A real pointer, `PROBE_ACTIONS`, 1440 dark, the three-row fixture:

| step | the canvas row | the theme's DOM row |
|---|---|---|
| pointer on the CARD, not the pill | **0 chips inline** | 5 chips inline |
| pointer on the pill | **5 chips inline**, `:hover` true | 5, `:hover` true |
| the portal | `--show`, **5 chips** | `--show`, 5 chips |
| the chips, href for href | `/tags/14 Big Tits`, `/tags/1782 Breeding`, `/tags/74 Creampie`, `/tags/934 Malesub`, `/tags/150 Orgy` | **identical** |
| the portal's box | **650.08, 237.73, 280 x 57** | 650.11, 238.22, 280 x 57 |
| pointer away | closed | closed |
| `focus()` on another badge | **0 chips to 21**, portal shown, 21 hrefs | **portal NOT shown** |
| the focus ring | `rgb(192, 132, 252)` 2px | the same |
| chips in the document after two opens | **47** | **1,355** |

The 0.49px on the portal's y is the pill it anchors to, which front-adopt
measured and recorded as the plate's text metrics against the browser's; the two
pills' right edges agree to 0.04px. That the DOM badge does not open on focus is
the known divergence both this lane's predecessors recorded: the canvas is ahead
of the DOM card there, and closing it is one change to refract.js's delegated
handlers.

---

## 3. The tag badge's accessible name. `ad97461`

It said "19 tags". On a row of eight cards a bare count says nothing about which
card it belongs to, and the card's own rect beside it is already named with the
title. The scene grid settled on `Tags of <title>, N.` for exactly that reason,
and one surface's tag badge should not be read out differently from another's.
`sceneTitle` is Stash's own `objectTitle` reproduced, so the title read out is
the title the card shows.

### Read back through Chrome's accessibility tree, `PROBE_AX_SEL=".stash-tag-count"`

All six badges on the three-row page, 1440 dark. Role `link`, focusable, no
description:

| the accessibility tree's name | the card rect's own name |
|---|---|
| "Tags of Teen Big Bush Jessie Belle Hard Sex with Rimming, 29." | "Teen Big Bush Jessie Belle Hard Sex with Rimming" |
| "Tags of Slutty 19-year-old Blonde Fucks Dirty and do Rimming for Two Sugar Daddies!, 30." | the same title |
| "Tags of NOSKN-103, 5." | "NOSKN-103" |
| "Tags of Big Bouncy Boobs Stepdaughter Busty Anabel Creampied in DVP Foursome with Her Stepdad & Others, 21." | the same title |
| "Tags of Just Visiting - Episode 2, 51." | "Just Visiting - Episode 2" |
| "Tags of First Piss 19 o.y. Erica Mori - First Time Takes Big Cock in Ass - Valter Car Chapter, 26." | the same title |

Two of the eight card rects carry no badge, because those two scenes have no
tags, which is the DOM card's condition as well. `aria-haspopup` is now stated
too, which the scene grid's badge also does and this one did not.

**The DOM badge has no `aria-label` at all**: its accessible name is its visible
text, the bare count. There is no text on this element to read, which is why the
name has to be written rather than inherited.

---

## 4. es2022. `ad9ce5e`

`polish-final` moved six bundles and found this one still leaking;
`grid-entities` measured what the leak costs. Below es2022 esbuild lowers class
fields and emits the helpers it needs OUTSIDE the IIFE, as plain `var`s at true
global scope, and Stash loads every plugin's javascript into ONE document, so a
later-loading bundle's `var C = ...` lands on an earlier one's and the earlier
bundle starts calling `Object.defineProperty(this, "kind", undefined)` on its
first class field.

The check is structural rather than a name list, because the names are whatever
the minifier picked this build: read every top-level declaration before the
file's first IIFE.

| | target | declarations before the IIFE | bytes |
|---|---|---|---|
| before | es2020 | **3: `$v`, `Xv`, `C`** | 569,567 |
| after | **es2022** | **0, clean** | 567,799 |

`grid` leaks one called `C` as well, so this was the collision `grid-entities`
measured, one minifier reroll away. `tsc --noEmit` clean, the Vite build clean,
and the rebuilt bundle mounts: 3 canvases, 24 card rects, 810 nodes, six tag
badges, zero errors, zero overflow.

---

## 5. What did not regress

All on the four-item build through the dev plugin.

### Determinism

**The three-row page** (the user's own rows), three cold loads at 1440x1520:
three rows, three canvases, canvas rows `[0, 1, 2]`, no fallback row, the log's
row lines `0, 1, 2` in order with no duplicate and no row that says it drew
without a canvas or the reverse, zero horizontal overflow, zero errors. Node
count 748, 716, 778, which moves with the saved filter row's own content.

**The eleven-row page** (the injected fixture), five cold loads at 1440x1520:

| | run 1 | run 2 | run 3 | run 4 | run 5 |
|---|---|---|---|---|---|
| rows | 11 | 11 | 11 | 11 | 11 |
| canvases | 8 | 8 | 8 | 8 | 8 |
| canvas rows | 0-7 | 0-7 | 0-7 | 0-7 | 0-7 |
| fallback rows | 8, 9, 10 | 8, 9, 10 | 8, 9, 10 | 8, 9, 10 | 8, 9, 10 |
| log indices | 0-10 in order | the same | the same | the same | the same |
| duplicates / overflow / errors | 0 | 0 | 0 | 0 | 0 |

### The row still moves the same way

Four gestures on the user's own rows at 1440, canvas against the theme's
carousel. The drag is `PROBE_DRAG`, a real pointer press, move and release; the
arrows are `PROBE_ACTIONS` clicking the row's own `.slick-next` and
`.slick-prev`.

| gesture | the canvas row | the theme's carousel |
|---|---|---|
| drag back 360 | **199307, index 24** | 199307, index 24 |
| drag forward 360 | **199273, index 3** | 199273, index 3 |
| next arrow | **199273, index 3** | 199273, index 3 |
| prev arrow | **199307, index 24** | 199307, index 24 |

Eight runs, four agreements, zero errors in any of them.

### The hover preview still runs

A real pointer onto a card, then down onto the scrubber strip, then off:

| step | reading |
|---|---|
| on the card | **active**, scene 199318, `/scene/199318/preview` |
| attached / drawn / loaded / paused | true / true / true / **false** |
| on the scrubber strip | still active, still drawn, time 2.77 |
| off the card | **active false, attached false, drawn false** |

### The performer popup still opens in the same place

A real pointer onto an avatar circle, both builds:

| | the canvas row | the theme's DOM row |
|---|---|---|
| portal | `--show`, `--card` | identical |
| content | `<img src="/performer/1148/image">` plus `Polly Yangs` | **identical, byte for byte** |
| box | 140 x 211.19 | 140 x 211.19 |
| x, y | 299.39, 74.44 | 299.39, 74.42 |

### The cost at rest is unchanged

1440x1520, the three-row fixture, two runs each, `entity-pages`' committed
`pages-front/dist` through the SAME dev plugin as the "before". The theme's own
DOM rows are in the table for scale, measured in the same session on the same
three rows.

| | document nodes | hosts | recalc x30, median of four | **rAF median** | rAF p90 |
|---|---|---|---|---|---|
| the canvas before this lane | 972, 972 | 24 | 192.1, 195.1 ms | **2.8, 2.8 ms** | 2.9, 2.9 ms |
| the canvas after | **810, 810** | 24 | 197.4, 201.6 ms | **2.8, 2.8 ms** | **2.8, 2.9 ms** |
| the theme's DOM rows | 21,665 | n/a | 6,930, 7,020 ms | 83.3, 83.3 ms | 97.2, 102.8 ms |

**The frame cost at rest is unchanged**: 2.8ms median on both canvas builds,
against the theme's rows' 83.3ms. The style-recalculation figure moves 3 to 5ms
between the two, which is inside the spread of its own four passes (175 to 263
on one run) and in the wrong direction for a cause: 162 fewer nodes cannot cost
more. Recorded as noise rather than as a finding.

### The widths, lite and light

| | 1440 | 968 | 807 | 600 | 390 | lite 1440 |
|---|---|---|---|---|---|---|
| canvases | 3 | 3 | 3 | 3 | 3 | 3 |
| card rects | 24 | 20 | 18 | 15 | 15 | 24 |
| sub-targets | 21 | 15 | 15 | 14 | 14 | 21 |
| favourite buttons | 16 | 14 | 12 | 10 | 10 | 16 |
| nodes | 810 | 752 | 697 | 630 | 630 | 808 |
| row heights | 282.8, 509.8, 509.8 | the same | the same | 263.19, 490.19, 490.19 | the same | as 1440 |
| horizontal overflow | 0 | 0 | 0 | 0 | 0 | 0 |
| errors | 0 | 0 | 0 | 0 | 0 | 0 |

Lite reads its own signature, `tRl-s...`, and the body carries `refract-lite`
beside `refract-owned-front`. **Light mode is unchanged by this lane**: the page
refuses the whole surface there (`pageUnsupportedReason`), and at 1440x1520
light it draws 0 canvases and 0 hit rects, the body carries `refract-light` and
NOT `refract-owned-front`, and the theme's own 225 DOM cards are what a user
sees. Zero errors, zero overflow.

---

# Part two: the back of the card

`entity-pages` moved to f40134e while this lane ran, with the grid-back-2 lane's
gallery face on it, and is merged in at `3d120c8` (the only conflict was
`pages-front/dist/refract-front.js`, which was rebuilt rather than merged as
text). Two more commits:

| what | commit |
|---|---|
| the performer card is 98% of its slide, as Stash makes it | `018d31a` |
| the home rows draw the performer card's back | `998519d` |

## 6. The 1.41px is Stash's own rule, and it is not `cardHeightFor`

`front-adopt` measured the canvas performer card at 419.00 against the theme's
DOM card's 420.41 and recorded it as `cardHeightFor`'s. grid-back-2 measured the
function itself exact on every list grid and found the real owner:
`ui/v2.5/src/components/FrontPage/styles.scss` makes every slide `height: auto`
and then takes every card in one to 98% of it. The overseer ruled that the home
row's canvas card takes the same 98%.

### The DOM card, measured at 1440 dark under reduced motion

The mode matters: the top-rated performers are Legendary and Perfect tier and
the theme floats and scales them every frame, so the same card read at default
motion is 289.13 wide and every number with it is wrong. Read on a card whose
box is exactly 280:

| | reading |
|---|---|
| the card | **280 x 420.406**, declared height `420.406px`, `border-box`, 1px border all round, 16px radius |
| the slide | 290 x 429, computed height `429px` |
| 429 x 0.98 | 420.42, which is 26906/64 in Chrome's sixty-fourths, **420.40625** |
| the card's only in-flow child | `.thumbnail-section`, local **(1, 1) 278 x 417**, and 278 x 1.5 is 417 |
| below the picture | **1.406px** of the card's content box, then the 1px border |
| what covers that band | `.card-section`, `position: absolute; bottom: 0`, **76.54px tall** |

**So the sliver shows the chin.** The band is not background a reader ever sees;
it is the bottom of a chin anchored to the card's bottom edge and fifty times
taller than it. The card grows, everything the plate anchors to the bottom moves
down with it, and that is what the DOM card does.

**The picture does NOT grow with it**, which is the half that had to be measured
rather than assumed. The first build baked the portrait at the card's new height,
and against the DOM card the front's mean absolute difference went the wrong way:

| the canvas card's front, against the theme's own | whole card | top | picture | chin top | chin bottom |
|---|---|---|---|---|---|
| `entity-pages` | 6.40 | 10.39 | **4.39** | 8.88 | 15.03 |
| the card grown AND the picture with it | 7.49 | 10.71 | **5.21** | 9.50 | 12.14 |
| the card grown, the picture left alone | **6.11** | 10.39 | **4.39** | 8.93 | **11.95** |

The picture band comes back to `entity-pages`' own number to the hundredth and
the chin band moves 3.08 closer to the DOM's. Two things were needed for that,
not one: the sprite's box AND the texture's bake, because `bakeCover` clips and
cover-crops into a card-sized canvas, and baking at 420.406 to draw into 419
squashes the photograph by 1.57 mean levels on its own.

### What the row keeps, and what it does not

`cardHeightFor` is untouched. The strip is built on the card's NATURAL height,
because a slide is `height: auto` and measures the card before the 98% resolves
against it; built on the drawn height the row would grow by 1.41px. Measured at
1440: slick list **457 on both builds**, row height **509.8 on both**. The scene
card takes no 98% either, because `SCENE_ASPECT` was measured off the finished
DOM card (320.00 x 191.953, and 320 x 3/5 is 192.0) and the rule is already in
the number.

### Ascension's rank badge, re-measured

The 1.40px front-adopt recorded on the y axis was this and nothing else. All five
badged cards on the three-row page at 1440 dark, reduced motion:

| performer | card height | badge y in the card | y from the card's bottom | badge width | rank |
|---|---|---|---|---|---|
| 946 | 420.406 on both | **354.20 on both** | **66.20 on both** | 24.89 on both | 2 |
| 786 | 420.406 on both | **354.20 on both** | **66.20 on both** | 22.17 on both | 1 |
| 5 | 420.406 on both | **354.20 on both** | **66.20 on both** | 24.41 on both | 7 |
| 192 | 420.406 on both | **354.20 on both** | **66.20 on both** | 25.28 on both | 8 |
| 201 | 420.406 on both | **354.20 on both** | **66.20 on both** | 39.77 on both | 340 |

x agrees within 0.02px on all five, and the ranks and Ascended scores are
identical. The y difference is gone.

## 7. The back. `998519d`

`grid/src/back.ts` imported, not copied: `bakeBack` bakes whichever face
`effectiveBackStyle` chooses, which is refract.js's own rule, so the dossier and
the gallery are the grid's own faces rather than a second copy of either.
`bakeFlipTab`, `TAB_BOX_W`, `TAB_BOX_H`, `TAB_W` and `TAB_BAND` come from the
same module. What this bundle adds is the control, the turn, the inertness and
the state.

**Four things are copied rather than imported**, and the copy is said out loud in
the file: `FLIP_PHASE`, `FLIP_TAIL` and the two solved CSS easings live in
`grid/src/renderer.ts`, which exports the first two and not the easings, and
importing from it would pull the whole `GridRenderer` and its Pixi application
into this bundle for four constants. Their honest home is `back.ts`, which both
callers already import. One line of `export`, in a file this lane may not edit.

### The control

| | the theme's DOM card | the canvas card |
|---|---|---|
| element | `button[type=button]` | **`button[type=button]`** |
| accessible name | "Flip card" | **"Flip card"** |
| `title` | "Flip card" | **"Flip card"** |
| the band, card-local at 1440 | 44 x 44 at `cardW - 1 - 44`, `cardH / 2 - 22` | **44 x 44 at 235, 188.203** |
| what the browser's own hit test returns at its centre | the control | **the control** |
| focus ring | `rgb(192, 132, 252)` 2px solid | **the same** |
| tab index | 0 | **0** |

It lives INSIDE the host rather than beside it, which is this page's rule rather
than the grid's: every rect of a card lives in the host so that
`.performer-card:hover` is true while the pointer is on any of them, and on the
DOM card the tab is a child of the card too. Its paint is taken off inline with
`important`, so this bundle still adds no CSS rule and the shipped
`refract-front.css` is still byte-identical to the theme's.

### The keyboard, with `PROBE_KEYBOARD=1` and real key presses

| keys | back links on the card | the card's own link |
|---|---|---|
| Enter | **3** | **hidden** |
| Enter, then Space | **0** | **visible** |

Both keys activate it, with no key handling in this bundle at all: it is a
button, and a focused button's default action for Space IS activation. That is
grid-back's finding, inherited rather than rediscovered.

### The face, against the theme's own back

Performer 201 on both builds, 1440 dark, default motion, a real pointer onto the
card and a real click on the band. Bronze tier deliberately: no holo sweep and
`animation: none` on the numeral, so both pictures are static.

| | reading |
|---|---|
| best alignment of the two crops | **dx 0, dy 0** (searched -2..2 on both axes) |
| mean absolute difference, whole card | **6.37** |
| head, name and tier chip | 10.80 |
| hero, portrait and score banner | 9.16 |
| assets panel | 5.22 |
| media strip | 8.53 |
| footer | 9.67 |
| flip tab | 9.21 |

`shots/back-canvas.png` and `shots/back-dom.png` are the pair. Both draw the name
in Concert One with the gender glyph, the BRONZE chip, the portrait cell, the
score banner reading 50, the ratings panel with its empty state, the 3-up media
strip and the collector footer reading 66 scenes, 3 o-count, 34D-24-36, 168cm,
58kg, 10 yrs. The residual is text antialiasing and the bake-resolution
difference grid-back already records: the plate bakes at 2x and the probe runs at
device pixel ratio 1.

### The turn

One run per delay, so the delay is the delay rather than a series whose captures
stall the same main thread the turn is drawn from. A 400 x 60 band across the
card and its neighbours; the card's own width at each instant is the run of
columns through the card's centre that differ from the page behind it,
normalised by the same run's own resting frame. `model` is cos of the eased angle
the renderer computes.

| delay | drawn | model | width |
|---|---|---|---|
| 40 ms | 0.993 | 0.997 | 278 of 280 |
| 90 ms | 0.921 | 0.951 | 258 |
| 140 ms | 0.750 | 0.786 | 210 |
| 190 ms | 0.286 | 0.449 | 80 |
| 240 ms | **0.257** | 0.053 | 72 |
| 300 ms | 0.700 | 0.577 | 196 |
| 360 ms | 0.900 | 0.880 | 252 |
| 430 ms | **1.000** | 0.993 | 280 |
| 500 ms | 1.000 | 1.000 | 280 |

Monotone down through the edge at 240ms, which is the theme's own 235ms
midpoint, and monotone back, face-on by 430. The drawn width lags the model while
the card is closing and leads it while it opens, which is one capture latency
with the sign the arithmetic gives it, and it is the same reading grid-back took
on the grid.

### Reduced motion

The theme's own branch: the face, not the turn. Four captures fired back to back
straight after a real click, on a 400 x 60 band through the card, under
`prefers-reduced-motion: reduce`:

| frame | lit width | mean luminance |
|---|---|---|
| at rest (the front) | 280 | 148.35 |
| first capture after the click | **280** | **36.82** |
| second, third, fourth | 280 | 36.82 |

The face changes between the rest frame and the first capture and the card never
narrows: no intermediate width appears in any frame.

### What goes inert, and what comes in

A real click on the band, measured on the card:

| | before | after |
|---|---|---|
| the card's own link | visible | **hidden** |
| the favourite button | visible | **hidden** |
| the flip control | visible | **visible** |
| host children hidden | 0 of 8 | **4 of 8** |
| the back's media links | 0 | **3** |
| their hrefs | | `/scenes/103863`, `/images/161351`, `/images/240612` |
| a second click | | everything back, 0 back links |

The rule is written as the DOM states it rather than as a list of our own
elements: every child of the host goes except the flip control and the back's own
links. That covers the card's link, its favourite button AND a third party's
read-out in one sentence, which matters because grid-back found Ascension's rank
chip sitting on top of the back's media strip when the host was left visible.

The change happens at the turn's MIDPOINT rather than at the click, because
`refractDoPerformerFlip` adds `refract-show-back` inside its own
`setTimeout(235)`: for the first half of the turn the DOM card is still its front
and its front's links still work.

**One difference from the DOM worth stating.** With the card turned, the browser
hit test at the card's centre returns nothing on the canvas, where on the DOM it
returns the back element itself. Neither carries a click handler there, so a
click on the back's empty ground does nothing on either build; the three media
stills are the only clickable things on both.

### A turned card stays turned

`.slick-next` and `.slick-prev` on the third row, four clicks each way, then a
second full cycle, then a click back. The turned set is kept by PERFORMER ID on
the row, beside the favourite override and for the same reason: a carousel
virtualises and an infinite one re-uses slots, so a card kept by slot would come
back face-up or, worse, a different performer would come back turned.

| step | the card |
|---|---|
| after the click | **3 back links, its own link hidden, its tab visible, 4 of 8 host children hidden** |
| four next clicks (the card is virtualised away) | not mounted, 0 back links anywhere, 16 hosts |
| four prev clicks | **3 back links, link hidden, tab visible, 4 of 8 hidden** |
| a second full cycle | **the same** |
| a second click on the band | 0 back links, link visible, nothing hidden, 820 nodes |

16 flip controls, 0 console errors and 0 `console.error` calls through the whole
sequence.

## 8. A bug the back found: the orphaned hosts. `b0c5ccd`

The persistence run above is what caught it. `virtualise` removed a departing
card's rects and its favourite button and left the HOST element itself in the
strip, empty, for the rest of the session. It paints nothing of its own, which
is why it survived front-adopt, front-inventory and four rounds of review.

Measured on `entity-pages` through the same dev plugin, the same eight arrow
clicks on the third row:

| | at rest | after four next | after four prev |
|---|---|---|---|
| `entity-pages` hosts | 16 | **28** | **40** |
| `entity-pages` nodes | 904 | 1,038 | **1,165** |
| this build's hosts | 16 | **16** | **16** |
| this build's nodes | 820 | 827 | **820** |

It grows without bound and nothing ever puts it back. The back is what made it
visible rather than merely wasteful: a turned card's three media links are
children of the HOST rather than of the hit rect, so an orphan kept three real
anchors with Stash's own hrefs, in the tab order, over a card that had gone. One
line, `lc.host.remove()`, which is what `clearCards` has always done.

---

## 9. What did not regress, on the final build

### Determinism

**The three-row page** (the user's own rows), three cold loads at 1440x1520:
three rows, three canvases, canvas rows `[0, 1, 2]`, no fallback row, log lines
`0, 1, 2` in order, no duplicate, no mismatch between what drew and what said it
drew, zero overflow, zero errors, in all three.

**The eleven-row page**, five cold loads: 11 rows, 8 canvases, canvas rows 0-7,
fallback rows 8, 9, 10, log in order, no duplicates, zero overflow, zero errors,
in all five.

### The row still moves the same way

| gesture | the canvas row |
|---|---|
| drag back 360 | **199307, index 24** |
| drag forward 360 | **199273, index 3** |
| next arrow | **199273, index 3** |
| prev arrow | **199307, index 24** |

The same four answers the theme's own carousel gave in part one's table, and
zero errors in each run.

### The hover preview

| step | reading |
|---|---|
| on the card | **active**, scene 199318, attached, drawn, loaded, **not paused** |
| on the scrubber strip | still active, still drawn, time 2.99 |
| off the card | **active false, attached false, drawn false** |

### The tag popover, canvas against the theme's DOM row on the final build

| step | the canvas row | the theme's DOM row |
|---|---|---|
| pointer on the card, not the pill | **0 chips inline**, name "Tags of Taboolu Taste... , 12." | 12 chips inline, **no accessible name** |
| pointer on the pill | **12 chips inline**, `:hover` true | 12, `:hover` true |
| the portal | `--show`, 12 chips | `--show`, 12 chips |
| the chips | `/tags/166 Amateur`, `/tags/23 Blowjob`, `/tags/28 Cowgirl`, `/tags/17 Doggy Style`, `/tags/33 Facial`, ... | **identical, all 12** |
| the portal's box | **329.42, 214.73, 280 x 79.5** | 329.47, 215.22, 280 x 79.5 |
| `focus()` on another badge | **0 chips to 30, portal shown** | **portal not shown** |
| chips in the document after two opens | **72** | **1,266** |

### The performer popup

| | the canvas row | the theme's DOM row |
|---|---|---|
| portal | `--show`, `--card` | identical |
| content | `<img src="/performer/1148/image">` plus `Polly Yangs` | **identical, byte for byte** |
| box | 140 x 211.19 | 140 x 211.19 |
| x, y | 299.39, 74.44 | 299.39, 74.42 |

### The picture at rest is untouched by the back

1440x1520, reduced motion, the three-row fixture, the final build against the
SAME build with `drawsBack()` refused, shot back to back:

**0 changed pixels of 2,188,800, bounding box empty.** The tab is drawn only on
hover and the back's texture is baked only on hover, so a row nobody reaches for
pays nothing at all.

### The cost at rest is unchanged

1440x1520, the three-row fixture, two runs each, `entity-pages`' committed
`pages-front/dist` through the SAME dev plugin as the "before":

| | document nodes | hosts | recalc x30, median of four | **rAF median** | rAF p90 |
|---|---|---|---|---|---|
| `entity-pages` | 904, 904 | 24 | 149.7, 131.3 ms | **2.8, 2.8 ms** | 2.9, 2.9 ms |
| this build | **820, 820** | 24 | 141.7, 134.4 ms | **2.8, 2.8 ms** | 2.8, 2.9 ms |

**2.8ms median on both**, against the theme's own DOM rows' 83.3ms on the same
three rows. The node count is 84 LOWER than the build this lane started from,
with sixteen flip controls added: the lazy tag chips more than pay for them.

### The widths, lite and light

| | 1440 | 968 | 807 | 600 | 390 | lite 1440 |
|---|---|---|---|---|---|---|
| canvases | 3 | 3 | 3 | 3 | 3 | 3 |
| card rects | 24 | 20 | 18 | 15 | 15 | 24 |
| sub-targets | 21 | 17 | 17 | 11 | 11 | 18 |
| favourite buttons | 16 | 14 | 12 | 10 | 10 | 16 |
| nodes | 824 | 767 | 710 | 636 | 636 | 820 |
| row heights | 282.8, 509.8, 509.8 | the same | the same | 263.19, 490.19, 490.19 | the same | as 1440 |
| horizontal overflow | 0 | 0 | 0 | 0 | 0 | 0 |
| errors | 0 | 0 | 0 | 0 | 0 | 0 |

Lite reads its own signature, `tRl-s...`. **Light mode is unchanged**: the page
refuses the whole surface there, draws 0 canvases and 0 hit rects, and the
theme's own 225 DOM cards are what a reader sees.

### The switch's list is empty, and the page prints no line

`knownGaps()` returns `[]`, and the caller only prints when the list has
something in it. The mount log is now:

```
[refract-fb] registered on FrontPage
[refract-fb] registered on FilteredRecommendationRow
[refract-fb] drawing the owned front page
[refract-fb] owned front page mounted; card signature tR--s-------------|t|rating,age,o,scenes
[refract-fb] row 0: drawing on the canvas
[refract-fb] row 1: drawing on the canvas
[refract-fb] row 2: drawing on the canvas
```

The `not drawn yet:` line is gone.

---

## Closing checks

- **No writes escaped.** Every run carried the guard. The only operations
  swallowed anywhere in this lane were stash-tv's own `ConfigurePlugin` and
  refract.js's own settings sync; no run touched a mutation path on purpose,
  because everything this lane draws is a read. `window.__seedBlockedWrites` is
  empty in every run, so no code path in the bundle asked to write its own key
  either.
- **The server UI config is clean.** After the last run
  `{ configuration { ui } }` holds no `fbFront`, no `own*Page` and no `webgl*`
  at the top level or under `refract`, and the user's own values are intact.
- `node --check refract.js` and `bash tools/lint/run.sh refract.js` exit 0
  before every commit; `tsc --noEmit` clean in `pages-front`; the Vite build
  clean; `dist` committed with its source; the structural leak check reads zero
  declarations before the IIFE on every build after `ad9ce5e`.
- **`pages-front/dist/refract-front.css` is byte-identical to the theme's.**
  This lane added no CSS rule at all, including for the flip control, whose
  paint is taken off inline with `important` the way every other target on this
  row does it.
- **The dev plugin has been removed** and `mutation { reloadPlugins }` run so
  the server forgets it. The theme's deploy directory reads `17f0074e7687`,
  which is the overseer's own f40134e deploy of 09:40 and not this lane's doing:
  nothing in the theme's plugin directory was written to at any point, and
  `refract.js`'s own modification time is that deploy's.

## What is left, and what needs the overseer

1. **`FLIP_PHASE`, `FLIP_TAIL` and the two solved CSS easings are copied out of
   `grid/src/renderer.ts`**, which exports the first two and not the easings.
   Two lanes now hold the same twenty lines. Their honest home is
   `grid/src/back.ts`, which both callers already import; that is one line of
   `export` in a file this lane may not edit.
2. **Neither surface rebuilds when the BACK's own configuration changes.**
   `backSignature` exists in `back.ts` and nothing consumes it: the grid's
   `configSignature` does not carry it and neither does this bundle's, so
   flipping `refract.pcHideBack` or the card-back style in the customiser leaves
   both canvases as they were until something else invalidates them. It is the
   same gap on both surfaces and the fix belongs in the shared signature rather
   than in one caller.
3. **The scene card host is still this bundle's and the scene grid's is
   `grid-scenes`'**, which front-adopt recorded and this lane did not change.
4. **`captionRowH` and `badgeRow` are still copied out of `grid/src/grid.ts`**,
   which does not export them.
5. **The theme's own DOM card still has no keyboard path to either popover**,
   and the canvas row has one. Unchanged from front-adopt; one change to
   refract.js's delegated handlers would close it for every card in the theme.
6. **The canvas is 1.41px taller than `cardHeightFor` on this surface only**,
   deliberately, and `cardHeightFor` is untouched. If a future lane reads the
   two numbers side by side and calls it a bug, section 6 is the answer.
