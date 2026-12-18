/* PICTURES RESIZED OFF THE MAIN THREAD.

   A card picture used to arrive as a full-size <img>, and the bake drew it
   down to the card with one drawImage on the main thread: the decode of a
   1000x1500 JPEG and its resample, 4 to 6 ms a card in Chrome and Firefox
   (refract-notes/speed-2026-12 REPORT item 6), on the thread the page's
   scrolling and taps wait on. Here the file is fetched as bytes and
   createImageBitmap decodes AND resizes it to the card's own pixel size on
   the browser's image threads; the bake then copies it 1:1.

   What it may not change is the look. Measured on the same photo into the
   same 480x720 box (refract-notes/resize-look-2026-12), mean edge strength:

                       today's drawImage   'medium'   'low'
     Chrome 156             6.27             7.09      8.51
     Firefox 163            8.52             8.12      8.51
     WebKit 2.54            8.51             8.51      8.51   (pixel-identical)

   So Firefox takes 'low', which is its drawImage, and the others 'medium':
   WebKit (Safari) draws exactly what it drew before and Chrome a touch
   sharper, closer to the <img> the DOM card shows.

   Anything this cannot do cleanly is handed back as null and the caller
   loads an <img> as before: no createImageBitmap or fetch, another origin,
   an SVG (Stash's silhouettes), a file whose size the header does not give,
   a box the picture would have to be ENLARGED for (a bitmap bigger than the
   file), and a browser that ignores the resize and returns the full size
   (checked, never assumed). The bitmap is the caller's to close once drawn:
   1.28.1's decoded pictures that nobody let go of took lite mode to 1 GB. */

export interface Prepared {
  bmp: ImageBitmap
  /** the part of the bitmap that fills the box, in the bitmap's pixels */
  sx: number
  sy: number
  sw: number
  sh: number
  /** the box it was resized for, in device pixels: a bake into a canvas of
      any other size is a picture made for a card size the grid has left */
  boxW: number
  boxH: number
}

const CAN = typeof createImageBitmap === 'function' && typeof fetch === 'function'

const QUALITY: ResizeQuality = /* @__PURE__ */ (() => {
  try {
    return /\bFirefox\//.test(navigator.userAgent) ? 'low' : 'medium'
  } catch {
    return 'medium'
  }
})()

function sameOrigin(url: string): boolean {
  try {
    return new URL(url, window.location.href).origin === window.location.origin
  } catch {
    return false
  }
}

/* Width and height from the file's own header, EXIF orientation applied
   (5 to 8 swap the two), because Stash's CSP (img-src data: *) refuses an
   <img> of a blob: URL to ask. JPEG, PNG, GIF and WebP; anything else is
   null and goes the <img> way. */
export async function headerSize(blob: Blob): Promise<[number, number] | null> {
  const b = new DataView(await blob.slice(0, 131072).arrayBuffer())
  const n = b.byteLength
  if (n < 30) return null
  const u8 = (i: number): number => b.getUint8(i)
  if (u8(0) === 0x89 && u8(1) === 0x50) return [b.getUint32(16), b.getUint32(20)]
  if (u8(0) === 0x47 && u8(1) === 0x49) return [b.getUint16(6, true), b.getUint16(8, true)]
  if (u8(0) === 0x52 && u8(8) === 0x57 && u8(9) === 0x45) {
    const tag = String.fromCharCode(u8(12), u8(13), u8(14), u8(15))
    if (tag === 'VP8 ') return [b.getUint16(26, true) & 0x3fff, b.getUint16(28, true) & 0x3fff]
    if (tag === 'VP8L') {
      const v = b.getUint32(21, true)
      return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]
    }
    if (tag === 'VP8X') return [1 + (u8(24) | (u8(25) << 8) | (u8(26) << 16)), 1 + (u8(27) | (u8(28) << 8) | (u8(29) << 16))]
    return null
  }
  if (u8(0) !== 0xff || u8(1) !== 0xd8) return null
  let orient = 1
  for (let i = 2; i + 9 < n; ) {
    if (u8(i) !== 0xff) {
      i++
      continue
    }
    const m = u8(i + 1)
    const len = b.getUint16(i + 2)
    if (m === 0xe1 && i + 10 < n && b.getUint32(i + 4) === 0x45786966) {
      const t = i + 10
      const le = b.getUint16(t) === 0x4949
      const ifd = t + b.getUint32(t + 4, le)
      if (ifd + 2 < n) {
        const cnt = b.getUint16(ifd, le)
        for (let k = 0; k < cnt && ifd + 2 + k * 12 + 10 < n; k++) {
          const e = ifd + 2 + k * 12
          if (b.getUint16(e, le) === 0x0112) orient = b.getUint16(e + 8, le)
        }
      }
    }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      const h = b.getUint16(i + 5)
      const w = b.getUint16(i + 7)
      return orient >= 5 && orient <= 8 ? [h, w] : [w, h]
    }
    i += 2 + len
  }
  return null
}

/** Where, inside a picture of iw x ih, the box takes its pixels from,
    in the picture's own pixels: [x, y, w, h]. */
export type Region = (iw: number, ih: number) => [number, number, number, number]

/**
 * `url` fetched and decoded at the size that puts `region` of it into a
 * boxW x boxH device-pixel box, or null to load an <img> instead (see above).
 */
export async function prepareFit(url: string, boxW: number, boxH: number, region: Region): Promise<Prepared | null> {
  if (!CAN || !sameOrigin(url) || url.indexOf('default=true') >= 0) return null
  let blob: Blob
  try {
    const r = await fetch(url, { credentials: 'same-origin' })
    if (!r.ok) return null
    blob = await r.blob()
  } catch {
    return null
  }
  if (/svg/i.test(blob.type)) return null
  let dims: [number, number] | null = null
  try {
    dims = await headerSize(blob)
  } catch {
    dims = null
  }
  if (!dims || dims[0] < 1 || dims[1] < 1) return null
  const [iw, ih] = dims
  const [rx, ry, rw, rh] = region(iw, ih)
  if (rw <= 0 || rh <= 0) return null
  /* the region's width is to become the box's: one scale for both axes, as
     drawImage's cover-fit uses */
  const k = Math.max(boxW / rw, boxH / rh)
  if (!(k > 0) || k >= 1) return null
  const bw = Math.max(1, Math.round(iw * k))
  const bh = Math.max(1, Math.round(ih * k))
  let bmp: ImageBitmap
  try {
    bmp = await createImageBitmap(blob, {
      resizeWidth: bw,
      resizeHeight: bh,
      resizeQuality: QUALITY,
      imageOrientation: 'from-image',
    })
  } catch {
    return null
  }
  if (bmp.width !== bw || bmp.height !== bh) {
    bmp.close()
    return null
  }
  return { bmp, sx: rx * k, sy: ry * k, sw: rw * k, sh: rh * k, boxW, boxH }
}
