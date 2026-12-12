// The Scene code item on scene cards: off by default, three places, drawn
// on the canvas grid (/scenes, the Refract card) and on Stash's own card
// (the Classic style), and set from the card customiser in Settings.
//
// The canvas paints pixels, so on the grid the check reads the card link's
// words, which come from the same scene and the same body classes the
// plate is baked from (grid-scenes/src/scenecode.ts).
import { fail, JS } from "../harness.mjs";

const KEYS = ["refract.scHideCode", "refract.scCodeSide", "refract.minimalCards", "refract.webglSceneGrid"];
const RESET = Object.fromEntries(KEYS.map((k) => [k, null]));

async function subjects(ctx) {
    const d = await ctx.stash.gql(
        `query($a: ID!, $b: ID!, $c: ID!) {
          a: findScene(id: $a) { id title code }
          b: findScene(id: $b) { id title code }
          c: findScene(id: $c) { id title code } }`,
        { a: ctx.ids.sceneCode, b: ctx.ids.sceneLongCode, c: ctx.ids.sceneNoCode },
    );
    if (!d.a?.code || !d.b?.code) throw fail(`the library's scenes ${ctx.ids.sceneCode} and ${ctx.ids.sceneLongCode} have no code (is the library recipe 7 or later?)`);
    if (d.c?.code) throw fail(`scene ${ctx.ids.sceneNoCode} should have no code, has "${d.c.code}"`);
    return { code: d.a, long: d.b, none: d.c };
}

// Read until ok(value) or the time is up, and hand back the last reading:
// the page settles its look a moment after it starts, and a check that read
// once would race it.
async function poll(ctx, read, ok, ms = 15000) {
    const t0 = Date.now();
    let v = await read();
    while (!ok(v) && Date.now() - t0 < ctx.t(ms)) {
        await ctx.sleep(200);
        v = await read();
    }
    return v;
}

// The canvas grid's link text for each scene, or null where none is mounted.
async function canvasWords(ctx, ids, ok) {
    await ctx.waitFor(`document.querySelectorAll("a.refract-scenegrid-hit").length >= 3`, 20000, "the canvas scene grid's cards");
    return poll(ctx, () => ctx.ev(`(() => { const hits = Array.from(document.querySelectorAll("a.refract-scenegrid-hit"));
      return ${JSON.stringify(ids)}.map((id) => { const re = new RegExp("/scenes/" + id + "(?:[?#]|$)"); const a = hits.find((h) => re.test(h.getAttribute("href") || "")); return a ? a.textContent : null; }); })()`), ok);
}

// What Stash's own card shows of the code, for each scene.
async function cardState(ctx, ids) {
    return ctx.ev(`(() => { ${JS.visible};
      const cards = Array.from(document.querySelectorAll(".scene-card")).filter((c) => !c.classList.contains("refract-scenegrid-card"));
      return ${JSON.stringify(ids)}.map((id) => {
        const re = new RegExp("/scenes/" + id + "(?:[?#]|$)");
        const card = cards.find((c) => Array.from(c.querySelectorAll("a[href]")).some((a) => re.test(a.getAttribute("href"))));
        if (!card) return null;
        const h5 = card.querySelector("h5.card-section-title");
        const inTitle = h5 && h5.querySelector(":scope > .refract-sc-code");
        const chip = card.querySelector(".refract-sc-code-chip");
        const trunc = h5 && h5.querySelector(".TruncatedText");
        const av = card.querySelector(".stash-performer-avatars");
        const cb = chip && chip.getBoundingClientRect();
        const ab = av && __laid(av) ? av.getBoundingClientRect() : null;
        // A pill squeezed past a letter and the ellipsis shows a clipped
        // sliver of the code: it should be hidden instead.
        const cs = chip && getComputedStyle(chip);
        const room = chip ? chip.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) : 0;
        const sliver = __laid(chip) && chip.scrollWidth > chip.clientWidth + 1 && room < 1.2 * parseFloat(cs.fontSize);
        return {
          any: !!card.querySelector(".refract-sc-code"),
          inTitle: __laid(inTitle) ? inTitle.textContent.trim() : null,
          chip: __laid(chip) ? chip.textContent.trim() : null,
          // the layout width: a tiered card is scaled up, its rects with it
          chipW: chip ? chip.offsetWidth : 0,
          chipClear: cb && ab ? cb.left >= ab.right - 0.5 : true,
          sliver,
          title: __laid(trunc) ? trunc.textContent.trim() : null,
        };
      }); })()`);
}

const PLACES = ["before", "pill", "instead"];

export const sceneCodeShown = {
    id: "scenecode/places",
    title: "the Scene code is off by default and, in each place, shows on the canvas grid and on a Classic card",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const s = await subjects(ctx);
        const ids = [s.code.id, s.long.id, s.none.id];
        const out = [];
        const bad = [];
        await ctx.goto("/");
        await ctx.settings(RESET);
        try {
            // Off by default: nothing on either card.
            await ctx.goto("/scenes?sortby=path&sortdir=asc");
            if (!(await ctx.ev(`document.body.classList.contains("refract-sc-hide-code")`))) bad.push("with nothing stored the body lacks refract-sc-hide-code, so the item is not off by default");
            const off = await canvasWords(ctx, ids, (w) => w[0] === s.code.title);
            if (off[0] !== s.code.title) bad.push(`off: the canvas card reads "${off[0]}", not its title "${s.code.title}"`);
            await ctx.settings({ "refract.minimalCards": "classic" });
            await ctx.goto("/scenes?sortby=path&sortdir=asc");
            await ctx.waitFor(`document.querySelectorAll(".scene-card .stash-performer-circles").length >= 3`, 20000, "Classic scene cards with their counts");
            await ctx.settle();
            const offCard = await cardState(ctx, ids);
            if (!offCard[0]) bad.push(`off: no Classic card for scene ${s.code.id}`);
            else if (offCard[0].inTitle || offCard[0].chip) bad.push(`off: the Classic card shows the code ("${offCard[0].inTitle || offCard[0].chip}")`);
            out.push("off: none drawn");

            for (const place of PLACES) {
                await ctx.settings({ "refract.scHideCode": "0", "refract.scCodeSide": place, "refract.minimalCards": null });
                await ctx.goto("/scenes?sortby=path&sortdir=asc");
                const want = place === "before" ? `${s.code.code} ${s.code.title}` : place === "pill" ? `${s.code.title}, ${s.code.code}` : s.code.code;
                const words = await canvasWords(ctx, ids, (w) => w[0] === want);
                if (words[0] !== want) bad.push(`${place}: the canvas card reads "${words[0]}", not "${want}"`);
                if (words[2] !== s.none.title) bad.push(`${place}: the canvas card without a code reads "${words[2]}", not its title "${s.none.title}"`);

                await ctx.settings({ "refract.minimalCards": "classic" });
                await ctx.goto("/scenes?sortby=path&sortdir=asc");
                // A pill too narrow to show anything is hidden by a
                // ResizeObserver, which Firefox runs at its next frame, not
                // when a reading forces the layout: wait for it to settle.
                const cs = await poll(ctx, () => cardState(ctx, ids), (v) => !!(v[0] && (place === "pill" ? v[0].chip && !(v[1] && v[1].sliver) : v[0].inTitle)));
                const [c, l, n] = cs;
                if (!c) { bad.push(`${place}: no Classic card for scene ${s.code.id}`); continue; }
                if (place === "before") {
                    if (c.inTitle !== s.code.code) bad.push(`before: the Classic title line opens with "${c.inTitle}", not "${s.code.code}"`);
                    if (c.title !== s.code.title) bad.push(`before: the Classic title reads "${c.title}", not "${s.code.title}"`);
                    if (c.chip) bad.push("before: the counts pill shows too");
                } else if (place === "pill") {
                    if (c.chip !== s.code.code) bad.push(`pill: the Classic counts pill reads "${c.chip}", not "${s.code.code}"`);
                    if (c.inTitle) bad.push("pill: the title line shows the code too");
                    if (l && l.chipW > 110.5) bad.push(`pill: the long code's pill is ${l.chipW.toFixed(1)}px wide, past its 110px cap`);
                    if (l && !l.chipClear) bad.push("pill: the long code's pill runs into the performer circles");
                    if (l && l.sliver) bad.push("pill: the long code's pill is squeezed to a clipped sliver instead of being hidden");
                } else {
                    if (c.inTitle !== s.code.code) bad.push(`instead: the Classic title line reads "${c.inTitle}", not "${s.code.code}"`);
                    if (c.title) bad.push(`instead: the title "${c.title}" still shows beside the code`);
                }
                if (!n) bad.push(`${place}: no Classic card for scene ${s.none.id}`);
                else if (n.any) bad.push(`${place}: the Classic card without a code has a code element`);
                else if (n.title !== s.none.title) bad.push(`${place}: the Classic card without a code reads "${n.title}", not its title`);
                out.push(`${place}: "${words[0]}" on the canvas, "${place === "pill" ? c.chip : c.inTitle}" on Classic`);
            }
        } finally {
            await ctx.settings(RESET);
        }
        if (bad.length) throw fail(bad.join("; "));
        return out.join("; ");
    },
};

// The home page's scene rows draw the code too (pages-front shares the
// scene grid's placement, grid-scenes/src/scenecode.ts). The library gives
// its newest scene a code, so the Recently Released row starts with it.
// The row's click targets carry the card's words, built from the same
// scene and settings the card is drawn from.
export const sceneCodeHome = {
    id: "scenecode/home-rows",
    title: "the home page's scene rows show the Scene code in each of its places, and nothing while it is off",
    vp: ["desktop", "phone"],
    async run(ctx) {
        const d = await ctx.stash.gql(`{ findScenes(scene_filter: { code: { value: "NLF-0110", modifier: EQUALS } }) { scenes { id title code } } }`);
        const sc = d.findScenes.scenes[0];
        if (!sc) throw fail("the library has no scene with the code NLF-0110 (is the library recipe 8 or later?)");
        const words = `(() => { const re = new RegExp("/scenes/" + ${JSON.stringify(sc.id)} + "(?:[?#]|$)");
          return Array.from(document.querySelectorAll("a.refract-front-hit")).filter((a) => re.test(a.getAttribute("href") || "")).map((a) => a.textContent); })()`;
        const out = [];
        await ctx.goto("/");
        try {
            for (const place of ["off", ...PLACES]) {
                await ctx.settings(place === "off" ? RESET : { ...RESET, "refract.scHideCode": "0", "refract.scCodeSide": place });
                await ctx.goto("/");
                await ctx.homeLoaded();
                const want = place === "off" ? sc.title : place === "before" ? `${sc.code} ${sc.title}` : place === "pill" ? `${sc.title}, ${sc.code}` : sc.code;
                await ctx.waitFor(`${words}.length > 0`, 15000, `a home row card for scene ${sc.id}, the newest`);
                const got = await poll(ctx, () => ctx.ev(words), (w) => w.length > 0 && w.every((x) => x === want));
                const bad = got.filter((x) => x !== want);
                if (bad.length) throw fail(`${place}: ${bad.length} of the ${got.length} home row cards for scene ${sc.id} read "${bad[0]}", not "${want}"`);
                out.push(`${place}: "${want}" x${got.length}`);
            }
        } finally {
            await ctx.settings(RESET);
        }
        return out.join("; ");
    },
};

// The customiser draws its targets again as it measures (the code's own
// target is placed 80, 200 and 420 ms after its band opens), so an element
// is found afresh at every reading: `find` is a script that returns it.
const q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
const middleOf = (find) => `(() => { ${JS.visible}; const e = (${find}); if (!__laid(e)) return null;
  const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`;

// A real click at the middle of the element `find` returns. The page is
// scrolled only when the element is not already in view: the customiser
// follows the pointer, and a page moved under a pointer that holds still
// puts it over another part of the card, which closes the open band and
// its menu before the click lands.
async function press(ctx, find, what) {
    await ctx.waitFor(`(() => { ${JS.visible}; const e = (${find}); if (!__laid(e)) return false;
      const r = e.getBoundingClientRect();
      if (r.top < 80 || r.bottom > innerHeight - 10) e.scrollIntoView({ block: "center" });
      return true; })()`, 8000, what);
    await ctx.frames(2);
    let c = await ctx.waitFor(middleOf(find), 5000, what);
    await ctx.page.mouse("move", c.x, c.y);
    await ctx.frames(2);
    c = await ctx.waitFor(middleOf(find), 5000, what);
    await ctx.page.click(c.x, c.y);
    await ctx.frames(2);
}

const CHIP = `button.refract-cc-chip[aria-label="Scene code, scene card"]`;
const ELEM = `button.refract-cc-elem-hit[aria-label="Scene code: choose where it sits"]`;

export const sceneCodeCustomiser = {
    id: "scenecode/customiser",
    title: "the customiser's Scene code chip switches the code on, its menu moves it, and both reach a second device",
    vp: ["desktop"],
    async run(ctx) {
        await ctx.goto("/settings?tab=interface");
        await ctx.settings({ ...RESET, "refract.previewKind": null });
        await ctx.goto("/settings?tab=interface");
        await ctx.waitFor(`(() => { ${JS.visible}; return __laid(document.querySelector("#plugin-refract-card-preview .scene-card")); })()`, 20000, "the customiser's scene card");
        try {
            if ((await ctx.ev(`document.getElementById("plugin-refract-cc-kind-scene")?.getAttribute("aria-selected") || null`)) !== "true") {
                await press(ctx, q("#plugin-refract-cc-kind-scene"), "the Scene card tab");
            }
            // The bottom-left band holds the title line, and the code with it.
            await press(ctx, q(".refract-cc-hit-bl"), "the scene card's bottom-left band");
            const was = await ctx.waitFor(`(() => { ${JS.visible}; const e = ${q(CHIP)}; return __laid(e) && e.getAttribute("aria-checked"); })()`, 5000, "a Scene code chip in the bottom-left band");
            if (was !== "false") throw fail(`the Scene code chip starts aria-checked="${was}", so the item is not off by default`);
            await press(ctx, q(CHIP), "the Scene code chip");
            await ctx.waitFor(`!document.body.classList.contains("refract-sc-hide-code") && localStorage.getItem("refract.scHideCode") === "0"`, 3000, "the chip to switch the code on (body class and storage)");
            const checked = await poll(ctx, () => ctx.ev(`${q(CHIP)}?.getAttribute("aria-checked") || null`), (v) => v === "true", 3000);
            if (checked !== "true") throw fail(`after a click the chip says aria-checked="${checked}"`);
            const preview = await ctx.waitFor(`(() => { ${JS.visible}; const e = document.querySelector("#plugin-refract-card-preview .scene-card h5 > .refract-sc-code"); return __laid(e) && e.textContent.trim(); })()`, 5000, "the code on the preview card's title line");

            // The code's own menu: Beside the counts.
            await press(ctx, q(ELEM), "the code on the preview card, as a customiser target");
            const pill = `Array.from(document.querySelectorAll("button.refract-cc-chip[role=radio]")).find((b) => b.textContent.trim() === "Beside the counts")`;
            await press(ctx, pill, `a "Beside the counts" choice in the code's menu`);
            await ctx.waitFor(`document.body.classList.contains("refract-sc-code-pill") && localStorage.getItem("refract.scCodeSide") === "pill"`, 3000, "the code to move beside the counts (body class and storage)");
            await ctx.waitFor(`(() => { ${JS.visible}; return __laid(document.querySelector("#plugin-refract-card-preview .scene-card .refract-sc-code-chip")); })()`, 5000, "the code's pill on the preview card");

            // The server copy is written 400 ms after the last change.
            const t0 = Date.now();
            let server = {};
            while (Date.now() - t0 < ctx.t(6000)) {
                server = await ctx.stash.refract();
                if (server["refract.scHideCode"] === "0" && server["refract.scCodeSide"] === "pill") break;
                await ctx.sleep(150);
            }
            if (server["refract.scHideCode"] !== "0" || server["refract.scCodeSide"] !== "pill") {
                throw fail(`the server holds scHideCode=${JSON.stringify(server["refract.scHideCode"] ?? null)} scCodeSide=${JSON.stringify(server["refract.scCodeSide"] ?? null)}, not "0" and "pill"`);
            }
            const other = await ctx.otherDevice(async (page) => {
                await page.goto(ctx.base + "/");
                await ctx.waitFor("document.body && document.body.classList.contains('stash-liquid-glass')", 20000, "Refract to start on the second device", page);
                const ok = await ctx.waitFor(`!document.body.classList.contains("refract-sc-hide-code") && document.body.classList.contains("refract-sc-code-pill")`, 8000, "the Scene code setting to arrive", page).catch(() => false);
                return { ok, cls: await page.ev(`Array.from(document.body.classList).filter((c) => c.startsWith("refract-sc-") && c.includes("code"))`) };
            });
            if (!other.ok) throw fail(`the second device's body has ${other.cls.join(", ") || "no code class"}, not the code on and beside the counts`);
            return `the chip switched it on (preview "${preview}"), the menu put it beside the counts, and a second device has ${other.cls.join(", ") || "it on in the default place"}`;
        } finally {
            await ctx.settings({ ...RESET, "refract.previewKind": null });
        }
    },
};

export default [sceneCodeShown, sceneCodeHome, sceneCodeCustomiser];
