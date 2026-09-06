# Owned scene panel: build log

The lane that stops patching Stash's DOM on the scene page and renders
the panel instead. Second page after the performer band, and the first
one where almost nothing it composes is a registered component.

Worktree `Projects\stash-refract-scenepage`, branch `owned-scene`, off
`entity-pages` at 5362ca6.

Map: `SCENE_ROUTE_MAP.md` beside this file. The shared brief is
`docs/briefs/owned-pages/LANE_TEMPLATE.md`.

## Environment as measured, 2026-09-06

| Fact | Value | How |
|---|---|---|
| Stash | v0.31.1 / 4de2351e | `{ version { version hash } }` on :9998 |
| Version floor for `patch.instead("ScenePage")` | **v0.28.1** | the same floor the performer lane established; `PatchComponent` arrives in `Scene.tsx` with the rest of the component patching |
| Theme build measured against | deploy dir fingerprint `88b3b5e90f23` | `stamped.sh` prints it before every run |
| Probe port | 9227 | a private copy of `probe.js` and `stamped.sh` in this session's scratch |
| Dev plugin | `C:\Users\ethork\.stash\plugins\refract-scene-dev\` | `pages-scene/deploy-dev.sh`, then `mutation { reloadPlugins }` |
| Acceptance scenes | 103836 (24 tags, 2 performers), 32880 (138 tags, 3 performers), 17189 (no title, no studio, no date, no performers, no tags) | the sparse one found with `findScenes(scene_filter: { title: IS_NULL, performer_count: 0, tag_count: 0 })`, which matches 14,509 scenes here |

The theme's own deploy directory is never written from this lane, so
**every number below was measured with the theme's scene injectors still
running against the owned panel**. That is the honest worst case: the
`refract.js` gates are committed here but not live, and with them live
the observer numbers would be lower still.

---

## Phase 0: the map, and the override mounts

**What shipped.** `pages-scene/`, a Vite plus React plus TypeScript
subfolder with its own build, emitting one IIFE
`pages-scene/dist/refract-scene.js` and one
`pages-scene/dist/refract-scene.css`, both committed. `react` and
`react-dom` resolve at build time to shims that read
`window.PluginApi.React` and `.ReactDOM`, so the bundle runs on Stash's
single React instance. `refract.js` is untouched by the build and stays
ES5.

`src/index.ts` registers `patch.instead("ScenePage", ...)`, pops the
appended original off the arguments and renders `SceneRoute`. Every path
that is not ours renders the original, including the disabled one.

**The fact the map exists to record.** `ScenePage` is the LEFT COLUMN of
the scene page, not the page. `SceneLoader` renders `ScenePage` and
`ScenePlayer` as siblings in one row, so the player and everything
attached to it stay Stash's. The lane's brief assumed the player would
have to be composed in; it does not, which is one fewer thing to own.

**What is and is not in the registry**, measured live on a cold scene
page: 69 entries. Present and composed: `ScenePage.Tabs`,
`ScenePage.TabContent`, `SceneFileInfoPanel`, `RatingSystem`, `TagLink`,
`TruncatedText`, `Icon`, `SweatDrops`, `CustomFields`, `PerformerCard`.
Absent and reached through `PluginApi.loadableComponents` instead: the
details, markers, history, group, galleries and video-filter panels, the
queue viewer, the gallery viewer, the external player button and the
three dialogs. Absent by both doors and rebuilt: the two count buttons,
the organised button, the tab counter, the director link, the rating
keybinds and four small helpers. Absent by both doors and handed back to
Stash: the edit panel, and on v0.31.1 the merge modal. The full table is
section 2 of the map.

**Measured, 1600x1000, dark, scene 103836.**

Flag on:

| | |
|---|---|
| `refract.ownScenePage` | `1` |
| `body.refract-owned-scene` | true |
| owned panel rendered | true |
| `.scene-tabs` box | 20, 89.8, 385, 890 |
| `.scene-player-container` box | 425, 89.8, 1155, 890 |
| console errors / uncaught introduced | 0 / 0 |

Flag off, forced to `0` in the prescript before any plugin script runs:
the theme's patched panel renders, the same two boxes to the pixel, and
the same errors and uncaught (see below).

**The errors that were already there.** Every run, both flags, reports
one console error and two uncaught type errors. Neither is ours. The
console error is the probe's own write guard answering `configurePlugin`
with an empty payload that Apollo objects to. The uncaught pair is
`data.data.findScene.performers is not iterable`, thrown by
`stashUserscriptLibrary`, present identically with the flag off.

Commit: `399c33b`.

---

## Phase 1: the marquee and the control strip

**What shipped.** The panel head, from `props.scene` alone.

- **The marquee** is three levels and no more: the studio as an eyebrow,
  the title as the only display-sized thing in the column, and a
  specification line under it. Every part of the specification line is
  omitted when the file does not carry the fact rather than drawn as an
  empty stub. The title is clamped to two lines through Stash's own
  registered `TruncatedText`, which is both 6.4's rule and Stash's, and
  it matters here because a scene with no title shows its file name.
- **The control strip keeps Stash's class names**, and that is
  load-bearing rather than sentimental. `.scene-toolbar`,
  `.count-button` with its `.count-icon`, `.count-value` and its
  `Play Count` and `O Count` titles, `.organized-button`,
  `#operation-menu` inside a Bootstrap `.dropdown`, and `RatingSystem`'s
  own `.rating-stars` are all verbatim. Three things follow: the theme's
  shipped control-strip design applies without a second stylesheet
  restating it; `setupOCounterLongPress` keeps giving the counters a
  hold-to-decrement gesture that exists nowhere else; and the theme's
  centred operations overlay and its rating-input shim keep working.
- **The tier chip is rendered rather than injected**, keeping
  `.st-tier-chip` and its anatomy. Its value comes from `rating100` in
  props instead of being summed off `star-fill-N` classes, which is the
  arithmetic that read every tier one or two rungs low until refract.js
  corrected it.
- **The operations menu carries every item Stash's does at v0.31.1**,
  including the two generate-thumbnail items that moved into the edit
  panel on develop. The playhead they need comes from the player element,
  which video.js assigns itself to; video.js is not on
  `PluginApi.libraries` and the player is not ours to render.

**Measured, 103836, 1600x1000, dark, patched against owned**, `[x y w h]`:

| Landmark | Patched | Owned | Delta |
|---|---|---|---|
| `.main .row` | 0, 69.8, 1600, 930 | identical | 0 0 0 0 |
| `.scene-tabs` | 20, 89.8, 385, 890 | identical | 0 0 0 0 |
| `.scene-player-container` | 425, 89.8, 1155, 890 | identical | 0 0 0 0 |
| `.scene-divider` | 407.5, 69.8, 15, 930 | identical | 0 0 0 0 |
| studio eyebrow | 38.5, 108.3, 37.5, 14.7 | 38.5, 108.3, 37.9, 14.7 | 0 0, **w +0.4** |
| title | 38.5, 136.9, h 25.6 | 38.5, 137, h 25.6 | 0, **y +0.1**, 0 |
| specification line | 38.5, 169.5, 338, 16.8 | 38.5, 169.6, 338, 16.8 | 0, +0.1, 0 0 |
| control strip | 28.5, 198.2, 358, 38 | 28.5, 198.3, 358, 38 | 0, +0.1, 0 0 |
| tier chip | 38.5, 205.2, 75.3, 24 | 38.5, 205.3, 75.3, 24 | 0, +0.1, 0 0 |
| play count button | 203.8, 204.2, 67.8, 26 | 203.8, 204.3, 67.8, 26 | 0, +0.1, 0 0 |
| tab strip | 28.5, 250.2, 358, 36.8 | 28.5, 250.3, 358, 36.8 | 0, +0.1, 0 0 |
| tab pane | 38.5, 295.4, 328, 637.8 | identical | 0 0 0 0 |

Three of those tenths were earned rather than given. The first draft sat
5.5px high all the way down the column, because the title carried
`0.3rem` of top margin against the shipped panel's `0.7rem` plus its
eyebrow's own line box; and the eyebrow's line height was 1.4 against a
measured 14.7px box. Both are now measured values with the measurement
written beside them in the sheet, because "1rem" and "1.46" are not
numbers anyone would choose from a scale.

The count button's x is worth a sentence, because it was 28px out
before the mount-latency fix in phase 0 and the number said nothing
about why. The strip lays its children out by `order`, so a missing
sibling moves every one of them: with Advanced Rating's favourite heart
destroyed by a slow mount, the counters slid left. The strip matching to
a tenth is therefore also the evidence that the plugin's controls are
back.

**The strip's order is the theme's, and it is not the DOM order.** Both
panels lay the strip out with `order`: the tier chip at 0, the hidden
rating row at 1, Advanced Rating's favourite at 6, organised at 7,
multiview at 9, then the two counters and the operations dropdown at 10.
Measured child by child, the owned strip's order is identical.

Screenshot: `shots/panel-103836-1600-dark.png`.

---

## Phase 2: the Details tab

**What shipped.** The one tab that is Refract's: the description, the
tags, the record and the credit row.

- **The description** takes a four-line budget and a disclosure, and the
  disclosure appears only when four lines were not enough, measured on
  the rendered box rather than guessed from a character count.
- **The tags** are ordered rarest first and fold to what fits, with the
  remainder set as running prose behind a disclosure. See phase 3.
- **The record** (Added, Updated, Code, Director) sits behind the theme's
  existing `refract.hideSceneMeta` switch, so the owned panel and the
  patched one obey the same control. The director is a link built from
  Stash's own `NavUtils`, so the filter it lands on is byte-identical.
- **The credit row** is Refract's markup collapsed and Stash's expanded:
  five overlapping 34px faces plus a "+N", the names under them, and a
  disclosure that swaps the faces for Stash's real `PerformerCard`s. Four
  nodes each against roughly thirty, and the patched panel pays the
  thirty and then hides twenty-six of them with CSS.
- **Custom fields** are Stash's `CustomFields`, unchanged, rendered only
  when the scene has any.

**Four deliberate differences from the patched panel**, each measured and
each a decision:

1. **The record moved from the top of the pane to the foot.** Stash
   renders Created at, Updated at, Code and Director as the first thing
   in the Details tab and the theme never moved them. They are the
   quietest content on the surface and they were opening it. The panel
   now reads: what it is about, what it contains, its record, who is in
   it.
2. **The credit row is pinned to the foot of the pane** with
   `margin-top: auto`, which is what gives the tag fold a known amount of
   room and leaves the panel with no dead band under it at any cast size.
   Below 1200px the pin is dropped, because a pane with no fixed height
   has nothing to pin to and pinning would open a band of nothing.
3. **The tag chip carries its count**, and the count is the reason the
   row is ordered as it is.
4. **The description has no "Details:" label.** The patched panel keeps
   Stash's, and a paragraph of prose at the top of a panel does not need
   one.

**Measured, 1600x1000, dark, patched against owned**, `[x y w h]`:

| Landmark | 103836 patched | 103836 owned | 32880 patched | 32880 owned |
|---|---|---|---|---|
| tab pane | 38.5, 295.4, 328, 637.8 | identical | 38.5, 295.4, 328, 637.8 | identical |
| description | 38.5, 369.9, 328, 77.3 | 38.5, 295.4, 328, 79.8 | absent | absent |
| tag row | 38.5, 506.2, 328, 342.4 | 38.5, 433.6, 328, 309.3 | 38.5, 375.5, 328, 500.8 | 38.5, 320.1, 328, 413.8 |
| record | 23.5, 295.4, 358, 46.3 | 38.5, 779.3, 328, 32.2 | 23.5, 295.4, 358, 46.3 | 38.5, 770.3, 328, 32.2 |
| credit row | 38.5, 855.5, 328, 34 | 38.5, 854.7, 328, 34 | 38.5, 910.6, 328, 34 | 38.5, 854.7, 328, 34 |

The 32880 row worth reading twice: the patched panel's credit row bottom
lands at 944.6 against a pane bottom of 933.2, so on a 138-tag scene the
performers are eleven pixels below the fold. The owned panel's sits at
888.7, inside it, because the fold knows what is under it.

Screenshots: `shots/panel-103836-1600-dark.png`,
`shots/panel-32880-1600-dark.png`.

---

## Phase 3: the tabs, and the fold

**The tabs.** All eight panes, composed from Stash: the queue viewer, the
markers panel, the group panel, the galleries panel with its gallery
viewer, the video filter panel, the file info panel and the history
panel, with `ScenePage.Tabs` and `ScenePage.TabContent` rendered around
the links and the panes so a plugin's tab still arrives. Details is
Refract's. Edit hands the page back.

Tab visibility follows Stash exactly: Queue only with a queue, Groups
only with groups, Galleries only with galleries, a file count badge only
above one file. Measured on 103836: Details, Markers, Filters, File Info,
History, Edit, which is what Stash's panel shows for that scene.

**The fold, which is the reason this tab was worth owning.**

The question is how many rows of chips fit between the top of the row and
the bottom of what the panel still has to draw. On the patched panel
refract.js cannot know when React has finished, so `stApplyTagOrder` asks
repeatedly on a 125ms interval for up to twenty-four ticks and compares a
geometry signature each time; commit `6d3b135`, this morning, fixed two
defects in it (a budget of zero when the pane was unmeasurable, which
meant no fold at all and 138 chips in a 568px scrollport, and a budget
computed at whatever moment a pass happened to land, which gave 32 lead
chips cold and 26 warm on the same scene at the same width).

The owned panel asks once, in a layout effect, because the component IS
the render. The measure pass lays every chip out, reads the row each one
actually wrapped onto, and commits the count before the browser paints,
so the intermediate state is never seen. The reserve below the row is
measured from the siblings that follow it rather than assumed, because
the record, the custom fields and the credit row are each present on some
scenes and absent on others. The eight-chip fallback survives for the one
case with no geometry at all. The answer is re-taken when the pane
resizes and at no other time; the interval and its twenty-four ticks are
gone.

Measured: 103836 folds to 21 chips and a "3 more"; 32880 folds to 27 and
a "111 more"; the pane overflows by zero pixels on both. The first draft
overflowed by 12, and the cause was reserving for the credit row and
forgetting the record between them, which is exactly why the reserve is
now summed rather than passed in.

**Edit, and the hand-over.** Clicked live: the body class drops, the
owned panel goes, Stash's own panel appears with its header and its edit
form carrying 17 inputs, and the Edit tab is active. Zero errors on the
path. Merge takes the same door on v0.31.1, without asking for the edit
form, because `SceneMergeModal` is not a registered component there;
where the registry has it, the menu opens it in place.

**Collapse.** The divider button the owned panel draws toggles
`.scene-tabs.collapsed` and `.scene-player-container.expanded` together,
and back. The player container is Stash's sibling and obeys our
`setCollapsed`.

---

## Phase 4: every width, both modes

`responsive.css` and `cascade.css` beside `scene.css`, loaded in that
order so a later sheet wins its ties by source order.

The panel takes two shapes, not five. Above 1200px it is a fixed track,
`clamp(385px, 22.5vw, 405px)`. Below 1200px the theme restacks it under
the player at the full width of the viewport, which is a different
surface: text takes a measure, the credit row stops being pinned, and at
820 and below every control this panel owns takes a 44px floor in pixels,
because a touch target is a physical size and does not scale with the
type ramp.

**Two steps were written and then deleted, both measured wrong:**

1. A breakpoint at 1500 that shaved the title's leading. The column is
   `clamp(385px, 22.5vw, 405px)`, so 22.5vw only exceeds the 385px floor
   above about 1711px: between 1200 and 1711 the panel is the same 385px
   it is at 1440, and the step was changing type in a column whose width
   had not moved. It put every landmark below it 0.8px out of line for
   nothing.
2. A type step down at 600. Stacked under the player the panel is WIDER
   than the sidebar it replaces, 366px at a 390 viewport against 338 in
   the column, so the measure is not the constraint it looks like. It put
   everything 4.2px out of line.

**Measured against the patched panel, dark, scene 103836**, after both
were removed:

| Width | panel x/y/w | strip y | tab strip y | pane y/w | overflow |
|---|---|---|---|---|---|
| 1600 | 0 0 0 | +0.1 | +0.1 | 0 0 | none |
| 1440 | 0 0 0 | +0.1 | +0.1 | 0 0 | none |
| 968 | 0 0 0 | +0.1 | +0.1 | 0 0 | none |
| 807 | 0 0 0 | 0 | 0 | 0 0 | none |
| 600 | 0 0 0 | +0.1 | +0.1 | 0 0 | none |
| 390 | 0 0 0 | +0.1 | +0.1 | 0 0 | none |

The panel's own HEIGHT differs in the stacked shape (674.5 against 581.9
at 968, 1028.4 against 749.5 at 390) and that is content, not alignment:
the sections carry a section break where the patched panel runs them
together, the chips take a touch target below 820, and the tags do not
fold when the page itself scrolls, which is true of the patched panel
too. No horizontal overflow at any width in either mode.

**Contrast, measured on rendered pixels** (screenshot, modal colour of
the element's own ground, the element's computed `color` composited onto
it, never `backgroundColor`). Floors: 4.5:1 reading, 3:1 secondary.

| Element | Dark | Light |
|---|---|---|
| Title | 11.70 | 16.39 |
| Studio eyebrow | 5.26 | 6.89 |
| Specification line | 4.10 | 3.35 |
| Section label | 3.89 | 3.05 |
| Description | 6.57 | 6.14 |
| Disclosure ("Read more", "N more") | 5.65 | 11.35 |
| Tag name | 9.24 | 12.09 |
| Tag count | 4.27 | 3.78 |
| Performer names | 6.84 | 6.19 |
| Record label | 5.65 | 7.00 |
| Record value | 6.84 | 6.19 |
| Play and O count values | 9.45 | 2.83 |
| Tier chip label | 3.39 | 3.22 |
| Active tab | 4.37 | 3.22 |

**Three light-mode defects the pixel pass found, none visible in the
source, all fixed:**

1. **The studio eyebrow rendered white on white, at 1.03:1.** It is an
   `<a>`, and the theme pegs every link to `--bs-link-color`, which is
   `rgba(255,255,255,0.85)` and is not flipped for light. The panel's own
   colour rule was correct and lost. This is the same defect the
   performer lane hit on its Stash-ID pill, in a different place.
2. **The disclosures rendered at 1.75:1**, because they used
   `--accent-light`. That token is high-key TEXT in dark and a pale FILL
   tint in light, which section 3.1 rule 5 says in as many words, and the
   rule looked entirely correct in dark and in the source. They use
   `--accent-ink` now, and measure 11.35.
3. **The tag label rendered two type steps down**, at 10.08px weight 500
   against the 11.2 and 600 the chip asks for. The theme's badge recipe
   is `body.stash-liquid-glass :is(.scene-tabs, ...) .tag-item.tag-link
   .badge.badge-secondary`, every declaration `!important`; counted
   properly that is six classes, because an `:is()` takes its strongest
   branch, so a doubled class in this bundle TIED it and lost on source
   order. Tripled, it wins.

The last two rows of the contrast table are the theme's own elements
rather than this panel's, and both are below 3:1 in light: the count
value at 2.83 and the tier chip label at 3.22 on a chip ground. They read
the same on the patched panel. Passed to whoever owns `07` and `09`.

**Focus.** 45 interactive controls in the panel, 45 with a visible ring,
on both the owned panel and the patched one, measured with the harness's
focus emulation and a real Tab press.

Screenshots: `shots/panel-103836-1600-light.png`,
`shots/panel-103836-390-dark.png`.

---

## Phase 5: what it costs

Method: three cold loads per panel per scene, medians reported. The
instruments are installed in a prescript before the page's first script,
so every number answers from navigation: `MutationObserver` is wrapped to
count callbacks and total handler time, a `PerformanceObserver` collects
long tasks, and a rAF poll records the moment the panel is COMPLETE (the
control strip, the title, an active pane, at least five tabs and at least
five tag chips, in either vocabulary). Style recalculation is the
CLAUDE.md probe unchanged. Every run asserts which panel it measured.

### Scene 32880, 138 tags

| Metric | Patched | Owned | |
|---|---|---|---|
| Observer handler time, total (ms) | 35 | **27** | 23% less |
| Observer callbacks | 424 | 392 | |
| Panel complete (ms from navigation) | 884 | **434** | 450ms sooner |
| DOMContentLoaded (ms) | 173 | 98 | |
| Style recalc, 30 passes (ms) | 421 | **321** | 24% less |
| Long tasks / total ms | 4 / 263 | **3 / 192** | |
| Nodes under `.scene-tabs` | 1,440 | **492** | 66% fewer |
| Nodes, document | 2,366 | 1,423 | |

### Scene 103836, 24 tags

| Metric | Patched | Owned | |
|---|---|---|---|
| Observer handler time, total (ms) | 35 | **26** | |
| Observer callbacks | 425 | 420 | |
| Panel complete (ms from navigation) | 997 | **387** | 610ms sooner |
| DOMContentLoaded (ms) | 177 | 99 | |
| Style recalc, 30 passes (ms) | 466 | 426 | |
| Long tasks / total ms | 3 / 193 | 2 / 132 | |
| Nodes under `.scene-tabs` | 735 | **470** | 36% fewer |
| Nodes, document | 1,891 | 1,631 | |

**Reading these honestly.** The headline is not the observer time, which
is where the performer lane's was. It is the node count and the time to
complete: the patched panel builds a second copy of every tag chip and a
count-adaptive carousel out of performer cards it then hides, and on a
138-tag scene that is 948 nodes it does not need. The panel is complete
450 to 610ms sooner because it is complete when React commits rather than
when a 125ms settle loop stops finding the geometry different.

The observer figure is the honest floor and wants a caveat: it was
measured with the theme's gates NOT deployed, so refract.js is still
running its whole scene batch on every tick and finding nothing. With the
gates live the seven gated functions become one class check each. That
deploy belongs to the overseer.

### The sparse case

Scene 17189 has no title, no studio, no date, no rating, no tags, no
performers and no description. The panel draws the file name clamped to
two lines, the specification line with the two facts it has (23.98 fps,
1080p), the control strip, the six tabs and the record. **No tag section,
no credit row, no description and no custom fields at all**: an empty
slot carries information and a repeated placeholder destroys it (6.22).
Landmarks against the patched panel: title y +0.8, everything below it
+0.7, all inside the 2px gate. Zero errors introduced.

Screenshot: `shots/panel-17189-sparse-1600-dark.png`.

### The controls that write, and the ones that were not touched

**Nothing was written at any point in this lane.** The probe prescript
installs a guard on every run, whether or not a control was going to be
used, that refuses and counts every scene, performer, tag, marker,
metadata and settings mutation over both fetch and XHR. Across every run
the only thing it ever swallowed was `configurePlugin`, which Stash's own
plugin loader sends.

The counters and the rating were never clicked or triggered on a real
scene, per this lane's brief. The keybinds that navigate were exercised
instead, and all of them work: `i` reaches File Info, `k` Markers, `h`
History, `a` Details, and `,` collapses and restores. `o`, the rating
keys, `d d` and the two `c` chords are bound in the same effect and were
deliberately not fired.

Checked afterwards against the database: `{ configuration { ui } }`
carries neither `refract.ownScenePage` nor any other lane's preview key.

---

## Where this leaves the panel

**Live behind a switch that is off by default.** `refract.ownScenePage`
in Settings > Interface > Refract, mirrored to the server like every
other preference, read on every render so it takes effect on the next
navigation with no reload. Off, older than Stash 0.28, another plugin
holding the patch point, or a throw inside our own tree all end in the
same place: Stash's component renders and the theme's DOM restyle takes
it, which is what ships today.

**Open, in the order they matter.**

1. **Nothing is in `refract.yml`.** The bundle ships from the development
   plugin only; moving it into the theme's manifest is a release decision
   and belongs to whoever ships.
2. **The `refract.js` gates are committed but not deployed.** They are a
   cost and clarity change rather than a correctness one, because the
   owned panel renders none of the markup the gated functions look for,
   but the observer number in phase 5 is a floor until they are live.
3. **Merge is one click further away on v0.31.1** and opens in place on
   anything newer. `SceneMergeModal` became a registered component after
   the running tag.
4. **Editing leaves the panel handed over** until the next scene. The
   mode resets on `scene.id`, so moving through a queue brings the owned
   panel back; staying on the same scene after Save or Cancel leaves
   Stash's panel. Same accepted cost as the performer page.
5. **The activity badge on the History tab is gone.** It was refract.js's
   and this log asked that a lane which ever gated it rebuild it in the
   same commit. The polish-1 lane removed it outright instead, which
   answers that ask without a rebuild: the regression fix put the play
   counter back in the toolbar, so the badge was repeating a number
   already on screen a few pixels away, and neither the theme's panel nor
   this one draws it now. Measured on the deployed build at 1440 with the
   node taken out of the document: the panel box unchanged at
   20/89.75/385/790, the tab strip 37 to 36.8 tall (the badge was the
   only thing stretching it), one node fewer, no new console error and no
   horizontal overflow.
6. **Two contrast rows are below 3:1 in light mode and both are the
   theme's**: the count value at 2.83 and the tier chip label at 3.22.
   They read identically on the patched panel and belong to `07` and
   `09`.
7. **The description lost Stash's "Details:" label.** Deliberate, and
   listed here so it is a decision rather than a slip.

**What the template and the brief got wrong for this page.**

- **The brief assumed the panel composes `ScenePlayer`.** It does not:
  the player is a sibling of the component being replaced, so it is never
  ours and never has to be.
- **The brief assumed the play and O counters are Stash's buttons to
  compose in.** `OCounterButton` and `ViewCountButton` are plain function
  components with no patch point. The two GLYPHS they draw are
  registered, and that is what the rebuild composes.
- **The brief had the two acceptance scenes the other way round.** 103836
  has 24 tags and 32880 has 138.
- **The template's "delegate a tab whose panel is not exported by
  rendering `next` for that tab content" is not possible and is not
  needed.** Rendering `next` renders Stash's WHOLE panel, header, strip,
  tab strip and every pane, so there is no per-tab delegation. There did
  not need to be: `PluginApi.loadableComponents` publishes every one of
  those panels by name and their modules export them as defaults, so all
  seven render as Stash's own components. Only the edit panel has no door
  at all, and that one delegates the page the way the performer page
  does.
- **The template's capability check is not just "retry, do not read
  once".** A name that is registered lazily must also be WARMED, at
  bundle load, or the retry succeeds too late and other plugins pay for
  it. Advanced Rating lost its rating trigger and its favourite heart to
  a four-second mount.
