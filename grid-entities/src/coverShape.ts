/* ── group covers, by shape ────────────────────────────────────────────
   A group's cover can be a DVD poster (tall) or a landscape still (wide),
   and a library tends to keep one kind. Refract used to crop every cover
   into a tall 2:3 box, so a library of landscape covers showed a thin
   middle slice of each. Now each list picks its box from its own covers:

     - a cover is LANDSCAPE when it is at least as wide as it is tall;
     - wide 16:9 boxes when landscape covers are a strict majority, else
       tall 2:3 boxes (a tie goes tall, as the boxes always were);
     - a group with no cover of its own (Stash's film icon, its URL ends
       `default=true`) is not counted.

   Every card on the page then has the same box, and each cover is drawn
   into it by `fills` (plate.ts, bakeThumb): one close to the box's shape
   fills it, cropped as before; any other is drawn whole over a blurred,
   darkened copy of itself.

   WHEN THE SHAPE IS DECIDED. The box sets every card's height, so it has
   to be known before the grid draws its first card, and it is never
   changed after: a mount keeps the shape it started with, so no card moves
   when the covers come in. (While it is still open, the grid's first
   measure takes `lean`, the run's best guess, only to place the page
   below it; nothing is drawn on it. grid.ts, start.) Covers' sizes are not
   in Stash's data, so they come from three places, best first:

     1. What this browser has seen. Every cover the grids load is noted
        here (its group, its picture's stamp, its shape), so a list seen
        before, or made of groups seen on another list, decides at once.
     2. Its covers, asked for now. A picture's size is known as soon as
        its header is in, long before it has loaded, so the first page's
        covers are asked for while the canvas starts up (which takes as
        long the first time a list is opened), and the list decides when
        no answer still to come could change the outcome. The probe gives
        each picture up once its size is known, so a phone does not
        download a whole page of covers it is not showing.
     3. When the covers are slower than that, this list's last shape, then
        the covers that have answered, then the shape most covers this
        browser has seen have, then tall. The probe carries on and its
        answer is kept for the next visit.

   "Slower than that" is when the canvas is ready to draw (or, when it was
   ready to begin with, SHAPE_GRACE in grid.ts after the list mounted). The
   canvas's start is a long run of work the first time a grid opens, and
   the covers' answers queue up behind it, so unless the list has a last
   shape, they are let in for one turn of the page's tasks before the
   guess (`until`). Only a list whose covers this browser has not seen
   enough of pays for that turn; a list seen before, or made of groups
   seen elsewhere, decides at once.

   A list is its page's address less the page number and the display
   settings (`listKey`), so the next page of a list keeps the shape its
   first page decided and paging never changes the card size. */

export type Shape = 'wide' | 'tall'

/** A cover within this fraction of its box's ratio fills the box. */
export const FILL_WITHIN = 0.2

/** Whether a picture of ratio `ar` fills a box of ratio `boxAr` (cropped
    as a cover) rather than being drawn whole over its own backdrop. */
export function fills(ar: number, boxAr: number): boolean {
  if (!(ar > 0) || !(boxAr > 0)) return true
  return Math.abs(ar - boxAr) / boxAr < FILL_WITHIN
}

/** At least as wide as tall. */
export function isLandscape(w: number, h: number): boolean {
  return w >= h
}

/** How many covers decide a list: the first ones on its page, in order.
    Stash's own page size for a list, so a page of the usual size is
    counted whole. */
export const SAMPLE = 40

/** The probes for this many covers, the first on the page, are let finish
    loading, since the grid is about to show them and takes them from the
    browser's cache; the rest are given up once their size is known. */
const KEEP = 12

/** The shape `land` landscape and `poster` tall covers give a list once no
    answer from the `unknown` ones still to come could change it, else
    null. With nothing to count, tall. */
export function settledShape(land: number, poster: number, unknown = 0): Shape | null {
  const n = land + poster + unknown
  if (land * 2 > n) return 'wide'
  if (poster * 2 >= n) return 'tall'
  return null
}

/** The shape the covers known so far give. */
export function shapeOf(land: number, poster: number): Shape {
  return land * 2 > land + poster ? 'wide' : 'tall'
}

/** Stash's own front-image URL for a group with no picture of its own. */
export function isDefaultCover(url: string): boolean {
  return /[?&]default=true(?:&|$)/.test(url)
}

/** What a cover is remembered by: the group and its picture's stamp, which
    Stash changes whenever the picture does. A URL of some other form is
    remembered whole. */
export function coverKey(url: string): string {
  const id = /\/group\/(\d+)\/frontimage/.exec(url)
  if (!id) return url
  const t = /[?&]t=(\d+)/.exec(url)
  return id[1] + '@' + (t ? t[1] : '')
}

/** The list a page shows: its path, and its query less the page number,
    the page size, the zoom and the display mode. */
export function listKey(pathname: string, search: string): string {
  const keep: string[] = []
  for (const part of search.replace(/^\?/, '').split('&')) {
    if (!part) continue
    const name = decodeURIComponent(part.split('=')[0] || '')
    if (name === 'p' || name === 'perPage' || name === 'z' || name === 'disp') continue
    keep.push(part)
  }
  keep.sort()
  return pathname.replace(/\/+$/, '') + (keep.length ? '?' + keep.join('&') : '')
}

/** The page number a list's address says, 1 when it says none. */
export function pageOf(search: string): number {
  const m = /[?&]p=(\d+)/.exec(search)
  const n = m ? Number(m[1]) : 1
  return n >= 1 ? n : 1
}

/* ── what this browser has seen ─────────────────────────────────────── */

const STORE = 'refract-group-covers'
/* About 20 bytes a cover: a few thousand covers is well under 100 KB. */
const MAX_COVERS = 4000
const MAX_LISTS = 300

interface Memory {
  /** cover key to 1 (landscape) or 0 (tall), oldest first */
  covers: Map<string, 0 | 1>
  /** list key to its shape, oldest first */
  lists: Map<string, Shape>
}

let memory: Memory | null = null
let saveTimer = 0
let flushHooked = false

function load(): Memory {
  if (memory) return memory
  memory = { covers: new Map(), lists: new Map() }
  try {
    const raw = window.localStorage.getItem(STORE)
    const j = raw ? (JSON.parse(raw) as { v?: number; c?: Record<string, number>; l?: Record<string, string> }) : null
    if (j && j.v === 1) {
      for (const [k, v] of Object.entries(j.c ?? {})) memory.covers.set(k, v ? 1 : 0)
      for (const [k, v] of Object.entries(j.l ?? {})) if (v === 'wide' || v === 'tall') memory.lists.set(k, v)
    }
  } catch {
    /* no storage, or not ours: start empty */
  }
  return memory
}

function save(): void {
  saveTimer = 0
  if (!memory) return
  try {
    const c: Record<string, number> = {}
    for (const [k, v] of memory.covers) c[k] = v
    const l: Record<string, string> = {}
    for (const [k, v] of memory.lists) l[k] = v
    window.localStorage.setItem(STORE, JSON.stringify({ v: 1, c, l }))
  } catch {
    /* full or refused: kept for this visit only */
  }
}

function saveSoon(): void {
  if (!flushHooked) {
    flushHooked = true
    try {
      window.addEventListener('pagehide', () => {
        if (saveTimer) {
          window.clearTimeout(saveTimer)
          save()
        }
      })
    } catch {
      /* ignore */
    }
  }
  if (!saveTimer) saveTimer = window.setTimeout(save, 1000)
}

function touch<V>(map: Map<string, V>, key: string, value: V, max: number): boolean {
  const had = map.get(key)
  if (had === value) return false
  map.delete(key)
  map.set(key, value)
  while (map.size > max) {
    const first = map.keys().next().value as string
    map.delete(first)
  }
  return true
}

/** A cover's shape, from a picture of it that has loaded. */
export function noteCover(url: string, w: number, h: number): void {
  if (!url || !(w > 0) || !(h > 0) || isDefaultCover(url)) return
  const m = load()
  if (touch(m.covers, coverKey(url), isLandscape(w, h) ? 1 : 0, MAX_COVERS)) saveSoon()
}

function knownLandscape(url: string): boolean | null {
  const v = load().covers.get(coverKey(url))
  return v === undefined ? null : v === 1
}

function rememberList(key: string, shape: Shape): void {
  if (touch(load().lists, key, shape, MAX_LISTS)) saveSoon()
}

/* The shape most covers this browser has seen have, or null when it has
   seen none. */
function libraryShape(): Shape | null {
  const m = load()
  if (!m.covers.size) return null
  let land = 0
  for (const v of m.covers.values()) land += v
  return shapeOf(land, m.covers.size - land)
}

/* ── the decision ───────────────────────────────────────────────────── */

/** How a mount's shape was arrived at, for the harness. */
export type ShapeHow =
  | 'covers' // its covers, all from what this browser had seen
  | 'probe' // its covers, some asked for during start-up
  | 'list' // a later page of a list whose shape is kept
  | 'last' // the covers were slow: this list's last shape
  | 'partial' // ... the covers that had answered
  | 'seen' // ... the shape of the covers this browser has seen
  | 'default' // ... nothing known: tall

export interface ShapeState {
  shape: Shape | null
  how: ShapeHow | null
  /** covers counted: landscape, tall, still unknown, failed */
  land: number
  poster: number
  unknown: number
  failed: number
  /** ms from the start of the decision to the decision */
  waited: number
  /** what all the covers said once the probe finished, when it did */
  later: Shape | null
  /** ms the grid's first measure waited for the shape after its canvas
      was ready (0 when the shape came first; null when nothing waited) */
  held: number | null
}

/** Starts deciding a list's shape from its covers' URLs (in page order;
    null for a group with no picture URL at all). */
export class ShapeRun {
  readonly key: string
  private land = 0
  private poster = 0
  private failed = 0
  private pending = new Set<string>()
  private t0 = performance.now()
  private decided: Shape | null = null
  private how: ShapeHow | null = null
  private waited = 0
  private later: Shape | null = null
  /** set by the grid: see ShapeState.held */
  held: number | null = null
  private wake: (() => void) | null = null
  private poll = 0
  private probes = new Map<HTMLImageElement, string>()
  private kept = new Set<HTMLImageElement>()
  /** the first KEEP covers on the page */
  private first: Set<string>
  /** whether this mount's answer is the list's to keep */
  private keeps: boolean

  constructor(urls: (string | null | undefined)[], key: string, page: number) {
    this.key = key
    const sample: string[] = []
    const seen = new Set<string>()
    for (const u of urls) {
      if (!u || isDefaultCover(u)) continue
      const k = coverKey(u)
      if (seen.has(k)) continue
      seen.add(k)
      sample.push(u)
      if (sample.length >= SAMPLE) break
    }
    this.first = new Set(sample.slice(0, KEEP))
    const kept = load().lists.get(key)
    this.keeps = page <= 1 || !kept
    if (!this.keeps && kept) {
      this.decide(kept, 'list')
      return
    }
    for (const u of sample) {
      const v = knownLandscape(u)
      if (v === null) this.pending.add(u)
      else if (v) this.land++
      else this.poster++
    }
    const now = settledShape(this.land, this.poster, this.pending.size)
    if (now) {
      this.decide(now, 'covers')
      this.finish(now)
    }
  }

  /** The shape when it is already known, else null. */
  get shape(): Shape | null {
    return this.decided
  }

  /** Resolves to the shape: as soon as the covers settle it, or once
      `ready` has resolved and `grace` ms have passed since the run began,
      whichever is first; then the best guess (`lean`). Covers still out
      at that point are asked for until they answer, for the next visit. */
  until(ready: Promise<unknown>, grace: number): Promise<Shape> {
    if (this.decided) return Promise.resolve(this.decided)
    this.probe()
    return new Promise<Shape>((resolve) => {
      let isReady = false
      let timerDone = false
      /* Read from the clock as well as the timer below: the canvas's start
         can hold the page past the grace without a break for the timer,
         and then the shape is due the moment it is ready, with no wait for
         the timer's turn. (The timer still counts on its own, since a
         timer may fire a little before the clock says it is due.) */
      const graceDone = (): boolean => timerDone || performance.now() - this.t0 >= grace
      /* the one turn of the page's tasks below: not yet, under way, over */
      let turn: 'no' | 'waiting' | 'done' = 'no'
      const check = (): void => {
        const due = isReady && graceDone()
        /* sizes that came in since the last look count before a guess */
        if (!this.decided && due) this.sweep()
        if (this.decided) resolve(this.decided)
        else if (due) {
          /* Unless the list has a shape of its own from before, the
             answers the canvas's start held up are let in first: one turn
             of the page's tasks. That turn costs something, since the
             browser may paint the page without its cards in it, and the
             cards then come later (by about 100 ms, measured on a loaded
             machine), but a guess from the covers that happened to answer
             first, or from other lists, can give a list the wrong shape
             for as long as it is open. A list's own last shape is the one
             it showed before, so it is taken at once. */
          if (turn === 'waiting') return
          if (turn === 'no' && this.pending.size && this.lean()[1] !== 'last') {
            /* only an answer that settles it, or the turn's end, decides */
            turn = 'waiting'
            window.setTimeout(() => {
              turn = 'done'
              check()
            }, 0)
            return
          }
          resolve(this.guess())
        } else return
        this.wake = null
      }
      this.wake = check
      const go = (): void => {
        isReady = true
        check()
      }
      void ready.then(go, go)
      window.setTimeout(
        () => {
          timerDone = true
          check()
        },
        Math.max(0, grace - (performance.now() - this.t0)),
      )
    })
  }

  state(): ShapeState {
    return {
      shape: this.decided,
      how: this.how,
      land: this.land,
      poster: this.poster,
      unknown: this.pending.size,
      failed: this.failed,
      waited: Math.round(this.waited),
      later: this.later,
      held: this.held === null ? null : Math.round(this.held),
    }
  }

  /** The grid is going: nothing waits on the run any more. Covers still
      out finish, for the next visit. */
  drop(): void {
    this.wake = null
  }

  private decide(shape: Shape, how: ShapeHow): void {
    if (this.decided) return
    this.decided = shape
    this.how = how
    this.waited = performance.now() - this.t0
    /* Nothing waits on the covers still out any more: their load events
       are soon enough. */
    this.stopPoll()
  }

  private stopPoll(): void {
    if (this.poll) {
      window.clearInterval(this.poll)
      this.poll = 0
    }
  }

  /** The shape the run would guess now, and how, deciding nothing. */
  lean(): [Shape, ShapeHow] {
    if (this.decided) return [this.decided, this.how as ShapeHow]
    const last = load().lists.get(this.key)
    if (last) return [last, 'last']
    /* the covers known so far, when any are */
    if (this.land + this.poster > 0) return [shapeOf(this.land, this.poster), 'partial']
    const seen = libraryShape()
    return seen ? [seen, 'seen'] : ['tall', 'default']
  }

  private guess(): Shape {
    const [shape, how] = this.lean()
    this.decide(shape, how)
    return shape
  }

  /* Each unknown cover asked for, its size read as soon as the browser
     has it. */
  private probe(): void {
    if (!this.pending.size || this.probes.size) return
    for (const url of this.pending) {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => this.answer(img)
      img.onerror = () => this.answer(img)
      this.probes.set(img, url)
      if (this.kept.size < KEEP && this.first.has(url)) this.kept.add(img)
      img.src = url
    }
    /* A picture's size is known once its header is in, which is well
       before its load event on a large cover or a slow link; looked for
       every 16 ms while any is out. */
    this.poll = window.setInterval(() => this.sweep(), 16)
  }

  private sweep(): void {
    for (const img of [...this.probes.keys()]) {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) this.answer(img)
    }
  }

  private answer(img: HTMLImageElement): void {
    const url = this.probes.get(img)
    if (url === undefined) return
    /* read before the request is let go, which empties the picture */
    const w = img.naturalWidth
    const h = img.naturalHeight
    this.letGo(img)
    if (!this.pending.delete(url)) return
    if (w > 0 && h > 0) {
      noteCover(url, w, h)
      if (isLandscape(w, h)) this.land++
      else this.poster++
    } else this.failed++
    const s = settledShape(this.land, this.poster, this.pending.size)
    if (s && !this.decided) this.decide(s, 'probe')
    /* Settled, the covers still out cannot change the answer: they are let
       go, and the grid loads the ones it shows. */
    if (s) this.finish(s)
    else if (!this.pending.size) this.finish(shapeOf(this.land, this.poster))
    this.wake?.()
  }

  /* Its size is all a probe wanted. Letting go of the request stops the
     download where nothing else is loading the same picture (a phone shows
     four cards of forty); where the grid is loading it too, that load
     carries on. One of the first covers is let finish instead, for the grid
     to take from the cache: given up, it was fetched again from the start
     a moment later. */
  private letGo(img: HTMLImageElement): void {
    this.probes.delete(img)
    img.onload = null
    img.onerror = null
    if (!this.kept.delete(img)) img.removeAttribute('src')
  }

  private finish(final: Shape): void {
    this.stopPoll()
    for (const img of [...this.probes.keys()]) this.letGo(img)
    if (this.later) return
    this.later = final
    /* a list whose covers all failed has said nothing worth keeping */
    if (this.keeps && this.land + this.poster > 0) rememberList(this.key, final)
  }
}
