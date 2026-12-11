import { defineConfig } from 'vite'
import { PIXI_GLOBAL, pixiShared } from '../pixi/external'

/* One IIFE bundle plus one stylesheet, both committed to dist/, because no
   user's machine has a build step for a Stash plugin.

   Same two rules the grid's build follows, for the same reasons. pixi.js is
   not compiled in: it comes from the one shared copy in ../pixi, read off
   `window.RefractPixi`. React is never imported:
   every component is built from `PluginApi.React.createElement`, read off the
   window after the readiness poll, so there is exactly one React instance and
   nothing evaluates before Stash has published its API. `external` below is a
   tripwire rather than the mechanism: an accidental `import React` fails the
   build instead of shipping a second copy. */
export default defineConfig({
  /* The shared plate, tier and layout code lives in `../grid/src`. Its
     imports of `pixi.js` are external like ours, so it and this bundle use
     the one shared Pixi. */
  plugins: [pixiShared()],
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    cssCodeSplit: false,
    minify: 'esbuild',
    /* es2022 IS NOT A LANGUAGE CHOICE, IT IS A COLLISION FIX. Below es2022
       esbuild lowers class fields and emits the helpers it needs OUTSIDE the
       IIFE, as plain `var`s at true global scope. Stash loads every plugin's
       javascript into ONE document, so a later-loading bundle's `var C = ...`
       lands on an earlier one's and the earlier bundle starts calling
       `Object.defineProperty(this, "kind", undefined)` on its first class
       field. `grid-entities` measured exactly that: every entity grid drew
       nothing, from one TypeError, on a build whose only sin was that the
       minifier picked different two-letter names.

       At es2020 this bundle leaked `$v`, `Xv` and `C`, and `grid` leaks one
       called `C` too, which is the same collision one minifier reroll away. */
    target: 'es2022',
    sourcemap: false,
    lib: {
      entry: 'src/index.ts',
      name: 'RefractFront',
      formats: ['iife'],
      fileName: () => 'refract-front.js',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'pixi.js'],
      output: {
        globals: { react: 'PluginApi.React', 'react-dom': 'PluginApi.ReactDOM', 'pixi.js': PIXI_GLOBAL },
        assetFileNames: 'refract-front.[ext]',
        extend: true,
      },
    },
  },
})
