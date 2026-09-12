/* The five card types, as data.

   One canvas grid draws all five. What differs between them is the frame
   metrics, the thumbnail box, and what the card says: that is this file, and
   nothing else in the bundle branches on the kind.

   EVERY NUMBER HERE WAS MEASURED off the live card at 1440x1000 with the
   theme deployed, at all four zoom levels, not read out of the CSS. P9, and
   the studio card is exactly why: Refract gives `.studio-card-header` an
   `aspect-ratio: 4/3`, and it has no effect, because Stash's own
   `.studio-card-header { height: 150px }` sets the height outright and an
   explicit height beats a ratio. Read from the source, the studio logo box
   is 4:3 and grows with the card. Measured, it is 150px at every zoom. */

import { rem } from './theme'

export type Kind = 'studio' | 'tag' | 'group' | 'gallery' | 'image'

export const KINDS: Kind[] = ['studio', 'tag', 'group', 'gallery', 'image']

/* Stash's own zoom tables, one per grid component. */
export const ZOOM_WIDTHS: Record<Kind, number[]> = {
  /* components/Studios/StudioCardGrid.tsx */
  studio: [280, 340, 420, 560],
  /* components/Tags/TagCardGrid.tsx */
  tag: [280, 340, 480, 640],
  /* components/Groups/GroupCardGrid.tsx */
  group: [210, 250, 300, 375],
  /* components/Galleries/GalleryCardGrid.tsx */
  gallery: [280, 340, 480, 640],
  /* components/Images/ImageCardGrid.tsx */
  image: [280, 340, 480, 640],
}

export const PATCH_POINT: Record<Kind, string> = {
  studio: 'StudioCardGrid',
  tag: 'TagCardGrid',
  group: 'GroupCardGrid',
  gallery: 'GalleryCardGrid',
  image: 'ImageCardGrid',
}

export const ROUTE: Record<Kind, string> = {
  studio: '/studios/',
  tag: '/tags/',
  group: '/groups/',
  gallery: '/galleries/',
  image: '/images/',
}

/* The prop Stash hands each grid its page in. */
export const ITEMS_PROP: Record<Kind, string> = {
  studio: 'studios',
  tag: 'tags',
  group: 'groups',
  gallery: 'galleries',
  image: 'images',
}

/* ── the frame ─────────────────────────────────────────────────────────
   Vertical stack of every card, measured:

     border + padTop + thumbPadTop + headerH + sectionH
       + (hr and the count row, if there is one)
       + padBottom + border

   which reproduces all five measured heights to a hundredth of a pixel:
   studio 285.89, tag 287.47, group 375.78, gallery 290.42, image 290.27. */
export interface Frame {
  /** the card's own 1px rim. Gallery and image cards have none: Refract
      sets `border: none !important` on both. */
  border: number
  /** the card's own padding. Studio and tag carry 20px all round; gallery,
      image and group carry none horizontally, which is why their thumbnail
      reaches so much closer to the card edge. */
  padX: number
  padTop: number
  padBottom: number
  thumbPadTop: number
  thumbPadX: number
  /** the rule above the count row carries a margin only on gallery cards */
  hrMarginY: number
  popsMarginBottom: number
  /** WHERE A FLEX LINE'S SPARE HEIGHT GOES, measured rather than assumed,
      and measured PER TYPE because only one of the five spends it above its
      text.

      Every card in a line is as tall as the tallest. Studio, tag, group and
      IMAGE keep their content at its natural top and leave the slack under
      the count row. The GALLERY card is the one that carries
      `margin-top: auto` on `.card-section`, so its slack opens as a GAP
      between the picture and the text and every row below it lands where the
      tallest card's does: measured on /galleries?perPage=250 row 3, a
      one-line-title card computes margin-top 16.09px, exactly its shortfall,
      and its rule and count row sit at 257.72 and 268.52 like the two-line
      cards beside it.

      THE IMAGE CARD DOES NOT, and this said it did, which was review round
      5's N2. The rule exists once, in
      `components/Galleries/styles.scss` under `.gallery-card`;
      `components/Images/styles.scss` has no `.card-section` rule at all and
      nothing in `css/` adds one. Measured on the live image card, on
      `/images` filtered to tag 2675 at 1440: all five cards in row 0 are
      `display: flex; flex-direction: column` and every one of them reports
      `margin-top: 0px` on its `.card-section`, the four one-line cards
      included, with the section starting at y 343.53 directly under the
      picture on all five. The DOM gives each card its own chin
      (382.31, 382.31, 382.31, 382.31, 398.41) and this bundle gave every
      card the tallest one's (398.44 five times), so eight of the first ten
      cards drew their whole chin 16.13px low. Only a MIXED row separates the
      two, which is why four rounds of measuring /studios and /tags never saw
      it. */
  stretchAbove: boolean
}

/* Which of these are rem-derived and which are literal pixels was settled by
   dividing each by 14: 7 is 0.5rem, 11.9 is 0.85rem, 14 is 1rem, 9.8 is
   0.7rem. The card's own 20px padding is not a multiple of the 14px root and
   is treated as the literal it is; so are the count row's 24px height and
   its 10px bottom margin. */
export function frameFor(kind: Kind): Frame {
  switch (kind) {
    case 'studio':
    case 'tag':
      return {
        border: 1,
        padX: 20,
        padTop: 20,
        padBottom: 20,
        thumbPadTop: rem(0.5),
        thumbPadX: rem(0.5),
        hrMarginY: 0,
        popsMarginBottom: 10,
        stretchAbove: false,
      }
    case 'group':
      return {
        border: 1,
        padX: 0,
        padTop: 0,
        padBottom: rem(1),
        thumbPadTop: rem(0.5),
        thumbPadX: rem(0.5),
        hrMarginY: 0,
        popsMarginBottom: 10,
        stretchAbove: false,
      }
    case 'gallery':
      return {
        border: 0,
        padX: 0,
        padTop: 0,
        padBottom: rem(1),
        thumbPadTop: rem(0.5),
        thumbPadX: rem(0.85),
        hrMarginY: rem(0.7),
        popsMarginBottom: 0,
        stretchAbove: true,
      }
    case 'image':
      return {
        border: 0,
        padX: 0,
        padTop: 0,
        padBottom: 0,
        thumbPadTop: rem(0.5),
        thumbPadX: rem(0.5),
        hrMarginY: 0,
        popsMarginBottom: 10,
        /* NOT true. See `stretchAbove` above: the image card has no
           `.card-section` margin at all and the slack falls out below its
           count row, exactly as a studio card's does. */
        stretchAbove: false,
      }
  }
}

/** The thumbnail box's width, inside the card. */
export function headerWidth(kind: Kind, cardW: number): number {
  const f = frameFor(kind)
  return Math.max(1, cardW - 2 * (f.border + f.padX + f.thumbPadX))
}

/** Its height. Studio is a fixed 150 at every zoom; the rest are ratios. */
export function headerHeight(kind: Kind, headerW: number): number {
  switch (kind) {
    case 'studio':
      return 150
    case 'tag':
      return headerW * (3 / 5)
    case 'group':
      return headerW * (3 / 2)
    case 'gallery':
    case 'image':
      return headerW * (3 / 4)
  }
}

/** The inner edge of the card's own box: where the rule and the count row
    start, and what the section's own padding is measured from. */
export function contentLeft(kind: Kind): number {
  const f = frameFor(kind)
  return f.border + f.padX
}

/** Where Stash's own `.card-check` sits inside the card, and how big it is.

    Measured on every type at 1440: studio, tag and group put it at
    (15, 17.8), gallery and image at (14, 16.8), and both are the same stack
    with the card's own 1px rim added or not. `.card-controls` is a zero-size
    absolute box at (border + 0.7rem down, border + 0.5rem across) and the
    input sits 0.5rem inside it again; the control is 1.25rem square and
    `03_cards.css` rounds it to a circle.

    The canvas used to draw its tick at (17, 19.8), from `.card-controls`
    alone, which put the mark 6.75px up and left of where the DOM's checkbox
    actually is. */
export function checkPlacement(kind: Kind): { x: number; y: number; size: number } {
  const f = frameFor(kind)
  return {
    x: f.border + rem(0.5) + rem(0.5),
    y: f.border + rem(0.7) + rem(0.5),
    size: rem(1.25),
  }
}

/* THE LIGHTBOX CONTROL ON AN IMAGE CARD, which is the one thing on this
   surface the canvas had no equivalent for at all.

   `ImageCardGrid` hands every unselected card an `onPreview(index, ev)`
   callback; `ImageCard.Image` renders it as `.preview-button`, a
   `position: absolute; width: 100%; height: 100%` flex box over the picture
   holding one icon-only button, and `ImageList.onPreview` opens Stash's
   Lightbox at that index with the slideshow running. `08_misc_mid.css`
   strips the button's chrome and ramps the glyph from `opacity: 0` to 1 on
   `.grid-card:hover`, so the glyph IS the affordance and the whole picture
   is the target.

   The target really is the whole picture and not the glyph: refract.js's
   `initImageCardLightbox` is a capture-phase listener on `.image-card img`
   that calls `preventDefault`, `stopPropagation` and then `.click()` on that
   card's `.preview-button button`. Measured on the live DOM card at 1440: a
   real click anywhere on card 5's picture took the document from 0 to 59
   `Lightbox` nodes with the route unchanged and the carousel centred on
   card 5's own image. So on the theme's image card a click on the picture
   opens the lightbox and never navigates, and that is what the canvas card
   has to do.

   TWO NUMBERS, BOTH MEASURED, AND ONE OF THEM IS NOT WHERE THE DOM DRAWS IT.
   `.preview-button` carries no `top`, so its static position applies, and
   its static position is AFTER the picture it is supposed to cover: on the
   live card the wrapper computes `top: 240px` and the glyph is drawn 240px
   below the card, over the row beneath. The review recorded that as a CSS
   lane's bug rather than this bundle's, and it makes the affordance worse
   rather than better, so the canvas draws the glyph where a correctly
   resolved `height: 100%` box puts it: centred in the picture's own layout
   box, which on an image card is `previewHeight` and not `headerH`.

   With that one correction the DOM's own numbers are reproduced exactly.
   Card 0 at 1440: picture box 24.03, 149.14, 259.19 x 240; glyph 30.80 x
   30.80 (`width: 2.2rem`) at 138.22, 251.61 on the DOM, which is
   `left + (259.19 - 30.80) / 2` and `top + (240 - 35.05) / 2`. The 35.05 is
   the inline line box Stash's `<svg>` sits in (`display: block` button,
   `line-height: 21px`, `font-size: 14px`, `vertical-align: -0.125em`), so
   the glyph sits at the TOP of a centred line box and not at the centre of
   the picture. Measured, not derived: it is a function of the font's own
   metrics. */
const MAGNIFY_LINE = 35.05

/** `08_misc_mid.css` gives the glyph `transition: opacity var(--dur-enter)`,
    which the live element reports as `opacity 0.22s`. */
export const MAGNIFY_FADE_MS = 220

export function magnifyPlacement(
  headerW: number,
  fitH: number,
): { x: number; y: number; size: number } {
  const size = rem(2.2)
  return { x: (headerW - size) / 2, y: (fitH - MAGNIFY_LINE) / 2, size }
}

/* THE GALLERY CARD'S COVER SCRUBBER, the second thing the review found the
   canvas had no equivalent for.

   `GalleryCard` wraps the cover in `GalleryPreview`, which renders a
   `GalleryPreviewScrubber` over it whenever `image_count > 0`. Inside it is
   Stash's shared `HoverScrubber`: a 20px strip along the bottom of the
   cover that turns a pointer's x into an index, swaps the cover `<img>` to
   `${paths.preview}/${index}`, raises a translucent band and fills a marker
   across it, and on a click pushes `/galleries/<id>/images/<index>`.

   Every number below is measured on the live DOM card at 1440, gallery
   16484 (61 images), cover 312.11, 149.14, 249.41 x 187.05:

     .preview-scrubber              the whole cover, `top: 0`, pointer-events auto
     .hover-scrubber                312.11, 316.19, 249.41 x 20, `overflow: hidden`
     .hover-scrubber-area           the same box, `cursor: col-resize`
     .hover-scrubber-indicator      20 tall, `background-color: rgba(255, 255, 255, 0.1)`,
                                    `bottom: -20px` at rest and 0 hovered,
                                    `transition: bottom 0.2s ease-in-out`
     .hover-scrubber-indicator-marker  5 tall, bottom-aligned in the indicator,
                                    `background-color: rgba(255, 0, 0, 0.5)`,
                                    width `(index + 1) / count`

   The theme recolours the indicator and the marker on a SCENE card only
   (`08_misc_mid.css` scopes both rules to `.scene-card`), so a gallery card
   keeps Stash's own grey-and-red and so does this.

   A real pointer walked across the strip in nine steps produced indices 2,
   9, 15, 22, 28, 35, 42, 48, 55 and marker widths 4.92%, 16.39%, 26.23%,
   37.70%, 47.54%, 59.02%, 70.49%, 80.33%, 91.80%, which is
   `(index + 1) / 61` at every step. The chin does NOT fade: the theme's
   `.card-section` fade is a scene-card rule too. */
export const SCRUB_H = 20
export const SCRUB_MARK_H = 5
export const SCRUB_RISE_MS = 200
export const SCRUB_BAND = 'rgba(255,255,255,0.1)'
export const SCRUB_MARK = 'rgba(255,0,0,0.5)'

/** Stash's own `HoverScrubber.getActiveIndex`, reproduced exactly:
    `round(x / width * (count - 1))`, clamped to `[0, count)`. */
export function scrubIndexAt(x: number, width: number, count: number): number {
  if (!(width > 0) || count < 1) return 0
  const i = Math.round((x / width) * (count - 1))
  if (i < 0) return 0
  if (i >= count) return count - 1
  return i
}

/** The image card's picture is laid out TALLER than the box it is seen
    through, and the crop is the difference.

    Stash's `index.scss` gives `.image-card-preview` an explicit per-zoom
    height (240px at zoom 1, 360 at 2, 480 at 3, and `auto` at zoom 0) and
    Refract's `aspect-ratio: 4/3` on the same element has no effect, because
    an explicit height beats a ratio: the same trap the studio logo box is
    already documented for. The picture therefore cover-fits into
    headerW x that height, and `.image-card-link` (4:3, overflow hidden)
    shows only the top headerH of it.

    Measured at 1440 and 968: the preview stayed 240 at both, so it is a
    fixed pixel height and not a function of the card. The canvas was
    cover-fitting into headerH directly, which showed 88% of a 640-wide
    source against the DOM's 71%. */
export function previewHeight(kind: Kind, zoomIndex: number, headerH: number): number {
  if (kind !== 'image') return headerH
  const table = [0, 240, 360, 480]
  const h = table[zoomIndex >= 0 && zoomIndex < table.length ? zoomIndex : 1]
  return h > 0 ? h : headerH
}

/** contain (a logo on a tile) or cover (a picture). */
export function thumbFit(kind: Kind): 'contain' | 'cover' {
  return kind === 'studio' ? 'contain' : 'cover'
}

/* ── type ──────────────────────────────────────────────────────────────
   Measured on the live card. The title is one size at every zoom and every
   card type; only the box it has to fit into changes. */
export const SECTION_PAD_TOP = () => rem(0.7)
export const SECTION_PAD_X = () => rem(0.85)
export const SECTION_PAD_BOTTOM = () => rem(0.6)

export const TITLE_SIZE = () => rem(0.92)
export const TITLE_LINE = () => rem(0.92) * 1.25
export const TITLE_TRACK = 0.07
export const TITLE_MARGIN = () => rem(0.25)
export const TITLE_LINES = 2

/** the muted caption rows: parent studio, sub-tag markers, date */
export const CAPTION_SIZE = () => rem(0.72)
export const CAPTION_LINE = () => rem(0.72) * 1.4

/** the free-text description on a tag, group, gallery or image card */
export const DESC_SIZE = () => rem(0.8)
export const DESC_LINE = () => rem(0.8) * 1.4
export const DESC_MARGIN = () => rem(0.4)

export const RULE_H = 1
export const POPS_H = 24

/* THE BOOTSTRAP BUTTON A STUDIO OR GROUP CARD'S TAG COUNT ACTUALLY IS.

   Review round 5's N3. Stash renders it as
   `button.minimal.tag-count.btn.btn-primary`, with `.tag-count` on the
   BUTTON, so `08_misc_mid.css`'s compact rule for the count row (which
   targets a `.tag-count` WRAPPER) does not apply and the button keeps
   Bootstrap's metrics. Every number here is off the live fixtured studio
   card at 1440, part by part:

     button   57.95 x 29, inline-block, `padding: 3px 10.5px`,
              `border: 1px solid transparent`, `border-radius: 12px`,
              `font: 600 14px/21px "Albert Sans"`, `color: rgb(192,132,252)`,
              transparent background, no shadow and no blur
     svg      14 x 14, `margin: 0 7px 0 5.6px`
     span     the count at the same 600 14px, 8.36 wide for one digit

   1 + 10.5 + 5.6 + 14 + 7 + 8.36 + 10.5 + 1 = 57.96, and
   1 + 3 + 21 + 3 + 1 = 29, which is where the row's extra 5px and the
   card's come from. The INK is the count row's own `--accent-ink`, and only
   light mode says so: see `drawChipLine` in plate.ts. */
export const BTN_H = 29
export const BTN_BORDER = 1
export const BTN_PAD_X = 10.5
export const BTN_SIZE = () => rem(1)
export const BTN_ICON = () => rem(1)
export const BTN_ICON_ML = 5.6
export const BTN_ICON_MR = 7

/* THE RELATED-GROUP BUTTON'S OWN THREE NUMBERS, on the same Bootstrap button
   the tag count is, measured off a live group card on /groups with the
   read-path fixture. Every one of them is identical at 1440 and 390 and in
   both modes, which is what makes them constants:

     the film mark's box        top + 6.75, 17.5 x 14 (`BTN_FA_TOP`)
     a count's baseline         top + 19 (`BTN_TEXT_BASE`)
     an arrow's right margin    3.5 (`ARROW_MR`)

   `BTN_FA_TOP` is NOT the row's own centring: a FontAwesome mark carries
   `vertical-align: -0.125em` against the button's 21px line box, so its box
   sits 0.75px ABOVE the chip's middle, and the canvas centred it. 0.75px on
   three marks in one chip.

   `BTN_TEXT_BASE` is read rather than reasoned: the count's own span starts
   6px below the chip's top and `measureText` reports
   `fontBoundingBoxAscent: 13` for 600 14px Albert Sans, so the baseline is
   at 19 and the span's 17px box is that 13 plus a 4px descent. The rest of
   the row draws its numbers at `midY + 0.5` with `textBaseline: middle`,
   which puts the same baseline at 19.5.

   `ARROW_MR` is `.related-group-count .fa-icon { margin-right: 0.25rem }`
   from Stash's own `Groups/styles.scss`, which also zeroes the margin-left
   the generic `.btn .fa-icon` rule gives it. */
export const BTN_FA_TOP = 6.75
export const BTN_TEXT_BASE = 19
export const ARROW_MR = () => rem(0.25)

/** One half's own box inside the chip, which is the box Stash's
    `a.related-group-count` reports: 17 tall at `+6`, the inline box of a
    600 14px Albert Sans run (a 13px ascent and a 4px descent). The target
    over a half is exactly this and not the whole 29px chip, because that is
    the link Stash gives and the rest of the chip is the button, which
    navigates nowhere on either build. Measured identical at 1440 and 390,
    dark and light, in all three shapes. */
export const SEG_TOP = 6
export const SEG_H = 17

/** And the box Stash's popover actually hangs on, which is NOT that one.
    `ContainingGroupsCount` wraps its link in `HoverPopover`'s own trigger
    div, `.containing-group-count`, which `Groups/styles.scss` makes
    `inline-block`: 21 tall at `+4`, the button's whole line box, against the
    link's 17 at `+6`. Popper places the list ~7px under its reference's
    bottom, so anchoring the list on the link opened it 6px high. The two
    boxes are both reproduced: the link's is the target, the trigger's is the
    reference. Measured on the live card in the containing and the both
    shapes. */
export const SEG_WRAP_TOP = 4
export const SEG_WRAP_H = 21

/** The arrows' colour, and it is NOT a Refract token: Stash's own
    `.related-group-count .fa-icon { color: $text-muted }` compiles the
    literal in, and nothing in `css/` repoints it. Measured
    `rgb(191, 204, 214)` on the live card in dark AND in light, at 1440 and
    390, which is what `$text-muted` is. The counts beside them are the
    card's own caption link and the film mark is the count row's ink, so this
    one chip carries three inks. */
export const ARROW_INK = '#bfccd6'

/** How tall one chip is. Only the `btn` form is not the row's own 24. */
export function chipH(chip: Chip): number {
  return chip.shape === 'btn' ? BTN_H : POPS_H
}
export const POPS_GAP = () => rem(0.5)
export const POPS_SIZE = () => rem(0.8)
export const POPS_ICON = () => rem(0.8) * 0.999

/* ── the studio overlay ────────────────────────────────────────────────
   Stash's `StudioOverlay` over the top right of a gallery or image card's
   picture, measured on /studios/1026/galleries and /studios/1026/images at
   1440. Its containing block is the card's header wrapper (the picture plus
   its 0.5rem top pad), which is why `height: 10%` resolved to 18.95 on a
   gallery card and 19.69 on an image one and why the inset is card-relative
   across and header-relative down to the same number.

     .studio-overlay  position:absolute; top:.7rem; right:.7rem;
                      max-width:40%; opacity:.75; font-weight:900
     .studio-overlay a  text-align:right; letter-spacing:-.03rem;
                        text-shadow: 0 0 3px #000

   Measured box: 26.36 x 18.95 at (401.66, 382.78) on a gallery card at
   (170.63, 372.98, 267.19) - 9.8 down from the card's top and 9.8 in from
   its right edge. */
export const OVERLAY_INSET = () => rem(0.7)
export const OVERLAY_SIZE = () => rem(1)
export const OVERLAY_LINE = () => rem(1) * 1.5
export const OVERLAY_TRACK = () => -rem(0.03)
export const OVERLAY_MAX_FRAC = 0.4
export const OVERLAY_ALPHA = 0.75
export const OVERLAY_LINES = 3

/* THE OVERLAY FADES OUT UNDER THE POINTER. Stash's own
   `GridCard/styles.scss` puts `transition: opacity 0.5s` on
   `.studio-overlay` and takes it to `opacity: 0` inside `.grid-card:hover`,
   so a hovered gallery or image card shows its picture rather than its
   studio. The canvas kept drawing it, because the name was baked into the
   plate: the hovered overlay's region measured 117.78 against the DOM's
   104.94. The name has its own sprite now, beside the logo form's, and both
   ramp on this clock.

   A CSS transition with no timing function named is `ease`, which is
   `cubic-bezier(0.25, 0.1, 0.25, 1)`, and it RETARGETS: a pointer that
   leaves mid-fade starts a fresh half second from wherever the alpha has
   got to rather than rewinding. Both are what `OverlayFade` below does.

   `.studio-overlay:hover` holds it at 0.75, so a pointer ON the overlay
   itself keeps it. The canvas has no target over the overlay - it is drawn,
   not laid out - so that branch is the DOM's alone and is recorded rather
   than drawn. */
export const OVERLAY_FADE_MS = 500

/* A CSS cubic-bezier timing function, solved the way the tilt module solves
   its own: the curve is a cubic in t and x is monotonic, so a bisection on x
   gives t and t gives y. 24 halvings is a millionth of the interval, well
   past what a 0.5s ramp at 60Hz can show. */
function bezier(x: number, x1: number, y1: number, x2: number, y2: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const cx = (t: number): number =>
    3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t
  const cy = (t: number): number =>
    3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t
  let lo = 0
  let hi = 1
  let t = x
  for (let i = 0; i < 24; i++) {
    if (cx(t) < x) lo = t
    else hi = t
    t = (lo + hi) / 2
  }
  return cy(t)
}

/* CSS `ease`, which is what a transition with no timing function named
   takes. The NAME is a historical one and does not describe the curve:
   `ease` is cubic-bezier(0.25, 0.1, 0.25, 1) and is NOT symmetric. Every
   ramp in this bundle that reproduces a transition with no timing function
   uses it. */
export function easeInOut(x: number): number {
  return bezier(x, 0.25, 0.1, 0.25, 1)
}

/* CSS `ease-in-out`, cubic-bezier(0.42, 0, 0.58, 1), which is a DIFFERENT
   curve and is the one `.hover-scrubber-indicator`'s
   `transition: bottom 0.2s ease-in-out` names.

   Measured rather than assumed, which is why this exists: the band's rise
   was first written against `easeInOut` above, and sampled against the DOM's
   own computed `bottom` every frame the canvas was 0.16 ahead at t = 50ms
   (0.430 against 0.272) and 0.19 ahead at t = 72ms (0.639 against 0.453).
   With this curve the two agree to 0.02 across the whole ramp. */
export function easeInOutSym(x: number): number {
  return bezier(x, 0.42, 0, 0.58, 1)
}

/* THE LOGO FORM of the same overlay, which the name form's numbers do not
   describe.

     .studio-overlay .image-thumbnail  height: 50px; width: 100%;
                                       object-fit: contain

   and, from Stash's BASE rule for the same class, which that block overrides
   only in part:

     .image-thumbnail  height: 100px; min-width: 50px; object-fit: cover;
                       object-position: center top

   50 is a LITERAL in Stash's own stylesheet, not a rem multiple, and the
   theme adds nothing to it: measured on a fixtured image card at 1440, the
   `<img>` reports `filter: none`, `box-shadow: none` and `opacity: 1`
   inside the container's group `opacity: 0.75`. The four-layer text shadow
   `04_filters.css` pins on the overlay's `<a>` is a TEXT shadow and paints
   nothing around an image, so the logo form has no halo at all.

   TWO THINGS ABOUT THIS BOX ARE NOT THE OBVIOUS ONES, and both were found
   by measuring the drawn pixels rather than by reading the block above.

   THE WIDTH IS NOT THE 40 PER CENT ON ITS OWN. `.studio-overlay` caps the
   row at 40% of the card and the `<a>` inside it is `inline-block`, so its
   width is shrink-to-fit; the img's `width: 100%` is circular there and
   Chrome resolves the img's max-content contribution from the height it DOES
   have, 50px, through the intrinsic ratio. Then the base rule's
   `min-width: 50px` puts a floor under it, and in CSS a minimum beats a
   maximum. Both cases measured at 1440 dark:

     a 288 x 86 logo on a 273.19 card: 288 * 50 / 86 = 167.4 > 109.27, so it
       clamps to 40% and the box is 109.27 x 50;
     a 144 x 144 logo on a 452 card at zoom 3: 144 * 50 / 144 = 50, which is
       under the 180.8 cap and on the 50 floor, so the box is 50 x 50.

   THE PICTURE IS TOP-ALIGNED IN THAT BOX, NOT CENTRED. The overlay's own
   block sets `object-fit: contain` and says nothing about
   `object-position`, so the base rule's `center top` survives and the
   contained picture hangs from the top of the 50px box. Nothing in the
   sheets reads that way; the computed value on the live `<img>` is
   `50% 0%`, and the drawn ink proves it: on the 288 x 86 case the DOM's
   logo occupies rows 152 to 183 of a box whose top is 151.94, where a
   centred contain would have started at 160.6. Drawing it centred put the
   canvas 8px low with everything else matching.

   So: the box is `max(50, min(0.4 * cardW, naturalW * 50 / naturalH))` wide
   and 50 tall, pinned by the same 0.7rem inset from the card's top and right
   edges the name form uses, and the picture is contained inside it against
   the TOP edge, centred across. */
export const OVERLAY_LOGO_H = 50

/** Stash's base `.image-thumbnail { min-width: 50px }`, which the overlay's
    own block does not override and which a minimum wins over a maximum. */
export const OVERLAY_LOGO_MIN_W = 50

/** The logo's own box inside the card, from the card's width and the
    picture's intrinsic size. */
export function overlayLogoBox(
  cardW: number,
  naturalW: number,
  naturalH: number,
): { x: number; y: number; w: number; h: number } {
  const inset = OVERLAY_INSET()
  const h = OVERLAY_LOGO_H
  const cap = cardW * OVERLAY_MAX_FRAC
  const ratio = naturalW > 0 && naturalH > 0 ? naturalW / naturalH : 1
  const w = Math.max(OVERLAY_LOGO_MIN_W, Math.min(cap, h * ratio))
  return { x: cardW - inset - w, y: inset, w, h }
}

export const FONT_STACK = '"Albert Sans", system-ui, -apple-system, sans-serif'

/* ── hover ─────────────────────────────────────────────────────────────
   `03_cards.css:118` is the whole of what the theme does to a hovered
   `.grid-card`'s geometry: `transform: scale3d(1.04, 1.04, 1.04)`, about
   the card's own centre. There is no translate in it, and `15_lite.css:69`
   replaces it with `transform: none`. Nothing strips it under
   `prefers-reduced-motion`, so the hovered card scales there too.

   One constant, because the canvas draws the scale and the hit layer has to
   walk the same one: a target that does not move with the picture it sits
   over is a click that lands on the wrong thing, and that was measurably
   true of the count chips before this. */
export const HOVER_SCALE = 1.04

/* ── what a card says ──────────────────────────────────────────────────
   One shape for all five types, so the plate baker never asks what kind it
   is drawing. */

export type ChipIcon =
  | 'scene'
  | 'image'
  | 'gallery'
  | 'group'
  | 'performer'
  | 'tag'
  | 'marker'
  | 'studio'
  | 'o'
  | 'like'
  | 'organized'
  /** FontAwesome's own film mark, and the one glyph in the row that is not
      the theme's: `refractifyCardPopoverIcons` rewrites the eight it can key
      on a `*-count` class and the related-group button carries none. */
  | 'film'

export interface Chip {
  icon: ChipIcon
  value: string
  /** The DOM chip's own destination, from Stash's NavUtils through
      PluginApi.utils, so the URL scheme is Stash's and cannot drift. Null
      where the DOM chip is a hover popover with no destination at all
      (a gallery's scenes and tags, an image's tags and galleries, a group's
      scenes and tags, a studio's tags) or an increment-only counter. */
  href: string | null
  /** The DOM chip's tooltip, e.g. "8 Scenes", from Stash's own intl so the
      words are the user's language and the plural rule is Stash's. */
  title: string
  /** How Stash dresses the O counter, which is a `ButtonGroup.count-button`
      rather than a bare glyph and number. Two forms, and the card type picks
      one:

      `pill` is the button as `10_pills_badges.css` leaves it, an
      accent-tinted pill with a rim and a 9999px radius. Measured on an image
      card at 1440: 41 x 24 for a one-digit count against the plain chip's
      21.

      `strip` is the same button after `08_misc_mid.css` takes the pill back
      off it on studio, group, movie, performer and scene cards, and it is
      NOT the plain chip: the fill, the rim and the blur go, the outer group
      keeps its `0 10px`, and each half is re-set to `font-size: 1rem;
      font-weight: 600; padding: 0.375rem 0.75rem` with the icon forced to
      1em. Measured on a studio card at 1440: 88.55 x 24 for a one-digit
      count, drawn in `--accent-bright`.

      `btn` is a THIRD thing and it is not a Refract choice at all: on a
      studio card and a group card Stash puts `.tag-count` on the BUTTON
      itself (`button.minimal.tag-count.btn.btn-primary`) rather than on a
      wrapper, so `08_misc_mid.css`'s compact treatment, which targets the
      wrapper, never reaches it and Bootstrap's own button metrics survive.
      Measured on the live fixtured studio card at 1440: 57.95 x 29 against
      the 24.38 x 24 and 24.06 x 24 of the scene and performer chips beside
      it, and the card 290.89 tall against 285.89 without it. On a gallery or
      image card the same count is `DIV.tag-count > BUTTON`, the class lands
      on the wrapper, the compact treatment applies, and the plain chip is
      right.

      Because the row is centred, any of these widths being wrong moves
      every other mark in it: 20px on an image card, 65px on a studio one,
      34px for the tag button, and the button's height moves the card. */
  shape?: 'pill' | 'strip' | 'btn'
  /** The hover LIST behind this chip on the DOM card, where it has one.

      Stash draws two different things in this row and they are not
      interchangeable. A `PopoverCountButton` is an `OverlayTrigger` with a
      `Tooltip`: a link with a label, and no list. A `HoverPopover` is a
      list of real links to the very records the count is counting, and it
      is the only thing in the row a chip's number cannot stand in for. This
      field carries the second kind and nothing else; where it is absent the
      DOM card has no list either, and the chip's `title` is the whole of
      what Stash says.

      The payload is the record's own array, unmodified, straight off the
      props Stash handed the grid. Those objects come out of Apollo's cache
      and are FROZEN; nothing reads them except to build the same links
      Stash's own card builds from the same array. */
  popover?: ChipPopover
  /** ONE CHIP THAT IS TWO OF STASH'S LINKS. See `ChipSegment`. Where this is
      present the chip's own `value` is empty: the numbers are the segments'
      and the chip owns only the mark in front of them. */
  segments?: ChipSegment[]
}

/** One half of Stash's related-group button: its own count, its own arrow,
    its own filtered list to go to, and on the containing-groups half its own
    hover list.

    Review round 6's finding 1. `RelatedGroupPopoverButton` is one button
    holding TWO independent `Link`s, and which of them are present follows
    the data; the canvas drew one chip for the SUM with no destination at
    all, so on a group with sub-groups and no containing groups a real click
    did nothing a user could observe, and on a group with both, neither of
    Stash's two filtered lists was reachable from the card. The chip is now
    the button it always was and the halves are the links they always were:
    same hrefs, same labels, same order, one target each. */
export interface ChipSegment {
  /** the number Stash's own `Count` prints for this half */
  value: string
  /** `arrowUp` on the containing-groups half and `arrowDown` on the
      sub-groups half, which is both the mark FontAwesome draws and the order
      the button draws them in */
  icon: 'arrowUp' | 'arrowDown'
  /** Stash's own `makeContainingGroupsUrl` / `makeSubGroupsUrl` through
      `PluginApi.utils.NavUtils`, so the filter is Stash's and cannot drift.
      Null only where NavUtils is missing, which costs this half its link and
      not the card. */
  href: string | null
  /** Stash's own label for this half: "1 Containing Group", "2 Sub-Groups",
      through the same catalogue as every other chip's. */
  title: string
  /** `ContainingGroupsCount` is a `HoverPopover` of `GroupTag`s and
      `SubGroupCount` is a plain tooltip, so only the first half carries a
      list, on this build as on Stash's. */
  popover?: ChipPopover
}

/* Which hover list a chip opens, per card type, read off Stash's own cards
   at the released tag v0.31.1 rather than assumed:

   | card    | chip       | Stash's piece                                  |
   |---------|------------|------------------------------------------------|
   | studio  | tags       | `HoverPopover` + `TagLink linkType="studio"`    |
   | tag     | every chip | `PopoverCountButton` only. NO list on this card |
   | group   | scenes     | `HoverPopover` + `SceneLink`                    |
   | group   | tags       | `HoverPopover` + `TagLink linkType="group"`     |
   | group   | groups     | `ContainingGroupsCount` + `GroupTag`            |
   | gallery | scenes     | `HoverPopover` + `SceneLink`                    |
   | gallery | tags       | `HoverPopover` + `TagLink linkType="gallery"`   |
   | gallery | performers | `PerformerPopoverButton linkType="gallery"`     |
   | image   | tags       | `HoverPopover` + `TagLink linkType="image"`     |
   | image   | performers | `PerformerPopoverButton linkType="image"`       |
   | image   | galleries  | `HoverPopover` + `GalleryLink`                  |

   THE GROUP CARD'S ONE CHIP IS TWO OF STASH'S LINKS, and it is now drawn as
   that. Its `RelatedGroupPopoverButton` is one button holding the containing
   groups (a `HoverPopover` of `GroupTag` over a link) and the sub-group count
   (a plain tooltip over a link). The chip carries one `ChipSegment` per half,
   in the button's own order, each with its own count, arrow, label, href and
   target; the list still belongs to the containing half alone, because that
   is the only one of the two Stash gives a list, and a group with no
   containing groups opens nothing here exactly as it opens nothing there. */
export type ChipPopover =
  | { kind: 'tags'; linkType: 'studio' | 'group' | 'gallery' | 'image'; items: Subject[] }
  | { kind: 'scenes'; items: Subject[] }
  | { kind: 'galleries'; items: Subject[] }
  | { kind: 'performers'; linkType: 'gallery' | 'image'; items: Subject[] }
  | { kind: 'groups'; items: { group: Subject; description?: string }[] }

export interface DetailRow {
  text: string
  /** caption rows are one line; a description clamps */
  size: number
  line: number
  marginBottom: number
  maxLines: number
  /** Character offset into `text` where the row's LINK begins, or -1. The
      caption around it is muted and the link is not: "Part of" is
      rgba(var(--fg-rgb),0.65) and "DDF Network" is 0.85, and on a tag card
      the count is --accent-ink, the only coloured thing in the card body.
      The link is always the tail, so an offset is enough. */
  linkStart: number
}

export interface Described {
  id: string
  name: string
  imageUrl: string | null
  detail: DetailRow[]
  chips: Chip[]
  /** null where the type has no favourite at all */
  favourite: boolean | null
  /** rating100, or null. The banner is drawn per CARD. */
  rating: number | null
  /** The studio's name, drawn over the top right of a gallery or image
      card's picture the way Stash's `StudioOverlay` draws it. Null where
      the subject has no studio, and null where Stash draws the studio's
      LOGO instead of its name (see `studioOverlay`). */
  studio: string | null
  /** The studio's own logo, for the other half of the same overlay: the URL
      where Stash's `StudioOverlay` renders an `<img>` rather than the name.
      Exactly one of `studio` and `studioLogo` is ever set. */
  studioLogo: string | null
  /** An image's animated preview clip, or null. Stash's `ImageCard` renders
      a `<video>` in place of the still whenever `paths.preview` is not
      empty; only images have one. */
  preview: string | null
  /** A gallery's cover scrubber: the base URL its frames come from and how
      many there are. Null on the other four types and on a gallery with no
      images, which is exactly when Stash renders no `GalleryPreviewScrubber`
      either. */
  scrub: { preview: string; count: number } | null
}

/* The props are Apollo cache objects and are FROZEN, so nothing below writes
   to one. That is the bug the performer grid found only when a real click
   was made: `p.favorite = next` threw, silently, inside a handler. */
export type Subject = Record<string, unknown>

function s(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null
}
function n(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0
}
function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : []
}
function len(v: unknown): number {
  return arr(v).length
}
function ratingOf(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null
}

/* A caption row is NOT clamped on the DOM card. Nothing in `08_misc_mid.css`
   gives `.studio-parent-studios`, `.studio-child-studios`, `.tag-sub-tags` or
   `.tag-parent-tags` a line clamp: only the tag DESCRIPTION has one. At 1440
   every one of these fits on a line and the difference never shows, which is
   why one line looked right; in the mobile grid at 390 the text box is 105px
   and "Part of Naughty America (Network)" takes two, so the DOM card measured
   316.09 against the canvas's 302 - one caption line, on the second row of the
   phone layout. Four is a practical ceiling rather than a clamp the theme
   has; a name that needs a fifth line is one this reports rather than draws. */
function caption(prefix: string, link: string): DetailRow {
  return {
    text: prefix + link,
    size: CAPTION_SIZE(),
    line: CAPTION_LINE(),
    marginBottom: 0,
    maxLines: 4,
    linkStart: link ? prefix.length : -1,
  }
}
function description(text: string, maxLines: number): DetailRow {
  return {
    text,
    size: DESC_SIZE(),
    line: DESC_LINE(),
    marginBottom: DESC_MARGIN(),
    maxLines,
    linkStart: -1,
  }
}
function dateRow(text: string): DetailRow {
  return {
    text,
    size: CAPTION_SIZE(),
    line: CAPTION_LINE(),
    marginBottom: 0,
    maxLines: 1,
    linkStart: -1,
  }
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? '1 ' + one : String(count) + ' ' + many
}

/* The host's own URL builder and message catalogue, read off PluginApi.

   The build log left the count row inert because reimplementing NavUtils'
   scheme per type per count would be silently wrong wherever Stash moved it.
   It does not have to be reimplemented: `PluginApi.utils.NavUtils` publishes
   the very functions Stash's own cards call, and `PluginApi.libraries.Intl`
   is the react-intl the tooltip is formatted through, so both the
   destination and the words are Stash's. When either is missing the chip is
   still drawn and simply carries no link and an English label; that is the
   preview's floor, not its design. */
export interface DescribeCtx {
  nav: Record<string, (o: Subject) => string> | null
  /** `${count} ${plural}`, the same string PopoverCountButton puts in its
      tooltip. `type` is Stash's PopoverLinkType, not our ChipIcon. */
  label: (type: string, count: number) => string
  /** One message id through Stash's own catalogue. The fallback is only
      reached when react-intl is not published at all; a MISSING id must
      never fall through to the id itself, which is what shipped "1
      o_counter" on the image card (N1). */
  msg: (id: string, fallback: string) => string
  /** Stash's `interface.sfwContentMode`. Its OCounterButton relabels the
      chip "Likes" and swaps the drops for a thumbs-up when it is on, and
      the canvas read neither. */
  sfw: boolean
  /** Stash's `interface.showStudioAsText`, which decides whether the studio
      overlay on a gallery or image card is the studio's name or its logo. */
  studioAsText: boolean
}

export const NO_CTX: DescribeCtx = {
  nav: null,
  label: (type, count) => String(count) + ' ' + type + (count === 1 ? '' : 's'),
  msg: (_id, fallback) => fallback,
  sfw: false,
  studioAsText: false,
}

function nav(ctx: DescribeCtx, fn: string, o: Subject): string | null {
  const f = ctx.nav && ctx.nav[fn]
  if (typeof f !== 'function') return null
  try {
    const u = f(o)
    return typeof u === 'string' && u.length > 0 ? u : null
  } catch {
    /* a shape NavUtils did not expect is a chip without a link, not a
       broken grid */
    return null
  }
}

function push(
  chips: Chip[],
  icon: ChipIcon,
  value: number,
  ctx: DescribeCtx,
  type: string,
  href: string | null,
  popover?: ChipPopover,
  shape?: Chip['shape'],
): void {
  if (value > 0) {
    chips.push({ icon, value: String(value), href, title: ctx.label(type, value), popover, shape })
  }
}

/* The record's own arrays, typed only as far as the link builders need. */
function subs(v: unknown): Subject[] {
  return arr(v) as Subject[]
}

/* The O counter is NOT a PopoverCountButton and does not take that shape.

   Stash builds it from `OCounterButton`, whose title is the bare label
   rather than `${count} ${label}`, whose message id is `o_count` (or
   `o_count_sfw` in SFW content mode, where the drops become a thumbs-up),
   and whose markup is a `ButtonGroup.count-button.increment-only`. The chip
   carried `o_counter`, an id that is in no catalogue, so react-intl returned
   the id and the image card's tooltip read "1 o_counter".

   The shape is the card type's. `08_misc_mid.css` strips the pill back on
   studio, group, movie, performer and scene cards, and those five are the
   exact list in that rule, so image is the one card here that keeps it.
   GALLERY CARDS NEVER REACH THIS FUNCTION: Stash's `GalleryCard` renders no
   `OCounterButton` at all in v0.31.1, only a `PopoverCountButton`, so the
   `kind === 'gallery'` half of the old test was dead. */
function pushO(chips: Chip[], kind: Kind, value: number, ctx: DescribeCtx): void {
  if (value <= 0) return
  const sfw = ctx.sfw
  chips.push({
    icon: sfw ? 'like' : 'o',
    value: String(value),
    href: null,
    title: sfw ? ctx.msg('o_count_sfw', 'Likes') : ctx.msg('o_count', 'O Count'),
    shape: kind === 'image' ? 'pill' : 'strip',
  })
}

/* Stash's `galleryTitle` and `imageTitle`: the record's own title, else the
   folder's basename, else the first file's basename. Reproduced rather than
   imported, because importing it would mean bundling Stash. */
function basename(path: string | null): string | null {
  if (!path) return null
  const parts = path.split(/[\\/]/)
  return parts[parts.length - 1] || null
}

function galleryTitle(g: Subject): string {
  const t = s(g.title)
  if (t) return t
  const folder = g.folder as Subject | null | undefined
  const fb = folder ? basename(s(folder.path)) : null
  if (fb) return fb
  const files = arr(g.files) as Subject[]
  if (files.length) {
    const b = basename(s(files[0].path))
    if (b) return b
  }
  return ''
}

function imageTitle(i: Subject): string {
  const t = s(i.title)
  if (t) return t
  const files = arr(i.visual_files) as Subject[]
  if (files.length) {
    const b = basename(s(files[0].path))
    if (b) return b
  }
  return ''
}

/* Stash's `StudioOverlay`, which the canvas drew nothing for (N3).

   It shows the studio's NAME as text when `interface.showStudioAsText` is
   on, or when the studio's image is Stash's own placeholder (the
   `?default=true` query it serves for a studio with no logo); otherwise it
   shows the logo.

   BOTH FORMS ARE NOW RETURNED. The name is text and is baked into the
   plate; the logo is a picture, so it takes its own texture and its own
   sprite, and it comes back as a URL rather than as drawn output. Exactly
   one of the two is ever set, which is what Stash's own `showStudioAsText`
   memo decides.

   Every studio on this library that carries a gallery or an image serves the
   placeholder, so the logo form does not occur here at all: it was measured
   against the DOM through a read-path fixture that rewrites `image_path` in
   the GraphQL response, so Stash's card and the canvas card are handed the
   same record. See the build log. */
function studioOverlay(o: Subject, ctx: DescribeCtx): { name: string | null; logo: string | null } {
  const none = { name: null, logo: null }
  const st = o.studio as Subject | null | undefined
  if (!st) return none
  const name = s(st.name)
  const img = s(st.image_path)
  if (!ctx.studioAsText && img && img.indexOf('default=true') < 0) {
    return { name: null, logo: img }
  }
  return name ? { name, logo: null } : none
}

/* `showChildStudioContent` decides whether a studio's counts include its
   children's. It is Stash's own UI config; unread here, so the plain count
   is used and the `_all` variant is a known divergence when that setting is
   on. Recorded in the build log rather than guessed at. */
export function describe(kind: Kind, o: Subject, ctx: DescribeCtx = NO_CTX): Described {
  const id = String(o.id ?? '')
  switch (kind) {
    case 'studio': {
      const detail: DetailRow[] = []
      const parent = o.parent_studio as Subject | null | undefined
      const parentName = parent ? s(parent.name) : null
      if (parentName) detail.push(caption('Part of ', parentName))
      const children = len(o.child_studios)
      if (children > 0) {
        detail.push(caption('Parent of ', plural(children, 'Studio', 'Studios')))
      }
      const chips: Chip[] = []
      push(chips, 'scene', n(o.scene_count), ctx, 'scene', nav(ctx, 'makeStudioScenesUrl', o))
      push(chips, 'group', n(o.group_count), ctx, 'group', nav(ctx, 'makeStudioGroupsUrl', o))
      push(chips, 'image', n(o.image_count), ctx, 'image', nav(ctx, 'makeStudioImagesUrl', o))
      push(
        chips,
        'gallery',
        n(o.gallery_count),
        ctx,
        'gallery',
        nav(ctx, 'makeStudioGalleriesUrl', o),
      )
      push(
        chips,
        'performer',
        n(o.performer_count),
        ctx,
        'performer',
        nav(ctx, 'makeStudioPerformersUrl', o),
      )
      /* The DOM's tag chip is a hover popover listing the tags, with no
         destination of its own, so it carries a label and no link. The list
         itself is now on the chip: `TagLink linkType="studio"`, which is
         what Stash's own `StudioCard` passes and is the difference between
         a list that filters STUDIOS by the tag and one that filters
         scenes. */
      /* `btn`, not the plain chip: Stash puts `.tag-count` on the button
         here, so the theme's compact rule misses it. See `BTN_H`. */
      push(
        chips,
        'tag',
        len(o.tags),
        ctx,
        'tag',
        null,
        { kind: 'tags', linkType: 'studio', items: subs(o.tags) },
        'btn',
      )
      pushO(chips, kind, n(o.o_counter), ctx)
      if (o.organized === true) {
        chips.push({ icon: 'organized', value: '', href: null, title: ctx.msg('organized', 'Organised') })
      }
      return {
        id,
        name: s(o.name) ?? '',
        imageUrl: s(o.image_path),
        detail,
        chips,
        favourite: o.favorite === true,
        rating: ratingOf(o.rating100),
        /* Stash draws no studio overlay on a studio card. */
        studio: null,
        studioLogo: null,
        preview: null,
        scrub: null,
      }
    }
    case 'tag': {
      const detail: DetailRow[] = []
      const desc = s(o.description)
      if (desc) detail.push(description(desc, 2))
      const parents = arr(o.parents) as Subject[]
      if (parents.length === 1) {
        detail.push(caption('Sub-tag of ', s(parents[0].name) ?? ''))
      } else if (parents.length > 1) {
        detail.push(caption('Sub-tag of ', plural(parents.length, 'Tag', 'Tags')))
      }
      const children = arr(o.children) as Subject[]
      if (children.length === 1) {
        detail.push(caption('Parent of ', s(children[0].name) ?? ''))
      } else if (children.length > 1) {
        detail.push(caption('Parent of ', plural(children.length, 'Tag', 'Tags')))
      }
      /* THE 2.09px THE BUILD LOG COULD NOT ACCOUNT FOR. A tag carrying both
         a parent row and a child row measures 89.36 of card section where
         the parts sum to 87.27, and the difference is `08_misc_mid.css`'s
         `.tag-sub-tags + .tag-parent-tags, .tag-parent-tags + .tag-sub-tags
         { margin-top: 0.15rem }`, a margin that exists only when both rows
         are present. Measured on the live card: the two rows sit 16.2px
         apart against a 14.11px line. */
      if (detail.length >= 2) {
        const first = detail[detail.length - 2]
        if (first.linkStart >= 0) first.marginBottom = rem(0.15)
      }
      const chips: Chip[] = []
      push(chips, 'scene', n(o.scene_count), ctx, 'scene', nav(ctx, 'makeTagScenesUrl', o))
      push(chips, 'image', n(o.image_count), ctx, 'image', nav(ctx, 'makeTagImagesUrl', o))
      push(
        chips,
        'gallery',
        n(o.gallery_count),
        ctx,
        'gallery',
        nav(ctx, 'makeTagGalleriesUrl', o),
      )
      push(chips, 'group', n(o.group_count), ctx, 'group', nav(ctx, 'makeTagGroupsUrl', o))
      push(
        chips,
        'marker',
        n(o.scene_marker_count),
        ctx,
        'marker',
        nav(ctx, 'makeTagSceneMarkersUrl', o),
      )
      push(
        chips,
        'performer',
        n(o.performer_count),
        ctx,
        'performer',
        nav(ctx, 'makeTagPerformersUrl', o),
      )
      push(chips, 'studio', n(o.studio_count), ctx, 'studio', nav(ctx, 'makeTagStudiosUrl', o))
      return {
        id,
        name: s(o.name) ?? '',
        imageUrl: s(o.image_path),
        detail,
        chips,
        favourite: o.favorite === true,
        /* tags carry no rating at all */
        rating: null,
        studio: null,
        studioLogo: null,
        preview: null,
        scrub: null,
      }
    }
    case 'group': {
      const detail: DetailRow[] = []
      const date = s(o.date)
      if (date) detail.push(dateRow(date))
      const syn = s(o.synopsis)
      if (syn) detail.push(description(syn, 3))
      const chips: Chip[] = []
      push(chips, 'scene', len(o.scenes), ctx, 'scene', null, {
        kind: 'scenes',
        items: subs(o.scenes),
      })
      /* `btn`, for the same reason the studio card's is. */
      push(
        chips,
        'tag',
        len(o.tags),
        ctx,
        'tag',
        null,
        { kind: 'tags', linkType: 'group', items: subs(o.tags) },
        'btn',
      )
      /* THE RELATED-GROUP CHIP, WHICH IS TWO OF STASH'S LINKS IN ONE BUTTON.

         Stash's `RelatedGroupPopoverButton` is one `button.minimal` holding a
         film mark and then TWO independent links: `ContainingGroupsCount`, a
         `HoverPopover` of `GroupTag`s over a link to
         `makeContainingGroupsUrl`, and `SubGroupCount`, a plain tooltip over
         a link to `makeSubGroupsUrl`. Which of the two are present follows
         the data, and both, either or neither can be.

         Review round 6's finding 1: the canvas drew ONE chip for the SUM
         with `href: null`, so the two filtered lists Stash reaches from this
         chip were reachable from nothing on the canvas card. With sub-groups
         and no containing groups a real click left the route alone and
         opened no popover, which is a control that does nothing a user can
         observe. It is the one count Stash makes a link on this card type
         (the scene count and the tag count are hrefless buttons on the DOM
         too), so it is also the only place on these five cards where the
         switch's "Same cards" was a click short of true.

         Each half is now its own segment: its own count, its own arrow
         (`arrowUp` then `arrowDown`, the order the button draws them), its
         own href off Stash's own NavUtils, its own label through Stash's own
         catalogue (`containing_group` / `containing_groups` and
         `sub_group` / `sub_groups` are all four in it), and its own target
         in the hit layer. `containing_groups` is `[{ group, description }]`
         and the description is what `GroupTag` prints in brackets after the
         name, so the list is unchanged; the sub-group half carries a tooltip
         and no list, here as there.

         Review round 5's N4 is still closed by the same code: a chip that
         opens the containing-groups list says "1 Containing Group", because
         the label is per half rather than per sum. */
      const containing = arr(o.containing_groups) as Subject[]
      const subCount = n(o.sub_group_count)
      if (containing.length > 0 || subCount > 0) {
        const segments: ChipSegment[] = []
        if (containing.length > 0) {
          segments.push({
            value: String(containing.length),
            icon: 'arrowUp',
            href: nav(ctx, 'makeContainingGroupsUrl', o),
            title: ctx.label('containing_group', containing.length),
            popover: {
              kind: 'groups',
              items: containing.map((c) => ({
                group: (c.group ?? {}) as Subject,
                description: typeof c.description === 'string' ? c.description : undefined,
              })),
            },
          })
        }
        if (subCount > 0) {
          segments.push({
            value: String(subCount),
            icon: 'arrowDown',
            href: nav(ctx, 'makeSubGroupsUrl', o),
            title: ctx.label('sub_group', subCount),
          })
        }
        chips.push({
          icon: 'film',
          value: '',
          href: null,
          /* The button itself is no link on either build. Its title is both
             halves, in the order they are drawn, so a pointer over the mark
             still says what the chip is; each half carries its own. */
          title: segments.map((sg) => sg.title).join(', '),
          shape: 'btn',
          segments,
        })
      }
      pushO(chips, kind, n(o.o_counter), ctx)
      return {
        id,
        name: s(o.name) ?? '',
        imageUrl: s(o.front_image_path),
        detail,
        chips,
        favourite: null,
        rating: ratingOf(o.rating100),
        studio: null,
        studioLogo: null,
        preview: null,
        scrub: null,
      }
    }
    case 'gallery': {
      const detail: DetailRow[] = []
      const date = s(o.date)
      if (date) detail.push(dateRow(date))
      const det = s(o.details)
      if (det) detail.push(description(det, 3))
      const chips: Chip[] = []
      push(chips, 'image', n(o.image_count), ctx, 'image', nav(ctx, 'makeGalleryImagesUrl', o))
      push(chips, 'tag', len(o.tags), ctx, 'tag', null, {
        kind: 'tags',
        linkType: 'gallery',
        items: subs(o.tags),
      })
      push(chips, 'performer', len(o.performers), ctx, 'performer', null, {
        kind: 'performers',
        linkType: 'gallery',
        items: subs(o.performers),
      })
      push(chips, 'scene', len(o.scenes), ctx, 'scene', null, {
        kind: 'scenes',
        items: subs(o.scenes),
      })
      if (o.organized === true) {
        chips.push({ icon: 'organized', value: '', href: null, title: ctx.msg('organized', 'Organised') })
      }
      const paths = o.paths as Subject | null | undefined
      const ov = studioOverlay(o, ctx)
      /* Stash renders the scrubber only when the gallery has images, and
         builds its frames from `paths.preview`. A gallery with a count and
         no preview path would ask the server for `/undefined/0`, so both
         halves are required here. */
      const count = n(o.image_count)
      const previewPath = paths ? s(paths.preview) : null
      return {
        id,
        name: galleryTitle(o),
        imageUrl: paths ? s(paths.cover) : null,
        detail,
        chips,
        favourite: null,
        rating: ratingOf(o.rating100),
        studio: ov.name,
        studioLogo: ov.logo,
        preview: null,
        scrub: count > 0 && previewPath ? { preview: previewPath, count } : null,
      }
    }
    case 'image': {
      const detail: DetailRow[] = []
      const date = s(o.date)
      if (date) detail.push(dateRow(date))
      const det = s(o.details)
      if (det) detail.push(description(det, 3))
      const chips: Chip[] = []
      push(chips, 'tag', len(o.tags), ctx, 'tag', null, {
        kind: 'tags',
        linkType: 'image',
        items: subs(o.tags),
      })
      push(chips, 'performer', len(o.performers), ctx, 'performer', null, {
        kind: 'performers',
        linkType: 'image',
        items: subs(o.performers),
      })
      pushO(chips, kind, n(o.o_counter), ctx)
      push(chips, 'gallery', len(o.galleries), ctx, 'gallery', null, {
        kind: 'galleries',
        items: subs(o.galleries),
      })
      if (o.organized === true) {
        chips.push({ icon: 'organized', value: '', href: null, title: ctx.msg('organized', 'Organised') })
      }
      const paths = o.paths as Subject | null | undefined
      const ov = studioOverlay(o, ctx)
      /* The THUMBNAIL is the card's own still, always. Stash's ImageCard
         puts the preview in the element's `src` where there is one, so the
         card at rest is the clip's first frame rather than the thumbnail;
         here the still is the resting picture and the clip is drawn over it
         while the pointer is on the card (see preview.ts). */
      return {
        id,
        name: imageTitle(o),
        imageUrl: paths ? s(paths.thumbnail) : null,
        detail,
        chips,
        favourite: null,
        rating: ratingOf(o.rating100),
        studio: ov.name,
        studioLogo: ov.logo,
        /* Stash's ImageCard: `paths.preview` when it is not the empty
           string, and the still otherwise. The still is what the card is
           BUILT from either way - the preview is drawn over it on hover and
           the still is what a card at rest shows - so both are carried. */
        preview: paths ? s(paths.preview) : null,
        scrub: null,
      }
    }
  }
}

/* Every reason ONE type's grid hands its page back to Stash's DOM cards.

   THE RATING BANNER IS NO LONGER ONE OF THEM. It was, and it cost a whole
   page for one rated subject on it: a single click on Stash's sort-direction
   toggle put the one rated studio of 2,401 into the first 250 and the entire
   grid became DOM cards with no notice. The build log could not establish the
   banner's shape because it read `clip-path` and the two pseudo-elements'
   backgrounds, and the shape is neither: it is a `mask-image`, an SVG star
   path, in `03_cards.css`'s `.refract-rating-system-stars` block. Read off
   the live card, it is now drawn (see plate.ts), and where it CANNOT be read
   the fallback is that one card's banner rather than the page. */
export function pageReason(_page: Described[]): string | null {
  return null
}

/* ── the rating banner ─────────────────────────────────────────────────
   Two treatments, both measured on the live card at 1440 in stars mode.

   STUDIO (and the default): a 4rem square at (border + 0.45rem) in from the
   card's top-left, holding a rounded five-point star. `::before` fills the
   star with `linear-gradient(135deg, rgba(accent,0.4), rgba(accent,0.15))`
   masked by the path; `::after` paints the same path's STROKE in white under
   a five-layer accent drop-shadow chain; the number is white, 700, --fs-md,
   nudged down 0.53rem because a five-point star's ink centroid sits below
   its box centre.

   IMAGE: the same star, inside a circle. `08_misc_mid.css` gives an image
   card's banner `border-radius: var(--radius-pill)` over the stars block's
   4rem box, so it measures 56x56 at radius 9999px with
   `rgba(accent,0.12)` fill and a `rgba(accent,0.28)` rim, the number in
   --accent-bright at --fs-xs and no text shadow, pinned 0.85rem inside the
   PICTURE rather than the card.

   GALLERY and GROUP: the same star, measured at last on a fixture that has
   a rated instance of each (a clean Stash on mini, one gallery and one group
   rated 4). What that measurement found first was a theme defect rather than
   a treatment. 03_cards.css pins the banner to a card's top-left for
   performer, scene and studio cards and 08_misc_mid.css pins the image
   card's pill; gallery and group are in neither list, so a rated gallery
   keeps Stash's own diagonal-ribbon geometry (`left: -48px`,
   `rotate(-36deg)`) under Refract's 4rem star and the badge hangs OUTSIDE
   the card, clipped to a two-pixel sliver at its left edge. Measured on the
   fixture: banner box (536.19, 177.12) against a card at (583.41, 167.23).

   So the canvas draws the theme's intent rather than that. With the two
   missing selectors added in a probe prescript, the DOM's own badge lands at
   the HEADER's top-left plus 0.45rem - gallery (6.3, 6.3) from the header,
   group (6.3, 6.3) - at 4rem square, --fs-md, 700, `padding-top: 0.53rem`,
   which is the studio treatment placed against the header the way the image
   card's is. That is what `bannerPlacement` returns for both, and the
   defect is written up for the overseer as a two-selector CSS fix that
   makes the DOM card agree. Nothing is silently missing any more. */
export type BannerStyle = 'star' | 'pill' | null

export function bannerStyle(kind: Kind): BannerStyle {
  if (kind === 'image') return 'pill'
  if (kind === 'tag') return null
  return 'star'
}

export interface RatingOptions {
  /** 'stars' or 'decimal', from Stash's own UI config */
  type: string
  /** 'full' | 'half' | 'quarter' | 'tenth' */
  starPrecision: string
}

export const DEFAULT_RATING_OPTIONS: RatingOptions = {
  type: 'stars',
  starPrecision: 'full',
}

/* Stash's `convertToRatingFormat`, reproduced with its own constants because
   it is arithmetic on a config value rather than a URL scheme: rating100
   divided into five stars or ten points, rounded to the configured step. */
export function ratingText(rating100: number, opts: RatingOptions): string {
  const decimal = opts.type === 'decimal'
  const step = decimal
    ? 0.1
    : opts.starPrecision === 'half'
      ? 0.5
      : opts.starPrecision === 'quarter'
        ? 0.25
        : opts.starPrecision === 'tenth'
          ? 0.1
          : 1
  const maxValue = decimal ? 10 : 5
  const denom = 100 / maxValue
  const inv = 1 / step
  const v = Math.round((rating100 / denom) * inv) / inv
  return String(v)
}

/* The rounded five-point star Refract masks both pseudo-elements with,
   copied verbatim from `03_cards.css` so the silhouette is the theme's own.
   24x24 viewBox; `mask-size: contain` on a square box makes the scale
   size/24 with no offset. */
export const STAR_PATH =
  'M9.15316 5.40838C10.4198 3.13613 11.0531 2 12 2C12.9469 2 13.5802 3.13612 ' +
  '14.8468 5.40837L15.1745 5.99623C15.5345 6.64193 15.7144 6.96479 15.9951 ' +
  '7.17781C16.2757 7.39083 16.6251 7.4699 17.3241 7.62805L17.9605 7.77203C20.4201 ' +
  '8.32856 21.65 8.60682 21.9426 9.54773C22.2352 10.4886 21.3968 11.4691 19.7199 ' +
  '13.4299L19.2861 13.9372C18.8096 14.4944 18.5713 14.773 18.4641 15.1177C18.357 ' +
  '15.4624 18.393 15.8341 18.465 16.5776L18.5306 17.2544C18.7841 19.8706 18.9109 ' +
  '21.1787 18.1449 21.7602C17.3788 22.3417 16.2273 21.8115 13.9243 20.7512L13.3285 ' +
  '20.4768C12.6741 20.1755 12.3469 20.0248 12 20.0248C11.6531 20.0248 11.3259 ' +
  '20.1755 10.6715 20.4768L10.0757 20.7512C7.77268 21.8115 6.62118 22.3417 5.85515 ' +
  '21.7602C5.08912 21.1787 5.21588 19.8706 5.4694 17.2544L5.53498 16.5776C5.60703 ' +
  '15.8341 5.64305 15.4624 5.53586 15.1177C5.42868 14.773 5.19043 14.4944 4.71392 ' +
  '13.9372L4.2801 13.4299C2.60325 11.4691 1.76482 10.4886 2.05742 9.54773C2.35002 ' +
  '8.60682 3.57986 8.32856 6.03954 7.77203L6.67589 7.62805C7.37485 7.4699 7.72433 ' +
  '7.39083 8.00494 7.17781C8.28555 6.96479 8.46553 6.64194 8.82547 5.99623L9.15316 ' +
  '5.40838Z'

/** Card-relative placement of the banner, measured: studio 7.3 from the
    card's corner (its 1px rim plus 0.45rem), image 18.89 (the picture's own
    7px inset plus 0.85rem). */
export function bannerPlacement(
  kind: Kind,
  headerLeft: number,
  headerTop: number,
): { x: number; y: number; size: number } {
  if (kind === 'image') {
    return { x: headerLeft + rem(0.85), y: headerTop + rem(0.85), size: rem(4) }
  }
  /* Gallery and group put the badge against the PICTURE, not the card: both
     card types give their header box `position: relative` (it carries the
     studio overlay), so `top/left: 0.45rem` resolves there. Measured on the
     fixture with the missing selectors injected: gallery 6.3 in from a
     header at 11.89, group 6.3 in from a header at 8. Studio's header is not
     positioned, so its own 0.45rem still resolves against the card. */
  if (kind === 'gallery' || kind === 'group') {
    return { x: headerLeft + rem(0.45), y: headerTop + rem(0.45), size: rem(4) }
  }
  const f = frameFor(kind)
  return { x: f.border + rem(0.45), y: f.border + rem(0.45), size: rem(4) }
}
