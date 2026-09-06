import { addO } from './pluginApi'
import { computeLayout, type GridLayout } from './layout'
import { CardHandle, GridRenderer, type CardSubject } from './renderer'
import {
  AVATAR,
  COUNT_PILL_H,
  DUR_PILL_H,
  MAX_AVATARS,
  avatarSlotX,
  plateGeometry,
  sceneTitle,
  stripExt,
} from './plate'
import { configSignature, readCardConfig, type CardConfig } from './settings'
import { PreviewLayer } from './preview'

/* The imperative half. React owns one div; everything inside it is this.

   SCROLL. The page scrolls natively, because Stash's toolbar, pager and
   keyboard all depend on it and because owning the page scroll to gain one
   frame of sync would be GRID_REBUILD_PLAN's rejected approach 2 with the
   roles reversed. The canvas is one viewport-sized surface positioned inside
   the root by a transform written once per frame from `window.scrollY`, read
   inside the requestAnimationFrame callback, which the browser runs AFTER the
   scroll offset for that frame is settled. So the canvas and the page land in
   the same frame; there is no chase.

   The anchor (where the root sits in the document) is CACHED rather than
   measured per frame: a getBoundingClientRect every frame is a forced layout
   every frame, which is the exact cost this rebuild exists to remove. */

const BUFFER = 500
/* The widest halo in the ladder reaches 180px past the card, and the row
   above the viewport is still drawing its glow into it, so the canvas is
   grown sideways rather than clipped at the row's edge. */
const CANVAS_BLEED = 24

export interface GridCallbacks {
  navigate: (id: string) => void
  select: (id: string, selected: boolean, shiftKey: boolean) => void
  isSelecting: () => boolean
}

interface LiveCard {
  handle: CardHandle
  /* Every DOM node this card owns, so unmounting one cannot leave any of
     them behind. The performer circles were removed from this list once and
     leaked a full set of anchors on every relayout: 41 after the first look
     change, 1,025 after fourteen. */
  nodes: HTMLElement[]
  hit: HTMLAnchorElement
  o: HTMLButtonElement | null
  index: number
}

function unmount(lc: LiveCard): void {
  lc.handle.destroy()
  for (const n of lc.nodes) n.remove()
}

export class GridController {
  private root: HTMLElement
  private canvasWrap: HTMLElement
  private hits: HTMLElement
  private renderer = new GridRenderer()
  private preview: PreviewLayer
  private cb: GridCallbacks

  private scenes: CardSubject[] = []
  private selected: Set<string> = new Set()
  private zoomIndex = 1
  private cfg: CardConfig
  private cfgSig: string

  private layout: GridLayout | null = null
  private live = new Map<number, LiveCard>()
  /* Our own O-count state, because the prop's is frozen by Apollo's cache and
     cannot be written to: `p.o_counter = next` throws "Cannot assign to read
     only property", which took the performer grid's favourite handler down
     before its mutation was ever sent. Keyed by scene id so it survives
     virtualisation and paging; an entry is dropped once the prop catches up
     with it, so a change made elsewhere in Stash wins. */
  private oOverride = new Map<string, number>()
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
    this.canvasWrap.className = 'refract-scenegrid-canvas-wrap'
    this.hits = document.createElement('div')
    this.hits.className = 'refract-scenegrid-hits'
    root.appendChild(this.canvasWrap)
    root.appendChild(this.hits)
    this.preview = new PreviewLayer(this.renderer)
  }

  async start(scenes: CardSubject[], selected: Set<string>, zoomIndex: number): Promise<void> {
    this.scenes = scenes
    this.selected = selected
    this.zoomIndex = zoomIndex
    this.viewH = window.innerHeight
    this.layout = computeLayout(this.root, scenes.length, zoomIndex)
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

  setScenes(scenes: CardSubject[]): void {
    this.scenes = scenes
    for (const s of scenes) {
      if (this.oOverride.get(s.id) === (s.o_counter ?? 0)) this.oOverride.delete(s.id)
    }
    this.rebuild()
    this.renderer.releaseUnreferenced()
  }

  setSelected(selected: Set<string>): void {
    this.selected = selected
    for (const lc of this.live.values()) {
      const s = this.scenes[lc.index]
      if (!s) continue
      const on = selected.has(s.id)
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
    this.preview.clear()
    this.layout = computeLayout(this.root, this.scenes.length, this.zoomIndex)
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
    this.preview.clear()
    this.layout = computeLayout(this.root, this.scenes.length, this.zoomIndex)
    this.root.style.height = this.layout.totalH + 'px'
    this.clearCards()
    this.refreshAnchor()
    this.canvasTop = -1
  }

  private oCount(s: CardSubject): number {
    const over = this.oOverride.get(s.id)
    return over === undefined ? (s.o_counter ?? 0) : over
  }

  private clearCards(): void {
    for (const lc of this.live.values()) unmount(lc)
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
    this.preview.tick()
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
    const last = Math.min(this.scenes.length, (lastRow + 1) * layout.cols)

    for (const [i, lc] of this.live) {
      if (i < first || i >= last) {
        if (this.preview.index === i) this.preview.clear()
        unmount(lc)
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
    const s = this.scenes[i]
    const row = Math.floor(i / layout.cols)
    const col = i % layout.cols
    const x = layout.originX + col * layout.pitchX
    const y = layout.originY + row * layout.pitchY
    const isSel = this.selected.has(s.id)
    const handle = this.renderer.createCard(s, x, y, isSel)
    const title = stripExt(sceneTitle(s)) || 'Scene ' + s.id

    /* A real anchor, so the browser gives us the whole of its behaviour:
       middle-click, ctrl-click, copy link address, the status bar, and a tab
       stop in grid order. The click handler turns a plain left click into a
       router push so the SPA does not reload. */
    const hit = document.createElement('a')
    hit.className = 'refract-scenegrid-hit'
    hit.href = '/scenes/' + s.id
    hit.style.left = x + 'px'
    hit.style.top = y + 'px'
    hit.style.width = layout.cardW + 'px'
    hit.style.height = layout.cardH + 'px'
    hit.setAttribute('aria-label', title)
    hit.setAttribute('aria-selected', isSel ? 'true' : 'false')
    hit.textContent = title
    const nodes: HTMLElement[] = [hit]

    hit.addEventListener('pointerenter', () => {
      handle.setHover(true)
      this.preview.enter(i, s, handle, x, y, layout.cardW, layout.cardH)
    })
    hit.addEventListener('pointerleave', () => {
      handle.setHover(false)
      if (this.preview.index === i) this.preview.clear()
    })
    hit.addEventListener('focus', () => handle.setHover(true))
    hit.addEventListener('blur', () => handle.setHover(false))
    hit.addEventListener('click', (e) => {
      if (e.defaultPrevented) return
      /* Stash's own GridCard: while a selection is running, a click on the
         card toggles it instead of navigating. */
      if (this.cb.isSelecting()) {
        e.preventDefault()
        e.stopPropagation()
        this.cb.select(s.id, !this.selected.has(s.id), e.shiftKey)
        return
      }
      /* Leave the modified clicks to the browser: they are the reason this is
         an anchor and not a div. */
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
      e.preventDefault()
      this.cb.navigate(s.id)
    })
    hit.addEventListener('keydown', (e) => {
      /* Space is the selection key on a grid item; Enter is the link. */
      if (e.key === ' ') {
        e.preventDefault()
        this.cb.select(s.id, !this.selected.has(s.id), e.shiftKey)
      }
    })
    this.hits.appendChild(hit)

    /* The O-count pill, as a real button. A SIBLING of the hit rect, never a
       child: a button inside an anchor is invalid HTML and gives assistive
       technology two interactive elements claiming one node. */
    let o: HTMLButtonElement | null = null
    const count = this.oCount(s)
    if (!this.cfg.hideOCount && count > 0) {
      const g = plateGeometry(layout.cardW, layout.cardH, this.cfg)
      const rect = this.oPillRect(s, g)
      o = document.createElement('button')
      o.type = 'button'
      o.className = 'refract-scenegrid-o'
      const label = (n: number): string => 'O counter for ' + title + ', ' + n + '. Add one.'
      o.setAttribute('aria-label', label(count))
      o.style.left = x + rect.x + 'px'
      o.style.top = y + rect.y + 'px'
      o.style.width = rect.w + 'px'
      o.style.height = rect.h + 'px'
      o.addEventListener('click', (e) => {
        e.preventDefault()
        e.stopPropagation()
        const next = this.oCount(s) + 1
        this.oOverride.set(s.id, next)
        o!.setAttribute('aria-label', label(next))
        this.repaint(i)
        addO(s.id).catch(() => {
          this.oOverride.set(s.id, next - 1)
          o!.setAttribute('aria-label', label(next - 1))
          this.repaint(i)
        })
      })
      this.hits.appendChild(o)
      nodes.push(o)
    }

    /* Performer circles are links of their own, so a card's cast stays
       reachable without opening the scene, exactly as on the DOM card. */
    if (!this.cfg.hidePerformers && s.performers?.length) {
      const g = plateGeometry(layout.cardW, layout.cardH, this.cfg)
      const shown = s.performers.slice(0, MAX_AVATARS)
      for (let k = 0; k < shown.length; k++) {
        const a = document.createElement('a')
        a.className = 'refract-scenegrid-perf'
        a.href = '/performers/' + shown[k].id
        a.setAttribute('aria-label', shown[k].name)
        a.title = shown[k].name
        a.style.left = x + avatarSlotX(g, k) + 'px'
        a.style.top = y + g.avatarY + 'px'
        a.style.width = AVATAR + 'px'
        a.style.height = AVATAR + 'px'
        a.addEventListener('click', (e) => e.stopPropagation())
        /* Appended in order, so a later circle sits over the one it
           overlaps, which is the order the DOM row paints them in. */
        this.hits.appendChild(a)
        nodes.push(a)
      }
    }
    return { handle, nodes, hit, o, index: i }
  }

  /* Where the O pill sits on the plate. Derived from the same numbers the
     plate bake uses, so the hit target and the picture cannot drift. */
  private oPillRect(
    s: CardSubject,
    g: ReturnType<typeof plateGeometry>,
  ): { x: number; y: number; w: number; h: number } {
    const cv = document.createElement('canvas')
    const ctx = cv.getContext('2d')!
    const rem = 0.72 * 14
    ctx.font = '600 ' + rem + 'px "Albert Sans", system-ui, sans-serif'
    const wOf = (text: string, icon: number): number =>
      ctx.measureText(text).width + icon + 3.5 + 6.048 * 2 + 2
    const oW = wOf(String(this.oCount(s)), 10.08 * 0.95)
    const tags = s.tags?.length ?? 0
    let after = 0
    if (!this.cfg.hideTagCount && tags > 0) after += 7 + wOf(String(tags), 10.08 * 0.85)
    const f = s.files && s.files.length ? s.files[0] : null
    const dur = f?.duration ?? 0
    if (!this.cfg.hideDuration && dur > 0) {
      ctx.font = '600 ' + rem + 'px "Albert Sans", system-ui, sans-serif'
      after += 7 + ctx.measureText(hhmmss(dur)).width + 5.544 * 2 + 2
    }
    const x = g.countsRight - after - oW
    const y = g.countsBottom - DUR_PILL_H + (DUR_PILL_H - COUNT_PILL_H) / 2
    return { x, y, w: oW, h: COUNT_PILL_H }
  }

  /* One card's plate is stale (its O count changed). Drop that plate and let
     the pump bake a fresh one; nothing else on the card moves. */
  private repaint(index: number): void {
    const lc = this.live.get(index)
    if (!lc) return
    const s = this.scenes[index]
    const patched: CardSubject = { ...s, o_counter: this.oCount(s) }
    unmount(lc)
    this.live.delete(index)
    this.scenes = this.scenes.slice()
    this.scenes[index] = patched
    this.live.set(index, this.mount(index))
  }

  /* A small, stable read-out for the measuring harness. There is nothing to
     inspect in a canvas: without this, "is lite mode actually off" and "did
     the zoom relayout happen" are unanswerable from a probe, and 10.1's rule
     is that an unmeasurable claim is an unproven one. */
  private publishDiagnostics(): void {
    const w = window as unknown as { __refractSceneGrid?: unknown }
    const self = this
    w.__refractSceneGrid = {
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
      get coversDrawn() { return self.renderer.coversDrawn },
      get preview() { return self.preview.state() },
    }
  }

  stop(): void {
    this.stopped = true
    try {
      delete (window as unknown as { __refractSceneGrid?: unknown }).__refractSceneGrid
    } catch {
      /* ignore */
    }
    if (this.raf) window.cancelAnimationFrame(this.raf)
    window.clearTimeout(this.scrollIdle)
    window.removeEventListener('scroll', this.onScroll)
    window.removeEventListener('resize', this.onResize)
    this.preview.destroy()
    this.clearCards()
    this.renderer.destroy()
    this.canvasWrap.remove()
    this.hits.remove()
  }
}

function hhmmss(secondsInput: number): string {
  let seconds = Math.trunc(Math.abs(secondsInput))
  const s = seconds % 60
  seconds = (seconds - s) / 60
  const m = seconds % 60
  seconds = (seconds - m) / 60
  const h = seconds
  const ss = String(s).padStart(2, '0')
  if (h === 0) return String(m) + ':' + ss
  return String(h) + ':' + String(m).padStart(2, '0') + ':' + ss
}
