# Review round 2: the WebGL studio, tag, group, gallery and image grids

Reviewed on the deployed 1.25.0 candidate: `refract.js` fingerprint
`d6c1ea5fd22f`, whole deploy directory (js plus every css) `5516a82917aa`,
`C:\Users\ethork\.stash\plugins\refract\`, entity-pages `8f08057` per
`DEPLOYED_FROM.txt`. The deployed `grid-entities/dist/refract-entitygrids.js`
and `.css` are byte-identical to the repo tree at that commit, so the bundle
under every number below is the one the fix lane committed.

Served through the auth proxy on :9998. Probe port 9244,
`PROBE_LANE=review2-entitygrids`, a private copy of `probe.js` and
`stamped.sh` extended with real pointer moves, clicks, `Space`, arrows,
`Emulation.setEmulatedMedia` and scripted scrolling through CDP. Every run
carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js` and exactly one seed
(`pre-webglEntityGrids-on.js` / `-off.js`), which pin the key on
`Storage.prototype`. Light-mode runs also carried
`tools/measure/entity/pre-light.js`; the yellow-accent and lite runs carried
equivalent pins written for this review. Every run reported `swallowed: 1`,
which is stash-tv's `ConfigurePlugin`, and no scene route was visited so the
`stashUserscriptLibrary` throw never appeared.

Library: 2,401 studios, 2,059 tags, 1 group, 6,421 galleries, 393,984 images.
Rated: 1 studio, 37 images, 0 galleries, 0 groups, confirmed by query.

Nothing in the repo changed but this file. Nothing was deployed. After every
run `{ configuration { ui } }` holds the same **53** refract keys, no
`own*` key and no `webgl*` key, and `lightMode`, `liteMode` and `accent`
are all still absent from the server object.

## 1. Verdict

Every one of round 1's twelve findings is closed on this build, including the
two that blocked it: a real pointer click at (324, 169) now puts
`aria-checked` on the card and **1** in Stash's own toolbar while leaving the
route alone, and light mode's card fill, rim and count-row ink all land on the
DOM's rendered values (fill 252 over a 242 gutter, rim rgb(234,216,249) on
both, count ink rgb(81,28,129) at 11.26:1 against 4.5). It is safe to offer as
a preview today and it is not yet safe as the default, because three things
Stash draws are still not drawn at all: the hover lists behind a card's
counts, the studio overlay on gallery and image cards, and the rating banner
on gallery and group cards, which now goes missing silently rather than
handing the page back. What would embarrass the author first is the image
card's O-count tooltip, which reads **"1 o_counter"**, a raw react-intl
message id on a shipped surface where Stash's own reads "O Count"; second is
the switch's help text, which promises "everything works as before except the
hover lists behind a card's counts" while the console line beside it names
four gaps.

## 2. Re-verification of round 1, by its own steps and numbers

My number is beside the lane's in every row.

| # | Round 1 finding | Status | Measured here |
|---|---|---|---|
| F1 | Mouse cannot enter selection mode | **Closed** | Real click at (324, 169) on `/studios?perPage=250`, 1440, dark: `aria-checked` true on card 2, path stays `/studios?sortby=name&perPage=250`, Stash's own toolbar reads `1`. Click at (437, 260) still navigates, to `/studios/756/scenes?sortby=date`. Select card 2 then click card 3's body: 2 selected, toolbar reads `2`. Click a chip while a selection runs: toggles, route unchanged. Hover reveals the control: the check box region (25, 152, 36x36) reads mean 40.51 with the pointer on the card and 36.33 with it away, min 33 max 42 flat when not hovered against min 23 max 112 when hovered; the DOM's same box reads 39.77. Control box 44x44 at (18.75, 146.69), against Stash's own 17.5x17.5 |
| F2(a) | Light card fill sinks below its page | **Closed** | `/studios` 1440 light. Card interior reads 252 at x=18..44 and the vertical profile through the card (252, 253, 254 as it descends) matches the DOM level for level. Gutter 5x5 at (293, 298): canvas 243.2, DOM 239.4. Dark gutter 15.88 against 14.88. Figure and ground are the right way up |
| F2(b) | Count row 3.41:1, under the reading floor | **Closed** | Darkest ink in the first studio chip, light: rgb(81,28,129) on a 253 ground, **11.26:1**, the same pixel value as the DOM's. Also checked with the yellow preset, which 3.9 names as the binding case: rgb(89,54,4), **10.56:1** |
| F2(c) | Card loses its accent rim in light | **Closed** | Rim at x=17: rgb(234,216,249) on the canvas and rgb(234,216,249) on the DOM. Yellow preset: rgb(236,225,208) on both |
| F3 | Thumbnails visibly soft | **Still open**, improved | Edge energy over the same picture box, canvas against DOM: tag covers 0.849 and **0.794**; gallery covers 0.875, 0.919, 0.877; image covers 0.899, 0.938, 0.906, 0.938. Studio logos 1.012 at 1440 and 0.985 at 390, so wordmarks are fine and photographs are not. Visible at 4x on a tag cover: eyelashes and hair strands present on the DOM and gone on the canvas |
| F4 | Last partial row left-aligned | **Closed** | `/tags?q=creampie&perPage=250`, last row of 2: canvas 441.80, DOM 441.81, and the three full rows above agree exactly. `/groups`, the one card: 607.00 against 607. `/studios?perPage=250&p=10` scrolled to the foot, last row of 1: 583.39 against 583.41 |
| F5 | Count row inert and unlabelled | **Closed for the link and the label, still open for the lists** | The chips are real `<a>` elements with `title` and `href`. First studio chip: title "8 Scenes", href byte-identical to the DOM's `/scenes?c=(...756...)&sortby=date`, box (409.25, 373.05, 24.22 x 24). A real click at (421, 385) lands on that route. The **popover lists are absent**: a real pointer on the gallery performers chip raises `.hover-popover-content` on the DOM reading "Aaliyah Hadid Abella Danger Adriana Chechik" and raises nothing on the canvas. See N1 for the one chip whose label is wrong, and N4 for the delivery |
| F6 | Rating fallback flips a whole page | **Closed** | `pageReason()` returns null, so no page hands back for a rated subject. `/studios?q=vixen`, `/studios?perPage=250&sortdir=desc` and `/images?sortby=rating&sortdir=desc` all draw the canvas with zero errors. Banner drawn and correct: studio star ink bbox 50x49 at (594, 178) against the DOM's 50x50 at (593, 177), number "4" on both; image banner bbox 61x61 at (310, 152) on both, number "5" on both, circle and radius right. Also checked in light, which the fix lane did not: shape and number right, see N7 for the glow |
| F7 | Stretched flex line distributes height differently | **Closed** | `/galleries?perPage=250` at 1440x1400, row 3 (the 306.55 row): row-profile best offset **0**, mean abs diff 1.73 grey levels; the natural row 1, offset 0 at 0.53. Row rects match to 0.03px on all five rows. Page-level: `/tags?perPage=250` after a scripted scroll that settles the DOM's lazy images, canvas `scrollHeight` 14309 from the first frame, DOM 13201 growing to 14312; grid root 14052.45 against 14055.80, so 3.35px over 50 rows where round 1 read 9.6 |
| F8 | Caption link drawn as ordinary caption text | **Closed** | Tag caption, dark: link brightest rgb(178,123,232) canvas against rgb(180,124,235) DOM, prefix grey 150 against 148. Light: link darkest rgb(98,51,142) against rgb(103,56,145), contrast 8.66:1 against 8.09:1, prefix grey on both |
| F9 | Hover under-scales | **Closed** | Wordmark ink bbox on the same studio card, real pointer: rest 193 wide on both, hover **209 on both** (1.083). The canvas's hovered picture sits about 1.5px higher than the DOM's (canvas y 225..257, DOM 226..259), which is inside the noise of a scaled sprite. Under `prefers-reduced-motion` the canvas holds the wordmark at 193, identical to rest, and draws the accent rim rgb(112,71,150); the DOM still scales to 208 and draws no rim, so the canvas is the correct one of the two |
| F10 | Image card's crop is not Stash's | **Closed** | Same picture box on the four row-1 image cards, canvas against DOM, mean absolute difference 3.83, 6.19, 8.76 and 3.39 grey levels. A wrong crop would be an order of magnitude worse; what is left is F3's resampling |
| F11 | Switch copy in the implementation's vocabulary | **Closed** | Label "Studio, tag, group, gallery and image lists". Help "Draws these five lists in one piece so they scroll smoothly on a big library. Everything works as before except the hover lists behind a card's counts, which do not appear yet. Takes effect the next time one of those lists loads." No WebGL, no canvas, no DOM nodes, sentence case, no em dashes. The sentence is not true, which is N4 |
| F12 | Favourite 42x42, under the floor | **Closed** | 44x44 computed and measured on studio cards (235.7, 147.02) and on tag cards (213.91, 173.83), where it used to be 33.6 |

Twelve findings, **eleven fully closed**, one (F3) improved and still open,
one (F5) closed in its larger half with the popover lists still missing.

## 3. New findings, ranked by how often a user would hit them

### N1. The image card's O-count chip shows a raw message id, loses its pill and shifts the count row. Build.

**Steps.** `/images?perPage=250`, switch on, 1440, dark. Read the count row on
the first card, and hover its first chip.

**What happened.** The canvas draws a bare drop glyph and a number in a
`<span>` 20.7 x 24 at (129.39, 398.44), carrying `title="1 o_counter"`.
Stash draws `ButtonGroup.count-button.increment-only`, 41 x 24 at
(119.13, 398.41), with `background rgba(168,85,247,0.12)`,
`border 1px solid rgba(168,85,247,0.28)` and `border-radius 9999px`, the
three-drop SweatDrops glyph, and `title="O Count"`.

**Why.** `grid-entities/src/component.ts` line 203 maps the `o` chip to the
message id `o_counter` in both its singular and plural slots. There is no
`o_counter` key in Stash's catalogue, so `intl.formatMessage` falls through
and returns the id. The real key is `o_count`, and Stash's own
`OCounterButton` uses `o_count_sfw` ("Likes") when
`configuration.interface.sfwContentMode` is on, which the canvas does not
read at all, so an SFW-mode library loses the relabel and the thumbs-up icon
as well as getting the raw key. Stash's title is also the bare label, not
`${count} ${label}`, so the shape is wrong even once the id is fixed.

**What should happen.** "O Count", or "Likes" in SFW content mode, in a pill
that matches the DOM's box.

**Cost.** 6.21: a label names what the user controls in their vocabulary; a
react-intl message id is not even the implementation's vocabulary, it is its
storage. The missing pill is a 6.7 chip recipe dropped, and because the count
row is centred, a 20px narrower chip moves every mark in that row: the DOM's
row starts at 119.13 and the canvas's at 129.39. Rare on this library (20
images of 393,984 carry an O count) and common on a library that uses the
counter, which is most of them.

### N2. The count-row icons are hand-drawn approximations, not Stash's glyphs. Build.

**Steps.** Any of the five lists, switch on. Compare a count row against the
DOM's at 8x.

**What happened.** The scene chip's ring is heavier and its play triangle
much larger than Stash's; the performer glyph is a stick figure with wide
angled shoulders where Stash draws a round head over a shoulder arc; the
image glyph is a plain mountain in a heavy frame where Stash's carries the
corner dot and a diagonal; the O glyph is one teardrop where Stash draws
three. The chips also measure a few pixels narrower than the DOM's as a
result.

**Why.** `plate.ts`'s `drawIcon` draws ten marks from arcs and lines. Its
comment gives the reason as "the platform substitutes a colour emoji for
several of these and a colour emoji ignores `fillStyle`", and then
"shipping FontAwesome path data for ten icons was not worth it in this
phase". The first half is a reason not to use the *font*; it is not a reason
not to use the *paths*, and the same file already does exactly that for the
favourite (`FA_HEART`, a `Path2D` of FontAwesome's solid heart, with the
identical emoji problem recorded above it).

**What should happen.** 6.12: "filled Font Awesome-style paths (matching
Stash's own icon set) ... matching whichever the surrounding Stash context
uses". These grids sit one route away from DOM grids that draw the real
glyphs, so the two sets are visible side by side across a session.

**Cost.** Every card with a count row, which is most cards on four of the
five lists. Low individually, constant in aggregate.

### N3. The studio overlay is missing on gallery and image cards. Build.

**Steps.** `/studios/1026/galleries` and `/studios/1026/images`, 1440, dark,
switch on and off.

**What happened.** The DOM draws `.studio-overlay` reading "EYE", 26.4 x 19
at (401.7, 455.4) on every gallery card and 26.4 x 19.7 at (263.1, 430.3) on
every image card. The canvas draws nothing there; the pixel box differs by
9.24 grey levels and the label is simply absent.

**What should happen.** P6. The build log lists this as open from the first
build and round 1 could not exercise it; it is exercisable, and this is what
it looks like.

**Cost.** 4 galleries and 4,307 images carry a studio here, so on this
library it bites only inside a studio's own tabs. On a library that files
everything under a studio it is every gallery and image card, and the studio
is the second thing after the picture that identifies one.

### N4. The switch's help text names one gap where the build has four. Design.

**Steps.** Settings, Interface, Refract. Read the help under "Studio, tag,
group, gallery and image lists".

**What happened.** "Everything works as before except the hover lists behind
a card's counts, which do not appear yet." The grid's own console line, on
every load, says: "not drawn: the count row's hover popover lists ...; the
rating banner on gallery and group cards; the studio overlay on gallery and
image cards; the animated image preview". Three of those four are invisible
to the user until they hit them.

The same help also says "Takes effect the next time one of those lists
loads", and it does not: the switch is polled four times a second and the
grid swaps on the current route within 2.5s in both directions, measured.
Understating is cheaper than overstating, but it is still wrong.

**What should happen.** 6.21 and P8: the copy says what the theme knows. The
console already has the honest sentence; the setting should carry it, or at
least not claim the opposite. A user who reads the help and then loses the
studio label off their gallery cards has been told the wrong thing by the
control they used.

### N5. In light mode the card's outer edge carries a grey fringe the DOM has no equivalent for. Build.

**Steps.** `/studios?perPage=250` or `/tags?perPage=250` at 1440, light.
Sample across a card's right edge.

**What happened.** Canvas: x=289 reads rgb(240,228,250), a weak lilac, and
x=290 reads **rgb(203,197,208)**, which is 36 levels darker than the 242
gutter beside it and darker than either the rim or the card. DOM: x=289 reads
rgb(231,213,246), the lilac rim at full strength, and x=290 is plain gutter,
239. Cards 2 and 3 show the same fringe at rgb(208,199,217) and
rgb(221,206,234); card 4, whose right edge lands nearer a whole pixel, does
not. The card's LEFT edge matches the DOM exactly, so this is an asymmetry,
not a colour choice. The same mechanism shows in dark as a light halo instead
(canvas 27 against the DOM's 15 just outside the edge) and along the bottom,
more weakly (227 against 233).

**Why, probably.** F2(a)'s three-pass shadow cuts the border box out with
`destination-out` and then lays the fill; a card box whose right edge is at
a fractional device pixel (290.22, 573.41, 856.59) leaves the cut and the
fill disagreeing by a fraction of a pixel, and the shadow shows through the
seam. It is the same family as the gutter residual in N6.

**Cost.** Visible only as a slightly heavier, greyer rim on three cards in
four, in light mode. Small, but it is the card's edge and it is on every
page.

### N6. The gutter is still lighter than the DOM's. Build, and already the fix lane's own open item.

Measured independently: light 243.2 against 239.4, dark 15.88 against 14.88,
5x5 at the middle of the gutter between cards 1 and 2 on `/studios` at 1440.
Identical to the numbers the fix lane reported and reported rather than
tuned. Recorded here so the next lane does not have to re-establish it.

### N7. The rating banner's neon chain is heavier than the DOM's, in both modes. Build.

Studio card, dark: the star ring carries 701 lit pixels on the canvas against
597 on the DOM at the same threshold and box. Image card, dark: 657 against
562. Light, over the 56x56 banner: mean absolute difference 5.46 grey levels,
with the canvas's darkest glow pixel rgb(169,94,236) against the DOM's
rgb(196,150,237), so the canvas's halo is roughly twice as saturated. Side by
side at 5x the canvas reads as a brighter, harder-edged star.

The fix lane names the cause (repeated strokes against one CSS-filtered
silhouette) and it is right; what it did not measure is that light is the
worse of the two, because the DOM's white stroke all but disappears against a
near-white card and the canvas's does not. P1's rule is that chrome does not
out-saturate content, and this is the one mark on the card that is allowed to
be loud, so it is a nit rather than a fault. Only 1 studio and 37 images here
carry a rating.

### N8. The 44px floor was applied to two of the four canvas controls. Note, not a regression.

The hit is the whole card, the checkbox and the favourite were both raised to
44x44, and the count chips are 24.2 x 24. Stash's own chips are 24 x 24, so
nothing is lost and the row would have to be re-laid out to change it.
Recorded because 10.3's checklist counts it and because the lane clearly
applied the rule elsewhere.

### N9. The favourite writes straight to /graphql, outside Apollo, and reverts in silence on failure. Build.

`pluginApi.ts`'s `gql()` is a bare `fetch('/graphql')`; `grid.ts` line 452 is
`this.cb.setFavourite(d.id, next).catch(() => apply(!next))`. So the mutation
never reaches Stash's Apollo cache, and the card holds its own `fav` flag
because Apollo's records are frozen (the comment in `renderer.ts` explains
this well, and it is a real constraint).

I could not demonstrate a user-visible desync, because the write guard
swallowed every mutation and I will not write to the user's library to find
out. What is certain from the source is that Stash's cached list keeps the
old value after a canvas favourite, where its own card's mutation hook would
have updated it, and that a failed write empties the heart again with no
message. Stash's own studio card has the same silent-failure behaviour, so
only the cache half is a divergence. Flagged as a build follow-up rather than
a finding to fix now.

### N10. "Organized" is a hard-coded English literal. Build, one line.

`spec.ts` pushes the organized chip with `title: 'Organized'`. Stash renders
`<FormattedMessage id="organized" />`. Identical in en-GB and wrong in every
other locale, alongside N1's `o_counter`. Both are the same one-line class of
fix.

## 4. What passed, so the fix lane does not re-verify it

- **Geometry.** Row origins, card widths and card heights match the DOM to
  0.03px at 1440, 968, 807, 600 and 390, and at zoom 0, 1, 2 and 3 (6, 5, 4
  and 3 columns). Whole-viewport row-profile alignment against the DOM at
  best offset 0 in every one of those.
- **Full-frame parity.** Mean absolute difference over the grid area, canvas
  against DOM: purple dark 1.98, purple light 1.91 (studios); tags light
  3.10, galleries light 4.96, images light 6.14, groups light 0.04; yellow
  dark 1.98, yellow light 1.91; lite dark 2.04, lite light 1.80;
  reduced motion 2.00; reduced transparency dark 1.75 and light 1.99;
  968 2.14, 807 1.46, 600 2.04, 390 3.28. The residual is F3's resampling.
- **P5's five conditions.** Under `prefers-reduced-transparency` the card
  fill is byte-identical to the DOM in both modes (dark 28,28,29; light
  248,248,250). Lite dark is identical at 31.48. Reduced motion drops the
  lift and both scales and keeps the accent rim, which is better than the
  DOM's own behaviour. Light is drawn, with N5 the only remaining fault.
- **The other accents.** The yellow preset, which 3.9 names as the binding
  light-mode case, matches: count ink rgb(89,54,4) at 10.56:1 and the card
  rim rgb(236,225,208) identical to the DOM's.
- **Focus.** The hit, the checkbox, the favourite and each count chip all
  take `rgb(192,132,252) solid 2px` at `2px` offset and all four match
  `:focus-visible` with keyboard modality armed.
- **Tab order and reach.** Per card, in reading order: hit, checkbox, count
  chips, favourite. Accessible names are complete and in the house voice
  ("Select 1By-Day", "Add 1By-Day to favourites", "8 Scenes"). 180 real Tab
  presses walked from the nav bar through 30-odd cards to `scrollY` 1561,
  the hit layer recycling correctly as the browser scrolled focus into view,
  so **every card in a 250-item page is reachable by keyboard** despite only
  25 hits existing at a time. Space on a focused hit selects and Stash's own
  toolbar follows.
- **Determinism.** Five cold loads of `/tags?perPage=250` identical to the
  digit: 25 hits, 25 favourites, 25 checks, 13 counts, 91 root nodes, 593
  document nodes, `scrollHeight` 14309, zero errors.
- **Lifecycle.** Ten route changes between `/studios` and `/tags`, then back,
  forward and back: exactly one `.refract-eg-root`, one
  `.refract-eg-canvas-wrap` and one `<canvas>` at every step, document nodes
  stable at 597 and 630, zero errors, no orphans.
- **Switch flip mid-session.** Off then on, without leaving the route: the
  canvas unmounts to 250 DOM cards and remounts, each within 2.5s, both
  directions clean, zero errors.
- **All three WebGL switches at once.** `/performers` takes `refract-grid`,
  `/scenes` takes `refract-scenegrid`, and `/studios`, `/tags`, `/groups`,
  `/galleries`, `/images` each take `refract-entitygrids`; one canvas alive
  at a time on all seven routes, zero errors.
- **Mounting inside a detail tab.** The Subsidiary Studios tab of studio 505
  draws 25 hits inside the tab at (32, 593.8), grid root at y=588.8, no
  errors.
- **The canvas bleed.** The wrapper is 1526 x 1080 for a 1440 x 1000
  viewport, 40px on every side, and it tracks scroll (viewport y = -40 at
  `scrollY` 3000) rather than sitting at a fixed offset. The band above row
  one matches the DOM to **0.19 grey levels**, max 2, so nothing is clipped;
  the fix lane's "correctness rather than pixels" reading is right.
- **The settings surface these cards depend on.** The only body classes any
  rule in `css/` gates a `.studio-card`, `.tag-card`, `.group-card`,
  `.gallery-card` or `.image-card` on are `.refract-lite` and
  `.refract-light`, and `CARD_ELEMS` has no group for these five types, so
  `readCardConfig`'s four reads are the complete set. No tier class is
  applied to these cards either (`refract-tier-high` lands on the banner, not
  the card, and every `refract-card-tier-*` rule is a performer or scene
  one).
- **Empty state.** `/tags?q=zzzzqqqnothing`: no grid mounted in either build,
  479 document nodes against 481.
- **The sparse card.** A studio with no counts draws no chip row on either
  build; tags with no cover draw Stash's placeholder at the same size and
  position.
- **The numbers and their plurals.** "1 Scene" against "2 Scenes",
  "3 Performers", "61 Images", "1 Gallery", all matching the DOM's values on
  all five types.
- **The cost it was built for.** `/studios?perPage=250` at 1440: 114 nodes in
  the grid container against the DOM's 7,582, and 30 forced style recalc plus
  layout passes in 237ms against 1,140ms. `/images?perPage=250`: 79 against
  6,259 nodes, 217ms against 921ms. One trade-off worth recording: the JS
  heap is roughly constant at 108MB whichever list is drawn, which is 80MB
  below the DOM grid on `/studios` (188.8) and 11MB above it on `/images`
  (97.5).
- **Safety.** No studio, tag, group, gallery or image was written. The
  favourite's `studioUpdate` was caught by the guard, and the server config
  still holds 53 refract keys with no `own*` or `webgl*` among them.

## 5. The open ledger, row by row

**"Entity grid thumbnails are softer than the DOM's (sharpness 0.85 to 0.94
... the only thing that closes it is a Catmull-Rom resample at about 62ms per
thumbnail)."** **Still true, and the stated floor is optimistic.** Measured
independently: the worst tag cover on `/tags?perPage=250` page 1 is **0.794**,
below the row's 0.85. The full spread over eight photographic covers is 0.794
to 0.938, and studio wordmarks are 0.985 to 1.012 because those are upscales.
The row should read "0.79 to 0.94".

**"Hover popovers behind a card's counts are absent on every canvas grid."**
**Still true.** Verified with a real pointer at (139, 406) on
`/galleries?perPage=250`: the DOM raises `.hover-popover-content` listing
"Aaliyah Hadid, Abella Danger, Adriana Chechik" and the canvas raises nothing.
The chip does now carry "3 Performers" as a `title`, so the count is labelled;
the names are not reachable from the grid at all. Worth adding to the row: the
canvas delivers its labels through the native `title` attribute, so even where
the words are right they arrive as an unstyled OS tooltip after the platform's
delay, where Stash's arrive immediately in the themed bootstrap popover that
6.8 re-pegs.

**"Gallery and group rating banners on the entity grid draw without a measured
treatment because no rated instance of either exists on this library."**
**Still true**, and the consequence is now worse than when it was written.
Confirmed by query: 0 rated galleries of 6,421 and 0 rated groups of 1. But
F6 removed the page-level hand-back, so where the old build handed a rated
gallery's page back to the DOM and showed the right thing, this build draws
the canvas and the banner is simply missing, with only a console line to say
so. The row should say that the fallback that used to cover this case is gone.

**"Performer and entity grid canvases are the viewport's height, so tier halos
are clipped above the first row."** **Closed for the entity grid.** The
wrapper is viewport plus 40 on every side and tracks scroll; the band above
row one matches the DOM to 0.19 grey levels. The performer grid half of the
row is not mine to close.

Two rows I would add:

- **The chip icons are hand-drawn marks, not Stash's FontAwesome paths**
  (N2), with the note that `plate.ts` already ships FontAwesome path data for
  the heart, so the stated obstacle does not apply.
- **The entity grid's favourite writes outside Apollo** (N9), so Stash's
  cached list keeps the old value; the same question presumably applies to
  the performer grid.

## 6. What I could not exercise, and why

- **The gallery and group rating banner drawn.** No rated instance exists
  (0 of 6,421 and 0 of 1, by query). A fixture with one makes it a ten-minute
  measurement, as the build log says.
- **The animated image preview.** `/images?perPage=250` renders 250
  `.image-card-preview` divs and zero `<video>` elements on the DOM grid, so
  there is nothing on page 1 to compare against.
- **`showChildStudioContent`.** Absent from this instance's UI config, so
  Stash's default (off) applies and the canvas's plain `scene_count` is
  correct here. The divergence when it is on is real and unverified: Stash's
  `StudioCard` switches to `scene_count_all` and `performer_count_all` and
  the canvas has no branch for it. It is a studio-card question only; the tag
  equivalent, `showChildTagContent`, touches only the tag detail page.
- **`sfwContentMode`.** Also absent, so N1's "Likes" relabel and thumbs-up
  icon could only be read from Stash's source, not from a live card.
- **Shift-click range selection.** My probe sends no modifier keys. The
  `shiftKey` argument is threaded from `grid.ts` through
  `props.onSelectChange`, so Stash's own handler receives it; whether the
  range comes out right was not measured.
- **Touch.** The 44px targets were measured in CSS pixels, not tapped.
- **The other six accents.** Purple and yellow were measured; yellow is the
  case 3.9 names as binding, and the palette is read off the live body, so
  the remaining six are low risk and still unmeasured.
