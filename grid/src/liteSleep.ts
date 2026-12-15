import type { Application, Ticker } from 'pixi.js'

/* LITE'S FRAME LOOPS SLEEP AT REST. Shared by every canvas; each bundle
   compiles its own copy.

   Every grid and every home row runs a requestAnimationFrame loop for as long
   as it is on the page, and once any Pixi application exists Pixi's own
   system ticker runs one more, on every page, for its scheduler. In lite at
   rest (ae8a31f, lite-big, refract-notes/lite-2026-12) none of them found
   anything to do, but a pending callback is enough for Chrome to make a frame
   on every display frame: 60 to 181 callbacks a second, 16 to 35 ms of main
   thread a second, on a page nobody was touching.

   So in lite a loop that has drawn nothing, moved nothing and has no work
   waiting for QUIET frames in a row stops asking for frames. Anything that can
   change the page wakes it: the page's own input (scroll, wheel, pointer, keys,
   touch, resize, focus), the controller's own entry points (new data,
   selection, size, look) and its renderer's work arriving (a picture loaded).
   Some changes arrive from a fetch nobody is counting (a card's back, a
   flag), so a sleeping loop also looks four times a second: one frame's
   work, run from a timer, which makes no frame unless it finds something to
   draw, and the loop runs again if it did. That bounds a missed wake to a
   quarter of a second and costs a few hundredths of a millisecond a look.
   Outside lite nothing changes: the loop asks for every frame, as before. */
const QUIET = 30
const PROBE_MS = 250

const loops = new Set<FrameLoop>()
let listening = false

function wakeAll(): void {
  for (const l of loops) l.wake()
}

function listen(): void {
  if (listening) return
  listening = true
  const o = { capture: true, passive: true }
  for (const ev of ['scroll', 'wheel', 'pointermove', 'pointerdown', 'pointerup', 'keydown', 'touchstart', 'resize', 'focus']) {
    window.addEventListener(ev, wakeAll, o)
  }
  document.addEventListener('visibilitychange', wakeAll)
}

export class FrameLoop {
  private raf = 0
  private timer = 0
  private quiet = 0
  private on = false
  /** Frames asked for, for the measuring harness and the tests. */
  frames = 0
  /** Times the loop went to sleep. */
  sleeps = 0

  private readonly body: () => boolean
  private readonly lite: () => boolean

  /* `body` is one frame's work and says whether it did or still has anything
     to do; `lite` is read at the end of every frame, so a flip of the switch
     takes effect on the next. */
  constructor(body: () => boolean, lite: () => boolean) {
    this.body = body
    this.lite = lite
  }

  get asleep(): boolean {
    return this.on && this.raf === 0
  }

  start(): void {
    if (this.on) return
    this.on = true
    loops.add(this)
    listen()
    this.quiet = 0
    this.request()
  }

  stop(): void {
    this.on = false
    loops.delete(this)
    if (this.raf) window.cancelAnimationFrame(this.raf)
    this.raf = 0
    window.clearTimeout(this.timer)
    this.timer = 0
  }

  /** Something changed: run frames again, from the next display frame. */
  wake = (): void => {
    if (!this.on) return
    this.quiet = 0
    if (this.raf) return
    window.clearTimeout(this.timer)
    this.timer = 0
    this.request()
  }

  private request(): void {
    this.frames++
    this.raf = window.requestAnimationFrame(this.tick)
  }

  private tick = (): void => {
    this.raf = 0
    if (!this.on) return
    /* Asked for first, so a throw in the body does not end the loop. */
    this.request()
    const busy = this.body()
    if (busy || !this.lite()) {
      this.quiet = 0
      return
    }
    if (++this.quiet < QUIET) return
    window.cancelAnimationFrame(this.raf)
    this.raf = 0
    this.frames--
    this.sleeps++
    this.arm()
  }

  private arm(): void {
    this.timer = window.setTimeout(this.probe, PROBE_MS)
  }

  private probe = (): void => {
    this.timer = 0
    if (!this.on || this.raf) return
    let busy = true
    try {
      busy = this.body() || !this.lite()
    } finally {
      if (busy) this.wake()
      else this.arm()
    }
  }
}

/* Pixi's system ticker (its scheduler's clock, started by every renderer's
   init) is held in lite: Refract turns Pixi's pointer events off, and the
   scheduler's one task here, freeing the GPU data of things not drawn for a
   minute, is not worth a frame on every display frame. Reached through an
   application's own ticker, whose class it is, so the shared bundle needs no
   new export. Outside lite it runs as Pixi starts it. */
export function holdSystemTicker(app: Application, lite: boolean): void {
  try {
    const own = app.ticker as Ticker | undefined
    const system = own && (own.constructor as unknown as { system?: Ticker }).system
    if (!system) return
    if (lite) {
      system.autoStart = false
      if (system.started) system.stop()
    } else if (!system.started) {
      system.autoStart = true
      system.start()
    }
  } catch {
    /* no ticker yet, nothing to hold */
  }
}
