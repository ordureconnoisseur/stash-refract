/* Country flags, in the mode where the customiser asks for one.

   Stash draws a flag with `flag-icons`: a `<span class="fi fi-us">` whose
   picture is a CSS background-image. Nothing in the class name says where
   that file lives, and the path has changed between flag-icons releases.

   So the mechanism is READ OFF THE DOM rather than guessed (section 7.11):
   one throwaway span per code, `getComputedStyle().backgroundImage`, and the
   url out of it. If the stylesheet is not loaded, or the code has no flag,
   the answer is null and the caller falls back to the country's name, which
   is what the DOM card does too.

   The image is then decoded once and cached, because a plate bake is
   synchronous and cannot await anything. A code seen for the first time
   bakes without its flag and is re-baked when the picture lands. */

import { sizedPicture } from './svgSize'

const urls = new Map<string, string | null>()
const images = new Map<string, HTMLImageElement | null>()
const pending = new Set<string>()
let probe: HTMLSpanElement | null = null

function flagUrl(code: string): string | null {
  const key = code.toLowerCase()
  const hit = urls.get(key)
  if (hit !== undefined) return hit
  let url: string | null = null
  try {
    if (!probe) {
      probe = document.createElement('span')
      probe.setAttribute(
        'style',
        'position:absolute;left:-9999px;top:0;width:1px;height:1px;',
      )
      document.body.appendChild(probe)
    }
    probe.className = 'fi fi-' + key
    const bg = getComputedStyle(probe).backgroundImage
    const m = /url\((['"]?)(.*?)\1\)/.exec(bg)
    if (m && m[2] && m[2] !== 'none') url = m[2]
  } catch {
    url = null
  }
  urls.set(key, url)
  return url
}

/* Returns the decoded flag if it is already in hand. Otherwise it starts the
   decode and calls back once, so the card can be re-baked with its flag. */
export function flagImage(
  code: string | null | undefined,
  onReady: () => void,
): HTMLImageElement | null {
  if (!code) return null
  const key = code.toLowerCase()
  const have = images.get(key)
  if (have !== undefined) return have
  if (pending.has(key)) return null
  const url = flagUrl(key)
  if (!url) {
    images.set(key, null)
    return null
  }
  pending.add(key)
  const img = new Image()
  img.decoding = 'async'
  /* A flag-icons flag is an SVG with only a viewBox, which Firefox draws
     squeezed unless it is handed a sized copy: svgSize.ts. */
  img.onload = () =>
    sizedPicture(img, url, (pic) => {
      pending.delete(key)
      images.set(key, pic)
      onReady()
    })
  img.onerror = () => {
    pending.delete(key)
    images.set(key, null)
  }
  img.src = url
  return null
}

export function disposeFlags(): void {
  probe?.remove()
  probe = null
}
