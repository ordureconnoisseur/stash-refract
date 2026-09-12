import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/* One IIFE bundle plus one stylesheet, both committed to dist/ because the
   plugin has no build step on any user's machine. Same shape as grid/, for
   the same reasons: pixi.js is bundled IN because the host has no module
   loader and no CDN; React is never imported at all, only read off
   `window.PluginApi` after the readiness poll, so there is exactly one React
   instance and nothing in this bundle evaluates before Stash has published
   its API. `external` below is a tripwire rather than the mechanism: an
   accidental `import React` fails the build instead of shipping a second
   copy of React. */
export default defineConfig({
  /* The 3D tilt and its glare are ONE module for every canvas grid,
     `../grid/src/tilt.ts`, so the performer grid, the scene grid and these
     five draw the same thing from the same source. That tree is the grid
     lane's and is read-only here; its own `node_modules` is gitignored and
     does not follow a worktree, so an `import 'pixi.js'` from a file over
     there resolves nowhere. Point it at ours, the way `pages-front` already
     points the shared plate code at its own: one pixi in the bundle, one
     copy of the tilt, and nothing in the grid's tree is touched. Two pixis
     would be worse than a build error, because a `PerspectiveMesh` from one
     copy in a `Container` from the other type-checks and draws nothing. */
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
    /* ES2022, NOT es2020, AND THE REASON IS A CROSS-PLUGIN COLLISION rather
       than a language feature.

       At es2020 esbuild lowers class fields, and it emits the helpers it
       needs OUTSIDE the IIFE, as plain `var`s at true global scope:

         var Wy = Object.defineProperty
         var Vy = (o, k, v) => k in o ? Wy(o, k, {...value: v}) : o[k] = v
         var C  = (o, k, v) => Vy(o, typeof k != "symbol" ? k + "" : k, v)

       Stash loads every plugin's javascript into ONE document, so those
       three names are shared with every other bundle that ships the same
       helpers under its own minified names. Read off the live page with
       this bundle's own copy removed, `window.C` is some other bundle's
       `__publicField` and `window.Vy` is `Object.defineProperty` itself.
       When a later-loading bundle's `var Vy = ...` lands on top of an
       earlier one's, the earlier bundle's `C` starts calling
       `Object.defineProperty(this, "kind", undefined)` on its first class
       field and throws "Property description must be an object". Measured
       exactly that: every entity grid rendered nothing, with one TypeError
       from `new GridController`, on a build whose only sin was that the
       minifier had picked different two-letter names than the copy the
       theme ships.

       At es2022 class fields are native, esbuild emits no helpers, and the
       file begins with `(function(){` and leaks NOTHING into the global
       scope. Verified on the built file. Every browser Stash's own UI
       already requires has had native class fields for years.

       FOR THE OVERSEER: `grid/`, `grid-scenes/`, `pages-front/` and the
       `pages-*` bundles all still build at es2020 and all still leak these
       helpers, so the same collision is one rename away in any of them. */
    target: 'es2022',
    sourcemap: false,
    lib: {
      entry: 'src/index.ts',
      name: 'RefractEntityGrids',
      formats: ['iife'],
      fileName: () => 'refract-entitygrids.js',
    },
    rollupOptions: {
      external: ['react', 'react-dom'],
      output: {
        globals: { react: 'PluginApi.React', 'react-dom': 'PluginApi.ReactDOM' },
        assetFileNames: 'refract-entitygrids.[ext]',
        extend: true,
      },
    },
  },
})
