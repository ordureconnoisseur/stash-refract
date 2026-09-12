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
- The theme's deploy directory was never written to. Every run printed the same
  deploy fingerprint, `9adb44f2c2e2`.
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
