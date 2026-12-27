// The phone dock shows each page once (forum #260, 2026-12-26: LibreWolf at
// 572px wide, the dock carried Scenes, Performers, Groups and Tags twice over
// and then More). The dock takes its icons from the More sheet's tiles, and
// with a second More sheet in the page (a second copy of Refract, or a plugin
// that copies navs) every route came twice.
//
// The check puts a hidden copy of the More sheet in the page, moves once with
// the dock so it builds again, and wants every route in the dock once, the
// same routes as before.
import { fail } from "../harness.mjs";

const ITEMS = `[...document.querySelectorAll(".refract-mobile-dock .refract-dock-item")].map((e) => e.getAttribute("data-href") || (e.classList.contains("refract-dock-burger") ? "More" : e.getAttribute("data-action-selector")))`;

export const dockOnce = {
    id: "dock/each-page-once",
    title: "with a second More sheet in the page the phone dock still shows each page once",
    vp: ["phone"],
    async run(ctx) {
        await ctx.goto("/tags");
        await ctx.waitFor(`document.querySelectorAll(".refract-mobile-dock .refract-dock-item[data-href]").length >= 2`, 15000, "the phone dock");
        await ctx.settle();
        const before = await ctx.ev(ITEMS);
        await ctx.ev(`(() => { const d = document.querySelector(".refract-mobile-drawer"); const c = d.cloneNode(true); c.style.display = "none"; c.setAttribute("aria-hidden", "true"); document.body.appendChild(c); return true; })()`);
        await ctx.ev(`(document.querySelector('.refract-mobile-dock .refract-dock-item[data-href="/scenes"]').click(), true)`);
        await ctx.waitFor(`location.pathname === "/scenes"`, 10000, "the move to /scenes");
        await ctx.settle();
        const after = await ctx.ev(ITEMS);
        const twice = after.filter((k, i) => after.indexOf(k) !== i);
        if (twice.length) throw fail(`the dock shows ${[...new Set(twice)].join(", ")} more than once: ${after.join(" ")}`);
        if (after.join(" ") !== before.join(" ")) throw fail(`the dock changed from "${before.join(" ")}" to "${after.join(" ")}"`);
        return `${after.length} slots, each once (${after.join(" ")}), with a second More sheet in the page`;
    },
};

export default [dockOnce];
