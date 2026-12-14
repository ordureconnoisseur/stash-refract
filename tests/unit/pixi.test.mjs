// The one shared Pixi (pixi/). grid, grid-entities, grid-scenes and
// pages-front read it off `window.RefractPixi` instead of compiling their
// own copy, so three things must stay true between builds:
// - refract.yml lists it before any bundle that reads it (Stash serves the
//   listed scripts as one file, in order; a bundle before it would read
//   undefined);
// - the committed dists carry Pixi once, in pixi/dist, and the four read
//   the shared global;
// - every package pins the same pixi.js: the four keep it for their types,
//   the shared bundle is what runs, and the two must be the same Pixi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SHARED = "pixi/dist/refract-pixi.js";
const READERS = {
    grid: "grid/dist/refract-grid.js",
    "grid-entities": "grid-entities/dist/refract-entitygrids.js",
    "grid-scenes": "grid-scenes/dist/refract-scenegrid.js",
    "pages-front": "pages-front/dist/refract-front.js",
};
// Only Pixi's source says this (Application.init's devtools hook).
const MARK = "__PIXI_APP_INIT__";

const read = (f) => readFileSync(join(ROOT, f), "utf8");
const count = (s, m) => s.split(m).length - 1;

function scripts() {
    const out = [];
    let inJs = false;
    for (const line of read("refract.yml").split(/\r?\n/)) {
        if (/^ {2}\w+:\s*$/.test(line)) inJs = /^ {2}javascript:\s*$/.test(line);
        else if (/^\S/.test(line)) inJs = false;
        else if (inJs) {
            const m = /^\s+-\s+(\S+)\s*$/.exec(line);
            if (m) out.push(m[1]);
        }
    }
    return out;
}

test("refract.yml loads the shared Pixi before every bundle that reads it", () => {
    const js = scripts();
    const at = js.indexOf(SHARED);
    assert.ok(at >= 0, `${SHARED} is not in refract.yml's javascript list`);
    for (const f of Object.values(READERS)) {
        const i = js.indexOf(f);
        assert.ok(i >= 0, `${f} is not in refract.yml`);
        assert.ok(i > at, `${f} is listed before ${SHARED}`);
    }
});

test("Pixi is in the listed scripts once, in the shared bundle", () => {
    for (const f of scripts()) {
        const n = count(read(f), MARK);
        assert.equal(n, f === SHARED ? 1 : 0, `${f} carries Pixi's marker ${n} times`);
    }
});

test("the four canvas bundles read the shared global", () => {
    for (const [name, f] of Object.entries(READERS)) {
        assert.match(read(f), /window\.RefractPixi\)\s*;?\s*$/, `${name}'s dist does not take window.RefractPixi`);
    }
});

test("every package pins the same pixi.js", () => {
    const want = JSON.parse(read("pixi/package.json")).dependencies["pixi.js"];
    assert.match(want, /^\d+\.\d+\.\d+$/, `pixi/package.json pins ${want}, not an exact version`);
    for (const dir of ["pixi", ...Object.keys(READERS)]) {
        const pkg = JSON.parse(read(`${dir}/package.json`)).dependencies["pixi.js"];
        const lock = JSON.parse(read(`${dir}/package-lock.json`)).packages["node_modules/pixi.js"].version;
        assert.equal(pkg, want, `${dir}/package.json pins pixi.js ${pkg}, the shared copy is ${want}`);
        assert.equal(lock, want, `${dir}/package-lock.json has pixi.js ${lock}, the shared copy is ${want}`);
    }
});
