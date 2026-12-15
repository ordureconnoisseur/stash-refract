import {
  Container,
  Graphics,
  PerspectiveMesh,
  RenderTexture,
  Sprite,
  Texture,
  type Renderer,
} from 'pixi.js'

/* ── The card's 3D tilt under the pointer, and the glare that sweeps with it
      ────────────────────────────────────────────────────────────────────

   THE ONE ENTRY POINT IS `createCardTilt`. It is written for any canvas grid
   that draws Refract cards, not for the performer grid alone, so nothing in
   here knows what a performer is:

     const tilt = createCardTilt({
       renderer: app.renderer,   // the Pixi renderer that draws the grid
       canvas: app.canvas,       // its canvas element, for client coordinates
       world: world,             // the container the card containers sit in
       cardW, cardH,             // one card's drawn size in CSS pixels
       pad: GLOW_PAD,            // how far a card's halo reaches outside it
       radius: RADIUS,           // the card's corner radius, for the glare
       glare: true,              // false for a card the theme sweeps nothing across
       lite, reducedMotion,      // the two modes the theme turns the tilt off in
     })

     tilt.claim(cardContainer)                  // the pointer entered the card
     tilt.setBase(cardContainer, cx, cy, scale) // where the card rests, per frame
     tilt.frame(performance.now())              // once per frame, from the grid loop
     tilt.release(cardContainer)                // the pointer left; the reset runs itself
     tilt.forget(cardContainer)                 // the card is being destroyed
     tilt.resize(cardW, cardH)                  // the card size changed
     tilt.destroy()

   `tilt.enabled` is false in lite mode and under reduced motion, and every
   other call is then a no-op, so a caller needs no mode branch of its own.
   `tilt.holds(card)` says whether a given card is the one being drawn tilted,
   which is what a caller's own transform code needs to know: WHILE THE TILT
   HOLDS A CARD IT OWNS THAT CARD'S SCALE. The tilt's own projection carries
   the 1.04 hover scale, so the caller must not also apply it; it passes the
   resting centre and the float scale through `setBase` and nothing else.

   HOW IT MATCHES THE THEME. refract.js's `cardTiltBind` writes, on every
   pointer move over a card,

     transform: perspective(800px) rotateX(Ydeg) rotateY(Xdeg) scale3d(1.04,1.04,1.04)

   with `X = (0.5 - x) * 12` and `Y = (y - 0.5) * 12`, where x and y are the
   pointer's position inside the card's CURRENT bounding rect, clamped to 0..1.
   That is a plane through a perspective projection, which is a homography, so
   the drawn card is a Pixi `PerspectiveMesh` whose four corners are the
   projected corners of the card's own box and whose texture is the card
   rendered once per frame into a `RenderTexture`. Projecting the four corners
   of the PADDED box rather than the card's box gives the same homography and
   carries the halo with it, exactly as a transformed `box-shadow` follows its
   element.

   The glare is the theme's `.stash-tilt-glare` overlay: a square twice the
   card's width, pinned by its centre to the card's left edge at half its
   height, rotated to `atan2(x - 0.5, y - 0.5)`, carrying a white gradient
   from nothing to 0.14 alpha, the whole layer at `((x + y) / 2) * 0.18`, and
   clipped to the card's rounded rectangle. It is drawn INTO the render
   texture, so it tilts with the card the way the DOM's does.

   ITS BOX IS THE CARD'S PADDING BOX, NOT THE CARD. `.stash-tilt-glare` is
   `position: absolute; inset: 0` inside the card, so it lines up with the
   INSIDE of the card's 1px border, and `width: 200%` on the layer inside it
   is therefore twice that and not twice the card. Measured on the live card:
   the square is 501.31 across on a 252.66 card, which is 2 x (252.66 - 2).
   `border` below is that border, and dropping it made the sheen 4px too
   wide and pinned a pixel to the left of where the theme pins it.

   SOME CARDS GET NO GLARE, AND THAT IS THE THEME'S OWN CHOICE. `cardTiltBind`
   builds the overlay only `if (!card.classList.contains("image-card"))`,
   because the sheen painted over Stash's native lightbox-trigger icon and hid
   it: `/images` carries 40 tilted cards and zero `.stash-tilt-glare` nodes
   where `/galleries` carries one per card. `glare: false` is how a caller says
   that plainly. It bakes no ramp, builds no sprite and no clip, adds nothing
   to the card, and `readout().glare` then reads zero throughout. The entity
   grids reached the same end before this option existed, by passing
   `border: cardW / 2` so that the glare's square comes out zero wide and its
   clip empty; that still works exactly as it did, so a caller can move to the
   option whenever it suits.

   RESIZE REBUILDS, IT DOES NOT PATCH. A new card size destroys the mesh, the
   render texture, the glare sprite, its gradient ramp and its clip mask, and
   the next claim builds all five at the new size. It has to: `build` used to
   ADD a second sprite and a second mask to the same layer, and Pixi hides a
   mask by clearing `includeInBuild` on it, so assigning the new mask put that
   flag back on the old one and the discarded clip, a card-sized white rounded
   rectangle, started drawing itself. What that looked like was a SOLID WHITE
   CARD under the pointer after a zoom change: on `/performers` the hovered
   card read 252.744 mean grey against its own resting 62.510, with 99.05% of
   it at or above 240. It leaked a gradient texture per zoom change besides.
   `stats().glareParts` is how many children the glare layer holds, which is
   2 with a glare, 0 without one, and never anything else.

   ONE CARD AT A TIME, deliberately. There is one render texture and one mesh
   for the whole grid, so the per-frame cost of the tilt is one card's worth
   of drawing however large the grid is, and it is zero when no card is
   hovered: `frame` returns on its first line. The DOM eases a leaving card
   back over 400ms while a new one eases in; here a new claim ends the old
   card's reset at once, which is the price of the single-card budget.

   TWO MODES TURN IT OFF, both the way the theme does. `cardTiltBind` returns
   before it binds anything when `body.refract-lite` is set, and
   `initCardTilts` returns before it binds anything when
   `(prefers-reduced-motion: reduce)` matches, so in either mode the DOM card
   has no tilt AND no glare node at all. `enabled` is false in both. */

/* refract.js's own constants, name for name. */
const TILT_MAX = 12
const TILT_SCALE = 1.04
const TILT_PERSPECTIVE = 800
const TILT_RESET_MS = 400
const TILT_MAX_GLARE = 0.18
/* `card.style.transition` is dropped to `none` 220ms after the pointer
   enters, so the eased retarget applies to the opening of a hover only. */
const TILT_ENTER_MS = 220
/* `transition: opacity var(--dur-enter) ease` on .stash-tilt-glare-inner,
   and --dur-enter is 0.22s in 01_tokens.css. The glare keeps its transition
   for as long as the card is hovered; only the card's own is cancelled. */
const GLARE_MS = 220
/* The stop the gradient reaches at the square's top edge. */
const GLARE_ALPHA = 0.14
/* How finely the mesh is subdivided. The corner positions are exact at any
   count, but a mesh interpolates its texture affinely inside each cell, and
   the projection is not affine: at 20 the worst cell is under a third of a
   pixel out on a 253 by 378 card at the full 12 degrees. */
const MESH_VERTS = 20
/* How close together a leave and a re-entry have to be to count as the hit
   layer's own artefact rather than the pointer leaving the card. One frame. */
const FLICKER_MS = 34

/* CSS `cubic-bezier(.03,.98,.52,.99)`, refract.js's TILT_EASING, and plain
   `ease`, which is what the glare's opacity transition uses. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = (t: number): number =>
    3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t
  const cy = (t: number): number =>
    3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t
  return (x: number): number => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let lo = 0
    let hi = 1
    let t = x
    for (let i = 0; i < 24; i++) {
      const v = cx(t)
      if (v < x) lo = t
      else hi = t
      t = (lo + hi) / 2
    }
    return cy(t)
  }
}
const easeTilt = bezier(0.03, 0.98, 0.52, 0.99)
/* Plain CSS `ease`, which is `cubic-bezier(0.25, 0.1, 0.25, 1)`. The glare's
   opacity transition uses it, and so does every `var(--dur-*) ease` in
   03_cards.css, which is why it is exported: a caller easing a hover state
   to match a stylesheet needs this curve and not the tilt's. */
export const easeCss = bezier(0.25, 0.1, 0.25, 1)
const easeGlare = easeCss

/* One value under a CSS transition: it restarts from wherever it currently
   is when the target changes, which is what makes a retargeted transition
   look like one continuous move rather than a jump. Exported for the same
   reason `easeCss` is: a hover halo fading out over 220 ms is a CSS
   transition, and a second copy of this class would be a second answer to
   one question. */
export class Eased {
  private from: number
  private to: number
  private t0 = 0
  private dur = 0
  private ease: (x: number) => number

  constructor(ease: (x: number) => number, value = 0) {
    this.ease = ease
    this.from = value
    this.to = value
  }

  set(value: number, now: number, dur: number): void {
    if (dur <= 0) {
      this.from = value
      this.to = value
      this.dur = 0
      return
    }
    this.from = this.at(now)
    this.to = value
    this.t0 = now
    this.dur = dur
  }

  at(now: number): number {
    if (this.dur <= 0) return this.to
    const k = (now - this.t0) / this.dur
    if (k >= 1) return this.to
    return this.from + (this.to - this.from) * this.ease(k)
  }

  settled(now: number): boolean {
    return this.dur <= 0 || now - this.t0 >= this.dur
  }
}

export interface TiltOptions {
  /** the Pixi renderer that draws the grid */
  renderer: Renderer
  /** its canvas element; the pointer is read against this element's own rect */
  canvas: HTMLCanvasElement
  /** the container the card containers are children of */
  world: Container
  cardW: number
  cardH: number
  /** how far a card's halo reaches outside its box, in CSS pixels */
  pad: number
  /** the card's corner radius, for clipping the glare */
  radius: number
  /** the card's border, which the glare's own box sits inside. Default 1. */
  border?: number
  /** the sweep of white across a hovered card. Default true; false for a card
      the theme itself builds no `.stash-tilt-glare` for, which is the image
      card. */
  glare?: boolean
  /** body.refract-lite: the theme binds no tilt at all */
  lite: boolean
  /** prefers-reduced-motion: reduce: the theme binds no tilt at all */
  reducedMotion: boolean
}

export interface TiltReadout {
  /** the four corners of the drawn card, in client coordinates */
  corners: [number, number][]
  /** their bounding box, which is what the DOM's getBoundingClientRect gives */
  rect: [number, number, number, number]
  /** the pointer's position inside that box, 0 to 1 */
  at: [number, number]
  /** rotateX and rotateY, in degrees, exactly as the theme writes them */
  deg: [number, number]
  glare: { opacity: number; deg: number; size: number }
}

export interface CardTilt {
  /** false in lite mode and under reduced motion; every call is then a no-op */
  readonly enabled: boolean
  /** whether a card is being drawn tilted right now */
  readonly active: boolean
  /** whether THIS card is the one being drawn tilted */
  holds(card: Container): boolean
  /** the pointer entered this card */
  claim(card: Container): void
  /** the pointer left this card; the reset runs itself out over 400ms */
  release(card: Container): void
  /** the card is going away: drop it now, with no reset */
  forget(card: Container): void
  /** where the card rests and what its float animation is doing, per frame */
  setBase(card: Container, cx: number, cy: number, floatScale: number): void
  /** once per frame, from the grid's own loop. Returns at once when idle. */
  frame(now: number): void
  resize(cardW: number, cardH: number): void
  destroy(): void
  /** the drawn card's four corners and the glare, for the measuring harness
      and the grid's grace region. `canvasAt` is the canvas's top-left in
      client coordinates when the caller already knows it; without it the
      canvas is measured, which costs a layout read. */
  readout(canvasAt?: { x: number; y: number }): TiltReadout | null
  /** how many frames the tilt has drawn, how long it spent drawing them, and
      how many children the glare layer holds: 2 with a glare and 0 without,
      so a leaked sprite or clip is one number rather than a screenshot */
  stats(): { active: boolean; renders: number; ms: number; glareParts: number }
}

/* The gradient the glare carries, baked once: one pixel wide and 256 tall,
   because the theme's is a plain vertical ramp and a sprite stretches it.
   `linear-gradient(0deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.14) 100%)`
   runs bottom to top, so row zero is the 0.14 end. */
function bakeGlareRamp(): Texture {
  const cv = document.createElement('canvas')
  cv.width = 1
  cv.height = 256
  const ctx = cv.getContext('2d')!
  const g = ctx.createLinearGradient(0, 256, 0, 0)
  g.addColorStop(0, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(255,255,255,' + GLARE_ALPHA + ')')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 1, 256)
  return Texture.from(cv)
}

class Tilt implements CardTilt {
  readonly enabled: boolean
  private o: TiltOptions
  /** whether this caller's card carries a glare at all */
  private wantGlare: boolean
  private stage = new Container()
  private rt: RenderTexture | null = null
  private mesh: PerspectiveMesh | null = null
  private glareLayer = new Container()
  private glare: Sprite | null = null
  private glareMask: Graphics | null = null
  private ramp: Texture | null = null

  private card: Container | null = null
  private parent: Container | null = null
  private index = 0
  private saved = { x: 0, y: 0, px: 0, py: 0, sx: 1, sy: 1 }

  private baseX = 0
  private baseY = 0
  private baseScale = 1

  /* rotateX, rotateY and the hover scale, each under its own transition. */
  private ra: Eased
  private rb: Eased
  private rs: Eased
  private ga: Eased
  private gDeg = 0
  /* The pointer's last position inside the card, 0 to 1, for the readout. */
  private px = 0.5
  private py = 0.5

  private renders = 0
  private ms = 0
  private enteredAt = 0
  private leftAt = 0
  private leaving = false
  private listening = false
  private dead = false

  constructor(o: TiltOptions) {
    this.o = o
    this.wantGlare = o.glare !== false
    this.enabled = !o.lite && !o.reducedMotion
    this.ra = new Eased(easeTilt, 0)
    this.rb = new Eased(easeTilt, 0)
    this.rs = new Eased(easeTilt, 1)
    this.ga = new Eased(easeGlare, 0)
  }

  get active(): boolean {
    return this.card !== null
  }

  holds(card: Container): boolean {
    return this.card === card
  }

  private build(): void {
    if (this.rt || !this.enabled || this.dead) return
    const { cardW, cardH, pad, renderer } = this.o
    const w = cardW + pad * 2
    const h = cardH + pad * 2
    /* AT THE RENDERER'S OWN RESOLUTION, which was worth measuring rather
       than assuming. Every card texture here is baked at 2x, so a render
       texture at 2x looks like the way to keep the second sample; on a 1x
       display it is not, because the mesh then MINIFIES by two with bilinear
       filtering and no mipmap, which aliases. Measured against the theme's
       own card at the five pointer positions, whole-clip mean absolute
       difference: 7.86 / 7.89 / 7.98 / 8.17 / 7.98 at the renderer's
       resolution against 8.02 / 8.06 / 8.11 / 8.37 / 8.15 at twice it. The
       simpler one is also the better one. */
    this.rt = RenderTexture.create({
      width: w,
      height: h,
      resolution: renderer.resolution,
      antialias: false,
    })
    this.mesh = new PerspectiveMesh({
      texture: this.rt,
      verticesX: MESH_VERTS,
      verticesY: MESH_VERTS,
      x0: 0,
      y0: 0,
      x1: w,
      y1: 0,
      x2: w,
      y2: h,
      x3: 0,
      y3: h,
    })
    this.buildGlare()
  }

  /* The glare is rebuilt with the mesh rather than patched, and whoever calls
     this destroys the old one first. `build` adding a second sprite and a
     second clip to the same layer is what drew a solid white card after a zoom
     change: Pixi hides a mask by clearing `includeInBuild` on it, and
     assigning a new mask puts that flag back on the old one, so the discarded
     card-sized white rounded rectangle starts drawing itself. */
  private buildGlare(): void {
    this.destroyGlare()
    if (!this.wantGlare) return
    const { cardW, cardH, radius } = this.o
    this.ramp = bakeGlareRamp()
    const glare = new Sprite(this.ramp)
    glare.anchor.set(0.5)
    glare.alpha = 0
    /* The mask has to be IN the display list: Pixi's stencil mask sets
       `includeInBuild = false` on it, which is what stops it drawing itself,
       and a mask that is nobody's child is never reached at all. */
    const mask = new Graphics().roundRect(0, 0, cardW, cardH, radius).fill(0xffffff)
    /* laid out properly a line below; this only has to exist */
    this.glareLayer.addChild(mask)
    this.glareLayer.addChild(glare)
    this.glareLayer.mask = mask
    this.glareLayer.visible = false
    this.glare = glare
    this.glareMask = mask
    this.layoutGlare()
  }

  /* Everything `buildGlare` made, unmade: the mask comes off the layer before
     anything is destroyed, so nothing is left drawing, and the ramp goes with
     it because `buildGlare` bakes a fresh one each time. */
  private destroyGlare(): void {
    this.glareLayer.mask = null
    this.glareLayer.removeChildren()
    this.glareMask?.destroy()
    this.glareMask = null
    this.glare?.destroy()
    this.glare = null
    this.ramp?.destroy(true)
    this.ramp = null
  }

  private layoutGlare(): void {
    const { cardW, cardH, radius } = this.o
    const b = this.o.border ?? 1
    const side = (cardW - b * 2) * 2
    if (this.glare) {
      /* `left: 0; top: 50%` of a box inset by the border, with the square
         centred on that point by `translate(-50%, -50%)`. */
      this.glare.position.set(b, cardH / 2)
      this.glare.setSize(side, side)
    }
    if (this.glareMask) {
      this.glareMask
        .clear()
        .roundRect(b, b, cardW - b * 2, cardH - b * 2, radius)
        .fill(0xffffff)
    }
  }

  claim(card: Container): void {
    if (!this.enabled || this.dead) return
    if (this.card === card) {
      /* Already ours. A re-entry during the reset is not a no-op: the theme's
         `onEnter` clears the pending leave and puts the hover transform back,
         and this surface produces those re-entries constantly, because its
         hit layer is a dozen sibling elements rather than one card. Moving
         from one count chip to the next fires pointerleave before
         pointerenter, so the grid sees the hover end and begin again inside a
         single pointer move. Without this the card quietly reset itself in
         the middle of a hover and the next move was ignored. */
      if (!this.leaving) return
      const t = performance.now()
      this.leaving = false
      this.listen(true)
      /* A re-entry inside one frame of the leave is that artefact and not a
         hover ending, so the reset is simply undone: the angles go back to
         what the last pointer move asked for, with no new transition and no
         new 220ms window. A longer gap is a real re-entry and does what the
         theme's `onEnter` does. */
      if (t - this.leftAt > FLICKER_MS) {
        this.enteredAt = t
        this.ra.set(0, t, TILT_ENTER_MS)
        this.rb.set(0, t, TILT_ENTER_MS)
        this.rs.set(TILT_SCALE, t, TILT_ENTER_MS)
        this.ga.set(0, t, 0)
        this.px = 0.5
        this.py = 0.5
        return
      }
      const dur = t - this.enteredAt < TILT_ENTER_MS ? TILT_ENTER_MS : 0
      this.ra.set(Math.round((this.py - 0.5) * TILT_MAX * 100) / 100, t, dur)
      this.rb.set(Math.round((0.5 - this.px) * TILT_MAX * 100) / 100, t, dur)
      this.rs.set(TILT_SCALE, t, dur)
      this.ga.set(((this.px + this.py) / 2) * TILT_MAX_GLARE, t, GLARE_MS)
      return
    }
    if (this.card) this.detach()
    this.build()
    if (!this.mesh || !this.rt) return
    const parent = card.parent
    if (!parent) return
    this.card = card
    this.parent = parent
    this.index = parent.getChildIndex(card)
    this.saved = {
      x: card.x,
      y: card.y,
      px: card.pivot.x,
      py: card.pivot.y,
      sx: card.scale.x,
      sy: card.scale.y,
    }
    this.baseX = card.x
    this.baseY = card.y
    this.baseScale = card.scale.x
    /* Off the world and into a container of our own, so the normal pass
       draws the mesh and nothing else, and the render-texture pass draws the
       card and nothing else. The card's own transform is neutralised: the
       mesh carries the position and the float scale instead. */
    this.stage.addChild(card)
    card.pivot.set(-this.o.pad, -this.o.pad)
    card.position.set(0, 0)
    card.scale.set(1)
    if (this.glare) {
      card.addChild(this.glareLayer)
      this.glareLayer.visible = true
    }
    const now = performance.now()
    this.enteredAt = now
    this.leaving = false
    /* `onEnter` writes rotate 0 and scale 1.04 under the 0.22s transition,
       and the first pointer move retargets it from wherever it has got to. */
    this.ra.set(0, now, TILT_ENTER_MS)
    this.rb.set(0, now, TILT_ENTER_MS)
    this.rs.set(TILT_SCALE, now, TILT_ENTER_MS)
    this.ga.set(0, now, 0)
    this.px = 0.5
    this.py = 0.5
    /* The mesh sits at the end of the world, so a tilted card is drawn over
       its neighbours the way the theme's `z-index: 1000` puts it. */
    parent.addChild(this.mesh)
    this.listen(true)
  }

  release(card: Container): void {
    if (this.card !== card || this.leaving) return
    const now = performance.now()
    this.leaving = true
    this.leftAt = now
    this.listen(false)
    this.ra.set(0, now, TILT_RESET_MS)
    this.rb.set(0, now, TILT_RESET_MS)
    this.rs.set(1, now, TILT_RESET_MS)
    this.ga.set(0, now, GLARE_MS)
  }

  forget(card: Container): void {
    if (this.card !== card) return
    this.detach()
  }

  setBase(card: Container, cx: number, cy: number, floatScale: number): void {
    if (this.card !== card) return
    this.baseX = cx
    this.baseY = cy
    this.baseScale = floatScale
  }

  /* The four corners of a box of half-width hw and half-height hh, centred on
     the card's own centre, put through
     `perspective(800) rotateX(a) rotateY(b) scale3d(s,s,s)` exactly as the
     browser composes it: scale first, then the two rotations, then the
     perspective divide about the transform origin, which is the centre. */
  private project(hw: number, hh: number, a: number, b: number, s: number): number[] {
    const ca = Math.cos((a * Math.PI) / 180)
    const sa = Math.sin((a * Math.PI) / 180)
    const cb = Math.cos((b * Math.PI) / 180)
    const sb = Math.sin((b * Math.PI) / 180)
    const out: number[] = []
    const xs = [-hw, hw, hw, -hw]
    const ys = [-hh, -hh, hh, hh]
    for (let i = 0; i < 4; i++) {
      const x = xs[i] * s
      const y = ys[i] * s
      const px = x * cb
      const py = y * ca + x * sb * sa
      const pz = y * sa - x * sb * ca
      const w = 1 - pz / TILT_PERSPECTIVE
      out.push(px / w, py / w)
    }
    return out
  }

  /* Where the drawn card is on screen right now, as the four corners of its
     own box in client coordinates. This is what the theme reads with
     `getBoundingClientRect`, so the pointer is normalised against it and not
     against the resting box: the tilt follows its own output, which is why a
     card under a moving pointer settles rather than oscillates. */
  private cardCorners(now: number, canvasAt?: { x: number; y: number }): number[] {
    const a = this.ra.at(now)
    const b = this.rb.at(now)
    const s = this.rs.at(now)
    const p = this.project(this.o.cardW / 2, this.o.cardH / 2, a, b, s)
    /* The rect is a layout read, and from the grid's frame it is a FORCED
       one: the frame has just written the floating card's transform, so
       every hovered frame paid a style recalc for it (61 a second of hover,
       measured 2026-12-15). The grid knows where its canvas is from its own
       cached origin and passes it in; the pointer handler still measures,
       because it runs before the frame writes anything. */
    const r = canvasAt ?? this.o.canvas.getBoundingClientRect()
    const ox = (canvasAt ? canvasAt.x : (r as DOMRect).left) + this.o.world.x + this.baseX
    const oy = (canvasAt ? canvasAt.y : (r as DOMRect).top) + this.o.world.y + this.baseY
    const out: number[] = []
    for (let i = 0; i < 8; i += 2) {
      out.push(ox + p[i] * this.baseScale, oy + p[i + 1] * this.baseScale)
    }
    return out
  }

  private onMove = (e: PointerEvent): void => {
    if (!this.card || this.leaving) return
    const now = performance.now()
    const c = this.cardCorners(now)
    let minX = c[0]
    let maxX = c[0]
    let minY = c[1]
    let maxY = c[1]
    for (let i = 2; i < 8; i += 2) {
      if (c[i] < minX) minX = c[i]
      if (c[i] > maxX) maxX = c[i]
      if (c[i + 1] < minY) minY = c[i + 1]
      if (c[i + 1] > maxY) maxY = c[i + 1]
    }
    const w = maxX - minX
    const h = maxY - minY
    if (w <= 0 || h <= 0) return
    const x = Math.min(Math.max((e.clientX - minX) / w, 0), 1)
    const y = Math.min(Math.max((e.clientY - minY) / h, 0), 1)
    this.px = x
    this.py = y
    /* refract.js rounds both angles to two decimals on the way into the
       style string, so the drawn card is rounded the same way. */
    const b = Math.round((0.5 - x) * TILT_MAX * 100) / 100
    const a = Math.round((y - 0.5) * TILT_MAX * 100) / 100
    /* The card's own transition is cancelled 220ms after the pointer
       entered; the glare's is not, and never is. */
    const dur = now - this.enteredAt < TILT_ENTER_MS ? TILT_ENTER_MS : 0
    this.ra.set(a, now, dur)
    this.rb.set(b, now, dur)
    this.rs.set(TILT_SCALE, now, dur)
    this.gDeg = (Math.atan2(x - 0.5, y - 0.5) * 180) / Math.PI
    this.ga.set(((x + y) / 2) * TILT_MAX_GLARE, now, GLARE_MS)
  }

  private listen(on: boolean): void {
    if (on === this.listening) return
    this.listening = on
    if (on) window.addEventListener('pointermove', this.onMove, { passive: true })
    else window.removeEventListener('pointermove', this.onMove)
  }

  frame(now: number): void {
    const card = this.card
    if (!card || !this.mesh || !this.rt) return
    const t0 = performance.now()
    const a = this.ra.at(now)
    const b = this.rb.at(now)
    const s = this.rs.at(now)
    if (this.glare) {
      this.glare.rotation = (this.gDeg * Math.PI) / 180
      this.glare.alpha = this.ga.at(now)
    }
    /* One render of one card into one texture. Nothing else on the grid is
       redrawn out of turn: the mesh is a sprite like any other in the pass
       that follows. */
    this.o.renderer.render({ container: this.stage, target: this.rt, clear: true })
    const pad = this.o.pad
    const p = this.project(this.o.cardW / 2 + pad, this.o.cardH / 2 + pad, a, b, s)
    this.mesh.setCorners(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7])
    this.mesh.position.set(this.baseX, this.baseY)
    this.mesh.scale.set(this.baseScale)
    this.renders++
    this.ms += performance.now() - t0
    if (
      this.leaving &&
      this.ra.settled(now) &&
      this.rb.settled(now) &&
      this.rs.settled(now)
    ) {
      this.detach()
    }
  }

  /* The two numbers that say what the tilt costs and whether it has stopped.
     `renders` counts the frames it drew, so a run can watch it stand still
     while nothing is hovered; `ms` is the time it spent inside `frame`. Both
     are read by the measuring harness and by nothing else. */
  stats(): { active: boolean; renders: number; ms: number; glareParts: number } {
    return {
      active: this.card !== null,
      renders: this.renders,
      ms: this.ms,
      glareParts: this.glareLayer.children.length,
    }
  }

  readout(canvasAt?: { x: number; y: number }): TiltReadout | null {
    if (!this.card) return null
    const now = performance.now()
    const c = this.cardCorners(now, canvasAt)
    const xs = [c[0], c[2], c[4], c[6]]
    const ys = [c[1], c[3], c[5], c[7]]
    const minX = Math.min(xs[0], xs[1], xs[2], xs[3])
    const minY = Math.min(ys[0], ys[1], ys[2], ys[3])
    const maxX = Math.max(xs[0], xs[1], xs[2], xs[3])
    const maxY = Math.max(ys[0], ys[1], ys[2], ys[3])
    return {
      corners: [
        [c[0], c[1]],
        [c[2], c[3]],
        [c[4], c[5]],
        [c[6], c[7]],
      ],
      rect: [minX, minY, maxX - minX, maxY - minY],
      at: [this.px, this.py],
      deg: [this.ra.at(now), this.rb.at(now)],
      glare: this.glare
        ? {
            opacity: this.ga.at(now),
            deg: this.gDeg,
            size: (this.o.cardW - (this.o.border ?? 1) * 2) * 2,
          }
        : { opacity: 0, deg: 0, size: 0 },
    }
  }

  private detach(): void {
    const card = this.card
    this.listen(false)
    this.leaving = false
    this.card = null
    if (this.mesh && this.mesh.parent) this.mesh.parent.removeChild(this.mesh)
    if (this.glareLayer.parent) this.glareLayer.parent.removeChild(this.glareLayer)
    this.glareLayer.visible = false
    if (!card) return
    card.pivot.set(this.saved.px, this.saved.py)
    card.position.set(this.saved.x, this.saved.y)
    card.scale.set(this.saved.sx, this.saved.sy)
    if (this.stage.children.indexOf(card) >= 0) this.stage.removeChild(card)
    const parent = this.parent
    this.parent = null
    if (!parent || parent.destroyed) return
    const at = Math.min(this.index, parent.children.length)
    parent.addChildAt(card, at)
  }

  resize(cardW: number, cardH: number): void {
    /* A relayout that did not move the card size is most of them: a window
       resize, a look changing under the customiser. Rebuilding for one throws
       a render texture away to draw the same thing. */
    if (cardW === this.o.cardW && cardH === this.o.cardH) return
    if (this.card) this.detach()
    this.o.cardW = cardW
    this.o.cardH = cardH
    this.mesh?.destroy()
    this.mesh = null
    this.rt?.destroy(true)
    this.rt = null
    /* AND THE GLARE. Leaving it for `build` to add a second one beside is
       what drew the white card; see `buildGlare`. */
    this.destroyGlare()
  }

  destroy(): void {
    if (this.card) this.detach()
    this.dead = true
    this.mesh?.destroy()
    this.mesh = null
    this.rt?.destroy(true)
    this.rt = null
    this.destroyGlare()
    this.glareLayer.destroy()
  }
}

export function createCardTilt(o: TiltOptions): CardTilt {
  return new Tilt(o)
}
