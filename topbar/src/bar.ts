/* The bar itself: a shadow root of plain copies, laid out from the store.

     [orb] [in front of the line] | [after the line] [chevron]  ...  [right]

   Nothing here writes to Stash's bar except through Lift, which moves the
   one real item whose menu is open (and the ones shown with their own
   button) over its copy. */

import css from './bar.css?inline'
import type { Bridge } from './bridge'
import { type Item, type Harvest, RIGHT_DEFAULT, isStashOwn } from './harvest'
import { iconNode, onWeighed } from './icons'
import { Store, LINE, RIGHT, oldOrder, forgetOldOrder } from './store'
import { Lift } from './lift'
import { Drag, EASE, reducedMotion } from './drag'

/* Refract's chevron (refract-notes/icons/svg/chevron.svg): a small mark in
   the set's 24 box, drawn at the bar's icon size so its line is the icons'. */
const CHEV_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 7.5l4.5 4.5-4.5 4.5"/></svg>'

/* The spacer between the two sides never closes up completely. */
const MIN_GAP = 12

const HOST_STYLE: [string, string][] = [
  ['position', 'fixed'],
  ['top', '12px'],
  ['left', '12px'],
  ['right', '12px'],
  ['bottom', 'auto'],
  ['z-index', '1029'],
  ['display', 'block'],
  ['margin', '0'],
  ['padding', '0'],
  ['width', 'auto'],
  ['height', 'auto'],
  ['transform', 'none'],
  ['filter', 'none'],
  ['clip-path', 'none'],
  ['opacity', '1'],
  ['visibility', 'visible'],
  ['pointer-events', 'auto'],
]

export interface BarHooks {
  error: (e: unknown) => void
  stats: { renders: number; layouts: number }
}

interface Metrics {
  inner: number
  orb: number
  line: number
  chev: number
  gap: number
  item: number
  right: number
}

type Sizes = Omit<Metrics, 'right'>

function sameSizes(a: Sizes, b: Sizes): boolean {
  return a.inner === b.inner && a.orb === b.orb && a.line === b.line && a.chev === b.chev && a.gap === b.gap && a.item === b.item
}

function plain(e: MouseEvent): boolean {
  return e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey
}

/** An item that goes to an address: a real link in the bar. */
function isLink(it: Item): boolean {
  return !!it.href && (it.kind === 'own' || it.kind === 'link')
}

/* A script can ask for a tab by name but not for an ordinary window: one asked
   for with `window.open` and a size comes without the browser's bars. A Shift
   click on a link is an ordinary window in Chrome, Edge and Firefox; Safari
   gives that click another meaning, and there the sized window has its bars. */
function openLink(href: string, inWindow: boolean): void {
  const url = new URL(href, location.href).href
  if (!inWindow) {
    window.open(url, '_blank', 'noopener')
    return
  }
  if (/^((?!chrome|chromium|android).)*safari/i.test(navigator.userAgent)) {
    window.open(url, '_blank', `noopener,width=${window.outerWidth},height=${window.outerHeight}`)
    return
  }
  const a = document.createElement('a')
  a.href = url
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.dispatchEvent(new MouseEvent('click', { bubbles: false, cancelable: true, view: window, shiftKey: true }))
  a.remove()
}

function px(v: string): number {
  const n = parseFloat(v)
  return isFinite(n) ? n : 0
}

export class Bar {
  readonly host: HTMLElement
  readonly sr: ShadowRoot
  readonly bar: HTMLElement
  readonly orb: HTMLAnchorElement
  readonly front: HTMLElement
  readonly line: HTMLElement
  readonly hidden: HTMLElement
  readonly chev: HTMLButtonElement
  readonly gap: HTMLElement
  readonly right: HTMLElement
  readonly menu: HTMLElement
  readonly live: HTMLElement
  readonly store = new Store()
  readonly lift: Lift
  readonly drag: Drag
  items = new Map<string, Item>()
  els = new Map<string, HTMLElement>()
  /* Front keys that do not fit: shown after the line, still in front. */
  spill: string[] = []
  mode: 'inline' | 'drop' = 'inline'
  dropOpen = false
  /* Held open while a button is being moved. */
  forceOpen = false
  /* First run: the order is provisional until the server copy has had its say. */
  seeding: boolean
  private sigs = new Map<string, string>()
  private synced = false
  private seedUntil: number
  private seedTimer = 0
  private h: Harvest | null = null
  private ro: ResizeObserver
  /* The bar's own sizes, the right zone's width for the keys it held, and
     the line's offset for the keys shown in front, as last read. Reading
     them on every pass forced a style and layout after each repaint of the
     copies (about 50 a run); none of them can change unless a size the
     observer watches changes or a class or stylesheet the tokens hang on
     does (restyle). */
  private sizes: Sizes | null = null
  private gapProbe: HTMLElement
  private rightW: { keys: string; w: number } | null = null
  private lineAt: { keys: string; v: number } | null = null
  private realignUntil = 0
  private realignRaf = 0
  private offs: (() => void)[] = []
  private aliases: Record<string, string> = {}
  /* Plugin buttons with no id: the key each element was shown under, and the
     key harvest gave each item (settleKeys). */
  private seenAs = new WeakMap<Element, { raw: string; key: string }>()
  private raws = new WeakMap<Item, string>()
  private learned = false
  private logoUrl: string | null = null
  private menuKey: string | null = null
  private menuReturn: HTMLElement | null = null
  private dead = false

  constructor(
    private bridge: Bridge,
    private hooks: BarHooks,
  ) {
    for (const d of bridge.items) for (const a of d.aliases || []) this.aliases[a] = d.href

    this.host = document.createElement('div')
    this.host.id = 'refract-topbar'
    for (const [p, v] of HOST_STYLE) this.host.style.setProperty(p, v, 'important')
    this.sr = this.host.attachShadow({ mode: 'open' })
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    this.sr.adoptedStyleSheets = [sheet]
    onWeighed((sig, s) => {
      for (const w of Array.from(this.sr.querySelectorAll<HTMLElement>('.ico[data-ink]'))) {
        if (w.dataset.ink !== sig) continue
        if (s < 1) w.style.setProperty('--ico-s', String(s))
        else w.style.removeProperty('--ico-s')
      }
    })

    const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: Node): HTMLElementTagNameMap[K] => {
      const e = document.createElement(tag)
      e.className = cls
      parent.appendChild(e)
      return e
    }
    this.bar = mk('nav', 'bar', this.sr)
    this.bar.setAttribute('aria-label', 'Main')
    this.orb = mk('a', 'orb', this.bar)
    this.orb.href = '/'
    this.orb.setAttribute('aria-label', 'Home')
    this.orb.title = 'Home'
    this.orb.draggable = false
    this.front = mk('div', 'zone front', this.bar)
    this.front.setAttribute('role', 'group')
    this.front.setAttribute('aria-label', 'In front of the line')
    this.line = mk('span', 'line', this.bar)
    this.line.setAttribute('aria-hidden', 'true')
    this.hidden = mk('div', 'zone hidden inline', this.bar)
    this.hidden.id = 'tb-hidden'
    this.hidden.setAttribute('role', 'group')
    this.hidden.setAttribute('aria-label', 'After the line')
    this.chev = mk('button', 'chev', this.bar)
    this.chev.type = 'button'
    this.chev.setAttribute('aria-controls', 'tb-hidden')
    this.chev.innerHTML = CHEV_SVG
    this.gap = mk('div', 'gap', this.bar)
    this.right = mk('div', 'zone right', this.bar)
    this.right.setAttribute('role', 'group')
    this.right.setAttribute('aria-label', 'Tools')
    this.menu = mk('div', 'menu', this.sr)
    this.menu.setAttribute('role', 'menu')
    this.menu.hidden = true
    this.live = mk('div', 'sr', this.sr)
    this.gapProbe = mk('span', 'gap-probe', this.sr)
    this.gapProbe.setAttribute('aria-hidden', 'true')
    this.live.setAttribute('aria-live', 'polite')

    this.lift = new Lift({
      copy: (key) => this.copyFor(key),
      changed: () => {
        this.paintDynamic()
        this.kickRealign()
      },
    })
    this.drag = new Drag(this)

    this.on(this.sr, 'click', (e) => this.onClick(e as MouseEvent))
    this.on(this.sr, 'pointerdown', (e) => this.onDown(e as PointerEvent))
    this.on(this.sr, 'contextmenu', (e) => this.onContext(e as MouseEvent))
    this.on(this.sr, 'keydown', (e) => this.onKey(e as KeyboardEvent))
    this.on(this.sr, 'keyup', (e) => this.onKeyUp(e as KeyboardEvent))
    this.on(this.sr, 'dragstart', (e) => e.preventDefault())
    this.on(document, 'pointerdown', (e) => this.onDocDown(e as PointerEvent), true)
    this.on(document, 'contextmenu', (e) => this.onDocContext(e as MouseEvent), true)
    /* Every input to the sizes the bar fits by has an observed box: the
       host takes the window and the page's scrollbar, the orb takes
       --nav-btn-size and the root font size (it is in rem, like the bar's
       padding and its own margin), the probe takes --tb-gap. The line and
       the chevron are fixed pixels. The callback runs after layout, so its
       reads cost nothing; the bar is laid out again here, before paint, only
       when a size has changed. Nothing the layout writes changes the size
       of an observed box, so it cannot start a resize loop. */
    this.ro = new ResizeObserver(() => {
      this.guard(() => {
        const was = this.sizes
        const now = this.measureBar()
        if (was && sameSizes(was, now)) return
        this.restyle()
        this.sizes = now
        if (!this.drag.busy) this.layout()
      })
    })
    this.ro.observe(this.host)
    this.ro.observe(this.orb)
    this.ro.observe(this.gapProbe)

    this.syncBody()
    this.store.load()
    this.seeding = !this.store.known
    this.seedUntil = Date.now() + 5000
    this.seedTimer = window.setTimeout(() => this.guard(() => this.endSeed()), 5050)
    bridge.onSynced(() => {
      this.synced = true
      this.guard(() => this.endSeed())
    })
  }

  private on(t: EventTarget, type: string, fn: (e: Event) => void, capture = false): void {
    const h = (e: Event) => this.guard(() => fn(e))
    t.addEventListener(type, h, capture)
    this.offs.push(() => t.removeEventListener(type, h, capture))
  }

  guard(fn: () => void): void {
    if (this.dead) return
    try {
      fn()
    } catch (e) {
      this.hooks.error(e)
    }
  }

  /* ── One pass ────────────────────────────────────────────────────── */

  update(h: Harvest): void {
    this.hooks.stats.renders++
    this.h = h
    this.settleKeys(h.items)
    const next = new Map<string, Item>()
    for (const it of h.items) next.set(it.key, it)
    this.items = next
    this.place()
    this.saveLearned()
    this.updatePins()
    this.paint()
    this.paintOrb()
    if (this.drag.busy) return
    this.layout()
  }

  /* Re-run the last pass (the store changed, not Stash's bar). */
  refresh(): void {
    if (this.h) this.update(this.h)
  }

  /* The setting changed underneath (the server copy landed, another tab). */
  reload(): void {
    this.restyle()
    if (this.drag.busy || this.drag.kb) return
    if (this.store.load()) {
      if (this.store.known) this.seeding = false
      this.refresh()
    }
  }

  presentKeys(): Set<string> {
    return new Set(this.items.keys())
  }

  /* Save a user change, push it to the server, lay out again. */
  commit(): void {
    this.seeding = false
    this.store.save(this.presentKeys())
    this.bridge.sync()
    this.refresh()
  }

  /* A plugin button with no id is known by its label and icon (harvest.ts),
     and a toggle that says what it will do next ("Hide watched", then "Show
     watched") changes both with every click. The same element keeps the key
     it was first shown under, so it keeps its place; the store remembers the
     new key as another name for the button, for the next visit. Two buttons
     never end up under one key: on a clash both keep harvest's. */
  private settleKeys(items: Item[]): void {
    const want: string[] = []
    const count = new Map<string, number>()
    for (const it of items) {
      let raw = this.raws.get(it)
      if (raw === undefined) {
        raw = it.key
        this.raws.set(it, raw)
      }
      let k = raw
      if (raw.startsWith('s:')) {
        const was = it.root ? this.seenAs.get(it.root) : undefined
        k = was ? was.key : this.store.resolve(raw)
      }
      want.push(k)
      count.set(k, (count.get(k) || 0) + 1)
    }
    items.forEach((it, i) => {
      const raw = this.raws.get(it) as string
      const k = (count.get(want[i]) as number) > 1 ? raw : want[i]
      it.key = k
      if (!raw.startsWith('s:') || !it.root) return
      if (k !== raw && this.store.learn(raw, k)) this.learned = true
      this.seenAs.set(it.root, { raw, key: k })
    })
  }

  /* A newly learnt key is kept at once (unless the first run or a move owns
     the setting; the next save carries it then). */
  private saveLearned(): void {
    if (!this.learned || this.seeding || this.drag.busy || this.drag.kb) return
    this.learned = false
    this.store.save(this.presentKeys())
    this.bridge.sync()
  }

  /* ── Where a key goes the first time it is seen ──────────────────── */

  private place(): void {
    if (this.seeding) {
      /* A move in progress owns the list; the seed waits for it. */
      if (!this.drag.kb && !this.drag.busy) this.seed()
      return
    }
    let added = false
    for (const it of this.items.values()) {
      if (this.store.has(it.key)) continue
      added = true
      if (RIGHT_DEFAULT.indexOf(it.key) !== -1) this.store.placeRight(it.key, RIGHT_DEFAULT)
      else if (it.kind === 'own') this.placeLibrary(it.key)
      /* A plugin button that turns up later waits behind the line. */ else this.store.append(it.key, 1)
    }
    /* New keys wait in memory until the next save; a plugin that makes a
       new button every moment must not grow even that for ever. */
    if (added) this.store.cap(this.presentKeys())
  }

  /* A library link Stash's Menu items setting turned on: next to its
     neighbours in the phone's order, in front. */
  private placeLibrary(key: string): void {
    const order = this.bridge.items.map((d) => 'k:' + d.href)
    const at = order.indexOf(key)
    const front = this.store.keysIn(0)
    for (const k of order.slice(at + 1)) {
      if (front.indexOf(k) !== -1) {
        this.store.insertBefore(key, k)
        return
      }
    }
    let last: string | null = null
    for (const k of front) if (order.indexOf(k) !== -1) last = k
    if (last) {
      const i = this.store.list.indexOf(last)
      this.store.list.splice(i + 1, 0, key)
    } else this.store.list.unshift(key)
  }

  /* First run: everything present starts in front, in the order Stash's bar
     shows it (which already carries the old drag order), with Stash's own
     tools on the right. */
  private seed(): void {
    const old = oldOrder(this.aliases)
    const its = this.inStashOrder((it) => it.x, old)
    const front: string[] = []
    const right: string[] = []
    for (const it of its) (RIGHT_DEFAULT.indexOf(it.key) !== -1 ? right : front).push(it.key)
    this.store.list = front.concat([LINE, RIGHT], right)
  }

  /* Every item in the order Stash's bar shows it, left to right. A library
     link it did not render goes first, in the phone's order (harvest.ts
     gives it a dom below every real one); anything else it does not lay
     out goes last, by the old drag order, then as Stash holds it. */
  private inStashOrder(x: (it: Item) => number, old: string[]): Item[] {
    const rank = (it: Item): number => {
      const v = x(it)
      if (isFinite(v)) return v
      if (it.kind === 'own') return -1e6 + it.dom
      const o = old.indexOf(it.key)
      return o !== -1 ? 1e6 + o : 2e6 + it.dom
    }
    return Array.from(this.items.values()).sort((a, b) => rank(a) - rank(b) || a.dom - b.dom)
  }

  /* Reset to default: what the first run gives with no old drag order.
     Everything in front in the order Stash's bar shows it (Markers before
     Galleries: the phone's list has its own order), Stash's tools on the
     right, nothing behind the line, closed, and every plugin back to
     Refract's copy. The positions are measured again: the last pass saw
     the old drag order's rules (just emptied) and the plugins shown with
     their own button (just put back). */
  resetLayout(): void {
    forgetOldOrder()
    this.lift.release()
    const at = (it: Item): number => {
      const r = it.root && it.root.isConnected ? it.root.getBoundingClientRect() : null
      return r && r.width > 0 ? r.left : Number.POSITIVE_INFINITY
    }
    const front = this.inStashOrder(at, [])
      .map((it) => it.key)
      .filter((k) => RIGHT_DEFAULT.indexOf(k) === -1)
    const right = RIGHT_DEFAULT.filter((k) => this.items.has(k))
    this.store.list = front.concat([LINE, RIGHT], right)
    this.store.open = false
    this.store.own.clear()
    this.dropOpen = false
    this.commit()
  }

  private endSeed(): void {
    if (!this.seeding || !this.synced || Date.now() < this.seedUntil) return
    this.store.load()
    if (!this.store.known) {
      this.seed()
      this.store.save(this.presentKeys())
      this.bridge.sync()
    }
    this.seeding = false
    this.refresh()
  }

  private updatePins(): void {
    const next = new Map<string, HTMLElement>()
    for (const k of this.store.own) {
      const it = this.items.get(k)
      if (it && it.root instanceof HTMLElement && !isStashOwn(it.key, it.kind)) next.set(k, it.root)
    }
    this.lift.setPins(next)
  }

  /* ── Copies ─────────────────────────────────────────────────────── */

  private paint(): void {
    for (const [key, el] of this.els) {
      if (!this.items.has(key)) {
        el.remove()
        this.els.delete(key)
        this.sigs.delete(key)
      }
    }
    for (const it of this.items.values()) {
      const tag = isLink(it) ? 'A' : 'BUTTON'
      let el = this.els.get(it.key)
      if (el && el.tagName !== tag) {
        el.remove()
        el = undefined
      }
      if (!el) {
        el = document.createElement(tag === 'A' ? 'a' : 'button')
        if (el instanceof HTMLButtonElement) el.type = 'button'
        el.draggable = false
        el.dataset.key = it.key
        this.els.set(it.key, el)
        this.sigs.delete(it.key)
      }
      if (this.sigs.get(it.key) !== it.sig) {
        this.fill(el, it)
        this.sigs.set(it.key, it.sig)
      }
    }
    this.paintDynamic()
  }

  private fill(el: HTMLElement, it: Item): void {
    /* A plugin's icon is drawn at its optical weight (icons.ts weightOf). */
    const kids: Node[] = [iconNode(it.icon, !isStashOwn(it.key, it.kind))]
    if (it.kind === 'mvw') {
      const c = document.createElement('span')
      c.className = 'mvw-count'
      c.setAttribute('aria-hidden', 'true')
      c.textContent = it.badge
      kids.push(c)
    } else if (it.badge) {
      const b = document.createElement('span')
      b.className = 'badge'
      b.setAttribute('aria-hidden', 'true')
      b.textContent = it.badge
      kids.push(b)
    }
    el.replaceChildren(...kids)
    let cls = 'it'
    if (it.kind === 'mvw') cls += ' mvw' + (it.cls ? ' ' + it.cls : '')
    if (it.active) cls += ' active'
    if (it.accent) cls += ' accent'
    if (it.color) cls += ' tinted'
    el.className = cls
    const label = it.badge && it.kind !== 'mvw' ? `${it.label} (${it.badge})` : it.label
    el.setAttribute('aria-label', label)
    el.title = label
    if (el instanceof HTMLAnchorElement && it.href) el.href = it.href
    if (it.color) el.style.setProperty('--tb-tint', it.color)
    else el.style.removeProperty('--tb-tint')
    if (it.active && el instanceof HTMLAnchorElement) el.setAttribute('aria-current', 'page')
    else el.removeAttribute('aria-current')
    if (it.pressed) el.setAttribute('aria-pressed', 'true')
    else el.removeAttribute('aria-pressed')
    if (it.disabled) el.setAttribute('aria-disabled', 'true')
    else el.removeAttribute('aria-disabled')
  }

  /* Classes that follow the bar's state, not the plugin's. */
  paintDynamic(): void {
    for (const [key, el] of this.els) {
      const pin = this.lift.pins.get(key)
      el.classList.toggle('own', !!pin)
      if (pin) el.style.setProperty('--ow', Math.max(pin.offsetWidth, 1) + 'px')
      else el.style.removeProperty('--ow')
      el.classList.toggle('lifted', this.lift.isLifted(key))
      el.classList.toggle('picked', !!this.drag.kb && this.drag.kb.key === key)
    }
  }

  private paintOrb(): void {
    let url = ''
    try {
      url = this.bridge.logo() || ''
    } catch {
      url = ''
    }
    if (url === this.logoUrl) return
    this.logoUrl = url
    this.orb.replaceChildren()
    if (!url) return
    const s = document.createElement('span')
    s.className = 'logo'
    const v = 'url("' + url.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '")'
    s.style.setProperty('-webkit-mask-image', v)
    s.style.setProperty('mask-image', v)
    this.orb.appendChild(s)
  }

  /* Body classes the bar follows: lite mode, and the settings cog that
     turns while a job runs (02_navbar.css, refract-tasks-running). */
  syncBody(): void {
    const c = document.body.classList
    this.host.classList.toggle('lite', c.contains('refract-lite'))
    this.host.classList.toggle('tasks', c.contains('refract-tasks-running'))
  }

  copyFor(key: string): HTMLElement | null {
    const el = this.els.get(key)
    if (!el || !el.isConnected) return null
    if (this.hidden.contains(el) && !this.isOpen()) return null
    return el
  }

  isOpen(): boolean {
    return this.forceOpen || (this.mode === 'inline' ? this.store.open : this.dropOpen)
  }

  /* ── Layout ─────────────────────────────────────────────────────── */

  private measureBar(): Sizes {
    const bcs = getComputedStyle(this.bar)
    const ocs = getComputedStyle(this.orb)
    const lcs = getComputedStyle(this.line)
    const gap = px(getComputedStyle(this.front).columnGap)
    return {
      inner: this.bar.clientWidth - px(bcs.paddingLeft) - px(bcs.paddingRight),
      orb: this.orb.offsetWidth + px(ocs.marginLeft) + px(ocs.marginRight),
      line: this.line.offsetWidth + px(lcs.marginLeft) + px(lcs.marginRight),
      chev: this.chev.offsetWidth,
      gap,
      item: this.orb.offsetWidth,
    }
  }

  /* The key a width read is kept under: the keys in the zone, in order. A
     plugin shown with its own button is as wide as that button is now, so a
     zone holding one is read every time ("" is never kept). */
  private zoneKey(keys: string[]): string {
    return keys.some((k) => this.lift.pins.has(k)) ? '' : 'z:' + keys.join('\n')
  }

  private measure(rk: string[]): Metrics {
    if (!this.sizes) this.sizes = this.measureBar()
    const keys = this.zoneKey(rk)
    if (!keys || !this.rightW || this.rightW.keys !== keys) this.rightW = { keys, w: this.right.offsetWidth }
    return { ...this.sizes, right: this.rightW.w }
  }

  /* Read every size again at the next layout. */
  restyle(): void {
    this.sizes = null
    this.rightW = null
    this.lineAt = null
  }

  private slot(key: string, item: number): number {
    const pin = this.lift.pins.get(key)
    return pin ? Math.max(pin.offsetWidth, 1) : item
  }

  private reconcile(zone: HTMLElement, nodes: HTMLElement[]): void {
    const active = this.sr.activeElement as HTMLElement | null
    let refocus = false
    let cur = zone.firstElementChild
    for (const n of nodes) {
      if (n === cur) {
        cur = cur.nextElementSibling
        continue
      }
      if (active && n.contains(active)) refocus = true
      zone.insertBefore(n, cur)
    }
    while (cur) {
      const nx = cur.nextElementSibling
      cur.remove()
      cur = nx
    }
    if (refocus && active && active.isConnected) active.focus({ preventScroll: true })
  }

  layout(): void {
    this.hooks.stats.layouts++
    const has = (k: string) => this.items.has(k) && this.els.has(k)
    const fk = this.store.keysIn(0).filter(has)
    const hk = this.store.keysIn(1).filter(has)
    const rk = this.store.keysIn(2).filter(has)
    const el = (k: string) => this.els.get(k) as HTMLElement

    this.reconcile(this.right, rk.map(el))
    const m = this.measure(rk)
    const avail = m.inner - m.orb - m.line - m.chev - MIN_GAP - m.right

    let used = 0
    let n = 0
    for (; n < fk.length; n++) {
      const w = this.slot(fk[n], m.item) + (n ? m.gap : 0)
      if (used + w > avail) break
      used += w
    }
    const shown = fk.slice(0, n)
    this.spill = fk.slice(n)
    const tucked = this.spill.concat(hk)

    this.reconcile(this.front, shown.map(el))
    this.reconcile(this.hidden, tucked.map(el))

    let hw = 0
    tucked.forEach((k, i) => {
      hw += this.slot(k, m.item) + (i ? m.gap : 0)
    })
    this.mode = !tucked.length || used + hw + 4 <= avail ? 'inline' : 'drop'
    this.hidden.style.setProperty('--hw', Math.ceil(hw) + 'px')
    const keys = this.zoneKey(shown)
    if (!keys || !this.lineAt || this.lineAt.keys !== keys) this.lineAt = { keys, v: this.line.offsetLeft }
    this.hidden.style.setProperty('--dl', Math.max(0, this.lineAt.v - 8) + 'px')
    this.applyOpen(tucked.length)
    this.lift.realign()
    this.kickRealign()
  }

  /* The open state onto the hidden group and the chevron. */
  applyOpen(count = this.hidden.querySelectorAll(':scope > .it').length): void {
    const open = this.isOpen()
    const z = this.hidden
    z.classList.toggle('inline', this.mode === 'inline')
    z.classList.toggle('drop', this.mode === 'drop')
    z.classList.toggle('open', open)
    z.inert = !open
    const a = this.sr.activeElement
    if (!open && a && z.contains(a)) this.chev.focus({ preventScroll: true })
    this.chev.setAttribute('aria-expanded', String(open))
    this.chev.classList.toggle('empty', count === 0)
    const label = open
      ? 'Tuck away the buttons after the line'
      : count === 0
        ? 'Nothing is hidden after the line'
        : `Show ${count} hidden button${count === 1 ? '' : 's'}`
    this.chev.setAttribute('aria-label', label)
    this.chev.title = label
  }

  /* A lifted menu and pinned buttons follow their copies through the
     open/close slide. */
  kickRealign(): void {
    if (!this.lift.root && !this.lift.pins.size) return
    this.realignUntil = performance.now() + 360
    if (this.realignRaf) return
    const tick = () => {
      this.realignRaf = 0
      this.guard(() => this.lift.realign())
      if (performance.now() < this.realignUntil) this.realignRaf = requestAnimationFrame(tick)
    }
    this.realignRaf = requestAnimationFrame(tick)
  }

  /* ── Moving things, with FLIP ───────────────────────────────────── */

  snapshot(): Map<HTMLElement, DOMRect> {
    const m = new Map<HTMLElement, DOMRect>()
    for (const e of Array.from(this.sr.querySelectorAll<HTMLElement>('.zone > .it, .zone > .ph, .line, .chev'))) {
      m.set(e, e.getBoundingClientRect())
    }
    return m
  }

  flip(first: Map<HTMLElement, DOMRect>, dur: number): void {
    if (reducedMotion()) return
    const live: HTMLElement[] = []
    for (const e of first.keys()) {
      if (!e.isConnected || e.style.display === 'none') continue
      e.style.transition = 'none'
      e.style.transform = ''
      live.push(e)
    }
    const moved: HTMLElement[] = []
    for (const e of live) {
      const a = first.get(e) as DOMRect
      const b = e.getBoundingClientRect()
      const dx = a.left - b.left
      const dy = a.top - b.top
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
        e.style.transition = ''
        continue
      }
      e.style.transform = `translate(${dx}px, ${dy}px)`
      moved.push(e)
    }
    if (!moved.length) return
    void this.bar.offsetWidth
    for (const e of moved) {
      e.style.transition = `transform ${dur}s ${EASE}`
      e.style.transform = ''
    }
    window.setTimeout(() => {
      for (const e of moved) if (!e.style.transform) e.style.transition = ''
    }, dur * 1000 + 60)
  }

  announce(msg: string): void {
    this.live.textContent = msg
  }

  where(key: string): string {
    const z = this.store.zoneOf(key)
    const seq = (zz: 0 | 1 | 2) => this.store.keysIn(zz).filter((k) => this.items.has(k))
    if (z === 0) {
      const s = seq(0)
      return `in front of the line, ${s.indexOf(key) + 1} of ${s.length}`
    }
    if (z === 1) {
      const s = seq(1)
      return `behind the line, ${s.indexOf(key) + 1} of ${s.length}`
    }
    const s = seq(2)
    return `on the right, ${s.indexOf(key) + 1} of ${s.length}`
  }

  label(key: string): string {
    const it = this.items.get(key)
    return it ? it.label : 'Button'
  }

  /* ── Events ─────────────────────────────────────────────────────── */

  private go(href: string): void {
    this.dropOpen = false
    let u: URL
    try {
      u = new URL(href, location.href)
    } catch {
      return
    }
    if (u.origin === location.origin) this.bridge.navigate(u.pathname + u.search + u.hash)
    else location.assign(u.href)
  }

  private onClick(e: MouseEvent): void {
    if (this.drag.swallow(e)) return
    const t = e.target as Element
    const mb = t.closest('.menu button') as HTMLElement | null
    if (mb) {
      this.menuAct(mb.dataset.act || '')
      return
    }
    if (t.closest('.chev')) {
      this.toggle()
      return
    }
    if (t.closest('.orb')) {
      if (plain(e)) {
        e.preventDefault()
        this.go('/')
      }
      return
    }
    const el = t.closest('.it') as HTMLElement | null
    if (!el || el.classList.contains('ghost')) return
    const it = this.items.get(el.dataset.key || '')
    if (!it) {
      e.preventDefault()
      return
    }
    /* Ctrl, Cmd, Shift or a middle click on a link: the browser's own tab. */
    if (el instanceof HTMLAnchorElement && !plain(e)) return
    e.preventDefault()
    if (it.disabled) return
    if (it.kind === 'own' && it.href) {
      this.go(it.href)
      return
    }
    /* The click goes on to the real button; this one stops here. A plugin
       that closes its menu on any click outside it would otherwise see this
       one arrive from outside just after the menu opened, and close it. */
    e.stopPropagation()
    if (this.lift.activate(it.key, it.root, it.target, el, e)) return
    if (it.href) this.go(it.href)
  }

  private onDown(e: PointerEvent): void {
    const t = e.target as Element
    const el = t.closest('.zone > .it') as HTMLElement | null
    if (el && !el.classList.contains('own')) this.drag.down(e, el)
  }

  private onContext(e: MouseEvent): void {
    const el = (e.target as Element).closest('.zone > .it') as HTMLElement | null
    if (!el) return
    e.preventDefault()
    /* Already open for it: a long press opened it (drag.ts), and Android
       follows with its own contextmenu. */
    if (this.menuOpenFor(el.dataset.key || '')) return
    const r = el.getBoundingClientRect()
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    this.openMenu(el.dataset.key || '', inside ? e.clientX : r.left, inside ? e.clientY : r.bottom + 6, el)
  }

  /* Right-click on a plugin's own button (shown instead of the copy). */
  private onDocContext(e: MouseEvent): void {
    const t = e.target
    if (!(t instanceof Node)) return
    for (const [key, r] of this.lift.pins) {
      if (r.contains(t)) {
        e.preventDefault()
        this.openMenu(key, e.clientX, e.clientY, null)
        return
      }
    }
  }

  private onDocDown(e: PointerEvent): void {
    const path = e.composedPath()
    if (!this.menu.hidden && path.indexOf(this.menu) === -1) this.closeMenu(false)
    if (this.drag.kb && path.indexOf(this.host) === -1) this.drag.put(false)
    if (this.mode === 'drop' && this.dropOpen && !this.forceOpen && path.indexOf(this.host) === -1) {
      if (this.lift.lifted) return
      for (const r of this.lift.pins.values()) if (path.indexOf(r) !== -1) return
      this.dropOpen = false
      this.applyOpen()
      this.kickRealign()
    }
  }

  private focusables(): HTMLElement[] {
    const all = Array.from(this.sr.querySelectorAll<HTMLElement>('.orb, .zone > .it, .chev'))
    return all.filter((e) => !e.closest('[inert]') && e.style.display !== 'none' && !e.classList.contains('own'))
  }

  private onKey(e: KeyboardEvent): void {
    const t = e.target as Element
    if (this.menu.contains(t)) {
      this.menuKey_(e)
      return
    }
    const el = t.closest('.zone > .it') as HTMLElement | null
    if (el && ((e.key === 'F10' && e.shiftKey) || e.key === 'ContextMenu')) {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      this.openMenu(el.dataset.key || '', r.left, r.bottom + 6, el)
      return
    }
    if (el && this.drag.key(e, el)) {
      e.preventDefault()
      e.stopPropagation()
      return
    }
    if (e.key === 'Escape' && this.mode === 'drop' && this.dropOpen) {
      this.dropOpen = false
      this.applyOpen()
      this.chev.focus()
      return
    }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const f = this.focusables()
      const i = f.indexOf(t as HTMLElement)
      if (i === -1) return
      const n = f[i + (e.key === 'ArrowLeft' ? -1 : 1)]
      if (n) {
        e.preventDefault()
        n.focus()
      }
    }
  }

  /* Space activates a button on key-up; on a copy it picks the button up. */
  private onKeyUp(e: KeyboardEvent): void {
    if (e.key === ' ' && (e.target as Element).closest('.zone > .it')) e.preventDefault()
  }

  toggle(): void {
    if (this.forceOpen) return
    if (this.mode === 'drop') {
      this.dropOpen = !this.dropOpen
    } else {
      this.store.open = !this.store.open
      this.commit()
      return
    }
    this.applyOpen()
    this.kickRealign()
  }

  /* ── The right-click menu ───────────────────────────────────────── */

  openMenu(key: string, x: number, y: number, from: HTMLElement | null): void {
    const it = this.items.get(key)
    if (!it) return
    this.lift.drop()
    const z = this.store.zoneOf(key)
    const acts: [string, string][] = []
    /* This menu stands where the browser's own would, so a link keeps what
       that one offers. */
    const opens: [string, string][] = isLink(it) ? [['tab', 'Open in new tab'], ['window', 'Open in new window']] : []
    if (z === 1) acts.push(['front', 'Keep in front'])
    else acts.push(['hide', 'Hide behind the line'])
    if (!isStashOwn(it.key, it.kind)) {
      acts.push(this.store.own.has(key) ? ['copy', "Show Refract's copy"] : ['own', "Show the plugin's own button"])
    }
    const title = document.createElement('div')
    title.className = 'menu-title'
    title.textContent = it.label
    acts.push(['reset', 'Reset the bar to default'])
    const button = ([act, text]: [string, string]) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.setAttribute('role', 'menuitem')
      b.dataset.act = act
      b.textContent = text
      return b
    }
    const line = () => {
      const sep = document.createElement('div')
      sep.className = 'menu-sep'
      sep.setAttribute('role', 'separator')
      return sep
    }
    const btns = acts.map(button)
    const links = opens.length ? [...opens.map(button), line()] : []
    this.menu.replaceChildren(title, ...links, ...btns.slice(0, -1), line(), btns[btns.length - 1])
    this.menu.setAttribute('aria-label', it.label)
    this.menuKey = key
    this.menuReturn = from
    this.menu.hidden = false
    const w = this.menu.offsetWidth
    const h = this.menu.offsetHeight
    this.menu.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px'
    this.menu.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + 'px'
    btns[0].focus()
  }

  menuOpenFor(key: string): boolean {
    return !this.menu.hidden && this.menuKey === key
  }

  closeMenu(refocus: boolean): void {
    if (this.menu.hidden) return
    this.menu.hidden = true
    this.menuKey = null
    const r = this.menuReturn
    this.menuReturn = null
    if (refocus && r && r.isConnected) r.focus()
  }

  private menuKey_(e: KeyboardEvent): void {
    const btns = Array.from(this.menu.querySelectorAll<HTMLElement>('button'))
    const i = btns.indexOf(e.target as HTMLElement)
    if (e.key === 'Escape') {
      e.preventDefault()
      this.closeMenu(true)
    } else if (e.key === 'Tab') {
      this.closeMenu(true)
      e.preventDefault()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const n = btns[(i + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length]
      if (n) n.focus()
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      const n = e.key === 'Home' ? btns[0] : btns[btns.length - 1]
      if (n) n.focus()
    }
  }

  private menuAct(act: string): void {
    const key = this.menuKey
    this.closeMenu(true)
    if (!key) return
    const name = this.label(key)
    if (act === 'tab' || act === 'window') {
      const it = this.items.get(key)
      if (it && it.href) openLink(it.href, act === 'window')
      return
    }
    if (act === 'hide') {
      const first = this.store.keysIn(1)[0]
      this.store.insertBefore(key, first !== undefined ? first : RIGHT)
      this.commit()
      this.announce(`${name} is hidden behind the line.`)
    } else if (act === 'front') {
      this.store.append(key, 0)
      this.commit()
      this.announce(`${name} is in front of the line.`)
    } else if (act === 'own') {
      this.store.own.add(key)
      this.commit()
      this.announce(`${name} shows its own button.`)
    } else if (act === 'copy') {
      this.store.own.delete(key)
      this.commit()
      this.announce(`${name} shows Refract's copy.`)
    } else if (act === 'reset') {
      this.resetLayout()
      this.announce('The bar is back to its default layout.')
    }
    const el = this.els.get(key)
    if (el && el.isConnected && !el.closest('[inert]')) el.focus()
  }

  /* A route change: the drop-down closes, the active link moves. */
  route(): void {
    this.closeMenu(false)
    if (this.dropOpen) {
      this.dropOpen = false
      this.applyOpen()
    }
  }

  destroy(): void {
    this.dead = true
    try {
      this.drag.abort()
    } catch {
      /* already gone */
    }
    this.lift.release()
    this.ro.disconnect()
    for (const off of this.offs) off()
    this.offs = []
    clearTimeout(this.seedTimer)
    if (this.realignRaf) cancelAnimationFrame(this.realignRaf)
    this.host.remove()
  }
}
