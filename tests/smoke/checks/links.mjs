// A canvas scene card's own links open their page inside the app. The tag
// count badge (`a.refract-scenegrid-tag`, href /scenes/N) and the performer
// circles (`a.refract-scenegrid-perf`, href /performers/N) only stopped the
// click from reaching the card, so the browser followed the href and loaded
// the whole app again: a cold start of 1 to 2.4 s instead of a route change,
// on a tap that lands mid-card on a phone. The studio logo already routed;
// it is pressed too, so all three are held to the same rule. The other
// canvas grids and the home rows were probed the same way and route.
//
// A page-load marker on `window` survives a route change and not a load.
// Each link is pressed for real (a mouse click on desktop, a touch tap on a
// phone) at a point where it is the topmost element.
import { fail, JS } from "../harness.mjs";

const LINKS = [
    ["tag count badge", "a.refract-scenegrid-tag"],
    ["performer circle", "a.refract-scenegrid-perf"],
    ["studio logo", "a.refract-scenegrid-studio"],
];

// The middle of the first link of this kind that is on screen, clear of the
// phone's top bar, and the element a press there would reach.
const target = (sel) => `(() => { ${JS.visible};
  for (const a of document.querySelectorAll(${JSON.stringify(sel)})) {
    if (!__laid(a)) continue;
    const r = a.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (y < 90 || y > innerHeight - 60 || x < 4 || x > innerWidth - 4) continue;
    const top = document.elementFromPoint(x, y);
    if (top !== a && !a.contains(top)) continue;
    return { x, y, href: a.getAttribute("href") };
  }
  return null; })()`;

export const sceneGridLinks = {
    id: "scenegrid/links-in-app",
    title: "the canvas scene card's tag badge, performer circles and studio logo open their page inside the app, not with a full page load",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const out = [];
        const bad = [];
        for (const [name, sel] of LINKS) {
            await ctx.goto("/scenes");
            await ctx.waitFor(`document.querySelectorAll("a.refract-scenegrid-hit").length >= 3`, 20000, "the canvas scene grid's cards");
            const at = await ctx.waitFor(target(sel), 10000, `a ${name} on screen`);
            const want = at.href.split("?")[0];
            await ctx.ev(`(window.__refractLinkMark = 1, true)`);
            if (ctx.vp === "phone") await ctx.page.tap(at.x, at.y);
            else await ctx.page.click(at.x, at.y);
            try {
                await ctx.waitFor(`location.pathname.indexOf(${JSON.stringify(want)}) === 0 && document.body && document.body.classList.contains("stash-liquid-glass")`, 10000, `${want} after the ${name}`);
            } catch {
                bad.push(`the ${name} (${at.href}) did not open its page (at ${await ctx.ev("location.pathname").catch(() => "?")})`);
                continue;
            }
            const same = await ctx.ev(`window.__refractLinkMark === 1`).catch(() => false);
            // Leaving at once cuts off Stash's own fetch of the scene's
            // sprite list (useSpriteInfo), which has no catch: Firefox then
            // logs an uncaught NetworkError, on stock Stash too.
            await ctx.settle();
            if (same) out.push(`${name} -> ${want}`);
            else bad.push(`the ${name} (${at.href}) loaded the whole app again`);
        }
        if (bad.length) throw fail(bad.join("; "));
        return out.join("; ") + ", all in the app";
    },
};

export default [sceneGridLinks];
