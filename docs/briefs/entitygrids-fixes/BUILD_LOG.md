# entitygrids-fixes build log

The twelve findings in `docs/briefs/review-entitygrids/REVIEW.md`, worked on
the deployed 1.25.0 candidate the review measured, build fingerprint
`af8f76128f0d` (`C:\Users\ethork\.stash\plugins\refract\`, entity-pages
`4cfc936` per `DEPLOYED_FROM.txt`). Branch `entitygrids-fixes`, worktree
`C:\Users\ethork\Projects\stash-refract-entitygridsfix`, based on
`entity-pages` at `1faf456`, which is a descendant of the deployed commit, so
the theme under every number here is the one the review measured.

## Environment

- Only `grid-entities/` changed. `refract.js`, `css/` and every other lane's
  bundle are untouched.
- This lane's own dev plugin,
  `C:\Users\ethork\.stash\plugins\refract-entitygridsfix-dev\`, loading
  nothing but this bundle. The theme's own deploy directory was never
  written.
- Probe port **9255**, `PROBE_LANE=entitygrids-fixes`, a private copy of
  `probe.js` and `stamped.sh` in this session's scratchpad extended with
  real pointer, click, key and media emulation through CDP
  (`PROBE_ACTIONS`, `PROBE_MEDIA`).
- Every run carried the write guard plus an error capture, and seeded
  `refract.webglEntityGrids` through a prescript that pins it on
  `Storage.prototype`, not on the localStorage instance, so refract's own
  server pull cannot erase it mid-run. Every OFF run (the DOM control) seeded
  the same key to `"0"` the same way.
- `{ configuration { ui } }` after the run: the same **53** refract keys as
  before, no `refract.webgl*`, no `refract.own*`, and `lightMode` and
  `liteMode` both still absent. Nothing was written.

## What changed, finding by finding

### F1. A mouse can enter selection mode. `d629126`

Two faults in one. `bakeSelectFrame` baked the rim and the tick into a single
texture that was only added once a card was already selected, so a hovered
card showed no checkbox; and `grid.ts` routed a click to `select()` only when
`isSelecting()` was already true, so with nothing selected every left click
navigated. Bulk edit, bulk delete, merge and add-to-gallery were keyboard-only
on all five lists.

The rim and the control are separate textures now. `bakeCheck` draws the
control in both of its states from the numbers `03_cards.css` and the live
card give: a `1.25rem` circle, `rgba(0,0,0,0.3)` behind a 1.5px
`rgba(255,255,255,0.35)` rim at rest, `--accent` behind `--accent-bright`
with the same `M2 6l3 3 5-5` tick at 58% of the box and a 10px accent halo
when checked. It is revealed on hover and stays while checked, per 6.19.

`checkPlacement` puts it where Stash's own input is, measured on every type:
`(border + 1rem, border + 1.2rem)`, which is (15, 17.8) on studio, tag and
group and (14, 16.8) on gallery and image. The canvas used to draw its tick
at (17, 19.8), from `.card-controls` alone, 6.75px up and left of the real
control.

The hit target is a sibling `<button role="checkbox">` that exists whether or
not a selection is running, which is also the touch path: Stash's own
`.card-check` is `opacity: 0` but `pointer-events: auto` at all times, so a
tap in the card's top-left starts a selection on a phone today. 44px rather
than Stash's 17.5, per 10.3.

| | before | after |
|---|---|---|
| real click at (324, 169) | `location.pathname` became `/studios/756/scenes` | `aria-checked` 1, `aria-selected` 1, Stash's own toolbar reads **1** |
| real click at (437, 260) | navigates | navigates, `/studios/756/scenes?sortby=date` |
| hover | no checkbox drawn | circle at the DOM's place, `shots/sbs-hover.png` |
| Space on a focused hit | selects | selects, unchanged |
| focus ring | `rgb(192,132,252)` solid 2px at 2px | the same, on the hit AND the new control |

A chip or a card clicked while a selection is running toggles instead of
navigating, as Stash's own `GridCard.handleImageClick` does.

### F2. Light mode. `d629126`

**(a) The card sank below its own page. Two faults, one of them not in
`bakeFrame` at all.**

`parseShadow` required `px` on all three lengths of `--shadow-md`. The theme
authors it `0 4px 24px rgba(...)`: the first component carries no unit, the
regex failed on every value the theme actually ships, and every card fell
back to this file's hard-coded dark shadow. Dark's own token IS that value,
which is why it was invisible there and why light painted a 0.06 shadow at
0.25. A fallback that silently replaces a real value is 7.18 in miniature, so
the parse now accepts a unitless zero.

`bakeFrame` also cast the shadow and laid the translucent fill in one
operation. A canvas shadow is a blurred copy of the shape drawn behind it in
the same bitmap and its alpha is modulated by the shape's own, so under a
0.55 fill it both shows through and comes out weak; CSS `box-shadow` is
clipped outside the border box and painted at its own alpha. Three passes now
reproduce that: cast from an opaque proxy, cut the border box out with
`destination-out`, then lay the real fill.

Sampled 5x5 at the card's own left padding and at the middle of the gutter,
`/studios` at 1440:

| | DOM | canvas before | canvas after |
|---|---|---|---|
| light card fill | 251.1 | 239 (review) | **252.0** |
| light gutter | 239.1 | 238 (review) | 242.9 |
| dark card fill | 33.0 | 33 | **33.2** |
| dark gutter | 15.3 | 14 (review) | 16.3 |
| lite-equivalent (reduced transparency) dark fill | 28.0, 28.0, 29.0 | | **identical** |
| the same, light | 248.0, 248.0, 250.0 | | **identical** |

The figure-ground relationship is the right way up: the card reads 252.0 over
a 242.9 gutter where it used to read 239 over 238. The left-margin shadow
profile now tracks the DOM's within 1 to 2 levels at every x
(DOM 248 249 247 ... 243 242, canvas 249 250 249 ... 244 242). The gutter's
remaining 3.8 levels is the one number still outside 2, and it is the same
class of thing: two neighbouring cards' shadows compose slightly differently
as sprites than as sibling box-shadows. Reported rather than tuned.

**(b) The count row.** It drew `--accent-bright`, which 3.1 rule 5 measures
at 2.28 to 3.96:1 on a light card and which the review sampled at 3.41:1,
under the 4.5 floor a count owes as the sole carrier of its information. It
takes `--accent-ink`, which is what the theme's own tag caption count uses
for exactly this reason. The token is a `color-mix()` in light, which a
canvas cannot parse and which this file must not recompute (3.1 rule 6), so
it is resolved by asking the engine for the computed colour of an element
that uses it, cached per raw token value, and normalised from
`color(srgb ...)` to `rgb()`.

Contrast from rendered pixels, darkest ink in the count row against the
card's own rendered ground:

| | DOM | canvas |
|---|---|---|
| light | rgb(81,28,129) on 251, **11.07:1** | rgb(81,28,129) on 252, **11.17:1** |
| dark | `--accent-bright` | byte-identical, the token resolves to `#c084fc` |

**(c) The rim.** `14_light.css` section 16 repoints every card rim to
`rgba(var(--accent-rgb), 0.18)`; the canvas read `--glass-border`, which
light defines as `rgba(0,0,0,0.10)`. Measured at the card's left edge:

| | DOM | canvas before | canvas after |
|---|---|---|---|
| light | rgb(232,214,247) | rgb(219,219,219) (review) | **rgb(233,215,248)** |
| dark | rgb(59,59,59) | 59 | rgb(60,60,60) |

### F3. Thumbnails. `d474196`

The finding's own remedy makes it worse, and the cause was somewhere else.

Measured in the page on the same 1600x900 tag cover into the same 217x130
box, mean absolute first difference over both axes:

| strategy | energy |
|---|---|
| the DOM's own `<img>` | **16.03** |
| smoothing off (nearest) | 16.21 |
| `imageSmoothingQuality = 'low'` | 14.25 |
| `'medium'` | 12.32 |
| `'high'` | 12.52 |
| halve to within 2x then `'high'` | 12.51 |
| halve then a Catmull-Rom last step | 14.56, and **62ms per thumbnail** |
| `createImageBitmap` with `resizeQuality: 'high'` | 10.58 |

Chrome's `'high'` is a soft Mitchell bicubic and the browser's own image path
is sharper than any filter a 2D canvas exposes, so neither `'high'` nor a
step-down chain was the answer.

The real cause: `bakeThumb` baked at `min(devicePixelRatio, 2)`, so on a 1x
screen the thumbnail was baked at exactly the size it is drawn and then
resampled a SECOND time, because a card box is fractional (273.19 wide) and
the sprite lands on a fractional device pixel. Two bilinear passes is what
0.74x looks like. Baking at 2x gives the second pass something to spend.

Edge energy from the rendered screenshots, canvas against DOM over the same
picture region:

| | review | now |
|---|---|---|
| tag cover | 0.74 | **0.849** |
| gallery cover | 0.74 | **0.875** |
| image cover | (not measured) | **0.938** |
| studio logo at 1440 | 1.00 | 1.010 |

3x measured identically to 2x, so 2x is the floor rather than a compromise,
and the filter choice stops mattering once the downscale into the texture is
small. **This does not reach the brief's 10% bar on tag and gallery covers**
and the reason is structural: the sprite is minified by the GPU onto a
fractional device pixel, and closing the last few per cent needs the
pre-scaled Catmull-Rom above at 62ms of main thread against a
three-bakes-per-frame budget, which is the frame tail this rebuild exists to
remove. Reported, not shipped.

### F4. The last partial row centres. `d474196`

`layout.ts` centred a FULL row of `cols` cards and then placed every card at
`originX + (i % cols) * pitchX`, so a short final line never re-centred.
`GridLayout` now carries `count` and a `rowOriginX(itemsInRow)`, and
`cellRect` places through it. Grid mode is untouched, because a CSS grid does
not re-centre a short line either and Refract's mobile rule is a two-column
grid.

| | DOM | canvas before | canvas after |
|---|---|---|---|
| `/tags?q=creampie` last row of 2 | 441.81 | 17 (review) | **441.80** |
| `/groups`, one card | 607 | 17 (review) | **607.00** |

The coordinator relayed mid-run that the performer grid lane had fixed the
same fault in `grid/src/layout.ts`. This was arrived at independently and the
formula is algebraically the same as theirs
(`padL + (contentW - k*pitchX)/2 + CARD_MARGIN/2` against
`centreX - (k*pitchX)/2 + CARD_MARGIN/2` with `centreX = padL + contentW/2`).
Nothing was merged in for it.

### F5. The count row is a link again, and it is labelled. `d474196`

The build log's objection was that reproducing `NavUtils`' URL scheme per
type per count would be silently wrong wherever Stash moved it. It does not
have to be reproduced: **`PluginApi.utils.NavUtils` publishes the very
functions Stash's own cards call**, and `PluginApi.libraries.Intl` is the
react-intl its tooltips are formatted through. So the destination and the
words are both Stash's, read through the host rather than restated.

A hit layer over the drawn marks, positioned from the same `walk` and the
same chip widths the baker draws with, carries `title` and an `href`. A chip
whose DOM counterpart is a hover popover with no destination (a studio's
tags, a gallery's scenes and tags, an image's tags and galleries, a group's
scenes and tags) is a labelled span, not a link to nowhere.

| | DOM | canvas |
|---|---|---|
| first studio chip tooltip | "8 Scenes" | **"8 Scenes"** |
| its href | `/scenes?c=(...id":"756"...)&sortby=date` | **byte-identical** |
| its box | 409.09, 373.03, 24.38 x 24 | 409.30, 373.00, 24.20 x 24 |
| a real click at (421, 385) | `/scenes?c=("type":"studios"...` | **the same route** |

The hover popover LISTS are still absent, which is the half of this finding
that stays open, and the grid's own console line now says so.

### F6. The rating banner is drawn, per card. `d474196`

The build log could not establish the banner's shape because it read
`clip-path` and the two pseudo-elements' backgrounds. **The shape is a
`mask-image`.** `03_cards.css`'s `.refract-rating-system-stars` block masks
both pseudo-elements with a rounded five-point star path on a 24x24 viewBox:
`::before` fills it with `linear-gradient(135deg, rgba(accent,0.4),
rgba(accent,0.15))`, `::after` paints the same path's STROKE in white under a
five-layer accent drop-shadow chain, and the number sits on top nudged down
`0.53rem` because a star's ink centroid is below its box centre.

Two treatments, both read off a live card:

- **studio** (and the default): a 4rem square at `border + 0.45rem` in from
  the card's corner. Measured 56x56 at (7.3, 7.3).
- **image**: the same star inside a circle, because `08_misc_mid.css` gives
  an image card's banner `border-radius: var(--radius-pill)` over the stars
  block's 4rem box: 56x56 at radius 9999px, `rgba(accent,0.12)` fill,
  `rgba(accent,0.28)` rim, the number in `--accent-bright` at `--fs-xs`,
  pinned `0.85rem` inside the PICTURE rather than the card. Measured at
  (18.89, 18.89).

The number is Stash's own `convertToRatingFormat` against Stash's own
configured system, from one guarded read of `{ configuration { ui } }` at
registration. That read is in the texture cache signature, so a banner baked
from the defaults before it lands rebakes within one 250ms poll rather than
leaving a stale number: the live signature reads `---stars/tenth...`.

| | DOM | canvas |
|---|---|---|
| studio star ring bbox | 48x48 at (594, 178) | 49x49 at (594, 178) |
| image star ring bbox | 46x46 at (41, 166) | 47x46 at (40, 166) |

The ring carries a few more lit pixels than the DOM's (400 against 303 on the
studio card), because the canvas builds the neon chain from repeated strokes
where CSS filters one silhouette. Side by side in `shots/sbs-banner-studio.png`
and `shots/sbs-banner-image.png`.

**Gallery and group cards draw without it, and say so.** This library holds 0
rated galleries of 6,421 and 0 rated groups of 1, so the treatment those two
cards take could not be read off any live card, and 7.11 says read the
mechanism rather than guess it. Each such subject logs once, naming itself,
and the whole page is no longer handed back for it: `/studios?q=vixen` and
`/images?sortby=rating&sortdir=desc` both draw the canvas with the banner on
it and zero errors.

### F7. The stretched row, and the 2.09px. `d474196`

**Where a flex line's spare height goes is not the same on all five types**,
and the tell was one computed value. Gallery and image cards carry
`margin-top: auto` on `.card-section`, so the slack opens as a GAP between
the picture and the text and everything below lands where the tallest card in
the line puts it; studio, tag and group keep their content at its natural top
and the slack falls out under the count row, which is what the canvas did for
all five. Measured on `/galleries?perPage=250` row 3: a one-line-title card
computes `margin-top: 16.0938px`, exactly its shortfall, and its rule and
count row sit at 257.72 and 268.52 like the two-line cards beside it. No CSS
rule sets that value; it is `auto` resolved.

Row-profile alignment of the card body against the DOM's, best offset over
y 938..1050:

| | before | after |
|---|---|---|
| gallery row 3 (stretched) | 15px | **0px**, mean abs diff 2.22 levels |
| gallery row 1 (natural) | 0px | 0px, 0.87 levels |

**The tag card's unexplained 2.09px** is `08_misc_mid.css`'s
`.tag-sub-tags + .tag-parent-tags, .tag-parent-tags + .tag-sub-tags
{ margin-top: 0.15rem }`, a margin that exists only when a tag carries BOTH a
parent row and a child row. 0.15rem is 2.1px and the two rows measure 16.2px
apart against a 14.11px line.

`/tags?perPage=250` after a stepped scroll that settles both builds' lazy
images:

| | DOM | canvas before | canvas after |
|---|---|---|---|
| `scrollHeight` | 14312 | 14302 (review) | **14309** |
| grid root height | 14055.80 | | 14052.45 |

9.6px of drift over 50 rows becomes 3.

### F8. The caption's link is drawn as a link. `d474196`

The old justification was that the DOM's light-mode caption link was white on
white at about 1.06:1. That theme bug is fixed on this candidate, so the
divergence now costs rather than saves. Measured on the live card in both
modes:

| card | dark link / caption | light link / caption |
|---|---|---|
| studio, group, gallery, image | `rgba(255,255,255,0.85)` / `0.55` | `rgba(0,0,0,0.85)` / `0.65` |
| tag | `rgb(192,132,252)` / `rgba(255,255,255,0.55)` | `color(srgb 0.317 0.11 0.505)` / `rgba(0,0,0,0.65)` |

So the tag card's caption link is `--accent-ink` in BOTH modes (one token,
because that token resolves to `--accent-bright` in dark), and every other
type's is `rgba(var(--fg-rgb), 0.85)`. `DetailRow` carries a `linkStart`
offset, the link is always the tail, and the plate draws the row as two runs.
`shots/sbs-card-dark.png` shows "DDF Network" brighter than "Part of" on both
sides; mean absolute difference over the whole card, DOM against canvas,
**1.82 grey levels**.

### F9. Hover matches. `d474196`

Refract's DOM card compounds two scales: `scale(1.04)` on the card and a
second `transform: scale(1.04)` on the picture inside it, clipped by the
header's `overflow: hidden`. The canvas scaled the card only. The picture now
takes its own 1.04 under a Pixi mask, created for the hovered card and
destroyed on leave, so it is one mask at a time.

Magenta wordmark bounding box on the same studio card, real pointer:

| | rest | hover |
|---|---|---|
| DOM | 192 | 207 (1.078) |
| canvas before | 192 | 198 (1.031) |
| canvas after | 192 | **208 (1.083)** |

Under `prefers-reduced-motion` the canvas still drops both the lift and both
scales and keeps the accent rim (measured 192 at hover, rim rgb(113,72,151)),
which remains better than the DOM's own behaviour there.

### F10. The image card's crop is Stash's. `d474196`

Stash's `index.scss` gives `.image-card-preview` an explicit per-zoom height
(240px at zoom 1, 360 at 2, 480 at 3, `auto` at 0) and Refract's
`aspect-ratio: 4/3` on the same element has no effect, because an explicit
height beats a ratio: the same trap the studio logo box is already documented
for. `.image-card-link` is the 4:3 box with `overflow: hidden` that the
picture is SEEN through. So the picture is cover-fit into
`headerW x previewHeight` and the top `headerH` of it is shown.

From a 640x423 source into a 259.19 box: the DOM shows 71.4% of its width and
the canvas used to show 88.1%. It now shows the same 71.4%, and the two crops
carry the same content at the same scale, mean absolute difference 6.38 grey
levels over the picture, which is F3's residual and not a crop difference.
`shots/sbs-imgcrop.png`.

### F11. The switch copy. Not this lane's file.

`refract.js` belongs to the settings-regroup lane and was not touched. One
sentence of plain copy for it, in the user's vocabulary rather than the
implementation's, and honest about what is still missing:

> **Faster studio, tag, group, gallery and image lists (preview).** Draws
> these five lists in one piece so they scroll smoothly on a big library.
> Everything works as before except the hover lists behind a card's counts,
> which do not appear yet.

"Same cards, same toolbar, same filters" should go: it was untrue when the
review wrote it and it is a claim rather than a description either way. The
count-row sentence needs rewording now that the counts are links again, and
the fallback sentence can go entirely, because a rated subject no longer
takes the page back.

### F12. The favourite's hit target is 44. `d474196`

It was `heart size + 14`, which is 42 on a studio card and 33.6 on a tag one.
Both floors are now 44, per 10.3. The drawn heart is unchanged, and Stash's
own favourite button is 39.2 x 30.5, so this is the larger target either way.

## Two things the coordinator relayed mid-run

**The performer lane's partial-row centring.** Already done here,
independently, and verified against the DOM (F4). Nothing merged.

**The scene grid lane's 60px canvas bleed.** Mirrored, at 40 rather than 60,
because 40 is what clears this bundle's own `FRAME_PAD` of 34 on every side
and there are no tier halos on these five card types to clear (every tier
selector in `03_cards.css` is scoped to `.performer-card` or `.scene-card`).
The canvas was `viewH` tall at `top: 0`, so the top 5px of a first-row card's
shadow texture fell outside it. Implemented as a bleed rather than an offset:
the wrapper moves up by the bleed AND the canvas grows by twice it, so the
surface still covers the whole viewport when a grid is mounted flush against
the top of the page, which a scroll-clamp change alone would not have done.

**Measured, and worth recording as a negative result**: the band above the
first row reads exactly the same before and after, to the grey level. The
existing 24px was already past the point where the shadow's ink survives
quantisation, and the ~2 levels by which that band sits lighter than the
DOM's is the shadow-model difference F2(a) leaves behind, not a clip. The
change is correctness rather than pixels.

**The zero-width guard** that arrived on `entity-pages` at 321cdaa is NOT
re-implemented here. `layout.ts` in this branch changes only `cellRect` and
adds `count` and `rowOriginX`, so the merge is trivial; the dist needs
rebuilding after the overseer merges.

## What did not regress

Everything the review listed under "what passed", re-measured:

- **Geometry**, canvas against DOM at 1440, 968, 807, 600 and 390: every card
  rect within 0.03px. At zoom 0, 1, 2 and 3 at 1440: within 0.03px.
- **One divergence the review's geometry pass did not reach, found and
  fixed**: caption rows are NOT line-clamped on the DOM card (only the tag
  DESCRIPTION is), and the canvas clamped them to one line. At 1440 every
  caption fits a line and it never shows; in the mobile grid at 390 the text
  box is 105px, "Part of Naughty America (Network)" takes two lines, and the
  DOM card measured 316.09 against the canvas's 302. Now 316.11 against
  316.09.
- **Dark frame pixels**: card fill 33.2 against 33.0, rim 60 against 59.
- **P5's conditions**: `prefers-reduced-transparency` lands on the DOM's
  value exactly in both modes (dark 28,28,29; light 248,248,250);
  `prefers-reduced-motion` drops the lift and both scales and keeps the rim;
  lite still bakes no hover glow (signature `-l-...`); light is drawn.
- **Focus**: the hit, the favourite and the new checkbox all take
  `rgb(192,132,252)` solid 2px at 2px offset and match `:focus-visible`.
- **Keyboard**: Space on a focused hit selects, Stash's toolbar reads 1, and
  the new control's `aria-checked` follows.
- **Determinism**: three cold loads of `/tags?perPage=250` identical to the
  digit (25 hits, 25 favourites, 25 checks, 13 counts, 91 root nodes, 603
  document nodes, `scrollHeight` 14309, `totalH` 14052.46, 0 errors).
- **Lifecycle**: route out to `/tags`, back, forward, back, and the pager:
  one `.refract-eg-root` and one `<canvas>` at all times, the diagnostics key
  following the route, no orphans, no errors.
- **All three WebGL switches at once**: `/studios`, `/galleries`, `/images`
  and `/tags` each draw their own canvas, `/performers` and `/scenes` hand
  off to their own bundles, zero errors on all six.
- **Empty state**: identical, 500 document nodes in both builds, no grid
  mounted in either.
- **Safety**: nothing written; 53 refract keys on the server, no preview key.

## What this cost, measured

The count row and the checkbox are DOM nodes, and getting those affordances
back is not free.

| `/studios?perPage=250` at 1440 | DOM grid | canvas, review | canvas, now |
|---|---|---|---|
| nodes in the grid container | 7,582 | 53 | **126** |
| style recalc + layout, x30, idle | 924.6 / 750.2 / 756.2 ms | 205 / 134 / 133 | **204.8 / 126.5 / 127.8** |
| JS heap | 111 MB | | 92.9 MB |
| mean frame over a scripted scroll | 3.08 ms | | 3.23 ms |
| median frame | 2.80 ms | | 2.80 ms |
| 95th percentile | 6.2 ms | | 6.5 ms |
| frames over 33ms of ~1300 | 0 | | 2 |

60x fewer nodes rather than 143x, and the recalculation figure is unchanged
against the review's baseline. The frame tail is the same bake-burst shape
the original build log recorded and was again not tuned.

## What is still open

1. **Thumbnail sharpness**, 0.849 to 0.938 of the DOM's edge energy against a
   10% bar. The remedy is a JS resample at 62ms per thumbnail; the numbers for
   every strategy tried are in F3 above so the next lane does not repeat them.
2. **The count row's hover popover LISTS.** The chips carry their label and
   their destination; the native `.hover-popover-content` list of tags or
   performers is still absent, and CLAUDE.md's own TODO on gallery performer
   popovers is the same question.
3. **The rating banner on gallery and group cards.** Not drawable from this
   library, because it holds no rated instance of either. A library that has
   one makes it a ten-minute measurement.
4. **The gutter's 3.8 levels** in light and 1.0 in dark, from two sprites'
   shadows composing differently from two siblings' box-shadows.
5. **The studio overlay** on gallery and image cards, and the **animated
   image preview**, both untouched from the first build.
6. **`showChildStudioContent`**, still unread, so a studio's counts are the
   plain ones when that setting is on.
7. **The other seven accents.** Everything measured here is purple. The
   count-row contrast that F2(b) fixes should be re-checked against yellow
   specifically, which 3.9 names as the binding case; the fix reads
   `--accent-ink` off the live page rather than computing a shade, so the
   risk is low and the check is still owed.
