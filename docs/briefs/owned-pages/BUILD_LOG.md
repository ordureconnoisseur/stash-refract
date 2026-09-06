# Owned pages: build log

The lane that stops patching Stash's DOM on the performer page and renders
it instead. One page at a time; nothing else migrates until this one is
better than what it replaces, measured.

Worktree `Projects\stash-refract-pages`, branch `owned-pages`, off
`entity-pages` at 51fee29 (v1.24.2).

Map: `PERFORMER_ROUTE_MAP.md` beside this file.

## Environment as measured, 2026-09-06

| Fact | Value | How |
|---|---|---|
| Stash | v0.31.1 / 4de2351e | `{ version { version hash } }` on :9998 |
| Version floor for `patch.instead("PerformerPage")` | **v0.28.1** | `git show v0.28.1:...Performer.tsx` has `PatchComponent` at line 204; v0.27.2 has no `PatchComponent` import in that file at all |
| Theme build measured against | deploy dir fingerprint `c27513582d62`, `DEPLOYED_FROM.txt` tail `429fc2c regressions-1.24` | `stamped.sh` prints the fingerprint before every run |
| Probe port | 9225 (9223 belongs to another lane) | private copy of `probe.js` + `stamped.sh` in this session's scratchpad |
| Dev plugin | `C:\Users\ethork\.stash\plugins\refract-pages-dev\` | `pages/deploy-dev.sh`, then `mutation { reloadPlugins }` |

The theme's own deploy directory is never written from this lane.

---

## Phase 0: the override mounts

**What shipped.** `pages/`, a Vite + React + TypeScript subfolder with its
own build, emitting one IIFE `pages/dist/refract-pages.js` and one
`pages/dist/refract-pages.css`, both committed. `react` and `react-dom`
resolve at build time to shims that read `window.PluginApi.React` and
`.ReactDOM`, so the bundle runs on Stash's single React instance and its
hooks work inside Stash's tree. The rest of the repo keeps its no-build
law: `refract.js` is untouched by the build and stays ES5.

`src/index.ts` registers `patch.instead("PerformerPage", ...)`, pops the
appended original off the arguments, and renders `PerformerRoute` with
`{ performer, tabKey, next }`. Every path that is not ours renders `next`,
including the disabled one, so a plugin that registers after us still runs.

`PerformerRoute` gates on three things before it takes the page: the
`refract.ownPerformerPage` flag (read from localStorage on every render, so
the switch works on the next navigation with no reload), a capability check
that every Stash component the page composes is in `PluginApi.components`,
and its own error boundary, which on a throw hands the route back to
Stash's page and drops the body class.

`refract.js` gained the switch, the sync key and the stand-down:

- `OWN_PERFORMER_PAGE_KEY = "refract.ownPerformerPage"`, in
  `REFRACT_SYNC_KEYS` so it mirrors to `configuration.ui.refract` like
  every other preference.
- "Owned performer page (preview)" in Settings > Interface > Refract,
  wired exactly like the switches around it. Default off.
- `refractOwnsPerformerPage()` reads `body.refract-owned-performer`, and
  `initPerformerHeader`, `initPerformerEdit` and
  `applyPerformerBackControl` early-return on it. They were already inert
  (the owned page renders no `.detail-header`), so this is a cost and
  clarity change rather than a correctness one, and it is what makes the
  edit hand-over work: the class drops, the restyle resumes on the next
  observer tick.

**The edit-mode decision.** Stash keeps edit. `isEditing` is `useState`
inside Stash's own page component, so the override cannot observe it from
props and cannot be told about it. Of the three options the map weighed,
this lane takes the third: our component renders
`React.createElement(next, props)` as a CHILD element, never by calling
`next` inline (calling it would interleave its hooks with ours in one
fiber, and the hook order would then change with our mode), and an effect
fires `Mousetrap.trigger("e")` once the mode flips. React runs child
effects before parent effects, so by the time our effect runs Stash's page
has mounted and re-bound `e` over ours; our own `e` binding is unbound in
the same commit's cleanup pass, which runs before any new effect. Leaving
edit (Save or Cancel) leaves Stash's page in view mode until the next
navigation. That is the accepted cost, and it is visible only to someone
who edits and then stays on the page.

**Measured, 1600x1000, dark, performer 265 (Ai Uehara).**

Flag on:

| | |
|---|---|
| `refract.ownPerformerPage` | `1` |
| `body.refract-owned-performer` | true |
| our marker rendered | true, box x 12, y 104.8, w 1576, h 63.5 |
| `#performer-page` class | `refract-pr refract-pr-scaffold` |
| Stash's `.detail-header` | absent |
| `PluginApi.components` entries | 112 |
| every required component present | yes: PerformerPage, PerformerCard, RatingSystem, CustomFields, TagLink, TabTitleCounter, ExternalLinkButtons, LightboxLink, and all five Performer\*Panel names |
| console errors / uncaught | 0 / 0 |

Flag off (forced to `0` in the prescript, before any plugin script runs):

| | |
|---|---|
| `body.refract-owned-performer` | false |
| our marker | absent |
| `.refract-ph` (the theme's band) | present |
| `.refract-ph-card` (the theme's page card) | present |
| `.detail-header` | present |
| console errors / uncaught | 0 / 0 |

Edit hand-over (click Edit on the owned page):

| | |
|---|---|
| `.detail-header.edit` appears | yes |
| inputs inside it | 30 |
| Refract's own edit restyle applied | yes (`.refract-pe-hide-male` on the form) |
| `body.refract-owned-performer` after | false |
| our marker after | absent |
| console errors / uncaught | 0 / 0 |

**What the map got wrong so far.** Nothing yet, with one amendment: the map
proposed building the page card as JSX with the same class anatomy
(`.refract-ph-card` and friends). This lane instead renders Stash's own
`PerformerCard` from `PluginApi.components`, on the user's direction, so
the header card IS the grid card and the customiser, the tier system and
every card rule in the theme govern it unchanged. The consequence to record
now, before it surprises anyone later: `PerformerCard` wraps itself in a
`GridCard` whose whole surface links to `/performers/:id`, so on the
performer page the card is a self-link, and Stash's click-to-lightbox on
the header portrait is not what that click does any more. Reachability
(P6) is answered separately in phase 1.

Commit: see below.
