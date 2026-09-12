import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/* One IIFE bundle plus one stylesheet, both committed to dist/ because the
   plugin has no build step on any user's machine.

   pixi.js is bundled IN: the host has no module loader for us and no CDN is
   reachable from a Stash install. React is NOT bundled and is not even
   imported: every component is built with `PluginApi.React.createElement`
   read off the window at registration time, so there is exactly one React
   instance and nothing evaluates before Stash has published its API. That is
   why `external` below is a safety net rather than the mechanism - if an
   import of react ever creeps in, the build fails loudly instead of quietly
   shipping a second copy of React. */
export default defineConfig({
  /* The tilt and its glare live in `../grid/src/tilt.ts`, which is the
     performer grid lane's tree and read-only to this one. Its own
     `node_modules` is gitignored and does not follow a worktree, so an import
     of `pixi.js` from a file over there resolves nowhere - and installing one
     over there is worse than nothing, because the bundle then carries TWO
     copies of pixi and every `instanceof` across them is false. Measured:
     with a second copy present, `renderer.render({ target })` resolved the
     render texture to a null render target and threw
     `Cannot read properties of null (reading 'uid')` once per hovered frame,
     out of the rAF callback, so the tilt never drew a pixel while its own
     readout looked perfectly healthy. Point it at ours, the way pages-front
     does: one pixi in the bundle, one copy of the code, nothing in the grid's
     tree touched. */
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
      external: ['react', 'react-dom'],
      output: {
        globals: { react: 'PluginApi.React', 'react-dom': 'PluginApi.ReactDOM' },
        assetFileNames: 'refract-scenegrid.[ext]',
        extend: true,
      },
    },
  },
})
