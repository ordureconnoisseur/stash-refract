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

