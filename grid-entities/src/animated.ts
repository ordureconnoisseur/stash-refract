/* ── Tag pictures that move ───────────────────────────────────────────────

   A tag's picture can be an animated GIF, WebP or PNG, or a video: Stash
   stores whatever bytes it is given and serves them with the type it sniffs
   (`http.DetectContentType`), and the "Find Marker For Tag Images" plugin
   sets marker preview videos as tag pictures on purpose. Stock Stash shows
   the picture in an `<img>`, where a GIF plays, and the "Tag Video" plugin
   swaps that `<img>` for a `<video>`. The canvas grid baked every picture to
   a still texture, so a GIF froze on its first frame and a video, which an
   `Image` cannot load at all, left the card empty.

   So the tag grid asks for its pictures with `fetch` rather than an `Image`,
   which gives it the type and the bytes from the ONE request it always made.
   A still picture then goes on exactly as before, through an object URL. A
   video, or an image whose bytes say it has more than one frame, is shown
   by an element of the page under the canvas instead (anim.ts), through a
   hole cut in that card's frame.

   The bytes are read only as far as needed: a GIF's blocks up to its second
   image, a WebP's first chunk, a PNG's chunks up to its first image data. */

export type Moving = 'video' | 'image'

/** Whether a response of this type has to be read to know whether it moves.
    A JPEG, an SVG or anything else is a still without looking. */
export function mayAnimate(type: string): boolean {
  const t = type.toLowerCase().split(';')[0].trim()
  return t === 'image/gif' || t === 'image/webp' || t === 'image/png' || t === 'image/apng'
}

export function isAnimatedImage(b: Uint8Array): boolean {
  if (b.length < 12) return false
  /* GIF87a / GIF89a */
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return gifFrames(b) > 1
  /* RIFF....WEBP */
  if (
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  ) {
    return webpAnimated(b)
  }
  /* \x89PNG\r\n\x1a\n */
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return pngAnimated(b)
  return false
}

/* Counts image descriptors, stopping at two. A GIF is a header, a screen
   descriptor with an optional global colour table, then blocks: 0x21
   extensions and 0x2c images, each followed by length-prefixed sub-blocks,
   until the 0x3b trailer. */
function gifFrames(b: Uint8Array): number {
  let p = 13
  if (b.length < p) return 0
  if (b[10] & 0x80) p += 3 * (1 << ((b[10] & 0x07) + 1))
  let frames = 0
  const skipSubBlocks = (): boolean => {
    while (p < b.length) {
      const n = b[p]
      p += 1
      if (n === 0) return true
      p += n
    }
    return false
  }
  while (p < b.length) {
    const tag = b[p]
    if (tag === 0x2c) {
      frames++
      if (frames > 1) return frames
      if (p + 10 > b.length) return frames
      const packed = b[p + 9]
      p += 10
      if (packed & 0x80) p += 3 * (1 << ((packed & 0x07) + 1))
      p += 1 /* LZW minimum code size */
      if (!skipSubBlocks()) return frames
    } else if (tag === 0x21) {
      p += 2
      if (!skipSubBlocks()) return frames
    } else {
      return frames
    }
  }
  return frames
}

/* An animated WebP is the extended form: its first chunk is VP8X, whose
   flags byte carries the animation bit (0x02), and it holds an ANIM chunk.
   Either says so. */
function webpAnimated(b: Uint8Array): boolean {
  if (b.length < 21) return false
  const isVP8X = b[12] === 0x56 && b[13] === 0x50 && b[14] === 0x38 && b[15] === 0x58
  if (!isVP8X) return false
  return (b[20] & 0x02) !== 0
}

/* An APNG carries an acTL chunk before its first IDAT, with the number of
   frames as its first four bytes. One frame is a still. */
function pngAnimated(b: Uint8Array): boolean {
  let p = 8
  while (p + 8 <= b.length) {
    const len = ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0
    const type = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7])
    if (type === 'IDAT') return false
    if (type === 'acTL') {
      if (p + 12 > b.length) return false
      const n = ((b[p + 8] << 24) | (b[p + 9] << 16) | (b[p + 10] << 8) | b[p + 11]) >>> 0
      return n > 1
    }
    p += 12 + len
  }
  return false
}
