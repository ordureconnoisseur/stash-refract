/* The count row's ten glyphs, as the DOM card actually draws them.

   N2 asked for FontAwesome path data. Measured on the live card, only two of
   the ten are FontAwesome at all: `refractifyCardPopoverIcons` in refract.js
   rewrites the other eight in place with the theme's own 24x24 navbar
   glyphs, keyed by the chip's class (`.scene-count`, `.performer-count` and
   friends), stroke-only at `stroke-width: 2` with round caps and joins. So
   drawing FontAwesome here would have matched Stash's stock card and NOT the
   card this canvas replaces. The eight below are `MOBILE_NAV_ICONS`, copied
   from refract.js verbatim; the two the theme leaves alone are Stash's own
   `SweatDrops` (a 36x36 three-drop mark) and FontAwesome's solid `box`.

   The other half of the old comment stands and is the reason none of this is
   a font: on Windows the platform substitutes a colour emoji for several of
   these marks and a colour emoji ignores `fillStyle`. These are paths.

   Sizes: the DOM renders each glyph at 1em of an 11.2px count row, measured
   11.19 x 11.19 for every square glyph. A FontAwesome icon keeps its own
   aspect, so the 448x512 box glyph is 0.875em wide. */

export type IconName =
  | 'scene'
  | 'image'
  | 'gallery'
  | 'group'
  | 'performer'
  | 'tag'
  | 'marker'
  | 'studio'
  | 'o'
  | 'organized'
  | 'like'
  | 'magnify'

interface Part {
  path: Path2D
  /** filled (`fill="currentColor" stroke="none"` on the source element) or
      stroked at the glyph's own stroke width */
  fill: boolean
  /** the source element's `opacity`, where it carries one */
  alpha?: number
}

export interface Glyph {
  /** user-space box, from the source viewBox */
  w: number
  h: number
  /** stroke width in user units; 0 for a fill-only glyph */
  stroke: number
  /** Clip to the viewBox. An `<svg>` clips to its viewport by default, and
      the drops path reaches y = -1.26, so the mark drew a pixel taller and a
      pixel higher than the DOM's until this was honoured. FontAwesome's own
      elements carry `.svg-inline--fa { overflow: visible }`, so the eight
      glyphs refract.js rewrites in place and the two FA marks do NOT clip;
      the drops are a plain `<svg>` and do. */
  clip?: boolean
  parts: Part[]
}

function p(d: string): Path2D {
  return new Path2D(d)
}
function circle(cx: number, cy: number, r: number): Path2D {
  const path = new Path2D()
  path.arc(cx, cy, r, 0, Math.PI * 2)
  return path
}
function rrect(x: number, y: number, w: number, h: number, r: number): Path2D {
  const path = new Path2D()
  path.roundRect(x, y, w, h, r)
  return path
}

/* Stash's SweatDrops component, verbatim: three drops on a 36x36 box. */
const SWEAT_DROPS =
  'M22.855.758L7.875 7.024l12.537 9.733c2.633 2.224 6.377 2.937 9.77 1.518' +
  'c4.826-2.018 7.096-7.576 5.072-12.413C33.232 1.024 27.68-1.261 22.855.758z' +
  'm-9.962 17.924L2.05 10.284L.137 23.529a7.993 7.993 0 0 0 2.958 7.803' +
  'a8.001 8.001 0 0 0 9.798-12.65zm15.339 7.015l-8.156-4.69l-.033 9.223' +
  'c-.088 2 .904 3.98 2.75 5.041a5.462 5.462 0 0 0 7.479-2.051' +
  'c1.499-2.644.589-6.013-2.04-7.523z'

/* FontAwesome solid `box`, the glyph Stash's own organized chip draws. */
const FA_BOX =
  'M369.4 128l-34.3-48-222.1 0-34.3 48 290.7 0zM0 148.5c0-13.3 4.2-26.3 ' +
  '11.9-37.2L60.9 42.8C72.9 26 92.3 16 112.9 16l222.1 0c20.7 0 40.1 10 52.1 ' +
  '26.8l48.9 68.5c7.8 10.9 11.9 23.9 11.9 37.2L448 416c0 35.3-28.7 64-64 ' +
  '64L64 480c-35.3 0-64-28.7-64-64L0 148.5z'

/* FontAwesome solid `thumbs-up`, which Stash's OCounterButton draws instead
   of the drops when the library runs in SFW content mode. */
const FA_THUMBS_UP =
  'M313.4 32.9c26 5.2 42.9 30.5 37.7 56.5l-2.3 11.4c-5.3 26.7-15.1 52.1-28.8 ' +
  '75.2l144 0c26.5 0 48 21.5 48 48c0 18.5-10.5 34.6-25.9 42.6C497 269.4 504 ' +
  '281.9 504 296c0 22.3-17.4 40.5-39.4 41.9c4.6 7.1 7.4 15.6 7.4 24.7c0 ' +
  '21.9-16.6 39.9-37.9 42.2c4.1 6.7 6.4 14.5 6.4 22.9c0 23.6-19.1 42.7-42.7 ' +
  '42.7L320 470.4c-24.5 0-48.4-7.7-68.4-21.9l-30.2-21.6c-4.9-3.5-10.8-5.4-16.8' +
  '-5.4L160 421.5l0-181.5c14.3 0 27.4-8.1 33.8-20.9l12.9-25.8c14.5-29 ' +
  '31.1-56.8 49.7-83.2c14.4-20.6 25-43.7 30.7-68.2l2.3-11.4c5.2-26 30.5-42.9 ' +
  '56.5-37.7zM32 192l64 0c17.7 0 32 14.3 32 32l0 224c0 17.7-14.3 32-32 32l-64 ' +
  '0c-17.7 0-32-14.3-32-32l0-224c0-17.7 14.3-32 32-32z'

/* FontAwesome solid `magnifying-glass`, which Stash's `ImageCard` draws
   inside `.preview-button`, the control that opens the lightbox. Read off
   the live card rather than off a package: `08_misc_mid.css` strips the
   button's chrome and leaves the glyph as the whole affordance, and the
   element reports `class="svg-inline--fa fa-magnifying-glass fa-icon"`,
   `viewBox="0 0 512 512"`, `fill: rgb(245, 248, 250)` and 30.80 x 30.80 at
   `width: 2.2rem`. This is that element's own `d`. */
const FA_MAGNIFYING_GLASS =
  'M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 ' +
  '45.3s-32.8 12.5-45.3 0L330.7 376C296.3 401.1 253.9 416 208 416 93.1 416 ' +
  '0 322.9 0 208S93.1 0 208 0 416 93.1 416 208zM208 352a144 144 0 1 0 ' +
  '0-288 144 144 0 1 0 0 288z'

/** Built once. Path2D is immutable in use and the same object draws every
    card, so eleven glyphs cost eleven objects for the life of the page. */
export const GLYPHS: Record<IconName, Glyph> = {
  /* refract.js MOBILE_NAV_ICONS.scenes */
  scene: {
    w: 24,
    h: 24,
    stroke: 2,
    parts: [
      { path: circle(12, 12, 10), fill: false },
      { path: p('M10 8l6 4-6 4z'), fill: true },
    ],
  },
  /* MOBILE_NAV_ICONS.images */
  image: {
    w: 24,
    h: 24,
    stroke: 2,
    parts: [
      { path: rrect(3, 3, 18, 18, 2), fill: false },
      { path: circle(9, 9, 1.6), fill: true },
      { path: p('M21 16l-5-5-9 9'), fill: false },
    ],
  },
  /* MOBILE_NAV_ICONS.galleries */
  gallery: {
    w: 24,
    h: 24,
    stroke: 2,
    parts: [
      { path: rrect(3, 7, 14, 14, 2), fill: false },
      { path: rrect(7, 3, 14, 14, 2), fill: false, alpha: 0.55 },
    ],
  },
  /* MOBILE_NAV_ICONS.movies, which is what a group chip takes */
  group: {
    w: 24,
    h: 24,
    stroke: 2,
    parts: [
      { path: circle(8.5, 9, 5), fill: false },
      { path: circle(15.5, 9, 5), fill: false },
      { path: circle(12, 15.5, 5), fill: false },
    ],
  },
  /* MOBILE_NAV_ICONS.performers */
  performer: {
    w: 24,
    h: 24,
    stroke: 2,
    parts: [
      { path: circle(12, 8, 4), fill: false },
      { path: p('M4 21c0-4 4-6 8-6s8 2 8 6'), fill: false },
    ],
  },
  /* MOBILE_NAV_ICONS.tags */
  tag: {
    w: 24,
    h: 24,
    stroke: 2,
    parts: [
      {
        path: p('M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8z'),
        fill: false,
      },
      { path: circle(7.5, 7.5, 1.5), fill: true },
    ],
  },
  /* MOBILE_NAV_ICONS.markers */
  marker: {
    w: 24,
    h: 24,
    stroke: 2,
    parts: [
      { path: p('M12 2C8 2 5 5 5 9c0 5.5 7 13 7 13s7-7.5 7-13c0-4-3-7-7-7z'), fill: false },
      { path: circle(12, 9, 2.5), fill: true },
    ],
  },
  /* MOBILE_NAV_ICONS.studios */
  studio: {
    w: 24,
    h: 24,
    stroke: 2,
    parts: [
      { path: circle(6, 6, 3), fill: false },
      { path: circle(13, 6, 3), fill: false },
      { path: rrect(2.5, 9.5, 15, 9, 1.5), fill: false },
      { path: p('M17.5 12.5L21.5 11L21.5 17L17.5 15.5Z'), fill: false },
    ],
  },
  /* Stash's own, which refract.js does not rewrite */
  o: { w: 36, h: 36, stroke: 0, clip: true, parts: [{ path: p(SWEAT_DROPS), fill: true }] },
  like: { w: 512, h: 512, stroke: 0, parts: [{ path: p(FA_THUMBS_UP), fill: true }] },
  organized: { w: 448, h: 512, stroke: 0, parts: [{ path: p(FA_BOX), fill: true }] },
  magnify: {
    w: 512,
    h: 512,
    stroke: 0,
    parts: [{ path: p(FA_MAGNIFYING_GLASS), fill: true }],
  },
}

/** The glyph's rendered width when its height is `size`, which is how the
    DOM sizes an inline SVG: 1em tall, aspect from the viewBox. */
export function glyphWidth(name: IconName, size: number): number {
  const g = GLYPHS[name]
  return (size * g.w) / g.h
}

/** Draw one glyph with its top-left at (x, y) in a `size`-tall box. */
export function drawGlyph(
  ctx: CanvasRenderingContext2D,
  name: IconName,
  x: number,
  y: number,
  size: number,
  colour: string,
): void {
  const g = GLYPHS[name]
  const k = size / g.h
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  if (g.clip) {
    ctx.beginPath()
    ctx.rect(0, 0, g.w, g.h)
    ctx.clip()
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.lineWidth = g.stroke
  ctx.fillStyle = colour
  ctx.strokeStyle = colour
  for (const part of g.parts) {
    const a = part.alpha ?? 1
    if (a !== 1) {
      ctx.save()
      ctx.globalAlpha = a
    }
    if (part.fill) ctx.fill(part.path)
    else ctx.stroke(part.path)
    if (a !== 1) ctx.restore()
  }
  ctx.restore()
}
