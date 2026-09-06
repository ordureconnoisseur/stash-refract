# Review: the WebGL studio, tag, group, gallery and image grids

Reviewed on the deployed 1.25.0 candidate, build fingerprint `af8f76128f0d`
(`C:\Users\ethork\.stash\plugins\refract\`, entity-pages `4cfc936` per
`DEPLOYED_FROM.txt`), served through the auth proxy on :9998. One switch,
`refract.webglEntityGrids`, seeded explicitly in a prescript on every run and
never written to the server. Probe port 9241, `PROBE_LANE=review-entitygrids`,
a private copy of `probe.js` and `stamped.sh` extended with real pointer,
click, key and media emulation through CDP. Every run carried a write guard
widened by operation NAME to cover `studioUpdate`, `tagUpdate`, `groupUpdate`,
`galleryUpdate`, `imageUpdate` and the bulk forms, plus the error and console
captures. Library: 2,401 studios, 2,059 tags, **1 group**, 6,421 galleries,
393,984 images. Nothing in the repo changed but this file; nothing was
deployed; `{ configuration { ui } }` holds no `refract.webgl*` key after every
run, and the same 53 refract keys as before.

## 1. Verdict

The engineering underneath this is sound and the dark-mode result is very
close to parity: geometry is exact at five widths and four zooms, the frame
pixels match the DOM card to one level, five cold loads are byte-identical,
and the switch coexists with the performer and scene grids without
interference. What would embarrass the author first is that **a mouse cannot
enter selection mode at all**: hovering a card draws no checkbox, and a click
where Stash's checkbox lives navigates away instead of selecting, so every
bulk operation on these five lists is keyboard-only. Second is **light mode**,
which the build log claims as drawn rather than fallen back on and which is
measurably wrong from pixels: the card sinks below its own page instead of
lifting off it, and the count row fails the 4.5:1 reading floor at 3.41:1.
Safe to offer as a preview once F1 and F2 are fixed, not before.

## 2. Findings, ranked by how often a user would hit them

### F1. With a mouse, selection mode cannot be entered. Build.

**Steps.** `/studios?perPage=250`, switch on, 1440x1000, dark. Move the real
pointer to (320, 164), the point at which Stash's `.card-check` appears on the
second card, and click (CDP `Input.dispatchMouseEvent`, pressed and released).

**What happened.** `location.pathname` became `/studios/756/scenes`. Nothing
was selected. With the switch off the identical click leaves the route alone,
sets `.card-check:checked` to 1 and puts "1" in Stash's selection toolbar.

**Why.** The canvas draws no checkbox on hover (screenshot pair
`sbs-hover2.png`: the DOM card shows the circle top-left, the canvas card does
not), and `grid.ts`'s hit handler only routes a click to `select()` when
`this.cb.isSelecting()` is already true, which is `selectedIds.size > 0`. With
nothing selected, every left click navigates.

**What should happen.** What Stash does: a pointer on the card reveals a
checkbox in the top-left, and clicking it starts a selection. The capability
does exist from the keyboard, and it works well: focusing a hit and pressing
Space selected the card, Stash's own toolbar appeared with the count, the
canvas drew the accent rim and the tick where `.card-check` sits, Tab moved to
that card's favourite button and Space toggled it (the `studioUpdate` was
caught by the guard and never sent). So this is a mouse-only gap, not a
missing feature.

**Cost.** Bulk edit, bulk delete, merge and add-to-gallery are Stash's reasons
for the selection toolbar on all five of these lists, and on the canvas grid a
mouse user cannot reach any of them. P6 ("nothing Stash could do before a
redesign may become impossible after it"), and it is the same class of loss
that `HIDDEN_INVENTORY.md` files as GAP G13 on the performer card. The
navigation on a corner click is its own small harm: a user with the habit of
clicking there gets taken off the page.

### F2. Light mode is drawn, and three of its values are wrong from pixels. Build.

Light mode was forced through refract's own boot path (pinned localStorage
plus a swallowed settings mutation), not by toggling a body class, per 10.3.

**(a) The card fill sinks instead of lifting.** `/studios` 1440, light. Canvas
card interior reads rgb(239,239,239) against a gutter of rgb(238,238,238); the
DOM card reads rgb(254,254,254) against rgb(242,242,242). Reproduced on tags
(240 against a 251 page, DOM 253) and galleries (238, DOM 254). So the DOM
card is 7 to 12 levels lighter than its ground and the canvas card is 1 to 11
levels darker: the figure-ground relationship is inverted, and the card stops
reading as a raised plate.

**The mechanism, isolated.** `bakeFrame` sets `ctx.shadowColor/Blur/Offset`
and then fills the rounded rect with `theme.glassBg`. A canvas shadow is a
blurred copy of the shape drawn behind it in the same bitmap, so under a
translucent fill it shows through; CSS `box-shadow` is clipped to outside the
border box and never does. The error therefore scales with the fill's
transparency, which is exactly what the control shows: under
`prefers-reduced-transparency`, light `--glass-bg` becomes
`rgba(248,248,250,0.97)` and the canvas lands on rgb(246,246,248) against the
DOM's rgb(248,248,250), a 2-level error instead of 15. In dark, `--glass-bg`
is `rgba(255,255,255,0.06)` over a near-black page, so the same fault is
invisible: canvas and DOM both read rgb(28,28,28) exactly. Same reason the
canvas gutter is darker than the DOM's in every mode (dark 14 against 12,
light 238 against 242, light plus reduced transparency 228 against 243).

**(b) The count row fails the reading floor.** Contrast computed from rendered
pixels against the card's own rendered ground. Canvas count glyph core
rgb(168,85,247) on rgb(238,238,238) is **3.41:1**. The DOM draws the number at
`rgba(0,0,0,0.85)` and the icon at `color(srgb 0.317 0.11 0.505)`, measured
core rgb(88,37,134) on rgb(254,254,254), **10.29:1**. 3.9's floor for reading
text is 4.5:1, and a count is the sole carrier of its information. The canvas
is drawing `--accent-bright`, which light mode does not intend for text on a
card. The title survives at 4.64:1 (DOM 5.34) and the caption at 6.13 (DOM
9.36), both passing but both quieter than the DOM's.

**(c) The card loses its accent rim in light.** DOM light border is
`rgba(147,51,234,0.18)`, measured rgb(233,215,248), a lilac hairline. The
canvas reads `--glass-border`, which light defines as `rgba(0,0,0,0.10)`,
measured rgb(219,219,219) neutral grey. In dark both are `--glass-border` and
match (59 against 58), so this is light-only. See `sbs-tag-light.png`.

### F3. Thumbnails are visibly soft. Build, one line.

Edge energy (mean absolute first difference, both axes) over the same picture
region, canvas against DOM: tag cover 11.78 against 15.98 (**0.74x**), gallery
cover 11.76 against 15.84 (0.74x), studio logo at 390 4.80 against 5.59
(0.86x). Studio logos at 1440 match at 1.00 and zoom 3 at 1.01, because those
are upscales. `sbs-tagthumb.png` at 4x shows what 0.74 looks like: hair
strands, eyelashes and fabric texture present in the DOM and gone on the
canvas; on `/images` the DOM's contact-sheet timestamps are legible and the
canvas's are mush.

`makeCanvas` and `bakeThumb` never set `ctx.imageSmoothingQuality`, so a
640x430 source going into a 289x194 box (a 2.2x downscale) uses Chrome's
default low quality filter, while the DOM `<img>` gets the browser's high
quality path. P1 says the image is the subject, and on `/images` and
`/galleries` the picture is the whole card. Fix is
`imageSmoothingQuality = 'high'` or a two-step downscale.

### F4. The last partial row is left-aligned where Stash centres it. Build.

`/tags?q=creampie&perPage=250` at 1440, 17 results, 5 columns. Last row of 2:
DOM first card at x=441.8, canvas at x=17. A 425px displacement, with both
builds agreeing exactly on the four full rows above it. `/groups` (1 group) is
the same fault at its worst: DOM x=607, canvas x=17, a 590px displacement of
the only card on the page.

`layout.ts` computes `originX` to centre a FULL row of `cols` cards and then
places each card at `originX + (i % cols) * pitchX`, so a short final line
never re-centres. Stash's container is `justify-content: center` and re-centres
every flex line, including the last. This is hit by every search or filter
whose result count is not a multiple of the column count, by the last page of
every paged list (page 10 of `/studios` holds 151 items, so 1 card in the last
row, 566px out), and permanently by `/groups` on this instance.

### F5. The count row is inert and its labels are gone. Build (partly), design.

Confirmed as the build log states, with the cost measured. The DOM chips are
real anchors: `/scenes?c=(...studios...INCLUDES...)&sortby=date` and
`/performers?c=(...)&sortby=name`. A real pointer hover on the scenes chip at
(420, 384) raises a tooltip reading "8 Scenes"; the same pointer on the canvas
raises nothing and lifts the whole card instead.

Two separate losses. The click-through is a downgrade rather than a
disappearance, since the studio page reaches the same scenes and performers in
two clicks; that is P6 satisfied, but only just. The **tooltip has no
substitute at all**: on the canvas the count row is an unlabelled icon plus a
number, and the only cue that the play glyph means scenes and the person glyph
means performers is convention. On gallery cards the performer chip's hover
list (the native `.hover-popover-content` that CLAUDE.md's TODO describes) has
no substitute either. If only one thing here is fixed, make it the label.

### F6. The rating fallback flips a whole page on an ordinary sort. Design.

Exactly 1 rated studio of 2,401 (Vixen, rating100 80), 37 rated images of
393,984, 0 rated galleries, 0 rated groups. That is small, and the
consequences are not.

`/studios?perPage=250` draws the canvas. Clicking Stash's sort-direction
toggle once, to `sortdir=desc`, puts Vixen in the first 250 and the console
logs `studio: falling back to the DOM grid: a rated subject on this page`; the
whole grid becomes Stash's DOM cards with no notice to the user. The same
happens on page 10 of the ascending list and on `/studios?q=vixen`. A library
in which studios, galleries or groups are rated at all would see the canvas
rarely and never learn why the page keeps changing character.

The decision to hand the page back rather than draw a banner nobody has
reverse-engineered is right (7.11, rule 8). What is missing is any signal to
the user, and an honest framing in the switch copy: the fallback is not a rare
edge, it is one rated subject anywhere in the page.

### F7. A stretched flex line distributes its extra height differently. Build.

`/galleries?perPage=250` at 1440. Card rects are byte-identical between the
builds for all twelve measured, including row 3's taller 273.2 x 306.5. Inside
that row, everything below the picture sits 15px higher on the canvas: title
baseline at y=955 against the DOM's y=970, and the rule below it at 992
against 1007 (`sbs-gal-row3.png`). The DOM appears to give the stretch to the
picture section and the canvas gives it to the card's bottom padding.

Page-level accumulation, measured after a full scripted scroll so the DOM's
lazy images have settled: `/tags?perPage=250` canvas `scrollHeight` 14302
against the DOM's 14312, last card at document y 13912.1 against 13921.7. So
9.6px of drift over 50 rows, consistent with the tag parent-plus-child 2.09px
the build log reports unexplained.

### F8. The caption's link is drawn as ordinary caption text, and the reason given for it is now stale. Build.

The build log draws the whole caption in one colour because the DOM's
light-mode caption link was white on white at about 1.06:1. **On the deployed
candidate that theme bug is fixed.** Measured on `af8f76128f0d`, light: the
studio caption link computes `rgba(0,0,0,0.85)` against a `rgba(0,0,0,0.65)`
caption, and the tag caption link computes `color(srgb 0.317 0.11 0.505)`,
purple-900. Both readable, both clearly a link.

So the divergence now costs rather than saves. It is worst on tag cards, where
the DOM link is `rgb(192,132,252)` in dark and purple-900 in light, the accent,
and is the only coloured thing in the card body; the canvas draws it in the
same muted grey as "Sub-tag of". See `sbs-tag-light.png`, where "2 Tags" and
"6 Tags" are purple on the right and grey on the left. On studio cards the DOM
link is `rgba(255,255,255,0.85)` against `.55` in dark, which is the smaller
difference the build log describes.

### F9. Hover under-scales. Build.

Measured from the wordmark's magenta bounding box on the same studio card,
real pointer hover: rest 192px wide on the canvas and 191 on the DOM; hover
198 (1.031) on the canvas and 207 (1.084) on the DOM. Refract's DOM card
compounds the card's `scale(1.04)` with a second zoom on the image; the canvas
scales the card only. Under `prefers-reduced-motion` the canvas correctly
drops both the 2px lift and the scale while keeping the accent rim, which is
better than the DOM (still `matrix3d(1.04 ...)`); that DOM failure belongs to
whichever lane owns the card hover rule, not here.

### F10. The image card's crop is not Stash's. Build.

The DOM renders the image at 259.2 x 240 with `object-fit: cover` from a
640x430 source, showing about 72% of its width. The canvas covers into the
header box, 259.2 x 194.4, showing about 90%. Visible on every image card as a
wider, more distant framing (`sbs-image.png`), compounded by F3's softness.

### F11. The switch copy is written in the implementation's vocabulary. Design.

"WebGL studio, tag, group, gallery and image grids (preview)", "Draw those
five lists on one canvas each instead of thousands of DOM nodes". 6.21: labels
name what the user controls in their vocabulary, "Lite mode", never "disable
backdrop-filter". WebGL, canvas and DOM nodes are all three the
implementation. The same copy also says "Same cards, same toolbar, same
filters", which F1 and F2 make untrue. The count-row sentence and the fallback
sentence are exactly right and should stay. This is shared with the performer
and scene grid switches, so it is a house question rather than this lane's
alone.

### F12. The favourite button is 42x42, under the 44px floor. Note, not a regression.

`.refract-eg-fav` computes 42x42. Stash's own is 39.2 x 30.5, so the canvas
improves on what it replaces and no user loses anything; recorded because
10.3's checklist counts it.

## 3. What passed, so the fix lane does not re-verify it

- **Geometry.** Card and header rects match the DOM exactly at 1440, 968, 807,
  600 and 390, at zoom 0 through 3, and in the mobile grid mode below 768.
  `/galleries` twelve cards byte-identical. No horizontal overflow anywhere.
- **Dark-mode frame pixels.** Card fill rgb(28,28,28) both, rim 59 against 58,
  studio logo tile 43 both. Lite dark is the same again.
- **Studio logo fit.** Fifteen logos measured against the DOM's contain-fit,
  from 194x24 (8:1 wide) to 123x119 (near square): every width, height and
  origin within 2px.
- **P5's five conditions.** `prefers-reduced-transparency` repoints
  `--glass-bg` to `rgba(28,28,30,0.95)` and the canvas lands on rgb(28,28,29),
  identical to the DOM. `prefers-reduced-motion` drops lift and scale, keeps
  the rim. Lite adds no glow. Light is drawn (with F2's faults).
- **Focus.** The hit and the favourite both take a visible ring,
  `rgb(192,132,252)` solid 2px at 2px offset, and both match `:focus-visible`
  with keyboard modality armed.
- **Keyboard.** Space on a focused hit selects and Stash's own toolbar
  reflects it; Tab reaches the card's favourite; Space toggles it. The canvas
  draws the tick where `.card-check` sits (6.19) and the accent rim.
- **Determinism.** Five cold loads of `/tags?perPage=250` identical to the
  digit: 30 hits, 30 favourites, 63 root nodes, 567 document nodes, 14302
  scrollHeight, zero errors.
- **Lifecycle.** Pager, route out to `/tags`, browser back, forward, back
  again: one `.refract-eg-root` and one `<canvas>` at all times, no orphans,
  no errors, document nodes 566 to 572 across a full round trip.
- **Switch flip mid-session** takes effect on the next render of one of those
  lists and leaves nothing behind in either direction.
- **All three WebGL switches on at once** (`webglEntityGrids`,
  `webglPerformerGrid`, `webglSceneGrid`): `/studios`, `/performers`,
  `/scenes`, `/galleries`, `/images` each hand off to the right bundle, one
  canvas alive at a time, no errors. The entity grids also mount inside a
  detail page's tab.
- **The numbers themselves.** Count-row values match the DOM on all five
  types (studios 8/3, 17/15, 20/8, 27/18; tags 1, 2, 5, 27; galleries 61, 100,
  117, 59; images 1).
- **Page height is right from the first frame.** The canvas reports 14302 at
  load and after settling; the DOM reports 13201 and grows 1,111px as its lazy
  images arrive. The scrollbar is honest on the canvas and is not on the DOM.
- **Empty state** is identical: Stash mounts no grid at all for a zero-result
  filter, in both builds.
- **The no-image card.** Tags without a picture draw Stash's placeholder
  glyph, and galleries without a cover draw theirs, at the same size and
  position as the DOM.
- **Safety.** No studio, tag, group, gallery or image was written. Every
  `studioUpdate` and `tagUpdate` the favourite heart raised was swallowed by
  the guard, and `{ configuration { ui } }` holds no `refract.webgl*` key.

## 4. What could not be exercised, and why

- **The group grid at any scale.** This library holds one group, so `/groups`
  is a single card and nothing about pitch, rows or scrolling can be claimed
  from it. Everything said about groups here is that one card.
- **`showChildStudioContent`.** The key is absent from this instance's UI
  config, so the counts-are-wrong-when-it-is-on gap the build log lists as
  item 6 is unverified either way.
- **The studio overlay on gallery and image cards.** 4 galleries and 4,307
  images here carry a studio, but none is on page 1 of either list, and the
  only studio I could route an image list to (Vixen, the one rated studio)
  returned 0 images. Reported as not drawn on the build log's word.
- **The animated image preview**, for the same reason plus the need for a
  hover on a card that has one.
- **The rating banner drawn.** By design the page hands back, so there is
  nothing to compare.
- **Touch.** The 44px floor was measured in CSS pixels, not tapped.
- **The other seven accents.** Everything here is purple. The palette is read
  from `--accent-rgb` off the live body and the build log records a live
  accent flip rebaking correctly, so the risk is low, but I did not measure
  it, and F2(b)'s failing count-row contrast should be re-checked against
  yellow specifically, which 3.9 names as the binding case.
