# entitygrids-fixes-2 build log

Round 2's findings on the WebGL studio, tag, group, gallery and image grids
(`docs/briefs/review2-entitygrids/REVIEW.md`), N1 to N10 plus the gallery and
group rating banners. Branch `entitygrids-fixes-2`, worktree
`C:\Users\ethork\Projects\stash-refract-entitygridsfix2`, based on
`entity-pages` at `5828dd7`, which carries the review's own merge. Only
`grid-entities/` and one string in `refract.js` changed. `layout.ts` is shared
with `grid` and `grid-scenes` and was not touched.

## Environment

- **Two dev plugins**, because the theme now ships this bundle and one is not
  enough. `refract-zz-eg2-dev` holds the JS: its id sorts AFTER `refract`, so
  Stash loads it first in descending id order and its `patch.instead` wins.
  `aa-eg2-css-dev` holds the CSS: its id sorts BEFORE `refract`, so it loads
  last and wins ties. The theme's own deploy directory was never written.
- **A hand-over is invisible without proof**, so every run carried a prescript
  that keeps the FIRST registration of each of the five patch points and drops
  every later one, and reports the count. Every run reported **dropped 5,
  kept 5**, one per point, so the copy under every number below is this
  lane's.
- Probe port **9257**, `PROBE_LANE=entitygrids-fixes-2`, a private copy of
  `probe.js` and `stamped.sh` in this session's scratchpad. Prescripts in
  order: `pre-first-wins.js`, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
  `pre-clear.js`, then exactly one seed (`pre-webglEntityGrids-on.js` or
  `-off.js`, pinned on `Storage.prototype`).
- Two servers. The user's library behind the auth proxy on **:9998**, read
  only, guard on every run. The clean fixture on mini through the tunnel at
  **:9997** for the gallery and group rating banners, because the user's
  library holds 0 rated galleries of 6,421 and 0 rated groups of 1.
- **What was created on the fixture, and only there**: one group
  (`groupCreate`, id 1, "Refract banner fixture group") and one gallery
  (`galleryCreate`, id 1, "Refract banner fixture gallery"), both rated 80
  (four stars) with `groupUpdate` / `galleryUpdate`. The fixture had zero
  galleries, groups, studios and images before this, so a rated instance had
  to be made rather than found. Nothing was written to the user's library.
- `{ configuration { ui } }` after the runs: **52** refract keys, no `own*`
  key, no `webgl*` key, and `lightMode`, `liteMode` and `accent` all still
  absent. (The review counted 53; the difference is not this lane's, whose
  every run swallowed `configureUISetting` over fetch and XHR.)

**A rig fault worth recording**: a prescript that ends `})()` with no
semicolon merges with the next prescript, because the seed files start with
`(`. Three of this lane's own prescripts did, which silently disabled the
seed on the runs that used them. Every affected run was an `EG=0` control, so
the outcome was right by accident. Terminate prescripts with `;`.

## N1 and N10. The O counter, and "Organized". `4740716`

The image card's O chip carried `title="1 o_counter"` on a shipped surface.
Three faults in one chip:

- **The message id does not exist.** `component.ts` mapped the `o` chip
  through the `PLURALS` table to `o_counter`, which is in no catalogue, and
  `formatMessage` returns the id it was given. The O counter is not a
  `PopoverCountButton` at all: Stash's `OCounterButton` formats `o_count`,
  or `o_count_sfw` when `interface.sfwContentMode` is on, and its title is
  the bare label with no count in front of it.
- **SFW content mode was not read.** In that mode Stash also swaps the three
  drops for FontAwesome's thumbs-up. Both are read now, through Stash's own
  `useConfiguration`, which is the same cached result its own components use.
- **The pill was missing.** Stash builds it as
  `ButtonGroup.count-button.increment-only`, and `10_pills_badges.css` gives
  that the 6.7 control-chip recipe: accent tint, accent rim at 0.28,
  `--radius-pill`, no shadow, no blur, `0 10px` padding and a `--gap-xs`
  gap. `08_misc_mid.css` strips it back to a bare accent counter on studio,
  group, movie, performer and scene cards, and gallery and image are exactly
  the two not in that list.

Because the count row is centred, a chip 20px narrower moved every other mark
in it.

| `/images?perPage=250`, 1440, dark, card 1 | DOM | before | after |
|---|---|---|---|
| O chip title | "O Count" | "1 o_counter" | **"O Count"** |
| O chip box | 41 x 24 at (119.13, 398.41) | 20.7 x 24 at (129.39, 398.44) | **41 x 24 at (119.23, 398.44)** |
| gallery chip x | 167.13 | 157.09 | **167.25** |
| count row, mean abs diff against the DOM | | 16.38 | **4.65** |
| row ink bbox | (119, 398, 68, 24) | | (120, 398, 67, 24) |

`shots/sbs-ocount.png` is the canvas over the DOM at 6x.

"Organized" was a hard-coded English literal on three card types. It goes
through intl, where en-GB reads **"Organised"**. A missing id now falls back
to a word rather than to the id, which is the class of fault `o_counter` was.

## N2. The count row's glyphs are paths. `4740716`

**The finding's premise is not what the DOM draws.** N2 asked for FontAwesome
path data. Measured on the live card, only two of the ten count-row marks are
FontAwesome at all: `refractifyCardPopoverIcons` in `refract.js` rewrites the
other eight IN PLACE with the theme's own 24x24 navbar glyphs, keyed by the
chip's class, stroke-only at `stroke-width: 2` with round caps and joins.
Harvested off `/tags` and `/images`: `.scene-count` carries
`<circle cx=12 cy=12 r=10/><path d="M10 8l6 4-6 4z" fill=currentColor/>` on a
`0 0 24 24` viewBox, not FontAwesome's `circle-play`. So drawing FontAwesome
here would have matched Stash's stock card and NOT the card this canvas
replaces.

`icons.ts` therefore ships the eight house glyphs verbatim from
`MOBILE_NAV_ICONS` and FontAwesome only for the two the theme leaves alone:
Stash's `SweatDrops` (36x36, three drops) and solid `box` (448x512, so
0.875em wide, which is why chip width is now per-glyph). Solid `thumbs-up` is
there for SFW mode. Every mark is a `Path2D` built once, which is the same
answer `FA_HEART` already used and for the same reason: on Windows the
platform substitutes a colour emoji for several of these and a colour emoji
ignores `fillStyle`.

One correctness detail measured rather than assumed: an `<svg>` clips to its
viewport, and the drops path reaches y = -1.26, so the mark drew a pixel
taller than the DOM's until the viewBox clip was honoured. FontAwesome's own
elements carry `overflow: visible`, so the other nine do not clip.

| count row against the DOM, mean abs diff | before | after |
|---|---|---|
| studio card (scene + performer chips) | 8.30 | **4.53** |
| image card (O + gallery chips) | 16.38 | **4.65** |
| studio row ink bbox | 50 x 13 | 49 x 10 against the DOM's 50 x 11 |

`shots/sbs-chips-studio.png`: before, after, DOM at 8x. What is left is
rasterisation weight, the canvas's fills being slightly lighter than the
browser's SVG path renderer at this size.

## N3. The studio overlay on gallery and image cards. `4740716`

Measured on `/studios/1026/galleries` and `/studios/1026/images`. Stash's
`StudioOverlay` is `position: absolute; top: .7rem; right: .7rem;
max-width: 40%; opacity: .75; font-weight: 900` with the link inside it at
`text-align: right; letter-spacing: -.03rem; text-shadow: 0 0 3px #000`. Its
containing block is the card's header wrapper (the picture plus its 0.5rem
top pad), which is why `height: 10%` resolved to 18.95 on a gallery card and
19.69 on an image one, and why the inset is 9.8 both ways.

| | DOM | before | after |
|---|---|---|---|
| overlay ink bbox, gallery card 1 | (401, 459, 28, 14) | absent | **(402, 460, 26, 12)** |
| region mean abs diff | | 11.20 | **7.55** |

The residual is F3's thumbnail resampling, which is what the region under the
text is made of. `shots/sbs-overlay.png`.

**The logo form is a named gap, not a silent one.** Stash shows the studio's
name when `showStudioAsText` is on or when the studio's image is its own
`?default=true` placeholder, and its LOGO otherwise. Every studio attached to
a gallery or an image on this library has a default image, so the name is the
case that could be measured; the logo needs its own texture and is listed in
the console line and the switch help.

**And a theme fault the measurement found**: the overlay's ink is
`rgba(var(--fg-rgb), 0.85)`, so it flips to `rgba(0,0,0,0.85)` in light mode
while keeping its black `0 0 3px` shadow, over a photograph. 3.1 rule 4 is
explicit that text on ARTWORK keeps its own light ink and a dark shadow and
never joins the flipping token. The canvas reproduces the DOM rather than
diverging from it, so one rule fixes both. On the ledger.

## The gallery and group rating banners. `4740716`

Measured at last, on the fixture, and what it found first was a defect rather
than a treatment.

`03_cards.css` pins the rating banner to a card's top-left for performer,
scene and studio cards; `08_misc_mid.css` pins the image card's pill. Gallery
and group cards are in neither list, so a rated gallery keeps Stash's own
diagonal-ribbon geometry under Refract's 4rem star: measured on the fixture,
`top: 14px; left: -48px; transform: rotate(-36deg)`, a banner box at
(536.19, 177.12) against a card at (583.41, 167.23). The badge hangs OUTSIDE
the card and is clipped to a two-pixel sliver at its left edge. The left
panel of `shots/sbs-gal-banner.png` is what ships today.

With the two missing selectors added in a probe prescript, the DOM's own
badge lands at the header's top-left plus 0.45rem, 4rem square, `--fs-md`,
700, `padding-top: 0.53rem`: gallery (6.3, 6.3) from a header at 11.89, group
(6.3, 6.3) from a header at 8. That is the studio treatment placed against
the picture the way the image card's is, and it is what the canvas draws.

| fixture, 1440, dark | canvas against the DOM's intended badge |
|---|---|
| gallery banner, mean abs diff | **6.59** (the region holds the placeholder cover) |
| group banner, mean abs diff | **3.60** |
| group ink bbox | (615, 185, 74, 65) against (615, 184, 74, 66) |

Before this the banner was not drawn on either type and the grid logged the
subject. That console line is gone.

**This is a deliberate divergence from the DOM as it ships**, and the only
one in this lane: the canvas draws the badge where the theme means it and the
DOM card does not. Two selectors added to the existing position rule in
`03_cards.css` make them agree; that file is not this lane's, so it is on the
ledger for the overseer.

## N5, N6, N7, and the one fault behind all three. `4740716`

**Chrome does not apply the transform to `shadowBlur`, `shadowOffsetX` or
`shadowOffsetY`. They are DEVICE pixels.** Every bake in this bundle runs on
a context scaled by 2, so a `--shadow-md` of `0 4px 24px` was painted as
`0 2px 12px` in the space the card is measured in, and the same halving
applied to the checkbox halo and the banner's neon chain.

Measured in the page rather than assumed: a 20x20 rect at (10, 10) on a
context scaled by 2, `shadowOffsetX = 40`, puts its shadow at device columns
60 to 99, which is user 30 to 49 - an offset of 40 device pixels. At scale 1
the same probe gives 50 to 69, the spec-shaped answer, which is why nothing
in the bundle's own numbers ever looked wrong.

The visible cost was a shadow that hugged the card. Left-margin profile,
x = 0 to 16 at y = 250, `/studios` at 1440 light:

```
DOM     248 248 247 247 247 247 246 246 245 245 245 244 244 243 243 242 242
before  249 249 249 249 249 249 249 248 248 248 247 247 246 245 244 243 242
after   248 248 247 247 247 247 246 246 246 245 245 244 244 243 243 242 242
```

**N5, the light-mode fringe.** F2(a)'s three passes cast the shadow from an
OPAQUE proxy and then cut the border box out with `destination-out`. That is
right everywhere except one pixel: `destination-out` scales the
destination's alpha by one minus the source's, so a card edge landing on a
fraction `a` of a device pixel keeps `a * (1 - a)` of opaque black, a quarter
of it at the worst offset and nothing when the edge is near an integer. The
texture puts the card's top-left on the integer (34, 34), which is why the
left edge was clean and the right and bottom were not, and why card 4 of the
row did not show it. The shadow is now cast with no body to leave behind, in
a double-width bitmap with the proxy in the right half and the shadow offset
into the left one, and then clipped to outside the border box.

| `/studios` 1440 light, x across card 1's right edge at y = 250 | DOM | before | after |
|---|---|---|---|
| x = 289 (the rim) | rgb(230,212,245) | rgb(239,227,249) | rgb(236,224,246) |
| x = 290 | rgb(238,238,238) | **rgb(203,197,208)** | **rgb(237,231,242)** |
| x = 291 to 294 (gutter) | 237 to 238 | 241 to 242 | 238 |
| card fill, x = 286 to 288 | 250 | 252 | **250** |

`shots/sbs-edge-light.png` at 14x. (Pushing the proxy entirely off the bitmap
is the obvious form of that trick and it measured as NO shadow at all,
because Chrome builds the shadow layer from the source's device bounds
intersected with the surface. Hence the right half.)

**N6, the gutter.** Closed by the units fix, 5x5 at the middle of the gutter
between cards 1 and 2:

| | DOM | before | after |
|---|---|---|---|
| light | 239.20 | 243.20 | **239.40** |
| dark | 14.96 | 15.96 | **14.96** |

**N7, the banner glow.** Two faults, and the second is a paint-order fact.

The chain was cast once per layer from an opaque copy of the ring, so the
ring itself was drawn five times: 701 lit pixels against the DOM's 597 in the
review, 363 against 341 at this lane's threshold. And
`filter: drop-shadow(a) drop-shadow(b) ...` feeds each shadow the PREVIOUS
filter's whole output, which casting five independent shadows does not do.

Both were fixed and the result was worse, because of the third thing: **an
element is rendered, then filtered, then clipped and masked**. `mask-image`
cuts the drop-shadow chain's bloom back to the star's own stroke silhouette,
so what the DOM paints is a crisp white ring with the accent showing only
inside its own two-and-a-bit pixels. Measured along y = 202 to the right of
the ring, the DOM is back to the card's own 41 by x = 74 while an unmasked
chain reads 199 there.

One silhouette, one chain, then `destination-in` with that silhouette:

| the one rated studio, 1440 | DOM | before | independent, full blur | chained | chained and masked |
|---|---|---|---|---|---|
| ring pixels above 200 | 341 | 363 | 418 | 425 | **358** |
| banner box mean abs diff, dark | | 3.35 | 7.98 | 12.68 | **2.85** |
| the same, light | | (review: 5.46) | 8.26 | 15.85 | **0.79** |
| light glow ink bbox | 44 x 44 | | 53 x 53 | 65 x 65 | **44 x 44** |

`shots/sbs-banner-studio.png`: before, after, DOM at 4x.

**Two glows were deliberately NOT corrected**, and each says so in the
source. The favourite's halo and the hover rim are not CSS lengths being
reproduced: Stash's favourite is a FontAwesome button with no glow of its
own, and `.grid-card:hover` is two shadows with SPREAD
(`0 0 40px 6px rgba(accent,0.22)` and `0 0 90px 18px rgba(accent,0.09)`)
which a single canvas shadow cannot express at all. Correcting their units
would have doubled a number chosen by eye. Measured just outside a hovered
studio card's right edge, the DOM lifts the gutter to 26 to 31 and the canvas
reads 14 either way, so the hover glow is on the ledger as its own item
rather than retuned blind. The checkbox's `0 0 10px` halo IS a CSS length and
took the fix.

## N4. The switch copy. `592ffae`

The help promised "everything works as before except the hover lists behind a
card's counts" while the grid's own console line named four gaps. Two of
those four are closed in this branch, so the copy names the three that
remain, in the user's words, and takes the band's parallel opening:

> **Studio, tag, group, gallery and image lists.** Draw those five lists in
> one piece instead of a card at a time. Same cards, same toolbar, same
> filters. Three things are not drawn yet: the hover lists behind a card's
> counts, a studio's logo on gallery and image cards, and the moving preview
> on image cards. The list changes as soon as you flip this.

**This is one deviation from the ruling and it is deliberate.** The ruling
asked for all four gaps by name; the studio name on gallery and image cards
and the rating banner on gallery and group cards are drawn now, and naming a
gap that no longer exists is the same fault as understating one. What is left
of the studio-overlay gap is the LOGO form, which the copy says.

The last sentence replaces "Takes effect the next time one of those lists
loads", which was not true: the switch is polled four times a second and the
grid swaps on the current route in both directions.

`refract.js` is the settings lane's file and cannot be deployed from here, so
the copy is verified statically: `node --check` and `bash tools/lint/run.sh`
both exit 0, sentence case, no em dashes, no emoji.

## N9. The favourite goes through Stash's own mutation. `4740716`

`pluginApi.ts`'s `gql()` is a bare `fetch('/graphql')`, so the write never
reached Apollo's cache and Stash's cached list kept the old value.
`PluginApi.utils.StashService` publishes the very hooks Stash's own cards
call: `StudioCard` uses `useStudioUpdate()` and sends
`{ variables: { input: { id, favorite } } }`, `TagCard` uses `useTagUpdate()`
with the same shape. Both are called unconditionally in the component (a hook
that runs only for some values of a prop is the "rendered more hooks" crash
waiting to happen), and the one this grid does not use is discarded. The bare
fetch stays as a named floor for a host that does not publish `StashService`.

Proved with the guard, which swallows the mutation and records the body. A
real pointer click on card 1's favourite at (257, 169), canvas and DOM:

```
canvas  {"operationName":"StudioUpdate","variables":{"input":{"id":"1698","favorite":true}},"query":"mutation StudioUpdate($input: StudioUpdateInput!) ...
DOM     {"operationName":"StudioUpdate","variables":{"input":{"id":"1698","favorite":true}},"query":"mutation StudioUpdate($input: StudioUpdateInput!) ...
```

Byte-identical, including the operation name, which the old path sent as
`RefractEntityGridStudioFavorite`. Nothing was written: the guard reported
`swallowed: 2` on both runs, one of which is stash-tv's `ConfigurePlugin`.

The silent revert is fixed too. With a prescript that makes `studioUpdate`
fail, the heart reverts (`aria-pressed` back to `false`, the label back to
"Add 1 Pass for All Sites to favourites") and **Stash's own toast** appears
in Stash's own container:

```
<div class="toast-container row"><div class="fade toast danger show" role="alert" ...
  <span class="mr-auto">Could not add 1 Pass for All Sites to favourites.</span>
```

Stash's own studio card is silent in the same case, which the review
recorded; that half is Stash's and this half is ours.

## N8. No change, as the review says

The hit is the whole card, the checkbox and the favourite are both 44 x 44,
and the count chips are 24.2 x 24 against Stash's own 24 x 24. Re-measured
and unchanged.

## What did not regress

| `/tags?perPage=250` at 1440 dark | canvas | DOM |
|---|---|---|
| hits / favourites / checks / count chips | 25 / 25 / 25 / 13 | |
| nodes in the grid root | 91 | 6,919 in the document |
| document nodes | 601 | 6,919 |
| `scrollHeight` | 14309 | 13201 (lazy) |
| grid root height | 14052.5 | |
| style recalc + layout, x30 | **203.8 ms** | 754.7 ms |
| errors / horizontal overflow | 0 / none | 0 / none |

- **Geometry.** Card rects against the DOM: 1440 within 0.03px, 968 within
  0.02px, 390 within 0.02px (`/images`: canvas 20.39, 118.5, 171.09 against
  the DOM's 20.39, 118.5, 171.11).
- **Whole-frame parity**, mean abs diff over row 1: studios dark 1.75 to
  **1.64**, studios light 1.99 to **1.58**, tags dark **3.12**. The residual
  is F3's resampling.
- **Light-mode count row.** Darkest ink in the image card's row, canvas
  rgb(29,28,30) against the DOM's rgb(29,28,31), **16.69:1** against 16.67:1,
  and the row's ink bbox is identical on both at (119, 398, 68, 24).
- **The rated studio's banner** is unchanged in placement (56 x 56 at the
  card's 7.3, 7.3) and closer in weight; the image card's pill banner is
  drawn by the same baker and took the same mask fix.
- **Safety.** No studio, tag, group, gallery or image was written on the
  user's library. Every favourite click went through the guard.

## What is still open

1. **Thumbnail sharpness**, 0.79 to 0.94 of the DOM's edge energy. The
   entitygrids-fixes log has the number for every strategy tried; the only
   thing that closes it is a 62ms-per-thumbnail resample.
2. **The count row's hover popover LISTS**, and the fact that the labels the
   chips DO carry arrive as native `title` tooltips rather than the themed
   popover 6.8 re-pegs.
3. **The studio overlay's LOGO form** on gallery and image cards. The name is
   drawn; a real logo is a picture and needs its own texture. Unmeasurable on
   this library, which has no gallery or image whose studio carries one.
4. **The animated image preview.**
5. **The hover glow**, one canvas blur against two CSS shadows with spread.
6. **`showChildStudioContent`**, still unread.
7. **Two things for the overseer, both in files this lane does not own**: the
   two missing selectors in `03_cards.css` that would put a rated gallery or
   group card's badge inside the card, and the studio overlay's ink flipping
   with the mode over artwork. Both on the ledger.
8. **`grid/` and `grid-scenes/` bake their textures the same way** and have
   not been checked against the device-pixel shadow finding.
