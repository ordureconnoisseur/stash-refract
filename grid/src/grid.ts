import { setFavorite } from './pluginApi'
import { computeLayout, type GridLayout } from './layout'
import { CardHandle, GridRenderer, type CardSubject } from './renderer'
import { HEART_RIGHT, HEART_SIZE, HEART_TOP } from './plate'
import { configSignature, readCardConfig, type CardConfig } from './settings'

/* The imperative half. React owns one div; everything inside it is this.

   SCROLL. The page scrolls natively, because Stash's toolbar, pager and
   keyboard all depend on it and because owning the page scroll to gain one
   frame of sync would be the plan's rejected approach 2 with the roles
   reversed. The canvas is one viewport-sized surface positioned inside the
   root by a transform we write once per frame from `window.scrollY`, read
   inside the requestAnimationFrame callback, which the browser runs AFTER
   the scroll offset for that frame is settled. So the canvas and the page
   land in the same frame; there is no chase.

   The anchor (where the root sits in the document) is CACHED rather than
   measured per frame: a getBoundingClientRect every frame is a forced layout
   every frame, which is the exact cost this whole rebuild exists to remove.
   It is refreshed on resize, on the ResizeObserver, and when scrolling
   stops, which covers every way page chrome above the grid can change
   height. */

const BUFFER = 500
/* The glow reaches 120px past the card, and the row above the viewport is
   still drawing its halo into it, so the canvas is grown rather than
   clipped at the viewport edge. */
const CANVAS_BLEED = 24

export interface GridCallbacks {
  navigate: (id: string) => void
  select: (id: string, selected: boolean, shiftKey: boolean) => void
  isSelecting: () => boolean
}

interface LiveCard {
  handle: CardHandle
  hit: HTMLAnchorElement
  fav: HTMLButtonElement
  index: number
}

export class GridController {
  private root: HTMLElement
  private canvasWrap: HTMLElement
  private hits: HTMLElement
  private renderer = new GridRenderer()
  private cb: GridCallbacks

  private performers: CardSubject[] = []
  private selected: Set<string> = new Set()
  private zoomIndex = 1
  private cfg: CardConfig
  private cfgSig: string

  private layout: GridLayout | null = null
  private live = new Map<number, LiveCard>()
  /* Our own favourite state, because the prop's is frozen by Apollo's cache
     and cannot be written to. Keyed by performer id so it survives
     virtualisation and paging; an entry is dropped once the prop catches up
     with it, which is how a change made somewhere else in Stash wins. */
  private favOverride = new Map<string, boolean>()
  private anchorTop = 0
  private viewH = 0
  private canvasTop = -1
  private ready = false
  private stopped = false
  private raf = 0
  private scrollIdle = 0

  constructor(root: HTMLElement, cb: GridCallbacks) {
    this.root = root
    this.cb = cb
    this.cfg = readCardConfig()
    this.cfgSig = configSignature(this.cfg)

    this.canvasWrap = document.createElement('div')
    this.canvasWrap.className = 'refract-grid-canvas-wrap'
    this.hits = document.createElement('div')
    this.hits.className = 'refract-grid-hits'
    root.appendChild(this.canvasWrap)
    root.appendChild(this.hits)
  }

  async start(performers: CardSubject[], selected: Set<string>, zoomIndex: number): Promise<void> {
    this.performers = performers
    this.selected = selected
    this.zoomIndex = zoomIndex
    this.viewH = window.innerHeight
    this.layout = computeLayout(this.root, performers.length, zoomIndex)
    this.root.style.height = this.layout.totalH + 'px'
    this.refreshAnchor()

    await this.renderer.init(
      this.canvasWrap,
      this.layout.cardW,
      this.layout.cardH,
      this.layout.boxW + CANVAS_BLEED * 2,
      this.viewH,
      this.cfg,
    )
    if (this.stopped) {
      this.renderer.destroy()
      return
    }
    this.renderer.onFlagReady = this.onFlagReady
    this.ready = true
    this.publishDiagnostics()
    this.canvasWrap.style.width = this.layout.boxW + CANVAS_BLEED * 2 + 'px'
    this.canvasWrap.style.left = -CANVAS_BLEED + 'px'
    this.renderer.setBleed(CANVAS_BLEED)
    window.addEventListener('scroll', this.onScroll, { passive: true })
    window.addEventListener('resize', this.onResize)
    this.frame()
  }

  /* ── React-driven updates ─────────────────────────────────────────── */

  setPerformers(performers: CardSubject[]): void {
    this.performers = performers
    for (const p of performers) {
      if (this.favOverride.get(p.id) === !!p.favorite) this.favOverride.delete(p.id)
    }
    this.rebuild()
    /* Textures for performers who left the page have no live card holding a
       reference any more, so their GPU memory goes back now rather than
       waiting for the cache to overflow. */
    this.renderer.releaseUnreferenced()
  }

  setSelected(selected: Set<string>): void {
    this.selected = selected
    for (const lc of this.live.values()) {
      const p = this.performers[lc.index]
      if (!p) continue
      const on = selected.has(p.id)
      lc.handle.setSelected(on)
      lc.hit.setAttribute('aria-selected', on ? 'true' : 'false')
    }
  }

  setZoom(zoomIndex: number): void {
    if (this.zoomIndex === zoomIndex) return
    this.zoomIndex = zoomIndex
    this.relayout()
  }

  /* The customiser can flip a body class at any moment, and every baked
     texture depends on those. Cheap to check, and the alternative is a card
     that keeps drawing a look the user just switched off. */
  refreshConfig(): boolean {
    const next = readCardConfig()
    const sig = configSignature(next)
    if (sig === this.cfgSig) {
      this.cfg = next
      return false
    }
    this.cfg = next
    this.cfgSig = sig
    this.relayout()
    return true
  }

  /* ── layout ───────────────────────────────────────────────────────── */

  private refreshAnchor(): void {
    const r = this.root.getBoundingClientRect()
    this.anchorTop = r.top + window.scrollY
  }

  relayout(): void {
    if (!this.ready || !this.layout) return
    this.layout = computeLayout(this.root, this.performers.length, this.zoomIndex)
    this.root.style.height = this.layout.totalH + 'px'
    this.canvasWrap.style.width = this.layout.boxW + CANVAS_BLEED * 2 + 'px'
    this.viewH = window.innerHeight
    this.renderer.resizeView(this.layout.boxW + CANVAS_BLEED * 2, this.viewH)
    this.renderer.setBleed(CANVAS_BLEED)
    this.clearCards()
    /* Every baked texture is card-sized, so a new size or a new look means
       rebaking the lot. It is the one genuinely expensive operation here,
       which is why it is on relayout and not on the frame. */
    this.renderer.setCardSize(this.layout.cardW, this.layout.cardH, this.cfg)
    this.refreshAnchor()
    this.canvasTop = -1
  }

  private rebuild(): void {
    if (!this.ready || !this.layout) return
    this.layout = computeLayout(this.root, this.performers.length, this.zoomIndex)
    this.root.style.height = this.layout.totalH + 'px'
    this.clearCards()
    this.refreshAnchor()
    this.canvasTop = -1
  }

  private favourite(p: CardSubject): boolean {
    const over = this.favOverride.get(p.id)
    return over === undefined ? !!p.favorite : over
  }

  private clearCards(): void {
    for (const lc of this.live.values()) {
      lc.handle.destroy()
      lc.hit.remove()
      lc.fav.remove()
    }
    this.live.clear()
  }

  /* ── the frame loop ───────────────────────────────────────────────── */

  private onScroll = (): void => {
    /* The anchor only moves when something ABOVE the grid changes height,
       which never happens mid-scroll, so refreshing it when the scroll
       settles is sufficient and costs one layout read per gesture. */
    window.clearTimeout(this.scrollIdle)
    this.scrollIdle = window.setTimeout(() => this.refreshAnchor(), 160)
  }

  private onResize = (): void => {
    this.relayout()
  }

  /* A flag picture decodes after the plate that wanted it was already baked,
     so those plates are missing it. Coalesced: a screen of cards from one
     country would otherwise ask for the same rebuild forty times. */
  private flagTimer = 0
  private onFlagReady = (): void => {
    window.clearTimeout(this.flagTimer)
    this.flagTimer = window.setTimeout(() => {
      if (this.stopped) return
      this.renderer.dropPlateCache()
      this.clearCards()
      this.canvasTop = -1
    }, 120)
  }

  private frame = (): void => {
    if (this.stopped) return
    this.raf = window.requestAnimationFrame(this.frame)
    const layout = this.layout
    if (!layout) return

    const maxTop = Math.max(0, layout.totalH - this.viewH)
    const want = Math.min(
      maxTop + CANVAS_BLEED,
      Math.max(-CANVAS_BLEED, window.scrollY - this.anchorTop),
    )
    if (want !== this.canvasTop) {
      this.canvasTop = want
      this.canvasWrap.style.transform = 'translate3d(0px,' + want + 'px,0px)'
      this.renderer.setScroll(want)
      this.virtualize()
    }

    const t = performance.now() / 1000
    for (const lc of this.live.values()) lc.handle.tick(t)
    this.renderer.pump()
  }

  private virtualize(): void {
    const layout = this.layout
    if (!layout) return
    const top = this.canvasTop - BUFFER
    const bottom = this.canvasTop + this.viewH + BUFFER
    const firstRow = Math.max(0, Math.floor((top - layout.originY) / layout.pitchY))
    const lastRow = Math.floor((bottom - layout.originY) / layout.pitchY)
    const first = Math.max(0, firstRow * layout.cols)
    const last = Math.min(this.performers.length, (lastRow + 1) * layout.cols)

    for (const [i, lc] of this.live) {
      if (i < first || i >= last) {
        lc.handle.destroy()
        lc.hit.remove()
        lc.fav.remove()
        this.live.delete(i)
      }
    }
    for (let i = first; i < last; i++) {
      if (this.live.has(i)) continue
      this.live.set(i, this.mount(i))
    }
  }

  /* ── one card ─────────────────────────────────────────────────────── */

  private mount(i: number): LiveCard {
    const layout = this.layout!
    const p = this.performers[i]
    const row = Math.floor(i / layout.cols)
    const col = i % layout.cols
    const x = layout.originX + col * layout.pitchX
    const y = layout.originY + row * layout.pitchY
    const isSel = this.selected.has(p.id)
    const isFav = this.favourite(p)
    const handle = this.renderer.createCard(p, x, y, isSel, isFav)

    /* A real anchor, so the browser gives us the whole of its behaviour:
       middle-click, ctrl-click, copy link address, the status bar, and a
       tab stop in grid order. The click handler turns a plain left click
       into a router push so the SPA does not reload. */
    const hit = document.createElement('a')
    hit.className = 'refract-grid-hit'
    hit.href = '/performers/' + p.id
    hit.style.left = x + 'px'
    hit.style.top = y + 'px'
    hit.style.width = layout.cardW + 'px'
    hit.style.height = layout.cardH + 'px'
    hit.setAttribute('aria-label', p.name)
    hit.setAttribute('aria-selected', isSel ? 'true' : 'false')
    hit.textContent = p.name

    hit.addEventListener('pointerenter', () => handle.setHover(true))
    hit.addEventListener('pointerleave', () => handle.setHover(false))
    hit.addEventListener('click', (e) => {
      if (e.defaultPrevented) return
      /* Stash's own GridCard: while a selection is running, a click on the
         card toggles it instead of navigating. */
      if (this.cb.isSelecting()) {
        e.preventDefault()
        e.stopPropagation()
        this.cb.select(p.id, !this.selected.has(p.id), e.shiftKey)
        return
      }
      /* Leave the modified clicks to the browser: they are the reason this
         is an anchor and not a div. */
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
      e.preventDefault()
      this.cb.navigate(p.id)
    })
    hit.addEventListener('keydown', (e) => {
      /* Space is the selection key on a grid item; Enter is the link. */
      if (e.key === ' ') {
        e.preventDefault()
        this.cb.select(p.id, !this.selected.has(p.id), e.shiftKey)
      }
    })

    /* A SIBLING of the hit rect, not a child: a button inside an anchor is
       invalid HTML and gives assistive technology two interactive elements
       claiming the same node. It is positioned in the same coordinate space
       and painted over the anchor by source order. */
    const zone = HEART_SIZE
    const fav = document.createElement('button')
    fav.type = 'button'
    fav.className = 'refract-grid-fav'
    const label = (on: boolean): string =>
      on ? 'Remove ' + p.name + ' from favourites' : 'Add ' + p.name + ' to favourites'
    fav.setAttribute('aria-label', label(isFav))
    fav.setAttribute('aria-pressed', isFav ? 'true' : 'false')
    fav.style.width = zone + 'px'
    fav.style.height = zone + 'px'
    fav.style.left = x + layout.cardW - HEART_RIGHT - zone / 2 + 'px'
    fav.style.top = y + HEART_TOP - zone / 2 + 'px'
    fav.addEventListener('pointerenter', () => handle.setHeartHover(true))
    fav.addEventListener('pointerleave', () => handle.setHeartHover(false))
    fav.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      const next = !this.favourite(p)
      const apply = (on: boolean): void => {
        this.favOverride.set(p.id, on)
        handle.setFav(on)
        fav.setAttribute('aria-pressed', on ? 'true' : 'false')
        fav.setAttribute('aria-label', label(on))
      }
      apply(next)
      /* Optimistic, and it puts itself back if the server refuses. */
      setFavorite(p.id, next).catch(() => apply(!next))
    })
    this.hits.appendChild(hit)
    this.hits.appendChild(fav)
    return { handle, hit, fav, index: i }
  }

  /* A small, stable read-out for the measuring harness. There is nothing to
     inspect in a canvas: without this, "is lite mode actually off" and "did
     the zoom relayout happen" are unanswerable from a probe, and section
     10.1's rule is that an unmeasurable claim is an unproven one. */
  private publishDiagnostics(): void {
    const w = window as unknown as { __refractGrid?: unknown }
    const self = this
    w.__refractGrid = {
      get cardW() { return self.layout?.cardW ?? null },
      get cardH() { return self.layout?.cardH ?? null },
      get cols() { return self.layout?.cols ?? null },
      get mode() { return self.layout?.mode ?? null },
      get totalH() { return self.layout?.totalH ?? null },
      get liveCards() { return self.live.size },
      get zoomIndex() { return self.zoomIndex },
      get config() { return self.cfg },
      get signature() { return self.cfgSig },
      get canvasTop() { return self.canvasTop },
      get glowing() { return self.renderer.glowCount() },
      get thumbsDrawn() { return self.renderer.thumbsDrawn },
    }
  }

  stop(): void {
    this.stopped = true
    try {
      delete (window as unknown as { __refractGrid?: unknown }).__refractGrid
    } catch {
      /* ignore */
    }
    if (this.raf) window.cancelAnimationFrame(this.raf)
    window.clearTimeout(this.scrollIdle)
    window.clearTimeout(this.flagTimer)
    window.removeEventListener('scroll', this.onScroll)
    window.removeEventListener('resize', this.onResize)
    this.clearCards()
    this.renderer.destroy()
    this.canvasWrap.remove()
    this.hits.remove()
  }
}
