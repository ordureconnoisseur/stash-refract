import { addO } from './pluginApi'
import { computeLayout, type GridLayout } from './layout'
import { CardHandle, cardSignature, rememberCardSize, takeRenderer, type CardSubject } from './renderer'
import { ScenePrefetch, warmScenePageWhenIdle } from '../../grid/src/prefetch'
import { ScrollRead } from '../../grid/src/scrollRead'
import { WindowShape } from '../../grid/src/windowShape'
import {
  AVATAR,
  CHECK_SIZE,
  CHECK_X,
  CHECK_Y,
  MAX_AVATARS,
  avatarSlotX,
  oPillMetrics,
  plateGeometry,
  sceneTitle,
  stripExt,
  tagPillMetrics,
} from './plate'
import {
  PopoverHold,
  hostCapability,
  hostPerformerLink,
  makeTagHost,
  themeHoverListsBound,
} from './hosts'
import { configSignature, readCardConfig, type CardConfig } from './settings'
import { cardLabel } from './scenecode'
import { PreviewLayer } from './preview'
import { FrameLoop } from '../../grid/src/liteSleep'
import { onPics } from '../../grid/src/pics'

/* The imperative half. React owns one div; everything inside it is this.

   SCROLL. The page scrolls natively, because Stash's toolbar, pager and
   keyboard all depend on it and because owning the page scroll to gain one
   frame of sync would be GRID_REBUILD_PLAN's rejected approach 2 with the
   roles reversed. The canvas is one viewport-sized surface positioned inside
   the root by a transform written once per frame from `window.scrollY`, read
   inside the requestAnimationFrame callback, which the browser runs AFTER the
   scroll offset for that frame is settled. So the canvas and the page land in
   the same frame; there is no chase. The offset is read only in a frame a
   scroll event came before (grid/src/scrollRead.ts): the read itself forces
   style and layout.

   The anchor (where the root sits in the document) is CACHED rather than
   measured per frame: a getBoundingClientRect every frame is a forced layout
   every frame, which is the exact cost this rebuild exists to remove. */

const BUFFER = 500
/* The widest halo in the ladder reaches 180px past the card, and the row
   above the viewport is still drawing its glow into it, so the canvas is
   grown sideways rather than clipped at the row's edge. */
const CANVAS_BLEED = 24
/* And the same upward and downward, for the same reason. The canvas used to
   be exactly the viewport's height, with the transform allowed to run one
   horizontal bleed past each end, so a halo more than 29px above the first
   row was cut off square by the canvas's own top edge. Measured against the
   DOM grid on the first row of the default page: at 32px above the card the
   canvas read the page background while the DOM still had 4 units of teal.
   The row above the viewport is drawing into this band too, so it has to be
   part of the surface. */
const CANVAS_BLEED_Y = 60

export interface GridCallbacks {
  /** `start` is the scrubbed moment in seconds, which Stash's own card puts on
      the end of the link as `t=`; omitted for a click anywhere but the strip. */
  navigate: (id: string, start?: number) => void
  /* The href the DOM card's own anchor carries for this scene, queue and
     all. A plain left click is handled by `navigate`, but middle-click,
     ctrl-click and copy-link-address are the browser's, and they read the
     attribute. */
  href: (id: string, index: number) => string
  /** Open one of Stash's own pages (the studio's) the way the router would,
      for the links a card carries besides its own. */
  go: (path: string) => void
  select: (id: string, selected: boolean, shiftKey: boolean) => void
  isSelecting: () => boolean
}

interface LiveCard {
  handle: CardHandle
  /* ONE element owns every DOM node this card has, so unmounting cannot
     leave any of them behind and a third-party plugin's injection into the
     card goes with it. The performer circles were flat siblings once and
     leaked a full set of anchors on every relayout: 41 after the first look
     change, 1,025 after fourteen. */
  host: HTMLElement
  hit: HTMLAnchorElement
  check: HTMLElement
  o: HTMLButtonElement | null
  /* The theme's own tag badge, over the drawn tag pill. Null when the user
     has the tag count switched off or the scene has no tags, which is when
     the plate draws no pill either. */
  tag: HTMLAnchorElement | null
  index: number
  /* The scene this card was built from, which setScenes compares the next
     list's against (cardSignature). */
  subject: CardSubject
}

function unmount(lc: LiveCard): void {
  lc.handle.destroy()
  lc.host.remove()
}

export class GridController {
  private root: HTMLElement
  private canvasWrap: HTMLElement
  private hits: HTMLElement
  /* The last grid's renderer when it is still fit to use (renderer.ts,
     `parked`), else a new one. */
  private renderer = takeRenderer()
  /* a hovered or pressed card's scene into Stash's cache (prefetch.ts) */
  private prefetch = new ScenePrefetch()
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
  /* One hold for the whole grid, because there is one portal for the whole
     document: refract.js's tag list is a single body-level element that every
     badge on the page opens. */
  private popHold = new PopoverHold()
  /* Cards whose scene has new data that they do not draw yet, because the
     pointer, the hover preview or the tilt's reset is on them. Each is
     remounted on the first frame it is left alone (frame, refreshSettled). */
  private unsettled = new Set<number>()
  /* A new list emptied the card layer; the textures no card took back on the
     next frame's mount go then (frame). */
  private releaseDue = false
  /* For the harness: cards made, whole-grid rebuilds from a new list, and
     cards remounted because their own scene changed. */
  private mounts = 0
  private rebuilds = 0
  private refreshes = 0
  private anchorTop = 0
  private scroll = new ScrollRead()
  private viewH = 0
  private shape = new WindowShape()
  private canvasTop = -1
  private ready = false
  private stopped = false
  /* Asks for every display frame, except in lite at rest (grid/src/liteSleep.ts). */
  private loop = new FrameLoop(() => this.frame(), () => this.cfg.lite)
  private scrollIdle = 0
  /* The root's width as start() leaves it, for the component's resize
     watch to start from. Read straight after start's anchor, while layout
     is still clean, so it costs nothing; nothing start() writes after that
     can change it, because all of it goes inside the root, and the root's
     `contain: layout` keeps it out of the page's overflow, so it brings no
     scrollbar (checked in Chromium and Firefox). The watch used to measure
     the root again after start(), over all of start's writes. */
  widthAtStart = 0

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
    this.shape.note()
    this.layout = computeLayout(this.root, scenes.length, zoomIndex)
    rememberCardSize(this.layout.cardW, this.layout.cardH)
    this.root.style.height = this.layout.totalH + 'px'
    this.refreshAnchor()
    this.widthAtStart = this.root.clientWidth

    const viewW = this.layout.boxW + CANVAS_BLEED * 2
    const viewH = this.viewH + CANVAS_BLEED_Y * 2
    const adopted = this.renderer.initialized
    if (adopted) this.renderer.adopt(this.canvasWrap, this.layout.cardW, this.layout.cardH, viewW, viewH, this.cfg)
    else await this.renderer.init(this.canvasWrap, this.layout.cardW, this.layout.cardH, viewW, viewH, this.cfg)
    if (this.stopped) {
      this.renderer.destroy()
      return
    }
    this.ready = true
    this.publishDiagnostics()
    this.canvasWrap.style.width = this.layout.boxW + CANVAS_BLEED * 2 + 'px'
    this.canvasWrap.style.left = -CANVAS_BLEED + 'px'
    this.canvasWrap.style.top = -CANVAS_BLEED_Y + 'px'
    this.renderer.setBleed(CANVAS_BLEED, CANVAS_BLEED_Y)
    window.addEventListener('scroll', this.onScroll, { passive: true })
    window.addEventListener('resize', this.onResize)
    /* The page may have scrolled during the init above, with no one
       listening. A renderer taken over is no wait, and since the anchor's
       fresh read nothing has been written that moves anything in the page's
       flow (the canvas and its wrapper are absolutely placed), so that
       offset still holds and the first frame reads none. */
    if (!adopted) this.scroll.invalidate()
    warmScenePageWhenIdle()
    this.offPics = onPics(this.onPics)
    this.frame()
    this.loop.start()
    /* A renderer taken over still holds the last page's textures. Those no
       card here has just taken go back now: this used to happen in the
       mount-time setScenes, which no longer rebuilds (see there). */
    this.renderer.releaseUnreferenced()
  }

  /* ── React-driven updates ─────────────────────────────────────────── */

  setScenes(scenes: CardSubject[]): void {
    /* React runs the component's scenes effect on mount as well, with the
       very list start() was given. A rebuild then repeats start's work and
       undoes its first frame: it unmounted every card just mounted,
       measured the page a second time and had every texture baked again. */
    if (scenes === this.scenes) return
    const prev = this.scenes
    this.scenes = scenes
    for (const s of scenes) {
      if (this.oOverride.get(s.id) === (s.o_counter ?? 0)) this.oOverride.delete(s.id)
    }
    /* THE SAME SCENES IN THE SAME ORDER, SOME WITH NEW DATA. Stash hands
       down a new list whenever anything in its cache changes a scene on the
       page, and the commonest cause is the grid's own hover: the prefetch
       (grid/src/prefetch.ts) reads the hovered scene's full record, and if
       that scene changed since the list was read, the cache gives the list
       the new data. This used to rebuild the grid and then free every texture
       no card held, at a moment when no card held any: every cover on the
       page went dark and was fetched and baked again, the hovered one's
       preview restarted, and it happened on hovering. Now only the cards
       whose drawn scene changed are made again, and the rest are left alone. */
    if (this.ready && this.layout && sameIds(prev, scenes)) {
      this.refreshChanged()
      return
    }
    this.rebuild()
    /* Textures of scenes that left the page go back, but only once the next
       frame has mounted the new cards, so a scene still on the page takes its
       cover and plate straight back out of the cache rather than having them
       freed under it and baked again. */
    if (this.ready) this.releaseDue = true
    else this.renderer.releaseUnreferenced()
  }

  /* Remount the cards whose scene now draws differently; a card the pointer
     or the preview is on waits until it is left (refreshSettled). */
  private refreshChanged(): void {
    for (const [i, lc] of this.live) {
      const next = this.scenes[i]
      if (lc.subject === next) continue
      if (cardSignature(lc.subject) === cardSignature(next)) {
        lc.subject = next
        continue
      }
      if (this.busy(i, lc)) this.unsettled.add(i)
      else this.refreshCard(i)
    }
  }

  private busy(i: number, lc: LiveCard): boolean {
    return this.preview.index === i || !lc.handle.settled
  }

  private refreshSettled(): void {
    for (const i of this.unsettled) {
      const lc = this.live.get(i)
      if (!lc) {
        this.unsettled.delete(i)
        continue
      }
      if (this.busy(i, lc)) continue
      this.unsettled.delete(i)
      if (cardSignature(lc.subject) !== cardSignature(this.scenes[i])) this.refreshCard(i)
      else lc.subject = this.scenes[i]
    }
  }

  /* SFW Switch or Image Blackout turned on or off (grid/src/pics.ts): every
     card on screen shows its cover, studio logo and performer circles again
     the way the page now allows, and a preview playing where it may not
     stops. */
  private offPics: (() => void) | null = null
  private onPics = (): void => {
    for (const lc of this.live.values()) lc.handle.syncPics()
    this.preview.picsChanged()
    this.loop.wake()
  }

  /* One card made again from its scene's new data, holding its old cover
     until the new one lands (renderer.ts, holdCover). */
  private refreshCard(index: number): void {
    const lc = this.live.get(index)
    if (!lc) return
    this.loop.wake()
    this.refreshes++
    this.popHold.dropIf(lc.host)
    unmount(lc)
    this.live.delete(index)
    const next = this.mount(index)
    this.live.set(index, next)
    next.handle.holdCover(lc.handle)
  }

  setSelected(selected: Set<string>): void {
    this.selected = selected
    this.loop.wake()
    for (const lc of this.live.values()) {
      const s = this.scenes[lc.index]
      if (!s) continue
      const on = selected.has(s.id)
      lc.handle.setSelected(on)
      lc.hit.setAttribute('aria-selected', on ? 'true' : 'false')
      lc.check.setAttribute('aria-checked', on ? 'true' : 'false')
      lc.handle.refreshCheck()
    }
  }

  /* Re-read every mounted card's link. Called when the queue's `continue`
     default arrives from the server after the first cards are already up. */
  refreshHrefs(): void {
    for (const [i, lc] of this.live) {
      const s = this.scenes[i]
      if (s) lc.hit.href = this.cb.href(s.id, i)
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
    this.syncPicking()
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

  /* multiView's picking mode, read off its own body class on the same 250ms
     tick as the look. It changes no texture, so it is not in the config
     signature (a signature change rebakes every card); it only flips the
     corner furniture's alpha on the cards that are mounted, and a card mounted
     later reads the flag in its constructor. */
  private syncPicking(): void {
    const on = document.body.classList.contains('mv-picking-mode')
    if (on === this.renderer.picking) return
    this.renderer.picking = on
    this.loop.wake()
    for (const lc of this.live.values()) lc.handle.syncFurniture()
    this.renderer.markDirty()
  }

  /* ── layout ───────────────────────────────────────────────────────── */

  private refreshAnchor(): void {
    this.loop.wake()
    const r = this.root.getBoundingClientRect()
    /* layout is clean after the rect, so this read is free, and it is the
       one that sees a clamp the grid's own new height caused */
    this.scroll.read()
    this.anchorTop = r.top + this.scroll.top
  }

  relayout(): void {
    if (!this.ready || !this.layout) return
    this.loop.wake()
    this.preview.clear()
    this.layout = computeLayout(this.root, this.scenes.length, this.zoomIndex, this.layout.sizeW)
    this.root.style.height = this.layout.totalH + 'px'
    this.canvasWrap.style.width = this.layout.boxW + CANVAS_BLEED * 2 + 'px'
    this.viewH = window.innerHeight
    this.shape.note()
    this.renderer.resizeView(
      this.layout.boxW + CANVAS_BLEED * 2,
      this.viewH + CANVAS_BLEED_Y * 2,
    )
    this.renderer.setBleed(CANVAS_BLEED, CANVAS_BLEED_Y)
    this.clearCards()
    /* Every baked texture is card-sized, so a new size or a new look means
       rebaking the lot. It is the one genuinely expensive operation here,
       which is why it is on relayout and not on the frame. */
    this.renderer.setCardSize(this.layout.cardW, this.layout.cardH, this.cfg)
    this.refreshAnchor()
    this.canvasTop = -1
  }

  /* The row changed width under the grid: the page's scrollbar came or went,
     the sidebar opened, the window was resized. When the cards keep their
     size, which is every scrollbar change once sizingWidth holds the width,
     only their places move, so the baked textures stay and nothing blinks.
     A new size is a full relayout. */
  reflow(): void {
    if (!this.ready || !this.layout) return
    this.loop.wake()
    const next = computeLayout(this.root, this.scenes.length, this.zoomIndex, this.layout.sizeW)
    if (next.cardW !== this.layout.cardW || next.cardH !== this.layout.cardH) {
      this.relayout()
      return
    }
    this.preview.clear()
    this.layout = next
    this.root.style.height = next.totalH + 'px'
    this.canvasWrap.style.width = next.boxW + CANVAS_BLEED * 2 + 'px'
    this.renderer.resizeView(next.boxW + CANVAS_BLEED * 2, this.viewH + CANVAS_BLEED_Y * 2)
    this.clearCards()
    this.refreshAnchor()
    this.canvasTop = -1
  }

  private rebuild(): void {
    if (!this.ready || !this.layout) return
    this.rebuilds++
    this.loop.wake()
    this.preview.clear()
    this.layout = computeLayout(this.root, this.scenes.length, this.zoomIndex, this.layout.sizeW)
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
    for (const lc of this.live.values()) {
      this.popHold.dropIf(lc.host)
      unmount(lc)
    }
    this.live.clear()
    this.unsettled.clear()
  }

  /* ── the frame loop ───────────────────────────────────────────────── */

  private onScroll = (): void => {
    /* The anchor only moves when something ABOVE the grid changes height,
       which never happens mid-scroll, so refreshing it when the scroll
       settles is sufficient and costs one layout read per gesture. */
    this.scroll.invalidate()
    window.clearTimeout(this.scrollIdle)
    this.scrollIdle = window.setTimeout(() => this.refreshAnchor(), 160)
  }

  private onResize = (): void => {
    if (this.shape.onlyHeight()) this.newHeight()
    else this.relayout()
  }

  /* The window grew or shrank by a phone's address bar and nothing else: the
     cards stand, the canvas takes the new height, and the next frame places
     it and mounts what came into reach (windowShape.ts). Resizing a canvas
     empties it; a resize event comes before its frame's callbacks, so the
     same frame draws it again. */
  private newHeight(): void {
    if (!this.ready || !this.layout || window.innerHeight === this.viewH) return
    this.loop.wake()
    this.viewH = window.innerHeight
    this.renderer.resizeView(this.layout.boxW + CANVAS_BLEED * 2, this.viewH + CANVAS_BLEED_Y * 2)
    this.refreshAnchor()
    this.canvasTop = -1
  }

  /* One frame's work; true when it moved, drew or has work waiting, which is
     what keeps the loop running in lite (grid/src/liteSleep.ts). */
  private frame = (): boolean => {
    if (this.stopped) return false
    if (this.renderer.takeRestored()) this.relayout()
    const layout = this.layout
    if (!layout) return true

    /* The surface now carries its own bleed at both ends, so the transform is
       the plain scroll offset clamped to the grid rather than one bleed past
       it. */
    const maxTop = Math.max(0, layout.totalH - this.viewH)
    const want = Math.min(maxTop, Math.max(0, this.scroll.top - this.anchorTop))
    const moved = want !== this.canvasTop
    if (moved) {
      this.canvasTop = want
      this.canvasWrap.style.transform = 'translate3d(0px,' + want + 'px,0px)'
      this.renderer.setScroll(want)
      this.virtualize()
    }
    if (this.releaseDue) {
      this.releaseDue = false
      this.renderer.releaseUnreferenced()
    }
    if (this.unsettled.size) this.refreshSettled()

    const t = performance.now() / 1000
    for (const lc of this.live.values()) lc.handle.tick(t)
    this.preview.tick()
    this.renderer.pump()
    return moved || this.preview.active || this.renderer.pending()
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
        this.popHold.dropIf(lc.host)
        unmount(lc)
        this.live.delete(i)
        this.unsettled.delete(i)
      }
    }
    for (let i = first; i < last; i++) {
      if (this.live.has(i)) continue
      this.live.set(i, this.mount(i))
    }
  }

  /* ── one card ─────────────────────────────────────────────────────── */

  /* The cache keys of the cards on screen now: what a kept renderer holds on
     to in lite (renderer.ts, keepOnly). */
  private inViewKeys(): Set<string> {
    const keep = new Set<string>()
    const layout = this.layout
    if (!layout) return keep
    /* the window's own top in the grid's terms: the canvas's top is clamped
       and carries a bleed, so it can count a row below the fold */
    const top = this.scroll.top - this.anchorTop
    const bottom = top + this.viewH
    for (const [i, lc] of this.live) {
      const y = layout.originY + Math.floor(i / layout.cols) * layout.pitchY
      if (y + layout.cardH <= top || y >= bottom) continue
      for (const k of lc.handle.cacheKeys()) keep.add(k)
    }
    return keep
  }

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
    /* What the card's words say, the Scene code included wherever the card
       draws it, so the link reads what the plate shows. */
    const linkName = cardLabel(title, s.code, this.cfg)

    /* ONE host per card, carrying Stash's own `scene-card` class.

       It is transparent and paints nothing; what it is for is that other
       people's plugins find a card by that class and append their control to
       it. The Advanced Rating plugin is installed on this machine and puts
       its favourite button on all 40 of 40 DOM cards, and 6.20 rule 1 is that
       we theme a third party's surface and never reimplement its behaviour,
       so the honest answer is to give its own code the element it looks for
       rather than to draw a picture of its button and write its data model
       from here.

       Two markers keep refract.js's own scene-card work off it, using guards
       refract.js already has rather than a change to a shared file:
       `data-stash-sc` is its "already processed" flag, checked by
       `initSceneCards`, and `_stashTilt` is `cardTiltBind`'s idempotence
       flag, so no glare overlay is appended and no 3D transform is ever
       written to a node that carries the hit rects. */
    const host = document.createElement('div')
    host.className = 'refract-scenegrid-card scene-card'
    host.setAttribute('data-stash-sc', '1')
    ;(host as unknown as { _stashTilt?: boolean })._stashTilt = true
    host.style.left = x + 'px'
    host.style.top = y + 'px'
    host.style.width = layout.cardW + 'px'
    host.style.height = layout.cardH + 'px'

    /* A real anchor, so the browser gives us the whole of its behaviour:
       middle-click, ctrl-click, copy link address, the status bar, and a tab
       stop in grid order. The click handler turns a plain left click into a
       router push so the SPA does not reload.

       The href is the QUEUE link, not the bare scene path: the DOM card's own
       anchor carries `?qsort=...&qfp=N&continue=...`, and a card opened in a
       new tab from a filtered list has to keep that list as its up-next. With
       the bare path only the plain left click, which goes through `navigate`,
       kept the playlist. */
    const hit = document.createElement('a')
    hit.className = 'refract-scenegrid-hit'
    hit.href = this.cb.href(s.id, i)
    hit.setAttribute('aria-label', linkName)
    hit.setAttribute('aria-selected', isSel ? 'true' : 'false')
    hit.textContent = linkName
    host.appendChild(hit)

    /* A POINTER THAT IS OVER A CARD IS OVER THE CARD.

       Hover used to be bound to the hit rect alone, and every control on this
       card is a SIBLING of the hit rather than a child of it (a button inside
       an anchor is invalid HTML and gives assistive technology two
       interactive elements on one node), painted above it. So arriving on any
       of them made it the topmost hit-test result, fired `pointerleave` on
       the hit, and turned the whole card's hover off. Measured on the
       deployed build: pointing at the 17.5px checkbox took its own drawn
       circle back to the resting card to within a tenth of a grey level
       (152.3 mean / 47.5 sd against 152.4 / 47.6 at rest), where Stash's own
       control stays visible at 77.4 / 26.2 through the same move; and one
       horizontal sweep across a card at the height of the circles and pills
       broke the running preview twice, detaching the sprite, un-lifting the
       card and restarting the whole 200ms delay each time. The user was
       asked to click a target that vanishes on approach.

       Binding enter and leave on the HOST is the union of the card's parts,
       computed by the browser rather than kept in a Set: `pointerenter` fires
       once when the pointer arrives anywhere in the host's subtree and
       `pointerleave` only when it leaves that subtree entirely, so crossing
       from the cover onto a performer circle fires neither. The host's own
       `pointer-events: none` does not matter, because boundary events are
       dispatched along the hit-test target's ANCESTOR chain. It also covers a
       control a third-party plugin appended after the fact, which an explicit
       Set of the parts we know about cannot: the Advanced Rating plugin's
       favourite button is on all 45 cards of this page and is one of the
       three controls the round-4 review measured this failing on.

       The preview follows the POINTER only, which is why it is not in `sync`:
       a keyboard-focused card lifts and shows its checkbox, as it did before,
       and does not start playing. */
    let pointerIn = false
    let focusIn = false
    /* The pointer is on the hover list this card opened. It is over the card
       in every ordinary case, because refract.js anchors the list to the
       badge and puts it above it. */
    let popIn = false
    /* THE TARGETS WALK THE SAME TRANSFORM THE PICTURE DOES. The canvas card
       scales 1.04 about its centre on hover (HOVER_SCALE, plate.ts) and every
       rect in this host was positioned once at mount, so without this the
       drawn card overhangs its own hit rect by 5 to 6px on each side: the
       pointer sits on visible card and outside the union, the card flickers
       out of hover at its own edge, and a click near the rim lands on the
       page. One class on the HOST scales the hit rect, the checkbox, the O
       pill, every performer circle and any control a plugin appended, all
       about the same origin, and it costs no layout because it is a
       transform. `z-index` with it, because the DOM takes a hovered
       `.scene-card` to 100 over its resting neighbours and a scaled card's
       targets have to sit over theirs. A floating tier does not take the
       scale, in the picture or here. */
    const sync = (): void => {
      const on = pointerIn || focusIn || popIn
      handle.setHover(on)
      /* "lifted", not "hovered": Image Blackout hides every element whose
         class has "hover" in it, and this is the card's whole hit host. */
      host.classList.toggle('is-lifted', on && !handle.floats)
    }
    host.addEventListener('pointerenter', () => {
      pointerIn = true
      /* Arriving back on the card from its own open list is not a fresh
         hover: the hold is dropped WITHOUT its release, so the preview that
         never stopped is not cleared and restarted. */
      popIn = false
      this.popHold.release(host)
      sync()
      this.preview.enter(i, s, handle, x, y, layout.cardW, layout.cardH)
      this.prefetch.enter(s.id)
    })
    host.addEventListener('pointerleave', (e) => {
      pointerIn = false
      this.prefetch.leave()
      /* Onto the list this card opened is still on this card. See
         `PopoverHold` for why `relatedTarget` is read here rather than
         waiting for the portal's own enter. */
      if (this.popHold.holds(e.relatedTarget)) {
        popIn = true
        this.popHold.hold(host, (to) => {
          popIn = false
          if (host.contains(to)) return
          sync()
          if (this.preview.index === i) this.preview.clear()
        })
        sync()
        return
      }
      sync()
      if (this.preview.index === i) this.preview.clear()
    })
    /* `focusin` and `focusout` rather than the hit's own `focus` and `blur`,
       for the same reason: tabbing to the checkbox or the O pill is the card
       being focused. They bubble, so one pair on the host serves every
       control, including one added later. */
    host.addEventListener('focusin', () => {
      focusIn = true
      sync()
    })
    host.addEventListener('focusout', () => {
      focusIn = false
      sync()
    })
    /* ONE POINTER POSITION ON ONE CARD IS THE SCRUBBER'S WHOLE INPUT. Bound on
       the HIT rather than the host, because `offsetX` is relative to the event's
       own target: a move that arrives by way of a performer circle would be
       measured against the circle. The hit covers the whole card, the strip is
       the bottom 20px of it, and nothing else on the card is down there, so the
       hit is the strip's own element in every sense that matters.

       The cursor is written inline rather than in the stylesheet because it is a
       property of WHERE the pointer is inside the rect, which no selector can
       see, and it is written only when the answer changes. */
    hit.addEventListener('pointermove', (e) => {
      /* The rect is read here because Stash reads it: `getActiveIndex` divides
         `offsetX` by `getBoundingClientRect().width` on every move of its own.
         One rect on one element, and only while a pointer is on a card. */
      this.preview.move(handle, e.offsetX, e.offsetY, hit.getBoundingClientRect().width)
      const want = this.preview.onStrip() ? 'col-resize' : ''
      if (hit.style.cursor !== want) hit.style.cursor = want
    })
    /* Leaving the hit without leaving the card is the pointer arriving on a
       circle, a pill, the checkbox or a control a plugin appended. Stash's
       `.hover-scrubber-area` answers its own `onMouseLeave` the same way. */
    hit.addEventListener('pointerleave', () => {
      this.preview.offStrip(handle)
      if (hit.style.cursor) hit.style.cursor = ''
    })
    /* Stash's `onScrubberClick` calls `getActiveIndex(e)` AGAIN at click time
       rather than trusting what the last move stored, and the difference is
       real on a cold strip: the move that happened before the vtt landed
       computed its index against the 81-sprite default, so the stored answer
       was a second or two out. Read the pointer again here and the two builds
       agree to the millisecond. */
    hit.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      this.prefetch.press(s.id)
      this.preview.move(handle, e.offsetX, e.offsetY, hit.getBoundingClientRect().width)
    })
    hit.addEventListener('click', (e) => {
      if (e.defaultPrevented) return
      /* Stash's own GridCard: while a selection is running, a click on the
         card toggles it instead of navigating. Its scrubber takes the same
         branch: `onScrubberClick` returns early while `selecting`, and
         `HoverScrubber` lets the click propagate so the selection still
         works. */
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
      /* A CLICK ON THE STRIP OPENS THE SCENE AT THAT MOMENT, which is what
         Stash's own card does: `queue.makeLink(id, { start })` puts `t=` on the
         end of the link the card already carries. A pointer anywhere else on
         the card passes no start and the link is unchanged. The anchor's own
         href stays without it, as the DOM card's does, so copy-link-address
         and a middle click give the list's plain link. */
      const start = this.preview.index === i ? this.preview.scrubStart() : null
      this.cb.navigate(s.id, start ?? undefined)
    })
    hit.addEventListener('keydown', (e) => {
      /* Space is the selection key on a grid item; Enter is the link. */
      if (e.key === ' ') {
        e.preventDefault()
        this.cb.select(s.id, !this.selected.has(s.id), e.shiftKey)
      }
    })

    /* 6.19's checkbox, as a real control. The DOM's is `opacity: 0` at rest
       and hit-testable throughout, revealed on card hover and while checked;
       this one is transparent at rest for the same reason, and the CANVAS
       draws the circle in both states. Before this the only route into
       selection was Space on a keyboard-focused card: there was nothing drawn
       at the checkbox's place and nothing listening there, so a click at that
       spot opened the scene, and a touch device, which has neither hover nor
       Tab, could not enter selection at all. */
    const check = document.createElement('button')
    check.type = 'button'
    check.className = 'refract-scenegrid-check'
    check.setAttribute('role', 'checkbox')
    check.setAttribute('aria-checked', isSel ? 'true' : 'false')
    check.setAttribute('aria-label', 'Select ' + linkName)
    check.style.left = CHECK_X + 'px'
    check.style.top = CHECK_Y + 'px'
    check.style.width = CHECK_SIZE + 'px'
    check.style.height = CHECK_SIZE + 'px'
    check.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      this.cb.select(s.id, !this.selected.has(s.id), e.shiftKey)
    })
    host.appendChild(check)

    /* The touch path. A phone has no hover and no Tab, so without this the
       17.5px checkbox is the only way in and nothing on the card says it is
       there. A long press anywhere on the card enters selection with that
       card selected, which is the gesture a phone user tries first. The
       pointer type is checked, so a slow mouse click is unaffected. */
    let hold = 0
    const cancelHold = (): void => {
      window.clearTimeout(hold)
      hold = 0
    }
    host.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return
      cancelHold()
      hold = window.setTimeout(() => {
        hold = 0
        host.classList.add('is-longpressed')
        this.cb.select(s.id, !this.selected.has(s.id), false)
      }, 500)
    })
    for (const t of ['pointerup', 'pointercancel', 'pointermove', 'pointerleave']) {
      host.addEventListener(t, cancelHold)
    }
    /* A long press that selected the card must not also open it. */
    host.addEventListener(
      'click',
      (e) => {
        if (!host.classList.contains('is-longpressed')) return
        host.classList.remove('is-longpressed')
        e.preventDefault()
        e.stopPropagation()
      },
      true,
    )

    /* The O-count pill, as a real button. A SIBLING of the hit rect, never a
       child: a button inside an anchor is invalid HTML and gives assistive
       technology two interactive elements claiming one node. */
    let o: HTMLButtonElement | null = null
    const count = this.oCount(s)
    const rect = oPillMetrics(
      { ...s, o_counter: count },
      this.cfg,
      plateGeometry(layout.cardW, layout.cardH, this.cfg),
    )
    if (rect) {
      o = document.createElement('button')
      o.type = 'button'
      o.className = 'refract-scenegrid-o'
      const label = (n: number): string => 'O counter for ' + title + ', ' + n + '. Add one.'
      o.setAttribute('aria-label', label(count))
      /* The DOM badge carries `title = n + " O"` and shows the browser's own
         read-out on hover; the canvas pill had none, so the same pointer on
         the same pill said nothing. The accessible name is on `aria-label`
         either way, which is what a screen reader reads. */
      o.title = count + ' O'
      o.style.left = rect.x + 'px'
      o.style.top = rect.y + 'px'
      o.style.width = rect.w + 'px'
      o.style.height = rect.h + 'px'
      o.addEventListener('click', (e) => {
        e.preventDefault()
        e.stopPropagation()
        const next = this.oCount(s) + 1
        this.oOverride.set(s.id, next)
        o!.setAttribute('aria-label', label(next))
        o!.title = next + ' O'
        this.repaint(i)
        addO(s.id).catch(() => {
          this.oOverride.set(s.id, next - 1)
          o!.setAttribute('aria-label', label(next - 1))
          o!.title = next - 1 + ' O'
          this.repaint(i)
        })
      })
      /* The pill's own hover state, which the theme gives `.stash-o-count`
         and the canvas did not have: the card's hover is not the pill's. */
      o.addEventListener('pointerenter', () => handle.setOHover(true))
      o.addEventListener('pointerleave', () => handle.setOHover(false))
      host.appendChild(o)
    }

    /* THE TAG PILL'S HOVER LIST. The pill was drawn and nothing was under it:
       the theme's own `.stash-tag-count` badge opens a portalled list of the
       scene's tags, each linking to its own page, and the canvas card had no
       target there at all. This is that badge, transparent, over the drawn
       pill, so refract.js's own `initTagCountPopover` opens the same list
       from it. See `hosts.ts` for why it is the theme's list and not
       Stash's. */
    let tagEl: HTMLAnchorElement | null = null
    const tagRect = tagPillMetrics(s, this.cfg, plateGeometry(layout.cardW, layout.cardH, this.cfg))
    if (tagRect && s.tags?.length) {
      tagEl = makeTagHost({
        id: s.id,
        title,
        rect: { x: tagRect.x, y: tagRect.y, w: tagRect.w, h: tagRect.h },
        tags: s.tags.map((t) => ({ id: t.id, name: t.name })),
        onClick: (e, href) => this.linkClick(e, href, s.id),
      })
      host.appendChild(tagEl)
    }

    /* Performer circles are links of their own, so a card's cast stays
       reachable without opening the scene, exactly as on the DOM card, and
       each carries the theme's own hover read-out: the performer's name, or
       the image above the name with `refract-performer-card-pop` on. */
    if (!this.cfg.hidePerformers && s.performers?.length) {
      const g = plateGeometry(layout.cardW, layout.cardH, this.cfg)
      const shown = s.performers.slice(0, MAX_AVATARS)
      for (let k = 0; k < shown.length; k++) {
        const a = document.createElement('a')
        a.className = 'refract-scenegrid-perf'
        a.href = '/performers/' + shown[k].id
        a.setAttribute('aria-label', shown[k].name)
        a.style.left = avatarSlotX(g, k) + 'px'
        a.style.top = g.avatarY + 'px'
        a.style.width = AVATAR + 'px'
        a.style.height = AVATAR + 'px'
        const to = a.getAttribute('href') as string
        a.addEventListener('click', (e) => this.linkClick(e, to, s.id))
        hostPerformerLink(a, shown[k].name)
        /* THE POP, ON THE PICTURE AND ON THE TARGET, FROM ONE PLACE.
           `.stash-performer-link:hover` is `transform: scale(1.18)
           translateY(-2px)` with `z-index: 20`, and `hosts.ts` neutralises it
           the moment the class goes on this anchor, because a hit rect that
           grew while the drawn circle did not is the bug scenegrid-fixes-4
           exists to have closed. So both halves are written here, together:
           the renderer draws the pop and the anchor takes the same declaration
           inline, which is the one thing in the cascade the neutralising
           `important` cannot outrank being itself. */
        const pop = (on: boolean): void => {
          handle.setFaceHover(k, on)
          if (on) {
            a.style.setProperty('transform', 'scale(1.18) translateY(-2px)', 'important')
            a.style.setProperty('z-index', '20', 'important')
          } else {
            a.style.setProperty('transform', 'none', 'important')
            a.style.setProperty('z-index', 'auto', 'important')
          }
        }
        a.addEventListener('pointerenter', () => pop(true))
        a.addEventListener('pointerleave', () => pop(false))
        /* A keyboard arrival is the same state: the DOM's `:hover` is a pointer
           rule, but the read-out this circle opens is already bound to focus
           here (hosts.ts), and a focused circle that does not move while its
           read-out is up reads as the wrong circle. */
        a.addEventListener('focus', () => pop(true))
        a.addEventListener('blur', () => pop(false))
        /* Appended in order, so a later circle sits over the one it
           overlaps, which is the order the DOM row paints them in. */
        host.appendChild(a)
      }
    }

    /* The studio logo is a link to the studio on the DOM card (Stash's
       `StudioOverlay` is a router `Link`), and on the canvas it was only a
       picture, so a click on it opened the scene (forum #223). This is that
       link, laid over the logo once the logo's own box is known: the box
       follows the picture's shape, which arrives over the network. While a
       selection is running a click selects, as the DOM's does: Stash passes
       `disabled` to the overlay then, which only stops the link, and the
       click carries on to the card. */
    if (!this.cfg.hideStudio && !this.cfg.studioText && s.studio) {
      const studio = s.studio
      const href = '/studios/' + studio.id
      const a = document.createElement('a')
      a.className = 'refract-scenegrid-studio'
      a.href = href
      a.setAttribute('aria-label', studio.name)
      a.style.display = 'none'
      const place = (r: { x: number; y: number; w: number; h: number }): void => {
        a.style.left = r.x + 'px'
        a.style.top = r.y + 'px'
        a.style.width = r.w + 'px'
        a.style.height = r.h + 'px'
        a.style.display = ''
      }
      if (handle.studioRect) place(handle.studioRect)
      handle.onStudioRect = place
      a.addEventListener('click', (e) => this.linkClick(e, href, s.id))
      /* UNDER the checkbox, which is the one departure from the DOM card. With
         the studio on the left the logo's box covers the checkbox, and on the
         DOM card the logo wins (measured: `elementFromPoint` at the
         checkbox's centre is the logo's `<img>`), so the checkbox there cannot
         be clicked. The canvas checkbox could be until this link existed, and
         a fix for one control should not take another away. */
      host.insertBefore(a, check)
    }

    /* IN VISUAL ORDER, not appended. Virtualisation remounts a card whenever
       it re-enters the buffer, and appending put every remount at the end of
       the container: after one scroll to the end of a 250-scene page and back,
       Tab walked the visible cards starting at row 8. An O-counter click did
       the same thing to one card. */
    this.insertOrdered(host, i)
    this.mounts++
    return { handle, host, hit, check, o, tag: tagEl, index: i, subject: s }
  }

  /* A click on one of a card's own links: the studio logo, a performer
     circle, the tag badge. While a selection is running it selects, as the
     DOM card's does. A modified or middle click is left to the browser, so a
     new tab still opens. Anything else routes in the app: the browser
     following the href itself reloads the whole app. */
  private linkClick(e: MouseEvent, href: string, id: string): void {
    if (this.cb.isSelecting()) {
      e.preventDefault()
      e.stopPropagation()
      this.cb.select(id, !this.selected.has(id), e.shiftKey)
      return
    }
    e.stopPropagation()
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    this.cb.go(href)
  }

  /* Where this card's host belongs among the ones already mounted: before the
     lowest-numbered card after it, or last. */
  private insertOrdered(host: HTMLElement, index: number): void {
    let ref: HTMLElement | null = null
    let best = Infinity
    for (const [i, lc] of this.live) {
      if (i > index && i < best) {
        best = i
        ref = lc.host
      }
    }
    this.hits.insertBefore(host, ref)
  }

  /* One card's plate is stale (its O count changed). Drop that plate and let
     the pump bake a fresh one; nothing else on the card moves. */
  private repaint(index: number): void {
    const lc = this.live.get(index)
    if (!lc) return
    const s = this.scenes[index]
    const patched: CardSubject = { ...s, o_counter: this.oCount(s) }
    this.popHold.dropIf(lc.host)
    unmount(lc)
    this.live.delete(index)
    this.unsettled.delete(index)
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
      /* the renderer was made at idle before this visit (renderer.ts, premakeRenderer) */
      get premade() { return self.renderer.premade },
      get cardW() { return self.layout?.cardW ?? null },
      get cardH() { return self.layout?.cardH ?? null },
      get cols() { return self.layout?.cols ?? null },
      get mode() { return self.layout?.mode ?? null },
      get totalH() { return self.layout?.totalH ?? null },
      get liveCards() { return self.live.size },
      /* new data for scenes on the page (setScenes): what it cost */
      get mounts() { return self.mounts },
      get rebuilds() { return self.rebuilds },
      get refreshes() { return self.refreshes },
      get unsettled() { return [...self.unsettled] },
      /* live cards drawing a picture on the cover, own or held */
      get coversShown() {
        let n = 0
        for (const lc of self.live.values()) if (lc.handle.coverShown) n++
        return n
      },
      get zoomIndex() { return self.zoomIndex },
      get config() { return self.cfg },
      get signature() { return self.cfgSig },
      get canvasTop() { return self.canvasTop },
      get glowing() { return self.renderer.glowCount() },
      get memory() { return self.renderer.memory() },
      /* The frame loop: asleep at rest in lite (liteSleep.ts). */
      get loop() { return { asleep: self.loop.asleep, frames: self.loop.frames, sleeps: self.loop.sleeps } },
      get coversDrawn() { return self.renderer.coversDrawn },
      /* The brightness the hover preview judges its first frame against, for
         the first mounted card: in lite it is read back from the GPU, the
         canvas having been let go (liteMemory.ts). -1 when unknown. */
      get firstCoverLum() {
        const first = Math.min(...self.live.keys())
        return self.live.get(first)?.handle.coverLum ?? -1
      },
      /* Which card the pointer is on, and whether its O pill has the pointer
         within it. Both are unreadable from outside a canvas, and the round-4
         review had to infer the first from pixels; a probe can now ask. */
      get hoverIndex() {
        for (const [i, lc] of self.live) if (lc.host.matches(':hover')) return i
        return -1
      },
      get oHoverIndex() {
        for (const [i, lc] of self.live) if (lc.o && lc.o.matches(':hover')) return i
        return -1
      },
      /* What the RENDERER thinks, which is what decides the pixels. Kept
         apart from the two above, which read the DOM's `:hover`, so a probe
         can tell a hit-testing failure from a drawing one. */
      get hoveredCards() {
        const out: number[] = []
        for (const [i, lc] of self.live) if (lc.handle.isHovered) out.push(i)
        return out
      },
      get checksDrawn() {
        const out: number[] = []
        for (const [i, lc] of self.live) if (lc.handle.isCheckDrawn) out.push(i)
        return out
      },
      get oPillsHovered() {
        const out: number[] = []
        for (const [i, lc] of self.live) if (lc.handle.isOPillHovered) out.push(i)
        return out
      },
      get preview() { return self.preview.state() },
      /* The performer circle the pointer is on, and the drawn box of every
         circle on that card, in the card's own coordinates. A canvas has
         nothing to inspect, so "is the avatar's 1.18 pop drawn" was a pixel
         question over a picture a running preview keeps changing. */
      get faceHover() {
        for (const [i, lc] of self.live) {
          const k = lc.handle.faceHoverIndex
          if (k >= 0) return { card: i, face: k, box: lc.handle.faceBox(k) }
        }
        return null
      },
      faceBoxes(card: number) {
        const lc = self.live.get(card)
        if (!lc) return null
        const out: ([number, number, number, number] | null)[] = []
        for (let k = 0; k < MAX_AVATARS; k++) {
          const b = lc.handle.faceBox(k)
          if (!b) break
          out.push(b)
        }
        return out
      },
      /* The two hover lists. `tagHosts` is how many cards carry the theme's
         own tag badge; `hoverLists` says refract.js has bound the delegated
         listeners those badges and circles need; `stashPieces` records which
         of Stash's OWN popover components are in the registry, because they
         are available here and are deliberately not the ones used (hosts.ts
         says why). `popoverHold` is whether a card is being kept hovered by
         its own open list. */
      get tagHosts() {
        let n = 0
        for (const lc of self.live.values()) if (lc.tag) n++
        return n
      },
      get hoverLists() { return themeHoverListsBound() },
      get stashPieces() { return hostCapability() },
      get popoverHold() { return self.popHold.state() },
    }
  }

  stop(): void {
    this.stopped = true
    try {
      delete (window as unknown as { __refractSceneGrid?: unknown }).__refractSceneGrid
    } catch {
      /* ignore */
    }
    this.loop.stop()
    window.clearTimeout(this.scrollIdle)
    window.removeEventListener('scroll', this.onScroll)
    window.removeEventListener('resize', this.onResize)
    this.offPics?.()
    this.offPics = null
    this.popHold.release(null)
    this.prefetch.leave()
    this.preview.destroy()
    const keep = this.cfg.lite ? this.inViewKeys() : null
    this.clearCards()
    this.renderer.park(keep)
    this.canvasWrap.remove()
    this.hits.remove()
  }
}

/* Whether two lists are the same scenes in the same order. */
function sameIds(a: CardSubject[], b: CardSubject[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i].id !== b[i].id) return false
  return true
}
