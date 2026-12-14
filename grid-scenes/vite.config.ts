import { defineConfig } from 'vite'
import { PIXI_GLOBAL, pixiShared } from '../pixi/external'

/* One IIFE bundle plus one stylesheet, both committed to dist/ because the
   plugin has no build step on any user's machine.

   pixi.js is NOT bundled in: it comes from the one shared copy in ../pixi,
   which refract.yml loads first, read off `window.RefractPixi`. React is NOT
   bundled and is not even
   imported: every component is built with `PluginApi.React.createElement`
   read off the window at registration time, so there is exactly one React
   instance and nothing evaluates before Stash has published its API. That is
   why `external` below is a safety net rather than the mechanism - if an
   import of react ever creeps in, the build fails loudly instead of quietly
   shipping a second copy of React. */
export default defineConfig({
  /* The tilt and its glare live in `../grid/src/tilt.ts`. Its import of
     `pixi.js` is external like every other here, so the tilt and this grid
     use the one shared Pixi. Two copies are worse than wasted bytes: every
     `instanceof` across them is false. Measured when this bundle once
     carried a second copy: `renderer.render({ target })` resolved the
     render texture to a null render target and threw
     `Cannot read properties of null (reading 'uid')` once per hovered frame,
     out of the rAF callback, so the tilt never drew a pixel while its own
     readout looked perfectly healthy. */
  plugins: [pixiShared()],
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    cssCodeSplit: false,
    minify: 'esbuild',
    /* ES2022, not es2018. At a lower target esbuild lowers class fields
       and emits the helpers it needs OUTSIDE the IIFE, as plain `var`s at
       true global scope (__publicField and the two it is built from).
       Stash loads every plugin's javascript into ONE document, so those
       names are shared with every other bundle that ships the same
       helpers under its own minified names, and a later-loading bundle's
       copy landing on an earlier one's makes the earlier bundle call
       Object.defineProperty with an undefined descriptor on its first
       class field. grid-entities measured exactly that: every grid drew
       nothing, from one TypeError, on a build whose only sin was that the
       minifier picked different two-letter names. At es2022 class fields
       are native, esbuild emits no helpers, and the file leaks nothing.
       Every browser Stash's own UI already requires has had native class
       fields for years. */
    target: 'es2022',
    sourcemap: false,
    lib: {
      entry: 'src/index.ts',
      name: 'RefractSceneGrid',
      formats: ['iife'],
      fileName: () => 'refract-scenegrid.js',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'pixi.js'],
      output: {
        globals: { react: 'PluginApi.React', 'react-dom': 'PluginApi.ReactDOM', 'pixi.js': PIXI_GLOBAL },
        assetFileNames: 'refract-scenegrid.[ext]',
        extend: true,
      },
    },
  },
})
