# Ship gates, Refract 1.25.0, final candidate

## Verdict

| Gate | Result |
|---|---|
| 1. Candidate integrity | PASS (G1-1, the 36 personal-Gmail commits, is yours to rewrite at ship) |
| 2. PC smoke, read-only, Stash v0.32.0 | PASS |
| 3. Clean fixture, Stash v0.31.1 | PASS |
| 4. Forced fallback | PASS |
| 5. Upgrade from 1.24.3, light-mode user | PASS |

275 page loads in all. There was no error from Refract on any of them and no stash-box request on any of them: the guard's stash-box count is 0 on every route of every run, with the tagger on or off. Nothing was written to the PC Stash.

Findings, ranked:

| # | Finding | Rank |
|---|---|---|
| F1 | The tagger switch's help says "The scene tagger stays Stash's", but turning it on also hands /scenes in Tagger view to Refract's scene desk | Fix before ship (the copy, or drop the scene point) |
| F2 | The "Pages and lists Refract draws" drawer says "They are all on where your Stash supports them"; the tagger is now off by default | Not blocker; fix with F1 if the copy is touched |
| G1-1 | 36 commits in `origin/main..release-1.25.0` authored and committed as a personal Gmail address | Not a code finding; the rewrite you planned at ship |
| G3-1 | Short pages show a hard line where the page tint stops (390, about y 540) | Not blocker; already in 1.24.3, previous report G3-1 |
| N1 | On Stash 0.31.1 the tag and group bundles log a console warning ("TagPage / GroupPage not patchable on this Stash ...") on every route that loads them | Not blocker; informational |
| N2 | Stash 0.31.1's own performer, studio and tag tagger crashes ("Something went wrong") when no stash-box is configured | Not Refract; upstream |
| N3 | Third-party noise on the PC: userscript `findScene.performers`, `stashBatchSave` `fingerprintQueue` TypeError on /scenes Tagger view, stash-tv `ConfigurePlugin` | Not Refract |

These earlier findings are fixed, confirmed at runtime:
- G1-2 and G1-3: no em dash is left in any shipped file.
- G2-2: the tag page's Stash IDs wrap in full at 390, on both the owned and the theme page.
- G4-1: the theme performer page at 390 shows the whole name with its disambiguation.
- G4-2: the shut-door warning no longer ends in "undefined".

G2-1 went away with light mode.

Lane: ship-gates-1250-final. Candidate: branch `release-1.25.0` at `9420dee` (`refract.yml` version 1.25.0), which the overseer had already deployed to `~/.stash/plugins/refract`. CDP ports were 9251 (PC) and 9252 (fixture). Nothing was pushed or merged, and no shipped or shared file was edited.

## F1 and F2 in detail

**F1. The tagger switch says the scene tagger stays Stash's; it does not.**

The row is in Settings, Interface, "Pages and lists Refract draws", named "Tagger for performers, studios and tags" (`refract.js` around line 3436). Its help ends: "Saves go through Stash's own tagger mutations. The scene tagger stays Stash's. Off until you turn it on. Takes effect the next time a list opens in Tagger view."

The code does more than that. `pages-tagger/src/index.tsx` registers four points under this one switch (PerformerList, StudioList, TagList and SceneList), and the SceneList branch draws `SceneDesk`. I saw this at runtime on both Stashes with `refract.ownTagger=1` pinned. On /scenes in Tagger view:
- the PC shows Refract's "Match scenes to StashDB" desk, which displays the user's existing "298 fingerprints to send" queue;
- the fixture shows "Match scenes to Dummy (ship-gates)".

Nothing was clicked and no stash-box request was made. Shot: `shots/g3-fx-tagger-off-vs-pinned-on-1440.jpg`, bottom right.

Why I rank it fix-before-ship:
- The help text is the user's only statement of what the switch changes.
- It is wrong about the one surface that has a "Send fingerprints" control (`submitStashBoxFingerprints`, SceneDesk.tsx lines 59 and 622).
- The one new commit in this release is about exactly this switch.

Either fix is small: reword the help and label to include scenes, or leave SceneList out of `POINTS` for 1.25.0. Which one is a product decision, not mine.

**F2. Drawer summary.** The "Pages and lists Refract draws" summary (`refract.js` around line 3391) says "They are all on where your Stash supports them." That is no longer true with the tagger off by default. It is one sentence, in the same file as F1.

## Gate 1: candidate integrity

Result: PASS.

| Check | Result |
|---|---|
| Shipped file set | 53 files: `refract.js`, `refract.yml`, `README.md`, `LICENSE`, 18 `css/*`, 5 `img/*`, 4 `fonts/*`, and the JS and CSS of 11 bundles (grid, grid-entities, grid-scenes, pages, pages-create, pages-front, pages-group, pages-scene, pages-studio, pages-tag, pages-tagger) |
| Why 53 and not 54 or 55 | The previous candidate had 52. Removing light mode took out `css/14_light.css` (-1); the tagger bundle added `refract-tagger.js` and `refract-tagger.css` (+2) |
| Deploy dir vs `9420dee`, CR stripped | 53/53 md5 equal, nothing missing. The only extra files in the deploy dir are `DEPLOYED_FROM.txt` and Stash's `manifest`. Re-checked at the end of the run: unchanged |
| Rebuild from a clean `git archive 9420dee` | All 11 bundles: `npm ci` exit 0 (every bundle has a lockfile), `npm run build` exit 0, every rebuilt `dist` byte-identical to the committed one |
| `node --check` on refract.js and the 11 dist JS | clean |
| `tools/lint/run.sh` | exit 0 |
| Emoji (U+1F000 and up, VS16, flags) in shipped files | none |
| Em dash (U+2014) in shipped files | none (G1-2 and G1-3 are fixed) |
| En dash (U+2013) | 30, informational: README 5, refract.js 11, css 14 (date and number ranges) |
| `refract.yml` | version 1.25.0; 12 JS entries (refract.js and the 11 bundles) and 28 CSS entries; every path exists |
| Claude attribution in `origin/main..release-1.25.0` (866 commits) | none (no Co-Authored-By, Claude-Session or "Generated with") |
| Authors and committers | 826 `ethan@f4rt.org`, 36 a personal Gmail address, 4 the GitHub noreply address; the committer split is identical |

G1-1 is as expected. The 36 a personal Gmail address commits run from `9b8bd1e` (Grid phase 0) to `2024645` (review5-scene), the same set the previous run reported. `9420dee` itself is authored by `ethan@f4rt.org`. You said you will rewrite them at ship; until then, a push publishes the address.

## Method common to gates 2 to 5

There is no shared `pre-all.js` on this Linux PC. I searched the disk; the LEDGER's rig notes describe it, but the file is not there. So there was nothing shared to copy or edit, and I wrote my own rig in the lane scratch dir.

**`guard.js`** is injected before any page script and applies the brief's rule as written:
- Every GraphQL request that contains a mutation is answered with a stub and recorded.
- Every request whose body mentions `scrape`, `stashBox`, `StashBox`, `stash_box` or `submitStashBoxFingerprints` is answered with an error stub and recorded as a stash-box block, per route.
- Fetch, XHR and the graphql-ws socket are all covered.
- The walker repeats the same rule at the CDP Fetch layer as a backstop. It blocked 0 in every run, so nothing got past the page layer.

**One deviation from the brief's rule, so you can judge it.** A request whose root fields are all `configuration` or `listScrapers` is let through and counted as a "mention" instead of a block:
- Stash's boot `Configuration` query reads `stashBoxes`, which is the endpoint list in the local config. Blocking it stops Stash from booting.
- `listScrapers` lists local scraper definitions.
- Neither leaves the Stash.

There were 1 to 3 such mentions per load. Any other mention would have been a block; there were none.

**Seeds and pins** go through `Storage.prototype`, as the LEDGER's rig notes describe. A pinned key keeps its value through Refract's server pull, so a pinned flag never differs from what the sync would push. On the PC the guard blocks every mutation anyway.

**`walker.js`** drives headless Chromium 156 (`/usr/bin/chromium`) with its own profile under the scratch dir:
- full load per route; it waits until no loading indicator shows, then 3 to 7 s more;
- real pointer clicks;
- 1440x900 and 390x844 (mobile emulation).

Per route it records:
- page exceptions, console errors and warnings;
- blocked operations;
- external requests and any request to a stash-box host;
- horizontal overflow and body classes;
- the settings section and its rows, and the tagger's DOM;
- a screenshot.

**Auth proxy:** `tools/measure/authproxy.js` on :9998, started by me in the background and checked with a `version` query before each phase. The fixture was reached through `ssh -f -N -L 9997:localhost:9998 mini`.

## Gate 2: PC smoke (Stash v0.32.0, schema 86, read-only)

Result: PASS. 65 loads:
- the 50-route walk;
- 10 loads with the tagger pinned on;
- 1 media probe;
- 2 settings-row captures;
- a 2-load rig shakedown.

Routes, each at 1440 and 390:
- home, /scenes, scene 88438;
- /performers, and performer 705 with its scenes, galleries, images, groups and appearswith tabs;
- /studios, studio 19, /tags, tag 67, /groups, group 1;
- /galleries, /images, /scenes/markers, /performers/new, Settings Interface;
- Tagger view (`disp=3`) of /performers, /studios, /tags and /scenes.

**Owned surfaces, both widths.**
- Owned pages: front page (3 canvases), scene panel, performer page on all six performer routes, studio page, create page.
- New on 0.32: the owned tag page (tag 67) and the owned group page (group 1).
- Canvas grids on /scenes, /performers, /studios, /tags, /groups, /galleries and /images.
- Horizontal overflow 0 on every load. No error boundary text. No class containing "light" on body or html.

**Tag page at 390:** the two Stash IDs wrap in full (G2-2 fixed).

**Signed streams.**
- On 0.32 the owned scene panel's player source is Stash's signed stream URL: `/scene/88438/stream` with `cid`, `expires` and `signature` (values not copied here).
- Fetching that exact URL with a 1 KB range returned 206 `video/mp4`.
- The player shows no error. Headless does not start playback, so `readyState` stays 0.
- No request from any Refract surface on the PC failed.

**Settings section:**
- Mounted by the `SettingsInterfacePanel` patch (`data-refract-mount="interface-panel"`).
- Inside the Interface pane, the first section in it, exactly one instance, 22 owned rows.
- Three drawers: Card customiser open, Suggestion Box closed, Pages and lists open.
- No row past the right edge at 1440 (section 769 px) or 390 (325 px), and no fallback host.

**Tagger off by default (brief item 4):**
- (a) A fresh browser in Tagger view gets Stash's own `.tagger-container` on /performers, /studios, /tags and /scenes, at both widths.
- (c) The row "Tagger for performers, studios and tags" is unchecked, and its help ends "Off until you turn it on."
- (d) On 0.32 the Tag page and Group page rows are enabled and on, with their normal help and no "cannot hand over" text.
- Shots: `shots/settings-rows-032-vs-0311-1440.jpg` and `-390.jpg`, left side.

**(b) With `refract.ownTagger=1` pinned:** Refract's match desk ("Match performers to StashDB") mounts on /performers, /studios and /tags, and on /scenes as well (see F1). 10 loads, 0 stash-box requests, nothing clicked.

**Blocked operations:** only stash-tv's `ConfigurePlugin` (1 per load), which is another plugin's write. Stash-box blocks: 0 on all 65 loads.

**Third-party noise, not Refract (N3):**
- A userscript-library TypeError (`findScene.performers is not iterable`) on the scene page, the same line as in the previous run.
- A `stashBatchSave` TypeError (`fingerprintQueue` null) on /scenes in Tagger view with Stash's own tagger.
- External loads: `localforage` from jsDelivr (from stashBatchSave's yml) and Google cast scripts (from video.js).

PC frames are not committed, because they show the private library and this is the branch that ships. They are in the lane scratch dir with the JSON results.

## Gate 3: clean fixture (binge-fresh on the mini, Stash v0.31.1)

Result: PASS. 87 loads.

**Install:**
- The previous candidate in `config/plugins/refract` (dddb3c0) was moved aside to `~/binge-fresh/backup-refract-dddb3c0`.
- The 53 files of `git archive 9420dee` (the Gate 1 set) were unpacked in its place. CR-stripped md5s equal the PC deploy dir.
- `reloadPlugins` returned true and Stash reports Refract 1.25.0. Binge 0.12.1 was not touched.

**Library:** 16 scenes, 2 performers, 3 tags, 1 gallery, 1 group, 0 images, 0 markers, 0 studios, no stash-box. To walk a studio page I created "Shipgates Sparse Studio" (id 2) and destroyed it at the end.

**Walk (58 loads, both widths):** the Gate 2 route list with fixture ids (scene 14, performer 1 and its five tabs, studio 2, tag 2, group 1, gallery 1), plus the filter tab on /scenes, /performers and /tags, opened and closed with real clicks. The tagger runs are described separately below.

- **Owned pages:** front, scene, performer, studio and create. Tag 2 and group 1 are the theme's pages, because 0.31.1 has no patch point for them. Canvas grids on the lists. Overflow 0, no Refract error, no blocked operation at all.
- **Filter tab:** opens the sheet and closes it on all six routes.
- **Stream:** unsigned on 0.31.1; 206 `video/mp4` from the owned scene panel's source. The only 404s are Stash's sprite VTT for scenes that have no generated sprites.
- **Settings:** same mount as on the PC (interface-panel, in the pane, first, once, 22 rows, none past the edge, 769 and 325 px).
  - The tagger row is off, with its "Off until you turn it on." help.
  - The Tag page and Group page rows are disabled, inert, and carry "Your Stash cannot hand this page over yet" (brief item 4d on 0.31.1).
  - Shots: `shots/settings-rows-032-vs-0311-1440.jpg` and `-390.jpg`, right side.
- **N1:** `console.warn` "[refract-tag] TagPage not patchable on this Stash, so the theme's tag page is in use. The override point arrives upstream in ...", and its GroupPage twin, on the tag, group, groups and settings routes. This warning is intended on an older Stash; I list it so nobody mistakes it for a regression.

**Tagger on 0.31.1 (brief item 4), two configurations.**

1. As the fixture ships, with no stash-box.
   - Tagger off: Stash's own performer, studio and tag taggers crash with Stash's "Something went wrong" (`Cannot read properties of undefined (reading 'endpoint')`, stack in Stash's own chunks).
   - This is upstream (N2). `PerformerTagger.tsx` passes `selectedEndpointInput`, which is undefined when `stashBoxes` is empty, to a list whose `useMemo` reads `selectedEndpoint.endpoint`. The studio and tag taggers share the pattern.
   - When the switch is off, Refract's patch hands the render straight back to Stash. Stash's scene tagger draws normally.
   - Pinned on: the owned desk mounts on all four lists.
   - Each pinned load tried one `configureUISetting(key:"refract")` carrying `refract.ownTagger`. The fixture's server copy is null, so Refract seeds it. The guard blocked it, as expected.
2. With a dummy stash-box: `http://127.0.0.1:9/graphql`, named "Dummy (ship-gates)", added with `configureGeneral` and removed afterwards (`stashBoxes` is `[]` again).
   - Tagger off, (a): Stash's own `.tagger-container` on /performers, /studios, /tags and /scenes at both widths, with the header "Source stash-box: Dummy (ship-gates)".
   - Pinned on, (b): Refract's desk on all four ("Match performers to Dummy (ship-gates)", "Match scenes to Dummy (ship-gates)").
   - 16 loads, 0 stash-box requests, nothing clicked.
   - Stash's own scene tagger writes `ConfigureUISetting(key:"taggerConfig")` when it mounts on this fresh Stash (2 loads per run). The guard blocked it; the write is Stash's, not Refract's.
   - Shot: `shots/g3-fx-tagger-off-vs-pinned-on-1440.jpg`.

**G3-1 (already there before this release):** on short pages at 390 the page tint stops at a hard line: RGB 13 above and 18 below, at about y 540. The previous report measured 12 to 17 at y 547, and 1.24.3 shows the same. Shots: `shots/g3-fx-1440.jpg`, `shots/g3-fx-390.jpg`.

## Gate 4: forced fallback

Result: PASS. 76 loads.

**Switches off.** Ten keys were pinned to "0" through the server pull:
- `refract.own{Performer,Scene,Studio,Tag,Group,Front,Create}Page`;
- `refract.webgl{PerformerGrid,EntityGrids,SceneGrid}`.

`refract.ownTagger` was left unset, which means off (Gates 2 and 3 show that state).

**Routes,** both widths, PC and fixture, 32 loads each: home, /scenes, a scene, /performers, a performer and its scenes, /studios, a studio, /tags, a tag, /groups, a group, /galleries, /images, /performers/new, Settings.

**Results:**
- No `refract-owned-*` class and no canvas on any load. Home shows the theme's carousels; the lists show DOM cards; the scene panel and the performer, studio, tag and group pages are the theme's; /performers/new is Stash's "Create Performer" form. No error, overflow 0.
- Settings: all ten switches off. The tag and group rows are enabled on 0.32, and disabled with their reason on 0.31.1.
- G4-1 is fixed: the theme's performer page for performer 705 at 390 shows the whole name, with its disambiguation in brackets.
- Blocked: on the PC only `ConfigurePlugin`. On the fixture, each load tried one `configureUISetting(key:"refract")` with the ten "0"s (the server copy is null, so Refract seeds it from the local cache). The guard blocked it, as expected, as in the previous run. Stash-box blocks: 0.

**Create page, door shut.** `pre-shutdoor.js` drops every `PluginApi.patch.instead("ImageInput", ...)`, which simulates a Stash that stops offering that point. Run on the PC and the fixture, at 1440 and 390, in a kept profile:

1. /performers/new shows no owned host, just Stash's "Create Performer" form. After the grace period, `refract.ownCreatePage.unavailable` holds `{"stash":"v0.32.0",...}` on the PC and `{"stash":"v0.31.1",...}` on the fixture. This record is browser-local; no write reached either server.
2. The console warning reads "[refract-create] Stash v0.32.0 did not hand /performers/new over (no ImageInput on its create form); Stash's own form is left as it is", with no trailing "undefined" (G4-2 fixed).
3. In Settings, the "New performer page" row says the Stash did not hand the page over last time and that the switch comes back by itself. The switch is disabled, with the reason beside it.
4. In the same profile with the door open again: the owned create page mounts, the record is cleared (`null`), and the row is back to its normal help and enabled.

Shot: `shots/g4-fx-off-390.jpg` (fixture, everything off, 390).

## Gate 5: upgrade from 1.24.3, a user who had light mode on

Result: PASS. 47 loads, all on the fixture.

**Steps:**

1. **Installed 1.24.3 itself:** the 31 files of `git archive 5a14edb`, `refract.yml` 1.24.3, `reloadPlugins`. Stash reports Refract 1.24.3.
2. **Booted 1.24.3** in a fresh, kept browser profile seeded as a 1.24.3 user: `lightMode=1`, `lightToggleNavbar=1`, pink accent, Classic cards, Minimal flourish, scene title and duration hidden, help button, studio banner, filter chips, plugin sort, centre controls hidden, minimiser off.
   - Mutations were allowed for this step only; stash-box requests stayed blocked.
   - 1.24.3 wrote its own server copy on the first load: 13 keys, including `"refract.lightMode": "1"` and `"refract.lightToggleNavbar": "1"`.
   - 1.24.3 rendered light on all 10 loads (`refract-light`, `refract-show-light-nav`, html background rgb(250, 250, 250)), with the light switch in its settings.
3. **Reinstalled the 1.25.0 candidate:** 53/53 md5 equal to the PC deploy again, `reloadPlugins`. Stash reports 1.25.0.
4. **Booted 1.25.0 with the write guard on,** in two browsers:
   - (a) a new browser: empty localStorage, so everything comes from the server copy;
   - (b) the same browser, still carrying 1.24.3's localStorage.

   Home, /performers, /scenes, /tags and Settings, at both widths: 10 loads each.

**Results, identical for (a) and (b):**
- **Dark on every load:** html background rgb(17, 17, 17), no class containing "light" on body or html, no exception, no console error, no error text.
- **Body classes against 1.24.3 on the same route:** only `refract-light` and `refract-show-light-nav` are gone. 1.25.0 adds its own new classes, as in the previous run: `refract-owned-front` on home, `refract-list-kind-*`, `refract-pc-hide-score`, `refract-rating-system-stars`.
- **localStorage:** `refract.lightMode` and `refract.lightToggleNavbar` are purged; every other 1.24.3 value is there unchanged.
- **Settings rows intact:**
  - same mount as Gates 2 and 3, 22 rows;
  - no row mentions light, and none is past the edge at 390;
  - the accent swatch shows pink;
  - the only disabled rows are Tag page and Group page (0.31.1);
  - the tagger row is off.
- **One write attempt per load:** each load tried one `configureUISetting(key:"refract")` with 11 keys, which are the 13 of 1.24.3's copy minus exactly `lightMode` and `lightToggleNavbar`. That is the retired-key purge pushing a clean copy; the guard blocked it here.

**Further steps:**

5. **Allowed the write once:** same browser, mutations allowed, one home load. The server copy is now those 11 keys, with no light key.
6. **Checked it stays quiet:** the same browser and a new browser again, with the guard on (15 loads). No write attempted, dark, no error. The purge writes once and then stops.
7. **Reset** the fixture's `ui.refract` to `null`.

Shots:
- `shots/g5-1243-light-vs-1250-390.jpg`: 1.24.3 home, performers and settings in light, then 1.25.0 in the same browser, dark with the pink accent.
- `shots/g5-1243-light-vs-1250-1440.jpg`.

## Final state

**PC:**
- `configuration.ui` md5 before the run and after it: both `3fbec487c045b4f3e245b1761ca9bb74`. In every run, the only operation the guard blocked on the PC was stash-tv's `ConfigurePlugin`.
- Deploy dir untouched (53/53 equal to `9420dee`). No `*-dev` dir in `~/.stash/plugins`.
- My Chromium, my tunnel and my auth proxy are stopped; my browser profiles are deleted.

**Fixture** (`binge-fresh`, `stashapp/stash:v0.31.1` on the mini):
- **Container stopped**, as found. Start it with `~/.orbstack/bin/docker start binge-fresh`, and open the tunnel with `ssh -f -N -L 9997:localhost:9998 mini`.
- `config/plugins/refract` holds the 1.25.0 candidate, the 53 files of `9420dee`.
- Previous candidates are kept outside the plugins dir:
  - `~/binge-fresh/backup-refract-dddb3c0` (moved there by this run);
  - `~/binge-fresh/backup-refract-15d8d6d` (from the run before).
- `ui.refract` is `null` and `stashBoxes` is `[]`.
- The library is at baseline: 16 scenes, 2 performers, 0 studios, 3 tags, 1 gallery, 1 group.
- The archives I copied there are removed.

## Rig

Everything is in the lane scratch dir (the session scratchpad):
- `rig/`: `guard.js`, `walker.js`, `std-expr.js`, `pre-shutdoor.js`, `mkplan.py`, `summ.py`;
- `plans/`: the plans;
- `out/`: every result JSON and frame;
- `sheets/`: contact sheets;
- `g1/`: the Gate 1 work (file set, md5 lists, rebuild logs, scan script).
