// Lets `node --test` import the bundles' TypeScript sources as they are.
//
// Node 22 strips the types itself; what it does not do is find
// `import { x } from './store'` without an extension, which is how the
// bundles (built by Vite) write their imports. This hook adds the `.ts`.
//
// A test can also reach a function the module keeps to itself:
//   await import(src("topbar/src/icons.ts") + "?expose=scaleFor")
// appends `export { scaleFor }` to that one copy of the module.
import fs from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

export const src = (rel) => pathToFileURL(path.join(ROOT, rel)).href;

registerHooks({
    resolve(spec, ctx, next) {
        if ((spec.startsWith("./") || spec.startsWith("../")) && ctx.parentURL && /\.tsx?(\?|$)/.test(ctx.parentURL) && !/\.[a-z]+(\?|$)/i.test(spec)) {
            for (const ext of [".ts", ".tsx"]) {
                const u = new URL(spec + ext, ctx.parentURL);
                if (fs.existsSync(fileURLToPath(u))) return next(u.href, ctx);
            }
        }
        return next(spec, ctx);
    },
    load(url, ctx, next) {
        const r = next(url, ctx);
        const names = url.startsWith("file:") ? new URL(url).searchParams.get("expose") : null;
        if (!names || !/^[\w$, ]+$/.test(names)) return r;
        return { ...r, source: String(r.source) + `\nexport { ${names} };\n` };
    },
});
