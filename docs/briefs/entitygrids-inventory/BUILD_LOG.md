# entitygrids-inventory build log

The two gaps in the WebGL studio, tag, group, gallery and image grids that
are this bundle's own, so that the canvas grids can be on by default in
1.25.0: the studio overlay's LOGO form on a gallery or image card, and the
ANIMATED PREVIEW on an image card. Branch `entitygrids-inventory`, worktree
`C:\Users\ethork\Projects\stash-refract-entitygridsinv`, based on
`entity-pages` at `3c884e2`. Only `grid-entities/` changed, plus this log and
its shots. `layout.ts` is shared with `grid` and `grid-scenes` and was not
touched; neither was `css/`, `refract.js` or `grid/src`.

The two remaining gaps, the 3D tilt with its glare and the count row's hover
popover lists, are being built as shared modules for every canvas grid and
are not this bundle's to draw. They are recorded at the foot of this log.

## Environment

- **One dev plugin, not two.** The theme ships this bundle, so the JS needs
  an id that sorts AFTER `refract` to load first and win `patch.instead`:
  `refract-zz-eginv-dev`. There is no CSS dev plugin, because this lane
  changed no CSS: `grid-entities/dist/refract-entitygrids.css` is
  byte-identical to the committed copy (`\r` stripped from both sides,
  sha256 `ed9d53f6cbd9`), so the theme's own copy of it is the right one and
  a second sheet could only add a tie to win. Both facts checked rather than
  assumed. The dev plugin was removed at the end of the lane; the theme's own
  deploy directory was never written.
- **A hand-over is invisible without proof**, so every run carried
  `pre-first-wins.js`, which keeps the FIRST registration of each of the five
  patch points and drops every later one. Every run reported **dropped 5,
  kept 5**, one per point, so the copy under every number below is this
  lane's.
- Probe port **9257**, `PROBE_LANE=entitygrids-inventory`, fresh copies of
  the CURRENT `tools/measure/probe.js` and `stamped.sh` with 9223 changed to
  9257 and nothing else, plus `tools/measure/entity/` beside them because
  `stamped.sh` reads `entity/pre-light.js` from its own directory. No private
  probe feature was written. The hover work is the shared `PROBE_HOVER` and
  the shared `PROBE_ACTIONS` (whose clipped `shot` step exists, in its own
  words, to make "a 60 ms sampling rate affordable" - that is the step the
  preview timeline below is built on); the conditions are the shared
  `PROBE_MEDIA`; the widths are the shared dimension argument.
- Prescripts in order: `pre-first-wins.js`, `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js`, `pre-clear.js`, the fixture (`pre-fx.js`, with a generated
  one-line config before it when a run wants a different logo or no clips),
  `pre-lite.js` on lite runs, then exactly one seed
  (`pre-webglEntityGrids-on.js` or `-off.js`). Light runs additionally carry
  `entity/pre-light.js` through `stamped.sh`. Every prescript ends with a
  semicolon.
- One server: the user's library behind the auth proxy on **:9998**, read
  only, the guard on every run.
- **Before and after both measured on the live instance.** The before build
  is the committed dist at `3c884e2`, fingerprint `d832a081b1ae`, which is
  also entitygrids-fixes-4's after; the after build is `1c45baa82cc3`, which
  is the hash the committed dist rebuilds to.
- `{ configuration { ui } }` after the runs: **52** refract keys, no `own*`
  key, no `webgl*` key, and `lightMode`, `liteMode` and `accent` absent,
  which is where the last three lanes left it.
- Nothing was written. No studio, tag, group, gallery or image was written,
  and no image, thumbnail or preview was generated on the server.

## The fixture, and why this lane needs one

Neither thing this lane draws occurs anywhere in the user's library. Both
were established by read-only query before a line was written:

- **A gallery or image whose studio has its own logo: none.** 2,406 studios,
  1,884 of them with a real logo, and the five that carry any gallery or
  image between them (EYE 1026, Instagram 2358, Reddit 2361, Redgifs 2359,
  X 2360) every one serving Stash's `?default=true` placeholder. So Stash's
  own `StudioOverlay` renders the NAME on every gallery and image card on
  this server, and there is nothing to measure a drawn logo against.
- **An image with an animated preview: none.** `paths.preview` is non-empty
  only when the clip file exists (`GetClipPreviewPath`), and this server's
  generated directory has no `clips` folder at all. 394,009 images, zero
  previews, confirmed both by query and on disk at `E:\StashData\generated`.

Creating either would mean writing to the user's library, which this lane
may not do. So the fixture is on the READ path and nowhere else:
`pre-fx.js` rewrites the GraphQL response in the browser before Apollo
caches it, so Stash's DOM card and the canvas card are handed the SAME
record and every comparison below stays like for like. It rewrites two
fields and nothing else, both to assets this same Stash already serves:

    studio.image_path   -> /studio/315/image  (288 x 86 png)  or /studio/2139/image (144 x 144)
    image.paths.preview -> four /scene/<id>/preview clips

`window.__egFixture` reports how many records each rule touched, so a run
that measured an unrewritten page cannot be mistaken for one that measured a
rewritten one; every figure below comes with its count.

**Three things the fixture taught, all of them rig lessons:**

- **Same origin, always.** Stash builds these URLs from the request's own
  Host header, so a page loaded on 127.0.0.1 gets 127.0.0.1 URLs. The first
  version hardcoded `localhost`, which loads but TAINTS any canvas the video
  is drawn into: `getImageData` throws and the WebGL upload refuses, so the
  empty-frame guard and the texture would both have failed for a reason with
  nothing to do with the code under test.
- **A studio page's own header reads the same record.** Apollo normalises by
  id, so rewriting `studio.image_path` on an image also changes
  `Studio:1026`, and on `/studios/1026/images` that resizes the page header
  and moves the whole grid: 1.96px up when the studio field was dropped, 55px
  down when it was pointed at a 1x1. Every isolation pair below is therefore
  measured on a studio-FILTERED list route
  (`/images?c=(...studios...)`), which has no such header. Card 0 sits at the
  identical rect on all four shots of every pair.
- **Isolating one overlay's ink needs a control that changes only the ink.**
  The two builds do not render a photograph identically (the
  thumbnail-sharpness row on the ledger), and that noise swamps a 109 x 50
  box. So each build is shot twice, once with the logo and once with the
  overlay pointed at a 1x1 transparent PNG, and the pair is differenced: the
  page, the layout and the photograph cancel, and what is left is the logo.
  `isolate.py` in the lane scratch.

## Item 1. The studio overlay's logo form. `39a2eb3`

**Ruled**: where the DOM card shows the studio's logo image instead of its
name, the canvas draws the same image at the same box with the same opacity
and halo; the name form entitygrids-fixes-3 matched stays for studios
without a logo.

Stash's `StudioOverlay` picks between the two: the NAME when
`interface.showStudioAsText` is on or the studio's image is the
`?default=true` placeholder, the LOGO otherwise. `describe` returned only the
name and `null` for the logo case; it returns both now, exactly one of them
ever set, and the logo comes back as a URL rather than as drawn output
because a picture cannot be baked into a plate that is drawn synchronously
from the record. It gets its own texture and its own sprite.

**The halo is nothing, and that is measured rather than assumed.** The four
layer text shadow `04_filters.css` pins on the overlay's `<a>` is a TEXT
shadow and paints nothing around an image. On the live fixtured card the
`<img>` reports `filter: none`, `box-shadow: none` and `opacity: 1`, inside
the container's group `opacity: 0.75`. So the sprite carries alpha 0.75 and
no shadow at all.

**TWO THINGS ABOUT THE BOX ARE NOT WHAT THE OVERLAY'S OWN CSS SAYS.** The
block that dresses it is three declarations:

    .studio-overlay .image-thumbnail  height: 50px; width: 100%; object-fit: contain

and it is not the whole story, because Stash's BASE rule for the same class
survives the parts that block does not override:

    .image-thumbnail  height: 100px; min-width: 50px; object-fit: cover;
                      object-position: center top

- **The width is not the 40 per cent on its own.** `.studio-overlay` caps
  the row at 40% of the card and the `<a>` inside it is `inline-block`, so
  its width is shrink-to-fit; the img's `width: 100%` is circular there and
  Chrome resolves the img's max-content contribution from the height it DOES
  have, 50px, through the intrinsic ratio. Then `min-width: 50px` puts a
  floor under it, and in CSS a minimum beats a maximum. Both branches
  measured: a 288 x 86 logo on a 273.19 card wants 167.4 and clamps to 109.27;
  a 144 x 144 logo on a 452 card at zoom 3 wants 50, under the 180.8 cap and
  on the 50 floor, and gets 50.
- **The picture hangs from the TOP of the 50px box, not the middle.** The
  overlay's block sets the fit and says nothing about `object-position`, so
  the base rule's `center top` survives. Nothing in the sheets reads that way
  and no rule in any loaded stylesheet matches the element for that property
  by name; the computed value on the live `<img>` is `50% 0%`, and the drawn
  ink settled it: the DOM's logo occupies rows 152 to 183 of a box whose top
  is 151.94, where a centred contain would have started at 160.6. The first
  build of this centred it and sat exactly 8px low with everything else
  already matching.

So the box is `max(50, min(0.4 * cardW, naturalW * 50 / naturalH))` wide and
50 tall, at the same 0.7rem inset from the card's top and right edges the
name form uses, with the picture contained inside it against the top edge.

**The logo's own ink, isolated against a blank-logo control of the same
build**, at 1440 on `/images` filtered to studio 2358, 40 records rewritten:

| | canvas | DOM |
|---|---|---|
| ink box, dark | 172, 152, 108, 32 | 171, 152, 109, 32 |
| ink box, light | 172, 152, 108, 32 | 171, 152, 109, 32 |
| ink pixels above the ground | 1830 | 1892 |
| mean grey inside the ink | 148.54 | 145.90 |
| ground under it (blank control) | 101.06 | 100.92 |

The predicted box was 109.27 x 50 at (171.11, 151.94) with the picture
contained to 109.27 x 32.63 against its top; both builds draw that, and they
differ by one column at the ink threshold, which is the faint left edge of a
wordmark.

**Canvas against the DOM directly, over the same box**, with the control
that says how much of the difference is the photograph underneath rather
than the logo:

| box, 1440 dark | mean abs diff | max | mean grey canvas | mean grey DOM |
|---|---|---|---|---|
| overlay box, logo drawn | **3.48** | 58 | 116.66 | 116.30 |
| overlay box, logo blank (control) | 0.48 | 9 | 100.72 | 100.64 |
| a same-size box on the same card's picture | 0.94 | 14 | 134.59 | 134.78 |
| the whole picture of card 0 | 1.59 | 67 | 114.50 | 114.44 |

Light reads the same picture the same way, which is the point of the theme's
carve-out: 3.49 mean, 116.70 against 116.34. The residual is the
thumbnail-sharpness row already on the ledger, sharpened by a wordmark being
the highest-frequency thing on the card.

**The other two cases.**

| | canvas | DOM |
|---|---|---|
| square logo, 144 x 144, zoom 3, card 452: ink box | **419, 152, 50, 50** | 419, 152, 50, 50 |
| ink pixels | 2313 | 2312 |
| mean grey in the ink | 125.78 | 125.11 |
| canvas against DOM over the box | 6.33 mean (control 0.20) | |
| gallery card, `/galleries` filtered to 1026: ink box | 313, 177, 109, 32 | 314, 177, 108, 32 |
| mean grey over the box | 166.64 | 166.80 |
| canvas against DOM over the box | 6.48 mean (control 3.21) | |
| at 390, card 171.09: ink box | 114, 129, 68, 20 | 113, 129, 68, 20 |
| mean grey over the box | 111.82 | 110.74 |

The square case lands on the `min-width` floor and is exact to the pixel in
all four numbers. The 390 case predicts 68.44 x 50 at (113.24, 128.30) with
the picture contained to 68.44 x 20.4; both builds draw it.

**The name form did not regress.** With the fixture pointed back at the
placeholder, the same route and box reads 1.73 mean absolute difference
between the two builds, which is where entitygrids-fixes-3 left it, and the
DOM draws zero overlay images.

`shots/sbs-logo.png`: canvas, DOM, and the blank control at 5x.
`shots/sbs-logo-square.png`: the square case, canvas and DOM at 6x.

## Item 2. The animated image preview. `39a2eb3`

**Ruled**: where the DOM image card plays a preview clip, the canvas does the
same through the scene grid's proven pattern copied into this bundle, so a
hover plays the clip and a leave restores the cover, with the cover never
replaced by an empty frame.

**What Stash actually does is not a hover at all.** `ImageCard.Image` renders
a `<video loop autoPlay playsInline>` in place of the `<img>` whenever
`paths.preview` is not the empty string, from MOUNT. Measured on a fixtured
40-card page at 1440: four `<video>` elements, `autoplay true`, `loop true`,
`objectFit: cover`, with no pointer anywhere near them. A stock grid of 250
previewable images decodes one clip per card, continuously.

The canvas does what the user can see and nothing else: ONE video element for
the whole grid, created on the first hover and reused, never in the document,
frames drawn through a 2D canvas into a canvas texture. A grid at rest
decodes nothing, and the whole page holds **0** video elements against the
DOM's 4.

`preview.ts` carries the reasoning; it is the scene grid's pattern copied
rather than imported, because the two bundles build separately and neither
may reach into the other's source. Kept in substance: the single element, the
2D-canvas frame path (Pixi's video texture reads back empty on this machine
and its `VideoSource` recurses to a stack overflow on the second hover), the
generation counter, `loadedGen` separating this hover's frames from the last
card's, and the card-specific sprite against the card-sized texture.

**Three divergences, each with its own measured reason, all written into the
file rather than quietly taken:**

1. **No lead-in seek.** The scene grid starts 0.8s in because Stash builds a
   scene preview from twelve segments and the first is the scene's opening.
   An image's clip preview is the image's own animation, and Stash's own card
   plays it from zero and loops it, so seeking would throw away the first
   quarter of the thing the user came to see.
2. **No hover delay.** The scene grid waits 200ms because
   `components/Scenes/styles.scss` puts a `transition-delay: 0.2s` on
   `.scene-card:hover .scene-card-preview-video`. No such rule exists for an
   image card: measured on the live card, `.image-card-preview-image` carries
   `transition: transform 0.4s` and no delay, and the element is playing
   before a pointer arrives. The closest the canvas can get to "already
   playing" is to start at the hover.
3. **The empty-frame floor guards the cover, and only the cover**, so it
   applies until this hover's first real frame lands and not after it. This
   is where the scene grid's version, which holds every dark frame for the
   life of the hover, was measurably wrong for this surface: the darkest of
   the four clips refused **113** draw attempts in 1.4 seconds and stood
   still while Stash's own element played every one of them. Once a frame is
   attached there is no cover left to protect and refusing the dark ones does
   not save a picture, it freezes one. A black opening is not a picture and
   is still refused; `drew` resets per hover, so every hover gets the guard
   again.

**How dark the openings really are.** Each clip loaded off screen, seeked,
and the frame reduced the way the guard reduces it:

| clip | duration | t=0 | 0.2 | 0.4 | 0.6 | 0.8 | 1.2 |
|---|---|---|---|---|---|---|---|
| 99308 | 9.03 | 145.4 | 144.8 | 144.4 | 145.5 | 140.6 | 139.1 |
| 190602 | 30.05 | **0.0** | 8.1 | 62.9 | 27.5 | 46.1 | 63.2 |
| 14639 | 9.03 | **1.0** | 177.1 | 175.0 | 173.2 | 174.1 | 174.8 |
| 179225 | 30.02 | 199.0 | 198.4 | 198.4 | 199.0 | 199.2 | 188.5 |

Two of the four open on a frame with no picture in it at all. Stash's own
card shows that frame; this does not.

**The hover, sampled.** A real pointer onto each of the four cards, then a
run of clipped screenshots of that card's picture, 26 of them, mean cadence
**52.7 ms** (min 45, max 108) over the first 1.35 seconds, with the card's
own rest shot before the move and another after the pointer leaves. Mean grey
of a 230 x 150 crop:

| card | at rest | first samples | clip takes over at | minimum during the hover | after the pointer leaves |
|---|---|---|---|---|---|
| 0 (99308) | 118.8 | 125 | 46 ms | 122.1 | **118.8** |
| 1 (190602) | 143.9 | 148 148 148 148 148 148 148 | 360 ms | 30.0 | **143.9** |
| 2 (14639) | 134.7 | 138 138 | 115 ms | 138.4 | **134.7** |
| 3 (179225) | 148.7 | 151 | 52 ms | 150.7 | **148.7** |

Every card returns to its rest luminance EXACTLY when the pointer leaves, to
the tenth of a grey level: the cover is restored, not redrawn approximately.
Card 1 is the whole point of the floor: its clip opens black, and for the
first 360ms the card reads its own cover (148, against a rest shot of 143.9,
the difference being the card's 1.04 hover zoom) rather than the black frame
the DOM would show. Its 30.0 minimum is the clip's own dark content, drawn,
because after the first real frame the guard is off; the guard's own counter
recorded 114 refusals before that frame and none after it.

`shots/strip-preview.png`: card 1 at rest, through the hover, and after the
leave.

**Ten consecutive hovers**, cycling the four cards, checking the layer's
state at each:

| | result |
|---|---|
| hovers with a frame drawn and a sprite attached | **10 of 10** |
| hovers cleanly detached and stopped on leaving | **10 of 10** |
| `<video>` elements in the document, at every check | **0** |
| console errors | **0** |
| play() rejections recorded | none |

**Two states that had to be checked separately**, because confusing them is
what made this a once-per-page-load feature on the scene grid: whether a
texture exists, and whether a sprite is attached to the card under the
pointer. `state()` reports both, and both were true on every one of the ten.

**What a card with no clip does: nothing.** Hovering card 4, which the
fixture left without a preview, leaves the layer at index -1, inactive,
nothing drawn, zero videos. The four types that never have a clip cost
nothing at all.

**A scroll under the pointer, and a resize under it.** A wheel scroll of 1400
with a preview playing unmounts the card and clears the layer: index -1,
nothing attached, one root, zero videos, zero errors. A resize from 1440 to
390 with a preview playing relayouts, and the card that lands under the
stationary pointer starts its own: 12 hits, one root, zero videos, still
attached and drawn, no stale transform.

**Light, lite and reduced motion** all play, all with zero errors and zero
video elements. That is the DOM's behaviour in each: no rule in any of the
theme's twenty `prefers-reduced-motion` blocks touches a video or a preview,
and lite strips a card's transform rather than its picture. The
reduced-motion case is the same shape as entitygrids-fixes-4's finding 5: the
disagreement, if there is one, is the theme's to settle and drawing something
the CSS does not is not the way to raise it.

## What did not regress

- **Routes.** `/studios?perPage=250`, `/tags?perPage=250`, `/groups`,
  `/galleries` and `/images`, at 1440 and 390, canvas: one
  `.refract-eg-root`, one `.refract-eg-canvas`, **zero DOM cards**, zero
  video elements, zero errors and no horizontal overflow on all ten. Card
  rects unchanged from entitygrids-fixes-4's readings: `/studios` 1440 card 0
  `[17, 142.14, 273.19, 285.91]`, `/tags` 390 card 0
  `[20.39, 104.50, 171.09, 223.03]`.
- **The hovered card's box.** `/images` filtered, 1440 dark, pointer on card
  0: canvas `[11.54, 136.33, 284.11, 301.91]` against the DOM's
  `[11.55, 136.32, 284.12, 301.90]`, which is entitygrids-fixes-4's hover
  geometry intact under a new sprite in the same container.
- **Document nodes.** `/images?perPage=40` at 1440: **605** on the canvas
  against **1534** on the DOM, and the DOM's count includes four `<video>`
  elements decoding continuously. On `/studios?perPage=250` the canvas reads
  634 against entitygrids-fixes-4's 636.
- **Safety.** No studio, tag, group, gallery or image was written on either
  build. The server config holds 52 refract keys with no `own*` and no
  `webgl*` among them.

## What is still open

**The two shared modules, which this lane was told not to build**, and which
are what the console line still names:

1. **The 3D tilt and its glare.** `initCardTilts` binds every `.grid-card`,
   which is all five of these types, and the canvas draws neither.
   entitygrids-fixes-4 measured it: at (150, 300) on `/studios?perPage=250`
   the DOM card reports `matrix3d(1.04, 3.19e-05, -0.00290, ...)`, a glare
   inner layer at opacity 0.0935, and 250 `.stash-tilt-glare` nodes. Pending
   the shared module.
2. **The count row's hover popover lists.** The chips carry their label and
   their destination and are real controls; what they do not do is open the
   list. Pending the shared module.

**One thing this lane found and did not fix, with its number**, because
fixing it properly is a change to `bakePlate` that touches all five card
types and belongs in a lane with that scope:

- **The studio overlay does not fade out on hover.** Stash's own
  `GridCard/styles.scss` takes `.studio-overlay` to `opacity: 0` over 0.5s
  while the card is hovered, and puts it back at 0.75 if the pointer is on
  the overlay itself. Measured on the fixtured `/images` route at 1440 dark,
  the overlay's region on the hovered card reads **117.78** on the canvas
  against the DOM's **104.94**: the DOM has faded it away and the canvas is
  still drawing it. This is NOT new with the logo, and it is not worse for
  it: the NAME form has the same divergence and has had it since
  entitygrids-fixes-3, because the name is baked into the card's plate
  texture. Making it right means lifting the name out of the plate into its
  own sprite beside the logo's and giving both a 0.5s alpha ramp, so that the
  two forms keep behaving identically. Deliberately not done here: a
  one-sprite fix would have made the logo correct and left the name wrong,
  which is a worse state than one honest row.

**Everything entitygrids-fixes-3 left open that this lane did not touch** is
unchanged: thumbnail sharpness (0.79 to 1.01), a card at a fractional screen
x having a softer rim, `--shadow-2xl` being added rather than swapped on
hover, and `08_misc_mid.css` drawing the stripped O counter in
`--accent-bright` at 3.92:1 on the light card.

## For the overseer: the switch help text

The entity grids' switch in `refract.js` currently says "Three things are not
drawn yet: the hover lists behind a card's counts, a studio's logo on gallery
and image cards, and the moving preview on image cards." Two of those three
are drawn now. This lane may not edit `refract.js`, so the exact replacement
sentence is:

> Two things are not drawn yet: the card's 3D tilt under the pointer and the
> glare that sweeps with it, and the hover lists behind a card's counts.

(entitygrids-fixes-4 proposed a four-item version of the same sentence, which
this supersedes: its middle two items are the ones this lane closed.)
