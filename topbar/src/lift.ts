/* Lifting. A copy cannot open a plugin's menu: the menu belongs to the real
   button, sits in its DOM and is positioned against it. So a click on a copy
   first moves the real item (in Stash's hidden bar) exactly over the copy,
   then clicks it. If the item opens (a dropdown, a popover, a focused input),
   it is made visible and clickable where it now sits, over its copy, and goes
   back when it closes. Stash's bar is never moved and nothing is re-parented:
   only inline styles on the one item, which the plugin never sees as a
   change of its own.

   Inline and !important, because 02_navbar.css pins `position: relative
   !important` on the bar's buttons and a class could not win. */

import { clickTarget } from './harvest'

const OPEN_SELF = '.show, .open, .is-open, [aria-expanded="true"]'
const OPEN_INSIDE =
  ':scope > .dropdown-menu.show, :scope > * > .dropdown-menu.show, :scope > .show:has(> .dropdown-menu), [role=menu]:not([hidden])'
const TEXT = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]'
/* --nav-icon-size: 02_navbar.css sizes the icons in Stash's bar by it (14px),
   so a lifted item takes the bar's icon size (--tb-icon) while it sits over
   its copy, and its icon does not shrink when it shows. */
export const PROPS = ['position', 'margin', 'z-index', 'left', 'top', 'visibility', 'pointer-events', '--nav-icon-size']

export function isOpen(r: Element): boolean {
  const t = clickTarget(r)
  if (r.matches(OPEN_SELF)) return true
  if (t !== r && t.matches(OPEN_SELF)) return true
  try {
    if (r.querySelector(OPEN_INSIDE)) return true
  } catch {
    /* :has() not supported: the class checks above still hold */
  }
  const a = document.activeElement
  if (a && r.contains(a) && a.matches(TEXT)) return true
  return false
}

/* Every real item the bar has ever moved: their style and class changes
   are the bar's own, and the observer skips them (index.ts). */
export const touched = new WeakSet<Element>()

function setImp(el: HTMLElement, p: string, v: string): void {
  if (el.style.getPropertyValue(p) !== v || el.style.getPropertyPriority(p) !== 'important') {
    el.style.setProperty(p, v, 'important')
  }
}

function clear(el: HTMLElement): void {
  for (const p of PROPS) if (el.style.getPropertyValue(p)) el.style.removeProperty(p)
  if (el.classList.contains('refract-tb-aligned') || el.classList.contains('refract-tb-lifted')) {
    el.classList.remove('refract-tb-aligned', 'refract-tb-lifted')
  }
}

export interface LiftHooks {
  /* The copy for a key, wherever the bar has it now (null when tucked away). */
  copy: (key: string) => HTMLElement | null
  /* The lifted set changed: the bar hides the copy under a lifted item. */
  changed: () => void
}

export class Lift {
  /* The one item lifted by a click. */
  key: string | null = null
  root: HTMLElement | null = null
  lifted = false
  /* Plugins shown with their own button: key -> root. */
  pins = new Map<string, HTMLElement>()
  private mo: MutationObserver | null = null
  private timers: number[] = []
  private offFocus: (() => void) | null = null
  /* Opened from the keyboard: focus goes into the real item, so its own keys
     (the arrows in a menu) work, and comes back to the copy when it closes. */
  private kb = false
  private target: Element | null = null

  constructor(private hooks: LiftHooks) {}

  private align(r: HTMLElement, copy: HTMLElement): void {
    const c = copy.getBoundingClientRect()
    touched.add(r)
    if (!r.classList.contains('refract-tb-aligned')) r.classList.add('refract-tb-aligned')
    setImp(r, 'position', 'fixed')
    setImp(r, 'margin', '0px')
    setImp(r, 'z-index', '2')
    const icon = getComputedStyle(copy).getPropertyValue('--tb-icon').trim()
    if (icon) setImp(r, '--nav-icon-size', icon)
    const w = r.offsetWidth
    const h = r.offsetHeight
    let left = c.left + (c.width - w) / 2
    left = Math.max(4, Math.min(left, innerWidth - w - 4))
    setImp(r, 'left', Math.round(left) + 'px')
    setImp(r, 'top', Math.round(c.top + (c.height - h) / 2) + 'px')
  }

  private show(r: HTMLElement): void {
    if (!r.classList.contains('refract-tb-lifted')) r.classList.add('refract-tb-lifted')
    setImp(r, 'visibility', 'visible')
    setImp(r, 'pointer-events', 'auto')
  }

  /* A click on a copy. Returns false when there is no real item to click. */
  activate(key: string, r: Element | null, target: Element | null, copy: HTMLElement, ev: MouseEvent | KeyboardEvent | null): boolean {
    if (!r || !r.isConnected || !(r instanceof HTMLElement)) return false
    if (this.pins.has(key)) return false
    if (this.root && this.root !== r) this.drop()
    this.stopWatch()
    this.key = key
    this.root = r
    this.lifted = false
    /* Enter on a copy (or a screen reader's click) is a click with no count. */
    this.kb = !!ev && (ev instanceof KeyboardEvent || ev.detail === 0)
    this.align(r, copy)
    const t = target && target.isConnected && r.contains(target) ? target : clickTarget(r)
    this.target = t
    if (t.matches(TEXT)) {
      this.lifted = true
      this.show(r)
      this.hooks.changed()
      ;(t as HTMLElement).focus()
      this.watch(r)
      return true
    }
    const me = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      ctrlKey: !!ev && ev.ctrlKey,
      shiftKey: !!ev && ev.shiftKey,
      altKey: !!ev && ev.altKey,
      metaKey: !!ev && ev.metaKey,
      button: 0,
      detail: 1,
    })
    t.dispatchEvent(me)
    this.watch(r)
    return true
  }

  private watch(r: HTMLElement): void {
    const check = () => {
      if (this.root !== r) return
      if (!r.isConnected) {
        this.reset()
        return
      }
      if (isOpen(r)) {
        if (!this.lifted) {
          const copy = this.key ? this.hooks.copy(this.key) : null
          if (copy) this.align(r, copy)
          this.lifted = true
          this.show(r)
          this.hooks.changed()
          if (this.kb) {
            const a = document.activeElement
            const t = (this.target && r.contains(this.target) ? this.target : clickTarget(r)) as HTMLElement
            if (!(a && r.contains(a)) && typeof t.focus === 'function') t.focus({ preventScroll: true })
          }
        }
      } else if (this.lifted) {
        this.drop()
      }
    }
    this.mo = new MutationObserver(check)
    this.mo.observe(r, { attributes: true, subtree: true, childList: true, attributeFilter: ['class', 'aria-expanded', 'hidden', 'style', 'role'] })
    const onFocus = () => setTimeout(check, 0)
    /* A pointer used anywhere else: focus is the pointer's business again. */
    const onDown = (e: Event) => {
      if (!(e.target instanceof Node) || !r.contains(e.target)) this.kb = false
    }
    r.addEventListener('focusin', onFocus)
    r.addEventListener('focusout', onFocus)
    document.addEventListener('pointerdown', onDown, true)
    this.offFocus = () => {
      r.removeEventListener('focusin', onFocus)
      r.removeEventListener('focusout', onFocus)
      document.removeEventListener('pointerdown', onDown, true)
    }
    requestAnimationFrame(check)
    this.timers.push(window.setTimeout(check, 100), window.setTimeout(check, 300))
    /* Nothing opened: put the item back where Stash had it, but keep
       watching a while for a menu that opens late. */
    this.timers.push(
      window.setTimeout(() => {
        if (this.root === r && !this.lifted) clear(r)
      }, 1500),
      window.setTimeout(() => {
        if (this.root === r && !this.lifted) this.reset()
      }, 10000),
    )
  }

  private stopWatch(): void {
    if (this.mo) this.mo.disconnect()
    this.mo = null
    if (this.offFocus) this.offFocus()
    this.offFocus = null
    for (const t of this.timers) clearTimeout(t)
    this.timers = []
  }

  /* The lifted item closed: back to where Stash had it. */
  drop(): void {
    const r = this.root
    this.stopWatch()
    /* Focus in the item that goes back into Stash's hidden bar would fall to
       the page: it goes to the copy instead. From the keyboard, a menu that
       took its focused item away with it counts too. */
    const a = document.activeElement
    const back = r && this.key && (r.contains(a) || (this.kb && (!a || a === document.body))) ? this.key : null
    if (r && !this.pins.has(this.key || '')) clear(r)
    const was = this.lifted
    this.root = null
    this.key = null
    this.lifted = false
    this.kb = false
    this.target = null
    if (was) this.hooks.changed()
    const copy = back ? this.hooks.copy(back) : null
    if (copy) copy.focus({ preventScroll: true })
  }

  private reset(): void {
    this.drop()
  }

  /* The bar moved things (a re-render, a resize, the hidden group opening):
     keep the lifted item and the pinned ones over their copies. */
  realign(): void {
    if (this.root && this.key) {
      const copy = this.hooks.copy(this.key)
      if (!copy || !this.root.isConnected) this.drop()
      else if (this.lifted || this.root.classList.contains('refract-tb-aligned')) this.align(this.root, copy)
    }
    for (const [key, r] of this.pins) {
      const slot = this.hooks.copy(key)
      if (!r.isConnected || !slot || !slot.getClientRects().length || slot.closest('.zone.hidden:not(.open)')) {
        clear(r)
        continue
      }
      this.align(r, slot)
      this.show(r)
    }
  }

  /* Which plugins show their own button, and their roots now. */
  setPins(next: Map<string, HTMLElement>): void {
    for (const [key, r] of this.pins) {
      if (next.get(key) !== r && r !== this.root) clear(r)
    }
    this.pins = next
  }

  isLifted(key: string): boolean {
    return this.lifted && this.key === key
  }

  release(): void {
    this.drop()
    for (const r of this.pins.values()) clear(r)
    this.pins.clear()
  }
}
