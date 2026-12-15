/* Refract's own desktop top bar.

   Stash's navbar stays mounted, hidden (the "decoy"): React keeps rendering
   it and plugins keep adding to it exactly as they always have. One
   MutationObserver on it, batched to one pass per animation frame, copies
   what is there into a bar Refract draws itself, in a shadow root no page or
   plugin stylesheet reaches.

   If anything here fails (three errors in ten seconds, or the first render),
   the bar takes itself away and Stash's bar comes back, styled by
   02_navbar.css as before. The "Top bar" switch does the same on purpose. */

import { getBridge, switchOn, EVENT, STATE_KEY, SWITCH_KEY, type Bridge } from './bridge'
import { harvest } from './harvest'
import { Bar } from './bar'
import { PROPS, touched } from './lift'
import { forgetIcons } from './icons'

const DECOY = 'refract-tb-decoy'
const PENDING = 'refract-tb-pending'
const OURS = ['refract-tb-aligned', 'refract-tb-lifted']

const stats = {
  /* MutationObserver callbacks on Stash's bar, and the records in them. */
  callbacks: 0,
  records: 0,
  /* Callbacks made only of the bar's own writes (a lifted item). */
  ignored: 0,
  /* Passes run (each one harvest + render), and passes that shared a frame. */
  passes: 0,
  sameFrame: 0,
  passMs: 0,
  maxPassMs: 0,
  renders: 0,
  layouts: 0,
  errors: 0,
  watchdog: 0,
  reattached: 0,
  mounts: 0,
}

let bridge: Bridge | null = null
let bar: Bar | null = null
let nav: Element | null = null
let failed = false
let raf = 0
let lastFrame = -1
let errs: number[] = []
let watchdog = 0
const narrow = matchMedia('(max-width: 900px)')

function clearPending(): void {
  document.documentElement.classList.remove(PENDING)
}

function want(): boolean {
  return !failed && !!bridge && switchOn() && !!document.body && document.body.classList.contains('stash-liquid-glass') && !narrow.matches
}

function findNav(): Element | null {
  return document.querySelector('nav.top-nav')
}

/* ── Watching Stash's bar ──────────────────────────────────────────── */

function sameClasses(a: string | null, b: string | null, ignore: string[]): boolean {
  const norm = (s: string | null) =>
    (s || '')
      .split(/\s+/)
      .filter((c) => c && ignore.indexOf(c) === -1)
      .sort()
      .join(' ')
  return norm(a) === norm(b)
}

const scratch = document.createElement('i')
function styleSansOurs(s: string | null): string {
  scratch.setAttribute('style', s || '')
  for (const p of PROPS) scratch.style.removeProperty(p)
  return scratch.style.cssText
}

/* A record the bar caused itself: the decoy class on the nav, or a lifted
   item's position. Anything else on those same elements still counts. */
function ours(r: MutationRecord): boolean {
  if (r.type !== 'attributes') return false
  const el = r.target as Element
  if (r.attributeName === 'class') {
    if (el === nav) return sameClasses(r.oldValue, el.getAttribute('class'), [DECOY])
    return touched.has(el) && sameClasses(r.oldValue, el.getAttribute('class'), OURS)
  }
  if (r.attributeName === 'style') {
    return touched.has(el) && styleSansOurs(r.oldValue) === styleSansOurs(el.getAttribute('style'))
  }
  return false
}

const navObs = new MutationObserver((recs) => {
  stats.callbacks++
  stats.records += recs.length
  if (recs.every(ours)) {
    stats.ignored++
    return
  }
  schedule()
})

/* Stash replacing its bar outright (a route with a different layout). */
const parentObs = new MutationObserver(() => {
  if (nav && !nav.isConnected) schedule()
})

/* Some of Refract's own code sets the body's class to what it already was,
   many times a second while the bar churns: only a real change counts. */
let bodyClass = ''
const bodyObs = new MutationObserver(() => {
  const now = document.body.className
  if (now === bodyClass) return
  bodyClass = now
  /* A body class can change what a theme's masks draw: read icons afresh at
     the next pass, without making one just for this. */
  forgetIcons()
  if (bar) bar.syncBody()
  if (want() !== !!bar) evaluate()
})

/* A stylesheet coming or going can change the icons a theme draws with
   masks. The title changing with the route does not. */
const headObs = new MutationObserver((recs) => {
  if (!bar) return
  for (const r of recs) {
    const t = r.target as Element
    if (t.nodeName === 'TITLE' || (t.parentElement && t.parentElement.nodeName === 'TITLE')) continue
    /* video.js writes the player's size into a style of its own when a
       video starts or the player resizes: it draws no icons, and a pass
       here measures every button on the bar. */
    const own = t.nodeType === 1 ? t : t.parentElement
    if (own && own.nodeName === 'STYLE' && own.classList.contains('vjs-styles-dimensions')) continue
    if (r.type === 'childList' && t === document.head) {
      const nodes = Array.from(r.addedNodes).concat(Array.from(r.removedNodes))
      if (!nodes.some((n) => n.nodeName === 'STYLE' || n.nodeName === 'LINK')) continue
    }
    forgetIcons()
    schedule()
    return
  }
})

/* The pass runs after the frame's layout and before its paint. harvest's
   computed display and the bar's measurements then read a page the browser
   has already laid out, where from the frame callback they laid it out
   early (about 16 style and 12 layout a desktop walk in Chromium) and the
   frame styled again whatever other frame callbacks wrote after. The frame
   callback only asks for it: a ResizeObserver given a target afresh
   delivers once, after that layout, and the callback lets the target go
   before the pass. It never observes from inside its own callback (a pass
   that schedules another waits for the next frame, as it always did), so
   there is no observer loop to report. A mutation between the frame
   callback and the layout joins the pass already waiting.

   The observer is made after the bar, in mount(). Observers deliver in the
   order they were made, so in a round where the bar's own observer has a
   size to report too it reads first, on the layout as it is, and the pass
   writes after it. Made before the bar, the pass wrote first and the bar's
   reads laid the page out again (about 12 a desktop walk). Until the bar is
   mounted the pass runs in the frame callback, as it did. */
let afterLayout = false
let settle: ResizeObserver | null = null

function makeSettle(): void {
  if (settle) settle.disconnect()
  afterLayout = false
  if (typeof ResizeObserver !== 'function') {
    settle = null
    return
  }
  const ro = new ResizeObserver(() => {
    ro.disconnect()
    afterLayout = false
    const t = document.timeline ? document.timeline.currentTime : null
    pass(typeof t === 'number' ? t : performance.now())
  })
  settle = ro
}

function schedule(): void {
  if (raf || afterLayout) return
  raf = requestAnimationFrame(frame)
}

function frame(ts: number): void {
  raf = 0
  if (!settle) {
    pass(ts)
    return
  }
  afterLayout = true
  settle.observe(document.documentElement)
}

function pass(ts: number): void {
  raf = 0
  if (!bar) {
    if (want()) evaluate()
    return
  }
  if (!nav || !nav.isConnected) {
    evaluate()
    return
  }
  const t0 = performance.now()
  stats.passes++
  if (ts === lastFrame) stats.sameFrame++
  lastFrame = ts
  try {
    if (!nav.classList.contains(DECOY)) nav.classList.add(DECOY)
    bar.update(harvest(nav, (bridge as Bridge).items, (bridge as Bridge).icons, bar.seeding))
  } catch (e) {
    error(e)
  }
  const dt = performance.now() - t0
  stats.passMs += dt
  if (dt > stats.maxPassMs) stats.maxPassMs = dt
}

/* ── Mounting ──────────────────────────────────────────────────────── */

function attach(n: Element): void {
  if (nav && nav !== n) nav.classList.remove(DECOY)
  nav = n
  n.classList.add(DECOY)
  navObs.disconnect()
  navObs.observe(n, { subtree: true, childList: true, attributes: true, characterData: true, attributeOldValue: true })
  parentObs.disconnect()
  if (n.parentNode) parentObs.observe(n.parentNode, { childList: true })
}

function mount(n: Element): void {
  if (bar && nav === n && bar.host.isConnected) return
  const first = !bar
  if (!bar) {
    bar = new Bar(bridge as Bridge, { error, stats })
    stats.mounts++
    makeSettle()
  }
  /* First in the page, so Tab reaches the bar before the page, as it reached
     Stash's bar. Body is not React's, so nothing moves it back. */
  if (!bar.host.isConnected) document.body.prepend(bar.host)
  attach(n)
  try {
    bar.update(harvest(n, (bridge as Bridge).items, (bridge as Bridge).icons, bar.seeding))
  } catch (e) {
    /* A bar that cannot draw itself once is not shown at all. */
    if (first) {
      fail(e)
      return
    }
    error(e)
  }
  clearPending()
}

function unmount(): void {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  if (settle) settle.disconnect()
  settle = null
  afterLayout = false
  navObs.disconnect()
  parentObs.disconnect()
  if (bar) {
    const b = bar
    bar = null
    try {
      b.destroy()
    } catch {
      /* it is going anyway */
    }
  }
  if (nav) nav.classList.remove(DECOY)
  nav = null
}

function evaluate(): void {
  try {
    if (want()) {
      const n = findNav()
      if (n) mount(n)
      else if (bar) unmount()
    } else {
      unmount()
      clearPending()
    }
  } catch (e) {
    fail(e)
  }
  if (!watchdog && !failed) watchdog = window.setInterval(check, 1500)
}

/* The watchdog: is everything still where it was put? */
function check(): void {
  stats.watchdog++
  if (failed) return
  if (bar && !bar.host.isConnected) {
    /* Something took the bar off the page. Put it back, but not for ever. */
    stats.reattached++
    if (stats.reattached > 5) {
      fail(new Error('the bar keeps being removed from the page'))
      return
    }
    document.body.prepend(bar.host)
  }
  if (bar && nav && !nav.isConnected) evaluate()
  else if (!bar && want() && findNav()) evaluate()
}

function error(e: unknown): void {
  stats.errors++
  const now = Date.now()
  errs = errs.filter((t) => now - t < 10000)
  errs.push(now)
  console.warn('[Refract] top bar:', e)
  if (errs.length >= 3) fail(e)
}

function fail(e: unknown): void {
  if (failed) return
  failed = true
  try {
    unmount()
  } catch {
    /* Stash's bar comes back below regardless */
  }
  const n = findNav()
  if (n) n.classList.remove(DECOY)
  clearPending()
  if (watchdog) clearInterval(watchdog)
  watchdog = 0
  console.warn("[Refract] The top bar stopped after an error; Stash's own bar is back.", e)
}

/* ── Wiring ────────────────────────────────────────────────────────── */

function onRoute(): void {
  if (bar) bar.route()
  schedule()
}

function onSettings(): void {
  if (!bridge) bridge = getBridge()
  if (bar) bar.reload()
  evaluate()
  schedule()
}

function start(): void {
  bridge = getBridge()
  window.addEventListener(EVENT, onSettings)
  window.addEventListener('storage', (e) => {
    if (e.key === STATE_KEY || e.key === SWITCH_KEY) onSettings()
  })
  narrow.addEventListener('change', () => evaluate())
  window.addEventListener('popstate', onRoute)
  const api = (window as unknown as { PluginApi?: { Event?: { addEventListener?: (t: string, f: () => void) => void } } }).PluginApi
  try {
    if (api && api.Event && api.Event.addEventListener) api.Event.addEventListener('stash:location', onRoute)
  } catch {
    /* older Stash: popstate and the bar's own mutations still cover it */
  }
  bodyClass = document.body.className
  bodyObs.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  if (document.head) headObs.observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'href', 'media'] })
  evaluate()
}

;(window as unknown as { __refractTopBar?: unknown }).__refractTopBar = {
  stats,
  get mounted() {
    return !!bar
  },
  get failed() {
    return failed
  },
  get bar() {
    return bar
  },
  pass: () => schedule(),
}

if (document.body) start()
else document.addEventListener('DOMContentLoaded', start, { once: true })
