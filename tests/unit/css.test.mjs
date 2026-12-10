// The stylesheets refract.yml loads. Stash concatenates them into one
// response, so a file that was emptied or cut short by a scripted edit
// does not show as a failed request: its rules are simply gone, and most
// of what they did is look, which the smoke checks only partly see. This
// is the cheap guard: every listed file exists, has rules, and its braces
// pair up (the hand check CLAUDE.md asks for after every CSS change).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

// The `ui.css` and `ui.javascript` lists of refract.yml.
function manifest() {
    const lists = { css: [], javascript: [] };
    let inUi = false;
    let list = null;
    for (const line of readFileSync(join(ROOT, "refract.yml"), "utf8").split(/\r?\n/)) {
        if (/^\S/.test(line)) {
            inUi = /^ui:\s*$/.test(line);
            list = null;
            continue;
        }
        if (!inUi) continue;
        const head = /^ {2}(\w+):\s*$/.exec(line);
        if (head) {
            list = lists[head[1]] || null;
            continue;
        }
        const item = /^\s+-\s+(\S+)\s*$/.exec(line);
        if (item && list) list.push(item[1]);
    }
    return lists;
}

// Comments and strings out, then the braces: how many rules open, and
// whether they all close in order.
function braces(text) {
    const bare = text
        .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ""))
        .replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '""');
    let depth = 0;
    let opened = 0;
    let line = 1;
    for (const c of bare) {
        if (c === "\n") line++;
        else if (c === "{") {
            depth++;
            opened++;
        } else if (c === "}") {
            depth--;
            if (depth < 0) return { opened, depth, closedEarlyAt: line };
        }
    }
    return { opened, depth };
}

const { css, javascript } = manifest();

test("refract.yml lists the stylesheets and scripts", () => {
    assert.ok(css.length >= 10, `only ${css.length} stylesheets listed`);
    assert.ok(javascript.includes("refract.js"), "refract.js is not listed");
});

test("every file refract.yml lists exists", () => {
    const missing = css.concat(javascript).filter((f) => !existsSync(join(ROOT, f)));
    assert.deepEqual(missing, []);
});

for (const file of css) {
    test(`${file} has rules and its braces pair up`, () => {
        if (!existsSync(join(ROOT, file))) return; // reported above
        const b = braces(readFileSync(join(ROOT, file), "utf8"));
        assert.ok(b.opened > 0, `${file} has no rules (emptied?)`);
        assert.equal(b.closedEarlyAt, undefined, `${file}: a } with nothing open, line ${b.closedEarlyAt} (comments and strings left out)`);
        assert.equal(b.depth, 0, `${file}: ${b.depth} { never closed`);
    });
}

test("the brace count leaves comments and strings out", () => {
    assert.deepEqual(braces('a { content: "}"; } /* { */ b { c: d; }'), { opened: 2, depth: 0 });
    assert.equal(braces("a { b: c; }}").closedEarlyAt, 1);
    assert.equal(braces("a { b { c: d; }").depth, 1);
    assert.equal(braces("").opened, 0);
    assert.equal(braces("/* one\ntwo */\na { }\n}").closedEarlyAt, 4, "lines inside a comment still count");
});
