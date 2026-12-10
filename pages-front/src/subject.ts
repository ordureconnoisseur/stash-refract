/* What a card on this page is, and how it is read out of the props Stash
   already computed.

   NOTHING here queries. The row override is handed Stash's own card elements
   as `children`, each one a React element whose props carry the entity Stash's
   query returned plus the objects it built around it (the scene queue, the
   card index). Reading those props is reading the props Stash passed, which is
   rule 4 of the lane template; the elements are never rendered, so no hook in
   them ever runs and none of their DOM is built.

   That is also why there is no second query on this page. The row components
   above us (`SceneRecommendationRow` and friends) each run their own filtered
   query exactly as they do today; we replace what is done with the RESULT. */

import type { PlateSubject } from '../../grid/src/plate'

export interface SceneFile {
  duration?: number | null
  width?: number | null
  height?: number | null
  path?: string | null
}

export interface CardPerformer {
  id: string
  name: string
  image_path?: string | null
}

export interface SceneSubject {
  id: string
  title?: string | null
  date?: string | null
  rating100?: number | null
  o_counter?: number | null
  /* Stash's `SlimSceneDataFragment.paths` in full, as far as this page reads
     it. The cover was the only one the card drew; the hover preview needs
     the preview file and the scrubber needs the VTT, and BOTH ARE ALREADY
     IN THE PROPS Stash passed, on the same object the cover came from. No
     second query: rule 4 of the lane template holds. */
  paths?: {
    screenshot?: string | null
    /** the concatenated preview file the hover plays */
    preview?: string | null
    /** the sprite sheet's WebVTT index, absent when none was generated */
    vtt?: string | null
  } | null
  studio?: { id: string; name: string; image_path?: string | null } | null
  /** Stash's scene code, in its own `SlimSceneData` */
  code?: string | null
  performers?: CardPerformer[]
  tags?: { id: string }[]
  files?: SceneFile[]
  /** filled in by us from Stash's own SceneQueue, never composed by hand */
  href: string
}

export interface PerformerSubject extends PlateSubject {
  favorite?: boolean | null
  image_path?: string | null
  /* Stash's PerformerData carries these from 0.28; the card crop is read
     from them (grid/src/cardPictures.ts) */
  custom_fields?: Record<string, unknown> | null
  href: string
}

export type Subject = SceneSubject | PerformerSubject

export function isScene(s: Subject): s is SceneSubject {
  return (s as SceneSubject).href.indexOf('/scenes/') === 0
}

/* Stash's `objectTitle`: the title if there is one, else the first file's
   basename. Reproduced rather than imported because `src/core/files` is not on
   the plugin API; it is four lines and it is what the card shows. */
export function sceneTitle(s: SceneSubject): string {
  if (s.title) return s.title
  const p = s.files?.[0]?.path
  if (!p) return ''
  const cut = Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\'))
  return cut >= 0 ? p.slice(cut + 1) : p
}

/* Stash's TextUtils.secondsToTimestamp, to the same shape the card shows:
   m:ss under an hour, h:mm:ss over it. */
export function timestamp(seconds: number | null | undefined): string | null {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return null
  /* Stash truncates; a rounded 36:30.6 reads 36:31 beside a DOM card that
     says 36:30. */
  const total = Math.floor(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const two = (n: number): string => (n < 10 ? '0' + n : String(n))
  if (h > 0) return h + ':' + two(m) + ':' + two(s)
  return m + ':' + two(s)
}

/* ── reading Stash's card elements ──────────────────────────────────────
   A React element is `{ type, key, props }`. We look at props only, and we
   answer "no" for anything we do not recognise, which is what puts the row
   back on Stash's own carousel rather than drawing a guess. */

interface ElementLike {
  props?: Record<string, unknown>
}

interface QueueLike {
  makeLink: (id: string, opts: { sceneIndex?: number; continue?: boolean }) => string
}

function propsOf(el: unknown): Record<string, unknown> | null {
  if (!el || typeof el !== 'object') return null
  const p = (el as ElementLike).props
  return p && typeof p === 'object' ? p : null
}

export function readScene(el: unknown, continuePlaylist: boolean): SceneSubject | null {
  const props = propsOf(el)
  const scene = props?.scene as SceneSubject | undefined
  if (!scene || typeof scene.id !== 'string') return null
  const queue = props?.queue as QueueLike | undefined
  const index = typeof props?.index === 'number' ? (props.index as number) : undefined
  let href = '/scenes/' + scene.id
  if (queue && typeof queue.makeLink === 'function') {
    try {
      href = queue.makeLink(scene.id, { sceneIndex: index, continue: continuePlaylist })
    } catch {
      /* a queue that cannot make a link is a plain scene link */
    }
  }
  return { ...scene, href }
}

export function readPerformer(el: unknown): PerformerSubject | null {
  const props = propsOf(el)
  const p = props?.performer as PerformerSubject | undefined
  if (!p || typeof p.id !== 'string') return null
  return { ...p, href: '/performers/' + p.id }
}
