import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

/*
   One IIFE bundle plus one stylesheet, both committed to the repo: the
   plugin ships as files from a CDN and nothing builds on the user's
   machine. The rest of Refract keeps its no-build law; only the owned
   page folders are compiled.

   react and react-dom are NOT bundled. They resolve to shims that read
   window.PluginApi.React / .ReactDOM, so the page runs on the same React
   instance as Stash. A second copy would give us our own hook dispatcher
   and every hook would throw.

   Same shape as pages/vite.config.ts, deliberately: two lanes building
   the same way is what lets the overseer fold both dists into one
   manifest without learning two build systems.
*/
const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
    resolve: {
        alias: {
            react: here("./src/shim/react.ts"),
            "react-dom": here("./src/shim/react-dom.ts"),
        },
    },
    esbuild: {
        jsxFactory: "React.createElement",
        jsxFragment: "React.Fragment",
    },
    build: {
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
        target: "es2022",
        outDir: "dist",
        emptyOutDir: true,
        cssCodeSplit: false,
        /* Minified, JS and CSS alike (cssMinify follows this). Nothing reads
           the dist by eye at runtime, and Stash serves every listed file to
           every page load, so the whitespace and comments were weight that
           every user downloaded and parsed. The source in src/ is the
           readable copy. */
        minify: "esbuild",
        sourcemap: false,
        lib: {
            entry: here("./src/index.ts"),
            name: "RefractGroup",
            formats: ["iife"],
            fileName: () => "refract-group.js",
        },
        rollupOptions: {
            output: {
                assetFileNames: "refract-group.[ext]",
            },
        },
    },
});
