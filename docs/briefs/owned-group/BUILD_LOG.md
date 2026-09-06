# Owned group page: build log

The lane that stops restyling Stash's group page and renders it instead.
Worktree `Projects\stash-refract-group`, branch `owned-group`, off
`entity-pages` at 5362ca6.

Template: `docs/briefs/owned-pages/LANE_TEMPLATE.md`. Map: the performer
lane's `PERFORMER_ROUTE_MAP.md` and `BUILD_LOG.md` beside it, which this
page follows where the two pages are the same object and departs from
where they are not. Every departure is named below.

## The finding that comes first

**`GroupPage` is not a patch point on any released Stash.**

`PatchComponent("GroupPage")` arrives upstream in commit `3050d900`,
"New: Make StudioPage, TagPage, GroupPage Patchable" (PR #6967,
2026-06-04). That commit is on `develop` and carries no tag; the newest
release, and the one running here, is **v0.31.1** (2026-04-13), which is
66 commits before it. The same commit is what makes `StudioPage` and
`TagPage` patchable, so the template's verified-patch-points list, which
was read off the develop checkout, is wrong for all three.

Verified three ways, independently of each other:

| How | Result |
|---|---|
| `git show v0.31.1:...Group.tsx` | line 143 is a plain `React.FC`, no `PatchComponent` |
| the live registry on v0.31.1, after force-loading every entry in `PluginApi.loadableComponents` | 167 components; `PerformerPage` and `ScenePage` present, `GroupPage`, `StudioPage` and `TagPage` absent |
| the overseer, mid-build | same commit, same conclusion |

So on the user's Stash today the registration in `index.ts` is never
called, the theme's restyled page keeps the route, and that is exactly
the floor the switch promises. The version floor to report is **"Stash
newer than v0.31.1 (#6967)"**, not the template's 0.28.1.

Two consequences the build had to answer rather than note:

1. **A diagnostic.** With the switch on and nothing changing, "the flag
   is broken" and "this Stash has no such patch point" look identical.
   `watchForUnpatchableGroupPage` says which, once, in the console. The
   test is not a version string: `GroupSubGroupsPanel` is defined in the
   same file as `GroupPage` and registers when that chunk loads, so
   `GroupSubGroupsPanel` present and `GroupPage` absent means this
   Stash's `Group.tsx` has no `PatchComponent` on the page itself. A
   version check would be wrong for anyone running a build between the
   two.
2. **A development mount**, so the page can be looked at on the real
   library today. `register.route("/refract-group/:id/:tab?")` reaches
   `PluginRoutes` because `/refract-group` is a path Stash has no
   built-in route for; `/groups/...` is taken by a built-in route before
   `PluginRoutes` is ever consulted, and `register.route`'s `override`
   option, which would have solved that, arrives in the same window of
   develop commits and is also absent from v0.31.1. The mount is gated on
   `refract.devGroupMount`, a key refract.js never writes and
   `REFRACT_SYNC_KEYS` does not carry, so it cannot be switched on by
   accident and cannot reach the server. Nothing links to it.

## Environment as measured

| Fact | Value | How |
|---|---|---|
| User's Stash | v0.31.1 / 4de2351e | `{ version { version hash } }` on :9998 |
| Groups in the user's library | **one**, id 1, named "fart", no covers, no scenes, no sub-groups | `findGroups` |
| Version floor for `patch.instead("GroupPage")` | newer than v0.31.1 (#6967) | above |
| Theme build measured against | deploy fingerprint `88b3b5e90f23`, `DEPLOYED_FROM.txt` tail `d706b3f entity-pages` | `stamped.sh` prints it before every run |
| Probe port | 9230 | private copy of `probe.js` + `stamped.sh` in this lane's scratch |
| Dev plugin | `C:\Users\ethork\.stash\plugins\refract-group-dev\` and the fixture's own | `pages-group/deploy-dev.sh` |

**The library has one group and it is empty**, which is why this lane
built a fixture. There is no group here with a cover, let alone a front
and a back, and none with sub-groups, so the gate's three cases do not
exist on the real instance at all.

### The fixture

A second Stash, entirely this lane's, under the session scratchpad:

- `stash-dev.exe` (the unofficial build another lane left in the
  scratchpad) on **:9995**, its own config directory, its own database,
  `nobrowser`, `host: 127.0.0.1`.
- `ui_location` pointed at `stash-fork/ui/v2.5/build`, built from the
  develop checkout with `pnpm gqlgen && pnpm build`. That build is what
  carries `PatchComponent("GroupPage")`; the binary alone serves an empty
  page because it was compiled without an embedded UI.
- The theme copied in from the deploy directory (read only; this lane
  never writes `\.stash\plugins\refract\`), plus this lane's dev plugin.
- Three groups seeded through GraphQL, on the fixture and never on the
  user's instance:

  | id | case | what it holds |
  |---|---|---|
  | 1 | the full one | front AND back cover, 18 scenes with scene indices, 8 performers, studio, director, date, 2h29 duration, rating, aliases, 2 URLs, 6 tags, a long synopsis, one containing group |
  | 2 | the sparse one | a name, and nothing else at all |
  | 3 | the container | 6 sub-groups, front cover only, no scenes of its own |

Nothing was written to the user's database at any point. Verified after
the run: the one real group still reads `rating100: null`, and
`configuration.ui.refract` holds neither `ownGroupPage` nor
`devGroupMount` nor any other lane's preview key.

---

## Phase 0: what this Stash actually exports

Measured on the live registry, after `utils.loadComponents` over every
entry in `loadableComponents`.

| Name | In `PluginApi.components`? |
|---|---|
| `GroupSubGroupsPanel` | **yes** |
| `GroupScenesPanel` | no |
| `GroupPerformersPanel` | no |
| `GroupDetailsPanel`, `CompressedGroupDetailsPanel` | no |
| `DetailTitle`, `AliasList`, `DetailItem`, `GroupLink`, `DirectorLink` | no |
| `FilteredSceneList`, `FilteredPerformerList`, `FilteredGroupList` | yes |
| `RatingSystem`, `CustomFields`, `TagLink`, `TabTitleCounter`, `ExternalLinkButtons`, `LightboxLink`, `AlertModal`, `LoadingIndicator`, `DetailImage`, `HeaderImage`, `BackgroundImage` | yes |

**One of the three tab panels is a component we can render and two are
not**, and that is the largest single difference between this page and
the owned performer page, where all five were. `GroupSubGroupsPanel`'s
file wraps it in `PatchComponent`; `GroupScenesPanel` and
`GroupPerformersPanel` are plain function components, on develop as well
as on v0.31.1.

**The overseer's suggestion that `loadableComponents` modules export the
panels does not hold for groups.** Measured: `loadableComponents.Groups`,
`.Scenes` and `.Performers` each export exactly `["default"]`, the router
component, and there is no `GroupScenesPanel` entry anywhere in
`loadableComponents`. So the panels are genuinely unreachable and the
scenes and performers tabs are composed from `FilteredSceneList` and
`FilteredPerformerList` with the panels' own filter hook rebuilt.

**The rebuilt filter hook imports nothing private.** Stash's hook
constructs a `GroupsCriterion`, whose class is not exported;
`ListFilterModel.makeCriterion(type)` is public on the model the hook is
handed, and it builds the criterion through Stash's own factory from
Stash's own registry of options. `CriterionModifier.Includes` comes from
`PluginApi.GQL` rather than the string, so a rename is a missing value we
can see rather than a filter that silently matches nothing.

`fromGroupId` is passed to `FilteredSceneList`, which is what puts the
scene NUMBER on each card. Measured: `Scene #1 … Scene #4` on both pages.

---

## Phase 1: the page

`pages-group/`, a Vite + React + TypeScript subfolder with its own build,
emitting one IIFE `pages-group/dist/refract-group.js` and one
`pages-group/dist/refract-group.css`, both committed. `react` and
`react-dom` resolve at build time to shims that read
`window.PluginApi.React` and `.ReactDOM`, so the bundle runs on Stash's
single React instance. Same shape as `pages/`, deliberately: two lanes
building the same way is what lets one manifest carry both dists.

### The composition, and why it is this one

A group is a **release**: a film, a disc, a box set. What identifies one
is its sleeve, and what a viewer wants first is the billing. Stash draws
neither: the two covers render 102.7px each inside a 280px plate, with a
flip control whose effect is invisible because both faces are already on
screen, and every fact goes into a table where "Duration" carries exactly
the weight of "Director".

So:

- **The sleeve.** One object with two faces. The front fills a 260px
  plate at its own ratio; the flip turns it over. That is the theme's
  settled card-back vocabulary (DESIGN_SYSTEM section 8) applied to a
  thing that literally has a front and a back, and it is the faked flip
  for the settled reason: the plate clips its corners, which forces
  `transform-style: flat`. Turn to the edge, swap the face in JS, finish
  the turn. Stash's `LightboxLink` still wraps the active face, so
  clicking the sleeve opens Stash's viewer, which is the behaviour the
  owned performer page lost when its card became a grid card.
- **The billing line.** Scenes, Running time, Released, and Sub-groups
  when there are any, stated once at the top in the same treatment the
  performer band uses for its standing row, with the rating control on
  the same baseline. Running time is a DURATION, so it reads "2 h 29"
  with Stash's exact `2:29:00` on the title attribute, rather than a
  clock reading pretending to be a length.
- **The recursive counts, which Stash fetches and never shows.**
  `scene_count_all` and `sub_group_count_all` are in the fragment at
  `depth: -1` and appear nowhere on Stash's page; the tab badge shows
  only the shallow number. When they differ the cell says both: "Scenes 0
  of 20 including sub-groups". That difference is the entire meaning of a
  box set.
- **The read-out plate** holds the NAMES: studio, director, part of (with
  Stash's per-membership description, "Part four", which exists nowhere
  else), and the O count when there is one. Only fields with values.
- **The synopsis at a measure**, 72ch, six lines, with a disclosure past
  them. The budget is DESIGN_SYSTEM 6.4; the disclosure is the same
  rule's second half, "clamp with a visible affordance", which the owned
  performer page does not yet do for Details and where a long synopsis
  would otherwise be silently truncated.
- **Synopsis and tags share one row.** Measured on the patched page, the
  synopsis row is 1509px wide and holds 545px of ink, and the tag row
  under it holds 545 more, so a third of the band is a column of nothing
  to the right of both. That is P7, and it is the fault the entity-pages
  work exists to fix. Paired, the synopsis keeps its measure and the
  chips take the width beside it.

### Six departures from the performer page, each measured

1. **The read-out plate is a wrapping flex row, not a grid.** A group's
   read-out set is closed at four, and a grid with a computed column
   count leaves the last row a cell short wherever the count and the
   breakpoint's columns disagree: three read-outs in two columns draws a
   hole, and at 390 that hole was a third of the plate. A flex row with a
   240px basis has no such failure mode at any width, because a short
   last row is filled by its own items growing. Measured: 3 across at
   1600, 2 plus a full-width third at 807, three rows at 390, no hole at
   any of them. The performer band's thirteen tiles want column
   discipline; four do not.
2. **One inset, on all four sides.** The performer band reproduces
   Bootstrap's asymmetric 31.5 left / 16.5 right deliberately, so that
   page and the patched one stay the same page. This page has no
   Bootstrap row inside it to inherit from, so it takes the even 1.25rem
   the performer band itself settles on below its wide step, where its
   own comment says an even inset is what reads as a plate. The sleeve
   lands at x=44.5 against the patched art's 45.5.
3. **The blurred cover is at `opacity: 0.55`.** The performer band's
   ground has none, and its subject is a face on a mid ground; cover art
   is designed to shout and is regularly a saturated flat colour.
   Measured on the fixture's saturated sleeve, the veil alone left the
   band's modal ground at (49,22,19) reading as an orange field louder
   than the scene grid it introduces, which is P1 backwards. At 0.55 the
   ground is (38,19,17) and every text ratio still clears its floor. The
   opacity is the studio band's own ruling (`18_entity_pages.css`),
   applied to a surface that needs it more.
4. **The band is one column when there is no cover.** Measured before
   this existed, the fixture's empty group rendered its name as
   "Untit..." in a 260px track with 1,286px of band empty beside it. The
   attribute is the component's answer to "is there a picture", which is
   the same question that decides whether the band has a ground at all.
5. **Two mode values, not three.** The performer page needs a third
   because Merge, Submit draft and Set image live in a Stash row it does
   not render. Measured on this page, Stash's own action row is exactly
   `["Edit", "Delete"]` and both are here, so there is nothing left to
   hand the page back FOR. Set image lives inside the edit form, which is
   Stash's, reached the same way.
6. **Aliases are one line, not chips.** A group's `aliases` is a single
   free-text STRING, not the performer's `alias_list`. The separator
   inside it is the user's and splitting on a guess would invent a
   structure the data does not have; Stash's own `AliasList` passes the
   string through whole.

### The edit-mode decision

Stash keeps edit, by the performer lane's third option: our component
renders `React.createElement(next, props)` as a CHILD element, never by
calling `next` inline, and an effect fires `Mousetrap.trigger("e")` once
the mode flips. Measured on the fixture: the body class drops, our band
unmounts, `.detail-header.edit` appears with **16 inputs** and its own
toolbar reading `Cancel, Front image…, Clear front image, Back image…,
Clear back image, Save`. So both covers are settable and nothing about
editing is lost. Zero console errors on the round trip.

---

## Measured: the theme's page against the owned page

All on the fixture at 1600x1000 unless said otherwise, from a committed
build deployed to the fixture's own plugin directory, with the write
guard installed in a prescript on every run.

### Group 1, the full case

| | Patched | Owned |
|---|---|---|
| `#group-page` x/y/w | 12, 76.8, 1576 | 12, 76.8, 1576 |
| band x/y/w | 27, 76.8, 1546 | 27, 76.8, 1546 |
| band height | 591.9 | **494** |
| cover art | 280 x 166.5 plate, two 102.7px faces | one 260 x 390 sleeve, the other face a turn away |
| record | 45.5, 258.2, 1349 x 340.5 | 336, 249, 1219.5 x 49.6 |
| tab strip x/w | 27, 1546 | 27, 1546 |
| tab labels | Scenes 18, Performers 8, Sub-Groups (hidden, 0) | identical |
| action row | Edit, Delete | Edit, Delete |
| scene cards, scene numbers | 18, `Scene #1…#4` | 18, `Scene #1…#4` |
| nodes under `#group-page` | 1,603 | 1,603 |
| nodes, document | 1,906 | 1,906 |
| console errors / uncaught | 0 / 0 | 0 / 0 |
| horizontal overflow | none | none |

**The node counts are identical and that is a coincidence, not a
result.** Measured separately: the owned band is 114 nodes and Stash's
`.detail-header` is 114 nodes, and the scene grid is 1,478 of the figure
on both pages because it is the same grid. The band is not cheaper; it is
differently arranged.

### Every width, dark, group 1

| Width | | band | cover art | record | tab strip | overflow |
|---|---|---|---|---|---|---|
| 1440 | patched | 27,76.8,1386 x 591.9 | 45.5,91.8,280 x 166.5 | 45.5,258.2,1349 | 27,680.5,1386 | none |
| | owned | 27,76.8,1386 x 458 | 44.5,94.3,260 x 423 | 336,249,1059.5 | 27,569.8,1386 | none |
| 968 | patched | 27,111.8,914 x 661.1 | 280 x 166.5 | 45.5,293.2,877 | 27,784.7,914 | none |
| | owned | 27,111.8,914 x 551.6 | 200 x 333 | 262,312,661.5 | 27,698.4,914 | none |
| 807 | patched | 27,53.8,753 x 628.6 | 112 x 77.8 | 45.5,188.9,716 | 27,694.3,753 | none |
| | owned | 27,53.8,753 x 693.8 | 168 x 303 | 230,326.6,532.5 | 27,782.6,753 | none |
| 600 | patched | 27,53.8,546 x 810.6 | 112 x 77.8 | 45.5,273.7,509 | 27,876.3,546 | none |
| | owned | 27,53.8,546 x 1042.8 | 200 x 351, centred | 44.5,677.6,511 | 27,1131.5,546 | none |
| 390 | patched | 27,12,336 x 1154.1 | 112 x 77.8 | 45.5,272.5,299 | 27,1178,336 | none |
| | owned | 27,12,336 x 1133.5 | 200 x 351, centred | 44.5,635.9,301 | 27,1180.5,336 | none |

Every landmark's x and width match to the pixel at every step. Zero
console errors and zero horizontal overflow on both pages at all five.

The heights diverge in one direction above 968 and the other below it,
and both are the same decision: **the sleeve stays a poster.** The
patched page shrinks its art to 112px below 900 and the owned page keeps
a 168 to 200px cover, because the identity of a release is its artwork
and a 112px thumbnail of a sleeve is neither the picture nor a useful
absence. Above 968 the owned band is 100 to 134px shorter, because the
record is a plate rather than a table with a dead right half.

### The two other cases

**Group 2, the sparse one.** A name, an action row, `Scenes 0`, an
unrated star control, and nothing else: no sleeve, no read-out plate, no
synopsis, no tags, no extension slot. Band 125px against the patched
148. 205 nodes. The band is one column, so nothing is crushed into an
empty cover track. Zero errors.

**Group 3, the container.** Sleeve, `Scenes 0 of 20 including
sub-groups`, `Released 1 Jan 2023`, `Sub-groups 6`, a two-cell read-out
plate, the synopsis, no tags. Its Sub-Groups panel is Stash's own
component and is byte-for-byte the same on both pages: 6 cards, the same
three names, the same toolbar, the same `Sub-Group Order` sort and the
same `Set as default` operation, so Add sub-groups, Remove and the drag
reordering are all still Stash's.

### On the real library, through the development mount

The user's library holds one group and it is empty, so this comparison
can only exercise the sparse case, but it is the real instance with all
nineteen plugins live and the theme's own deployed build. `/groups/1` is
the theme's page; `/refract-group/1` is the same group through the
development mount. Ten runs, five widths, both modes.

| Width | | band | tab strip | overflow | errors |
|---|---|---|---|---|---|
| 1440 | patched | 27,76.8,1386 x 210 | 27,298.6,1386 | none | 0 ours |
| | owned | 27,76.8,1386 x **125** | 27,236.8,1386 | none | 0 ours |
| 968 | patched | 27,111.8,914 x 210 | 27,333.6,914 | none | 0 ours |
| | owned | 27,111.8,914 x 155.1 | 27,301.8,914 | none | 0 ours |
| 807 | patched | 27,53.8,753 x 210 | 27,275.6,753 | none | 0 ours |
| | owned | 27,53.8,753 x 213.1 | 27,301.8,753 | none | 0 ours |
| 600 | patched | 27,53.8,546 x 210 | 27,275.6,546 | none | 0 ours |
| | owned | 27,53.8,546 x 211 | 27,299.8,546 | none | 0 ours |
| 390 | patched | 27,12,336 x 1154 | 27,233.9,336 | none | 0 ours |
| | owned | 27,12,336 x 211 | 27,258,336 | none | 0 ours |

Identical numbers in both modes, which is correct: geometry does not
change with the mode, and `stamped.sh` refuses to report unless the body
class matches the mode it asked for. Band x and width match to the pixel
at every width; the heights differ because Stash's page reserves a
detail-group and a divider for a group that has nothing in either, and
this one draws neither.

Each run logs exactly one console error and it is not this page's: the
write guard refuses another plugin's `configurePlugin` write and Apollo
objects that the refusal carries no data.

Screenshots: `shots/real-devmount-1600-dark.png`,
`shots/real-devmount-1600-light.png`.

### Contrast, from rendered pixels

Screenshot, modal colour of the element's ground, the element's own
computed `color` composited onto it: never `backgroundColor`, which on
this band is a picture under a veil under a translucent plate
(DESIGN_SYSTEM 7.18). Floors are 4.5:1 reading, 3:1 secondary.

| Element | Dark | Light |
|---|---|---|
| Name | 15.08 | 13.48 |
| Aliases | 6.01 | 6.53 |
| Billing label | 6.09 | 6.48 |
| Billing value | 15.41 | 14.41 |
| Billing tail (group 3) | 6.11 | |
| Tile label | 6.15 | 6.95 |
| Tile value | 15.53 | 16.53 |
| Record link | 8.10 | 8.83 |
| Synopsis | 16.30 | 15.81 |
| Synopsis "More" (390) | 8.07 | 8.38 |
| Flip control | 6.16 | 6.55 |
| Edit | 6.81 | 8.45 |
| Delete | 8.59 | 8.83 |
| Tag chip | 14.17 | 12.59 |

Fourteen elements, both modes, every one clear of its floor.

**One instrument fault worth writing down.** The first light pass
reported the record link, Edit and Delete as absent rather than as
numbers. They were not absent: `--accent-ink` and `--danger-ink` resolve
through `color-mix()`, and Chrome serialises that as
`color(srgb 0.5 0.19 0.03)`, which a parser that knows only `rgb()`
reports as nothing. Absence read as evidence, exactly as 10.1 warns, and
the three elements it silently dropped were the only three the light pass
existed to check.

### The five conditions (P5)

| Condition | Behaviour | Measured |
|---|---|---|
| dark | the ground is the cover, blurred at 0.55 under the veil | above |
| light | the same, with the veil re-stated white; a picture is not a mode ground (3.1 rule 4) so the film is re-stated rather than re-tinted | above |
| lite | the image layer is `display: none`, the floor and the veil stay, and the floor leans harder on the accent. `filter` is not what lite strips, so a `blur(52px)` over 1546x400 would otherwise have survived exactly the GPU work lite exists to remove | `blurDisplay: "none"`, zero errors |
| `prefers-reduced-motion` | the turn's two phases collapse to one swap, in the component and in the sheet | measured: face swapped at 30ms, `is-turning` never applied |
| `prefers-reduced-transparency` | the blur becomes a quiet wash at 0.35 rather than disappearing: it is the band's ground, not an effect | rule in `responsive.css` |

### The controls, exercised without writing

A prescript guard counts and refuses every mutation, and a second one
records which operation each control attempted.

| Control | Operation attempted | Afterwards |
|---|---|---|
| Rating, third star | `GroupUpdate` | band intact, `.quality-group .rating-stars` still present |
| Delete, then confirm | `GroupDestroy` | routed to `/groups`, as Stash's own delete does |
| The sleeve | none | Stash's `Lightbox` opened |
| Flip | none | front, `is-turning`, back, label and `aria-pressed` both flipped, and back again |
| Edit | none | Stash's form, 16 inputs |

Contract 5.1 holds through a refused write: Advanced Rating and Ascension
append DOM inside `.quality-group`, and the group stayed intact through
the rating round trip. The one console error each write produces is the
GUARD's, not the page's: Apollo objects that the guard's `{"data":{}}`
carries no `groupUpdate` field.

### What it costs

Three cold loads per page, medians, instruments installed before the
page's first script.

| Metric | Patched | Owned |
|---|---|---|
| Observer callbacks | 46 | 46 |
| Observer handler time, total (ms) | 6.7 | 7.4 |
| Band complete (ms from navigation) | 228 | 234 |
| DOMContentLoaded (ms) | 66 | 64 |
| Style recalc, 30 passes (ms) | 698.1 | 684 |
| Long tasks / total ms | 1 / 50 | 0 / 0 |
| Nodes under `#group-page` | 1,603 | 1,603 |

**Read this honestly: on this page the owned version costs and saves
nothing measurable, and that is the expected result rather than a
disappointment.** The performer page's headline was an 88 to 91 per cent
cut in observer time, because `initPerformerHeader` and its family ran on
every body mutation. **There is no equivalent on the group page**:
nothing in `refract.js` draws a group header at all. The theme's whole
group treatment is CSS in `18_entity_pages.css`, scoped to
`.detail-header:has(.group-head)`, so there was no JS loop to remove and
the numbers say so.

What the migration buys here is composition and cascade, not
milliseconds: a page that says what a release is before it lists its
parts, and a stylesheet with one rule per selector and no `:has()`-scoped
specificity fight to win.

---

## refract.js

Three changes, and one deliberate absence.

- `OWN_GROUP_PAGE_KEY = "refract.ownGroupPage"`, in `REFRACT_SYNC_KEYS`
  so it mirrors to `configuration.ui.refract` like every other
  preference.
- "Owned group page (preview)" in Settings > Interface > Refract, wired
  exactly like the switch above it. Default off. Its help text names the
  three Stash settings that stop applying (`showAllDetails`,
  `compactExpandedDetails`, `enableMovieBackgroundImage`) and says the
  switch does nothing on a Stash this old.
- `isOwnGroupPage()` beside `isOwnPerformerPage()`.

**No stand-down, and that is a finding rather than an omission.** The
template's rule 6 says to grep every `refract.js` function that touches
the page's DOM and gate each one. Grepped: there are none.
`injectEntityScope`, `injectEntityKin`, `setupEntityBand` and
`capEntityRelationRows` all gate on `refractEpContext()`, which matches
`/studios/` and `/tags/` only; every other `.detail-header` consumer is
performer-scoped. The rules in `18_entity_pages.css` that key on
`.group-head` are inert by construction, because the owned page never
renders that class, while the `.group-tabs` rules keep applying, which is
what we want: the zero-count tab hide and the strip's left alignment are
the same on both pages, measured. The body class `refract-owned-group` is
added anyway, as the contract for plugins that rule 6 asks for.

---

## Where this leaves the page

**Behind a switch that is off by default, on a Stash that cannot yet host
it.** Off, older than #6967, a missing component, another plugin holding
the patch point, or a throw inside our own tree all end in the same
place: Stash's component renders and the theme's DOM restyle takes it,
which is exactly what ships today.

**Open, in the order they matter.**

1. **The page cannot be reached at its real URL on any released Stash.**
   Nothing in this lane can change that. The development mount exists so
   the work can be seen and measured, not so it can ship.
2. **`e` and `d d` are dead on this page, on BOTH pages.** Measured with
   real key events through CDP, not with `Mousetrap.trigger`, which the
   performer lane found unreliable: Stash's own `ListOperationButtons`
   inside the scene list binds `e` and `d d` AFTER the header does,
   Mousetrap's `bind` replaces rather than stacks, and the list's handler
   is a no-op unless items are selected. So Stash's own page does not
   respond to `e` either. This page binds them the way Stash's page does
   and inherits the same behaviour; it is an upstream defect and it
   affects the performer page identically.
3. **Stash's rating keybinds are not rebound.** `useRatingKeybinds` is
   not exported. Same open item the performer lane recorded.
4. **The collapse control is dropped**, and that needs a ruling rather
   than a comment. DESIGN_SYSTEM section 8 currently scopes the
   always-expanded subtraction to the performer page and says the stock
   toggle survives everywhere else. Here it has nothing to control: its
   only effect is on `.detail-group`'s full-width layout, and this page
   renders no `.detail-group`. Extending the subtraction is the honest
   answer, but it is the foundations lane's to make.
5. **The band's height on a short record is the sleeve's.** On group 3
   the sleeve is 390 tall and the record ends at 313, so about 180px of
   band sits below the head. In a grid the band is as tall as the taller
   of its two items, which is the performer lane's own conclusion; the
   alternative is making the artwork subordinate to how much metadata a
   release happens to have, which is backwards for a release page.
6. **Nothing is in `refract.yml`.** The bundle ships from the development
   plugin only; moving `pages-group/dist/*` into the theme's manifest
   beside `pages/dist/*` is a release decision and belongs to whoever
   ships.

**What the template got wrong, collected.**

- **`GroupPage`, `StudioPage` and `TagPage` are listed as verified patch
  points and are not.** The list was read off the develop checkout; all
  three arrive in #6967 and are in no release.
- **The version floor of v0.28.1 does not apply to this page.** It is the
  floor for `PerformerPage`.
- **"the five sub-panels, reuse, unchanged" does not transfer.** Two of
  this page's three panels are not components at any version, and
  `loadableComponents` does not export them either (measured: `Groups`,
  `Scenes` and `Performers` each export only `default`).
