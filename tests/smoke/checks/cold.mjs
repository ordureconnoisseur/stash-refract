// First visits. Ten times: a new browser (a profile made on disk for it,
// so nothing cached and no browser storage), and nothing of Refract's on
// the server either. Each one opens home and, once Refract has started
// there, loads /scenes in full; the scene list must draw every time.
//
// It guards the blank /scenes of 1.26.1's testing: .main empty, no list,
// no spinner, no error, about one load in four in Chromium. That one was
// not Refract's. Stash makes its own browser database on a browser's first
// page, and Chromium froze that page in its back-forward cache in the
// middle of it, so /scenes waited for the database forever (see
// storeReady in harness.mjs, which every load here waits for, as a
// person's first page gets to). Anything Refract does on a first visit
// that leaves /scenes empty shows up here.
import fs from "node:fs";
import path from "node:path";
import { CACHE } from "../../lib/library.mjs";
import { assertScratch } from "../../lib/stash.mjs";
import { launch } from "../../lib/browser.mjs";
import { removeOnExit, forget } from "../../lib/proc.mjs";
import { fail, JS, VIEWPORTS } from "../harness.mjs";

export const COLD_LOADS = 10;

const DRAWN = `(() => { ${JS.visible}; return Array.from(document.querySelectorAll(".refract-scenegrid-canvas")).some((e) => __laid(e)); })()`;
const STATE = `(() => {
    const m = document.querySelector(".main");
    return { main: m ? m.children.length : -1, list: !!document.querySelector(".main .item-list-container"), spinner: !!document.querySelector(".main .LoadingIndicator") };
})()`;

export const coldScenes = {
    id: "page/scenes-cold",
    title: `/scenes draws its list on ${COLD_LOADS} first visits from new browsers`,
    vp: ["desktop"],
    // Ten browsers, each making Stash's database once: 70 s in Firefox,
    // and the database alone can take 9 s a browser on a busy machine.
    timeout: 300000,
    async run(ctx) {
        const saved = await ctx.stash.refract();
        const v = VIEWPORTS.desktop;
        const took = [];
        try {
            for (let i = 1; i <= COLD_LOADS; i++) {
                await ctx.stash.gql('mutation($v: Any){ configureUISetting(key: "refract", value: $v) }', { v: {} });
                const dir = assertScratch(path.join(CACHE, `cold-${process.pid}-${ctx.kind}-${i}`));
                removeOnExit(dir);
                const browser = await launch(ctx.kind, dir);
                let page = null;
                try {
                    page = await browser.newPage();
                    await page.activate().catch(() => {});
                    await page.viewport(v.w, v.h, { mobile: v.mobile });
                    await page.goto(ctx.base + "/");
                    await ctx.waitFor("document.body && document.body.classList.contains('stash-liquid-glass')", 20000, `Refract to start (first visit ${i})`, page);
                    // Then straight on, as soon as Stash has its database: no
                    // wait for the home rows, so a first visit that leaves
                    // early is what this tries.
                    await ctx.storeReady(page);
                    const t0 = Date.now();
                    await page.goto(ctx.base + "/scenes");
                    const ok = await ctx.waitFor(DRAWN, 10000, "the scene list", page).then(() => true, () => false);
                    if (!ok) {
                        const st = await page.ev(STATE).catch(() => null);
                        const why = !st ? "" : st.main === 0 ? ": the page's main area is empty (Stash drew no list, no spinner)" : st.spinner ? ": still loading" : st.list ? ": Stash's list is there without Refract's grid" : "";
                        throw fail(`first visit ${i} of ${COLD_LOADS}: /scenes drew no scene list in ${(ctx.t(10000) / 1000).toFixed(0)}s${why}`);
                    }
                    took.push(Date.now() - t0);
                } finally {
                    if (page) {
                        await ctx.gather(page);
                        ctx.extraLogs.push(...page.logs);
                        await page.close().catch(() => {});
                    }
                    await browser.close().catch(() => {});
                    fs.rmSync(dir, { recursive: true, force: true });
                    forget(dir);
                }
            }
        } finally {
            await ctx.stash.gql('mutation($v: Any){ configureUISetting(key: "refract", value: $v) }', { v: saved });
        }
        return `${COLD_LOADS} of ${COLD_LOADS} first visits drew the scene list (in ${Math.min(...took)} to ${Math.max(...took)} ms)`;
    },
};

export default [coldScenes];
