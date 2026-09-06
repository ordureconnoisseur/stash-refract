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
        target: "es2018",
        outDir: "dist",
        emptyOutDir: true,
        cssCodeSplit: false,
        minify: false,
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
