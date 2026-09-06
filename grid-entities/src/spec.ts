/* The five card types, as data.

   One canvas grid draws all five. What differs between them is the frame
   metrics, the thumbnail box, and what the card says: that is this file, and
   nothing else in the bundle branches on the kind.

   EVERY NUMBER HERE WAS MEASURED off the live card at 1440x1000 with the
   theme deployed, at all four zoom levels, not read out of the CSS. P9, and
   the studio card is exactly why: Refract gives `.studio-card-header` an
   `aspect-ratio: 4/3`, and it has no effect, because Stash's own
   `.studio-card-header { height: 150px }` sets the height outright and an
   explicit height beats a ratio. Read from the source, the studio logo box
   is 4:3 and grows with the card. Measured, it is 150px at every zoom. */

import { rem } from './theme'

export type Kind = 'studio' | 'tag' | 'group' | 'gallery' | 'image'

export const KINDS: Kind[] = ['studio', 'tag', 'group', 'gallery', 'image']

/* Stash's own zoom tables, one per grid component. */
export const ZOOM_WIDTHS: Record<Kind, number[]> = {
  /* components/Studios/StudioCardGrid.tsx */
  studio: [280, 340, 420, 560],
  /* components/Tags/TagCardGrid.tsx */
  tag: [280, 340, 480, 640],
  /* components/Groups/GroupCardGrid.tsx */
  group: [210, 250, 300, 375],
  /* components/Galleries/GalleryCardGrid.tsx */
  gallery: [280, 340, 480, 640],
  /* components/Images/ImageCardGrid.tsx */
  image: [280, 340, 480, 640],
}

export const PATCH_POINT: Record<Kind, string> = {
  studio: 'StudioCardGrid',
  tag: 'TagCardGrid',
  group: 'GroupCardGrid',
  gallery: 'GalleryCardGrid',
  image: 'ImageCardGrid',
}

export const ROUTE: Record<Kind, string> = {
  studio: '/studios/',
  tag: '/tags/',
  group: '/groups/',
  gallery: '/galleries/',
  image: '/images/',
}

/* The prop Stash hands each grid its page in. */
export const ITEMS_PROP: Record<Kind, string> = {
  studio: 'studios',
  tag: 'tags',
  group: 'groups',
  gallery: 'galleries',
  image: 'images',
}

/* ── the frame ─────────────────────────────────────────────────────────
   Vertical stack of every card, measured:

     border + padTop + thumbPadTop + headerH + sectionH
       + (hr and the count row, if there is one)
       + padBottom + border

   which reproduces all five measured heights to a hundredth of a pixel:
   studio 285.89, tag 287.47, group 375.78, gallery 290.42, image 290.27. */
export interface Frame {
  /** the card's own 1px rim. Gallery and image cards have none: Refract
      sets `border: none !important` on both. */
  border: number
  /** the card's own padding. Studio and tag carry 20px all round; gallery,
      image and group carry none horizontally, which is why their thumbnail
      reaches so much closer to the card edge. */
  padX: number
  padTop: number
  padBottom: number
  thumbPadTop: number
  thumbPadX: number
  /** the rule above the count row carries a margin only on gallery cards */
  hrMarginY: number
  popsMarginBottom: number
}

/* Which of these are rem-derived and which are literal pixels was settled by
   dividing each by 14: 7 is 0.5rem, 11.9 is 0.85rem, 14 is 1rem, 9.8 is
   0.7rem. The card's own 20px padding is not a multiple of the 14px root and
   is treated as the literal it is; so are the count row's 24px height and
   its 10px bottom margin. */
export function frameFor(kind: Kind): Frame {
  switch (kind) {
    case 'studio':
    case 'tag':
      return {
        border: 1,
        padX: 20,
        padTop: 20,
        padBottom: 20,
        thumbPadTop: rem(0.5),
        thumbPadX: rem(0.5),
        hrMarginY: 0,
        popsMarginBottom: 10,
      }
    case 'group':
      return {
        border: 1,
        padX: 0,
        padTop: 0,
        padBottom: rem(1),
        thumbPadTop: rem(0.5),
        thumbPadX: rem(0.5),
        hrMarginY: 0,
        popsMarginBottom: 10,
      }
    case 'gallery':
      return {
        border: 0,
        padX: 0,
        padTop: 0,
        padBottom: rem(1),
        thumbPadTop: rem(0.5),
        thumbPadX: rem(0.85),
        hrMarginY: rem(0.7),
        popsMarginBottom: 0,
      }
    case 'image':
      return {
        border: 0,
        padX: 0,
        padTop: 0,
        padBottom: 0,
        thumbPadTop: rem(0.5),
        thumbPadX: rem(0.5),
        hrMarginY: 0,
        popsMarginBottom: 10,
      }
  }
}

/** The thumbnail box's width, inside the card. */
export function headerWidth(kind: Kind, cardW: number): number {
  const f = frameFor(kind)
  return Math.max(1, cardW - 2 * (f.border + f.padX + f.thumbPadX))
}

/** Its height. Studio is a fixed 150 at every zoom; the rest are ratios. */
export function headerHeight(kind: Kind, headerW: number): number {
  switch (kind) {
    case 'studio':
      return 150
    case 'tag':
      return headerW * (3 / 5)
    case 'group':
      return headerW * (3 / 2)
    case 'gallery':
    case 'image':
      return headerW * (3 / 4)
  }
}

/** The inner edge of the card's own box: where the rule and the count row
    start, and what the section's own padding is measured from. */
export function contentLeft(kind: Kind): number {
  const f = frameFor(kind)
  return f.border + f.padX
}

/** contain (a logo on a tile) or cover (a picture). */
export function thumbFit(kind: Kind): 'contain' | 'cover' {
  return kind === 'studio' ? 'contain' : 'cover'
}

/* ── type ──────────────────────────────────────────────────────────────
   Measured on the live card. The title is one size at every zoom and every
   card type; only the box it has to fit into changes. */
export const SECTION_PAD_TOP = () => rem(0.7)
export const SECTION_PAD_X = () => rem(0.85)
export const SECTION_PAD_BOTTOM = () => rem(0.6)

export const TITLE_SIZE = () => rem(0.92)
export const TITLE_LINE = () => rem(0.92) * 1.25
export const TITLE_TRACK = 0.07
export const TITLE_MARGIN = () => rem(0.25)
export const TITLE_LINES = 2

/** the muted caption rows: parent studio, sub-tag markers, date */
export const CAPTION_SIZE = () => rem(0.72)
export const CAPTION_LINE = () => rem(0.72) * 1.4

/** the free-text description on a tag, group, gallery or image card */
export const DESC_SIZE = () => rem(0.8)
export const DESC_LINE = () => rem(0.8) * 1.4
export const DESC_MARGIN = () => rem(0.4)

export const RULE_H = 1
export const POPS_H = 24
export const POPS_GAP = () => rem(0.5)
export const POPS_SIZE = () => rem(0.8)
export const POPS_ICON = () => rem(0.8) * 0.999

export const FONT_STACK = '"Albert Sans", system-ui, -apple-system, sans-serif'

/* ── what a card says ──────────────────────────────────────────────────
   One shape for all five types, so the plate baker never asks what kind it
   is drawing. */

export type ChipIcon =
  | 'scene'
  | 'image'
  | 'gallery'
  | 'group'
  | 'performer'
  | 'tag'
  | 'marker'
  | 'studio'
  | 'o'
  | 'organized'

export interface Chip {
  icon: ChipIcon
  value: string
}

export interface DetailRow {
  text: string
  /** caption rows are one line; a description clamps */
  size: number
  line: number
  marginBottom: number
  maxLines: number
}

export interface Described {
  id: string
  name: string
  imageUrl: string | null
  detail: DetailRow[]
  chips: Chip[]
  /** null where the type has no favourite at all */
  favourite: boolean | null
  /** the rating banner is not drawn yet; a rated subject falls back */
  rated: boolean
}

/* The props are Apollo cache objects and are FROZEN, so nothing below writes
   to one. That is the bug the performer grid found only when a real click
   was made: `p.favorite = next` threw, silently, inside a handler. */
export type Subject = Record<string, unknown>

function s(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null
}
function n(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0
}
function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : []
}
function len(v: unknown): number {
  return arr(v).length
}
function isRated(v: unknown): boolean {
  return typeof v === 'number' && Number.isFinite(v)
}

function caption(text: string): DetailRow {
  return { text, size: CAPTION_SIZE(), line: CAPTION_LINE(), marginBottom: 0, maxLines: 1 }
}
function description(text: string, maxLines: number): DetailRow {
  return { text, size: DESC_SIZE(), line: DESC_LINE(), marginBottom: DESC_MARGIN(), maxLines }
}
function dateRow(text: string): DetailRow {
  return { text, size: CAPTION_SIZE(), line: CAPTION_LINE(), marginBottom: 0, maxLines: 1 }
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? '1 ' + one : String(count) + ' ' + many
}

function push(chips: Chip[], icon: ChipIcon, value: number): void {
  if (value > 0) chips.push({ icon, value: String(value) })
}

/* Stash's `galleryTitle` and `imageTitle`: the record's own title, else the
   folder's basename, else the first file's basename. Reproduced rather than
   imported, because importing it would mean bundling Stash. */
function basename(path: string | null): string | null {
  if (!path) return null
  const parts = path.split(/[\\/]/)
  return parts[parts.length - 1] || null
}

function galleryTitle(g: Subject): string {
  const t = s(g.title)
  if (t) return t
  const folder = g.folder as Subject | null | undefined
  const fb = folder ? basename(s(folder.path)) : null
  if (fb) return fb
  const files = arr(g.files) as Subject[]
  if (files.length) {
    const b = basename(s(files[0].path))
    if (b) return b
  }
  return ''
}

function imageTitle(i: Subject): string {
  const t = s(i.title)
  if (t) return t
  const files = arr(i.visual_files) as Subject[]
  if (files.length) {
    const b = basename(s(files[0].path))
    if (b) return b
  }
  return ''
}

/* `showChildStudioContent` decides whether a studio's counts include its
   children's. It is Stash's own UI config; unread here, so the plain count
   is used and the `_all` variant is a known divergence when that setting is
   on. Recorded in the build log rather than guessed at. */
export function describe(kind: Kind, o: Subject): Described {
  const id = String(o.id ?? '')
  switch (kind) {
    case 'studio': {
      const detail: DetailRow[] = []
      const parent = o.parent_studio as Subject | null | undefined
      const parentName = parent ? s(parent.name) : null
      if (parentName) detail.push(caption('Part of ' + parentName))
      const children = len(o.child_studios)
      if (children > 0) detail.push(caption('Parent of ' + plural(children, 'Studio', 'Studios')))
      const chips: Chip[] = []
      push(chips, 'scene', n(o.scene_count))
      push(chips, 'group', n(o.group_count))
      push(chips, 'image', n(o.image_count))
      push(chips, 'gallery', n(o.gallery_count))
      push(chips, 'performer', n(o.performer_count))
      push(chips, 'tag', len(o.tags))
      push(chips, 'o', n(o.o_counter))
      if (o.organized === true) chips.push({ icon: 'organized', value: '' })
      return {
        id,
        name: s(o.name) ?? '',
        imageUrl: s(o.image_path),
        detail,
        chips,
        favourite: o.favorite === true,
        rated: isRated(o.rating100),
      }
    }
    case 'tag': {
      const detail: DetailRow[] = []
      const desc = s(o.description)
      if (desc) detail.push(description(desc, 2))
      const parents = arr(o.parents) as Subject[]
      if (parents.length === 1) {
        detail.push(caption('Sub-tag of ' + (s(parents[0].name) ?? '')))
      } else if (parents.length > 1) {
        detail.push(caption('Sub-tag of ' + plural(parents.length, 'Tag', 'Tags')))
      }
      const children = arr(o.children) as Subject[]
      if (children.length === 1) {
        detail.push(caption('Parent of ' + (s(children[0].name) ?? '')))
      } else if (children.length > 1) {
        detail.push(caption('Parent of ' + plural(children.length, 'Tag', 'Tags')))
      }
      const chips: Chip[] = []
      push(chips, 'scene', n(o.scene_count))
      push(chips, 'image', n(o.image_count))
      push(chips, 'gallery', n(o.gallery_count))
      push(chips, 'group', n(o.group_count))
      push(chips, 'marker', n(o.scene_marker_count))
      push(chips, 'performer', n(o.performer_count))
      push(chips, 'studio', n(o.studio_count))
      return {
        id,
        name: s(o.name) ?? '',
        imageUrl: s(o.image_path),
        detail,
        chips,
        favourite: o.favorite === true,
        /* tags carry no rating at all */
        rated: false,
      }
    }
    case 'group': {
      const detail: DetailRow[] = []
      const date = s(o.date)
      if (date) detail.push(dateRow(date))
      const syn = s(o.synopsis)
      if (syn) detail.push(description(syn, 3))
      const chips: Chip[] = []
      push(chips, 'scene', len(o.scenes))
      push(chips, 'tag', len(o.tags))
      push(chips, 'group', n(o.sub_group_count) + len(o.containing_groups))
      push(chips, 'o', n(o.o_counter))
      return {
        id,
        name: s(o.name) ?? '',
        imageUrl: s(o.front_image_path),
        detail,
        chips,
        favourite: null,
        rated: isRated(o.rating100),
      }
    }
    case 'gallery': {
      const detail: DetailRow[] = []
      const date = s(o.date)
      if (date) detail.push(dateRow(date))
      const det = s(o.details)
      if (det) detail.push(description(det, 3))
      const chips: Chip[] = []
      push(chips, 'image', n(o.image_count))
      push(chips, 'tag', len(o.tags))
      push(chips, 'performer', len(o.performers))
      push(chips, 'scene', len(o.scenes))
      if (o.organized === true) chips.push({ icon: 'organized', value: '' })
      const paths = o.paths as Subject | null | undefined
      return {
        id,
        name: galleryTitle(o),
        imageUrl: paths ? s(paths.cover) : null,
        detail,
        chips,
        favourite: null,
        rated: isRated(o.rating100),
      }
    }
    case 'image': {
      const detail: DetailRow[] = []
      const date = s(o.date)
      if (date) detail.push(dateRow(date))
      const det = s(o.details)
      if (det) detail.push(description(det, 3))
      const chips: Chip[] = []
      push(chips, 'tag', len(o.tags))
      push(chips, 'performer', len(o.performers))
      push(chips, 'o', n(o.o_counter))
      push(chips, 'gallery', len(o.galleries))
      if (o.organized === true) chips.push({ icon: 'organized', value: '' })
      const paths = o.paths as Subject | null | undefined
      /* Stash's ImageCard prefers the animated preview and falls back to the
         thumbnail. A canvas sprite is a still, so the thumbnail is the right
         source here and the animated preview is a documented gap. */
      return {
        id,
        name: imageTitle(o),
        imageUrl: paths ? s(paths.thumbnail) : null,
        detail,
        chips,
        favourite: null,
        rated: isRated(o.rating100),
      }
    }
  }
}

/* Every reason ONE type's grid hands its page back to Stash's DOM cards.
   Per type, because five grids are five independent decisions: a rated
   studio must not cost the user the tag grid.

   The rating banner is the only one. Its visible shape is a pseudo-element
   whose `clip-path` and background both compute to nothing readable, so what
   is actually on screen could not be established from the live page, and
   7.11 says read the mechanism off the DOM rather than guess at it. Drawing
   a white square would be worse than not drawing the card. On this library
   that is 1 studio of 2401 and 37 images of 393,983; on a library that rates
   these types heavily it is the whole grid, and that is the honest price of
   not having measured it. */
export function pageReason(page: Described[]): string | null {
  for (const d of page) {
    if (d.rated) return 'a rated subject on this page (the rating banner is not drawn yet)'
  }
  return null
}
