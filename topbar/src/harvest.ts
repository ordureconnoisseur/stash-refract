/* The harvester: one read of Stash's bar (the decoy) into a flat list of
   items. It only reads. Every write goes to the shadow root (bar.ts) or, for
   a lifted menu, to the one real item being lifted (lift.ts). */

import type { NavDef } from './bridge'
import { type Icon, readIcon, letterIcon, iconSig, ownSvg, hash } from './icons'

export type Kind = 'own' | 'link' | 'button' | 'mvw'

export interface Item {
  key: string
  kind: Kind
  /* Which side of Stash's bar it came from. */
  group: 'left' | 'right'
  /* The item's root in Stash's bar and the element a click goes to. Null for
     a library link Stash did not render (a plugin took its bar away). */
  root: Element | null
  target: Element | null
  label: string
  icon: Icon
  href: string | null
  active: boolean
  pressed: boolean
  /* A colour that carries state (SFW's on/off), else "". */
  color: string
  badge: string
  disabled: boolean
  /* New: always in the accent, as today. */
  accent: boolean
  /* Multiview's state classes. */
  cls: string
  /* Where the real item sat (first-run order). NaN when the pass did not
     ask for it (see harvest). */
  x: number
  dom: number
  sig: string
}

const INTERACTIVE = 'a[href], button, input, select, textarea, [role=button], [tabindex]'
const MENUISH = '.dropdown-menu, [role=menu], [role=listbox], [hidden]'

/* What 02_navbar.css hides in Stash's bar. The copies must not bring back
   what the theme took away (logout, donate, the manual, the togglers). */
const HIDE = [
  'a[href="/logout"]',
  'a[href*="logout"]',
  'a.logout-button',
  'a[href="/help"]',
  'a[href*="/manual"]',
  '[title="Log out"]',
  '[aria-label="Help"]',
  '[title="Help"]',
  'a[href*="opencollective"]',
  '.sidebar-toggle-button',
  '.navbar-toggler',
  '.nav-menu-toggle',
  '.refract-burger',
  '.stash-nav-fallback-icon',
].join(', ')
const HIDE_HAS = ['svg[data-icon="circle-question"]', 'svg.fa-circle-question']
const UTIL = 'button.btn.nav-utility:not(.notification-btn):not(.gs-trigger)'

const KNOWN_CLASSES = ['gs-trigger', 'notification-btn', 'random-btn', 'url-switcher-link']

/* Stash's own utilities and Refract's Multiview: they open on the right. */
export const RIGHT_DEFAULT = ['new', 'c:gs-trigger', 'i:refract-mvwall-item', 'k:/stats', 'help', 'k:/settings']
const STASH_KEYS = new Set(['new', 'help', 'k:/stats', 'k:/settings', 'i:refract-mvwall-item'])

export function isStashOwn(key: string, kind: Kind): boolean {
  return kind === 'own' || kind === 'mvw' || STASH_KEYS.has(key)
}

/* Refract's drawing for one of Stash's own items, from the icon set
   refract.js hands over: the library links, Statistics and Settings by
   their route, New and Help by their key. "" for anything else. A plugin's
   button always keeps its own icon, and Multiview keeps the glyph Refract
   gives its real button. */
function ownDrawing(key: string, defs: NavDef[], icons: Record<string, string>): string {
  if (key === 'new' || key === 'help') return icons[key] || ''
  if (!key.startsWith('k:')) return ''
  const d = defs.find((d) => 'k:' + d.href === key)
  return d ? icons[d.icon] || '' : ''
}

function within(el: Element, sel: string, stop: Element): boolean {
  let e: Element | null = el
  while (e && e !== stop) {
    if (e.matches(sel)) return true
    e = e.parentElement
  }
  return false
}

export function clickTarget(r: Element): Element {
  const cands: Element[] = []
  if (r.matches(INTERACTIVE)) cands.push(r)
  for (const e of Array.from(r.querySelectorAll(INTERACTIVE))) {
    if (!within(e, MENUISH, r)) cands.push(e)
  }
  for (const c of cands) {
    if (!cands.some((o) => o !== c && c.contains(o))) return c
  }
  return r
}

function goodId(id: string): boolean {
  return !!id && !/[:«»]/.test(id) && !/^\d+$/.test(id) && !/^react-/.test(id)
}

function realHref(a: Element | null): string | null {
  if (!a) return null
  const h = a.getAttribute('href')
  if (!h || h === '#' || /^\s*javascript:/i.test(h)) return null
  try {
    return new URL(h, location.href).href
  } catch {
    return null
  }
}

function pathOf(href: string): string {
  try {
    const u = new URL(href, location.href)
    return u.origin === location.origin ? u.pathname.replace(/\/+$/, '') || '/' : u.href
  } catch {
    return href
  }
}

function textOf(r: Element): string {
  let s = ''
  const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      const p = n.parentElement
      if (p && p.closest('.badge, .notification-badge, .dropdown-menu, [role=menu], svg, style, script, select, option')) {
        return NodeFilter.FILTER_REJECT
      }
      return NodeFilter.FILTER_ACCEPT
    },
  })
  while (w.nextNode() && s.length < 80) s += ' ' + (w.currentNode.nodeValue || '')
  return s.replace(/\s+/g, ' ').trim()
}

function labelOf(r: Element, t: Element): string {
  const tries = [t.getAttribute('aria-label'), r.getAttribute('aria-label'), t.getAttribute('title'), r.getAttribute('title')]
  for (const v of tries) if (v && v.trim()) return v.trim().slice(0, 80)
  const titled = r.querySelector('[title], [aria-label]')
  if (titled && !within(titled, MENUISH, r)) {
    const v = titled.getAttribute('aria-label') || titled.getAttribute('title')
    if (v && v.trim()) return v.trim().slice(0, 80)
  }
  if (t instanceof HTMLInputElement && t.placeholder) return t.placeholder.slice(0, 80)
  return textOf(r).slice(0, 80)
}

function badgeOf(r: Element): string {
  const b = r.querySelector('.badge, .notification-badge')
  if (!b || within(b, MENUISH, r)) return ''
  if ((b as HTMLElement).hidden || (b as HTMLElement).style.display === 'none') return ''
  const t = (b.textContent || '').trim()
  return t.length <= 4 ? t : t.slice(0, 3) + '+'
}

/* White, grey and black say nothing: SFW Switch, for one, paints its icon
   near-white when it is off and green when it is on. Only a colour with
   some hue in it is a state worth keeping. */
const NEUTRAL = /^(white|black|gr[ae]y|silver|whitesmoke|gainsboro|transparent|inherit|initial|unset|revert|currentcolor)$/i

function telling(c: string): boolean {
  const s = c.trim()
  if (!s || NEUTRAL.test(s)) return false
  let rgb: number[] | null = null
  const m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+)(%?))?\s*\)$/i)
  if (m) {
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return false
    rgb = [m[1], m[2], m[3]].map(Number)
  } else {
    const h = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
    if (h) {
      const x = h[1].length === 3 ? h[1].replace(/./g, (d) => d + d) : h[1]
      rgb = [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16))
    }
  }
  if (!rgb) return true
  return Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]) >= 24
}

function stateColour(r: Element, t: Element): string {
  for (const e of [t, r]) {
    const c = (e as HTMLElement).style ? (e as HTMLElement).style.color : ''
    if (c) return telling(c) ? c : ''
  }
  return ''
}

interface Raw {
  root: Element
  group: 'left' | 'right'
}

function rawRoots(nav: Element): Raw[] {
  const out: Raw[] = []
  const collapse = nav.querySelector('.navbar-collapse')
  const buttons = nav.querySelector('.navbar-buttons')
  if (collapse) {
    let n = 0
    for (const ch of Array.from(collapse.children)) {
      if (ch.classList.contains('navbar-nav')) {
        for (const it of Array.from(ch.children)) {
          if (n === 0) out.push({ root: it, group: 'left' })
          else if (it.classList.contains('gs-trigger') || it.querySelector(':scope > .gs-trigger')) out.push({ root: it, group: 'right' })
        }
        n++
      } else if (!ch.matches('script, style, template')) {
        out.push({ root: ch, group: 'left' })
      }
    }
  }
  if (buttons) for (const it of Array.from(buttons.children)) out.push({ root: it, group: 'right' })
  /* Anything a plugin dropped straight into the nav. */
  for (const ch of Array.from(nav.children)) {
    if (ch === collapse || ch === buttons) continue
    if (ch.matches('.navbar-brand, .navbar-toggler, .nav-menu-toggle, script, style, template')) continue
    out.push({ root: ch, group: 'right' })
  }
  return out
}

function hiddenByTheme(r: Element, t: Element, a: Element | null): boolean {
  const showHelp = document.body.classList.contains('refract-show-help')
  for (const e of [r, t, a]) {
    if (!e) continue
    if (e.hasAttribute('hidden') || e.classList.contains('d-none')) return true
    if ((e as HTMLElement).style && (e as HTMLElement).style.display === 'none') return true
  }
  const help = t.matches('[title="Help"], [aria-label="Help"]')
  if (help && showHelp && r.parentElement && r.parentElement.classList.contains('navbar-buttons')) return false
  for (const e of [r, t, a]) {
    if (!e) continue
    if (e.matches(HIDE)) return true
    if (e.tagName === 'A') for (const h of HIDE_HAS) if (e.querySelector(h)) return true
  }
  if (t.matches(UTIL) && !t.closest('.stash-interactive-tools-utility-item')) return true
  return false
}

export interface Harvest {
  items: Item[]
  /* Library keys Stash rendered (its Menu items setting). Empty when Stash's
     menu is not there at all. */
  lib: Set<string>
  brand: Element | null
}

/* The canonical key of a library or utility route, through the phone list's
   aliases (/movies is /groups). */
export function libKeyFor(path: string, defs: NavDef[]): string | null {
  for (const d of defs) {
    if (d.always) continue
    if (path === d.href || (d.aliases && d.aliases.indexOf(path) !== -1)) return 'k:' + d.href
  }
  return null
}

/* Icons and labels Stash gave the library links, kept for when its bar is gone. */
const ownMemo = new Map<string, { icon: Icon; label: string }>()

function xOf(r: Element): number {
  const rect = r.getBoundingClientRect()
  return rect.width > 0 ? rect.left : Number.POSITIVE_INFINITY
}

/* `wantX`: only the first run's seed orders by where Stash's bar put each
   item. Reading that on every pass forced a layout each time; a double still
   reads both of its positions, so it keeps the one Stash lays out. */
export function harvest(nav: Element | null, defs: NavDef[], icons: Record<string, string>, wantX = true): Harvest {
  const items: Item[] = []
  const lib = new Set<string>()
  const byKey = new Map<string, Item>()
  let brand: Element | null = null

  if (nav && nav.isConnected) {
    brand = nav.querySelector('.navbar-brand a[href], .navbar-brand button')
    const raws = rawRoots(nav)
    /* A computed display:none counts only where the group still shows
       something: a stylesheet that hides everything in the nav is a plugin
       fighting the bar, not a hidden button. */
    const none = raws.map((x) => {
      try {
        return getComputedStyle(x.root).display === 'none'
      } catch {
        return false
      }
    })
    const groupAllNone = { left: true, right: true }
    raws.forEach((x, i) => {
      if (!none[i]) groupAllNone[x.group] = false
    })
    raws.forEach((x, dom) => {
      const r = x.root
      if (none[dom] && !groupAllNone[x.group]) {
        /* The second utility row keeps only the search trigger (02_navbar). */
        return
      }
      const t = clickTarget(r)
      if (t === r && !r.matches(INTERACTIVE)) return
      const a = t.closest('a[href]') && r.contains(t.closest('a[href]')) ? t.closest('a[href]') : r.matches('a[href]') ? r : null
      if (hiddenByTheme(r, t, a)) return
      const href = realHref(a)
      const label0 = labelOf(r, t)
      const rb = r.getAttribute('data-rb-event-key') || t.getAttribute('data-rb-event-key') || (a && a.getAttribute('data-rb-event-key'))
      const path = href ? pathOf(href) : null
      let kind: Kind = href ? 'link' : 'button'
      let key = ''
      /* A library link is a bare path. One with a query or a hash is a
         plugin's link to a filtered page, and does not stand for Stash's
         Menu items setting. */
      const bare = !!href && !/[?#]/.test(href)
      const ownKey = (rb && libKeyFor(rb.replace(/\/+$/, '') || '/', defs)) || (path && bare && libKeyFor(path, defs))
      if (r.id === 'refract-mvwall-item' || t.id === 'refract-mvwall-item') {
        key = 'i:refract-mvwall-item'
        kind = 'mvw'
      } else if (ownKey) {
        key = ownKey
        kind = 'own'
      } else if (rb) {
        key = 'k:' + rb
      } else if (path && /\/new$/.test(path) && x.group === 'right') {
        /* Stash's New: its href follows the route (/scenes/new, /performers/new). */
        key = 'new'
      } else if (goodId(r.id)) {
        key = 'i:' + r.id
      } else if (goodId(t.id)) {
        key = 'i:' + t.id
      } else if (t.matches('[title="Help"], [aria-label="Help"]')) {
        key = 'help'
      } else {
        const c = KNOWN_CLASSES.find((k) => r.classList.contains(k) || t.classList.contains(k))
        if (c) key = 'c:' + c
        else if (path) key = 'h:' + path
      }
      const drawn = ownDrawing(key, defs, icons)
      let icon: Icon | null = drawn ? ownSvg(drawn) : null
      if (!icon) {
        try {
          icon = readIcon(r, t)
        } catch {
          icon = null
        }
      }
      const label = label0 || (kind === 'own' ? '' : 'Plugin button')
      if (!icon) icon = letterIcon(label || '?')
      if (!key) key = 's:' + label + ':' + iconSig(icon)
      if (kind === 'own') {
        lib.add(key)
        const d = defs.find((d) => 'k:' + d.href === key)
        ownMemo.set(key, { icon, label: label || (d ? d.label : '') })
      }
      const active =
        kind === 'own'
          ? false
          : !!(
              (a && (a.classList.contains('active') || a.classList.contains('stash-nav-active') || a.getAttribute('aria-current') === 'page')) ||
              r.classList.contains('active') ||
              t.classList.contains('active')
            )
      const it: Item = {
        key,
        kind,
        group: x.group,
        root: r,
        target: t,
        label: label || 'Plugin button',
        icon,
        href,
        active,
        pressed: t.getAttribute('aria-pressed') === 'true',
        color: kind === 'link' || kind === 'button' ? stateColour(r, t) : '',
        badge: badgeOf(r),
        disabled: (t as HTMLButtonElement).disabled === true || t.getAttribute('aria-disabled') === 'true',
        accent: key === 'new',
        cls: kind === 'mvw' ? ['has-items', 'is-flash', 'is-open'].filter((c) => r.classList.contains(c)).join(' ') : '',
        x: wantX ? xOf(r) : Number.NaN,
        dom,
        sig: '',
      }
      if (kind === 'mvw') {
        it.badge = (r.querySelector('.refract-mvwall-count')?.textContent || '').trim()
        it.label = r.getAttribute('aria-label') || 'Multiview'
      }
      const prev = byKey.get(key)
      if (prev) {
        /* Doubles collapse to one; keep the one Stash actually lays out. */
        if (!wantX) {
          if (Number.isNaN(prev.x) && prev.root) prev.x = xOf(prev.root)
          it.x = xOf(r)
        }
        if (prev.x === Number.POSITIVE_INFINITY && it.x !== Number.POSITIVE_INFINITY) {
          items[items.indexOf(prev)] = it
          byKey.set(key, it)
        }
        return
      }
      byKey.set(key, it)
      items.push(it)
    })
  }

  /* Refract's own routes: the library as Stash's Menu items setting has it,
     then Stats and Settings, which are always there. They come from the
     phone's list, not from Stash's bar, so a plugin that takes the bar away
     cannot take them with it. */
  const path = location.pathname.replace(/\/+$/, '') || '/'
  let best = ''
  for (const d of defs) {
    if (d.always) continue
    for (const h of [d.href].concat(d.aliases || [])) {
      if ((path === h || path.startsWith(h + '/')) && h.length > best.length) best = h
    }
  }
  const bestKey = best ? libKeyFor(best, defs) : null
  /* Stats and Settings are always in Stash's bar, so they say nothing about
     the setting. No library link at all means a plugin took them away (or
     every one is switched off, which Refract does not tell apart): the bar
     then shows the whole library rather than none of it. */
  let useLib = false
  for (const k of lib) if (k !== 'k:/stats' && k !== 'k:/settings') useLib = true
  defs.forEach((d, i) => {
    if (d.always) return
    const key = 'k:' + d.href
    const util = d.href === '/stats' || d.href === '/settings'
    if (useLib && !util && !lib.has(key)) return
    const seen = byKey.get(key)
    const memo = ownMemo.get(key)
    const drawn = icons[d.icon]
    const icon = drawn ? ownSvg(drawn) : seen ? seen.icon : memo ? memo.icon : ownSvg('')
    const label = (seen && seen.label) || (memo && memo.label) || d.label
    const it: Item = {
      key,
      kind: 'own',
      group: util ? 'right' : 'left',
      root: seen ? seen.root : null,
      target: seen ? seen.target : null,
      label,
      icon,
      href: new URL(d.href, location.href).href,
      active: key === bestKey,
      pressed: false,
      color: '',
      badge: '',
      disabled: false,
      accent: false,
      cls: '',
      x: seen ? seen.x : Number.POSITIVE_INFINITY,
      dom: seen ? seen.dom : -100 + i,
      sig: '',
    }
    if (seen) items[items.indexOf(seen)] = it
    else {
      items.push(it)
      byKey.set(key, it)
    }
  })

  for (const it of items) {
    it.sig = hash(
      [it.key, it.kind, it.label, iconSig(it.icon), it.href || '', it.active, it.pressed, it.color, it.badge, it.disabled, it.cls].join('|'),
    )
  }
  return { items, lib, brand }
}
