# Owned-page lane template

Every page that Refract renders itself is built the same way. This file is
the shared brief; each lane's prompt names the page, the patch point, the
folder, the dev plugin, the probe port and the surface-specific facts. Read
this in full first, then `docs/briefs/owned-pages/PERFORMER_ROUTE_MAP.md`
(the map for the first owned page) and `docs/briefs/owned-pages/BUILD_LOG.md`
(what the first build measured and decided), then `pages/` (the reference
implementation: vite.config, the React shims that read `window.PluginApi`,
the readiness poll, the override registration, the setting read, the
edit-mode delegation through `next`).

## The mechanism

Stash wraps its page components in `PatchComponent("<Name>", ...)` from
v0.28.1. `PluginApi.patch.instead("<Name>", fn)` replaces the component:
`fn(props, next)` receives the props Stash computed and a `next` that renders
Stash's own component. Refract wraps registration in `refractPatchInstead`
(refract.js) so an older server or a claimed patch point degrades to the
theme's patched page. Patch points verified against the RELEASED tag v0.31.1 (always check the
tag, not the development checkout: `git show v0.31.1:<path>`): PerformerPage
(from v0.28.1), ScenePage, ScenePage.Tabs, ScenePage.TabContent, FrontPage,
SceneList, SceneCardGrid, PerformerList, PerformerCardGrid, StudioList,
StudioCardGrid, TagList, TagCardGrid, GroupList, GroupCardGrid, GalleryList,
GalleryCardGrid, ImageList, ImageCardGrid, SceneMarkerList, ScenePlayer,
Pagination, every card and its parts, the settings panels. NOT in any
release: StudioPage, TagPage, GroupPage (development commit 3050d900,
2026-06-04, #6967); pages on those points build against a development Stash
and ship dark behind their switch until Stash releases them.

Tab panels: the `*Panel` components are mostly NOT in `PluginApi.components`.
The `Filtered*List` components they wrap are registered, and
`PluginApi.loadableComponents` modules export the panels as defaults, so
compose from those two doors and write down which you used.

## The rules that do not bend

1. One React instance: never bundle React. `react` and `react-dom` resolve
   to `window.PluginApi.React` and `window.PluginApi.ReactDOM` through the
   shims in `pages/`; copy them. The bundle waits for `PluginApi` before it
   registers (readiness poll, then the component registry poll: the registry
   fills as Stash's lazy chunks load, so a capability check must retry for a
   few seconds rather than answer "no" once).
2. Your override function calls no hooks and returns ONE component type.
   Never call `next()` inline (its hooks would run in your fiber and the
   first mode flip throws "rendered more hooks"); render
   `React.createElement(next, props)` as a child when you delegate.
3. Stash's own components compose into your layout from
   `PluginApi.components` (tab panels, cards, selects, the rating control,
   the player). You do not reimplement edit forms, scrape dialogs, merge
   modals, the player or the tagger; you delegate to `next` for edit mode the
   way the performer page does (an effect fires the same keystroke Stash
   listens for after Stash's page has mounted), and you document the
   three-valued mode if the page has one.
4. Data comes from the props Stash passes plus at most one guarded GraphQL
   query for what the props lack, with a defined empty state. Never read the
   DOM of Stash's page.
5. Behind a setting `refract.own<Page>` (server UI config through
   `configureUISetting`, mirrored to localStorage the way refract.js reads
   every preference; copy `OWN_PERFORMER_PAGE_KEY`), default ON (unset means
   on, "0" means off; the author's ruling at polish-final), with a row in
   the "Pages and lists Refract draws" settings section, and in
   `REFRACT_SYNC_KEYS`. Off, older than
   0.28, claimed patch point, or the registry never filling means the theme's
   page.
6. The theme must step out of the way while your page is mounted: your
   component sets a body class `refract-owned-<page>` and the theme's
   injectors for that page early-return on it (see how `initPerformerHeader`
   and friends check `body.refract-owned-performer`). Grep every refract.js
   function that touches your page's DOM and gate each one.
7. Design authority is `DESIGN_SYSTEM.md`. The owned page looks like the
   theme's 1.24 page for that surface, which was built to that document, at
   1440, 968, 807, 600 and 390, dark and light (section 5 body-class
   contract), reduced motion respected, contrast sampled from rendered pixels.
8. Nothing Stash shows on that page may disappear. Compare your element
   inventory against Stash's stock page AND the theme's page
   (`docs/briefs/regressions/HIDDEN_INVENTORY.md` lists what the theme hides
   and why); anything you drop needs a switch defaulting to shown.

## Isolation (six lanes run at once)

- Your own worktree from `entity-pages` (currently d706b3f); never
  `git checkout` or `git switch` elsewhere; never touch `main`.
- Your own bundle folder named in your prompt (for example `pages-scene/`),
  with its own Vite build, its own `dist/` committed, `node_modules`
  gitignored, lockfile committed. Do not edit `pages/` or `grid/`; import from
  them read-only if you need shared code, or copy.
- Your own dev plugin folder `C:\Users\ethork\.stash\plugins\refract-<lane>-dev\`
  with a manifest listing only your bundle. Never touch
  `C:\Users\ethork\.stash\plugins\refract\` (the theme's deploy dir belongs to
  the overseer) or another lane's dev folder. At release the overseer moves
  your dist into the theme's manifest.
- **When the theme already ships your bundle** (every bundle from 1.25.0
  on), one dev plugin is not enough: two copies of your component are
  loaded. `patch.instead` is first-registered-wins and Stash loads plugins
  in descending id order, so your JS dev plugin needs an id that sorts
  AFTER `refract` (loads first, wins the override) and your CSS dev plugin
  needs an id that sorts BEFORE it (loads last, wins ties). Two ids, two
  manifests. Even then a hand-over delegates to the theme's older copy of
  you and looks exactly like a hand-over that did not happen: drop the
  later registrations of your patch point from a prescript and have the
  run report how many it dropped. When you rename a bundle's diagnostic
  globals to tell your copy from the theme's, rename them WITHOUT a word
  boundary in the pattern, or a global the theme's copy also writes (the
  home page's gates read-out was one) is overwritten and you read the
  stood-down copy's numbers. And the CSS dev plugin can only win a
  tie; it cannot show a REMOVED declaration going away, so a fix that
  deletes a rule must be measured with the theme's copy of that rule
  neutralised (or after the overseer deploys): strip the property from the
  theme's own rule in `document.styleSheets`, never add a competing rule.
  The CSS dev plugin must ship the WHOLE tail of the theme's stylesheet
  list from your sheet onward (a lone `07_scene_details.css` also beats
  `12_mobile.css` and the panel measures 0 x 0 at 390), and its id must
  sort before every other lane's CSS dev plugin or theirs loads last and
  puts the theme's value back. But when YOUR sheet is the only one you
  change and other lanes are live, a lone CSS dev plugin carrying only
  your sheet is right: shipping the whole tail would put stale copies of
  the other lanes' sheets last in the cascade. Remove both dev plugins
  when you finish. The performer-fixes and scene-fixes build logs have
  the recipe. A newly created dev plugin folder is invisible until
  `mutation { reloadPlugins }` runs; a first run that reads as a stand-down
  is usually that. The manifest inside a dev plugin folder is named after
  the plugin ID it declares, not the folder: a `refract.yml` inside
  `refract-zz-mylane-dev/` declares a second plugin called `refract`,
  collides with the theme and is dropped silently. And with several lanes
  in one bundle, "keep the first registration" is a guess about ids: keep
  the registration whose `patch.instead` call stack names YOUR dev plugin,
  and have the run print the source of every registration it dropped.
  Importing a module from another bundle (grid/src/tilt.ts, hosts.ts)
  needs a `pixi.js` alias in your Vite config to YOUR bundle's own copy;
  two Pixi copies make every `instanceof` false and the module fails
  silently while its readout looks right.
- The shared probe already has every step the lanes kept rewriting; copy
  the current file and use them instead of a private copy:
  `PROBE_RESIZE="390x844,1600x1000"` (resize through each size with a
  settle; any width under 600 is emulated as a MOBILE device, overlay
  scrollbars and a coarse pointer, unless `PROBE_NO_MOBILE=1`, which is what
  a narrow DESKTOP window needs; the scene-sweep lane found every earlier
  narrow-window number was read under mobile emulation), `PROBE_HOVER="x,y;x2,y2"` (real pointer moves, the only thing
  that sets `:hover`), `PROBE_MEDIA="prefers-reduced-motion:reduce"` (media
  feature emulation), `PROBE_KEYS="r,3"` (real key presses),
  `PROBE_KEYBOARD=1` (one Tab), `PROBE_DRAG="x,y,dx,dy[,steps]"` (a real
  pointer press, move and release), `PROBE_AX_SEL="<selector>"` (accessible
  names from Chrome's accessibility tree), `PROBE_CLICKS="x,y;x2,y2"` (real
  press and release at each point in turn, for a dialog whose button only
  exists after the first click), `PROBE_ACTIONS=<file.json>` (a scripted
  list of real input steps: move, click, clickSel, resize, scroll, shot with
  a clip, eval, mark; the spec is the comment above it in probe.js). Named
  keys Space and Enter carry their text so a focused control activates.
  `tools/` is a junction that does not follow a worktree: link it (or run
  the lint from the main tree's path) before your first commit, or the gate
  fails in a fresh tree. The probe deletes its own Chrome profile on exit
  and sweeps dead ones on start (4,788 leftovers once filled the system
  drive); if you stop a lane's background probe task, the Chrome it
  launched survives and the next run hangs on your port, so kill it by
  its `--remote-debugging-port=<yours>` command line; and a hung probe of
  YOUR OWN makes the next run attach to its browser, so two action scripts
  interleave in one document while the stamp, mode and route all agree
  (one plausible run carried a foreign tab click): before each run, check
  nothing of yours is still listening on your port. End every prescript
  with `;`,
  because two prescripts are concatenated and `})()` followed by `(` is a
  call. The write guard records swallowed bodies in `window.__swallowedOps`.
- Your own probe port named in your prompt: copy `tools/measure/probe.js`
  and `stamped.sh` into a scratch dir of yours, change 9223 to your port in
  both, and run only through your copy. `PROBE_LANE=<lane>`. Kill only PIDs
  your own run spawned.
- The auth proxy on :9998 -> :9999 must be up (curl it; if down start
  `tools/measure/authproxy.js` in the BACKGROUND with STASH_KEY from
  `C:\Users\ethork\.claude\projects\C--Users-ethork\memory\reference_stash_api_keys.md`).
- Every probe carries the write guard
  `C:\Users\ethork\AppData\Local\Temp\claude\C--Users-ethork\968345e0-69a4-4b11-a193-918738370372\scratchpad\pre-guard.js`
  (it swallows settings syncs and entity mutations over fetch AND XHR; copy
  it into your scratch). Seed your setting flag explicitly in a prescript
  for every run (`localStorage.setItem("refract.own<Page>", "1")` or `"0"`);
  never rely on a "default" run, because probe browser profiles persist per
  pid and carry values between runs. Verify after every run that the server
  UI config holds neither your key nor anyone else's preview keys
  (`{ configuration { ui } }`, the `refract` object); if you find one, say so
  and remove it.
- Do not write to the database except through the guard. No real
  performerUpdate, sceneUpdate, tag or studio mutations. Real entities are
  read only.

## Measure (the gate)

Against the theme's page for the same entity, setting off versus on, at the
five widths and both modes: geometry of every major region within 2px,
contrast from pixels at or above 4.5:1 on every text element, zero console
errors, no horizontal overflow, React tree intact, the observer handler time
and the style-recalc-x30 probe (see the performer build log for both), long
tasks, node count. Record before and after side by side. Then the sparse
case: the same page on an entity with no image, no rating, no relations.

## Before each commit

`node --check refract.js`, `bash tools/lint/run.sh refract.js` exit 0,
`tsc --noEmit` clean in your folder, the Vite build clean, dist committed
with its source. Small commits, plain words, NO Claude attribution of any
kind, no em dashes, no emojis, sentence case in UI copy. Keep
`docs/briefs/<lane>/BUILD_LOG.md` with the commit per phase, the numbers,
screenshots under `docs/briefs/<lane>/shots/`, the decisions, and anything
this template got wrong for your page.

## Final message

Per phase what shipped with hashes; the side-by-side measurements; the
edit-mode decision; the element inventory diff against Stash's page and the
theme's page; what is left; what needs the overseer (a shared-code change, a
ruling); no em dashes, no emojis.
