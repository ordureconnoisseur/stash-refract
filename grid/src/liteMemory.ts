import type { Application, Renderer, Texture, TextureSource } from 'pixi.js'

/* LITE MODE KEEPS A BAKED PICTURE IN ONE PLACE: THE GPU.

   Every card picture, plate and frame on the canvas pages is drawn once with
   the 2D canvas and handed to Pixi as a texture, and Pixi keeps that canvas
   as the texture's source for as long as the texture lives. So each texture
   was held twice: the copy on the GPU that is drawn, and the canvas that is
   never looked at again, which in Chrome is a second GPU-side image plus its
   share of the tab's memory. Measured on a 600-card library with full-size
   pictures, lite, at the end of a browse of the lists and pages: 595 such
   canvases, 299 MB of the tab's memory and 402 MB of the GPU process's shared
   images, against 147 MB of textures actually in use
   (refract-notes/lite-2026-12).

   In lite a canvas is let go (sized to nothing, which frees its pixels) the
   moment Pixi has copied it to the GPU. Two kinds of texture must keep theirs:
   the ones whose canvas is redrawn in place (the hover previews and the
   scrubber, which say so with `keepCanvas`), and every texture after the GPU
   loses its context, because Pixi rebuilds each texture from its source when
   the context comes back. The second is answered by the `onRestored` callback:
   the renderer bakes everything again, as it does for a new card size.

   Pixi's texture system is patched on the one renderer it is given, not on
   its class: `onSourceUpdate` is the method that uploads a source (first use
   and every `update`), and the texture system registers it as each source's
   update listener when the source is first used, so the instance's own
   property is the one that runs. pixi.js is pinned to one exact version in
   every package.json. */

const live = new WeakSet<object>()

/** A texture whose canvas is redrawn in place: never let its canvas go. */
export function keepCanvas<T extends Texture>(tex: T): T {
  live.add(tex.source)
  return tex
}

/** True when lite let this texture's canvas go after its upload. */
export function canvasReleased(tex: Texture): boolean {
  const cv = tex.source?.resource as unknown
  return typeof HTMLCanvasElement !== 'undefined' && cv instanceof HTMLCanvasElement && cv.width === 0 && cv.height === 0
}

/* The brightness of a texture whose canvas lite has let go, read back from
   the GPU instead: the scene grid's hover preview asks for its cover's once,
   on hover (grid-scenes renderer.ts, coverLum). The mean of a 32 by 18 grid of
   points with the Rec. 709 weights, which is what plate.ts `meanLuminance`
   gets from the canvas; a transparent pixel counts as black in both. -1 when
   it cannot be read. */
export function textureLuminance(renderer: Renderer, tex: Texture): number {
  try {
    const { pixels, width, height } = renderer.extract.pixels(tex)
    if (!width || !height) return -1
    const COLS = 32
    const ROWS = 18
    let sum = 0
    for (let j = 0; j < ROWS; j++) {
      const y = Math.min(height - 1, Math.floor(((j + 0.5) * height) / ROWS))
      for (let i = 0; i < COLS; i++) {
        const x = Math.min(width - 1, Math.floor(((i + 0.5) * width) / COLS))
        const o = (y * width + x) * 4
        sum += 0.2126 * pixels[o] + 0.7152 * pixels[o + 1] + 0.0722 * pixels[o + 2]
      }
    }
    return sum / (COLS * ROWS)
  } catch {
    return -1
  }
}

export class CanvasRelease {
  /** canvases let go so far, for the probes */
  released = 0

  /* `isLite` is asked at each upload, so a renderer kept between visits
     follows the setting without telling this. `onRestored` runs when the
     context comes back after canvases were let go: the owner drops its
     textures and bakes them again. Pixi's own listener was added at init, so
     by then it has already emptied its texture table. */
  constructor(app: Application, isLite: () => boolean, onRestored: () => void) {
    const sys = (app.renderer as unknown as { texture?: { onSourceUpdate?: (s: TextureSource) => void } }).texture
    const upload = sys?.onSourceUpdate
    if (!sys || typeof upload !== 'function') return
    sys.onSourceUpdate = (s: TextureSource): void => {
      upload.call(sys, s)
      if (live.has(s) || !isLite()) return
      const cv = s.resource as unknown
      if (typeof HTMLCanvasElement === 'undefined' || !(cv instanceof HTMLCanvasElement)) return
      if (cv.width === 0 && cv.height === 0) return
      cv.width = 0
      cv.height = 0
      this.released++
    }
    ;(app.canvas as HTMLCanvasElement).addEventListener('webglcontextrestored', () => {
      if (this.released > 0) onRestored()
    })
  }
}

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

/* Card pictures are baked at the device's pixels, at most two, outside lite
   (`normal`; the entity grids bake at two at least, plate.ts bakeThumb); at
   one in lite, which on a 2x screen is a quarter of the memory and of the
   resize work, and softer pictures (approved for lite only). Frames, plates
   and text keep their resolution. */
export function pictureRes(lite: boolean, normal = Math.min(window.devicePixelRatio || 1, 2)): number {
  return lite ? 1 : normal
}

/* LITE BAKES ON THE CPU.

   A bake canvas on the GPU (Chrome's default for a 2D canvas) sends every
   picture drawn into it through Chrome's GPU picture cache: the picture is
   decoded, uploaded to the GPU process and kept there after the bake, in
   case it is drawn again. Measured on 600 seed pictures in lite: 150 MB of
   that cache at 1x and 246 MB at 2x in the GPU process, for pictures that
   are never drawn again (the texture is the copy that is drawn). A canvas
   asked for with `willReadFrequently` is drawn on the CPU instead, where
   the decode goes through Chrome's small fixed-size picture cache, and
   the finished canvas is handed to WebGL as plain memory and then let go
   (CanvasRelease). Lite only: outside lite nothing changes. */
function liteOn(): boolean {
  try {
    return document.body.classList.contains('refract-lite')
  } catch {
    return false
  }
}

const CPU: CanvasRenderingContext2DSettings = { willReadFrequently: true }

/** The 2D context for a canvas that is baked once into a texture. */
export function bakeContext(c: HTMLCanvasElement): CanvasRenderingContext2D | null {
  return c.getContext('2d', liteOn() ? CPU : undefined)
}
