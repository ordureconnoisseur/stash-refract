// Turns a few of the bundles' TypeScript files into one script a browser can
// evaluate, for the unit tests that need a real DOM (cleanSvg, harvest).
//
// It is not a bundler: it handles exactly what these sources use, named
// imports from relative files and `export` in front of a declaration, and
// fails loudly on anything else. Types are stripped by Node itself.
import fs from "node:fs";
import path from "node:path";
import { stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

function resolveFile(from, spec) {
    const base = path.resolve(path.dirname(from), spec);
    for (const f of [base, base + ".ts", base + ".tsx"]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
    throw new Error(`bundle: cannot find ${spec} from ${path.relative(ROOT, from)}`);
}

function one(file, mods, order, stubs) {
    if (mods.has(file)) return;
    mods.set(file, null);
    let code = stripTypeScriptTypes(fs.readFileSync(file, "utf8"), { mode: "strip" });
    const deps = [];
    code = code.replace(/^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/gm, (_, names, spec) => {
        const binds = names.split(",").map((s) => s.trim()).filter(Boolean).map((s) => s.replace(/\s+as\s+/, ": "));
        if (stubs[spec] !== undefined) return `const { ${binds.join(", ")} } = (${stubs[spec]});`;
        if (!spec.startsWith(".")) throw new Error(`bundle: ${path.relative(ROOT, file)} imports ${spec}; give a stub`);
        const dep = resolveFile(file, spec);
        deps.push(dep);
        return `const { ${binds.join(", ")} } = __m[${JSON.stringify(dep)}];`;
    });
    if (/^\s*import\s/m.test(code)) throw new Error(`bundle: an import form it does not handle in ${path.relative(ROOT, file)}`);
    const names = [];
    code = code.replace(/^export\s+(async\s+function|function|const|let|class)\s+([\w$]+)/gm, (_, kind, name) => {
        names.push(name);
        return `${kind} ${name}`;
    });
    if (/^\s*export\s/m.test(code)) throw new Error(`bundle: an export form it does not handle in ${path.relative(ROOT, file)}`);
    for (const d of deps) one(d, mods, order, stubs);
    mods.set(file, { code, names });
    order.push(file);
}

// A script whose value is the entry module's exports, plus `expose` (names
// the entry keeps to itself). `stubs` maps an import specifier to a JS
// expression that stands in for it.
export function bundle(entryRel, { expose = [], stubs = {} } = {}) {
    const entry = path.join(ROOT, entryRel);
    const mods = new Map();
    const order = [];
    one(entry, mods, order, stubs);
    const parts = order.map((f) => {
        const { code, names } = mods.get(f);
        const out = f === entry ? names.concat(expose) : names;
        return `__m[${JSON.stringify(f)}] = (() => {\n${code}\nreturn { ${out.join(", ")} };\n})();`;
    });
    return `(() => { const __m = {};\n${parts.join("\n")}\nreturn __m[${JSON.stringify(entry)}]; })()`;
}
