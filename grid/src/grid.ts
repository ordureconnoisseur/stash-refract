import { navUtils } from './pluginApi'
import { cellRect, computeLayout, type GridLayout } from './layout'
import {
  CardHandle,
  GridRenderer,
  CHECK_BOX,
  CHECK_LEFT,
  CHECK_SIZE,
  CHECK_TOP,
  FLIP_PHASE,
  GLOW_PAD,
  HOVER_SCALE,
  type CardSubject,
} from './renderer'
import {
  bannerText,
  pillsFor,
  FAV_BUTTON_RIGHT,
  FAV_BUTTON_SIZE,
  FAV_BUTTON_TOP,
  type PlateHit,
} from './plate'
import { TAB_BAND, type BackHit } from './back'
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
/* THE BLEED IS THE GLOW'S OWN REACH, on both axes.

   Every tier halo is baked into a texture padded by `GLOW_PAD`, so 120px is
   exactly how far past a card any of them can reach and there is nothing
   beyond it to show. At 24 the surface cut Legendary's halo square: measured
   on `/studios/315/performers` at 1440, the canvas ground above the first
   card was flat page background from 43px up, where the DOM's was still
   6.7 units above it at 83px and 1.1 at 143px.

   The two axes cost differently, which is why they are two constants rather
   than one. X grows the canvas: the surface is `boxW + 2X` wide, so every
   pixel of it is drawn every frame. Y costs NOTHING, because the canvas is
   the viewport's height either way and Y only widens the clamp on the
   transform that positions it: at rest the surface sits Y above the grid's
   top instead of 24, and at the end of the list it may run Y past the last
   row. Its bottom cannot fall short of the viewport, because the clamp only
   engages while the grid's top is more than Y below the viewport's. */
const CANVAS_BLEED = GLOW_PAD
const CANVAS_BLEED_Y = GLOW_PAD

/* THE TOUCH FLOOR, ON THE ONE GRID WHERE IT IS FREE.

   6.11 is width-driven and not touch-gated, and `12_mobile.css` turns the
   card row into a two-column grid at 768 and below. That is the same
   question, so it is read from the same place: `layout.mode` is `grid`
   exactly when the theme's own mobile rule is in force, so nothing here
   writes a second copy of the breakpoint.

   Measured at 390 on the deployed candidate, the four canvas targets were
   the card 171.09 x 255.70, the favourite 50.38 square, the selection check
   31.50 square, the Scenes pill 41.27 x 23.42 and the country caption
   43.94 x 13.09. Only the first two clear 44. The check target had already
   been grown once, from the 17.50 disc Stash draws to 31.50, on exactly
   this reasoning; a 13.09px-tall country link is the only route to the
   country filter on a phone.

   This layer is the reason the floor costs nothing here. It is generated
   HTML over a picture: its rects are ours, they are tied to no element
   Stash renders, and growing one moves no drawn pixel. The rule below is
   therefore about the TARGETS only, and above 768 nothing changes at all.

   Two bands may not overlap, because the second one would silently take the
   first one's taps. A pill band and a caption band on the same card are
   resolved by splitting the gap between the two DRAWN boxes, and neither
   band is ever clipped inside its own drawn box: a target smaller than 44
   is a smaller target, a target that no longer covers its own glyph is a
   bug. */
const TOUCH_MIN = 44

export interface GridCallbacks {
  /** router push; a path, because the card links to more than one place */
  navigate: (path: string) => void
  select: (id: string, selected: boolean, shiftKey: boolean) => void
  isSelecting: () => boolean
  /** Stash's own performer mutation, supplied by the React half. */
  setFavourite: (id: string, on: boolean) => Promise<unknown>
  /** Say so when a write fails, through Stash's own toast. A heart that
      silently puts itself back is a heart the user will press again. */
  reportFailure: (message: string) => void
}

interface LiveCard {
  handle: CardHandle
  hit: HTMLAnchorElement
  fav: HTMLButtonElement
  check: HTMLButtonElement
  /** the anchors laid over the plate's own links, once the plate is baked */
  extra: HTMLElement[]
  /* The flip tab's target. Null when the theme draws no tab: with
     `refract-pc-hide-back` set, or with the back configured to a look this
     bundle does not bake, the DOM card has no tab either. */
  flip: HTMLButtonElement | null
  /** the anchors over the back's own media stills, while the card is turned */
  backLinks: HTMLElement[]
  /** which turn the pending midpoint belongs to */
  flipToken: number
  /* ONE HOVER REGION, NOT THREE.

     The favourite button is a SIBLING of the hit anchor rather than a child
     (a button inside an anchor is invalid HTML and gives assistive
     technology two interactive elements on one node), and it is painted over
     it. So moving the pointer onto the heart fired `pointerleave` on the
     anchor, the card stopped being hovered, and the renderer stopped drawing
     the heart: measured, the 48px heart box was byte-identical to its
     resting state with the pointer sitting in the middle of it, mean
     absolute difference 0.00. The click still landed, which is worse, not
     better: the user was aiming at something invisible.

     The cure is to make the card's hover state the UNION of its parts rather
     than one element's own. Every part registers itself here on enter and
     drops out on leave, and the card is hovered while the set is not empty.
     Boundary events fire leave-then-enter, so crossing from the card body
     onto the heart never empties the set. */
  hover: Set<string>
  index: number
  /** the card's own centre in the hit layer's coordinates, so a target can
      be scaled about the same point the drawn card is scaled about */
  cx: number
  cy: number
}

/* Stash prints the disambiguation after the name for exactly one reason:
   two performers with the same name are otherwise the same card. The plate
   draws it now; the hit anchor's accessible name carries it too, because a
   label read aloud has no picture beside it to disambiguate from. */
function accessibleName(p: CardSubject): string {
  const dis = (p.disambiguation ?? '').trim().replace(/^\(|\)$/g, '')
  return dis ? p.name + ' ' + dis : p.name
}

function subLabel(key: string, p: CardSubject): string {
  if (key === 'country') return 'Performers from ' + (p.country ?? '')
  if (key === 'scenes') return 'Scenes with ' + p.name
  if (key === 'images') return 'Images of ' + p.name
  if (key === 'galleries') return 'Galleries with ' + p.name
  if (key === 'groups') return 'Groups with ' + p.name
  return p.name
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
  /* WHICH CARDS ARE TURNED OVER, kept here rather than on the card.

     A canvas grid virtualises: scroll far enough and the CardHandle for a
     turned card is destroyed, and a card that quietly came back face-up
     would be a card that undid what the reader did. Keyed by performer id,
     so it survives virtualisation, a resize that rebuilds every card, and
     paging back to the same page -- exactly the way `favOverride` does, and
     for the same reason. The DOM card's own state has the same life: it is a
     class on a node React keeps. */
  private flipped = new Set<string>()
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
      lc.check.setAttribute('aria-checked', on ? 'true' : 'false')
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

  private unmount(lc: LiveCard): void {
    lc.handle.destroy()
    lc.hit.remove()
    lc.fav.remove()
    lc.check.remove()
    lc.flip?.remove()
    for (const el of lc.extra) el.remove()
    for (const el of lc.backLinks) el.remove()
    lc.extra = []
    lc.backLinks = []
  }

  private clearCards(): void {
    for (const lc of this.live.values()) this.unmount(lc)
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
      maxTop + CANVAS_BLEED_Y,
      Math.max(-CANVAS_BLEED_Y, window.scrollY - this.anchorTop),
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
        this.unmount(lc)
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
    /* Through cellRect, so a short final row is centred the way Stash's own
       flex row centres it. Placing from `originX` here and from cellRect
       elsewhere would have been two readers of one question. */
    const cell = cellRect(layout, i)
    const x = cell.x
    const y = cell.y
    const isSel = this.selected.has(p.id)
    const isFav = this.favourite(p)

    const lc: LiveCard = {
      handle: null as unknown as CardHandle,
      hit: null as unknown as HTMLAnchorElement,
      fav: null as unknown as HTMLButtonElement,
      check: null as unknown as HTMLButtonElement,
      extra: [],
      flip: null,
      backLinks: [],
      flipToken: 0,
      hover: new Set<string>(),
      index: i,
      cx: x + layout.cardW / 2,
      cy: y + layout.cardH / 2,
    }

    /* THE HIT ELEMENTS ARE BUILT BEFORE THE CARD, NOT AFTER IT.

       `renderer.createCard` requests the card's plate from inside the
       `CardHandle` constructor, and a plate already in the renderer's cache
       is handed back SYNCHRONOUSLY, which runs `placePlateHits` before this
       function has finished. On a card's first mount the plate is baked a
       few frames later and nothing showed, which is why every cold load,
       every navigate-away-and-back and every switch flip measured clean; on
       a RE-mount, which is what scrolling a virtualised grid does
       continuously, `lc.check` was still null and the insertion died on
       `at.nextSibling`. The throw escaped `virtualize`, so every card the
       scroll would have mounted was skipped, and after one scroll to the
       bottom and back the grid was empty for the rest of the session.

       Deferring the callback would have hidden the throw and left the
       sub-anchors in the wrong tab position on a re-mount. Building the
       three hit elements first, and appending them, makes a re-mount the
       same code path as a first mount, which is what it has to be. */
    const hoverPart = (el: HTMLElement, name: string): void => {
      el.addEventListener('pointerenter', () => {
        lc.hover.add(name)
        this.setCardHover(lc, true)
      })
      el.addEventListener('pointerleave', () => {
        lc.hover.delete(name)
        if (lc.hover.size === 0) this.setCardHover(lc, false)
      })
    }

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
    /* The accessible name carries the disambiguation, for the reason Stash
       prints it at all: two performers with the same name are otherwise the
       same card, and that is truer of a label read aloud than of one seen. */
    const label = accessibleName(p)
    hit.setAttribute('aria-label', label)
    hit.setAttribute('aria-selected', isSel ? 'true' : 'false')
    hit.textContent = label
    lc.hit = hit

    hoverPart(hit, 'card')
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
      this.cb.navigate('/performers/' + p.id)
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
    /* THE BUTTON IS NOT THE GLYPH. `plate.ts` records the measurement in so
       many words and `pages-front` already places its hit rect from it: the
       drawn heart is the 48.39px svg centred 35.99 from the card's right
       edge and 36.70 down, but the thing you aim at is
       `button.favorite-button`, 50.39 square with its right edge 16.39 in
       and its top 11.50 down. This sized the target to the GLYPH, which put
       it 6.6px right of the DOM's and 2px small. */
    const zone = FAV_BUTTON_SIZE
    const fav = document.createElement('button')
    fav.type = 'button'
    fav.className = 'refract-grid-fav'
    const favLabel = (on: boolean): string =>
      on ? 'Remove ' + p.name + ' from favourites' : 'Add ' + p.name + ' to favourites'
    fav.setAttribute('aria-label', favLabel(isFav))
    fav.setAttribute('aria-pressed', isFav ? 'true' : 'false')
    fav.style.width = zone + 'px'
    fav.style.height = zone + 'px'
    fav.style.left = x + layout.cardW - FAV_BUTTON_RIGHT - zone + 'px'
    fav.style.top = y + FAV_BUTTON_TOP + 'px'
    lc.fav = fav
    hoverPart(fav, 'fav')
    fav.addEventListener('pointerenter', () => lc.handle?.setHeartHover(true))
    fav.addEventListener('pointerleave', () => lc.handle?.setHeartHover(false))
    fav.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      const next = !this.favourite(p)
      const apply = (on: boolean): void => {
        this.favOverride.set(p.id, on)
        lc.handle?.setFav(on)
        fav.setAttribute('aria-pressed', on ? 'true' : 'false')
        fav.setAttribute('aria-label', favLabel(on))
      }
      apply(next)
      /* Optimistic, and it puts itself back if the server refuses, saying
         so where every other Stash failure says it.

         6.21 asks an error for what happened AND what to do. The sentence
         stopped at the first half, so it named the performer and left the
         reader with nothing to act on. The second clause names the control
         the reader is looking at, because the heart is back where it started
         and pressing it again is the whole of the recovery. */
      void Promise.resolve()
        .then(() => this.cb.setFavourite(p.id, next))
        .catch(() => {
          apply(!next)
          this.cb.reportFailure(
            (next ? 'Could not add ' : 'Could not remove ') +
              p.name +
              (next ? ' to favourites. ' : ' from favourites. ') +
              'Press the heart again to retry.',
          )
        })
    })

    /* 6.19's checkbox, which this grid had no drawing of and no target for.
       Measured against the DOM grid: 40 `.card-check` elements there, none
       here, so the only ways into a selection were "Select All" in the
       toolbar's ellipsis menu and Space on a keyboard-focused card. The
       target is larger than the 17.5px disc it covers, because the drawn
       circle is Stash's size and this only says where the click lands.
       `role="checkbox"` rather than a real input: Stash owns the selection
       and this forwards to it (P4). */
    const check = document.createElement('button')
    check.type = 'button'
    check.className = 'refract-grid-check'
    check.setAttribute('role', 'checkbox')
    check.setAttribute('aria-checked', isSel ? 'true' : 'false')
    check.setAttribute('aria-label', 'Select ' + p.name)
    const checkBox = this.touchFloor() ? Math.max(CHECK_BOX, TOUCH_MIN) : CHECK_BOX
    check.style.width = checkBox + 'px'
    check.style.height = checkBox + 'px'
    check.style.left = x + CHECK_LEFT + CHECK_SIZE / 2 - checkBox / 2 + 'px'
    check.style.top = y + CHECK_TOP + CHECK_SIZE / 2 - checkBox / 2 + 'px'
    lc.check = check
    hoverPart(check, 'check')
    check.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      this.cb.select(p.id, !this.selected.has(p.id), e.shiftKey)
    })

    /* THE FLIP CONTROL.

       A real button, because it is one on the DOM card: it takes focus, it
       has an accessible name, and Enter and Space activate it with no key
       handling here at all. There WAS a keydown handler calling
       `preventDefault` on Space, on the belief that Space would scroll the
       page: a focused button's default action for Space IS activation, and
       cancelling it is what stopped Space from working. Measured, not
       reasoned: with the handler, a real Space on the focused control left
       the card face-up and its three targets visible; without it, the card
       turns and its back's three links appear.

       WHERE. The drawn tab is 27 x 40 tucked into the card's right edge at
       mid-height, and polish-3 gave it a 44px band that hangs off the tab's
       own right edge and reaches inward, centred on the card's mid-height:
       `.refract-card-flip-btn::after` is 44 x 44 at `top: 50%; right: 0`
       with a -50% translate, which resolves against the button's padding
       box. Measured on the live card at 1440 that puts the band's right edge
       at the card's inner right edge and its centre on the card's centre
       line, which is what these two numbers are.

       The band is a target, not a drawn thing: the canvas draws the 27px
       tab and nothing here moves. */
    let flip: HTMLButtonElement | null = null
    if (this.renderer.drawsBack()) {
      flip = document.createElement('button')
      flip.type = 'button'
      flip.className = 'refract-grid-flip'
      /* the theme's own name, on both faces: `title` and `aria-label` are
         both "Flip card" and neither changes when the card turns */
      flip.title = 'Flip card'
      flip.setAttribute('aria-label', 'Flip card')
      flip.style.width = TAB_BAND + 'px'
      flip.style.height = TAB_BAND + 'px'
      flip.style.left = x + layout.cardW - 1 - TAB_BAND + 'px'
      flip.style.top = y + layout.cardH / 2 - TAB_BAND / 2 + 'px'
      lc.flip = flip
      hoverPart(flip, 'flip')
      flip.addEventListener('pointerenter', () => lc.handle?.setTabHover(true))
      flip.addEventListener('pointerleave', () => lc.handle?.setTabHover(false))
      flip.addEventListener('click', (e) => {
        e.preventDefault()
        e.stopPropagation()
        this.setFlip(lc, !this.flipped.has(p.id), true)
      })
    }

    this.hits.appendChild(hit)
    this.hits.appendChild(fav)
    this.hits.appendChild(check)
    if (flip) this.hits.appendChild(flip)

    /* Only now, with `lc.hit`, `lc.fav` and `lc.check` in the document, is
       it safe to build the card: a cached plate answers from inside this
       call and `placePlateHits` runs before it returns. */
    lc.handle = this.renderer.createCard(p, x, y, isSel, isFav, (hits) =>
      this.placePlateHits(lc, hits, x, y),
    )
    /* The back is only ever built by a flip, which is always after this
       function has returned, so unlike the plate's callback this one cannot
       fire from inside the constructor. */
    lc.handle.onBackHits = (hits) => this.placeBackHits(lc, hits, x, y)
    lc.handle.onTabGone = () => {
      lc.flip?.remove()
      lc.flip = null
      this.clearBackLinks(lc)
    }
    /* A card that was turned over before it was virtualised comes back
       turned, and without the animation: replaying a 480ms turn on every
       card the scroll re-mounts is not a state restore, it is a light show. */
    if (this.flipped.has(p.id)) this.setFlip(lc, true, false)
    return lc
  }

  /* ── the turn ──────────────────────────────────────────────────────────
     One place that says a card is turned over, so the drawn card, its
     targets and the remembered set cannot disagree -- the same shape
     `setCardHover` has for hover.

     WHAT GOES INERT. On the DOM every child of a flipped card except the
     back and the tab is `visibility: hidden`, which takes it out of hit
     testing and out of the tab order at once. So the card's own link, its
     heart and its checkbox go with it, and the three media stills on the
     back come in. Anything else would leave the canvas card able to do
     something the DOM card cannot. */
  private setFlip(lc: LiveCard, on: boolean, animate: boolean): void {
    const p = this.performers[lc.index]
    if (!p) return
    if (on) this.flipped.add(p.id)
    else this.flipped.delete(p.id)
    lc.handle?.setFlipped(on, animate)
    /* THE TARGETS CHANGE AT THE MIDPOINT, NOT AT THE CLICK.

       `refractDoPerformerFlip` adds `refract-show-back` inside its own
       `setTimeout(235)`, at the invisible edge, so for the first half of the
       turn the DOM card is still its front and its front's links still work.
       Doing it on the click instead would make the card unclickable a fifth
       of a second before it looked it. The token guards a second flip
       arriving while the first is still turning. */
    const token = ++lc.flipToken
    const apply = (): void => {
      if (lc.flipToken !== token) return
      for (const el of [lc.hit, lc.fav, lc.check, ...lc.extra] as HTMLElement[]) {
        if (!el) continue
        el.style.visibility = on ? 'hidden' : ''
      }
      if (!on) this.clearBackLinks(lc)
    }
    if (!animate || this.cfg.reducedMotion) apply()
    else window.setTimeout(apply, FLIP_PHASE * 1000)
  }

  private clearBackLinks(lc: LiveCard): void {
    for (const el of lc.backLinks) el.remove()
    lc.backLinks = []
  }

  /* The back's media stills, given back their clicks. Same construction as
     `placePlateHits`: real anchors with Stash's own hrefs, inserted after
     this card's own controls so Tab reaches them with the card. */
  private placeBackHits(lc: LiveCard, hits: BackHit[], x: number, y: number): void {
    this.clearBackLinks(lc)
    if (!hits.length) return
    for (const h of hits) {
      const a = document.createElement('a')
      a.className = 'refract-grid-sub refract-grid-backlink'
      a.href = h.href
      a.style.left = x + h.x + 'px'
      a.style.top = y + h.y + 'px'
      a.style.width = h.w + 'px'
      a.style.height = h.h + 'px'
      a.setAttribute('aria-label', h.label)
      a.textContent = h.label
      a.addEventListener('pointerenter', () => {
        lc.hover.add('back-' + h.key)
        this.setCardHover(lc, true)
      })
      a.addEventListener('pointerleave', () => {
        lc.hover.delete('back-' + h.key)
        if (lc.hover.size === 0) this.setCardHover(lc, false)
      })
      a.addEventListener('click', (e) => {
        if (e.defaultPrevented) return
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        e.preventDefault()
        e.stopPropagation()
        this.cb.navigate(h.href)
      })
      const at = lc.backLinks.length
        ? lc.backLinks[lc.backLinks.length - 1]
        : (lc.flip ?? lc.check)
      this.hits.insertBefore(a, at.nextSibling)
      lc.backLinks.push(a)
    }
    if (lc.hover.size > 0) this.hoverTargets(lc, true)
  }

  /* THE PLATE'S OWN LINKS, GIVEN BACK THEIR CLICKS.

     On the DOM card the country caption is
     `a href="/performers?c=(country EQUALS XX)..."` and the Scenes pill is
     `a href="/scenes?c=(performers INCLUDES_ALL id)..."`; the counts Stash
     draws in its own popover row keep their hrefs too. On the canvas all of
     those are painted pixels inside the card's own anchor, so a click on any
     of them went to the performer page. That is `HIDDEN_INVENTORY` G14,
     which refract.js had restored on the DOM card the same day this
     candidate was cut, reappearing on a new surface.

     The URLs are Stash's own, through `PluginApi.utils.NavUtils`, rather
     than rebuilt here: the criterion encoding, the reserved-character
     escaping and the default sort all belong to Stash and have changed
     between releases (P4). With no NavUtils there is simply no extra anchor,
     which is the state this started in.

     The plate is baked a few frames after the card mounts and its geometry
     is only known once it has been, so this runs when the hits arrive. */
  private placePlateHits(lc: LiveCard, hits: PlateHit[], x: number, y: number): void {
    for (const el of lc.extra) el.remove()
    lc.extra = []
    if (!hits.length) return
    const p = this.performers[lc.index]
    if (!p) return

    const linked = hits.filter((h) => {
      const href = this.hrefFor(h.key, p)
      return !!href && href !== '#'
    })
    const bands = this.touchBands(linked, this.layout!.cardH)

    for (let i = 0; i < linked.length; i++) {
      const h = linked[i]
      const band = bands[i]
      const href = this.hrefFor(h.key, p) as string
      const a = document.createElement('a')
      a.className = 'refract-grid-sub'
      a.href = href
      a.style.left = x + band.x + 'px'
      a.style.top = y + band.y + 'px'
      a.style.width = band.w + 'px'
      a.style.height = band.h + 'px'
      const text = subLabel(h.key, p)
      a.setAttribute('aria-label', text)
      a.textContent = text
      a.addEventListener('pointerenter', () => {
        lc.hover.add('sub-' + h.key)
        this.setCardHover(lc, true)
      })
      a.addEventListener('pointerleave', () => {
        lc.hover.delete('sub-' + h.key)
        if (lc.hover.size === 0) this.setCardHover(lc, false)
      })
      a.addEventListener('click', (e) => {
        if (e.defaultPrevented) return
        if (this.cb.isSelecting()) {
          e.preventDefault()
          e.stopPropagation()
          this.cb.select(p.id, !this.selected.has(p.id), e.shiftKey)
          return
        }
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        e.preventDefault()
        e.stopPropagation()
        this.cb.navigate(href)
      })
      /* Inserted after this card's own check button rather than appended,
         so a card's country and Scenes links sit beside it in DOM order and
         Tab reaches them with the card. Appending put every sub-anchor in
         the page after every card's, which is a tab order nobody could
         follow. */
      const at = lc.extra.length ? lc.extra[lc.extra.length - 1] : lc.check
      this.hits.insertBefore(a, at.nextSibling)
      lc.extra.push(a)
    }
    /* the plate lands a few frames after the card mounts, so a pointer that
       is already on the card would leave the new anchors untransformed */
    if (lc.hover.size > 0) this.hoverTargets(lc, true)
  }

  /* THE HIT LAYER WALKS THE CARD'S HOVER TRANSFORM.

     `.grid-card:hover` is `transform: scale3d(1.04, 1.04, 1.04)` and the
     canvas card obeys it, but every rect in the hit layer was positioned once
     at mount and never touched again, so a hovered card grew under targets
     that stood still. Measured at 1440, a hovered card is 285.84 wide against
     its 273.19 target, which puts 6.3px of drawn card outside its own anchor
     on each side and more than that past a pill's; a click on the drawn edge
     of the Scenes pill fell through to the card.

     One scale about the card's own centre, written as a `transform-origin`
     in each element's own box, so `HOVER_SCALE` drives the picture and the
     targets from one place (6.1: two readers of one question). A transform
     rather than four rewritten position and size properties: it costs no
     layout, and a rest position that is never recomputed cannot drift from
     the one the baker used. The hovered card's targets also take a z-index
     over a resting neighbour's, which is what `03_cards.css` does with
     `z-index: 1000` on a hovered `.grid-card`; without it a later card's
     anchors sit over the grown ones purely by document order.

     THE FLOATING TIERS ARE NOT FOLLOWED HERE. Legendary and Perfect bob and
     scale every frame in `tick`, and a per-frame write to four inline styles
     per card is the kind of document-wide churn this rebuild exists to
     remove. Under reduced motion they do not float at all, and at default
     motion the drift is the same 4 to 12px the theme's own floating card has
     against its own hit box. Recorded rather than fixed. */
  private hoverTargets(lc: LiveCard, on: boolean): void {
    const els: (HTMLElement | null)[] = [
      lc.hit,
      lc.fav,
      lc.check,
      lc.flip,
      ...lc.extra,
      ...lc.backLinks,
    ]
    for (const el of els) {
      if (!el) continue
      if (on) {
        const left = parseFloat(el.style.left) || 0
        const top = parseFloat(el.style.top) || 0
        el.style.transformOrigin = lc.cx - left + 'px ' + (lc.cy - top) + 'px'
        el.style.transform = 'scale(' + HOVER_SCALE + ')'
        el.style.zIndex = '1'
      } else {
        el.style.transform = ''
        el.style.transformOrigin = ''
        el.style.zIndex = ''
      }
    }
  }

  /* One place that says a card is hovered, so the drawn card and its targets
     can never disagree about it. */
  private setCardHover(lc: LiveCard, on: boolean): void {
    lc.handle?.setHover(on)
    this.hoverTargets(lc, on)
  }

  /* The theme's own mobile rule, read from the layout that already answered
     it, rather than a second copy of 768 written here (6.1: two readers of
     one question). */
  private touchFloor(): boolean {
    return this.layout?.mode === 'grid'
  }

  /* Grow each linked plate rect into a band at least TOUCH_MIN tall, about
     its own centre so no drawn thing moves inside its target, clamped to the
     card so a band never reaches into the row below, then split any two
     bands that would overlap. Widths are left alone: the Scenes pill's
     neighbours in the strip are drawn pills that are NOT links, and a wider
     band would quietly turn a tap on the O count into a scenes filter. */
  private touchBands(
    hits: PlateHit[],
    cardH: number,
  ): { x: number; y: number; w: number; h: number }[] {
    const bands = hits.map((h) => ({ x: h.x, y: h.y, w: h.w, h: h.h }))
    if (!this.touchFloor()) return bands

    for (let i = 0; i < hits.length; i++) {
      const h = hits[i]
      if (h.h >= TOUCH_MIN) continue
      const grown = Math.min(TOUCH_MIN, cardH)
      let top = h.y + h.h / 2 - grown / 2
      if (top < 0) top = 0
      if (top + grown > cardH) top = cardH - grown
      /* never clipped inside its own glyph */
      if (top > h.y) top = h.y
      const bottom = Math.max(top + grown, h.y + h.h)
      bands[i].y = top
      bands[i].h = bottom - top
    }

    for (let i = 0; i < bands.length; i++) {
      for (let j = i + 1; j < bands.length; j++) {
        const a = bands[i]
        const b = bands[j]
        if (a.x + a.w <= b.x || b.x + b.w <= a.x) continue
        if (a.y + a.h <= b.y || b.y + b.h <= a.y) continue
        const ha = hits[i]
        const hb = hits[j]
        const aFirst = ha.y + ha.h / 2 <= hb.y + hb.h / 2
        const up = aFirst ? a : b
        const dn = aFirst ? b : a
        const hu = aFirst ? ha : hb
        const hd = aFirst ? hb : ha
        /* the midpoint of the clear gap between the two DRAWN boxes, or of
           their centres when the boxes themselves overlap and there is no
           gap to split */
        const cut =
          hu.y + hu.h <= hd.y
            ? (hu.y + hu.h + hd.y) / 2
            : (hu.y + hu.h / 2 + hd.y + hd.h / 2) / 2
        const upBottom = Math.max(Math.min(up.y + up.h, cut), hu.y + hu.h)
        up.h = upBottom - up.y
        const dnTop = Math.min(Math.max(dn.y, cut), hd.y)
        dn.h = dn.y + dn.h - dnTop
        dn.y = dnTop
      }
    }
    return bands
  }

  /* Which drawn things are links, and where they go. The tag count is
     deliberately not one: in Stash it is a hover popover rather than a link,
     and refract.js draws its pill as a plain readout for the same reason. */
  private hrefFor(key: string, p: CardSubject): string | null {
    const nav = navUtils()
    if (!nav) return null
    try {
      if (key === 'country') return nav.makePerformersCountryUrl?.(p) ?? null
      if (key === 'scenes') return nav.makePerformerScenesUrl?.(p) ?? null
      if (key === 'images') return nav.makePerformerImagesUrl?.(p) ?? null
      if (key === 'galleries') return nav.makePerformerGalleriesUrl?.(p) ?? null
      if (key === 'groups') return nav.makePerformerGroupsUrl?.(p) ?? null
    } catch {
      /* a builder that throws costs one link, not the card */
      return null
    }
    return null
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
      /* One number per hit-layer element kind. Without these, "is there a
         way to select a card with a mouse" and "did the country caption get
         its link back" are unanswerable from a probe, which is how both went
         missing unnoticed in the first place. */
      get checkTargets() { return self.hits.querySelectorAll('.refract-grid-check').length },
      get subLinks() { return self.hits.querySelectorAll('.refract-grid-sub').length },
      /* What the mounted cards were drawn WITH: the banner line and the stat
         strip, read back through the same two functions the bake reads them
         through. A canvas has no text to query, and both the rating value
         and the missing disambiguation were faults only a comparison against
         the DOM card's own text could find. */
      get cards() {
        const out: unknown[] = []
        for (const lc of self.live.values()) {
          const p = self.performers[lc.index]
          if (!p) continue
          out.push({
            id: p.id,
            banner: bannerText(p),
            pills: pillsFor(p, self.cfg).map((q) => ({
              key: q.key,
              label: q.label,
              value: q.value,
              empty: q.empty,
            })),
          })
        }
        return out
      },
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
