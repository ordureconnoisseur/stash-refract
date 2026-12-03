/* What refract.js hands the bar. refract.js loads first and publishes this
   on the window once its own helpers exist; the bar reads nothing else from
   it. Everything here is Refract's own code, never a plugin's. */

export interface NavDef {
  href: string
  label: string
  icon: string
  always?: boolean
  aliases?: string[]
}

export interface Bridge {
  v: number
  /* Push every synced setting to the server (debounced in refract.js). */
  sync: () => void
  /* Stash's router: a pushed route, no page load. */
  navigate: (href: string) => void
  /* Runs once the boot pull of the server copy has landed (at once if it has). */
  onSynced: (fn: () => void) => void
  /* The phone's list: Home, the library, Stats, Settings. */
  items: NavDef[]
  icons: Record<string, string>
  /* The custom logo URL, or "". */
  logo: () => string
}

export const SWITCH_KEY = 'refract.ownTopBar'
export const STATE_KEY = 'refract.topBar'
export const OLD_ORDER_KEY = 'refract-nav-order-v1'
export const EVENT = 'refract:topbar'

export function getBridge(): Bridge | null {
  const b = (window as unknown as { __refractTopBarBridge?: Bridge }).__refractTopBarBridge
  return b && typeof b.navigate === 'function' && Array.isArray(b.items) ? b : null
}

export function lsGet(k: string): string | null {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}

export function lsSet(k: string, v: string): void {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* private window or storage blocked: the bar still works this session */
  }
}

export function lsRemove(k: string): void {
  try {
    localStorage.removeItem(k)
  } catch {
    /* storage blocked: nothing to remove */
  }
}

/* The switch: unset means on, "0" means off (refractOwnedSurfaceOn). */
export function switchOn(): boolean {
  return lsGet(SWITCH_KEY) !== '0'
}
