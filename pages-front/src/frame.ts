import { Texture } from 'pixi.js'
import { rgba, type RGB, type Tier } from '../../grid/src/tiers'

/* The card's fixed furniture: the base fill, the rim, the drop shadow and the
   tier ribbon. One bake per card size and tier, shared by every card in the
   row.

   THE CAROUSEL'S TIER TREATMENT IS NOT THE GRID'S, and this is the reason
   this file exists rather than importing the grid's. `03_cards.css` takes the
   outer glow halo OFF slick cards deliberately (the HLSL shader recompile
   spam commit 847600c fixed) and replaces it with a 1px tier border plus a
   1px inset bright rim:

     clip-path: inset(0 round var(--radius));
     border-color: rgba(var(--tier-color), 0.75);
     box-shadow: inset 0 0 0 1px rgba(var(--tier-color-bright), 0.35),
                 var(--shadow-md);

   Measured on the live home page against a diamond card: border-color
   rgba(165,223,219,0.75), box-shadow rgba(224,247,244,0.35) 0 0 0 1px inset
   plus rgba(0,0,0,0.25) 0 4px 24px. So a home-page tier card carries no glow
   and no inner bleed at all, which also means the row bakes SIX small rim
   textures instead of six 513x649 glow ones.

   The ribbon does survive on the carousel: measured 154px wide, `top: 19.6px;
   right: -42px`, rotated 45 degrees, 4.2px vertical padding, the tier gradient
   with its 12px and 28px glows. Those are 11rem, 1.4rem, -3rem and 0.3rem at
   Refract's 14px root, which is the same geometry the grid's overlay bakes. */

const R2 = 2
export const RADIUS = 16
/* --shadow-md: 0 4px 24px rgba(0,0,0,0.25). The pad has to clear the blur
   plus the offset or the shadow is cut off square at the texture edge. */
export const SHADOW_PAD = 32

function makeCanvas(
  w: number,
  h: number,
  scale = R2,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * scale))
  c.height = Math.max(1, Math.round(h * scale))
  const ctx = c.getContext('2d')!
  ctx.scale(scale, scale)
  return [c, ctx]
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
  ctx.roundRect(x, y, w, h, r)
}

/* The card's own fill under the picture: `rgba(255,255,255,0.06)` over the
   page, which on the home page's dark field composites to the same near-black
   the grid bakes. It shows while the cover loads and wherever the picture
   does not reach. */
export function bakeBase(w: number, h: number): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.fillStyle = 'rgba(18,19,24,0.94)'
  ctx.fill()
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.fillStyle = 'rgba(255,255,255,0.06)'
  ctx.fill()
  return Texture.from(cv)
}

/* One shadow for every card in the row, drawn under the stack. The DOM card
   has `box-shadow: var(--shadow-md)`; on the home page's dark ground it is
   barely visible, but leaving it out is the kind of small subtraction that
   adds up to "the canvas cards look flatter". */
export function bakeShadow(w: number, h: number): Texture {
  const P = SHADOW_PAD
  const [cv, ctx] = makeCanvas(w + P * 2, h + P * 2, 1)
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.25)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 4
  ctx.fillStyle = 'rgba(0,0,0,1)'
  rr(ctx, P, P, w, h, RADIUS)
  ctx.fill()
  ctx.restore()
  /* Punch the card's own footprint back out, so the shadow is only ever the
     part that escapes the card and never darkens the picture. */
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  rr(ctx, P, P, w, h, RADIUS)
  ctx.fillStyle = '#000'
  ctx.fill()
  ctx.restore()
  return Texture.from(cv)
}

/* The untiered rim: `1px solid rgba(255,255,255,0.12)`. */
export function bakePlainFrame(w: number, h: number): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  rr(ctx, 0.5, 0.5, w - 1, h - 1, RADIUS)
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1
  ctx.stroke()
  return Texture.from(cv)
}

/* ── hover ──────────────────────────────────────────────────────────────
   WHAT A HOVERED CAROUSEL CARD ACTUALLY DOES, measured on the deployed
   theme with a real pointer (CDP Input.dispatchMouseEvent) rather than read
   off one stylesheet, because three rules disagree and the winner is not the
   one 6.1 describes.

   6.1 says hover lifts 2px, warms the rim and tilts. On a SLICK card two of
   those three are deliberately switched off: `03_cards.css`'s flat-hover
   block sets `transform: none !important; box-shadow: var(--shadow-md)
   !important` on `.slick-slider .card:hover`, and refract.js skips the JS
   tilt for slider cards, both for the measured perf reason its own comment
   gives (per-mousemove tilt plus a re-rastered halo took Chrome to about
   2fps on this page). Measured on the hovered DOM card: `transform: none`,
   `box-shadow: rgba(0,0,0,0.25) 0 4px 24px`, unchanged from rest.

   What DOES change is the rim, and only the rim:

     untiered   rgba(255,255,255,0.12) -> rgba(var(--accent-rgb), 0.28)
                measured 168,85,247 at 0.28 on the live card
     bronze     rgba(tier,0.75) -> rgba(tier-bright, 0.85), inset rgba(tier,0.35)
     silver                     -> rgba(tier-bright, 0.95), inset rgba(tier,0.40)
     gold                       -> rgba(tier-bright, 1),    inset rgba(bright,0.50)
                measured rgb(255,215,120) on a hovered gold card
     diamond                    -> var(--accent-bright), opaque, inset rgba(tier,0.55)
                the accent, not the tier: that is what the rule says
     legendary  rim unchanged,  inset rgba(255,255,255,0.22)
     perfect    rim unchanged,  inset rgba(255,255,255,0.50)

   The tier hover rules ALSO replace the box-shadow with a large outer glow
   stack (`0 0 36px` through `0 0 220px` in the tier colour). That is not
   drawn here: the carousel bakes no glow textures at all by design, and this
   is recorded as a gap rather than half-built. The rim is the part that
   tells a user the card is a target. */
function hoverRim(tier: Tier | null, accent: RGB, accentBright: RGB): string | null {
  if (!tier) return rgba(accent, 0.28)
  switch (tier.name) {
    case 'bronze':
      return rgba(tier.bright, 0.85)
    case 'silver':
      return rgba(tier.bright, 0.95)
    case 'gold':
      return rgba(tier.bright, 1)
    case 'diamond':
      return rgba(accentBright, 1)
    default:
      /* legendary and perfect set no border-color on hover, so the tier rim
         stands */
      return null
  }
}

function hoverInset(tier: Tier): string {
  switch (tier.name) {
    case 'bronze':
      return rgba(tier.color, 0.35)
    case 'silver':
      return rgba(tier.color, 0.4)
    case 'gold':
      return rgba(tier.bright, 0.5)
    case 'diamond':
      return rgba(tier.color, 0.55)
    case 'legendary':
      return 'rgba(255,255,255,0.22)'
    default:
      return 'rgba(255,255,255,0.5)'
  }
}

/* The untiered rim, warmed. */
export function bakeHoverFrame(w: number, h: number, accent: RGB): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  rr(ctx, 0.5, 0.5, w - 1, h - 1, RADIUS)
  ctx.strokeStyle = rgba(accent, 0.28)
  ctx.lineWidth = 1
  ctx.stroke()
  return Texture.from(cv)
}

function tierRims(
  ctx: CanvasRenderingContext2D,
  tier: Tier,
  w: number,
  h: number,
  hover: boolean,
  accentBright: RGB,
): void {
  /* border-color: rgba(tier-color, 0.75) on the card's own 1px border */
  rr(ctx, 0.5, 0.5, w - 1, h - 1, RADIUS)
  const warm = hover ? hoverRim(tier, tier.color, accentBright) : null
  ctx.strokeStyle = warm ?? rgba(tier.color, 0.75)
  ctx.lineWidth = 1
  ctx.stroke()
  /* inset 0 0 0 1px rgba(tier-color-bright, 0.35): a spreadless inset shadow
     is a 1px rule just inside the padding box. */
  rr(ctx, 1.5, 1.5, w - 3, h - 3, RADIUS - 1)
  ctx.strokeStyle = hover ? hoverInset(tier) : rgba(tier.bright, 0.35)
  ctx.lineWidth = 1
  ctx.stroke()
}

/* The rim alone, for a tiered card with the ribbon switched off in the
   customiser. */
export function bakeTierFrame(
  tier: Tier,
  w: number,
  h: number,
  accentBright: RGB = [255, 255, 255],
  hover = false,
): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  tierRims(ctx, tier, w, h, hover, accentBright)
  return Texture.from(cv)
}

/* The rim plus the diagonal tier ribbon, clipped by the card's rounded rect
   into the cut-corner sash the way `overflow: hidden` clips the DOM one. */
export function bakeTierOverlay(
  tier: Tier,
  w: number,
  h: number,
  accentBright: RGB = [255, 255, 255],
  hover = false,
): Texture {
  const [cv, ctx] = makeCanvas(w, h)

  ctx.save()
  rr(ctx, 0, 0, w, h, RADIUS)
  ctx.clip()

  const REM = 14
  const barW = 11 * REM
  const labelSize = 0.72 * REM
  const barH = 0.3 * REM * 2 + labelSize + 2
  const centreX = w + 3 * REM - barW / 2
  const cy = 1.4 * REM + barH / 2
  ctx.translate(centreX, cy)
  ctx.rotate(Math.PI / 4)

  const grad = ctx.createLinearGradient(-barW / 2, 0, barW / 2, 0)
  grad.addColorStop(0, rgba(tier.color, 0))
  grad.addColorStop(0.14, rgba(tier.color, 0.75))
  grad.addColorStop(0.5, rgba(tier.color, 0.95))
  grad.addColorStop(0.86, rgba(tier.color, 0.75))
  grad.addColorStop(1, rgba(tier.color, 0))
  ctx.shadowColor = rgba(tier.color, 0.85)
  ctx.shadowBlur = 12
  ctx.fillStyle = grad
  ctx.fillRect(-barW / 2, -barH / 2, barW, barH)
  ctx.shadowBlur = 0

  ctx.fillStyle = rgba(tier.bright, 0.85)
  ctx.fillRect(-barW / 2 + barW * 0.14, -barH / 2, barW * 0.72, 1)
  ctx.fillRect(-barW / 2 + barW * 0.14, barH / 2 - 1, barW * 0.72, 1)

  ctx.font = '900 ' + labelSize + 'px "Albert Sans", system-ui, sans-serif'
  try {
    ctx.letterSpacing = labelSize * 0.18 + 'px'
  } catch {
    /* cosmetic */
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const tg = ctx.createLinearGradient(-barW / 4, -barH / 2, barW / 4, barH / 2)
  tg.addColorStop(0, rgba(tier.bright, 1))
  tg.addColorStop(0.5, 'rgba(255,255,255,0.95)')
  tg.addColorStop(1, rgba(tier.bright, 1))
  ctx.shadowColor = 'rgba(0,0,0,0.9)'
  ctx.shadowBlur = 2
  ctx.shadowOffsetY = 1
  ctx.fillStyle = tg
  ctx.fillText(tier.label, 0, 0.5)
  ctx.restore()

  tierRims(ctx, tier, w, h, hover, accentBright)
  return Texture.from(cv)
}

/* 6.19 selection state, ported from the grid: on a canvas the accent rim IS
   the state, because the control is the DOM hit rect and a canvas checkbox
   would be a picture of a control. */
export function bakeSelectFrame(w: number, h: number, accent: RGB, bright: RGB): Texture {
  const [cv, ctx] = makeCanvas(w, h)
  ctx.save()
  ctx.strokeStyle = rgba(bright, 0.95)
  ctx.lineWidth = 3
  ctx.shadowColor = rgba(accent, 0.9)
  ctx.shadowBlur = 18
  rr(ctx, 1.5, 1.5, w - 3, h - 3, RADIUS)
  ctx.stroke()
  ctx.stroke()
  ctx.restore()
  return Texture.from(cv)
}

/* A performer avatar on a scene card: a 26px circle with Stash's own
   `rgba(255,255,255,0.1)` well behind it, so a performer with no picture is
   a circle rather than a hole. */
export function bakeAvatar(img: HTMLImageElement | null, size: number): Texture {
  const [cv, ctx] = makeCanvas(size, size)
  ctx.save()
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = 'rgba(255,255,255,0.1)'
  ctx.fillRect(0, 0, size, size)
  if (img && img.naturalWidth) {
    const iw = img.naturalWidth
    const ih = img.naturalHeight || 1
    const s = Math.max(size / iw, size / ih)
    ctx.drawImage(img, (size - iw * s) / 2, (size - ih * s) * 0.2, iw * s, ih * s)
  }
  ctx.restore()
  return Texture.from(cv)
}

/* A STUDIO LOGO, HANDED TO PIXI AS A CANVAS RATHER THAN AS AN `Image`.

   `Texture.from(img)` on an `HTMLImageElement` makes an `ImageSource`, and
   Pixi 8's `ImageSource` does not upload an image element at all: it makes a
   canvas of the element's own size, draws the image into it, swaps the
   resource and prints `ImageSource: Image element passed, converting to
   canvas. Use CanvasSource instead.` once per texture. On a three-row home
   page that is eight lines around the four the page writes about itself, and
   fifteen on an eleven-row one; over a six-visit session, forty-eight. It is
   a message addressed to this file, so this file answers it.

   The canvas is the image's own natural size at scale 1, which is exactly
   what Pixi was building, so the uploaded pixels are unchanged and only the
   warning goes. `Texture.from` then picks `CanvasSource`, which is the class
   the message asks for. */
export function bakeLogo(img: HTMLImageElement): Texture {
  const w = Math.max(1, img.naturalWidth || img.width || 1)
  const h = Math.max(1, img.naturalHeight || img.height || 1)
  const [cv, ctx] = makeCanvas(w, h, 1)
  ctx.drawImage(img, 0, 0, w, h)
  return Texture.from(cv)
}

/* THE HOVER FACE OF A PERFORMER AVATAR on a scene card, and of the studio
   logo beside it. Both are sub-links inside the card, and both had no hover
   state at all: a pointer on either changed zero of the card's 61,440 pixels,
   where the theme's own card changes 2,677 of them because its studio overlay
   sits inside the card link. 6.5's rule is that a control looks like one.

   The vocabulary is the theme's own, not a new one. `08_misc_mid.css` gives
   `.stash-performer-link:hover .stash-performer-avatar` `border-color:
   var(--accent)` and `box-shadow: 0 0 16px rgba(var(--accent-rgb), 0.45)`, so
   this is that ring and that halo. Baked once per row and drawn as a sprite
   over the avatar, which is how everything else static in this renderer is
   drawn: `shadowBlur` reproduces a CSS halo far better than concentric
   strokes do, and the picture underneath is not touched.

   The studio logo has no ring to warm. Stash draws it at `opacity: 0.75`
   (`.studio-overlay`), so its hover state is the opacity, which is the
   smallest true statement available: the logo brightens. */
export const AVATAR_RING_PAD = 8

export function bakeAvatarRing(size: number, accent: RGB): Texture {
  const box = size + AVATAR_RING_PAD * 2
  const [cv, ctx] = makeCanvas(box, box)
  const c = box / 2
  ctx.save()
  ctx.strokeStyle = rgba(accent, 1)
  ctx.lineWidth = 1.5
  ctx.shadowColor = rgba(accent, 0.45)
  ctx.shadowBlur = 16
  ctx.beginPath()
  ctx.arc(c, c, size / 2 - 0.75, 0, Math.PI * 2)
  /* Twice, the way every other halo in this file is drawn: one pass lays the
     shadow down and the second lays the line on top of it, so the ring itself
     is not softened by its own glow. */
  ctx.stroke()
  ctx.stroke()
  ctx.restore()
  return Texture.from(cv)
}
