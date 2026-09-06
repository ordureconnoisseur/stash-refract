import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/* One IIFE bundle plus one stylesheet, both committed to dist/, because no
   user's machine has a build step for a Stash plugin.

   Same two rules the grid's build follows, for the same reasons. pixi.js is
   bundled IN (no module loader, no reachable CDN). React is never imported:
   every component is built from `PluginApi.React.createElement`, read off the
   window after the readiness poll, so there is exactly one React instance and
   nothing evaluates before Stash has published its API. `external` below is a
   tripwire rather than the mechanism: an accidental `import React` fails the
   build instead of shipping a second copy. */
export default defineConfig({
  /* The shared plate, tier and layout code lives in `../grid/src`, which is
     the grid lane's tree and read-only to this one. Its own `node_modules` is
     gitignored and does not follow a worktree, so an import of `pixi.js` from
     a file over there resolves nowhere. Point it at ours: one pixi in the
     bundle, one copy of the code, and nothing in the grid's tree is touched. */
  resolve: {
    alias: {
      'pixi.js': fileURLToPath(new URL('./node_modules/pixi.js', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    cssCodeSplit: false,
    minify: 'esbuild',
    target: 'es2020',
    sourcemap: false,
    lib: {
      entry: 'src/index.ts',
      name: 'RefractFront',
      formats: ['iife'],
      fileName: () => 'refract-front.js',
    },
    rollupOptions: {
      external: ['react', 'react-dom'],
      output: {
        globals: { react: 'PluginApi.React', 'react-dom': 'PluginApi.ReactDOM' },
        assetFileNames: 'refract-front.[ext]',
        extend: true,
      },
    },
  },
})
