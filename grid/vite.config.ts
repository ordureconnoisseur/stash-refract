import { defineConfig } from 'vite'
import { PIXI_GLOBAL, pixiShared } from '../pixi/external'

/* One IIFE bundle plus one stylesheet, both committed to dist/ because the
   plugin has no build step on any user's machine.

   pixi.js is NOT bundled in: it comes from the one shared copy in ../pixi,
   which refract.yml loads first, read off `window.RefractPixi` (see
   ../pixi/external.ts, whose plugin also fails this build if it imports a
   Pixi name the shared copy does not export). React is NOT bundled and is not even
   imported: every component is built with `PluginApi.React.createElement`
   read off the window at registration time, so there is exactly one React
   instance and nothing evaluates before Stash has published its API. That is
   why `external` below is a safety net rather than the mechanism - if an
   import of react ever creeps in, the build fails loudly instead of quietly
   shipping a second copy of React. */
export default defineConfig({
  plugins: [pixiShared()],
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    cssCodeSplit: false,
    minify: 'esbuild',
    /* es2022, NOT es2020, and the difference is a cross-plugin bug rather
       than a taste. At es2020 esbuild lowers class fields and Vite emits the
       helpers it needs OUTSIDE the IIFE, as plain `var`s at true global
       scope:

         var Wy = Object.defineProperty
         var Vy = (o, k, v) => k in o ? Wy(o, k, {...value: v}) : o[k] = v
         var C  = (o, k, v) => Vy(o, typeof k != "symbol" ? k + "" : k, v)

       Stash loads every plugin's javascript into ONE document, so those
       minified names are shared with every other bundle that ships the same
       helpers. A later-loading bundle's `var Vy = ...` lands on top of an
       earlier one's, and the earlier bundle's `C` starts calling
       `Object.defineProperty(this, "kind", undefined)` on its first class
       field. The entity grids lane lost an hour to exactly that: every grid
       rendered nothing on all five routes, with one
       `TypeError: Property description must be an object: undefined`, on a
       build whose only difference was which two-letter names the minifier
       picked. At es2022 class fields are native, esbuild emits no helpers,
       and the built file leaks nothing into the global scope. Every browser
       Stash's own UI already needs has had native class fields for years. */
    target: 'es2022',
    sourcemap: false,
    lib: {
      entry: 'src/index.ts',
      name: 'RefractGrid',
      formats: ['iife'],
      fileName: () => 'refract-grid.js',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'pixi.js'],
      output: {
        globals: { react: 'PluginApi.React', 'react-dom': 'PluginApi.ReactDOM', 'pixi.js': PIXI_GLOBAL },
        assetFileNames: 'refract-grid.[ext]',
        extend: true,
      },
    },
  },
})
