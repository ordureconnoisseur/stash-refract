// What a Stash loads for Refract: refract.js, refract.yml, css/, fonts/,
// img/ and every file in the dist folder of each bundle refract.yml lists
// (the whole folder, because a bundle may fetch a file of its own from the
// plugin's assets that refract.yml does not list: the tagger's body). Taken
// from a working tree (what is on disk now) or from a commit (git archive),
// the same set the publish workflow ships, and without their comments, as it
// ships them. Copied only into a throwaway Stash's plugins folder.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run } from "./proc.mjs";
import { assertScratch } from "./stash.mjs";
import { stripFolder } from "../../release/strip-comments.mjs";

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const FIXTURES = path.join(REPO, "tests/fixtures");

function distsOf(yml) {
    return yml
        .split("\n")
        .filter((l) => /^\s+- [a-z-]+\/dist\//.test(l))
        .map((l) => l.replace(/^\s+- /, "").trim());
}

// The dist folders of the bundles refract.yml lists.
function distDirsOf(yml) {
    return [...new Set(distsOf(yml).map((f) => path.posix.dirname(f)))];
}

function copyFile(src, dst) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
}

// Copy the runtime files of `tree` (a folder) into `dst`.
async function fromTree(tree, dst) {
    const listed = (await run("git", ["-C", tree, "ls-files", "refract.js", "refract.yml", "css", "fonts", "img"])).split("\n").filter(Boolean);
    if (!listed.includes("refract.js") || !listed.includes("refract.yml")) throw new Error(`git ls-files in ${tree} did not list refract.js and refract.yml`);
    const yml = fs.readFileSync(path.join(tree, "refract.yml"), "utf8");
    const dists = distsOf(yml);
    const dirs = distDirsOf(yml);
    const extra = dirs.flatMap((d) => (fs.existsSync(path.join(tree, d)) ? fs.readdirSync(path.join(tree, d)).map((f) => d + "/" + f) : []));
    for (const f of [...new Set([...listed, ...dists, ...extra])]) {
        const src = path.join(tree, f);
        if (!fs.existsSync(src)) throw new Error(`missing ${f} in ${tree} (is the bundle built?)`);
        copyFile(src, path.join(dst, f));
    }
    let sha = (await run("git", ["-C", tree, "rev-parse", "--short=7", "HEAD"])).trim();
    if (!sha) throw new Error(`git rev-parse HEAD in ${tree} gave nothing`);
    const dirty = (await run("git", ["-C", tree, "status", "--porcelain", "--", "refract.js", "refract.yml", "css", "fonts", "img", ...dists, ...dirs])).trim();
    if (dirty) sha += "+dirty";
    return sha;
}

// Copy the runtime files of commit `rev` (from the repo `tree` belongs to).
async function fromRev(tree, rev, dst) {
    const full = (await run("git", ["-C", tree, "rev-parse", "--verify", rev + "^{commit}"])).trim();
    const yml = await run("git", ["-C", tree, "show", `${full}:refract.yml`]);
    const listed = (await run("git", ["-C", tree, "ls-tree", "-r", "--name-only", full, "--", "refract.js", "refract.yml", "css", "fonts", "img"])).split("\n").filter(Boolean);
    if (!listed.includes("refract.js") || !listed.includes("refract.yml")) throw new Error(`${rev} has no refract.js or refract.yml`);
    const dirs = distDirsOf(yml);
    const inDirs = dirs.length ? (await run("git", ["-C", tree, "ls-tree", "-r", "--name-only", full, "--", ...dirs])).split("\n").filter(Boolean) : [];
    const files = [...new Set([...listed, ...distsOf(yml), ...inDirs])];
    const tar = path.join(dst, "..", "build.tar");
    await run("git", ["-C", tree, "archive", "--format=tar", "-o", tar, full, "--", ...files]);
    fs.mkdirSync(dst, { recursive: true });
    await run("tar", ["-xf", tar, "-C", dst]);
    fs.rmSync(tar);
    return full.slice(0, 7);
}

// Install Refract (from `rev`, or else the working tree) and the fixture
// plugins into the plugins folder of the Stash in `stashDir`.
export async function installPlugins(stashDir, { rev, tree = REPO, fixtures = ["refract-smoke-nav"] } = {}) {
    const plugins = path.join(assertScratch(stashDir), "plugins");
    const dst = path.join(plugins, "refract");
    fs.rmSync(assertScratch(dst), { recursive: true, force: true });
    fs.mkdirSync(dst, { recursive: true });
    const build = rev ? await fromRev(tree, rev, dst) : await fromTree(tree, dst);
    // A commit from before the publish step took them out shipped with them.
    const bare = rev ? (await run("git", ["-C", tree, "ls-tree", "--name-only", rev, "--", "release/strip-comments.mjs"])).trim() !== "" : true;
    if (bare) stripFolder(dst);
    fs.writeFileSync(path.join(dst, "BUILD.txt"), build + "\n");
    for (const fx of fixtures) {
        const src = path.join(FIXTURES, fx);
        for (const f of fs.readdirSync(src)) copyFile(path.join(src, f), path.join(plugins, fx, f));
    }
    return build;
}
