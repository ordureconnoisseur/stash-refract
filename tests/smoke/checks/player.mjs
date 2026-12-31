// The scene player: how long its controls stay, its centre buttons, the
// speed it keeps, the keys Refract adds, what a finger can reach, and the
// side panel left as it was. The player is Stash's; refract.js
// (refractSetupScenePlayer and round it), css/06_scene_player.css and
// pages-scene's SceneRoute.tsx are what is checked.
import { fail } from "../harness.mjs";

const BOX = `document.querySelector(".scene-player-container .video-js")`;
const P = `(${BOX} || {}).player`;

// The player, ready, on a scene of the test library (`k`-th by title),
// with nothing kept from an earlier check.
async function openScene(ctx, k = 0, clear = true) {
    const s = (await ctx.stash.gql('{ findScenes(filter: { per_page: 6, sort: "title" }) { scenes { id files { duration frame_rate } } } }')).findScenes.scenes[k];
    if (clear) await ctx.ev(`(["refract.playerRate", "refract.playerKeys", "refract.scenePanelFolded"].forEach((x) => localStorage.removeItem(x)), true)`).catch(() => {});
    await ctx.goto(`/scenes/${s.id}`);
    await ctx.waitFor(`!!(${P} && ${BOX}.querySelector(".st-overlay-play"))`, 20000, "the scene player set up");
    return { id: s.id, duration: s.files[0].duration, fps: s.files[0].frame_rate };
}
// Playing makes Stash record a play and the resume point, which the write
// guard refuses. Stash's own switch for that is off while a check runs, on
// the test Stash, and put back after (as perf.mjs does).
const untracked = (run) => async (ctx) => {
    const ui = (await ctx.stash.gql("{ configuration { ui } }")).configuration.ui || {};
    const had = Object.prototype.hasOwnProperty.call(ui, "trackActivity") ? ui.trackActivity : null;
    await ctx.stash.gql(`mutation { configureUISetting(key: "trackActivity", value: false) }`);
    try {
        return await run(ctx);
    } finally {
        await ctx.goto("/").catch(() => {});
        await ctx.stash.gql(`mutation($v: Any) { configureUISetting(key: "trackActivity", value: $v) }`, { v: had });
    }
};
const play = (ctx) => ctx.ev(`(${P}.muted(true), ${P}.loop(true), ${P}.play(), true)`).then(() => ctx.waitFor(`!${P}.paused() && ${P}.currentTime() > 0.05`, 15000, "the video playing"));
const pause = (ctx) => ctx.ev(`(${P}.pause(), true)`).then(() => ctx.waitFor(`${P}.paused()`, 5000, "the video paused"));
const at = (ctx, t) => ctx.ev(`(${P}.currentTime(${t}), true)`).then(() => ctx.waitFor(`!${P}.seeking() && Math.abs(${P}.currentTime() - ${t}) < 0.3`, 8000, `the video at ${t} s`));
const middle = (ctx, sel) => ctx.ev(`(() => { const e = ${BOX}${sel ? `.querySelector(${JSON.stringify(sel)})` : ""}; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, l: r.left, t: r.top }; })()`);
const inView = (ctx) => ctx.ev(`(${BOX}.scrollIntoView({ block: "center" }), true)`).then(() => ctx.frames(3));
const SHOWN = (sel) => `(() => { const e = ${BOX}.querySelector(${JSON.stringify(sel)}); if (!e) return false; let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === "none") return false; o *= +s.opacity; } return o > 0.5 && getComputedStyle(e).visibility !== "hidden"; })()`;

export const controlsLast = {
    id: "player/controls-last",
    title: "the player's controls stay up long enough to use after the last movement or touch (Stash hides them after 0.7 s), and still go",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await openScene(ctx);
        await inView(ctx);
        await play(ctx);
        const want = await ctx.ev(`matchMedia("(hover: none) and (pointer: coarse)").matches ? 3000 : 2000`);
        const set = await ctx.ev(`${P}.options_.inactivityTimeout`);
        if (set !== want) throw fail(`the player hides its controls after ${set} ms, not ${want}`);
        const c = await middle(ctx);
        if (ctx.vp !== "phone") {
            await ctx.page.mouse("move", c.l + c.w * 0.3, c.t + c.h * 0.3);
            await ctx.page.mouse("move", c.l + c.w * 0.32, c.t + c.h * 0.3);
        } else await ctx.ev(`(${P}.reportUserActivity(), true)`);
        await ctx.waitFor(`${P}.userActive()`, 3000, "the controls up");
        const t0 = Date.now();
        await ctx.waitFor(`!${P}.userActive()`, 8000, "the controls to go again");
        const stayed = Date.now() - t0;
        if (stayed < want - 700) throw fail(`the controls went after ${stayed} ms`);
        return `up for ${(stayed / 1000).toFixed(1)} s after the last movement`;
    },
};

export const centreButtons = {
    id: "player/centre-buttons",
    title: "the centre buttons go back and forward and play, by whichever name this Stash gives its own; its own pair stays out of the bar; the keyboard still works after one is pressed",
    vp: ["desktop"],
    async run(ctx) {
        const s = await openScene(ctx);
        await inView(ctx);
        await play(ctx);
        await pause(ctx);
        const press = async (sel) => {
            const c = await middle(ctx);
            // a hand keeps moving: one movement on a busy machine can be
            // over before the player is done seeking
            const t0 = Date.now();
            for (let k = 0; !(await ctx.ev(SHOWN(sel))); k++) {
                if (Date.now() - t0 > 6000) throw fail(`${sel} did not show under a moving pointer (${await ctx.ev(`${BOX}.className`)})`);
                await ctx.page.mouse("move", c.l + c.w * (0.3 + (k % 5) / 50), c.t + c.h * 0.3);
                await ctx.sleep(120);
            }
            const b = await middle(ctx, sel);
            await ctx.page.click(b.x, b.y);
        };
        await at(ctx, 6);
        await press(".st-overlay-back");
        await ctx.waitFor(`${P}.currentTime() < 0.5`, 4000, "the back button to go back from 6 s");
        await at(ctx, 1);
        await press(".st-overlay-forward");
        await ctx.waitFor(`${P}.currentTime() > ${s.duration - 1}`, 4000, "the forward button to go to the end of a short clip");
        const own = await ctx.ev(`[...${BOX}.querySelectorAll(".vjs-control-bar .vjs-seek-button, .vjs-control-bar .vjs-skip-backward-10, .vjs-control-bar .vjs-skip-forward-10")].map((b) => [b.className, getComputedStyle(b).display])`);
        const out = own.filter(([, d]) => d !== "none");
        if (out.length) throw fail(`Stash's own 10 second buttons are in the bar too: ${JSON.stringify(out)}`);
        await at(ctx, 1);
        await press(".st-overlay-play");
        await ctx.waitFor(`!${P}.paused()`, 4000, "the centre play button to play");
        // past the overlay's fade, which is when the focus used to be lost
        await ctx.page.mouse("move", 3, 3);
        await ctx.sleep(1600);
        await ctx.page.key("Space");
        await ctx.waitFor(`${P}.paused()`, 3000, "Space to pause after the centre button was pressed").catch(async () => {
            throw fail(`Space does nothing after the centre button; the focus is on ${await ctx.ev(`document.activeElement && (document.activeElement.className || document.activeElement.tagName)`)}`);
        });
        return `back, forward and play work (${own.length} of Stash's own, hidden); Space pauses after`;
    },
};

export const speedKept = {
    id: "player/speed-kept",
    title: "a chosen speed is there on the next scene and shows in the bar; one set by something else is not kept; back at 1x nothing shows",
    vp: ["desktop"],
    async run(ctx) {
        await openScene(ctx);
        try {
            await ctx.ev(`(${P}.playbackRate(2), true)`);
            await ctx.waitFor(`${P}.playbackRate() === 2`, 4000, "a plugin's own speed");
            await ctx.sleep(200);
            if (await ctx.ev(`localStorage.getItem("refract.playerRate")`)) throw fail("a speed nobody chose was kept");
            await ctx.ev(`(${P}.playbackRate(1), true)`);
            await ctx.waitFor(`${P}.playbackRate() === 1`, 4000, "1x again");
            await ctx.page.key(">", { shift: true });
            await ctx.waitFor(`${P}.playbackRate() === 1.25`, 4000, "> to go up a step");
            await ctx.page.key(">", { shift: true });
            await ctx.waitFor(`${P}.playbackRate() === 1.5 && localStorage.getItem("refract.playerRate") === "1.5"`, 4000, "> to go up another and be kept");
            await openScene(ctx, 1, false);
            await ctx.waitFor(`${P}.playbackRate() === 1.5`, 4000, "the next scene at 1.5x").catch(async () => {
                throw fail(`the next scene opened at ${JSON.stringify(await ctx.ev(`(() => { const v = ${BOX}.querySelector("video"); return { player: ${P}.playbackRate(), playerDefault: ${P}.defaultPlaybackRate(), video: v.playbackRate, videoDefault: v.defaultPlaybackRate, ready: v.readyState, src: v.currentSrc, last: ${P}.cache_.lastPlaybackRate, kept: localStorage.getItem("refract.playerRate"), box: ${BOX}.className }; })()`))}`);
            });
            await play(ctx);
            const v = await ctx.ev(`(() => { const b = ${BOX}.querySelector(".vjs-playback-rate"); return { video: ${BOX}.querySelector("video").playbackRate, shown: getComputedStyle(b).display !== "none", label: b.querySelector(".vjs-playback-rate-value").textContent, slider: (${BOX}.querySelector(".refract-src-rate-val") || {}).textContent }; })()`);
            if (process.env.PLAYER_SHOTS) { await inView(ctx); const c = await middle(ctx); await ctx.page.mouse("move", c.l + c.w * 0.3, c.t + c.h * 0.4); await ctx.sleep(500); await ctx.shot("player-speed"); }
            if (v.video !== 1.5) throw fail(`the next scene plays at ${v.video}x once started`);
            if (!v.shown || v.label !== "1.5x") throw fail(`the bar does not say 1.5x (${JSON.stringify(v)})`);
            if (v.slider !== undefined && v.slider !== "1.5x") throw fail(`the source panel's slider says ${v.slider}`);
            await ctx.page.key("<", { shift: true });
            // at once, before the menu has caught up
            await ctx.page.key("<", { shift: true });
            await ctx.waitFor(`${P}.playbackRate() === 1 && getComputedStyle(${BOX}.querySelector(".vjs-playback-rate")).display === "none"`, 4000, "1x, and nothing in the bar").catch(async () => {
                throw fail(`after < twice: ${JSON.stringify(await ctx.ev(`(() => { const b = ${BOX}.querySelector(".vjs-playback-rate"); return { rate: ${P}.playbackRate(), video: ${BOX}.querySelector("video").playbackRate, bar: b.className, display: getComputedStyle(b).display, box: ${BOX}.className, kept: localStorage.getItem("refract.playerRate"), focus: document.activeElement.className || document.activeElement.tagName }; })()`))}`);
            });
            // the panel's slider: two arrow presses in a row, each a step
            if (v.slider) {
                await ctx.ev(`(${BOX}.querySelector(".refract-src-slider").closest(".vjs-menu").classList.add("vjs-lock-showing"), ${BOX}.querySelector(".refract-src-slider").focus(), true)`);
                await ctx.page.key("ArrowRight");
                await ctx.waitFor(`${P}.playbackRate() === 1.25`, 4000, "the slider's first step");
                await ctx.page.key("ArrowRight");
                await ctx.waitFor(`${P}.playbackRate() === 1.5`, 4000, "the slider's second step, the focus still on it").catch(async () => {
                    throw fail(`the slider lost the keyboard after one step (now ${await ctx.ev("document.activeElement.className")})`);
                });
            }
            return `1.5x kept for the next scene and shown in the bar${v.slider ? ", slider with it" : ""}; gone at 1x`;
        } finally {
            await ctx.ev(`(localStorage.removeItem("refract.playerRate"), true)`).catch(() => {});
        }
    },
};

export const extraKeys = {
    id: "player/extra-keys",
    title: "; and ' step one frame, { and } go to the marker before and after; none of them while typing, or with the setting off",
    vp: ["desktop"],
    async run(ctx) {
        const s = await openScene(ctx);
        try {
            // through the call Stash's page makes for each of a scene's
            // markers: markers saved on the server want preview files
            await ctx.ev(`([2, 5].forEach((t) => ${P}.markers().addDotMarker({ title: "Smoke " + t, seconds: t, primaryTag: { name: "Smoke" } })), true)`);
            await play(ctx);
            await pause(ctx);
            await at(ctx, 3);
            const frame = 1 / s.fps;
            const now = () => ctx.ev(`${P}.currentTime()`);
            const stepTo = async (key, from, dir) => {
                await ctx.page.key(key);
                const n = Math.floor(from * s.fps + 0.01) + dir;
                await ctx.waitFor(`!${P}.seeking() && Math.abs(${P}.currentTime() - ${(n + 0.5) * frame}) < ${frame * 0.3}`, 4000, `${key} to land on frame ${n}`);
                return now();
            };
            let t = await now();
            t = await stepTo("'", t, 1);
            t = await stepTo("'", t, 1);
            t = await stepTo(";", t, -1);
            await ctx.page.key("}", { shift: true });
            await ctx.waitFor(`Math.abs(${P}.currentTime() - 5) < 0.1`, 4000, "} to go to the marker at 5 s");
            await ctx.page.key("{", { shift: true });
            await ctx.waitFor(`Math.abs(${P}.currentTime() - 2) < 0.1`, 4000, "{ to go back to the marker at 2 s");
            // typing
            await ctx.ev(`(() => { const i = document.createElement("input"); i.id = "smoke-typing"; document.body.appendChild(i); i.focus(); return true; })()`);
            await ctx.page.key("}", { shift: true });
            await ctx.page.key("'");
            await ctx.sleep(400);
            const typed = await ctx.ev(`(() => { const i = document.getElementById("smoke-typing"); const v = i.value; i.remove(); return v; })()`);
            if (Math.abs((await now()) - 2) > 0.1) throw fail("the keys moved the video while typing");
            if (typed !== "}'") throw fail(`typing "}'" gave ${JSON.stringify(typed)}`);
            // off
            await ctx.ev(`(localStorage.setItem("refract.playerKeys", "0"), true)`);
            await ctx.page.key("}", { shift: true });
            await ctx.sleep(400);
            if (Math.abs((await now()) - 2) > 0.1) throw fail("the keys work with the setting off");
            return `frames of 1/${s.fps} s both ways, markers at 5 and 2 s, quiet while typing and when off`;
        } finally {
            await ctx.ev(`(localStorage.removeItem("refract.playerKeys"), true)`).catch(() => {});
        }
    },
};

export const fingerReach = {
    id: "player/finger-reach",
    title: "on a phone a tap brings back the controls of a paused video, and a tap where the hidden bar is does not press it",
    vp: ["phone"],
    async run(ctx) {
        await openScene(ctx);
        await inView(ctx);
        await play(ctx);
        await pause(ctx);
        await ctx.waitFor(`${BOX}.classList.contains("refract-video-idle")`, 6000, "a paused video's controls to go");
        const c = await middle(ctx);
        await ctx.page.tap(c.l + c.w * 0.2, c.t + c.h * 0.25);
        await ctx.waitFor(SHOWN(".vjs-control-bar .vjs-play-control"), 2500, "a tap on the picture to bring the bar back");
        if (!(await ctx.ev(`${P}.paused()`))) throw fail("the tap that brought the controls back also played the video");
        // playing, bar gone, a tap where its play button is
        await play(ctx);
        const b = await middle(ctx, ".vjs-control-bar .vjs-play-control");
        await ctx.waitFor(`!${P}.userActive()`, 9000, "a playing video's controls to go");
        await ctx.sleep(1100);
        await ctx.page.tap(b.x, b.y);
        await ctx.sleep(500);
        if (await ctx.ev(`${P}.paused()`)) throw fail("a tap on the hidden bar pressed its play button");
        return "paused: a tap shows the bar; playing: a tap low on the picture presses nothing";
    },
};

export const doubleTap = {
    id: "player/double-tap",
    title: "two quick taps on the left of the picture go back 10 s, on the right forward, a third adds 10 more; one tap only shows the controls",
    vp: ["phone"],
    async run(ctx) {
        const s = await openScene(ctx);
        await inView(ctx);
        await play(ctx);
        await pause(ctx);
        // play() loops: at the very end the browser may go round to the start
        await ctx.ev(`(${P}.loop(false), true)`);
        await at(ctx, 5);
        const c = await middle(ctx);
        const left = c.l + c.w * 0.12, right = c.l + c.w * 0.88, y = c.t + c.h * 0.35;
        // Every sign shown, as it is shown: it is up for 0.7 s, less than a
        // busy machine may take to answer.
        await ctx.ev(`(() => { const seen = window.__smokeSigns = []; new MutationObserver(() => { const e = ${BOX}.querySelector(".refract-tapseek.is-on"); const t = e ? (e.classList.contains("is-back") ? "back " : "forward ") + e.lastChild.textContent : ""; if (t !== (seen[seen.length - 1] || "")) seen.push(t); }).observe(${BOX}, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class"] }); return true; })()`);
        await ctx.ev(`(() => { const t = window.__smokeTouch = []; ["touchstart", "touchend"].forEach((n) => window.addEventListener(n, (e) => t.push(Math.round(e.timeStamp)), true)); return true; })()`);
        await ctx.page.tap(right, y);
        await ctx.sleep(900);
        const one = await ctx.ev(`({ t: ${P}.currentTime(), paused: ${P}.paused() })`);
        if (Math.abs(one.t - 5) > 0.1 || !one.paused) throw fail(`one tap moved or played the video (${JSON.stringify(one)})`);
        // `n` quick taps from `from` seconds. A busy machine can spread them
        // out until they are no longer quick: by the page's own clock, and
        // then, and only then, they are made again.
        const quick = async (x, n, from, signs, there, what) => {
            for (let tries = 1; ; tries++) {
                await at(ctx, from);
                await ctx.sleep(900);
                await ctx.ev(`(window.__smokeSigns.length = window.__smokeTouch.length = 0, true)`);
                await ctx.page.taps(x, y, n);
                await ctx.waitFor(`window.__smokeTouch.length >= ${n * 2}`, 4000, "the taps to reach the page");
                const times = await ctx.ev(`window.__smokeTouch`);
                const slow = times.some((t, k) => k && t - times[k - 1] > 250);
                if (slow && tries < 4) continue;
                await ctx.waitFor(`window.__smokeSigns.join("|") === ${JSON.stringify(signs.concat("").join("|"))} && ${there}`, 5000, what).catch(async (err) => {
                    throw fail(`${err.message}: ${JSON.stringify(await ctx.ev(`({ signs: window.__smokeSigns, touches: window.__smokeTouch, t: ${P}.currentTime(), box: ${BOX}.className })`))}`);
                });
                return;
            }
        };
        await quick(left, 2, 5, ["back 10 seconds"], `${P}.currentTime() < 0.2`, "two taps on the left to go back from 5 s to the start");
        await quick(right, 3, 1, ["forward 10 seconds", "forward 20 seconds"], `${P}.currentTime() > ${s.duration - 1}`, "three taps on the right to go forward 20 s, to the end of a short clip");
        if (await ctx.ev(`!!document.fullscreenElement`)) throw fail("the taps went full screen");
        return "back 10 s, forward 20 s with a third tap; one tap leaves the video where it was";
    },
};

export const onePress = {
    id: "player/one-press-plays",
    title: "a file the browser cannot play starts at the first press of the centre button, from Stash's next source; with that refused, the button is there for a second",
    vp: ["desktop", "phone"],
    async run(ctx) {
        await openScene(ctx);
        await inView(ctx);
        // Stash's own first source, made one no browser can read: Stash
        // then goes to its next (a live transcode), as it does by itself.
        const n = await ctx.ev(`(() => { const p = ${P}, s = p.sourceSelector().sources; p.muted(true); s[0].src = URL.createObjectURL(new Blob(["no video"], { type: "video/mp4" })); s[0].type = "video/mp4"; p.src(s[0]); return s.length; })()`);
        if (n < 2) throw fail(`this Stash offers ${n} source`);
        await ctx.sleep(400);
        const press = async () => { const b = await middle(ctx, ".st-overlay-play"); if (ctx.vp === "phone") await ctx.page.tap(b.x, b.y); else await ctx.page.click(b.x, b.y); };
        await press();
        await ctx.waitFor(`!${P}.paused() && ${P}.currentTime() > 0.05`, 25000, "one press to start the next source").catch(async () => {
            throw fail(`after one press: ${JSON.stringify(await ctx.ev(`({ paused: ${P}.paused(), t: ${P}.currentTime(), src: ${P}.currentSource().label, box: ${BOX}.className })`))}`);
        });
        const label = await ctx.ev(`${P}.currentSource().label`);
        // The way it is left when the browser wants a press for the second
        // source too: paused, waiting, not started.
        await pause(ctx);
        await ctx.ev(`(${BOX}.classList.remove("vjs-has-started", "refract-video-idle"), ${BOX}.classList.add("vjs-waiting"), true)`);
        await ctx.frames(3);
        const top = await ctx.ev(`(() => { const r = ${BOX}.querySelector(".st-overlay-play").getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(e && e.closest(".st-overlay-play")) || (e ? String(e.className.baseVal || e.className) : "nothing"); })()`);
        if (top !== true) throw fail(`the centre play button of a waiting video is under ${top}`);
        // video.js says on the console that it could not read the file, which
        // is the point; anything else still fails the check
        const said = ctx.errors().filter((e) => !/MEDIA_ERR_SRC_NOT_SUPPORTED/.test(e.text));
        if (said.length) throw fail(`the console logged: ${said.map((e) => e.text.slice(0, 160)).join(" | ")}`);
        ctx.mark();
        return `one press plays "${label}"; the button stays in reach while it waits`;
    },
};

export const phoneFit = {
    id: "player/phone-fit",
    title: "on a phone an upright video fills the screen's width, the length shows, a finger finds the seek line, a caption stands above the bar, and the quality panel is whole and stays until it is closed",
    vp: ["phone"],
    async run(ctx) {
        const bad = [];
        // The test library's clips are all wide: this one's file is said to
        // be upright on its way to the page.
        const stop = await ctx.page.preload(`(() => { const f = window.fetch; window.fetch = async function () { const r = await f.apply(this, arguments); if (!/graphql/.test(r.url)) return r; const t = await r.clone().text(); if (!/"width":640,"height":360/.test(t)) return r; return new Response(t.replace(/"width":640,"height":360/g, '"width":360,"height":640'), { status: r.status, headers: r.headers }); }; })()`);
        let box;
        try {
            await openScene(ctx);
            box = await ctx.ev(`(() => { const r = ${BOX}.getBoundingClientRect(); return { w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, cls: !!document.querySelector(".VideoPlayer.portrait") }; })()`);
        } finally {
            await stop();
        }
        if (!box.cls) throw fail("the page was not told the video is upright");
        const want = Math.min((box.w * 16) / 9, box.vh * 0.7);
        if (box.w < box.vw - 12 || Math.abs(box.h - want) > 12) bad.push(`an upright video's box is ${Math.round(box.w)} x ${Math.round(box.h)} on a ${box.vw} x ${box.vh} screen`);
        await openScene(ctx, 1);
        await inView(ctx);
        const wide = await middle(ctx);
        if (Math.abs(wide.w / wide.h - 16 / 9) > 0.05) bad.push(`a wide video's box is ${Math.round(wide.w)} x ${Math.round(wide.h)} after an upright one`);
        await ctx.ev(`(() => { const t = ${P}.addTextTrack("captions", "Smoke", "en"); t.addCue(new VTTCue(0, 60, "A caption")); t.mode = "showing"; return true; })()`);
        await play(ctx);
        // up, and kept up for the measuring
        const up = async () => { await ctx.ev(`(${P}.reportUserActivity(), ${P}.userActive(true), true)`); await ctx.waitFor(SHOWN(".vjs-control-bar"), 4000, "the bar up"); };
        await up();
        await ctx.sleep(600);
        await up();
        const m = await ctx.ev(`(() => {
            const q = (s) => ${BOX}.querySelector(s), R = (e) => e.getBoundingClientRect();
            const bar = R(q(".vjs-control-bar")), line = R(q(".vjs-progress-control"));
            const on = (dy) => { const e = document.elementFromPoint(line.left + line.width / 2, line.top + line.height / 2 + dy); return !!(e && e.closest(".vjs-progress-control")); };
            let up = 0, down = 0; while (up < 40 && on(-up - 1)) up++; while (down < 40 && on(down + 1)) down++;
            const len = q(".vjs-duration-display"), box = R(q(".vjs-duration"));
            const cue = [...${BOX}.querySelectorAll(".vjs-text-track-cue > div")].map(R).find((r) => r.width);
            const out = [...q(".vjs-control-bar").children].filter((e) => getComputedStyle(e).display !== "none" && R(e).width && (R(e).right > bar.right + 1 || R(e).bottom > bar.bottom + 1)).map((e) => e.className);
            return { finger: up + down + 1, length: len.textContent, seen: R(len).bottom <= box.bottom + 1 && R(len).right <= box.right + 1, barTop: bar.top, barH: bar.height, cueBottom: cue && cue.bottom, out };
        })()`);
        if (m.finger < 28) bad.push(`the seek line takes a finger on ${m.finger} px`);
        if (!/\d:\d\d/.test(m.length) || !m.seen) bad.push(`the length does not show (${JSON.stringify(m.length)})`);
        if (m.out.length || m.barH > 64) bad.push(`the bar is ${Math.round(m.barH)} px high, past its edge: ${m.out.join(" | ") || "nothing"}`);
        if (!(m.cueBottom <= m.barTop + 1)) bad.push(`a caption ends at ${Math.round(m.cueBottom)}, the bar begins at ${Math.round(m.barTop)}`);
        const OPEN = `!!${BOX}.querySelector(".vjs-source-selector .vjs-menu.vjs-lock-showing")`;
        const has = await ctx.ev(`!!${BOX}.querySelector(".refract-src")`);
        let kept = "";
        if (has) {
            await up();
            const g = await middle(ctx, ".vjs-source-selector");
            await ctx.page.tap(g.x, g.y);
            await ctx.waitFor(OPEN, 3000, "the quality panel open");
            await ctx.frames(3);
            const p = await ctx.ev(`(() => { const r = ${BOX}.querySelector(".refract-src").getBoundingClientRect(), b = ${BOX}.getBoundingClientRect(); return { l: r.left - b.left, t: r.top - b.top, r: b.right - r.right, w: r.width, h: r.height }; })()`);
            if (process.env.PLAYER_SHOTS) await ctx.shot("player-panel");
            if (p.l < 0 || p.t < 0 || p.r < 0) bad.push(`the quality panel is cut off (${JSON.stringify(p)})`);
            // only where the page is told there is nothing but a finger
            if (await ctx.ev(`matchMedia("(hover: none) and (pointer: coarse)").matches`)) {
                await ctx.sleep(4500);
                if (!(await ctx.ev(SHOWN(".refract-src")))) bad.push("the open quality panel faded with the controls");
                kept = ", stays while open";
            }
            const paused = await ctx.ev(`${P}.paused()`);
            await ctx.page.tap(wide.l + wide.w * 0.03, wide.t + wide.h * 0.1);
            await ctx.waitFor(`!${OPEN}`, 3000, "").catch(() => bad.push("a tap beside the quality panel does not close it"));
            if ((await ctx.ev(`${P}.paused()`)) !== paused) bad.push("the tap that closed the panel also pressed the video");
        } else bad.push("no quality panel on this scene");
        if (bad.length) throw fail(bad.join("; "));
        return `upright ${Math.round(box.w)} x ${Math.round(box.h)}; length ${m.length}; ${m.finger} px for a finger; caption clear of the bar; panel whole${kept}`;
    },
};

export const pausedControls = {
    id: "player/paused-controls",
    title: "on a phone, tapping a paused picture twice keeps the bar and the centre buttons together",
    vp: ["phone"],
    async run(ctx) {
        await openScene(ctx);
        await inView(ctx);
        await play(ctx);
        await pause(ctx);
        const c = await middle(ctx);
        for (let i = 1; i <= 3; i++) {
            await ctx.page.tap(c.x, c.t + c.h * 0.1);
            await ctx.sleep(600);
            // sooner than the 2.5 s after which both go
            const s = await ctx.ev(`({ bar: ${SHOWN(".vjs-control-bar")}, centre: ${SHOWN(".st-overlay-play")}, idle: ${BOX}.classList.contains("refract-video-idle"), paused: ${P}.paused() })`);
            if (!s.paused) throw fail(`tap ${i} played the video`);
            if (!s.idle && !(s.bar && s.centre)) throw fail(`after tap ${i} the bar is ${s.bar ? "up" : "gone"} and the centre buttons are ${s.centre ? "up" : "gone"}`);
        }
        return "three taps, bar and centre buttons both up";
    },
};

export const panelLeft = {
    id: "page/scene-panel-as-left",
    title: "the scene page's side panel opens folded if it was left folded, and open if it was left open, without the page moving",
    vp: ["desktop"],
    async run(ctx) {
        await openScene(ctx);
        const FOLDED = `(() => { const t = document.querySelector(".scene-tabs"); return !!t && t.classList.contains("collapsed"); })()`;
        try {
            await ctx.waitFor(`!!document.querySelector(".scene-divider button") && !${FOLDED}`, 15000, "the scene page with its panel open");
            const d = await ctx.ev(`(() => { const r = document.querySelector(".scene-divider button").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 200) }; })()`);
            await ctx.page.click(d.x, d.y);
            await ctx.waitFor(FOLDED, 4000, "the panel folded");
            // every width the player has from the first frame it is there
            const stop = await ctx.page.preload(`(() => { const w = window.__smokeWidths = []; const f = () => { const e = document.querySelector(".scene-player-container"); if (e) { const x = Math.round(e.getBoundingClientRect().width); if (x && w[w.length - 1] !== x) w.push(x); } requestAnimationFrame(f); }; requestAnimationFrame(f); })()`);
            let widths;
            try {
                await openScene(ctx, 1, false);
                await ctx.waitFor(FOLDED, 6000, "the next scene with its panel folded");
                await ctx.sleep(500);
                widths = await ctx.ev(`window.__smokeWidths`);
            } finally {
                await stop();
            }
            if (Math.max(...widths) - Math.min(...widths) > 30) throw fail(`the player changed width as the page opened: ${widths.join(", ")} px`);
            const e = await ctx.ev(`(() => { const r = document.querySelector(".scene-divider button").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 200) }; })()`);
            await ctx.page.click(e.x, e.y);
            await ctx.waitFor(`!${FOLDED}`, 4000, "the panel open again");
            await openScene(ctx, 0, false);
            await ctx.sleep(800);
            if (await ctx.ev(FOLDED)) throw fail("the panel was left open and came back folded");
            return `folded on the next scene at ${widths[widths.length - 1]} px from the first frame; open after it was opened`;
        } finally {
            await ctx.ev(`(localStorage.removeItem("refract.scenePanelFolded"), true)`).catch(() => {});
        }
    },
};

export default [controlsLast, centreButtons, speedKept, extraKeys, fingerReach, doubleTap, onePress, phoneFit, pausedControls, panelLeft].map((c) => ({ ...c, run: untracked(c.run) }));
