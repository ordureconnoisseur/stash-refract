import { TAB_BAND, type BackHit } from '../../grid/src/back'
import { cardHeightFor } from '../../grid/src/layout'
import { sizingWidth } from '../../grid/src/sizing'
import {
  badgeRowFor,
  CardHost,
  HOST_BORDER,
  neutraliseTarget,
  openOnFocus,
  placeCardHost,
  resetCaptionRowH,
  SceneCardHost,
  type CardHostSpec,
} from './card-hosts'
import { RowRenderer, takeRow, type PerformerCardHandle, type SceneCardHandle } from './renderer'
import { ScenePrefetch, warmScenePageWhenIdle } from '../../grid/src/prefetch'
import { onCardPictures } from '../../grid/src/cardPictures'
import { FrameLoop } from '../../grid/src/liteSleep'
import { onPics } from '../../grid/src/pics'
import { avatarRects, countRects, sceneCardHeight } from './scene-plate'
import { FAV_BUTTON_RIGHT, FAV_BUTTON_SIZE, FAV_BUTTON_TOP } from '../../grid/src/plate'
import { setFavorite } from './pluginApi'
import { preview } from './preview'
import { configSignature, readFrontConfig, type FrontConfig, type RowKind } from './settings'
import { isScene, sceneTitle, type PerformerSubject, type Subject } from './subject'
import { cardLabel } from '../../grid-scenes/src/scenecode'

/* The hover preview's read-out for the measuring harness
   (window.__refractFront.preview). It is made out here, closing over this
   module only: made inside a row's publishDiagnostics it shared that
   method's scope with the getters there, which hold the row, so the first
   row ever drawn and its whole front page stayed alive for the rest of the
   session (4,081 detached nodes, audit 2026-12, 4.2). */
const previewState = (): unknown => preview.state()

/* One carousel row: the layout, the virtualisation, the hit layer and the
   scroll behaviour. React owns one div; everything inside it is this.

   The DOM inside a drawn row is a canvas, a transparent rect per VISIBLE
   card, one small link per visible avatar, the two arrows and the progress
   bar. Nothing in it paints, because a styled DOM layer over a moving canvas
   re-rasterises its filters every frame, which is the cost the rebuild exists
   to remove.

   The row wears Stash's own `slick-slider` and `slick-list` class names, and
   the theme's own `stash-carousel-bar`, deliberately: `08_misc_mid.css`
   styles the arrows, hides slick's dots and paints the progress bar off those
   selectors, so wearing them means the row is the theme's carousel rather
   than an imitation of it. It carries `data-stash-slick="1"` so refract.js's
   own `initSlickCarousels` stands down on it: that is the marker the function
   already uses for idempotency, and it is the right gate here rather than a
   body-class early return, because a page with the setting on can still hold
   Stash's own carousels for row types this bundle does not draw, and those
   still want the theme's enhancements. */

/* `.slick-list { padding: 14px 0; margin: -14px 0 }` in the theme: vertical
   breathing room so a hover-scaled card is not clipped by the overflow the
   horizontal scroll needs, with the outer height unchanged. */
const STRIP_PAD = 14
/* `.card { margin: 5px }` on every card in a slide. */
const CARD_MARGIN = 5
/* Stash pins `.recommendation-row .card.zoom-1 { width: 320px }`; the
   performer card is `width: 20rem`. Both are fixed, not container-derived,
   which is why a home-page card does not change size with the window.

   EXCEPT ON A PHONE, where Stash narrows the carousel's cards and the two
   cards narrow differently. `FrontPage/styles.scss`:

     @media (max-width: 576px) {
       .slick-list .scene-card.card, .slick-list .studio-card.card,
       .slick-list .gallery-card.card, .slick-list .image-card.card
         { width: 20rem }
       .slick-list .group-card.card     { width: 16rem }
       .slick-list .performer-card.card { width: 16rem }
     }

   The scene card does not move, because the file's last rule,
   `.recommendation-row .card.zoom-1 { width: 320px }`, ties that selector on
   specificity and wins on order; a home-page scene card carries `zoom-1` and a
   home-page performer card carries no zoom class at all, so only the performer
   card takes the 16rem. Measured on the theme's rows at 390, 480, 540, 575 and
   576: the performer card is 224 x 338.09 at every one of them and 280 x
   420.41 from 577 up, with the scene card 320 wide throughout. The canvas was
   drawing 280 at every width, so every phone performer row stood 84px taller
   than the theme's and pushed the next row down by it. */
const SCENE_CARD_W = 320
const PERFORMER_CARD_REM = 20
const PERFORMER_CARD_REM_PHONE = 16
/* Stash's own breakpoint, read as a media query rather than compared against
   `innerWidth`, because that is the question the stylesheet is asking and the
   two answers part company under browser zoom. */
const PHONE_CARD_MQ = '(max-width: 576px)'

function phoneCards(): boolean {
  try {
    if (typeof window.matchMedia === 'function') return window.matchMedia(PHONE_CARD_MQ).matches
  } catch {
    /* fall through to the width */
  }
  return window.innerWidth <= 576
}

/* STASH TAKES EVERY CAROUSEL CARD TO 98% OF ITS SLIDE, and that rule is the
   whole of the 1.41px the front-adopt review measured on the performer card.
   `FrontPage/styles.scss`:

     .container-fluid .slick-slide { display: flex; height: auto; }
     .slick-slide .card { height: 98%; }

   The slide is `height: auto` and lands on the card's own height plus its two
   5px margins, 429.0 at 1440, and the card is then 98% of that. Measured on
   the live DOM card at 1440 under reduced motion (the top-rated performers are
   Legendary and Perfect tier and the theme floats and scales them every frame,
   so a card read at default motion is 289.13 wide rather than 280 and every
   number with it is off):

     card   280 x 420.406, declared height 420.406px, border-box, 1px border
     slide  290 x 429, computed height 429px

   429 x 0.98 is 420.42, which in Chrome's sixty-fourths is 26906/64, exactly
   the 420.40625 the card reads. `cardHeightFor` is not short: it lays out
   every list grid and grid-back-2 measured it exact there to a hundredth, so
   the 98% belongs here, on the one surface whose cards are carousel slides.

   WHAT THE EXTRA 1.41px SHOWS, measured rather than assumed: nothing the
   reader can see. The card's only in-flow child is `.thumbnail-section`, local
   (1, 1) 278 x 417, so 1.406px of the card's content box sits below the
   picture and the 1px bottom border below that -- and `.card-section`, the
   chin, is `position: absolute; bottom: 0` and 76.54px tall, so it covers that
   band completely. The band is chin, not background. So the card grows and
   everything the plate anchors to its bottom edge moves down with it, which is
   what the DOM card does; the portrait sprite covers 1.41px more than the
   DOM's picture does, under the chin, where no pixel of it is visible. */
const SLIDE_CARD_HEIGHT = 0.98

/* Chrome lays out in sixty-fourths of a pixel, so a percentage height comes
   back floored to 1/64. Matching that is the difference between 420.42 and the
   420.40625 the DOM card actually reads. */
function slideCardHeight(naturalH: number): number {
  return Math.floor((naturalH + CARD_MARGIN * 2) * SLIDE_CARD_HEIGHT * 64) / 64
}

/* How far one arrow click moves, from `core/recommendations.ts`. slick picks
   the first breakpoint at or above the window width, so these are max-widths
   read upwards. */
function slickPreferred(windowWidth: number): number {
  if (windowWidth <= 801) return 1
  if (windowWidth <= 1170) return 2
  if (windowWidth <= 1542) return 3
  if (windowWidth <= 1909) return 4
  return 5
}

/* A ROW ENDS ON WHOLE CARDS AND A SET PEEK, NOT ON WHATEVER IS LEFT OVER.
   At Stash's fixed widths the remainder was arbitrary: 159px of a third scene
   at 860, a 30px sliver of a fourth at 1060, 269 at 1300, and at 860 the
   last whole performer card's flip button sat under the Next arrow. So the
   card gives a little: the strip less a 40px peek is shared between the whole
   number of cards nearest the natural width, as long as that keeps the card
   within 0.78 to 1.25 of it. The peek is the Next arrow's 32px and its 4px
   inset with 4 to spare, so the arrow sits on the next card's edge and never
   on a whole card. Where neither neighbour fits the range (a phone's 224px
   performer card, which already shows 135px of the next) or the row has too
   few cards to fill the strip, the natural width stands. */
const PEEK = 40
const FIT_MIN = 0.78
const FIT_MAX = 1.25

function fitWholeCards(cardW: number, boxW: number, count: number): number {
  const pitch = cardW + CARD_MARGIN * 2
  if (count * pitch <= boxW) return cardW
  const room = boxW - PEEK
  let best = cardW
  let bestD = Number.POSITIVE_INFINITY
  for (const n of [Math.floor(room / pitch), Math.ceil(room / pitch)]) {
    if (n < 1) continue
    const w = Math.floor(room / n - CARD_MARGIN * 2)
    const scale = w / cardW
    if (scale < FIT_MIN || scale > FIT_MAX) continue
    if (Math.abs(scale - 1) < bestD) {
      best = w
      bestD = Math.abs(scale - 1)
    }
  }
  return best
}

/* The root font size, which the performer card's rem width is read in. */
function rootRem(): number {
  try {
    const v = parseFloat(getComputedStyle(document.documentElement).fontSize)
    if (Number.isFinite(v) && v > 4) return v
  } catch {
    /* fall through */
  }
  return 14
}

/* The card's width and natural height in a strip `sizeW` wide holding `count`
   cards. One formula for the row's own `measure` and for the height the page
   reserves before any row has its cards (`reservedStripHeight`). */
function cardFor(kind: RowKind, sizeW: number, count: number, rem: number): { w: number; naturalH: number } {
  /* The performer card's 20rem becomes 16rem at Stash's own phone
     breakpoint; the scene card's 320px does not move, for the reason written
     over `PERFORMER_CARD_REM_PHONE`. */
  const perfRem = phoneCards() ? PERFORMER_CARD_REM_PHONE : PERFORMER_CARD_REM
  let w = kind === 'scene' ? SCENE_CARD_W : perfRem * rem
  /* A strip too narrow for even one card and its margins: the card takes
     what there is. Reached by a window narrower than any phone rather than by
     the breakpoint above, which leaves 366px of strip for a 224px card. */
  if (sizeW > 0 && w + CARD_MARGIN * 2 > sizeW) w = Math.max(120, sizeW - CARD_MARGIN * 2)
  w = fitWholeCards(w, sizeW, count)
  return { w, naturalH: kind === 'scene' ? sceneCardHeight(w) : cardHeightFor(w) }
}

/* The strip is the card plus its own 5px margins, inside the theme's 14px
   breathing room (see `stripHeight`). */
function stripFor(naturalH: number): number {
  return naturalH + CARD_MARGIN * 2 + STRIP_PAD * 2
}

/** The strip height a row of this kind takes in a box `boxW` wide, known
    before the row has its cards: what the page reserves for it while Stash's
    row is still loading (component.ts, `reserveRows`), so the canvas row
    mounts at the height its skeleton already held. The count is not known
    yet and is taken as a full row; a row too short to fill the strip keeps
    the card's natural width and mounts a little shorter. */
export function reservedStripHeight(kind: RowKind, boxW: number): number {
  return stripFor(cardFor(kind, boxW, Number.POSITIVE_INFINITY, rootRem()).naturalH)
}

const SLIDE_MS = 300
/* The flip's invisible midpoint, where the DOM card adds `refract-show-back`
   inside its own `setTimeout(235)`. `FLIP_PHASE` is seconds in the renderer. */
const FLIP_PHASE_MS = 235
const WHEEL_THRESHOLD = 40
/* THE SAME 24px refract.js USES (`SLICK_DRAG_MIN`), and it is one number
   doing two jobs on purpose, because it does both on the theme's rows too.
   Below it the gesture is a click: nothing moves and the card opens, which is
   what Stash does and what the theme's carousel does. At or above it the row
   moves and the click that follows the release is swallowed. The old 6px slop
   made a slightly shaky click on this page do nothing at all while the same
   shake on the theme's page opened the scene, which is two builds disagreeing
   about where a click stops being a click. */
const DRAG_MIN = 24
/* `.studio-overlay { max-width: 40%; right: 0.7rem; top: 0.7rem }` on the
   scene card, with its picture pinned to 50px tall. */
const STUDIO_HIT_W = 0.4
const STUDIO_HIT_H = 50
const STUDIO_INSET = 9.8

export interface RowCallbacks {
  navigate: (href: string) => void
}

interface LiveCard {
  handle: SceneCardHandle | PerformerCardHandle
  /* One host per card, carrying the DOM card's class anatomy so a plugin that
     decorates a card by class finds one. Every rect below lives INSIDE it, in
     the card's own coordinates, which is what makes `.scene-card:hover` true
     while the pointer is on any of them. */
  host: SceneCardHost | CardHost
  hit: HTMLAnchorElement
  extras: HTMLElement[]
  /* The scene card's tag pill, which is a target and a popover rather than a
     link to another entity, so it is held by name: the rest of `extras` is
     walked by index and a slot that may or may not exist is how that walk
     goes wrong. */
  tag: HTMLAnchorElement | null
  /* The flip control. Null on a scene card, and on a performer card when the
     theme draws no tab: `refract-pc-hide-back` takes it off the DOM card
     outright, and a 44px target over nothing is worse than no target. */
  flip: HTMLButtonElement | null
  /** the anchors over the back's own media stills, while the card is turned */
  backLinks: HTMLElement[]
  /** guards a second flip arriving while the first is still turning */
  flipToken: number
  slot: number
}

function mod(a: number, n: number): number {
  return ((a % n) + n) % n
}

export class RowController {
  private root: HTMLElement
  private list!: HTMLElement
  private hits!: HTMLElement
  private prev!: HTMLButtonElement
  private next!: HTMLButtonElement
  private fill!: HTMLElement
  private renderer = new RowRenderer()
  /* a hovered or pressed scene card's scene into Stash's cache (prefetch.ts) */
  private prefetch = new ScenePrefetch()
  private cb: RowCallbacks

  private items: Subject[] = []
  private kind: RowKind
  private cfg: FrontConfig
  private cfgSig: string

  private cardW = 0
  private cardH = 0
  /* The card's height before Stash's `.slick-slide .card { height: 98% }`
     resolves: what the slide measures, and what the strip is built on. */
  private naturalH = 0
  private pitch = 0
  private viewW = 0
  /* The strip width the card was last sized from, which is not always the
     strip's live width: see `measure`. Undefined until the first measure. */
  private sizeW: number | undefined
  private infinite = false
  private step = 1

  /** scroll position in px along the virtual strip */
  private offset = 0
  private target = 0
  private animFrom = 0
  private animStart = 0
  private animating = false

  private live = new Map<number, LiveCard>()
  private favOverride = new Map<string, boolean>()
  /* WHICH CARDS ARE TURNED OVER, BY PERFORMER ID AND NOT BY SLOT. A carousel
     virtualises and an infinite one re-uses slots, so the card the reader
     turned over is destroyed by a slide and rebuilt by the next one; kept by
     slot it would come back face-up, or worse, a different performer would come
     back turned. Beside `favOverride` and for the same reason: a row that
     quietly undid what the reader did is a row they stop trusting. */
  private flipped = new Set<string>()
  /* Asks for every display frame, except in lite at rest (grid/src/liteSleep.ts). */
  private loop = new FrameLoop(() => this.frame(), () => this.cfg.lite)
  private stopped = false
  private visible = true
  private io: IntersectionObserver | null = null
  private ready = false
  private lastDrawnOffset = Number.NaN

  constructor(root: HTMLElement, kind: RowKind, cb: RowCallbacks) {
    this.root = root
    this.kind = kind
    this.cb = cb
    this.cfg = readFrontConfig()
    this.cfgSig = configSignature(this.cfg)
    this.build()
  }

  private build(): void {
    this.root.className = 'slick-slider refract-front-strip'
    this.root.setAttribute('data-stash-slick', '1')

    this.list = document.createElement('div')
    this.list.className = 'slick-list refract-front-list'
    this.root.appendChild(this.list)

    this.hits = document.createElement('div')
    this.hits.className = 'refract-front-hits'
    this.list.appendChild(this.hits)

    this.prev = document.createElement('button')
    this.prev.type = 'button'
    this.prev.className = 'slick-arrow slick-prev'
    this.prev.setAttribute('aria-label', 'Previous')
    this.next = document.createElement('button')
    this.next.type = 'button'
    this.next.className = 'slick-arrow slick-next'
    this.next.setAttribute('aria-label', 'Next')
    this.root.appendChild(this.prev)
    this.root.appendChild(this.next)

    const bar = document.createElement('div')
    bar.className = 'stash-carousel-bar'
    this.fill = document.createElement('div')
    this.fill.className = 'stash-carousel-fill'
    bar.appendChild(this.fill)
    this.root.appendChild(bar)

    this.prev.addEventListener('click', (e) => {
      e.preventDefault()
      this.advance(-1)
    })
    this.next.addEventListener('click', (e) => {
      e.preventDefault()
      this.advance(1)
    })
    this.list.addEventListener('wheel', this.onWheel, { passive: false })
    this.list.addEventListener('pointerdown', this.onPointerDown)
    this.root.addEventListener('keydown', this.onKeyDown)
  }

  async start(items: Subject[]): Promise<boolean> {
    this.items = items
    this.measure()
    /* EVERY READ BEFORE THE FIRST WRITE. `measure` lays the page out once;
       the renderer then reads the root font size and the accent from
       computed style (`rowLook`, and the top of `init`), and with the strip
       height already written those reads restyled the row a second time:
       measured, a forced style recalc of 216 elements per row on every visit
       to the home page, and 20 to 30ms on a cold load. Started first and
       written after, the renderer's reads land on the layout `measure` just
       paid for. `init`'s reads all happen before its first await, so the
       call is started here and awaited below. */
    let pending: Promise<boolean> | boolean
    /* A rejected `app.init` is a row with no canvas, and a row with no canvas
       has to say so rather than sit on the page as an empty strip; the caller
       falls back on `false`. */
    try {
      /* A kept renderer of this kind from the last visit (renderer.ts,
         `kept`), else a new one. */
      const keptR = takeRow(this.kind)
      if (keptR) {
        this.renderer = keptR
        keptR.adopt(this.list, this.cardW, this.cardH, this.naturalH, this.viewW, this.stripHeight(), this.cfg)
        pending = true
      } else {
        pending = this.renderer.init(
          this.list,
          this.kind,
          this.cardW,
          this.cardH,
          this.naturalH,
          this.viewW,
          this.stripHeight(),
          this.cfg,
        )
      }
    } catch {
      pending = false
    }
    this.root.style.setProperty('--refract-front-h', this.stripHeight() + 'px')
    let ok = false
    try {
      ok = await pending
    } catch {
      ok = false
    }
    if (!ok || this.stopped) {
      if (!this.stopped) this.renderer.destroy()
      return false
    }
    if (this.kind === 'scene') warmScenePageWhenIdle()
    /* THE HIT LAYER HAS TO PAINT ABOVE THE CANVAS, and until this lane it did
       not matter which way round they were: every rect in the layer was
       transparent, so a canvas painted over it looked exactly the same. The
       renderer appends its canvas to this same list when `init` resolves,
       which is after the constructor built the hit layer, so the canvas was
       the later sibling and won.

       Now the layer carries other people's VISIBLE controls: Ascension's rank
       badge, Advanced Rating's heart, stash-multiview's add button. Measured
       before this line: the badge and the heart were in the document, at the
       right box, with `opacity: 1` and the card reading `:hover` true, and
       the screenshot showed bare artwork where the DOM card showed both. A
       DOM read cannot see this and an `elementFromPoint` cannot either,
       because the canvas is `pointer-events: none` and is skipped by hit
       testing whether or not it is painted on top.

       Moving the layer rather than giving it a `z-index`: it is one line, it
       needs no rule in a stylesheet, and DOM order is what decided the answer
       in the first place. */
    this.list.appendChild(this.hits)
    this.renderer.setOriginY(STRIP_PAD + CARD_MARGIN)
    this.ready = true
    if (this.kind !== 'scene') this.offCardPictures = onCardPictures(this.onCardPictures)
    this.offPics = onPics(this.onPics)
    this.publishDiagnostics()
    this.frame()
    this.loop.start()
    return true
  }

  /* A card picture saved in the sheet: that performer's cards in this row
     draw it now, without a reload. */
  private offCardPictures: (() => void) | null = null
  private onCardPictures = (id: string): void => {
    this.loop.wake()
    for (const lc of this.live.values()) {
      const h = lc.handle as PerformerCardHandle
      if (typeof h.performer === 'function' && h.performer().id === id) h.refreshPicture()
    }
  }

  /* SFW Switch or Image Blackout turned on or off (grid/src/pics.ts): every
     card in this row shows its pictures again the way the page now allows,
     and the page's one preview stops if it may not play. */
  private offPics: (() => void) | null = null
  private onPics = (): void => {
    this.loop.wake()
    preview.picsChanged()
    for (const lc of this.live.values()) lc.handle.picsChanged()
  }

  /* ── layout ───────────────────────────────────────────────────────── */

  private rem(): number {
    return rootRem()
  }

  private measure(): void {
    const boxW = this.list.clientWidth || this.root.clientWidth || 1
    this.viewW = boxW
    /* THE CARD IS SIZED FROM A HELD WIDTH, THE STRIP IS DRAWN AT THE LIVE ONE.
       `fitWholeCards` shares the strip between whole cards, so the card follows
       the strip's width, the row's height follows the card, and the page's
       scrollbar follows the rows. With the page's height within a few pixels of
       the window's, that is the loop the scene grid had: the scrollbar comes
       in, the cards shrink, the page fits, the scrollbar goes, the cards grow,
       and every turn rebakes every card in both rows. Measured on the default
       five rows at 1920 wide with classic scrollbars: 2243.03px tall with
       Chrome's scrollbar and 2249.33 without, and at any window height between
       the two the rows never settled. `sizingWidth` is the grids' rule:
       narrowing applies at once, widening only past the widest scrollbar seen,
       so the scrollbar leaving cannot regrow the cards that brought it in.
       While a widening is held the strip shows a little more of the next card;
       `viewW` stays live, so the offsets and the canvas still span the strip. */
    const sizeW = sizingWidth(this.sizeW, boxW)
    this.sizeW = sizeW
    /* THE CARD'S NATURAL HEIGHT AND ITS DRAWN HEIGHT ARE TWO NUMBERS on a
       carousel, and the strip needs the first one. The slide is `height: auto`
       and measures the card's natural height plus its margins; only then does
       Stash's 98% rule resolve against the slide it has already sized. Keeping
       the natural height is what holds the row's own box on slick's 457. */
    const drawn = (w: number): number =>
      /* The scene card needs no 98%: Stash lets the cover's own aspect drive
         its height, and `SCENE_ASPECT` was measured off the finished card
         (320.00 x 191.953, and 320 x 3/5 is 192.0), so the rule is already in
         the number. */
      this.kind === 'scene' ? sceneCardHeight(w) : slideCardHeight(cardHeightFor(w))
    const card = cardFor(this.kind, sizeW, this.items.length, this.rem())
    this.cardW = card.w
    this.naturalH = card.naturalH
    this.cardH = drawn(this.cardW)
    this.pitch = this.cardW + CARD_MARGIN * 2
    const preferred = slickPreferred(window.innerWidth)
    this.step = Math.min(this.items.length, preferred)
    this.infinite = this.items.length > preferred
  }

  /* The strip is the card plus its own 5px margins, inside the theme's 14px
     breathing room. Measured against the DOM row at 1440: this lands the
     performer row's slide box on 429.0 against slick's 429.0, and the scene
     row's on 202.0 against slick's 195.88. The scene row's own track height
     is SIX PIXELS SHORTER than the card plus its margins, which is slick
     clipping its own slides rather than a height anyone chose: the DOM card
     is 191.95 tall with a 5px margin all round and slick's list gives it
     195.88. Reported rather than reproduced. */
  private stripHeight(): number {
    /* The NATURAL height, not the drawn one: the slide sizes itself from the
       card's own height before Stash's 98% resolves against it, so a strip
       built on the drawn height would be 1.41px taller than slick's 457 and
       the row would grow by it. */
    return stripFor(this.naturalH)
  }

  private contentW(): number {
    return this.items.length * this.pitch
  }

  private maxOffset(): number {
    return Math.max(0, this.contentW() - this.viewW)
  }

  /* Already the grids' `reflow`: a width change that leaves the card's size
     where it was, which is every scrollbar change once `measure` holds the
     width, re-places the cards and rebakes nothing. */
  relayout(): void {
    if (!this.ready) return
    /* A ROW WITH NO WIDTH IS NOT LAID OUT. Leaving home for a page that is
       still loading, the old page is hidden with its rows still mounted
       (display: none on `.recommendations-container`, seen on a large
       library), and the row heard a resize to nothing. Sized for it, every
       card was rebaked at the 120px floor on the way out and every card again
       at its real size on the way back (the kept renderer's size no longer
       matched), so each return home baked both rows twice. Nothing is drawn
       while the strip has no width; the next real width lays it out. */
    if (!this.list.clientWidth && !this.root.clientWidth) return
    this.loop.wake()
    /* The caption's row is resolved from a token and the root size moves with
       the browser's zoom, so the cached answer is thrown away whenever the
       layout is asked again. */
    resetCaptionRowH()
    const beforeW = this.cardW
    const beforeH = this.cardH
    this.measure()
    this.root.style.setProperty('--refract-front-h', this.stripHeight() + 'px')
    this.renderer.resizeView(this.viewW, this.stripHeight())
    if (beforeW !== this.cardW || beforeH !== this.cardH) {
      /* Every baked texture is card-sized, so a new size means rebaking the
         lot. It is the one genuinely expensive operation here, which is why
         it is on relayout and never on the frame. */
      this.clearCards()
      this.renderer.rebake(this.cfg, this.cardW, this.cardH, this.naturalH)
    }
    if (!this.infinite) this.offset = Math.min(this.offset, this.maxOffset())
    this.clearCards()
    this.lastDrawnOffset = Number.NaN
  }

  setItems(items: Subject[]): void {
    this.items = items
    this.loop.wake()
    for (const s of items) {
      if (!isScene(s)) {
        const p = s as PerformerSubject
        if (this.favOverride.get(p.id) === !!p.favorite) this.favOverride.delete(p.id)
      }
    }
    this.measure()
    if (!this.infinite) this.offset = Math.min(this.offset, this.maxOffset())
    this.clearCards()
    this.lastDrawnOffset = Number.NaN
  }

  /* The customiser can flip a body class at any moment and every baked
     texture depends on those; a class change fires no React render, so the
     row polls a short signature rather than waiting to be told. */
  refreshConfig(): boolean {
    const next = readFrontConfig()
    const sig = configSignature(next)
    if (sig === this.cfgSig) {
      this.cfg = next
      return false
    }
    this.cfg = next
    this.cfgSig = sig
    this.loop.wake()
    this.clearCards()
    this.renderer.rebake(this.cfg, this.cardW, this.cardH, this.naturalH)
    this.lastDrawnOffset = Number.NaN
    return true
  }

  /** Whether this row ever held a WebGL context. */
  heldContext(): boolean {
    return this.renderer.heldContext()
  }

  observeVisibility(): void {
    if (typeof IntersectionObserver === 'undefined') return
    this.io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) this.visible = e.isIntersecting
        if (this.visible) this.loop.wake()
      },
      { rootMargin: '200px 0px' },
    )
    this.io.observe(this.root)
  }

  /* ── motion ───────────────────────────────────────────────────────── */

  /* ONE PAGE FROM HERE, WRAPPED THE WAY slick WRAPS. Everywhere in the middle
     of a row the two builds agreed; at the two ends they did not, and the end
     a user meets is the first one, because it is where every freshly loaded
     row sits. Reaching for the previous arrow there moved the owned row three
     cards back at 1440 and two at 968 while the theme's moved one.

     The theme's answer is not "one card": it is slick's own `slideHandler`,
     which sends a backward gesture from before the first slide to
     `slideCount - (slideCount % slidesToScroll)` when the row does not divide
     evenly, and to `slideCount - slidesToScroll` when it does. With 25 scenes
     and a step of 3 that is slide 24, the last one, which reads as one card
     back; with 24 scenes it would be slide 21, which reads as a page. So the
     rule is copied rather than the number, and the forward end gets the same
     rule for the same reason: from the last page a forward gesture lands on
     the first slide, not three slides past the end of the row.

     Only the wrap changes. A gesture that does not cross an end still moves
     exactly one page, which is what the arrows, the wheel and the drag all
     moved before, so the forward gestures from a row at rest are untouched:
     three cards at 1440, two at 968, one at 390. */
  private pageDelta(base: number, dir: number): number {
    const n = this.items.length
    if (!this.infinite || n < 1 || this.step < 1 || this.pitch <= 0) {
      return dir * this.step * this.pitch
    }
    const here = mod(Math.round(base / this.pitch), n)
    const rem = n % this.step
    let to = here + dir * this.step
    if (to < 0) to = rem !== 0 ? n - rem : n + to
    else if (to >= n) to = rem !== 0 ? 0 : to - n
    /* In the direction the gesture went, always: the row wraps by moving on,
       never by jumping back past the cards the user just looked at. */
    const slides = dir > 0 ? mod(to - here, n) : -mod(here - to, n)
    return slides * this.pitch
  }

  private advance(dir: number): void {
    let want = this.target + this.pageDelta(this.target, dir)
    if (!this.infinite) want = Math.max(0, Math.min(this.maxOffset(), want))
    this.animateTo(want)
  }

  private animateTo(want: number): void {
    this.loop.wake()
    if (this.cfg.reducedMotion) {
      this.offset = want
      this.target = want
      this.animating = false
      return
    }
    this.animFrom = this.offset
    this.target = want
    this.animStart = performance.now()
    this.animating = true
  }

  private onWheel = (e: WheelEvent): void => {
    const dx = Math.abs(e.deltaX)
    const dy = Math.abs(e.deltaY)
    /* Same rule refract.js applies to Stash's carousels: a plainly vertical
       scroll belongs to the page. */
    if (!e.shiftKey && dy > dx * 2) return
    e.preventDefault()
    this.wheelAccum += e.shiftKey ? e.deltaY : e.deltaX
    window.clearTimeout(this.wheelTimer)
    this.wheelTimer = window.setTimeout(() => {
      this.wheelAccum = 0
    }, 300)
    if (Math.abs(this.wheelAccum) < WHEEL_THRESHOLD) return
    const dir = this.wheelAccum > 0 ? 1 : -1
    this.wheelAccum = 0
    this.advance(dir)
  }
  private wheelAccum = 0
  private wheelTimer = 0

  /* Drag to scrub. It runs on the list rather than on the hit rects so a drag
     that starts on a card still scrubs, and it settles ONE PAGE from where
     the drag began, which is the distance the theme's own carousel moves and
     the distance the wheel moves. It used to settle on the nearest card
     boundary instead, and the two together read as a row that moved a
     different amount every time: on the theme's page refract.js's own handler
     was also attached to this list (it selects `.slick-list`, and this IS
     one), so one gesture moved the row a page AND a card, four cards at 1440
     where the theme moves three, three at 968 where the theme moves two, two
     at 390 where the theme moves one. The theme's handler now skips this
     list; this is the other half, so that what it does alone is what the two
     of them did minus the double count.

     VERTICAL COUNTS AS A DRAG, as it does in refract.js: a gesture that went
     24px in either axis is not a click any more, so the click is swallowed
     even though a vertical drag moves the row nowhere. */
  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0) return
    const startX = e.clientX
    const startY = e.clientY
    const startOffset = this.offset
    let dragging = false
    const move = (ev: PointerEvent): void => {
      const dx = ev.clientX - startX
      const dy = ev.clientY - startY
      if (!dragging && Math.abs(dx) < DRAG_MIN && Math.abs(dy) < DRAG_MIN) return
      if (!dragging) {
        dragging = true
        this.animating = false
        /* A DRAG IS NOT A HOVER. The gesture crosses every card in the row
           and each crossing is a `pointerenter`, so without this a flick
           would queue a preview per card and start whichever one the pointer
           was over when the 200ms elapsed. The row still scrolls, which is
           the whole of what the gesture is for. */
        preview.suspend()
        this.list.classList.add('refract-front-dragging')
        try {
          this.list.setPointerCapture(ev.pointerId)
        } catch {
          /* a browser that refuses capture still gets the move events */
        }
      }
      let want = startOffset - dx
      if (!this.infinite) want = Math.max(0, Math.min(this.maxOffset(), want))
      this.offset = want
      this.target = want
    }
    const up = (ev: PointerEvent): void => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      if (!dragging) return
      preview.resume()
      this.list.classList.remove('refract-front-dragging')
      try {
        this.list.releasePointerCapture(ev.pointerId)
      } catch {
        /* ignore */
      }
      const dx = ev.clientX - startX
      /* One page from where the finger went down, in the direction it went,
         or back to where it started if the release landed inside the click
         window after all. `this.step` is slick's own `slidesToScroll` for
         this width, which is what the arrows and the wheel use. */
      let want = startOffset
      if (Math.abs(dx) > DRAG_MIN) want = startOffset + this.pageDelta(startOffset, dx < 0 ? 1 : -1)
      if (!this.infinite) want = Math.max(0, Math.min(this.maxOffset(), want))
      this.animateTo(want)
      this.suppressClickUntil = performance.now() + 250
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }
  private suppressClickUntil = 0

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      this.advance(1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      this.advance(-1)
    }
  }

  /* ── the frame loop ───────────────────────────────────────────────── */

  /* One frame's work; true when it moved, drew or has work waiting, which is
     what keeps the loop running in lite (grid/src/liteSleep.ts). */
  private frame = (): boolean => {
    if (this.stopped) return false
    /* A row the browser is not painting (content-visibility, or simply
       offscreen) does no work at all. In lite its loop sleeps until the row
       comes into view. */
    if (!this.visible || !this.ready) return false

    if (this.animating) {
      const t = Math.min(1, (performance.now() - this.animStart) / SLIDE_MS)
      /* slick's own easing is a cubic ease-out; --ease-glide is the theme's
         name for the same shape. */
      const e = 1 - Math.pow(1 - t, 3)
      this.offset = this.animFrom + (this.target - this.animFrom) * e
      if (t >= 1) {
        this.offset = this.target
        this.animating = false
      }
    }

    const moved = this.offset !== this.lastDrawnOffset
    if (moved) {
      this.lastDrawnOffset = this.offset
      this.renderer.setScrollX(this.offset)
      this.virtualise()
      this.syncChrome()
    }

    const t = performance.now() / 1000
    for (const lc of this.live.values()) lc.handle.tick(t)
    /* Cheap and self-guarding: with nothing hovered this returns on its first
       line, so a page at rest pays one comparison per drawn row per frame. */
    preview.tick()
    this.renderer.pump()
    const drew = this.renderer.present()
    return moved || drew || this.animating || preview.active || this.renderer.pending()
  }

  private virtualise(): void {
    const n = this.items.length
    if (!n) return
    const first = Math.floor(this.offset / this.pitch) - 1
    const last = Math.ceil((this.offset + this.viewW) / this.pitch) + 1
    const lo = this.infinite ? first : Math.max(0, first)
    const hi = this.infinite ? last : Math.min(n - 1, last)

    /* KEYBOARD FOCUS SURVIVES THE SLIDE. Advancing the row destroys the cards
       that left the viewport, and one of them can be the card the user is
       standing on: measured, pressing Right removed the focused anchor from
       the document and left `document.activeElement` on `<body>`, which also
       killed the arrow handler, because it is scoped to the row. A keyboard
       user could press Right exactly once. So a card that is about to go
       hands focus on to the first card now in view. */
    const active = document.activeElement as HTMLElement | null
    let hadFocus = false

    for (const [slot, lc] of this.live) {
      if (slot < lo || slot > hi) {
        if (active && (lc.hit === active || lc.extras.indexOf(active) >= 0)) hadFocus = true
        /* A card that leaves the strip takes the preview with it: the layer
           lives inside the card's own container, so a card destroyed under it
           would leave the layer believing it still had a sprite attached for
           the rest of the session. */
        preview.cardGone(lc.handle)
        lc.handle.destroy()
        /* THE HOST GOES TOO, and it did not before this lane. A slide removed
           the card's own rects and left the host element itself in the strip,
           empty, for the rest of the session: measured on a four-arrow round
           trip of the third row, the page went from 16 hosts to 28 and the
           orphans were still there after the row came back. Nothing painted,
           which is why it survived: the host draws no pixel of its own.

           The back is what made it visible. A turned card's media links are
           the host's children rather than `extras`, so an orphaned host kept
           three real anchors with Stash's own hrefs, in the tab order, over a
           card that had gone. Removing the host takes its whole subtree with
           it, the rects and anything a third party appended to the card
           alike, which is what `clearCards` has always done. */
        lc.host.remove()
        lc.hit.remove()
        for (const el of lc.extras) el.remove()
        this.clearBackLinks(lc)
        this.live.delete(slot)
      }
    }
    for (let slot = lo; slot <= hi; slot++) {
      const existing = this.live.get(slot)
      if (existing) {
        existing.handle.setX(slot * this.pitch + CARD_MARGIN)
        this.placeHits(existing, slot)
        continue
      }
      const lc = this.mount(slot)
      this.live.set(slot, lc)
    }

    if (hadFocus) this.focusFirstVisible()
  }

  /* The leftmost card whose box is inside the strip. `preventScroll` because
     the row is mid-slide and the page must not jump to chase it. */
  private focusFirstVisible(): void {
    const slot = Math.ceil(this.offset / this.pitch)
    const lc = this.live.get(slot) ?? this.live.get(slot + 1)
    if (!lc) return
    try {
      lc.hit.focus({ preventScroll: true })
    } catch {
      lc.hit.focus()
    }
  }

  private syncChrome(): void {
    const n = this.items.length
    const idx = mod(Math.round(this.offset / this.pitch), Math.max(1, n))
    const pct = n > 1 ? (idx / (n - 1)) * 100 : 100
    this.fill.style.width = Math.min(100, Math.max(2, pct)) + '%'
    const noScroll = this.contentW() <= this.viewW
    this.prev.classList.toggle('slick-disabled', noScroll || (!this.infinite && this.offset <= 0.5))
    this.next.classList.toggle(
      'slick-disabled',
      noScroll || (!this.infinite && this.offset >= this.maxOffset() - 0.5),
    )
    this.prev.style.display = noScroll ? 'none' : ''
    this.next.style.display = noScroll ? 'none' : ''
  }

  /* ── one card ─────────────────────────────────────────────────────── */

  private mount(slot: number): LiveCard {
    const n = this.items.length
    const item = this.items[mod(slot, n)]
    const x = slot * this.pitch + CARD_MARGIN

    /* A real anchor, so the browser gives us the whole of its behaviour:
       middle-click, ctrl-click, copy link address, the status bar and a tab
       stop in reading order. The click handler turns a plain left click into
       a router push so the SPA does not reload.

       BUT NOT ITS NATIVE DRAG. An anchor is draggable by default, so a mouse
       drag on the row raised `dragstart`, the browser took the pointer stream
       for a link drag, and the row's own drag-to-scroll received four
       `pointermove`s and no `pointerup`: it set `.refract-front-dragging` and
       then never moved. The row advertises drag-to-scroll, so it keeps the
       gesture; `draggable = false` on every anchor it draws is the whole fix,
       and dragging a card out of a carousel is not something this row
       offers. */
    const hit = document.createElement('a')
    hit.className = 'refract-front-hit'
    hit.draggable = false
    hit.href = item.href
    /* A scene's words include its code wherever the card draws it. */
    hit.textContent = isScene(item)
      ? cardLabel(sceneTitle(item), item.code, this.cfg.sceneCode)
      : (item as PerformerSubject).name
    hit.addEventListener('click', (e) => this.onCardClick(e, item.href))

    const extras: HTMLElement[] = []
    let tagEl: HTMLAnchorElement | null = null
    let flipEl: HTMLButtonElement | null = null
    let handle: SceneCardHandle | PerformerCardHandle
    let host: SceneCardHost | CardHost

    if (isScene(item)) {
      const sc = this.renderer.createScene(item, x)
      handle = sc
      host = new SceneCardHost()
      /* A POINTER THAT IS ON A CARD IS ON THE CARD.

         Hover used to be bound to the hit rect alone, and every control on a
         card is a SIBLING of the hit rather than a child of it, so arriving
         on one fired `pointerleave` on the hit and turned the card's hover
         off; `keepHover` put it back for each control the row knows about,
         one pair of handlers at a time. Bound on the HOST it is the union of
         the card's parts, computed by the browser: `pointerenter` fires once
         when the pointer arrives anywhere in the subtree and `pointerleave`
         only when it leaves it entirely. That also covers a control a third
         party appended after the fact, which an explicit list cannot, and it
         is what keeps the Advanced Rating heart visible while the pointer is
         travelling towards it. It is the same union `.scene-card:hover`
         computes for the theme's own reveal rule, which is why the two cannot
         disagree about whether this card is hovered. */
      host.body.addEventListener('pointerenter', () => sc.setHover(true))
      host.body.addEventListener('pointerleave', () => {
        sc.setHover(false)
        preview.leave(sc)
        this.prefetch.leave()
        hit.style.cursor = ''
      })
      hit.addEventListener('pointerdown', (e) => {
        if (e.button === 0) this.prefetch.press(item.id)
      })
      hit.addEventListener('pointerenter', (e) => {
        /* THE PREVIEW STARTS HERE AND NOWHERE ELSE. Stash mounts a <video>
           per card and plays it on intersection, so a home page of 75 scene
           cards decodes 75 streams at rest; this page owns ONE element for
           the whole document and points it at the card under the pointer,
           after the same 200ms `transition-delay: 0.2s` the theme's own card
           waits. */
        preview.enter(sc, item, this.cardW, this.cardH, this.renderer.accent)
        this.prefetch.enter(item.id)
        /* AND THE POINTER'S POSITION, because entering IS a position.
           Measured: a pointer that jumps straight from the gutter onto the
           bottom 20px of a card set `pointerenter` and no usable
           `pointermove` at all, so the strip stayed asleep until the pointer
           moved a second time; the vtt then loaded on that second move and
           the index it named was computed against the 81-sprite default. The
           enter carries the same `offsetX` and `offsetY` a move does. */
        this.onCardMove(e, sc, hit)
      })
      /* THE SCRUBBER IS READ OFF THE HIT RECT, not off a strip of its own.
         Stash's `.hover-scrubber` is a 20px box at the bottom of the card and
         INSIDE the card's link, so a pointer on it is a pointer on the card;
         a separate element here would take the hover off the card and cost
         the rim, which is the fault the sub-links below already record. The
         rect is card-sized and card-positioned, so `offsetX` and `offsetY`
         are card coordinates and nothing has to be measured. */
      hit.addEventListener('pointermove', (e) => this.onCardMove(e, sc, hit))
      /* AND ONCE MORE ON THE CLICK, because Stash's own `onScrubberClick`
         re-reads the pointer rather than trusting the last move's index:
         `getActiveIndex(e)` runs again with whatever `totalSprites` is by
         then. The difference is real and it is the first click on a card:
         the move that opened the strip was computed against the 81-sprite
         default and the click lands after the vtt has arrived. Measured on a
         cold page at the same pixel, the stored index gave t=615.148 where
         the theme's card gave t=768.935. */
      hit.addEventListener('mousedown', (e) => this.onCardMove(e, sc, hit))
      /* The sub-link's OWN hover state. The card's is the host's now, so this
         no longer has to put back a hover the hit rect had just dropped: the
         pointer never leaves the host on the way to a control inside it. */
      const keepHover = (el: HTMLElement, sub: (on: boolean) => void): void => {
        el.addEventListener('pointerenter', () => sub(true))
        el.addEventListener('pointerleave', () => sub(false))
      }
      /* The studio and the performers are their own links on the DOM card, so
         they are their own links here. P6: reachable beats visible, and
         losing a link is losing an affordance. */
      if (!this.cfg.hideSceneStudio && item.studio) {
        /* THE PATH, NOT THE ELEMENT'S `href`. `a.href` is the IDL property and
           returns the RESOLVED ABSOLUTE url, so the router was pushed a
           string with the whole origin on the front of it and landed on
           `/<origin>/studios/182`: a document with no text on it, no cards,
           and no way forward but the Back button. The card hit beside it
           worked all along because it passes `item.href`, a plain path. Keep
           the path in a local and hand the same string to both. */
        const to = '/studios/' + item.studio.id
        const a = document.createElement('a')
        a.className = 'refract-front-sub refract-front-studio'
        a.draggable = false
        a.href = to
        a.title = item.studio.name
        a.setAttribute('aria-label', item.studio.name)
        a.addEventListener('click', (e) => this.onCardClick(e, to))
        keepHover(a, (on) => sc.setStudioHover(on))
        extras.push(a)
      }
      if (!this.cfg.hideScenePerformers && item.performers?.length) {
        const rects = avatarRects(this.cardW, this.cardH, item.performers.length)
        for (let i = 0; i < rects.length; i++) {
          const p = item.performers[i]
          /* The path, not `a.href`; see the studio link above. */
          const to = '/performers/' + p.id
          const a = document.createElement('a')
          /* THE THEME'S OWN PERFORMER POPUP, not a copy of it.
             `initPerformerNameTooltip` in refract.js is a DELEGATED listener
             on `document.body` that opens on
             `.stash-performer-link[data-performer-name]` and reads the id out
             of the link's own href, so an avatar link here carrying the class
             and the attribute gets the theme's own portal: the performer's
             picture and name in card mode, the plain name otherwise, in the
             theme's styling, positioned by the theme against this link's own
             box. Nothing about it is reimplemented and nothing about it can
             drift from the DOM card's, because it IS the DOM card's. */
          a.className = 'refract-front-sub refract-front-face stash-performer-link'
          neutraliseTarget(a, '50%')
          a.dataset.performerName = p.name
          a.draggable = false
          a.href = to
          a.title = p.name
          a.setAttribute('aria-label', p.name)
          a.addEventListener('click', (e) => this.onCardClick(e, to))
          keepHover(a, (on) => sc.setFaceHover(i, on))
          openOnFocus(a)
          extras.push(a)
        }
      }
      /* THE TAG POPOVER, the same way and for the same reason.
         `initTagCountPopover` is a delegated listener on `.stash-tag-count`
         which clones the chips out of the inline `.stash-tag-popup` it finds
         inside the badge into a body-level portal. The inline list is
         `display: none` in the theme's own stylesheet and is purely a data
         source, so this element paints nothing at all: the pill itself is on
         the canvas.

         The href is the DOM badge's own, `/scenes/<id>` without the queue,
         and the click goes through the router the way every other target on
         this row does. The accessible name is not the DOM's, which is the
         bare count; a count alone is not a name a screen reader can use. */
      const tagCount = item.tags?.length ?? 0
      const tagBox = this.cfg.hideSceneTagCount
        ? null
        : (countRects(item, this.cfg, this.cardW, this.cardH).find((r) => r.kind === 'tag') ??
          null)
      if (tagBox && tagCount > 0) {
        const to = '/scenes/' + item.id
        const a = document.createElement('a')
        a.className = 'refract-front-sub refract-front-tags stash-tag-count'
        a.draggable = false
        a.href = to
        /* THE NAME IS THE SCENE GRID'S, not the "N tags" this row used to say.
           The DOM badge's own accessible name is its visible text, the bare
           count; there is no text here to read, so the name has to be written,
           and a count on its own says nothing about which of eight cards it
           belongs to. The scene grid settled on "Tags of <title>, N." because
           its checkbox and its O pill already name the scene, and one
           surface's tag badge should not be read out differently from
           another's. `sceneTitle` is Stash's own `objectTitle`, so the title
           read out is the one the card shows. */
        a.setAttribute('aria-label', 'Tags of ' + sceneTitle(item) + ', ' + tagCount + '.')
        a.setAttribute('aria-haspopup', 'true')
        /* Everything `.stash-tag-count` would paint, taken off inline and
           with `important`, because the canvas has already drawn the pill and
           the theme's own rule is what would otherwise draw a second one on
           top of it. `position` is in the set for the reason the host's is. */
        neutraliseTarget(a, '999px')
        a.addEventListener('click', (e) => this.onCardClick(e, to))
        const pop = document.createElement('div')
        pop.className = 'stash-tag-popup'
        a.appendChild(pop)
        /* BUILT ON THE FIRST CROSSING, NOT AT MOUNT, which is the scene
           grid's measurement rather than a preference: filled at mount the
           chips are a list of elements nobody has opened, on the surface
           whose whole reason for existing is that a DOM card's node count is
           the cost. On the deterministic three-row page here that is 133
           chips of 943 nodes.

           `mouseover` ON THE ANCHOR is what fills it, because refract.js's
           `initTagCountPopover` is delegated on `document.body` in the bubble
           phase: the target phase on this element always runs first, whatever
           the pointer did to get here, so the list is complete before the
           theme's listener reads it. The focus route fills it itself before
           dispatching its own crossing, which is why `openOnFocus` is bound
           after this listener rather than before. */
        let filled = false
        const fill = (): void => {
          if (filled) return
          filled = true
          for (const t of item.tags ?? []) {
            const chip = document.createElement('a')
            chip.className = 'stash-tag-popup-chip'
            chip.href = '/tags/' + t.id
            chip.textContent = (t as { name?: string | null }).name ?? ''
            pop.appendChild(chip)
          }
        }
        a.addEventListener('mouseover', fill)
        a.addEventListener('focus', fill)
        openOnFocus(a)
        tagEl = a
        extras.push(a)
      }
    } else {
      const p = item as PerformerSubject
      const fav = this.favourite(p)
      const pc = this.renderer.createPerformer(p, x, fav, false)
      handle = pc
      /* `grid/src/hosts.ts`'s host, unchanged: the DOM performer card's class
         anatomy, the empty `.rating-banner` Ascension replaces, and the chin
         row its badge is parked in. Built with the CARD rather than with the
         plate, because Ascension's own observer answers a node the moment it
         is appended and its rank cache takes seconds to build on a cold page;
         the row it stands on is provisional until the plate says where the
         caption was drawn, and `onPlate` below moves it once.

         `ratingBanner` is Stash's own condition, not ours:
         `PerformerCard.Overlays` renders a banner only when `rating100` is
         truthy and Ascension gives up without one, so on the theme's card an
         unrated performer never carries a badge. Given a banner
         unconditionally the plugin answers for them too, out of its
         one-past-the-end branch, which refract.js already names a non-rank. */
      const spec = (): CardHostSpec => ({
        id: p.id,
        route: '/performers/',
        card: { x: 0, y: 0, w: this.cardW, h: this.cardH },
        ratingBanner: !!p.rating100,
        badgeRow: badgeRowFor(pc.plateHits(), this.cardW, this.cardH),
      })
      const ph = new CardHost(spec())
      host = ph
      pc.onPlate = () => ph.place(spec())
      /* The union of the card's parts, for the reason the scene branch gives
         at length. Boundary events reach a host that takes no events of its
         own, which this one does not: it is a stage for someone else's
         element and the hit rect below owns every tap on the card. */
      ph.el.addEventListener('pointerenter', () => pc.setHover(true))
      ph.el.addEventListener('pointerleave', () => pc.setHover(false))

      /* A SIBLING of the hit rect, not a child: a button inside an anchor is
         invalid HTML and gives assistive technology two interactive elements
         claiming one node. */
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'refract-front-fav'
      const label = (on: boolean): string =>
        on ? 'Remove ' + p.name + ' from favourites' : 'Add ' + p.name + ' to favourites'
      btn.setAttribute('aria-label', label(fav))
      btn.setAttribute('aria-pressed', fav ? 'true' : 'false')
      /* The heart's own hover state. The card's is the host's. */
      btn.addEventListener('pointerenter', () => pc.setHeartHover(true))
      btn.addEventListener('pointerleave', () => pc.setHeartHover(false))
      btn.addEventListener('click', (e) => {
        e.preventDefault()
        e.stopPropagation()
        const nextOn = !this.favourite(p)
        const apply = (on: boolean): void => {
          this.favOverride.set(p.id, on)
          for (const lc of this.live.values()) {
            const h = lc.handle as PerformerCardHandle
            if (typeof h.performer === 'function' && h.performer().id === p.id) h.setFav(on)
          }
          btn.setAttribute('aria-pressed', on ? 'true' : 'false')
          btn.setAttribute('aria-label', label(on))
        }
        apply(nextOn)
        /* Optimistic, and it puts itself back if the server refuses. */
        setFavorite(p.id, nextOn).catch(() => apply(!nextOn))
      })
      extras.push(btn)

      /* THE FLIP CONTROL.

         A real button, because it is one on the DOM card: it takes focus, it
         has an accessible name, and Enter and Space activate it with no key
         handling of ours at all. grid-back measured what happens when a keydown
         handler calls `preventDefault` on Space on the belief that Space would
         scroll the page -- a focused button's default action for Space IS
         activation, and cancelling it is what stopped Space from working. So
         there is no key handling here.

         INSIDE THE HOST, not beside it, which is this page's own rule rather
         than the grid's: every one of a card's rects lives in the host so that
         `.performer-card:hover` is true while the pointer is on any of them,
         and on the DOM card the tab is a child of the card too.

         WHERE. The drawn tab is 27 x 40 tucked into the card's right edge at
         mid-height, and polish-3 gave it a 44px band that hangs off the tab's
         own right edge and reaches inward, centred on the card's mid-height:
         `.refract-card-flip-btn::after` is 44 x 44 at `top: 50%; right: 0` with
         a -50% translate, which resolves against the button's padding box. The
         band is a target and not a drawn thing; the canvas draws the 27px tab.

         Its paint is taken off inline with `important`, the way every other
         target on this row does it, so this bundle still adds no CSS rule. */
      if (this.renderer.drawsBack()) {
        const fb = document.createElement('button')
        fb.type = 'button'
        fb.className = 'refract-front-flip'
        /* the theme's own name, on both faces: `title` and `aria-label` are
           both "Flip card" and neither changes when the card turns */
        fb.title = 'Flip card'
        fb.setAttribute('aria-label', 'Flip card')
        neutraliseTarget(fb, '11px 0 0 11px')
        fb.addEventListener('pointerenter', () => pc.setTabHover(true))
        fb.addEventListener('pointerleave', () => pc.setTabHover(false))
        fb.addEventListener('click', (e) => {
          e.preventDefault()
          e.stopPropagation()
          const lc = this.liveFor(pc)
          if (lc) this.setFlip(lc, !this.flipped.has(p.id), true)
        })
        flipEl = fb
        extras.push(fb)
      }
    }

    /* Inserted in SLOT order, not appended. The tab order is the DOM order,
       and a strip that appends every newly virtualised card sends the keyboard
       backwards the moment you scroll it: card 9 would tab before card 4
       because it mounted later. `insertBefore` against the next higher slot
       already on the strip keeps reading order right and never moves a node
       that already exists, which is what would blur a focused card.

       ONE node per card now, not one per rect: the card's own rects are the
       host's children, in the card's own coordinates. That is what makes the
       card an ancestor of whatever the pointer lands on, and it also means a
       slide moves one transform per card instead of one per rect. */
    const into = host instanceof SceneCardHost ? host.body : host.el
    into.appendChild(hit)
    for (const el of extras) into.appendChild(el)
    this.hits.insertBefore(host.el, this.firstHostAfter(slot))
    const lc: LiveCard = {
      handle,
      host,
      hit,
      extras,
      tag: tagEl,
      flip: flipEl,
      backLinks: [],
      flipToken: 0,
      slot,
    }
    this.sizeHits(lc, slot)
    this.placeHits(lc, slot)
    if (!isScene(item)) {
      const pc = handle as PerformerCardHandle
      /* The back is only ever built by a hover, which is always after this
         function has returned, so unlike the plate's callback this one cannot
         fire from inside the constructor. */
      pc.onBackHits = (hits) => this.placeBackHits(lc, hits)
      /* A card that was turned over before it was virtualised comes back
         turned, and WITHOUT the animation: replaying a 485ms turn on every card
         a slide re-mounts is a light show rather than a state restore. */
      if (this.flipped.has((item as PerformerSubject).id)) this.setFlip(lc, true, false)
    }
    return lc
  }

  /* The live card a handle belongs to. The flip button is built before the
     `LiveCard` exists, so its click handler asks for it rather than closing over
     it; a card that has been virtualised away answers null and the click does
     nothing, which is what a click on a removed element should do. */
  private liveFor(handle: PerformerCardHandle | SceneCardHandle): LiveCard | null {
    for (const lc of this.live.values()) if (lc.handle === handle) return lc
    return null
  }

  /* ── the turn ──────────────────────────────────────────────────────────
     One place that says a card is turned over, so the drawn card, its targets
     and the remembered set cannot disagree.

     WHAT GOES INERT. On the DOM every child of a flipped card except the back
     and the tab is `visibility: hidden`, which takes it out of hit testing and
     out of the tab order at once. Here the HOST is the card, so the rule is
     written as the DOM states it: every child of the host goes, except the flip
     control and the back's own links. That covers the card's link, its
     favourite button and a third-party plugin's read-out in one sentence, and
     the read-out matters -- grid-back found Ascension's rank chip sitting on top
     of the back's media strip, over a photograph it has nothing to do with,
     because the host had been left visible. */
  private setFlip(lc: LiveCard, on: boolean, animate: boolean): void {
    const item = this.items[mod(lc.slot, this.items.length)]
    if (isScene(item)) return
    const id = (item as PerformerSubject).id
    if (on) this.flipped.add(id)
    else this.flipped.delete(id)
    ;(lc.handle as PerformerCardHandle).setFlipped(on, animate)

    /* THE TARGETS CHANGE AT THE MIDPOINT, NOT AT THE CLICK.
       `refractDoPerformerFlip` adds `refract-show-back` inside its own
       `setTimeout(235)`, at the invisible edge, so for the first half of the
       turn the DOM card is still its front and its front's links still work.
       Doing it on the click instead would make the card unclickable a fifth of a
       second before it looked it. The token guards a second flip arriving while
       the first is still turning. */
    const token = ++lc.flipToken
    const apply = (): void => {
      if (lc.flipToken !== token) return
      this.syncFlippedTargets(lc, on)
      if (!on) this.clearBackLinks(lc)
    }
    if (!animate || this.cfg.reducedMotion) apply()
    else window.setTimeout(apply, FLIP_PHASE_MS)
  }

  private syncFlippedTargets(lc: LiveCard, on: boolean): void {
    const keep = new Set<Element>(lc.backLinks)
    if (lc.flip) keep.add(lc.flip)
    for (const el of Array.from(lc.host.el.children) as HTMLElement[]) {
      if (keep.has(el)) continue
      el.style.visibility = on ? 'hidden' : ''
    }
  }

  private clearBackLinks(lc: LiveCard): void {
    for (const el of lc.backLinks) el.remove()
    lc.backLinks = []
  }

  /* The back's media stills, given back their clicks. Real anchors with
     Stash's own hrefs, in the card's own coordinates inside the host, appended
     after the card's own controls so Tab reaches them with the card. */
  private placeBackHits(lc: LiveCard, hits: BackHit[]): void {
    this.clearBackLinks(lc)
    if (!hits.length) return
    for (const h of hits) {
      const a = document.createElement('a')
      a.className = 'refract-front-sub refract-front-backlink'
      a.draggable = false
      a.href = h.href
      neutraliseTarget(a, '8px')
      a.style.width = h.w + 'px'
      a.style.height = h.h + 'px'
      a.style.transform = 'translate3d(' + h.x + 'px,' + h.y + 'px,0)'
      a.setAttribute('aria-label', h.label)
      a.addEventListener('pointerenter', () => lc.handle.setHover(true))
      a.addEventListener('pointerleave', () => lc.handle.setHover(false))
      a.addEventListener('click', (e) => this.onCardClick(e, h.href))
      lc.host.el.appendChild(a)
      lc.backLinks.push(a)
    }
    /* A back built while the card is already turned over arrives after
       `syncFlippedTargets` has run, so the links it just made would be hidden
       with everything else. State the answer again rather than guessing the
       order. */
    if ((lc.handle as PerformerCardHandle).isFlipped()) this.syncFlippedTargets(lc, true)
  }

  /* One pointer position on one scene card: the scrubber's whole input. The
     cursor is written inline rather than in the stylesheet because it is a
     property of WHERE the pointer is inside the rect, which no selector can
     see, and it is written only when the answer changes. */
  private onCardMove(e: MouseEvent, sc: SceneCardHandle, hit: HTMLElement): void {
    preview.move(sc, e.offsetX, e.offsetY)
    const want = preview.onStrip() ? 'col-resize' : ''
    if (hit.style.cursor !== want) hit.style.cursor = want
  }

  /* The host of the lowest live slot above this one, or null for the end of
     the strip. */
  private firstHostAfter(slot: number): HTMLElement | null {
    let bestSlot = Number.POSITIVE_INFINITY
    let best: HTMLElement | null = null
    for (const [s, lc] of this.live) {
      if (s > slot && s < bestSlot) {
        bestSlot = s
        best = lc.host.el
      }
    }
    return best
  }

  private onCardClick(e: MouseEvent, href: string): void {
    if (performance.now() < this.suppressClickUntil) {
      e.preventDefault()
      return
    }
    if (e.defaultPrevented) return
    /* Leave the modified clicks to the browser: they are the reason these are
       anchors and not divs. */
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    this.cb.navigate(this.withScrubStart(href))
  }

  /* A CLICK ON THE SCRUBBER OPENS THE SCENE AT THAT MOMENT, which is what
     Stash's own `onScrubberClick` does: `queue.makeLink(id, { start })` puts
     `t=<seconds>` on the END of the link the card already carries, so the
     href is the card's own with the timestamp appended. A pointer anywhere
     else on the card leaves the href alone. */
  private withScrubStart(href: string): string {
    const start = preview.scrubStart()
    if (start == null) return href
    return href + (href.indexOf('?') >= 0 ? '&' : '?') + 't=' + start
  }

  /* Sizing AND PLACING inside the card is done ONCE, at mount and on
     relayout. Every rect is in the card's own coordinates and the card is
     carried by the host's transform, so nothing in here moves with the strip:
     a slide writes one compositor property per card and no layout property at
     all. Before the host, this wrote a transform per rect per frame, up to
     eight per card, all of them the same value plus the row's offset. */
  private sizeHits(lc: LiveCard, slot: number): void {
    /* The host is the card's own box, and every rect below is placed inside
       it in the card's own coordinates. */
    const item = this.items[mod(slot, this.items.length)]
    /* THE SCENE HOST'S CHILDREN ARE INSET BY ITS OWN BORDER, and paying that
       back here is what keeps every rect over the pixels the plate drew it
       at. The performer host has no border, so the shift is zero there. */
    const b = lc.host instanceof SceneCardHost ? HOST_BORDER : 0
    const put = (el: HTMLElement, lx: number, ly: number, w: number, h: number): void => {
      el.style.width = w + 'px'
      el.style.height = h + 'px'
      el.style.transform = 'translate3d(' + (lx - b) + 'px,' + (ly - b) + 'px,0)'
    }
    if (lc.host instanceof SceneCardHost) lc.host.size(this.cardW, this.cardH)
    put(lc.hit, 0, 0, this.cardW, this.cardH)
    let i = 0
    if (isScene(item)) {
      if (!this.cfg.hideSceneStudio && item.studio) {
        const a = lc.extras[i++]
        /* The DOM logo is capped at 40% of the card and 0.7rem in; the hit box
           is that corner rather than the picture, which is what the DOM anchor
           covers too. */
        const w = (this.cardW - 2) * STUDIO_HIT_W
        put(a, this.cardW - STUDIO_INSET - w, STUDIO_INSET, w, STUDIO_HIT_H)
      }
      if (!this.cfg.hideScenePerformers && item.performers?.length) {
        const rects = avatarRects(this.cardW, this.cardH, item.performers.length)
        for (let k = 0; k < rects.length; k++) {
          const a = lc.extras[i++]
          if (!a || a === lc.tag) break
          put(a, rects[k].x, rects[k].y, rects[k].size, rects[k].size)
        }
      }
      if (lc.tag) {
        /* The pill's own drawn box, from the same arithmetic the plate baked
           it with, so the popover opens from the pixels the user aimed at. */
        const box = countRects(item, this.cfg, this.cardW, this.cardH).find((r) => r.kind === 'tag')
        if (box) put(lc.tag, box.x, box.y, box.w, box.h)
      }
    } else {
      const btn = lc.extras[i++]
      if (btn) {
        /* The BUTTON's box, not the heart's. `button.favorite-button` is
           50.39 square with its right edge 16.39 in from the card's and its
           top 11.50 down, measured on the live card; the heart glyph inside
           it is 48.39 and sits 6.59 further right and 1.00 lower. Sizing the
           hit rect from the glyph put the control 6.6px off the DOM's. */
        put(
          btn,
          this.cardW - FAV_BUTTON_RIGHT - FAV_BUTTON_SIZE,
          FAV_BUTTON_TOP,
          FAV_BUTTON_SIZE,
          FAV_BUTTON_SIZE,
        )
      }
      if (lc.flip) {
        /* `.refract-card-flip-btn::after` measured on the live DOM card: 44 x 44
           with its right edge on the card's inner right edge and its centre on
           the card's own middle. */
        put(
          lc.flip,
          this.cardW - 1 - TAB_BAND,
          this.cardH / 2 - TAB_BAND / 2,
          TAB_BAND,
          TAB_BAND,
        )
      }
    }
  }

  private placeHits(lc: LiveCard, slot: number): void {
    const x = slot * this.pitch + CARD_MARGIN - this.offset
    const y = STRIP_PAD + CARD_MARGIN
    /* ONE transform per card per frame. The rects inside the host are placed
       in the card's own coordinates and never move again, so a slide writes
       one compositor property per card instead of one per rect, and a rest
       position that is never recomputed cannot drift from the one the baker
       used. */
    if (lc.host instanceof SceneCardHost) lc.host.place(x, y)
    else placeCardHost(lc.host, x, y)

    /* WHAT NOBODY CAN SEE IS NOT A TAB STOP. The strip keeps a card of margin
       either side so a slide never shows a hole, and those cards are clipped
       by `overflow: hidden` but were still in the tab order: measured at
       1440, nine of the row's twenty-eight tabbable elements had their whole
       box outside the viewport, at x = -313, -304 and -130, so Tab reached
       them with no scroll and no ring on screen.

       PER ELEMENT, not per card. A card straddling the right edge is itself
       reachable and visible, and its studio link can still sit entirely in
       the clipped part: that is exactly the one tab stop a per-card test left
       behind, a studio anchor at x 1520 on a 1416-wide strip. */
    this.setTab(lc.hit, x, this.cardW)
    /* The tab stops are the only thing left that still changes with the row's
       position: each element is asked for its own box in the CARD's
       coordinates, which the layout already wrote, so nothing here reads
       layout back out of the document. */
    const b = lc.host instanceof SceneCardHost ? HOST_BORDER : 0
    for (const el of lc.extras) {
      this.setTab(el, x + b + this.localX(el), parseFloat(el.style.width) || 0)
    }
    /* The back's own links come and go with the turn, so they are not in
       `extras`, but a clipped one is exactly the tab stop nobody can see. */
    for (const el of lc.backLinks) {
      this.setTab(el, x + b + this.localX(el), parseFloat(el.style.width) || 0)
    }
  }

  /* An element's left edge inside the card, read back off the transform the
     layout wrote rather than measured. `offsetLeft` is zero on every one of
     them (they all sit at the host's origin and are moved by a transform),
     and `getBoundingClientRect` would be a layout read per element per
     frame, which is the whole cost this page exists to remove. */
  private localX(el: HTMLElement): number {
    const m = /translate3d\((-?[\d.]+)px/.exec(el.style.transform)
    return m ? parseFloat(m[1]) : 0
  }

  /* Reading `tabIndex` back is a property read, not a layout flush, so the
     write only happens when the answer changes. */
  private setTab(el: HTMLElement, x: number, w: number): void {
    const want = x + w <= 0 || x >= this.viewW ? -1 : 0
    if (el.tabIndex !== want) el.tabIndex = want
  }

  private favourite(p: PerformerSubject): boolean {
    const over = this.favOverride.get(p.id)
    return over === undefined ? !!p.favorite : over
  }

  private clearCards(): void {
    for (const lc of this.live.values()) {
      preview.cardGone(lc.handle)
      lc.handle.destroy()
      /* The host takes its whole subtree with it, the rects and anything a
         third party appended to the card alike. */
      lc.host.remove()
    }
    this.live.clear()
  }

  /* A small, stable read-out for the measuring harness. There is nothing to
     inspect in a canvas: without this, "did the row relayout" and "is lite
     mode actually off" are unanswerable from a probe, and 10.1's rule is that
     an unmeasurable claim is an unproven one. */
  private publishDiagnostics(): void {
    const w = window as unknown as { __refractFront?: Record<string, unknown> }
    if (!w.__refractFront) w.__refractFront = { rows: [] }
    /* The hover preview and its scrubber are one object for the whole page,
       so they hang off the page's read-out rather than a row's. A canvas has
       nothing to inspect: without this, "did the frame under the pointer come
       from THIS card's preview" is unanswerable from a probe. */
    if (!w.__refractFront.preview) w.__refractFront.preview = previewState
    const rows = w.__refractFront.rows as unknown[]
    const self = this
    this.diagnostics = {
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
      get items() {
        return self.items.length
      },
      get cardW() {
        return self.cardW
      },
      get cardH() {
        return self.cardH
      },
      get pitch() {
        return self.pitch
      },
      get viewW() {
        return self.viewW
      },
      get stripH() {
        return self.stripHeight()
      },
      get step() {
        return self.step
      },
      get infinite() {
        return self.infinite
      },
      get offset() {
        return self.offset
      },
      get liveCards() {
        return self.live.size
      },
      get signature() {
        return self.cfgSig
      },
      get thumbsDrawn() {
        return self.renderer.thumbsDrawn
      },
      /* Which renderer draws the row and how often it rebaked every card: a
         kept renderer comes back with the same serial and no new rebake. */
      get renderer() {
        return { serial: self.renderer.serial, rebakes: self.renderer.rebakes }
      },
    }
    rows.push(this.diagnostics)
  }

  private diagnostics: unknown = null

  stop(): void {
    this.stopped = true
    this.prefetch.leave()
    this.offCardPictures?.()
    this.offCardPictures = null
    this.offPics?.()
    this.offPics = null
    this.loop.stop()
    window.clearTimeout(this.wheelTimer)
    this.io?.disconnect()
    this.list.removeEventListener('wheel', this.onWheel)
    this.list.removeEventListener('pointerdown', this.onPointerDown)
    this.root.removeEventListener('keydown', this.onKeyDown)
    this.clearCards()
    this.renderer.park()
    try {
      /* Remove OUR entry, not everyone's: three rows unmounting used to clear
         the whole array three times, and a row that remounted after a gate
         flip left its old entry behind. */
      const w = window as unknown as { __refractFront?: { rows: unknown[] } }
      const rows = w.__refractFront?.rows
      if (rows && this.diagnostics) {
        const i = rows.indexOf(this.diagnostics)
        if (i >= 0) rows.splice(i, 1)
      }
      this.diagnostics = null
    } catch {
      /* ignore */
    }
  }
}

