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
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    cssCodeSplit: false,
    minify: 'esbuild',
    target: 'es2020',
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
