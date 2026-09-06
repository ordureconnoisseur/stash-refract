# The owned scene route: a map

Read-only architecture pass, 2026-09-06. Every claim about Stash is cited
to `C:\Users\ethork\Projects\stash-fork\ui\v2.5\src` at the `v0.31.1` tag,
because the running Stash is **v0.31.1** (`{ version { version hash } }`
on 127.0.0.1:9998 returns `v0.31.1 / 4de2351e`), and cross-checked against
`develop` (`0a79b3b7`). Where the two differ the difference is stated,
because several of them matter here. Refract citations are to `refract.js`
and `css/*` on `entity-pages` at `5362ca6`.

This is the second owned page. `docs/briefs/owned-pages/PERFORMER_ROUTE_MAP.md`
is the first and the template; everything it settles about the mechanism
(why `register.route` is dead, how `patch.instead` chains, the one-React
rule, the error boundary, the flag) holds here unchanged and is not
repeated. What follows is what is DIFFERENT about the scene page, and the
differences are large enough that a lane copying the performer page's
assumptions would build the wrong thing.

---

## 1. Verdict, and the one fact that shapes everything

**A plugin can own the scene panel on v0.31.1 through
`PluginApi.patch.instead("ScenePage", fn)`. It cannot own the player, and
it does not need to.**

`ScenePage` is not the scene page. `SceneLoader` (`Scene.tsx:1044-1080`
on v0.31.1, `1044-1081` on develop) renders two SIBLINGS inside one row:

```jsx
<div className="row">
  <ScenePage scene={scene} ... />
  <div className={`scene-player-container ${collapsed ? "expanded" : ""}`}>
    <ScenePlayer key="ScenePlayer" scene={scene} ... />
  </div>
</div>
```

So `ScenePage` is the LEFT COLUMN: `div.scene-tabs` plus the
`div.scene-divider` collapse button, and nothing else. Replacing it leaves
Stash's player, its scrubber, its whole control bar and every plugin that
touches them completely untouched, and it means the owned panel issues no
query for the player and composes no `ScenePlayer`. The prompt for this
lane assumed the player would have to be composed in; it does not, and
that is a saving rather than a loss.

Two consequences worth writing down:

1. **`.scene-tabs` must stay the root class of the owned panel.** The
   page's two-column grid is `.row:has(> :is(.scene-tabs, .image-tabs))`
   (`07_scene_details.css:34`), the collapse reflow is `.row:has(>
   .scene-tabs.collapsed) > .scene-player-container` (07:81), the seam
   position of the divider is computed from the same clamp (07:87-113),
   and `12_mobile.css` restacks the panel under the player through it.
   Renaming the root would lay the player out against a column that no
   longer exists.
2. **The collapse is ours to drive and Stash's to obey.** `collapsed` and
   `setCollapsed` are props; the player container reads the same state
   one level up. Measured: the owned panel's divider button toggles
   `.scene-tabs.collapsed` and `.scene-player-container.expanded`
   together, and back.

### The props, verbatim

`Scene.tsx` `IProps`, v0.31.1 lines 139-157: `scene`, `setTimestamp`,
`queueScenes`, `onQueueNext`, `onQueuePrevious`, `onQueueRandom`,
`onQueueSceneClicked`, `onDelete`, `continuePlaylist`,
`queueHasMoreScenes`, `onQueueMoreScenes`, `onQueueLessScenes`,
`queueStart`, `collapsed`, `setCollapsed`, `setContinuePlaylist`.
Develop adds `onRefreshScene` (a `refetch` wrapper for the screenshot job
monitor). The owned panel declares it optional and depends on nothing in
it.

`scene` is the full `SceneDataFragment`
(`graphql/data/scene.graphql`, byte-identical on both tags), which
carries `performers { ...PerformerData }` in full. **The credit row
therefore needs no query of its own**, which is the opposite of what the
performer page found for its standing row.

---

## 2. What is in `PluginApi.components`, and what is not

This is the section the lane exists to write down. Counted by enumerating
every `PatchComponent(` and `PatchContainerComponent(` call under
`ui/v2.5/src` (167 names on develop) and checking each scene-relevant one
against the `v0.31.1` tag.

`PatchContainerComponent` calls `PatchComponent`, which calls
`RegisterComponent` (`patch.tsx:107-124`), so a container patch point IS
in the registry and a plugin can render it.

### 2a. Registered, and composed by the owned panel

| Name | Where | What it gives us |
|---|---|---|
| `ScenePage` | `Scene.tsx:168` (v0.31.1) | the patch point itself |
| `ScenePage.Tabs` | `Scene.tsx:163` | container round the tab links. Rendered with the same props, so a plugin's `before` still adds its tab |
| `ScenePage.TabContent` | `Scene.tsx:164` | container round the panes, same |
| `SceneFileInfoPanel` | `SceneFileInfoPanel.tsx:311` | the only scene tab panel that is a registered component |
| `RatingSystem` | `RatingSystem.tsx:22` | the rating control, with `RatingStars` and `RatingNumber` under it |
| `TagLink` | `Shared/TagLink` | the tag chips, with their hover behaviour and their links |
| `TruncatedText` | `TruncatedText.tsx` | the two-line title clamp with its tooltip |
| `Icon` | `Shared/Icon` | every glyph |
| `SweatDrops` | `Shared/SweatDrops` | the O counter's glyph |
| `CustomFields` | `Shared/CustomFields` | the custom-field island |
| `PerformerCard` | `PerformerCard.tsx` | the credit row's expanded state |
| `HoverPopover`, `WarningHoverPopover`, `LoadingIndicator`, `AlertModal`, `GridCard`, `SceneCard`, `SceneMarkerCard`, `Pagination` | various | available, not all used |

### 2b. NOT registered on v0.31.1, and how each is reached instead

Every one of these is a plain function component. There is no
`PatchComponent`, so there is no registry entry AND no patch point for a
third party either: nothing is lost relative to Stash by composing them
another way, and nothing is gained.

| Name | Reached how | Note |
|---|---|---|
| `SceneDetailPanel` | `loadableComponents.SceneDetailPanel().default` | not used: this is the tab the owned panel replaces |
| `SceneMarkersPanel` | `loadableComponents` | composed unchanged |
| `SceneHistoryPanel` | `loadableComponents` | composed unchanged |
| `SceneGroupPanel` | `loadableComponents` | composed unchanged |
| `SceneGalleriesPanel` | `loadableComponents` | composed unchanged |
| `SceneVideoFilterPanel` | `loadableComponents` | composed unchanged |
| `QueueViewer` | `loadableComponents` | composed unchanged |
| `GalleryViewer` | `loadableComponents` | composed unchanged, for the single-gallery case |
| `ExternalPlayerButton` | `loadableComponents` | composed unchanged; renders `<span/>` off mobile |
| `DeleteScenesDialog` | `loadableComponents` | composed unchanged |
| `GenerateDialog` | `loadableComponents` | composed unchanged |
| `SubmitStashBoxDraft` | `loadableComponents` | composed unchanged |
| `OCounterButton`, `ViewCountButton`, `CountButton` | **nothing** | rebuilt: 30 lines of markup around the registered `Icon` and `SweatDrops`, with Stash's class names and `title` attributes kept verbatim |
| `OrganizedButton` | **nothing** | rebuilt, same way, same classes |
| `Counter` | **nothing** | rebuilt as the Bootstrap badge it renders |
| `StudioLogo` | **nothing** | not used: the marquee draws its own eyebrow |
| `DirectorLink` | **nothing**, but `NavUtils.makeDirectorScenesUrl` IS exported | rebuilt, so the filter it lands on is byte-identical to Stash's |
| `SceneEditPanel` | **nothing, by either door** | Edit hands the page back to Stash |
| `SceneMergeModal` | **nothing on v0.31.1.** It becomes a `PatchComponent` on develop (`SceneMergeDialog.tsx:727`) and is not in `loadableComponents` at v0.31.1 either | version-gated: rendered from the registry where it exists, otherwise Merge hands the page back |
| `getPlayerPosition`, `getAbLoopPlugin` | **nothing**; video.js is not on `PluginApi.libraries` | read off the player element, which video.js assigns itself to (`el.player`), with the media element's `currentTime` as the fallback |
| `sortPerformers`, `objectTitle`, `objectPath`, `TextUtils.resolution` | **nothing** | rebuilt, each under ten lines, each cited to its source |
| `useRatingKeybinds` | **nothing** | rebuilt, sixty lines. This closes the one thing the owned performer page left a user unable to do |

**`loadableComponents` is the door, and it is first-party.** It is
published on `PluginApi` at both tags with exactly these names, each a
lazy `import()`; every one of those modules has the panel as its
`default` export. The bundle calls the loader, takes `.default`, and
renders Stash's own component.

### 2c. Measured live, not read

On the running server, with the owned panel mounted:
`PluginApi.components` holds 69 entries on a cold scene page.
`loadableComponents` has all eleven names the panel asks for.
`SceneMergeModal` is absent, as the source predicts.

**The registry fills late, and that is a correctness problem, not a
timing curiosity.** `SceneFileInfoPanel`, `TagLink`, `PerformerCard` and
`CustomFields` all live behind lazy imports. With them in the capability
check and nothing loading them, the first renders failed the check, the
route handed back to Stash's page, Stash's page rendered every lazy panel
and so filled the registry, and only then did the owned panel take over,
several seconds in. The cost was not a flash: Advanced Rating polls for
its anchor for four seconds after a location change and never retries for
the same path, so it injected its rating trigger and its favourite heart
into Stash's transient toolbar and both went away with the subtree. The
fix is to warm those chunks at BUNDLE LOAD and to gate only on names
`Scene.tsx` imports statically. Measured after: both controls present and
stable for twelve seconds.

---

## 3. What the theme does today, and what the owned panel takes over

`refract.js` has no `initScenePanel`. The orchestrator is
**`applyScenePlayerFixes`** (17431 before this lane's edits), a dispatch
list of seventeen functions, registered as one line in `runAll` inside
the consolidated `MutationObserver`, so the whole list re-runs on every
debounced DOM mutation anywhere in the body.

### 3a. Gated on `body.refract-owned-scene` (the theme rebuilds markup the panel now owns)

| Function | What it did |
|---|---|
| `setupSceneTabsPerformers` (+ `applyAdaptiveLayout`, clones, dots, a scoped observer per row) | tagged the performer row and built a count-adaptive carousel out of Stash's cards |
| `stPerformerCredit` (+ `stSyncPerfOpen`) | appended a "+N" chip, a name run and a chevron INSIDE the live performer row |
| `wrapSceneTagList` (+ the thirteen `stTag*` functions) | cloned every tag chip, hid the originals in place, and built the lead row, the rest run and the "N more" toggle |
| `stClampDescription` | added a class and a "Read more" button to Stash's `p.pre` |
| `syncTagListFade` | toggled an overflow class on the tag list |
| `stRatingTierChip` | built the tier chip and read its value by summing `star-fill-N` classes off the DOM |
| `injectStudioName` | injected a studio name span read from an `img` alt attribute |

### 3b. Deliberately NOT gated (the theme ADDS a capability to markup the panel keeps)

This is the half of the decision that matters, and it is why the owned
panel keeps Stash's class names on its controls rather than inventing its
own.

| Function | Capability it adds | Anchor the panel keeps |
|---|---|---|
| `setupOCounterLongPress` | hold to decrement the O counter and the play count. Exists nowhere else | `.count-button` |
| `initOperationMenuOverlay` | replaces Bootstrap's dropdown with the theme's centred menu | `#operation-menu` inside `div.dropdown` |
| `initRatingInputSelectAll` | select-all and validation on the decimal rating field | `.rating-number input` |
| `initTabScrollChevrons` | wheel-to-horizontal on the tab strip | `.scene-tabs .nav-tabs` |
| `injectMarkerSeeAllButton` | a "See All" deep link in the markers panel | Stash's own markers panel, composed unchanged |
| `tagFilledRatings`, `stAdvCriterionStars`, `stAdvCriteriaOverflow` | tier classes and the Advanced Rating criteria panel | the rating control and the plugin's own panel |
| `injectScenePlayerOverlay`, `initVideoIdleHide` | the player's centre controls and idle fade | the player, which is not ours at all |

`injectPerformerCarouselChevrons` already skips rows inside `.scene-tabs`
(refract.js:15570) and is inert either way.

### 3c. Co-existence, and why it is safe

The lane's dev plugin ships the bundle only; `refract.js` is deployed by
the overseer. So every measurement in the build log was taken with the
gates in the tree but NOT in the running theme, which is the honest worst
case and worth stating: the panel is correct with the theme's injectors
still running against it. One of them finds our nodes:

- `stRatingTierChip` finds `:scope > .st-tier-chip` already present,
  derives the same label and value from the same rating, and writes
  nothing. Its click listener is attached only when it CREATES the chip,
  so ours stays the only handler.

`stSceneActivityBadge` used to be the second. It was removed from the
theme in the polish-1 lane: the regression fix put the play counter back
in the toolbar, so the badge repeated a number the panel already showed.
Neither page draws it now, so there is nothing to rebuild.

Everything else in 3a fails its first `querySelector` and returns,
because the owned panel renders none of the markup they look for.

---

## 4. Data, and the one query

Everything the panel draws comes from `props.scene`, with one exception.

| Query | When | Why |
|---|---|---|
| `t<id>: findTag(id) { scene_count }`, aliased once per tag | on the Details tab, skipped when the scene has no tags | `SlimTagData` carries `id name sort_name aliases image_path parent_count child_count stash_ids` and **no `scene_count`**, and the tag row is ordered rarest first. This is the same query refract.js already issues (`stFetchTagCounts`), so the page makes no more round trips than it did |

With no answer the order falls back to the order Stash gave and the fold
still folds: an unknown count sorts last, never first, so a pending query
can never promote an unknown tag into the lead row.

### Mutations

Every one through Stash's own `StashService` hooks, never raw XHR, so
Apollo's cache updates and the props re-render:
`useSceneUpdate` (rating, organised), `useSceneIncrementO`,
`useSceneIncrementPlayCount`, `useSceneGenerateScreenshot`,
`mutateMetadataScan`. Delete and merge go through Stash's own dialogs.

**Nothing was written during this lane.** A guard in the probe prescript
refuses and counts every scene, performer, tag, marker, metadata and
settings mutation over both fetch and XHR, on every run, whether or not a
control was going to be used. The counters and the rating were never
clicked on a real scene at all.

---

## 5. Version drift between v0.31.1 and develop

Four differences on this route, all of which the panel has to survive:

1. **`SceneMergeModal` is registered on develop and not at v0.31.1.**
   Handled by asking the registry and handing the page back when it is
   absent.
2. **The two "generate thumbnail" operations moved.** At v0.31.1 they are
   items in the operations menu; on develop they moved into the edit
   panel and gained a job monitor. The owned menu carries them, because
   dropping them on the running server is exactly the regression the
   hidden-inventory sweep exists to catch.
3. **`onRefreshScene` exists only on develop.** Declared optional.
4. `patch.tsx` and `pluginApi.tsx` differ only by lint plus the route
   `override` option, which this lane does not use.

---

## 6. Extension points the owned panel offers (a contract)

1. **`ScenePage.Tabs` and `ScenePage.TabContent` are rendered, with the
   same props Stash passes.** A plugin's `before` on either still adds
   its tab and its pane.
2. **The rating group contains exactly one React child (`RatingSystem`)
   and its React children never change.** Advanced Rating appends its
   trigger and its favourite heart inside it with plain DOM calls;
   Refract never reconciles past them. This is the same invariant the
   performer page's `.quality-group` carries, and it is measured live.
3. **Stash's control class names are kept**: `.scene-toolbar`,
   `.count-button` with `.count-icon` and `.count-value` and the
   `Play Count` / `O Count` titles, `.organized-button`,
   `#operation-menu` inside `div.dropdown`, `.rating-stars`,
   `.nav-tabs` / `.nav-link`, `.tab-content` / `.tab-pane`,
   `.scene-divider`. Every plugin and every theme rule written against
   them keeps working.
4. **`.st-tier-chip` keeps its class anatomy** (`.st-tier-name`,
   `.st-tier-value`, `data-tier`, `data-rated`) so the theme's tier
   styling applies unchanged.
5. **Body class `refract-owned-scene`** while mounted.
5a. **`h3.scene-header` is rendered**, visually hidden and aria-hidden,
   carrying the scene's title (or its file name). Plugins that read the
   heading for a link or a label (Ascension's See All does) keep working.
   Added by the scene-fixes lane after round 1.
6. **Not called**: `SceneDetailPanel` (there is no patch point for it
   anyway). A plugin that patched it could not have, on Stash's page
   either.

---

## 7. What this map got wrong before it was measured

Recorded so the next lane does not repeat it.

- **The prompt's premise that the panel composes `ScenePlayer`.** It does
  not and must not: the player is a sibling of the component being
  replaced.
- **The prompt's premise that the play and O counters are Stash's
  buttons to compose in.** `OCounterButton` and `ViewCountButton` are not
  registered. What IS registered is the two glyphs they draw.
- **The two acceptance scenes are the other way round.** Scene 103836 has
  24 tags and scene 32880 has 138, not the reverse.
- **A capability check that names a lazily registered component is a
  timing bomb**, and its blast radius is other plugins' injections, not
  our own render. The performer lane found the retry loop; this lane
  found that the retry is not enough on its own and the chunks have to be
  warmed.
- **`:is()` in the theme's tag rule counts as six classes**, so a doubled
  class in the bundle's own sheet ties it and loses on source order. The
  tag label rendered two type steps down with both rules correct in their
  own source.
