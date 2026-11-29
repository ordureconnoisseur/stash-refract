/* We own the layout: every card position comes from this maths, and the Pixi
   sprites and the DOM hit rects are placed from the same numbers. That is
   what dissolves the sync problem GRID_REBUILD_PLAN's rejected approach 2
   died on.

   But the NUMBERS are Stash's and Refract's, not ours. The root element
   carries `row justify-content-center`, exactly the classes Stash's own grid
   container has, and both layers sit inside it as absolutely positioned
   children so nothing is in its flow. So:

   - on desktop the container is Stash's flex row and the card width comes
     from `calculateCardWidth` with the SCENE grid's zoom widths, which is
     what `useCardWidth` feeds the DOM cards;
   - at the mobile breakpoint Refract's own CSS turns that same selector into
     a two-column grid with its own gap and padding, and we read the computed
     display, gap and padding off the live element instead of writing a second
     copy of those numbers here.

   6.1's warning about two readers of one question applies to layout as much
   as to settings. */

import { sizingWidth } from '../../grid/src/sizing'

/* Stash: components/Scenes/SceneCardGrid.tsx */
export const ZOOM_WIDTHS = [280, 340, 480, 640]
/* Stash: components/Shared/GridCard/GridCard.tsx calculateCardWidth */
const CONTAINER_PADDING = 30
const CARD_MARGIN = 10

/* The scene card's height, measured at five viewport widths on the live page
   (card widths 273.188, 259.000, 282.000, 276.109 and 171.109) and matching
   every one of them to within 0.015px.

   Where it comes from: `.scene-card-preview` carries `aspect-ratio: 16 / 9`
   over the card's inner width, plus a 5px bottom margin that the theme's
   comment calls "the black strip below the 16:9 thumbnail", and the card adds
   its 1px rim all round. Nothing in it depends on the picture: a 1.7278 image
   and a 1.7778 image produce byte-identical card heights, which is why this
   is arithmetic and not a per-scene measurement. */
const IMAGE_RATIO = 16 / 9
const PREVIEW_MARGIN_BOTTOM = 5
const CARD_BORDER = 1

export function cardHeightFor(cardW: number): number {
  return (cardW - CARD_BORDER * 2) / IMAGE_RATIO + PREVIEW_MARGIN_BOTTOM + CARD_BORDER * 2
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
  /** the content width the cards were sized from; never wider than the row */
  sizeW: number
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
   rule itself: on a phone (<= 600) two tracks, or one with the one card per
   row setting; at 601 to 768 auto-filled 170px tracks, a phone setting no
   longer applies. */
function gridCols(cs: CSSStyleDeclaration, contentW: number): number {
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

/* `prevSizeW` is the `sizeW` of the layout this one replaces, which is how the
   sizing width carries from one relayout to the next (see sizingWidth). The
   row's live width still places the cards: only their size is held. */
export function computeLayout(
  root: HTMLElement,
  count: number,
  zoomIndex: number,
  prevSizeW?: number,
): GridLayout {
  const cs = getComputedStyle(root)
  const padL = numeric(cs.paddingLeft)
  const padR = numeric(cs.paddingRight)
  const padT = numeric(cs.paddingTop)
  const padB = numeric(cs.paddingBottom)
  const boxW = root.clientWidth
  const contentW = Math.max(1, boxW - padL - padR)
  const sizeW = sizingWidth(prevSizeW, contentW)
  const isGrid = cs.display.indexOf('grid') >= 0

  if (isGrid) {
    const cols = Math.max(1, gridCols(cs, contentW))
    const gapX = numeric(cs.columnGap)
    const gapY = numeric(cs.rowGap) || gapX
    const cardW = Math.max(1, (sizeW - gapX * (cols - 1)) / cols)
    const cardH = cardHeightFor(cardW)
    const rows = Math.max(1, Math.ceil(count / cols))
    return {
      cols,
      rows,
      cardW,
      cardH,
      sizeW,
      pitchX: cardW + gapX,
      pitchY: cardH + gapY,
      originX: padL,
      originY: padT,
      totalH: padT + rows * cardH + (rows - 1) * gapY + padB,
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
  const usable = Math.max(preferred + CONTAINER_PADDING, sizeW)
  const cols = Math.max(1, Math.ceil((usable - CONTAINER_PADDING) / preferred))
  const cardW = Math.max(1, calculateCardWidth(usable, preferred))
  const cardH = cardHeightFor(cardW)
  const pitchX = cardW + CARD_MARGIN
  const pitchY = cardH + CARD_MARGIN
  /* justify-content: center, with each card carrying a 5px margin. The slack
     is CONTAINER_PADDING when the cards are sized from the live row, and more
     while a widening is being held, so it is derived from the live width
     rather than assumed. */
  const originX = padL + (contentW - cols * pitchX) / 2 + CARD_MARGIN / 2
  const originY = padT + CARD_MARGIN / 2
  const rows = Math.max(1, Math.ceil(count / cols))
  return {
    cols,
    rows,
    cardW,
    cardH,
    sizeW,
    pitchX,
    pitchY,
    originX,
    originY,
    totalH: padT + rows * pitchY + padB,
    boxW,
    mode: 'flex',
  }
}

export function cellRect(l: GridLayout, i: number): { x: number; y: number } {
  const row = Math.floor(i / l.cols)
  const col = i % l.cols
  return { x: l.originX + col * l.pitchX, y: l.originY + row * l.pitchY }
}
