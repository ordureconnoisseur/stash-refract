# Review round 5: the WebGL studio, tag, group, gallery and image grids, on by default

Reviewed on the deployed 1.25.0 candidate in
`C:\Users\ethork\.stash\plugins\refract\`, whose `DEPLOYED_FROM.txt` names
`entity-pages e95e56f` at 10:33. Before any measurement all 43 deployed
`.js`, `.css`, `.yml` and `.woff2` files were compared against the blobs at
`entity-pages` `e95e56f` with `\r` stripped from both sides: **43 identical,
0 different, 0 not in the tree**. `refract.js` alone fingerprints
`1dfcb951511c`, the bundle under review
(`grid-entities/dist/refract-entitygrids.js`) `e8a41946e289`, and the harness
reported the same build, `17f0074e7687` (refract.js plus every `css/*.css`),
on every one of my runs.

One server: the user's own library behind the auth proxy on **:9998**, read
only. Probe port 9244, `PROBE_LANE=review5-entitygrids`, a copy of
`tools/measure/probe.js` and `tools/measure/stamped.sh` with 9223 changed to
9244 and nothing else, plus `tools/measure/entity/` beside them because
`stamped.sh` reads `entity/pre-light.js` from its own directory. No private
probe feature was written: the pointer work is the shared `PROBE_HOVER` and
`PROBE_ACTIONS`, the clicks the shared `PROBE_CLICKS` and `PROBE_ACTIONS`,
the keys the shared `PROBE_KEYS` and `PROBE_KEYBOARD`, the widths the shared
dimension argument and `PROBE_RESIZE`, the conditions the shared
`PROBE_MEDIA`, and the accessible names the shared `PROBE_AX_SEL`.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js`, then any condition prescript, then **at most one** seed.
**The primary runs carry no seed at all**, which is this round's point: the
key is unset, `localStorage.getItem('refract.webglEntityGrids')` reads `null`
on every one of them, and the grid draws. The `-off` seed is used only for
the theme comparison.

Two read-path fixtures were needed and are reproduced from the lanes that
wrote them (`pre-fx.js` from `docs/briefs/entitygrids-inventory`,
`pre-relfx.js` from `docs/briefs/entitygrids-hosts`): nothing on this library
has a gallery or image whose studio carries its own logo, an image with a
preview clip, a tagged studio, a tagged gallery, or a group with tags, scenes
or a container. Both rewrite the GraphQL response in the browser before
Apollo caches it, so the DOM card and the canvas card are handed the same
record. Every fixtured figure below carries the fixture's own count
(`__egFixture` / `__egRelFixture`), so a run that measured an unrewritten
page cannot be mistaken for one that measured a rewritten one. Nothing was
written on the server or in browser storage.

`{ configuration { ui } }` on :9998, read after the runs: **52** `refract`
keys, **no `own*` key and no `webgl*` key** at the top level or under
`refract`, and `lightMode`, `liteMode` and `accent` absent. Nothing to
remove.

The only body the guard swallowed on any run is stash-tv's own
`ConfigurePlugin`, one per load ("swallowed: 1"). That swallow is also the
only `console.error` on any run: Apollo complains that the stubbed
`{"data":{}}` reply is missing `configurePlugin`. It is the rig's, it appears
with the switch off as well, and it is not a finding.

Nothing in the repo changed but this file. Nothing was deployed.

## 1. Verdict

Three of the five lists are ready to be the default and two are not: on
studios, tags and groups the canvas now draws everything the theme's own card
draws, the tilt and its glare and both hover fades included, to within a
tenth of a pixel and a grey level, and it is ahead of the DOM card on the
keyboard and on the hit targets; but **the image list drops Stash's only
route into the lightbox** and the gallery list drops the control Stash puts
over a gallery's cover. What would embarrass the author first is that:
`ImageCardGrid` is handed an `onPreview` callback and passes it to all 40
cards, a real click on the magnifier it draws takes the document from 0 to
**59** `Lightbox` nodes, and on the canvas the selector finds nothing, the hit
layer holds no such target, and the same click leaves the document at 0 -
while the switch's help text says "Same cards, same toolbar, same filters"
and names nothing missing. Second is the image card's chin, drawn 16.1px
below the theme's on every card in a row whose titles are not all the same
length, which is 8 of the first 10 cards on a real route and takes a click
target with it, from a comment in `spec.ts` citing a CSS rule the image card
does not have; and third, the gallery cover's scrubber, 39 live nodes on the
DOM grid and none on the canvas.

## 2. Re-verification, by round 4's own steps and numbers

My number is beside the lane's in every row. `/studios?perPage=250` at 1440
dark unless a row says otherwise.

### Round 4's findings, which are entitygrids-fixes-4's one to five

| # | Round-4 finding | Status | Measured here |
|---|---|---|---|
| N1 | The theme tilts a card in 3D under the pointer and sweeps a glare across it; the canvas draws neither | **Closed, and drawn rather than named** | Real pointer at (60, 200). The canvas's own corner readout is TL `8.409, 133.691`, TR `295.151, 136.250`, BR `291.987, 429.407`, BL `11.736, 434.273`, a bounding box of `8.409, 133.691, 286.742 x 300.582`; the DOM card's rect at the same pointer is `8.41, 133.67, 286.75, 300.59` with `matrix3d(1.03733, -0.00464, -0.07439, ...)`. Every axis within **0.03px**. Glare: canvas opacity **0.03306** against the DOM inner layer's **0.03237**, the canvas's own normalised `at` of `0.1615, 0.2059` giving exactly `((x + y) / 2) * 0.18`. Round 4's byte-identical drawn card (mean absolute difference 0.000 at two pointer positions) is gone |
| N1b | Per card type, and no glare on an image card | **Confirmed** | Corner bounding box, canvas against DOM at (60, 200): tag `8.583, 134.355, 286.401 x 282.554` against `8.579, 134.337, 286.415 x 282.529`; gallery `8.368, 133.513, 286.823 x 305.344` against `8.361, 133.490, 286.841 x 305.346`; image `8.371, 133.522, 286.825 x 305.177` against `8.362, 133.496, 286.839 x 305.182`. On `/images` the DOM carries **zero** `.stash-tilt-glare` nodes and the canvas reports `glare.size` **0.00** with `glareParts` **0**; on `/galleries` the DOM carries 40 glare nodes at inner opacity 0.03209 and the canvas reports 0.03284 over a 546.4 square |
| N2 | The canvas lifts a hovered card 2px no rule applies, and the hit layer does not follow the hover | **Closed** | The lift is gone: N1's top edge is 133.691 against the DOM's 133.67, not 2.4px high. The targets follow, `/studios?q=vixen` at 1440 with a real pointer on card 0: scene chip canvas `78.73, 386.66, 21.53, 24.96` against the DOM's `79.03, 386.58, 21.85, 24.91`; performer chip `107.54, 386.66, 21.53, 24.96` against `108.13, 386.57, 21.83, 24.90`; O chip `136.37, 386.66, 92.07, 24.96` against `136.19, 386.55, 91.97, 24.92`; hit rect `11.54, 161.19, 284.11, 314.08` against `11.15, 160.75, 284.82, 314.20`. Round 4 read the three chips identical hovered and at rest to the hundredth while the picture moved; they now move with it |
| N3 | A count chip clicked during a selection toggles the card here and follows its link on Stash | **Closed** | `/studios?q=vixen`, real clicks at (41, 194) then (92, 396). The canvas ends on `/scenes?c=(%22type%22:%22studios%22,%22modifier%22:%22INCLUDES%22,%22value%22:(%22items%22:%5B(%22id%22:%222343%22,%22label%22:%22Pole%20Vixens%22)%5D,%22excluded%22:%5B%5D,%22depth%22:0))&sortby=date`, character for character the URL the fix lane quotes and the one the DOM grid leaves for |
| N4 | In lite mode the theme freezes a card's hover and the canvas still scales and lifts it | **Closed** | `pre-lite.js`, real pointer at (150, 300). Canvas hovered card `17, 142.14, 273.19, 285.91`; DOM `17.03, 142.14, 273.19, 285.89` with `transform: none`. Both are the resting box. Glare nodes 0 on both, canvas tilt `active: false`, `renders: 0` |
| N5 | Under reduced motion the theme still scales a hovered card and the canvas does not | **Closed, the canvas now follows the CSS** | `pre-rm.js` before the first script plus `PROBE_MEDIA`. Canvas `11.54, 136.42, 284.11, 297.34`; DOM `11.57, 136.42, 284.11, 297.33` with `matrix3d(1.04, 0, 0, ... 1.04 ...)`, scale only. Glare nodes 0 on both, canvas tilt `active: false`. The underlying question, whether a hovered `.grid-card` should scale for a user who asked for less motion, is `03_cards.css`'s and stays on the ledger |

### Round 4's re-verification of round 3, spot-checked again

| # | Finding | Status | Measured here |
|---|---|---|---|
| R1 | The studio overlay flips its ink with the mode | **Still closed** | Measured through the fade work below: on `/images` filtered to studio 2358 at 1440 dark the overlay's own clip reads **79.95** on the canvas against the DOM's **80.32** at rest, and with the logo fixture **104.89** against **104.53**. Sub-grey-level agreement over the box that carries the ink, in the form Stash picks for that record |
| R2 | The studio card's O counter is white and 65px too narrow | **Still closed** | `/studios?q=vixen` at 1440. O chip box canvas **88.53 x 24 at (137.03, 384.03)** against the DOM's **88.55 x 24 at (136.84, 384.02)**; count-row extent card 0 canvas 81.61 to 225.56 against 81.84 to 225.39 |
| R2b | The count row wraps at 390 | **Still closed** | `/studios?q=vixen` at 390. Card 0's three chips, canvas `(81.73, 321.48) (109.44, 321.48) (61.67, 352.48)` against the DOM's `(81.44, 321.47) (109.44, 321.47) (61.17, 352.47)`: two on one line and the O counter on a second, on both. Card heights 302.80 against 302.78 |
| R3 | The card's right rim is smeared half a device pixel outward | **Frame bake still closed; the fractional-position half still open** | Column means over y = 200 to 400, `/studios?perPage=250` light: x=17 (left edge) **225.31 on both**; x=289 canvas **223.12** against 222.12; x=290 **239.50 on both**; x=572 canvas 223.24 against 222.24. Card 2's fractional right edge at x=856 reads canvas **233.41** against the DOM's 237.46 in light and canvas **24.92** against **12.91** in dark. The ledger row stands |
| R4 | The hover glow is absent outside the card | **Still closed** | Real pointer at (150, 300), greys in the gutter just outside the hovered card over y = 250 to 350: x=297 canvas **25.80** against 26.80, x=298 **25.68** against 26.41, x=299 **25.28** against 26.08, x=302 **34.09** against 35.95, x=304 **34.94** against 36.66. Within 1.8 grey levels everywhere, the residual being the `--shadow-2xl`-added row on the ledger |
| R5 | Count chips are inert spans outside the tab order | **Still closed, and now more than closed** | A 50-press Tab walk on `/images?perPage=40` with a `focusin` recorder. Both builds share the same **40 pre-grid stops**, element for element and box for box. The canvas then gives, per card, `A.refract-eg-hit`, `BUTTON.refract-eg-check`, then one `BUTTON.refract-eg-count` per chip, every stop at `rgb(192, 132, 252) solid 2px` with `outline-offset 2px` and `:focus-visible` true. See "what passed" for the focus behaviour the DOM card cannot match |
| R6 | Thumbnails softer than the DOM's | **Reproduced** | Mean absolute first difference per axis inside the picture box inset 4px, canvas over DOM, page one at 1440 dark. `/tags?perPage=250`, picture box `45.03, 170.14, 217.19 x 130.31`: the two photographic covers read **0.853 / 0.842** and **0.817 / 0.766**, the three flat generated covers 0.999 to 1.002. `/images?perPage=40`, picture box `24.03, 149.14, 259.19 x 240`: **0.924** to **0.992** over five covers. The ledger's named floor is 0.790; my worst reading is **0.766**, on a cover the row does not name, so the row is if anything slightly optimistic |
| R7 | `lightMode`, `liteMode` and `accent` had appeared on the server object | **Still gone** | 52 `refract` keys, no `own*`, no `webgl*`, those three absent, read after every run |

### The earlier rounds

| # | Finding | Status | Measured here |
|---|---|---|---|
| F1 | Mouse cannot enter selection mode | **Closed, and the canvas is now the easier of the two to hit** | `/studios?q=vixen`: a real click at (41, 194) selects card 0 on the canvas and Stash's own toolbar reads **1**; a click on card 1's body reads **2**; a click on card 2's body reads **3**; clicking the checkbox twice ends selection mode and the filter controls come back. The same click sequence on the DOM grid selects nothing and navigates to `/studios/2050/scenes`, and the reason is measurable rather than a rig artefact: with a real pointer at (41, 194) the DOM card is tilted, its checkbox's projected box is `23.94, 177.14, 19.11, 19.02` and `document.elementFromPoint(41, 194)` returns **`IMG.studio-card-image`**, because a point inside a 3D-transformed element's bounding box can be outside its projected quad. At the same point the canvas returns **`BUTTON.refract-eg-check`**. Driving the DOM checkbox by its own resolved centre does select it (toolbar 1), so Stash's behaviour is intact; it is simply harder to hit while the card leans |
| F4 | The last partial row is left-aligned | **Closed** | `/studios?q=vixen` at 1440, the sixth card alone on row 2: canvas `583.39` against the DOM's `583.41` |
| N8 | The 44px floor reaches two of four canvas controls | **Unchanged, as stated** | Checkbox 44 x 44, favourite 44 x 44, count chips 20.7 to 88.53 x 24; Stash's own are a 17.5 x 17.5 checkbox and a 39.19 x 30.5 favourite |
| N9 | The favourite writes outside Apollo | **Not re-exercised** | No favourite was sent this round |

### The inventory the four build lanes named, item by item

| Item | Lane | Status | Measured here |
|---|---|---|---|
| The 3D tilt and its glare | entitygrids-tilt | **Drawn** | N1 and N1b above |
| No glare on an image card | entitygrids-tilt | **Drawn correctly** | `/images` at 1440: DOM 0 glare nodes, canvas `glare.size` 0.00 and `glareParts` 0, and the card still leans (corner box within 0.03px) |
| The studio overlay's hover fade, name form | entitygrids-tilt | **Drawn** | `/images` filtered to studio 2358, 1440 dark, reduced motion, clip `205, 142, 90 x 40`. Canvas rest **79.95**, hovered **87.46**, after leaving **80.01**; DOM rest **80.32**, hovered **86.79**, after **80.32**. Hovered divergence **0.67** of a grey level, and both builds move in the same direction |
| The studio overlay's hover fade, logo form | entitygrids-tilt / inventory | **Drawn** | Same route with `pre-fx.js` (40 records rewritten, clips off), clip `165, 145, 125 x 45`. Canvas rest **104.89**, hovered **100.64**; DOM rest **104.53**, hovered **100.81**. Hovered divergence **0.18**, and the region darkens on hover on both, because the logo is brighter than the photograph under it |
| The studio overlay's LOGO form itself | entitygrids-inventory | **Drawn, at the DOM's own box** | The DOM's fixtured `<img>` is **109.27 x 50 at (171.16, 151.94)**, `object-fit: contain`, computed `object-position: 50% 0%`, natural 288 x 86, which is the box that lane predicted to the hundredth. Over a 125 x 45 clip the two builds read 104.89 and 104.53 at rest |
| The animated image preview | entitygrids-inventory | **Drawn** | `pre-fx.js` (40 logos, 4 clips), a real pointer onto each of five cards in turn. Four of four played: `active/drawn/loaded/attached` all true, frame luminance **136.46 / 65.59 / 154.60 / 188.17** against cover luminance 93.24 / 59.41 / 123.36 / 114.27. The fifth card, which has no clip, reports `index: -1`, nothing attached, nothing drawn. Leaving returns `index: -1`, and the card's crop is **byte-identical to its rest crop** (109.79 both). `<video>` elements in the document: **0** at every one of seven checks, against the DOM's **4** on the same route; document nodes **872** against **2111**. The empty-frame guard's counter went 0, 93, 123, 123, so 93 black opening frames were refused on the clip that opens black and none after the first real frame |
| The count row's eleven hover popover lists | entitygrids-hosts | **All eleven confirmed, item for item and href for href** | The table in "what passed" |
| The lists open on FOCUS | entitygrids-hosts | **Confirmed, and the DOM card cannot** | Below |
| The rating banner's hover fade | entitygrids-hosts | **Drawn** | `/studios?sortby=rating&sortdir=desc&perPage=40`, clip `10, 135, 90 x 90`, reduced motion. Canvas rest **50.0643**, hovered **42.0165**, after leaving **50.0643**; DOM rest **50.4805**, hovered **41.1111**, after **50.4805**. Hovered divergence **0.91** of a grey level; rest and after are identical to four decimals on each build. The DOM banner reports computed `opacity: 1` at rest with `transition: opacity 0.5s` |
| The hover leak | entitygrids-hosts | **Closed** | Real pointer to card 0's count chip at (92, 396), then to (1380, 60). 1.2 seconds later: `.refract-eg-hovering` on **0** targets, tilt `active: false`, and card 0's hit rect back at its resting `17, 142.14, 273.19, 285.91`. The DOM card reports no `:hover` |
| The console's not-drawn line | entitygrids-hosts | **Gone on every route** | `/studios`, `/studios?perPage=250`, `/tags`, `/tags?perPage=250`, `/groups`, `/galleries`, `/images`, `/studios/1026/galleries`, `/studios/1026/images` and `/studios/505/childstudios`, dark and light: exactly one line per route, `[refract-entitygrids] <kind>: drawing the WebGL grid`, and **no "not drawn" line anywhere** |
| The switch help text | fixes-4 / inventory / tilt / hosts, all four asked for a rewrite | **Rewritten, and now says nothing is missing** | `refract.js` reads "Draw those five lists in one piece instead of a card at a time. Same cards, same toolbar, same filters. Takes effect the next time one of those lists loads." New finding 1 is about that first claim |

## 3. New findings, ranked by how often a user would hit them

### 1. The image list loses Stash's only way into the lightbox, and the gallery list loses the cover scrubber. Build, P6.

**Steps.** `/images?perPage=40`, 1440, dark, no seed. Hover card 0, then
click the magnifying glass over its cover. Switch off, same click.

**What happened.** Stash's `ImageCardGrid` is handed an `onPreview` callback
and passes it to every card that is not part of a selection;
`ImageCard.Image` then renders `.preview-button` over the cover, and
`08_misc_mid.css` takes its glyph from `opacity: 0` to `opacity: 1` on
`.grid-card:hover`, so it is a hover affordance the theme itself dresses.
Measured on the DOM build: **40** `.preview-button` nodes on a 40-card page,
card 0's button box `138.22, 491.61, 30.80 x 35.05`, and a real click on it
takes the document from **0** to **59** `Lightbox` nodes with the route
unchanged. On the canvas build the same selector reports NOT FOUND, the hit
layer over 25 cards holds exactly `A.refract-eg-hit` x25,
`BUTTON.refract-eg-check` x25, `BUTTON.refract-eg-count` x26 and
`DIV.refract-eg-chip-stage` x25 and nothing else, and after the same
attempted click the document still reports **0** Lightbox nodes.

The gallery list is the weaker half of this and is stated separately, because
what I could prove there is less. Stash's gallery card carries **no**
magnifier on this server (0 `.preview-button` nodes on a 40-card page) but it
does carry the cover scrubber: **39** `.preview-scrubber` nodes, each
`position: absolute`, `pointer-events: auto`, holding
`.hover-scrubber > .hover-scrubber-area + .hover-scrubber-indicator`, and
`document.elementFromPoint` at its own centre returns the scrubber itself, so
it is the element under a pointer crossing a gallery cover. The canvas has
none of them, and the only target over a gallery cover is the card link.
What I could NOT do is demonstrate the interaction: a real pointer walked
across card 1's cover in ten 20px steps left the displayed image unchanged on
the DOM build too. So the gallery claim here is "a control Stash puts under
the pointer is gone", not "a behaviour the user had is gone"; see section 6.

**What should happen.** P6: nothing Stash could do before a redesign may
become impossible after it. On a library of 394,009 images, opening the
lightbox from the list is the gesture the image list exists for, and the
canvas has no equivalent and no substitute. The patch point already hands the
bundle the callback (it arrives in `inner`, which `InsteadProps` types as
`[key: string]: unknown`), so this is a hit target and a drawn glyph rather
than a new mechanism. P6's second half is the design one: if it is not going
to be drawn, the switch copy has to stop saying "Same cards", because that
sentence is now the only place a user could learn what they lost, and it says
nothing.

**Cost.** Every image list, on first load, for every user. It is the one
thing on this surface a user would notice without a screenshot pair and
could not work around from the grid.

**Aside, the DOM's own rather than this bundle's.** The magnifier's box sits
BELOW its card: card 0 spans y 142.14 to 432.41 and the button's box is
y 491.61 to 526.66, over the row beneath. `.preview-button` is
`position: absolute; height: 100%` and is resolving against the wrong offset
parent under the theme. It belongs to a CSS lane, and it makes the affordance
worse on the DOM card rather than better.

**One note on the source I quote.** The server is **v0.31.1**; the checkout at
`C:\Users\ethork\Projects\stash-fork` is `latest_develop-112-g0a79b3b7`, so
the `ImageCardGrid`, `ImageCard` and `GalleryCard` lines above describe the
development tree and not necessarily the running build. Everything the finding
rests on was measured live on v0.31.1: the 40 `.preview-button` nodes, the
button's box, the 0-to-59 `Lightbox` transition on a real click, the 39
`.preview-scrubber` nodes, and their absence from the canvas.

### 2. On an image card the title and the count row are drawn 16.1px low whenever a row's titles are not all the same length. Build.

**Steps.** `/images` filtered to tag 2675 (Redgifs), 1440, dark, no seed, no
fixture. Read every card's `.card-popovers` y on the DOM and every card's
first chip y on the canvas.

**What happened.** Row 0 holds four one-line titles and one two-line title.
The DOM gives each card its own chin: `382.31, 382.31, 382.31, 382.31,
398.41`. The canvas gives every card the tallest card's: `398.44` five times.
Row 1 is the same shape the other way round (DOM `698.67, 682.58, 682.58,
682.58, 682.58`; canvas `698.73` five times), so **8 of the first 10 cards**
are drawn with their whole chin 16.10px below the theme's. It is in the drawn
pixels, not only the hit layer: over the chin box `17, 340, 274 x 95` the two
builds differ by a mean of **13.12** grey levels against a whole-row figure of
4.69, and the title's ink band is rows 373 to 383 on the canvas against 356 to
367 on the DOM.

The cause is a misattributed rule, and it is measurable on the live page
rather than only readable in the source. `grid-entities/src/spec.ts` gives
both the `gallery` and the `image` frame `stretchAbove: true`, with the
comment "gallery and image carry `margin-top: auto` on `.card-section`, so
the slack opens as a GAP between the picture and the text". On the live DOM
image card that is not what the browser computes. All five cards in row 0 are
`display: flex; flex-direction: column`, and every one of them, the four with
16.10px of slack included, reports **`margin-top: 0px`** on its
`.card-section`, with the section starting at y 343.53 directly under the
picture and its height 37.78 for a one-line title against 53.88 for two. The
slack falls out below the count row. (In the source: that declaration exists
once, in `components/Galleries/styles.scss` under `.gallery-card`;
`components/Images/styles.scss` has no `.card-section` rule at all and
nothing in `css/` adds one.) The gallery half of the ruling may well be
sound; the image half is not.

The check that hides it: a page whose titles are all one line
(`/images?sortby=title`) agrees exactly, canvas 382.33 against the DOM's
382.31, and so does a page whose titles are all two lines
(`/images?perPage=40`, 398.44 against 398.41). Only a mixed row separates
them, which is why four rounds of measuring `/studios` and `/tags` never saw
it. Studio cards, which are `stretchAbove: false`, handle a mixed row
correctly at 390: in one row "2 Chicks Same Time" reads 658.53 against
658.48 and "2 Drops" 628.31 against 628.28.

**What should happen.** The image frame takes `stretchAbove: false`, and the
comment stops citing a rule the image card does not have. 6.1 and P4: the
canvas draws what the theme draws.

**Cost.** Every image list whose filenames are not all the same length, which
is most of them: a loose gap under the picture, a chin out of line with its
neighbours where Stash's is not, and a click target 16px from where the theme
puts it.

### 3. The tag chip on a studio or group card is drawn 34px narrower and 5px shorter than the theme's own. Build or a ledger row, not both.

**Steps.** `/studios?perPage=250` and `/groups` at 1440 dark with
`pre-relfx.js` (250 studios and 1 group rewritten; no studio, gallery or group
on this library carries a tag, which is why the fixture exists).

**What happened.** Stash draws a studio's or group's tag count as
`button.minimal.tag-count.btn.btn-primary`, with `.tag-count` on the BUTTON
itself, so Bootstrap's button metrics survive: the live element measures
**57.95 x 29** at `font-size: 14px`, `padding: 3px 10.5px`, colour
`rgb(192, 132, 252)`, radius 12px, against the 24.38 x 24 and 24.06 x 24 of
the scene and performer chips either side of it, and it makes the card 5px
taller (290.89 against 285.89). The canvas draws the same chip at
**23.88 x 24**, in line with its neighbours, and does not grow the card.

On gallery and image cards the same count is `DIV.tag-count > BUTTON`, the
class lands on the wrapper, the theme's compact treatment applies, and both
builds agree to 0.3px (canvas 23.88 x 24 at x 112.36, DOM 24.06 x 24 at
112.06). So the divergence is specific to the two card types where Stash puts
the class on the button.

**What should happen.** One of two things, decided rather than left: either
`08_misc_mid.css` gains the `button.tag-count` arm so the DOM card draws the
compact pill the canvas already draws, or the row goes on the ledger as a
known divergence. As it stands the canvas is the better-looking of the two and
no document says so, which is the class of difference the template calls a
finding. 6.7 is the design half: a row of chips is a row of readouts, and one
of them at 57.95 x 29 beside two at 24 is not.

**Cost.** Zero on this library, which has no tagged studio or group; the whole
count row on any library that does.

### 4. The group card's chip is labelled "1 Sub-Group" and opens a list of containing groups. Design, words.

**Steps.** `/groups` at 1440 dark with `pre-relfx.js`, which gives the one
group a containing group and no sub-groups. Hover the third chip.

**What happened.** The canvas draws one chip whose `aria-label` and `title`
are **"1 Sub-Group"**, and hovering it opens a popover whose single item is
`fart (part one)` linking to `/groups?c=(...containing_groups...)`: the
CONTAINING group, which is what the value counted. Stash draws the two counts
separately inside one `span.related-group-popover-button` (78.63 x 29), the
containing-groups half being the `HoverPopover` and the sub-group half a
tooltip with its own link. The one-chip-for-two divergence is inherited and
entitygrids-hosts records it; what no document records is that the label now
contradicts the list behind it.

**What should happen.** 6.21, a control says what it does. The chip counts
`sub_group_count + containing_groups.length` and names the sum after one of
them. Either the two counts are drawn separately, as Stash's are, or the label
names what the number actually is.

**Cost.** Any group with a container or with sub-groups, which on this library
is none and on a library that uses groups is the point of the feature.

### 5. The drawn card leans up to 4.5px outside its own hit rect, and a pointer in that band drops the hover. Build, carried, and only now reachable.

**Steps.** `/studios?perPage=250`, 1440, dark. A real pointer to (25, 150),
near card 0's top-left corner, then to (9, 150).

**What happened.** At (25, 150) the drawn card's corner box is
`7.03, 133.11, 288.10 x 301.16` and the DOM card's is
`7.02, 133.10, 288.11 x 301.16`: the drawing agrees to a hundredth of a pixel.
The hit rect, which follows the hover SCALE and not the tilt by
entitygrids-fixes-4's own ruling, stays at `11.54, 136.42, 284.11, 297.34`, so
the drawn card overhangs its own target by **4.51px on the left** and
**3.31px at the top**. Moving the pointer to (9, 150), inside the drawn card
and outside the rect, ends the hover on the canvas (tilt `active: false`,
`.refract-eg-hovering` on 0 targets) while the DOM card stays hovered and
tilted (`7.12, 133.03, 287.66 x 301.58`, 250 glare nodes), because on the DOM
the card IS the transformed element and its hover region is the tilted quad.

**What should happen.** This is the stated cost of the ruling and the tilt
lane priced it at 4.56px, so the number is not new; what is new is that it is
reachable, because before this round there was no lean for a pointer to follow
into. It belongs on the ledger with the number beside it rather than in a fix,
unless the hit layer is given the tilt's own quad.

**Cost.** A pointer travelling along a card's edge sees the card snap back
once. Small, and only at the corners.

### 6. One cold load in seventeen captured the grid area empty. Unreproduced; recorded so the next round knows the shape.

**Steps.** `/images?perPage=40`, 1440, dark, no seed. One screenshot in a run
otherwise identical to sixteen others came back with the grid area blank:
whole-frame mean **18.31** and standard deviation 6.51, against **74.18** and
65.67 on the sixteen runs around it, eleven consecutive and then five more
alternating with DOM runs, every one identical to two decimal places. The run
that produced it did not record its hit count, so I cannot say whether the hit
layer was populated behind a blank canvas or the capture raced the first
frame. No error was recorded on any run.

**What should happen.** Nothing yet; it needs a reproduction. The reason to
write it down is that a blank grid on a stranger's first load is the one
failure a default cannot have, and a one-in-seventeen event does not show up
in a five-run determinism check.

## 4. What passed, so the fix lane does not re-verify it

**The default.** Nine routes with NO seed, `refract.webglEntityGrids` reading
`null`, dark and light: `/studios`, `/studios?perPage=250`, `/tags`,
`/tags?perPage=250`, `/groups`, `/galleries`, `/images`,
`/studios/1026/galleries`, `/studios/1026/images` and
`/studios/505/childstudios`. One `.refract-eg-root`, one
`.refract-eg-canvas-wrap`, one `<canvas>`, **zero DOM cards**, **zero
`<video>` elements**, zero uncaught errors, no horizontal overflow, and
exactly one console line each, `[refract-entitygrids] <kind>: drawing the
WebGL grid`. **No not-drawn line anywhere.** The `/groups` card correctly
draws no favourite (Stash's `GroupCard` has none) and `/galleries` and
`/images` correctly draw none either.

**The eleven hover lists, item for item and href for href.** Real pointer,
`PROBE_HOVER`, both builds on the same route at the same width, the DOM chip
found by its own rect. Every popover on both builds computes class
`fade hover-popover-content show popover bs-popover-bottom`, background
`rgba(20, 20, 24, 0.97)`, radius 12px, z-index 1060, portalled to `body`.

| card | chip | route | items | identical | canvas box | DOM box |
|---|---|---|---|---|---|---|
| studio | tags | `/studios?perPage=250`, 250 records rewritten | 3 | yes | 134 x 203.73 at (87, 409) | 134 x 203.73 at (87, 415) |
| tag | none at all | `/tags` and `/tags?perPage=250` | 0 | yes, both empty | zero `aria-haspopup` chips on the canvas, zero `HoverPopover` triggers on the DOM | |
| group | scenes | `/groups`, 1 record rewritten | 2 | yes | 134 x 115.59 at (623, 567) | 134 x 115.59 at (573, 574) |
| group | tags | the same | 3 | yes | 134 x 203.73 at (655, 567) | 134 x 203.73 at (624, 576) |
| group | containing groups | the same | 1 plus its image link | yes | 219.77 x 137.45 at (642, 567) | 219.77 x 137.45 at (677, 572) |
| gallery | performers | `/galleries` filtered to performer 5 | 3 | yes | 426 x 217.55 at (493, 456) | 426 x 217.55 at (492, 457) |
| gallery | scenes | the same | 1 | yes | 134 x 27.45 at (669, 456) | 134 x 27.45 at (669, 457) |
| gallery | tags | `/galleries`, 40 records rewritten | 3 | yes | 134 x 203.73 at (56, 431) | 134 x 203.73 at (55, 432) |
| image | tags | `/images` filtered to tag 2675 | 1 | yes | 134 x 58.80 at (72, 435) | 134 x 58.80 at (72, 419) |
| image | galleries | the same | 1 | yes | 134 x 27.45 at (101, 435) | 134 x 27.45 at (101, 419) |
| image | performers | `/images` filtered to performer 298 | 1 plus its image link | yes | 148 x 217.55 at (65, 435) | 148 x 217.55 at (65, 436) |

The four a reimplementation would have got wrong are right: the studio tag
list's hrefs are studio-filtered (`/studios?c=(...tags INCLUDES_ALL 2519
Advanced Performer Rating...)&sortby=name`), the group's are `/groups?c=(...)`
and the gallery's `/galleries?c=(...)`; the gallery's scene list prints
`(1).mp4`, the first file's basename, and links to `/scenes/146005` on both;
the image's gallery list prints `babecynthiaxoxo`, the folder's basename, on
both; and the performer lists are in Stash's own gender-then-name order,
Aaliyah Hadid, Abella Danger, Adriana Chechik, on both. The two image rows'
y offsets are the finding 2 chin, not the popover: each list opens the same
distance under its own chip.

**The lists open on focus, which the theme's own card cannot do.**
`/images` filtered to tag 2675, `PROBE_KEYBOARD=1` so Chrome has seen a real
key. Canvas: 50 chips carry `aria-haspopup`, `focus()` on the first one
focuses it (accessible name **"1 Tag"**), the popover is **shown** 900ms
later with the same single item, `blur()` hides it, and the ring is
`rgb(192, 132, 252) solid 2px` at `outline-offset 2px` with `:focus-visible`
true. DOM: the trigger is a `DIV.tag-count` with no `tabindex`, `focus()`
does not focus it, and no popover ever shows.

**The pointer can reach the list, and leaving ends the hover.** A pointer
from the chip into the popover keeps it open on both builds; from the chip to
(1380, 60) closes it on both, and on the canvas `.refract-eg-hovering` falls
to 0 and the tilt to `active: false` with the hit rect back at its resting
box.

**Widths and resize, both directions.** `PROBE_RESIZE="390x844,1600x1000"`
and `"1600x1000,390x844"` on `/tags?perPage=250`. At 1600 card 0 is
`17, 142.14, 305.19, 287.92` against the DOM's `17.03, 142.14, 305.19,
287.86`; at 390 `20.39, 104.50, 171.09, 223.03` against `20.39, 104.50,
171.11, 222.98`. Zero errors, nothing frozen at either crossing, in either
order. `/studios?q=vixen` at 390 wraps the count row on both builds at the
same place (R2b above).

**The click-through.** Selection by checkbox, by card body and by a second
card body, with Stash's own toolbar reading 1, 2 and 3 in step; deselecting
the last card ending selection mode and restoring the filter controls; a
count chip during a selection following its link to the same URL the DOM grid
uses; navigation out of the list and `history.back()` into it. The O counter
on an image card is a readout on both builds: a real click on its icon and on
its value sends no mutation on either (the guard caught only stash-tv's
`ConfigurePlugin`).

**P5's five conditions.** Dark and light on all five lists; lite (hover
frozen on both, N4); reduced motion (scale kept on both, no glare on either,
N5); reduced transparency (canvas draws, tilt active, zero errors). Light
draws every one of the five types with no not-drawn line.

**Whole-frame parity**, row 1 (`0, 120, 1440 x 340`), mean absolute
difference, canvas against DOM: studios **1.379** dark and **1.356** light;
tags **2.640** and **2.254**; galleries **2.707** and **3.115**; images
**4.693** and **4.243**. The per-row profile puts the difference in the text
rows on every one of them (the worst single row on `/images` is 365 at 73.5),
and the title ink bands are one pixel apart, which is canvas text against DOM
text rather than a layout difference.

**The sparse entity.** Studio 806 ("21 Bonus"), no image of its own, no
rating, no scene, performer or O count: canvas `583.39, 167.23, 273.19,
250.91` against the DOM's `583.41, 167.23, 273.19, 250.89`, no count row on
either, zero errors.

**The empty state.** `/tags?q=zzzzqqqnothing`: no grid mounted on either
build, **481** document nodes on both.

**The animated preview's cost.** On the fixtured `/images` route the canvas
holds **0** `<video>` elements and **872** document nodes against the DOM's
**4** and **2111**.

**Determinism.** Seventeen cold loads of `/images?perPage=40`: sixteen are
identical whole-frame to two decimal places (74.18 mean, 65.67 standard
deviation), 25 hits, 673 nodes, zero errors. The seventeenth is new finding 6.

**Lifecycle.** Ten SPA route changes between `/studios` and `/tags` through
the page's own navbar anchors, then `history.back()` twice and
`history.forward()` once. Fourteen snapshots: **1 root, 1 canvas, 0 DOM
cards, 25 hits, 0 `<video>` elements** at every one, document nodes stable at
636 on `/studios` and 603 on `/tags`, no horizontal overflow, zero errors, and
the back and forward landings on the right routes with the grid rebuilt.

**Safety.** No studio, tag, group, gallery or image was written on either
build, and no image or preview was generated. The server config holds 52
`refract` keys with no `own*` and no `webgl*` among them, before and after.

## 5. The open ledger, row by row

- **"Entity grid thumbnails are softer than the DOM's (0.79 to 1.01)."**
  Still open. My worst reading is **0.766** on a `/tags` cover, slightly below
  the floor the row names; `/images` runs 0.924 to 0.992, which is the row's
  range. No change needed beyond noting the floor is at least that low.
- **"A canvas card whose screen x is a fraction still has a softer rim."**
  Still open, with my own numbers: x=856 reads canvas 24.92 against the DOM's
  12.91 in dark and 233.41 against 237.46 in light, while the integer-position
  edges match (x=290 is 239.50 on both light, x=17 is 225.31 on both).
- **"`--shadow-2xl` is ADDED rather than swapped on the entity grid's hover
  glow."** Still the residual: the gutter outside a hovered card reads within
  1.8 grey levels of the DOM's at five columns, the canvas consistently the
  darker.
- **"Hover popovers behind a card's counts are absent on every canvas grid."**
  **CLOSED on the entity grids**, and the row should say so: eleven lists,
  item for item, plus a keyboard path the DOM card does not have. The `title`
  fallback the row describes is still on every chip (36 of 36 on `/studios`),
  so a chip that opens a list now carries both the themed popover and the
  platform's own tooltip; worth one line in the row rather than a finding.
- **"The canvas hover does not draw the theme's 3D tilt or its glare, on any
  of the three grids. RULED for 1.25.0: not drawn, and named."** **CLOSED for
  the entity grids**, drawn rather than named; the ruling and the row still
  bind `grid/` and `grid-scenes/`, which are not mine.
- **"The canvas grids ship as PREVIEWS in 1.25.0, with three things a user
  can do on the DOM card that a canvas card does not draw."** Superseded for
  this surface: they are the default, and of the three, the popovers are drawn
  here. What replaces it for the entity grids is new finding 1.
- **"`grid-entities/`'s hover shape has not been measured."** Measured now:
  every target holds its own key, the hover ends when the last is released
  (the hover-leak proof above), and the hand-over between two cards is one
  pointer step from the DOM's.
- **"`prefers-reduced-transparency` is unanswered in `pages-front/` and
  unchecked in `grid-entities/`."** Checked: with the feature emulated the
  canvas draws, the tilt is active, the hovered card's box is the same as in
  the plain dark run, and there are zero errors.
- **"The stripped O counter is drawn in `--accent-bright`, 3.92:1 on the
  light card."** Unchanged and still `08_misc_mid.css`'s call; the canvas
  draws what the theme draws.
- **"The entity grids' 40px bleed is enough."** Still true: at 1440 the root
  measures 1446 at x = -3 and the canvas wrapper 1526 at x = -43 on every
  route, and the tilt does not need more, because the tilted corner box of a
  card in column 0 reaches x = 7.02 at its worst.

Three rows I would add:

1. **The image frame's `stretchAbove` cites a rule the image card does not
   have** (new finding 2), so an image card's chin is 16.1px low in any mixed
   row. The gallery frame's `stretchAbove` was NOT disproved: every gallery
   row I could find has uniform titles and therefore no slack to spend, so
   that half of the ruling is untested here either way.
2. **The image list has no lightbox target and the gallery list no cover
   scrubber** (new finding 1). The performer and scene grids should be checked
   for the equivalent affordance before the same default is taken there.
3. **The tag chip on a studio or group card is 57.95 x 29 on the DOM and
   23.88 x 24 on the canvas** (new finding 3), because Stash puts `.tag-count`
   on the button on those two types and on the wrapper on the other two.

## 6. What I could not exercise, and why

- **The gallery cover's scrubber, as an interaction.** It is present on the
  DOM build (39 `.preview-scrubber` nodes on a 40-card page) and absent on the
  canvas, which is what finding 1 rests on; but a real pointer walked across
  card 1's cover in ten 20px steps did not change the displayed image on the
  DOM build either, so I could not demonstrate the behaviour it is supposed to
  have on this theme. Either the theme blocks it or it needs a gesture the rig
  does not make. The magnifier half of finding 1 is measured end to end and
  does not depend on this.
- **The favourite write.** No favourite mutation was sent this round, so round
  3's byte-identical `StudioUpdate` is quoted rather than re-measured.
- **Shift-click range selection.** No shared probe feature sends a modifier
  with a pointer event.
- **Touch.** The 44px targets were measured in CSS pixels, not tapped.
- **The other six accents.** Purple was measured in both modes; the yellow
  case 3.9 names as binding was not re-run.
- **An entity list beside a scene or performer list in one session.** Every
  primary run here carried NO seed at all, so the scene grid's and the
  performer grid's switches were at their defaults too, which is a stranger's
  real configuration; but the routes I visited are the entity ones, and the
  lifecycle walk went only between `/studios` and `/tags`. Loading a scene or
  performer list and then an entity list in one session is not covered here.
- **`sfwContentMode` and `showChildStudioContent`.** Still absent from this
  instance's UI config.
- **A library with tagged studios, tagged galleries, grouped groups, studio
  logos on galleries or images, or image preview clips.** None exists here;
  every such figure above is through a read-path fixture, named as such.
