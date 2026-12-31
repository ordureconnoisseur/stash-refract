// A phone browser hides its address bar when the page is scrolled down and
// brings it back on the way up. The window gets taller or shorter by the
// bar and nothing else changes: the cards keep their size and their
// pictures. Each canvas grid answered any window resize by dropping every
// card and picture and starting again, so the whole list went dark, then
// showed its captions, then its pictures, on every change of direction
// (forum posts #253, #259 and #265).
//
// The bar is played by making the window 56 px shorter, then tall again.
// From before the change until 1.5 s after it, every frame's canvas is read
// right after it is drawn, and its mean brightness may not fall. Test
// browsers have no bar of their own, so this is a stand-in for one.
import { fail } from "../harness.mjs";

const BAR = 56;
const PAGES = [
    { url: "/performers", canvas: "canvas.refract-grid-canvas" },
    { url: "/scenes", canvas: "canvas.refract-scenegrid-canvas" },
    { url: "/galleries", canvas: "canvas.refract-eg-canvas" },
];

// Registered after the grid's own callback, so each frame runs after it. At
// rest a grid leaves some frames undrawn (grid/src/restCap.ts): the screen
// keeps the last one but a read finds an empty canvas, so the watcher sends
// the event that tells the grid somebody is at the page.
const WATCH = (sel) => `(() => {
    const c = document.createElement("canvas"); c.width = 24; c.height = 48;
    const g = c.getContext("2d", { willReadFrequently: true });
    const w = window.__smokeBar = { on: true, light: [] };
    const step = () => {
        if (!w.on) return;
        window.dispatchEvent(new Event("wheel"));
        const src = document.querySelector(${JSON.stringify(sel)});
        g.clearRect(0, 0, 24, 48);
        if (src && src.width && src.height) g.drawImage(src, 0, 0, 24, 48);
        const d = g.getImageData(0, 0, 24, 48).data;
        let s = 0;
        for (let i = 0; i < d.length; i += 4) s += (d[i] + d[i + 1] + d[i + 2]) / 3 * d[i + 3] / 255;
        w.light.push(Math.round(s / (d.length / 4) * 10) / 10);
        requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    return true;
})()`;

const addressBar = {
    id: "grid/address-bar-keeps-pictures",
    title: "when a phone's address bar hides or shows, a list keeps every card and picture on screen",
    vp: ["phone"],
    async run(ctx) {
        const { w, h } = ctx.page.vp, said = [];
        for (const { url, canvas } of PAGES) {
            await ctx.goto(url);
            await ctx.waitFor(`!!document.querySelector(${JSON.stringify(canvas)})`, 20000, `${url}'s canvas`);
            await ctx.ev(WATCH(canvas));
            try {
                await ctx.waitFor(`(() => { const l = window.__smokeBar.light.slice(-20); return l.length === 20 && l[0] > 5 && Math.min(...l) > Math.max(...l) * 0.95; })()`, 25000, `${url}: a list at rest`).catch(async (e) => { throw fail(`${e.message} (last frames ${await ctx.ev(`window.__smokeBar.light.slice(-12).join(" ")`)})`); });
                const from = await ctx.ev(`window.__smokeBar.light.length`);
                for (const tall of [h - BAR, h]) {
                    await ctx.page.viewport(w, tall, { mobile: true });
                    await ctx.waitFor(`innerHeight === ${tall}`, 5000, `a window ${tall} px tall`);
                    await ctx.sleep(1500);
                }
                const r = await ctx.ev(`(() => { const b = window.__smokeBar; return { before: b.light[${from} - 1], after: b.light.slice(${from}) }; })()`);
                const low = Math.min(...r.after), dark = r.after.filter((v) => v < r.before * 0.75).length;
                if (dark) throw fail(`${url}: the list went dark, from ${r.before} to ${low} (${dark} of ${r.after.length} frames below three quarters)`);
                said.push(`${url} ${r.before}, lowest ${low} over ${r.after.length} frames`);
            } finally {
                await ctx.ev(`(window.__smokeBar && (window.__smokeBar.on = false), true)`).catch(() => {});
                await ctx.page.viewport(w, h, { mobile: true });
            }
        }
        return said.join("; ");
    },
};

export default [addressBar];
