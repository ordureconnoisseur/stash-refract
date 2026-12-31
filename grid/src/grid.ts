import { navUtils, type ExtraCriteria } from './pluginApi'
import {
  CardHostLayer,
  hostCapability,
  type CardHost,
  type ChipHostView,
  type CountChipType,
  type Rect,
} from './hosts'
import { cellRect, computeLayout, type GridLayout } from './layout'
import {
  CardHandle,
  GridRenderer,
  cardSignature,
  rememberCardSize,
  takeParked,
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
  STRIP_BOTTOM,
  STRIP_INSET_X,
  STRIP_RULE_H,
  type PlateHit,
} from './plate'
import { TAB_BAND, type BackHit } from './back'
import { onCardPictures } from './cardPictures'
import { onPics } from './pics'
import { configSignature, readCardConfig, type CardConfig } from './settings'
import { ScrollRead } from './scrollRead'
import { WindowShape } from './windowShape'
import { ChipPublish } from './chipPublish'
import { FrameLoop } from './liteSleep'

/* The imperative half. React owns one div; everything inside it is this.

   SCROLL. The page scrolls natively, because Stash's toolbar, pager and
   keyboard all depend on it and because owning the page scroll to gain one
   frame of sync would be the plan's rejected approach 2 with the roles
   reversed. The canvas is one viewport-sized surface positioned inside the
   root by a transform we write once per frame from `window.scrollY`, read
   inside the requestAnimationFrame callback, which the browser runs AFTER
   the scroll offset for that frame is settled. So the canvas and the page
   land in the same frame; there is no chase. The offset is read only in a
   frame a scroll event came before (scrollRead.ts): the read itself forces
   style and layout.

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

/* WHERE THE ASCENSION READ-OUT RIDES, in the card's own coordinates. The
   caption's row when the plate drew one, one chin gap above the strip when it
   did not, and the strip's own place when the card draws neither (a performer
   with no country and nothing in any pill, on whom the theme's card draws no
   chin content either). All three are measured below.

   THE ROW IS THE CAPTION'S OWN LINE, NOT THE CAPTION'S TARGET. The plate
   reports the country as a hit box 1.3 line-heights tall, which is the thing a
   finger aims at; `a.stash-perf-country` on the DOM card is 11.2, one
   `--fs-sm`, and the badge fills it. Given the taller box and `align-items:
   center` the read-out landed 0.95px low against the DOM's, every card, which
   is the whole difference between the two builds. Same top edge, badge's own
   height.

   EXPORTED, with `captionRowH`, `resetCaptionRowH` and `CHIN_GAP`, because
   every bundle that stands a card host up needs the same row and the first one
   that needed it could not import it. `pages-front/src/card-hosts.ts` carries a
   copy of all four that says so in its own comment, and the copy has drifted:
   review5-front measured the home row's badge 5.7 to 6.6px from the theme's on
   3 of 10 cards. One reader of one question (6.1) is the cure, and this is the
   reader. */
export function badgeRowFor(hits: PlateHit[], cardW: number, cardH: number): Rect {
  const h = captionRowH()
  const country = hits.find((q) => q.key === 'country')
  if (country) return { x: country.x, y: country.y, w: country.w, h }
  const pills = hits.filter((q) => q.key !== 'country')
  /* THE ROW IS ONE CHIN GAP ABOVE THE STRIP ELEMENT, NOT ABOVE ITS PILLS.

     `refract-chin-with-rank` makes the badge the row the caption would have
     had, separated from the strip by the chin's own column gap. The strip
     ELEMENT's top is `STRIP_RULE_H` above its pills' top, and this used to
     measure from the pills: measured on `/performers` at 1440, a card with a
     strip and no country put the row at 349.16 where the DOM card puts it at
     342.58, 6.58 low, far enough to land the read-out ON the strip. */
  if (pills.length) {
    const stripTop = Math.min(...pills.map((q) => q.y)) - STRIP_RULE_H
    return {
      x: STRIP_INSET_X,
      y: Math.max(0, stripTop - CHIN_GAP - h),
      w: Math.max(0, cardW - STRIP_INSET_X * 2),
      h,
    }
  }
  /* NOTHING DRAWN IN THE CHIN AT ALL, and then the read-out takes the strip's
     own place rather than sitting a row above where a strip would have been.

     The chin is an absolutely positioned flex column pinned to the card's
     bottom edge, so with one child it is that child plus the chin's padding:
     the read-out's bottom lands exactly where the strip's would, `STRIP_BOTTOM`
     above the card's bottom. Measured on the sparse performer (775, no image,
     no rating, no scenes, no country) at 1440: the DOM card's chin would put an
     11.20 read-out at 388.19 and this put it at 383.62, 4.57 high, which is the
     front-ship lane's 4.63 on its own surface. */
  return {
    x: STRIP_INSET_X,
    y: Math.max(0, cardH - STRIP_BOTTOM - h),
    w: Math.max(0, cardW - STRIP_INSET_X * 2),
    h,
  }
}

/* THE CAPTION'S HIT IS TALLER THAN THE CAPTION, AND BY HOW MUCH MATTERS.

   `plate.ts` draws the country caption at one line and reports its hit box at
   1.3 of one (`h: rem(COUNTRY_SIZE) * 1.3`), so 0.3 of a line at the bottom of
   that box has nothing drawn in it. `badgeRow` above already relies on the same
   fact, in prose, to put the Ascension read-out on the caption's LINE rather
   than on the caption's target.

   COPIED RATHER THAN EXPORTED, deliberately. Adding a module-level export to
   `plate.ts` shifts esbuild's identifier pool and rewrites twelve bytes of
   `pages-front/dist/refract-front.js` with no behavioural change at all
   (measured: the only difference is one minified name, `uT` to `dT`), and this
   lane is not committing another lane's dist for minifier noise during a
   release gate. If plate.ts's factor moves, this moves with it. */
const COUNTRY_HIT_LEADING = 1.3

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
   STACKED: the upper band gets its own 44 ending at a cut between the two
   drawn boxes and the lower band gets its own 44 starting there, so both
   clear the floor instead of sharing one row's worth of it. Splitting the gap
   was the first answer and it cost what the floor was for: at 390 six of ten
   Scenes bands came out 32.30 tall. Neither band is ever clipped inside its
   own drawn box: a target smaller than 44 is a smaller target, a target that
   no longer covers its own glyph is a bug. */
const TOUCH_MIN = 44

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v
}

/* THE ROW THE ASCENSION READ-OUT RIDES, when the card draws no country.

   With a caption the row is the caption's own box, which the plate reports as
   a hit, so nothing here has to guess. Without one, the theme's card puts the
   badge back into the chin's flex column directly above the stat strip
   (`refract-chin-with-rank`, `order: -1`), separated from the STRIP by the
   chin's own column gap, `--gap-2xs`.

   THE GAP IS 3.50, NOT 2.80. Measured on the DOM card at 1440 on
   `/performers`: the caption row is 342.58 to 353.78 and the strip element's
   top is 357.28, on every card and at both steps of the badge ladder. 2.80 was
   0.2rem, read out of 13_plugins.css beside the rule that removes a dead
   read-out rather than off the chin itself.

   The row's HEIGHT is the badge's own: 13_plugins.css sets the badge to
   `font-size: var(--fs-sm); line-height: 1`, so its box is exactly one
   `--fs-sm`. Read from the theme's token rather than written here, because a
   number copied out of a stylesheet is a second reader of it (6.1); 11.2 is
   only the fallback for a page with no Refract tokens at all, which is the
   measured value on this instance at the default root size. */
export const CHIN_GAP = 3.5
const CAPTION_H_FALLBACK = 11.2

/* THE TOKEN IS RESOLVED, NOT PARSED.

   `getComputedStyle(body).getPropertyValue('--fs-sm')` hands back the token's
   DECLARED text, `0.8rem`, not a length, and the arithmetic that turns that
   into pixels needs the root size, which on this instance is 14 rather than
   16: read as `0.8 * 16` the row came out 12.8 against the badge's real 11.2
   and the read-out sat 0.8px low on every card. So the browser is asked to
   resolve it, once, on an element that is never painted and never in flow,
   and the answer is cached until something that could move it changes. */
let captionH = 0

export function resetCaptionRowH(): void {
  captionH = 0
}

export function captionRowH(): number {
  if (captionH > 0) return captionH
  try {
    const probe = document.createElement('span')
    /* The badge it stands for sits on a card face, and card faces keep the
       standard type ladder under a larger Text size; this class gives the
       probe the same ladder (01_tokens.css). */
    probe.className = 'refract-type-std'
    probe.style.cssText =
      'position:absolute;left:-9999px;top:0;visibility:hidden;font-size:var(--fs-sm);line-height:1'
    document.body.appendChild(probe)
    const px = parseFloat(getComputedStyle(probe).fontSize)
    probe.remove()
    if (isFinite(px) && px > 0) {
      captionH = px
      return px
    }
  } catch {
    /* no document to ask: the measured default on this instance */
  }
  captionH = CAPTION_H_FALLBACK
  return captionH
}

/* Which pill slot is one of Stash's own count chips, and which of its popover
   types it is. The tag slot is its own kind: Stash gives it a hover LIST and
   no link, and the other four a tooltip and a link. */
const COUNT_CHIP: Record<string, CountChipType> = {
  scenes: 'scene',
  images: 'image',
  galleries: 'gallery',
  groups: 'group',
}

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
  /** The chips that want one of Stash's own hover pieces rendered into them.
      Called only when the SET changes (a card mounts, unmounts or gets its
      plate), never per frame: this crosses into React and a scroll that
      re-rendered the tree every frame is the cost this grid exists to remove. */
  chipsChanged: (chips: ChipHostView[]) => void
  /** What Stash handed the card grid when it rendered it inside another
      entity's page. Read through a function because the React half holds the
      current props and this half must not close over a stale copy. */
  extraCriteria: () => ExtraCriteria | undefined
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
  /** the card's DOM host: what a plugin that decorates a performer card
      finds, and where its element lands */
  host: CardHost
  /** the chips on this card that carry one of Stash's own hover pieces */
  chips: ChipHostView[]
  /* WHAT THE PLATE DREW AND WHAT THE HIT LAYER PUT OVER IT, card-local, for
     the harness only. A canvas has no box to query, so "is this band 44 tall
     because the floor grew it, or did it clip the glyph it covers" could not
     be asked from a probe at all: the bands are readable off the DOM and the
     drawn boxes they came from are not. Published through
     `__refractGrid.touchRows`. */
  rows: { key: string; drawn: number[]; band: number[] }[]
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
  /* The performer this card was built from, which setPerformers compares the
     next list's against (cardSignature). */
  subject: CardSubject
}

/* Stash prints the disambiguation after the name for exactly one reason:
   two performers with the same name are otherwise the same card. The plate
   draws it now; the hit anchor's accessible name carries it too, because a
   label read aloud has no picture beside it to disambiguate from. */
function accessibleName(p: CardSubject): string {
  const dis = (p.disambiguation ?? '').trim().replace(/^\(|\)$/g, '')
  return dis ? p.name + ' ' + dis : p.name
}

/* One counter for the whole document, so a chip element made now is never
   mistaken for the one it replaced. */
let chipSerial = 0

/* The number Stash's own tooltip says, from the same field its own card reads
   it from. Zero is not a chip: Stash's card omits the button entirely when
   the count is zero, and the plate draws a dash rather than a number. */
function countFor(key: string, p: CardSubject): number {
  if (key === 'scenes') return p.scene_count ?? 0
  if (key === 'images') return p.image_count ?? 0
  if (key === 'galleries') return p.gallery_count ?? 0
  if (key === 'groups') return p.group_count ?? 0
  return 0
}

function subLabel(key: string, p: CardSubject): string {
  if (key === 'country') return 'Performers from ' + (p.country ?? '')
  if (key === 'scenes') return 'Scenes with ' + p.name
  if (key === 'images') return 'Images of ' + p.name
  if (key === 'galleries') return 'Galleries with ' + p.name
  if (key === 'groups') return 'Groups with ' + p.name
  /* The tag chip is not a link, so its name has to say what pressing it does
     rather than where it goes. Without this it fell through to the performer's
     bare name, which on a button that opens a list reads as a second link to
     the performer. */
  if (key === 'tags') return 'Tags of ' + p.name
  return p.name
}

export class GridController {
  private root: HTMLElement
  private canvasWrap: HTMLElement
  /* The canvas's offset from the root with the wrap's scroll translate taken
     out (null until measured), and the translate last written (refreshAnchor,
     applyGrace). */
  private canvasDx: number | null = null
  private canvasDy = 0
  private drawnTop = 0
  private hits: HTMLElement
  private hosts: CardHostLayer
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
  /** the card the pointer is on, so the tilt's grace region knows whose */
  private hovered: LiveCard | null = null
  /* Cards whose performer has new data that they do not draw yet, because the
     pointer or the tilt's reset is on them. Each is remounted on the first
     frame it is left alone (frame, refreshSettled). */
  private unsettled = new Set<number>()
  /* A new list emptied the card layer; the textures no card took back on the
     next frame's mount go then (frame). */
  private releaseDue = false
  /* For the harness: cards made, whole-grid rebuilds from a new list, and
     cards remounted because their own performer changed. */
  private mounts = 0
  private rebuilds = 0
  private refreshes = 0
  private anchorTop = 0
  private anchorLeft = 0
  private scroll = new ScrollRead()
  private viewH = 0
  private shape = new WindowShape()
  private canvasTop = -1
  private ready = false
  private stopped = false
  /* Asks for every display frame, except in lite at rest (liteSleep.ts). */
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
    this.canvasWrap.className = 'refract-grid-canvas-wrap'
    this.hits = document.createElement('div')
    this.hits.className = 'refract-grid-hits'
    root.appendChild(this.canvasWrap)
    /* The host layer sits BETWEEN the canvas and the hit layer: a plugin's
       badge is a picture and belongs under the targets, and the targets are
       transparent so nothing of it is hidden. */
    this.hosts = new CardHostLayer(root)
    root.appendChild(this.hits)
  }

  async start(performers: CardSubject[], selected: Set<string>, zoomIndex: number): Promise<void> {
    this.performers = performers
    this.selected = selected
    this.zoomIndex = zoomIndex
    this.viewH = window.innerHeight
    this.shape.note()
    this.layout = computeLayout(this.root, performers.length, zoomIndex)
    rememberCardSize(this.layout.cardW, this.layout.cardH)
    this.root.style.height = this.layout.totalH + 'px'
    this.refreshAnchor()
    this.widthAtStart = this.root.clientWidth

    /* The last grid's renderer when there is one fit to use (renderer.ts,
       `parked`), else a new one. */
    const kept = takeParked()
    const viewW = this.layout.boxW + CANVAS_BLEED * 2
    const adopted = !!kept && kept.adopt(this.canvasWrap, this.layout.cardW, this.layout.cardH, viewW, this.viewH, this.cfg)
    if (kept && adopted) {
      this.renderer = kept
    } else {
      kept?.destroy()
      await this.renderer.init(this.canvasWrap, this.layout.cardW, this.layout.cardH, viewW, this.viewH, this.cfg)
    }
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
    /* The page may have scrolled during the init above, with no one
       listening. A renderer taken over is no wait, and since the anchor's
       fresh read nothing has been written that moves anything in the page's
       flow (the canvas and its wrapper are absolutely placed), so that
       offset still holds and the first frame reads none. */
    if (!adopted) this.scroll.invalidate()
    this.offCardPictures = onCardPictures(this.onCardPictures)
    this.offPics = onPics(this.onPics)
    this.frame()
    this.loop.start()
    /* A renderer taken over still holds the last page's textures. Those no
       card here has just taken go back now: this used to happen in the
       mount-time setPerformers, which no longer rebuilds (see there). */
    this.renderer.releaseUnreferenced()
  }

  /* A card picture saved in the sheet: that performer's cards on screen
     draw it now, without a reload. */
  private offCardPictures: (() => void) | null = null
  /* SFW Switch or Image Blackout turned on or off (pics.ts): every card on
     screen shows its picture again the way the page now allows, its back
     baked again since a back draws pictures into itself. */
  private offPics: (() => void) | null = null
  private onPics = (): void => {
    for (const lc of this.live.values()) lc.handle.syncPics()
    this.loop.wake()
  }
  private onCardPictures = (id: string): void => {
    this.loop.wake()
    for (const lc of this.live.values()) {
      if (this.performers[lc.index]?.id === id) lc.handle.refreshPicture()
    }
  }

  /* ── React-driven updates ─────────────────────────────────────────── */

  setPerformers(performers: CardSubject[]): void {
    /* React runs the component's performers effect on mount as well, with
       the very list start() was given. A rebuild then repeats start's work
       and undoes its first frame: it unmounted every card just mounted,
       measured the page a second time and had every texture baked again. */
    if (performers === this.performers) return
    const prev = this.performers
    this.performers = performers
    for (const p of performers) {
      if (this.favOverride.get(p.id) === !!p.favorite) this.favOverride.delete(p.id)
    }
    /* THE SAME PERFORMERS IN THE SAME ORDER, SOME WITH NEW DATA. Stash hands
       down a new list whenever anything in its cache changes a performer on
       the page: the heart on a card (the favourite write returns the
       performer), an edit on another tab of the app, a scan. This used to
       rebuild the grid and then free every texture no card held, at a moment
       when no card held any: every picture on the page went dark and was
       fetched and baked again. Now only the cards whose drawn performer
       changed are made again, and the rest are left alone, as the scene grid
       does (grid-scenes/src/grid.ts, setScenes). */
    if (this.ready && this.layout && sameIds(prev, performers)) {
      this.refreshChanged()
      return
    }
    this.rebuild()
    /* Textures of performers who left the page go back, but only once the
       next frame has mounted the new cards, so a performer still on the page
       takes its picture and plate straight back out of the cache rather than
       having them freed under it and baked again. */
    if (this.ready) this.releaseDue = true
    else this.renderer.releaseUnreferenced()
  }

  /* Remount the cards whose performer now draws differently; a card the
     pointer is on waits until it is left (refreshSettled). */
  private refreshChanged(): void {
    for (const [i, lc] of [...this.live]) {
      const next = this.performers[i]
      if (lc.subject === next) continue
      if (cardSignature(lc.subject) === cardSignature(next)) {
        lc.subject = next
        continue
      }
      if (this.busy(lc)) this.unsettled.add(i)
      else this.refreshCard(i)
    }
  }

  /* The pointer or the tilt's reset is on it: remade now, the card would
     jump under the pointer. */
  private busy(lc: LiveCard): boolean {
    return this.hovered === lc || this.grace.has(lc) || !lc.handle.settled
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
      if (cardSignature(lc.subject) !== cardSignature(this.performers[i])) this.refreshCard(i)
      else lc.subject = this.performers[i]
    }
  }

  /* One card made again from its performer's new data, holding its old
     picture until the new one lands (renderer.ts, holdThumb). */
  private refreshCard(index: number): void {
    const lc = this.live.get(index)
    if (!lc) return
    this.loop.wake()
    this.refreshes++
    /* The keyboard focus goes to the same part of the new card: a heart
       pressed with the keyboard (or clicked, which focuses it too) is the
       usual reason a performer changed, and a remade card must not drop the
       reader back to the top of the page. */
    const a = document.activeElement
    const part = !a ? null : a === lc.hit ? 'hit' : a === lc.fav ? 'fav' : a === lc.check ? 'check' : a === lc.flip ? 'flip' : null
    /* and its elements go where the old card's were, for the same reason */
    const at = document.createComment('')
    this.hits.insertBefore(at, lc.hit)
    this.unmount(lc)
    this.live.delete(index)
    const next = this.mount(index, at)
    at.remove()
    this.live.set(index, next)
    next.handle.holdThumb(lc.handle)
    this.publishChips()
    if (part) next[part]?.focus({ preventScroll: true })
  }

  setSelected(selected: Set<string>): void {
    this.selected = selected
    this.loop.wake()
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
    if (sig !== this.cfgSig) {
      this.cfg = next
      this.cfgSig = sig
      this.relayout()
      return true
    }
    this.cfg = next
    /* AND THE BACK'S OWN PREFERENCES, on the same poll.

       The back reads a second set of switches, and one of them
       (`refract-cb-tray-off`) is written by refract.js a debounced mutation
       pass after boot rather than at `refractInit`, so a configuration read
       once when the renderer was constructed missed it every time. The
       renderer says which grade of change it was; see `refreshBackConfig`. */
    const back = this.renderer.refreshBackConfig()
    if (back === 'same') return false
    if (back === 'layout') {
      this.relayout()
      return true
    }
    for (const lc of this.live.values()) lc.handle.rebakeBack()
    return true
  }

  /* ── layout ───────────────────────────────────────────────────────── */

  private refreshAnchor(): void {
    this.loop.wake()
    const r = this.root.getBoundingClientRect()
    /* layout is clean after the rect, so this read is free, and it is the
       one that sees a clamp the grid's own new height caused */
    this.scroll.read()
    this.anchorTop = r.top + this.scroll.top
    /* The left edge too, for the tilt's grace region: the tilt reports the
       drawn card in CLIENT coordinates and the hit layer's are the root's, so
       one cached origin turns one into the other without a layout read per
       frame. */
    this.anchorLeft = r.left + this.scroll.left
    /* And the canvas's own offset from the root, for the same reason: the
       tilt's readout wants the canvas's client position, and measuring it in
       the frame, after the floating card's transform was written, forced a
       style recalc on every hovered frame. The offset is the wrap's bleed and
       nothing that moves; the wrap's scroll translate is taken out, so the
       frame adds back whatever it last wrote. Free here: layout is clean
       after the root's rect and nothing has been written since. */
    this.measureCanvasOffset(r)
  }

  /* The canvas's offset from the root (see refreshAnchor). Null while there
     is no canvas: the first anchor read comes before the renderer has put
     one in, so the first hovered frame measures it here instead, once, and
     every later frame reads nothing. */
  private measureCanvasOffset(rootRect?: DOMRect): void {
    const cv = this.canvasWrap.querySelector('canvas')
    if (!cv) {
      this.canvasDx = null
      return
    }
    const r = rootRect ?? this.root.getBoundingClientRect()
    const c = cv.getBoundingClientRect()
    this.canvasDx = c.left - r.left
    this.canvasDy = c.top - r.top - this.drawnTop
  }

  relayout(): void {
    if (!this.ready || !this.layout) return
    this.loop.wake()
    /* The root font size moves with the browser's own zoom, and the badge's
       row is a token in rem, so the resolved value is thrown away whenever
       the grid re-measures itself. */
    resetCaptionRowH()
    this.layout = computeLayout(this.root, this.performers.length, this.zoomIndex, this.layout.sizeW)
    this.root.style.height = this.layout.totalH + 'px'
    this.canvasWrap.style.width = this.layout.boxW + CANVAS_BLEED * 2 + 'px'
    this.viewH = window.innerHeight
    this.shape.note()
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

  /* The row changed width under the grid: the page's scrollbar came or went,
     the sidebar opened. When the cards keep their size, which is every
     scrollbar change once sizingWidth holds the width, only their places
     move, so the baked textures stay and nothing blinks. A new size is a
     full relayout. */
  reflow(): void {
    if (!this.ready || !this.layout) return
    this.loop.wake()
    const next = computeLayout(this.root, this.performers.length, this.zoomIndex, this.layout.sizeW)
    if (next.cardW !== this.layout.cardW || next.cardH !== this.layout.cardH) {
      this.relayout()
      return
    }
    this.layout = next
    this.root.style.height = next.totalH + 'px'
    this.canvasWrap.style.width = next.boxW + CANVAS_BLEED * 2 + 'px'
    this.renderer.resizeView(next.boxW + CANVAS_BLEED * 2, this.viewH)
    this.clearCards()
    this.refreshAnchor()
    this.canvasTop = -1
  }

  private rebuild(): void {
    if (!this.ready || !this.layout) return
    this.rebuilds++
    this.loop.wake()
    this.layout = computeLayout(this.root, this.performers.length, this.zoomIndex, this.layout.sizeW)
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
    if (this.hovered === lc) this.hovered = null
    this.grace.delete(lc)
    lc.handle.destroy()
    lc.hit.remove()
    lc.fav.remove()
    lc.check.remove()
    lc.flip?.remove()
    for (const el of lc.extra) el.remove()
    for (const el of lc.backLinks) el.remove()
    lc.extra = []
    lc.backLinks = []
    lc.chips = []
    lc.host.remove()
  }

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
      if (cell.y + layout.cardH <= top || cell.y >= bottom) continue
      for (const k of lc.handle.cacheKeys()) keep.add(k)
    }
    return keep
  }

  private clearCards(): void {
    for (const lc of this.live.values()) this.unmount(lc)
    this.live.clear()
    this.unsettled.clear()
    this.publishChips()
  }

  /* ── Stash's own hover pieces ─────────────────────────────────────── */

  /* React renders into the chip elements this half made, so the two halves
     have to agree on which elements exist. They agree by this one list, and
     it is published only when it CHANGES: a card mounting, a card unmounting
     and a plate landing are the three events that can change it, and each of
     them coalesces into one publish at the end of the task it happened in.
     A scroll that re-rendered the React tree per frame would be the
     document-wide churn this rebuild exists to remove. */
  private lastChipSig = ''
  private chipPublish = new ChipPublish(() => {
    if (this.stopped) return
    const out: ChipHostView[] = []
    for (const lc of this.live.values()) for (const c of lc.chips) out.push(c)
    /* The serial, not the key alone. Scrolling a virtualised grid unmounts
       a card and mounts it again with the SAME performer and slot, so a
       key-only signature reads as unchanged while every element behind it
       has been replaced, and React would keep portalling into elements that
       are no longer in the document. */
    const sig = out.map((c) => c.key + '#' + (c.el.dataset.rfxChip ?? '')).join(',')
    if (sig === this.lastChipSig) return
    this.lastChipSig = sig
    this.cb.chipsChanged(out)
  })

  /* React renders the portals before the browser draws (chipPublish.ts). */
  private publishChips(): void {
    this.chipPublish.request()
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
    this.renderer.resizeView(this.layout.boxW + CANVAS_BLEED * 2, this.viewH)
    this.refreshAnchor()
    this.canvasTop = -1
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
      this.loop.wake()
    }, 120)
  }

  /* One frame's work; true when it moved, drew or has work waiting, which is
     what keeps the loop running in lite (liteSleep.ts). */
  private frame = (): boolean => {
    if (this.stopped) return false
    if (this.renderer.takeRestored()) this.relayout()
    const layout = this.layout
    if (!layout) return true

    const maxTop = Math.max(0, layout.totalH - this.viewH)
    const want = Math.min(
      maxTop + CANVAS_BLEED_Y,
      Math.max(-CANVAS_BLEED_Y, this.scroll.top - this.anchorTop),
    )
    const moved = want !== this.canvasTop
    if (moved) {
      this.canvasTop = want
      this.canvasWrap.style.transform = 'translate3d(0px,' + want + 'px,0px)'
      this.drawnTop = want
      this.renderer.setScroll(want)
      this.virtualize()
    }
    if (this.releaseDue) {
      this.releaseDue = false
      this.renderer.releaseUnreferenced()
    }
    if (this.unsettled.size) this.refreshSettled()

    const t = performance.now() / 1000
    for (const lc of this.live.values()) {
      lc.handle.tick(t)
      this.followFloat(lc)
    }
    /* One element, and only while a card is actually being drawn tilted. */
    this.applyGrace()
    this.renderer.pump()
    const drew = this.renderer.present()
    return moved || drew || this.renderer.pending()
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
        this.unsettled.delete(i)
      }
    }
    for (let i = first; i < last; i++) {
      if (this.live.has(i)) continue
      this.live.set(i, this.mount(i))
    }
    /* A card that left took its chips with it, and one that arrived has none
       until its plate lands, so this publish is the unmount half. Coalesced,
       so a scroll that crosses twenty rows still crosses into React once. */
    this.publishChips()
  }

  /* ── one card ─────────────────────────────────────────────────────── */

  private mount(i: number, before: Node | null = null): LiveCard {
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

    /* The DOM host is built with the card, before the plate: Ascension's own
       observer answers a node the moment it is appended, and it takes several
       seconds to build its rank cache on a cold page. Given the host now, it
       has the whole of the plate's bake to work in; given it only when the
       hits arrive, the badge would land a beat after the card every time. The
       read-out's row is provisional until the plate says where the caption
       is, and `placePlateHits` moves it once. */
    const host = this.hosts.create({
      id: p.id,
      route: '/performers/',
      card: { x, y, w: layout.cardW, h: layout.cardH },
      /* Stash's own condition for drawing a rating banner, which is the gate
         a card plugin reads through. `PerformerCard.Overlays` renders one
         only when `rating100` is truthy. */
      ratingBanner: !!p.rating100,
      badgeRow: this.badgeRow([], layout.cardW, layout.cardH),
    })

    const lc: LiveCard = {
      handle: null as unknown as CardHandle,
      hit: null as unknown as HTMLAnchorElement,
      fav: null as unknown as HTMLButtonElement,
      check: null as unknown as HTMLButtonElement,
      extra: [],
      rows: [],
      flip: null,
      backLinks: [],
      flipToken: 0,
      host,
      chips: [],
      hover: new Set<string>(),
      index: i,
      cx: x + layout.cardW / 2,
      cy: y + layout.cardH / 2,
      subject: p,
    }
    this.mounts++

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
      /* The performer as the page has it now, not as this card was built:
         a card under the pointer waits to be remade with new data
         (refreshChanged), and its own `p` can be a favourite behind. */
      const now = this.performers[lc.index]
      const next = !this.favourite(now && now.id === p.id ? now : p)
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

    /* At the end, or where a remade card's elements were (refreshCard), so
       the tab order does not move. */
    this.hits.insertBefore(hit, before)
    this.hits.insertBefore(fav, before)
    this.hits.insertBefore(check, before)
    if (flip) this.hits.insertBefore(flip, before)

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
      /* `lc.host.el` is in this list because a third-party plugin's
         read-out is a CHILD of the DOM performer card and goes with every
         other child when the card is turned over. Found after merging
         `entity-pages`: with the host left visible, Ascension's rank chip
         sat on top of the back's media strip, over a still it has nothing
         to do with. */
      for (const el of [lc.hit, lc.fav, lc.check, lc.host.el, ...lc.extra] as HTMLElement[]) {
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
    lc.chips = []
    const p = this.performers[lc.index]
    if (!p) return
    /* The read-out's row is only knowable once the plate has said where it
       drew the caption and the strip, so the host is moved onto it here. */
    lc.host.place({
      id: p.id,
      route: '/performers/',
      card: { x, y, w: this.layout!.cardW, h: this.layout!.cardH },
      ratingBanner: !!p.rating100,
      badgeRow: this.badgeRow(hits, this.layout!.cardW, this.layout!.cardH),
    })
    if (!hits.length) {
      this.publishChips()
      return
    }

    /* A HIT IS INTERACTIVE IF IT GOES SOMEWHERE OR IF IT SAYS SOMETHING.

       Until now that meant "has an href", which left the tag count out: in
       Stash it is a hover popover rather than a link, so it has no href and
       got no target, and the canvas drew a number with nothing behind it. It
       is one of the four gaps the switch names. Now the tag pill is a target
       too, and it carries Stash's own `HoverPopover` and one `TagLink` per
       tag, so the list, its hrefs and the theme's `.hover-popover-content`
       styling are Stash's own rather than a copy. It is deliberately NOT a
       link: neither Stash's card nor the theme's makes it one. */
    const tags = (p.tags ?? []) as { id: string; name?: string | null }[]
    const interactive = hits.filter((h) => {
      if (h.key === 'tags') return tags.length > 0
      const href = this.hrefFor(h.key, p)
      return !!href && href !== '#'
    })
    const bands = this.touchBands(
      interactive,
      this.layout!.cardH,
      Math.max(0, this.layout!.pitchY - this.layout!.cardH),
    )

    lc.rows = interactive.map((h, i) => ({
      key: h.key,
      drawn: [+h.x.toFixed(2), +h.y.toFixed(2), +h.w.toFixed(2), +h.h.toFixed(2)],
      band: [+bands[i].x.toFixed(2), +bands[i].y.toFixed(2), +bands[i].w.toFixed(2), +bands[i].h.toFixed(2)],
    }))
    for (let i = 0; i < interactive.length; i++) {
      const h = interactive[i]
      const band = bands[i]
      const href = h.key === 'tags' ? null : (this.hrefFor(h.key, p) as string)
      const text = subLabel(h.key, p)
      /* An anchor where there is somewhere to go, so the browser gives us
         middle-click, ctrl-click, copy link address and the status bar; a
         button where there is only a list to open, because a link to nowhere
         is a lie a screen reader reads out. */
      const el = document.createElement(href ? 'a' : 'button')
      el.className = 'refract-grid-sub'
      el.style.left = x + band.x + 'px'
      el.style.top = y + band.y + 'px'
      el.style.width = band.w + 'px'
      el.style.height = band.h + 'px'
      el.setAttribute('aria-label', text)
      if (href) {
        ;(el as HTMLAnchorElement).href = href
        el.textContent = text
      } else {
        ;(el as HTMLButtonElement).type = 'button'
        el.setAttribute('aria-haspopup', 'true')
      }
      el.addEventListener('pointerenter', () => {
        lc.hover.add('sub-' + h.key)
        this.setCardHover(lc, true)
      })
      el.addEventListener('pointerleave', () => {
        lc.hover.delete('sub-' + h.key)
        if (lc.hover.size === 0) this.setCardHover(lc, false)
      })
      if (href) {
        el.addEventListener('click', (ev: Event) => {
          const e = ev as MouseEvent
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
      } else {
        /* The tag chip opens a list and does nothing else, so a click on it
           must not fall through to the card's own anchor underneath. */
        el.addEventListener('click', (ev: Event) => {
          const e = ev as MouseEvent
          e.preventDefault()
          e.stopPropagation()
          if (this.cb.isSelecting()) {
            this.cb.select(p.id, !this.selected.has(p.id), e.shiftKey)
          }
        })
      }
      /* Inserted after this card's own check button rather than appended,
         so a card's country and Scenes links sit beside it in DOM order and
         Tab reaches them with the card. Appending put every sub-anchor in
         the page after every card's, which is a tab order nobody could
         follow. */
      const at = lc.extra.length ? lc.extra[lc.extra.length - 1] : lc.check
      this.hits.insertBefore(el, at.nextSibling)
      lc.extra.push(el)

      /* The serial tells one mount of a chip from the next. A virtualised
         grid re-mounts the same performer's same slot with a new element,
         and React has to be told, or it keeps portalling into the old one. */
      el.dataset.rfxChip = String(++chipSerial)
      const type = COUNT_CHIP[h.key]
      if (h.key === 'tags') {
        lc.chips.push({ key: p.id + ':tags', el, kind: 'tags', tags })
      } else if (type) {
        lc.chips.push({
          key: p.id + ':' + h.key,
          el,
          kind: 'count',
          type,
          count: countFor(h.key, p),
        })
      }
    }
    this.publishChips()
    /* the plate lands a few frames after the card mounts, so a pointer that
       is already on the card would leave the new anchors untransformed */
    if (lc.hover.size > 0) this.hoverTargets(lc, true)
  }

  /* Where the Ascension read-out rides, in the card's own coordinates. Kept
     as a method so the two call sites read the same as they always did; the
     arithmetic is `badgeRowFor`, which every other bundle with a card host
     imports rather than copying. */
  private badgeRow(hits: PlateHit[], cardW: number, cardH: number): Rect {
    return badgeRowFor(hits, cardW, cardH)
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

     THE FLOATING TIERS ARE NOT FOLLOWED BY THE TARGETS. Legendary and Perfect
     bob and scale every frame in `tick`, and a per-frame write to four inline
     styles per card is the kind of document-wide churn this rebuild exists to
     remove. Under reduced motion they do not float at all, and at default
     motion the drift is the same 4 to 12px the theme's own floating card has
     against its own hit box. Recorded rather than fixed.

     THE HOST IS THE EXCEPTION, and `followFloat` is why: it holds a PICTURE
     rather than a target, so a card that floats out from under it leaves
     Ascension's rank visibly off the caption it belongs to, which is the one
     case where standing still is worse than moving. One element and one
     property, so the host is no longer in the list below. */
  private hoverTargets(lc: LiveCard, on: boolean): void {
    const els: (HTMLElement | null)[] = [
      lc.hit,
      lc.fav,
      lc.check,
      lc.flip,
      ...lc.extra,
      ...lc.backLinks,
    ]
    /* LITE MODE DOES NOT LIFT, so its targets do not either.
       15_lite.css sets `body.refract-lite .grid-card:hover { transform: none
       !important }`, on the card, the scene card and the performer card
       alike, and the drawn card now obeys it in `applyTransform`. A hit layer
       that kept the 1.04 would put every target 1.04 out of step with a card
       that had not moved, which is the fault this function exists to fix with
       the signs reversed. Both halves read `cfg.lite`, so they cannot
       disagree about it. */
    const lift = on && !this.cfg.lite
    for (const el of els) {
      if (!el) continue
      if (lift) {
        const left = parseFloat(el.style.left) || 0
        const top = parseFloat(el.style.top) || 0
        el.style.transformOrigin = lc.cx - left + 'px ' + (lc.cy - top) + 'px'
        el.style.transform = 'scale(' + HOVER_SCALE + ')'
        el.style.zIndex = '1'
      } else if (on) {
        /* still the hovered card, so its targets still sit over a resting
           neighbour's, which is what the DOM does with `z-index` */
        el.style.transform = ''
        el.style.transformOrigin = ''
        el.style.zIndex = '1'
      } else {
        el.style.transform = ''
        el.style.transformOrigin = ''
        el.style.zIndex = ''
      }
    }
    /* The host's own transform belongs to `followFloat`, which owns it every
       frame; only its stacking is a hover question. */
    lc.host.el.style.zIndex = on ? '1' : ''
    if (!on) this.clearGrace(lc)
  }

  /* THE ASCENSION READ-OUT RIDES THE CARD IT BELONGS TO.

     The host is not a target. It is a stage for another plugin's element, and
     on a Legendary or Perfect card the drawn card bobs up to 8px and scales to
     1.04 every frame while the host stood at the resting row: measured on
     Abella Danger at 1440, the canvas badge read 257.09, 903.55, 24.41 x 11.20
     against the DOM card's 260.62, 901.83, 25.23 x 11.58, which is 3.53px in
     x, 1.72px in y and 3.4 per cent in size, entirely because the DOM card was
     caught mid-bob and the canvas host was not.

     One element per card and ONE property on it, `transform`, which the
     compositor takes without a layout or a style recalculation of anything
     else; the four position and size properties the targets would need are
     what the ruling against following the float was about. The numbers come
     from the card handle's own `applyTransform`, so the picture and the
     read-out on it are driven from one place (6.1). A card at rest with no
     hover and no float writes nothing: the guard is the identity transform,
     and under reduced motion the tiers do not float, so nothing on this path
     runs at all. */
  private followFloat(lc: LiveCard): void {
    const el = lc.host.el
    const dy = lc.handle.drawnDy
    const s = lc.handle.drawnScale
    /* The host's box IS the card's box, so the card's centre is the element's
       own centre and `transform-origin` stays at its default. */
    const want = dy === 0 && s === 1 ? '' : 'translateY(' + dy + 'px) scale(' + s + ')'
    if (el.style.transform !== want) el.style.transform = want
  }

  /* THE GRACE REGION UNDER A TILTED CARD.

     The hit layer stays untilted by ruling, but the drawn card does not stay
     inside its own rect: at the full twelve degrees a projected corner
     reaches about 11px past the axis-aligned box, and a pointer sitting on
     visible card outside that rect fired `pointerleave`, ended the hover and
     dropped the tilt. The DOM card does not do that, because the box that
     receives the pointer is the transformed one.

     So while the tilt actually holds a card, that card's own hit rect becomes
     the drawn card's bounding box. It is still a rectangle, which is the
     ruling; it is just the right rectangle. The tilt's projection already
     carries `scale3d(1.04)`, so the CSS scale comes off while the grown box
     is live, or the grace would be 1.04 too generous.

     IT MAY NOT CLAIM A NEIGHBOUR. The pad is clamped to half the gutter on
     each axis, so the grown rect reaches at most the midpoint between two
     cards and a pointer on the neighbour's half is still the neighbour's.
     The DOM is more generous than that (a hovered `.grid-card` takes
     `z-index: 1000` and its transformed box genuinely overlaps its
     neighbour's), and this is the deliberate half-step: a hover that follows
     the picture, without a card that can be clicked while the pointer is over
     the one beside it.

     Only the CARD's rect grows. The heart, the checkbox and the pill anchors
     are painted over it and keep their own boxes, so no drawn thing moves
     inside its own target. */
  private grace = new Set<LiveCard>()

  private clearGrace(lc: LiveCard): void {
    if (!this.grace.has(lc)) return
    this.grace.delete(lc)
    const layout = this.layout
    if (!layout) return
    const left = lc.cx - layout.cardW / 2
    const top = lc.cy - layout.cardH / 2
    lc.hit.style.left = left + 'px'
    lc.hit.style.top = top + 'px'
    lc.hit.style.width = layout.cardW + 'px'
    lc.hit.style.height = layout.cardH + 'px'
    /* the pointer may still be on the card, with the tilt merely resetting */
    if (lc.hover.size > 0 && !this.cfg.lite) {
      lc.hit.style.transformOrigin = lc.cx - left + 'px ' + (lc.cy - top) + 'px'
      lc.hit.style.transform = 'scale(' + HOVER_SCALE + ')'
    }
  }

  private applyGrace(): void {
    const lc = this.hovered
    const layout = this.layout
    const tilt = this.renderer.tilt
    if (!lc || !layout || !tilt || !tilt.active) {
      if (this.grace.size) for (const g of Array.from(this.grace)) this.clearGrace(g)
      return
    }
    if (this.canvasDx === null) this.measureCanvasOffset()
    const ox = this.anchorLeft - this.scroll.left
    const oy = this.anchorTop - this.scroll.top
    /* The canvas's client position from the same cached origin the rect is
       turned back with below, so the two cancel exactly and no layout is
       read (refreshAnchor). */
    const r = tilt.readout(
      this.canvasDx === null ? undefined : { x: ox + this.canvasDx, y: oy + this.drawnTop + this.canvasDy },
    )
    if (!r) {
      this.clearGrace(lc)
      return
    }
    /* THE BOX IS NOT CENTRED ON THE CARD, so its POSITION has to be read and
       not only its size. Measured at the top-left corner of a card at 1600:
       the drawn card sticks out 4.73px on the left and 8.29px on the top and
       sits 0.62 and 1.17 INSIDE on the right and the bottom, because a
       perspective projection moves the near edge outward and the far edge in.
       A pad derived from the width alone would have been generous on the
       wrong two sides and short on the other two.

       The readout is in client coordinates and the hit layer's are the root's
       own, so the offset is the root's client origin, which is already
       cached: `refreshAnchor` records it in page coordinates and the scroll
       offset turns that back into a client one, so this costs no layout read
       per frame. */
    const cardL = lc.cx - layout.cardW / 2
    const cardT = lc.cy - layout.cardH / 2
    const cardR = cardL + layout.cardW
    const cardB = cardT + layout.cardH
    /* The gutter, and not one pixel more. The grown rect may take the whole
       of the space between two cards, because nothing is drawn there and the
       hovered card's own picture reaches into it; it may not reach the
       neighbour's card, because a card that can be clicked while the pointer
       is over the one beside it is worse than a hover that ends early. */
    const gapX = Math.max(0, layout.pitchX - layout.cardW)
    const gapY = Math.max(0, layout.pitchY - layout.cardH)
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
    this.grace.add(lc)
  }

  /* One place that says a card is hovered, so the drawn card and its targets
     can never disagree about it. */
  private setCardHover(lc: LiveCard, on: boolean): void {
    lc.handle?.setHover(on)
    if (on) this.hovered = lc
    else if (this.hovered === lc) this.hovered = null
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
    gapY: number,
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

    const need = Math.min(TOUCH_MIN, cardH)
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
        const mid =
          hu.y + hu.h <= hd.y
            ? (hu.y + hu.h + hd.y) / 2
            : (hu.y + hu.h / 2 + hd.y + hd.h / 2) / 2
        /* THE CUT IS WHERE BOTH BANDS CAN STILL HAVE 44.

           One cut, four conditions, and the window they leave says whether
           stacking is possible at all on this card. The cut must clear the
           upper drawn box and stay inside the lower one, so neither band is
           clipped inside its own glyph; it must leave `need` above it and
           `need` below it inside the card; and it must be at least
           `hd.y + hd.h - need` so the lower band still covers its own glyph
           when that glyph is taller than the floor. Clamped to the gap's
           midpoint when the window allows it, which keeps the pair centred on
           the gap the split used to share.

           THE LOWER BAND MAY REACH THE NEXT CARD'S TOP EDGE AND NOT ONE PIXEL
           PAST IT, which is where the vertical gutter comes in and why this
           takes `gapY`. Measured at 390 on `/performers`: the card is 171.09 x
           255.64, the gutter is 7.00 (`--gap-md` on `12_mobile.css`'s two-column
           grid), the country caption's drawn box ends 217.15 into the card and
           the Scenes pill's ends at 252.20. Two 44s and those two glyphs need
           262.64 from the card's top; the card alone gives 255.64 and the card
           plus its gutter gives exactly 262.64. So the window is 1.49px wide
           and both bands get their 44, with the lower one's bottom edge
           abutting the next card's top edge rather than crossing it: it can
           never take a tap meant for the neighbour, which is the same rule the
           tilt's grace region follows.

           The window is never empty at any width measured on this instance,
           including the 156.10px card of an entity tab at 390, because the ink
           line below scales with the card. The split below is kept so a
           narrower card degrades rather than lies. */
        /* THE UPPER BAND HAS TO COVER THE INK, NOT THE LEADING.

           `plate.ts` draws the country caption at one line and reports its hit
           box at `COUNTRY_HIT_LEADING` of one, so 0.3 of a line at the bottom
           of that box has nothing drawn in it. Requiring the band to cover the
           whole box cost 0.95px at 390, and 0.95px is exactly what two 44s were
           short of on four of the six cards that draw a country: the country
           box ends 219.60 into a 255.65px card, the gutter below it is 7.00, and
           44 + 44 measured from 219.60 needs 263.60 where 262.65 is the next
           card's top edge. Measured against the ink line, 216.58, it fits with
           2.07px of window. Every other hit is a drawn pill whose box IS its
           ink, so this reads the caption's own convention and nothing else's. */
        const inkBottom = (q: PlateHit): number =>
          q.key === 'country' ? q.y + q.h / COUNTRY_HIT_LEADING : q.y + q.h
        const loCut = Math.max(inkBottom(hu), hd.y + hd.h - need, need)
        const hiCut = Math.min(hd.y, hu.y + need, cardH + gapY - need)
        if (loCut <= hiCut) {
          const cut = clamp(mid, loCut, hiCut)
          up.y = cut - need
          up.h = need
          dn.y = cut
          dn.h = need
          continue
        }
        const upBottom = Math.max(Math.min(up.y + up.h, mid), hu.y + hu.h)
        up.h = upBottom - up.y
        const dnTop = Math.min(Math.max(dn.y, mid), hd.y)
        dn.h = dn.y + dn.h - dnTop
        dn.y = dnTop
      }
    }
    return bands
  }

  /* Which drawn things are links, and where they go. The tag count is
     deliberately not one: in Stash it is a hover popover rather than a link,
     and refract.js draws its pill as a plain readout for the same reason.

     THE EXTRA CRITERIA ARE PART OF THE URL. Stash's own card calls
     `makePerformerScenesUrl(performer, extraCriteria?.performer,
     extraCriteria?.scenes)`, and a card grid rendered inside another entity's
     page is handed those. Called with the performer alone, the canvas card's
     Scenes chip on `/tags/52/performers` dropped the tag and went to a
     different list from the DOM card's chip beside it. */
  private hrefFor(key: string, p: CardSubject): string | null {
    const nav = navUtils()
    if (!nav) return null
    const extra = this.cb.extraCriteria() ?? {}
    const from = extra.performer
    try {
      if (key === 'country') return nav.makePerformersCountryUrl?.(p) ?? null
      if (key === 'scenes') return nav.makePerformerScenesUrl?.(p, from, extra.scenes) ?? null
      if (key === 'images') return nav.makePerformerImagesUrl?.(p, from, extra.images) ?? null
      if (key === 'galleries')
        return nav.makePerformerGalleriesUrl?.(p, from, extra.galleries) ?? null
      if (key === 'groups') return nav.makePerformerGroupsUrl?.(p, from, extra.groups) ?? null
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
      /* the renderer was made at idle before this visit (renderer.ts, premakeRenderer) */
      get premade() { return self.renderer.premade },
      get cardW() { return self.layout?.cardW ?? null },
      get cardH() { return self.layout?.cardH ?? null },
      get cols() { return self.layout?.cols ?? null },
      get mode() { return self.layout?.mode ?? null },
      get totalH() { return self.layout?.totalH ?? null },
      get liveCards() { return self.live.size },
      get zoomIndex() { return self.zoomIndex },
      get config() { return self.cfg },
      get signature() { return self.cfgSig },
      /* The back's own configuration and signature. A canvas face cannot be
         read back, so "is the tray drawn because the reader asked for it"
         could only be answered by a pixel comparison against the theme's
         card; now it can be asked directly. */
      get backConfig() { return self.renderer.backCfg },
      get backSignature() { return self.renderer.backSignature() },
      get canvasTop() { return self.canvasTop },
      get glowing() { return self.renderer.glowCount() },
      get memory() { return self.renderer.memory() },
      /* The frame loop: asleep at rest in lite (liteSleep.ts). */
      get loop() { return { asleep: self.loop.asleep, frames: self.loop.frames, sleeps: self.loop.sleeps } },
      /* How many card backs have been built. The back is pre-warmed on
         hover, and a pointer resting over a scrolling grid is claimed by one
         card per row that passes under it, so "did that scroll build eight
         backs or none" is the one question the deferral in `setTabShown` can
         be judged on, and a canvas cannot be asked it any other way. */
      get backsBuilt() { return self.renderer.backsBuilt },
      get thumbsDrawn() { return self.renderer.thumbsDrawn },
      /* new data for performers on the page (setPerformers): what it cost */
      get mounts() { return self.mounts },
      get rebuilds() { return self.rebuilds },
      get refreshes() { return self.refreshes },
      get unsettled() { return [...self.unsettled] },
      /* live cards with a picture on the front, own or held */
      get picturesShown() {
        let n = 0
        for (const lc of self.live.values()) if (lc.handle.pictureShown) n++
        return n
      },
      get preparedBaked() { return self.renderer.preparedBaked },
      /* One number per hit-layer element kind. Without these, "is there a
         way to select a card with a mouse" and "did the country caption get
         its link back" are unanswerable from a probe, which is how both went
         missing unnoticed in the first place. */
      get checkTargets() { return self.hits.querySelectorAll('.refract-grid-check').length },
      get subLinks() { return self.hits.querySelectorAll('.refract-grid-sub').length },
      /* The DOM host and what landed in it. A canvas has no text to read and
         a plugin's badge is another author's markup, so without these
         "did the rank land, on which card, and does it say what the DOM card
         says" cannot be asked from a probe at all. */
      get cardHosts() { return self.hosts.el.querySelectorAll('.refract-grid-card-host').length },
      /* Per live card, the plate's own drawn boxes beside the bands the touch
         floor made of them, card-local. The one instrument that can say
         whether a band covers its glyph. */
      get touchRows() {
        const out: unknown[] = []
        for (const lc of self.live.values()) {
          const p = self.performers[lc.index]
          out.push({ id: p ? p.id : null, rows: lc.rows })
        }
        return out
      },
      get chipHosts() { return self.lastChipSig ? self.lastChipSig.split(',').length : 0 },
      get hostPieces() { return hostCapability() },
      get badges() {
        const out: unknown[] = []
        for (const lc of self.live.values()) {
          const p = self.performers[lc.index]
          if (!p) continue
          const text = lc.host.badgeText()
          if (text == null) continue
          out.push({ id: p.id, name: p.name, text, rect: lc.host.badgeRect() })
        }
        return out
      },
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
    this.loop.stop()
    window.clearTimeout(this.scrollIdle)
    window.clearTimeout(this.flagTimer)
    /* React holds portals into the chip elements, so it is told the list is
       empty before those elements go: an unmount that pulled the container
       out from under a live portal leaves React writing into a detached
       node. */
    this.cb.chipsChanged([])
    window.removeEventListener('scroll', this.onScroll)
    window.removeEventListener('resize', this.onResize)
    this.offCardPictures?.()
    this.offCardPictures = null
    this.offPics?.()
    this.offPics = null
    const keep = this.cfg.lite ? this.inViewKeys() : null
    this.clearCards()
    this.renderer.park(keep)
    this.canvasWrap.remove()
    this.hosts.destroy()
    this.hits.remove()
  }
}

/* Whether two lists are the same performers in the same order. */
function sameIds(a: CardSubject[], b: CardSubject[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i].id !== b[i].id) return false
  return true
}
