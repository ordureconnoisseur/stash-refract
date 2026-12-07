/* Moving buttons: plain drag on either side of the bar, no edit mode, and
   the same from the keyboard. Dragging a button across the line hides it;
   dragging it back shows it. The feel is the old bar's (refract.js
   setupNavbarReorder): a 5 px threshold, a tilted ghost under the pointer,
   a caret where it will land, and the others sliding aside with FLIP. */

import type { Bar } from './bar'
import { LINE, RIGHT } from './store'

export const EASE = 'cubic-bezier(.25,.46,.45,.94)'
const THRESHOLD_SQ = 25
/* A finger held still this long opens the right-click menu: iPad Safari
   sends no contextmenu on a long press. */
const LONG_PRESS_MS = 500

export function reducedMotion(): boolean {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/* Where an element sits in the layout, ignoring any FLIP transform. */
function lx(el: HTMLElement): number {
  const p = el.offsetParent as HTMLElement | null
  if (!p) return el.getBoundingClientRect().left
  return p.getBoundingClientRect().left + p.clientLeft + el.offsetLeft
}
function ly(el: HTMLElement): number {
  const p = el.offsetParent as HTMLElement | null
  if (!p) return el.getBoundingClientRect().top
  return p.getBoundingClientRect().top + p.clientTop + el.offsetTop
}
function cx(el: HTMLElement): number {
  return lx(el) + el.offsetWidth / 2
}

interface Press {
  id: number
  x: number
  y: number
  el: HTMLElement
  key: string
  /* The press became a long press and opened the menu. */
  long?: boolean
}

export class Drag {
  /* A pointer drag is under way (past the threshold). */
  busy = false
  /* A button picked up from the keyboard. */
  kb: { key: string; list: string[] } | null = null
  private p: Press | null = null
  private ghost: HTMLElement | null = null
  private ph: HTMLElement | null = null
  /* Where it would land: before this key or marker; null is the very end. */
  private before: string | null | undefined = undefined
  private gx = 0
  private gy = 0
  private gw = 0
  private gh = 0
  private swallowUntil = 0
  private longTimer = 0

  constructor(private b: Bar) {}

  /* ── Pointer ────────────────────────────────────────────────────── */

  down(e: PointerEvent, el: HTMLElement): void {
    if (e.button !== 0 || !e.isPrimary || this.busy || this.p) return
    const key = el.dataset.key
    if (!key) return
    if (this.kb) this.put(false)
    const p: Press = { id: e.pointerId, x: e.clientX, y: e.clientY, el, key }
    this.p = p
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      this.longTimer = window.setTimeout(() => this.b.guard(() => this.longPress(p)), LONG_PRESS_MS)
    }
    window.addEventListener('pointermove', this.onMove, true)
    window.addEventListener('pointerup', this.onUp, true)
    window.addEventListener('pointercancel', this.onCancel, true)
    window.addEventListener('keydown', this.onEsc, true)
  }

  private longPress(p: Press): void {
    this.longTimer = 0
    if (this.p !== p || this.busy || !p.el.isConnected) return
    p.long = true
    if (this.b.menuOpenFor(p.key)) return
    const r = p.el.getBoundingClientRect()
    this.b.openMenu(p.key, r.left, r.bottom + 6, p.el)
  }

  private unlisten(): void {
    if (this.longTimer) clearTimeout(this.longTimer)
    this.longTimer = 0
    window.removeEventListener('pointermove', this.onMove, true)
    window.removeEventListener('pointerup', this.onUp, true)
    window.removeEventListener('pointercancel', this.onCancel, true)
    window.removeEventListener('keydown', this.onEsc, true)
  }

  private onMove = (e: PointerEvent): void => {
    this.b.guard(() => {
      const p = this.p
      if (!p || e.pointerId !== p.id) return
      if (!this.busy) {
        if (p.long) return
        const dx = e.clientX - p.x
        const dy = e.clientY - p.y
        if (dx * dx + dy * dy < THRESHOLD_SQ) return
        if (this.longTimer) clearTimeout(this.longTimer)
        this.longTimer = 0
        this.begin()
      }
      e.preventDefault()
      this.moveGhost(e.clientX, e.clientY)
      this.track(e.clientX, e.clientY)
    })
  }

  private onUp = (e: PointerEvent): void => {
    const p = this.p
    if (!p || e.pointerId !== p.id) return
    this.unlisten()
    if (!this.busy) {
      this.p = null
      /* The finger that opened the menu lifts: not a click on the button. */
      if (p.long) this.swallowNext()
      return
    }
    e.preventDefault()
    this.swallowNext()
    this.b.guard(() => this.finish(true))
  }

  /* The browser follows this pointerup with a click: that one click, and
     only it, is not a click on whatever is under the pointer now. It comes
     in the same task, so a short window is plenty and a real click right
     after the drop still works. */
  private swallowNext(): void {
    this.swallowUntil = performance.now() + 100
    window.addEventListener('click', this.swallowClick, true)
    window.setTimeout(() => {
      this.swallowUntil = 0
      window.removeEventListener('click', this.swallowClick, true)
    }, 100)
  }

  private onCancel = (e: PointerEvent): void => {
    const p = this.p
    if (!p || e.pointerId !== p.id) return
    this.unlisten()
    if (this.busy) this.b.guard(() => this.finish(false))
    else this.p = null
  }

  private onEsc = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !this.p) return
    e.preventDefault()
    e.stopPropagation()
    this.unlisten()
    if (this.busy) this.b.guard(() => this.finish(false))
    else this.p = null
  }

  private swallowClick = (e: MouseEvent): void => {
    if (performance.now() < this.swallowUntil) {
      this.swallowUntil = 0
      e.preventDefault()
      e.stopPropagation()
    }
  }

  /* The click that ends a drag is not a click on the button. */
  swallow(e: MouseEvent): boolean {
    if (performance.now() < this.swallowUntil || this.busy) {
      this.swallowUntil = 0
      e.preventDefault()
      e.stopPropagation()
      return true
    }
    return false
  }

  private begin(): void {
    const p = this.p as Press
    const b = this.b
    const el = p.el
    b.closeMenu(false)
    b.lift.drop()
    const r = el.getBoundingClientRect()
    this.gw = el.offsetWidth
    this.gh = el.offsetHeight
    this.gx = p.x - (r.left + r.width / 2 - this.gw / 2)
    this.gy = p.y - (r.top + r.height / 2 - this.gh / 2)
    this.busy = true
    b.forceOpen = true
    b.bar.classList.add('moving')
    b.layout()

    const g = el.cloneNode(true) as HTMLElement
    g.classList.remove('lifted', 'picked', 'own', 'active')
    g.classList.add('ghost')
    g.removeAttribute('href')
    g.removeAttribute('title')
    g.setAttribute('aria-hidden', 'true')
    g.style.width = this.gw + 'px'
    g.style.height = this.gh + 'px'
    b.sr.appendChild(g)
    this.ghost = g

    const ph = document.createElement('span')
    ph.className = 'ph'
    ph.setAttribute('aria-hidden', 'true')
    ph.style.setProperty('--pw', this.gw + 'px')
    ;(el.parentNode as Node).insertBefore(ph, el)
    el.style.display = 'none'
    this.ph = ph
    this.before = undefined
    b.announce(`Moving ${b.label(p.key)}.`)
  }

  private moveGhost(x: number, y: number): void {
    const g = this.ghost
    if (!g) return
    g.style.transform = `translate(${x - this.gx}px, ${y - this.gy}px) translate(-4px, 9px) rotate(-5deg)`
  }

  private items(zone: HTMLElement): HTMLElement[] {
    return Array.from(zone.children).filter(
      (c) => c.classList.contains('it') && (c as HTMLElement).style.display !== 'none',
    ) as HTMLElement[]
  }

  /* The pointer's x against the centres of everything on the bar, in
     order: [front] line [after the line] chevron spacer [right]. */
  private target(x: number, y: number): string | null {
    const b = this.b
    const key = (this.p as Press).key
    const drop = b.mode === 'drop'
    const barRect = b.bar.getBoundingClientRect()
    if (drop && y > barRect.bottom + 2) {
      const els = this.items(b.hidden)
      if (!els.length) return RIGHT
      /* The drop-down can wrap: work in the row under the pointer. */
      const rows = new Map<number, HTMLElement[]>()
      for (const e of els) {
        const t = Math.round(ly(e))
        const row = rows.get(t)
        if (row) row.push(e)
        else rows.set(t, [e])
      }
      let best: HTMLElement[] = els
      let bestD = Infinity
      for (const [t, row] of rows) {
        const d = y < t ? t - y : y > t + row[0].offsetHeight ? y - t - row[0].offsetHeight : 0
        if (d < bestD) {
          bestD = d
          best = row
        }
      }
      for (const e of best) if (x < cx(e)) return e.dataset.key as string
      const next = els[els.indexOf(best[best.length - 1]) + 1]
      return next ? (next.dataset.key as string) : RIGHT
    }
    const anchors: [number, string | null][] = []
    for (const e of this.items(b.front)) anchors.push([cx(e), e.dataset.key as string])
    const firstSpill = b.spill.find((k) => k !== key)
    anchors.push([cx(b.line), firstSpill !== undefined ? firstSpill : LINE])
    if (!drop) for (const e of this.items(b.hidden)) anchors.push([cx(e), e.dataset.key as string])
    anchors.push([cx(b.chev), RIGHT])
    anchors.push([cx(b.gap), RIGHT])
    for (const e of this.items(b.right)) anchors.push([cx(e), e.dataset.key as string])
    for (const [ax, before] of anchors) if (x < ax) return before
    return null
  }

  private track(x: number, y: number): void {
    const before = this.target(x, y)
    if (before === this.before) return
    this.before = before
    const b = this.b
    const ph = this.ph as HTMLElement
    const first = b.snapshot()
    if (before === null) b.right.appendChild(ph)
    else if (before === RIGHT) b.hidden.appendChild(ph)
    else if (before === LINE) b.front.appendChild(ph)
    else {
      const t = b.els.get(before)
      if (t && t.parentNode) t.parentNode.insertBefore(ph, t)
      else b.front.appendChild(ph)
    }
    this.fitHidden()
    b.flip(first, 0.18)
  }

  /* The group after the line grows or shrinks with the caret in it. */
  private fitHidden(): void {
    const z = this.b.hidden
    const kids = Array.from(z.children).filter((c) => (c as HTMLElement).style.display !== 'none') as HTMLElement[]
    const gap = parseFloat(getComputedStyle(z).columnGap) || 0
    let w = 0
    kids.forEach((k, i) => {
      w += k.offsetWidth + (i ? gap : 0)
    })
    z.style.setProperty('--hw', Math.ceil(w) + 'px')
  }

  private finish(keep: boolean): void {
    const p = this.p as Press
    const b = this.b
    const el = p.el
    const ghost = this.ghost
    const first = b.snapshot()
    if (this.ph) this.ph.remove()
    this.ph = null
    el.style.display = ''
    el.style.visibility = 'hidden'
    const before = this.before
    this.busy = false
    this.p = null
    this.ghost = null
    this.before = undefined
    b.forceOpen = false
    b.bar.classList.remove('moving')
    const was = b.store.list.join('\n')
    if (keep && before !== undefined) b.store.insertBefore(p.key, before)
    if (b.store.list.join('\n') !== was) b.commit()
    else b.refresh()
    b.flip(first, 0.22)
    const shown = el.isConnected && !el.closest('.zone.hidden:not(.open)')
    const to = (shown ? el : b.chev).getBoundingClientRect()
    const done = () => {
      if (ghost) ghost.remove()
      el.style.visibility = ''
    }
    if (ghost && !reducedMotion()) {
      ghost.style.transition = `transform .22s ${EASE}, opacity .22s ease`
      ghost.style.transform = `translate(${to.left + (to.width - this.gw) / 2}px, ${to.top + (to.height - this.gh) / 2}px)`
      if (!shown) ghost.style.opacity = '0'
      window.setTimeout(done, 240)
    } else done()
    if (keep && before !== undefined) b.announce(`${b.label(p.key)} moved, ${b.where(p.key)}.`)
    else b.announce('Move cancelled.')
  }

  abort(): void {
    this.unlisten()
    if (this.busy) this.finish(false)
    this.p = null
    if (this.kb) this.kbCancel()
  }

  /* ── Keyboard ───────────────────────────────────────────────────── */

  /* True when the key was the drag's. */
  key(e: KeyboardEvent, el: HTMLElement): boolean {
    const key = el.dataset.key
    if (!key) return false
    if (!this.kb) {
      if (e.key === ' ' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.repeat) {
        this.pick(key)
        return true
      }
      return false
    }
    if (this.kb.key !== key) return false
    switch (e.key) {
      case ' ':
      case 'Enter':
        if (!e.repeat) this.put(true)
        return true
      case 'Escape':
        this.kbCancel()
        return true
      case 'ArrowLeft':
      case 'ArrowUp':
        this.step(-1)
        return true
      case 'ArrowRight':
      case 'ArrowDown':
        this.step(1)
        return true
      case 'Tab':
        this.put(false)
        return false
    }
    return false
  }

  private pick(key: string): void {
    const b = this.b
    b.closeMenu(false)
    b.lift.drop()
    this.kb = { key, list: b.store.list.slice() }
    b.forceOpen = true
    b.bar.classList.add('moving')
    b.layout()
    b.paintDynamic()
    this.refocus(key)
    b.announce(`${b.label(key)} picked up, ${b.where(key)}. The arrow keys move it, Space puts it down, Escape cancels.`)
  }

  private refocus(key: string): void {
    const el = this.b.els.get(key)
    if (el && el.isConnected) el.focus({ preventScroll: true })
  }

  private step(dir: -1 | 1): void {
    const b = this.b
    const key = (this.kb as { key: string }).key
    const list = b.store.list
    const seq = list.filter((k) => k === LINE || k === RIGHT || b.items.has(k))
    const n = seq[seq.indexOf(key) + dir]
    if (n === undefined) return
    const first = b.snapshot()
    list.splice(list.indexOf(key), 1)
    const j = list.indexOf(n)
    list.splice(dir < 0 ? j : j + 1, 0, key)
    b.layout()
    b.flip(first, 0.18)
    this.refocus(key)
    b.announce(b.where(key))
  }

  /* Put down. `focus`: keep the keyboard on the button. */
  put(focus: boolean): void {
    const kb = this.kb
    if (!kb) return
    const b = this.b
    this.kb = null
    b.forceOpen = false
    b.bar.classList.remove('moving')
    if (b.store.list.join('\n') !== kb.list.join('\n')) b.commit()
    else b.refresh()
    b.paintDynamic()
    b.announce(`${b.label(kb.key)} put down, ${b.where(kb.key)}.`)
    if (!focus) return
    const el = b.els.get(kb.key)
    if (el && el.isConnected && !el.closest('[inert]')) el.focus({ preventScroll: true })
    else b.chev.focus({ preventScroll: true })
  }

  private kbCancel(): void {
    const kb = this.kb
    if (!kb) return
    const b = this.b
    this.kb = null
    b.store.list = kb.list
    b.forceOpen = false
    b.bar.classList.remove('moving')
    b.refresh()
    b.paintDynamic()
    this.refocus(kb.key)
    b.announce('Move cancelled.')
  }
}
