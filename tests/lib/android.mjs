// Real Android Chrome, in Google's Android emulator, driven over the same
// DevTools protocol as desktop Chromium: adb forwards Chrome's devtools
// socket to a local port, and forwards the throwaway Stash's port back into
// the phone, so the page loads http://127.0.0.1:<port> exactly as on the
// desktop.
//
// One-time setup (see tests/README.md): the SDK lives in ANDROID_HOME
// (default /mnt/cool/android-sdk) with the emulator, platform-tools and an
// Android 16 Google Play image, and an AVD named refract-android in
// ANDROID_AVD_HOME (default $ANDROID_HOME/avd). The first run boots it,
// gets Chrome past its first-run screens and leaves a "refract-ready" mark
// in the AVD. Every run after that cold-boots with -read-only: the phone
// starts as it was left by that first run, nothing a run does is kept, and
// several runs can share it. (No snapshots: the emulator cannot save one
// while Android draws with the host GPU's Vulkan, and the real GPU path is
// worth the ~30 s boot.)

import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Chromium } from "./browser.mjs";
import { start, stop, freePort, sleep } from "./proc.mjs";
import { assertScratch } from "./stash.mjs";

const run = promisify(execFile);
export const SDK = process.env.ANDROID_HOME || "/mnt/cool/android-sdk";
const AVD_HOME = process.env.ANDROID_AVD_HOME || path.join(SDK, "avd");
const AVD = process.env.REFRACT_TEST_AVD || "refract-android";
const ADB = path.join(SDK, "platform-tools/adb");
const EMULATOR = path.join(SDK, "emulator/emulator");
const CHROME = "com.android.chrome";
// Chrome reads its command line from here once it is the debug app.
const CHROME_FLAGS = "_ --disable-fre --no-default-browser-check --no-first-run --disable-features=Translate,SigninPromo";

const env = () => ({ ...process.env, ANDROID_HOME: SDK, ANDROID_SDK_ROOT: SDK, ANDROID_AVD_HOME: AVD_HOME });

async function adb(serial, ...args) {
    const { stdout } = await run(ADB, ["-s", serial, ...args], { env: env(), timeout: 60000 });
    return stdout.trim();
}

const READY = path.join(AVD_HOME, `${AVD}.avd`, "refract-ready");

// An even console port the emulator can take (it also uses port + 1).
async function emulatorPort() {
    for (let p = 5600; p < 5680; p += 2) {
        const { stdout } = await run(ADB, ["devices"], { env: env() }).catch(() => ({ stdout: "" }));
        if (stdout.includes(`emulator-${p}\t`)) continue;
        const net = await import("node:net");
        const free = await new Promise((r) => {
            const s = net.createServer().once("error", () => r(false)).listen(p, "127.0.0.1", () => s.close(() => r(true)));
        });
        if (free) return p;
    }
    throw new Error("no free emulator port in 5600-5680");
}

async function booted(serial, child, log, ms) {
    const t0 = Date.now();
    for (;;) {
        if (child.exitCode !== null) throw new Error(`the Android emulator exited; see ${log}`);
        const v = await adb(serial, "shell", "getprop", "sys.boot_completed").catch(() => "");
        if (v === "1") return;
        if (Date.now() - t0 > ms) throw new Error(`Android did not finish booting in ${ms / 1000} s; see ${log}`);
        await sleep(500);
    }
}

// Right after boot Android can still refuse to start an app for a few
// seconds; try for up to 30 s.
async function startChrome(serial) {
    for (const t0 = Date.now(); ;) {
        try {
            await adb(serial, "shell", "am", "force-stop", CHROME);
            await adb(serial, "shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", "about:blank", "-n", `${CHROME}/com.google.android.apps.chrome.Main`);
            return;
        } catch (e) {
            if (Date.now() - t0 > 30000) throw e;
            await sleep(1000);
        }
    }
}

export class Android extends Chromium {
    static async launch(dir) {
        if (!fs.existsSync(EMULATOR) || !fs.existsSync(path.join(AVD_HOME, `${AVD}.avd`))) {
            throw new Error(`no Android emulator set up: expected ${EMULATOR} and the AVD ${AVD} in ${AVD_HOME} (tests/README.md, "Android")`);
        }
        const b = new Android();
        b.dir = assertScratch(dir);
        const first = !fs.existsSync(READY);
        const cport = await emulatorPort();
        b.serial = `emulator-${cport}`;
        const log = path.join(dir, "android.log");
        // No internet: everything a check loads comes over adb from this
        // machine, and with internet Google Play services updates itself on
        // every boot and force-restarts Chrome to load the update, mid-check.
        const args = ["-avd", AVD, "-port", String(cport), "-no-window", "-no-audio", "-no-boot-anim", "-gpu", process.env.REFRACT_TEST_AVD_GPU || "host", "-dns-server", "127.0.0.1"];
        args.push("-no-snapshot");
        // A clean phone every run: the set-up one, and keep nothing.
        if (!first) args.push("-read-only");
        b.child = start(EMULATOR, args, { log, env: env() });
        await run(ADB, ["-s", b.serial, "wait-for-device"], { env: env(), timeout: 180000 });
        await booted(b.serial, b.child, log, first ? 240000 : 90000);
        await adb(b.serial, "shell", "svc", "wifi", "disable").catch(() => {});
        await adb(b.serial, "shell", "svc", "data", "disable").catch(() => {});
        if (first) {
            // Once: Chrome without its welcome screens, a screen that stays on.
            await adb(b.serial, "shell", "settings", "put", "global", "stay_on_while_plugged_in", "7");
            await adb(b.serial, "shell", "settings", "put", "system", "screen_off_timeout", "2147483647");
            await adb(b.serial, "shell", "input", "keyevent", "KEYCODE_WAKEUP");
            await adb(b.serial, "shell", "wm", "dismiss-keyguard").catch(() => {});
            await adb(b.serial, "shell", "am", "set-debug-app", "--persistent", CHROME);
            await adb(b.serial, "shell", `echo '${CHROME_FLAGS}' > /data/local/tmp/chrome-command-line`);
            await startChrome(b.serial);
            await sleep(8000);
            fs.writeFileSync(READY, `set up ${new Date().toISOString()}\n`);
        }
        await startChrome(b.serial);
        b.port = await freePort();
        await adb(b.serial, "forward", `tcp:${b.port}`, "localabstract:chrome_devtools_remote");
        const t0 = Date.now();
        for (;;) {
            try {
                const r = await fetch(`http://127.0.0.1:${b.port}/json/version`);
                if (r.ok) break;
            } catch { /* not up yet */ }
            if (b.child.exitCode !== null) throw new Error(`the Android emulator exited; see ${log}`);
            if (Date.now() - t0 > 60000) throw new Error("Chrome on Android did not open its devtools socket");
            await sleep(300);
        }
        // Chrome replaces its first page process once while it starts, which
        // cuts any connection made before then: wait until its tabs have
        // stayed the same for 3 s, and at least 8 s from the start.
        let last = "";
        let same = 0;
        for (const t1 = Date.now(); ;) {
            await sleep(1000);
            const ids = await fetch(`http://127.0.0.1:${b.port}/json/list`).then((r) => r.json()).then((l) => l.map((t) => t.id).sort().join()).catch(() => "");
            same = ids && ids === last ? same + 1 : 0;
            last = ids;
            if (same >= 3 && Date.now() - t0 > 8000) break;
            if (Date.now() - t1 > 60000) throw new Error("Chrome on Android did not settle");
        }
        const v = await (await fetch(`http://127.0.0.1:${b.port}/json/version`)).json();
        const release = await adb(b.serial, "shell", "getprop", "ro.build.version.release").catch(() => "?");
        b.version = `${v.Browser} on Android ${release}`;
        return b;
    }

    // Make a port on this machine reachable inside the phone at the same
    // number (the throwaway Stash, the fake scraper and stash-box).
    async reverse(port) {
        await adb(this.serial, "reverse", `tcp:${port}`, `tcp:${port}`);
    }

    async newPage(opt = {}) {
        // Chrome on Android has no separate browser contexts to offer.
        const page = await super.newPage({ ...opt, isolated: false });
        page.android = true;
        // If the phone drops the tab's connection, note what was on screen
        // and which tabs Chrome had, for the run's android-events.txt.
        const closed = page.ws.onclose;
        page.ws.onclose = (...a) => {
            closed(...a);
            const at = new Date().toISOString();
            Promise.all([
                adb(this.serial, "shell", "dumpsys", "window").then((o) => o.split("\n").filter((l) => /mCurrentFocus|mFocusedApp/.test(l)).join(" | ")).catch((e) => String(e)),
                fetch(`http://127.0.0.1:${this.port}/json/list`).then((r) => r.json()).then((l) => l.map((t) => `${t.type} ${t.id.slice(0, 8)} ${t.url.slice(0, 80)}`).join(" ; ")).catch((e) => String(e)),
            ]).then(([focus, tabs]) => fs.appendFileSync(path.join(this.dir, "android-events.txt"), `${at} tab ${page.target.id.slice(0, 8)} connection closed; focus: ${focus}; tabs: ${tabs}\n`));
        };
        // The phone's own screen, not a desktop window made small: the
        // runner's phone size means "the real screen"; a check that asks
        // for another size still gets it, at the phone's own pixel ratio.
        page.viewport = async (w, h, { mobile = false } = {}) => {
            if (!mobile) return;
            if (w === 390 && h === 844) {
                await page.send("Emulation.clearDeviceMetricsOverride");
                return;
            }
            await page.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 0, mobile: true });
        };
        return page;
    }

    async close() {
        try { if (this.bs) this.bs.ws.close(); } catch { /* gone */ }
        // Android's own log (Chrome crashes, the low-memory killer) for later.
        try {
            const { stdout } = await run(ADB, ["-s", this.serial, "logcat", "-d", "-v", "time"], { env: env(), timeout: 30000, maxBuffer: 64 << 20 });
            fs.writeFileSync(path.join(this.dir, "android-logcat.txt"), stdout);
        } catch { /* no log */ }
        await adb(this.serial, "emu", "kill").catch(() => {});
        await stop(this.child, 15000);
    }
}
