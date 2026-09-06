import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

/*
   One IIFE bundle plus one stylesheet, both committed to the repo: the
   plugin ships as files from a CDN and nothing builds on the user's
   machine. The rest of Refract keeps its no-build law; only the pages
   bundles are compiled.

   react and react-dom are NOT bundled. They resolve to shims that read
   window.PluginApi.React / .ReactDOM, so the page runs on the same React
   instance as Stash. A second copy would give us our own hook dispatcher
   and every hook would throw.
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
        target: "es2018",
        outDir: "dist",
        emptyOutDir: true,
        cssCodeSplit: false,
        minify: false,
        sourcemap: false,
        lib: {
            entry: here("./src/index.tsx"),
            name: "RefractStudio",
            formats: ["iife"],
            fileName: () => "refract-studio.js",
        },
        rollupOptions: {
            output: {
                assetFileNames: "refract-studio.[ext]",
            },
        },
    },
});
