// The tagger's stub and body (pages-tagger). refract.yml lists only the
// stub, so Stash puts only the stub in the script every page load runs;
// the stub fetches the body (the desks and their stylesheet) from the
// plugin's assets the first time a list draws in Tagger mode with the
// switch on. Between builds:
// - refract.yml lists the stub's script and neither body file, and no
//   tagger stylesheet at all (the body brings its own);
// - both body files are in pages-tagger/dist, where the stub asks for
//   them;
// - the stub carries the hash of the body it was built with (`?v=`), so
//   a body rebuilt without its stub is caught here, not in a browser that
//   cached the old one;
// - the stub holds none of the desks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const STUB = "pages-tagger/dist/refract-tagger.js";
const BODY_JS = "pages-tagger/dist/refract-tagger-body.js";
const BODY_CSS = "pages-tagger/dist/refract-tagger-body.css";
// A class only the body's markup and stylesheet use.
const BODY_CLASS = "rtg-empty-title";

const read = (f) => readFileSync(join(ROOT, f));
const yml = () => read("refract.yml").toString("utf8");

test("refract.yml lists the tagger's stub and nothing of its body", () => {
    const listed = yml()
        .split(/\r?\n/)
        .map((l) => /^\s+-\s+(\S+)\s*$/.exec(l))
        .filter(Boolean)
        .map((m) => m[1])
        .filter((f) => f.startsWith("pages-tagger/"));
    assert.deepEqual(listed, [STUB]);
});

test("both body files sit beside the stub", () => {
    for (const f of [BODY_JS, BODY_CSS]) assert.ok(existsSync(join(ROOT, f)), `${f} is missing (npm run build in pages-tagger)`);
});

test("the stub asks for the body it was built with", () => {
    const stub = read(STUB).toString("utf8");
    const h = createHash("sha256").update(read(BODY_JS)).update(read(BODY_CSS)).digest("hex").slice(0, 12);
    assert.ok(stub.includes(BODY_JS) && stub.includes(BODY_CSS), "the stub does not name both body files");
    assert.ok(stub.includes("v=" + h), `the stub was not built with this body (want hash ${h}); run npm run build in pages-tagger`);
});

test("the desks are in the body, not the stub", () => {
    assert.equal(read(STUB).toString("utf8").includes(BODY_CLASS), false, "the stub holds the desks");
    assert.ok(read(BODY_JS).toString("utf8").includes(BODY_CLASS), "the body has no desk");
    assert.ok(read(BODY_CSS).toString("utf8").includes(BODY_CLASS), "the body's stylesheet has no desk rules");
});
