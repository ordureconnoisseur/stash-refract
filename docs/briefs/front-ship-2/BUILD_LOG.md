# front-ship-2 build log

The round-6 home-page review's second gate. Two findings, both from
`docs/briefs/review6-front/REVIEW.md`: the Ascension read-out's row on a
performer with no country recorded (the review's 3.1, N1 here), and the
half-drawn page a change to the switch's key leaves behind while `/` is open
(the review's 3.2, N2 here).

Branch `front-ship-2`, worktree `C:\Users\ethork\Projects\stash-refract-frontship2`,
based on `entity-pages` at c1cd7e5. Bundle: `pages-front/` only. Nothing under
`grid/`, `pages/`, `css/` or `refract.js` was touched; `grid/src/grid.ts` is
imported from, read only.

| finding | commit | what it was |
|---|---|---|
| N1, the drifted badge row | `eea41a5` | `card-hosts.ts` kept its own `badgeRowFor` and friends, and the copy put the row above the PILLS with a 2.8 gap where the theme's chin puts it above the STRIP with a 3.5 one |
| N2, the live switch change | `6c3d13f` | the page gate flipped mid-mount while the rows still read a lagging `page.mounted`, so one home page held two canvas rows and one carousel of 120 DOM cards for as long as it stayed on the route |

## Environment

- Stash v0.31.1, this box, through the auth proxy on :9998, against the REAL
  database, read only. Dark, not lite, reduced motion emulated on every run in
  this log (`PROBE_MEDIA=prefers-reduced-motion:reduce`), for front-ship's own
  reason: the theme floats and scales its high-tier cards every frame, so a card
  read at default motion is the wrong width and every number taken with it is
  wrong. Every run carried the write guard (`pre-guard.js`).
- The user's live card configuration off the body, unchanged all round:
  `perfCardStyle = refract`, card signature
  `tR--s-------------|t|rating,age,o,scenes`, so the theme's badge rides the
  country caption's line.
- **The theme's deploy directory was never written to by this lane.** One dev
  plugin, `C:\Users\ethork\.stash\plugins\refract-zzz-fship2-dev\`, carrying only
  this lane's `pages-front` bundle. The theme ships this bundle from 1.25.0, so
  two copies of the component are on the page; the id sorts after `refract`,
  Stash loads plugins in descending id order, and this copy registers first and
  wins `patch.instead` on both points. The manifest inside the folder is named
  after the plugin id it declares, `refract-zzz-fship2-dev.yml`. The key and the
  diagnostic globals are rewritten in the dev copy: `refract.ownFrontPage`
  becomes `refract.f2Front`, `__refractFront` becomes `__refractF2` (no word
  boundary, so `__refractFrontGates` becomes `__refractF2Gates` too and the
  theme's copy cannot overwrite the read-out a run is about to read), and
  `[refract-front] ` becomes `[refract-f2] `.
- **The dropped registrations are counted rather than assumed.**
  `pre-f2-rig.js` wraps `PluginApi.patch.instead` through a `defineProperty`
  setter on `window.PluginApi`, keeps the first registration of `FrontPage` and
  `FilteredRecommendationRow` and records the source of every later one. Every
  run in this log reports **2 drops**, both
  `http://localhost:9998/plugin/refract/javascript`, against kept registrations
  at `http://localhost:9998/plugin/refract-zzz-fship2-dev/javascript`. So every
  number here is this tree's bundle and not the deployed one.
- **No CSS rule was added, changed or deleted**, so
  `pages-front/dist/refract-front.css` is byte-identical to the theme's and no
  CSS dev plugin was needed. (`git checkout` on that file after each Vite
  build, because a rebuild rewrites its line endings on this autocrlf box and a
  CRLF-only diff is not a change.)
- Probe port **9255**, `PROBE_LANE=front-ship-2`, a private copy of `probe.js`
  and `stamped.sh` in this session's scratchpad with 9223 changed to 9255 in
  both, and `tools/measure/entity/` copied beside them. The `tools/` junction was
  linked into this worktree before the first commit. `PROBE_MEDIA`,
  `PROBE_ACTIONS` and `PROBE_DRAG` from the shared probe did every input here;
  nothing was added to the harness.
- **Seeds.** The switch now defaults ON, so the primary runs carry no seed for
  it; `pre-f2-clear.js` removes `refract.f2Front` before the page's first script
  so a run provably starts from absent (`pre-clear.js`'s own pattern does not
  match this lane's renamed key). `pre-f2-theme.js` is the comparison build: both
  copies' keys pinned "0" on `Storage.prototype` with every write refused and
  recorded in `window.__seedBlockedWrites`, which was empty on every run.
  `pre-f2-off.js` sets "0" WITHOUT pinning, because N2's test is a write to that
  key and a pin would refuse the thing being proved. `pre-f2-write.js` installs
  `window.__f2Set`, the hook the action scripts call; nothing in this log writes
  the key through the server.
- Before the first measurement, `mutation { reloadPlugins }` over the proxy: a
  dev plugin folder created after the server started is invisible until Stash
  rescans, and a first run then reads exactly like a bundle that registered and
  stood down.
- The live theme build throughout: `a52bc6fe1390`, which is `entity-pages`
  f94b3a1, the 1.25.0 candidate the round-6 review measured. The theme's own
  `refract.js` and CSS are what every run's fingerprint names; the bundle under
  test is the dev plugin's.
- **Which bundle the numbers are from, by hash.** The "before" runs served
  `git show c1cd7e5:pages-front/dist/refract-front.js` with the three renames
  applied; the "after" runs served the committed `6c3d13f` dist with the same
  renames, md5 `5ac45c2d493ca78dbd2bfd2279743729`, which is byte-identical to
  the file the dev plugin served on every after run. N1's badge numbers were
  taken on the combined build, which is the shipped one; N2's change cannot move
  a badge row on a page whose switch nothing touched, and the before runs isolate
  N1's effect on their own.

---
## N1: the badge row is imported, not copied

### What it was

`pages-front/src/card-hosts.ts` declared its own `CHIN_GAP = 2.8`,
`CAPTION_H_FALLBACK`, `captionH`, `resetCaptionRowH`, `captionRowH` and
`badgeRowFor`, under a comment that said "COPIED, NOT IMPORTED, and the copy is
the smaller wrong". `grid/src/grid.ts` has exported all four since the
grid-ship lane's N5, for this consumer, and nothing consumed them.

The two had diverged in the branch that runs when the plate emits no `country`
hit, which is every performer the library records no country for:

    card-hosts.ts:  y = pillsTop - 2.8 - h
    grid/src/grid.ts: y = (pillsTop - STRIP_RULE_H) - 3.5 - h

`STRIP_RULE_H` is 5.89, the gap between the strip ELEMENT's top and its pills'
top, and 3.5 is the chin's own column gap measured off the DOM card. The theme's
chin puts the read-out one column gap above the STRIP, not above its pills, and
it does so whether or not there is a country to share the line with
(`refract-chin-with-rank` makes the read-out the caption row either way). So on
the measured numbers the local copy gave 374.77 - 2.8 - 11.2 = 360.77 and the
exported one gives 374.77 - 5.89 - 3.5 - 11.2 = 354.18, against the theme's
354.20.

### The fix

The block is gone. `card-hosts.ts` re-exports the four from
`grid/src/grid.ts`, so `row.ts`'s two call sites are unchanged and one reader
owns the question (6.1). `grid/src/` was not edited.

**Nothing else came in with the import.** `grid/src/grid.ts` pulls in
`grid/src/renderer.ts` and `grid/src/pluginApi.ts`, which this bundle did not
carry, and the file has no top-level statement with a side effect, so rollup
shakes the rest out: `GridRenderer` does not appear in the built bundle and
`refract-front.js` goes from **605,050 to 603,900 bytes, 1,150 smaller**. The
new `5.89` and the 3.5 chin gap are both in it.

### Measured: badged cards against the theme's own rows, matched by performer id

1440 by 1520 and 390 by 844, dark, reduced motion, **six cold loads per width
per build**, the theme's rows from `pre-f2-theme.js` (six cold loads per width
of its own), every badge matched to the theme's badge on the SAME performer.
The row measured is the host's `.stash-perf-country` box, card-local, which is
what `badgeRowFor` places and what Ascension's badge fills; the theme's is its
`.hon-battle-rank-badge`, card-local.

The theme produces exactly two rows at each width, and which one a card gets is
the theme's own `--pc-badge-scale` step:

| width | theme badge row | its `.stash-perf-stats` height |
|---|---|---|
| 1440 | 354.20 | 42.11 (scale 0.85) |
| 1440 | 348.48 | 47.83 (scale 1) |
| 390 | 277.58 | 36.42 (scale 0.85) |
| 390 | 283.27 | 30.73 (scale 1 on the narrow card) |

**1440, 34 badged cards on each build:**

| canvas against the theme | before | after |
|---|---|---|
| -0.03 | 26 | **31** |
| 0.00 | 2 | 1 |
| +5.69 | 3 | 2 |
| **+6.57** | **3** | **0** |
| worst \|d\| | **6.57** | **5.69** |
| outside 0.5px | 6 of 34 | **2 of 34** |

**390, 25 badged cards before and 24 after:**

| canvas against the theme | before | after |
|---|---|---|
| -0.04 | 3 | 3 |
| -0.03 | 19 | 21 |
| **+6.56** | **3** | **0** |
| worst \|d\| | **6.56** | **0.04** |
| outside 0.5px | 3 of 25 | **none** |

### The class the fix is about, card by card

Every performer the theme draws no `.stash-perf-country` for, over those
twelve loads per build:

| width | performer | theme strip | theme badge | canvas before | canvas after |
|---|---|---|---|---|---|
| 1440 | p151 | 42.11 | 354.20 | **360.77 (+6.57)** | **354.17 (-0.03)** |
| 1440 | p358 | 42.11 | 354.20 | **360.77 (+6.57)** | not drawn in these loads |
| 1440 | p911 | 42.11 | 354.20 | **360.77 (+6.57)** | not drawn in these loads |
| 1440 | p516 | 42.11 | 354.20 | not drawn in these loads | **354.17 (-0.03)** |
| 1440 | p958 | 42.11 | 354.20 | not drawn in these loads | **354.17 (-0.03)** |
| 390 | p958 | 36.42 | 277.58 | **284.14 (+6.56)** | **277.55 (-0.03)** |
| 390 | p820 | 36.42 | 277.58 | **284.14 (+6.56)** | not drawn in these loads |
| 390 | p866 | 36.42 | 277.58 | **284.14 (+6.56)** | not drawn in these loads |
| 390 | p43 | 36.42 | 277.58 | not drawn in these loads | **277.55 (-0.03)** |
| 390 | p151 | 36.42 | 277.58 | not drawn in these loads | **277.55 (-0.03)** |
| 390 | p713 | 36.42 | 277.58 | not drawn in these loads | **277.55 (-0.03)** |

**p151 at 1440 and p958 at 390 are the proof**, because they are badged on both
builds: the same card, the same width, 360.77 to 354.17 and 284.14 to 277.55,
landing 0.03 from the theme's row in both cases. Which performers are on screen
is slick's own random sort on the favourites row, so the other ids are the same
class caught on different loads.

### What is still outside 0.5px, and it is not this bundle

Two of 34 badged cards at 1440 stay **+5.69** out: p111 and p535. On both the
theme's strip is 47.83, which is `--pc-badge-scale` 1, and the canvas steps its
own fit ladder to 0.85; 47.83 - 42.11 = 5.72 is the step. The canvas row is
354.17 where the theme's badge is 348.48, and it is 354.17 on the before build
too: the import did not move it and could not. That is the review's own finding
3.3 and grid-ship's N6 open item, and its cause is `drawPills` in
`grid/src/plate.ts` measuring text with a 2D canvas `measureText` against the
browser's own layout. Not this lane's bundle, and not a constant.

At 390 no badged card is more than 0.04px out on the after build, so the class
the review ranked first is closed at that width outright.

### A branch this page does not reach

`badgeRowFor`'s third branch (no country AND no pill with a value) also moved,
from `cardH - (CHIN_GAP + h) - h` to `cardH - STRIP_BOTTOM - h`. No host on this
page takes it: the one card with nothing in its strip, p1763, still has a
country, so it takes the first branch and read **396.31 at 1440 and 314.00 at
390 on both builds**, unchanged. grid-ship measured that branch on `/performers`
(performer 775: 383.62 to 388.20 against the DOM chin's 388.19). The review's
finding 3.4, the drawn caption's own 4.63px on p1763, is the plate's
`COUNTRY_BOTTOM_GAP` and not this function; it is untouched here and still open.

---
## N2: the live switch change is deferred, and it says so

### What it was, measured on this tree's base build first

1440 by 1520, dark, the key absent at boot (the shipped default, on), then
`window.__f2Set('0')` from an action step 3ms after the first reading.
`acts-live-off.json`, sampled at 1.5, 3, 8 and 16 seconds, then through a resize
to 1000x900, a resize back, a full scroll down and a scroll back:

| | before the write | 1.5s | 3s | 8s | 16s | resize out | resize back | scrolled | scrolled back |
|---|---|---|---|---|---|---|---|---|---|
| `refract-owned-front` | true | **false** | false | false | false | false | false | false | false |
| canvases | 3 | **2** | 2 | 2 | 2 | 2 | 2 | 2 | 2 |
| hit anchors | 24 | **16** | 16 | 16 | 16 | 13 | 16 | 16 | 16 |
| card hosts | 16 | **8** | 8 | 8 | 8 | 7 | 8 | 8 | 8 |
| DOM performer cards | 0 | **120** | 120 | 120 | 120 | 120 | 120 | 120 | 120 |
| document nodes | 800 | 15,054 | 15,654 | 15,654 | 15,654 | 15,630 | 15,654 | 15,654 | 15,654 |
| uncaught errors | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

That is the review's finding reproduced to the card: one home page holding two
canvas rows and one carousel of 120 DOM performer cards, through 25 seconds, two
resizes and a scroll, and the log saying both at once:

    falling back to the theme front page: setting off
    row 0: drawing on the canvas
    row 1: drawing on the canvas

**And the read-out names the mechanism.** The gate read-out's per-row
`rendered` and `live` disagree for exactly the two rows that kept drawing:

    [[3, null, "the owned front page is not mounted"],
     [4, null, "the owned front page is not mounted"],
     [5, "the owned front page is not mounted", "the owned front page is not mounted"]]

`rendered: null` is "this row decided to draw". `live` is what the gate says
now. Two rows rendered a canvas against a gate that already said the page was
not theirs, and never re-rendered.

### Why, exactly

Two causes, and both had to go.

1. **The row's gate inferred the page from `page.mounted`, which lags one
   commit.** `makeOwnedFront` sets that flag in a `useEffect`. When `PageSwitch`
   decides to hand back it returns `NativePage` instead of `OwnedFront`, so
   React renders a whole new Stash `FrontPage` subtree, rows and all, in the
   render pass BEFORE the commit that runs `OwnedFront`'s cleanup. The new rows
   therefore read `page.mounted === true`, decided to draw, and took canvases.
   Two of the three, because the third row's query was in flight and it answered
   `still loading` first.
2. **The row's poll compared the gate against the gate's own previous answer.**
   `RowSwitch`'s effect captured `seen = rowGateReason(...)` at mount. On the new
   tree that effect runs in the passive phase, after `OwnedFront`'s cleanup has
   set the flag false, so `seen` was already "the owned front page is not
   mounted" while the RENDER had decided `null`. The poll then compared
   "not mounted" with "not mounted" forever and the row never re-rendered. The
   read-out's own comment says the two disagreeing is the tell; nothing acted on
   it.

### The fix, and which of the review's two options it takes

The switch's help text in `refract.js` says **"Takes effect the next time you
open the home page."** So the honest behaviour is the review's second option:
the change is ignored until the next route mount, and the log says so. The
theme's own text is the contract, and `refract.js` is not this lane's to edit.

Three changes, all in `pages-front/src/`:

1. **`pageGateReason` moved into `component.ts` and the rows ask it.**
   `rowBlockReason` is now
   `if (!page.mounted || pageGateReason() !== null) return REASON_NOT_MOUNTED`.
   Both halves are kept: the flag keeps a recommendation row rendered anywhere
   other than this page out (and short-circuits, so a row elsewhere never
   touches the page gate), and the gate keeps a row from drawing into a page
   that has just handed back, in the same render pass that decided it.
2. **The switch is latched for the visit.** `switchOn()` reads
   `refract.ownFrontPage` the first time it is asked and keeps that value;
   `PageSwitch`'s effect cleanup calls `releaseSwitch()`, and that effect's
   lifetime IS the route's. A change while `/` is open is reported once by
   `noteSwitchChange()` from the same 400ms poll and otherwise ignored.
3. **The row poll compares against what the row last RENDERED.**
   `renderedRef.current` is written on every render and the poll re-renders when
   the gate disagrees with it. The announce path keeps its own baseline, so the
   row log is unchanged: a row announces a change of OUTCOME, not a re-render it
   did not need.

**Light mode is deliberately NOT latched.** `pageUnsupportedReason` has exactly
one input, `cfg.light`, and it is a body class `refract.js` writes at boot and
rewrites when the server copy of the settings lands (`initSettingsSync`
reconciles over GraphQL), which is after this page's first render. Latching it
would leave a light-mode reader looking at plates baked from the dark palette
until they navigated. It stays live, and change 1 is what makes that handover
whole instead of half. The switch key can land late the same way; there the cost
of latching is one page view of the value this device had cached, which is what
"localStorage is the instant cache" already means, and it is the same in both
directions.

### Measured: the same write on the fixed build

Same seed, same action script, same sample points:

| | before the write | 1.5s | 3s | 8s | 16s | resize out | resize back | scrolled | scrolled back |
|---|---|---|---|---|---|---|---|---|---|
| `refract-owned-front` | true | **true** | true | true | true | true | true | true | true |
| canvases | 3 | **3** | 3 | 3 | 3 | 3 | 3 | 3 | 3 |
| hit anchors | 24 | **24** | 24 | 24 | 24 | 20 | 24 | 24 | 24 |
| card hosts | 16 | **16** | 16 | 16 | 16 | 14 | 16 | 16 | 16 |
| DOM performer cards | 0 | **0** | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| video elements | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| document nodes | 771 | **771** | 771 | 771 | 771 | 710 | 771 | 771 | 771 |
| horizontal overflow | none | none | none | none | none | none | none | none | none |
| stored key | absent | **"0"** | "0" | "0" | "0" | "0" | "0" | "0" | "0" |
| `switch.latched` | true | true | true | true | true | true | true | true | true |
| `switch.deferred` | false | **true** | true | true | true | true | true | true | true |
| every row `rendered` / `live` | null / null | null / null | null / null | null / null | null / null | null / null | null / null | null / null | null / null |
| uncaught errors | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

The 20 hits, 14 hosts and 710 nodes at 1000x900 are the narrower viewport
holding fewer cards; back at 1440 every number returns to the cold-load reading
exactly. The whole log is:

    drawing the owned front page
    owned front page mounted; card signature tR--s-------------|t|rating,age,o,scenes
    row 0: drawing on the canvas
    row 1: drawing on the canvas
    row 2: drawing on the canvas
    the home page rows switch was turned off while the home page is open; it takes effect the next time you open the home page

One line, which is true of the page on screen, and no line claiming a fallback
that did not happen.

### And in reverse: a live "1" after a "0"

Seed `pre-f2-off.js` (key "0", not pinned), so the page loads as the theme's own
rows, then `window.__f2Set('1')`:

| | before the write | 1.5s | 3s | 8s | 16s | resize out | resize back | scrolled | scrolled back |
|---|---|---|---|---|---|---|---|---|---|
| `refract-owned-front` | false | **false** | false | false | false | false | false | false | false |
| canvases | 0 | **0** | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| hit anchors | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| DOM performer cards | 195 | **195** | 195 | 195 | 195 | 195 | 195 | 195 | 195 |
| DOM scene cards | 75 | 75 | 75 | 75 | 75 | 75 | 75 | 75 | 75 |
| video elements | 75 | 75 | 75 | 75 | 75 | 75 | 75 | 75 | 75 |
| document nodes | 27,609 | 27,609 | 27,609 | 27,609 | 27,609 | 27,637 | 27,609 | 27,609 | 27,609 |
| `page` gate | setting off | setting off | setting off | setting off | setting off | setting off | setting off | setting off | setting off |
| `switch.latched` / `stored` | false / false | **false / true** | false / true | false / true | false / true | false / true | false / true | false / true | false / true |
| uncaught errors | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

    falling back to the theme front page: setting off
    the home page rows switch was turned on while the home page is open; it takes effect the next time you open the home page

**The base build was asymmetric here**, which is worth recording because the
review could not test this direction: on the base build the same write turned
the page on mid-session, through a 2-canvas / 535-node transient at 1.9s and a
settled 3 canvases, 24 hits, 0 DOM cards and 801 nodes at 3.5s. It resolved,
unlike the off direction, because the rows' poll baselines happened to fall on
the other side of the change. So the old build contradicted its own help text in
one direction and half-applied it in the other; both directions are now the one
behaviour the text describes.

### And the next route mount does apply it, both ways

`acts-roundtrip-off.json` and `acts-roundtrip-on.json`: write the key, wait
2.5s, click the navbar's Scenes link, `history.back()`, read the remounted page.

| | off direction | on direction |
|---|---|---|
| at the write, deferred | 3 canvases, 24 hits, 0 DOM cards, `latched true` | 0 canvases, 195 + 75 DOM cards, `latched false` |
| away | `/scenes` | `/scenes` |
| back | `/` | `/` |
| after the remount | **0 canvases, 0 hits, 195 performer and 75 scene DOM cards, 75 videos, 27,923 nodes, `page: "setting off"`, `latched false`** | **3 canvases, 24 hits, 16 hosts, 0 DOM cards, 0 videos, 806 nodes, `page: null`, `latched true`** |
| every row `rendered` / `live` | not mounted / not mounted on all three | null / null on all three |
| uncaught errors | 0 | 0 |

So the latch is the route's and nothing else: it releases on the way out and
reads the key again on the way in, and the page that comes back is whole, with
`rendered` and `live` agreeing on every row in both states.

---
### The picture

`shots/n2-base-half-drawn.png` is the base build four seconds after the write:
two canvas rows above one carousel of DOM performer cards, on one home page.
`shots/n2-fixed-whole.png` is the fixed build at the same moment. And the
stronger statement is that on the fixed build the capture taken BEFORE the write
and the capture taken four seconds AFTER it are **byte-identical**, md5
`11f8fb9a4da4d1fbb46e2b22e238d3f7` both, over a 1440 x 1000 clip: the write moved
not one pixel. On the base build the same pair differ (`a9f27371...` against
`53a7fde7...`).

---

## What did not regress

All on the fixed build, all through the two-copy rig with 2 registrations
dropped per run, dark, reduced motion.

### Determinism, the three-row page, three cold loads at 1440 by 1520

| | load 1 | load 2 | load 3 |
|---|---|---|---|
| rows in the document | 3 | 3 | 3 |
| row heights | 282.80 / 509.80 / 509.80 | same | same |
| canvases, and which document rows | 3 on 0, 1, 2 | same | same |
| hit anchors / hosts | 24 / 24 | 24 / 24 | 24 / 24 |
| flip controls / favourites | 16 / 16 | 16 / 16 | 16 / 16 |
| row log lines, in order, no duplicates | 3, 0-1-2, none | same | same |
| a row whose log line disagrees with what it drew | none | none | none |
| card signature | `tR--s-------------\|t\|rating,age,o,scenes` | same | same |
| budget | `{budget: 8, share: 8, foreign: 0, contentRows: 3, drawableRows: 3}` | same | same |
| star precision | tenth | tenth | tenth |
| uncaught errors / console errors | 0 / 0 | 0 / 0 | 0 / 0 |
| horizontal overflow | 0 | 0 | 0 |
| PixiJS warnings / lost contexts | 0 / 0 | 0 / 0 | 0 / 0 |
| document nodes | 780 | 801 | 778 |

Node count is the one reading that moves load to load, between 778 and 801,
which is the range the round-6 review read too (760, 790 and 835 on its own
loads) and is the Ascension badges and Stash's own toasts rather than this page.

### Determinism, the eleven-row page, three cold loads at 1440 by 1520

`pre-rows11studio.js`, which rewrites the Configuration response in the browser
only and never writes the server's own three-entry `frontPageContent`:

| | load 1 | load 2 | load 3 |
|---|---|---|---|
| rows in the document | 11 | 11 | 11 |
| canvases, and which document rows | 8 on 0, 1, 2, 4, 5, 6, 7, 8 | same | same |
| log lines | 11, in order, no duplicates | same | same |
| line 3 | `row 3: Stash's carousel, studio rows are not drawn on the canvas` | same | same |
| lines 9 and 10 | `Stash's carousel, past the page limit of 8 canvas rows` | same | same |
| budget | `{budget: 8, share: 8, foreign: 0, contentRows: 11, drawableRows: 10}` | same | same |
| rows whose `rendered` and `live` disagree | **none** | **none** | **none** |
| uncaught errors / console errors | 0 / 0 | 0 / 0 | 0 / 0 |
| horizontal overflow | 0 | 0 | 0 |

The last row of that table is the one N2's third change was for, and it is the
invariant the base build broke: on eleven rows as on three, what every row
rendered and what its gate says now are the same string.

### The drag still comes to rest on the same card, 390 by 844

`PROBE_DRAG`, 24 steps, the canvas at `195,515` and the theme's row at
`195,509`, forward (-360) and back (+360), the rest position read as the id of
the leftmost card whose left edge is at or right of the strip's own:

| | canvas | theme |
|---|---|---|
| scene row, forward | scene 199138 at x 5 | scene 199138 at x 6 |
| performer row 1, forward | p1765 at x 5 | p1765 at x 6 |
| performer row 2, forward | p293 at x 5 | p165 at x 6 |
| scene row, back | scene 199138 at x 5 | scene 199138 at x 6 |
| performer row 1, back | p1739 at x 5 | p1739 at x 6 |
| performer row 2, back | p1078 at x 5 | p495 at x 6 |
| uncaught errors | 0 | 0 |

Every row the two builds can be compared on lands on the SAME card, one pixel
apart, which is front-ship's own reading. The second performer row is the
favourites row under a random sort, so the two builds draw different performers
there and the ids are not comparable; the rest POSITION is.

### The hover preview still runs, 390 by 844

`act-prev390.json`: pointer off the row, onto the scene card, onto its scrubber
strip, off again.

| | on the card | on the scrubber | off |
|---|---|---|---|
| `active` | true | true | **false** |
| scene | 199138 | 199138 | null |
| `src` | `/scene/199138/preview` | same | same |
| `drawn` / `loaded` / `attached` | true / true / true | true / true / true | **false / false / false** |
| `paused` | false | false | true |
| `time` | 2.72 | 3.93 | 3.93 |
| `frameLum` against `coverLum` | 180.83 against 165.57 | same | coverLum -1 |
| `scrubIndex` / `scrubDrawn` / tiles | null / null / 0 | **40 / 40 / 100** | null / null / 0 |
| uncaught errors | 0 | 0 | 0 |

### Both popovers still land where the theme's do, 390 by 844

`act-pop390.json`, real pointer moves, the portals measured in viewport
coordinates:

| | canvas | theme | out by |
|---|---|---|---|
| performer portal box | `[8, 239.08, 140, 211.19]` | `[8, 239.06, 140, 211.19]` | **0.02** |
| its image | `/performer/702/image` | same | same |
| tag portal box | `[8, 108.38, 280, 102]` | `[8, 108.86, 280, 102]` | **0.48** |
| chips | 15 | 15 | same |
| first four hrefs, in order | `/tags/58 Big Dick`, `/tags/14 Big Tits`, `/tags/172 Black`, `/tags/23 Blowjob` | same | same |
| uncaught errors | 0 | 0 | |

0.48 on the tag portal is the documented pill difference, unchanged.

### The card back still turns, 390 by 844 and 1440 by 1520

`acts-flip.json`, real clicks resolved on the control's own centre:

| | 390 | 1440 |
|---|---|---|
| flip control box, name, count | 44 x 44, "Flip card", 10 | 44 x 44, "Flip card", 16 |
| at rest: visible card links / favourites | 15 of 15 / 10 of 10 | 24 of 24 / 16 of 16 |
| after turning the cards in view | **14 of 15 / 9 of 10** (one card) | **22 of 24 / 14 of 16** (two cards) |
| flip controls still visible | 10 of 10 | 16 of 16 |
| hosts | 10 throughout | 16 throughout |
| document nodes | 637 on all four samples | 787 on all four samples |
| uncaught errors | 0 | 0 |

A turn takes the card's own link and its favourite with it and keeps the flip
control, reversibly, with the node count flat. The turned cards are in the
recently-added performer row, who have no scenes, so no `refract-front-backlink`
appears; that is content and what the round-6 review measured too.

### The phone card is still Stash's own size, 390 by 844

| | canvas | theme |
|---|---|---|
| performer card | **224 x 338.09** | **224 x 338.09** |
| performer row height | 406.19 | 406.19 |
| performer strip | 366 x 372 | 366 (`.slick-list`) |
| scene card | 320 x 192.00 | 320 x 191.95 |
| scene row height | 263.19 | 257.06 |
| horizontal overflow | 0 | 0 |

and at 1440 the canvas is back to 280 x 420.41 with rows 282.80 / 509.80 /
509.80. The 6.13px scene row is front-adopt's recorded F11 decision, unchanged.

---

## Nothing reached the database

After the last run, `{ configuration { ui } }` holds ten top-level keys and 52
under `refract`, **none of them an `own*`, `webgl*` or `f2Front` key**; the
string `f2Front` does not appear anywhere in the response, and
`frontPageContent` still has its three entries. `window.__seedBlockedWrites` was
empty on every run that pinned a key, and `window.__f2Writes` records exactly one
write per N2 run, always to `refract.f2Front` in the probe's own throwaway
profile. The write guard swallowed two operations per run, the same two every
time (stash-tv's `ConfigurePlugin` and refract.js's settings sync), and nothing
else. The theme's deploy directory was never written to.

## Notes for the next lane here

1. **`badgeRowFor`'s row is not measurable through the host's `.stash-perf-country`
   WIDTH.** That span is forced to `width: 100%` of `.card-section` in
   `grid/src/hosts.ts`, so its box reports the section's width whatever branch
   `badgeRowFor` took. Only `y` carries the answer. A run that tries to tell the
   country branch from the pills branch by the rect's width reads the same number
   for both; tell them apart by the performer instead, from whether the THEME's
   card draws a `.stash-perf-country` at all.
2. **Importing `grid/src/grid.ts` costs nothing in bundle size, and the reason is
   worth knowing.** It pulls `grid/src/renderer.ts` and `grid/src/pluginApi.ts`
   into the module graph, neither of which this bundle carried, but `grid.ts` has
   no top-level statement with a side effect, so rollup shakes both out:
   `GridRenderer` is not in the built file and the bundle came out 1,150 bytes
   smaller than with the copy. Check the built bundle for a name from the part you
   did not want rather than assuming either way.
3. **Two of front-ship's reusable expressions filter the log by the lane's own
   prefix, in a regex with escaped brackets** (`/^\[refract-fs\]/`). A sed that
   replaces `[refract-fs]` does not match `\[refract-fs\]`, and the run then
   reports `lineCount 0`, `sig null` and a `mismatch` listing every row, which
   reads exactly like a page that logged nothing and drew nothing right. Grep the
   copied expression for the old tag before trusting its first output.
4. **`clickSel` with `nth: 0` on a carousel's controls clicks the off-screen
   buffer slide.** The strip keeps a card to the left of the viewport at x = -16
   or -313, so index 0 is never the first card a reader can see. Use index 1 and
   up, and read the coordinate the probe prints back.
5. **The live-off test cannot use a pinned seed.** Rounds 2 to 5 could not exercise
   this at all because their seeds pinned the key on `Storage.prototype`, which
   refuses the write the test IS. A plain `setItem` at boot plus a hook the action
   script calls is the shape; `pre-f2-off.js` and `pre-f2-write.js` here.

## What is left

- **The fit ladder**, the review's finding 3.3: 2 of 34 badged cards at 1440 are
  still 5.69px out because `drawPills` in `grid/src/plate.ts` steps the strip to
  0.85 where `css/16_playing_card.css` keeps `--pc-badge-scale` at 1. A text
  measurement parity pass in another lane's file.
- **The drawn caption's own offset**, the review's finding 3.4: p1763's country
  caption, on a card with nothing in its strip, is 4.63px above the theme's.
  `COUNTRY_BOTTOM_GAP` in `grid/src/plate.ts`, and grid-ship's own N6 note says
  moving it needs a ruling about which of the row and the ink the drawn caption
  should follow.
- **F11**, the 6.13px scene row, recorded and decided.
- **F12**, `prefers-reduced-transparency` on the canvas's baked translucency.

## What needs the overseer

Nothing for this lane's two items. Both fixes are inside `pages-front/` and the
one import they needed already existed.

## The dev plugins are gone

`C:\Users\ethork\.stash\plugins\refract-zzz-fship2-dev\` was removed when this
lane finished, and no CSS dev plugin was ever created. The theme's deploy
directory is untouched.
