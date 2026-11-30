/* ── card pictures (1.26) ────────────────────────────────────────────────
   A performer can keep a crop for the card's front (`refract_front`) and
   for its back (`crop` and `img` inside `refract_back`), and the front can
   name a different picture for the card only (`path`). The contract is in
   refract-notes/card-pictures-1.26.md and refract.js draws it on every DOM
   card; this is the same reading for the canvases, so a card drawn by the
   WebGL grid or the front page shows exactly what the DOM card shows.

   The canvases already hold each performer's `custom_fields` (Stash's
   PerformerData fragment carries them from 0.28), so nothing is fetched
   here. What the props cannot know is a save made a moment ago: the sheet
   announces it on `refract:card-pictures`, and what was announced wins
   over the props for that performer until the props move on from what
   they held when it came (see `announced` below).

   `crop` is [x, y, w, h] as fractions of the picture's natural size and
   `img` is the natural size it was cut from. A picture that loads at any
   other size has been replaced since: the crop is STALE and the card is
   drawn as it is drawn without one. */

export const FRONT_FIELD = 'refract_front'
export const BACK_FIELD = 'refract_back'
export const CARD_PICTURES_EVENT = 'refract:card-pictures'

export type CropRect = [number, number, number, number]

export interface CardPicture {
  /** another picture for this face, host-relative; '' means the performer's own */
  path: string
  crop: CropRect | null
  img: [number, number] | null
}

type CustomFields = Record<string, unknown> | null | undefined

function obj(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null
  try {
    const o = typeof raw === 'string' ? JSON.parse(raw) : raw
    return o && typeof o === 'object' ? (o as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/* The smallest crop anybody cut: each side at least 1% of the picture's.
   Anything smaller would blow a few pixels up to a whole card, so it is
   read as no crop. Same floor as the sheet's validCrop and refract.js's
   refractPicCrop. */
export const MIN_CROP = 0.01

/* `crop` and `img` together, or neither. Clamped into the picture: the
   contract promises fractions in [0,1], and a renderer still has to survive
   a value that rounding pushed a hair outside. */
function cropOf(o: Record<string, unknown> | null): { crop: CropRect; img: [number, number] } | null {
  const c = o?.crop
  const im = o?.img
  if (!Array.isArray(c) || !Array.isArray(im) || c.length !== 4 || im.length !== 2) return null
  let [x, y, w, h] = c.map(Number)
  const W = Math.round(Number(im[0]))
  const H = Math.round(Number(im[1]))
  if (![x, y, w, h].every(Number.isFinite) || !(W > 0) || !(H > 0)) return null
  x = Math.min(Math.max(x, 0), 1)
  y = Math.min(Math.max(y, 0), 1)
  w = Math.min(w, 1 - x)
  h = Math.min(h, 1 - y)
  if (!(w >= MIN_CROP - 1e-6) || !(h >= MIN_CROP - 1e-6)) return null
  return { crop: [x, y, w, h], img: [W, H] }
}

/* refract.js's `refractRelPath`: this host's own URLs are kept
   host-relative so a library reached over another address still
   resolves them. */
export function relPath(u: string): string {
  try {
    const here = window.location.origin
    if (here && u.indexOf(here + '/') === 0) return u.slice(here.length)
  } catch {
    /* no window: as given */
  }
  return u
}

function pathOf(o: Record<string, unknown> | null): string {
  const p = o?.path
  return typeof p === 'string' && p.trim() ? relPath(p.trim()) : ''
}

export function parseFront(raw: unknown): CardPicture | null {
  const o = obj(raw)
  const path = pathOf(o)
  const c = cropOf(o)
  if (!path && !c) return null
  return { path, crop: c ? c.crop : null, img: c ? c.img : null }
}

export function parseBack(raw: unknown): CardPicture | null {
  const o = obj(raw)
  const path = pathOf(o)
  if (!path) return null
  const c = cropOf(o)
  return { path, crop: c ? c.crop : null, img: c ? c.img : null }
}

/* What a save announced, and when to stop believing it over the props.

   The props win again once they hold something other than what they held
   when the save was announced (`base`): props that differ from that were
   fetched after it, whether they caught up with the save or someone
   changed the performer since in another tab or in Stash's edit form.
   `seen` is the last pair of raw values the props handed over for each
   performer, kept by reference, so the comparison costs nothing for a
   performer nobody saved. refract.js's refractPicHeard is the same rule. */
interface Heard {
  front: CardPicture | null
  back: CardPicture | null
  /** the announced value, as compared */
  sig: string
  /** the props' value when it was announced; null when no props had been seen */
  base: string | null
  /** the raw values last compared, so the same props are not compared twice */
  raw: [unknown, unknown] | null
}
const heard = new Map<string, Heard>()
const seen = new Map<string, [unknown, unknown]>()
const hearers = new Set<(id: string) => void>()

function valueSig(front: unknown, back: unknown): string {
  try {
    return JSON.stringify([parseFront(front), parseBack(back)])
  } catch {
    return ''
  }
}

function announced(id: string | number | null | undefined, cf: CustomFields): Heard | undefined {
  if (id == null) return undefined
  const key = String(id)
  const h = heard.get(key)
  if (!cf) return h
  const f = cf[FRONT_FIELD]
  const b = cf[BACK_FIELD]
  seen.set(key, [f, b])
  if (!h) return undefined
  if (h.raw && h.raw[0] === f && h.raw[1] === b) return h
  h.raw = [f, b]
  const sig = valueSig(f, b)
  let moved: boolean
  if (h.base === null) {
    /* No props had been seen before the save: the first that disagree
       with it are taken as the ones from before. */
    moved = sig === h.sig
    if (!moved) h.base = sig
  } else {
    moved = sig !== h.base
  }
  if (!moved) return h
  heard.delete(key)
  return undefined
}

try {
  window.addEventListener(CARD_PICTURES_EVENT, (e) => {
    const d = (e as CustomEvent).detail as { id?: unknown; front?: unknown; back?: unknown } | null
    if (!d || d.id == null) return
    const id = String(d.id)
    const was = seen.get(id)
    heard.set(id, {
      front: parseFront(d.front),
      back: parseBack(d.back),
      sig: valueSig(d.front, d.back),
      base: was ? valueSig(was[0], was[1]) : null,
      raw: null,
    })
    hearers.forEach((fn) => {
      try {
        fn(id)
      } catch {
        /* one listener's trouble is not the next one's */
      }
    })
  })
} catch {
  /* no window: nothing will be announced either */
}

/** Called with the performer id after every announced save. */
export function onCardPictures(fn: (id: string) => void): () => void {
  hearers.add(fn)
  return () => {
    hearers.delete(fn)
  }
}

export function frontOf(id: string | number | null | undefined, cf: CustomFields): CardPicture | null {
  const h = announced(id, cf)
  if (h) return h.front
  return cf ? parseFront(cf[FRONT_FIELD]) : null
}

export function backOf(id: string | number | null | undefined, cf: CustomFields): CardPicture | null {
  const h = announced(id, cf)
  if (h) return h.back
  return cf ? parseBack(cf[BACK_FIELD]) : null
}

/* One picture, however its URL is spelled: this host stripped, and one of
   Stash's own pictures is that picture whatever its `?t=` says (replaced
   by one of another size, the size check catches it). */
export function pictureKey(u: string | null | undefined): string {
  const r = relPath(String(u || ''))
  const m = r.match(/^\/(performer|scene|image|studio|tag|group|movie)\/(\d+)\/(\w+)(?:[?#]|$)/)
  return m ? m[1] + '/' + m[2] + '/' + m[3] : r
}

export function samePicture(a: string | null | undefined, b: string | null | undefined): boolean {
  return !!a && !!b && pictureKey(a) === pictureKey(b)
}

/* The front's picture and crop for a card whose own picture is `own`. */
export function frontPicture(
  id: string | number | null | undefined,
  cf: CustomFields,
  own: string | null | undefined,
): { url: string; pic: CardPicture | null } | null {
  const f = frontOf(id, cf)
  if (f?.path && !samePicture(f.path, own)) return { url: f.path, pic: f.crop ? f : null }
  if (f?.crop && own) return { url: own, pic: f }
  return own ? { url: own, pic: null } : null
}

/* THE BACK'S CROP for a back showing `url`. A back that names its picture
   uses its own crop for that picture or none ("Same as the front" saved
   after Reset is the whole picture, as the sheet showed it). Only the
   DEFAULT back (no pick at all) borrows the FRONT's crop, and only when it
   shows the very picture the front crops: the back is anchored where the
   front is so the same photograph does not move when the card turns, and a
   crop is where the front now sits. Anything else is drawn as it always
   was. refract.js's refractPicBackCrop is the same rule. */
export function backCrop(
  id: string | number | null | undefined,
  cf: CustomFields,
  url: string | null | undefined,
  portrait: string | null | undefined,
): CardPicture | null {
  if (!url) return null
  const b = backOf(id, cf)
  if (b) return b.crop && samePicture(b.path, url) ? b : null
  const f = frontOf(id, cf)
  const frontUrl = f?.path || portrait || (id != null ? '/performer/' + id + '/image' : '')
  if (f?.crop && samePicture(url, frontUrl)) return f
  return null
}

/* The part of a picture to draw into a box of aspect `aspect` (width over
   height): exactly the crop rectangle when the box has its shape, otherwise
   the crop cover-fitted into the box and centred, which is always inside
   the crop. null when there is no crop, or it was cut from a picture of
   another size (stale). */
export function cropSource(
  pic: CardPicture | null | undefined,
  nw: number,
  nh: number,
  aspect: number,
): [number, number, number, number] | null {
  if (!pic || !pic.crop || !pic.img || !nw || !nh) return null
  if (pic.img[0] !== nw || pic.img[1] !== nh) return null
  let sx = pic.crop[0] * nw
  let sy = pic.crop[1] * nh
  let sw = pic.crop[2] * nw
  let sh = pic.crop[3] * nh
  if (!(aspect > 0)) aspect = 2 / 3
  if (sw / sh > aspect) {
    const vw = sh * aspect
    sx += (sw - vw) / 2
    sw = vw
  } else {
    const vh = sw / aspect
    sy += (sh - vh) / 2
    sh = vh
  }
  return [sx, sy, sw, sh]
}

/* A picture from another site may be drawn on a canvas only when that
   site allows it. Drawn without asking, it taints the canvas and the WebGL
   upload throws, which stops the whole grid painting (measured: a front
   picked "from a link" froze every card). So a foreign picture is asked for
   with CORS: a site that allows it draws as any other picture, and one that
   refuses fails to load, which every caller already answers by drawing the
   card as it is drawn without that picture. This host's own pictures and
   data URLs are never tainting and are left as they were. */
export function canvasSafe(img: HTMLImageElement, url: string): void {
  try {
    if (/^(data|blob):/i.test(url)) return
    if (new URL(url, window.location.href).origin !== window.location.origin) img.crossOrigin = 'anonymous'
  } catch {
    /* an unreadable URL: as given */
  }
}

/* A key for a cache of drawn pictures: the URL, plus the crop when there
   is one, so two crops of one picture are two entries. */
export function pictureSig(url: string, pic: CardPicture | null | undefined): string {
  return pic && pic.crop && pic.img ? url + '#crop=' + pic.crop.join(',') + '@' + pic.img.join('x') : url
}
