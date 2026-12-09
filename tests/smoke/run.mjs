#!/usr/bin/env node
// Refract smoke suite: a throwaway Stash with a made-up library, Refract and
// a fake plugin installed, driven by headless Chromium and Firefox.
//
//   node tests/smoke/run.mjs [--browser chromium|firefox|both] [--rev <commit>]
//                            [--only <text>] [--keep] [--rebuild-library]
//
// --rev tests a commit instead of the working tree. --only runs the checks
// whose id contains the text (several: --only page/,topbar/). --keep leaves
// the run's Stash folder in ~/.cache/refract-tests for a look afterwards.
import fs from "node:fs";
import path from "node:path";
import { CACHE, ensureLibrary, freshStash } from "../lib/library.mjs";
import { installPlugins, REPO } from "../lib/install.mjs";
import { assertScratch } from "../lib/stash.mjs";
import { launch } from "../lib/browser.mjs";
import { ALLOW } from "../lib/guard.mjs";
import { killOnExit, removeOnExit, forget } from "../lib/proc.mjs";
import { Ctx, Fail, VIEWPORTS } from "./harness.mjs";
import { gateSelfTest, allowedSummary } from "./checks/gate.mjs";
import pages from "./checks/pages.mjs";
import topbar from "./checks/topbar.mjs";
import performer from "./checks/performer.mjs";
import settings from "./checks/settings.mjs";

// Run order. Within a viewport the checks run top to bottom in one tab.
const CHECKS = [gateSelfTest, ...pages, ...topbar, ...performer, ...settings];
const CHECK_TIMEOUT = 120000;

function args(argv) {
    const o = { browser: "both", rev: null, only: null, keep: false, rebuild: false };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === "--browser") o.browser = argv[++i];
        else if (a === "--rev") o.rev = argv[++i];
        else if (a === "--only") o.only = argv[++i].split(",").filter(Boolean);
        else if (a === "--keep") o.keep = true;
        else if (a === "--rebuild-library") o.rebuild = true;
        else if (a === "-h" || a === "--help") {
            console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 10).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
            process.exit(0);
        } else throw new Error(`unknown option ${a}`);
    }
    if (!["chromium", "firefox", "both"].includes(o.browser)) throw new Error(`--browser must be chromium, firefox or both`);
    return o;
}

const secs = (ms) => (ms / 1000).toFixed(1) + "s";

function withTimeout(p, ms, what) {
    let t;
    return Promise.race([p, new Promise((_, rej) => (t = setTimeout(() => rej(new Fail(`${what} took longer than ${ms / 1000}s`)), ms)))]).finally(() => clearTimeout(t));
}

async function runBrowser(kind, opt, lib, outDir) {
    const results = [];
    const t0 = Date.now();
    const dir = assertScratch(path.join(CACHE, `run-${process.pid}-${kind}`));
    if (!opt.keep) removeOnExit(dir);
    const say = (vp, status, id, ms, reason) => {
        const line = `[${kind.padEnd(8)} ${vp.padEnd(7)}] ${status} ${id} (${secs(ms)}): ${reason}`;
        console.log(line);
        results.push({ browser: kind, vp, status, id, ms, reason });
    };
    let stash, browser, page;
    try {
        stash = await freshStash(dir);
        const build = await installPlugins(dir, opt.rev ? { rev: opt.rev } : {});
        await stash.start();
        await stash.gql("mutation { reloadPlugins }");
        const plugins = (await stash.gql("{ plugins { id enabled } }")).plugins || [];
        for (const id of ["refract", "refract-smoke-nav"]) {
            if (!plugins.some((p) => p.id === id && p.enabled)) throw new Error(`Stash did not load the ${id} plugin (it has: ${plugins.map((p) => p.id).join(", ") || "none"})`);
        }
        browser = await launch(kind, dir);
        page = await browser.newPage();
        console.log(`[${kind.padEnd(8)}] Refract ${build} on Stash ${stash.base}, ${browser.version || ""} ready in ${secs(Date.now() - t0)}`);
        const ctx = new Ctx({ page, stash, ids: lib.ids, browser: kind, out: outDir, allow: ALLOW });
        const want = (c) => !opt.only || opt.only.some((s) => c.id.includes(s));
        for (const vp of ["desktop", "phone"]) {
            const list = CHECKS.filter((c) => c.vp.includes(vp) && want(c));
            if (!list.length) continue;
            const v = VIEWPORTS[vp];
            await page.viewport(v.w, v.h, { mobile: v.mobile });
            ctx.vp = vp;
            for (const c of list) {
                const s = Date.now();
                ctx.mark();
                try {
                    let reason = await withTimeout(c.run(ctx), CHECK_TIMEOUT, c.id);
                    // Every check, not only the page loads: no console errors
                    // and no refused writes on the way.
                    const errs = ctx.errors();
                    const blocked = c === gateSelfTest ? [] : await ctx.writes();
                    if (errs.length) throw new Fail(`${reason}, but the console logged: ${errs.slice(0, 2).map((e) => e.text.slice(0, 160)).join(" | ")}`);
                    if (blocked.length) throw new Fail(`${reason}, but the page tried to write: ${blocked.slice(0, 2).map((w) => w.what).join(" | ")}`);
                    say(vp, "PASS", c.id, Date.now() - s, reason);
                } catch (e) {
                    const reason = e instanceof Fail ? e.message : `error: ${String((e && e.stack) || e).split("\n").slice(0, 2).join(" ")}`;
                    const shot = await ctx.shot(c.id);
                    say(vp, "FAIL", c.id, Date.now() - s, reason + (shot ? ` [screenshot ${path.relative(REPO, shot)}]` : ""));
                }
            }
        }
        if (want(allowedSummary(ctx))) {
            const sum = allowedSummary(ctx);
            const s = Date.now();
            say("desktop", "PASS", sum.id, Date.now() - s, await sum.run());
        }
    } catch (e) {
        say("-", "FAIL", "setup", Date.now() - t0, `error: ${String((e && e.stack) || e).split("\n").slice(0, 3).join(" ")}`);
    } finally {
        if (page) await page.close().catch(() => {});
        if (browser) await browser.close().catch(() => {});
        if (stash) await stash.stop().catch(() => {});
        if (!opt.keep) {
            fs.rmSync(dir, { recursive: true, force: true });
            forget(dir);
        }
        else console.log(`[${kind}] kept ${dir}`);
    }
    return { kind, results, ms: Date.now() - t0 };
}

async function main() {
    killOnExit();
    const opt = args(process.argv.slice(2));
    const t0 = Date.now();
    const lib = await ensureLibrary({ rebuild: opt.rebuild });
    const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19);
    const outDir = path.join(REPO, "tests/out", `${stamp}${opt.rev ? "-" + opt.rev.replace(/[^\w.-]/g, "_") : ""}`);
    console.log(`library ready (${lib.counts ? JSON.stringify(lib.counts) : "cached"}) in ${secs(Date.now() - t0)}`);
    const kinds = opt.browser === "both" ? ["chromium", "firefox"] : [opt.browser];
    const runs = await Promise.all(kinds.map((k) => runBrowser(k, opt, lib, outDir)));
    const all = runs.flatMap((r) => r.results);
    const failed = all.filter((r) => r.status === "FAIL");
    console.log("\n==== summary ====");
    for (const r of runs) {
        const f = r.results.filter((x) => x.status === "FAIL").length;
        console.log(`${r.kind}: ${r.results.length - f} passed, ${f} failed, ${secs(r.ms)}`);
    }
    for (const f of failed) console.log(`FAIL [${f.browser} ${f.vp}] ${f.id}: ${f.reason}`);
    console.log(`${failed.length ? "FAILED" : "ALL PASSED"}: ${all.length - failed.length}/${all.length} in ${secs(Date.now() - t0)}${failed.length ? `; screenshots in ${path.relative(process.cwd(), outDir)}` : ""}`);
    process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
    console.error(e);
    process.exit(2);
});
