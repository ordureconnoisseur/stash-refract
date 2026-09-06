# Owned tag page: build log

The lane that stops patching Stash's DOM on the tag page and renders it
instead. Follows `docs/briefs/owned-pages/LANE_TEMPLATE.md`; read that
first, and the performer lane's `BUILD_LOG.md` beside it, which is the
reference implementation this copies.

Worktree `Projects\stash-refract-tagpage`, branch `owned-tag`, off
`entity-pages` at 5362ca6.

## Environment as measured, 2026-09-06

| Fact | Value | How |
|---|---|---|
| The user's Stash | v0.31.1 / 4de2351e | `{ version { version hash } }` on :9998 |
| Fixture Stash | a development build serving `stash-fork/ui/v2.5/build`, port 9994 | its own config and database under this session's scratchpad, `tag-lane/fixture` |
| Theme build measured | deploy fingerprint `88b3b5e90f23` on the real server; the fixture carries this lane's own `refract.js` and `css/*` | `stamped.sh` prints the fingerprint before every run |
| Probe port | 9229 | private copy of `probe.js` + `stamped.sh` in this session's scratchpad |
| Dev plugin | `C:\Users\ethork\.stash\plugins\refract-tag-dev\` | `pages-tag/deploy-dev.sh`, then `mutation { reloadPlugins }` |
| Write guard | on every run, extended with `tagUpdate`, `tagDestroy`, `tagCreate`, `metadataAutoTag` | `{ configuration { ui } }` on both servers after the sweep: neither carries `refract.ownTagPage` nor any other lane's preview key |

The theme's own deploy directory was never written from this lane.

---

## Phase 0: the override point does not exist yet, and neither do the panels

This phase ran long, because what it found stops the page mounting the way
the template describes. Both findings are verified against source, not
inferred.

### 1. `TagPage` is not a patch point on any released Stash

`patch.instead("TagPage")` needs `Tag.tsx` to wrap its page in
`PatchComponent`. It does on develop. It does not on v0.31.1, which is
the newest release and the server running here.

- Scanning the whole `v0.31.1` tree for `Patch(Container)?Component("...")`
  finds **153 names**, and `TagPage`, `StudioPage` and `GroupPage` are not
  among them. `PerformerPage` and `ScenePage` are, which is why the
  performer lane's mechanism worked.
- `git show v0.31.1:ui/v2.5/src/components/Tags/TagDetails/Tag.tsx` contains
  the string `Patch` zero times.
- The commit that adds all three is `3050d900`, "New: Make StudioPage,
  TagPage, GroupPage Patchable (#6967)". `git tag --contains 3050d900` is
  empty: it is in no release.
- `register.route("/tags/:id")` cannot reach the page either, for the same
  reason the performer route map gives: `App.tsx` renders one react-router
  v5 `<Switch>` whose non-exact `/tags` route matches every tag URL and
  stops the walk long before `<PluginRoutes />`.
- `register.route(path, component, { override: true })`, which would answer
  this directly, is **also develop-only**: v0.31.1's `pluginApi.tsx` has a
  four-line `registerRoute` with no options argument at all.

Three mechanisms, none of them present. **This equally blocks the studio
and group lanes**, whose patch points arrived in the same commit.

The template lists `TagPage`, `StudioPage` and `GroupPage` among the
"verified patch points". They are verified against the develop checkout in
`stash-fork`, not against the server. That is the one thing the template
got wrong, and it is worth correcting there, because three lanes are
built on it.

### 2. The seven tag panels are registered on NEITHER Stash

The performer page composes five `Performer*Panel` components straight out
of `PluginApi.components`. The tag page has seven equivalents and **not one
of them is a `PatchComponent`**, on v0.31.1 or on develop:
`TagScenesPanel`, `TagImagesPanel`, `TagGalleriesPanel`, `TagGroupsPanel`,
`TagMarkersPanel`, `TagPerformersPanel`, `TagStudiosPanel`. Measured live
on the fixture, with `TagPage` itself present in the registry:

```
missing = [TagScenesPanel, TagImagesPanel, TagGalleriesPanel,
           TagGroupsPanel, TagMarkersPanel, TagPerformersPanel,
           TagStudiosPanel]
```

What IS registered on both, and is what each panel wraps:
`FilteredSceneList`, `FilteredImageList`, `FilteredGalleryList`,
`FilteredGroupList`, `FilteredSceneMarkerList`, `FilteredPerformerList`,
`FilteredStudioList`.

So the page renders those directly and rebuilds the twenty lines of filter
hook between them. The obstacle that looked fatal, and was not:
`useTagFilterHook` pushes a `TagsCriterion`, and neither that class nor its
option object is exported. `ListFilterModel` has a public
`makeCriterion(type)` that builds one from the mode's own criterion
options, and the model instance is what the hook is handed, so the
criterion is built by the filter itself. Its default modifier is already
`INCLUDES_ALL`, which is what Stash sets by hand.

`filter-hook.ts` keeps Stash's two variants apart rather than tidying them
into one. The markers panel builds a fresh criterion where the shared hook
overwrites in place; a saved filter behaving differently here than on
Stash's page is a difference a user would find and could not explain.

### 3. Nothing needs a query

`TagData` carries **every count twice**, once at depth 0 and once at
depth -1 (`scene_count` beside `scene_count(depth: -1)`), for all seven
types, plus parents, children, aliases, description, Stash IDs and custom
fields. The fragment is byte-identical on v0.31.1 and develop.

So the scope control and the tab counters read the props Stash already
handed the page and the owned page issues **no query of its own**. The
theme's patched page cannot: a DOM restyle has no access to the fragment,
so `refractEpFetchCounts` asks the server for the same two numbers on
every tag opened. Measured on the same tag, same load:

| | GraphQL requests |
|---|---|
| theme's page | 15, including `{ own: findScenes ... all: findScenes ... kids: findTag ... }` |
| owned page | 14, that query absent |

### 4. How the page was measured at all

Two ways, and both are in the record because they answer different
questions.

- **A fixture on the development build.** `stash-dev.exe` (already in this
  session's scratchpad, and the pattern another lane established) serving
  `stash-fork/ui/v2.5/build`, on port 9994, with its own config, its own
  database and its own plugin directory holding this lane's `refract.js`,
  `css/*` and bundle. `TagPage` is patchable there, so the page arrives
  **the way it ships**, and every geometry, contrast and cost number below
  is measured on that. Four tags seeded to the shapes the gate names.
- **A development mount on the real server.** `src/tag/DevMount.tsx`
  portals the page into the route beside Stash's own, from a host
  registered on a patch point v0.31.1 does have, so the page can be looked
  at on the real library today. It is gated on `refract.tagPageDevMount`,
  which the theme never writes, and it is deleted when Stash gains the
  override point. It is honest about what it cannot measure: Stash's own
  page still renders underneath, hidden, so node counts and observer time
  taken through it would be meaningless and are not reported from it.

**The fixture's tags, and why they are the real library's shapes.**

| | fixture | the real library |
|---|---|---|
| a parent with many children and scenes | tag 3, 34 children, 2 parents, 0 own scenes, 20 at depth -1 | tag 2628 "Performer Attribute", 300 children, 0 parents, **0 own scenes, 48,716 at depth -1** |
| one sub-tag, nothing anywhere | tag 41, 1 child, 0 scenes at either scope | the regression sweep's case |
| a leaf with an image | tag 43, 7 scenes, no relations | |
| the budget's stress case | tag 44, 140 children | tag 2629 "Scene Descriptor", 1,328 children |

Tag 2628 having nought of its own and 48,716 underneath is not an oddity,
it is what a taxonomy axis looks like, and it drove a design decision
below.

**Commit**: `38c62d9` (the bundle), `44df82e` (the switch and the
stand-down).

---

## Phase 1: the band

**What shipped.** The band, from `props.tag` alone.

- **The lineage sits above the name.** This is the one thing the page
  moves and the thing it is built around. A tag's parents are not a detail
  about it, they are what it means: this library runs a deliberate
  two-axis taxonomy where every tag hangs under Performer Attribute or
  under Scene Descriptor, and the same word under each is two different
  tags doing two different jobs. Reading that off the fourth row of a
  table below the name is reading it too late. Each parent is Stash's own
  `TagLink`, so the popover, the hierarchy glyph and the link are Stash's;
  a dot separates peers and one chevron, pointing down at the name, ends
  the run. That mark is the whole difference between this row and the
  sub-tag row below it: one is a direction, the other is a set.
- **The picture is a plate, not a hero.** 10rem, image capped at 8rem, on
  its own ground. The theme already ruled this and halved the width a
  studio logo gets, because at the full size the still was the brightest
  object on the page and louder than the tag's own name. It draws only
  where there is a real image: Stash answers with a placeholder marked
  `default=true`, and a repeated placeholder destroys the information an
  empty slot carries (6.22).
- **The band is a grid, not a float.** Stash floats the picture and the
  theme fights that with `clear: left` on five selectors, a definite width
  on the wrapper to stop SVG logos resolving to 22 x 22, and a
  `display: block` override on the row. Two grid tracks say the same
  thing, and the head cannot indent into the picture's column because it
  is not beside a float.
- **Backdrop: a floor, the picture blurred over it, a veil over that.**
  The floor is what makes this transferable to a tag at all. A portrait
  can carry a band on its own; a tag's picture is an arbitrary frame out
  of one of its scenes. With no picture the veil is switched off
  entirely, measured: over the floor alone it is a black wash that drops
  the band below the page it sits on, which is the opposite of what it is
  for.

**The insets are the theme's, reproduced.** 15 above, 18.5 each side, 22
below. They are Bootstrap's arithmetic rather than anyone's decision, and
reproducing them is what puts the head on this page at the same x as the
head on that one, to the pixel. Retiring them is a change to make on both
pages at once.

Screenshot: `shots/p1-parent-1600-dark.png`.

---

## Phase 2: the scope control

Two segments, each carrying its own count, so the choice states its own
consequence before it is made. Two things it does that the theme's cannot.

1. **The counts cost nothing** (phase 0.3).
2. **The figure follows the tab.** The theme's segments always count
   scenes. On a tag that holds images and no scenes both segments would
   read "0 scenes", which is the case its own guard then suppresses
   entirely: the control disappears from the one page where widening is
   the only thing that helps. Here each segment counts whatever the open
   tab holds, so it is always about what is on screen.

It draws only when there is something to choose between: at least one
sub-tag, and something to find at the wider scope. Measured on tag 41,
one sub-tag and nothing anywhere: `scope = null`, which is the regression
the theme's control learned to stand down from, reproduced by
construction.

**A third difference, and it is the one that matters most on this
library.** Stash opens a tag page at the wider scope only when
`showChildTagContent` is set. Tag 2628 has nothing of its own and 48,716
scenes underneath, so Stash's page opens with every tab empty and every
counter zero over a library that plainly holds the content. The owned page
opens wide when there is nothing else to show, and the scope control says
which side it is on the moment it is read. Measured on the fixture's
equivalent: visible tabs went from **one empty Scenes tab to Scenes 20 and
Performers 6**.

---

## Phase 3: the record and the tabs

- **Description**, at a measure (78ch) and a budget (six lines). It is
  drawn at all because the regression sweep found it was not: G4 in
  `HIDDEN_INVENTORY.md`, the tag page's Description hidden with nothing
  else on the page carrying it.
- **Sub-tags**, Stash's `TagLink` each, with a four-row budget and a
  disclosure. Overflow is measured rather than counted, because whether a
  run overflows depends on chip width and viewport: measured on the
  fixture's 140-child tag the run clips and the control appears; on the
  34-child tag it does not overflow at 1600 and no control is drawn.
- **Aliases**, the same object with a one-row budget.
- **Stash IDs** as endpoint pills. **Custom fields** as Stash's own
  `CustomFields`, memoised on the JSON of the map, so a plugin's DOM edit
  inside it is not reconciled away.
- **The chips are the house recipe** (6.7), restated in this bundle's own
  sheet with the numbers from `10_pills_badges.css` rather than joined to
  that file's `:is()` list, because the shared file belongs to the theme.
  Measured on both pages: `11.2px / 500 / 15.68px` on each, identical.
  Joining the list is a release decision for the overseer.
- **The tab strip** is composed from the seven `Filtered*List` components,
  `TabTitleCounter` in each title, react-bootstrap's `Tabs`/`Tab`
  `mountOnEnter unmountOnExit` as Stash sets them, inside Stash's own
  `detail-body > tag-body > tag-tabs` chain, which four of the theme's
  files style through. The URL contract `/tags/:id/:tab?` survives, with
  `history.replace` so tabs do not fill the back stack.
- **A tab with a zero count does not draw**, which is what the theme
  already does (`18_entity_pages.css:105`, classified COSMETIC in the
  regression sweep) and returns the moment the count is not zero,
  including when the scope control widens it. The open tab is the
  exception: a URL pointing at an empty tab still shows that tab.

**One defect this phase found, and it was invisible in the source.** The
seven lists live in seven lazy chunks and `mountOnEnter` means six of them
have never been imported when a tag page first paints. The capability
check originally required all seven at render time, so it answered "this
Stash cannot do it" on a Stash that could, every time, on the real
server. The gate is now the band's three components; the chunks are asked
for explicitly through `loadableComponents`, and the strip re-renders as
each list lands, with one console line naming any that never do.

---

## Phase 4: every width, both modes

**Geometry, fixture, tag 3, 1600 x 1000, dark, theme against owned**,
`[x y w]` with heights called out:

| Landmark | Theme | Owned | Delta |
|---|---|---|---|
| `#tag-page` | 12, 76.8, 1576 | 12, 76.8, 1576 | 0 0 0 |
| band | 27, 76.8, 1546 (h 534.8) | 27, 76.8, 1546 (h 517.4) | 0 0 0, **h -17.4** |
| head | 45.5, 91.8, 1509 | 45.5, 91.8, 1509 | 0 0 0 |
| name | 45.5, 90.8, 264 (h 34) | 45.5, 121.3, 237.5 (h 29.4) | y +30.5, h -4.6 |
| scope | 45.5, 159.7, 1509 | 45.5, 202.7, 1509 | 0 0, y +43 |
| description | 45.5, 220.6, 1509 | 45.5, 267.6, 1509 | 0 0 |
| sub-tags | 45.5, 412.5, 1509 | 45.5, 402.9, 1509 | 0 0 |
| tab strip | 27, 623.4, 1546 | 27, 629.1, 1546 | 0 0 0, y +5.7 |
| tab pane | 27, 671.7, 1546 | 27, 677.6, 1546 | 0 0 0 |

Every major region's x and width match to the pixel. The y deltas inside
the band are the lineage row taking a line above the name; the strip's
5.7 is the band's own height difference and nothing else.

**Every width, dark, tag 3**, deltas against the theme's page:

| Width | band x/y/w | head x/y/w | strip x/w | overflow |
|---|---|---|---|---|
| 1440 | 0 0 0 | 0 0 0 | 0 0 | none |
| 968 | 0 0 0 | -1.0, +2.5, +2 | 0 0 | none |
| 807 | 0 0 0 | -1.0, +2.5, +2 | 0 0 | none |
| 600 | 0 0 0 | -1.0, +2.5, +2 | 0 0 | none |
| 390 | 0 0 0 | -1.0, +2.5, +2 | 0, **-30 w** | none |

The 1px on the head below 1200 is the band's inset stepping to 1.25rem, as
the theme's does. At 390 **the patched page is the one that is wrong**: it
renders the strip 366px wide from x=27 inside a 390px viewport, three
pixels past the right edge. The owned page renders 336 and fits. The
performer lane measured the identical defect on the performer page; it is
the strip, not the page.

Light mode matches the same landmarks at 1600 and at 390. Zero console
errors, zero uncaught, no horizontal overflow at any width in either mode,
on any of the four tags.

**Contrast, measured on rendered pixels** (screenshot, the modal colour of
a collar just outside the element as its ground, the element's own
computed `color` composited onto it; never `backgroundColor`, which on
this band is a photograph under a veil). Floors are 4.5:1 reading, 3:1
secondary.

| Element | Dark | Light |
|---|---|---|
| Name | 15.16 | 15.09 |
| Lineage chip | 12.48 | 12.15 |
| Alias chip | 13.25 | 13.10 |
| Scope label, chosen | 6.30 | 7.02 |
| Scope value, chosen | 12.22 | 13.51 |
| Scope label, other | 5.50 | 6.86 |
| Scope value, other | 5.58 | 6.83 |
| Eyebrow | 6.22 | 6.82 |
| Description | 15.53 | 15.30 |
| Sub-tag chip | 13.26 | 13.17 |
| Stash ID pill | 8.34 | 8.53 |
| Edit | 8.34 | 8.47 |
| Auto tag | 16.80 | 15.86 |
| Delete | 9.95 | 8.86 |

The name's first reading came back at 1.16:1 with a ground of
(238, 237, 236) in DARK mode, which is a white nobody chose: the collar
around a 28px headline is mostly headline. The instrument was wrong, not
the design (10.1). Re-sampled against a blank strip of the same band
beside the name, it is 15.16.

`prefers-reduced-transparency` turns the blurred picture into a quiet wash
rather than removing it: it is the band's ground, not an effect, and the
floor underneath is what makes that survivable. `prefers-reduced-motion`
drops the chip and button transitions. Lite drops the blur layer and
leans the floor a little harder on the accent, the same treatment
`18_entity_pages` gives the theme's band and for the same reason: lite
strips `backdrop-filter` and does not strip `filter`, so a `blur(52px)`
over the whole band would otherwise survive exactly the pass that exists
to remove it.

Screenshots: `shots/p2-leaf-1600-dark.png`,
`shots/p3-budget-140-1600-dark.png`, `shots/p4-parent-1600-light.png`,
`shots/p4-parent-390-light.png`.

---

## Phase 5: what it costs

Three cold loads per page per tag, medians reported. Instruments installed
in a prescript before the page's first script: `MutationObserver` wrapped
to count callbacks and total handler time, a `PerformanceObserver` for
long tasks, and the CLAUDE.md style-recalculation probe unchanged (a dummy
custom property on the root plus a layout read, thirty times).

**Measured like for like.** The obvious comparison, tag 3 at 1600, is not
one: the owned page opens wide and draws twenty scene cards where the
theme's page opens narrow and draws none, so its 1,646 nodes against 341
is the scene grid, not the band. The two tags below show the same content
on both pages.

### Tag 43, a leaf with seven scenes, the same list on both pages

| Metric | Theme | Owned | |
|---|---|---|---|
| Observer handler time, total (ms) | 6.4 | 6.5 | |
| Observer callbacks | 42 | 45 | |
| Style recalc, 30 passes (ms) | 408.8 | **376.0** | 8% less |
| Long tasks | 0 | 0 | |
| Nodes under the page | 651 | 643 | |
| Nodes, document | 963 | 955 | |

### Tag 41, one sub-tag and nothing anywhere, empty on both pages

| Metric | Theme | Owned | |
|---|---|---|---|
| Observer handler time, total (ms) | 4.7 | 4.9 | |
| Style recalc, 30 passes (ms) | 206.2 | **163.9** | 21% less |
| Nodes under the page | 192 | 176 | |
| Nodes, document | 504 | 488 | |

**Reading these honestly, because they are not the performer page's
numbers.** That lane cut observer handler time by 88 to 91 percent. This
one does not move it at all, and the reason is that there was never much
to cut: the theme's tag-page work is `injectEntityScope`, `setupEntityBand`
and `capEntityRelationRows`, three functions doing a handful of queries,
against `initPerformerHeader`'s twenty `querySelectorAll` passes plus
text-node rewriting. Claiming a saving here would be claiming someone
else's.

What does move is **style recalculation**, 8 percent on the leaf and 21
percent on the sparse tag, and that is the `:has()` load going away:
`18_entity_pages.css` carries twelve `:has()` selectors keyed on
`.detail-header` and the tab strips, evaluated across the document, and
the owned page matches none of them. Plus one fewer round trip on every
tag opened, and a page whose default scope is not empty.

### The controls, exercised without writing

The guard counts and refuses every tag mutation, so every control on the
page could be clicked on a real tag without touching the database.

| Control | Result |
|---|---|
| Favourite | one `tagUpdate` attempted and refused |
| Auto tag | one `metadataAutoTag` attempted and refused |
| Delete | Stash's `AlertModal` opens; Cancel closes it; nothing confirmed |
| More actions | hands back in VIEW mode: body class dropped, our page unmounted, Stash's row showing Edit, Auto tag, **Merge...** and Delete, `.detail-header.edit` absent |
| Edit | hands back and fires the key Stash binds: `.detail-header.edit` with 11 inputs, the theme's own edit restyle applied, body class dropped |

Zero console errors on every path. Set image is inside Stash's edit form
rather than its action row on a tag page, so it is reached through Edit,
which is where it was reached from before.

After the sweep, `{ configuration { ui } }` on both servers carries
neither this lane's key nor any other lane's preview key. Nothing was
written at any point in this lane. The real library's tags were read
only.

### The switch

Measured on the settings page: `#plugin-refract-own-tag-page` renders
"Owned tag page (preview)" immediately after the owned performer page
switch, with its own control and no console errors.

---

## Where this leaves the page

**Built, measured, and behind a switch that is off by default.**
`refract.ownTagPage` in Settings > Interface > Refract, mirrored to the
server like every other preference, read on every render so it takes
effect on the next navigation with no reload. Off, a Stash with no
`TagPage` override point, a missing component, another plugin holding the
patch point, or a throw inside our own tree all end in the same place:
Stash's component renders and the theme's DOM restyle takes it, which is
exactly what ships today. Verified on the real server with the flag off:
the theme's page measures identical landmarks and zero errors.

**Open, in the order they matter.**

1. **No released Stash can run it.** The page needs `TagPage` to be a
   patch point, which arrives with stashapp/stash #6967 and is in no tag.
   Until the user's Stash moves to a build that has it, the switch is a
   no-op on the real server and the page is reachable only through the
   development mount. **This is a decision for the overseer, and it
   applies to the studio and group lanes identically.**
2. **The development mount is not a shipping path.** It portals the page
   beside Stash's own and hides Stash's, so Stash's page still mounts and
   still costs what it costs. It exists so the design could be looked at
   and so the user can try it; it is deleted when the override point
   arrives.
3. **Merge goes through More actions**, one click further away than it
   was, as on the performer page. Set image is inside Stash's edit form on
   a tag page, so Edit reaches it exactly as before.
4. **The tag chips restate the recipe** rather than joining
   `10_pills_badges.css`'s `:is()` list. Every number is that file's and
   they measure identically today; joining the list is the overseer's call
   at release, and until then the two can drift.
5. **Stash's `,` collapse does not apply here.** The band has no collapsed
   state and that subtraction is settled (DESIGN_SYSTEM section 8). `e`
   and `d d` are bound; `f` is the favourite button's own handler.
6. **Two Stash settings stop applying**: the details collapse
   (`showAllDetails` / `compactExpandedDetails`) and the blurred background
   image, which the band replaces with its own. The switch's help text
   says so.
7. **A plugin that patches `HeaderImage` or `BackgroundImage` loses its
   hook**, because the owned page does not call them. The development
   mount hosts on those two points, which is a second reason to delete it
   at release.
8. **Nothing is in `refract.yml`.** The bundle ships from the development
   plugin only; moving it into the theme's manifest is a release decision.

**What the template got wrong, collected.**

- **`TagPage`, `StudioPage` and `GroupPage` are listed as verified patch
  points.** They are verified against the develop checkout, not against
  the server, and no release has them. Three lanes are built on that line.
- **"Tab panels from `PluginApi.components`" does not hold for this page.**
  Zero of the seven tag panels are registered, on any Stash. The lists
  under them are, and the filter hook between the two is twenty lines that
  `ListFilterModel.makeCriterion` makes buildable from outside.
- **A capability check cannot require the tab panels.** Six of the seven
  lists are behind `mountOnEnter` and have never been imported when the
  page first paints, so requiring them all answers "no" on a Stash that
  can. Gate on the band; ask for the chunks; re-render as they land.

**Two defects worth carrying to the other lanes.**

- **A portal host inside the navbar puts the whole page in the navbar's
  React context.** react-bootstrap's `Nav` answers that context by
  emitting `navbar-nav` instead of `nav`, and Bootstrap makes
  `.navbar-nav` a column: the tab strip rendered as three full-width rows
  stacked down the page, on the real server only, while the same build was
  a correct row on the fixture. Nothing in the CSS was wrong and nothing
  in the console said anything. Host inside the page's own tree.
- **An id the owned page keeps will be found by the code that hides
  Stash's.** The development mount looked up `#tag-page` to rename it; our
  own root carries that id and is inserted first, so from the second tick
  it renamed and hid ITS OWN page and claimed a second host from inside
  its own container. The selector needs `:not(.refract-tr)`.
