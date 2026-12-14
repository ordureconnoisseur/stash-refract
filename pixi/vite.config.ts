import { defineConfig } from 'vite'

/* One IIFE, committed to dist/ like every other bundle here, because the
   plugin has no build step on any user's machine. It sets
   `window.RefractPixi` and nothing else; see src/index.ts for why it exists
   and external.ts for how the four bundles that use it are built.

   es2022 for the reason the grids give in their own configs: below it
   esbuild emits class-field helpers as globals that collide across bundles
   in Stash's one document. */
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: 'esbuild',
    target: 'es2022',
    sourcemap: false,
    lib: {
      entry: 'src/index.ts',
      name: 'RefractPixi',
      formats: ['iife'],
      fileName: () => 'refract-pixi.js',
    },
    rollupOptions: {
      output: { extend: true },
    },
  },
})
