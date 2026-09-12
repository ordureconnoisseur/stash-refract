# entitygrids-ship build log

Review round 5 passed the studio, tag and group lists as defaults and failed
the image and gallery lists on inventory, with four smaller items. This lane
closes N1 to N6 of `docs/briefs/review5-entitygrids/REVIEW.md`. Branch
`entitygrids-ship`, worktree
`C:\Users\ethork\Projects\stash-refract-entitygridsship`, based on
`entity-pages` at `f508247`. Only `grid-entities/` changed, plus this log and
its shots. `layout.ts` is shared with `grid` and `grid-scenes` and was not
touched; neither was `css/`, `refract.js` or `grid/src`.

## Environment

- **Two dev plugins, and both were needed.** The theme ships this bundle, so
  the JS needs an id that sorts AFTER `refract` to load first and win
  `patch.instead`: `refract-zzzz-egship-dev`. This lane also changes
  `grid-entities/src/style.css`, so it needs a CSS dev plugin whose id sorts
  BEFORE everything else and therefore loads last:
  `aa-egship-css-dev`.
  - The template's rule is that a CSS dev plugin must ship the whole tail of
    the theme's stylesheet list from its own sheet onward, because a lone
    sheet can lose a tie to a later one. Checked rather than assumed here:
    the string `refract-eg-` appears in exactly ONE of the 43 deployed
    stylesheets, `grid-entities/dist/refract-entitygrids.css`, and in none of
    `css/*.css`, `grid-scenes/dist/refract-scenegrid.css` or
    `pages-studio/dist/refract-studio.css`. No other sheet in the deploy
    declares a selector this one declares, so there is no tie to lose and the
    lone sheet is correct. Shipping stale copies of two other lanes' live
    sheets would have been the larger risk: three other ship lanes are
    running against the same server.
  - Both dev plugins were removed at the end of the lane; the theme's own
    deploy directory was never written.
- **A hand-over is invisible without proof**, so every run carries
  `pre-first-wins.js`, which keeps the FIRST registration of each of the five
  patch points, drops every later one, and RECORDS THE STACK of both. Every
  run reports **dropped 5, kept 5**, and the stacks name the two copies:

      kept    ... at http://127.0.0.1:9998/plugin/refract-zzzz-egship-dev/javascript:1084
      dropped ... at http://127.0.0.1:9998/plugin/refract/javascript:28726

  so the copy under every number below is this lane's and the one stood down
  is the theme's.
- Probe port **9257**, `PROBE_LANE=entitygrids-ship`, fresh copies of the
  current `tools/measure/probe.js` and `stamped.sh` with 9223 changed to 9257
  and nothing else, plus `tools/measure/entity/` beside them because
  `stamped.sh` reads `entity/pre-light.js` from its own directory. No private
  probe feature was written: the pointer work is the shared `PROBE_HOVER` and
  `PROBE_ACTIONS`, the clicks the shared `PROBE_CLICKS` and `PROBE_ACTIONS`,
  the keys the shared `PROBE_KEYS`, the widths the shared dimension argument,
  the conditions the shared `PROBE_MEDIA`.
- Prescripts in order: `pre-first-wins.js`, `pre-errs.js`, `pre-logs.js`,
  `pre-guard.js`, `pre-clear.js`, then a fixture where one is named, then at
  most one seed. **The primary runs carry no seed**: the switch defaults on
  in 1.25.0, `pre-clear.js` removes the key, and every primary run below
  reports `localStorage.getItem('refract.webglEntityGrids') === null`. The
  `-off` seed is used only for the DOM control. Every prescript ends with a
  semicolon.
- One server: the user's library behind the auth proxy on **:9998**, read
  only, the write guard on every run.
- `tools/` is a junction that does not follow a worktree and was linked
  before the first commit, along with the `CLAUDE.md` hard link.

## N1a. The image card's way into the lightbox

**Ruled**: the image card gets the target Stash's `.preview-button` gives it,
a real click opening Stash's Lightbox exactly as on the DOM card (0 to 59
Lightbox nodes, the same image, Escape closing it), measured on `/images`
with real clicks on three cards.

### What the DOM control actually is, measured before a line was written

The review named `.preview-button` and its magnifier. On the theme's live
card the target is bigger than that and the reason is in `refract.js`:

    function initImageCardLightbox() {
      document.body.addEventListener("click", function (e) {
        var img = e.target.closest && e.target.closest(".image-card img");
        ...
        e.preventDefault(); e.stopPropagation(); trigger.click();
      }, true);
    }

a capture-phase listener that turns a click ANYWHERE on an image card's
picture into a click on that card's `.preview-button button`. Traced with a
document-level capture listener of my own, at 1440 dark with the switch `0`,
a real click at (153, 509):

    mousedown  trusted   IMG.image-card-preview-image   card 5
    click      trusted   IMG.image-card-preview-image   card 5
    click      UNTRUSTED BUTTON.btn btn-primary         card 5

The untrusted click is `trigger.click()`. The route stayed
`/images?perPage=40` and the document went from 0 to 59 `Lightbox` nodes with
the carousel holding 156205, 156206, 156207, centred on card 5's own image.
So on the theme's image card a click on the picture opens the lightbox and
never navigates, and that, not a 30px glyph, is the affordance the canvas had
to give back.

The other numbers the DOM hands over, at 1440, card 0:

| | DOM |
|---|---|
| `.preview-button` nodes on a 40-card page | 40 |
| `.image-card-preview` (the picture's LAYOUT box) | 24.03, 149.14, 259.19 x 240 |
| `.image-card-link` (what is SEEN of it, `overflow: hidden`) | 24.03, 149.14, 259.19 x **194.39** |
| the glyph | 30.80 x 30.80, `fill: rgb(245, 248, 250)`, `filter: drop-shadow(rgba(0,0,0,0.7) 0 2px 6px)` |
| the glyph's opacity, at rest / hovered | **0** / **1**, `transition: opacity 0.22s` |
| the glyph's box | 138.22, **491.61**, 30.80 x 30.80 |

**The 491.61 is the DOM's own bug and is not reproduced.** `.preview-button`
is `position: absolute; height: 100%` with no `top`, so its static position
applies and the live element computes `top: 240px`: the glyph is drawn one
whole picture below the card it belongs to, over the row beneath. The review
recorded it as a CSS lane's, and it makes the affordance worse rather than
better. The canvas draws the glyph where a correctly resolved `height: 100%`
box puts it, which is `top + (240 - 35.05) / 2` inside the picture's layout
box: **138.22, 251.61**. The 35.05 is the inline line box Stash's `<svg>`
sits in and is measured, not derived.

### After, on the canvas, same page and same widths

| | DOM | canvas | delta |
|---|---|---|---|
| lightbox target, card 0 | 24.03, 149.14, 259.19 x 194.39 | **24.00, 149.14, 259.19 x 194.39** | 0.03, 0.00, 0.00, 0.00 |
| lightbox target, card 1 | 307.22, 149.14, 259.19 x 194.39 | **307.19, 149.14, 259.19 x 194.39** | 0.03, 0.00, 0.00, 0.00 |
| glyph box (DOM's, displacement removed) | 138.22, 251.61, 30.80 x 30.80 | **138.20, 251.61, 30.80 x 30.80** | 0.02, 0.00, 0.00, 0.00 |
| glyph alpha at rest | 0 | **0** | |
| glyph alpha hovered | 1 | **1** | |
| glyph fill, dark and light | rgb(245, 248, 250) | rgb(245, 248, 250) | |
| targets on a 25-card viewport | 25 `.preview-button` | 25 `.refract-eg-preview` | |
| `elementFromPoint` at the picture's centre | the picture | `A.refract-eg-preview` | |

`fill: rgb(245, 248, 250)` is the same in dark and in light on the DOM card:
`08_misc_mid.css` sets `color: #fff !important` on the button but Stash's own
`.fa-icon { color: $text-color }` is on the SVG and wins. So the canvas draws
a literal and not a token, which is written down in `plate.ts` rather than
left to look like an oversight.

### The clicks, three cards, both builds

`/images?perPage=40`, 1440, dark, a real pointer move onto the picture, a
real click, then a real Escape.

| card | build | Lightbox nodes | header | carousel | route | after Escape |
|---|---|---|---|---|---|---|
| 0 | DOM | 0 -> **58** | 1 / 40 | 156201, 156202 | unchanged | **0** |
| 0 | canvas | 0 -> **58** | 1 / 40 | 156201, 156202 | unchanged | **0** |
| 1 | DOM | 0 -> **59** | 2 / 40 | 156201, 156202, 156203 | unchanged | **0** |
| 1 | canvas | 0 -> **59** | 2 / 40 | 156201, 156202, 156203 | unchanged | **0** |
| 2 | DOM | 0 -> **59** | 3 / 40 | 156202, 156203, 156204 | unchanged | **0** |
| 2 | canvas | 0 -> **59** | 3 / 40 | 156202, 156203, 156204 | unchanged | **0** |

Card 0 is 58 rather than 59 on both builds because the carousel at index 0
has no previous slide; the review's 59 was a card with one. Every figure
agrees, including which image the carousel is centred on and the page
indicator.

**One honest note about the DOM's flakiness, because it is the control.** The
FIRST attempt at card 1 on the DOM build did nothing at all: 0 Lightbox
nodes, route unchanged. Two immediate retries both gave 59. The canvas
opened it on the first attempt in every run. The likely cause is that
`initImageCardLightbox` is bound from refract.js's mutation watcher and the
canvas target is bound when the card mounts, but it is not proven and is
recorded as an observation rather than a claim.

### Decisions

- **An anchor, not a button.** `.refract-eg-preview` is an `<a>` at the
  card's own href, so a plain left click opens the lightbox and every
  modified click is left to the browser: middle-click, ctrl-click, copy link
  address and the status bar all work. The DOM card does not manage that -
  its capture handler swallows a ctrl-click too and opens the lightbox in
  place. **This is the one deliberate divergence in this item**, it is in the
  canvas card's favour, and it is here rather than in a silent code comment.
- **Hidden while a selection is running**, because Stash's own is:
  `ImageCardGrid` passes `onPreview` only while `selectedIds.size < 1`. With
  the target hidden the card's own hit rect takes the click, which already
  toggles the selection, and the drawn glyph goes with it.
- **The label is this bundle's own English**, not Stash's catalogue: Stash's
  button is icon-only and has no accessible name at all, and there is no
  message id for it (`dialogs.lightbox.*` are the lightbox's own options).
  `aria-label` reads "Open <title> in the lightbox"; the DOM's reads nothing.
- **`cursor: zoom-in`** on the target, where the DOM inherits the link's
  pointer. A control that opens a viewer says so.

Shot: `shots/n1a-canvas-dark.png` (card 0 hovered, the glyph over its
picture), `shots/n1a-canvas-light.png`, `shots/n1a-dom-dark.png`.

## N1b. The gallery card's cover scrubber

**Ruled**: measure what the DOM control does first, then draw and wire the
same on the canvas with the front and scene grids' scrubber pattern, measured
against the DOM.

### What the DOM control does, measured first

The review could prove the control existed (39 `.preview-scrubber` nodes on a
40-card page) but not what it did: "a real pointer walked across card 1's
cover in ten 20px steps left the displayed image unchanged on the DOM build
too". It does change, and the reason the review's walk saw nothing is that
the pointer has to be in the bottom **20px** of the cover: `.preview-scrubber`
covers the whole cover and takes the pointer, but only `.hover-scrubber-area`
at its foot carries the listeners.

`/galleries?perPage=40`, 1440, dark, switch `0`. Card 1, gallery 16484, 61
images, cover 312.11, 149.14, 249.41 x 187.05:

| | DOM |
|---|---|
| `.preview-scrubber` | the whole cover, `top: 0`, `pointer-events: auto` |
| `.hover-scrubber` | 312.11, 316.19, 249.41 x **20**, `overflow: hidden` |
| `.hover-scrubber-area` | the same box, `cursor: col-resize` |
| `.hover-scrubber-indicator` | 20 tall, `rgba(255, 255, 255, 0.1)`, `bottom` **-20px** at rest and **0px** hovered, `transition: bottom 0.2s ease-in-out` |
| `.hover-scrubber-indicator-marker` | **5px** tall, `rgba(255, 0, 0, 0.5)`, bottom-aligned, width `(index + 1) / count` |
| the chin while scrubbing | `opacity: 1`, it does NOT fade (the theme's fade rule is `.scene-card` only) |

A real pointer walked along the strip in nine 30px steps, reading the cover's
`src` and the marker's style at each:

| pointer x | DOM frame | DOM marker width |
|---|---|---|
| 315 | 2 | 4.918% |
| 345 | 9 | 16.393% |
| 375 | 15 | 26.230% |
| 405 | 22 | 37.705% |
| 435 | 28 | 47.541% |
| 465 | 35 | 59.016% |
| 495 | 42 | 70.492% |
| 525 | 48 | 80.328% |
| 555 | 55 | 91.803% |

That is `(index + 1) / 61` at every step, and the cover's `src` was
`/gallery/16484/preview/<index>` at every step. A real click in the strip
pushes `/galleries/<id>/images/<index>`, which Stash resolves to the image's
own page: at x 315 the DOM landed on `/images/156203` and at x 435 on
`/images/156229`.

The endpoint is real on this server, checked by query and by request before
anything was built: `paths.preview` is `/gallery/<id>/preview` on every
gallery, and `/gallery/474/preview/0` and `/preview/30` both return 200
`image/jpeg` at different sizes. So this is not a fixture item.

### After, on the canvas

| | DOM | canvas | delta |
|---|---|---|---|
| strip, card 1, 1440 | 312.11, 316.19, 249.41 x 20 | **312.09, 316.19, 249.39 x 20** | 0.02, 0.00, 0.02, 0.00 |
| strip, card 2, 1440 | 595.30, 316.19, 249.41 x 20 | **595.30, 316.19, 249.39 x 20** | 0.00, 0.00, 0.02, 0.00 |
| strip, card 3, 1440 | 878.48, 316.19, 249.41 x 20 | **878.50, 316.19, 249.39 x 20** | 0.02, 0.00, 0.02, 0.00 |
| strip, 390 | 210.39, 201.98, 147.33 x 20 | **210.39, 201.97, 147.30 x 20** | 0.00, 0.01, 0.03, 0.00 |
| strip, 968 | 343.56, 374.80, 280.88 x 20 | **343.56, 374.78, 280.86 x 20** | 0.00, 0.02, 0.02, 0.00 |
| strips on a 40-card page | 39 of 40 | 24 of 25 live | the one gallery with no images has none on either |
| `cursor` | col-resize | col-resize | |

The same nine-step walk, canvas:

| pointer x | DOM frame | canvas frame | DOM marker | canvas marker |
|---|---|---|---|---|
| 315 | 2 | **2** | 4.918% | **4.92%** |
| 345 | 9 | **8** | 16.393% | **14.75%** |
| 375 | 15 | **15** | 26.230% | **26.23%** |
| 405 | 22 | **22** | 37.705% | **37.70%** |
| 435 | 28 | **28** | 47.541% | **47.54%** |
| 465 | 35 | **35** | 59.016% | **59.02%** |
| 495 | 42 | **42** | 70.492% | **70.49%** |
| 525 | 48 | **48** | 80.328% | **80.33%** |
| 555 | 55 | **55** | 91.803% | **91.80%** |

**Eight of the nine agree exactly and the ninth is one frame in 61.** The
cause is measured rather than guessed: the DOM's strip is inside a card the
theme TILTS in 3D while it is hovered, so the `offsetX` Stash's own
`getActiveIndex` divides by comes off the projected box; the canvas's hit
layer is untilted by entitygrids-fixes-4's ruling. At x 345 that is worth
1.6% of the strip, which rounds across one index boundary. The arithmetic is
the same function either way: `scrubIndexAt` in `spec.ts` is Stash's own
`round(offsetX / width * (count - 1))`, clamped.

**The click lands on the same page.** Canvas at x 315 gives frame 2 and
`/images/156203`; the DOM at x 315 gives `/images/156203`. Canvas at x 435
gives frame 28 and `/images/156229`; the DOM gives `/images/156229`.

**The picture really is replaced.** Screenshots of card 1 hovered on the
cover (no scrub) against hovered on the strip, differenced over the cover box
312, 150, 249 x 186: canvas mean absolute difference **53.85** grey levels,
DOM **55.63**. The readout says which frame is drawn: `frame 28, drawn 28,
src .../preview/28, failed 0`.

**The band and the marker are drawn where the DOM's are, to the row.** A
pixel scan of the strip, redness (R minus the mean of G and B) left of the
marker's edge minus right of it, row by row:

| row | canvas at rest | canvas scrubbing | DOM scrubbing |
|---|---|---|---|
| 331 | 11.4 | -1.0 | -15.5 |
| 332 | 10.0 | -0.8 | 8.1 |
| **333** | 8.8 | **100.8** | **102.0** |
| **334** | 3.9 | **112.8** | **106.2** |
| **335** | -2.7 | **112.3** | **110.8** |
| **336** | -6.6 | **110.9** | **112.4** |
| **337** | -6.2 | **108.3** | **110.8** |
| 338 | 0.0 | 34.3 | 5.0 |

Five rows, the same five rows, the same magnitude. The marker's right edge
sits at x 429.5 on the canvas (frame 28) against 434.5 on the DOM (frame 29
in that run); one frame is worth 4.25px at this width, so the residual is
0.75px.

**THE FIRST VERSION OF THIS WAS WRONG AND THE PIXEL SCAN IS WHAT CAUGHT IT.**
The band was put inside the picture's own layer, which takes F9's compound
hover zoom and the picture's rounded mask. The mask ate 3.74px of the 5px
marker: the same scan found the signature on **two** rows (337 and 338)
against the DOM's five, with every other number reading correct. On the DOM
the `.hover-scrubber` is a SIBLING of the `<img>` inside
`.gallery-card-cover`, so it takes the card's scale and not the picture's,
and nothing clips it. It is now its own object on the card's container
(`insertScrubBar` in `renderer.ts`).

**The rise is the same curve over the same duration.** Both builds sampled
every animation frame from the moment the band starts to move, then each
sample inverted through `cubic-bezier(0.42, 0, 0.58, 1)` over 200ms to get
the time it implies:

| build | implied clock offset | spread (sd) | samples |
|---|---|---|---|
| DOM (`getComputedStyle(indicator).bottom`) | 22.4 ms | **0.39 ms** | 26 |
| canvas (the layer's own `rise`) | 0.7 ms | **0.26 ms** | 12 |

Both fit `ease-in-out` over 200ms to better than half a millisecond. The
offsets differ because the DOM sampler can only start once `bottom` has left
`-20px`, which is already 22ms into the transition.

**AND THIS PROOF CAUGHT THE SECOND BUG.** The ramp was first written against
`spec.ts`'s `easeInOut`, whose name is misleading: it is CSS `ease`
(cubic-bezier 0.25, 0.1, 0.25, 1), not `ease-in-out`. Sampled against the DOM
the canvas ran ahead by 0.16 at t = 50ms (0.430 against 0.272) and by 0.19 at
t = 72ms. `spec.ts` now carries both curves off one bezier solver, each named
for the CSS keyword it is, with the reason written beside them.

### Decisions

- **No throttle.** Stash wraps `setActiveIndex` in `useThrottle(..., 50)`
  because every change is a React render of the whole card. Here it is an
  index and one image load, already gated by a generation counter, so a 50ms
  floor would only add latency to the thing the user is dragging. The index
  is Stash's own arithmetic either way.
- **The cover is never replaced by nothing.** The frame sprite is attached
  only once a frame has decoded, so the card keeps its cover until then.
  Stash's own card swaps the `src` at once and shows the browser's
  broken-image state while the new frame loads.
- **Pointer only, exactly as Stash's is.** `.hover-scrubber-area` is an
  unlabelled div with no tab stop; a focusable div carrying a drag gesture
  and no keyboard model would be worse than none. Nothing is lost: the card's
  image-count chip is a real link to the gallery's images and is a tab stop
  on both builds. The strip is 20px at 390 too, which is under 10.3's 44px
  floor and is Stash's own number; growing it would put a tap on the card's
  title into the scrubber.
- **One `<img>` for the whole page**, never appended to the document, so a
  grid at rest fetches nothing. `inDocument` reports 0 on every run.

### The conditions, canvas, no seed, no errors anywhere

| route | width | mode | cols | hits | preview targets | scrub strips | overflowX | errors |
|---|---|---|---|---|---|---|---|---|
| /galleries | 1440 | flex | 5 | 25 | 0 | 24 | no | 0 |
| /galleries | 968 | flex | 3 | 15 | 0 | 14 | no | 0 |
| /galleries | 390 | grid | 2 | 12 | 0 | 11 | no | 0 |
| /images | 1440 | flex | 5 | 25 | 25 | 0 | no | 0 |
| /images | 390 | grid | 2 | 12 | 12 | 0 | no | 0 |

Shot: `shots/n1b-scrub-sbs.png`, canvas left and DOM right, card 1 mid-scrub
at the same pointer position.
## N2. The image card's title and count row, 16.1px low in a mixed row

**Ruled**: `spec.ts` gives the image frame `stretchAbove` from a `margin-top:
auto` the live card computes as 0px; fix it and measure the chin against the
DOM on the first ten cards of a real route.

The route is the review's own: `/images` filtered to tag 2675 (Redgifs),
1440, dark, no seed, no fixture. Five columns, row 0 holding four one-line
titles and one two-line, row 1 the same shape the other way round.

### The cause, on the live card rather than in the source

Every one of the five cards in row 0 is `display: flex; flex-direction:
column`, and every one of them, the four with 16.09px of slack included,
reports **`margin-top: 0px`** on its `.card-section`, with the section
starting at y 343.53 directly under the picture on all five. The rule the
comment cited exists once, in `components/Galleries/styles.scss` under
`.gallery-card`; `components/Images/styles.scss` has no `.card-section` rule
at all and nothing in `css/` adds one.

### Before and after, the first ten cards

| card | title lines | DOM `.card-popovers` y | canvas first chip y, before | delta | canvas after | delta |
|---|---|---|---|---|---|---|
| 0 | 1 | 382.31 | 398.44 | **+16.13** | **382.33** | +0.02 |
| 1 | 1 | 382.31 | 398.44 | **+16.13** | **382.33** | +0.02 |
| 2 | 1 | 382.31 | 398.44 | **+16.13** | **382.33** | +0.02 |
| 3 | 1 | 382.31 | 398.44 | **+16.13** | **382.33** | +0.02 |
| 4 | 2 | 398.41 | 398.44 | +0.03 | **398.44** | +0.03 |
| 5 | 2 | 698.67 | 698.73 | +0.06 | **698.73** | +0.06 |
| 6 | 1 | 682.58 | 698.73 | **+16.15** | **682.64** | +0.06 |
| 7 | 1 | 682.58 | 698.73 | **+16.15** | **682.64** | +0.06 |
| 8 | 1 | 682.58 | 698.73 | **+16.15** | **682.64** | +0.06 |
| 9 | 1 | 682.58 | 698.73 | **+16.15** | **682.64** | +0.06 |

Eight of ten were 16.13 to 16.15px low; all ten are now within 0.06px.

### The two routes that hid it still agree

| route | canvas chin, first five cards | DOM |
|---|---|---|
| `/images?perPage=40` (every title two lines) | 398.44 x5 | 398.41 |
| `/images?sortby=title` (every title one line) | 382.33 x5 | 382.31 |

### The gallery half of the same ruling is SOUND, and is now measured on a mixed row

The review said it "may well be sound". It is, and the check is the one the
image card failed. `/galleries?perPage=250` at 1440, rows 2, 3 and 4 are
mixed:

| row | DOM: one-line cards' `margin-top` | DOM `.card-popovers` y, all five | canvas first chip y, all five | delta |
|---|---|---|---|---|
| 2 | **16.0938px** | 1011.50 | **1011.58** | 0.08 |
| 3 | **16.0938px** | 1328.02 | **1328.14** | 0.12 |
| 4 | **16.0938px** | 1644.53 | **1644.69** | 0.16 |

So the gallery card really does open the slack above its text and put every
card's chin on the tallest one's line, and the canvas does the same. The
deltas grow by about 0.04px a row, which is row-height rounding accumulating
down the page, and the canvas rows were read in page coordinates after a real
900px scroll.

`stretchAbove` is now true for `gallery` alone, and its comment says which
type carries the rule, where the rule lives, and what the live image card
computes instead.
## N3. The tag chip on a studio or group card

**Ruled**: the tag chip on a studio or group card draws at the DOM's
57.95 x 29 (fixtured), and the card height follows.

No studio, gallery or group on this library carries a tag, so every number
here is on `pre-relfx.js`, the read-path fixture the review and the
entitygrids-hosts lane already use: it rewrites the GraphQL response in the
browser before Apollo caches it, so Stash's DOM card and the canvas card are
handed the SAME record. Every run reports how many records it touched
(`{studios: 250, galleries: 0, groups: 1}`), so a run that measured an
unfixtured page cannot be mistaken for one that measured a fixtured one.

### The chip, part by part, off the live DOM card at 1440

Stash renders it as `button.minimal.tag-count.btn.btn-primary`, with
`.tag-count` on the BUTTON, so `08_misc_mid.css`'s compact rule for the count
row (which targets a `.tag-count` WRAPPER) never reaches it and Bootstrap's
own button metrics survive:

| part | measured |
|---|---|
| button | 57.95 x 29, `inline-block`, `padding: 3px 10.5px`, `border: 1px solid rgba(0,0,0,0)`, `border-radius: 12px`, `font: 600 14px/21px "Albert Sans"`, transparent background, no shadow, no blur |
| svg | 14 x 14, `margin: 0 7px 0 5.6px` |
| span | the count at 600 14px, 8.36 wide for one digit |

1 + 10.5 + 5.6 + 14 + 7 + 8.36 + 10.5 + 1 = **57.96**, and
1 + 3 + 21 + 3 + 1 = **29**, which is where the row's extra 5px and the
card's come from. The row is `align-items: center`, so the two 24px chips
beside it sit at +2.5.

### Before and after

| | DOM | canvas before | canvas after | delta after |
|---|---|---|---|---|
| tag chip, studio card 0, 1440 dark | 124.64, 373.03, **57.95 x 29** | 23.88 x 24 | **124.63, 373.05, 57.94 x 29** | 0.01, 0.02, 0.01, 0.00 |
| tag chip, studio card 1 (three chips) | 439.05, 373.03, 57.95 x 29 | 23.88 x 24 | **438.88, 373.05, 57.94 x 29** | 0.17, 0.02, 0.01, 0.00 |
| the plain chips beside it | 375.53, 24 tall | 375.55 | **375.55, 24 tall** | 0.02 |
| studio card height, fixtured | **290.89** | 285.91 | **290.91** | 0.02 |
| studio card height, UNfixtured | 285.89 | 285.91 | **285.91** | 0.02, unchanged |
| group card height, fixtured | **415.78** | | **415.80** | 0.02 |
| tag chip, studio card 0, 390 | 76.97, 351.48, 57.95 x 29 | | **76.97, 351.50, 57.94 x 29** | 0.00, 0.02, 0.01, 0.00 |
| tag chip, studio card 0, 1440 light | 124.64, 373.03, 57.95 x 29 | | **124.63, 373.05, 57.94 x 29** | 0.01, 0.02, 0.01, 0.00 |
| studio card height, 1440 light | 290.89 | | **290.91** | 0.02 |

The 0.17 on card 1 is the centred row moving: its two plain chips measure
24.22 and 23.88 on the canvas against the DOM's 24.38 and 24.06, which is
the text-metric row already on the ledger, and a 0.34 narrower row shifts its
right-hand chip by 0.17.

At 390 all three chips still fit one line on both builds (120.39 needed in a
129.11 box), so the taller row does not introduce a wrap the DOM does not
have.

### The row's height is now the row's tallest chip

`chipsHeight` took a LINE COUNT and multiplied by a constant 24. It now takes
the lines themselves and sums `chipLineH`, which is the tallest chip in each,
and every chip is centred in its line. That is what makes the card follow the
button: a studio card is 5px taller with a tag than without, on both builds.

### The ink is `--accent-ink`, and only light mode says so

The first version drew it in `--accent-bright`, on the strength of a dark
measurement. In dark the two tokens are the same value (`#c084fc`) and the
live button reports rgb(192, 132, 252), so either would have passed. In light
`--accent-ink` is `color-mix(in srgb, #9333ea 55%, #000)` and
`--accent-bright` is `#a855f7`, and the live button reports
`color(srgb 0.317059 0.11 0.504706)`, which is `--accent-ink` to the last
digit. So the button takes the count row's own ink like the plain chips
beside it, and the stripped O chip stays the one exception.

Pixel check over the chip's box, the two builds side by side:

| mode | DOM mean ink | canvas mean ink | mean absolute difference over the box |
|---|---|---|---|
| dark | rgb(136.0, 96.6, 175.2) | rgb(140.3, 99.4, 181.2) | **1.82** |
| light | rgb(151.6, 120.5, 179.7) | rgb(147.7, 115.3, 177.2) | **2.61** |

("ink" is every pixel in the box more than 18 grey levels from the box's
median, so the figure is a blend of the glyph and its antialiasing against
the card; both builds blend the same way, which is what is being compared.)

Shot: `shots/n3-chip-sbs.png`, four strips top to bottom: canvas dark, DOM
dark, canvas light, DOM light.

### One consequence, for the ledger rather than this fix

On the group card the row is centred and the canvas's third chip is 23.88
wide where the DOM's `span.related-group-popover-button` is 78.63, so the
canvas row is 54.75 narrower and its tag chip sits 28.89px to the RIGHT of
the DOM's (692.61 against 663.72). That is the inherited one-chip-for-two
divergence entitygrids-hosts records, not this item: the heights and the
card now agree exactly, and the horizontal offset would close only by
drawing the two related-group counts separately. Recorded here with the
number beside it.

## N4. The group card's chip said "1 Sub-Group" and opened a list of containing groups

**Ruled**: the chip labelled "1 Sub-Group" is labelled after the list it
opens.

Stash's `RelatedGroupPopoverButton` is one button holding a film icon and
then TWO independent links: `ContainingGroupsCount`, a `HoverPopover` of
`GroupTag`s over a link to `makeContainingGroupsUrl`, and `SubGroupCount`, a
plain tooltip over a link to `makeSubGroupsUrl`. The canvas draws one chip
for the sum, which is inherited; what it also did was name the sum after one
half of it.

The label is now built from the halves that are actually there, in the order
the button draws them, each through Stash's own catalogue. All four message
ids exist in it: `containing_group` "Containing Group",
`containing_groups` "Containing Groups", `sub_group` "Sub-Group",
`sub_groups` "Sub-Groups".

Measured on `/groups` at 1440 dark with `pre-relfx.js`, and for the two cases
the library cannot produce, with `pre-n4both.js` beside it (which sets
`sub_group_count` and can drop `containing_groups`, on the read path only,
and reports how many records it touched):

| containing | sub-groups | chip value | label before | label after | opens a list |
|---|---|---|---|---|---|
| 1 | 0 | 1 | **"1 Sub-Group"** | **"1 Containing Group"** | yes, the containing group |
| 1 | 2 | 3 | "3 Sub-Groups" | **"1 Containing Group, 2 Sub-Groups"** | yes, the containing group |
| 0 | 2 | 2 | "2 Sub-Groups" | **"2 Sub-Groups"** | no, and `aria-haspopup` is absent |

The list behind the chip is unchanged and is still Stash's own: hovering it
opens `fade hover-popover-content show popover bs-popover-bottom` holding
`fart (part one)`, with `/groups/1` and
`/groups?c=(%22type%22:%22containing_groups%22...)&sortby=name`. What has
changed is that the chip now says what that is.

`title` and `aria-label` carry the same string, so the tooltip a pointer
raises and the name a screen reader announces cannot disagree.
## N5. The hovered card's hit rect takes the tilt's grace

**Ruled**: the hovered card's hit rect takes the tilt grace the performer grid
added (grid-hosts: the hit rect grows to the tilted card's extent, clamped to
the gutter) so a pointer at a leaning corner keeps the hover; measure the
hand-over between neighbours with a real pointer walk.

Relayed from `grid/src/grid.ts`, where grid-hosts built it. The hit layer
stays untilted by entitygrids-fixes-4's ruling; while the tilt actually holds
a card, that card's own hit rect becomes the drawn card's bounding box,
clamped to the gutter on every edge so a grown rect can never cover a
neighbour's card. Rows are not a fixed pitch on this grid, so the vertical
gutter is the layout's own `gapY` rather than a pitch minus a height.

### The four corners, `/studios?perPage=250` at 1440 dark, a real pointer held at each

| pointer | rotateX, rotateY | drawn card | hit rect, BEFORE | drawn outside the rect (L, T, R, B) | sides outside |
|---|---|---|---|---|---|
| top left (25, 150) | -5.60, 5.58 | 7.03, 133.11, 288.09 x 301.16 | 11.54, 136.42, 284.11 x 297.34 | **4.51, 3.31, -0.53, 0.51** | **3** |
| top right (275, 150) | -5.60, -5.27 | 11.87, 133.18, 288.23 x 300.87 | the same | **-0.33, 3.24, 4.45, 0.29** | **3** |
| bottom left (25, 420) | 5.60, 5.58 | 7.03, 135.93, 288.09 x 301.16 | the same | **4.51, 0.49, -0.53, 3.33** | **3** |
| bottom right (275, 420) | 5.59, -5.27 | 11.87, 136.14, 288.22 x 300.87 | the same | **-0.33, 0.28, 4.44, 3.25** | **3** |

After, the same corners:

| pointer | drawn card | hit rect, AFTER | drawn outside the rect (L, T, R, B) | sides outside |
|---|---|---|---|---|
| top left | 7.03, 133.11, 288.09 x 301.16 | **7.03, 133.13, 288.08 x 301.14** | 0.00, 0.02, 0.01, 0.00 | **0** |
| top right | 11.87, 133.18, 288.23 x 300.87 | **11.86, 133.19, 288.22 x 300.86** | -0.01, 0.01, 0.02, 0.00 | **0** |
| bottom left | 7.03, 135.93, 288.09 x 301.16 | **7.03, 135.94, 288.08 x 301.14** | 0.00, 0.01, 0.01, 0.01 | **0** |
| bottom right | 11.86, 136.14, 288.23 x 300.86 | **11.86, 136.16, 288.22 x 300.86** | 0.00, 0.02, 0.01, -0.02 | **0** |

Zero sides outside at any corner, and the rect tracks the drawn card to
0.02px. The clamp never binds on this grid: the gutter is 10px on both axes
at 1440 and the drawn card reaches at most 3.3px past its own edge, where the
performer grid's tighter row gutter left 3.2 to 3.3px on the vertical axis.

### The review's own pair

| pointer | | before | after | the DOM |
|---|---|---|---|---|
| (25, 150) | which card is hovered | 0 | **0** | 0 |
| | drawn card's left edge | 7.18 | 7.19 | 7.02 |
| | hit rect's left edge | 11.54 | **7.17** | (the card IS the target) |
| (9, 150) | which card is hovered | **none** | **0** | **0** |
| | tilt active | **false** | **true** | (250 glare nodes) |

At (9, 150) the pointer is on the drawn card and outside its old rect. Before,
the canvas ended the hover and dropped the tilt while the DOM card beside it
stayed hovered; now it keeps it, as the DOM does.

### The hand-over, a real pointer walked across the gutter at 3px steps

`/studios?perPage=250` at 1440, y = 280, card 0 spanning x 17 to 290.19 and
card 1 starting at 300.19.

| x | canvas BEFORE: hovered | canvas AFTER: hovered | DOM: hovered |
|---|---|---|---|
| 282 | 0 | **0** | 0 |
| 285 | 0 | **0** | 0 |
| 288 | 0 | **0** | 0 |
| 291 | 0 | **0** | 0 |
| 294 | 0 | **0** | 0 |
| **297** | **none** | **0** | **0** |
| 300 | 1 | **1** | 1 |
| 303 | 1 | **1** | 1 |
| 306 | 1 | **1** | 1 |

Before, at x 297 the pointer sat on card 0's visible pixels (its drawn right
edge was 297.62) and nothing at all was hovered. After, the walk is
monotonic - 0 then 1, with no step that belongs to neither - and matches the
DOM's step for step.

**Neither card's grace ever covers a pixel of the other's card**, which is
what the clamp is for:

| | canvas AFTER | the neighbour's card |
|---|---|---|
| card 0's grown rect, furthest right | **297.63** | card 1's card begins at 300.19 |
| card 1's grown rect, furthest left | **292.77** | card 0's card ends at 290.19 |

And the rect tracks the drawn card through the whole walk: c0 hit 14.41 to
297.52 against drawn 14.42 to 297.54 at x 282, 14.77 to 297.63 against 14.78
to 297.65 at x 297, and card 1's 292.77 to 575.67 against 292.77 to 575.69 at
x 300.

### The conditions where there is no lean, so no grace

| condition | tilt active | hit rect | transform |
|---|---|---|---|
| lite | **false** | 17, 142.14, 273.19 x 285.91, its rest box | none, which `15_lite.css` is |
| reduced motion | **false** | 11.54, 136.42, 284.11 x 297.34 | `scale(1.04)`, and the drawn card scales without tilting, so the two agree |
| 390 | true | 16.22, 97.66, 179.05 x 297.81 against drawn 16.23, 97.65, 179.06 x 297.83 | none, 0 sides outside |
| 1440 light | true | 7.03, 133.13, 288.08 x 301.14 against drawn 7.03, 133.11, 288.09 x 301.16 | none, 0 sides outside |

**Only the card's rect grows.** The checkbox, the count chips, the favourite,
the image card's lightbox target and the gallery card's scrubber strip are
painted over it and keep their own boxes, so no drawn thing moves inside its
own target.

The ledger row the review wrote for this (`4.51px of lean outside the hit
rect`) can be closed rather than carried.
## N6. The one cold load in seventeen that captured the grid empty

**Ruled**: run thirty cold loads of `/studios?perPage=250` with the console
capture and report every load's canvas count and any error; if it
reproduces, find it.

Thirty cold loads, then twelve more, each a fresh Chrome profile, no seed,
1440 dark, with `pre-errs.js` and `pre-logs.js` capturing the console and a
screenshot per load. Forty-two loads in total.

### Every load's figures

**Twenty-nine of the first thirty reported, and every one of them is
identical to two decimal places:**

| | every reporting load |
|---|---|
| `.refract-eg-canvas` nodes | **1** |
| `.refract-eg-hit` | **25** |
| `.refract-eg-count` | **36** |
| live cards | **25** |
| thumbnails drawn | **25** |
| plate textures | **25** |
| glass textures | **1** |
| `totalH` | 14783.476 |
| grid area (`0, 130, 1440 x 870`) mean, sd | **37.16, 33.61** |
| whole frame mean, sd | **36.32, 32.07** |
| uncaught errors | **0** |
| console lines matching error / fail / exception / context | **0** |
| `refract.webglEntityGrids` | **null** |
| patch registrations dropped, kept | **5, 5** |
| WebGL context available | **true** |

The twelve extra loads, which also recorded the body class, the stylesheet
count and whether `PluginApi` had arrived, are identical again: themed true,
1 canvas, 25 hits, **0 DOM cards**, 25 live, 25 thumbs, 18 stylesheets with 1
from `/plugin/refract`, `PluginApi` present, grid mean 37.16 and sd 33.61,
zero errors, twelve times over.

**So the review's empty grid did not reproduce in forty-two cold loads**, and
the spread of the grid area's mean across them is zero, not merely small.

### The one load that did not report, and what it was

Run 22 of the first thirty produced no numbers and no screenshot. The probe
refused:

    FAIL body.stash-liquid-glass never appeared at
    http://127.0.0.1:9998/studios?perPage=250.

That is the harness's own guard for a page where the app shell is up but the
Refract plugin has not run, and it fails hard rather than reporting numbers
that describe an unthemed Stash. It is **upstream of this bundle**: no body
class means `refract.js` had not executed after the probe's 30-second wait,
which is a different failure from a blank canvas over a populated hit layer.

**It is not the plugin transport.** Tested directly rather than assumed:
`/plugin/refract/javascript` returned **200 with byte-identical 3,641,102
bytes sixty times out of sixty**, and `/plugin/refract/css` 200 thirty times
out of thirty.

**What it does contribute to the review's finding** is a measured precedent
for the mechanism the review could not choose between. The review wrote: "I
cannot say whether the hit layer was populated behind a blank canvas or the
capture raced the first frame." A load where this machine took longer than
thirty seconds to get `refract.js` running is exactly the condition under
which a capture can race a first frame, and it happened once in forty-two
here. The probe's own settle is five seconds after readiness, so a run that
slow would normally still be caught by the readiness wait; the review's run
carried a screenshot and no hit count, so it got past readiness and the
capture was early.

**No change was made for this.** There is nothing in the bundle to fix from
this evidence: forty-one loads that reported were identical, the one that did
not never reached the grid, and the transport is clean. The honest state is
recorded rather than a guess acted on.
## The five parity proofs, re-run on the finished build

The brief required that the tilt, popover, fade, preview and resting-row
parity proofs still pass. Each was re-run rather than assumed, on the
committed build, and each is quoted against the DOM control in the same
conditions.

### Resting-row parity

Whole-frame mean absolute difference over row 1 (`0, 120, 1440 x 340`),
canvas against DOM, 1440, no seed. The review's own figures are beside them.

| route | dark | review | light | review |
|---|---|---|---|---|
| `/studios?perPage=250` | **1.38** | 1.379 | **1.36** | 1.356 |
| `/tags?perPage=250` | **2.64** | 2.640 | **2.25** | 2.254 |
| `/groups` | **0.04** | (not given) | **0.00** | (not given) |
| `/galleries` | **2.71** | 2.707 | **3.12** | 3.115 |
| `/images` | **4.69** | 4.693 | **4.24** | 4.243 |

Unchanged to two decimal places on all four the review measured. `/images`
here is the unfiltered list, whose titles are all two lines, which is why N2
does not move it.

**On the route N2 was about, it moves a long way.** `/images` filtered to tag
2675, the review's own chin box `17, 340, 274 x 95`:

| | mean absolute difference |
|---|---|
| the review's measurement, before | **13.12** |
| after | **3.80** |

against a whole-row figure of 4.69, so the chin is now no worse than the rest
of the card. The whole of row 1 on that route reads 2.46 and the chin band
alone 6.44.

### Tilt

`/studios?perPage=250` at 1440 dark, a real pointer at (25, 150):

| | drawn card |
|---|---|
| the DOM card | 7.02, 133.10, 288.11 x 301.16, `matrix3d(1.03495, -0.0101159, -0.101888, 0.000127361, 0, 1.03491, -0.102751, 0.000128438, 0.102389, 0.102251, 1.02988, -0.00128735, 0, 0, 0, 1)`, 250 `.stash-tilt-glare` nodes |
| the canvas | **7.03, 133.11, 288.09 x 301.16**, rotateX -5.60 rotateY 5.58 |

0.02px on every edge, which is where the earlier rounds left it. What is new
is that the hit rect now agrees too; see N5.

### Popover

Real pointer onto the chip's own centre, which is the same point on both
builds because the chips agree to 0.3px. Both builds' popovers compute class
`fade hover-popover-content show popover bs-popover-bottom`, background
`rgba(20, 20, 24, 0.97)`, radius 12px, z-index 1060, portalled to `BODY`.

| card | chip | route | canvas box | DOM box | items and hrefs |
|---|---|---|---|---|---|
| studio | tags | `/studios?perPage=250` + `pre-relfx.js` | **87, 414, 134 x 203.73** | 87, 415, 134 x 203.73 | 3, identical character for character (`/studios?c=(...tags INCLUDES_ALL...)&sortby=name` x3) |
| image | tags | `/images` filtered to tag 2675 | **72, 418, 134 x 58.80** | 72, 419, 134 x 58.80 | 1, identical (`/images?c=(...2675 Redgifs...)&sortby=path`) |
| group | containing groups | `/groups` + `pre-relfx.js` | opens `fart (part one)` with `/groups/1` and `/groups?c=(...containing_groups...)&sortby=name` | the same list | 1 plus its image link |

The image row is now 1px apart where the review measured 16px (435 against
419): that 16 was N2's chin carrying the chip, and the popover opens the same
distance under its own chip on both builds.

### Fade

The studio overlay's hover fade, measured in pixels because the canvas's is
drawn. `/images` filtered to studio 2358 (Instagram) at 1440 dark under
**lite**, where nothing scales or tilts, so the only thing that changes in
the box is the overlay itself. Card 1's overlay box on the DOM is
502.13, 151.94, 61.48 x 20.13; the region measured is `500, 150, 66 x 24`.

| build | overlay's ink at rest | hovered | mean absolute difference |
|---|---|---|---|
| DOM | bbox 502, 150, 64 x 20, **463** lit pixels, computed `opacity: 0.75` | bbox 561, 150, 5 x 6, **16** lit, computed `opacity: 0` | **41.06** |
| canvas | bbox 503, 150, 63 x 20, **435** lit | bbox 560, 150, 6 x 6, **18** lit | **40.85** |

And the control, card 2's overlay, which is hovered on neither build:
**0.00** mean difference on both, max 0.

So the overlay still goes on hover and comes back, on both builds, to within
0.2 grey levels of each other. This one mattered: `tickOverlay` is the
function the magnifier's own ramp was threaded into, and a ramp that never
settled would have shown up here.

### Preview

`/images` filtered to studio 2358 with `pre-fx.js`, the entitygrids-inventory
lane's read-path fixture (40 logos and 4 clips rewritten, reported by the
fixture itself), a real pointer on card 0:

    active true, index 0, src /scene/99308/preview, failed false, error null,
    ready 4, paused false, vw 640, drawn true, loaded true, attached true,
    frameLum 140.06 against coverLum 93.24, held 0, inDocument 0

A real frame is decoded, measured brighter than the cover-derived floor, and
attached to the card under the pointer, and the element is still not in the
document. `<video>` nodes in the document: **0** on the canvas build against
the 4 Stash's own cards would mount.
## The element inventory, after

Against Stash's stock card and the theme's 1.24 card, per type. The two rows
this lane changed are marked.

| element | studio | tag | group | gallery | image |
|---|---|---|---|---|---|
| picture | drawn | drawn | drawn | drawn | drawn |
| title | drawn | drawn | drawn | drawn | drawn |
| detail rows | drawn | drawn | drawn | drawn | drawn |
| count row, links and labels | hit layer | hit layer | hit layer | hit layer | hit layer |
| count row, hover lists | Stash's own popovers | none on this card | Stash's own popovers | Stash's own popovers | Stash's own popovers |
| rating banner | drawn, fades | no rating | drawn, fades | drawn, fades | drawn, fades |
| favourite | drawn, Stash's mutation | drawn, Stash's mutation | no field | no field | no field |
| selection checkbox | hit layer, 44px | same | same | same | same |
| studio overlay | n/a | n/a | n/a | drawn, both forms | drawn, both forms |
| animated preview | n/a | n/a | n/a | n/a | drawn on hover |
| 3D tilt and glare | drawn | drawn | drawn | drawn | drawn, no glare (nor has the DOM's) |
| **lightbox control** | n/a | n/a | n/a | n/a | **NEW: drawn glyph plus a target over the picture** |
| **cover scrubber** | n/a | n/a | n/a | **NEW: drawn band, marker and frame plus a 20px strip** | n/a |

Nothing is behind a switch of its own: both new controls exist exactly where
Stash's own do and go where Stash's own go (a selection running for the
lightbox control, a gallery with no images for the scrubber).

## The switch copy

Review round 5's N1 had a second half: if the image card's lightbox were not
going to be drawn, the switch's "Same cards, same toolbar, same filters"
would be the only place a user could learn what they had lost, and it says
nothing. It is drawn, so the sentence is true and `refract.js` needs no
change. (That file is not this lane's in any case.)

## What the overseer may want to know

- **The group card's related-group chip is still ONE chip for Stash's two
  counts.** N4 fixed the label; the width did not change, so on a group with
  a container the canvas's centred count row sits 28.89px to the right of the
  DOM's. Closing that means drawing the two counts separately, which is a
  structural change to a card rather than a label fix, and no ruling asked
  for it. The number is in the N3 section.
- **The image card's `.preview-button` is drawn 240px below its own card on
  the DOM**, over the row beneath, because the wrapper carries no `top` and
  its static position is after the picture. That is a CSS lane's row and the
  review said so; the canvas draws the glyph where a correctly resolved
  `height: 100%` box puts it, so the two builds disagree by exactly that
  240px until the CSS is fixed.
- **`spec.ts`'s `easeInOut` is CSS `ease`, not `ease-in-out`.** Checked
  rather than assumed before writing it down: the name appears in no other
  bundle (`grid/src` and `grid-scenes/src` have no such function, and
  `pages-front/src/preview.ts` has its own local smoothstep which it
  correctly documents as an approximation of `ease-in-out` for its own
  scrubber), so this was a naming trap in one file and nowhere else. Both
  curves now sit side by side off one bezier solver, each named for the CSS
  keyword it is, and every existing caller stayed on `easeInOut` because
  every one of them reproduces a transition with no timing function named,
  which really is `ease`.
## The build every number above describes

The committed `dist/`, the build `npm run build` reproduces, and the copy the
dev plugin served during the measurements are byte-identical:

| file | sha256, first 12 |
|---|---|
| `grid-entities/dist/refract-entitygrids.js` | **ff6981aea856** |
| `grid-entities/dist/refract-entitygrids.css` | **aa2b6ab88d78** |

checked three ways: the file in the tree, the file in the dev plugin, and the
git blob with `\r` stripped. The final three headline behaviours were re-run
against that exact build:

- a real click on image card 1: 0 to **59** Lightbox nodes, header
  **2 / 40**, route unchanged, a real Escape back to **0**, zero errors
- a real click in gallery card 1's strip at x 435: frame **28**, landing on
  **`/images/156229`**, which is where the DOM lands from the same point
- a real pointer at (25, 150) on `/studios?perPage=250`: drawn card
  7.03, 133.11, 288.10 x 301.16 against a hit rect of
  **7.02, 133.13, 288.09 x 301.16**, **zero** sides outside

## Clean-up

- Both dev plugins removed (`refract-zzzz-egship-dev`,
  `aa-egship-css-dev`) and `mutation { reloadPlugins }` run afterwards.
- **The theme's own deploy directory was never written.** Verified after the
  fact: `C:\Users\ethork\.stash\plugins\refract\grid-entities\dist\` still
  holds `e8a41946e289` and `ed9d53f6cbd9`, the e95e56f candidate's build, and
  the last line of `DEPLOYED_FROM.txt` is still the overseer's 10:33 entry.
- No stray Chrome left on port 9257.
- `{ configuration { ui } }` after every run: **52** refract keys, no `own*`
  key, no `webgl*` key, and `lightMode`, `liteMode` and `accent` all absent,
  which is where the last four lanes left it.
- Nothing was written to the library. No studio, tag, group, gallery or
  image was written; no image, thumbnail or preview was generated. Both
  fixtures (`pre-relfx.js`, `pre-fx.js`) and this lane's own
  `pre-n4both.js` are on the READ path only, and each reports how many
  records it touched so an unfixtured run cannot be mistaken for a fixtured
  one.

## What this template got wrong for this bundle

- **"A CSS dev plugin must ship the whole tail of the theme's stylesheet
  list."** That is the right default and it was wrong here. Three other ship
  lanes were running against the same server, and shipping stale copies of
  `grid-scenes`' and `pages-studio`' live sheets would have put an old build
  of THEIR CSS last in the cascade for the duration of this lane. The
  condition the rule exists for is a tie, and there was none to lose:
  `refract-eg-` appears in exactly one of the 43 deployed stylesheets. Check
  for the tie before shipping the tail.
- **`spec.ts`'s `easeInOut` is CSS `ease`.** Any lane reproducing a
  transition that names `ease-in-out` and reaching for the function whose
  name matches will be 0.19 out at the middle of its ramp and will not see it
  unless it samples against the DOM every frame.
