// What ships is the source without its comments (release/strip-comments.mjs).
// These hold it to that: nothing but comments goes, checked against
// TypeScript's own reader for refract.js and PostCSS's for the stylesheets,
// both already here for the bundles.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { cssComments, jsComments, stripCss, stripJs } from "../../release/strip-comments.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const sheets = fs.readdirSync(path.join(ROOT, "css")).filter((f) => f.endsWith(".css")).map((f) => "css/" + f);

function tool(name) {
    for (const d of fs.readdirSync(ROOT).filter((f) => fs.existsSync(path.join(ROOT, f, "node_modules", name)))) {
        return createRequire(path.join(ROOT, d, "package.json"))(name);
    }
    return null;
}
const ts = tool("typescript");
const postcss = tool("postcss");
const need = (t, name) => ({ skip: t ? false : `no ${name}: run npm ci in one of the pages folders` });

// Every token of a script, in order, as TypeScript's parser reads them.
function tokens(text) {
    const file = ts.createSourceFile("a.js", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    assert.equal(file.parseDiagnostics.length, 0, "the script parses");
    const out = [];
    const walk = (n) => {
        const kids = n.getChildren(file);
        if (!kids.length) out.push(ts.SyntaxKind[n.kind] + " " + n.getText(file));
        else kids.filter((k) => k.kind < ts.SyntaxKind.FirstJSDocNode || k.kind > ts.SyntaxKind.LastJSDocNode).forEach(walk);
    };
    walk(file);
    return out;
}

test("refract.js: every token is still there, and no comment is", need(ts, "typescript"), () => {
    const src = read("refract.js");
    const bare = stripJs(src);
    const a = tokens(src);
    const b = tokens(bare);
    assert.equal(b.length, a.length, "as many tokens");
    const i = a.findIndex((t, k) => t !== b[k]);
    assert.equal(i, -1, i < 0 ? "" : `token ${i}: ${a[i]} became ${b[i]}`);
    assert.equal(jsComments(bare).length, 0, "no comment left");
    new vm.Script(bare);
    assert.ok(bare.length < src.length * 0.8, `${src.length} to ${bare.length}: the comments are over a fifth of the file`);
});

test("the stylesheets: every rule and value is still there, and no comment is", need(postcss, "postcss"), () => {
    const flat = (text, file) => {
        const out = [];
        const tidy = (s) => s.replace(/\s+/g, " ").trim();
        postcss.parse(text, { from: file }).walk((n) => {
            if (n.type === "rule") out.push("rule " + tidy(n.selector));
            else if (n.type === "atrule") out.push(`@${n.name} ${tidy(n.params)}`);
            else if (n.type === "decl") out.push(`${n.prop}: ${tidy(n.value)}${n.important ? " !important" : ""}`);
        });
        return out;
    };
    for (const f of sheets) {
        const src = read(f);
        const bare = stripCss(src);
        assert.deepEqual(flat(bare, f), flat(src, f), f);
        assert.equal(cssComments(bare).length, 0, `${f}: no comment left`);
    }
});

test("things that look like comments and are not", () => {
    for (const s of [
        'var a = "http://x/*y*/";', "var a = '// no';", "var a = /[/*]\\/\\/ x/g;", "return /\\/\\*.*?\\*\\//;", "a = b / c / d;", "a = (b) / c; // d".replace(" // d", ""),
        "x = `// ${ y ? `/* ${z} */` : \"//\" } */`;", "if (a) /\\/\\//.test(b);", "a.in / b / c;", "a[0] / 2 / 3;", "f(/'/, /\"/, /`/);",
    ]) assert.equal(stripJs(s), s);
    for (const s of ['a { content: "/* x */"; }', "a { background: url(http://x/*y*/z.png); }", "a { background: url(data:image/svg+xml,//x); }", ".a\\/\\*b { top: 0; }"]) assert.equal(stripCss(s), s);
});

test("comments go, with the lines they had to themselves", () => {
    assert.equal(stripJs("/* top */\n\nvar a = 1; // one\n\n// two\n// three\n\nvar b;\n"), "var a = 1;\n\nvar b;\n");
    assert.equal(stripJs("f(a /* first */, b);"), "f(a , b);");
    assert.equal(stripJs("function f() { return /* x\n */ 1; }"), "function f() { return \n 1; }");
    assert.equal(stripJs("`${ /* x */ a }`;"), "`${ a }`;");
    assert.equal(stripJs("a; // x\r\n// y\r\nb;\r\n"), "a;\r\nb;\r\n");
    assert.equal(stripCss("a { /* x */\n    top: 0; /* y */\n    /* z */\n}\n"), "a {\n    top: 0;\n}\n");
});

test("what it cannot do safely it refuses", () => {
    for (const s of ['var a = "x', "/* x", "f(`x", "a)", "f(a", "var/**/a"]) assert.throws(() => stripJs(s), /strip-comments/, s);
    assert.throws(() => stripCss("a { margin: 0/**/auto; }"), /strip-comments/);
});
