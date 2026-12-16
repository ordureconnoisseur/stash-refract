// An owned entity page reached inside the app from home opens on its default
// tab, and that tab's list draws. 1.29.4 left the performer page's galleries
// tab empty (no filter bar, no grid) on home -> a performer with no scenes,
// where stock Stash shows the gallery (round-3 load lane, load.md). The tag
// page had the same fault for a tag with no scenes.
//
// Why: the tab strip rendered `activeKey={tabKey}`, and on the first render
// the URL has no tab yet, so Bootstrap's Tabs fell back to its first child.
// The Scenes list mounted, started Stash's read of its "interface" browser
// store (useSidebarState -> useLocalForage), and was swapped a commit later
// for the default tab's list. Stash's useLocalForage tells only the
// component that started a read when it ends; a list that mounts while the
// read is in flight copies `loading: true` for good and renders null. It
// needs a document whose store has not been read yet, so each case starts
// with a fresh load of home (Refract's home reads no list state).
import { fail } from "../harness.mjs";

const inApp = (r) => `(() => { history.pushState(null, "", ${JSON.stringify(r)}); dispatchEvent(new PopStateEvent("popstate")); return true; })()`;

// The active pane of a tab strip, and whether Stash's list is in it.
const paneState = (strip) => `(() => {
    const pane = document.querySelector(${JSON.stringify(strip)} + " .tab-content > .tab-pane.active");
    if (!pane) return { pane: false };
    const list = pane.querySelector(":scope > .item-list-container");
    return { pane: true, list: !!list, cls: list ? String(list.className) : "", kids: pane.children.length, path: location.pathname };
})()`;

async function fromHome(ctx, route, strip, wantPath, what) {
    await ctx.goto("/");
    await ctx.homeLoaded();
    await ctx.ev(inApp(route));
    await ctx.waitFor(`location.pathname === ${JSON.stringify(wantPath)}`, 10000, `the URL to take ${what}'s default tab (${wantPath})`);
    try {
        await ctx.waitFor(`(${paneState(strip)}).list`, 8000, `${what}'s default tab to show its list`);
    } catch (e) {
        const st = await ctx.ev(paneState(strip)).catch(() => null);
        throw fail(`home -> ${route}: the ${wantPath.split("/").pop()} tab stayed empty (${st && st.pane ? `${st.kids} elements in the active pane, no list` : "no active pane"})`);
    }
    return (await ctx.ev(paneState(strip))).cls.split(/\s+/).find((c) => /-list$/.test(c) && c !== "item-list") || "list";
}

export const firstTab = {
    id: "page/default-tab-from-home",
    title: "home -> a performer with no scenes, and home -> a tag with no scenes, show the default tab's list",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const perf = ctx.ids.performerCardPics;
        const p = (await ctx.stash.gql(`query($id: ID!) { findPerformer(id: $id) { name scene_count gallery_count } }`, { id: perf })).findPerformer;
        if (p.scene_count !== 0 || !(p.gallery_count > 0)) throw fail(`the test library changed: ${p.name} has ${p.scene_count} scenes and ${p.gallery_count} galleries (want 0 and some)`);
        const out = [];
        const bad = [];
        const tryCase = async (label, fn) => {
            try {
                out.push(`${label}: ${await fn()}`);
            } catch (e) {
                bad.push(e.message);
            }
        };
        await tryCase(p.name, () => fromHome(ctx, `/performers/${perf}`, ".performer-tabs", `/performers/${perf}/galleries`, p.name));

        // A tag on one picture only, so its default tab is Images. Made here
        // and taken away again, so no other check sees an eleventh tag.
        const name = `Pictures Only ${ctx.kind} ${ctx.vp}`;
        const tag = (await ctx.stash.gql(`mutation($n: String!) { tagCreate(input: { name: $n }) { id } }`, { n: name })).tagCreate.id;
        try {
            await ctx.stash.gql(`mutation($i: [ID!], $t: [ID!]) { bulkImageUpdate(input: { ids: $i, tag_ids: { mode: ADD, ids: $t } }) { id } }`, { i: [ctx.ids.image], t: [tag] });
            await tryCase(`tag "${name}"`, () => fromHome(ctx, `/tags/${tag}`, ".tag-tabs", `/tags/${tag}/images`, `tag ${name}`));
        } finally {
            await ctx.goto("/");
            await ctx.stash.gql(`mutation($id: ID!) { tagDestroy(input: { id: $id }) }`, { id: tag });
        }
        if (bad.length) throw fail(bad.join("; and "));
        return out.join("; ");
    },
};

export default [firstTab];
