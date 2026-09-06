/* We own the layout: every card position comes from this math, and the Pixi
   sprites and the DOM hit rects are placed from the same numbers. That is
   what dissolves the sync problem the plan rejected approach 2 over.

   But the NUMBERS are Stash's and Refract's, not ours. The root element
   carries `row justify-content-center`, exactly the classes Stash's own grid
   container has, and both layers sit inside it as absolutely positioned
   children so nothing is in its flow. So:

   - on desktop the container is Stash's flex row, and the card width comes
     from `calculateCardWidth` with Stash's own zoom widths, which is what
     `useCardWidth` feeds the DOM cards;
   - at 576px and below Refract's own CSS turns that same selector into a
     two-column grid with its own gap and padding, and we read the computed
     display, gap and padding off the live element instead of writing a
     second copy of those numbers here.

   Section 6.1's warning about two readers of one question applies to layout
   as much as to settings. */

/* Stash: components/Performers/PerformerCardGrid.tsx */
export const ZOOM_WIDTHS = [240, 300, 375, 470]
/* Stash: components/Shared/GridCard/GridCard.tsx calculateCardWidth */
const CONTAINER_PADDING = 30
const CARD_MARGIN = 10

/* Measured on the live page at 1440x1000 and again at 390x844: the card's
   image is a 2:3 box and the card adds its 1px rim all round, so a 273.19px
   card is 408.78px tall and a 171.11px card is 255.66px tall. Both check to
   the hundredth. */
const IMAGE_RATIO = 1.5
const CARD_BORDER = 1

export function cardHeightFor(cardW: number): number {
  return (cardW - CARD_BORDER * 2) * IMAGE_RATIO + CARD_BORDER * 2
}

export function calculateCardWidth(containerWidth: number, preferredWidth: number): number {
  const maxUsableWidth = containerWidth - CONTAINER_PADDING
  /* Stash's own arithmetic, with one guard Stash does not need and this does.
     A grid mounted inside a TAB PANEL is measured while the panel is still
     zero-width, and then `maxUsableWidth` is negative: `Math.ceil(-29 / 280)`
     is -0, the division by it is -Infinity, and every number derived from the
     card width is non-finite from there on. The first thing that touches one
     is a canvas gradient, which throws
     `createRadialGradient ... the provided double value is non-finite` and
     takes the mount down. Seen on a performer's Scenes tab and on a studio's
     Performers and Subsidiary Studios tabs. */
  const maxElementsOnRow = Math.max(1, Math.ceil(maxUsableWidth / preferredWidth))
  return maxUsableWidth / maxElementsOnRow - CARD_MARGIN
}

export interface GridLayout {
  cols: number
  rows: number
  cardW: number
  cardH: number
  /** distance between one card's left edge and the next one's */
  pitchX: number
  pitchY: number
  /** first card's left and top edge, in the root's padding-box coordinates */
  originX: number
  originY: number
  /** the root's full height, which is what we set on it */
  totalH: number
  /** padding-box width of the root */
  boxW: number
  mode: 'flex' | 'grid'
}

function numeric(v: string): number {
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : 0
}

/* Refract's mobile rule turns the row into a grid. Read the track count off
   the computed value where the engine resolved it; a container with no
   in-flow items can report the authored value instead, so fall back to the
   body class that drove the rule in the first place. */
function gridCols(cs: CSSStyleDeclaration): number {
  const tracks = cs.gridTemplateColumns.trim()
  if (tracks && tracks !== 'none') {
    const parts = tracks.split(/\s+/).filter((p) => /^[\d.]+px$/.test(p))
    if (parts.length >= 1) return parts.length
  }
  try {
    return document.body.classList.contains('refract-mobile-onecol') ? 1 : 2
  } catch {
    return 2
  }
}

export function computeLayout(root: HTMLElement, count: number, zoomIndex: number): GridLayout {
  const cs = getComputedStyle(root)
  const padL = numeric(cs.paddingLeft)
  const padR = numeric(cs.paddingRight)
  const padT = numeric(cs.paddingTop)
  const padB = numeric(cs.paddingBottom)
  const boxW = root.clientWidth
  const contentW = Math.max(1, boxW - padL - padR)
  const isGrid = cs.display.indexOf('grid') >= 0

  let cols: number
  let cardW: number
  let pitchX: number
  let pitchY: number
  let originX: number
  let originY: number
  let contentH: number

  if (isGrid) {
    cols = Math.max(1, gridCols(cs))
    const gapX = numeric(cs.columnGap)
    const gapY = numeric(cs.rowGap) || gapX
    cardW = Math.max(1, (contentW - gapX * (cols - 1)) / cols)
    const cardH = cardHeightFor(cardW)
    pitchX = cardW + gapX
    pitchY = cardH + gapY
    originX = padL
    originY = padT
    const rows = Math.max(1, Math.ceil(count / cols))
    contentH = rows * cardH + (rows - 1) * gapY
    return {
      cols,
      rows,
      cardW,
      cardH,
      pitchX,
      pitchY,
      originX,
      originY,
      totalH: padT + contentH + padB,
      boxW,
      mode: 'grid',
    }
  }

  const zi = zoomIndex >= 0 && zoomIndex < ZOOM_WIDTHS.length ? zoomIndex : 1
  const preferred = ZOOM_WIDTHS[zi]

/* A row that has not been laid out yet is not a row one card wide.

   A grid mounted inside a TAB PANEL is measured while the panel is still
   display:none or zero-width, so `contentW` is 1 and every size derived from
   it is degenerate: a negative card width, a negative card height, and the
   first canvas gradient built from one throws
   `createRadialGradient ... the provided double value is non-finite`, which
   takes the whole mount down. Measured on a performer's Scenes tab and on a
   studio's Performers and Subsidiary Studios tabs.

   Treating an unmeasurable row as one card wide keeps every number finite and
   the textures the right size; the ResizeObserver relayouts the moment the
   panel gets its width. */
  const usable = Math.max(preferred + CONTAINER_PADDING, contentW)
  cols = Math.max(1, Math.ceil((usable - CONTAINER_PADDING) / preferred))
  cardW = Math.max(1, calculateCardWidth(usable, preferred))
  const cardH = cardHeightFor(cardW)
  pitchX = cardW + CARD_MARGIN
  pitchY = cardH + CARD_MARGIN
  /* justify-content: center, with each card carrying a 5px margin. The slack
     is exactly CONTAINER_PADDING by construction, but derive it anyway so a
     future zoom table cannot silently move the first column. */
  originX = padL + (contentW - cols * pitchX) / 2 + CARD_MARGIN / 2
  originY = padT + CARD_MARGIN / 2
  const rows = Math.max(1, Math.ceil(count / cols))
  contentH = rows * pitchY
  return {
    cols,
    rows,
    cardW,
    cardH,
    pitchX,
    pitchY,
    originX,
    originY,
    totalH: padT + contentH + padB,
    boxW,
    mode: 'flex',
  }
}

export function cellRect(l: GridLayout, i: number): { x: number; y: number } {
  const row = Math.floor(i / l.cols)
  const col = i % l.cols
  return { x: l.originX + col * l.pitchX, y: l.originY + row * l.pitchY }
}
