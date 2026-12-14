import { defineConfig } from "vite";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/*
   Two IIFEs, committed to the repo: the plugin ships as files from a CDN
   and nothing builds on the user's machine.

   This config builds the stub, dist/refract-tagger.js, which refract.yml
   lists: the switch check, the four doors and the loader, small enough to
   ride in the script every page load runs. vite.body.config.ts builds the
   body, dist/refract-tagger-body.js and .css (the desks and their
   stylesheet), which refract.yml does not list; the stub fetches them from
   the plugin's assets the first time a door draws in Tagger mode
   (src/load-body.ts). `npm run build` builds the body first, because the
   stub carries a hash of it (below), and the body's build empties dist/,
   so this one must not.

   react and react-dom are NOT bundled. They resolve to shims that read
   window.PluginApi.React / .ReactDOM, so the page runs on the same React
   instance as Stash. A second copy would give us our own hook dispatcher
   and every hook would throw.
*/
const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/* The body's two files, hashed into the URL the stub asks for, so a
   browser that cached an older body fetches the one built with this stub. */
function bodyHash(): string {
    const h = createHash("sha256");
    for (const f of ["./dist/refract-tagger-body.js", "./dist/refract-tagger-body.css"]) {
        try {
            h.update(readFileSync(here(f)));
        } catch {
            throw new Error("pages-tagger: " + f + " is missing; build the body first (npm run build does)");
        }
    }
    return h.digest("hex").slice(0, 12);
}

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
    define: {
        __REFRACT_TAGGER_BODY__: JSON.stringify(bodyHash()),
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
        emptyOutDir: false,
        cssCodeSplit: false,
        /* Minified, JS and CSS alike (cssMinify follows this). Nothing reads
           the dist by eye at runtime, and Stash serves every listed file to
           every page load, so the whitespace and comments were weight that
           every user downloaded and parsed. The source in src/ is the
           readable copy. */
        minify: "esbuild",
        sourcemap: false,
        lib: {
            entry: here("./src/index.tsx"),
            name: "RefractTagger",
            formats: ["iife"],
            fileName: () => "refract-tagger.js",
        },
        rollupOptions: {
            output: {
                assetFileNames: "refract-tagger.[ext]",
            },
        },
    },
});
