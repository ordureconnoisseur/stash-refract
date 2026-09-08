# front-adopt build log

Three of the four things the owned home page said it did not draw, closed the
same way: by giving somebody else's code the element it was already looking
for, rather than by drawing a picture of what that code makes. Plus the
Advanced Rating heart, which was the fourth thing the page did not have and
was not on its own list.

Branch `front-adopt`, worktree `C:\Users\ethork\Projects\stash-refract-frontadopt`,
based on `entity-pages` at efc0f08. The shared module: `grid/src/hosts.ts`,
built by the grid-hosts lane (`docs/briefs/grid-hosts/BUILD_LOG.md`). The rig:
front-fixes-4's (`docs/briefs/front-fixes-4/BUILD_LOG.md`), with the seeds and
the diagnostic globals renamed for this lane.

| what | commit |
|---|---|
| one card host per drawn card; the rank badge, the two popovers and the heart | `e05c179` |
| the tag pill's hover bridge out of its own box | `b1c0d38` |
| the hit layer paints above the canvas | `f42bdc8` |

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only: every run carried the write guard, and the only writes
  it swallowed were stash-tv's own `ConfigurePlugin`, refract.js's own settings
  sync, and the one `sceneUpdate` the Advanced Rating heart fired when this
  lane deliberately clicked it.
- The theme's deploy directory was never written to. Every run printed the same
  deploy fingerprint, `9adb44f2c2e2`.
- **One dev plugin**, `C:\Users\ethork\.stash\plugins\refract-zzz-fadopt-dev\`,
  carrying only this lane's `pages-front` bundle. The theme ships this bundle
  from 1.25.0, so two copies of the component are on the page; the id sorts
  after `refract`, Stash loads plugins in descending id order, and this copy
  registers first. The key and the globals are rewritten in the dev copy:
  `refract.ownFrontPage` becomes `refract.faFront`, `__refractFront` becomes
  `__refractFa`, and the pattern carries NO word boundary, so
  `__refractFrontGates` becomes `__refractFaGates` as well. A run read back
  both `__refractFaGates` and `__refractFrontGates` as functions and the log
  carried `[refract-fa] drawing the owned front page` beside
  `[refract-front] falling back to the theme front page: setting off`, which
  is the two copies telling themselves apart.
- Every seed pins BOTH keys on `Storage.prototype`. No prescript drops a
  registration.
- **No CSS rule was added, changed or deleted.** Everything this lane
  neutralises is written inline with `important` on its own elements, so
  `pages-front/dist/refract-front.css` is byte-identical to the theme's and no
  CSS dev plugin was needed.
- Probe port **9255**, `PROBE_LANE=front-adopt`, a private copy of `probe.js`
  and `stamped.sh`. `PROBE_ACTIONS`, `PROBE_DRAG`, `PROBE_KEYBOARD` and
  `PROBE_MEDIA` from the shared probe did every input here; nothing was added
  to the harness.
- **Pixel and geometry comparisons are taken under
  `PROBE_MEDIA="prefers-reduced-motion:reduce"`.** Without it the first
  comparison read the badge 12 to 19px out of place on every card, and the
  reason is not this lane: the top-rated performers are Legendary and Perfect
  tier, the theme's DOM card floats and scales them every frame, and the run
  caught it mid-float at 1.05. Dividing that out put every number back. Two
  frames of a floating card are not the same picture.
- **The user's own front page is not a fixture.** Its third row is a saved
  filter whose order is not stable between loads, so the same performer is not
  in the same place in two runs. Two read-only rewrites of the configuration
  response were used instead, the same technique rounds 1 to 4 used: newest
  scenes plus performers by rating descending, and newest scenes plus
  performers by name ascending. The server's own three-entry list is
  untouched.

---

## 0. What the theme's DOM home row actually shows, measured

The brief's first job was to read the DOM card rather than assume it, and the
answer decided the whole shape of the work: **both of the scene card's hover
lists are refract.js's own, and both are DELEGATED listeners on
`document.body`.**

`initPerformerNameTooltip` matches `.stash-performer-link[data-performer-name]`
on `mouseover` and opens `.refract-performer-name-tooltip-portal`, positioned
against the link's own box. `initTagCountPopover` matches `.stash-tag-count`,
reads the chips out of the inline `.stash-tag-popup` inside the badge, clones
them into `.refract-tag-popup-portal` and positions that against the badge's
box. The inline list is `display: none !important` in `08_misc_mid.css` and is
purely a data source; both portals live at body level, because the card's own
`overflow: hidden` would clip them.

Delegation is what makes them reachable from a canvas row at all. An element
in the hit layer carrying those two class names gets the theme's own popover,
in the theme's own styling, with the theme's own hover bridge and body portal.
Nothing is reimplemented, and nothing can drift from the DOM card's, because
it IS the DOM card's.

**What is NOT the performer popup on this page.** `.stash-performer-pill` and
its `.stash-performer-popup` exist in refract.js's markup, but
`08_misc_mid.css` sets `display: none !important` on the pill in
`refract-minimal-cards`, and `refract-minimal-cards` is the ONLY mode this
page draws a scene row in (`rowUnsupportedReason` hands a Classic-styled scene
row back to Stash's carousel). So the popup a user can actually open on a
minimal-mode scene card is the avatar's name tooltip, in this instance's card
mode a picture and a name. Measured on the theme's page, hovering the first
card's avatar with a real pointer:

```
.refract-performer-name-tooltip-portal--card, 140 x 211.19
<img class="refract-perf-tip-img" src="/performer/702/image" ...>
<span class="refract-perf-tip-name">Asteria Jade</span>
```

**The two card plugins on this instance and what they look for.** Ascension's
`processPerformerCard` collects `.thumbnail-section`, reads the id off an
`a[href^="/performers/"]` and gives up at `if (!ratingBanner) return false`.
Advanced Rating's `injectCardFavouriteBtn` collects `.scene-card`, reads the id
off `a[href*='/scenes/']` and appends its button as a direct child; the theme
then hides that button unless `.scene-card:hover`, which is why the host has to
be an ANCESTOR of the elements the pointer lands on rather than an overlay
beside them.

On the theme's home page at 1600, dark, the user's own three rows: 75 scene
cards and 75 Advanced Rating hearts, 195 performer cards and 108 Ascension
badges, 0 rating banners left anywhere.

---

## 1. One card host per drawn card. `e05c179`

`pages-front/src/card-hosts.ts` (new), `row.ts`, `renderer.ts`,
`scene-plate.ts`, `settings.ts`, `component.ts`, `index.ts`.

The performer host is `grid/src/hosts.ts` **imported, not copied**: this
bundle already resolves `../../grid/src/*` through its own Vite alias, so the
grid lane's `CardHost` and `CardHostLayer` are the same code here as there.
Two functions it needs are NOT exported from `grid/src/grid.ts` and that file
is another lane's, so `CHIN_GAP`, `captionRowH` and `badgeRow` are reproduced
in `card-hosts.ts` with the copy said out loud in the comment.

The scene host is this bundle's, because the scene grid's own
(`grid-scenes/src/grid.ts`, scenegrid-fixes F6) states its neutralising in a
stylesheet and this lane adds no CSS. They should become one module when a
third caller wants it.

### The host is TWO elements, and the second one is the finding

The card's geometry cannot live on the element that carries `scene-card`,
because a third party writes to that element's inline style.
**stash-multiview's own card pass does `card.style.position = 'relative'` on
every `.scene-card` it finds**, and a plain inline assignment REPLACES the
inline declaration, priority and all. Measured on the first build:

| | y of the first eight scene hosts |
|---|---|
| with one element | 156.55, 348.55, 540.55, 732.55, 924.55, 1116.55, 1308.55, 1500.55 |
| after the split | 156.55 on all eight |

`position: absolute !important` was simply gone, every host fell back into
flow, and the row walked diagonally down the page one card height per slot,
192px at a time, while the canvas drew it correctly. Nothing in a hit-rect
count can see that.

**This is the reverse of the trap `hosts.ts` documents.** An inline
`important` is what a STYLESHEET cannot outrank; it is not what another
script's inline write cannot outrank, and a stylesheet `!important` would have
survived this one (which is why the scene grid's host, whose neutralising is in
its own stylesheet, never saw it). This bundle adds no CSS rule, so the answer
is structural instead, and it is the better one either way: the positioner
carries no class anyone is looking for, and the card inside it is free to be
written to. `position: relative` there is what multiview wanted anyway, and an
absolute write would land in the same place, because the card fills its slot
and has no offsets of its own.

### The card's own 1px border is in the host

A third party positions its control against the card's PADDING box:
`.adv-favourite-card-btn` is `top: 6; right: 6` after the theme's own rule, and
so is `.mv-add-btn`. On the DOM card that lands 7px in from the card's outer
edge, because `.scene-card` has a 1px border. Measured with the host's border
at zero, the heart sat at 6 on both axes, on every card. The host now carries
the same transparent 1px border, and `HOST_BORDER` pays the one pixel back to
the host's own children.

### The hit layer had to be moved above the canvas, and only a screenshot said so. `f42bdc8`

Until this lane it did not matter which way round the two layers were: every
rect in the hit layer was transparent, so a canvas painted over it looked
exactly the same. The renderer appends its canvas to the row's own list when
`app.init` resolves, which is after the constructor built the hit layer, so
the canvas was the LATER sibling and won.

Now the layer carries other people's visible controls. Measured before the
fix, with a real pointer on the card:

| | in the document | box | opacity | the card reads `:hover` | in the picture |
|---|---|---|---|---|---|
| Ascension's badge | yes | correct to 0.02px | 1 | | **absent** |
| Advanced Rating's heart | yes | 285, 7, 28 x 28 | **1** | **true** | **absent** |

**No DOM read can see this, and `elementFromPoint` cannot either**: the canvas
is `pointer-events: none`, so hit testing skips it whether or not it is
painted on top, and the heart's own `<svg>` came back as the topmost element
at the heart's centre on both builds while the pixels showed bare artwork.
`shots/rank-badge.png` and `shots/heart-and-tag-popover.png` are the crops
after the fix, the canvas row beside the theme's DOM row for the same
performer and the same scene.

The fix is one line in `row.ts`, moving the hit layer to the end of the list
once the canvas exists, rather than a `z-index` in a stylesheet: DOM order is
what decided the answer in the first place, and this bundle adds no CSS rule.

### What it cost the frame

Every rect is now in the CARD's coordinates and the card is carried by the
host's transform, so a slide writes one compositor property per card instead
of one per rect: up to eight per card before, all of them the same value plus
the row's offset. `placeHits` no longer writes any child's transform at all;
only the tab stops still change with the row's position, and each element's
left edge is read back off the transform the layout wrote rather than measured,
so nothing in the frame reads layout out of the document.

---

## 2. Ascension's rank badge on the performer card

Drawn by Ascension, into the host, on exactly the cards the theme's own card
would carry a rating banner on. `PerformerCard.Overlays` renders a banner only
when `rating100` is truthy and `processPerformerCard` gives up without one, so
the host reproduces Stash's condition rather than inventing one.

**Nine canvas hosts against the same nine DOM cards**, injected row
`performers` sorted by name ascending, 1600 dark, reduced motion:

| | canvas | the theme's DOM card |
|---|---|---|
| cards mounted | 9 | 25 (a slick strip mounts its whole list) |
| cards carrying a badge | **3** | 3 |
| the same three, by id | 201, 873, 5 | 201, 873, 5 |
| badges on a card with no rating | **0** | 0 |
| rank text | 340, 347, 7 | 340, 347, 7 |
| Ascended score | 5.50, 5.06, 10.78 | 5.50, 5.06, 10.78 |
| tooltip | identical on all three | |
| badge width | 39.77, 38.59, 24.41 | 39.77, 38.59, 24.41 |
| badge height | 11.20 | 11.20 |
| computed font-size / weight | 11.2px / 700 | the same |
| x inside the card | within **0.02px** on all three | |
| right edge from the card's right | 8.70, 8.71, 8.70 | 8.68, 8.69, 8.68 |
| y inside the card | 1.40 higher | |
| **y from the card's BOTTOM** | within **0.01px** on all three | |

And on the rating-sorted row, five of five cards badged on both builds with
identical ranks (1, 2, 7, 8, 9), scores (11.60, 11.00 and 10.78 three times)
and tooltips, x within 0.02px and the right edge within 0.02px.

**The 1.40px on the y axis is the CARD, not the badge.** The canvas performer
card is 419.00 tall and the theme's DOM card is 420.41, so a bottom-anchored
read-out sits 1.41px lower on the DOM; measured from the card's own bottom
edge the two agree to 0.01px on every card. The height comes from
`cardHeightFor` in `grid/src/layout.ts`, which this lane did not touch and
which moves every drawn pixel of the row. Recorded as pre-existing, the way
grid-hosts recorded the same class of difference for the caption row.

**The badge keeps `pointer-events: auto`.** `13_plugins.css` sets it at three
classes, and winning that needs a rule on someone else's element, which is a
stylesheet change this lane does not make. It costs the card's own link a
30 x 11px box, and on the DOM card that same box is the country LINK rather
than the card's, so a click there does not open the performer on either build.
The grid's copy takes it off because the grid has a country anchor underneath
to protect; this row has none.

---

## 3. The performer popup and the tag popover on the scene card

Both opened by refract.js's own delegated listeners, on the hit layer's own
targets. The avatar anchor gains `stash-performer-link` and
`data-performer-name`; a new anchor over the drawn tag pill carries
`stash-tag-count` and the inline `.stash-tag-popup` the theme reads its chips
out of. Both wear the class and none of the paint: everything
`.stash-performer-link` and `.stash-tag-count` would paint or position is
taken off inline with `important` on our own elements, which is also why this
bundle's stylesheet is unchanged.

**The tag pill's rect comes from the same arithmetic the plate baked it with.**
`countBoxes` in `scene-plate.ts` was factored out of the baker so the target
and the picture cannot disagree; `countRects` is the hit layer's reader of it,
measuring text through a 1x1 context that paints nothing.

**Every scene card in the row, canvas against DOM, same run, reduced motion:**

| scene | canvas chips | DOM chips | item for item and href for href |
|---|---|---|---|
| 199187 | 10 | 10 | **identical** |
| 199186 | 57 | 57 | **identical** |
| 199185 | 9 | 9 | **identical** |
| 199184 | 8 | 8 | **identical** |
| 199183 | 22 | 22 | **identical** |
| 199189, 199188 | no tags, no pill | no tags, no pill | |

and on the user's own row, 199138 (15), 199126 (63), 199123 (2) and 199111
(56), all identical. The hrefs are `/tags/<id>`, which is where the DOM card's
chips go.

**Opened with a real pointer**, first fully visible card, 1600 dark:

| | canvas | the theme's DOM card |
|---|---|---|
| portal | `.refract-tag-popup-portal--show` | identical |
| chips | **10, identical list and hrefs** | 10 |
| box | 280 x 79.50 | 280 x 79.50 |
| background | `rgba(12, 12, 14, 0.96)` | identical |
| x | 662.98 | 663.03 |
| y | 214.73 | 215.22 |

and the performer popup on the same card:

| | canvas | the theme's DOM card |
|---|---|---|
| portal | `.refract-performer-name-tooltip-portal--card` | identical |
| content | `<img src="/performer/571/image">` plus `Serena Skye` | identical, byte for byte |
| box | 140 x 211.19 | 140 x 211.19 |
| x, y | 629.39, 74.44 | 629.39, 74.42 |

The 0.49px on the tag portal's y is the pill it anchors to: the canvas draws
its own tag pill 0.47px higher and 0.95px narrower than the DOM's (the plate's
text metrics against the browser's, pre-existing), and the two pills' RIGHT
edges agree to 0.04px. The target sits on the pixels the user aimed at, which
is the pill the canvas drew.

**Neither popover moves the drawn card.** The rects are the same rects that
were there before, in the same places; the tag anchor is a new one over a pill
that previously had no target at all. The whole-frame proof is in section 5.

### They open on focus, which the theme's own card does not do

Both of refract.js's popovers are opened by a delegated `mouseover` and closed
by a delegated `mouseout`, and neither has a keyboard path: on the theme's own
card the tag list and the performer picture are unreachable without a pointer.
Both handlers early-out only when `e.relatedTarget` is inside the element they
matched, so a `mouseover` carrying NO related target reads as an arrival from
outside exactly as a real pointer's does. The targets turn their own focus and
blur into that crossing, which is the same door `hosts.ts` uses on the grid's
tag chip.

Measured with `PROBE_KEYBOARD=1` so Chrome has seen a keyboard event, then
scripted steps:

| step | canvas | the theme's DOM card |
|---|---|---|
| `focus()` on the tag pill | `refract-front-sub refract-front-tags stash-tag-count` | `stash-tag-count` |
| the portal 900ms later | **shown, that card's list** | **not shown** |
| `blur()`, 900ms later | **not shown** | not shown |
| `focus()` on the avatar | `Serena Skye` | `Serena Skye` |
| the tooltip 900ms later | **shown, same picture and name** | not shown |

This is the canvas ahead of the DOM card rather than behind it. The DOM card
could take the same treatment; that is a ruling, not a fix this lane can make,
because it is refract.js.

**The hover bridge had to be let out of its own box.** `b1c0d38`.
`.stash-tag-count::after` is an invisible 14px strip above the pill with
`pointer-events: auto`, so a pointer travelling from the pill up to the
popover never leaves the pill and the popover never closes underneath it. This
bundle's own `.refract-front-sub` rule is `overflow: hidden` and was cutting it
off; the DOM badge has no such rule, and none of these targets has content to
clip.

---

## 4. Advanced Rating's heart on the scene card

Appended by the plugin to the host, revealed by the theme's own
`.scene-card:hover` rule, because the host is an ancestor of everything the
pointer lands on.

**Every scene card in the row, canvas against DOM:**

The card under the pointer is found with
`document.elementFromPoint(x, y).closest('.scene-card')`, not by picking the
first visible card: an expression that picked by index answered for a card the
pointer was not on and read `:hover false` on both builds, which is a way to
convince yourself of a fault that is not there.

| | canvas | the theme's DOM card |
|---|---|---|
| hearts on the row's cards | **8 of 8** | 75 of 75 |
| `data-scene-id` | the card's own, on all 8 | the same |
| box | 28 x 28 | 28 x 28 |
| **dx and dy inside the card** | **0.00 and 0.00** on all 8 | |
| opacity at rest | 0 | 0 |
| opacity with a real pointer on the card | **1** | 1 |
| `.scene-card:hover` under the pointer | **true** | true |
| absolute box under the pointer | 962, 163.55, 28 x 28 | 962, 163.55, 28 x 28 |
| background, colour | `rgba(0,0,0,0.55)`, `rgba(255,255,255,0.88)` | the same |

stash-multiview's `.mv-add-btn` finds the same host and appears beside it,
which is not this lane's ruling to meet but is the same door.

**The click is the plugin's own and the guard swallowed it.** A real press and
release on the heart, both builds, with `window.alert` captured so a blocked
write could not hang the run:

```
sceneUpdate($input: SceneUpdateInput!) { sceneUpdate(input: $input) { id } }
variables: { input: { id: "199187", tag_ids: ["20","14","683", ...
```

Identical on the canvas and on the theme's page: the plugin read the scene's
tags, built its favourite write, and the guard answered it. Zero alerts, so
nothing downstream threw. No favourite reached the database from either run.
---

## 5. What did not regress

All on the final build, through the dev plugin, the user's own three rows
unless a fixture is named.

### The row still moves the same way

The head card and its index after a gesture, both builds, every width. The
drag is `PROBE_DRAG`, a real pointer press, move and release; the arrows are
`PROBE_ACTIONS` clicking the row's own `.slick-next` and `.slick-prev`.

| width | gesture | canvas | the theme's carousel |
|---|---|---|---|
| 1440 | drag back 360 | **198740, index 24** | 198740, index 24 |
| 1440 | drag forward 360 | **199111, index 3** | 199111, index 3 |
| 1440 | next arrow | **199111, index 3** | 199111, index 3 |
| 1440 | prev arrow | **198740, index 24** | 198740, index 24 |
| 968 | drag back 360 | **198740, index 24** | 198740, index 24 |
| 968 | drag forward 360 | **199123, index 2** | 199123, index 2 |
| 390 | drag back 320 | **198740, index 24** | 198740, index 24 |
| 390 | drag forward 320 | **199126, index 1** | 199126, index 1 |
| 390 | next arrow | **199126, index 1** | 199126, index 1 |
| 390 | prev arrow | **198740, index 24** | 198740, index 24 |

Twelve gestures, twelve agreements, zero errors in any run. The drag still
belongs to the row: the host is a new ancestor between the hit rect and the
`.slick-list` that listens for `pointerdown`, and `pointerdown` bubbles
through it.

### The hover preview still runs

A real pointer onto a card, then down onto the scrubber strip, then off:

| | reading |
|---|---|
| preview active on the card | **true**, scene 199126 |
| source | `/scene/199126/preview` |
| attached, drawn, loaded, paused | true, true, true, **false** |
| the frame's mean luminance against the cover's | **162.3** against 102.7 |
| after moving onto the strip | still active, still drawn, time 3.01 |
| after leaving the card | **active false, attached false, drawn false** |

A frame 60 grey levels off the cover is a video frame rather than a still, and
it detaches when the pointer goes, which is the whole contract.

### Determinism

**The three-row page, 1440x1520:** three rows, three canvases, canvas rows
`[0, 1, 2]`, no fallback row, the log's row lines `0, 1, 2` in order with no
duplicate, no row that says it drew without a canvas or the reverse, node count
1008, zero horizontal overflow, zero errors.

**The eleven-row page (the injected fixture), five cold loads at 1440x1520:**

| | run 1 | run 2 | run 3 | run 4 | run 5 |
|---|---|---|---|---|---|
| rows | 11 | 11 | 11 | 11 | 11 |
| canvases | 8 | 8 | 8 | 8 | 8 |
| canvas rows | 0-7 | 0-7 | 0-7 | 0-7 | 0-7 |
| fallback rows | 8, 9, 10 | 8, 9, 10 | 8, 9, 10 | 8, 9, 10 | 8, 9, 10 |
| log indices | 0-10 in order | the same | the same | the same | the same |
| duplicate lines | 0 | 0 | 0 | 0 | 0 |
| overflow | 0 | 0 | 0 | 0 | 0 |
| errors | 0 | 0 | 0 | 0 | 0 |

### The widths, lite and light

| | 1440 | 968 | 807 | 600 | 390 | lite 1440 |
|---|---|---|---|---|---|---|
| canvases | 3 | 3 | 3 | 3 | 3 | 3 |
| card hits | 24 | 20 | 18 | 16 | 15 | 24 |
| sub-targets | 25 | 19 | 17 | 16 | 16 | 25 |
| favourite buttons | 16 | 14 | 12 | 12 | 10 | 16 |
| row heights | 282.8, 509.8, 509.8 | the same | the same | the same | 263.19, 490.19, 490.19 | the same as 1440 |
| horizontal overflow | 0 | 0 | 0 | 0 | 0 | 0 |
| errors | 0 | 0 | 0 | 0 | 0 | 0 |

Lite reads its own signature, `tRl-s...`, and the body carries `refract-lite`
beside `refract-owned-front`. **Light mode is unchanged by this lane**: the
page refuses the whole surface there (`pageUnsupportedReason`), and at
1440x1520 light it draws 0 canvases and 0 hit rects, the body carries
`refract-light` and NOT `refract-owned-front`, and the theme's own 270 DOM
cards are what a user sees, their own hearts and badges and popovers included.
Zero errors, zero overflow.

### The targets, and the two overlaps that were already there

At 1600 the row's own hit layer is 77 targets: 26 card rects, 8 studio
corners, 9 avatar circles, 8 tag pills, 8 Advanced Rating hearts and 18
favourite buttons. The browser's own hit test at each target's centre returns
that target on **40 of 40** of the ones inside the viewport, at 1600, 968 and
390 alike, and no target's centre belongs to another.

Two pairs of boxes do overlap, and both overlap on the theme's card too:

- **The heart and the studio corner**, measured on both builds at 1600 and at
  390, in the card's own coordinates:

  | | canvas | the theme's DOM card |
  |---|---|---|
  | the heart's box | **285, 7, 28 x 28** | 285, 7, 28 x 28 |
  | the studio target's box | 183, 9.8, 127.19 x 50 | 182.02, 10.8, 127.19 x 18.98 |
  | they overlap by | 634.7 | 459.5 |
  | what the hit test returns at the heart's centre | the heart's own `<svg>` | the same |

  The plugin puts its heart in the studio's corner on both builds and wins its
  own centre on both, because it is the later sibling. The canvas's overlap is
  the larger only because this bundle's studio TARGET is a fixed 50px-tall
  corner where the DOM's is the logo picture's own 18.98px box: that rect
  predates this lane and is not the heart's doing.
- **Two avatar circles.** 26px circles at a 17px pitch, which is the DOM's own
  `margin-left: -9px` overlap, 234 square pixels of it, by design.

### The cost at rest

Two instruments, because "cost" is two questions. The wall clock between
consecutive rAF callbacks with nothing touching the page is the frame cost the
ruling means; the style-recalculation probe (a custom property on
`documentElement` and a `body.offsetHeight` read, thirty times, the
measurement CLAUDE.md's open issue specifies) is what a card-shaped element
would show up in, because every rule the theme aims at a card now has more
elements to be matched against. 1440x1520, the user's own three rows, two runs
each; the "before" build is `entity-pages`' committed `pages-front/dist` put
through the SAME dev plugin by `deploy.py base`, so it is not a run with no
plugin. It read back the old four-clause gap line, which is how the swap
proves itself.

| | document nodes | hosts | recalc x30, median of four | **rAF median** | rAF p90 |
|---|---|---|---|---|---|
| the canvas before this lane | 444, 444 | 0 | 90.5, 84.4 ms | **2.8, 2.8 ms** | 2.9, 2.9 ms |
| the canvas after | 1014, 1006 | 24 | 191.3, 190.1 ms | **2.8, 2.8 ms** | 2.9, 2.9 ms |
| the theme's DOM rows | 27818, 27797 | n/a | 10382.7, 10047.2 ms | 116.7, 122.2 ms | 138.8, 136.1 ms |

**The frame cost at rest is unchanged**: 2.8ms median and 2.9ms p90 on both
canvas builds, against the theme's rows' 116.7 to 122.2ms. Nothing this lane
added runs per frame; the per-card transform it removed from `placeHits` was
already inside the row's own rAF.

**The style-recalculation cost roughly doubles, 90.5 to 191.3ms**, and that is
the price of the cards existing in the DOM at all: 24 host elements wearing
the theme's whole card class anatomy, plus the badges, hearts and buttons
three plugins hang on them, about 570 nodes in total. It is the same price the DOM
rows pay for the same controls, and they pay 10,047ms for the page. The scene
grid's F6 separated the two halves on its own surface and found the host
itself free and the third party's buttons about 4ms a pass per 45 cards; that
split was not re-measured here, because it needs a build variant with the
class removed and this lane has no such build.

### The tab stops nobody can see

| | canvas | the theme's DOM rows |
|---|---|---|
| tabbable elements, 1600 | **373** | 5409 |
| of those, entirely outside the strip | **4** | 1274 |
| what they are | the Advanced Rating heart on four clipped cards | every control on every clipped slide |
| tabbable elements, 390 | **290** | 5343 |
| outside the strip | **4** | 1326 |

The row's own rects are taken out of the tab order per element when they leave
the strip, and always were. The four that are left are the plugin's own
button, which this lane does not write to; the DOM rows have the same
elements in the same state, 300 times over.
---

## 6. The switch's list

`knownGaps` in `pages-front/src/settings.ts` named four things. Three are gone
and the fourth is another lane's:

```
[refract-fa] not drawn yet: the performer card's flip tab
```

The plugin-list query that decided whether to print the Ascension line went
with it: it existed to ask whether a badge was missing, and the badge is
drawn by Ascension itself wherever Ascension is installed. `loadPluginList`,
`ascensionPresent` and the `ascension` argument are removed, so the page now
makes ONE guarded query rather than two, which is `loadContinueDefault`.

**refract.js needs no change from this lane.** The Home page rows switch's own
help text never listed gaps; it says "Scene and performer rows only", which is
still true. (The Performer list switch's four-clause list is still ahead of
its code; that is grid-hosts' open item, not this one's.)

---

## Closing checks

- **No writes escaped.** After the last run the server's
  `{ configuration { ui } }` holds ten top-level keys and 52 under `refract`,
  and **none** of `faFront`, any `own*Page`, any `webgl*` or any other lane's
  preview key. `frontPageContent` still has its three entries, against the two
  every fixture run injected. `ratingSystemOptions` is still
  `{starPrecision: tenth, type: stars}`. The user's own values are the ones
  the prescripts pinned AGAINST and they are intact: `refract.pcPills` still
  `rating,age,o,scenes`, `refract.liteMode` and `refract.lightMode` still `0`
  (the lite run pinned 1), `refract.accent` still `purple`,
  `refract.flourish` still `extravagant`, `refract.perfCardStyle` still
  `refract`, `refract.pcHideScore` still `1`, `refract.pcCountryMode` still
  `name`.
- **No entity was written**, including by the plugin whose button this lane
  clicked on purpose. Scene 199187 still has its ten tags, no favourite tag
  among them, `o_counter` 0 and no rating. Performers 201, 873 and 5 still
  read `rating100` 50, 46 and 98 and `favorite` false, false, true.
- The only operations any run swallowed were stash-tv's own
  `ConfigurePlugin`, refract.js's own settings sync, and the one `sceneUpdate`
  section 4 asked for.
- `node --check refract.js` and `bash tools/lint/run.sh refract.js` exit 0
  before every commit; `tsc --noEmit` clean in `pages-front`; the Vite build
  clean; `pages-front/dist` committed with its source.
  `pages-front/dist/refract-front.css` is byte-identical to the committed
  copy, because this lane added no CSS rule.
- **The dev plugin has been removed**, and `mutation { reloadPlugins }` run so
  the server forgets it. The theme's deploy directory reads the same
  fingerprint, `9adb44f2c2e2`, as it did on this lane's first run.
- **`entity-pages` moved while this lane ran** (grid-back and scenegrid-tilt
  merged into it at 07:58) and is merged forward here, because this bundle
  bakes the shared plate out of `grid/src` and its committed `dist` has to be
  built against the `grid/src` that ships. Rebuilt after the merge, the bundle
  is **byte-identical**: the plate's changes are `export` keywords for
  `back.ts` and nothing this bundle draws moved, so every number above was
  measured on the build that is committed.
- **The tools junction and `pages-front/node_modules` are links**, not copies:
  `tools/` is a junction to the main tree's and `node_modules` a junction to
  the main tree's `pages-front/node_modules`, both because they are gitignored
  and do not follow a worktree. Neither is committed.

---

## What is left, and what needs the overseer

1. **The card's back is the fourth gap** and is the grid-back lane's. Nothing
   here touches it.
2. **The theme's own DOM card has no keyboard path to either popover**, and
   the canvas row now has one. That is the canvas ahead of the DOM card, the
   same way grid-hosts left the performer grid's tag list ahead of the DOM
   performer card's. Both are one change to refract.js's own delegated
   handlers: they already accept a crossing with no related target, so
   listening for `focus` and `blur` beside `mouseover` and `mouseout` would
   give every card in the theme the same reach. A ruling, not a fix this lane
   can make.
3. **The scene-card host is this bundle's and the scene grid's is
   `grid-scenes`'**, because that one states its neutralising in a stylesheet
   and this one may not add a rule. The performer host is already shared
   (`grid/src/hosts.ts`). They should become one module when a third caller
   wants a scene card's anatomy, and the merged one should carry BOTH lessons:
   inline `important` for what a stylesheet would otherwise win, and a
   separate positioner for what another script's inline write would otherwise
   clobber.
4. **`captionRowH` and `badgeRow` are copied out of `grid/src/grid.ts`**,
   which does not export them. Two lanes now hold the same twelve lines. The
   honest fix is one line of `export` in that file, which belongs to whoever
   owns it.
5. **The canvas performer card is 419.00 tall where the theme's DOM card is
   420.41**, so everything anchored to the card's bottom sits 1.41px higher.
   It is `cardHeightFor` in `grid/src/layout.ts`, it moves every drawn pixel
   of the row, and it is the only axis on which the Ascension read-out does
   not agree with the DOM's to a hundredth of a pixel.
6. **This bundle's studio target is a fixed 50px-tall corner** where the DOM's
   is the logo picture's own box, 18.98px on the card measured. It predates
   this lane; it is recorded because the Advanced Rating heart now sits inside
   that corner and the two boxes overlap more here than they do on the DOM.
