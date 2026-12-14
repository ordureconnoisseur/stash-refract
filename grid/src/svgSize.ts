/* ── an SVG picture with only a viewBox ───────────────────────────────────
   Stash serves its default performer silhouettes as SVG that names a
   viewBox and no width or height (`<svg viewBox="0 0 850 1250">`), and so
   is the play icon a scene without a file shows, a flag from flag-icons,
   and any studio logo or tag picture someone uploaded that way. Such a
   picture has no size of its own and each browser makes one up:

     Chromium fits the viewBox inside 300 x 150 and reports that
     (a silhouette is 102 x 150). Drawn whole it is right; drawn from a
     source rectangle it is not, because the rectangle is read against
     another box.

     Firefox reports 300 wide with the viewBox's shape (300 x 441), but
     `drawImage` lays the picture out in a 300 x 150 box and stretches
     that, so the figure lands squeezed into a narrow band. Measured on
     the home page: a silhouette's drawn shape 0.10 wide to 1 tall where
     Chromium draws 0.28, a studio logo a strip across its middle.

   The cure is to give the picture the size its viewBox implies. The file
   is fetched, width and height are written onto its root, and that copy
   is loaded as a data URL. Both browsers then report and draw the same
   true shape, so a cover fit, a logo's box and a card picture's crop all
   work in the same natural pixels whichever browser drew them.

   A data URL and not a Blob URL, because Stash's Content-Security-Policy
   says `img-src data: *` and `*` does not cover `blob:`: a Blob URL
   picture is refused in both browsers (measured). A data URL is allowed,
   never taints a canvas, and has nothing to revoke. The same policy's
   `connect-src` keeps the fetch to this host and data URLs, so a picture
   from another site fails the fetch and is drawn as it was.

   Only a picture that looks the part pays for it: every made-up size is
   300 wide or 150 tall, so anything else goes straight on with no extra
   work. A photograph that happens to be 300 wide costs one fetch, which
   `force-cache` answers from the copy the picture itself just loaded, and
   the answer is remembered. Stash's own picture URLs change their `?t=`
   when the picture changes, so that cached copy is never an older one.
   An SVG without a viewBox, sized in percent or in some unit other than
   px, or one that cannot be read, is drawn exactly as it was. So is any
   picture whose fetch fails, which includes one from another site. */

/* Pictures already found to need nothing, so they are fetched once. */
const plain = new Set<string>()

/* The longer side of a picture this makes is held in this range: small
   enough that a canvas sized from it stays cheap, large enough that a
   logo baked at its natural size (a 24 x 24 viewBox) is not blurred.
   A silhouette's 850 x 1250 sits inside it and keeps its own numbers. */
const MIN_SIDE = 300
const MAX_SIDE = 2048

/* A length attribute: undefined when absent, NaN when it is not plain
   pixels (a percent, or any other unit), else the number. */
function lengthOf(v: string | null): number | undefined {
  if (v == null || !v.trim()) return undefined
  const m = /^\s*(\d*\.?\d+(?:e[+-]?\d+)?)\s*(?:px)?\s*$/i.exec(v)
  return m ? Number(m[1]) : NaN
}

/* The size to write onto the root, or null to leave the picture alone. */
function sizeFor(svg: Element): [number, number] | null {
  const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number)
  if (vb.length !== 4 || !vb.every(Number.isFinite)) return null
  const vw = vb[2]
  const vh = vb[3]
  if (!(vw > 0) || !(vh > 0)) return null
  const w = lengthOf(svg.getAttribute('width'))
  const h = lengthOf(svg.getAttribute('height'))
  if (Number.isNaN(w) || Number.isNaN(h)) return null
  /* Both given: the picture has its own size already. */
  if (w !== undefined && h !== undefined) return null
  const W = w !== undefined ? w : h !== undefined ? (h * vw) / vh : vw
  const H = h !== undefined ? h : w !== undefined ? (w * vh) / vw : vh
  if (!(W > 0) || !(H > 0)) return null
  const big = Math.max(W, H)
  const s = big < MIN_SIDE ? MIN_SIDE / big : big > MAX_SIDE ? MAX_SIDE / big : 1
  return [Math.max(1, Math.round(W * s)), Math.max(1, Math.round(H * s))]
}

/* The file's text, read in the encoding its XML declaration names (the
   copy is written out as UTF-8, so a Latin-1 file would otherwise lose
   its accents). */
function textOf(buf: ArrayBuffer): string {
  const head = new Uint8Array(buf, 0, Math.min(buf.byteLength, 200))
  let s = ''
  for (let i = 0; i < head.length; i++) s += String.fromCharCode(head[i])
  const m = /^\s*<\?xml[^>]*?encoding\s*=\s*["']([\w.:-]+)["']/i.exec(s)
  try {
    return new TextDecoder(m ? m[1] : 'utf-8').decode(buf)
  } catch {
    return new TextDecoder().decode(buf)
  }
}

/* The sized copy as SVG text, or null when there is nothing to do. */
async function sizedText(url: string): Promise<string | null> {
  const res = await fetch(url, { cache: 'force-cache' })
  const type = res.headers.get('content-type') || ''
  if (!res.ok || !/^\s*image\/svg\+xml\b/i.test(type)) {
    /* not an SVG: the body is not wanted */
    res.body?.cancel().catch(() => undefined)
    return null
  }
  const doc = new DOMParser().parseFromString(textOf(await res.arrayBuffer()), 'image/svg+xml')
  const root = doc.documentElement
  if (!root || root.localName !== 'svg' || root.namespaceURI !== 'http://www.w3.org/2000/svg') return null
  if (doc.getElementsByTagName('parsererror').length) return null
  const size = sizeFor(root)
  if (!size) return null
  root.setAttribute('width', String(size[0]))
  root.setAttribute('height', String(size[1]))
  return new XMLSerializer().serializeToString(doc)
}

/* DECODED BEFORE IT IS HANDED ON. `onload` only says the bytes are here.
   Firefox decodes a picture on the main thread the first time it is drawn,
   5.8 ms a card measured, and `decode()` does that on the decoder's own
   thread first, leaving 0.8 ms for the draw (2026-12-14). Chrome measured
   the same either way. A picture that will not decode is handed on as it
   is, which is what the draw got before. */
function decoded(img: HTMLImageElement, use: (img: HTMLImageElement) => void): void {
  if (typeof img.decode !== 'function') {
    use(img)
    return
  }
  img.decode().then(
    () => use(img),
    () => use(img),
  )
}

/* Hands `use` the picture to draw for `img`, which has loaded from `url`:
   `img` itself, decoded, unless it is an SVG with only a viewBox, in which
   case a sized copy of it a moment later. `use` is called exactly once
   either way, and any failure hands it `img` as before. */
export function sizedPicture(
  img: HTMLImageElement,
  url: string,
  use: (img: HTMLImageElement) => void,
): void {
  if ((img.naturalWidth !== 300 && img.naturalHeight !== 150) || plain.has(url)) {
    decoded(img, use)
    return
  }
  const asLoaded = (): void => {
    /* asked once: a fetch that failed is not tried again on every load */
    plain.add(url)
    decoded(img, use)
  }
  sizedText(url).then((text) => {
    if (text === null) return asLoaded()
    const out = new Image()
    out.decoding = 'async'
    out.onload = () => use(out.naturalWidth && out.naturalHeight ? out : img)
    out.onerror = asLoaded
    out.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text)
  }, asLoaded)
}

/* The same, as a promise, for a caller that awaits its picture. */
export function sizedPictureAsync(img: HTMLImageElement, url: string): Promise<HTMLImageElement> {
  return new Promise((resolve) => sizedPicture(img, url, resolve))
}
