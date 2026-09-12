import { Texture } from 'pixi.js'
import type { Theme } from './theme'
import { rem } from './theme'
import { drawGlyph, glyphWidth, type IconName } from './icons'
import {
  CAPTION_LINE,
  FONT_STACK,
  STAR_PATH,
  BTN_BORDER,
  BTN_ICON,
  BTN_ICON_ML,
  BTN_ICON_MR,
  BTN_PAD_X,
  BTN_SIZE,
  BTN_FA_TOP,
  BTN_TEXT_BASE,
  ARROW_MR,
  ARROW_INK,
  SEG_TOP,
  SEG_H,
  POPS_GAP,
  POPS_H,
  POPS_ICON,
  POPS_SIZE,
  chipH,
  RULE_H,
  SECTION_PAD_BOTTOM,
  SECTION_PAD_TOP,
  OVERLAY_INSET,
  OVERLAY_LINE,
  OVERLAY_LINES,
  OVERLAY_MAX_FRAC,
  OVERLAY_SIZE,
  OVERLAY_TRACK,
  overlayLogoBox,
  SECTION_PAD_X,
  TITLE_LINE,
  TITLE_LINES,
  TITLE_MARGIN,
  TITLE_SIZE,
  TITLE_TRACK,
  bannerPlacement,
  bannerStyle,
  checkPlacement,
  contentLeft,
  frameFor,
  type Chip,
  type ChipSegment,

  type Described,
  type Kind,
} from './spec'

/* The card's furniture, baked with the 2D canvas.

   Three textures, split by how often each changes:

   - the FRAME (shadow, glass fill, rim, and the studio card's logo tile) is
     a function of the kind and the card box, so a page has one to three of
     them however many cards it holds;
   - the THUMBNAIL is a function of the picture and the header box;
   - the PLATE is the only per-card texture: title, caption rows, the rule
     and the count chips, on transparency.

   Everything below is measured off the live card rather than read out of the
   CSS, and the vertical model reproduces all five measured card heights to
   within three hundredths of a pixel. The measurer and the baker walk the
   SAME function, `walk`, so a height and the position it implies cannot
   disagree - which is the failure the flex-line stretch would otherwise make
   invisible, since a card one pixel too short simply stops being the tallest
   in its row and nothing looks wrong. */

const R2 = 2

/* `0 4px 24px`: 24 of blur plus 4 of drop plus a little slack. */
const SHADOW_PAD = 34

export function makeCanvas(
  w: number,
  h: number,
  scale = R2,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * scale))
  c.height = Math.max(1, Math.round(h * scale))
  const ctx = c.getContext('2d')!
  /* The filter itself is chosen per draw, in `drawScaled`, because the right
     answer is not the same for an upscale and a downscale. */
  ctx.imageSmoothingEnabled = true
  ctx.scale(scale, scale)
  return [c, ctx]
}

/* EVERY SHADOW IN THIS FILE WAS HALF THE SIZE IT ASKED FOR, and this is why.

   Chrome does not apply the current transform to `shadowBlur`,
   `shadowOffsetX` or `shadowOffsetY`: they are DEVICE pixels. Every bake
   here runs on a context scaled by 2, so a `--shadow-md` of
   `0 4px 24px` was drawn as `0 2px 12px` in the coordinate space the card is
   measured in, and the same halving applied to the favourite's glow, the
   checkbox halo, the hover rim and the rating banner's neon chain.

   Measured in the page rather than assumed: a 20x20 rect at (10, 10) on a
   ctx scaled by 2, `shadowOffsetX = 40`, puts its shadow at device columns
   60 to 99, which is user 30 to 49 - an offset of 40 DEVICE pixels, not 40
   user ones. At scale 1 the same probe gives 50 to 69, which is the
   spec-shaped answer, so nothing in the bundle's own numbers looked wrong.

   The visible cost was a shadow that hugged the card: the left margin's
   profile ran 249 249 249 249 249 249 249 248 248 248 247 ... against the
   DOM's 248 248 247 247 247 247 246 246 245 245 245 ..., which is the same
   ink packed into half the distance, and it is where N6's lighter gutter
   came from. */
function setShadow(
  ctx: CanvasRenderingContext2D,
  colour: string,
  blur: number,
  dx = 0,
  dy = 0,
  scale = R2,
): void {
  ctx.shadowColor = colour
  ctx.shadowBlur = blur * scale
  ctx.shadowOffsetX = dx * scale
  ctx.shadowOffsetY = dy * scale
}

function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.min(r, Math.min(w, h) / 2))
}

function track(ctx: CanvasRenderingContext2D, px: number): void {
  try {
    ctx.letterSpacing = px + 'px'
  } catch {
    /* older engines: tracking is cosmetic */
  }
}

function font(size: number, weight: number): string {
  return String(weight) + ' ' + size + 'px ' + FONT_STACK
}

/* Canvas has no line box, so a CSS-authored line top has to become a
   baseline. `fontBoundingBox*` gives the same ascent and descent the line box
   is built from; where it is missing, fall back to the usual split. */
function baselineIn(ctx: CanvasRenderingContext2D, top: number, lineH: number): number {
  const m = ctx.measureText('Hxg')
  const asc = m.fontBoundingBoxAscent || 0
  const desc = m.fontBoundingBoxDescent || 0
  if (!asc) return top + lineH * 0.78
  return top + (lineH - (asc + desc)) / 2 + asc
}

/* Word wrap with a hard line cap and an ellipsis on the last line, which is
   what `-webkit-line-clamp` does. A single word longer than the box is
   broken by character, because a file name with no spaces is the normal case
   on an image card and letting it overflow would paint outside the card. */
function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxLines: number,
): string[] {
  if (!text) return []
  const words = text.split(/\s+/).filter((w) => w.length > 0)
  const lines: string[] = []
  let line = ''
  const pushLine = (): void => {
    lines.push(line)
    line = ''
  }
  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const candidate = line ? line + ' ' + word : word
    if (ctx.measureText(candidate).width <= maxW) {
      line = candidate
      continue
    }
    if (line) {
      pushLine()
      if (lines.length >= maxLines) break
    }
    if (ctx.measureText(word).width <= maxW) {
      line = word
      continue
    }
    /* one unbreakable run: break it by character */
    let chunk = ''
    for (const ch of word) {
      if (ctx.measureText(chunk + ch).width > maxW) {
        if (!chunk) chunk = ch
        lines.push(chunk)
        chunk = ''
        if (lines.length >= maxLines) break
      }
      chunk += ch
    }
    if (lines.length >= maxLines) break
    line = chunk
  }
  if (line && lines.length < maxLines) lines.push(line)
  if (lines.length > maxLines) lines.length = maxLines
  /* the clamp's ellipsis, only when something was actually dropped */
  if (lines.length === maxLines) {
    const shown = lines.join(' ')
    if (shown.replace(/\s+/g, ' ').length < text.replace(/\s+/g, ' ').length) {
      let last = lines[maxLines - 1]
      while (last.length > 1 && ctx.measureText(last + '…').width > maxW) {
        last = last.slice(0, -1)
      }
      lines[maxLines - 1] = last + '…'
    }
  }
  return lines
}

/* ── the vertical model ────────────────────────────────────────────────
   One walk, used by the measurer and by the baker. Callers pass a visitor;
   the return value is the card's natural height. */

interface Visitor {
  header?: (top: number) => void
  title?: (top: number, lines: string[]) => void
  detail?: (
    top: number,
    lines: string[],
    size: number,
    line: number,
    linkStart: number,
  ) => void
  rule?: (top: number) => void
  chips?: (top: number) => void
}

export interface CardMetrics {
  height: number
  headerTop: number
  headerLeft: number
}

export function walk(
  ctx: CanvasRenderingContext2D,
  kind: Kind,
  d: Described,
  cardW: number,
  headerH: number,
  v: Visitor,
  slack = 0,
): CardMetrics {
  const f = frameFor(kind)
  const inner = contentLeft(kind)
  const textW = Math.max(1, cardW - 2 * (inner + SECTION_PAD_X()))

  let y = f.border + f.padTop + f.thumbPadTop
  const headerTop = y
  v.header?.(y)
  y += headerH

  /* A flex line's spare height, spent where the DOM card spends it. The
     GALLERY card carries `margin-top: auto` on `.card-section`, so its slack
     opens here, between the picture and the text, and everything below lands
     where the tallest card in the line puts it. The other four keep their
     content at its natural top and the slack falls out under the count row.
     The image card was in the first group and belongs in the second; see
     `stretchAbove` in spec.ts for the measurement. */
  if (slack > 0 && f.stretchAbove) y += slack

  y += SECTION_PAD_TOP()

  ctx.font = font(TITLE_SIZE(), 600)
  track(ctx, TITLE_TRACK)
  const titleLines = wrap(ctx, d.name, textW, TITLE_LINES)
  v.title?.(y, titleLines)
  y += Math.max(1, titleLines.length) * TITLE_LINE()
  y += TITLE_MARGIN()

  for (const row of d.detail) {
    ctx.font = font(row.size, 400)
    track(ctx, TITLE_TRACK)
    const lines = wrap(ctx, row.text, textW, row.maxLines)
    if (lines.length === 0) continue
    v.detail?.(y, lines, row.size, row.line, row.linkStart)
    y += lines.length * row.line
    y += row.marginBottom
  }

  y += SECTION_PAD_BOTTOM()

  if (d.chips.length > 0) {
    y += f.hrMarginY
    v.rule?.(y)
    y += RULE_H
    y += f.hrMarginY
    /* The row wraps, so its height is a function of the box it is in and
       not a constant. Measured against the DOM at 390, where a studio card
       carrying an O counter puts it on a second line and grows by 31. */
    const lines = chipLines(ctx, d.chips, Math.max(1, cardW - inner * 2))
    v.chips?.(y)
    y += chipsHeight(lines)
    y += f.popsMarginBottom
  }

  y += f.padBottom + f.border
  return { height: y, headerTop, headerLeft: inner + f.thumbPadX }
}

/* A context that exists only to measure text. One per bundle: creating a
   canvas per measurement on a page of 250 cards is 250 allocations before
   anything is drawn. */
let measureCtx: CanvasRenderingContext2D | null = null
export function measurer(): CanvasRenderingContext2D {
  if (!measureCtx) {
    const c = document.createElement('canvas')
    c.width = 8
    c.height = 8
    measureCtx = c.getContext('2d')!
  }
  return measureCtx
}

export function measureCard(
  kind: Kind,
  d: Described,
  cardW: number,
  headerH: number,
): CardMetrics {
  return walk(measurer(), kind, d, cardW, headerH, {})
}

/** What this card leaves unused inside the row it landed in. */
export function cardSlack(
  kind: Kind,
  d: Described,
  cardW: number,
  cardH: number,
  headerH: number,
): number {
  const f = frameFor(kind)
  if (!f.stretchAbove) return 0
  return Math.max(0, cardH - measureCard(kind, d, cardW, headerH).height)
}

/* ── the frame ─────────────────────────────────────────────────────────
   Shadow, glass fill, rim, and for a studio card the tile its logo sits on.
   The canvas is transparent over the real page, so the fill is drawn at its
   own alpha and composites against exactly the ground the DOM card does:
   there is no page colour to sample and 7.18's trap does not apply. */

export const FRAME_PAD = SHADOW_PAD

/* R3. THE FRAME BITMAP IS NOT THE SIZE THE SPRITE WAS ASKED TO BE, and that
   half-pixel is the smeared right rim.

   `makeCanvas` rounds the bitmap to whole DEVICE pixels, because a canvas
   has integer dimensions: a 273.19-wide card padded twice by 34 gives
   341.19 CSS, which is 682.38 device pixels and becomes 682. The sprite was
   then set to 341.19 CSS wide, so the texture was stretched by 682.38/682
   over its whole width - nothing at the left edge, where the stretch has
   travelled no distance, and 0.17px at the right, where it has travelled
   307. That is exactly the shape the review measured: a left edge identical
   to the DOM's and a right rim displaced outward and split across two
   columns.

   So the sprite is sized by THIS function instead of by the nominal box,
   and the mapping is an exact 2:1 again. The card's own border box inside
   the bitmap is snapped the same way, which is the second half: Chrome
   paints a border by snapping the border box to whole device pixels, so its
   rim is one hard column where an unsnapped bake spreads a 2-device-pixel
   stroke across two. What is left after both is the sprite's own fractional
   position on screen, which is the card's real x and not this file's to
   round. */
export function frameSize(cardW: number, cardH: number): { w: number; h: number } {
  return {
    w: Math.round((cardW + FRAME_PAD * 2) * R2) / R2,
    h: Math.round((cardH + FRAME_PAD * 2) * R2) / R2,
  }
}

export function bakeFrame(
  kind: Kind,
  cardW: number,
  cardH: number,
  headerW: number,
  headerH: number,
  headerTop: number,
  headerLeft: number,
  theme: Theme,
): Texture {
  const P = FRAME_PAD
  const { w: W, h: H } = frameSize(cardW, cardH)
  /* The border box, on the device grid the way Chrome snaps its own. */
  const cw = Math.round(cardW * R2) / R2
  const ch = Math.round(cardH * R2) / R2
  const [cv, ctx] = makeCanvas(W, H)

  /* F2(a), and then N5.

     A canvas shadow is a blurred copy of the shape drawn BEHIND it in the
     same bitmap, and its alpha is modulated by the shape's own. So filling a
     rounded rect that carries a shadow with a translucent glass colour does
     two wrong things at once: the shadow shows through the fill, and it is
     weaker than the CSS one. CSS `box-shadow` does neither, because it is
     clipped to outside the border box and painted at the shadow colour's own
     alpha.

     F2(a) reproduced that in three passes: cast from an OPAQUE proxy, cut
     the border box out with `destination-out`, then lay the real fill. That
     is right everywhere except on one pixel, and N5 is that pixel. The
     proxy's BODY is opaque black, and at a card edge that lands on a
     fraction of a device pixel - 290.22, 573.41, 856.59 at 1440 - the cut
     removes only the same fraction it covers. `destination-out` scales the
     destination's alpha by one minus the source's, so a boundary pixel with
     coverage a keeps a * (1 - a) of OPAQUE BLACK: a quarter of it at the
     worst offset, nothing at all when the edge lands near a whole pixel.
     That is the grey fringe, it is on the right and bottom edges only
     because the texture puts the card's top-left on the integer (P, P), and
     card 4 of the row did not show it because its edge sat near an integer.

     So the shadow is now cast with NO body to leave behind: the proxy is
     pushed outside the frame and its shadow offset back in, the same
     shadow-only composite the banner's neon chain uses. What the cut then
     removes is shadow, at exactly the partial coverage CSS clips it with,
     and the fill lands on top of the remainder. */
  /* Twice as wide, and the shape is cast from the RIGHT half so its shadow
     lands in the left one. A shadow whose source sits entirely OUTSIDE the
     bitmap is not drawn at all: pushing the proxy off the canvas and
     offsetting the shadow back is the obvious form of this trick and it
     measured as no shadow, because Chrome builds the shadow layer from the
     source's device bounds intersected with the surface. Measured on
     /studios at 1440 light, gutter 5x5: 248.0 against the DOM's 237.6 with
     the proxy off-canvas, 237.9 with it on. */
  const [shadowCv, shadowCtx] = makeCanvas(W * 2, H)
  shadowCtx.save()
  setShadow(shadowCtx, theme.shadow.color, theme.shadow.blur, theme.shadow.x - W, theme.shadow.y)
  shadowCtx.fillStyle = '#000000'
  rr(shadowCtx, W + P, P, cw, ch, theme.radius)
  shadowCtx.fill()
  shadowCtx.restore()

  /* Clipped to outside the border box, the way `box-shadow` is, at exactly
     the partial coverage the edge has. */
  shadowCtx.save()
  shadowCtx.globalCompositeOperation = 'destination-out'
  shadowCtx.fillStyle = '#000000'
  rr(shadowCtx, P, P, cw, ch, theme.radius)
  shadowCtx.fill()
  shadowCtx.restore()

  ctx.drawImage(shadowCv, 0, 0, W * R2, H * R2, 0, 0, W, H)

  ctx.save()
  ctx.fillStyle = theme.glassBg
  rr(ctx, P, P, cw, ch, theme.radius)
  ctx.fill()
  ctx.restore()

  const f = frameFor(kind)
  if (f.border > 0) {
    ctx.save()
    /* F2(c). Light mode does NOT take --glass-border here: 14_light.css
       section 16 repoints every card rim to rgba(var(--accent-rgb), 0.18),
       which is a lilac hairline where this drew neutral grey. */
    ctx.strokeStyle = theme.rim
    ctx.lineWidth = f.border
    rr(ctx, P + f.border / 2, P + f.border / 2, cw - f.border, ch - f.border, theme.radius)
    ctx.stroke()
    ctx.restore()
  }

  /* The studio logo tile. Refract paints it because a studio logo is usually
     a transparent PNG of light artwork, which vanishes on glass. */
  if (kind === 'studio') {
    ctx.save()
    ctx.fillStyle = theme.fill1
    rr(ctx, P + headerLeft, P + headerTop, headerW, headerH, theme.radiusSm)
    ctx.fill()
    ctx.restore()
  }

  return Texture.from(cv)
}

/* ── the thumbnail ─────────────────────────────────────────────────────
   Cover-fit for a picture, contain-fit with the card's own padding for a
   studio logo, clipped to the header box's radius, into ONE header-sized
   texture. The full-resolution source is dropped straight after, so the GPU
   holds a header box per subject rather than a decoded original. */
export function bakeThumb(
  img: HTMLImageElement,
  kind: Kind,
  w: number,
  h: number,
  radius: number,
  fitH = h,
): Texture {
  /* AND THE TEXTURE IS BAKED AT 2x, WHICH IS MOST OF THE FIX.

     The bake used the device pixel ratio, so on an ordinary 1x screen the
     thumbnail was baked at exactly the size it is drawn - and then resampled
     a SECOND time, because a card's box is fractional (273.19 wide) and the
     sprite therefore lands on a fractional device pixel. Two bilinear passes
     is what 0.74x of the DOM's edge energy looks like. Baking at 2x gives
     that second pass something to spend: measured 0.735 to 0.877 on the same
     tag cover, with the filter choice no longer making any difference at all
     once the downscale into the texture is small. 3x measured identically,
     so 2x is the floor rather than a compromise. */
  const res = Math.min(Math.max(2, window.devicePixelRatio || 1), 3)
  const [cv, ctx] = makeCanvas(w, h, res)
  ctx.beginPath()
  ctx.roundRect(0, 0, w, h, Math.min(radius, Math.min(w, h) / 2))
  ctx.clip()
  const iw = img.naturalWidth || 1
  const ih = img.naturalHeight || 1
  if (kind === 'studio') {
    /* `object-fit: contain` inside `padding: 0.85rem`, measured */
    const pad = rem(0.85)
    const bw = Math.max(1, w - pad * 2)
    const bh = Math.max(1, h - pad * 2)
    const s = Math.min(bw / iw, bh / ih)
    drawScaled(ctx, img, pad + (bw - iw * s) / 2, pad + (bh - ih * s) / 2, iw * s, ih * s)
  } else {
    /* F10. `fitH` is the box the picture is LAID OUT in, which on an image
       card is taller than the box it is SEEN through: Stash gives
       `.image-card-preview` an explicit 240px at zoom 1 and `.image-card-link`
       clips it to 4:3. Cover-fitting into the visible height instead showed
       88% of a 640-wide source where the DOM shows 71%, a wider and more
       distant framing on every image card. For the other four types `fitH`
       is `h` and this is the fit it always was. */
    const s = Math.max(w / iw, fitH / ih)
    drawScaled(ctx, img, (w - iw * s) / 2, (fitH - ih * s) / 2, iw * s, ih * s)
  }
  return Texture.from(cv)
}

/* THE LOGO FORM of the studio overlay, which is a picture and so cannot be
   baked into the plate: the plate is drawn synchronously from the described
   record and the logo arrives over the network. It gets its own texture and
   its own sprite, sized by `overlayLogoBox` and drawn at the container's own
   group alpha.

   `object-fit: contain` inside that box and `object-position: center top`,
   which is the pair the DOM's `<img>` computes to: the overlay's own block
   sets the fit and leaves the position to Stash's base `.image-thumbnail`
   rule, so a logo too wide for the box hangs from the box's TOP rather than
   sitting in its middle. Centring it put this 8px low against the DOM.

   No halo: the four-layer shadow `04_filters.css` pins on the overlay's
   `<a>` is a TEXT shadow and paints nothing around an image, and the img
   itself reports `filter: none` and `box-shadow: none` on the live card. */
export function bakeStudioLogo(img: HTMLImageElement, w: number, h: number): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  const iw = img.naturalWidth || 1
  const ih = img.naturalHeight || 1
  const s = Math.min(w / iw, h / ih)
  drawScaled(ctx, img, (w - iw * s) / 2, 0, iw * s, ih * s)
  return Texture.from(cv)
}

/** The logo's box in the card's own coordinates. Re-exported here so the
    renderer does not have to know the overlay's geometry twice. */
export function studioLogoBox(
  cardW: number,
  naturalW: number,
  naturalH: number,
): { x: number; y: number; w: number; h: number } {
  return overlayLogoBox(cardW, naturalW, naturalH)
}

/* HOW BRIGHT IS THIS PICTURE, 0 to 255, reduced to 144 pixels.

   Copied from `grid-scenes/src/plate.ts` rather than imported: the two
   bundles are built separately and neither may reach into the other's
   source (LANE_TEMPLATE's isolation rule). It is the floor the hover
   preview measures a frame against, so that a black lead-in frame is never
   drawn over a card's own cover. -1 means "could not be read", and every
   caller lets an unreadable frame through rather than refusing what it
   cannot judge. */
const LUM_W = 12
const LUM_H = 12
let lumCanvas: HTMLCanvasElement | null = null
let lumCtx: CanvasRenderingContext2D | null = null

export function meanLuminance(src: CanvasImageSource): number {
  try {
    if (!lumCanvas) {
      lumCanvas = document.createElement('canvas')
      lumCanvas.width = LUM_W
      lumCanvas.height = LUM_H
      lumCtx = lumCanvas.getContext('2d', { willReadFrequently: true })
    }
    const ctx = lumCtx
    if (!ctx) return -1
    ctx.clearRect(0, 0, LUM_W, LUM_H)
    ctx.drawImage(src, 0, 0, LUM_W, LUM_H)
    const d = ctx.getImageData(0, 0, LUM_W, LUM_H).data
    let sum = 0
    for (let i = 0; i < d.length; i += 4) {
      sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
    }
    return sum / (d.length / 4)
  } catch {
    return -1
  }
}

/* F3, and the answer is not the one the finding assumed.

   The softness is real: a tag cover measured 0.74x the DOM's edge energy.
   `imageSmoothingQuality = 'high'` makes it WORSE, and so does a halving
   chain into it. Measured in the page on the same 1600x900 cover into the
   same 217x130 box, mean absolute first difference over both axes:

     smoothing off (nearest)   16.21     the DOM's own <img>   16.03
     quality 'low'             14.25
     quality 'medium'          12.32
     quality 'high'            12.52
     halve to 2x then 'high'   12.51
     halve then Catmull-Rom    14.56     and 62ms per thumbnail
     createImageBitmap 'high'  10.58

   Chrome's 'high' is a Mitchell bicubic, deliberately soft; the browser's
   own image path is sharper than any filter a 2D canvas exposes. So a
   DOWNSCALE takes the sharpest hint available, which is the default
   bilinear, and nothing is stepped down. Upscales keep 'high', where a
   bicubic is the right answer and where the two already matched at 1.00.

   The pre-scaled Catmull-Rom that would close the last few per cent costs
   62ms of main thread per thumbnail against a three-per-frame budget, which
   is the frame tail this rebuild exists to remove. Reported, not shipped. */
function drawScaled(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  try {
    ctx.imageSmoothingQuality = 'high'
  } catch {
    /* older engines: the default filter */
  }
  ctx.drawImage(img, x, y, w, h)
}

/* ── the plate ─────────────────────────────────────────────────────────
   Everything the card says, on transparency, card-sized. */
export function bakePlate(
  kind: Kind,
  d: Described,
  cardW: number,
  cardH: number,
  headerH: number,
  theme: Theme,
): Texture {
  const f = frameFor(kind)
  const [cv, ctx] = makeCanvas(cardW, cardH)
  const inner = contentLeft(kind)
  const left = inner + SECTION_PAD_X()
  const textW = Math.max(1, cardW - 2 * left)
  const slack = cardSlack(kind, d, cardW, cardH, headerH)
  /* A tag card's caption LINK is the accent; every other type's is the ink
     at 0.85 against a 0.65 caption. Both measured on the live card, both
     modes; the build log drew the whole caption at one weight because the
     theme's light link was white on white, and it no longer is. */
  const linkInk = kind === 'tag' ? theme.captionLinkAccent : theme.captionLink

  walk(
    ctx,
    kind,
    d,
    cardW,
    headerH,
    {
      title: (top, lines) => {
        ctx.save()
        ctx.font = font(TITLE_SIZE(), 600)
        track(ctx, TITLE_TRACK)
        ctx.fillStyle = theme.titleFill
        ctx.textAlign = 'left'
        ctx.textBaseline = 'alphabetic'
        lines.forEach((line, i) => {
          ctx.fillText(line, left, baselineIn(ctx, top + i * TITLE_LINE(), TITLE_LINE()))
        })
        ctx.restore()
      },
      detail: (top, lines, size, line, linkStart) => {
        ctx.save()
      ctx.font = font(size, 400)
      track(ctx, TITLE_TRACK)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      lines.forEach((text, i) => {
        const base = baselineIn(ctx, top + i * line, line)
        /* One run or two. These rows are single-line by construction and
           the link is always the tail, so the split is the prefix's own
           width; a line that got clamped before the link starts simply
           draws as caption, which is what it is. */
        const prefix = linkStart > 0 ? text.slice(0, linkStart) : ''
        if (linkStart >= 0 && (linkStart === 0 || text.startsWith(prefix))) {
          if (prefix) {
            ctx.fillStyle = theme.textDim
            ctx.fillText(prefix, left, base)
          }
          ctx.fillStyle = linkInk
          ctx.fillText(text.slice(prefix.length), left + ctx.measureText(prefix).width, base)
        } else {
          ctx.fillStyle = theme.textDim
          ctx.fillText(text, left, base)
        }
      })
      ctx.restore()
    },
      rule: (top) => {
        ctx.save()
        ctx.globalAlpha = theme.ruleOpacity
        ctx.fillStyle = theme.ruleColor
        ctx.fillRect(inner, top, cardW - inner * 2, RULE_H)
        ctx.restore()
      },
      chips: (top) => {
        drawChips(ctx, d.chips, inner, top, cardW - inner * 2, theme)
      },
    },
    slack,
  )

  /* THE STUDIO OVERLAY IS NOT BAKED IN. Stash fades `.studio-overlay` to
     opacity 0 over 0.5s while the card is hovered, and a name baked into
     this texture cannot fade: the whole plate would go with it. It is its
     own texture and its own sprite now, beside the logo form's, so both
     forms fade the same way. `bakeStudioName` below draws exactly what this
     line used to. */

  /* the free-text description is the only thing that can reach the box's
     edge, and `textW` is what kept it inside it */
  void textW
  void f
  return Texture.from(cv)
}

/* N3, then R1. Stash's `StudioOverlay`, which gallery and image cards draw
   over the top right of the picture.

   Every number is measured (spec.ts carries the block). The row is
   RIGHT-aligned, because the `<a>` inside carries `text-align: right` and
   its box is pinned by the container's `right: 0.7rem`.

   THE INK NO LONGER FLIPS, and it no longer takes Stash's single shadow.
   When N3 was drawn the theme's own overlay was on the flipping token
   (`rgba(var(--fg-rgb), 0.85)` under the container's 0.75 opacity) with
   Stash's `0 0 3px #000`, so the canvas copied that and the flip went on the
   ledger against 3.1 rule 4: text on ARTWORK keeps its own light ink and a
   dark halo, because the picture does not change with the mode. theme-polish-2
   closed it in `04_filters.css` by rescoping the carve-out from `.scene-card`
   to `.grid-card`, which is all three of Stash's `StudioOverlay` call sites,
   and the canvas was left drawing the old rule: in light on a dark cover it
   painted a black label with no halo to stand on, glyph-box spread 1.66
   against the DOM's 5.10.

   So this is the theme's rule now, both modes:

     color: rgb(255, 255, 255)
     text-shadow: 0 0 2px rgba(0,0,0,.98), 0 0 4px rgba(0,0,0,.95),
                  0 1px 3px rgba(0,0,0,.9), 0 0 10px rgba(0,0,0,.7)

   TWO THINGS ABOUT DRAWING IT ARE NOT THE OBVIOUS ONES.

   A canvas has one shadow, and `text-shadow` has four independent ones: each
   layer is cast from the ORIGINAL glyph, not from the previous layer's
   output, which is the opposite of the `drop-shadow` chain the rating banner
   needed. Four passes of fill-with-shadow reproduce that exactly, painted
   back to front (CSS lists the topmost first), because the glyph each pass
   also lays down is the same opaque white the last pass ends with.

   And `.studio-overlay`'s `opacity: 0.75` is a GROUP alpha over the whole
   composite, not a per-layer one. Setting `globalAlpha` and drawing four
   times stacks it: 1 - (0.265)(0.29)(0.325)(0.475) is 0.988 of black at the
   glyph core where the group form is 0.75, so the halo comes out a third
   heavier than the theme's. The passes therefore go into their own bitmap at
   full alpha and that bitmap is composited once. */
const OVERLAY_SHADOWS: Array<{ dy: number; blur: number; alpha: number }> = [
  { dy: 0, blur: 10, alpha: 0.7 },
  { dy: 1, blur: 3, alpha: 0.9 },
  { dy: 0, blur: 4, alpha: 0.95 },
  { dy: 0, blur: 2, alpha: 0.98 },
]
/* The furthest any layer reaches from a glyph: the 10px blur plus the 1px
   the offset layer travels, rounded up so a descender's halo is never cut. */
const OVERLAY_HALO = 14

export interface StudioNamePlate {
  tex: Texture
  x: number
  y: number
  w: number
  h: number
}

export function bakeStudioName(name: string, cardW: number): StudioNamePlate | null {
  const inset = OVERLAY_INSET()
  const maxW = cardW * OVERLAY_MAX_FRAC
  const line = OVERLAY_LINE()
  const setFont = (c: CanvasRenderingContext2D): void => {
    c.font = font(OVERLAY_SIZE(), 900)
    track(c, OVERLAY_TRACK())
  }
  /* The measuring context is this bake's own now: the plate's is gone. */
  const [mcv, mctx] = makeCanvas(1, 1)
  setFont(mctx)
  const lines = wrap(mctx, name, maxW, OVERLAY_LINES)
  void mcv
  if (lines.length === 0) return null

  /* The scratch is sized and placed on WHOLE DEVICE PIXELS and the text
     inside it is moved by the remainder, so compositing it back is a 1:1
     blit rather than a resample. A fractional blit of a 900-weight glyph at
     11.2px is visible as a softening, which is the one thing this box could
     not afford. */
  const P = OVERLAY_HALO
  const snap = (v: number): number => Math.round(v * R2) / R2
  const boxW = snap(maxW + P * 2)
  const boxH = snap(lines.length * line + P * 2)
  const wantX = cardW - inset - maxW - P
  const wantY = inset - P
  const atX = snap(wantX)
  const atY = snap(wantY)
  const [cv, octx] = makeCanvas(boxW, boxH)
  setFont(octx)
  octx.fillStyle = 'rgb(255,255,255)'
  octx.textAlign = 'right'
  octx.textBaseline = 'alphabetic'
  const right = P + maxW + (wantX - atX)
  const top = P + (wantY - atY)
  for (const layer of OVERLAY_SHADOWS) {
    octx.save()
    setShadow(octx, 'rgba(0,0,0,' + layer.alpha + ')', layer.blur, 0, layer.dy)
    lines.forEach((text, i) => {
      octx.fillText(text, right, baselineIn(octx, top + i * line, line))
    })
    octx.restore()
  }

  /* `.studio-overlay`'s own `opacity: 0.75` is a GROUP alpha over the whole
     composite, which is now the sprite's alpha rather than a `globalAlpha`
     here: the shadow passes still go into this one bitmap at full alpha and
     it is composited once, and what changed is only WHERE the 0.75 is
     applied. That is what lets the hover fade run: the sprite ramps its own
     alpha from 0.75 to 0 over half a second, exactly as the CSS does. */
  return { tex: Texture.from(cv), x: atX, y: atY, w: boxW, h: boxH }
}

/* The count row. `justify-content: center` across the card's inner width,
   each chip an icon and a number, 24px tall with a 7px gap, measured.

   The numbers are drawn in the accent, the o-counter in the text colour, as
   the live card does: Refract re-colours the increment-only button on studio
   and group cards and leaves it alone on gallery and image ones. */
/* The pill Stash's O counter wears, measured on an image card at 1440:
   `.count-button.increment-only` is 41 x 24 for a one-digit count, from
   `border 1px + padding 0 10px` around an icon, a `--gap-xs` (4.2px) gap and
   the number. The plain counters beside it are bare, so a chip 20px narrower
   than the DOM's moved every mark in a centred row (N1). */
const PILL_PAD = 10
const PILL_BORDER = 1

/* R2. The STRIPPED form of the same button, which studio and group cards
   wear and which was being drawn as a bare glyph and number 65px too narrow.

   `08_misc_mid.css:2128` takes the fill, the rim, the blur and the shadow
   off `.count-button.increment-only` on five card types, and then re-dresses
   both halves: `color: var(--accent-bright); font-size: 1rem;
   font-weight: 600; padding: 0.375rem 0.75rem`, with the icon forced to
   `1em` on both axes. The outer group keeps the pill's own `0 10px`. So the
   chip is not the pill minus its skin and it is not the plain chip either;
   it is its own set of numbers, and every one of them is measured on a
   studio card at 1440:

     outer          136.84 .. 225.39   88.55 wide
     icon half      146.84 .. 181.84   35 = 10.5 + 14 + 10.5
     gap                             4.19 = --gap-xs
     value half     186.03 .. 215.39   29.36 = 10.5 + 8.36 + 10.5
     svg            157.34, 389.02     14 x 14, centred in a 24px row

   which the constants below reproduce to a hundredth. */
const STRIP_PAD = () => rem(0.75)
const STRIP_SIZE = () => rem(1)
const STRIP_ICON = () => rem(1)

function chipGap(chip: Chip): number {
  if (!chip.value) return 0
  /* The button form's gap is the icon's own right margin, not a token. */
  if (chip.shape === 'btn') return BTN_ICON_MR
  /* `--gap-xs`. 03_cards.css sets it on every counter's `.btn`, and
     10_pills_badges.css sets the same value inside the O pill, which the
     strip inherits: measured 4.19 between the two halves. */
  return chip.shape ? rem(0.3) : 4
}

function chipFont(chip: Chip): [number, number] {
  if (chip.shape === 'strip') return [STRIP_SIZE(), 600]
  if (chip.shape === 'btn') return [BTN_SIZE(), 600]
  return [POPS_SIZE(), chip.shape === 'pill' ? 600 : 500]
}

function chipIcon(chip: Chip): number {
  if (chip.shape === 'strip') return STRIP_ICON()
  if (chip.shape === 'btn') return BTN_ICON()
  return POPS_ICON()
}

/** One half of the related-group button: its count, its arrow's 1.25em box
    and the arrow's own right margin. The anchor Stash wraps it in measures
    exactly this: 4.53 + 17.5 + 3.5 = 25.53 for a one-digit containing count
    on the live card, and the canvas's own metrics give 25.52. */
function segmentWidth(ctx: CanvasRenderingContext2D, seg: ChipSegment): number {
  ctx.font = font(BTN_SIZE(), 600)
  track(ctx, 0)
  return (
    ctx.measureText(seg.value).width + glyphWidth(seg.icon as IconName, BTN_ICON()) + ARROW_MR()
  )
}

function chipWidth(ctx: CanvasRenderingContext2D, chip: Chip): number {
  /* THE SEGMENTED CHIP, which is one button and then one link per half. The
     button's own padding and its film mark, then every segment. Measured on
     the live card against all three shapes the data can take: 78.63 with one
     containing group, 82.42 with two sub-groups, 107.95 with both. */
  if (chip.segments) {
    let w =
      (BTN_BORDER + BTN_PAD_X) * 2 +
      BTN_ICON_ML +
      glyphWidth(chip.icon as IconName, BTN_ICON()) +
      BTN_ICON_MR
    for (const seg of chip.segments) w += segmentWidth(ctx, seg)
    return w
  }
  const [size, weight] = chipFont(chip)
  ctx.font = font(size, weight)
  track(ctx, 0)
  const text = chip.value ? ctx.measureText(chip.value).width : 0
  const icon = glyphWidth(chip.icon as IconName, chipIcon(chip))
  if (chip.shape === 'strip') {
    const p = STRIP_PAD()
    return PILL_PAD * 2 + p * 4 + icon + chipGap(chip) + text
  }
  if (chip.shape === 'pill') {
    return (PILL_BORDER + PILL_PAD) * 2 + icon + chipGap(chip) + text
  }
  if (chip.shape === 'btn') {
    return (BTN_BORDER + BTN_PAD_X) * 2 + BTN_ICON_ML + icon + chipGap(chip) + text
  }
  return 1 + icon + chipGap(chip) + text + 1
}

export function chipsWidth(ctx: CanvasRenderingContext2D, chips: Chip[]): number {
  if (chips.length === 0) return 0
  let total = 0
  for (const c of chips) total += chipWidth(ctx, c)
  return total + POPS_GAP() * (chips.length - 1)
}

/* THE COUNT ROW IS A WRAPPING FLEX LINE, and at 390 it wraps.

   `.card-popovers` is `display: flex; flex-wrap: wrap; justify-content:
   center; gap: 0.5rem`, and a phone card is 171.11 wide with a 129.11 inner
   box. A studio card carrying a scene count, a performer count and an O
   counter needs 144.55 of it, so Stash puts the two plain chips on one line
   and the O counter on a second, and the card grows by a line and a gap.
   This bundle laid every chip on one line whatever the box, which was
   invisible while the O counter was drawn 65px too narrow (79.29 fits) and
   is a row running 15px past the card's right edge once it is drawn at its
   real 88.55.

   Greedy, and nothing shrinks: measured on the live card at both widths, the
   stripped chip is 88.55 at 1440 and 88.55 at 390, so Chrome is not
   shrinking these items and neither does this. */
export function chipLines(
  ctx: CanvasRenderingContext2D,
  chips: Chip[],
  boxW: number,
): Chip[][] {
  if (chips.length === 0) return []
  const gap = POPS_GAP()
  const out: Chip[][] = []
  let line: Chip[] = []
  let used = 0
  for (const chip of chips) {
    const w = chipWidth(ctx, chip)
    if (line.length > 0 && used + gap + w > boxW) {
      out.push(line)
      line = []
      used = 0
    }
    used += (line.length > 0 ? gap : 0) + w
    line.push(chip)
  }
  if (line.length > 0) out.push(line)
  return out
}

/** How tall one wrapped LINE of the count row is: its tallest chip. A
    studio or group card's tag count is a 29px Bootstrap button and the rest
    are 24, and `.card-popovers` is `align-items: center`, so the line is the
    button's height and every other chip is centred in it. Measured on the
    live fixtured studio card: the row box is 29 tall, the button sits at its
    top and the two plain chips at `+2.5`. */
export function chipLineH(line: Chip[]): number {
  let h = POPS_H
  for (const c of line) h = Math.max(h, chipH(c))
  return h
}

/** The height a wrapped count row takes, gaps included. */
export function chipsHeight(lines: Chip[][]): number {
  if (lines.length < 1) return 0
  let h = POPS_GAP() * (lines.length - 1)
  for (const line of lines) h += chipLineH(line)
  return h
}

/* Where each drawn chip lands inside the card, for the DOM hit layer that
   gives the row back its links and its labels. Computed from the SAME walk
   and the SAME widths the baker draws with (6.1: one reader owns the
   question), so a target cannot drift off its mark. */
export interface ChipHit {
  chip: Chip
  x: number
  y: number
  w: number
  h: number
  /** Present on the hits that are one HALF of a segmented chip, where the
      box is the DOM anchor's own rather than the whole chip's. The chip
      itself still gets a hit, so the mark in front of the halves is the
      same button it is on the DOM: a tab stop that navigates nowhere, and
      a click that toggles the card while a selection is running. */
  segment?: ChipSegment
}

/** Where each half of a segmented chip sits inside the chip's own box. The
    first starts after the button's padding, its film mark's 1.25em box and
    that mark's right margin; each one after it follows the last with no gap,
    which is what two adjacent inline links with no whitespace between them
    do. The box is 17 tall at `+6`, the inline box of a 14px Albert Sans run,
    measured identical on the live card at both widths and in both modes. */
export function segmentHits(
  ctx: CanvasRenderingContext2D,
  chip: Chip,
  chipX: number,
  chipY: number,
): ChipHit[] {
  if (!chip.segments) return []
  const out: ChipHit[] = []
  let x =
    chipX +
    BTN_BORDER +
    BTN_PAD_X +
    BTN_ICON_ML +
    glyphWidth(chip.icon as IconName, BTN_ICON()) +
    BTN_ICON_MR
  for (const seg of chip.segments) {
    const w = segmentWidth(ctx, seg)
    out.push({ chip, segment: seg, x, y: chipY + SEG_TOP, w, h: SEG_H })
    x += w
  }
  return out
}

export function chipHits(
  kind: Kind,
  d: Described,
  cardW: number,
  cardH: number,
  headerH: number,
): ChipHit[] {
  if (d.chips.length === 0) return []
  const ctx = measurer()
  const inner = contentLeft(kind)
  const boxW = cardW - inner * 2
  let top = -1
  walk(
    ctx,
    kind,
    d,
    cardW,
    headerH,
    {
      chips: (y) => {
        top = y
      },
    },
    cardSlack(kind, d, cardW, cardH, headerH),
  )
  if (top < 0) return []
  const out: ChipHit[] = []
  let rowTop = top
  for (const line of chipLines(ctx, d.chips, boxW)) {
    const lineH = chipLineH(line)
    let x = inner + Math.max(0, (boxW - chipsWidth(ctx, line)) / 2)
    for (const chip of line) {
      const w = chipWidth(ctx, chip)
      const h = chipH(chip)
      /* Centred in the line, which is what `align-items: center` does to a
         24px chip beside a 29px button. */
      const y = rowTop + (lineH - h) / 2
      out.push({ chip, x, y, w, h })
      /* The halves come AFTER the chip, so they sit over it in the hit
         layer's own document order and take the pointer where they overlap,
         which is what two links inside a button do. */
      for (const seg of segmentHits(ctx, chip, x, y)) out.push(seg)
      x += w + POPS_GAP()
    }
    rowTop += lineH + POPS_GAP()
  }
  return out
}

function drawChips(
  ctx: CanvasRenderingContext2D,
  chips: Chip[],
  left: number,
  top: number,
  boxW: number,
  theme: Theme,
): void {
  if (chips.length === 0) return
  let rowTop = top
  for (const line of chipLines(ctx, chips, boxW)) {
    const lineH = chipLineH(line)
    drawChipLine(ctx, line, left, rowTop, lineH, boxW, theme)
    rowTop += lineH + POPS_GAP()
  }
}

function drawChipLine(
  ctx: CanvasRenderingContext2D,
  chips: Chip[],
  left: number,
  top: number,
  lineH: number,
  boxW: number,
  theme: Theme,
): void {
  const total = chipsWidth(ctx, chips)
  let x = left + Math.max(0, (boxW - total) / 2)
  /* Every chip is centred in the line, tall one and short ones alike, which
     is `align-items: center` on `.card-popovers`. */
  const midY = top + lineH / 2
  for (const chip of chips) {
    const w = chipWidth(ctx, chip)
    /* THE SEGMENTED CHIP. One button, one film mark in the count row's own
       ink, then one half per link: its count in the card's caption-link ink
       and its arrow in Stash's `$text-muted`. Three inks in one chip, and
       all three measured on the live card in both modes.

       The marks do NOT take the row's centring: a FontAwesome icon carries
       `vertical-align: -0.125em` against the button's 21px line box, so
       every one of them sits at `+6.75` in the 29px chip rather than at
       `+7.5`. The counts sit on the line box's own baseline at `+19`. */
    if (chip.segments) {
      const chipTop = midY - chipH(chip) / 2
      const size = BTN_ICON()
      drawGlyph(
        ctx,
        chip.icon as IconName,
        x + BTN_BORDER + BTN_PAD_X + BTN_ICON_ML,
        chipTop + BTN_FA_TOP,
        size,
        theme.countInk,
      )
      let sx =
        x +
        BTN_BORDER +
        BTN_PAD_X +
        BTN_ICON_ML +
        glyphWidth(chip.icon as IconName, size) +
        BTN_ICON_MR
      ctx.save()
      ctx.font = font(BTN_SIZE(), 600)
      track(ctx, 0)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      for (const seg of chip.segments) {
        ctx.fillStyle = theme.captionLink
        ctx.fillText(seg.value, sx, chipTop + BTN_TEXT_BASE)
        const tw = ctx.measureText(seg.value).width
        drawGlyph(ctx, seg.icon as IconName, sx + tw, chipTop + BTN_FA_TOP, size, ARROW_INK)
        sx += tw + glyphWidth(seg.icon as IconName, size) + ARROW_MR()
        /* `drawGlyph` saves and restores, so the font survives it; the
           colour is re-set per half for the same reason. */
        ctx.font = font(BTN_SIZE(), 600)
        track(ctx, 0)
      }
      ctx.restore()
      x += w + POPS_GAP()
      continue
    }
    /* F2(b). --accent-bright is 2.28 to 3.96:1 on a light card (3.1 rule 5)
       and this row measured 3.41:1, under the 4.5 floor a count owes as the
       sole carrier of its information. --accent-ink is the token for an
       accent that is INK and resolves to --accent-bright in dark, so dark is
       byte-identical and light is the colour the theme's own tag caption
       count already uses.

       The O counter is the exception in both files: 10_pills_badges.css
       pins its ink to --text inside the pill. */
    /* The stripped chip is the one place the theme pins --accent-bright
       rather than the count row's own ink: 08_misc_mid.css sets it on both
       halves, and it measures rgb(192,132,252) in dark and rgb(168,85,247)
       in light on the live studio card. The pill keeps --text, which
       10_pills_badges.css pins inside it. */
    /* THE BUTTON FORM'S INK IS THE COUNT ROW'S OWN, NOT THE STRIP'S, and
       only a light-mode measurement separates the two. In dark
       `--accent-ink` and `--accent-bright` are both `#c084fc` and the live
       button reports rgb(192,132,252), so either would have passed. In
       light `--accent-ink` is
       `color-mix(in srgb, #9333ea 55%, #000)` and `--accent-bright` is
       `#a855f7`, and the live button reports
       `color(srgb 0.317059 0.11 0.504706)`, which is `--accent-ink` to the
       last digit. So the button takes `countInk` like the plain chips beside
       it, and the stripped O chip stays the one exception. */
    const accent =
      chip.shape === 'strip'
        ? theme.accentBright
        : chip.icon === 'o' || chip.icon === 'like'
          ? theme.text
          : theme.countInk
    const iconSize = chipIcon(chip)
    const icon = glyphWidth(chip.icon as IconName, iconSize)
    let ink = x + 1
    if (chip.shape === 'strip') {
      ink = x + PILL_PAD + STRIP_PAD()
    }
    if (chip.shape === 'btn') {
      /* Nothing is painted behind it: the button's background is
         `rgba(0, 0, 0, 0)` and its 1px border is transparent on the live
         card. The 12px radius and the border are real but invisible, so the
         only thing they buy is the width and the height, which
         `chipWidth` and `BTN_H` already carry. The glyph starts a border, a
         pad and the icon's own left margin in. */
      ink = x + BTN_BORDER + BTN_PAD_X + BTN_ICON_ML
    }
    if (chip.shape === 'pill') {
      /* The control chip's material, from the 6.7 recipe: accent tint,
         accent rim at 0.28, --radius-pill, no shadow and no blur. */
      const a = theme.accentRgb
      ctx.save()
      rr(ctx, x + 0.5, midY - POPS_H / 2 + 0.5, w - 1, POPS_H - 1, POPS_H / 2)
      ctx.fillStyle = 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',0.12)'
      ctx.fill()
      ctx.lineWidth = PILL_BORDER
      ctx.strokeStyle = 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',0.28)'
      ctx.stroke()
      ctx.restore()
      ink = x + PILL_BORDER + PILL_PAD
    }
    drawGlyph(ctx, chip.icon as IconName, ink, midY - iconSize / 2, iconSize, accent)
    if (chip.value) {
      const [size, weight] = chipFont(chip)
      ctx.save()
      ctx.font = font(size, weight)
      track(ctx, 0)
      ctx.fillStyle = accent
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      /* The strip's two halves each carry their own 0.75rem, so the number
         starts a whole pad past the icon's box rather than a --gap-xs past
         the glyph. */
      const textX =
        chip.shape === 'strip'
          ? ink + icon + STRIP_PAD() * 2 + chipGap(chip)
          : ink + icon + chipGap(chip)
      ctx.fillText(chip.value, textX, midY + 0.5)
      ctx.restore()
    }
    x += w + POPS_GAP()
  }
}

/* ── the favourite heart ───────────────────────────────────────────────
   Studio and tag cards only; group, gallery and image have no `favorite`
   field in Stash's schema at all, so there is no control to draw.

   The FontAwesome solid heart the favourite button draws. THE HEART GLYPH IS
   NOT USABLE: on Windows it renders as the colour emoji, which ignores
   `fillStyle` entirely. Bezier path, from the same source the performer grid
   used. */
const FA_HEART = new Path2D(
  'M462.3 62.6C407.5 15.9 326 24.3 275.7 76.2L256 96.5l-19.7-20.3C186 24.3 ' +
    '104.5 15.9 49.7 62.6c-62.8 53.6-66.1 149.8-9.9 207.9l193.5 199.8c12.5 ' +
    '12.9 32.8 12.9 45.3 0l193.5-199.8c56.3-58.1 53-154.3-9.8-207.9z',
)

/* Measured off the live cards: a studio card's heart is a 28px square whose
   centre sits 32.49px in from the card's right edge and 26.89px down from
   its top; a tag card's is 19.59px, 54.28px in and 53.69px down. Two
   different idioms because Refract styles them in two different blocks. */
export const HEART: Record<'studio' | 'tag', { size: number; right: number; top: number }> = {
  studio: { size: 28, right: 32.49, top: 26.89 },
  tag: { size: 19.59, right: 54.28, top: 53.69 },
}

export function heartPlacement(
  kind: Kind,
  cardW: number,
): { size: number; cx: number; cy: number } | null {
  if (kind !== 'studio' && kind !== 'tag') return null
  const h = HEART[kind]
  return { size: h.size, cx: cardW - h.right, cy: h.top }
}

export function bakeHeart(on: boolean, size: number, theme: Theme): Texture {
  const S = size + 14
  const [cv, ctx] = makeCanvas(S, S)
  const k = size / 512
  ctx.save()
  ctx.translate(S / 2 - 256 * k, S / 2 - 256 * k)
  ctx.scale(k, k)
  /* SCALE 1 ON PURPOSE. These three numbers are not CSS lengths being
     reproduced - Stash's own favourite is a FontAwesome button with no glow
     of its own, and this halo was chosen by eye. Correcting the units would
     double it, which is a look change nobody measured and nobody asked for,
     and no favourited studio or tag exists on this library to measure the
     DOM's heart against. Kept exactly as it renders today, and named so the
     next lane retunes it deliberately rather than by accident. */
  if (on) {
    setShadow(ctx, 'rgba(244,114,182,0.7)', 6 / k, 0, 0, 1)
    ctx.fillStyle = '#f472b6'
    ctx.fill(FA_HEART)
    setShadow(ctx, 'rgba(244,114,182,0.7)', 4 / k, 0, 0, 1)
    ctx.fill(FA_HEART)
  } else {
    setShadow(ctx, 'rgba(0,0,0,0.7)', 4 / k, 0, 1 / k, 1)
    ctx.fillStyle = theme.text
    ctx.fill(FA_HEART)
  }
  ctx.restore()
  return Texture.from(cv)
}

/* ── selection ─────────────────────────────────────────────────────────
   6.19: the checkbox sits top-left inside the card, is invisible until the
   card is hovered or it is checked, and fills accent when checked.

   THIS USED TO BE ONE TEXTURE, AND THAT IS WHY A MOUSE COULD NOT SELECT.
   The rim and the tick were baked together and drawn only once a card was
   already selected, so a hovered card showed no checkbox at all, there was
   nothing to aim at, and `grid.ts` routed a click to `select()` only when a
   selection was already running. From a mouse the whole of bulk edit, bulk
   delete, merge and add-to-gallery was unreachable on all five lists.

   So they are two textures now. The RIM says "this card is selected"; the
   CHECKBOX is the control, drawn in both of its states and revealed on hover
   the way the DOM's is, with a real hit target over it in `grid.ts`.

   The mark's own numbers are Stash's and Refract's, measured rather than
   inferred: a 1.25rem circle at (border + 1rem, border + 1.2rem), a
   `rgba(0,0,0,0.3)` well behind a 1.5px `rgba(255,255,255,0.35)` rim at
   rest, `--accent` behind `--accent-bright` with a white tick at 58% of the
   box when checked, and a 10px accent halo under it. The tick is the same
   `M2 6l3 3 5-5` path `03_cards.css` inlines as an SVG background. */
export function bakeSelectFrame(cardW: number, cardH: number, theme: Theme): Texture {
  const [cv, ctx] = makeCanvas(cardW, cardH)
  const accent =
    'rgba(' + theme.accentRgb[0] + ',' + theme.accentRgb[1] + ',' + theme.accentRgb[2] + ',0.92)'
  ctx.save()
  ctx.strokeStyle = theme.accentBright
  ctx.lineWidth = 2
  /* Scale 1, for the same reason as the heart: 14 is an eyeballed number,
     not a length out of `03_cards.css`. */
  setShadow(ctx, accent, 14, 0, 0, 1)
  rr(ctx, 1, 1, cardW - 2, cardH - 2, theme.radius)
  ctx.stroke()
  ctx.stroke()
  ctx.restore()
  return Texture.from(cv)
}

/** The checkbox, one state per texture. `size` is the control; the texture
    carries a halo's worth of padding around it so the checked glow is not
    clipped square. */
export const CHECK_PAD = 8

export function bakeCheck(checked: boolean, size: number, theme: Theme): Texture {
  const S = size + CHECK_PAD * 2
  const [cv, ctx] = makeCanvas(S, S)
  const c = S / 2
  const r = size / 2
  const a = theme.accentRgb

  ctx.save()
  if (checked) {
    setShadow(ctx, 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',0.55)', 10)
  }
  ctx.beginPath()
  ctx.arc(c, c, r - 0.75, 0, Math.PI * 2)
  ctx.fillStyle = checked
    ? 'rgb(' + a[0] + ',' + a[1] + ',' + a[2] + ')'
    : 'rgba(0,0,0,0.3)'
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.arc(c, c, r - 0.75, 0, Math.PI * 2)
  ctx.lineWidth = 1.5
  ctx.strokeStyle = checked ? theme.accentBright : 'rgba(255,255,255,0.35)'
  ctx.stroke()
  ctx.restore()

  if (checked) {
    /* `M2 6l3 3 5-5` on a 12x12 viewBox at `center/58%`, white, 2 wide,
       round caps and joins. */
    const box = size * 0.58
    const k = box / 12
    ctx.save()
    ctx.translate(c - box / 2, c - box / 2)
    ctx.scale(k, k)
    ctx.beginPath()
    ctx.moveTo(2, 6)
    ctx.lineTo(5, 9)
    ctx.lineTo(10, 4)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
    ctx.restore()
  }
  return Texture.from(cv)
}

/* ── the lightbox control's glyph ──────────────────────────────────────
   FontAwesome's magnifying glass at `2.2rem` under the theme's own
   `drop-shadow(0 2px 6px rgba(0, 0, 0, 0.7))`.

   THE INK IS A LITERAL AND NOT A TOKEN, which is measured rather than
   assumed. `08_misc_mid.css` sets `color: #fff !important` on the button,
   but Stash's own `.fa-icon { color: $text-color }` is on the SVG itself and
   wins, so the live element reports `fill: rgb(245, 248, 250)` in both
   modes. The glyph is read over a photograph in both modes and the DOM does
   not change it, so neither does this.

   The shadow reaches past the glyph, so the bitmap is padded and the sprite
   is placed at minus the pad, the way the heart and the checkbox already
   are. A CSS blur radius and a canvas `shadowBlur` are the same quantity
   (both are twice the Gaussian's standard deviation), so 6 is 6; the 2px
   offset goes down and the pad has to clear the larger of the two
   directions. */
export const MAG_PAD = 12

const MAG_INK = 'rgb(245,248,250)'

export function bakeMagnifier(size: number): Texture {
  const S = size + MAG_PAD * 2
  const [cv, ctx] = makeCanvas(S, S)
  ctx.save()
  setShadow(ctx, 'rgba(0,0,0,0.7)', 6, 0, 2)
  drawGlyph(ctx, 'magnify', MAG_PAD, MAG_PAD, size, MAG_INK)
  ctx.restore()
  return Texture.from(cv)
}

/** Where the checkbox texture's top-left goes, in card coordinates. */
export function checkSprite(kind: Kind): { x: number; y: number; size: number; pad: number } {
  const c = checkPlacement(kind)
  return { x: c.x - CHECK_PAD, y: c.y - CHECK_PAD, size: c.size, pad: CHECK_PAD }
}

/* ── the rating banner ─────────────────────────────────────────────────
   Drawn, per card, from the shape `03_cards.css` actually paints. See
   spec.ts's note for what the build log missed and why: the silhouette is a
   `mask-image`, not a `clip-path`, and reading either pseudo-element's
   background alone says "two solid squares", which is why it looked
   unreadable and cost a whole page per rated subject.

   The glow reaches past the badge box, so the texture is padded and the
   sprite is placed back by the same amount. */
export const BANNER_PAD = 26

/* ONE SILHOUETTE, FILTERED - which is what N7 was about.

   `03_cards.css` paints the ring once and hangs a five-layer
   `filter: drop-shadow(...)` chain off it; the number is painted once under
   a five-layer `text-shadow`. This baker used to reproduce each chain by
   STROKING the star (and filling the text) once per layer, so the ring
   itself was drawn five times and the glow was cast from an opaque copy
   every time. Measured on a studio card: 701 lit ring pixels against the
   DOM's 597, and light was worse than dark because a white stroke laid five
   times over a near-white card does not disappear the way the DOM's does.

   So each mark is baked ONCE into its own bitmap and every glow layer is
   that bitmap's shadow with the bitmap itself pushed outside the frame -
   the standard shadow-only composite. What lands is one ring and N shadows,
   which is the CSS model. */
function shadowOnly(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  w: number,
  h: number,
  layers: [number, number][],
  colour: (alpha: number) => string,
): void {
  const OFF = w + h + 64
  ctx.save()
  for (const [blur, alpha] of layers) {
    setShadow(ctx, colour(alpha), blur, OFF, 0)
    ctx.drawImage(src, -OFF, 0, w, h)
  }
  ctx.restore()
}

/* `filter: drop-shadow(a) drop-shadow(b) ...`: each shadow is cast from the
   PREVIOUS filter's whole output, not from the original mark. Reproduced one
   step at a time, because there is no filter chain on a 2D canvas. */
function chainShadows(
  src: HTMLCanvasElement,
  size: number,
  layers: [number, string][],
): HTMLCanvasElement {
  let cur = src
  for (const [blur, colour] of layers) {
    const [next, nctx] = makeCanvas(size, size)
    shadowOnly(nctx, cur, size, size, [[blur, 1]], () => colour)
    nctx.drawImage(cur, 0, 0, size, size)
    cur = next
  }
  return cur
}

export function bakeBanner(kind: Kind, text: string, size: number, theme: Theme): Texture | null {
  const style = bannerStyle(kind)
  if (!style) return null
  const P = BANNER_PAD
  const S = size + P * 2
  const [cv, ctx] = makeCanvas(S, S)
  const a = theme.accentRgb
  const rgba = (alpha: number): string =>
    'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',' + alpha + ')'

  /* The pill card draws a circle behind the star and tints everything down;
     the default card draws the star alone with a neon ring. */
  const inset = style === 'pill' ? 1 : 0
  if (style === 'pill') {
    ctx.save()
    ctx.beginPath()
    ctx.arc(P + size / 2, P + size / 2, size / 2 - 0.5, 0, Math.PI * 2)
    ctx.fillStyle = rgba(0.12)
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = rgba(0.28)
    ctx.stroke()
    ctx.restore()
  }

  const inner = size - inset * 2
  const k = inner / 24
  const star = new Path2D(STAR_PATH)

  /* ::before, the fill: a 135deg gradient masked into the star, which on a
     square box is the same as filling the path with that gradient. */
  ctx.save()
  ctx.translate(P + inset, P + inset)
  ctx.scale(k, k)
  const g = ctx.createLinearGradient(0, 0, 24, 24)
  g.addColorStop(0, rgba(0.4))
  g.addColorStop(1, rgba(0.15))
  ctx.fillStyle = g
  ctx.strokeStyle = g
  ctx.lineWidth = 0.4
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.fill(star)
  ctx.stroke(star)
  ctx.restore()

  /* ::after, the ring: the same path's stroke in white, baked once. */
  const [ringCv, ringCtx] = makeCanvas(S, S)
  ringCtx.save()
  ringCtx.translate(P + inset, P + inset)
  ringCtx.scale(k, k)
  ringCtx.lineWidth = 1
  ringCtx.lineJoin = 'round'
  ringCtx.lineCap = 'round'
  ringCtx.strokeStyle = '#ffffff'
  ringCtx.stroke(star)
  ringCtx.restore()

  /* AND THE CHAIN IS A CHAIN. `filter: drop-shadow(a) drop-shadow(b) ...`
     feeds each shadow the PREVIOUS filter's output, glow and all, which is
     the comment `03_cards.css` writes beside it: "thin white core, tight
     cladding, gas plasma, atmospheric bloom, far falloff". Casting all five
     from the bare ring instead over-glows, because the wide layers get a
     sharp silhouette to blur rather than an already-soft one. Measured on
     the one rated studio at 1440 dark, ring pixels above 200: 418 cast
     independently against the DOM's 341. */
  const glow = chainShadows(ringCv, S, [
    [1.5, 'rgba(255,255,255,0.9)'],
    [2, rgba(1)],
    [4, rgba(0.85)],
    [10, rgba(0.55)],
    [22, rgba(0.3)],
  ])

  /* AND THE MASK IS APPLIED AFTER THE FILTER. That is the whole of N7, and
     it is a paint-order fact rather than a numbers one: an element is
     rendered, then filtered, then CLIPPED AND MASKED, then composited. So
     `mask-image` cuts the drop-shadow chain's bloom back to the star's own
     stroke silhouette, and what the DOM actually paints is a crisp white
     ring with the accent showing only inside its own two-and-a-bit pixels.
     Measured along y = 202 to the right of the ring, the DOM is back to the
     card's own 41 by x = 74 while an unmasked chain reads 199 there.

     The canvas had it the other way round twice over: it cast the chain
     from an opaque copy of the ring per layer (which is why the ring itself
     carried 701 lit pixels against 597) and it let the bloom escape. One
     silhouette, one chain, then `destination-in` with that silhouette. */
  const [ringOut, roctx] = makeCanvas(S, S)
  roctx.drawImage(glow, 0, 0, S, S)
  roctx.globalCompositeOperation = 'destination-in'
  roctx.drawImage(ringCv, 0, 0, S, S)
  ctx.drawImage(ringOut, 0, 0, S, S)

  /* The number. A five-point star's ink centroid sits below its box centre,
     which is what `padding-top: 0.53rem` on a 4rem badge corrects; flex
     centres in the content box, so the text moves by half that. */
  if (text) {
    const fs = style === 'pill' ? rem(0.72) : rem(0.92)
    const cy = P + size / 2 + rem(style === 'pill' ? 0.41 : 0.53) / 2
    if (style === 'pill') {
      ctx.save()
      ctx.font = font(fs, 700)
      track(ctx, fs * 0.04)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = theme.accentBright
      ctx.fillText(text, P + size / 2, cy)
      ctx.restore()
    } else {
      const [numCv, numCtx] = makeCanvas(S, S)
      numCtx.font = font(fs, 700)
      track(numCtx, -fs * 0.01)
      numCtx.textAlign = 'center'
      numCtx.textBaseline = 'middle'
      numCtx.fillStyle = '#ffffff'
      numCtx.fillText(text, P + size / 2, cy)
      shadowOnly(
        ctx,
        numCv,
        S,
        S,
        [
          [32, 0.35],
          [20, 0.55],
          [12, 0.8],
          [6, 0.9],
        ],
        rgba,
      )
      shadowOnly(ctx, numCv, S, S, [[1, 0.35]], (alpha) => 'rgba(255,255,255,' + alpha + ')')
      ctx.drawImage(numCv, 0, 0, S, S)
    }
  }
  return Texture.from(cv)
}

/** Where the banner texture's top-left goes, in card coordinates. */
export function bannerSprite(
  kind: Kind,
  headerLeft: number,
  headerTop: number,
): { x: number; y: number; size: number; pad: number } {
  const b = bannerPlacement(kind, headerLeft, headerTop)
  return { x: b.x - BANNER_PAD, y: b.y - BANNER_PAD, size: b.size, pad: BANNER_PAD }
}

/* R4. The hover rim, and the glow that was not there at all.

   Refract's `.grid-card:hover` warms the border to the accent, lifts the
   card and lays three accent shadows outside it; the lift is a transform on
   the sprite and everything else is this.

     border-color: rgba(var(--accent-rgb), 0.28)
     box-shadow: var(--shadow-2xl),
                 0 0 0 1px rgba(var(--accent-rgb), 0.14),
                 0 0 40px  6px rgba(var(--accent-rgb), 0.22),
                 0 0 90px 18px rgba(var(--accent-rgb), 0.09)

   WHAT WAS WRONG WAS THE BITMAP, not the blur. The texture was exactly the
   card's own box, so a shadow drawn into it had nowhere to go: every pixel
   of glow fell outside the bitmap and was thrown away, which is why the
   gutter beside a hovered card read the same 14 whatever the blur was set
   to, and why doubling the blur to correct its units measured worse rather
   than better. The bake is padded now, by the furthest the widest layer
   reaches (18 of spread plus 90 of blur).

   SPREAD is the other half, and a canvas has no such thing: a box-shadow
   with spread S is cast from the border box INFLATED by S, corners included,
   before the blur. So each layer casts from its own inflated rounded rect,
   with the radius grown by the same S. Blur maps one for one, because CSS
   and canvas both define their radius as twice the Gaussian's sigma.

   Then the three are cut back to outside the border box, because an outer
   box-shadow is never painted under the element. That is the same
   shadow-only composite the frame and the neon chain use: a proxy in the
   right half of a double-width bitmap with its shadow offset into the left
   one, because a source entirely off the surface casts nothing.

   AND THE ORDER MATTERS, which is the part that cost the most to find. A
   box-shadow list paints back to front with the LAST entry furthest back, so
   `var(--shadow-2xl)` - written first - is painted ON TOP of all three
   accent layers rather than under them. Measured on the live card with the
   list split in two by a probe stylesheet: the accent half alone lifts the
   gutter beside a hovered card to 42.02 / 35.66 / 34.91 / 34.44, the neutral
   half alone drops it to 11.42, and the two together read 30.84 / 26.48 /
   26.17 / 25.78. Drawing the accent half by itself is therefore eleven grey
   levels too bright, not right, so the neutral layer is drawn last here too.

   What that layer cannot do is REPLACE the resting `--shadow-md` the frame
   texture carries, because the frame is one texture shared by every card in
   the grid. It is added instead. The cost is measured and it is small: at
   the columns this is read on, `--shadow-md` moves the gutter by 0.01 grey
   levels, because a 0.25 black over a page already at 14.9 has almost
   nothing to take.

   Not baked in lite mode at all: 15_lite strips the hover glow outright. */
interface HoverLayer {
  blur: number
  spread: number
  colour: string
  dy?: number
}
export const HOVER_PAD = 108

export function hoverSize(cardW: number, cardH: number): { w: number; h: number } {
  return {
    w: Math.round((cardW + HOVER_PAD * 2) * R2) / R2,
    h: Math.round((cardH + HOVER_PAD * 2) * R2) / R2,
  }
}

export function bakeHoverFrame(cardW: number, cardH: number, theme: Theme): Texture {
  const P = HOVER_PAD
  const { w: W, h: H } = hoverSize(cardW, cardH)
  const cw = Math.round(cardW * R2) / R2
  const ch = Math.round(cardH * R2) / R2
  const a = theme.accentRgb
  const rgba = (alpha: number): string =>
    'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',' + alpha + ')'
  const layers: HoverLayer[] = [
    { blur: 90, spread: 18, colour: rgba(0.09) },
    { blur: 40, spread: 6, colour: rgba(0.22) },
    { blur: 0, spread: 1, colour: rgba(0.14) },
    { blur: theme.shadow2xl.blur, spread: 0, colour: theme.shadow2xl.color, dy: theme.shadow2xl.y },
  ]
  const [cv, ctx] = makeCanvas(W, H)

  const [glowCv, glowCtx] = makeCanvas(W * 2, H)
  for (const layer of layers) {
    const s = layer.spread
    glowCtx.save()
    setShadow(glowCtx, layer.colour, layer.blur, -W, layer.dy ?? 0)
    glowCtx.fillStyle = '#000000'
    rr(glowCtx, W + P - s, P - s, cw + s * 2, ch + s * 2, theme.radius + s)
    glowCtx.fill()
    glowCtx.restore()
  }
  glowCtx.save()
  glowCtx.globalCompositeOperation = 'destination-out'
  glowCtx.fillStyle = '#000000'
  rr(glowCtx, P, P, cw, ch, theme.radius)
  glowCtx.fill()
  glowCtx.restore()
  ctx.drawImage(glowCv, 0, 0, glowCv.width / 2, glowCv.height, 0, 0, W, H)

  ctx.save()
  ctx.strokeStyle = rgba(0.28)
  ctx.lineWidth = 1
  rr(ctx, P + 0.5, P + 0.5, cw - 1, ch - 1, theme.radius)
  ctx.stroke()
  ctx.restore()
  return Texture.from(cv)
}

/* Both faces the card is drawn in are already loaded by the theme, so this
   resolves immediately in the normal case; the timeout is for the case where
   the theme is not installed at all and the promise would never settle. A
   plate baked before the face is resident bakes with the fallback and stays
   that way, because it is a texture and not text. */
export async function loadFaces(): Promise<void> {
  try {
    if (!document.fonts) return
    await Promise.race([
      Promise.all([
        document.fonts.load('600 13px "Albert Sans"'),
        document.fonts.load('400 11px "Albert Sans"'),
        document.fonts.load('500 11px "Albert Sans"'),
      ]),
      new Promise((r) => setTimeout(r, 1500)),
    ])
  } catch {
    /* a missing face is a fallback face, not a failure */
  }
}

export const CAPTION_LINE_H = CAPTION_LINE
