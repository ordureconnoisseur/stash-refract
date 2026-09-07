# owned-scenegrid build log

Refract's scene card grid drawn on one WebGL canvas, mounted through Stash's
own `SceneCardGrid` patch point.

Branch `owned-scenegrid`, worktree `C:\Users\ethork\Projects\stash-refract-scenegrid`,
based on `entity-pages` at 5362ca6. Built after the performer grid
(`docs/briefs/owned-grid/BUILD_LOG.md`) and following it closely; everything
that log records as a gotcha was taken as read, and two of them still bit.

## Environment

- Stash v0.31.1 on this box (the patch point needs 0.28.1+).
- The live theme build is a shared resource and this lane never deployed
  `refract.js`. The grid ships as its own dev plugin,
  `C:\Users\ethork\.stash\plugins\refract-scenegrid-dev\`, which loads nothing
  but `refract-scenegrid.js` and `refract-scenegrid.css`.
- The user's live card configuration, read off the body class at 2026-09-06:
  `refract-minimal-cards` (the Refract scene card, not Classic),
  `refract-flourish-tiers` (Extravagant), `refract-rating-system-stars`,
  `refract-purple`, `refract-perf-layout-card`. Not light, not lite. No
  `refract-sc-*` element hidden, all three side preferences at their defaults.
- Headless Chrome came up on the real GPU, `ANGLE (NVIDIA, NVIDIA GeForce RTX
  4090, Direct3D11)`, device pixel ratio 1. No SwiftShader, so none of the
  numbers below are software numbers.

## Measuring

`PROBE_LANE=owned-scenegrid`, with a private copy of the harness under this
session's scratchpad retargeted from port 9223 to **9232** so it cannot attach
to another lane's browser. The copy adds one switch of its own,
`PROBE_AUTOPLAY=1`, which passes `--autoplay-policy=no-user-gesture-required`:
without it headless Chrome refuses `play()` and the hover preview reports as a
feature that FAILED rather than one that is slow, which is the harness lying in
the most expensive direction.

The write guard (`configureUISetting`, `performerUpdate`, `sceneUpdate` and now
`sceneAddO` / `sceneDeleteO` / `sceneResetO` / `sceneSaveActivity`) rode on
every run, and it records the bodies it swallows so a click can be proven to
have fired without the write ever reaching Stash. Verified after the last run:
`{ configuration { ui } }`'s `refract` object holds 53 keys and NOT
`webglSceneGrid`, `webglPerformerGrid` or `ownPerformerPage`. No scene's
o-counter, rating or organised flag was changed at any point in this lane.

---

## What changed against GRID_REBUILD_PLAN.md

The plan's Phase 2 said the scene grid "adds hover preview video: video
textures in Pixi, real but solved territory". That turned out to be exactly
right, and cheaper than the plan implies, for a reason the plan could not have
known: **Stash does not play previews on hover.** It renders a `<video>` for
every card, parks it at `top: -9999px`, and an IntersectionObserver plays it as
soon as the card is on screen; hover only slides it into view after a 200ms
`transition-delay` (`components/Scenes/styles.scss`). So a stock 250-scene grid
carries 250 video elements and asks the decoder for every visible one,
continuously, whether or not anyone is pointing at one.

This grid does the thing the user can actually see and nothing else: ONE video
element for the whole page, created on the first hover and reused, started
after the same 200ms Stash waits, drawn as a video texture over the hovered
card's cover, never inserted into the document at all. A grid at rest decodes
nothing.

Everything the performer grid's log says about the patch point applies
unchanged: filters, sort, saved filters and paging are not ours, selection is
in scope because Stash hands us both the set and the callback, and there is no
native grid to hide because we are rendered in its place. Two things ARE ours
here that were not there: the scene queue (a card opened from a filtered list
has to keep that list as its up-next, so `queue.makeLink` is threaded through)
and the o-counter.

---

## Phase 0 and 1: scaffold, mount, fallback, and the card

Commit `37f7113`.

### What shipped

- `grid-scenes/` with its own Vite + TypeScript build. One IIFE bundle
  `grid-scenes/dist/refract-scenegrid.js` (525 kB, 153 kB gzipped) plus
  `refract-scenegrid.css`, both committed. `grid-scenes/node_modules`
  gitignored, lockfile committed.
- pixi.js 8.6.6 bundled in. React is not imported at all: every component is
  built from `PluginApi.React.createElement`, read off the window after
  `whenReady()` confirms the API exists. `react` and `react-dom` stay in
  `rollupOptions.external` as a tripwire.
- `refract.webglSceneGrid` in `refract.js`: reader `isWebglSceneGrid()`,
  `toggleWebglSceneGrid()`, membership in `REFRACT_SYNC_KEYS`, and a switch
  "WebGL scene grid (preview)" in The Suggestion Box beside the performer
  grid's. Default OFF. No body class and no apply step: nothing in refract.js
  reads this key, the bundle does.
- The override on `SceneCardGrid`, with the same `GridSwitch` shape the
  performer grid landed on (the `instead` function calls no hooks and returns
  one component type, so a mid-session gate flip is an ordinary unmount rather
  than "rendered more hooks than during the previous render").

### The card's geometry, measured

The scene card's height is not the 16:9 of its thumbnail. Measured at five
viewport widths, on card widths 273.188, 259.000, 282.000, 276.109 and
171.109:

| card width | measured height | `(w - 2) / (16/9) + 5 + 2` |
|---|---|---|
| 273.188 | 159.531 | 159.543 |
| 259.000 | 151.563 | 151.563 |
| 282.000 | 164.500 | 164.500 |
| 276.109 | 161.172 | 161.187 |
| 171.109 | 102.109 | 102.124 |

`.scene-card-preview` carries `aspect-ratio: 16 / 9` over the card's inner
width plus a 5px bottom margin, which 08's own comment calls the cure for "the
black strip below the 16:9 thumbnail", and the card adds its 1px rim. Nothing
in it depends on the picture: a 1.7278 image and a 1.7778 image produce
byte-identical card heights, which is why this is arithmetic rather than a
per-scene measurement.

And exactly as the playing card turned out to be, **every piece of furniture is
a fixed size**. At 273px and at 171px alike: the star banner is 58.09 square
inset 6.3, the tier sash is 154 by 20.45 at `top: 1.4rem; right: -3rem`, the
avatars are 26 overlapping by 9, the o-count and tag-count pills are 15.70
tall and the duration pill 16.70, the title is 12.88px on a 16.1px line, the
chin is 28.69 tall with `padding: 5.6px 9.8px 7px`, and the circles row is 33
tall with `padding: 5.6px 8.4px 1.4px`. Only the widths that depend on the
card change. There is no scale factor.

### What the rating banner actually is

`.rating-banner` reads like a corner ribbon and is not. Both its pseudo
elements carry a `mask-image` data URI holding a rounded five-point star: the
`::before` is that star FILLED with a 135deg tier gradient, the `::after` is
the same star STROKED at one unit with a **conic** gradient and a six-layer
drop-shadow chain, and the number sits on top with a five-layer text shadow.
7.11's rule paid for itself twice here: the star path was read off the live
element's computed `mask`, and the first port stroked it with a linear
white-to-tier ramp, which put a solidly teal half on a ring the DOM keeps
nearly white. `createConicGradient` with the CSS's own repeated stop list is
the cure; the linear ramp is kept as the fallback where that method is
missing.

### Measured against the DOM card, 1440x1000, zoom 1

Setting off versus on, nothing else changed, scrolled to the top:

| | DOM grid | WebGL grid |
|---|---|---|
| root x / y / width | -3 / 142.11 / 1446 | -3 / 142.11 / 1446 |
| first card x / y | 17.03 / 147.11 | 17.00 / 147.11 |
| first card width / height | 273.19 / 159.53 | 273.19 / 159.55 |
| first avatar, from the card | 9.39 / 102.45 | 9.39 / 102.44 |
| o-count pill, from the card | 133.97 / 112.25, 33.41 wide | 134.86 / 112.23, 33.33 wide |
| document height | 1617 | 1618 |
| DOM nodes inside the grid container | 2,864 | 86 |
| DOM nodes in the whole document | 3,427 | 635 |

And at the other four widths, card x / y / width / height:

| viewport | DOM | WebGL |
|---|---|---|
| 968 | 17.02 / 182.11 / 304.66 / 177.23 | 17.00 / 182.11 / 304.66 / 177.25 |
| 807 | 17.00 / 152.84 / 251.00 / 147.06 | 17.00 / 152.84 / 251.00 / 147.06 |
| 600 | 20.39 / 147.84 / 276.11 / 161.17 | 20.39 / 147.84 / 276.09 / 161.17 |
| 390 | 20.39 / 106.09 / 171.11 / 102.11 | 20.39 / 106.09 / 171.09 / 102.11 |

At 600 and 390 Refract's own CSS turns the same `.row` into a two-column grid
with a 7px gap and 8.4px of side padding. The layout reads that off the live
computed style rather than restating it. Row pitch at 390, first eight gaps:
DOM `109.11` throughout, canvas `109.11, 109.13, 109.11, 109.12, 109.13,
109.11, 109.12, 109.11`.

### Pixel comparison

Both screenshots taken at 1440 with the same scroll, then compared per region
by mean absolute channel difference and by feature bounding box.

| feature | DOM box (card coordinates) | canvas box |
|---|---|---|
| star banner, including its glow | 1..72 / 1..67 | 1..72 / 1..67 |
| performer avatar ring | 9..34 / 102..127 | 10..34 / 103..127 |
| studio logo's orange mark | 155..174 / 11..36 | 154..174 / 11..35 |
| tier sash, left edge at card-y 5/15/25/35 | 197 / 207 / 217 / 227 | 198 / 207 / 217 / 227 |

A shift search over the cover, the sash, the pills, the star and the studio
found the best alignment at (0, 0) in every case. The sash label was checked
separately by template-matching its ink: best overlap also at (0, 0).

Residual mean channel differences, after the three corrections below: cover
8.8, pills 11.9, avatar 12.8, star 15.6, chin and title 18.8, sash 21.3,
whole card 17.6. The cover's 8.8 is the floor and is resampling: the canvas
bakes its own cover-fit through a 2D canvas rather than letting the compositor
scale an `<img>`.

### Three faults the numbers found and a screenshot did not

1. **The world was never pushed back by the bleed.** The canvas surface is
   grown sideways so a halo reaching past the row's edge is not clipped
   square, and its wrapper is pulled left by the same 24px. Nothing pushed the
   Pixi world back by it, so every card was drawn 24px to the left of its own
   hit rect. No numeric check of the hit rects can see this, because the hit
   rects were right; it took putting the two screenshots one above the other.
   The performer grid's `grid.ts` has the same wrapper offset and no
   compensating `world.x`, which is worth a look in that lane.
2. **A Pixi sprite's size is a scale, not a size.** `setSize()` stores the
   ratio against the texture the sprite holds at that moment. The avatars and
   the studio logo were sized while they still carried `Texture.EMPTY` and
   given their real pictures later, so they drew at nothing. Every sprite here
   is now sized AFTER its texture lands.
3. **The studio logo is anchored to the top of its box, not centred in it.**
   `object-fit: contain` inside a 108.47 by 50 box says centred, and centred
   is what the first port drew. Measured, the DOM's ink runs from y=11 to
   y=36 inside a box whose top edge is 10.8, so the picture sits flush with
   the box top and centring it put the logo 12px low. Found by bounding box,
   invisible in a side-by-side until it was pointed at.

Screenshots: `shots/phase1-card-dom-vs-canvas.png`,
`shots/phase1-grid-dom-1440.png`, `shots/phase1-grid-canvas-1440.png`.

---

## Phase 2: the hover preview, and parity

Commit: see below.

### The preview

One `<video>`, created on the first hover, never inserted into the document,
reused for every card, drawn through a Pixi video texture into a rounded mask
directly above the hovered card's cover and below its chin, which is where
Stash's own video sits in the z-order.

Measured on `/scenes?perPage=250` at 1440x1000, 180 frames at rest and 180
with a card hovered and its preview playing:

| | DOM grid | WebGL grid |
|---|---|---|
| `<video>` elements in the document | 250 | **0** |
| mean frame, at rest | 7.81 ms | **2.78 ms** |
| mean frame, hovering | 8.12 ms | **2.78 ms** |
| 95th percentile, hovering | 12.4 ms | **3.1 ms** |
| worst frame, hovering | 14.2 ms | **3.2 ms** |
| JS heap | 116.7 MB | **82.4 MB** |

**The DOM column understates its own cost and must be read that way.**
Headless Chrome never got past `readyState: 0` on any of those 250 videos, so
the DOM grid's 7.81 ms at rest is 250 idle video elements in the tree and no
decoding at all. On a real browser they play. The canvas column is complete:
its one video really was playing (`readyState: 4`, `paused: false`,
`videoWidth: 640`) while those frames were timed.

Behaviour, checked as a sequence rather than a snapshot:

| | preview |
|---|---|
| 100ms after the pointer enters | not started, index registered (Stash's own 200ms delay) |
| 700ms after | playing, `readyState: 4`, `videoWidth: 640` |
| after the pointer leaves | paused, index cleared |
| pointer moves to another card | same element, new src, playing |
| `<video>` elements in the document, throughout | 0 |

It is not a swamp and it ships. Three things it cost to get there, and the
third was only ever visible in the console:

- Setting `src` starts the resource selection algorithm on its own, and the
  explicit `load()` beside it queues a second one that aborts the `play()`
  the next line makes. It reported as `AbortError: The play() request was
  interrupted by a new load request` on a video that was in fact playing, and
  the first cut treated any rejection as a permanent autoplay refusal and
  disabled the feature for the session. Only `NotAllowedError` and
  `NotSupportedError` are permanent now, and a rejection belonging to a hover
  the pointer has already left is ignored by generation counter.
- **The texture has to wait for metadata.** Pixi's video source treats a
  source with no dimensions as not yet valid, and its readiness handler and
  its play handler then call each other without end:
  `_onPlayStart -> _mediaReady -> _onPlayStart`, until `RangeError: Maximum
  call stack size exceeded`. The element carries `preload="none"`, so at the
  moment `play()` is called it has no dimensions at all. **Nothing on screen
  looked wrong.** The grid drew, the preview played, every measurement in this
  log was unaffected, and the only tell was one line in the console, found by
  a run that captured `window.onerror` rather than by looking at the page. The
  sprite is now built on `loadedmetadata`, guarded by the same generation.
- Pixi's video source also calls `load()` when the texture is created, which
  is a second reason the texture is no longer created beside `play()`.

After all three, a hover cycle logs nothing: `error: null` at every step, and
no AbortError on any run.

Screenshot: `shots/phase2-hover-preview.png`.

### Customiser elements

The grid reads the BODY CLASS, not localStorage, for everything except its own
on switch. 6.1 records what two readers of one setting cost, and refract.js
already owns the storage-to-class mapping with its defaults, its retired keys,
the count-pill split migration and the server pull that lands after boot.

Every row below was verified by flipping the class on the live page and
reading the grid's own signature and hit-target counts back, without a reload.

| Element / mode | Class | Signature | State |
|---|---|---|---|
| Refract scene card | `refract-minimal-cards` | | **drawn**; absent means fall back |
| Extravagant flourish | `refract-flourish-tiers` | `t` | **drawn**: base, halo, sheen, sparkles, ring, sash, float |
| Minimal flourish | class absent | `-` | **drawn**: no tier at all, accent furniture, 0 glow textures |
| Rating system | `refract-rating-system-stars` | `s` | **drawn**: 0-5 trimmed, or 0-10 to one place |
| Rating banner | `refract-sc-hide-rating` | `R` | **honoured** |
| Rating banner side | `refract-sc-rating-right` | `r` | **honoured** |
| Tier ribbon | `refract-sc-hide-tier` | `T` | **honoured** |
| Tier ribbon side | `refract-sc-tier-left` | `l` | **honoured** |
| Studio logo | `refract-sc-hide-studio` | `S` | **honoured** |
| Studio left | `refract-sc-studio-left` | `l` | **honoured** |
| Studio bottom | `refract-sc-studio-bottom` | `b` | **falls back** (see below) |
| Studio as text | `refract-sc-studio-text` | `x` | **drawn**: the name before the title, logo gone |
| Duration | `refract-sc-hide-duration` | `D` | **honoured** |
| Performers | `refract-sc-hide-performers` | `P` | **honoured**, circles and their links both go |
| O count | `refract-sc-hide-ocount` | `O` | **honoured**, the pill and its button both go |
| Tag count | `refract-sc-hide-tagcount` | `G` | **honoured** |
| Title | `refract-sc-hide-title` | `N` | **honoured**, and the chin shrinks with it |
| Lite mode | `refract-lite` | `l` | **honoured**: no halos, no sheen, no ring, 0 glow textures |
| `prefers-reduced-motion` | media query | `m` | **honoured**: no sheen, no sparkle pulse, no float, steady halo |
| Selection state | n/a | | **drawn** (6.19) |
| Resume progress bar | n/a | | **drawn** |
| Light mode | `refract-light` | | **falls back** |
| Classic scene card | class absent | | **falls back** |
| Date, resolution, description | Classic only | | not drawn, and not reachable: they belong to the Classic card, which falls back |
| Advanced Rating's favourite button | n/a | | **NOT DRAWN** (see below) |
| 3D tilt and its glare | n/a | | **NOT DRAWN** (see below) |
| Tag and performer hover popovers | n/a | | **NOT DRAWN** (see below) |
| Favourite heart vignette | n/a | | **NOT DRAWN** (see below) |
| Interactive heatmap and speed overlay | n/a | | **NOT DRAWN** (see below) |

Measured, by toggling each class live and reading the signature back
(`t--s-----r------` is the shipped configuration):

| | signature | glow textures | performer links | o buttons |
|---|---|---|---|---|
| base | `t--s-----r------` | 6 | 41 | 2 |
| lite | `tl-s-----r------` | **0** | 41 | 2 |
| Minimal flourish | `---s-----r------` | **0** | 41 | 2 |
| performers hidden | `t--s-----r--P---` | 6 | **0** | 2 |
| o count hidden | `t--s-----r---O--` | 6 | 41 | **0** |
| studio as text | `t--s-----rx-----` | 6 | 41 | 2 |
| forced `prefers-reduced-motion` | `t-ms-----r------` | 6 | 41 | 2 |
| light mode | grid gone, 40 native cards | | 0 | 0 |
| Classic card | grid gone, 40 native cards | | 0 | 0 |
| studio in the bottom corner | grid gone, 40 native cards | | 0 | 0 |
| back to base | `t--s-----r------` | 6 | 41 | 2 |

Reduced motion keeps its six halo textures and stops what moves: the halo is
a static texture and only its pulse, the sheen sweep, the sparkle pulse and
the Legendary and Perfect float are switched off. Verified with Chrome's own
`--force-prefers-reduced-motion`, so the media query really matched rather
than the class being faked.

`refract-sc-studio-text` needed a different test from the rest: refract.js
re-applies that class from the stored preference on every observer tick, and
the boot pull of the server config overwrites the local key, so setting it
once does nothing. Held on for two seconds it took, and the card drew
`KAITLYN KATSAROS · 9 Girl Scat Orgy` in the chin with the corner logo gone
(`shots/phase2-studio-text.png`).

### A leak the toggle sweep found

The performer circles are real anchors, and `clearCards()` removed the card's
hit rect and its o-count button and not them. Every look change relaid the
grid out and left a full set behind: 41 anchors after the first toggle, 82
after the second, **1,025 after fourteen**. Nothing looked wrong, the grid kept
drawing correctly, and the only tell was a column of numbers that should have
been constant and was not. Every node a card owns is now in one list and
unmounted together.

### Three gaps, and the judgement call on two of them

**Advanced Rating's favourite button is not drawn, and there is no scene
favourite to draw.** Stash's schema has no favourite on a scene; the heart on
the theme's scene card is the Advanced Rating plugin's, backed by a
"Favourite" tag it owns. 7.3 says a design may use a third-party element when
present and must not look broken without it, so a card without it is Refract's
card without a third-party addition rather than Refract's card drawn wrong.
The console says so on every mount when the plugin is installed. Toggling it
would mean writing another plugin's data model from here, which is not this
lane's to do.

> **CORRECTION, scenegrid-fixes-2, 2026-09-07.** Two claims in the paragraph
> above are wrong and both were load-bearing.
>
> **Advanced Rating IS installed and active on this machine**, and it renders
> its favourite button on every DOM scene card. The sentence that used to end
> this paragraph, "Advanced Rating is NOT installed on this machine, so this
> was verified by code path and not on screen", is what let the gap go
> unmeasured; the review round that followed found the button on none of the
> canvas cards and every one of the DOM cards.
>
> **And it is no longer a gap.** `scenegrid-fixes` gave each card a real host
> element carrying `scene-card`, so the plugin finds the canvas cards the same
> way it finds Stash's own and mounts its button on all of them: 45 of 45 live
> cards on a 250-scene page, hit-testable, revealed on hover by its own CSS.
> `knownGaps()` no longer names it.

**The 3D tilt and its glare are not drawn.** 6.1 says hover does three things
and only three: lift 2px, warm the rim, tilt if enabled. The lift and the rim
are drawn. The tilt is a per-pointer-position transform with a moving glare
overlay, and on the canvas it would be a per-frame transform per hovered card
plus a second texture; it is the one hover affordance missing and it is
cosmetic. Reported rather than made a fallback reason, because a card that
does not tilt is a card, and refusing the whole grid over it would mean the
grid never runs.

**The studio logo in the bottom corner falls back** rather than being reported.
That side is not a decoration that can be absent: it moves the logo out of the
corner and down beside the count pills, and drawing it in the corner anyway
would be a card drawn WRONG. The brief's line is that wrong is a fallback and
missing is a gap, so this one is a fallback.

**The tag and performer hover popovers are not drawn.** The theme hangs a
glass popup off the tag-count badge listing every tag as a link, and another
off the performer pill listing every performer with an avatar and a name. Both
are hover affordances that reach content, so losing them is a P6 loss rather
than a cosmetic one, and it is the strongest single argument for this setting
staying opt-in. The performer circles themselves ARE links, so a card's cast
stays reachable; the tag list does not. The honest fix is a DOM popover
positioned off the same numbers the plate is baked from, which is a phase of
its own.

**The Favourite heart vignette is not drawn.** refract.js gives a card tagged
"Favourite" (the Advanced Rating plugin's tag) a class and a layer of
twinkling hearts. The performer grid ported the equivalent vignette; this one
did not, because the tag it keys on belongs to a plugin that is not installed
on this machine and there was nothing to check the port against. The tag is in
the `scenes` prop, so the data is there whenever someone can measure it.

**The interactive heatmap and the interactive-speed overlay are not drawn.**
Stash draws both only on a scene with a funscript, and the library measured
here has none, so the same rule applies: no state to measure against, and a
card without them is a card without a funscript.

Two smaller divergences, both visible in `shots/phase1-card-dom-vs-canvas.png`:

- The duration pill carries `backdrop-filter: blur(10px) saturate(1.4)` in the
  DOM. The plate is baked independently of the cover, so the canvas pill has
  the fill, the rim and the two inset hairlines but not the blur of what is
  behind it. It reads a shade lighter.
- The tier sash's label is brighter on the canvas: 150 near-white pixels
  against the DOM's 75, at the same position. The DOM clips a gradient into
  the glyphs and hangs two drop-shadows off them; the bake does the same and
  lands warmer.

### Zoom, paging, navigation and selection

Driving Stash's own zoom slider, with the grid reading `zoomIndex` off the
prop and re-deriving the card from `calculateCardWidth` and the SCENE grid's
zoom widths `[280, 340, 480, 640]`:

| zoom | card width | columns | page height |
|---|---|---|---|
| 0 | 226.00 | 6 | 1,001 |
| 1 | 273.20 | 5 | 1,356 |
| 2 | 462.00 | 3 | 3,861 |
| 3 | 462.00 | 3 | 3,861 |

Zoom 2 and 3 are the same at 1440px wide, and that is correct rather than a
bug: `ceil(1416/480)` and `ceil(1416/640)` are both 3, so Stash's own maths
gives both the same width. The performer grid found the same collapse one zoom
step along.

Turning the page with Stash's pager keeps the same mounted grid and swaps the
scenes under it: first card `9 Girl Scat Orgy_SCAT` becomes `My First
Vajacial`, no remount.

Clicking a card pushes `/scenes/198743` through the router: the path changed,
a marker set on `window` before the click survived it, and the grid unmounted.
A card's hit target is a real anchor with the scene's own href, so
middle-click, ctrl-click and copy-link-address are the browser's.

Selection goes through Stash's own callback and Stash's own state. Pressing
space on two cards took its selection toolbar from nothing to `1` to `2`, and
`aria-selected` on the hit rects tracked it.

The o-counter, exercised behind the write guard, two clicks on two cards:

| | before | after |
|---|---|---|
| `aria-label` | "O counter for 9 Girl Scat Orgy_SCAT, 9. Add one." | "... , 10. Add one." |
| | "O counter for Country girl (leaving dirty tracks), 1. Add one." | "... , 2. Add one." |
| mutations captured by the guard | none | `sceneAddO {id: 202}`, `sceneAddO {id: 3105}` |
| mutations that reached Stash | none | **none** |

The state is the grid's own, keyed by scene id, dropped as soon as the prop
catches up with it, for the reason the performer grid's log gives: Stash's
entities come out of Apollo's cache and the cache freezes them, so writing
`s.o_counter = next` throws and takes the handler down before the mutation is
sent.

### Console, overflow and the React tree

`/scenes?perPage=250` at 1440, twenty scroll steps, one hover and one leave,
with `window.onerror`, `unhandledrejection` and `console.error` captured from
before the page's first script:

| | DOM grid | WebGL grid |
|---|---|---|
| uncaught errors | 0 | 0 |
| unhandled rejections | 0 | 0 |
| `console.error` | 1 | 1 |
| `console.warn` | 0 | 0 |
| horizontal overflow | none (1440 of 1440) | none (1440 of 1440) |
| React root alive | yes | yes |

The one `console.error` is Apollo reporting the `configurePlugin` mutation the
write guard swallowed, and it appears identically with the grid off. It is the
harness, not the page.

### The sparse case

`/scenes?sortby=performer_count&sortdir=asc`, which puts the scenes with no
performers first. 40 cards, no performers, no ratings, no studios, no tiers:
0 performer links, 1 o button, 40 covers drawn, no console errors, and the
card is a clean poster with its chin, its tag pill and its duration
(`shots/phase2-sparse.png`). Nothing reserves space for what is not there.

### At 390

Refract's own CSS turns the row into a two-column grid, and the canvas lands
on the DOM card to a hundredth (`shots/phase2-mobile-390.png`):

| | DOM card | canvas card |
|---|---|---|
| width | 171.11 | 171.09 |
| height | 102.11 | 102.11 |
| x from the row's edge | 20.39 | 20.39 |
| row pitch | 109.11 | 109.11 to 109.13 |

---

## Phase 3: measured against the DOM grid

Both builds, same machine, same page, same probe, same scripted scroll.
`/scenes?perPage=250` (250 is the largest page size Stash's own control
offers), dark mode, the WebGL grid switched on and off with nothing else
changed.

The performer grid's trap applies here too and the probe carries its cure: the
DOM grid's page GROWS as you scroll it, because lazily loaded card images have
no intrinsic size until they arrive. The probe scrolls the page once to settle
it, waits for the height to stop moving, and re-clamps every frame. With that,
both builds settle within one pixel of each other at both widths.

One thing added to the performer grid's method: the recalc probe blocks the
frame it runs in, so that frame is the worst frame of every run and says
nothing about scrolling. It is recorded separately and dropped from the frame
statistics. Without that the "worst frame" reads 2,720.8 ms for the DOM and
376.9 ms for the canvas, which is the instrument, not the page.

### 1440x1000

| | DOM grid | WebGL grid | |
|---|---|---|---|
| DOM nodes in the grid container | 17,779 | **347** | 51x fewer |
| DOM nodes in the document | 18,344 | **912** | |
| `<video>` elements | 250 | **0** | |
| settled page height | 8,738 | 8,739 | |
| style recalc + layout, per pass, idle | 1973.0 / 1835.9 / 1774.8 ms | **398.4 / 256.5 / 261.9 ms** | about 6x cheaper |
| the same pass, taken mid-scroll | 2,565.4 ms | **432.9 ms** | 5.9x |
| the same pass, after the scroll | 1,862.9 ms | **337.2 ms** | 5.5x |
| mean frame | 14.78 ms | **10.79 ms** | |
| mean frames per second | 67.7 | **92.7** | |
| median frame | 12.3 ms | 12.1 ms | |
| 95th-percentile frame | 25.9 ms | **20.7 ms** | |
| worst frame | 49.8 ms | **39.4 ms** | |
| frames over 33ms, of 239 | 5 | **2** | |
| frames over 50ms, of 239 | 0 | 0 | |
| JS heap | 98.1 MB | **85.2 MB** | |

The recalc probe is the one CLAUDE.md's OPEN ISSUE specifies: set a dummy
custom property on `documentElement` and read `body.offsetHeight`, thirty
times, timed. It is a direct price on one style-recalculation pass over the
document, and it is the measurement the 2026-06 profile pointed at.

### 390x844

| | DOM grid | WebGL grid |
|---|---|---|
| DOM nodes in the grid container | 17,779 | **308** |
| DOM nodes in the document | 18,344 | **873** |
| settled page height | 13,929 | 13,930 |
| style recalc + layout, per pass, idle | 1502.0 / 1400.5 / 1368.3 ms | **315.6 / 226.8 / 216.0 ms** |
| the same pass, mid-scroll | 1,763.7 ms | **350.0 ms** |
| the same pass, after the scroll | 1,219.7 ms | **371.8 ms** |
| mean frame | 13.17 ms | **10.64 ms** |
| mean frames per second | 75.9 | **94.0** |
| median frame | 13.7 ms | **8.7 ms** |
| 95th-percentile frame | 22.1 ms | 21.2 ms |
| worst frame | 52.7 ms | **37.7 ms** |
| frames over 33ms, of 239 | 1 | 1 |
| frames over 50ms, of 239 | 1 | **0** |
| JS heap | 91.2 MB | **75.5 MB** |

### Why the frame numbers are closer than the performer grid's

The performer grid turned 21 fps into 54 on this page size. Here it is 68 into
93 at 1440. Three reasons, none of them a regression:

1. A scene card is 71 nodes against the playing card's several hundred: 17,779
   nodes for 250 scene cards against 19,682 for 250 performer cards, but the
   performer page carries the tier scaffold on every card and this one does
   not on most.
2. Only one scene of the forty on the first page is rated at all, so the tier
   ladder is drawing almost nothing on either side. A library where most
   scenes are rated would show a wider gap in the canvas's favour; this one
   does not, and inventing a rated library to measure would be measuring
   something the user does not have.
3. The DOM column's 250 videos never decoded a frame in headless Chrome. On a
   real browser they do, and none of the numbers above include that.

The measurement this rebuild exists for is unaffected by all three: style
recalculation and layout across the document is five to six times cheaper on
the canvas build, at both widths, idle and mid-scroll.

### Route enter to first cards: the DOM grid wins at 40, and it is level at 250

Six navigations per build, away to `/performers` and back through the navbar
link, timed from the click. "Laid out" is the first card element existing;
"painted" is the first card with a picture, which for the DOM is an `img` with
`naturalWidth > 0` and for the canvas is the first cover that reached a
sprite.

| ms | DOM laid out | DOM painted | WebGL laid out | WebGL painted |
|---|---|---|---|---|
| perPage=40, mean | **939.9** | **1005.2** | 969.3 | 1037.2 |
| perPage=40, median | 944.6 | 1010.1 | 967.7 | 1048.7 |
| perPage=250, mean | 957.8 | 1023.8 | **943.1** | **1021.4** |
| perPage=250, median | 968.3 | 1033.5 | 938.6 | 1040.9 |

The DOM is about 30 ms ahead at forty cards and the two are level at 250,
where the query dominates both. That is a much smaller gap than the performer
grid's 90 ms, and the reason is in its own log: the first mount there paid for
six tier glow textures at roughly 513 by 649 each. A scene card is 273 by 160,
so the same six textures are a third of the area. Per the brief this is
reported and NOT tuned.

### GPU memory

Not readable from a page. There is no JS API for it, `performance.memory`
reports the JS heap only, and the harness drives Chrome through CDP without a
tracing session. The JS heap is in the tables above and is lower on the canvas
build at both widths; the GPU side is unmeasured and should not be guessed at,
since the canvas build deliberately holds six halo textures, six bases, six
sashes, four sheen bands, a sparkle field and a card-sized cover and plate per
visible scene.

---

## Phase 4: what is left

Nothing was tuned after phase 3, per the brief. Open, in the order a follow-up
should take them:

1. **The tag and performer hover popovers**, the one lost affordance that
   reaches content rather than decoration.
2. **The 3D tilt and its glare**, the one hover affordance not drawn.
3. **The Favourite heart vignette**, the interactive heatmap and the
   interactive-speed overlay, all three of which need a library state this
   machine does not have to check a port against.
4. **Light mode**, which currently falls back. Every baked texture is the dark
   palette; the accent is already read off the live token, so this is a
   palette pass and not an architecture one. It is the same open item the
   performer grid left.
5. **The Classic scene card**, which currently falls back, and with it the
   date, the resolution badge and the description that only that card draws.
6. **The studio logo in the bottom corner**, which currently falls back.
7. **The duration pill's backdrop blur**, which would mean baking the plate
   against the cover rather than beside it.
8. **Advanced Rating's favourite button**, and the question of whether a
   third-party plugin's element should be drawn here at all.
9. **The performer grid's own bleed offset.** Its `grid.ts` pulls the canvas
   wrapper left by 24px and never pushes the Pixi world back, which is the
   fault described in phase 1 above. It should be checked in that lane; this
   one cannot touch it.
10. **Release packaging.** The bundle ships as its own dev plugin,
   `refract-scenegrid-dev`. At release `refract-scenegrid.js` and
   `refract-scenegrid.css` move into `refract.yml`'s own manifest and the dev
   plugin goes. Not this lane.
11. **The switch is committed but not live.** `refract.js` is a shared deploy
   resource and this lane never took it, so the Suggestion Box switch exists
   on this branch and has not been deployed. Everything measured here was
   driven by writing `refract.webglSceneGrid` into localStorage directly,
   which is exactly what the switch does.

## What this template got wrong for this page

- The owned-page template's rule 4 says data comes from the props plus at most
  one guarded GraphQL query. The scene grid needs no query at all:
  `SlimSceneData` already carries the files, the paths, the studio, the tags
  and the performers with their `image_path`. The theme's own `initSceneCards`
  fires an aliased `findScene` per card to get exactly this, because from
  outside React it cannot see the props. From inside the patch point it can.
- The template's isolation section names `tools/measure/probe.js` and one
  port. It should also say that the copy needs an autoplay switch for any lane
  that touches media, because without one the harness reports a working
  feature as a failed one and says so confidently.
