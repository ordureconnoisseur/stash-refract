#!/usr/bin/env node
// Refract smoke suite: a throwaway Stash with a made-up library, Refract and
// a fake plugin installed, driven by headless Chromium and Firefox.
//
//   node tests/smoke/run.mjs [--browser chromium|firefox|both|android] [--rev <commit>]
//                            [--tree <dir>] [--only <text>] [--no-retry]
//                            [--keep] [--rebuild-library]
//
// --rev tests a commit instead of the working tree. --tree tests the files
// of another checkout (a git worktree), uncommitted changes and all. --only
// runs the checks whose id contains the text (several: --only page/,topbar/).
// --no-retry fails a check at its first failure instead of trying it once
// more (a check that fails and then passes is FLAKY, never PASS). --keep
// leaves the run's Stash folder in ~/.cache/refract-tests for a look.
import fs from "node:fs";
import path from "node:path";
import { CACHE, ensureLibrary, freshStash } from "../lib/library.mjs";
import { installPlugins, REPO } from "../lib/install.mjs";
import { assertScratch } from "../lib/stash.mjs";
import { launch } from "../lib/browser.mjs";
import { killOnExit, removeOnExit, forget } from "../lib/proc.mjs";
import { Fakes } from "../lib/fakes.mjs";
import { Ctx, Fail, VIEWPORTS } from "./harness.mjs";
import { gateSelfTest, allowedSummary } from "./checks/gate.mjs";
import pages from "./checks/pages.mjs";
import cold from "./checks/cold.mjs";
import outcomes from "./checks/outcomes.mjs";
import topbar from "./checks/topbar.mjs";
import performer from "./checks/performer.mjs";
import settings from "./checks/settings.mjs";
import rude, { RUDE } from "./checks/rude.mjs";
import edit, { DATEINPUT } from "./checks/edit.mjs";
import scrape from "./checks/scrape.mjs";
import gallery from "./checks/gallery.mjs";
import scenecode from "./checks/scenecode.mjs";
import age from "./checks/age.mjs";
import pills from "./checks/pills.mjs";
import perf from "./checks/perf.mjs";
import boot from "./checks/boot.mjs";
import weight from "./checks/weight.mjs";
import imgsearch from "./checks/imgsearch.mjs";
import premake from "./checks/premake.mjs";
import prepared from "./checks/prepared.mjs";
import lite from "./checks/lite.mjs";
import firsttab from "./checks/firsttab.mjs";
import links from "./checks/links.mjs";
import homecls from "./checks/homecls.mjs";
import rowsletgo from "./checks/rowsletgo.mjs";
import toolbar from "./checks/toolbar.mjs";
import moving from "./checks/moving.mjs";
import scenedata from "./checks/scenedata.mjs";
import perfdata from "./checks/perfdata.mjs";
import perfsharp from "./checks/perfsharp.mjs";
import entitydata from "./checks/entitydata.mjs";
import dockswitch from "./checks/dockswitch.mjs";
import lostcontext from "./checks/lostcontext.mjs";
import dockroom from "./checks/dockroom.mjs";
import dockonce from "./checks/dockonce.mjs";
import dialogselect from "./checks/dialogselect.mjs";
import sortmenu from "./checks/sortmenu.mjs";
import picplugins from "./checks/picplugins.mjs";
import addressbar from "./checks/addressbar.mjs";
import groupcovers from "./checks/groupcovers.mjs";
import volume from "./checks/volume.mjs";
import player from "./checks/player.mjs";

// Run order. Within a viewport the checks run top to bottom in one tab;
// each goes to its own start page first, so any subset runs the same.
const CHECKS = [gateSelfTest, ...pages, ...cold, ...outcomes, ...gallery, ...topbar, ...performer, ...edit, ...scrape, ...settings, ...scenecode, ...age, ...pills, ...imgsearch, ...premake, ...prepared, ...lite, ...firsttab, ...links, ...homecls, ...rowsletgo, ...toolbar, ...moving, ...groupcovers, ...volume, ...player, ...scenedata, ...perfdata, ...perfsharp, ...entitydata, ...dockswitch, ...lostcontext, ...dockroom, ...dockonce, ...dialogselect, ...sortmenu, ...picplugins, ...addressbar, ...boot, ...perf, ...weight, ...rude];
const CHECK_TIMEOUT = 120000;

// How long the first home page took to show its rows, per browser, on an
// idle machine (lemonpc, 2026-12-10). A run that takes longer than this
// scales every wait and timeout by the same factor (at most 4x), so a busy
// machine (three suites at once) is slow, not failing.
const FIRST_LOAD_MS = { chromium: 1500, firefox: 2500, android: 4000 };
const PACE_EVERY = 120000;

function args(argv) {
    const o = { browser: "both", rev: null, tree: null, only: null, keep: false, rebuild: false, retry: true };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === "--browser") o.browser = argv[++i];
        else if (a === "--rev") o.rev = argv[++i];
        else if (a === "--tree") o.tree = path.resolve(argv[++i]);
        else if (a === "--only") o.only = argv[++i].split(",").filter(Boolean);
        else if (a === "--no-retry") o.retry = false;
        else if (a === "--keep") o.keep = true;
        else if (a === "--rebuild-library") o.rebuild = true;
        else if (a === "-h" || a === "--help") {
            console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 14).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
            process.exit(0);
        } else throw new Error(`unknown option ${a}`);
    }
    if (!["chromium", "firefox", "both", "android"].includes(o.browser)) throw new Error(`--browser must be chromium, firefox, both or android`);
    if (o.tree && !fs.existsSync(path.join(o.tree, "refract.yml"))) throw new Error(`--tree ${o.tree} has no refract.yml`);
    return o;
}

const secs = (ms) => (ms / 1000).toFixed(1) + "s";

function withTimeout(p, ms, what) {
    let t;
    return Promise.race([p, new Promise((_, rej) => (t = setTimeout(() => rej(new Fail(`${what} took longer than ${ms / 1000}s`)), ms)))]).finally(() => clearTimeout(t));
}

// One check, once: its own result, then whatever the page did on the way
// that fails any check (console errors, refused writes, errors Refract
// swallowed, ResizeObserver loops).
async function attempt(c, ctx, timeout) {
    ctx.mark();
    try {
        const reason = await withTimeout(c.run(ctx), timeout, c.id);
        const bad = await ctx.problems();
        if (bad.length) return { ok: false, reason: `${reason}, but ${bad.join("; and ")}` };
        return { ok: true, reason };
    } catch (e) {
        const reason = e instanceof Fail ? e.message : `error: ${String((e && e.stack) || e).split("\n").slice(0, 2).join(" ")}`;
        const bad = await ctx.problems().catch(() => []);
        return { ok: false, reason: reason + (bad.length ? `; also ${bad.join("; and ")}` : "") };
    }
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
    let stash, browser, page, fakes;
    try {
        stash = await freshStash(dir);
        // The fake scraper and stash-box (lib/fakes.mjs), before Stash starts.
        fakes = await new Fakes().start();
        fakes.install(dir);
        const from = opt.rev ? { rev: opt.rev } : opt.tree ? { tree: opt.tree } : {};
        const build = await installPlugins(dir, { ...from, fixtures: ["refract-smoke-nav", DATEINPUT, RUDE] });
        await stash.start();
        await fakes.seed(stash);
        await stash.gql("mutation { reloadPlugins }");
        // The badly behaved plugin is off except in its own check.
        await stash.gql("mutation($m: BoolMap!) { setPluginsEnabled(enabledMap: $m) }", { m: { [RUDE]: false } });
        const plugins = (await stash.gql("{ plugins { id enabled } }")).plugins || [];
        for (const id of ["refract", "refract-smoke-nav", DATEINPUT]) {
            if (!plugins.some((p) => p.id === id && p.enabled)) throw new Error(`Stash did not load the ${id} plugin (it has: ${plugins.map((p) => p.id).join(", ") || "none"})`);
        }
        if (!plugins.some((p) => p.id === RUDE && !p.enabled)) throw new Error(`the ${RUDE} plugin is missing or would not turn off`);
        const tb = Date.now();
        browser = await launch(kind, dir);
        // Android: the phone reaches Stash and the fakes at the same ports.
        if (browser.reverse) for (const u of [stash.base, fakes.base]) await browser.reverse(new URL(u).port);
        const launchMs = Date.now() - tb;
        page = await browser.newPage();
        const ctx = new Ctx({ page, stash, ids: lib.ids, browser, kind, out: outDir });
        ctx.fakes = fakes;
        // Measure this machine: the first home page, from nothing to rows.
        const tl = Date.now();
        await page.viewport(VIEWPORTS.desktop.w, VIEWPORTS.desktop.h, { mobile: false });
        await ctx.goto("/");
        await ctx.homeLoaded();
        const loadMs = Date.now() - tl;
        const paceOf = (ms) => Math.min(4, Math.max(1, ms / FIRST_LOAD_MS[kind]));
        const firstPace = paceOf(loadMs);
        ctx.slow = firstPace;
        let pace = firstPace;
        let pacedAt = Date.now();
        // A new browser: let Stash make its database before the first check
        // leaves this page (see storeReady).
        await ctx.storeReady();
        await ctx.gather();
        console.log(`[${kind.padEnd(8)}] Refract ${build} on Stash ${stash.base}, ${browser.version || ""}; browser up in ${secs(launchMs)}, first page in ${secs(loadMs)}, waits x${ctx.slow.toFixed(2)}; ready in ${secs(Date.now() - t0)}`);
        const want = (c) => !opt.only || opt.only.some((s) => c.id.includes(s));
        // Android is a phone: it runs the phone checks only.
        for (const vp of kind === "android" ? ["phone"] : ["desktop", "phone"]) {
            const list = CHECKS.filter((c) => c.vp.includes(vp) && want(c));
            if (!list.length) continue;
            const v = VIEWPORTS[vp];
            await page.viewport(v.w, v.h, { mobile: v.mobile });
            ctx.vp = vp;
            // A tab where the browser dropped an answer (lib/browser.mjs,
            // ANSWER_MS) may not answer again: what comes next gets a new
            // one, and the failure says so.
            let lost = page.lost || 0;
            const newTabIfLost = async () => {
                if ((page.lost || 0) <= lost) return "";
                await page.close().catch(() => {});
                page = await browser.newPage();
                ctx.page = page;
                ctx.mark();
                await page.viewport(v.w, v.h, { mobile: v.mobile });
                lost = page.lost || 0;
                return " (the browser stopped answering in that tab; it was replaced by a new one)";
            };
            // The machine measured once is not the machine twenty minutes
            // later: a run that began on a quiet PC failed on waits once
            // other work started. The home page is timed again every
            // PACE_EVERY, and the slower of the last two readings counts, but
            // never less than the first: by now the page's files are in the
            // browser's cache, so it comes up sooner on the same machine.
            // A home page that does not come up is left to the checks.
            const paceAgain = async () => {
                if (Date.now() - pacedAt < PACE_EVERY) return;
                const was = ctx.slow;
                const t = Date.now();
                try {
                    await ctx.goto("/");
                    await ctx.homeLoaded();
                } catch { /* the wait ran out: that long, then */ }
                const now = paceOf(Date.now() - t);
                ctx.slow = Math.max(firstPace, pace, now);
                pace = now;
                pacedAt = Date.now();
                if (Math.abs(ctx.slow - was) >= 0.1) console.log(`[${kind.padEnd(8)}] waits now x${ctx.slow.toFixed(2)} (were x${was.toFixed(2)})`);
            };
            for (const c of list) {
                await paceAgain();
                const s = Date.now();
                const timeout = ctx.t(c.timeout || CHECK_TIMEOUT);
                let r = await attempt(c, ctx, timeout);
                if (r.ok) {
                    say(vp, "PASS", c.id, Date.now() - s, r.reason);
                    continue;
                }
                const shot = await ctx.shot(c.id);
                let first = r.reason + (shot ? ` [screenshot ${path.relative(REPO, shot)}]` : "");
                try {
                    first += await newTabIfLost();
                } catch (e) {
                    // Not even a new tab: the browser has stopped answering
                    // altogether. Name the check it happened in, then stop.
                    say(vp, "FAIL", c.id, Date.now() - s, first + " (the browser stopped answering, and a new tab could not be opened either)");
                    throw e;
                }
                if (opt.retry) {
                    r = await attempt(c, ctx, timeout);
                    if (r.ok) {
                        say(vp, "FLAKY", c.id, Date.now() - s, `failed, then passed when tried again. First try: ${first}`);
                        continue;
                    }
                    const shot2 = await ctx.shot(c.id + "-again");
                    const again = `${first}; tried again: ${r.reason}` + (shot2 ? ` [screenshot ${path.relative(REPO, shot2)}]` : "");
                    let note = "";
                    try {
                        note = await newTabIfLost();
                    } catch (e) {
                        say(vp, "FAIL", c.id, Date.now() - s, again + " (the browser stopped answering, and a new tab could not be opened either)");
                        throw e;
                    }
                    say(vp, "FAIL", c.id, Date.now() - s, again + note);
                } else {
                    say(vp, "FAIL", c.id, Date.now() - s, first);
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
        if (fakes) await fakes.stop().catch(() => {});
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
    const tag = opt.rev ? "-" + opt.rev.replace(/[^\w.-]/g, "_") : opt.tree ? "-tree-" + path.basename(opt.tree).replace(/[^\w.-]/g, "_") : "";
    const outDir = path.join(REPO, "tests/out", `${stamp}-${process.pid}${tag}`);
    console.log(`library ready (${lib.counts ? JSON.stringify(lib.counts) : "cached"}) in ${secs(Date.now() - t0)}`);
    const kinds = opt.browser === "both" ? ["chromium", "firefox"] : [opt.browser];
    const runs = await Promise.all(kinds.map((k) => runBrowser(k, opt, lib, outDir)));
    const all = runs.flatMap((r) => r.results);
    const failed = all.filter((r) => r.status === "FAIL");
    const flaky = all.filter((r) => r.status === "FLAKY");
    const passed = all.filter((r) => r.status === "PASS");
    console.log("\n==== summary ====");
    for (const r of runs) {
        const n = (st) => r.results.filter((x) => x.status === st).length;
        console.log(`${r.kind}: ${n("PASS")} passed, ${n("FLAKY")} flaky, ${n("FAIL")} failed, ${secs(r.ms)}`);
    }
    for (const f of flaky) console.log(`FLAKY [${f.browser} ${f.vp}] ${f.id}: ${f.reason}`);
    for (const f of failed) console.log(`FAIL [${f.browser} ${f.vp}] ${f.id}: ${f.reason}`);
    const verdict = failed.length ? "FAILED" : flaky.length ? "PASSED WITH FLAKY CHECKS" : "ALL PASSED";
    console.log(`${verdict}: ${passed.length}/${all.length} passed${flaky.length ? `, ${flaky.length} flaky` : ""}${failed.length ? `, ${failed.length} failed` : ""} in ${secs(Date.now() - t0)}${failed.length || flaky.length ? `; screenshots in ${path.relative(process.cwd(), outDir)}` : ""}`);
    process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
    console.error(e);
    process.exit(2);
});
