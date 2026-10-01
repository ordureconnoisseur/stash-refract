# dock-router build log

Branch `dock-router` from `entity-pages` at `60a6e50`. Fix commit `3a0a37c`.

| Rig | |
|---|---|
| Probe | copy of `tools/measure/probe.js` on port 9237, plus two steps of this lane's own: `{"answer":"accept"\|"dismiss"}` queues the answer for the next native dialog (answered through CDP `Page.javascriptDialogOpening` / `Page.handleJavaScriptDialog`, default dismiss) and `{"dialogs":1}` records every dialog seen since the last read (type, message, answer); `{"key":"e"}` presses a real key. |
| Transport | substituting proxy (the create lanes' `subproxy.js`) on :9277 serving this worktree's whole manifest over the auth proxy :9998; a second on :9278 serving `git archive 60a6e50` for the before numbers. Nothing deployed, the deploy dir untouched. |
| Prescript | the shared `pre-all.js` copied unedited, then this lane's segment: seeds `refract.ownCreatePage` and `refract.ownPerformerPage` to "1", logs every `pushState`/`replaceState`/`popstate` into `window.__routeLog`, and a `__state()` read-out (URL, `history.length`, which page is mounted, the field values, the dock's and the navbar's active items). Two variants add `refract.webglSceneGrid=0` (theme scene cards, for the card chips) and `refract.ownStudioPage=0` (theme studio header, for the kin cells). |
| Writes | none. The guard swallowed only the known `configurePlugin` call; the server UI config holds no own/webgl preview keys after the runs. |

## The cause

Every in-app navigation refract.js starts went
`window.history.pushState(null, "", href)` plus a synthetic `popstate`: the
dock (`refractBuildMobileDock`), the More sheet tiles and its "Edit dock" link,
the navbar "+" (`refract-mobile-new`), the list sheet's New row, and the
performer card back's media strip. The categories overlay used
`location.assign` (a full page load), and the anchors Refract adds to cards
(performer circles, the people pill and its chips, the tag count and its
popup chips, the front-page stat pills), the entity header's kin cells and the
markers "See All" button had no handler at all (also full page loads).

React Router (v5, `history` v4) reads that synthetic popstate as a Back/Forward
it did not make. A `Prompt` still asks, but on Cancel the router tries to undo
the "pop" with `history.go(delta)`, and the entry pushed behind its back has
no key it knows, so there is nothing to go back to: the URL stays at the new
path over the old page. The dock's active pill follows the URL, so it moved
too. A second tap did nothing because the dock skips a tap whose path already
matches. Full page loads skip the Prompt entirely (Stash registers no
`beforeunload` for its edit forms), so an unsaved edit was dropped without a
question.

## The fix

`refractNavigate(href)` calls the router's own `history.push`, which asks the
Prompt before anything changes, exactly like Stash's `Link`/`LinkContainer`.
The history object comes from `PluginApi.libraries.ReactRouterDOM.useHistory()`
inside `RefractRouterHistoryGrab`, a component that renders nothing, added
beside the existing settings host on the patch points the theme already
claims (`MainNavBar.UtilityItems`, `MainNavBar.MenuItems`, `BooleanSetting`).
No new patch point, no DOM, no moved or re-parented React nodes. Until the
navbar has mounted once (or on a Stash that refuses the patch), it falls back
to the old pushState route, so nothing that navigated before stops
navigating. It returns whether the location moved, so the drawer's "Edit
dock" stops waiting for the settings section when the answer was Cancel.

`refractRouterLinkClick(e, a)` routes a plain left click on a Refract anchor
with an in-app path through `refractNavigate`; a modified or middle click, a
`target` other than `_self`, `//` and `/plugin/` paths keep the browser's
behaviour. It is called from `stopProp` (every card chip and pill), the kin
cells, "See All" and the tag popup portal.

Sites changed: list sheet New (`refractListSheetAction`), navbar +
(`refract-mobile-new`), dock tiles, drawer "Edit dock", drawer tiles, media
strip (`refractMediaNavClick`), categories overlay leaf tiles (formerly
`location.assign`), `stopProp`, kin cells, "See All", tag popup chips. Left as is: `history.back()` in the categories overlay (a real
Back, which the router handles), the Multiview tray (its only navigation opens
the player in a new tab; the rest proxy-click multiView's own buttons), the
dock/drawer action tiles (proxy-click the plugin's live navbar control, which
navigates however that control does), the plugin settings "moved" note (a
React `<a>` to `/settings?tab=interface#refract` whose scroll is driven by the
load-time hash), and the bundles' `location.assign` fallbacks (each bundle
uses `useHistory` first; the scene page's post-merge reload is a write path
with no Prompt).

## Evidence

Each row: one run, in order. "Cancel" = dock tap answered Cancel; "again" =
a second tap answered Cancel; "OK" = a third tap answered OK; then
`history.back()` and `history.forward()`. `hl` = `history.length`.

### 390 (mobile emulation), owned create page `/performers/new`, a by-hand draft named "Dock Router Probe", dock Scenes

| step | before (`60a6e50`) | after (`3a0a37c`) |
|---|---|---|
| Cancel | dialog asked; URL `/scenes`, create page still mounted, dock pill on Scenes, hl 3 to 4 | dialog asked; URL `/performers/new`, page and draft unchanged, pill on Performers, hl 3 |
| again | no dialog, nothing happens | dialog asked again, unchanged |
| OK | no dialog, nothing happens | URL `/scenes?...`, 26 scene cards, create page gone, pill on Scenes, hl 4 (one push) |
| Back | `/performers/new` (the stale page never left) | `/performers/new`, a fresh create page, pill on Performers |
| Forward | Prompt asks again for an entry it never left | `/scenes?...`, pill on Scenes |

Frames: `shots/before-create-390-1-cancel.png` (create page with the pill on
Scenes), `shots/after-create-390-1-cancel.png` (pill stays on Performers).

### 390, Stash's own performer edit form (owned performer page, `e` opens Stash's `PerformerEditPanel`), Ethnicity changed, dock Scenes

| step | before | after |
|---|---|---|
| Cancel | "Unsaved changes. Are you sure you want to leave?"; URL `/scenes`, edit form still mounted, pill on Scenes | same dialog; URL `/performers/705/scenes?sortby=date`, form and the change kept, pill on Performers, hl 3 |
| again | nothing | asked again, unchanged |
| OK | nothing | `/scenes?...`, form gone, hl 4 |
| Back / Forward | Back asks the Prompt for a page it never left | `/performers/705/...` then `/scenes?...`, pill follows both |

Frames: `shots/before-perf-390-1-cancel.png`, `shots/after-perf-390-1-cancel.png`.

### 390, More sheet tile (Images) on the dirty create page

Before: Cancel left URL `/images` over the create page and no dock item active;
second and third taps did nothing. After: asked on each tap, Cancel kept
`/performers/new` with the draft, OK went to `/images?sortby=path` in one push
(hl 3 to 4), Back and Forward both landed. Frames
`shots/before-more-create-390-1-cancel.png`, `shots/after-more-create-390-1-cancel.png`.

### 390, no unsaved changes

Performer page, dock Scenes: no dialog, one tap to `/scenes?...` (hl 3 to 4),
pill moved to Scenes; Back to `/performers/705/...` with the pill on
Performers; Forward back to Scenes with the pill on Scenes.

### 1440, Stash's own navbar link on the performer edit form (parity reference)

Before and after identical, and identical to the after rows above: asked,
Cancel kept URL and form (hl 3), again asked, OK one push to `/scenes?...`,
Back and Forward land. This is the behaviour the dock now matches. Frame
`shots/after-perf-navbar-1440-1-cancel.png`.

### 1440, desktop Refract paths (no Prompt on these pages)

| path | before | after |
|---|---|---|
| performer circle on a theme scene card (`/scenes`, theme grid) | full page load (the probe's page target navigated away) | router push to `/performers/820`, the page's JS state survived, Back to `/scenes?...` |
| kin cell on a studio header (`/studios/458`, theme page) | full page load | router push to `/studios/222`, Back to `/studios/458/childstudios` |
| categories overlay leaf tile | full page load (`location.assign`) | router push to `/tags/405`, Back to `/categories` |

That these went through the router and not the pushState fallback is in the
route log: a `push` with no `popstate` after it (the fallback writes both).

Console: the only error in every run is the known swallowed `configurePlugin`
Apollo error. `node --check refract.js` and `tools/lint/run.sh refract.js`
exit 0.

## Not measured / open

- The navbar "+" (`refract-mobile-new`) is converted but measures 0 x 0 at
  390 and `display: none` at 1440 on `/performers`, so no tap was possible;
  same code path as the dock.
- Card chips, kin cells and the categories tile were measured with no Prompt
  armed (they are not on pages with an edit form); their Prompt behaviour is
  the dock's, through the same `refractNavigate`.
- Light mode and the other widths were not run: the change has no CSS and no
  layout.
