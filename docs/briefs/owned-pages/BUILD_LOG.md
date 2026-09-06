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

---

## Phase 1: the band

**What shipped.** The band, from `props.performer` alone: no query of its
own, because every field it reads is already in the fragment Stash hands
the page.

- **The header card IS the grid card.** `PluginApi.components.PerformerCard`
  renders inside our slot, so the tier frame, the playing-card layout, the
  name banner and gender glyph, the tier ribbon, the neon stat strip, the
  country chip, the Ascension rank badge, the tilt and every
  `refract-pc-hide-*` body class apply to it by construction rather than by
  a second implementation kept in step. Nothing in the owned stylesheet
  restyles it. `cardWidth` is measured off the slot with a ResizeObserver,
  because the slot is a grid track that changes at every breakpoint and
  `GridCard` takes a number, not a length.
- Backdrop: the portrait as a blurred `background-image` under the band's
  measured veil stops, not a `backdrop-filter`. One raster instead of a
  compositor layer that recomposites with everything moving over it.
- Head: the name, disambiguation, favourite, `ExternalLinkButtons`
  (Stash's, so the theme's brand-glow rules keep applying), the action
  row, and alias chips with a one-row budget and an "all N" disclosure.
- Favourite and Delete go through `StashService`'s own hooks, never raw
  XHR, so Apollo's cache updates and the props we render from re-render.
  Neither was clicked on a real performer during measurement.

**P6, and the three controls that would have been lost.** Merge, Submit
draft and Set image live in Stash's `DetailsEditNavbar`, which is not an
exported component and which the owned page does not render. Rather than
reimplement three dialogs, the action row carries **More actions**: it
hands the page back to Stash's component in VIEW mode, where all three
are one click away. Edit is the same door with `Mousetrap.trigger("e")`
after it. So the mode is now three-valued: `view` (ours), `edit` (Stash's,
told to open its form), `stash` (Stash's, as it is).

**Measured, 265, 1600x1000, dark, patched against owned.** Landmarks
measured the same way on both pages, `[x y w h]`:

| Landmark | Patched | Owned | Delta |
|---|---|---|---|
| `#performer-page` | 12, 76.8, 1576 | 12, 76.8, 1576 | 0 0 0 |
| band | 27, 76.8, 1546 | 27, 76.8, 1546 | 0 0 0 |
| card | 58.5, 122.8, 340, 510 | 58.5, 122.8, 340, 509 | 0 0 0 **-1.0 h** |
| head | 425.5, 76.8, 1131 | 425.5, 76.8, 1131 | 0 0 0 |
| title | 425.5, 99.1, h 29.4 | 425.5, 99.1, h 29.4 | 0 0 0 |
| name | 425.5, 99.1, 121.8, 29.4 | identical | 0 0 0 0 |
| name icons | 557.8, 100.5, h 26.6 | 557.8, 100.5, h 26.6 | 0 0, w -3.5 |
| Edit button | y 111, 44.2 x 28 | y 111, 44.2 x 28 | 0 0 0 0 |
| alias row | 425.5, 160, h 24.5 | 425.5, 160, h 24 | 0 0, h -0.5 |
| alias chip | 425.5, 160, 55, 24 | 425.5, 160, 55, 24 | 0 0 0 0 |

Zero console errors, zero uncaught, no horizontal overflow. Node count
under `#performer-page`: **124 owned against 628 patched** with the band
alone (the tabs and their panel are the rest of the patched figure and
arrive in phase 3); document total 498 against 995.

Deltas that are content, not geometry: the action row is 283.5px wide
against 621.2, because it carries four controls where Stash's carries
seven, and the alias track is correspondingly 337.7px wider. The name-icon
cluster is 3.5px narrower: the patched cluster measures a 7px gap where
its own rule says `--gap-2xs` (3.5), which is a live instance of
DESIGN_SYSTEM 7.20 on the patched page. The owned page follows the rule as
written.

**Two numbers reproduced deliberately, both Bootstrap's arithmetic rather
than anyone's decision.** Recorded here so neither is mistaken for a
design later:

1. The head's gap from the card is 27px, not the 42 that
   `.detail-container { gap: 3rem }` reads as, and its right inset is 16.5
   against 31.5 on the left. The patched head sits in a Bootstrap row that
   takes 15px back off each side.
2. The action row carries `padding-top: 0.85rem`, which is Stash's own
   `.details-edit` padding. It puts the buttons 11.9px below the name and
   the whole right column 10.5px down the band. Measured without it, the
   buttons centre on the name exactly and the column rises 10.5px, which
   is the better composition. Retiring it is a change for both pages in
   one deliberate pass, not a difference this migration introduces on its
   own.

Screenshot: `shots/p1-band-265-1600-dark.png`.

---

## Phase 2: the record

**What shipped.** The standing row, the rating control, the read-out grid,
the Details row, the tag chips and the extension slot.

- **Standing row**: Scenes, Ranking, Active. None of these three exists as
  a single element anywhere else on the page: the scene count lives on a
  tab, the rank inside a plugin's badge, the career in a detail row.
- **Ranking** has two sources, in order of how much they know. Ascension's
  badge first, read from its `title` attribute; the "By rating" query
  second, one request returning both counts, skipped entirely when the
  performer has no rating. `skip` is what makes it conditional: the hook
  is always called, because a hook order that changes when the badge
  arrives is a crash waiting for the render that changes it.
- **The rating control** is Stash's `RatingSystem` in a `div.quality-group`
  whose React children never change. That is a contract, not an
  implementation detail: Advanced Rating appends its trigger inside that
  div and Ascension appends its badge after it, both with plain DOM calls,
  and a tree that reconciled past them would destroy them. Measured with
  both plugins live: the Advanced Rating chip renders and keeps its
  score.
- **Read-out grid**: only fields with values, balanced to `ceil(n / 2)`
  columns capped at six. 265 draws 10 tiles in 5 columns, 1024 draws 8 in
  4. Male-only fields appear only for male performers. Country carries a
  flag clipped to a disc; Stash IDs are endpoint pills linking out.
- **Details** is a full-width row clamped to six lines, because free user
  text never sets a surface's height.
- **Tags** are Stash's own `TagLink`, so the hover popover and the
  link-to-performers behaviour are Stash's.
- **Extension slot**: Stash's `CustomFields`, unmodified, memoised on the
  JSON of `custom_fields`, rendered as a full-width cell INSIDE the
  read-out plate exactly as the shipped band places it. Ascension's stats
  grid and Past Matchups render inside it, styled by `13_plugins` as
  before, because every selector it is written against still matches.

**Measured, 1600x1000, dark, patched against owned, `[x y w h]` deltas.**

| Landmark | 265 | 1024 |
|---|---|---|
| `#performer-page` x/y/w | 0 0 0 | 0 0 0 |
| band x/y/w | 0 0 0 | 0 0 0 |
| card | 0 0 0, h -1.0 | 0 0 0, h -1.0 |
| head x/y/w | 0 0 0 | 0 0 0 |
| name | 0 0 0 0 | 0 0 0 0 |
| Edit button y/w/h | 0 0 0 | 0 0 0 |
| alias row x/y | 0 0 | 0 0 |
| standing row x/y/w/h | 0, -0.5, 0, 0 | 0 0 0 0 |
| rating group x/w/h | 0 0 0, **y +3.5** | 0 0 0 (w -46.6), **y +4.0** |
| read-out grid x/y/w | 0, -0.5, 0 | 0 0 0 |
| read-out grid h | +10.7 | +11.5 |

Zero console errors, zero uncaught, no horizontal overflow on either
performer in either mode.

**Node count under `#performer-page`, band only, tabs not yet built:**

| Performer | Patched | Owned |
|---|---|---|
| 265 (2 scenes) | 628 | 283 |
| 1024 (743 scenes) | 3,348 | 274 |

**Four deliberate differences from the patched page**, each measured and
each a decision rather than a slip:

1. **The rating group sits 3.5 to 4px lower**, on the standing row's foot
   (`align-self: end`) so the stars and the figures share one baseline.
   The patched group floats 7px above that line, aligned to nothing.
2. **Tags are chips, not a "4 tags" disclosure.** The patched band hides
   them behind a toggle; the brief for this page asks for the chips. They
   add 42px to the band on 265 and 78px on 1024, which is the whole of the
   band-height delta.
3. **The read-out grid balances its columns**, so 265's ten tiles make two
   rows of five. The patched page draws six fixed columns and leaves the
   sixth cell of the second row empty, which is the case `data-refract-cols`
   was written for and did not fire on.
4. **The grid is 10 to 11px taller**, which is the Ascension row's own
   padding inside the plate rather than Stash's `.detail-item` padding.

**What the map got wrong.** One thing, and it cost a wrong number on
screen before it was caught: the map prescribes reading Ascension's rank
from the badge's TEXT with `/#\s*(\d+)\s*(?:of\s*([\d,]+))?/i`. That badge's
rendered text begins with the Ascended score, `8.92 | 988.92 of 492`, so
the pattern reads the score's first digit and answers **8** for a performer
ranked **98**. The rank is in the badge's `title` attribute
(`Battle Rank #98 of 492 performers`), unambiguously and with the field
size, and that is what the owned page parses. The patched band gets the
right answer by a different route; anything copying the map's regex will
not.

Screenshots: `shots/p2-record-265-1600-dark.png`,
`shots/p2-record-1024-1600-dark.png`.

---

## Phase 3: the tabs

**What shipped.** The tab strip and all five panels, composed from
`PluginApi.components`: `PerformerScenesPanel`, `PerformerGalleriesPanel`,
`PerformerImagesPanel`, `PerformerGroupsPanel`,
`PerformerAppearsWithPanel`, with `TabTitleCounter` in each title and
react-bootstrap's `Tabs`/`Tab` from `PluginApi.libraries.Bootstrap`,
`mountOnEnter unmountOnExit` as Stash sets them. Nothing about the lists
is reimplemented, so the filter toolbar, the saved per-view filter state,
selection, bulk edit, pagination and the URL query string all keep
working, and a third party's patch on any panel still fires.

Rebuilt, because it is not exported: the 25 lines of `useTabKey`. The URL
contract `/performers/:id/:tab?` survives, `history.replace` is used (not
push, so tabs do not fill the back stack), and the default tab is the
first of scenes / galleries / images / groups with a non-zero count. The
three tab keybinds `c`, `g` and `m` are bound here; `e` and `f` belong to
the page.

**Three wrapper divs, and why they are not superstition.** The strip is
wrapped in Stash's own `detail-body > performer-body > performer-tabs`
chain. Measured without them, the strip loses `justify-content: center`
and its 2px bottom rule: Stash's own stylesheet and four of the theme's
files style the strip through those landmarks and through the theme's
`:is(.performer-tabs, .studio-tabs, ...)` group, and the tag-editor plugin
keys its injected pane on `.performer-tabs` too. Three nodes is cheaper
than a private copy of everyone else's rules that would then have to be
kept in step. `detail-body` arrives carrying 15px of side margin from
Bootstrap, which the sheet takes back with a shorthand rather than a
longhand, or the sides survive and the strip sits 15px in from the band.

**Measured, 1600x1000, dark, patched against owned.**

| Landmark | 265 delta | 1024 delta |
|---|---|---|
| tab strip x / w / h | 0 / 0 / 0 | 0 / 0 / 0 |
| tab pane x / w / h | 0 / 0 / 0 | 0 / 0 / 0 |
| tab strip y | -48.6 | -13.5 |

The y is the band's height difference and nothing else: the tag chips add
height, and the 9rem the patched page reserves below the plate is gone
(see below). Zero console errors, no horizontal overflow, 621 nodes under
the page against 628 on 265 and 3,338 against 3,717 on 1024 (the panel's
own content is most of both figures).

**The overhang is gone, deliberately.** The patched band reserves
`margin-bottom: 9rem` because its card hangs past the plate's foot, and
whether it hangs at all is a measured comparison of two sibling heights
that refract.js has to make in JS and publish as `refract-ph-hang`, since
CSS cannot compare siblings. In a grid the card and the head are items in
one container and the band is simply as tall as the taller of them, so
there is nothing to measure and nothing to reserve. The card's insets come
out at 46px above and 42.4px below on 265, which reads as deliberate. What
replaces the 9rem is a 2.5rem section break between the record and the
lists. The map predicted exactly this ("or dissolve with a grid").

**Reachability re-checked after the tabs landed.** Clicking **More
actions** hands the page back in view mode and Stash's own row appears
carrying Edit, Auto tag, **Merge...**, **Submit to Stash-Box** and Delete,
with `.detail-header.edit` absent (so it is view mode, not edit) and the
body class dropped. Clicking **Edit** still reaches Stash's form with its
30 inputs and the theme's existing edit restyle applied. Zero console
errors on both paths.

Screenshot: `shots/p3-tabs-265-1600-dark.png`.

---

## Phase 4: every width, both modes

**What shipped.** `responsive.css` and `cascade.css` beside `pages.css`,
loaded in that order so a later sheet wins its ties by source order.

The steps are the theme's own, reproduced so the two pages behave the same
way as the window shrinks. At **1400** the head stops sharing one line with
the action row: name, aliases and actions each take a row, placed by
`order` rather than by number, because a numbered row reserves its slot
whether or not anything occupies it and the alias row is the one that is
often empty. At **1200** the card drops to 240, the read-out to three
columns, the band's top inset becomes the same 1.25rem as its sides, and
the neon strip takes `--pc-badge-scale: 0.78` (it is drawn for a 340px
card and its fourth pill runs off a 240px one; on a grid card refract.js
refits it, here the step knows the width). At **820** the card drops to
200, the read-out to two columns, the rating leaves the standing row, and
every control takes a 44px floor, in pixels because a touch target is a
physical size and does not scale with the type ramp. At **600** the card
stops being a column, keeps its 200px rather than filling the stack, and
the identity centres while the record keeps its left edge.

`prefers-reduced-transparency` turns the blurred portrait into a quiet
wash rather than removing it: it is the band's ground, not an effect.
`prefers-reduced-motion` drops the icon transitions.

**Measured against the patched page, dark, performer 265**, `[x y w h]`:

| Width | band x/y/w | card x/y/w | head x/w | grid x/w | tabs x/w | overflow |
|---|---|---|---|---|---|---|
| 1440 | 0 0 0 | 0 0 0 | 0 0 | 0 0 | 0 0 | none |
| 968 | 0 0 0 | 0 0 0 | 0 0 | 0 0 | 0 0 | none |
| 807 | 0 0 0 | 0 0 0 | 0 0 | 0 0 | 0 0 | none |
| 600 | 0 0 0 | 0 0 0 | 0 0 | 0 0 | 0 0 | none |
| 390 | 0 0 0 | 0 0 0 | 0 0 | 0 0 | 0, **-30 w** | none |

Every landmark's x, y and width match to the pixel at every step except
the tab strip at 390, where **the patched page is the one that is wrong**:
it renders 366px wide from x=27 inside a 390px viewport, which is 3px past
the right edge. The owned page renders 336 and fits. Remaining y deltas are
the band's own height, which differs by the tag chips and by the 9rem the
patched page reserves for its hanging card.

Light mode matches the same landmarks at 1600 and 390. Zero console
errors, zero uncaught, no horizontal overflow at any width in either mode.

**Contrast, measured on rendered pixels** (screenshot, modal colour of the
element's ground, the element's own `color` composited onto it: never
`backgroundColor`, which on this band is a photograph under a veil under a
translucent plate). Floors are 4.5:1 reading, 3:1 secondary.

| Element | Dark | Light |
|---|---|---|
| Name | 8.94 | 13.71 |
| Standing label | 5.95 | 5.96 |
| Standing value | 14.51 | 12.14 |
| Alias chip | 12.87 | 10.09 |
| Edit | 5.96 | 10.48 |
| Auto tag | 15.89 | 15.36 |
| Delete | 7.99 | 8.62 |
| Tile label | 6.16 | 6.93 |
| Tile value | 15.47 | 16.31 |
| Stash ID pill | 6.21 | 10.09 |

**Two defects the light pass found, both invisible in the source.**

1. The Stash-ID pill rendered **white on a near-white pill** in light mode.
   It is an `<a>`, and the theme pegs every link to `--bs-link-color`,
   which is `rgba(255,255,255,0.85)` and is not flipped for light. The
   owned rule was correct and lost.
2. The action row's own ground never applied in either mode: the theme's
   button recipe is `!important` and a rule pitched below it loses
   silently, so the buttons took the plain accent tint straight over the
   portrait. That is the case the patched band measured at 2.99:1 on a
   warm decile and solved with a half-black base, in a rule scoped to
   `.refract-ph` that cannot reach this page.

Both are now in `cascade.css`, which is the one sheet in this bundle that
carries `!important`, only on the declarations that actually lost, with the
reason written above them: these are elements the theme and Bootstrap
already claim by name (`a`, `.btn`) rather than markup this page invented.
Everything else stays one plain rule per selector.

Screenshots: `shots/p4-*.png`.

---

## Phase 5: what it costs

Method: three cold loads per page per performer, medians reported. The
instruments are installed in a prescript before the page's first script,
so all three answer from navigation rather than from whenever a probe
expression happens to run: `MutationObserver` is wrapped to count
callbacks and total handler time, a `PerformanceObserver` collects long
tasks, and a rAF poll records the moment the band is COMPLETE (card, name
banner, chin, standing cells, at least eight read-out tiles and the tab
strip, in either vocabulary). Style recalculation is the CLAUDE.md probe
unchanged: a dummy custom property on the root plus a layout read, thirty
times. Every run asserts which page it actually measured; all twelve
measured the one they asked for.

### Performer 265, two scenes

| Metric | Patched | Owned | |
|---|---|---|---|
| Observer handler time, total (ms) | 193.6 | **22.4** | 88% less |
| Observer callbacks | 447 | 378 | |
| Band complete (ms from navigation) | 1037.7 | 1007.3 | |
| DOMContentLoaded (ms) | 623.8 | 781.7 | |
| Style recalc, 30 passes (ms) | 256.0 | 268.0 | |
| Long tasks / total ms | 2 / 147 | 2 / 120 | |
| Nodes under `#performer-page` | 628 | 621 | |
| Nodes, document | 997 | 997 | |

### Performer 1024, 743 scenes

| Metric | Patched | Owned | |
|---|---|---|---|
| Observer handler time, total (ms) | 410.5 | **38.4** | 91% less |
| Observer callbacks | 523 | 416 | |
| Band complete (ms from navigation) | 1401.5 | **991.0** | 410ms sooner |
| DOMContentLoaded (ms) | 790.1 | 733.0 | |
| Style recalc, 30 passes (ms) | 803.6 | **694.7** | 14% less |
| Long tasks / total ms | 5 / 383 | **3 / 260** | |
| Nodes under `#performer-page` | 3,348 | 3,338 | |
| Nodes, document | 3,717 | 3,714 | |

**Reading these honestly.** The headline is the observer time, and it is
the number this migration was for: the whole `initPerformerHeader` family
stops running on every body mutation, so the theme's DOM-augment loop
spends 22ms instead of 194 on the small performer and 38 instead of 411 on
the large one. Everything downstream of that follows: the band is complete
410ms sooner on 1024, there are two fewer long tasks, and style
recalculation across the document is 14% cheaper.

The node count barely moves, and that is not a disappointment: the band
alone was 283 nodes against 628 before the tabs landed, and once the tab
panel is mounted the SCENE LIST is most of the figure on both pages,
because it is the same list. The saving is in the band and it is real; the
document total simply cannot show it.

The 265 case is the honest floor: on a two-scene performer with almost
nothing to draw, the two pages take the same time to become complete and
the owned page's DOMContentLoaded is 158ms later, which is the bundle's
own parse plus one extra plugin script. The win scales with the page.

### The sparse case, and the empty states

Performer 1732 (no rating, no tags, no details, no custom fields) draws
nine tiles, three standing cells, the rating control, and **no tag row, no
Details row and no extension slot at all**. Zero tiles with an empty value.
An empty slot carries information and a repeated placeholder destroys it
(DESIGN_SYSTEM 6.22), so the page draws what a performer has and nothing
where she has nothing. Zero console errors.

### The controls that write, exercised without writing

A prescript guard counts and refuses every GraphQL mutation, so the
favourite, the rating and Auto tag could be clicked on a real performer
without touching the database. Each fires exactly the mutation it should:

| Control | Mutation attempted |
|---|---|
| Favourite | `PerformerUpdate` |
| Rating (third star) | `PerformerUpdate` |
| Auto tag | `MetadataAutoTag` |

After all three, with Advanced Rating and Ascension both live, the band is
intact and `.quality-group .rating-stars` is still there: contract 5.1
holds through a refused write. Checked afterwards against the database,
265, 1024 and 1732 all still read `favorite: false` and their original
ratings. Nothing was written at any point in this lane.

### Keybinds

`e` (edit) and `f` (favourite) are the page's; `c`, `g` and `m` are the
tabs'. Verified live: `Mousetrap.trigger("m")` moves the route to
`/performers/265/groups`.

Two notes worth keeping. `Mousetrap.trigger("f")` throws, and not in our
code: Stash's paged list also binds `f`, with a handler that expects a
real event object, and `trigger()` supplies none. A real keypress does, so
this is a probe limitation rather than a defect; the favourite BUTTON runs
the same callback and was used instead. And a bare `g` is ambiguous
because Stash binds `g`-prefixed navigation chords, which is equally true
on Stash's own page.

`,` (collapse) is deliberately absent: the band has no collapsed state and
that subtraction is settled (DESIGN_SYSTEM section 8). **Stash's rating
keybinds are not yet rebound** - `useRatingKeybinds` is not exported, and
this is the one thing on the page that a user could do before and cannot
do now. It is listed as open below.

Screenshot: `shots/p5-sparse-1732-1600-dark.png`.

---

## Where this leaves the page

**Live behind a switch that is off by default.** `refract.ownPerformerPage`
in Settings > Interface > Refract, mirrored to the server like every other
preference, read on every render so it takes effect on the next navigation
with no reload. Off, older than Stash 0.28, a missing component, another
plugin holding the patch point, or a throw inside our own tree all end in
the same place: Stash's component renders and the theme's DOM restyle
takes it, which is exactly what ships today.

**Open, in the order they matter.**

1. **Stash's rating keybinds are not rebound.** `useRatingKeybinds` is not
   exported. It is the one thing on this page a user could do before and
   cannot do now, and it should be closed before the flag's default is
   considered.
2. **The card's flip is not wired.** The theme's page card has a back face
   built lazily on first flip; Stash's `PerformerCard` in this slot draws
   the front only. Slice 2 of the map.
3. **Clicking the card navigates rather than opening the lightbox**, which
   is what a grid card does and is not what the header portrait did.
   Reachability is not lost (the picture is the card), but the lightbox is.
4. **Merge, Submit draft and Set image go through More actions**, one click
   further away than they were.
5. **Two Stash settings stop applying here**: the details collapse
   (`showAllDetails` / `compactExpandedDetails`) and the blurred background
   image, which the band replaces with its own. The switch's help text says
   so.
6. **A plugin that patches `PerformerDetailsPanel` or `PerformerHeaderImage`
   loses its hook**, because the owned page does not call those points. The
   map's mitigation (a setting that also renders Stash's details panel) is
   not built.
7. **Two Bootstrap leftovers are reproduced deliberately** and want retiring
   from both pages in one pass: the 27px gap with its 16.5px right inset,
   and the 0.85rem that puts the action row 11.9px below the name.
8. **Nothing is in `refract.yml`.** The bundle ships from the development
   plugin only; moving it into the theme's manifest is a release decision
   and belongs to whoever ships, not to this lane.

**What the map got wrong, collected.**

- **The Ascension rank regex reads the wrong number.** Section 5.3
  prescribes matching the badge's TEXT; that text begins with the Ascended
  score, so the pattern answers 8 for a performer ranked 98. The rank is
  in the badge's `title`.
- **The capability check cannot be a single read.** Section 4 has it gate
  at render; the registry fills as lazy chunks load, so a single read
  answers "no" to a question that is only "not yet", intermittently.
- Section 7's claim that the band would need "a 60-line ResizeObserver
  only if the hang composition is kept" is right, and the hang is not
  kept: in a grid the band is as tall as the taller of its two items and
  there is nothing to measure.

---

## Polish, 2026-09-06: the details row gets its way out (lane polish-1)

The six-line clamp on Details shipped without a disclosure, which
DESIGN_SYSTEM 6.4 asks for in the same sentence as the budget: a clamp
with nothing past it is a silent truncation, not a budget. It now carries
the owned group page's synopsis treatment field for field, so the two
pages read as one product: six lines, a 72ch measure (78ch before), a
"More" that opens in place and a "Less" that comes back.

Measured on the owned page, dark, the lane's own dev plugins, with the
write guard and every preview key seeded explicitly.

| Entity | Width | Clamped body | Expanded body | Measure | Focus after More / Less | Overflow |
|---|---|---|---|---|---|---|
| 257, 3,710 chars | 1440 | 126px (6 x 21) | 945px (45 lines) | 634.03px | on the control / on the control | 0 |
| 257, 3,710 chars | 390 | 126px | 1,932px | 301px used | on the control / on the control | 0 |
| 45, 937 chars | 1440 | 126px | 294px (14 lines) | 634.03px | on the control / on the control | 0 |
| 45, 937 chars | 390 | 126px | 525px | 301px used | on the control / on the control | 0 |

Page height moves with it and nothing else does: 257 at 1440 goes 2,663
to 3,482 and back to 2,663, the row's own box 169.02 to 988.02 and back.
`aria-expanded` tracks the state. No console error the page did not
already have.

**One line differs from the group page's synopsis, deliberately.** The
overflow measure is skipped while the text is open. Without that, opening
sets `clipped` false (open, scrollHeight and clientHeight are equal by
construction), so the click that closes it unmounts the control for the
one render before the layout effect measures again and brings it back.
The remount is a new node, so a keyboard user who pressed Less lands on
nothing. Measured both ways: focus survived More and was lost on Less
until the guard went in. **The group page's synopsis has the same shape
and the same fault** and wants the same line; it is another lane's file,
so it is reported rather than changed here.

**Two dev plugins, not one, and why.** The theme's deployed manifest
already carries `pages/dist/refract-pages.js`, so a lane copy is a second
registration of the same patch point and Stash serves each plugin's files
concatenated at one URL, which means a single dev plugin cannot replace
just this bundle. `sortPlugins` reverses the id order, so the lane's
script sits in an id that sorts AFTER `refract` (it loads first, and
`patch.instead` gives the first registration the outermost frame) and the
lane's stylesheet in an id that sorts BEFORE it (it loads last, so the
lane's copy of a duplicated rule wins). That pair reproduces exactly what
one copy of the bundle looks like; a single plugin measured the theme's
markup under the lane's stylesheet and looked plausible.
