// Child processes for the suite: every one runs on the background cores
// (8-15, 24-31), in its own process group, and is killed when the suite
// ends, however it ends. Nothing here touches a process the suite did not
// start.
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";

const CORES = "8-15,24-31";
const kids = new Set();

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Start `cmd args` in the background. Output goes to `log` (a file path).
export function start(cmd, args, { log, env, cwd } = {}) {
    const out = log ? fs.openSync(log, "a") : "ignore";
    const child = spawn("taskset", ["-c", CORES, cmd, ...args], {
        stdio: ["ignore", out, out],
        env: { ...process.env, ...(env || {}) },
        cwd,
        detached: true,
    });
    if (typeof out === "number") fs.closeSync(out);
    kids.add(child);
    child.on("exit", () => kids.delete(child));
    return child;
}

// Kill one child's whole process group (a browser's helpers go with it).
export async function stop(child, graceMs = 3000) {
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    const gone = new Promise((r) => child.once("exit", r));
    try { process.kill(-child.pid, "SIGTERM"); } catch { /* already gone */ }
    const t = setTimeout(() => {
        try { process.kill(-child.pid, "SIGKILL"); } catch { /* already gone */ }
    }, graceMs);
    await gone;
    clearTimeout(t);
}

// Folders to delete when the process is stopped early (a run's scratch
// Stash), unless the caller takes them back off with forget().
const dirs = new Set();
export const removeOnExit = (dir) => dirs.add(dir);
export const forget = (dir) => dirs.delete(dir);

export function stopAllNow() {
    for (const c of kids) {
        try { process.kill(-c.pid, "SIGKILL"); } catch { /* already gone */ }
    }
    kids.clear();
    for (const d of dirs) {
        if (/refract-tests/.test(d)) try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* best effort */ }
    }
    dirs.clear();
}

let hooked = false;
export function killOnExit() {
    if (hooked) return;
    hooked = true;
    process.on("exit", stopAllNow);
    for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) {
        process.on(sig, () => {
            stopAllNow();
            process.exit(130);
        });
    }
}

// A free TCP port on 127.0.0.1. Ports in `avoid` are never handed out, and
// the ones handed out in this process are not handed out twice.
const given = new Set([9999, 9973, 9341]);
export async function freePort() {
    for (let i = 0; i < 50; i++) {
        const p = await new Promise((res, rej) => {
            const s = net.createServer();
            s.unref();
            s.on("error", rej);
            s.listen(0, "127.0.0.1", () => {
                const port = s.address().port;
                s.close(() => res(port));
            });
        });
        if (!given.has(p)) {
            given.add(p);
            return p;
        }
    }
    throw new Error("no free port");
}

export async function waitHttp(url, ms = 30000) {
    const t0 = Date.now();
    let last = "";
    while (Date.now() - t0 < ms) {
        try {
            const r = await fetch(url);
            if (r.status < 500) return r;
            last = "status " + r.status;
        } catch (e) {
            last = String(e.cause || e);
        }
        await sleep(200);
    }
    throw new Error(`timeout waiting for ${url}: ${last}`);
}

// Run a command to the end (ffmpeg, git). Throws with its output on failure.
export function run(cmd, args, { cwd, input } = {}) {
    return new Promise((res, rej) => {
        const child = spawn("taskset", ["-c", CORES, cmd, ...args], { cwd, stdio: ["pipe", "pipe", "pipe"] });
        let out = "";
        let err = "";
        child.stdout.on("data", (d) => (out += d));
        child.stderr.on("data", (d) => (err += d));
        if (input) child.stdin.end(input);
        else child.stdin.end();
        child.on("error", rej);
        // "close", not "exit": exit can come before the last of stdout is
        // read, which under load gave an empty `git ls-files` and a Stash
        // with no Refract in it.
        child.on("close", (code) => (code === 0 ? res(out) : rej(new Error(`${cmd} ${args.join(" ")} exited ${code}: ${err.slice(-800)}`))));
    });
}
