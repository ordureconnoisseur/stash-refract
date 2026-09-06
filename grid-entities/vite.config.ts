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
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    cssCodeSplit: false,
    minify: 'esbuild',
    target: 'es2020',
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
