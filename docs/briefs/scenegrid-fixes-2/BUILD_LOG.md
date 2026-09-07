# scenegrid-fixes-2 build log

Four findings against the WebGL scene grid from
`docs/briefs/review2-scenegrid/REVIEW.md` (N1 to N4) plus the half-open F11
that N3 completes. F12, the duration and count pills' backdrop blur, stays
deferred and is recorded in the ledger rather than fixed.

Branch `scenegrid-fixes-2`, worktree
`C:\Users\ethork\Projects\stash-refract-scenegridfix2`, based on `entity-pages`
at ffdd053. Bundle: `grid-scenes/` only. `grid-scenes/src/layout.ts` is shared
with `grid` and `grid-entities` and was not touched.

## Environment

- Stash v0.31.1, through the auth proxy on :9998, the user's REAL database.
- Headless Chrome on the real GPU, device pixel ratio 1, dark, 1440x1000
  unless a measurement says otherwise.
- The user's live card configuration, read off the body: `refract-purple`,
  `refract-pc-hide-score`, `refract-performer-card-hover`,
  `refract-minimal-cards`, `refract-perf-layout-card`, `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-cb-tray-off`.
- The Advanced Rating plugin IS installed and active on this machine. See N4.

## Measuring

`PROBE_LANE=scenegrid-fixes-2`, port 9256, a private copy of the harness under
this session's scratchpad. Three additions to the copy, all of which N1 needed:

- `PROBE_AUTOPLAY=1`, the `--autoplay-policy=no-user-gesture-required` flag.
  Without it headless Chrome refuses `play()` and a working preview reports as
  a broken one.
- `PROBE_ACTIONS=<file.json>`, a list of REAL input steps run between the
  settle and the expression: `Input.dispatchMouseEvent` moves and clicks,
  scrolls, timed screenshots, in-page evals recorded into `window.__acts`, and
  markers. A hover surface cannot be measured without them: a synthetic
  `mouseover` is not a pointer, and `pointerenter` and `pointerleave` fire only
  for a real move. Every hover in this log is a real pointer move to the card's
  centre, and every park between hovers is a real move to (295, 500), the
  gutter between column 0 and column 1 on row 3, which is over no card.
- `PROBE_SHOT2` / `PROBE_SHOT2_DELAY`, a second screenshot after a delay.

Every run carried, in order, `pre-errs.js`, `pre-logs.js`, `pre-guard.js`,
`pre-clear.js`, then exactly one locked seed. Nothing relied on a default.

**Two builds on one rig.** The theme's deploy directory already ships this
bundle and this lane never touched it. `refract-sgfix2-dev` carries this lane's
rebuilt JS with its switch key rewritten to `refract.sgfix2Scene`; the seed
`pre-sgfix2-on.js` opens that key and closes `refract.webglSceneGrid`, and
`pre-sgfix2-off.js` does the reverse. Two `patch.instead` registrations are
live and they chain, so exactly one gate may be open at a time. **The hand-over
is verified on every run rather than assumed**: this lane's `preview.state()`
reports `loaded` and `attached` and the theme's shipped copy does not, so
`'attached' in __refractSceneGrid.preview` says which build drew the numbers.
Both runs of every before-and-after pair below report it.

Verified after the last run: the server's `{ configuration { ui } }` holds no
`webglSceneGrid`, no `sgfix2Scene` and no `own*` key. Swallowed writes are
listed per phase.

---

## N1. The hover preview ran once per page load

Commit REPLACE_N1, `grid-scenes/src/preview.ts`.

### Reproduced, with the cause instrumented rather than inferred

The reviewer's four legs, on the deployed build, real pointer moves parked on
the gutter between each: hover card 2, park, card 0, park, card 2 again, park,
card 3. Four samples 800 ms apart per leg, cover interior (the card's inner box
above the chin) measured off the screenshots:

| leg | card | scene | at rest | four samples while hovering | spread |
|---|---|---|---|---|---|
| A | 2 | 885 | 133.5 | 131.1 132.4 127.8 132.9 | **5.1** |
| B | 0 | 202 | 116.3 | 121.5 114.9 114.9 114.9 | **0.0** after the first sample |
| C | 2 | 885 | 133.5 | 130.5 130.5 130.5 130.5 | **0.0** |
| D | 3 | 2466 | 123.8 | 123.4 123.4 123.4 123.4 | **0.0** |

That is the review's finding, at the review's numbers.

**The `src` was NOT one hover behind.** The review's hand-over said the element
loads the previously hovered card's preview from the second hover on. It does
not. Hooking `setAttribute`, the `src` property setter, `play`,
`requestVideoFrameCallback` and `drawImage` before the page's first script,
rolled up per segment:

| the attribute set | frames decoded | drawImage calls | decoded from |
|---|---|---|---|
| `/scene/885/preview` | 154 | 155 | `/scene/885/preview` |
| `/scene/202/preview` | 132 | 133 | `/scene/202/preview` |
| `/scene/885/preview` | 161 | 162 | `/scene/885/preview` |
| `/scene/2466/preview` | 132 | 133 | `/scene/2466/preview` |

Every leg pointed the element at its own card's preview, before `play()`, and
every leg decoded that video's frames and drew them into the 2D canvas. What
the review saw is `currentSrc`, which is the resource the element has
*finished selecting*, and at the instant `play()` is called that is still the
previous hover's URL because resource selection is asynchronous: the log shows
`play` with `attr=/scene/202/preview` and `cur=""` in the same entry. Reading
`currentSrc` at `play()` time is one hover behind by construction, on a working
build as much as on a broken one.

**The real cause is one line further down, and it is a state question.**
`clear()` destroys the sprite layer when the pointer leaves, and deliberately
keeps the video element, the 2D canvas and the Pixi texture, which are
card-sized rather than card-specific and expensive to rebuild. `draw()` then
asked

```
if (!this.texture) { build the texture, build the sprite, insert it into the card }
else               { this.texture.source.update() }
```

so from the second hover onward it took the `else` branch: the texture was
updated with a perfectly correct frame of the correct scene, and no sprite was
attached to any card to show it. `dropTexture()` runs only when the card size
changes, which never happens between hovers on one page. One condition was
answering two different questions, "have I got a texture" and "is a sprite
attached to the card under the pointer".

### Shipped

Those two questions are asked separately. The texture is created or updated;
then, independently, a sprite is built and inserted if and only if there is no
live layer. A card unmounted between the hover and its first frame refuses the
layer and destroys it, so the insert result is checked (`layer.destroyed`)
rather than assumed.

And the ordering the review asked for is now enforced instead of incidental:
the element fires `loadeddata` when the resource it was last pointed at is
decodable, that fires under the hover generation that set the `src`, and
`draw()` refuses to run until the loaded generation matches the current one. So
a frame can never belong to the previous hover even for the one tick between
assigning `src` and the load algorithm resetting `videoWidth`. Hovering the
same card twice running loads nothing, and the guard is satisfied from
`readyState` instead.

`state()` now reports `loaded` and `attached` beside `drawn`, which is what
makes "did this hover draw its own scene" measurable from outside at all.

### Proved

The same four legs, same rig, same session, the only difference being which
gate is open:

| leg | card | scene | rest | before, spread | after, spread |
|---|---|---|---|---|---|
| A | 2 | 885 | 133.5 | 5.1 | 5.1 |
| B | 0 | 202 | 116.3 | 0.0 | **13.9** |
| C | 2 | 885 | 133.5 | 0.0 | **4.4** |
| D | 3 | 2466 | 123.8 | 0.0 | **17.1** |

`shots/n1-fourth-hover.png` is card 3 at rest, hovered before (two samples
2.4 s apart, both identical to the cover), and hovered after (two samples, two
different frames of scene 2466).

Then ten consecutive hovers on ten different cards, each a real pointer move
with a park on the gutter between, three samples 500 ms apart per card so the
spread is over one second:

| card | scene | rest | before, spread | after, spread | src matches the hovered card |
|---|---|---|---|---|---|
| 0 | 202 | 116.3 | 25.5 | 26.9 | yes / yes |
| 1 | 419 | 101.3 | **0.0** | 2.4 | yes / yes |
| 2 | 885 | 133.5 | **0.0** | 4.5 | yes / yes |
| 3 | 2466 | 123.8 | **0.0** | 20.2 | yes / yes |
| 4 | 2472 | 130.8 | **0.0** | 16.5 | yes / yes |
| 5 | 2475 | 136.6 | **0.0** | 5.3 | yes / yes |
| 6 | 2477 | 144.5 | **0.0** | 17.7 | yes / yes |
| 7 | 2479 | 96.4 | **0.0** | 6.8 | yes / yes |
| 8 | 2481 | 69.5 | **0.0** | 36.8 | yes / yes |
| 9 | 2484 | 125.8 | **0.0** | 1.4 | yes / yes |

Nine of ten cards frozen before, none after. `preview.state()` reports
`drawn: true, loaded: true, attached: true` on all thirty samples of the after
run. Zero uncaught errors and zero unhandled rejections in both runs, zero
`<video>` elements in the document throughout, one swallowed write in each
(stash-tv's `ConfigurePlugin`).

The two builds are named in their own runs: `'attached' in preview` is `false`
for every before number and `true` for every after number.
