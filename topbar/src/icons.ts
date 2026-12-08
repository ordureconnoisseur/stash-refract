/* Icons for the copies. A plugin's icon is read off its real button and
   rebuilt from data, never moved: an inline SVG is cloned and cleaned, a CSS
   mask (Refract's own icons for SFW, DiceR and the bell live on ::after) is
   read from the computed style, an <img> keeps its src, a font icon keeps its
   glyph and family, and anything else gets the first letter of its label. */

import { lsGet, lsSet } from './bridge'

export type Icon =
  | { t: 'svg'; html: string }
  | { t: 'mask'; url: string }
  | { t: 'img'; src: string }
  | { t: 'glyph'; text: string; font: string; weight: string }
  | { t: 'letter'; ch: string }

const MENUISH = '.dropdown-menu, [role=menu], [role=listbox], [hidden]'

/* Elements that never belong in an icon. <a> and <set>/<animate> can carry a
   javascript: href; foreignObject can carry HTML; <image> and <use> with an
   outside href fetch from anywhere. */
const DROP = 'script, foreignObject, style, a, set, animate, iframe, object, embed, image, audio, video, canvas, title, desc'

function insideMenu(el: Element, stop: Element): boolean {
  let e: Element | null = el
  while (e && e !== stop) {
    if (e.matches(MENUISH)) return true
    e = e.parentElement
  }
  return false
}

/* Resolve <use href="#id"> against the page, since the copy lives in a shadow
   root where the page's sprite ids do not exist. */
function inlineUses(svg: Element): void {
  for (const u of Array.from(svg.querySelectorAll('use'))) {
    const ref = u.getAttribute('href') || u.getAttribute('xlink:href') || ''
    if (!ref.startsWith('#')) {
      u.remove()
      continue
    }
    let target: Element | null = null
    try {
      target = svg.querySelector(ref) || document.getElementById(ref.slice(1))
    } catch {
      target = null
    }
    if (!target || svg.contains(target)) continue
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    for (const ch of Array.from(target.childNodes)) g.appendChild(ch.cloneNode(true))
    if (target.tagName.toLowerCase() === 'symbol' && !svg.getAttribute('viewBox')) {
      const vb = target.getAttribute('viewBox')
      if (vb) svg.setAttribute('viewBox', vb)
    }
    u.replaceWith(g)
  }
}

function keepColour(v: string): boolean {
  const s = v.trim().toLowerCase()
  return s === 'none' || s === 'currentcolor' || s === 'transparent' || s.startsWith('url(#')
}

export function cleanSvg(src: Element): string {
  const svg = src.cloneNode(true) as Element
  inlineUses(svg)
  for (const d of Array.from(svg.querySelectorAll(DROP))) d.remove()
  const all = [svg, ...Array.from(svg.querySelectorAll('*'))]
  for (const el of all) {
    for (const a of Array.from(el.attributes)) {
      const n = a.name.toLowerCase()
      if (n.startsWith('on') || n === 'style' || n === 'class' || n === 'color' || n === 'tabindex') {
        el.removeAttribute(a.name)
      } else if (n === 'href' || n === 'xlink:href' || n === 'src') {
        if (!a.value.startsWith('#')) el.removeAttribute(a.name)
      } else if ((n === 'fill' || n === 'stroke') && !keepColour(a.value)) {
        el.setAttribute(a.name, 'currentColor')
      } else if (n === 'stop-color' || n === 'flood-color' || n === 'lighting-color') {
        el.setAttribute(a.name, 'currentColor')
      }
    }
  }
  /* Size comes from the bar; a viewBox is what keeps the drawing. */
  const w = parseFloat(svg.getAttribute('width') || '')
  const h = parseFloat(svg.getAttribute('height') || '')
  if (!svg.getAttribute('viewBox') && w > 0 && h > 0) svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
  svg.removeAttribute('width')
  svg.removeAttribute('height')
  /* A shape with no fill of its own paints black: give the drawing the
     button's colour instead, unless the svg names a fill itself. */
  if (!svg.hasAttribute('fill')) svg.setAttribute('fill', 'currentColor')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  return svg.outerHTML
}

function cssUrl(v: string): string | null {
  if (!v || v === 'none') return null
  const q = /url\(\s*"((?:[^"\\]|\\.)*)"\s*\)/.exec(v) || /url\(\s*'((?:[^'\\]|\\.)*)'\s*\)/.exec(v)
  if (q) return q[1].replace(/\\(.)/g, '$1')
  const u = /url\(\s*([^)'"\s]+)\s*\)/.exec(v)
  return u ? u[1] : null
}

function pseudoMask(el: Element): string | null {
  for (const p of ['::after', '::before']) {
    let cs: CSSStyleDeclaration
    try {
      cs = getComputedStyle(el, p)
    } catch {
      continue
    }
    const content = cs.content
    if (!content || content === 'none' || content === 'normal') continue
    const img = cs.getPropertyValue('mask-image') || cs.getPropertyValue('-webkit-mask-image')
    const url = cssUrl(img)
    if (url) return url
  }
  return null
}

function glyphOf(el: Element): Icon | null {
  let cs: CSSStyleDeclaration
  try {
    cs = getComputedStyle(el, '::before')
  } catch {
    return null
  }
  const c = cs.content
  if (!c || c === 'none' || c === 'normal' || c === '""') return null
  const m = /^"(.*)"$/.exec(c)
  const text = m ? m[1].replace(/\\(.)/g, '$1') : ''
  if (!text || Array.from(text).length > 2) return null
  return { t: 'glyph', text, font: cs.fontFamily, weight: cs.fontWeight }
}

/* Read the icon of a real item. `t` is the element a click goes to, `r` the
   item's root in Stash's bar. */
/* Reading an icon asks for pseudo-element styles, and each of those is a
   style match against every stylesheet on the page. A plugin that keeps
   changing the bar would have every button pay that on every pass, so the
   answer is kept per item until its markup changes, or the page's classes
   or stylesheets do (forgetIcons, from index.ts). */
let memo = new WeakMap<Element, { t: Element; sig: string; icon: Icon | null }>()

export function forgetIcons(): void {
  memo = new WeakMap()
}

export function readIcon(r: Element, t: Element): Icon | null {
  const sig = r.outerHTML
  const m = memo.get(r)
  if (m && m.t === t && m.sig === sig) return m.icon
  const icon = readIconNow(r, t)
  memo.set(r, { t, sig, icon })
  return icon
}

function readIconNow(r: Element, t: Element): Icon | null {
  const order: Element[] = [t]
  if (r !== t) order.push(r)
  for (const e of order) {
    const url = pseudoMask(e)
    if (url) return { t: 'mask', url }
  }
  const scope = t.querySelector('svg, img') ? t : r
  for (const svg of Array.from(scope.querySelectorAll('svg'))) {
    if (insideMenu(svg, r)) continue
    if (!svg.querySelector('path, circle, rect, polygon, polyline, line, ellipse, use, g')) continue
    return { t: 'svg', html: cleanSvg(svg) }
  }
  for (const img of Array.from(scope.querySelectorAll('img'))) {
    if (insideMenu(img, r)) continue
    const src = (img as HTMLImageElement).currentSrc || (img as HTMLImageElement).src
    if (src && /^(https?:|data:image\/|blob:|\/)/i.test(src)) return { t: 'img', src }
  }
  for (const e of Array.from(scope.querySelectorAll('i, span'))) {
    if (insideMenu(e, r)) continue
    const g = glyphOf(e)
    if (g) return g
  }
  /* The masks can also sit on a descendant (an <a> wrapping the button). */
  for (const e of Array.from(r.querySelectorAll('button, a, span, i')).slice(0, 6)) {
    if (insideMenu(e, r)) continue
    const url = pseudoMask(e)
    if (url) return { t: 'mask', url }
  }
  return null
}

export function letterIcon(label: string): Icon {
  const ch = Array.from(label.trim())[0] || '?'
  return { t: 'letter', ch: ch.toUpperCase() }
}

export function iconSig(i: Icon): string {
  switch (i.t) {
    case 'svg':
      return 's' + hash(i.html)
    case 'mask':
      return 'm' + hash(i.url)
    case 'img':
      return 'i' + hash(i.src)
    case 'glyph':
      return 'g' + hash(i.text + i.font)
    case 'letter':
      return 'l' + i.ch
  }
}

export function hash(s: string): string {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(36)
}

function cssString(v: string): string {
  return '"' + v.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\a ') + '"'
}

const tpl = document.createElement('template')

/* Build the icon node for a copy. Markup that reaches innerHTML here is
   either Refract's own or has been through cleanSvg. */
export function iconNode(i: Icon, weigh = false): Element {
  const wrap = document.createElement('span')
  wrap.className = 'ico'
  wrap.setAttribute('aria-hidden', 'true')
  if (weigh && weighable(i)) {
    const sig = iconSig(i)
    wrap.dataset.ink = sig
    const s = weightOf(i, sig)
    if (s !== null && s < 1) wrap.style.setProperty('--ico-s', String(s))
  }
  switch (i.t) {
    case 'svg': {
      tpl.innerHTML = i.html
      const svg = tpl.content.firstElementChild
      if (svg) wrap.appendChild(svg)
      break
    }
    case 'mask': {
      const m = document.createElement('span')
      m.className = 'ico-mask'
      const v = 'url(' + cssString(i.url) + ')'
      m.style.setProperty('-webkit-mask-image', v)
      m.style.setProperty('mask-image', v)
      wrap.appendChild(m)
      break
    }
    case 'img': {
      const im = document.createElement('img')
      im.className = 'ico-img'
      im.alt = ''
      im.decoding = 'async'
      im.referrerPolicy = 'no-referrer'
      im.src = i.src
      wrap.appendChild(im)
      break
    }
    case 'glyph': {
      const g = document.createElement('span')
      g.className = 'ico-glyph'
      g.textContent = i.text
      g.style.setProperty('font-family', i.font)
      g.style.setProperty('font-weight', i.weight)
      wrap.appendChild(g)
      break
    }
    case 'letter': {
      const l = document.createElement('span')
      l.className = 'ico-letter'
      l.textContent = i.ch
      wrap.appendChild(l)
      break
    }
  }
  return wrap
}

/* Refract's own markup (the icon set refract.js hands over). Every pass asks
   for the same dozen strings, so each is parsed once. */
const ownMemo = new Map<string, Icon>()

export function ownSvg(html: string): Icon {
  const m = ownMemo.get(html)
  if (m) return m
  tpl.innerHTML = html
  const svg = tpl.content.firstElementChild
  const icon: Icon = svg ? { t: 'svg', html: cleanSvg(svg) } : { t: 'letter', ch: '?' }
  ownMemo.set(html, icon)
  return icon
}

/* Optical weight. Refract's line icons carry about a quarter of their box in
   ink. A plugin's solid icon drawn edge to edge carries far more (Forage's
   acorn 63%, Ascension's wing 42%, measured 2026-12-08) and pulls the eye.
   So a plugin's icon is measured once, by drawing it into a small canvas and
   adding up its ink, and drawn smaller by (INK_REF / ink) ^ INK_EXP, never
   below INK_MIN and never larger than the box. An icon with no more ink than
   the heaviest of Refract's own line icons (Statistics, 32%: a line icon of
   a plugin, or Refract's SFW and DiceR masks) is left as it is. The curve is the one picked in
   the mockup (refract-notes/topbar-icons-1.27): the acorn at 0.74 of the box,
   the wing at 0.84, a line icon untouched. Only the size changes, never the
   drawing. Answers are kept in localStorage by icon, so a reload draws them
   at their size straight away; a new icon shows full size for the moment it
   takes to measure. */
const INK_REF = 0.25
const INK_FREE = 0.32
const INK_EXP = 0.35
const INK_MIN = 0.72
const INK_N = 48
const WEIGHT_KEY = 'refract-topbar-weights-v1'
const WEIGHT_MAX = 80
const SVG_NS = 'http://www.w3.org/2000/svg'

let weights: Map<string, number> | null = null
const weighing = new Set<string>()
let weighed: ((sig: string, s: number) => void) | null = null

/* The bar's hook: resize the copies already drawn once an answer comes in. */
export function onWeighed(cb: (sig: string, s: number) => void): void {
  weighed = cb
}

function weighable(i: Icon): boolean {
  return i.t === 'svg' || i.t === 'mask' || i.t === 'glyph'
}

function stored(): Map<string, number> {
  if (weights) return weights
  weights = new Map()
  const raw = lsGet(WEIGHT_KEY)
  if (raw) {
    try {
      const o = JSON.parse(raw) as Record<string, unknown>
      if (o && typeof o === 'object') {
        for (const [k, v] of Object.entries(o)) {
          if (typeof v === 'number' && v >= INK_MIN && v <= 1) weights.set(k, v)
        }
      }
    } catch {
      /* a damaged entry: measure again */
    }
  }
  return weights
}

function keep(sig: string, s: number, save: boolean): void {
  const w = stored()
  w.delete(sig)
  w.set(sig, s)
  if (!save) return
  while (w.size > WEIGHT_MAX) {
    const first = w.keys().next().value
    if (first === undefined) break
    w.delete(first)
  }
  lsSet(WEIGHT_KEY, JSON.stringify(Object.fromEntries(w)))
}

function scaleFor(ink: number): number {
  if (!(ink > INK_FREE)) return 1
  const s = Math.max(INK_MIN, Math.min(1, Math.pow(INK_REF / ink, INK_EXP)))
  return Math.round(s * 1000) / 1000
}

/* The share of the box in ink, or null when the canvas cannot be read (a
   picture from another site taints it). */
function inkOf(draw: (x: CanvasRenderingContext2D) => void): number | null {
  const c = document.createElement('canvas')
  c.width = INK_N
  c.height = INK_N
  const x = c.getContext('2d', { willReadFrequently: true })
  if (!x) return null
  try {
    draw(x)
    const d = x.getImageData(0, 0, INK_N, INK_N).data
    let sum = 0
    for (let k = 3; k < d.length; k += 4) sum += d[k]
    return sum / 255 / (INK_N * INK_N)
  } catch {
    return null
  }
}

function picture(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const im = new Image()
    im.decoding = 'async'
    im.onload = () => res(im)
    im.onerror = () => rej(new Error('icon did not load'))
    im.src = src
  })
}

async function measure(i: Icon): Promise<number | null> {
  if (i.t === 'svg') {
    tpl.innerHTML = i.html
    const svg = tpl.content.firstElementChild
    if (!svg) return null
    svg.setAttribute('xmlns', SVG_NS)
    svg.setAttribute('width', String(INK_N))
    svg.setAttribute('height', String(INK_N))
    const im = await picture('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.outerHTML))
    return inkOf((x) => x.drawImage(im, 0, 0, INK_N, INK_N))
  }
  if (i.t === 'mask') {
    /* The mask is drawn `contain`, centred, as .ico-mask draws it. */
    const im = await picture(i.url)
    const w = im.naturalWidth || INK_N
    const h = im.naturalHeight || INK_N
    const r = Math.min(INK_N / w, INK_N / h)
    return inkOf((x) => x.drawImage(im, (INK_N - w * r) / 2, (INK_N - h * r) / 2, w * r, h * r))
  }
  if (i.t === 'glyph') {
    const font = `${i.weight} ${INK_N}px ${i.font}`
    try {
      await document.fonts.load(font, i.text)
    } catch {
      /* measure with what is there */
    }
    return inkOf((x) => {
      x.font = font
      x.textAlign = 'center'
      x.textBaseline = 'middle'
      x.fillText(i.text, INK_N / 2, INK_N / 2)
    })
  }
  return null
}

/* The scale for a plugin's icon, or null while it is being measured. */
function weightOf(i: Icon, sig: string): number | null {
  const known = stored().get(sig)
  if (known !== undefined) return known
  if (weighing.has(sig)) return null
  weighing.add(sig)
  measure(i)
    .then(
      (ink) => {
        const s = ink === null ? 1 : scaleFor(ink)
        keep(sig, s, true)
        if (weighed) weighed(sig, s)
      },
      () => {
        /* It did not load: full size for this visit, try again next time. */
        keep(sig, 1, false)
      },
    )
    .finally(() => weighing.delete(sig))
  return null
}
