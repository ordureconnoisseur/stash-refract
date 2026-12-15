import type { Application, RenderGroup } from 'pixi.js'
import { driveTicker, holdTicker } from './restCap'
import { holdSystemTicker } from './liteSleep'

/* LITE DRAWS ON DEMAND, ON EVERY CANVAS.

   Lite promises a page that sits still: no glow, no sheen, no float, nothing
   repainting while the reader is doing nothing. The canvas pages broke that
   without anyone deciding to. Every Pixi application starts its own ticker,
   and the ticker draws the whole stage on every display frame whether or not
   anything moved. The scene grid stops it in lite (`applyTickerMode` in
   grid-scenes/src/renderer.ts); the performer grid, the studio, tag, group
   and image grids and the home rows never did. Measured on 1.25.4, headless
   Chromium with software GL, a lite page at rest: home 108 WebGL draws a
   second and 1022 ms of main-thread work a second, performers 234 and 1020,
   studios 48 and 1003, the same as with lite off. 1.24.3, on DOM cards, sat
   near 1 ms a second on every one of those pages.

   The scene grid answers "did anything change" with a `markDirty` call at
   each site that changes its stage. This answers it from Pixi instead. Every
   change to a container (a move, an alpha, a tint, a visibility, a child added
   or removed) and every change to what a sprite or a graphic draws is queued
   on its render group for the next render, and the render empties the queue.
   A non-empty queue means exactly "the last frame drawn is out of date", so
   no change can be missed by a call site nobody remembered. Two things alter
   the picture without passing through that queue, and their owners call
   `markDirty`: a resize of the canvas, and a texture whose backing canvas was
   redrawn in place (the hover previews and the scrubber).

   The queues are Pixi internals, read here and never written. pixi.js is
   pinned to one exact version in every package.json, so they cannot change
   under this without someone choosing to move it. */

function changed(g: RenderGroup): boolean {
  if (g.structureDidChange || g.childrenRenderablesToUpdate.index > 0) return true
  const byDepth = g.childrenToUpdate
  for (const d in byDepth) if (byDepth[d].index > 0) return true
  for (const c of g.renderGroupChildren) if (changed(c)) return true
  return false
}

export class OnDemand {
  private lite = false
  private dirty = 0

  constructor(private readonly app: Application) {}

  /* Called after `app.init` and again whenever the card config is rebuilt,
     which is how a lite flip reaches a mounted canvas: `lite` is part of every
     bundle's config signature. Before init there is no ticker, and the call
     after init is the one that counts. The ticker never runs on its own loop
     in either mode: outside lite `draw` drives it (restCap.ts says why). */
  setLite(lite: boolean): void {
    const ticker = this.app.ticker
    if (!ticker) return
    holdTicker(ticker)
    holdSystemTicker(this.app, lite)
    if (lite && !this.lite) this.dirty = 2
    this.lite = lite
  }

  /* Something changed that the render queue cannot see. Two frames, the
     same as the scene grid's. */
  markDirty(): void {
    this.dirty = 2
  }

  /* The canvas moved this frame. Outside lite that lifts the rest cap for
     the frame; in lite the move is already in Pixi's queue, so it costs no
     extra draw. */
  markMoved(): void {
    if (!this.lite) this.dirty = 1
  }

  /* Once per controller frame, after everything that frame writes, so the
     picture drawn is this frame's. Outside lite the ticker draws (its
     listeners include the application's render); a frame marked dirty, such
     as one where the canvas moved, is drawn even at the rest cap. True when
     it drew (always, outside lite): the frame loop's "did anything" (liteSleep.ts). */
  draw(): boolean {
    if (!this.lite) {
      const ticker = this.app.ticker
      if (!ticker) return true
      const moved = this.dirty > 0
      this.dirty = 0
      driveTicker(ticker, moved)
      return true
    }
    const root = this.app.stage.renderGroup
    if (this.dirty === 0 && root && !changed(root)) return false
    if (this.dirty > 0) this.dirty--
    try {
      this.app.render()
    } catch {
      /* a context lost mid-session draws again on the next change */
    }
    return true
  }
}
