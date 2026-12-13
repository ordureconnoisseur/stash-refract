import { rgba, type RGB } from './tiers'

/* THE TIER SASH IS THE TIER'S WHOLE PALETTE, not its first colour.

   Section 4 calls Legendary a "dual-colour neon tube" and Perfect a rainbow,
   and 16_playing_card.css paints both sashes that way on every DOM card,
   performer and scene alike. The performer grid learned this in September;
   the scene grid and the home rows each kept their own flat bake, so a
   Perfect scene card came out a plain white bar on /scenes and on the home
   page while the same card on a group's Scenes tab (Stash's own card, which
   a group's scene numbering keeps) wore the rainbow. Reported on the forum
   as the group page "not getting the new colouring" (#242).

   One painter now, for all three. The stops are the CSS's own, per tier.

   Structural, not `Tier`: grid-scenes carries its own copy of the tier
   table, with the same fields. */
export interface SashTier {
  color: RGB
  bright: RGB
  color2?: RGB
  color3?: RGB
  rainbow?: RGB[]
}

/* The bar, its glow and its two 1px rules, centred on the origin. The caller
   has translated and rotated the context to the sash's centre. */
export function paintSashBody(
  ctx: CanvasRenderingContext2D,
  tier: SashTier,
  barW: number,
  barH: number,
): void {
  const grad = ctx.createLinearGradient(-barW / 2, 0, barW / 2, 0)
  if (tier.rainbow) {
    /* Perfect: pink, gold, blue, violet, pink, at the CSS's own positions. */
    grad.addColorStop(0, 'rgba(255,107,157,0)')
    grad.addColorStop(0.12, 'rgba(255,107,157,0.8)')
    grad.addColorStop(0.3, rgba(tier.rainbow[0], 0.9))
    grad.addColorStop(0.5, rgba(tier.rainbow[1], 0.9))
    grad.addColorStop(0.7, rgba(tier.rainbow[2], 0.9))
    grad.addColorStop(0.88, 'rgba(255,107,157,0.8)')
    grad.addColorStop(1, 'rgba(255,107,157,0)')
  } else if (tier.color2 && tier.color3) {
    grad.addColorStop(0, rgba(tier.color, 0))
    grad.addColorStop(0.12, rgba(tier.color, 0.75))
    grad.addColorStop(0.35, rgba(tier.color2, 0.85))
    grad.addColorStop(0.5, rgba(tier.color3, 0.9))
    grad.addColorStop(0.65, rgba(tier.color2, 0.85))
    grad.addColorStop(0.88, rgba(tier.color, 0.75))
    grad.addColorStop(1, rgba(tier.color, 0))
  } else {
    grad.addColorStop(0, rgba(tier.color, 0))
    grad.addColorStop(0.14, rgba(tier.color, 0.75))
    grad.addColorStop(0.5, rgba(tier.color, 0.95))
    grad.addColorStop(0.86, rgba(tier.color, 0.75))
    grad.addColorStop(1, rgba(tier.color, 0))
  }
  /* The glow list is per tier too: Perfect's is white then gold then blue,
     Legendary's is pink then blue then purple. Two passes carry it here; the
     third is beyond what a 12px shadow shows at this size. */
  ctx.shadowColor = tier.rainbow ? 'rgba(255,255,255,0.7)' : rgba(tier.color, 0.85)
  ctx.shadowBlur = tier.rainbow || tier.color2 ? 14 : 12
  ctx.fillStyle = grad
  ctx.fillRect(-barW / 2, -barH / 2, barW, barH)
  if (tier.color2 && !tier.rainbow) {
    ctx.shadowColor = rgba(tier.color2, 0.55)
    ctx.shadowBlur = 30
    ctx.fillRect(-barW / 2, -barH / 2, barW, barH)
  } else if (tier.rainbow) {
    ctx.shadowColor = rgba(tier.rainbow[0], 0.5)
    ctx.shadowBlur = 32
    ctx.fillRect(-barW / 2, -barH / 2, barW, barH)
  }
  ctx.shadowBlur = 0

  /* the two 1px rules top and bottom; Perfect's are white, the rest take
     tier-bright, which is what the CSS's border-color overrides say */
  ctx.fillStyle = tier.rainbow ? 'rgba(255,255,255,0.9)' : rgba(tier.bright, 0.85)
  ctx.fillRect(-barW / 2 + barW * 0.14, -barH / 2, barW * 0.72, 1)
  ctx.fillRect(-barW / 2 + barW * 0.14, barH / 2 - 1, barW * 0.72, 1)
}

/* The label's fill. Legendary's letters run bright, blue, purple on every
   card. Perfect's carry the whole rainbow on a PERFORMER card only: the CSS
   rule that paints them names `.performer-card`, so a Perfect scene card's
   letters take the shared bright-white-bright face like every other tier. */
export function sashLabelFill(
  ctx: CanvasRenderingContext2D,
  tier: SashTier,
  barW: number,
  barH: number,
  rainbowLetters: boolean,
): CanvasGradient {
  const tg = ctx.createLinearGradient(-barW / 4, -barH / 2, barW / 4, barH / 2)
  if (tier.rainbow && rainbowLetters) {
    tg.addColorStop(0, 'rgba(255,107,157,1)')
    tg.addColorStop(0.25, rgba(tier.rainbow[0], 1))
    tg.addColorStop(0.5, 'rgba(134,239,172,1)')
    tg.addColorStop(0.75, rgba(tier.rainbow[1], 1))
    tg.addColorStop(1, rgba(tier.rainbow[2], 1))
  } else if (tier.color2 && tier.color3 && !tier.rainbow) {
    tg.addColorStop(0, rgba(tier.bright, 1))
    tg.addColorStop(0.5, rgba(tier.color2, 1))
    tg.addColorStop(1, rgba(tier.color3, 1))
  } else {
    tg.addColorStop(0, rgba(tier.bright, 1))
    tg.addColorStop(0.5, 'rgba(255,255,255,0.95)')
    tg.addColorStop(1, rgba(tier.bright, 1))
  }
  return tg
}
