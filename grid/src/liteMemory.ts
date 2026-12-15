/* HOW MANY PICTURES LITE KEEPS: what the grid has mounted, and a margin.

   Each cache keeps its pictures after their cards scroll away, so scrolling
   back finds them baked. Outside lite that is up to 150 a kind (fewer for big
   cards), several screens of them; lite keeps what is mounted (the view and
   the grids' 500 px band above and below it, BUFFER in each grid.ts) and two
   rows more. A picture a mounted card holds is never evicted, so the number
   only limits the ones nobody is showing. Scrolling back further than that
   loads the picture again, from the browser's cache. */
export const LITE_BAND = 500

export function liteCacheMax(viewW: number, viewH: number, cardW: number, cardH: number): number {
  const cols = Math.max(1, Math.ceil(Math.max(1, viewW) / Math.max(1, cardW)))
  const rows = Math.max(1, Math.ceil((Math.max(1, viewH) + 2 * LITE_BAND) / Math.max(1, cardH))) + 2
  return Math.max(12, cols * rows)
}

/* A home row is one line of cards that pages sideways: lite keeps the page
   in view and one either side of it. */
export function liteRowCacheMax(viewW: number, cardW: number): number {
  return Math.max(12, 3 * Math.ceil(Math.max(1, viewW) / Math.max(1, cardW)))
}
