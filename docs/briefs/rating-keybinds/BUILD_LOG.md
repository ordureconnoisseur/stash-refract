# rating-keybinds: the owned pages' keyboard shortcuts

Lane branch `rating-keybinds`, worktree `Projects\stash-refract-keybinds`,
from `entity-pages` at c5f86c1.

The lane started as one job, the rating keys, and grew a second when the
performer-page review found that `e` and `f` were dead too. Both are the
same defect with the same fix, so they are one module.

## 1. What Stash does

### The rating keys

`useRatingKeybinds`, `ui/v2.5/src/hooks/keybinds.ts`, read at the RELEASED
tag with `git show v0.31.1:ui/v2.5/src/hooks/keybinds.ts`. Sixty lines, not
exported through `PluginApi`, which is why an owned page has to rebuild it.

`r` arms a one-second window and nothing else. The window's contents depend
on `configuration.ui.ratingSystemOptions.type`, defaulting to stars
(`defaultRatingSystemOptions` in `src/utils/rating.ts`: type `stars`,
starPrecision `full`). Star PRECISION is not consulted: the keys are whole
stars whether the control draws halves, quarters or tenths.

| System | Key after `r` | rating100 sent | Meaning |
|---|---|---|---|
| stars | `0` | `NaN` -> `null` on the wire | clear |
| stars | `1` | 20 | 1 star |
| stars | `2` | 40 | 2 stars |
| stars | `3` | 60 | 3 stars |
| stars | `4` | 80 | 4 stars |
| stars | `5` | 100 | 5 stars |
| decimal | `` ` `` | `NaN` -> `null` | clear |
| decimal | two digits `ab` | `parseInt(ab)` | a.b out of 10 |
| decimal | `0` `0` | 100 | 10 out of 10, the one special case |
| decimal | one digit then silence | nothing | the digit is held, the window closes on it |

Mechanics that are easy to get wrong and are reproduced exactly:

- The window is a plain `setTimeout(..., 1000)` that unbinds the digits.
  It is NOT reset by use and NOT cancelled by a second `r`: two presses of
  `r` inside a second arm two timers, and the first one to expire strips
  the digits from under the second. Kept, because it is what stops the
  digits from swallowing the scene player's own number keys.
- `r` blurs `document.activeElement` before arming, for the same reason.
- The clear value is `NaN`, which JSON cannot represent, so it reaches the
  server as `rating100: null`. Sending `null` would be identical on the
  wire; `NaN` is kept so this file stays diffable against Stash's.
- Stash's effect has NO dependency array.

Five entities call it, always with `isVisible` hard-coded `true`:
Performer, Scene, Studio, Group, Gallery, Image. **Tag does not, and
cannot: `Tag` has no rating field at all** (`graphql/schema/types/tag.graphql`
at v0.31.1 has no `rating100` on the type or on `TagUpdateInput`). The
owned tag page therefore ships with no rating keys, and that is parity, not
a gap.

Each page's `setRating` is one mutation with one field:

| Page | mutation | input |
|---|---|---|
| performer | `performerUpdate` | `{ id, rating100 }` |
| scene | `sceneUpdate` | `{ id, rating100 }` |
| studio | `studioUpdate` | `{ id, rating100 }` |
| group | `groupUpdate` | `{ id, rating100 }` |

### The page keys

Every page-level hotkey effect in Stash also has no dependency array.
Read at v0.31.1:

| Page | Stash binds | Owned page binds | Difference |
|---|---|---|---|
| Performer | `e` `f` `,` + `c` `g` `m` | `e` `f` `c` `g` `m` | `,` omitted: no collapsed state on the band (settled, c5f86c1) |
| Scene | `a` `q` `e` `k` `i` `h` `o` `p n` `p p` `p r` `,` `d d` `c c` `c d` | all fourteen | none. `.` belongs to SceneLoader, above the panel |
| Studio | `e` `d d` `,` `f` + `c` `g` `m` | `e` `f` `c` `g` `m` | `d d` omitted (Delete is a button here); `,` omitted |
| Group | `e` `d d` `,` | `e` `d d` | `,` omitted |
| Tag | `e` `d d` `,` `f` | `e` `d d` `f` | `,` omitted |

`e` was added to the owned studio page and `f` to the owned tag page in
this lane. Both were in Stash and in neither owned page.

## 2. The defect the review found, measured

Real CDP key events, and every `Mousetrap.bind`/`.unbind` traced with a
timestamp and a stack, on **Stash's own performer page** (owned flag off,
v0.31.1 UI):

```
219ms bind f   PagedList
220ms bind e   SceneList
220ms bind d d SceneList
232ms bind f   PagedList        (the list re-rendering)
232ms bind e   SceneList
...
```

The page binds `e` and `f` at about 200ms; the scene list inside its first
tab binds over them at 219 to 232ms. Mousetrap keeps ONE callback per
combination (`_bindSingle` removes an existing match before pushing), so
from that moment the page's `e` is the list's "edit selected". A real `e`
on Stash's own performer page opens no edit form: measured, `editForm:
false`, body class unchanged, 2.5 seconds after the keypress.

So this is not a Refract regression. It is Stash's own defect, and the
owned pages inherited it by reproducing Stash's mechanism faithfully.

`Mousetrap.trigger("e")` "passes" throughout, because it calls whatever is
bound right now and returns without error. That is why the owned pages'
own hand-over to edit (which uses `trigger`) always worked while the key
never did, and it is why only dispatched key events count here.

Stash's remedy, an effect with no dependency array, does not reach this
case: the list binds from ITS OWN render, which does not re-render the page
above it, so the page never gets the key back.

## 3. What was built

`keybinds.ts`, **copied into each of the five bundles** rather than shared
from a `pages-shared/` folder. Byte-identical in all five, md5
`ca1e6ab350bd8ee9e8f8623c967e9563`. The reasons:

1. The repo already works this way. `shim/react.ts`, `shim/react-dom.ts`,
   `ErrorBoundary.tsx`, `plugin-api.ts` and `stash-service.ts` are copies
   in every bundle today, and they have deliberately diverged (log prefix,
   entity-named mutation hooks). A `pages-shared/` would be the first
   cross-bundle path in the tree.
2. Lane isolation. Five separate Vite builds with five committed dists and
   five lockfiles, each owned by a different lane; a shared folder is a
   file no lane owns that every lane's build depends on, which the owned
   pages template explicitly steers away from ("Do not edit `pages/` or
   `grid/`; import from them read-only if you need shared code, or copy").
3. The module's two dependencies, `mousetrap()` from `plugin-api` and
   `useRatingSystemOptions()` from `stash-service`, are per-bundle modules.
   A shared file would have to take them as arguments, which puts the
   wiring back in each bundle and buys nothing.

Drift is cheap to catch: `md5sum pages/src/keybinds.ts pages-*/src/keybinds.ts`
must print one hash five times.

Its two hooks:

- `useRatingKeybinds(setRating, active?)`. Stash's behaviour above, exactly.
  Called inside each page's `QualityGroup`, the component that already owns
  the rating control and its `setRating`, so the key and the click go
  through ONE path: the same `onSetRating` the composed `RatingSystem`
  fires, which is the same Apollo mutation hook, which carries the same
  cache eviction. No second code path, no raw GraphQL.
- `usePageKeybinds(binds, active?)`. Every page key above.

Both CLAIM their keys rather than merely binding them. While an owned page
is mounted the module wraps Stash's `Mousetrap.bind` and `.unbind`, and a
foreign bind or unbind of a claimed combination is immediately followed by
rebinding ours, on the same call stack, so there is no window in which the
key belongs to someone else. The wrapper is installed on the first claim,
removed on the last release, and only removed if it is still the outermost
wrapper.

A 400ms re-assert interval was tried first and is not enough. The window it
leaves is not theoretical: `e` pressed shortly after switching to the scene
page's History tab hit the list's handler, because the panel bound the key
between two ticks. That run is in the numbers below as the reason the
mechanism changed.

Also added, one per bundle: `useRatingSystemOptions()` in `stash-service.ts`,
reading `configuration.ui.ratingSystemOptions` through Stash's own
`useConfiguration` hook so it shares the Apollo cache, defaulting to stars
when the object is absent, exactly as Stash's `RatingSystem` component does.

### Two deliberate divergences from Stash

1. **The page wins its keys back from the lists.** Stated above. The cost
   is that a tab list's own "edit selected" `e` is dead on an owned page.
   That is the right way round for a detail page: `e` there means edit this
   performer.
2. **No key fires while a modal is open.** Stash leaves `e`, `d d` and the
   rating sequence live under a Bootstrap modal (only the lightbox pauses
   Mousetrap globally). The owned pages open delete, merge and generate
   dialogs over themselves, and a rating written from behind a confirm
   dialog is a surprise. Measured below: the control fires, ours does not.

Focus in an input, textarea or contenteditable needed nothing: the module
binds through Stash's own Mousetrap instance
(`PluginApi.libraries.Mousetrap`), never a second copy, so Mousetrap's
stopCallback and the lightbox's `pause()` apply to ours already.

Unbinding is by unmount. Every owned page hands the whole view back to
Stash for edit (`mode !== "view"` renders `next`), so the components
holding these hooks unmount before Stash's page mounts and binds its own.
React flushes unmount cleanups before new mount effects, so the page is
never left with nothing bound and never with ours over Stash's.

## 4. The rig

| Fact | Value |
|---|---|
| Probe port | 9246, this lane's own copy of `probe.js` and `stamped.sh` |
| `PROBE_LANE` | `rating-keybinds` |
| Write guard | this lane's copy, regex extended BY OPERATION NAME with `studioUpdate`, `tagUpdate`, `groupUpdate`, `bulkSceneUpdate` |
| Key events | `Input.dispatchKeyEvent`, `keyDown` carrying `text` (which is what makes Chrome synthesise the keypress Mousetrap matches) then `keyUp`. Never `Mousetrap.trigger` |
| Rating system | the server's own for stars; for decimal a prescript rewrites `configuration.ui.ratingSystemOptions` in the GraphQL RESPONSE, so Apollo caches decimal and nothing is written anywhere |
| Fixture | this lane's own Stash on **:9996**, develop UI (`stash-fork/ui/v2.5/build`), its own config, database, blobs and plugin directory under this session's scratchpad at `scratchpad/kb/fixture` |
| Dev plugin | `zz-refract-kb-dev`, in that fixture's plugin directory only |

Nothing was written to the user's Stash and no dev plugin was installed in
`C:\Users\ethork\.stash\plugins\`. Every mutation in the numbers below was
swallowed by the guard.

Three things this rig got wrong first, recorded because each one produced a
confident wrong answer:

- **The 1000ms window fights itself across test phases.** Phases 1.3
  seconds apart, not 0.7, or the previous phase's disarm timer strips the
  digits and a working page reads as a broken one. Cost: one whole matrix.
- **A prescript with a syntax error loads as nothing** and the run then
  measures a page with no guard, no recorder and no tracer, reporting
  cleanly. `run.sh` now `node --check`s the prescript before every run.
- **`FLAGS="${4:-{...}}"` in bash.** An unescaped `}` inside the default
  closes the expansion early, so an explicitly passed flag map came out
  with a stray brace, failed `JSON.parse` in the prescript, pinned nothing,
  and the control runs silently measured the OWNED page. The runner now
  validates the map as JSON before it starts Chrome.

Two fixtures belonging to finished lanes (:9994 tag, :9995 group) were used
early and are no longer: another session restored their manifests and
disabled this lane's plugin under it mid-run at 22:55. This lane withdrew
and built its own. Their plugin directories and `refract.yml` are back as
they were; an inert `zz-refract-kb-dev` entry remains in each fixture's
`config.yml` disabled list, left alone because their servers are running.

## 5. Measured: rating keys

All on :9996. Each phase reports the mutations that fired inside it and
nothing else. "expired" is `r`, 1.4s of nothing, then a digit.

### Owned pages, stars (the server's own setting)

| Phase | performer | scene | studio | group | tag |
|---|---|---|---|---|---|
| `r` `1` | `PerformerUpdate {id, rating100:20}` | `SceneUpdate 20` | `StudioUpdate 20` | `GroupUpdate 20` | nothing |
| `r` `0` | `rating100: null` | `null` | `null` | `null` | nothing |
| `r` `5` | 100 | 100 | 100 | 100 | nothing |
| expired | nothing | nothing | nothing | nothing | nothing |
| focus in an input | nothing | nothing | nothing | nothing | nothing |
| after blur (liveness) | 40 | 40 | 40 | 40 | nothing |
| modal open | **nothing** | **nothing** | **nothing** | **nothing** | nothing |

### Owned pages, decimal (stubbed in the response)

| Phase | performer | scene | studio | group |
|---|---|---|---|---|
| `r` `8` `5` | 85 | 85 | 85 | 85 |
| `r` `0` `0` | 100 | 100 | 100 | 100 |
| `` r ` `` | null | null | null | null |
| expired | nothing | nothing | nothing | nothing |
| focus in an input | nothing | nothing | nothing | nothing |
| after blur (`r` `4` `2`) | 42 | 42 | 42 | 42 |
| modal open | nothing | nothing | nothing | nothing |

The tag page fires nothing in either system, on our page and on Stash's.
Tags have no rating.

### Control: Stash's own pages, same keys, same fixture, flag off

| Phase | performer | scene | studio | group | tag |
|---|---|---|---|---|---|
| `r` `1` | `PerformerUpdate 20` | `SceneUpdate 20` | `StudioUpdate 20` | `GroupUpdate 20` | nothing |
| `r` `0` | null | null | null | null | nothing |
| `r` `5` | 100 | 100 | 100 | 100 | nothing |
| expired | nothing | nothing | nothing | nothing | nothing |
| focus in an input | nothing | nothing | nothing | nothing | nothing |
| after blur | 40 | 40 | 40 | 40 | nothing |
| modal open | **60** | **60** | **60** | **60** | nothing |

Identical everywhere except the modal row, which is divergence 2.

### Edit hand-over

Click the page's own Edit control, then the rating keys. What must not
happen is silence: our cleanup unbinds and Stash's page binds its own `r`
on mount, and if the order were wrong the page would go dead.

| Page | body class after | edit form | `r` `1` | focus in the edit form, `r` `3` | after blur, `r` `4` |
|---|---|---|---|---|---|
| performer | handed over | yes | `PerformerUpdate 20` | nothing | 80 |
| scene | handed over | yes | `SceneUpdate 20` | nothing | 80 |
| studio | handed over | yes | `StudioUpdate 20` | nothing | 80 |
| group | handed over | yes | `GroupUpdate 20` | nothing | 80 |
| tag | handed over | yes | nothing | nothing | nothing |

Exactly one mutation per press, from Stash's own hook, with the owned body
class gone. No double-bind and no dead binding.

## 6. Measured: page keys

Real keys, pressed after the tab list has rendered its rows.

### Before, on Stash's own performer page

`e`: bound by the page at ~200ms, taken by SceneList at 220ms, never
returned. Pressed at t+2.5s: no edit form, no change to the body class.
That is the review's finding, reproduced independently here.

### After, on the owned pages

| Page | key | what happened |
|---|---|---|
| performer | `f` | `PerformerUpdate {id:1, favorite:true}` |
| performer | `c` / `g` | `c` changes the tab route. `g` does not, and the reason is not the fixture (corrected by review round 2) |
| performer | `e` | handed over, edit form rendered |
| scene | `k` | active tab "Markers" |
| scene | `h` | active tab "History" |
| scene | `e` | handed over, edit form rendered |
| scene | `a` `q` `i` `o` `p n` `p p` `p r` `,` `d d` `c c` `c d` | claimed, held |
| studio | `f` | `StudioUpdate {id:1, favorite:true}` |
| studio | `e` | handed over, edit form rendered |
| group | `d d` | delete confirmation modal open |
| group | `e` | handed over, edit form rendered |
| tag | `f` | `TagUpdate {id:1, favorite:true}` |
| tag | `d d` | delete confirmation modal open |
| tag | `e` | handed over, edit form rendered |

**Correction, from review round 2 on the user's own 0.31.1 instance.**
This log said `g` was "a no-op only where the fixture has no galleries
tab". It is a no-op everywhere. Traced with a Mousetrap wrapper on a
performer that HAS a Galleries tab: our `g` is bound at t+1218ms and is
never bound over, and the keypress still fires no callback and changes
no route. Stash itself binds nine `g <letter>` navigation sequences on
that instance (`g s`, `g i`, `g v`, `g k`, `g l`, `g p`, `g u`, `g t`,
`g z`), and Mousetrap holds a bare `g` back in favour of the pending
sequence. It is dead with the owned-page switch OFF as well, so it is
Stash's own conflict and not this lane's, and no fixture arrangement
would have shown it.

### The claim, in the trace

Every foreign bind and unbind of a claimed key is followed by our rebind on
the same stack:

```
213ms bind   e   frames: <claim wrapper> < SceneList
213ms bind   e   frames: <claim wrapper> < <claim wrapper>      <- reclaimed
220ms unbind e
220ms bind   e   frames: <claim wrapper> < SceneList
221ms bind   e   frames: <claim wrapper> < SceneList             <- reclaimed
...
```

(The tracer sits under the claim wrapper, so the reclaim carries the
foreign caller's frames further down its own stack. The pairing is the
signal; the functional table above is the proof.)

## 7. Left for the overseer

- **Not measured on the user's own Stash (v0.31.1, :9998).** A dev plugin
  there is loaded by every session's probe, and nine reviewers are
  measuring that instance right now, so this lane stayed off it. The
  fixture is a superset (a develop UI has the StudioPage, TagPage and
  GroupPage patch points that v0.31.1 lacks) and the machinery under test
  is the bundles, not the server. Worth one confirming run on the performer
  and scene pages once the deploy directory is free.
- **`refract.ownStudioPage` was `"1"` in the user's real server UI config**
  (`{ configuration { ui } }`, the `refract` object) when this lane read it
  at 22:30 on 2026-09-06. A leaked preview key from another lane, not this
  one; the theme's deployed manifest does carry
  `pages-studio/dist/refract-studio.js`, so it was live for the user. It
  was left alone rather than removed, because removing it would have
  changed what the reviewers currently measuring were measuring; re-read at
  23:40 it is gone, so another lane has since cleared it. No preview key
  and no `kb.*` key is in that config now. Recorded in case it comes back.
- **`e` on the owned pages now beats the tab lists' "edit selected".**
  Divergence 1. If any lane wants the list to keep `e` on its own surface,
  that is a design call, not a bug in this module.
- **The `,` collapse key** is omitted on four owned pages and present on
  the scene page (which has a collapsible panel). Consistent with c5f86c1;
  noted so no audit re-flags it.
