# Owned studio page: build log

The lane that stops patching Stash's DOM on the studio page and renders
it instead. Worktree `Projects\stash-refract-studio`, branch
`owned-studio`, off `entity-pages` at 5362ca6.

Shared brief: `docs/briefs/owned-pages/LANE_TEMPLATE.md`. The first
owned page's map and build log are beside it, and both are cited below
where this page departs from them.

## Environment as measured, 2026-09-06

| Fact | Value | How |
|---|---|---|
| Stash | v0.31.1 / 4de2351e | `{ version { version hash } }` on :9998 |
| Live accent while measuring | purple, and yellow for the light contrast pass | `body.refract-yellow` asserted in the probe |
| Theme build measured against | deploy dir fingerprint `88b3b5e90f23` | `stamped.sh` prints it before every run |
| Probe port | 9228 | private copy of `probe.js` + `stamped.sh` in this session's scratchpad |
| Dev plugin | `C:\Users\ethork\.stash\plugins\refract-studio-dev\` | `pages-studio/deploy-dev.sh`, then `mutation { reloadPlugins }` |
| Version floor | **Stash newer than v0.31.1** (stashapp/stash #6967) | commit 3050d900, 2026-06-04, "Make StudioPage, TagPage, GroupPage Patchable"; in no release |
| Development Stash | `stash-dev.exe` on :9992, own config dir and throwaway database under this session's scratchpad, seeded by `fixture/seed.py` | where the patch point exists, so the shipping page can actually be run |

The theme's own deploy directory is never written from this lane, so
every measurement below is of **the theme's shipped refract.js plus this
lane's bundle**. Where that matters it is said.

Studios used, chosen by `findStudios` sorted on `scenes_count` and
`child_count`:

| id | name | why |
|---|---|---|
| 464 | Brazzers | a logo, 21 children, 12 own scenes against 980 with the network |
| 458 | TeamSkeet (Network) | 73 children and **zero** scenes of its own |
| 347 | OnlyFans | **no logo** (Stash's `default=true` placeholder), no children, 4,552 scenes |
| 1839 | lilijunex | a logo, **no children**, 1,868 scenes |
| 50 | SG-Video | the sparse case: no logo, no children, no rating, no aliases, no description, no tags, no Stash ID, no o count |
| 756 | 1By-Day | has a parent studio, for the "Part of" read-out |
| 49 | Lez Poo | has a description, for that row |

---

## Phase 0: what the template got wrong for this page

Three findings, all measured on the live server rather than read off the
develop checkout, and the first one decides the shape of the whole lane.

### 1. `StudioPage` is not a patch point on the Stash this theme runs on

The template lists StudioPage, TagPage and GroupPage among the verified
patch points. That list was taken from a `latest_develop` checkout.
`git diff v0.31.1 HEAD` on `Studio.tsx` adds both the `PatchComponent`
import and the wrapper, so on the tag the page is a plain component; the
same is true of `Tag.tsx` and `Group.tsx`. **`PerformerPage` is the only
entity page that is patchable on v0.31.1**, which is why the performer
lane met none of this.

The overseer confirmed the provenance while this lane was measuring: the
three points arrive in **commit 3050d900, 2026-06-04, "Make StudioPage,
TagPage, GroupPage Patchable" (#6967)**, which is on the development
branch and in no release. So the floor this page reports is **Stash
newer than 0.31.1**, and the ruling that follows is the one this build
took: the shipping page is the `StudioPage` override, gated so an older
Stash keeps the theme's patched page and the bundle says why in the
console once; and the page is built and gated against a development
Stash where the point exists.

Measured, not inferred: `PluginApi.components` on a live studio page
holds 107 names. Everything with Studio in it is
`FilteredStudioList`, `FilteredStudioList.SidebarSections`,
`StudioCard`, `StudioCardGrid`, `StudioDetailsPanel`, `StudioIDSelect`,
`StudioList`, `StudioSelect`. No `StudioPage`.

### 2. Not one studio tab panel is a registered component, on either tag

`StudioScenesPanel`, `StudioGalleriesPanel`, `StudioImagesPanel`,
`StudioPerformersPanel`, `StudioGroupsPanel` and `StudioChildrenPanel`
carry no `PatchComponent` in v0.31.1 or in develop. The performer page
composes five registered panels; this page can compose none.

They are reimplementable, and the thing that makes it possible is worth
recording because it is not obvious. Each panel is ten lines: a
registered `Filtered*List` (all six ARE registered) with a `filterHook`
and a `View` key.

- `View` is a string enum, so `View.StudioScenes` is `"studio_scenes"`.
  Using the same strings is what keeps a user's saved studio-scene
  filters working across the switch.
- `useStudioFilterHook` is not exported and does not need to be. It
  builds a `StudiosCriterion`, and the hook is handed a live
  `ListFilterModel`, which carries **`makeCriterion(type)`**: Stash's own
  factory, on the instance, returning a properly constructed criterion
  for that list's mode. The criterion is built by Stash even though its
  class is out of reach.

### 3. Two of the same list on one page is not a styling question

This is the one that cost a rebuild. The first design put the owned
page's own tab strip beside Stash's, hiding Stash's with CSS. Our tab
pane came back as an **empty div** with Stash's holding 84,595
characters, and no error anywhere.

The cause is in Stash's own `useLocalForage`. It starts one load per key
behind a module-level `Loading[key]`, and a second consumer that mounts
DURING that load initialises its own `loading` to `true` and then never
runs the effect that would clear it, because that effect's guard is
`if (!loading && !Cache[key])`. Its `loading` stays true for the life of
the component. `FilteredSceneList` returns null while
`sidebarStateLoading`, so the loser of that race renders an empty pane,
permanently and silently.

Even without that bug the arrangement is wrong: two `Filtered*List`s
with the same `view` and `alterQuery` both own the URL query string, the
saved per-view filter and the pager.

---

## What shipped

`pages-studio/`, a Vite + React + TypeScript subfolder with its own
build, emitting one IIFE `dist/refract-studio.js` and one
`dist/refract-studio.css`, both committed. `react` and `react-dom`
resolve at build time to shims that read `window.PluginApi.React`, so
the bundle runs on Stash's single React instance. The rest of the repo
keeps its no-build law.

**One registration that ships, and one that does not.**

- `patch.instead("StudioPage", ...)` is the page, gated on
  `refract.ownStudioPage`. On a Stash older than the floor the name is
  never called, so the registration costs nothing, the theme's patched
  page keeps the route, and the bundle warns once: `StudioPage not
  patchable on this Stash (needs newer than 0.31.1, stashapp/stash
  #6967)`. That check is made from the studio page, which is the one
  moment the Studios chunk has loaded and the registry can be asked
  honestly; at boot the answer is always "not yet".
- `patch.instead("StudioDetailsPanel", ...)` is a **development-only**
  mount, gated on `refract.studioPageDevMount`, a key `refract.js` never
  writes and no user has set. It exists so the page can be looked at and
  measured against the theme's on the real library today, and it is what
  the geometry tables below were taken through. That point IS live on
  v0.31.1, renders exactly once per studio page, is handed the whole
  `StudioDataFragment` as a prop, and sits inside every provider the page
  needs. What it is not is the right PLACE: it renders deep inside
  `.studio-head`, inside a Bootstrap column inside a row inside the
  header being replaced.

  `createPortal` separates those two questions. The component tree stays
  under Stash's fiber with its state and context intact; the DOM lands in
  a container appended to `#studio-page`. That is the settings panel's
  pattern exactly (`RefractInterfacePortalHost`), which exists for the
  same reason. `#studio-page` is a Bootstrap `.row` and therefore a flex
  container, so the band's position is `order: -1` rather than a DOM
  insertion between nodes React owns.

On the development mount the page draws **the band only** and leaves
Stash's tab strip and lists exactly where they are (finding 3). On the
page override it owns the tabs too, because Stash's are not rendered at
all.

**Edit is free on this host, and the door is a click, not a keystroke.**
Stash renders `StudioDetailsPanel` only when it is not editing, so our
host unmounts the moment the form opens and re-mounts when it closes;
there is no three-valued mode to document, which is the one place this
page is simpler than the performer page. The performer lane's
`Mousetrap.trigger("e")` does NOT work here: measured, the button
clicked, the form never opened, no error. `Studio.tsx` binds `e` to
`toggleEditing`, but so does every `Filtered*List` on the page ("edit
selected"), Mousetrap keeps one handler per key, and the list mounts
last, so the binding that answers is the list's, which no-ops without a
selection. The owned Edit forwards its click to Stash's own
`.details-edit .btn.edit` instead, which is the theme's established
pattern (leave the native control where React put it, forward the
click). Mousetrap remains the fallback.

**refract.js** gained the key `refract.ownStudioPage`, its entry in
`REFRACT_SYNC_KEYS`, the switch "Owned studio page (preview)" in
Settings > Interface > Refract, and one gate: `refractEpContext()`
early-returns while `body.refract-owned-studio` is set. That is one line
rather than four, because `injectEntityScope`, `injectEntityKin`,
`setupEntityBand` and `capEntityRelationRows` all ask it first, and
`setupEntityBand` already treats a null context as "take the class back
off", which is the correct stand-down. Tag pages are unaffected: the
class is only ever set by the studio page's own component.

---

## The data finding: the scope control needs no query

`StudioDataFragment` already carries every count twice, at depth 0 and
at depth -1 (`scene_count_all`, `image_count_all`, `gallery_count_all`,
`performer_count_all`, `group_count_all`), and Stash hands the page all
of them. So the two figures the scope control exists to show come
straight out of the props.

The theme has to ask the server for them, because from the DOM there is
no other way to know what the other scope would show:
`refractEpFetchCounts` issues a `{ own: findScenes(...) all: findScenes(...)
kids: findStudio { child_studios } }` per entity. The owned page's only
query is `RefractStudioChildCounts`, which asks for
`child_studios { id scene_count }` and nothing else, because ranking the
network is the one thing the fragment cannot answer
(`child_studios { id name image_path }`, no counts).

Net today, counted at the network layer on studio 464: patched issues 30
GraphQL operations, owned issues 31, because the theme's own query still
runs from the shipped refract.js. **Once the gate ships it is 30 against
30**, with the owned page's request smaller and its counts correct on
first paint instead of after a fetch.

Two fragment fields arrive after v0.31.1 and are read through a
fallback, never assumed: `scene_marker_count` and `o_counter_all`.

---

## Measured: geometry, patched against owned

Studio 464, 1600x1000, dark, `[x y w h]`. Landmarks measured the same
way on both pages.

| Landmark | Patched | Owned | Delta |
|---|---|---|---|
| `#studio-page` | 12, 76.8, 1576 | 12, 76.8, 1576 | 0 0 0 |
| band | 27, 76.8, 1546, h 398.5 | 27, 76.8, 1546, h 418.4 | 0 0 0, **h +19.9** |
| mark plate | 45.5, 91.8, 280, 46.6 | 45.5, 91.8, 280, 46.6 | 0 0 0 0 |
| name | 339.5, 90.8, 114.9, 34 | 339.5, 91.8, 114.9, 33.6 | 0, +1.0, 0, -0.4 |
| name icons | 513.3, 96.1, 155.9 | 471.2, 95.3, 161 | **x -42.1** |
| rating group | 45.5, 138.3, h 21 | 45.5, 138.3, h 21 | 0 0 0 |
| scope control | 45.5, 166.3, 1509, 53.9 | 45.5, 166.3, 315, 53.9 | 0 0, **w -1194**, 0 |
| scope segment | 45.5, 166.3, 154, 53.9 | 45.5, 166.3, 154, 53.9 | 0 0 0 0 |
| read-outs | 45.5, 227.3, 1509, h 34.3 | 45.5, 227.3, 224, h 56.5 | 0 0, **w -1285, h +22.2** |
| network grid | 45.5, 295.9, 1509, 109.4 | 45.5, 318, 1509, 109.4 | 0, +22.1, 0, 0 |
| network cell | 46.5, 296.9, 250.3, 53.2 | 46.5, 319, 250.3, 53.2 | 0, +22.1, 0, 0 |
| action row | 45.5, 417.2, 1509, 43 | 45.5, 439.3, 1509, 40.9 | 0, +22.1, 0, -2.1 |
| tab strip | 27, 487.1, 1546, 36.6 | 27, 507.1, 1546, 36.6 | 0, +20.0, 0, 0 |
| tab pane | 27, 535.6, 1546 | 27, 555.6, 1546 | 0, +20.0, 0 |

**Every x and every width matches to the pixel, and everything above the
read-out plate matches vertically to the pixel.** The +22.2 from the
plate downward is one deliberate change, below. Zero console errors,
zero uncaught, no horizontal overflow.

### Four deliberate differences, each measured

1. **The read-outs are eyebrow tiles in a plate, not Stash's two-column
   label-and-value rows.** That is the +22.2. The reason is the grid 60px
   below them: the network is already a plate of eyebrow-over-value
   cells, so the patched page puts two tables in two vocabularies on one
   surface. One vocabulary is the whole argument for owning the entity
   pages (the map's slice 4: "audit D2/D3/D4 seams closed by
   construction").
2. **A single read-out plate hugs its content**: 224px wide rather than
   1,509. Most studios here are that case, because a Stash ID is the only
   field 2,401 of them carry, and the theme's own phase-3 pass measured
   exactly this failure at "a 1,009px box holding 187.91px of ink".
3. **The name-icon cluster starts 42.1px earlier**, because the patched
   title reserves a 40.5 x 33.5 slot between the name and the icons for
   Stash's collapse chevron, which this page does not draw (see the
   inventory below). The owned title has one gap and it is `--gap-sm`.
4. **There is no "Sites" read-out.** It was built, measured on the page
   and taken out: the scope segment already reads "With all 21 sites",
   the network disclosure reads "All 21 sites", and the tab strip carries
   the count. A fourth statement of one number is 6.22 rule 1.

The scope control's WRAPPER is 315px rather than 1,509: the two segments
are identical to the pixel and the box around them hugs them instead of
spanning the band. Nothing is painted differently at 1600; it matters
between 1200 and 600, where the theme's full-width wrapper stretches each
segment to 422px at 968 and 342px at 807 and the owned pair stay at the
9rem the narrow step gives them. Two 126px pills side by side are the
same object the wide page draws at 154; a 422px pill is mostly air.

### Two numbers reproduced deliberately

Both are the theme's, and neither is this migration's to change on one
page only:

1. The band's own padding, 14 vertical and 17.5 horizontal plus a 1px
   rim, which puts the content edge at 45.5 and everything below on it.
2. The action row at the FOOT of the band under a hairline, 11.9px of
   margin and 11.9px of padding, which is where Stash's
   `DetailsEditNavbar` sits and where the theme leaves it. The performer
   band moved its action row to the top right; the studio page's did not
   move, and reproducing that is what keeps the two entity pages
   recognisably the same object.

### A live defect in the theme, found and not fixed from here

`18_entity_pages.css` phase 3 states the rule "the strip starts where the
content starts" and sets `padding-left: 1.25rem` on
`.studio-tabs > .nav-tabs`. On the live page that rule LOSES: the
strip's computed padding is `2.8px` on all four sides, so the first tab
sits at x=29.8 against a band content edge of 45.5 and the page still
has the two left edges that pass was written to close. A live 7.20
instance. The owned page carries the corrected rule for the strip it
draws itself; the strip on this host is Stash's and is untouched, so the
number above is the theme's unchanged.

---

## Measured: every width, both modes

Studio 464, dark, owned against patched, `[x y w]` unless stated.

| Width | band `[x y w h]` | mark | name | scope | network | tab strip |
|---|---|---|---|---|---|---|
| 1440 | 0 0 0, h +19.9 | 0 0 0 0 | 0 +1 0 | 0 0, w -1034 | 0, +22.1, 0, 0 | 0, +20.0, 0, 0 |
| 968 | 0 0 0, h +18.9 | 0 0 0 0 | 0 +1 0 | 0 0, w -611.5 | 0, +21.1, 0, 0 | 0, +19.0, 0, 0 |
| 807 | 0 0 0, **h -8.1** | 0 0 0 0 | -3.5 +3.2 0 | 0, **-29.2**, w -450.5 | 0, **-8.2**, 0, 0 | 0, **-8.2**, 0, 0 |
| 600 | 0 0 0, **h -3.9** | 0 0 0 0 | +20 +3.2 0 | 0, **-30.6**, 0 | 0, **-9.6**, 0, 0 | 0, **-9.6**, 0, 0 |
| 390 | 0 0 0, **h -29.8** | 0 0 0 0 | +27 -9.0 0 | 0, **-31.3**, 0 | 0, **-27.4**, 0, -2.4 | 0, **-29.8**, 0, 0 |

No horizontal overflow at any width in either mode.

x and width match at every step for the band, the mark, the network grid
and the tab strip, and the mark matches to the pixel in all four
dimensions at every step. The name's x differs below 600 for the same
reason it does at 1600: the centred title has one fewer control in it.
**At 807 and below the owned band is SHORTER than the patched one** (by
8.1, 3.9 and 29.8), so the +22.2 the read-out plate costs at 1600 is
paid back by the narrow steps and the phone gets 29.8px more of its
scene grid above the fold.

The steps are the theme's own, reproduced rather than re-decided, and
two of them were corrected to match after the first pass measured them
apart: the mark keeps its 280px track to 900 and then becomes a 112px
badge (one step, not two), and the grids drop to two tracks at 768 with
the network capped at six cells there, not at 820 and 420. The name
keeps `--fs-2xl` all the way down, also the theme's.

At 390 the tab strip renders 366px wide from x=27 inside a 390 viewport,
3px past the right edge. That is Stash's strip on this host and the
patched page does the same; the performer lane found the identical
number on its own page.

### Contrast, from rendered pixels

Screenshot, modal colour of the element's PARENT box (the surface it
stands on), the element's own computed `color` composited onto it. Never
`backgroundColor` (7.18), and never the element's own box: a 28px
600-weight name in a 115x34 box has more ink pixels than ground pixels,
and sampling its own box reported the name at **1.24:1** on a page that
reads perfectly. Floors are 4.5:1 reading, 3:1 secondary.

| Element | Dark | Light | Light + yellow |
|---|---|---|---|
| Name | 16.34 | 16.15 | 16.23 |
| Scope label, chosen | 6.51 | 9.82 | 9.40 |
| Scope value, chosen | 14.61 | 14.56 | 14.76 |
| Scope label, other | 5.89 | 6.92 | 6.92 |
| Scope value, other | 5.89 | 6.92 | 6.92 |
| Tile label | 6.15 | 6.82 | 6.82 |
| Tile value | 15.56 | 15.99 | 15.99 |
| Stash ID pill | 14.35 | 14.43 | 14.43 |
| Network label | 6.24 | 6.95 | 6.95 |
| Network disclosure | 7.45 | 11.36 | 10.66 |
| Network key | 6.15 | 6.82 | 6.82 |
| Network figure | 15.56 | 15.99 | 15.99 |
| Edit | 6.70 | 10.21 | 10.74 |
| Auto tag | 15.03 | 16.48 | 16.49 |
| Delete | 6.54 | 7.76 | 9.30 |

The three buttons are sampled against their own fill; everything else
against its parent surface. The yellow column is DESIGN_SYSTEM 3.9's
binding case, measured with `body.refract-yellow` asserted live rather
than assumed. Nothing is below 5.89.

Screenshots: `shots/p1-band-464-1600-dark.png`,
`shots/p4-band-464-1600-light.png`, `shots/p4-band-464-390-dark.png`.

---

## Measured: what it costs

Three cold loads per page per studio, medians. The instruments are
installed in a prescript before the page's first script, so all three
answer from navigation: `MutationObserver` wrapped to count callbacks
and total handler time, a `PerformanceObserver` for long tasks, and a
rAF poll for the moment the band is complete in either vocabulary. Style
recalculation is the CLAUDE.md probe unchanged.

### Studio 464

| Metric | Patched | Owned |
|---|---|---|
| Observer handler time, total (ms) | 16.9 | 16.0 |
| Observer callbacks | 295 | 278 |
| Band complete (ms from navigation) | 366.8 | 380.6 |
| DOMContentLoaded (ms) | 83.9 | 92.7 |
| Style recalc, 30 passes (ms) | 498.3 | 521.0 |
| Long tasks / total ms | 1 / 69 | 2 / 168 |
| Nodes under `#studio-page` | 1,144 | 1,238 |
| GraphQL operations | 30 | 31 |

### Studio 458, 73 children

| Metric | Patched | Owned |
|---|---|---|
| Observer handler time, total (ms) | 9.8 | 8.9 |
| Observer callbacks | 204 | 219 |
| Band complete (ms) | 432.9 | 396.7 |
| Style recalc, 30 passes (ms) | 161.8 | 165.9 |
| Nodes under `#studio-page` | 150 | 240 |

**Reading these honestly, and the caveat that governs all of them.**

The theme's injectors are STILL RUNNING on the owned page in every row
above. `themeInjectors` counted 14 injected nodes on 464 and 12 on 458
during every measured run, because the gate lives in this lane's
`refract.js` and the deploy directory is a shared resource that belongs
to another lane: it deploys from a committed tree after merging every
lane, per CLAUDE.md's protocol. **So these are the cost of running both
pages at once, which is the worst case and is nobody's shipping
configuration.** What the gate removes, and what cannot be measured from
here, is `injectEntityScope`, `injectEntityKin`, `setupEntityBand` and
`capEntityRelationRows` on every observer tick, their 12 to 14 injected
nodes, and their GraphQL round trip.

And the honest headline even so: **the performer lane's 88 to 91%
observer saving is not available on this page, because the cost was
never there.** The performer header pays 194ms on a small performer;
this page's four entity injectors pay 16.9. The studio page's win is not
observer time. It is the round trip, the injected scaffolds arriving
after first paint, and the class of fault that comes from restyling
somebody else's markup: the two left edges that a shipped rule failed to
close, the `clear: left` on six selectors plus an `inline-flex`
correction to make `clear` apply at all, and the empty read-out row that
nothing on the page could shrink.

The node count is 94 higher under the page and that is the honest cost
of this host: Stash's header is rendered and hidden rather than never
rendered. On a Stash with the `StudioPage` override it is not rendered
at all.

---

## The gate, on a Stash that has the patch point

The measurements above are through the development mount on the real
library, which is where the geometry has to be checked because that is
where the theme's page is. Everything the development mount cannot
exercise, because it does not own the tabs, is checked here instead: a
`stash-dev.exe` built from `stash-fork/ui/v2.5/build` on :9992, with its
own config dir and a throwaway database seeded to six studio shapes that
reproduce the ones the real library has. Nothing on the user's instance
was written at any point, and the tag lane's fixture on :9994 was not
touched.

| Fixture | shape it stands in for |
|---|---|
| 1 Meridian Pictures | Brazzers: a 5.3:1 wordmark, 22 children, 4 own scenes against 88, two aliases, ten urls, a Stash ID |
| 23 Ferrule Group (Network) | TeamSkeet: 20 children, **zero** scenes of its own |
| 44 Fanbase | OnlyFans: no logo, no children, an o count |
| 45 junex | lilijunex: a 1.9:1 mark, no children |
| 46 SG-Reels | SG-Video: the sparse case, nothing at all |
| 47 One By Day | 1By-Day and Lez Poo: a parent, a description long enough to clamp, two tags, two aliases |

**The override mounts and owns the whole page.** `PluginApi.components`
holds 116 names there including `StudioPage`; our root is
`#studio-page.refract-sr`, and Stash's own `.detail-header` and
`.detail-body` are not in the DOM at all (0 and 0, against 1 and 1 on the
development mount). Zero console errors.

**All six tab panels render**, which is the thing the development mount
could never show:

| Tab | pane | cards | toolbar | URL |
|---|---|---|---|---|
| Scenes | 1 child | 4 | yes | `/studios/1/scenes` |
| Galleries | 1 child | 0 | yes | `/studios/1/galleries` |
| Images | 1 child | 0 | yes | `/studios/1/images` |
| Performers | 1 child | 4 | yes | `/studios/1/performers` |
| Groups | 1 child | 0 | yes | `/studios/1/groups` |
| Subsidiary Studios | 1 child | 22 | yes | `/studios/1/childstudios` |

**The scope control drives the lists natively**, because on this path the
page owns them: clicking "With all 22 sites" moves the tab counts from
Scenes 4 / Performers 4 to Scenes 88 / Performers 6 and the grid from 4
cards to a full page of 40; clicking back restores both. No proxy, no
DOM read, no `#showSubContent`.

**Geometry on the development Stash, patched against owned, studio 1,
1600x1000, dark**, `[x y w h]`:

| Landmark | Delta |
|---|---|
| `#studio-page` | 0 0 0 |
| band | 0 0 0, h +47.5 |
| mark plate | 0 0 0 0 |
| name | 0 +1.0 0 -0.4 |
| name icons | x -42.1 |
| rating group | y +27.5 |
| scope control | y +27.5, w -1194 |
| read-outs | 0, +27.5, w -1285, h +22.2 |
| network grid | 0, +49.6, 0, 0 |
| action row | 0, +49.6, 0, -2.1 |
| tab strip | 0, +47.5, 0, 0 |
| tab pane | 0, +47.5, 0, **h 0** |

Every x and every width matches. The tab pane's height is identical,
which is the strongest single statement available about the panels: the
same list, in the same box, from a different parent.

**A fifth deliberate difference, visible only here** because Brazzers has
no aliases and Meridian does: the alias chips sit BELOW the mark, with
the record, and the patched page puts Stash's alias run BESIDE the mark
in the space left over next to it. That is 27.5px of the vertical delta.
The theme's own phase-3 pass clears `.detail-group`, `.details-edit`,
`.quality-group` and `.rating-stars` past the float and says why: "the
name is the only thing that sits beside the mark, which is what a mark is
for". It never added the alias row to that list. The owned page applies
the rule the theme wrote.

**Widths, owned against patched, all five:**

| Width | band x/y/w | mark x/w | tab strip x/w | overflow |
|---|---|---|---|---|
| 1440 | 0 0 0 | 0 0 | 0 0 | none |
| 968 | 0 0 0 | 0 0 | 0 0 | none |
| 807 | 0 0 0 | 0 0 | 0 0 | none |
| 600 | 0 0 0 | 0 0 | 0 0 | none |
| 390 | 0 0 0 | 0 0 | 0, **w -30** | none |

At 390 the patched strip renders 366px wide from x=27 inside a 390
viewport, 3px past the right edge; the owned strip renders 336 and fits,
because on this path it is ours and carries the inset the theme's own
rule intended and lost. The performer lane found the identical number on
its own page.

**Edit, and the second thing the development mount could not show.** On
the override Stash's action row is not rendered, so there is no button to
forward a click to, and `Mousetrap.trigger("e")` is answered by whichever
`Filtered*List` bound the key last: measured, the button clicked and the
form never opened. The page therefore hands over the way the performer
lane's does, with a two-valued mode: `view` (ours) and `stash` (Stash's
own page, rendered as a CHILD element, never by calling `next` inline),
and an effect that clicks the real Edit button once Stash's row is in the
DOM. Measured after the fix: the form opens with 22 inputs, the band is
gone and the body class is dropped. Leaving edit leaves Stash's page in
view mode until the next navigation, which is the accepted cost and the
same one the performer lane documented.

There is no third mode. Stash's studio action row carries nothing the
owned one does not: no Merge, no Submit draft. The performer page needed
a "More actions" door for those three; this page needs none.

**One defect the fixture found that the real library could not.** The
subsidiaries panel threw `TypeError: this.value.map is not a function`,
caught by our own boundary, which handed the whole route back to Stash's
page. `StudiosCriterion` holds `{ items, excluded, depth }` because it
can be scoped by depth; `ParentStudiosCriterion` holds a plain array
because a parent has no depth. Two criteria that look alike from the
outside is exactly why the criterion object is built by Stash's
`makeCriterion` and not by us, and the value still has to match. The
error boundary doing its job is the other half of that measurement.

Screenshots: `shots/dev-1-1600-dark.png` (the whole owned page, tabs and
list included), `shots/dev-1-1600-light.png`,
`shots/dev-47-record-dark.png`, `shots/dev-1-390-dark.png`.

---

## The sparse case, and the empty states

Studio 50 (SG-Video): no logo, no children, no rating, no aliases, no
description, no tags, no Stash ID, no o count, 209 scenes. The page
draws the name, the three name icons, the quiet rating control and the
action row. **No mark plate, no veil, no scope control, no read-out
plate, no description row, no tag row, no network grid, and zero tiles
with an empty value.** Zero console errors.

Three of those are rules rather than accidents:

- The mark is not drawn when Stash answers with its placeholder (516 of
  2,401 studios), because a 280 x 105 plate around a 40px glyph reads as
  a broken box rather than an absent one (6.22 rule 1).
- **The veil is not drawn either.** Its job is to tame the blurred mark,
  so a band that is only its floor does not get darkened; that keeps a
  markless studio a surface rather than a hole. Floor-led means the floor
  can stand alone, which is also what makes lite mode and
  `prefers-reduced-transparency` one line each.
- The rating control is quietened to 0.4 while it holds nothing and
  returns to full strength on hover, on focus and the moment a rating
  exists. Measured: 1 of 2,401 studios here is rated and none is
  favourited, so on 2,400 pages Stash's control is five identical grey
  placeholders. It is never removed, because rating a studio has to stay
  possible (P6). The theme does this with a `:has()` on Stash's
  star-fill classes; here the page knows the rating, so it is a class.

Screenshots: `shots/p5-sparse-50-1600-dark.png`,
`shots/p2-network-458-1600-dark.png`.

---

## The controls that write, exercised without writing

A prescript guard counts and refuses every mutation, so the four
controls could be clicked on real studios without touching the database.

| Control | Mutation attempted |
|---|---|
| Favourite | `StudioUpdate` |
| Organised | `StudioUpdate` |
| Rating (third star) | `StudioUpdate` |
| Auto tag | `MetadataAutoTag` |

After all four the band is intact and `.refract-sr-quality .rating-stars`
is still there: the static-single-child contract holds through a refused
write. Checked afterwards against the database: 464, 458, 347, 1839, 50,
756 and 49 all still read `favorite: false`, `organized: false`,
`rating100: null`. The server UI config holds neither this lane's key
nor any other lane's preview key. Nothing was written at any point.

### The scope proxy, and the edit round trip

Clicking the "With all 21 sites" segment sets Stash's own
`#showSubContent` to checked and the Scenes tab count moves from 12 to
980; clicking back unsets it. Stash's own switch row is hidden only
while `body.refract-sr-has-scope` says the proxy is up, so any failure
leaves that control on screen rather than leaving the page with no way
to change scope at all.

Reading one boolean off `#showSubContent` is the single place this page
looks at Stash's DOM, and it is a documented exception to the template's
rule 4: Stash keeps that answer in a `useState` inside its own
`StudioTabs`, reachable from nothing. It is an event listener plus a
bounded read, never a poll.

Edit: the owned button opens Stash's form (19 inputs, the theme's edit
restyle applied, the body class dropped and Stash's header un-hidden);
Cancel returns to the owned band with the network grid and the scope
control intact. Zero console errors on both legs.

---

## The element inventory, against Stash's page and the theme's

Every field in `StudioDataFragment` and every control in Stash's header.

| Stash draws | Owned page |
|---|---|
| `image_path` as a logo plate | same, and not drawn for the placeholder (the theme already does this) |
| name | same |
| `FavoriteIcon` | built, same mutation |
| `OrganizedButton` | built, same mutation |
| `ExternalLinkButtons` | Stash's own component, so the theme's brand-glow rules and any patch on it still apply |
| `ExpandCollapseButton` | **dropped**, see below |
| `AliasList` (a comma run) | alias chips, from the same array |
| `RatingSystem` in `.quality-group` | Stash's own component in a `.quality-group` whose React children never change |
| `OCounterButton` when non-zero | an "O count" read-out that follows the scope. Stash's own condition reads `showAllCounts && o_counter_all`, and `o_counter_all` is not in the v0.31.1 fragment, so with sub-studio content on Stash shows nothing: measured on OnlyFans, which has 55 |
| `details` | the Description row, clamped to six lines |
| `urls` as a full-width list of raw hrefs | **not drawn.** The theme already hides it (`18_entity_pages.css` rule 1); the icon dropdowns carry all of them, verified on Brazzers' ten |
| `parent_studio` | the "Part of" read-out, a link, verified on 1By-Day |
| `tags` via `TagLink` | Stash's own `TagLink` |
| `stash_ids` via `StashIDPill` | endpoint pills linking out |
| `custom_fields` via `CustomFields` | Stash's own component, memoised on the JSON, inside the read-out plate |
| `child_studios` behind the last tab | the ranked network grid, capped at 12 with a disclosure, ALSO still behind the tab |
| `#showSubContent` switch | the two-count scope control, forwarding to that switch |
| `DetailsEditNavbar`: Edit, Auto tag, Delete | all three, Edit forwarding to Stash's own button |
| `CompressedStudioDetailsPanel` (sticky) | dropped; the theme already hides it |
| `BackgroundImage` | dropped; the band paints its own ground |
| the six tab panels | Stash's own, untouched, on this host |

**Nothing Stash shows becomes unreachable**, with one subtraction:

- **The collapse chevron.** It is a live 40.5 x 33.5 control on Stash's
  studio page, and DESIGN_SYSTEM section 8 settles the collapse
  subtraction for the performer page only. It is dropped here anyway,
  and the reason is stronger than "no design exists": on v0.31.1
  `StudioDetailsPanel` destructures `({ studio, fullWidth })` and never
  reads `collapsed` at all, so the toggle's only effects are the
  `collapsed` / `full-width` classes on Stash's own `.detail-header` and
  the `fullWidth` prop on Stash's own detail group. The owned page
  renders neither. It is named in the switch's help text along with the
  background-image setting.

**Patch points the owned page no longer calls**: `StudioDetailsPanel`
itself, on the owned path. A plugin patching it loses its hook there.
The map's mitigation for the performer equivalent (a setting that also
renders Stash's panel) is not built here either.

---

## Where this leaves the page

Live behind `refract.ownStudioPage` in Settings > Interface > Refract,
default off, mirrored to the server like every other preference, read on
every render so it takes effect on the next navigation with no reload.
Off, a missing component, another plugin holding the patch point, or a
throw inside our own tree all end in Stash's component rendering and the
theme's DOM restyle taking it, which is what ships today.

**One defect this lane shipped and caught by measuring.** With the flag
OFF, the first version of the panel host wrapped its whole return in
`PortalHost`, which renders null when inactive, so Stash's detail group
was deleted on every studio page whose owner had the switch off. Measured
as zero `.detail-item` elements on a page with a Stash ID to show. The
template's rule is that every path which is not ours renders the
original; the disabled path is the one most likely to be forgotten.

**Open, in the order they matter.**

1. **The refract.js gate is committed and not deployed.** Until it ships,
   the development mount on the real library pays for both pages: the
   theme's four entity injectors still run and its scope query still
   fires. Every cost number above is that worst case. The deploy
   directory is shared and belongs to another lane. On the page override
   the question does not arise, because there is no `.detail-header` for
   those injectors to find.
2. **The page cannot reach anyone until Stash ships #6967.** The switch
   is there and the bundle is there; on every released Stash the
   override is never called. What a user on v0.31.1 gets is the theme's
   patched page and one line in the console saying why.
3. **Stash's rating keybinds are not rebound**, as on the performer page:
   `useRatingKeybinds` is not exported. `f` (favourite) is bound; `c`,
   `g` and `m` belong to the tabs and are bound only when the page owns
   them.
4. **A plugin that patches `StudioDetailsPanel` loses its hook** on the
   owned path.
5. **Two Stash settings stop applying here**: the details collapse and
   the studio background image. The switch's help text says so.
6. **Nothing is in `refract.yml`.** The bundle ships from the development
   plugin only; moving it into the theme's manifest is a release decision
   and belongs to whoever ships.
7. **The theme's own tab-strip inset rule loses the cascade** and leaves
   the entity pages with two left edges. Found here, not fixed from here.

## What the template got wrong for this page, collected

- **StudioPage, TagPage and GroupPage are not patch points on v0.31.1.**
  Only `PerformerPage` is. The template's list is a develop list.
- **No studio tab panel is a registered component**, on either tag, so
  "the tab panels from Stash's components" is not available for this
  surface. The panels are reimplementable through `Filtered*List` plus
  `ListFilterModel.makeCriterion`, which is the finding that makes an
  owned studio page possible at all.
- **"Compose Stash's components into your layout" has a limit the
  template does not name**: a component that owns list state cannot be
  rendered twice on one page, and on this Stash the second instance does
  not fail loudly, it renders an empty box forever.
- **`Mousetrap.trigger("e")` is not a reliable door to edit** where a
  `Filtered*List` is mounted, which is every entity page. Forward the
  click to Stash's own button.
- **Sample contrast from the parent surface, not the element's own box.**
  A large bold string is mostly ink, and the modal pixel of its own box
  is the ink: the name measured 1.24:1 on a page that is fine.
- **A page whose patch point is not in a release cannot be gated on the
  real library alone.** The template assumes the surface can be opened;
  this one could not, and the answer is a development Stash with a seeded
  fixture plus a development-only mount for the geometry comparison,
  which is the shape the tag lane arrived at independently. Two mounts
  means two edit doors and two scope owners, and both differences are
  real rather than incidental: the one that owns the tabs owns the scope
  and needs a hand-over for edit; the one that does not owns neither.

---

## Polish, 2026-09-06: the console said two things and one was false (lane polish-1)

On v0.31.1 with the switch on, the bundle printed both of these:

```
[refract-studio] StudioPage not patchable on this Stash (needs newer than
  0.31.1, stashapp/stash #6967). The theme's patched studio page is in use.
[refract-studio] owns the studio page through StudioDetailsPanel
```

The theme's patched studio page was not in use: the owned page had just
mounted through the panel door. The warning was gated on `StudioPage`
being absent, which on the running release is always, including every
time the second door carried the page.

There are two doors, so the warning belongs to the case where neither
opened. It is now skipped when the development mount is on (that key is
read from localStorage and is settled on the first render, so it cannot
fire ahead of the capability poll and then be contradicted by it), and
the door line names the door and carries the version fact that used to
arrive as the contradicting warning.

Measured on studio 464 at 1440, dark, the lane's own dev bundle, the
write guard on and every preview key seeded explicitly.

Switch on, panel door on, which is this Stash:

```
info  [refract-studio] owns /studios/464
info  [refract-studio] mounted through StudioDetailsPanel, because
      StudioPage is not a patch point on this Stash (needs newer than
      0.31.1, stashapp/stash #6967)
```

`body.refract-owned-studio` present, no warning, no console error the
page did not already have.

Switch on, panel door off, which is neither door:

```
warn  [refract-studio] StudioPage is not a patch point on this Stash
      (needs newer than 0.31.1, stashapp/stash #6967) and the
      StudioDetailsPanel mount is off, so the theme's patched studio page
      is in use.
```

`body.refract-owned-studio` absent, which is what that sentence claims.

**A second warning appears in that run and is not from this build.** The
lane's bundle is loaded beside the theme's deployed one, so with the
panel door off the lane's host renders `next`, which is the theme's copy
of this same host, which prints its old message. The old wording is not
in this source or this dist any more (`grep "not patchable"` finds it
only in the deployed theme), and one bundle ships, so the release prints
one line.
