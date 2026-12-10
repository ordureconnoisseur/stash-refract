/* THE SCENE CODE, for both canvas scene cards: the /scenes grid (plate.ts)
   and the home page rows (pages-front/src/scene-plate.ts).

   Stash's scene `code` is a customiser item, off by default, with three
   places, and the DOM card draws it in CSS ("Scene code" in
   11_misc_tail.css). This file is the canvas half's arithmetic and words,
   and nothing else: no canvas and no Pixi, so a unit test can run it under
   node, and both bakes read the same answers rather than two copies of them.

   - BEFORE THE TITLE: the code opens the title line, a step dimmer, and the
     title gets what is left. The title shortens; the code never does.
   - BESIDE THE COUNTS: a pill drawn like the duration pill at the left end of
     the counts, which shortens with an ellipsis before it would run into the
     performer circles.
   - INSTEAD OF THE TITLE: the code in the title's place and style, on a scene
     that has one. A scene without one keeps its title.

   A scene with no code draws nothing extra anywhere. */

export type CodePlace = 'before' | 'pill' | 'instead'

export interface CodeConfig {
  /** `refract-sc-hide-code` is absent: the item is on */
  showCode: boolean
  /** the place class refract.js sets; `before` has none, being the default */
  codePlace: CodePlace
  /** the title line is hidden, and the code before or instead of it with it */
  hideTitle: boolean
}

/** Read the item off the body classes, which refract.js owns. */
export function readCodeConfig(has: (cls: string) => boolean): { showCode: boolean; codePlace: CodePlace } {
  return {
    showCode: !has('refract-sc-hide-code'),
    codePlace: has('refract-sc-code-pill') ? 'pill' : has('refract-sc-code-instead') ? 'instead' : 'before',
  }
}

/** The code the card draws in `place`, or '' when it draws none there. The
    two title-line places live on the title line, so a hidden title takes
    them with it, exactly as the DOM card's hidden heading does. */
export function codeAt(code: string | null | undefined, cfg: CodeConfig, place: CodePlace): string {
  if (!cfg.showCode || cfg.codePlace !== place) return ''
  if (place !== 'pill' && cfg.hideTitle) return ''
  return String(code ?? '').trim()
}

/** The words on the title line, as the DOM heading reads them. */
export function headingText(title: string, code: string | null | undefined, cfg: CodeConfig): string {
  const before = codeAt(code, cfg, 'before')
  if (before) return before + ' ' + title
  const instead = codeAt(code, cfg, 'instead')
  if (instead) return instead
  return title
}

/** The card link's accessible name: the title line, and a pill's code after
    it, so a screen reader hears the code wherever the card draws it. */
export function cardLabel(title: string, code: string | null | undefined, cfg: CodeConfig): string {
  const pill = codeAt(code, cfg, 'pill')
  const head = headingText(title, code, cfg)
  return pill ? head + ', ' + pill : head
}

/* The DOM span's own look, in 11_misc_tail.css: weight 600, 66% white,
   0.02em tracking, and after it a no-break space plus a 2.5px margin, which is
   the gap to the title. */
export const CODE_WEIGHT = 600
export const CODE_ALPHA = 0.66
export const CODE_TRACK = 0.02 /* em */
export const CODE_MARGIN = 2.5 /* px, after the no-break space */
/* The pill's `max-width`. */
export const CODE_PILL_MAX = 110

export interface CodeLine {
  codeX: number
  /** how much of the line the code takes: all of it it needs, up to the line */
  codeW: number
  titleX: number
  /** what is left for the title, never negative */
  titleRoom: number
}

/** Before the title: the code keeps its whole width, then the gap, then the
    title gets the rest of the line. The code is clipped only if it is wider
    than the whole line on its own. */
export function codeLine(left: number, maxW: number, codeW: number, gap: number): CodeLine {
  const cw = Math.max(0, Math.min(codeW, maxW))
  const titleX = left + cw + gap
  return { codeX: left, codeW: cw, titleX, titleRoom: Math.max(0, left + maxW - titleX) }
}

/** The right edge of the performer circles: `count` faces at `pitch`, at most
    `max` of them, and the overflow chip after the last when there are more.
    The row's own left when it draws none. */
export function avatarRowRight(
  x0: number,
  count: number,
  pitch: number,
  size: number,
  max: number,
  moreSize: number,
): number {
  const n = Math.min(Math.max(0, count), max)
  if (n <= 0) return x0
  let right = x0 + (n - 1) * pitch + size
  if (count > max && moreSize > 0) right = Math.max(right, x0 + max * pitch + moreSize)
  return right
}

/** Where the code pill goes: at the left end of the counts, `gap` before the
    first of them (or ending at the counts' right edge when there are none),
    as wide as its text up to the cap, and narrower when the circles leave
    less room than that. Null when not even its padding and an ellipsis fit,
    rather than a pill drawn over a face.

    `clusterLeft` is the left edge of the other pills, `leftLimit` the circles'
    right edge plus the counts' own left margin. */
export function codePillSlot(
  clusterLeft: number,
  hasOthers: boolean,
  gap: number,
  leftLimit: number,
  natural: number,
  minW: number,
): { x: number; w: number } | null {
  const right = hasOthers ? clusterLeft - gap : clusterLeft
  const w = Math.min(natural, CODE_PILL_MAX, right - leftLimit)
  if (!(w >= minW)) return null
  return { x: right - w, w }
}
