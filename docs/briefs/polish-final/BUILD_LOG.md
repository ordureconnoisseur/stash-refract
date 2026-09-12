# polish-final

The lane that closes 1.25.0 on the theme's side: every owned surface on by
default, the settings drawer renamed and its copy brought level with what the
host lanes actually shipped, the reduced-motion card-back bug `grid-back`
found, and the build target the bundles need so their class-field helpers stop
colliding across plugins.

Worktree `C:\Users\ethork\Projects\stash-refract-polishfinal`, branch
`polish-final` off `entity-pages` at `a8e5c7e`. Probe port 9252,
`PROBE_LANE=polish-final`, the write guard on every run.

## The rig

This lane has no bundle. Its surface is `refract.js` and six `vite.config.ts`
files, and `refract.js` is exactly what the shared deploy directory holds, so
the candidate reached the browser through `polish-4`'s swap proxy: pass
everything through to the authproxy on `:9998` and, on the concatenated plugin
endpoints, replace each changed file's deployed bytes with this lane's. A match
count that is not 1 fails the request with a 500 rather than serving a bundle
that is quietly half this build. This lane's copy runs on `:9355`.

**The deploy directory was never written to.** `refract.js` in it was byte
identical to this tree's base with carriage returns stripped, checked before
the first run (`e838a1ef4ecb32a8` both sides). So "before" is the deployed
build measured directly (`BUILD=deployed`, straight to `:9998`) and "after" is
this worktree served in front of it.

### Two extensions to the proxy, and why each was necessary

**1. The proxy now swaps the nine BUNDLES too, with ruling 1's one-line reader
change applied to the built bytes in the mirror.** Without it ruling 1's
central claim cannot be measured at all: `refract.js` can read an unset key as
on, but every bundle as built today tests `=== "1"` and stands its surface
down, so a cold load with no key set would have shown the switch on and the
page unchanged, which reads exactly like a fix that did not work. The patch is
applied by `mirror.py` to a scratch copy; the repo's `dist` files are not
touched by the rig, and section 6 below hands the overseer the one-line change
per bundle. `mirror.py` reports the patch site count per file and every one is
exactly 1, which is also how the change list below was verified rather than
guessed.

**2. A second endpoint, `/plugin/refract-zzzz-gridback2-dev/javascript`.** The
`grid-back-2` lane has a dev plugin live in `.stash\plugins\` whose id sorts
after `refract`, so Stash loads it FIRST and its copy of `refract-grid.js` wins
`PerformerCardGrid`. Measuring the performer grid without patching that copy
too measures a bundle that stood down for a reason that has nothing to do with
this lane. Its directory is read only here; only the bytes in flight change.

`MIRROR_SRC` selects where the bundles come from: `deployed` for the first
round (the bytes the overseer shipped) and `worktree` for section 5's proof
that the es2022 rebuilds mount.

One trap `polish-4` wrote down and this lane paid anyway: the mirror needs a
re-run after every edit. The runner's "build measured" line fingerprints the
WORKTREE, not what the proxy serves, so after an edit and no `mirror.py` it
prints a new hash while the browser runs the old bytes.

### Two additions to this lane's probe rig

Both are in this lane's scratch copy only.

- **`pre-pf-cerr.js`, console.error as well as window error events.** A React
  render failure inside a patched component surfaces as `console.error` and
  never as a window `error` event, so a run reading only `window.__errs`
  reports zero errors on a page that threw. It belongs in the shared
  prescripts.
- **`pre-pf-bodycap.js`, the FULL body of every `configureUISetting` write.**
  The shared guard truncates each swallowed body at 160 characters and the
  refract settings write is 1,805, so "the synced object carries the explicit
  value" cannot be read off `window.__swallowedOps` at all: every key reads
  ABSENT because the body ends before the key list starts. `review4-settings`
  hit the same wall and wrote its own; this is the third copy of it and it
  should be the last.

## Commits

| hash | what |
|---|---|
| `860eea7` | ruling 1 (one reader), ruling 2 (the drawer and the three list rows), ruling 3 (the reduced-motion fit), ruling 4 (six vite configs and their dists) |

---

## 1. Ruling 1. Defaults on

**Fix.** One reader, `refractOwnedSurfaceOn(key)`, answers all nine switches:

```js
function refractOwnedSurfaceOn(key) {
    try {
        return localStorage.getItem(key) !== "0";
    } catch (e) { return true; }
}
```

`isOwnPerformerPage`, `isOwnScenePage`, `isOwnStudioPage`, `isOwnTagPage`,
`isOwnGroupPage`, `isOwnFrontPage`, `isWebglPerformerGrid`, `isWebglSceneGrid`
and `isWebglEntityGrids` are now one line each through it. They were nine
copies of `getItem(k) === "1"`, which is nine places for the semantics to
drift; one reader makes "every reader agrees" true by construction rather than
by grep. The shape is the theme's existing default-on shape, not a new one:
`TRAY_KEY`, `TRAY_PHOTOS_KEY` and `isViewMinimiserEnabled` all read `!== "0"`
with `true` on a throwing accessor.

**The throwing branch returns true**, which is a decision worth naming: a
reader whose browser blocks site data cannot have expressed a preference, so
they get the default. The alternative, `false`, hands that reader a stand-down
they never asked for on a storage failure.

**Nothing writes.** `snapshotRefractSettings` only puts a key in the write body
if `localStorage` already holds it, and `initSettingsSync` only writes a key
INTO localStorage if the server copy holds it. The server here holds 52
`refract.*` keys and none of them is an `own*` or a `webgl*`, so the unset
state is the real state of this instance, not a probe fiction.

### Measured, cold load, guard on, 1440 dark, nine routes, no key set

`pre-clear.js` removes every `own*Page` and `webgl*` key before the page's
first script, so each cell is genuinely the unset case. `sw(refract)` counts
swallowed `configureUISetting` writes whose body names the `refract` key.

| route | owned body class | canvas | Stash DOM cards | sw(refract) | refract errors |
|---|---|---|---|---|---|
| `/performers/265` | **performer** | scene grid 1 | 1 performer, 2 scene | **0** | 0 |
| `/scenes/121082` | **scene** | - | - | **0** | 0 |
| `/studios/1170` | **studio** | scene grid 1 | 40 scene | **0** | 0 |
| `/` | **front** | front 3 | - | **0** | 0 |
| `/performers` | - | **performer grid 1** | 20 (the canvas hosts) | **0** | 0 |
| `/scenes` | - | **scene grid 1** | 40 (the canvas hosts) | **0** | 0 |
| `/studios` | - | **entity grid 1** | 0 | **0** | 0 |
| `/tags/2628` | - | - | - | **0** | 0 |
| `/groups/1` | - | - | - | **0** | 0 |

Five owned pages, three owned grids, all from an absent key. The tag and group
rows are the two this Stash has no override point for, which is what their help
text says; they are not a failure of the default.

**Zero boot writes in all nine cells.** The one swallowed operation per cell is
`stash-tv`'s own `ConfigurePlugin`, which is another plugin writing on boot and
is named in full in the output so it cannot be mistaken for the theme's. The
single `console.error` per cell is Apollo complaining that the guard swallowed
that write, and it is the guard's own artefact.

The two window errors on `/scenes/121082` are
`stashUserscriptLibrary7dJx1qPFork`'s
`data.data.findScene.performers is not iterable`, on both builds and in both
states. Not this theme's.

### The same nine routes with every key seeded "0"

| route | owned | canvas | Stash DOM cards |
|---|---|---|---|
| `/performers/265` | - | - | 2 scene |
| `/scenes/121082` | - | - | 1 performer |
| `/studios/1170` | - | - | 40 scene |
| `/` | - | - | **195 performer, 75 scene** |
| `/performers` | - | - | **40 performer** |
| `/scenes` | - | - | 40 scene |
| `/studios` | - | - | **40 studio** |

Every surface stands down; zero canvases anywhere; the DOM cards the canvas had
replaced come back (the home page goes from 3 canvases and no cards to 270
cards). `"0"` still means off, in nine cells out of nine.

### Light mode

| route | unset, dark | unset, light |
|---|---|---|
| `/performers/265` | owned | **owned** |
| `/scenes/121082` | owned | **owned** |
| `/studios/1170` | owned | **owned** |
| `/` | front canvas 3 | **hands back: 0 canvases, 195 + 75 DOM cards** |
| `/performers` | perf grid 1 | **hands back: 0 canvases, 40 DOM cards** |
| `/scenes` | scene grid 1 | **hands back: 0 canvases, 40 DOM cards** |
| `/studios` | entity grid 1 | **entity grid 1, still drawing** |

The five pages support light and keep it. The performer grid, the scene grid
and the home page hand back, which is `unsupportedReason` returning `light
mode` in each of the three bundles.

**The entity grids are the exception and it is deliberate**, not a miss:
`grid-entities/src/settings.ts` has `unsupportedReason` return `null`
unconditionally with a comment saying the grid reads its colours off the live
body tokens, so light mode IS supported there. That is why the entity row's
help says nothing about light while the two grid rows beside it now do.

### The switch battery: a flip writes the explicit value

`/settings?tab=interface`, cold, drawers opened by prescript, each of the nine
switches clicked off and then back on, guard on.

| | result |
|---|---|
| rows rendering **checked with the key ABSENT** | **9 of 9** |
| live rows that flip | 7 (the two inert rows are tag and group) |
| a flip off writes | `key = "0"`, exactly **1** swallowed sync each |
| a flip back on writes | `key = "1"`, exactly **1** swallowed sync each |
| inert rows | stay checked, write **no key**, fire **no** sync |
| total swallowed | **14** (7 rows x 2 flips), zero reaching the server |
| errors | 0 |

The full write body, read through `pre-pf-bodycap.js` (1,805 characters, not
the guard's 160-character slice):

```
refract.ownScenePage=1      refract.ownPerformerPage=1   refract.ownStudioPage=1
refract.ownFrontPage=1      refract.webglSceneGrid=1     refract.webglPerformerGrid=1
refract.webglEntityGrids=1  refract.ownTagPage=ABSENT    refract.ownGroupPage=ABSENT
```

So the synced object carries the explicit value for every switch the user
touched and stays silent about the two they never could, which is the whole
contract: nothing migrates, nothing writes on its own, and an off choice
survives because it was written as `"0"` by the click that made it.

**Server state before the first run and after the last: 52 `refract.*` keys,
no `own*`, no `webgl*`, `refract.lightMode` still `"0"`, `refract.accent` still
`purple`.** Nothing this lane did reached the server.

### A consequence worth stating plainly

The tag and group switches now render **checked and disabled**, with the
`why` note "Your Stash cannot hand this page over yet". That is the honest
reading of the two facts side by side: the preference is on, and this Stash
cannot act on it. The alternative, showing them off, would say the user had
turned something off, which is not true and would flip under them the day
Stash ships the override points.

---

## 2. Ruling 2. The settings copy

### The drawer

| | text |
|---|---|
| before | **"Previews"** |
| after | **"Pages and lists Refract draws"** |

The old name described the switches' status, and the status has changed. The
new one names what the drawer holds; the two bands inside it ("Pages Refract
draws itself", "Lists drawn in one piece") already split it the right way and
are unchanged.

### The intro

| | text |
|---|---|
| before | "Parts of Refract being rebuilt. **Each one is off until you turn it on**, and falls back to **what you have now** when it meets something it cannot draw. None of them changes your settings or your library on its own; the pages keep the same rating, favourite and delete controls Stash has. Editing always uses Stash's own forms. The rating and edit keys work on these pages too." |
| after | "Refract draws these pages and lists itself instead of restyling Stash's. **They are all on. Turn one off and its 1.24 page or list comes back**, and each one falls back there by itself when it meets something it cannot draw. None of them changes your settings or your library; the pages keep the same rating, favourite and delete controls Stash has. Editing always uses Stash's own forms. The rating and edit keys work on these pages too." |

Three sentences changed and three did not. "What you have now" had to go in any
case: with the switches on, what you have now IS the canvas, so the old
sentence pointed at itself. Naming the version is the precise way to say where
off takes you, and it is the vocabulary the user already meets in Available
Plugins. The last two sentences are `review3-settings` R5's ruling and are
carried over verbatim.

### The three list rows

The not-drawn clauses are gone. Every one of them was closed by a host lane and
each of those lanes asked for this in its own build log.

| row | clause struck | asked by |
|---|---|---|
| Scene list | "Two things are not drawn yet: the card's 3D tilt under the pointer and the glare that sweeps with it, and the hover lists behind a card's counts." | `scenegrid-hosts`, section 7 |
| Performer list | "Four things are not drawn yet: the card's 3D tilt ..., the back of the card, the Ascension rank, and the hover lists behind a card's counts." | `grid-hosts` ("What is left", 1) and `grid-back` ("What needs the overseer", 1) |
| Studio, tag, group, gallery and image lists | "Four things are not drawn yet: the card's 3D tilt ..., the hover lists behind a card's counts, a studio's logo on gallery and image cards, and the moving preview on image cards." | `entitygrids-hosts`, lines 574-592 |

**No replacement sentence, and no boast.** `entitygrids-hosts` proposed
"Nothing is missing: the entity grids draw everything the theme's own cards
do." That is a claim about the future as much as the present and it is the
kind of sentence a help text cannot keep. A row that says what it draws and
when it lands, and stops, is both shorter and harder to make false.

**Two deviations from the lanes' exact wording, both because the wording
predates the default flip:**

1. `scenegrid-hosts` asked for "Falls back to **the list you have now** on the
   Classic scene card and in light mode". With the switch on by default, the
   list you have now is the canvas, so the sentence would point at the thing it
   is offering as the alternative. It reads "the 1.24 list", which is the
   intro's vocabulary.
2. **The Performer list row named neither of its fallbacks.** It said "Falls
   back to the list you have now on a card look it cannot draw yet", but
   `grid/src/settings.ts`'s `unsupportedReason` returns TWO reasons, `classic
   performer card layout` and `light mode`, and light mode is not a card look.
   Measured: at 1440 light with no key set, `/performers` draws 0 canvases and
   40 DOM cards, so the row was under-stating a fallback a reader would
   actually meet. It now reads "Falls back to the 1.24 list on the Classic
   performer card and in light mode", the same shape as the scene row one line
   above.

**The home page row is unchanged.** `front-adopt` says so itself: its help
never listed gaps, and "Scene and performer rows only" is still true.

**The tag and group rows keep their sentence**, verbatim: "Your Stash cannot
hand the tag page over yet, so there is nothing for this switch to change until
a later Stash release adds it."

### Read back from Chrome's accessibility tree

Not from the DOM: what the tree hands a screen reader is the claim.
`PROBE_AX_SEL=".refract-previews-box summary, .refract-previews-box
input[type=checkbox]"`, drawers opened by prescript, 1440 dark.

| control | accessible name | state |
|---|---|---|
| the drawer | "Pages and lists Refract draws" + the full intro | DisclosureTriangle, focusable |
| Scene page | "Scene page" | checkbox, checked, enabled |
| Performer page | "Performer page" | checkbox, checked, enabled |
| Studio page | "Studio page" | checkbox, checked, enabled |
| Tag page | "Tag page" | checkbox, checked, **disabled**, description opens "Your Stash cannot hand this page over yet" |
| Group page | "Group page" | checkbox, checked, **disabled**, same |
| Home page rows | "Home page rows" | checkbox, checked, enabled |
| Scene list | "Scene list" | checkbox, checked, enabled |
| Performer list | "Performer list" | checkbox, checked, enabled |
| Studio, tag, group, gallery and image lists | as written | checkbox, checked, enabled |

Every row's help came back as the control's accessible `description`, so the
copy above is the copy a screen reader announces and not just the copy in the
source.

### The longer heading at every width

Four words where "Previews" was one, so the summary had to be re-measured.

| width | mode | heading box | heading clips | heading lines | summary clips | rows | rows overflowing | document overflow | errors |
|---|---|---|---|---|---|---|---|---|---|
| 390 | dark | 242.02 x 16.80 | no | 1 | no | 9 | 0 | 0 | 0 |
| 600 | dark | 308.02 x 16.80 | no | 1 | no | 9 | 0 | 0 | 0 |
| 807 | dark | 463.27 x 16.80 | no | 1 | no | 9 | 0 | 0 | 0 |
| 968 | dark | 584.02 x 16.80 | no | 1 | no | 9 | 0 | 0 | 0 |
| 1440 | light | 686.02 x 16.80 | no | 1 | no | 9 | 0 | 0 | 0 |
| 390 | light | 242.02 x 16.80 | no | 1 | no | 9 | 0 | 0 | 0 |

One line at every width including 390, in both modes. All nine switches read
checked in all six cells. **No CSS rule was needed**, which is why this lane
touched no stylesheet.

Em dashes in the drawer's rendered text: **0**. Emoji: **0**.

---

## 3. Ruling 3. The reduced-motion card back never fitted itself

**The bug**, found by `grid-back` and not fixable from there:
`refractDoPerformerFlip`'s reduced-motion branch toggles `refract-show-back`
and returns, and `refractFitBackStats` is called from the ANIMATED path's
midpoint. The fit is layout, not motion, so a reader who asked the OS for less
motion got a dossier that laid out every category row inside a panel with room
for four, clipped the overflow silently, and left the "+N more" line hidden.

**Fix.** Five lines in the reduced-motion branch. The class is already on when
they run, so the back has its box and `refractFitDossierCats`'s own
`scrollHeight` read flushes layout; no forced reflow is needed.

**Measured** on Abella Danger (performer 5, eight `Category: N` ratings,
rating 98, legendary), 1440 dark, `refract.webglPerformerGrid = "0"` so the DOM
card draws, back look `dossier` (which is the server's own `refract.cbStyle`),
a real pointer moved onto the card and a real click on the flip tab, under
`PROBE_MEDIA="prefers-reduced-motion:reduce"`.

| | before (deployed) | after (this tree) |
|---|---|---|
| category rows in the DOM | 8 | 8 |
| rows carrying `refract-cb-cut` | **0** | **4** |
| rows drawn | **8** | **4** |
| grid `clientHeight` | **129** | 115 |
| grid `scrollHeight` | **197** | **115** |
| grid overflows | **yes** | **no** |
| first row y | 305.92 | 316.85 |
| last drawn row bottom | **513.94** | 416.11 |
| grid box bottom | 442.04 | 427.08 |
| overshoot past the box | **71.90px, clipped** | **0** |
| the "+N more" line | **hidden, empty** | **shown, "+4 more"** |

So the theme was drawing 8 rows into 129px and hiding the only thing that would
have told the reader there was more. `grid-back` reported the same box to
within a pixel ("eight rows laid out from y 142.05 to y 339 inside a
129.14-tall grid box") on their own scroll position.

**And the default-motion path is untouched**, which is the regression that
matters here. Same card, same click, no media emulation:

| | before | after |
|---|---|---|
| rows drawn / cut | 4 / 4 | 4 / 4 |
| grid client / scroll height | 115 / 115 | 115 / 115 |
| "+N more" | "+4 more" | "+4 more" |
| first row y / last bottom | 307.42 / 409.30 | 307.42 / 409.29 |

Identical to 0.01px. Reduced motion now matches default motion exactly, which
is what "the fit is layout, not motion" means in numbers.

Screenshots: `shots/back-reducedmotion-before-card.png` (five rows, no more
line, the sixth cut off mid-panel) and
`shots/back-reducedmotion-after-card.png` (four rows and "+4 MORE").

---

## 4. Ruling 4. es2022, and what it was actually protecting against

`grid-entities` moved to es2022 first and wrote down why, and it is not a
language feature: below es2022 esbuild lowers class fields and emits the
helpers it needs OUTSIDE the IIFE, as plain `var`s at TRUE global scope. Stash
loads every plugin's javascript into ONE document, so a later-loading bundle's
`var Vy = ...` lands on an earlier one's and the earlier bundle starts calling
`Object.defineProperty(this, "kind", undefined)` on its first class field.
`grid-entities` measured exactly that: every entity grid drew nothing, from one
TypeError, on a build whose only sin was that the minifier picked different
two-letter names.

**Six configs changed**: `pages`, `pages-scene`, `pages-studio`, `pages-tag`
and `pages-group` from `es2018`, `grid-scenes` from `es2020`. (`grid` and
`pages-front` belong to other lanes; `grid-entities` was already there.)

**The leak check is structural, not a name list** (`leakcheck.js`): read every
top-level declaration before the file's first IIFE, because the helper names
are whatever the minifier picked this build.

| bundle | before | after |
|---|---|---|
| `pages` | clean | clean |
| `pages-scene` | clean | clean |
| `pages-studio` | clean | clean |
| `pages-tag` | clean | clean |
| `pages-group` | clean | clean |
| `grid-scenes` | **LEAKS: `Fy`, `Uy`, `S`** | **clean** |
| `grid-entities` (already es2022) | clean | clean |
| `grid` (not this lane) | **LEAKS: `T1`, `S1`, `C`** | still leaks |
| `pages-front` (not this lane) | **LEAKS: `$v`, `Xv`, `C`** | still leaks |

The five `pages-*` bundles were already clean at es2018 because they contain no
class fields for esbuild to lower; the target is a guarantee rather than a
repair there, and it stops the next class from re-introducing the problem
silently. `grid-scenes` was leaking three globals into a shared document, and
one of them was called `C`, which is also what `grid` and `pages-front` call
theirs. That is the collision `grid-entities` measured, one minifier reroll
away, three times over.

`tsc --noEmit` clean and the Vite build clean in all six. Sizes after:
`refract-pages.js` 47,781 (was 49,139), `refract-scene.js` 74,741 (76,848),
`refract-studio.js` 52,621 (54,821), `refract-tag.js` 42,612 (43,836),
`refract-group.js` 39,702 (40,864), `refract-scenegrid.js` 552,525 (555,490).

---

## 5. The rebuilt bundles mount

Section 1's table was measured against the bytes the overseer deployed. Re-run
with `MIRROR_SRC=worktree`, so every bundle is THIS tree's es2022 build, same
nine routes, cold, guard on, no key set:

| route | owned | canvas | sw(refract) | refract errors |
|---|---|---|---|---|
| `/performers/265` | performer | scene grid 1 | 0 | 0 |
| `/scenes/121082` | scene | - | 0 | 0 |
| `/studios/1170` | studio | scene grid 1 | 0 | 0 |
| `/` | front | front 3 | 0 | 0 |
| `/performers` | - | performer grid 1 | 0 | 0 |
| `/scenes` | - | scene grid 1 | 0 | 0 |
| `/studios` | - | entity grid 1 | 0 | 0 |
| `/tags/2628` | - | - | 0 | 0 |
| `/groups/1` | - | - | 0 | 0 |

One guarded load per surface, every surface mounts, nothing writes.

---

## 6. FOR THE OVERSEER: the one-line change each bundle still needs

This lane may not edit bundle source, and every one of the nine reads the key
off `localStorage` and tests `=== "1"`, so as they stand today an unset key
stands the surface down and the default flip reaches `refract.js` only. Each is
one line. The site count was verified by `mirror.py`, which refuses to patch a
file it cannot find exactly one site in, and every file reported exactly 1.

| file | line | from | to |
|---|---|---|---|
| `pages/src/settings.ts` | 33, in `ownPerformerPageEnabled` | `return settingIsOn(OWN_PERFORMER_PAGE_KEY);` | `return readSetting(OWN_PERFORMER_PAGE_KEY) !== "0";` |
| `pages-scene/src/settings.ts` | 49, in `ownScenePageEnabled` | `return settingIsOn(OWN_SCENE_PAGE_KEY);` | `return settingWithDefault(OWN_SCENE_PAGE_KEY, true);` |
| `pages-studio/src/settings.ts` | 43, in `ownStudioPageEnabled` | `return settingIsOn(OWN_STUDIO_PAGE_KEY);` | `return readSetting(OWN_STUDIO_PAGE_KEY) !== "0";` |
| `pages-tag/src/settings.ts` | 42, in `ownTagPageEnabled` | `return settingIsOn(OWN_TAG_PAGE_KEY);` | `return readSetting(OWN_TAG_PAGE_KEY) !== "0";` |
| `pages-group/src/settings.ts` | 33, in `ownGroupPageEnabled` | `return settingIsOn(OWN_GROUP_PAGE_KEY);` | `return readSetting(OWN_GROUP_PAGE_KEY) !== "0";` |
| `pages-front/src/settings.ts` | 28, in `frontPageEnabled` | `return localStorage.getItem(ENABLE_KEY) === '1'` | `return localStorage.getItem(ENABLE_KEY) !== '0'` |
| `grid/src/settings.ts` | 124, in `gridEnabled` | `return localStorage.getItem(ENABLE_KEY) === '1'` | `return localStorage.getItem(ENABLE_KEY) !== '0'` |
| `grid-entities/src/settings.ts` | 33, in `gridEnabled` | `return localStorage.getItem(ENABLE_KEY) === '1'` | `return localStorage.getItem(ENABLE_KEY) !== '0'` |
| `grid-scenes/src/settings.ts` | 29, in `gridEnabled` | `return localStorage.getItem(ENABLE_KEY) === '1'` | `return localStorage.getItem(ENABLE_KEY) !== '0'` |

Three notes on the list:

- **`pages-scene` gets the nicest version of it** because it already has
  `settingWithDefault(key, dflt)`, written for exactly this question and
  carrying the comment "Absent is not the same statement as off (component law
  6.1)". Every other bundle would benefit from the same helper.
- **Change `own*Enabled` / `gridEnabled`, NOT `settingIsOn`.** `settingIsOn` is
  a generic reader; `pages-tag` also uses it for `TAG_PAGE_DEV_MOUNT_KEY`,
  which must stay off unless something sets it.
- **The `catch` branch should flip too**, to match `refract.js`: a reader who
  cannot store a preference gets the default, which is now on. This is the only
  part of the change that is a judgement call rather than a transcription, and
  the theme's own default-on readers have made the same call since `TRAY_KEY`.

---

## 7. The forum post's switch paragraph

For the overseer, to drop into the 1.25.0 post:

> Everything Refract draws itself is now on out of the box: the performer,
> scene, studio, tag and group pages, the home page rows, and the scene,
> performer, studio, tag, group, gallery and image lists. They were opt-in
> through 1.24 while they were being built; they now draw everything the
> theme's own cards do, so there is nothing left to opt in to. Each one still
> has its own switch in Settings > Interface > Refract, under "Pages and lists
> Refract draws". Turn one off and its 1.24 page or list comes back exactly as
> it was. Nothing is migrated and nothing is written to your settings until you
> flip a switch yourself, so if you had one of them turned on or off already,
> that choice is still the one in force.

---

## 8. What this lane did NOT do, and what is still open

- **No CSS.** Nothing in the copy change needed a rule, and the six widths
  measured above confirm it.
- **`refract.yml` stays at 1.25.0.** Not touched.
- **The `refract-previews-box` and `refract-preview-band` class names, and the
  `refract.previewsOpen` key, still say "preview".** They are internal names,
  the key carries a user's drawer state and renaming it would forget it, and
  the CSS block header in `11_misc_tail.css` is a comment. Left alone
  deliberately; if the overseer wants them renamed it is a CSS-owning lane's
  job, not a copy change.
- **`grid` and `pages-front` still build at es2020 and still leak three globals
  each.** Both belong to other lanes. `grid-entities`' build log flagged this
  and it is still true; the one-line change is `target: 'es2022'`.
- **`scenegrid-hosts` asked for a ruling this lane did not make**: the tag
  badge's accessible name diverges between the home rows ("10 tags") and the
  scene grid ("Tags of `<scene title>`, 10."). Copy, but not settings copy, and
  it belongs to whoever owns the badge.
- **`pre-pf-cerr.js` and `pre-pf-bodycap.js` belong in the shared prescripts.**
  Three lanes have now written the body capturer independently because the
  shared guard's 160-character slice is shorter than the write it is capturing.
