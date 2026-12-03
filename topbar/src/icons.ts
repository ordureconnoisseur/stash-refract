/* Icons for the copies. A plugin's icon is read off its real button and
   rebuilt from data, never moved: an inline SVG is cloned and cleaned, a CSS
   mask (Refract's own icons for SFW, DiceR and the bell live on ::after) is
   read from the computed style, an <img> keeps its src, a font icon keeps its
   glyph and family, and anything else gets the first letter of its label. */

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
export function iconNode(i: Icon): Element {
  const wrap = document.createElement('span')
  wrap.className = 'ico'
  wrap.setAttribute('aria-hidden', 'true')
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
