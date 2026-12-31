import { CardHandle, describedSignature, takeRenderer, type GridRenderer, type CardBox } from './renderer'
import { cellRect, computeLayout, readBox, rowAt, type GridLayout, type RootBox } from './layout'
import { chipHits, heartPlacement, measureCard } from './plate'
import {
  HOVER_SCALE,
  SCRUB_H,
  checkPlacement,
  describe,
  previewHeight,
  scrubIndexAt,
  type Described,
  type DescribeCtx,
  type Kind,
  type Subject,
  zoomWidths,
} from './spec'
import { ShapeRun, listKey, pageOf } from './coverShape'
import { PreviewLayer } from './preview'
import { ScrubLayer } from './scrub'
import { MovingLayer } from './anim'
import type { ChipHostView } from './chips'
import { configSignature, readCardConfig, type CardConfig } from './settings'
import { themeSignature, readTheme } from './theme'
import { ScrollRead } from '../../grid/src/scrollRead'
import { WindowShape } from '../../grid/src/windowShape'
import { ChipPublish } from '../../grid/src/chipPublish'
import { FrameLoop } from '../../grid/src/liteSleep'
import { onPics } from '../../grid/src/pics'

/* The imperative half. React owns one div; everything inside it is this.

   SCROLL. The page scrolls natively, because Stash's toolbar, pager and
   keyboard all depend on it and because owning the page scroll to gain one
   frame of sync would be GRID_REBUILD_PLAN.md's rejected approach 2 with the
   roles reversed. The canvas is one viewport-sized surface positioned inside
   the root by a transform written once per frame from the scroll position
   (see below), read INSIDE the requestAnimationFrame callback, which the
   browser runs after that frame's scroll offset is settled. Canvas and page
   land together.

   The anchor (where the root sits in the document) is CACHED rather than
   measured per frame: a `getBoundingClientRect` every frame is a forced
   layout every frame, which is the exact cost this rebuild exists to remove.
   It is refreshed on resize, on the ResizeObserver, and when scrolling stops,
   which covers every way page chrome above the grid can change height.

   NOT ONLY THE WINDOW SCROLLS. On a desktop the gallery page is a fixed
   frame: the image list scrolls inside `.gallery-container`, and the window
   does not move at all. Read from `window.scrollY` alone, the canvas stayed
   where the list started and went up with it: measured at 1600 x 1000 on a
   page of 40 pictures in ten rows, with the list scrolled 1014 px inside
   the panel and the window at 0, the panel showed the list from 104 px
   down the screen to 994 but the canvas ended at 188, and only the first
   six rows ever had click targets. At the end of the list the canvas was
   wholly above the screen (forum report 239). So the scroll position is the
   window's PLUS that of every element between the root and the page that
   can scroll (`scrollers`, found again with the anchor), and the anchor is
   taken in the same terms. Both stay cheap reads: a scroll offset, never a
   rect, and the offset only in a frame a scroll event came before
   (grid/src/scrollRead.ts), because even that read forces style and layout
   when anything on the page is dirty. */

const BUFFER = 500
/* The canvas is grown past the root on all four sides so a card's drop shadow
   is not clipped square against it. It used to be 24 sideways and nothing at
   all vertically, against a shadow texture that reaches FRAME_PAD (34) past
   the card: the band above the first row read up to 2 grey levels off the
   DOM's, because the top 5px of that shadow fell outside the canvas. 40
   clears the pad on every side.

   Vertically it is a bleed rather than an offset, so the surface still covers
   the whole viewport when the grid is mounted flush against the top of the
   page: the wrapper moves up by the bleed AND the canvas grows by twice it,
   which the scroll-clamp alone would not have done. */
const CANVAS_BLEED = 40

/* How long a group list may wait on its covers' sizes for its box shape
   (coverShape.ts) when the canvas is ready before they are. The first time
   a list opens the canvas takes longer than this to start, and the wait
   runs alongside it; on a list opened from another, the covers are usually
   known already and nothing waits. */
const SHAPE_GRACE = 150

/* 10.3's floor for a pointer target. Stash's own checkbox is 17.5 square and
   its favourite button 39.2 x 30.5, so both of these improve on what they
   replace; the drawn control stays the size the DOM card draws. */
const TOUCH_MIN = 44

export interface GridCallbacks {
  navigate: (id: string) => void
  select: (id: string, selected: boolean, shiftKey: boolean) => void
  /** Push an arbitrary in-app path, for a count chip's own destination. */
  route: (path: string) => void
  isSelecting: () => boolean
  /** Stash's own `ImageList.onPreview`, which opens the Lightbox at this
      index with the slideshow running. Null on the four types that have no
      such control, and on a host that does not hand the grid one. */
  openPreview: ((index: number, ev: MouseEvent) => void) | null
  setFavourite: (id: string, on: boolean) => Promise<void>
  /** Say so when a write fails, through Stash's own toast. A heart that
      empties itself again with no message is indistinguishable from a
      mis-click (6.21). */
  reportFailure: (message: string) => void
  /** The popover chips React has to render into. Published only when the
      SET changes; see `publishChips`. */
  chipsChanged: (chips: ChipHostView[]) => void
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v
}

/* Every element between `el` and the page that clips its content and so can
   hold a scroll offset: `auto` and `scroll` panels, and `hidden` ones too,
   because `scrollIntoView` scrolls those as well. A panel whose content fits
   is harmless: its offset stays 0. */
function scrollParents(el: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = []
  const top = document.scrollingElement
  for (let e = el.parentElement; e && e !== top && e !== document.body; e = e.parentElement) {
    const oy = getComputedStyle(e).overflowY
    if (oy === 'auto' || oy === 'scroll' || oy === 'hidden' || oy === 'overlay') out.push(e)
  }
  return out
}

/* One counter for the whole bundle. A virtualised grid unmounts a card and
   mounts it again with the SAME subject in the SAME slot, so a key built
   from the id and the slot alone reads as unchanged while every element
   behind it has been replaced, and React would keep portalling into elements
   that have left the document. */
let chipSerial = 0

interface LiveCard {
  handle: CardHandle
  hit: HTMLAnchorElement
  fav: HTMLButtonElement | null
  check: HTMLButtonElement
  /** the lightbox target over an image card's picture, where there is one */
  previewHit: HTMLAnchorElement | null
  /** the cover scrubber's strip on a gallery card, where there is one */
  scrubHit: HTMLElement | null
  chips: HTMLElement[]
  /** cancels this card's deferred un-hover, so a card that is unmounted
      mid-crossing does not have one fire into a destroyed handle */
  cancelUnhover: () => void
  /** the popover stages, one per chip that opens a list */
  stages: HTMLElement[]
  /** what React is asked to render into those stages */
  views: ChipHostView[]
  index: number
  /** describedSignature of the item this card was built from, which
      redescribe compares the next list's against */
  sig: string
}

export class GridController {
  private kind: Kind
  private root: HTMLElement
  private canvasWrap: HTMLElement
  private hits: HTMLElement
  private renderer: GridRenderer
  private preview: PreviewLayer
  private scrub: ScrubLayer
  /* the tag pictures that move, under the canvas (anim.ts); tags only */
  private moving: MovingLayer | null
  private cb: GridCallbacks

  private described: Described[] = []
  private selected: Set<string> = new Set()
  private zoomIndex = 1
  private cfg: CardConfig
  private sig: string
  private ctx: DescribeCtx
  /** The page as Stash handed it over, kept so a context change can
      re-describe it without waiting for Stash to re-render. */
  private items: Subject[] = []

  private layout: GridLayout | null = null
  private live = new Map<number, LiveCard>()
  /* SFW Switch or Image Blackout turned on or off (grid/src/pics.ts): every
     card on screen shows its picture and logo again the way the page now
     allows, and a preview or strip playing where it may not stops. */
  private offPics: (() => void) | null = null
  private onPics = (): void => {
    for (const lc of this.live.values()) lc.handle.syncPics()
    this.preview.picsChanged()
    this.scrub.picsChanged()
    this.loop.wake()
  }
  /** Which card the pointer is on, or -1. One place says so, because the
      tilt's grace region and the harness read-out both have to agree with
      the drawn card about whose hover it is. */
  private hoveredIndex = -1
  /* Cards whose item has new data that they do not draw yet, because the
     pointer or the tilt's reset is on them. Each is remade on the first frame
     it is left alone (frame, refreshSettled). */
  private unsettled = new Set<number>()
  /* A new list emptied the card layer; the textures no card took back on the
     next frame's mount go then (frame). */
  private releaseDue = false
  /* For the harness: cards made, whole-grid rebuilds from a new list, and
     cards remade because their own item changed. */
  private mounts = 0
  private rebuilds = 0
  private refreshes = 0
  private favOverride = new Map<string, boolean>()
  private anchorTop = 0
  /* The root's LEFT edge too, for the tilt's grace region: the tilt reports
     its box in client coordinates and the hit layer's are the root's own,
     so the conversion needs both and neither may cost a layout read per
     frame. */
  private anchorLeft = 0
  /** The page's scroll offset at the grid: the window's plus that of the
      panels between the root and the page that can scroll (`scrollers`,
      innermost first, empty where only the window scrolls). */
  private scroll = new ScrollRead()
  private viewH = 0
  private shape = new WindowShape()
  private canvasTop = -1
  private ready = false
  private stopped = false
  /* Asks for every display frame, except in lite at rest (grid/src/liteSleep.ts). */
  private loop = new FrameLoop(() => this.frame(), () => !!this.cfg?.lite)
  private onMoving = (h: CardHandle): void => {
    this.moving?.attach(h)
  }
  private scrollIdle = 0
  /* The root's width as start() leaves it, for the component's resize
     watch to start from. Read straight after start's anchor, while layout
     is still clean, so it costs nothing; nothing start() writes after that
     can change it, because all of it goes inside the root, and the root's
     `contain: layout` keeps it out of the page's overflow, so it brings no
     scrollbar (checked in Chromium and Firefox). The watch used to measure
     the root again after start(), over all of start's writes. */
  widthAtStart = 0
  /* A group list in wide boxes (coverShape.ts). Decided in start(), before
     the first measure, and never changed for this mount, so no card moves
     when the covers come in. */
  private wide = false
  private shapeRun: ShapeRun | null = null
  /** a group list waiting for its shape: nothing is drawn meanwhile */
  private holding = false

  constructor(kind: Kind, root: HTMLElement, cb: GridCallbacks, ctx: DescribeCtx) {
    this.kind = kind
    this.root = root
    this.cb = cb
    this.ctx = ctx
    /* The last grid's renderer when it is this kind and still fit to use
       (renderer.ts, `parked`), else a new one. */
    this.renderer = takeRenderer(kind)
    this.preview = new PreviewLayer(this.renderer)
    this.scrub = new ScrubLayer(this.renderer)

    this.moving = kind === 'tag' ? new MovingLayer(() => this.loop.wake()) : null
    this.renderer.movingSink = this.moving ? this.onMoving : null

    this.canvasWrap = document.createElement('div')
    this.canvasWrap.className = 'refract-eg-canvas-wrap'
    this.hits = document.createElement('div')
    this.hits.className = 'refract-eg-hits'
    /* before the canvas, so it paints under it (anim.ts) */
    if (this.moving) root.appendChild(this.moving.el)
    root.appendChild(this.canvasWrap)
    root.appendChild(this.hits)
    /* Read after the two layers go in, not before: the theme read works the
       page's style out, and start's first measure follows straight on, so
       with the writes ahead of both that one style pass serves the two. */
    this.cfg = readCardConfig()
    this.sig = configSignature(this.cfg, themeSignature(readTheme()))
  }

  /* The one card setting that changes what a card SAYS rather than how it
     looks: the image card's title. It is marked on the described cards, so
     the measurer, the baker and the chip hits all walk the same rows. */
  private markTitles(): void {
    const hide = this.kind === 'image' && this.cfg.hideImageTitle
    for (const d of this.described) d.hideTitle = hide
  }

  async start(items: Subject[], selected: Set<string>, zoomIndex: number): Promise<void> {
    this.items = items
    this.described = items.map((o) => describe(this.kind, o, this.ctx))
    this.markTitles()
    this.selected = selected
    this.zoomIndex = zoomIndex
    this.viewH = window.innerHeight
    this.shape.note()
    /* A group list's box shape, from its covers (coverShape.ts). When they
       are not known yet, the grid is measured with the run's best guess for
       now, so the page below it and its scrollbar are placed as they will
       most likely stay, and no card is drawn until the shape is settled:
       the measure after the renderer's start takes the settled shape, and
       the cards keep it. */
    const run =
      this.kind === 'group'
        ? new ShapeRun(
            this.described.map((d) => d.imageUrl),
            listKey(window.location.pathname, window.location.search),
            pageOf(window.location.search),
          )
        : null
    this.shapeRun = run
    const waitShape = !!run && !run.shape
    this.holding = waitShape
    if (run) this.setShape((run.shape ?? run.lean()[0]) === 'wide')
    this.recompute()
    this.widthAtStart = this.root.clientWidth

    const viewW = (this.layout?.boxW ?? this.root.clientWidth) + CANVAS_BLEED * 2
    const viewH = this.viewH + CANVAS_BLEED * 2
    const adopted = this.renderer.initialized
    if (adopted) this.renderer.adopt(this.canvasWrap, viewW, viewH, this.cfg)
    if (run && waitShape) {
      /* The covers are asked for alongside the renderer's start, and the
         shape is taken once they settle it or the renderer is ready and
         SHAPE_GRACE has passed, whichever is first. A failed init still
         throws here, as it always did. */
      const ready = adopted ? Promise.resolve() : this.renderer.init(this.canvasWrap, viewW, viewH, this.cfg)
      let readyAt = 0
      void ready.then(() => (readyAt = performance.now()), () => {})
      const [shape] = await Promise.all([run.until(ready, SHAPE_GRACE), ready])
      run.held = Math.max(0, performance.now() - readyAt)
      /* the measure below takes it */
      if ((shape === 'wide') !== this.wide) this.setShape(shape === 'wide')
      this.holding = false
    } else if (!adopted) await this.renderer.init(this.canvasWrap, viewW, viewH, this.cfg)
    if (this.stopped) {
      this.renderer.destroy()
      return
    }
    this.ready = true
    /* Faces load during init, and the measurer's line breaks depend on them,
       so the layout computed before init is provisional. Redo it now.

       A renderer taken over waited for nothing: its faces are in, and since
       the width read after the first recompute the only writes are the
       canvas going into its absolutely placed wrapper and being sized, which
       move neither the root's box nor its place. So when that width is the
       one the first measure saw, its box is used again and only the text
       size and theme the adopt just re-read can change the cards; when the
       grid comes out the same height, the anchor holds too. Asked afresh,
       the box made the browser work out the canvas insert on the spot.

       The width test is not a formality: the first measure is taken before
       the grid's own height is written, and that height can bring the
       page's scrollbar, which narrows the row. The fresh measure is what
       catches it, and the resize watch cannot, since it starts from the
       width read after that write. */
    if (adopted && this.box && this.layout && this.box.clientWidth === this.widthAtStart) {
      const next = this.measure(this.box)
      if (next.totalH === this.layout.totalH) {
        this.layout = next
        this.renderer.setCacheBudget(next.cardW, next.rowHeights[0] ?? next.headerH)
      } else this.recompute(next)
    } else this.recompute()
    this.publishDiagnostics()
    this.canvasWrap.style.width = (this.layout?.boxW ?? 0) + CANVAS_BLEED * 2 + 'px'
    this.canvasWrap.style.left = -CANVAS_BLEED + 'px'
    this.canvasWrap.style.top = -CANVAS_BLEED + 'px'
    /* Capture, so a panel's own scroll (which does not bubble) is heard
       too, not only the window's. */
    window.addEventListener('scroll', this.onScroll, { passive: true, capture: true })
    window.addEventListener('resize', this.onResize)
    /* The page may have scrolled during the init above, with no one
       listening, but the recompute after it read the offset afresh, and since
       that read nothing has been written that moves anything in the page's
       flow (the canvas and its wrapper are absolutely placed), so that offset
       still holds and the first frame reads none. Reading it again there made
       the browser work out the wrapper writes above on the spot. */
    this.canvasTop = -1
    this.offPics = onPics(this.onPics)
    this.frame()
    this.loop.start()
    /* A renderer taken over still holds the last page's textures. Those no
       card here has just taken go back now: this used to happen in the
       mount-time setItems, which no longer rebuilds (see there). */
    this.renderer.releaseUnreferenced()
  }

  /* ── React-driven updates ─────────────────────────────────────────── */

  /* The describe context can change after the first paint: Stash's
     interface configuration arrives through Apollo, and it decides the O
     counter's label and whether a gallery or image card shows the studio's
     name. Re-describe rather than keep the first answer. */
  setContext(ctx: DescribeCtx): void {
    if (ctx === this.ctx) return
    this.ctx = ctx
    if (!this.items.length) return
    this.redescribe()
  }

  setItems(items: Subject[]): void {
    /* React runs the component's items effect on mount as well, with the
       very list start() was given. A rebuild then repeats start's work and
       undoes its first frame: it unmounted every card just mounted,
       measured the page a second time and had every texture baked again. */
    if (items === this.items) return
    this.items = items
    this.redescribe()
  }

  private redescribe(): void {
    const items = this.items
    const prev = this.described
    this.described = items.map((o) => describe(this.kind, o, this.ctx))
    this.markTitles()
    for (const d of this.described) {
      if (d.favourite !== null && this.favOverride.get(d.id) === d.favourite) {
        this.favOverride.delete(d.id)
      }
    }
    /* THE SAME ITEMS IN THE SAME ORDER, SOME WITH NEW DATA, AND NO CARD
       MOVES. Stash hands down a new list whenever anything in its cache
       changes an item on the page: the heart on a card (the favourite write
       returns the item), the O counter, an edit elsewhere in the app. This
       rebuilt the grid and then freed every texture no card held, at a
       moment when no card held any: every picture on the page went dark and
       was fetched and baked again. Now, when the cards keep their places,
       only those whose item draws differently are made again, as the scene
       and performer grids do. A new card height (a longer name, a caption
       that wraps) is still a rebuild. */
    let next: GridLayout | undefined
    if (this.ready && this.layout && sameIds(prev, this.described)) {
      next = this.measure()
      if (sameLayout(this.layout, next)) {
        this.layout = next
        this.refreshChanged()
        return
      }
    }
    this.rebuild(next)
    /* Textures of items that left the page go back, but only once the next
       frame has mounted the new cards, so an item still on the page takes
       its picture and plate straight back out of the cache rather than
       having them freed under it and baked again. */
    if (this.ready) this.releaseDue = true
    else this.renderer.releaseUnreferenced()
  }

  /* Remake the cards whose item now draws differently; a card the pointer
     is on waits until it is left (refreshSettled). */
  private refreshChanged(): void {
    for (const [i, lc] of [...this.live]) {
      if (lc.sig === describedSignature(this.described[i])) continue
      if (this.busy(lc)) this.unsettled.add(i)
      else this.refreshCard(i)
    }
  }

  /* The pointer or the tilt's reset is on it: remade now, the card would
     jump under the pointer and drop its hover. */
  private busy(lc: LiveCard): boolean {
    return this.hoveredIndex === lc.index || this.graced === lc || !lc.handle.settled
  }

  private refreshSettled(): void {
    for (const i of this.unsettled) {
      const lc = this.live.get(i)
      if (!lc) {
        this.unsettled.delete(i)
        continue
      }
      if (this.busy(lc)) continue
      this.unsettled.delete(i)
      if (lc.sig !== describedSignature(this.described[i])) this.refreshCard(i)
    }
  }

  /* One card made again from its item's new data, holding its old picture
     until the new one lands (renderer.ts, holdThumb). */
  private refreshCard(index: number): void {
    const lc = this.live.get(index)
    if (!lc) return
    this.loop.wake()
    this.refreshes++
    /* The keyboard focus goes to the same part of the new card: a heart
       pressed with the keyboard (or clicked, which focuses it too) is the
       usual reason an item changed, and a remade card must not drop the
       reader back to the top of the page. */
    const a = document.activeElement
    const part = !a
      ? null
      : a === lc.hit
        ? 'hit'
        : a === lc.fav
          ? 'fav'
          : a === lc.check
            ? 'check'
            : a === lc.previewHit
              ? 'previewHit'
              : null
    const chip = a ? lc.chips.indexOf(a as HTMLElement) : -1
    /* and its elements go where the old card's were, for the same reason:
       mount appends them, and they are moved back to this mark */
    const at = document.createComment('')
    this.hits.insertBefore(at, lc.hit)
    if (this.preview.index === index) this.preview.clear()
    this.unmount(lc)
    this.live.delete(index)
    const end = this.hits.lastChild
    const fresh = this.mount(index)
    for (let n = end ? end.nextSibling : this.hits.firstChild; n; ) {
      const after: ChildNode | null = n.nextSibling
      this.hits.insertBefore(n, at)
      n = after
    }
    at.remove()
    this.live.set(index, fresh)
    fresh.handle.holdThumb(lc.handle)
    this.publishChips()
    const el = part ? fresh[part] : chip >= 0 ? fresh.chips[chip] : null
    el?.focus({ preventScroll: true })
  }

  setSelected(selected: Set<string>): void {
    this.selected = selected
    this.loop.wake()
    /* An image card has a lightbox control only while no selection is
       running, which is Stash's own gate rather than a choice here. Both
       halves follow it: the drawn glyph through the renderer, the target
       through `hidden`. */
    this.renderer.selecting = selected.size > 0
    for (const lc of this.live.values()) {
      const d = this.described[lc.index]
      if (!d) continue
      const on = selected.has(d.id)
      lc.handle.setSelected(on)
      lc.hit.setAttribute('aria-selected', on ? 'true' : 'false')
      lc.check.setAttribute('aria-checked', on ? 'true' : 'false')
      lc.check.setAttribute(
        'aria-label',
        (on ? 'Deselect ' : 'Select ') + (d.name || 'this item'),
      )
      if (lc.previewHit) lc.previewHit.hidden = selected.size > 0
      lc.handle.syncMagnifier()
    }
  }

  setZoom(zoomIndex: number): void {
    if (this.zoomIndex === zoomIndex) return
    this.zoomIndex = zoomIndex
    this.relayout()
  }

  /* The look can change at any moment: the accent picker is a body-class
     flip that fires no React render at all. Cheap to check, and
     the alternative is a card that keeps drawing a palette the user has just
     left. */
  refreshConfig(): boolean {
    const cfg = readCardConfig()
    const sig = configSignature(cfg, themeSignature(readTheme()))
    if (sig === this.sig) {
      this.cfg = cfg
      return false
    }
    this.cfg = cfg
    this.sig = sig
    this.markTitles()
    if (this.ready) {
      this.renderer.refreshTheme(cfg)
      this.relayout()
    }
    return true
  }

  /* ── layout ───────────────────────────────────────────────────────── */

  /* The root's box as the last measure read it (layout.ts, RootBox). */
  private box: RootBox | null = null

  private setShape(wide: boolean): void {
    this.wide = wide
    this.root.setAttribute('data-refract-eg-shape', wide ? 'wide' : 'tall')
  }

  private measure(box: RootBox = readBox(this.root)): GridLayout {
    this.box = box
    return computeLayout({
      root: this.root,
      box,
      kind: this.kind,
      count: this.described.length,
      zoomIndex: this.zoomIndex,
      zoomWidths: zoomWidths(this.kind, this.wide),
      wide: this.wide,
      heightOf: (i, cardW, headerH) =>
        measureCard(this.kind, this.described[i], cardW, headerH).height,
      prevSizeW: this.layout?.sizeW,
    })
  }

  private recompute(next: GridLayout = this.measure()): void {
    this.layout = next
    this.root.style.height = this.layout.totalH + 'px'
    this.renderer.setCacheBudget(this.layout.cardW, this.layout.rowHeights[0] ?? this.layout.headerH)
    this.refreshAnchor()
  }

  private refreshAnchor(): void {
    this.loop.wake()
    this.scroll.scrollers = scrollParents(this.root)
    const r = this.root.getBoundingClientRect()
    /* layout is clean after the rect, so this read is free, and it is the
       one that sees a clamp the grid's own new height caused */
    this.scroll.read()
    this.anchorTop = r.top + this.scroll.top
    this.anchorLeft = r.left + this.scroll.left
  }

  relayout(): void {
    if (!this.ready) return
    this.loop.wake()
    this.clearCards()
    this.recompute()
    this.canvasWrap.style.width = (this.layout?.boxW ?? 0) + CANVAS_BLEED * 2 + 'px'
    this.viewH = window.innerHeight
    this.shape.note()
    this.renderer.resizeView(
      (this.layout?.boxW ?? 0) + CANVAS_BLEED * 2,
      this.viewH + CANVAS_BLEED * 2,
    )
    /* Every baked texture is box-sized, so a new box means rebaking the lot.
       It is the one genuinely expensive operation here, which is why it is
       on relayout and not on the frame. */
    this.renderer.dropBoxTextures()
    this.canvasTop = -1
  }

  /* The row changed width under the grid: the page's scrollbar came or went,
     the sidebar opened, the window was resized. When the cards keep their
     size, which is every scrollbar change once sizingWidth holds the width,
     only their places move, so the box textures stay and nothing blinks. A
     new size is a full relayout. */
  reflow(): void {
    if (!this.ready || !this.layout) return
    this.loop.wake()
    const next = this.measure()
    if (next.cardW !== this.layout.cardW || next.headerH !== this.layout.headerH) {
      this.relayout()
      return
    }
    this.clearCards()
    this.recompute(next)
    this.canvasWrap.style.width = next.boxW + CANVAS_BLEED * 2 + 'px'
    this.renderer.resizeView(next.boxW + CANVAS_BLEED * 2, this.viewH + CANVAS_BLEED * 2)
    this.canvasTop = -1
  }

  private rebuild(next?: GridLayout): void {
    if (!this.ready) return
    this.rebuilds++
    this.loop.wake()
    this.clearCards()
    this.recompute(next)
    this.canvasTop = -1
  }

  private favourite(d: Described): boolean {
    const over = this.favOverride.get(d.id)
    return over === undefined ? d.favourite === true : over
  }

  private clearCards(): void {
    this.preview.clear()
    this.scrub.clear()
    for (const lc of this.live.values()) this.unmount(lc)
    this.live.clear()
    this.unsettled.clear()
    /* React is told the list is empty BEFORE the elements go, or a live
       portal is left writing into a detached node. */
    this.publishChips()
  }

  private unmount(lc: LiveCard): void {
    if (this.hoveredIndex === lc.index) this.hoveredIndex = -1
    /* The element is going, so there is nothing to restore: drop the
       reference rather than writing a rest position into a node that is
       about to be removed. */
    if (this.graced === lc) this.graced = null
    lc.cancelUnhover()
    this.moving?.detach(lc.handle)
    lc.handle.destroy()
    lc.hit.remove()
    lc.fav?.remove()
    lc.check.remove()
    lc.previewHit?.remove()
    if (this.scrub.index === lc.index) this.scrub.clear()
    lc.scrubHit?.remove()
    for (const c of lc.chips) c.remove()
    for (const st of lc.stages) st.remove()
    lc.stages = []
    lc.views = []
  }

  /* ── the popover chips ────────────────────────────────────────────── */

  /* React renders into elements this half made, so the two halves have to
     agree on which elements exist. They agree by this one list, and it is
     published only when it CHANGES: a card mounting and a card unmounting
     are the two events that can change it, and each coalesces into one
     publish at the end of the task it happened in. A scroll that
     re-rendered the React tree per frame would be the document-wide churn
     this rebuild exists to remove. */
  private lastChipSig = ''
  private chipPublish = new ChipPublish(() => {
    if (this.stopped) return
    const out: ChipHostView[] = []
    for (const lc of this.live.values()) for (const v of lc.views) out.push(v)
    const sig = out.map((v) => v.key).join(',')
    if (sig === this.lastChipSig) return
    this.lastChipSig = sig
    this.cb.chipsChanged(out)
  })

  /* React renders the portals before the browser draws
     (grid/src/chipPublish.ts). */
  private publishChips(): void {
    this.chipPublish.request()
  }

  /* ── the frame loop ───────────────────────────────────────────────── */

  private onScroll = (): void => {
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
    this.renderer.resizeView(this.layout.boxW + CANVAS_BLEED * 2, this.viewH + CANVAS_BLEED * 2)
    this.refreshAnchor()
    this.canvasTop = -1
  }

  /* One frame's work; true when it moved, drew or has work waiting, which is
     what keeps the loop running in lite (grid/src/liteSleep.ts). */
  private frame = (): boolean => {
    if (this.stopped) return false
    if (this.renderer.takeRestored()) this.relayout()
    const layout = this.layout
    /* a group list is not drawn on its guessed shape (start) */
    if (!layout || this.holding) return true

    const maxTop = Math.max(0, layout.totalH - this.viewH)
    const want = Math.min(
      maxTop + CANVAS_BLEED,
      Math.max(-CANVAS_BLEED, this.scroll.top - this.anchorTop),
    )
    const moved = want !== this.canvasTop
    if (moved) {
      this.canvasTop = want
      this.canvasWrap.style.transform = 'translate3d(0px,' + want + 'px,0px)'
      this.renderer.setScroll(want, CANVAS_BLEED)
      this.virtualize()
      if (this.moving) {
        const top = this.scroll.top - this.anchorTop
        this.moving.view(top, top + this.viewH)
      }
    }
    if (this.releaseDue) {
      this.releaseDue = false
      this.renderer.releaseUnreferenced()
    }
    if (this.unsettled.size) this.refreshSettled()
    this.renderer.pump()
    this.moving?.tick()
    this.preview.tick()
    this.scrub.tick(performance.now())
    this.applyGrace()
    const drew = this.renderer.present()
    return moved || drew || this.preview.active || this.scrub.active || this.renderer.pending()
  }

  private virtualize(): void {
    const layout = this.layout
    if (!layout || layout.rowTops.length === 0) return
    const top = this.canvasTop - BUFFER
    const bottom = this.canvasTop + this.viewH + BUFFER
    const firstRow = rowAt(layout, top)
    const lastRow = rowAt(layout, bottom)
    const first = Math.max(0, firstRow * layout.cols)
    const last = Math.min(this.described.length, (lastRow + 1) * layout.cols)

    for (const [i, lc] of this.live) {
      if (i < first || i >= last) {
        /* The layer lives inside the card's own container, so a card
           unmounted under the pointer would take a running preview's sprite
           with it and leave this layer believing it still had one. */
        if (this.preview.index === i) this.preview.clear()
        this.unmount(lc)
        this.live.delete(i)
        this.unsettled.delete(i)
      }
    }
    for (let i = first; i < last; i++) {
      if (this.live.has(i)) continue
      this.live.set(i, this.mount(i))
    }
    this.publishChips()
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
      const cell = cellRect(layout, i)
      if (cell.y + cell.h <= top || cell.y >= bottom) continue
      for (const k of lc.handle.cacheKeys()) keep.add(k)
    }
    return keep
  }

  private mount(i: number): LiveCard {
    this.mounts++
    const layout = this.layout!
    const d = this.described[i]
    const cell = cellRect(layout, i)
    const box: CardBox = {
      cardW: layout.cardW,
      cardH: cell.h,
      headerW: layout.headerW,
      headerH: layout.headerH,
      fitH: previewHeight(this.kind, this.zoomIndex, layout.headerH),
    }
    const isSel = this.selected.has(d.id)
    const isFav = this.favourite(d)
    const handle = this.renderer.createCard(d, box, cell.x, cell.y, isSel, isFav)

    /* THE HIT LAYER FOLLOWS THE HOVER. The canvas scales a hovered card
       1.04 about its own centre; every target over it has to walk the same
       transform or the drawn mark and the thing a click lands on separate.
       Measured before this: the drawn card overhung its own hit rect by
       5.4px left, 7.2px top, 6.2px right and 5.0px bottom, and the right
       2.9px of the drawn O chip fell outside the chip's target and through
       to the card. The rects are grown rather than moved, by a CSS transform
       about the card's centre expressed in each element's own coordinates,
       so one number drives the picture and the targets and there is no
       second layout pass per frame. */
    const targets: HTMLElement[] = []
    const raw = (on: boolean): void => {
      handle.setHover(on)
      this.moving?.hover(handle)
      if (on) this.hoveredIndex = i
      else if (this.hoveredIndex === i) this.hoveredIndex = -1
      this.hoverTargets(targets, cell.x + box.cardW / 2, cell.y + box.cardH / 2, on)
      /* THE ANIMATED PREVIEW follows the POINTER and nothing else, which is
         why it is here and not in `virtualize`: a card scrolling into view
         must not start decoding. `enter` on a card with no clip is a no-op,
         so the four types that never have one cost nothing. */
      if (on) this.preview.enter(i, d.preview, handle, box.headerW, box.headerH, box.fitH)
      else if (this.preview.index === i) this.preview.clear()
    }

    /* THE HOVER ENDS WHEN THE POINTER LEAVES THE CARD, and until this it
       did not: the chips and the favourite listened for `pointerenter` and
       for nothing else, so a pointer that left the card ACROSS a chip left
       the card hovered - scaled, tilted, its glare frozen - with nothing
       able to put it back. Measured on the build before this lane, in the
       exact terms of the harness: a real pointer moved onto card 0's tag
       chip and then to (1380, 60), a corner of the page with no card under
       it, left `.refract-eg-raised` on 4 of card 0's targets and the
       tilt reporting `active: true` a full second later, while the DOM card
       beside it reported no `:hover` at all. The popovers make that reach
       ordinary: the chip is now a thing a user aims AT and leaves from.

       Every target holds its own key and the hover ends when the last one
       is released. The release is deferred by one turn of the event loop
       because a pointer crossing from one of this card's targets to
       another fires the leave BEFORE the enter, and clearing at once would
       drop the hover and rebuild it, which costs a texture and a fresh tilt
       for a crossing the user did not make. Any enter inside that turn
       cancels it, so a crossing is silent and a real departure is not. */
    const held = new Set<string>()
    let unhoverTimer = 0
    const cancelUnhover = (): void => {
      window.clearTimeout(unhoverTimer)
      unhoverTimer = 0
    }
    const hover = (key: string, on: boolean): void => {
      if (on) {
        cancelUnhover()
        held.add(key)
        raw(true)
        return
      }
      held.delete(key)
      if (held.size) return
      cancelUnhover()
      unhoverTimer = window.setTimeout(() => {
        unhoverTimer = 0
        if (!held.size) raw(false)
      }, 0)
    }

    /* A real anchor, so the browser gives us the whole of its behaviour:
       middle-click, ctrl-click, copy link address, the status bar, and a tab
       stop in grid order. The click handler turns a plain left click into a
       router push so the SPA does not reload. */
    const href = this.hrefFor(d.id)
    const hit = document.createElement('a')
    hit.className = 'refract-eg-hit'
    hit.href = href
    hit.style.left = cell.x + 'px'
    hit.style.top = cell.y + 'px'
    hit.style.width = box.cardW + 'px'
    hit.style.height = box.cardH + 'px'
    hit.setAttribute('aria-label', d.name || href)
    hit.setAttribute('aria-selected', isSel ? 'true' : 'false')
    hit.textContent = d.name

    hit.addEventListener('pointerenter', () => hover('card', true))
    hit.addEventListener('pointerleave', () => hover('card', false))
    hit.addEventListener('click', (e) => {
      if (e.defaultPrevented) return
      /* Stash's own GridCard: while a selection is running, a click on the
         card toggles it instead of navigating. */
      if (this.cb.isSelecting()) {
        e.preventDefault()
        e.stopPropagation()
        this.cb.select(d.id, !this.selected.has(d.id), e.shiftKey)
        return
      }
      /* Leave the modified clicks to the browser: they are the reason this
         is an anchor and not a div. */
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
      e.preventDefault()
      this.cb.navigate(d.id)
    })
    hit.addEventListener('keydown', (e) => {
      if (e.key === ' ') {
        e.preventDefault()
        this.cb.select(d.id, !this.selected.has(d.id), e.shiftKey)
      }
    })
    this.hits.appendChild(hit)
    targets.push(hit)

    /* THE SELECTION CONTROL. Stash's `.card-check` is a real input sitting
       at the card's top-left with `pointer-events: auto` at all times: it is
       transparent until the card is hovered, but it is always there to be
       clicked or tapped, which is how selection starts on a phone as well as
       with a mouse. This is the same contract. It exists whether or not a
       selection is running, so a first click enters selection mode, and it
       is a sibling of the hit anchor rather than a child of it, because a
       button inside an anchor is invalid and gives assistive technology two
       controls claiming one node.

       Sized to the 44px floor rather than Stash's 17.5, which also fixes the
       smaller harm the review recorded: a click where the checkbox lives
       used to navigate away from the page. */
    const cp = checkPlacement(this.kind)
    const check = document.createElement('button')
    check.type = 'button'
    check.className = 'refract-eg-check'
    check.setAttribute('role', 'checkbox')
    const checkLabel = (on: boolean): string =>
      (on ? 'Deselect ' : 'Select ') + (d.name || 'this item')
    check.setAttribute('aria-label', checkLabel(isSel))
    check.setAttribute('aria-checked', isSel ? 'true' : 'false')
    check.style.width = TOUCH_MIN + 'px'
    check.style.height = TOUCH_MIN + 'px'
    check.style.left = cell.x + cp.x + cp.size / 2 - TOUCH_MIN / 2 + 'px'
    check.style.top = cell.y + cp.y + cp.size / 2 - TOUCH_MIN / 2 + 'px'
    check.addEventListener('pointerenter', () => hover('check', true))
    check.addEventListener('pointerleave', () => hover('check', false))
    check.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      this.cb.select(d.id, !this.selected.has(d.id), e.shiftKey)
    })
    this.hits.appendChild(check)
    targets.push(check)

    /* THE LIGHTBOX TARGET, over an image card's picture and nowhere else.

       Stash's own image card is the only one of the five that carries a
       second gesture on the picture: `ImageCardGrid` hands every unselected
       card `onPreview(index, ev)` and `ImageList` opens the Lightbox with
       it. On the theme's DOM card the target is the WHOLE picture, not the
       glyph: refract.js's `initImageCardLightbox` catches any click on
       `.image-card img` and forwards it to that card's `.preview-button
       button`. So this is one rect over the picture's visible window, which
       is what `.image-card-link`'s `overflow: hidden` leaves of the 240px
       layout box.

       AN ANCHOR, NOT A BUTTON, for the same reason the card's own hit rect
       is one: a plain left click opens the lightbox and every modified click
       is left to the browser, so middle-click, ctrl-click, copy link address
       and the status bar all still work. The DOM card does not manage that -
       its capture-phase handler swallows a ctrl-click too and opens the
       lightbox in place - and this is the one deliberate divergence, in the
       canvas card's favour, recorded in the build log.

       HIDDEN WHILE A SELECTION IS RUNNING, because Stash's own
       `.preview-button` is: `onPreview` is passed only while
       `selectedIds.size < 1`. With this gone the card's own hit rect is what
       the pointer lands on, and that already toggles the selection. */
    let previewHit: HTMLAnchorElement | null = null
    if (this.kind === 'image' && this.cb.openPreview) {
      const m = measureCard(this.kind, d, box.cardW, box.headerH)
      const a = document.createElement('a')
      /* Not "preview": Image Blackout hides every element whose class has
         "preview" in it, and this is a click target, not a picture. */
      a.className = 'refract-eg-magnify'
      a.href = href
      a.setAttribute('aria-label', 'Open ' + (d.name || 'this image') + ' in the lightbox')
      a.style.left = cell.x + m.headerLeft + 'px'
      a.style.top = cell.y + m.headerTop + 'px'
      a.style.width = box.headerW + 'px'
      a.style.height = box.headerH + 'px'
      a.hidden = this.selected.size > 0
      a.addEventListener('pointerenter', () => hover('preview', true))
      a.addEventListener('pointerleave', () => hover('preview', false))
      a.addEventListener('click', (e) => {
        if (e.defaultPrevented) return
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        const open = this.cb.openPreview
        if (!open) return
        e.preventDefault()
        e.stopPropagation()
        open(i, e)
      })
      this.hits.appendChild(a)
      targets.push(a)
      previewHit = a
    }

    /* THE GALLERY CARD'S COVER SCRUBBER, over the bottom 20px of its cover.

       Stash's `HoverScrubber` is a plain `<div>` with `cursor: col-resize`
       that listens for `mousemove`, `mouseleave` and `click`, so this is the
       same thing: a div, not a link, because it has no destination until the
       pointer names an index and Stash's own does the navigation from the
       handler.

       POINTER ONLY, exactly as Stash's is, and deliberately so. Stash's
       `.hover-scrubber-area` is an unlabelled div with no tab stop, and a
       focusable div carrying a drag gesture and no keyboard model would be
       worse than none. Nothing is lost: the card's image-count chip is a
       real link to the gallery's images and is a tab stop on both builds.
       Recorded in the build log rather than left to look like an oversight.

       The index the strip reports is `scrubIndexAt`, which is Stash's own
       `round(offsetX / width * (count - 1))`, and `offsetX` is read from the
       event exactly as Stash reads it. */
    let scrubHit: HTMLElement | null = null
    if (this.kind === 'gallery' && d.scrub) {
      const sc = d.scrub
      const m = measureCard(this.kind, d, box.cardW, box.headerH)
      const strip = document.createElement('div')
      strip.className = 'refract-eg-scrub'
      strip.style.left = cell.x + m.headerLeft + 'px'
      strip.style.top = cell.y + m.headerTop + box.headerH - SCRUB_H + 'px'
      strip.style.width = box.headerW + 'px'
      strip.style.height = SCRUB_H + 'px'
      /* THE DIVISOR IS THE TRANSFORMED WIDTH AND THE NUMERATOR IS NOT, AND
         THAT IS DELIBERATE. `offsetX` is the pointer's position in the
         element's own UNTRANSFORMED coordinates, while
         `getBoundingClientRect().width` is the width after the hover scale,
         so the fraction is compressed by 4% while a card is hovered. That is
         exactly what Stash's `HoverScrubber.getActiveIndex` does
         (`e.currentTarget.getBoundingClientRect()` over
         `e.nativeEvent.offsetX`), and reproducing it is what makes the two
         builds name the same frame: worked through at x 555 on card 1, the
         drawn strip spans 307.10 to 566.47, the pointer is 0.9558 along it,
         `offsetX` is 238.4, and 238.4 / 259.37 * 60 rounds to 55, which is
         what both builds reported. Dividing by the untransformed 249.39
         would give 57 and would be the one number in the walk that did not
         match the theme. P4: the canvas draws what the theme draws. */
      const frameAt = (e: PointerEvent | MouseEvent): number => {
        const w = strip.getBoundingClientRect().width || box.headerW
        return scrubIndexAt(e.offsetX, w, sc.count)
      }
      strip.addEventListener('pointerenter', () => hover('scrub', true))
      strip.addEventListener('pointermove', (e) => {
        this.scrub.enter(i, frameAt(e), handle, sc.preview, sc.count, box.headerW, box.headerH)
      })
      strip.addEventListener('pointerleave', () => {
        this.scrub.leave(i)
        hover('scrub', false)
      })
      strip.addEventListener('click', (e) => {
        e.preventDefault()
        e.stopPropagation()
        /* Stash's own `GalleryCard`: while a selection is running the
           scrubber is `disabled` and the click is left to propagate so the
           card toggles instead. */
        if (this.cb.isSelecting()) {
          this.cb.select(d.id, !this.selected.has(d.id), e.shiftKey)
          return
        }
        this.cb.route('/galleries/' + d.id + '/images/' + frameAt(e))
      })
      this.hits.appendChild(strip)
      targets.push(strip)
      scrubHit = strip
    }

    /* The count row. Two things were lost with it and they are two fixes:
       the DOM's chips are real anchors to a filtered list, and every one of
       them raises a tooltip naming what the icon means. Both come back here
       on a hit layer over the drawn chips, so the canvas keeps the pixels
       and the DOM keeps the affordance. A chip with no destination (the
       hover-popover ones) is a labelled span, not a dead link. */
    const stages: HTMLElement[] = []
    const views: ChipHostView[] = []
    const chips = this.mountChips(d, cell.x, cell.y, box, hover, stages, views)
    for (const c of chips) targets.push(c)

    let fav: HTMLButtonElement | null = null
    const hp = heartPlacement(this.kind, box.cardW)
    if (hp && d.favourite !== null) {
      /* A SIBLING of the hit rect, not a child: a button inside an anchor is
         invalid HTML and gives assistive technology two interactive elements
         claiming the same node. */
      /* The heart's own halo is 42 on a studio card and 33.6 on a tag one.
         10.3's floor is 44, and Stash's own favourite button is 39.2 x 30.5,
         so this is the larger target on both. The drawn heart is unchanged. */
      const zone = Math.max(TOUCH_MIN, hp.size + 14)
      fav = document.createElement('button')
      fav.type = 'button'
      fav.className = 'refract-eg-fav'
      const label = (on: boolean): string =>
        on ? 'Remove ' + d.name + ' from favourites' : 'Add ' + d.name + ' to favourites'
      fav.setAttribute('aria-label', label(isFav))
      fav.setAttribute('aria-pressed', isFav ? 'true' : 'false')
      fav.style.width = zone + 'px'
      fav.style.height = zone + 'px'
      fav.style.left = cell.x + hp.cx - zone / 2 + 'px'
      fav.style.top = cell.y + hp.cy - zone / 2 + 'px'
      fav.addEventListener('pointerenter', () => hover('fav', true))
      fav.addEventListener('pointerleave', () => hover('fav', false))
      fav.addEventListener('click', (e) => {
        e.preventDefault()
        e.stopPropagation()
        /* The item as the page has it now, not as this card was built: a
           card under the pointer waits to be remade with new data
           (refreshChanged), and its own `d` can be a favourite behind. */
        const now = this.described[i]
        const next = !this.favourite(now && now.id === d.id ? now : d)
        const apply = (on: boolean): void => {
          this.favOverride.set(d.id, on)
          handle.setFav(on)
          fav!.setAttribute('aria-pressed', on ? 'true' : 'false')
          fav!.setAttribute('aria-label', label(on))
        }
        apply(next)
        /* Optimistic, and it puts itself back if the server refuses - and
           now it SAYS so. Stash's own studio card is silent here, which the
           review recorded; silence is still the 6.21 fault and this is the
           one of the two halves that is ours to fix. */
        this.cb.setFavourite(d.id, next).catch(() => {
          apply(!next)
          this.cb.reportFailure(
            (next ? 'Could not add ' : 'Could not remove ') +
              (d.name || 'this item') +
              (next ? ' to favourites.' : ' from favourites.'),
          )
        })
      })
      this.hits.appendChild(fav)
      targets.push(fav)
    }

    return {
      handle,
      hit,
      fav,
      check,
      previewHit,
      scrubHit,
      chips,
      cancelUnhover,
      stages,
      views,
      index: i,
      sig: handle.signature,
    }
  }

  /* Grow this card's targets with the drawn card.

     A CSS transform rather than four rewritten `left`/`top`/`width`/`height`
     pairs: the origin is the card's centre expressed in each element's own
     box, so `scale(1.04)` on the target and `scale.set(1.04)` on the
     container describe the same motion about the same point, and a rest
     position is never recomputed and so can never drift from the one the
     baker used. `transform` also costs no layout, which the width and
     position properties would, once per pointer move across a row.

     LITE is the one condition where nothing moves: `15_lite.css` replaces
     the card's transform with `transform: none`, so the drawn card stays put
     and the targets have nothing to follow. Reduced motion is NOT that
     condition; see `setHover`.

     The z-index bump is what the DOM does too: a hovered `.grid-card` gets
     `z-index: 1000` and covers its neighbours, so a hovered card's own
     targets have to outrank a resting neighbour's chips, which sit at 2. */
  private hoverTargets(els: HTMLElement[], cx: number, cy: number, on: boolean): void {
    const lift = on && !this.cfg.lite
    for (const el of els) {
      if (!lift) {
        el.style.transform = ''
        el.style.transformOrigin = ''
        el.classList.remove('refract-eg-raised')
        continue
      }
      const ex = parseFloat(el.style.left) || 0
      const ey = parseFloat(el.style.top) || 0
      el.style.transformOrigin = cx - ex + 'px ' + (cy - ey) + 'px'
      el.style.transform = 'scale(' + HOVER_SCALE + ')'
      /* "raised", not "hovering": Image Blackout hides every element whose
         class has "hover" in it, so a card's targets went as it was hovered. */
      el.classList.add('refract-eg-raised')
    }
  }

  /* THE GRACE REGION UNDER A TILTED CARD. Relayed from the performer grid,
     where grid-hosts built it; this is that ruling applied to these five.

     The hit layer stays untilted by entitygrids-fixes-4's ruling, but the
     drawn card does not stay inside its own rect. Measured on this bundle
     before this change, `/studios?perPage=250` at 1440 with a real pointer
     at (25, 150): the drawn card's box was 7.03, 133.11, 288.10 x 301.16 and
     its hit rect 11.54, 136.42, 284.11 x 297.34, so the picture overhung its
     own target by 4.51px on the left and 3.31px at the top, and a pointer
     moved to (9, 150) - inside the drawn card, outside the rect - ended the
     hover while the DOM card beside it stayed hovered. The review priced it
     at 4.51 and said it was now reachable, because until this round there
     was no lean for a pointer to follow into.

     So while the tilt actually holds a card, that card's own hit rect
     becomes the drawn card's bounding box. It is still a rectangle, which is
     the ruling; it is just the right rectangle. The tilt's projection
     already carries `scale3d(1.04)`, so the CSS scale comes off while the
     grown box is live or the grace would be 1.04 too generous.

     IT MAY NOT CLAIM A NEIGHBOUR. The grown rect may take the whole of the
     gutter, because nothing is drawn there and the hovered card's own
     picture reaches into it; it may not reach the neighbour's card, because
     a card that can be clicked while the pointer is over the one beside it
     is worse than a hover that ends early. The DOM is more generous than
     that (a hovered `.grid-card` takes `z-index: 1000` and its transformed
     box genuinely overlaps its neighbour's), and this is the deliberate
     half-step grid-hosts settled on.

     ONLY THE CARD'S RECT GROWS. The checkbox, the count chips, the
     favourite, the lightbox target and the scrubber strip are painted over
     it and keep their own boxes, so no drawn thing moves inside its own
     target. */
  private graced: LiveCard | null = null

  private clearGrace(): void {
    const lc = this.graced
    const layout = this.layout
    this.graced = null
    if (!lc || !layout) return
    const cell = cellRect(layout, lc.index)
    lc.hit.style.left = cell.x + 'px'
    lc.hit.style.top = cell.y + 'px'
    lc.hit.style.width = layout.cardW + 'px'
    lc.hit.style.height = cell.h + 'px'
    /* The pointer may still be on the card, with the tilt merely resetting,
       so the hover scale goes back on rather than off. */
    if (this.hoveredIndex === lc.index && !this.cfg.lite) {
      lc.hit.style.transformOrigin =
        layout.cardW / 2 + 'px ' + cell.h / 2 + 'px'
      lc.hit.style.transform = 'scale(' + HOVER_SCALE + ')'
    }
  }

  private applyGrace(): void {
    const layout = this.layout
    const lc = this.hoveredIndex >= 0 ? this.live.get(this.hoveredIndex) : null
    const tilt = this.renderer.tilt
    if (!lc || !layout || !tilt || !tilt.active) {
      if (this.graced) this.clearGrace()
      return
    }
    if (this.graced && this.graced !== lc) this.clearGrace()
    const r = tilt.readout()
    if (!r) {
      if (this.graced) this.clearGrace()
      return
    }
    /* THE BOX IS NOT CENTRED ON THE CARD, so its POSITION has to be read and
       not only its size: a perspective projection moves the near edge
       outward and the far edge in, so at one corner the drawn card sticks
       out on two sides and sits INSIDE on the other two. A pad derived from
       the width alone would be generous on the wrong two sides. */
    const ox = this.anchorLeft - this.scroll.left
    const oy = this.anchorTop - this.scroll.top
    const cell = cellRect(layout, lc.index)
    const cardL = cell.x
    const cardT = cell.y
    const cardR = cardL + layout.cardW
    const cardB = cardT + cell.h
    /* The gutter, and not one pixel more. Rows are not a fixed pitch on this
       grid, so the vertical gutter is the layout's own `gapY` rather than a
       pitch minus a height. */
    const gapX = Math.max(0, layout.pitchX - layout.cardW)
    const gapY = Math.max(0, layout.gapY)
    const left = clamp(r.rect[0] - ox, cardL - gapX, cardL)
    const top = clamp(r.rect[1] - oy, cardT - gapY, cardT)
    const right = clamp(r.rect[0] + r.rect[2] - ox, cardR, cardR + gapX)
    const bottom = clamp(r.rect[1] + r.rect[3] - oy, cardB, cardB + gapY)
    const st = lc.hit.style
    const wpx = right - left + 'px'
    const hpx = bottom - top + 'px'
    if (st.width !== wpx || st.height !== hpx) {
      st.left = left + 'px'
      st.top = top + 'px'
      st.width = wpx
      st.height = hpx
    }
    /* the projection carries `scale3d(1.04)` already */
    if (st.transform) {
      st.transform = ''
      st.transformOrigin = ''
    }
    this.graced = lc
  }

  /* One hit rect per drawn chip, plus one per HALF of a chip that is two of
     Stash's links (the group card's related-group button), positioned from
     the same maths the plate baker lays the row out with, so the target is
     over the mark rather than near it. */
  private mountChips(
    d: Described,
    cardX: number,
    cardY: number,
    box: CardBox,
    hover: (key: string, on: boolean) => void,
    stages: HTMLElement[],
    views: ChipHostView[],
  ): HTMLElement[] {
    const hits = chipHits(this.kind, d, box.cardW, box.cardH, box.headerH)
    const out: HTMLElement[] = []
    for (const h of hits) {
      const chip = h.chip
      /* ONE HALF OF A SEGMENTED CHIP, which is one of Stash's two
         related-group links. The chip's own hit is still made, for the
         button the two links sit inside: the segments come after it in this
         loop and so take the pointer where they overlap it. Everything below
         reads the half's own href, label and list where there is one, and
         the chip's otherwise, so the element, the tab stop, the ring, the
         pointer and the popover plumbing are one code path. */
      const seg = h.segment
      const href = seg ? seg.href : chip.href
      const title = seg ? seg.title : chip.title
      /* A segmented chip's own list belongs to the half that has one, never
         to the button. */
      const popover = seg ? seg.popover : chip.segments ? undefined : chip.popover
      /* R5. A chip with no destination was a `<span>`, which no keyboard can
         reach: Stash's own is a `<button>` inside the popover trigger and is
         a tab stop on every card. A button here is the same stop, takes the
         house ring on focus, and is a real control rather than a decorated
         label - Enter or Space on it toggles the card while a selection is
         running, exactly as a click does.

         IT NOW OPENS THE POPOVER LIST TOO, where the DOM card's chip has
         one. See `chips.ts`: the list is Stash's own `HoverPopover` holding
         Stash's own links, portalled into the stage element made below and
         anchored on this button, so the pill the user aimed at is the pill
         the list opens under. The button itself is unchanged - same
         element, same tab order, same ring, same click. */
      const el = document.createElement(href ? 'a' : 'button')
      if (!href) (el as HTMLButtonElement).type = 'button'
      el.tabIndex = 0
      el.className = 'refract-eg-count'
      el.title = title
      if (href) {
        ;(el as HTMLAnchorElement).href = href
        el.addEventListener('click', (e) => {
          const me = e as MouseEvent
          /* A LINKED CHIP FOLLOWS ITS LINK, selection or no selection.

             This used to toggle the card while a selection was running, on
             the strength of a claim about Stash that is measurably false.
             Stash's chip is a `Link` and its navigation runs: a real click
             on card 0's scene count on `/studios?q=vixen` with card 0
             selected leaves the list for
             `/scenes?c=(...Pole Vixens...)&sortby=date` on the DOM grid,
             and the canvas grid now leaves for the same URL. P4 and P6:
             Stash owns the behaviour, and something the DOM grid can do may
             not become impossible here.

             The chips with no destination are unchanged. Stash's own are
             popover triggers rather than links, they have nowhere to follow
             to, and a click or an Enter on one still toggles the card while
             a selection is running. */
          if (me.metaKey || me.ctrlKey || me.shiftKey || me.altKey || me.button !== 0) return
          e.preventDefault()
          e.stopPropagation()
          this.cb.route(href)
        })
      } else {
        el.addEventListener('click', (e) => {
          if (!this.cb.isSelecting()) return
          const me = e as MouseEvent
          e.preventDefault()
          e.stopPropagation()
          this.cb.select(d.id, !this.selected.has(d.id), me.shiftKey)
        })
        el.setAttribute('aria-label', title)
      }
      const key = 'chip' + out.length
      el.addEventListener('pointerenter', () => hover(key, true))
      el.addEventListener('pointerleave', () => hover(key, false))
      el.style.left = cardX + h.x + 'px'
      el.style.top = cardY + h.y + 'px'
      el.style.width = h.w + 'px'
      el.style.height = h.h + 'px'
      this.hits.appendChild(el)
      out.push(el)

      /* THE POPOVER'S STAGE. A `<div>` inside a `<button>` is not phrasing
         content, and `HoverPopover` renders its trigger as a div, so the
         piece is portalled into a SIBLING of the chip rather than into the
         chip. It draws nothing, it is not a tab stop and it takes no
         pointer (the hit layer's own `pointer-events: none` is inherited
         and nothing here opts in), so it is invisible to every measurement
         but a node count. The chip forwards its own crossings into it; see
         `chips.ts`. */
      if (popover) {
        el.setAttribute('aria-haspopup', 'true')
        const stage = document.createElement('div')
        stage.className = 'refract-eg-chip-stage'
        this.hits.appendChild(stage)
        stages.push(stage)
        /* A HALF'S LIST HANGS ON THE BOX STASH HANGS ITS OWN ON, which is
           the trigger div `ContainingGroupsCount` wraps its link in. Since
           1.25.1 that div and the link are one box, the chip's full 24
           (03_cards.css sets both `inline-flex` at the row's height), so
           the stage takes the half's own rect. It is still the reference
           rather than the half's button, so it joins the card's targets
           below and grows with the card on hover, exactly as the DOM's
           trigger does: a list that did not would drift the moment the card
           rose. */
        let target: HTMLElement | undefined
        if (seg) {
          stage.style.position = 'absolute'
          stage.style.left = cardX + h.x + 'px'
          stage.style.top = cardY + h.y + 'px'
          stage.style.width = h.w + 'px'
          stage.style.height = h.h + 'px'
          target = stage
          out.push(stage)
        }
        views.push({
          key: d.id + ':' + chip.icon + ':' + ++chipSerial,
          el: stage,
          anchor: el,
          target,
          popover,
        })
      }
    }
    return out
  }

  private hrefFor(id: string): string {
    switch (this.kind) {
      case 'studio':
        return '/studios/' + id
      case 'tag':
        return '/tags/' + id
      case 'group':
        return '/groups/' + id
      case 'gallery':
        return '/galleries/' + id
      case 'image':
        return '/images/' + id
    }
  }

  /* A small, stable read-out for the measuring harness. There is nothing to
     inspect in a canvas: without this, "is the palette actually the
     user's" and "did the zoom relayout happen" are unanswerable from a probe,
     and 10.1's rule is that an unmeasurable claim is an unproven one. */
  private publishDiagnostics(): void {
    const w = window as unknown as { __refractEntityGrid?: Record<string, unknown> }
    const self = this
    const bag = (w.__refractEntityGrid ??= {})
    bag[this.kind] = {
      get kind() {
        return self.kind
      },
      get memory() {
        return self.renderer.memory()
      },
      /* The frame loop: asleep at rest in lite (grid/src/liteSleep.ts). */
      get loop() {
        return { asleep: self.loop.asleep, frames: self.loop.frames, sleeps: self.loop.sleeps }
      },
      get cardW() {
        return self.layout?.cardW ?? null
      },
      get cols() {
        return self.layout?.cols ?? null
      },
      get mode() {
        return self.layout?.mode ?? null
      },
      get headerW() {
        return self.layout?.headerW ?? null
      },
      get headerH() {
        return self.layout?.headerH ?? null
      },
      /* A group list's box shape and how it was decided (coverShape.ts). */
      get shape() {
        return self.shapeRun ? self.shapeRun.state() : null
      },
      get rowHeights() {
        return (self.layout?.rowHeights ?? []).slice(0, 12)
      },
      get rowTops() {
        return (self.layout?.rowTops ?? []).slice(0, 12)
      },
      get totalH() {
        return self.layout?.totalH ?? null
      },
      get liveCards() {
        return self.live.size
      },
      get zoomIndex() {
        return self.zoomIndex
      },
      get config() {
        return self.cfg
      },
      get signature() {
        return self.sig
      },
      get canvasTop() {
        return self.canvasTop
      },
      get textures() {
        return {
          glass: self.renderer.glassTextures(),
          plates: self.renderer.plateCount(),
          thumbs: self.renderer.thumbCount(),
        }
      },
      get thumbsDrawn() {
        return self.renderer.thumbsDrawn
      },
      /* new data for items on the page (redescribe): what it cost */
      get mounts() {
        return self.mounts
      },
      get rebuilds() {
        return self.rebuilds
      },
      get refreshes() {
        return self.refreshes
      },
      get unsettled() {
        return [...self.unsettled]
      },
      /* live cards with a picture on, their own or one held */
      get picturesShown() {
        let n = 0
        for (const lc of self.live.values()) if (lc.handle.pictureShown) n++
        return n
      },
      /* There is nothing to inspect in a canvas: without this, "is the clip
         actually playing" and "did a black frame reach the card" are
         unanswerable from a probe. */
      get preview() {
        return self.preview.state()
      },
      get scrub() {
        return self.scrub.state()
      },
      /** Which card the pointer is on, and the box its lightbox glyph is
          drawn at, in the root's own coordinates. */
      get hovered() {
        return self.hoveredIndex
      },
      get magnifier() {
        const lc = self.live.get(self.hoveredIndex) ?? self.live.get(0)
        if (!lc || !self.layout) return null
        const box = lc.handle.magBox()
        if (!box) return null
        const cell = cellRect(self.layout, lc.index)
        return {
          index: lc.index,
          x: +(cell.x + box.x).toFixed(2),
          y: +(cell.y + box.y).toFixed(2),
          w: box.w,
          h: box.h,
          alpha: box.alpha,
        }
      },
    }
  }

  stop(): void {
    /* React is told the list is empty BEFORE anything is removed, and
       SYNCHRONOUSLY: the debounced publish would never run, and a portal
       left pointing at a detached stage writes into nothing. */
    this.lastChipSig = ''
    this.cb.chipsChanged([])
    this.stopped = true
    try {
      const w = window as unknown as { __refractEntityGrid?: Record<string, unknown> }
      if (w.__refractEntityGrid) {
        delete w.__refractEntityGrid[this.kind]
        if (Object.keys(w.__refractEntityGrid).length === 0) delete w.__refractEntityGrid
      }
    } catch {
      /* ignore */
    }
    this.loop.stop()
    this.shapeRun?.drop()
    this.offPics?.()
    this.offPics = null
    this.preview.destroy()
    this.scrub.destroy()
    window.clearTimeout(this.scrollIdle)
    window.removeEventListener('scroll', this.onScroll, { capture: true })
    window.removeEventListener('resize', this.onResize)
    const keep = this.cfg?.lite ? this.inViewKeys() : null
    this.clearCards()
    if (this.renderer.movingSink === this.onMoving) this.renderer.movingSink = null
    this.moving?.destroy()
    this.renderer.park(keep)
    this.canvasWrap.remove()
    this.hits.remove()
  }
}

/* Whether two lists are the same items in the same order. */
function sameIds(a: Described[], b: Described[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i].id !== b[i].id) return false
  return true
}

/* Whether every card keeps its place and its size. */
function sameLayout(a: GridLayout, b: GridLayout): boolean {
  const same = (x: number[], y: number[]): boolean => x.length === y.length && x.every((v, i) => v === y[i])
  return (
    a.cols === b.cols &&
    a.cardW === b.cardW &&
    a.sizeW === b.sizeW &&
    a.headerW === b.headerW &&
    a.headerH === b.headerH &&
    a.originX === b.originX &&
    a.originY === b.originY &&
    a.pitchX === b.pitchX &&
    a.totalH === b.totalH &&
    a.boxW === b.boxW &&
    a.mode === b.mode &&
    a.gapY === b.gapY &&
    a.count === b.count &&
    same(a.rowTops, b.rowTops) &&
    same(a.rowHeights, b.rowHeights)
  )
}
