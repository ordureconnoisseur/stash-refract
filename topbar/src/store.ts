/* The bar's one setting, `refract.topBar`, synced to the server with every
   other Refract setting (refract.js REFRACT_SYNC_KEYS):

     { v: 1, order: [keys], line: n, right: m, open: bool, own?: [keys] }

   `order` is every placed key left to right; the first `line` of them sit in
   front of the line, those up to `right` sit behind it, the rest form the
   right-hand group. `own` names plugins shown with their own button.

   In memory the same list carries two markers, so a move is one splice and
   crossing a marker is crossing the line (or into the right group). */

import { STATE_KEY, OLD_ORDER_KEY, lsGet, lsSet, lsRemove } from './bridge'

export const LINE = '|line'
export const RIGHT = '|right'
export type Zone = 0 | 1 | 2

const MAX_KEYS = 160

interface Saved {
  v: number
  order: unknown
  line: unknown
  right: unknown
  open: unknown
  own?: unknown
}

export class Store {
  list: string[] = [LINE, RIGHT]
  open = false
  own = new Set<string>()
  /* A stored arrangement exists (here or pulled from the server). */
  known = false
  private raw: string | null | undefined = undefined

  /* Re-read the setting. True when it changed. */
  load(): boolean {
    const raw = lsGet(STATE_KEY)
    if (raw === this.raw) return false
    this.raw = raw
    const parsed = parse(raw)
    if (!parsed) {
      this.known = false
      return true
    }
    this.list = parsed.list
    this.open = parsed.open
    this.own = new Set(parsed.own)
    this.known = true
    return true
  }

  save(present: Set<string>): void {
    this.cap(present)
    const order = this.list.filter((k) => k !== LINE && k !== RIGHT)
    const line = this.list.indexOf(LINE)
    const right = this.list.indexOf(RIGHT) - 1
    const out: Record<string, unknown> = { v: 1, order, line, right, open: this.open }
    if (this.own.size) out.own = Array.from(this.own)
    const raw = JSON.stringify(out)
    this.raw = raw
    this.known = true
    lsSet(STATE_KEY, raw)
  }

  /* Keys the store remembers but nothing shows today keep their place, so a
     plugin that comes back lands where it was. A plugin that churns out new
     buttons must not grow the setting for ever: past the cap, forgotten keys
     go first from the end of the hidden group. */
  cap(present: Set<string>): void {
    let n = this.list.length - 2
    if (n <= MAX_KEYS) return
    for (let i = this.list.indexOf(RIGHT) - 1; i >= 0 && n > MAX_KEYS; i--) {
      const k = this.list[i]
      if (k === LINE) continue
      if (!present.has(k)) {
        this.list.splice(i, 1)
        n--
      }
    }
    for (let i = this.list.length - 1; i >= 0 && n > MAX_KEYS; i--) {
      const k = this.list[i]
      if (k === LINE || k === RIGHT) continue
      if (!present.has(k)) {
        this.list.splice(i, 1)
        n--
      }
    }
  }

  has(key: string): boolean {
    return this.list.indexOf(key) !== -1
  }

  zoneOf(key: string): Zone | -1 {
    const i = this.list.indexOf(key)
    if (i === -1) return -1
    if (i < this.list.indexOf(LINE)) return 0
    if (i < this.list.indexOf(RIGHT)) return 1
    return 2
  }

  remove(key: string): void {
    const i = this.list.indexOf(key)
    if (i !== -1) this.list.splice(i, 1)
  }

  /* Put `key` just before `before` (a key or a marker); null is the end. */
  insertBefore(key: string, before: string | null): void {
    this.remove(key)
    const i = before === null ? -1 : this.list.indexOf(before)
    if (i === -1) this.list.push(key)
    else this.list.splice(i, 0, key)
  }

  /* The end of a zone. */
  append(key: string, zone: Zone): void {
    this.insertBefore(key, zone === 0 ? LINE : zone === 1 ? RIGHT : null)
  }

  /* A right-group default (New, Stats, Settings...) slots in by the order of
     `defaults`, among whichever of them are already there. */
  placeRight(key: string, defaults: string[]): void {
    const at = defaults.indexOf(key)
    const after = at === -1 ? [] : defaults.slice(at + 1)
    const ri = this.list.indexOf(RIGHT)
    for (let i = ri + 1; i < this.list.length; i++) {
      if (after.indexOf(this.list[i]) !== -1) {
        this.insertBefore(key, this.list[i])
        return
      }
    }
    this.append(key, 2)
  }

  keysIn(zone: Zone): string[] {
    const l = this.list.indexOf(LINE)
    const r = this.list.indexOf(RIGHT)
    if (zone === 0) return this.list.slice(0, l)
    if (zone === 1) return this.list.slice(l + 1, r)
    return this.list.slice(r + 1)
  }
}

function parse(raw: string | null): { list: string[]; open: boolean; own: string[] } | null {
  if (!raw) return null
  let s: Saved
  try {
    s = JSON.parse(raw)
  } catch {
    return null
  }
  if (!s || typeof s !== 'object' || !Array.isArray(s.order)) return null
  const seen = new Set<string>()
  const order: string[] = []
  for (const k of s.order) {
    if (typeof k !== 'string' || !k || k.length > 300 || k === LINE || k === RIGHT || seen.has(k)) continue
    seen.add(k)
    order.push(k)
    if (order.length >= MAX_KEYS) break
  }
  const clamp = (v: unknown, lo: number, hi: number, d: number) =>
    typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d
  const line = clamp(s.line, 0, order.length, order.length)
  const right = clamp(s.right, line, order.length, order.length)
  const list = order.slice(0, line).concat([LINE], order.slice(line, right), [RIGHT], order.slice(right))
  const own = Array.isArray(s.own) ? s.own.filter((k): k is string => typeof k === 'string').slice(0, 40) : []
  return { list, open: s.open === true, own }
}

/* The drag order the old bar saved (left row only), aliases folded. */
export function oldOrder(aliases: Record<string, string>): string[] {
  const raw = lsGet(OLD_ORDER_KEY)
  if (!raw) return []
  try {
    const a = JSON.parse(raw)
    if (!Array.isArray(a)) return []
    return a
      .filter((k): k is string => typeof k === 'string')
      .map((k) => (k.startsWith('k:') && aliases[k.slice(2)] ? 'k:' + aliases[k.slice(2)] : k))
  } catch {
    return []
  }
}

/* Reset: the old bar's drag order goes too, or Stash's own bar would keep it
   when the switch turns Refract's bar off. Its style rules empty at once; the
   old reorder code would only rewrite them on its next pass. */
export function forgetOldOrder(): void {
  lsRemove(OLD_ORDER_KEY)
  const sheet = document.getElementById('st-nav-order-style')
  if (sheet) sheet.textContent = ''
}
