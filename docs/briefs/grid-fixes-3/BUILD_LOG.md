# grid-fixes-3 build log

Seven findings from `docs/briefs/review2-grid/REVIEW.md` (branch
`review2-grid`, commit 2f73b23), fixed in `grid/src` with the dist rebuilt,
plus three findings relayed from `docs/briefs/review2-front/REVIEW.md` that
land in `grid/src/plate.ts`, which this lane owns this round.

Branch `grid-fixes-3`, worktree `C:\Users\ethork\Projects\stash-refract-gridfix3`,
based on `entity-pages` at cd322d3.

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database. Read only: every run carried the write guard.
- The theme's deploy directory was never touched. `entity-pages` HEAD's
  `grid/dist/refract-grid.js` is byte-identical (CR stripped) to the deployed
  copy at `C:\Users\ethork\.stash\plugins\refract\`, md5
  `531b3a9aa9ffd47759b5cff64a98645f`, and a clean `npm ci && npm run build` of
  the unmodified source reproduces exactly that, so the baseline in every
  "before" column below is the shipped candidate.
- **Two dev plugins, because the theme now ships this bundle.** Stash loads
  plugins in DESCENDING id order, so `refract-gridfix3-dev` (JS) sorts after
  `refract` and loads first, and `aa-gridfix3-css-dev` (CSS) sorts before it
  and loads last, winning ties. The JS copy's setting key is rewritten from
  `refract.webglPerformerGrid` to `refract.gridfix3Dev`, a key nothing else in
  the repo or in any installed plugin writes, so this copy can only be
  switched on by this lane's own seed.
- **The hand-over is proved, not assumed.** A hand-over to the theme's older
  copy of the same component looks exactly like a hand-over that did not
  happen, so every run carried `pre-first-wins.js`: it wraps
  `PluginApi.patch.instead`, keeps the FIRST registration of
  `PerformerCardGrid` and drops every later one, and reports the count. Every
  run below reports `{"PerformerCardGrid":1,"kept":1}`: one registration kept
  (this lane's, because its plugin id loads first) and exactly one dropped
  (the theme's).
- Probe port 9251, `PROBE_LANE=grid-fixes-3`, a private copy of `probe.js` and
  `stamped.sh` in this session's scratchpad. Every run carried, in order, the
  error capture, the console capture, the write guard, the preview-key clear,
  and exactly ONE locked seed (`pre-gf3-on.js` / `pre-gf3-off.js`), each
  locking its keys on `Storage.prototype` (get, set and remove) so the server
  pull a beat after boot could not undo them.
- Hover is a real pointer through `Input.dispatchMouseEvent`, never a
  synthetic `MouseEvent`.
- The user's live card configuration, read off the body on every run:
  `refract-perf-layout-card` (playing card), `refract-flourish-tiers`,
  `refract-rating-system-stars`, `refract-purple`. Dark, not lite.

---

## 1. N1: scrolling threw, and the grid went blank for the rest of the session

`grid/src/grid.ts`, `mount`.

### Reproduced first, exactly as the review did

Deployed theme build, `refract.webglPerformerGrid` seeded and locked on, no
dev plugin installed. Scrolls driven by assigning
`document.scrollingElement.scrollTop`, 900 ms apart, which fires the same
scroll event the virtualiser listens to.

| route, width | sequence | live cards | hit targets | uncaught errors |
|---|---|---|---|---|
| `/performers?perPage=40`, 1440 | rest | 20 | 20 | 0 |
| | 500, 0, 900, 400, 0 | 20 | 20 | **2** |
| | bottom, top, 600, 1400, 0 | **0** | **0** | **4** |
| `/performers?perPage=250`, 1440 | 900, 300, 1500, 700, 2100 | **5** | **5** | **3** |
| `/tags/52/performers`, 1440 | bottom, top, 600, 1400, 0 | **0** | **0** | **4** |
| `/performers?perPage=40`, 390 | 500, 0, 900, 400, 0 | 10 | 10 | **3** |

Every error is the same one:

```
Uncaught TypeError: Cannot read properties of null (reading 'nextSibling')
  @plugin/refract/javascript:21742
```

The per-step trail on the 40-card page shows the moment it dies and that it
never recovers: `bottom` live 20 errs 0, `top` live **0** errs 1, then 600,
1400 and 0 all live 0 with the error count climbing to 4.
`shots/n1-blank-250.png` is the 250-per-page page after `bottom, top`: navbar,
toolbar, pager, and nothing between them.

### Why

`placePlateHits` ends each anchor with

```ts
const at = lc.extra.length ? lc.extra[lc.extra.length - 1] : lc.check
this.hits.insertBefore(a, at.nextSibling)
```

`lc.check` was assigned near the END of `mount`, but
`this.renderer.createCard(...)` was called at the TOP of it with
`placePlateHits` as the plate-hits callback. `CardHandle`'s constructor calls
`r.requestPlate(this)`, and a plate already in the renderer's cache is handed
back SYNCHRONOUSLY, so on a RE-mount the callback ran before `lc.check`
existed. The throw escaped `virtualize`, so every card that scroll would have
mounted was skipped. On a card's FIRST mount the plate is baked a few frames
later, which is why five cold loads, five navigate-away-and-back rounds, four
switch flips and every measurement in the previous fix lane's log were clean.
The plate cache dies with the renderer, which is why leaving the route and
coming back repaired it.

### The fix

The three hit elements are built and appended BEFORE `renderer.createCard` is
called, so a re-mount is the same code path as a first mount. The two
alternatives the review listed were rejected in the code comment: deferring
the callback would hide the throw, and tolerating a null anchor would leave a
re-mounted card's sub-anchors in the wrong tab position. The listeners that
used to close over the local `handle` now read `lc.handle`, which is assigned
one line after the element append.

### Proved

Ten bottom-then-top cycles at both page sizes, 700 ms apart, this lane's build
through its own dev plugin. `bottomLive / topLive / topHits / topChecks /
topSubs / errors` after every cycle:

| page size | cycles 1 to 10 | uncaught errors |
|---|---|---|
| `perPage=40` | 20 / 20 / 20 / 20 / 32 every cycle | **0** |
| `perPage=250` | 20 / 20 / 20 / 20 / 32 every cycle | **0** |

20 is the visible count at 1440: five columns of the 500px-buffered viewport.
The five original reproduction sequences, re-run on the fixed build:

| route, width | sequence | live at each step | uncaught errors |
|---|---|---|---|
| `/performers?perPage=40`, 1440 | 500, 0, 900, 400, 0 | 25, 20, 30, 25, 20 | **0** |
| `/performers?perPage=250`, 1440 | 900, 300, 1500, 700, 2100 | 30, 20, 25, 25, 30 | **0** |
| `/tags/52/performers`, 1440 | bottom, top, 600, 1400, 0 | 20, 20, 20, 30, 20 | **0** |
| `/performers?perPage=40`, 390 | 500, 0, 900, 400, 0 | 14, 12, 16, 14, 12 | **0** |
| `/studios/315/performers`, 1440 | bottom, top, 600, 1400, 0 | 15, 15, 15, 15, 15 | **0** |

`shots/n1-fixed-250.png` is the 250-per-page page after the same `bottom, top`
that produced the blank one.
