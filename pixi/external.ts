import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/* How grid, grid-entities, grid-scenes and pages-front take Pixi from the
   shared bundle in this folder instead of compiling their own copy.

   `pixi.js` is external, and its global is `window.RefractPixi`: a property
   read, so a page where the shared bundle failed to set it gets undefined
   (and each grid's own error handling) rather than a ReferenceError at the
   top of the bundle, which in Stash's one concatenated script would stop
   every plugin file after it.

   One rule keeps the shared copy enough: every name a bundle imports from
   `pixi.js` must be one src/index.ts exports. A missing one would read as
   undefined at runtime, on whatever page first used it, so the check below
   fails the bundle's build instead. Type-only imports are erased before
   this point and need no export. */

export const PIXI_GLOBAL = 'window.RefractPixi'

function exported(): Set<string> {
  const src = readFileSync(fileURLToPath(new URL('./src/index.ts', import.meta.url)), 'utf8')
  const m = /export\s*\{([^}]*)\}\s*from\s*['"]pixi\.js['"]/.exec(src)
  const names = m ? m[1].split(',').map((s) => s.trim()).filter(Boolean) : []
  if (names.length === 0) throw new Error('pixi/external.ts: no export list found in pixi/src/index.ts')
  return new Set(names)
}

interface Chunk {
  type: string
  fileName: string
  importedBindings?: Record<string, string[]>
}

/* A Vite plugin: after the bundle is generated, every binding it imports
   from `pixi.js` must be in the shared bundle's export list. */
export function pixiShared() {
  return {
    name: 'refract-pixi-shared',
    generateBundle(this: { error: (msg: string) => never }, _opts: unknown, bundle: Record<string, Chunk>) {
      const have = exported()
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue
        const used = (chunk.importedBindings && chunk.importedBindings['pixi.js']) || []
        const missing = used.filter((n) => n !== '*' && n !== 'default' && !have.has(n))
        if (used.includes('*') || used.includes('default')) {
          this.error(`${chunk.fileName} imports all of pixi.js; import the names it uses so the shared bundle can export them`)
        }
        if (missing.length) {
          this.error(`${chunk.fileName} imports ${missing.join(', ')} from pixi.js, which pixi/src/index.ts does not export; add them there and rebuild pixi/`)
        }
      }
    },
  }
}
