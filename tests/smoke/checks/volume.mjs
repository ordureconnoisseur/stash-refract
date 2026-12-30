// The scene player's volume knob (forum #266). video.js draws it as a
// circle from its icon font, set on the level element, and the theme's own
// font rule took that over, so the knob was an empty box beside the bar in
// every browser. It is a dot of the accent now (06_scene_player.css),
// centred on the end of the level.
import { fail } from "../harness.mjs";

export const volumeKnob = {
    id: "player/volume-knob",
    title: "the scene player's volume knob is a round dot centred on the top of the bar, not a missing icon",
    vp: ["desktop"],
    async run(ctx) {
        const id = (await ctx.stash.gql('{ findScenes(filter: { per_page: 1, sort: "title" }) { scenes { id } } }')).findScenes.scenes[0].id;
        await ctx.goto(`/scenes/${id}`);
        await ctx.waitFor(`!!document.querySelector(".video-js .vjs-volume-panel .vjs-mute-control")`, 20000, "the player's volume button");
        const at = await ctx.ev(`(() => { const b = document.querySelector(".video-js .vjs-volume-panel .vjs-mute-control"); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
        await ctx.page.mouse("move", at.x, at.y - 40);
        await ctx.page.mouse("move", at.x, at.y);
        const k = await ctx.waitFor(`(() => {
          const bar = document.querySelector(".video-js .vjs-volume-bar"), lvl = document.querySelector(".video-js .vjs-volume-level");
          if (!bar || !lvl) return null;
          const b = bar.getBoundingClientRect(), l = lvl.getBoundingClientRect();
          if (!(b.height > 20)) return null;
          const s = getComputedStyle(lvl, "::before");
          return { w: parseFloat(s.width), h: parseFloat(s.height), radius: s.borderRadius, bg: s.backgroundColor, content: s.content,
                   cx: l.left + parseFloat(s.left), cy: l.top + parseFloat(s.top) + parseFloat(s.height) / 2, barX: b.left + b.width / 2, levelTop: l.top };
        })()`, 8000, "the volume slider open");
        const bad = [];
        if (k.content !== '""' && k.content !== "none") bad.push(`the knob still draws text (${k.content})`);
        if (!(k.w === 10 && k.h === 10) || !/50%|5px/.test(k.radius)) bad.push(`the knob is ${k.w}x${k.h} with radius ${k.radius}, not a 10px dot`);
        if (/rgba\(0, 0, 0, 0\)|transparent/.test(k.bg)) bad.push("the knob has no colour");
        if (Math.abs(k.cx - k.barX) > 1) bad.push(`the knob's middle is ${(k.cx - k.barX).toFixed(1)} px off the bar's`);
        if (Math.abs(k.cy - k.levelTop) > 1) bad.push(`the knob's middle is ${(k.cy - k.levelTop).toFixed(1)} px off the top of the level`);
        if (bad.length) throw fail(bad.join("; "));
        return `a ${k.w}px dot of ${k.bg}, centred on the bar and on the level's top`;
    },
};

export default [volumeKnob];
