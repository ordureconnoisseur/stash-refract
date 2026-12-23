/* We own the layout: every card position comes from this maths, and the Pixi
   sprites and the DOM hit rects are placed from the same numbers. That is
   what dissolves the sync problem GRID_REBUILD_PLAN.md rejected approach 2
   over.

   But the NUMBERS are Stash's and Refract's. The root carries `row
   justify-content-center`, exactly the classes Stash's own grid container
   has, and both layers sit inside it as absolutely positioned children so
   nothing is in its flow. So on desktop the container is Stash's flex row
   and the card width comes from `calculateCardWidth` with Stash's own zoom
   table; at 768px and below Refract's own CSS turns that same selector into
   a two-column grid, and the gap and padding are read off the live element
   rather than restated here (6.1's warning about two readers of one
   question applies to layout as much as to settings).

   WHAT IS NEW HERE, AND WHY. The performer card is 2:3 plus its rim, so its
   grid could multiply. These five are not a fixed ratio of anything: a card
   is as tall as its picture plus its title plus however many caption rows
   the subject has plus a count row if it has any counts, and the `.row` is a
   flex container, so EVERY CARD IN A FLEX LINE STRETCHES TO THE TALLEST ONE
   and the next line may be a different height entirely. Measured on one page
   of tags: 268.67 for the first line, 287.47 for the seven below it, because
   the first five tags happened to have no counts. A uniform height would be
   19px out on seven eighths of that page. So rows are sized one at a time,
   from the natural height of the cards in them, and the pitch is a prefix
   sum rather than a multiplication. */

import { headerHeight, headerWidth, type Kind } from './spec'
import { sizingWidth } from '../../grid/src/sizing'

/* Stash: components/Shared/GridCard/GridCard.tsx calculateCardWidth. The two
   constants are locals in that function, not exports, so they are copied
   with their values rather than imported. */
const CONTAINER_PADDING = 30
const CARD_MARGIN = 10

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
  cardW: number
  /** the content width the cards were sized from; never wider than the row */
  sizeW: number
  /** the thumbnail box, the one part of the card that is a fixed shape */
  headerW: number
  headerH: number
  /** first card's left and top edge, in the root's padding-box coordinates */
  originX: number
  originY: number
  pitchX: number
  /** rowTops[r] is row r's top edge; rowHeights[r] its height */
  rowTops: number[]
  rowHeights: number[]
  totalH: number
  boxW: number
  mode: 'flex' | 'grid'
  gapY: number
  /** How many items the layout was built for, so a short final line can be
      recognised without asking the caller. */
  count: number
  /** The row's own left edge as a function of how many cards are in it.
      Stash's container is `justify-content: center` and a flex container
      re-centres EVERY line, the last one included; this used to centre a
      full row and place every card at `originX + col * pitchX`, so a short
      final line stayed hard left. Measured on /tags?q=creampie at 1440,
      17 results in 5 columns: the DOM's first card of the last row sat at
      x=441.8 and the canvas's at x=17, and on /groups, which holds one group
      on this library, the only card on the page was 590px out. */
  rowOriginX: (itemsInRow: number) => number
}

function numeric(v: string): number {
  const n = parseFloat(v)
  return Number.isFinite(n) ? n : 0
}

/* Refract's mobile rule turns the row into a grid. Read the track count off
   the computed value where the engine resolved it; a container with no
   in-flow items can report the authored value instead, so fall back to the
   rule itself: on a phone (<= 600) two tracks, or one with the one card per
   row setting; at 601 to 768 auto-filled 170px tracks, a phone setting no
   longer applies. */
function gridCols(cs: Pick<RootBox, 'gridTemplateColumns' | 'columnGap'>, contentW: number): number {
  const tracks = cs.gridTemplateColumns.trim()
  if (tracks && tracks !== 'none') {
    const parts = tracks.split(/\s+/).filter((p) => /^[\d.]+px$/.test(p))
    if (parts.length >= 1) return parts.length
  }
  try {
    if (!window.matchMedia('(max-width: 600px)').matches) {
      const gap = numeric(cs.columnGap)
      return Math.max(1, Math.floor((contentW + gap) / (170 + gap)))
    }
    return document.body.classList.contains('refract-mobile-onecol') ? 1 : 2
  } catch {
    return 2
  }
}

/* THE ROOT'S BOX, AS ONE READ. Everything the layout takes from the live
   element, read together, so a caller that knows nothing can have moved it
   can hand the last read back instead of asking the browser again (grid.ts,
   start: a renderer taken over). The strings are the computed values as
   they were read; the track list is read whatever the display, which costs
   nothing more, since the width read beside it needs the same layout. */
export interface RootBox {
  display: string
  paddingLeft: string
  paddingRight: string
  paddingTop: string
  paddingBottom: string
  columnGap: string
  rowGap: string
  gridTemplateColumns: string
  clientWidth: number
}

export function readBox(root: HTMLElement): RootBox {
  const cs = getComputedStyle(root)
  return {
    display: cs.display,
    paddingLeft: cs.paddingLeft,
    paddingRight: cs.paddingRight,
    paddingTop: cs.paddingTop,
    paddingBottom: cs.paddingBottom,
    columnGap: cs.columnGap,
    rowGap: cs.rowGap,
    gridTemplateColumns: cs.gridTemplateColumns,
    clientWidth: root.clientWidth,
  }
}

export interface LayoutInput {
  root: HTMLElement
  /** the root's box from an earlier read that still holds; read afresh when absent */
  box?: RootBox
  kind: Kind
  count: number
  zoomIndex: number
  zoomWidths: number[]
  /** a group list in wide boxes (coverShape.ts) */
  wide?: boolean
  /** natural height of card i at this card width, from the plate measurer */
  heightOf: (index: number, cardW: number, headerH: number) => number
  /** the sizeW of the layout this one replaces (see grid/src/sizing.ts); the
      row's live width still places the cards, only their size is held */
  prevSizeW?: number
}

export function computeLayout(input: LayoutInput): GridLayout {
  const { root, kind, count, zoomIndex, zoomWidths, heightOf, prevSizeW } = input
  const cs = input.box ?? readBox(root)
  const padL = numeric(cs.paddingLeft)
  const padR = numeric(cs.paddingRight)
  const padT = numeric(cs.paddingTop)
  const padB = numeric(cs.paddingBottom)
  const boxW = cs.clientWidth
  const contentW = Math.max(1, boxW - padL - padR)
  const sizeW = sizingWidth(prevSizeW, contentW)
  const isGrid = cs.display.indexOf('grid') >= 0

  let cols: number
  let cardW: number
  let pitchX: number
  let originX: number
  let originY: number
  let gapY: number

  if (isGrid) {
    cols = Math.max(1, gridCols(cs, contentW))
    const gapX = numeric(cs.columnGap)
    gapY = numeric(cs.rowGap) || gapX
    cardW = Math.max(1, (sizeW - gapX * (cols - 1)) / cols)
    pitchX = cardW + gapX
    originX = padL
    originY = padT
  } else {
    const zi = zoomIndex >= 0 && zoomIndex < zoomWidths.length ? zoomIndex : 1
    /* Stash measures the container element itself, so the width fed to
       `calculateCardWidth` is the row's own client width. */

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
    const usable = Math.max(zoomWidths[zi] + CONTAINER_PADDING, sizeW)
    cardW = Math.max(1, calculateCardWidth(usable, zoomWidths[zi]))
    cols = Math.max(1, Math.ceil((usable - CONTAINER_PADDING) / zoomWidths[zi]))
    pitchX = cardW + CARD_MARGIN
    /* justify-content: center, with each card carrying a 5px margin. The
       slack is CONTAINER_PADDING when the cards are sized from the live row,
       and more while a widening is being held, so derive it from the live
       width rather than assume it. */
    originX = padL + (contentW - cols * pitchX) / 2 + CARD_MARGIN / 2
    originY = padT + CARD_MARGIN / 2
    gapY = CARD_MARGIN
  }

  const headerW = headerWidth(kind, cardW)
  const headerH = headerHeight(kind, headerW, !!input.wide)

  const rows = Math.max(0, Math.ceil(count / cols))
  const rowHeights: number[] = new Array(rows).fill(0)
  const rowTops: number[] = new Array(rows).fill(0)
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols)
    const h = heightOf(i, cardW, headerH)
    if (h > rowHeights[r]) rowHeights[r] = h
  }
  let y = originY
  for (let r = 0; r < rows; r++) {
    rowTops[r] = y
    y += rowHeights[r] + gapY
  }
  /* the last row's gap is not below it; the flex row's own trailing margin
     is, which is why this closes on originY rather than on 0 */
  const contentH = rows > 0 ? rowTops[rows - 1] + rowHeights[rows - 1] - originY : 0
  const totalH = padT + (isGrid ? contentH : CARD_MARGIN / 2 + contentH + CARD_MARGIN / 2) + padB

  /* A CSS grid does NOT re-centre a short last line: its items stay in their
     tracks, and Refract's mobile rule is a two-column grid. So the
     re-centring is the flex container's alone, which is what the DOM does at
     both widths. */
  const rowOriginX = isGrid
    ? (): number => originX
    : (itemsInRow: number): number => {
        const k = Math.max(1, Math.min(cols, itemsInRow))
        return padL + (contentW - k * pitchX) / 2 + CARD_MARGIN / 2
      }

  return {
    cols,
    cardW,
    sizeW,
    headerW,
    headerH,
    originX,
    originY,
    pitchX,
    rowTops,
    rowHeights,
    totalH,
    boxW,
    mode: isGrid ? 'grid' : 'flex',
    gapY,
    count,
    rowOriginX,
  }
}

export function cellRect(
  l: GridLayout,
  i: number,
): { x: number; y: number; w: number; h: number } {
  const row = Math.floor(i / l.cols)
  const col = i % l.cols
  const inRow = Math.min(l.cols, l.count - row * l.cols)
  return {
    x: l.rowOriginX(inRow) + col * l.pitchX,
    y: l.rowTops[row] ?? 0,
    w: l.cardW,
    h: l.rowHeights[row] ?? 0,
  }
}

/* Rows are not a fixed pitch any more, so "which row is at this y" is a
   search rather than a division. Binary, because a page of 250 images at
   zoom 0 is 42 rows and a linear scan would run on every scrolled frame. */
export function rowAt(l: GridLayout, y: number): number {
  const tops = l.rowTops
  if (tops.length === 0) return 0
  let lo = 0
  let hi = tops.length - 1
  if (y <= tops[0]) return 0
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (tops[mid] <= y) lo = mid
    else hi = mid - 1
  }
  return lo
}
