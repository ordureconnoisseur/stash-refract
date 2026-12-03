import { defineConfig } from 'vite'

/* One IIFE bundle, committed to dist/, because no user's machine has a build
   step for a Stash plugin. The bar's stylesheet is not a separate file: it is
   imported as a string (`?inline`) and adopted inside the bar's shadow root,
   where no page or plugin stylesheet can reach it.

   No React: the bar lives outside Stash's tree on purpose (a plugin that
   replaces Stash's navbar cannot take it down), so it is plain DOM. */
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    cssCodeSplit: false,
    minify: 'esbuild',
    /* es2022 IS NOT A LANGUAGE CHOICE, IT IS A COLLISION FIX: below it,
       esbuild lowers class fields and emits its helpers OUTSIDE the IIFE as
       global `var`s, where they collide with the other bundles' helpers
       (see pages-front/vite.config.ts for the measured case). */
    target: 'es2022',
    sourcemap: false,
    lib: {
      entry: 'src/index.ts',
      name: 'RefractTopBar',
      formats: ['iife'],
      fileName: () => 'refract-topbar.js',
    },
    rollupOptions: {
      output: {
        extend: true,
      },
    },
  },
})
