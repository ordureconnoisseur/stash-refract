#!/usr/bin/env node
// The ship gate: run every test on the exact commit that will ship, and record the pass
// against that commit. The pre-push hook (tests/hooks/pre-push) refuses a push to main
// without a recorded pass for the commit being pushed.
//
// Run it from the top of a checkout whose HEAD is the commit to ship:
//   node tests/gate.mjs
// The checkout must be clean: a pass is only worth recording for exactly what is
// committed. It runs the unit tests, then the smoke suite on this tree in both browsers
// with retries off, and records a pass only when both report no failure and no flaky
// check. A flaky check is a finding to fix, not a pass.
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const top = git("rev-parse", "--show-toplevel");
process.chdir(top);
const sha = git("rev-parse", "HEAD");
const dirty = git("status", "--porcelain");
if (dirty) {
  console.error("gate: the checkout has uncommitted changes, so a pass would not describe a commit.\n" + dirty);
  process.exit(2);
}
const store = path.join(git("rev-parse", "--path-format=absolute", "--git-common-dir"), "refract-gate");
fs.mkdirSync(store, { recursive: true });

function run(label, cmd, args) {
  return new Promise((resolve) => {
    const started = Date.now();
    let tail = "";
    const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    const keep = (d) => { process.stdout.write(d); tail = (tail + d).slice(-20000); };
    p.stdout.on("data", keep);
    p.stderr.on("data", keep);
    p.on("close", (code) => resolve({ label, code, tail, secs: Math.round((Date.now() - started) / 1000) }));
  });
}

console.log(`gate: testing ${sha} (${git("log", "-1", "--format=%s")})`);
const unit = await run("unit", "npm", ["--prefix", "tests", "run", "unit"]);
const unitPass = unit.code === 0 && /# fail 0/.test(unit.tail);
if (!unitPass) {
  console.error(`gate: unit tests failed (exit ${unit.code}). Nothing recorded.`);
  process.exit(1);
}
// npm runs the script from tests/, so the tree is named by its full path.
const smoke = await run("smoke", "npm", ["--prefix", "tests", "run", "smoke", "--", "--tree", top, "--no-retry"]);
const verdict = (smoke.tail.match(/^(ALL PASSED|PASSED WITH FLAKY CHECKS|FAILED)[^\n]*/m) || [""])[0];
if (smoke.code !== 0 || !verdict.startsWith("ALL PASSED")) {
  console.error(`gate: the smoke suite did not pass cleanly (exit ${smoke.code}: ${verdict || "no verdict line"}). Nothing recorded.`);
  process.exit(1);
}
const record = {
  sha,
  subject: git("log", "-1", "--format=%s"),
  date: new Date().toISOString(),
  unit: (unit.tail.match(/# pass \d+/) || [""])[0],
  smoke: verdict,
  seconds: { unit: unit.secs, smoke: smoke.secs },
  node: process.version,
};
fs.writeFileSync(path.join(store, sha + ".json"), JSON.stringify(record, null, 1) + "\n");
console.log(`gate: PASS recorded for ${sha} in ${store}`);
